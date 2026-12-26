# Affiliate Creator Studio

Dashboard mobile-first untuk Affiliate dan Story Studio. Data produk, konten, serta transaksi tetap tersimpan lokal di browser pada key `acs_v1`.

## Divisi

- **Affiliate Empire** — 10 profil kerja untuk riset, strategi, naskah, SEO, publishing, dan analitik.
- **Story Studio** — 10 profil kerja untuk ide, konsep, naskah, kontinuitas, hook, storyboard, visual prompt, narasi, dan publikasi.
- **Clipper Command** dan **Forex Quantum** — dipertahankan dari backend yang ada.

Story Studio menghasilkan paket ide/naskah/storyboard dari 10 agen. Endpoint suara membuat narasi bahasa Indonesia dan file subtitle ASS bertiming. Endpoint video menghasilkan klip MP4 vertikal 9:16 berdurasi 5–15 detik. Dashboard menyediakan batch 3 × 15 detik untuk produksi 45 detik (dengan persetujuan biaya terpisah). Folder `local-renderer/` menyediakan renderer Windows berbasis FFmpeg untuk menggabungkan klip, narasi, subtitle, dan musik opsional menjadi satu MP4 final.

> Batch video menghasilkan tiga file MP4 terpisah. File final baru ada setelah file tersebut diunduh dan dirender melalui aplikasi lokal di Windows; dashboard tidak mengklaim satu MP4 final telah selesai sebelum proses itu berhasil.

## Arsitektur

- `index.html` — dashboard. Data lokal memakai `acs_v1`.
- `functions/` — Cloudflare Pages Functions sebagai same-origin proxy. Bearer token tidak dikirim ke browser dan tidak ditanam ke HTML.
- `worker/src/index.js` — sumber backend Victoria AI.
- `worker/wrangler.jsonc` — konfigurasi Wrangler dan Workers AI binding.

## Deployment yang diperlukan

### 1. Cloudflare Pages (Preview dan Production)

Repository harus dideploy sebagai Cloudflare Pages project dengan Functions folder aktif. Branch `integrasi-cerita-pendek` menggunakan Preview deployment; branch `main` tetap production.

Di **Pages → Settings → Variables and Secrets**, pada environment Preview tambahkan secret bernama:

`VICTORIA_API_TOKEN`

Gunakan nilai acak rahasia yang sama dengan secret pada Worker. Tambahkan pada environment Preview terlebih dahulu. Tambahkan ke Production setelah perubahan disetujui untuk dirilis. Jangan letakkan token di HTML, GitHub, atau chat.

### 2. Cloudflare Worker Preview

Hubungkan Worker yang sudah ada melalui **Workers & Pages → affiliate-ai-backend → Settings → Builds → Connect**. Pilih repository ini, production branch `main`, root directory `worker`, dan aktifkan Preview builds. Cloudflare akan memakai Worker Preview untuk branch non-`main`; jangan mengubah produksi saat pengujian.

Pada Worker Preview, pastikan binding **Workers AI** bernama `AI` dan set secret `VICTORIA_API_TOKEN`. Ambil Preview URL dari tab Previews.

Pada Cloudflare Pages environment Preview, set secret `VICTORIA_API_TOKEN` dengan nilai yang sama dan variable `VICTORIA_WORKER_BASE_URL` dengan URL Worker Preview tanpa path. Pages Functions meneruskan token dari server-side. Jangan commit token. Langkah rinci ada di `worker/DEPLOY.md`.

### 3. Uji

Buka Preview deployment dan gunakan tombol **Periksa koneksi AI** pada Story Studio. Status kesiapan memeriksa binding AI dan secret Worker. Setelah itu uji satu brief Story; baru uji TTS dan klip video secara terpisah. Video berbayar memerlukan persetujuan pengguna di dashboard.

## Perkiraan biaya video

Tarif yang tercantum pada katalog Cloudflare untuk `xai/grok-imagine-video` adalah US$0,05/detik pada 480p dan US$0,07/detik pada 720p. Tarif/provider dapat berubah; periksa penggunaan dan tagihan Cloudflare sebelum produksi. TTS/STT, storage, dan layanan render tambahan dapat memiliki biaya terpisah.

## Keamanan

- Tidak ada token/API key di `index.html`.
- Semua panggilan browser menuju `/api/*` pada origin Pages yang sama.
- Pages Functions meneruskan request ke Worker dengan Bearer token dari secret server-side.
- Jangan kirim atau commit password, API token, maupun rahasia provider.

## Preview environment activation

After changing Cloudflare Pages Preview variables or secrets, trigger a new deployment from `integrasi-cerita-pendek`; Pages applies those values to the next deployment. Keep Production variables and the `main` branch unchanged while testing.
## Preview deployment refresh

A new commit on `integrasi-cerita-pendek` triggers Cloudflare Pages Preview to load the current Preview variables and secrets. Do not merge this branch into `main` until the Preview checks pass.
## Fresh isolated Worker Preview

This branch exists to create a new Cloudflare Worker Preview after the Previews Base secret was configured. Cloudflare copies Previews Base secrets only when a Preview is first created; this branch must use its own Worker Preview URL and must not modify Production.
## Refresh Pages Preview for Worker V2

Cloudflare Pages Preview must be redeployed after changing `VICTORIA_WORKER_BASE_URL` so Pages Functions use the new isolated Worker Preview URL. Keep Production settings and `main` unchanged.
## Reload Pages Preview secrets

This commit refreshes the Cloudflare Pages Preview deployment after updating the Preview `VICTORIA_API_TOKEN` secret. The Production environment and `main` branch remain unchanged.
## Refresh Pages Preview for secret-bearing Worker deployment

The Pages Preview must be redeployed after changing `VICTORIA_WORKER_BASE_URL` to the exact Workers Preview deployment URL that Wrangler returned after `preview secret put`. Do not change Production.
## Pages Preview targets Worker Preview V3

The Cloudflare Pages Preview variable `VICTORIA_WORKER_BASE_URL` must point to the branch Preview URL `https://integrasi-cerita-pendek-v3-affiliate-ai-backend.mohd-ongki27.workers.dev`. Redeploy Pages Preview after changing this variable. Keep Production unchanged.
## Refresh Pages Preview to use verified Worker V4

Cloudflare Pages Preview is configured to use the verified Worker Preview V4 URL. Redeploy this branch so Pages Functions load the updated `VICTORIA_WORKER_BASE_URL`. Keep Production unchanged.

## Produksi video 45 detik

1. Jalankan 10 agen Story Studio dan tinjau hasilnya.
2. Periksa naskah, lalu buat audio narasi dan subtitle ASS bertiming. Unduh file audio MP3 dan subtitle.
3. Pada bagian produksi video, pilih 480p atau 720p. Batch video membuat tiga klip 15 detik; setujui estimasi biaya di dashboard sebelum memulai. Harga yang tampil adalah estimasi model/provider dan dapat berubah.
4. Unduh ketiga klip MP4. Ekstrak repository, buka `local-renderer`, lalu jalankan `START-RENDERER.bat` pada Windows.
5. Buka `http://127.0.0.1:8765`, unggah klip dalam urutan 1–3, audio narasi, subtitle, dan musik opsional. Klik Render MP4 Final dan periksa hasil sebelum publikasi.

Renderer berjalan di localhost dan tidak menggunakan token Cloudflare. Ia menggunakan FFmpeg lokal; dependensi binary diunduh saat instalasi pertama. Lihat `local-renderer/README.md` untuk batas file dan detail proses.
