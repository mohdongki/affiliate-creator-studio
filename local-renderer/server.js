"use strict";

const http = require("node:http");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const { spawn } = require("node:child_process");
const { pipeline } = require("node:stream/promises");
const { Transform } = require("node:stream");
const Busboy = require("busboy");
const ffmpegPath = require("ffmpeg-static");

const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT || 8765);
const MAX_FILE_BYTES = 180 * 1024 * 1024;
const MAX_TOTAL_BYTES = 500 * 1024 * 1024;
const jobs = new Map();
const pagePath = path.join(__dirname, "index.html");

function json(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(JSON.stringify(data));
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  return origin === "http://" + HOST + ":" + PORT ||
    origin === "http://localhost:" + PORT;
}

function runFfmpeg(args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, args, { cwd, windowsHide: true });
    let stderr = "";
    child.stderr.on("data", chunk => {
      stderr += chunk.toString();
      if (stderr.length > 18000) stderr = stderr.slice(-18000);
    });
    child.on("error", reject);
    child.on("close", code => {
      if (code === 0) resolve(stderr);
      else reject(new Error("FFmpeg berhenti dengan kode " + code + ". " + stderr.slice(-4500)));
    });
  });
}

function probeDuration(filePath, cwd) {
  return new Promise(resolve => {
    const child = spawn(ffmpegPath, ["-hide_banner", "-i", filePath], { cwd, windowsHide: true });
    let stderr = "";
    child.stderr.on("data", chunk => { stderr += chunk.toString(); });
    child.on("error", () => resolve(0));
    child.on("close", () => {
      const match = stderr.match(/Duration:\\s*(\\d+):(\\d+):([\\d.]+)/);
      if (!match) { resolve(0); return; }
      resolve(Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]));
    });
  });
}

function receiveUpload(req, jobDir) {
  return new Promise((resolve, reject) => {
    let totalBytes = 0;
    let uploadError = null;
    const clips = [];
    const pending = [];
    let voicePath = null;
    let captionsPath = null;
    let musicPath = null;
    let clipIndex = 0;

    let parser;
    try {
      parser = Busboy({
        headers: req.headers,
        limits: { files: 9, fields: 8, fileSize: MAX_FILE_BYTES, parts: 18 }
      });
    } catch (error) {
      reject(new Error("Form unggahan tidak valid: " + error.message));
      return;
    }

    parser.on("file", (fieldName, file, info) => {
      const originalName = String(info && info.filename || "");
      const extension = path.extname(originalName).toLowerCase();
      let destination = null;

      if (fieldName === "clips") {
        if (clips.length >= 6 || extension !== ".mp4") {
          uploadError = new Error("Pilih maksimal 6 file MP4 yang valid.");
          file.resume();
          return;
        }
        clipIndex += 1;
        destination = path.join(jobDir, "clip-" + String(clipIndex).padStart(2, "0") + ".mp4");
        clips.push(destination);
      } else if (fieldName === "voice") {
        if (voicePath || ![".mp3", ".wav", ".m4a", ".aac"].includes(extension)) {
          uploadError = new Error("Audio narasi harus berupa satu file MP3, WAV, M4A, atau AAC.");
          file.resume();
          return;
        }
        voicePath = path.join(jobDir, "narration" + extension);
        destination = voicePath;
      } else if (fieldName === "captions") {
        if (captionsPath || ![".ass", ".srt"].includes(extension)) {
          uploadError = new Error("Subtitle harus berupa satu file ASS atau SRT.");
          file.resume();
          return;
        }
        captionsPath = path.join(jobDir, "captions" + extension);
        destination = captionsPath;
      } else if (fieldName === "music") {
        if (musicPath || ![".mp3", ".wav", ".m4a", ".aac"].includes(extension)) {
          uploadError = new Error("Musik latar harus berupa satu file MP3, WAV, M4A, atau AAC.");
          file.resume();
          return;
        }
        musicPath = path.join(jobDir, "music" + extension);
        destination = musicPath;
      } else {
        file.resume();
        return;
      }

      const meter = new Transform({
        transform(chunk, encoding, callback) {
          totalBytes += chunk.length;
          if (totalBytes > MAX_TOTAL_BYTES) callback(new Error("Total unggahan melebihi batas 500 MB."));
          else callback(null, chunk);
        }
      });

      const writePromise = pipeline(file, meter, fs.createWriteStream(destination))
        .then(() => {
          if (file.truncated) throw new Error("Salah satu file melebihi batas 180 MB.");
        })
        .catch(error => {
          uploadError = uploadError || error;
          throw error;
        });
      pending.push(writePromise);
    });

    parser.on("filesLimit", () => { uploadError = new Error("Terlalu banyak file. Maksimal 6 klip, audio, subtitle, dan musik."); });
    parser.on("error", reject);
    parser.on("close", async () => {
      try {
        await Promise.all(pending);
        if (uploadError) throw uploadError;
        if (!clips.length) throw new Error("Pilih sekurangnya satu klip MP4.");
        if (!voicePath) throw new Error("File audio narasi wajib dipilih.");
        resolve({ clips, voicePath, captionsPath, musicPath });
      } catch (error) {
        reject(error);
      }
    });

    req.pipe(parser);
  });
}

async function renderJob(files, jobDir) {
  if (!ffmpegPath || !fs.existsSync(ffmpegPath)) {
    throw new Error("FFmpeg belum tersedia. Jalankan START-RENDERER.bat kembali dan pastikan npm install berhasil.");
  }

  const outputPath = path.join(jobDir, "victoria-final.mp4");
  const args = ["-hide_banner", "-y"];
  for (const clip of files.clips) args.push("-i", clip);
  const voiceIndex = files.clips.length;
  args.push("-i", files.voicePath);
  let musicIndex = -1;
  if (files.musicPath) {
    musicIndex = voiceIndex + 1;
    args.push("-stream_loop", "-1", "-i", files.musicPath);
  }

  const filters = [];
  const videoLabels = [];
  for (let i = 0; i < files.clips.length; i++) {
    const label = "v" + i;
    videoLabels.push("[" + label + "]");
    filters.push(
      "[" + i + ":v:0]scale=720:1280:force_original_aspect_ratio=decrease," +
      "pad=720:1280:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,format=yuv420p[" + label + "]"
    );
  }
  let videoChain = videoLabels.join("") + "concat=n=" + files.clips.length + ":v=1:a=0";
  if (files.captionsPath) videoChain += ",subtitles=" + path.basename(files.captionsPath);
  videoChain += "[vout]";
  filters.push(videoChain);

  if (musicIndex >= 0) {
    filters.push("[" + voiceIndex + ":a:0]aresample=44100,volume=1[voice]");
    filters.push("[" + musicIndex + ":a:0]aresample=44100,volume=0.14[bgm]");
    filters.push("[voice][bgm]amix=inputs=2:duration=first:dropout_transition=2[aout]");
  } else {
    filters.push("[" + voiceIndex + ":a:0]aresample=44100[aout]");
  }

  args.push(
    "-filter_complex", filters.join(";"),
    "-map", "[vout]",
    "-map", "[aout]",
    "-c:v", "libx264",
    "-preset", "veryfast",
    "-crf", "20",
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-b:a", "192k",
    "-shortest",
    "-movflags", "+faststart",
    "-metadata", "title=Affiliate Creator Studio - Victoria AI",
    outputPath
  );

  await runFfmpeg(args, jobDir);
  const stat = await fsp.stat(outputPath);
  const duration = await probeDuration(outputPath, jobDir);
  return { outputPath, sizeBytes: stat.size, duration };
}

async function handleRender(req, res) {
  if (!originAllowed(req)) {
    json(res, 403, { success: false, error: "Permintaan lintas situs ditolak. Buka renderer melalui localhost." });
    return;
  }

  const jobId = crypto.randomBytes(12).toString("hex");
  const jobDir = await fsp.mkdtemp(path.join(os.tmpdir(), "victoria-render-"));
  try {
    const files = await receiveUpload(req, jobDir);
    const result = await renderJob(files, jobDir);
    jobs.set(jobId, { path: result.outputPath, dir: jobDir, expires: Date.now() + 12 * 60 * 60 * 1000 });
    const timer = setTimeout(() => {
      const job = jobs.get(jobId);
      if (job) {
        jobs.delete(jobId);
        fsp.rm(job.dir, { recursive: true, force: true }).catch(() => {});
      }
    }, 12 * 60 * 60 * 1000);
    if (timer.unref) timer.unref();

    json(res, 200, {
      success: true,
      download_url: "/download/" + jobId,
      clips: files.clips.length,
      duration: result.duration,
      width: 720,
      height: 1280,
      music: !!files.musicPath,
      subtitles: !!files.captionsPath,
      size_bytes: result.sizeBytes
    });
  } catch (error) {
    await fsp.rm(jobDir, { recursive: true, force: true }).catch(() => {});
    json(res, 400, { success: false, error: error && error.message ? error.message : "Proses render gagal." });
  }
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/") {
      const html = await fsp.readFile(pagePath);
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
      });
      res.end(html);
      return;
    }

    if (req.method === "GET" && req.url === "/health") {
      json(res, 200, { success: true, service: "Victoria Local Video Renderer", host: HOST, port: PORT });
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/download/")) {
      const jobId = req.url.slice("/download/".length);
      if (!/^[a-f0-9]{24}$/.test(jobId)) {
        json(res, 404, { success: false, error: "File tidak ditemukan." });
        return;
      }
      const job = jobs.get(jobId);
      if (!job || Date.now() > job.expires || !fs.existsSync(job.path)) {
        json(res, 404, { success: false, error: "File sudah kedaluwarsa atau tidak ditemukan." });
        return;
      }
      res.writeHead(200, {
        "Content-Type": "video/mp4",
        "Content-Length": fs.statSync(job.path).size,
        "Content-Disposition": 'attachment; filename="victoria-final.mp4"',
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
      });
      fs.createReadStream(job.path).pipe(res);
      return;
    }

    if (req.method === "POST" && req.url === "/render") {
      await handleRender(req, res);
      return;
    }

    json(res, 404, { success: false, error: "Endpoint tidak ditemukan." });
  } catch (error) {
    if (!res.headersSent) json(res, 500, { success: false, error: error.message || "Kesalahan renderer." });
    else res.destroy();
  }
});

server.listen(PORT, HOST, () => {
  console.log("");
  console.log("Victoria Local Video Renderer aktif.");
  console.log("Buka browser: http://127.0.0.1:" + PORT);
  console.log("Server hanya mendengarkan localhost; bukan alamat publik.");
  console.log("");
  if (!ffmpegPath || !fs.existsSync(ffmpegPath)) {
    console.log("PERINGATAN: FFmpeg belum ditemukan. Jalankan npm install kembali.");
  }
});

process.on("SIGINT", () => server.close(() => process.exit(0)));
