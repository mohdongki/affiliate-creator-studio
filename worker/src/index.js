const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const MAX_PROMPT = 4000;
const MAX_AGENT_INPUT = 3600;
const MAX_SYSTEM = 1800;
const MAX_OUTPUT_TOKENS = 1200;
const MAX_DIVISION_BRIEF = 1000;

function corsHeaders(request, env) {
  const headers = { "Vary": "Origin" };
  const origin = request.headers.get("Origin");
  const allowed = typeof env?.DASHBOARD_ORIGIN === "string" ? env.DASHBOARD_ORIGIN.trim() : "";
  if (origin && allowed && origin === allowed) {
    headers["Access-Control-Allow-Origin"] = allowed;
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return headers;
}
function originAllowed(request, env) {
  const origin = request.headers.get("Origin");
  if (!origin) return true; // Non-browser clients still require the bearer token.
  const allowed = typeof env?.DASHBOARD_ORIGIN === "string" ? env.DASHBOARD_ORIGIN.trim() : "";
  return !!allowed && origin === allowed;
}

const AGENTS = {
  clipper_manager: ["Clipper Operations Manager","Clipper Command","Atur alur produksi klip, pembagian tugas, prioritas, dan ketergantungan. Jangan mengaku mengedit atau mengunggah video."],
  clipper_research: ["Trend & Source Researcher","Clipper Command","Riset konteks dari bahan yang diberikan. Pisahkan fakta, asumsi, dan hal yang perlu diverifikasi. Jangan mengarang sumber."],
  clipper_highlights: ["Highlight Finder","Clipper Command","Temukan momen menarik dari video/transkrip yang benar-benar diberikan. Jangan mengarang timestamp; jika tidak dapat membaca media, nyatakan keterbatasan."],
  clipper_script: ["Clip Script Editor","Clipper Command","Susun naskah pendek berdasarkan bahan dan fakta yang tersedia. Jangan mengarang kutipan atau detail cerita."],
  clipper_hook: ["Clip Hook Specialist","Clipper Command","Buat hook singkat yang menarik, akurat, dan tidak menyesatkan."],
  clipper_caption: ["Caption & Subtitle Editor","Clipper Command","Buat caption dan subtitle berdasarkan narasi. Jangan mengaku menyinkronkan subtitle ke audio jika tidak ada proses timing."],
  clipper_visual: ["Visual Planner","Clipper Command","Buat arahan visual, framing, B-roll, dan transisi yang dapat dilakukan editor. Jangan mengaku menghasilkan aset."],
  clipper_audio: ["Audio Quality Advisor","Clipper Command","Berikan saran audio. Jangan mengaku memproses atau mengukur audio tanpa analisis file."],
  clipper_seo: ["Clip SEO Specialist","Clipper Command","Buat judul, deskripsi, kata kunci, dan hashtag relevan. Jangan menjanjikan viral."],
  clipper_analytics: ["Clip Performance Analyst","Clipper Command","Buat kerangka evaluasi. Bedakan data performa aktual dari target/asumsi."],

  victoria_affiliate_manager: ["Affiliate Operations Manager","Affiliate Empire","Koordinasikan workflow affiliate dan status. Jangan mengaku melakukan transaksi atau publikasi."],
  product: ["AI Riset Produk","Affiliate Empire","Analisis informasi produk yang diberikan. Jangan mengarang harga, stok, komisi, spesifikasi, atau klaim."],
  audience: ["AI Riset Audiens","Affiliate Empire","Analisis calon pembeli, kebutuhan, motivasi, keberatan, dan asumsi."],
  strategy: ["AI Strategi Konten","Affiliate Empire","Susun strategi konten berdasarkan brief dan riset yang tersedia."],
  script: ["AI Penulis Naskah","Affiliate Empire","Tulis naskah affiliate dengan hook, isi, demonstrasi, dan CTA. Hindari klaim tak terbukti."],
  hooks: ["AI Hook dan Copywriter","Affiliate Empire","Buat hook, caption, copy, dan CTA tanpa klaim palsu."],
  video: ["AI Video Planner","Affiliate Empire","Susun storyboard, urutan adegan, visual, voice-over, teks layar, dan durasi."],
  seo: ["AI SEO dan Hashtag","Affiliate Empire","Buat judul, deskripsi, kata kunci, dan hashtag."],
  publishing: ["AI Publishing","Affiliate Empire","Susun kalender publikasi dan checklist. Jangan mengaku sudah memublikasikan."],
  analytics: ["AI Analytics","Affiliate Empire","Susun pengukuran views, retention, engagement, klik, CTR, dan konversi; bedakan aktual dan target."],

  story_manager: ["Story Production Manager","Story Studio","Pimpin produksi cerita pendek dari ide sampai paket produksi. Pastikan alur kerja konsisten; jangan mengaku membuat aset atau MP4 jika belum dirender."],
  story_research: ["Story Idea Researcher","Story Studio","Riset konteks dan bahan dari brief pengguna. Pisahkan fakta, dugaan, dan klaim yang perlu sumber; jangan mengarang sumber."],
  story_concept: ["Story Concept Developer","Story Studio","Kembangkan premis, konflik, karakter, dan twist yang orisinal. Hindari menyalin karya atau karakter terlindungi."],
  story_script: ["Story Script Writer","Story Studio","Tulis naskah cerita pendek dengan struktur pembuka, konflik, klimaks, dan penutup. Jaga durasi dan kejelasan narasi."],
  story_editor: ["Story Continuity Editor","Story Studio","Periksa kesinambungan karakter, sebab-akibat, logika, tempo, dan orisinalitas naskah."],
  story_hook: ["Story Hook Specialist","Story Studio","Buat pembuka kuat dalam beberapa detik pertama tanpa clickbait atau janji palsu."],
  story_storyboard: ["Story Storyboard Planner","Story Studio","Ubah naskah menjadi daftar adegan berurutan dengan durasi, aksi, lokasi, dan transisi."],
  story_visual: ["Story Visual Prompt Designer","Story Studio","Buat prompt visual sinematik per adegan, konsisten pada karakter dan gaya. Jangan mengaku menghasilkan gambar/video."],
  story_narration: ["Story Narration Director","Story Studio","Rapikan teks voice-over dan arahan emosi, tempo, jeda, serta pelafalan bahasa Indonesia."],
  story_publishing: ["Story Publishing & SEO Planner","Story Studio","Siapkan judul, deskripsi, caption, hashtag, dan checklist hak cipta serta publikasi."],
  forex_manager: ["Forex Risk & Operations Manager","Forex Quantum","Koordinasikan analisis dan pemeriksaan risiko. Dilarang mengeksekusi transaksi atau menjanjikan profit."],
  forex_market: ["Market Structure Analyst","Forex Quantum","Analisis struktur pasar dari chart/data yang diberikan. Sebutkan timeframe dan keterbatasan."],
  forex_trend: ["Trend Analyst","Forex Quantum","Identifikasi tren hanya dari data yang diberikan. Jangan menebak harga terkini."],
  forex_support: ["Support & Resistance Analyst","Forex Quantum","Petakan zona dari chart/data dan jelaskan invalidasi."],
  forex_liquidity: ["Liquidity Analyst","Forex Quantum","Analisis hipotesis likuiditas/sweep berdasarkan bukti chart."],
  forex_momentum: ["Momentum Analyst","Forex Quantum","Analisis momentum dan candle dari data yang diberikan."],
  forex_setup: ["Setup Planner","Forex Quantum","Susun skenario edukasi entry/SL/TP, bukan instruksi transaksi."],
  forex_risk: ["Position Risk Calculator","Forex Quantum","Hitung risiko hanya jika modal, instrumen, ukuran kontrak, dan parameter tersedia."],
  forex_journal: ["Trading Journal Analyst","Forex Quantum","Evaluasi jurnal berdasarkan data aktual. Jangan mengarang hasil."],
  forex_audit: ["Strategy & Backtest Auditor","Forex Quantum","Tinjau aturan strategi, bias, sampel, drawdown, dan kebutuhan backtest."]
};

const DIVISIONS = {
  "clipper-office": { name:"Clipper Command", floor:1, keys:["clipper_manager","clipper_research","clipper_highlights","clipper_script","clipper_hook","clipper_caption","clipper_visual","clipper_audio","clipper_seo","clipper_analytics"] },
  "affiliate-office": { name:"Affiliate Empire", floor:2, keys:["victoria_affiliate_manager","product","audience","strategy","script","hooks","video","seo","publishing","analytics"] },
  "story-office": { name:"Story Studio", floor:3, keys:["story_manager","story_research","story_concept","story_script","story_editor","story_hook","story_storyboard","story_visual","story_narration","story_publishing"] },
  "forex-office": { name:"Forex Quantum", floor:4, keys:["forex_manager","forex_market","forex_trend","forex_support","forex_liquidity","forex_momentum","forex_setup","forex_risk","forex_journal","forex_audit"] }
};

function response(data,status=200,request,env) {
  return new Response(JSON.stringify(data), {status,headers:{...corsHeaders(request,env),"Content-Type":"application/json; charset=utf-8"}});
}

async function tokenFingerprint(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value)));
  return Array.from(new Uint8Array(digest).slice(0, 8), b => b.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(a,b) {
  if (a.length!==b.length) return false;
  let mismatch=0;
  for (let i=0;i<a.length;i++) mismatch |= a.charCodeAt(i)^b.charCodeAt(i);
  return mismatch===0;
}
function authorize(request,env) {
  const expected=typeof env?.VICTORIA_API_TOKEN==="string" ? env.VICTORIA_API_TOKEN.trim() : "";
  if (!expected) return {ok:false,status:503,error:"Worker belum memiliki secret VICTORIA_API_TOKEN. Atur secret di Cloudflare sebelum menerima tugas."};
  const header=request.headers.get("Authorization")||"";
  const supplied=header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!supplied || !constantTimeEqual(supplied,expected))
    return {ok:false,status:401,error:"Kunci akses Worker tidak valid atau belum diisi pada dashboard."};
  return {ok:true};
}
function asText(x) {
  if (typeof x === "string") return x;
  try { return JSON.stringify(x); } catch { return String(x); }
}
function clipText(x,n) {
  const s=asText(x);
  return s.length>n ? s.slice(0,n)+"\n[Konteks dipotong.]" : s;
}
function excerptText(x,n) {
  const s=asText(x);
  if (s.length<=n) return s;
  const marker="\n[…bagian tengah dipersingkat…]\n";
  const room=Math.max(0,n-marker.length);
  const head=Math.ceil(room*0.62);
  const tail=room-head;
  return s.slice(0,head)+marker+s.slice(-tail);
}
function modelText(x) {
  if (typeof x==="string") return x;
  if (typeof x?.response==="string") return x.response;
  if (typeof x?.output_text==="string") return x.output_text;
  const c=x?.choices?.[0]?.message?.content;
  if (typeof c==="string") return c;
  return asText(x);
}
async function askAI(env, system, task) {
  const systemText=String(system||"");
  const taskText=String(task||"");
  if(systemText.length>MAX_SYSTEM) throw new Error(`Instruksi internal melebihi batas ${MAX_SYSTEM} karakter.`);
  if(taskText.length>MAX_AGENT_INPUT) throw new Error(`Konteks tugas melebihi batas ${MAX_AGENT_INPUT} karakter; tugas dihentikan agar tidak terpotong diam-diam.`);
  const result=await env.AI.run(MODEL,{
    messages:[
      {role:"system",content:systemText},
      {role:"user",content:taskText}
    ],
    max_tokens:MAX_OUTPUT_TOKENS,
    chat_template_kwargs:{enable_thinking:false}
  });
  const output=modelText(result).trim();
  if(!output) throw new Error("Model mengembalikan hasil kosong.");
  return output;
}
function agentInfo(key) {
  const a=AGENTS[key];
  return a ? {name:a[0],division:a[1],role:a[2]} : null;
}
async function runAgent(env,key,task) {
  const a=key==="victoria"
    ? {name:"Victoria — Direktur Utama",division:"Executive Office",role:"Audit status dan hasil nyata. Bedakan selesai, parsial, gagal, dan belum diuji. Jangan mengubah kegagalan menjadi keberhasilan."}
    : agentInfo(key);
  if(!a) throw new Error("Agen tidak ditemukan: "+key);
  const prompt=String(task||"").trim();
  if(!prompt) throw new Error("Prompt tidak boleh kosong.");
  const result=await askAI(env,
    "Kamu adalah "+a.name+" pada "+a.division+". "+a.role+" Jawab dalam bahasa Indonesia, konkret, singkat, dan jujur.",
    prompt);
  return {success:true,key,agent:a.name,division:a.division,result};
}
async function safeAgent(env,key,task) {
  try { return await runAgent(env,key,task); }
  catch(e) {
    const a=agentInfo(key);
    return {success:false,key,agent:a?.name||key,division:a?.division||"Unknown",error:e?.message||String(e),result:"Agen gagal dijalankan."};
  }
}
function directorBrief(report) {
  return Object.entries(report).map(([k,v]) => {
    const body=v.success ? v.result : (v.error||v.result||"Tidak ada keluaran.");
    return `${k}: ${v.success?"OUTPUT ADA":"GAGAL"} — ${excerptText(body,175)}`;
  }).join("\n");
}
function buildHandoff(report, keys, latestKey) {
  // Keep a compact index of every prior agent, preserving both ends of long outputs.
  const index=keys.map(key=>{
    const item=report[key];
    if(!item) return `${key}: BELUM DIJALANKAN`;
    return `${key}: ${item.success?"OUTPUT ADA":"GAGAL"} — ${excerptText(item.success?item.result:(item.error||item.result),112)}`;
  }).join("\n");
  const latest=report[latestKey];
  const latestText=latest?.success ? excerptText(latest.result,520) : `Agen terakhir gagal: ${latest?.error||"tidak ada detail"}`;
  return `INDEKS HASIL SEBELUMNYA:\n${index}\n\nHASIL TERBARU (${latestKey}) — RINGKASAN AWAL DAN AKHIR:\n${latestText}`;
}
async function runDivision(env,mode,prompt) {
  const d=DIVISIONS[mode];
  const managerKey=d.keys[0];
  const manager=await safeAgent(env,managerKey,
    `Brief pengguna:\n${prompt}\nBuat rencana kerja, urutan, prioritas, ketergantungan antaragen, dan risiko. Jangan mengklaim tugas eksternal selesai.`);
  const report={[managerKey]:manager};
  // Specialists run sequentially so each receives earlier outputs. Every prior agent is represented
  // in a compact index; the most recent output receives a larger detail window.
  for (let i=1;i<d.keys.length;i++) {
    const key=d.keys[i];
    const priorKeys=d.keys.slice(0,i);
    const handoff=buildHandoff(report,priorKeys,priorKeys[priorKeys.length-1]);
    const task=`Brief pengguna:\n${prompt}\n\n${handoff}\n\nTugas spesialis kamu: ${AGENTS[key][2]} Buat deliverable yang bisa langsung diteruskan. Gunakan hasil sebelumnya bila relevan, koreksi ketidakkonsistenan dengan alasan, tandai asumsi/data yang belum ada, dan jangan mengaku melakukan tindakan eksternal.`;
    const item=await safeAgent(env,key,task);
    report[key]=item;
  }
  const ok=Object.values(report).filter(x=>x.success).length;
  const summary=directorBrief(report);
  const review=await safeAgent(env,"victoria",
    `Audit akhir divisi ${d.name}. Brief pengguna: ${clipText(prompt,500)}\nStatus panggilan: ${ok}/10 menghasilkan output, ${10-ok}/10 gagal.\nRingkasan seluruh keluaran agen (setiap agen tercantum):\n${summary}\nAudit kesinambungan antaragen, konsistensi, klaim tanpa bukti, data yang belum tersedia, dan tindakan eksternal yang belum dilakukan. Jangan menyamakan output model dengan deliverable yang sudah tervalidasi. Beri status LAYAK DITINJAU / PARSIAL / GAGAL dan daftar pemeriksaan manusia yang masih diperlukan.`);
  const qualityStatus=!review.success ? "AUDIT_GAGAL" : (ok===10 ? "MENUNGGU_TINJAUAN_MANUSIA" : "PARSIAL");
  return {
    success:ok===10 && review.success,
    executionStatus:ok===10?"SEMUA_PANGGILAN_MODEL_BERHASIL":"ADA_PANGGILAN_MODEL_GAGAL",
    qualityStatus,
    mode,division:d.name,floor:d.floor,director:"Victoria",
    totalAgents:10,completedAgents:ok,failedAgents:10-ok,
    directorReview:review,agents:report,result:review.result,
    executionNote:"Agen dijalankan berurutan. Handoff menyertakan indeks ringkas semua agen sebelumnya dan detail lebih besar dari hasil terbaru. completedAgents hanya menghitung panggilan model yang menghasilkan teks; status ini bukan bukti bahwa klaim telah diverifikasi atau tindakan eksternal (render MP4/publikasi/transaksi) telah dilakukan. Wajib tinjau hasil sebelum digunakan."
  };
}

function assTime(seconds) {
  const cs = Math.max(0, Math.floor(Number(seconds || 0) * 100));
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const c = cs % 100;
  return `${h}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}.${String(c).padStart(2,"0")}`;
}
function assEscape(value) {
  // A transcript token must never inject a new ASS dialogue line or override tag.
  return String(value || "").replace(/[\r\n]+/g," ").replace(/\\/g,"\\\\").replace(/{/g,"\\{").replace(/}/g,"\\}");
}
function buildKaraokeAss(words) {
  const valid = (Array.isArray(words) ? words : [])
    .filter(w => typeof w.text === "string" && Number.isFinite(Number(w.start)) && Number.isFinite(Number(w.end)) && Number(w.end) > Number(w.start))
    .map(w => ({ text: w.text.trim(), start: Number(w.start), end: Number(w.end) }))
    .filter(w => w.text);
  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,58,&H00D95CFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,5,1,5,70,70,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  // 5-6 words per caption beat; preserve word timestamps from STT.
  const lines = [];
  for (let i = 0; i < valid.length; i += 5) {
    const chunk = valid.slice(i, i + 5);
    if (!chunk.length) continue;
    const start = Math.max(0, chunk[0].start - 0.04);
    const end = chunk[chunk.length - 1].end + 0.22;
    let karaoke = "";
    for (const w of chunk) {
      const duration = Math.max(1, Math.round((w.end - w.start) * 100));
      karaoke += `{\\kf${duration}}${assEscape(w.text)} `;
    }
    lines.push(`Dialogue: 0,${assTime(start)},${assTime(end)},Default,,0,0,0,,{\\an5}${karaoke.trim()}`);
  }
  return header + lines.join("\n") + "\n";
}
async function runVoicePipeline(env, body) {
  const text = String(body?.text || "").trim();
  if (!text) throw new Error("Teks narasi tidak boleh kosong.");
  if (text.length > 15000) throw new Error("Teks maksimal 15.000 karakter.");
  const allowedVoices = ["eve","ara","rex","sal","leo"];
  const voice = allowedVoices.includes(String(body?.voice_id || "").toLowerCase())
    ? String(body.voice_id).toLowerCase() : "rex";
  const delivery = String(body?.delivery || "Narator dokumenter Indonesia: suara pria dewasa yang jelas, hangat-tegas, berwibawa, artikulasi natural, tempo sedang-cepat, jeda antarkalimat rapi. Jangan terburu-buru dan jangan terdengar robotik.");
  const ttsRaw = await env.AI.run("xai/grok-tts", {
    text: `${delivery}\n${text}`,
    language: "id",
    voice_id: voice,
    output_format: { codec: "mp3", sample_rate: 44100, bit_rate: 192000 }
  });
  const tts = ttsRaw?.result || ttsRaw;
  const audioUrl = tts?.audio || tts?.url || tts?.audio_url;
  if (!audioUrl || typeof audioUrl !== "string") {
    throw new Error("Model TTS tidak mengembalikan URL audio yang dapat dipakai.");
  }
  const sttRaw = await env.AI.run("xai/grok-stt", {
    url: audioUrl,
    language: "id",
    format: true
  });
  const stt = sttRaw?.result || sttRaw;
  const words = Array.isArray(stt?.words) ? stt.words : [];
  if (!words.length) throw new Error("Audio berhasil dibuat, tetapi model penyelaras kata tidak mengembalikan timestamp. Subtitle belum dapat dinyatakan sinkron.");
  return {
    success: true,
    voice_id: voice,
    language: "id",
    audio_url: audioUrl,
    transcript: stt.text || text,
    duration: Number(stt.duration || 0),
    word_count: words.length,
    words,
    subtitle_ass: buildKaraokeAss(words),
    subtitle_style: {
      mode: "karaoke-word-highlight",
      active_word: "pink",
      inactive_words: "white",
      outline: "black",
      font_size: 58,
      position: "center"
    },
    note: "Audio dibuat oleh Grok TTS dan timestamp kata diperoleh dari Grok STT. Ini menghasilkan audio dan subtitle bertiming; penggabungan ke MP4 tetap memerlukan renderer video."
  };
}


async function runVideoPipeline(env,body){
 const prompt=String(body?.prompt||"").trim();if(!prompt)throw new Error("Prompt visual video tidak boleh kosong.");
 if(prompt.length>3000)throw new Error("Prompt visual maksimal 3.000 karakter.");
 const duration=Number(body?.duration||5);if(!Number.isInteger(duration)||![5,10,15].includes(duration))throw new Error("Durasi klip harus 5, 10, atau 15 detik.");
 const resolution=body?.resolution==="720p"?"720p":"480p",estimatedCostUsd=duration*(resolution==="720p"?0.07:0.05);
 if(body?.confirm_paid!==true)return {success:false,requires_confirmation:true,duration,resolution,estimated_cost_usd:estimatedCostUsd,error:"Persetujuan biaya video belum diberikan."};
 const raw=await env.AI.run("xai/grok-imagine-video",{prompt,aspect_ratio:"9:16",duration,resolution});
 const result=raw?.result||raw,videoUrl=result?.video||result?.url;
 if(typeof videoUrl!=="string"||!videoUrl.startsWith("https://"))throw new Error("Model video tidak mengembalikan URL MP4 yang valid.");
 return {success:true,video_url:videoUrl,format:"mp4",aspect_ratio:"9:16",duration,resolution,estimated_cost_usd:estimatedCostUsd,audio:"native-model-audio",note:"Satu klip MP4 vertikal. Penggabungan dengan narasi TTS terpisah dan subtitle ASS masih membutuhkan renderer/muxer."};
}

function status(env) {
  const aiBindingAvailable = !!env?.AI && typeof env.AI.run === "function";
  const tokenConfigured = typeof env?.VICTORIA_API_TOKEN === "string" && env.VICTORIA_API_TOKEN.length >= 24;
  const dashboardOriginConfigured = typeof env?.DASHBOARD_ORIGIN === "string" && env.DASHBOARD_ORIGIN.trim().length > 0;
  return {
    status:"online",serviceReady:aiBindingAvailable && tokenConfigured,
    readiness:{aiBindingAvailable,tokenConfigured,dashboardOriginConfigured},
    app:"VICTORIA AI — NEXUS ONE",director:"Victoria",totalAgents:40,
    divisions:Object.entries(DIVISIONS).map(([mode,d])=>({
      mode,name:d.name,floor:d.floor,
      agents:d.keys.map(k=>({key:k,name:AGENTS[k][0],task:AGENTS[k][2]}))
    })),
    supportedModes:Object.keys(DIVISIONS),
    note:"40 profil agen tersedia dalam empat divisi: Clipper, Affiliate, Story, dan Forex. Semua endpoint POST memerlukan Bearer token dari secret Cloudflare VICTORIA_API_TOKEN. Akses dashboard sebaiknya melalui Pages Functions proxy; request proxy tidak meneruskan Origin dan tetap dilindungi bearer token. DASHBOARD_ORIGIN tetap digunakan sebagai pembatas bila Worker dipanggil langsung dari browser. Endpoint POST /voice membuat narasi Indonesia dan subtitle ASS bertiming. Endpoint POST /video menghasilkan satu klip MP4 vertikal 9:16 berdurasi 5–15 detik melalui xai/grok-imagine-video dengan biaya pihak ketiga. Penggabungan klip, narasi TTS terpisah, dan subtitle ke video final lebih panjang masih memerlukan renderer/muxer."
  };
}
export default {
  async fetch(request,env) {
    if(request.method==="OPTIONS") {
      if (!originAllowed(request,env)) return new Response(null,{status:403,headers:corsHeaders(request,env)});
      return new Response(null,{status:204,headers:corsHeaders(request,env)});
    }
    if (!originAllowed(request,env)) return response({success:false,error:"Origin dashboard tidak diizinkan. Atur DASHBOARD_ORIGIN pada Worker."},403,request,env);
    const url = new URL(request.url);
    if(request.method==="GET" && url.pathname==="/") return response(status(env),200,request,env);
    if(request.method==="GET" && url.pathname==="/auth-check") {
      const configuredToken=typeof env?.VICTORIA_API_TOKEN==="string" ? env.VICTORIA_API_TOKEN.trim() : "";
      const workerTokenFingerprint=configuredToken ? await tokenFingerprint(configuredToken) : null;
      const authCheck=authorize(request,env);
      if(!authCheck.ok) return response({
        success:false,authenticated:false,error:authCheck.error,
        workerTokenConfigured:!!configuredToken,workerTokenFingerprint
      },authCheck.status,request,env);
      const workerStatus=status(env);
      return response({
        success:true,
        authenticated:true,
        workerTokenConfigured:true,
        workerTokenFingerprint,
        status:workerStatus.status,
        serviceReady:workerStatus.serviceReady,
        readiness:workerStatus.readiness,
        totalAgents:workerStatus.totalAgents,
        supportedModes:workerStatus.supportedModes,
        note:"Pages-to-Worker Bearer authentication was verified."
      },200,request,env);
    }
    if(request.method!=="POST") return response({success:false,error:"Method not allowed"},405,request,env);
    const access=authorize(request,env);
    if(!access.ok) return response({success:false,error:access.error},access.status,request,env);
    if(!env?.AI || typeof env.AI.run!=="function")
      return response({success:false,error:"Workers AI binding bernama AI belum tersedia."},500,request,env);
    try {
      const body=await request.json();
      if(url.pathname==="/video") {
        try {
          const result=await runVideoPipeline(env,body);
          if(result.requires_confirmation) return response(result,402,request,env);
          return response(result,200,request,env);
        } catch(videoError) {
          return response({success:false,error:"Pembuatan klip video gagal.",detail:videoError?.message||String(videoError)},502,request,env);
        }
      }
      if(url.pathname==="/voice") {
        try {
          const result = await runVoicePipeline(env, body);
          return response(result,200,request,env);
        } catch (voiceError) {
          return response({success:false,error:"Pipeline suara/subtitle gagal.",detail:voiceError?.message||String(voiceError)},502,request,env);
        }
      }
      const prompt=body?.prompt;
      if(typeof prompt!=="string" || !prompt.trim())
        return response({success:false,error:"Masukkan prompt terlebih dahulu."},400,request,env);
      if(prompt.length>MAX_PROMPT)
        return response({success:false,error:`Prompt maksimal ${MAX_PROMPT} karakter.`},400,request,env);
      const key=body.agent||body.agentId;
      if(key) {
        if(key!=="victoria" && !AGENTS[key]) return response({success:false,error:"Agen tidak ditemukan: "+key},404,request,env);
        if(prompt.length>MAX_AGENT_INPUT)
          return response({success:false,error:`Prompt agen maksimal ${MAX_AGENT_INPUT} karakter.`},400,request,env);
        return response(await runAgent(env,key,prompt),200,request,env);
      }
      const mode=body.mode==="office"?"affiliate-office":(body.mode||"affiliate-office");
      if(!DIVISIONS[mode]) return response({success:false,error:"Mode kantor tidak dikenal.",supportedModes:Object.keys(DIVISIONS)},400,request,env);
      if(prompt.length>MAX_DIVISION_BRIEF)
        return response({success:false,error:`Brief untuk workflow 10 agen maksimal ${MAX_DIVISION_BRIEF} karakter agar seluruh hasil sebelumnya dapat diteruskan tanpa pemotongan diam-diam.`},400,request,env);
      return response(await runDivision(env,mode,prompt),200,request,env);
    } catch(e) {
      return response({success:false,error:"AI gagal memproses permintaan.",detail:e?.message||String(e)},500,request,env);
    }
  }
};