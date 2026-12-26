# Deploy dan uji Victoria Worker dengan Preview

Worker dideploy terpisah dari Cloudflare Pages. Gunakan Preview agar Worker produksi tidak berubah.

## Hubungkan Worker yang sudah ada ke GitHub

1. Cloudflare Dashboard → **Workers & Pages** → pilih Worker `affiliate-ai-backend`.
2. Buka **Settings → Builds → Connect**.
3. Pilih repository `mohdongki/affiliate-creator-studio`.
4. Atur **Production branch** = `main`.
5. Atur **Root directory** = `worker`.
6. Aktifkan Preview builds untuk branch selain `main`.
7. Pastikan nama Worker pada Cloudflare cocok dengan `name` di `wrangler.jsonc` (`affiliate-ai-backend`).
8. Simpan koneksi. Branch `integrasi-cerita-pendek` akan membuat Worker Preview; branch `main` tetap menjadi deployment produksi.

Lihat **Deployments → Previews** pada Worker untuk mendapatkan Preview URL. Builds Cloudflare menggunakan `npx wrangler preview` secara default untuk branch non-production.

## Secret dan binding pada Worker Preview

- Pastikan binding Workers AI bernama `AI` tersedia.
- Di Preview settings, set secret `VICTORIA_API_TOKEN` dengan nilai acak kuat.
- Jangan masukkan token ke Wrangler JSON, source code, atau GitHub.

## Arahkan Pages Preview ke Worker Preview

Pada Cloudflare Pages project → **Settings → Variables and Secrets** → environment **Preview**, atur:
- Secret `VICTORIA_API_TOKEN`: nilai yang sama persis dengan secret pada Worker Preview.
- Variable `VICTORIA_WORKER_BASE_URL`: Preview URL Worker yang didapat dari tab Previews, tanpa path tambahan.

Pages Functions akan mengirim bearer token dari secret server-side. Token tidak pernah dikirim ke browser.

## Pengujian

Buka Preview Pages dari branch `integrasi-cerita-pendek`. Pada Story Studio, gunakan tombol **Periksa koneksi AI**, lalu uji pembentukan naskah, suara/subtitle, dan klip video secara terpisah.

Jangan mengubah Production branch atau secret Production sampai Preview lolos pengujian dan disetujui untuk dirilis.
## Preview secret base refresh

A fresh Worker Preview deployment is required after updating the Wrangler Preview base-config secret so this preview inherits the current `VICTORIA_API_TOKEN`. Keep Production unchanged.
## Fresh Preview created from Base secrets

This branch is intentionally new. Cloudflare copies the Worker Previews Base secrets when this Preview is first created. Do not point Pages to an older Worker Preview deployment. After the first successful Worker Preview build, use that Preview's exact workers.dev URL in the Pages Preview variable `VICTORIA_WORKER_BASE_URL`.
## Preview V4 created after latest Preview Base secret update

This branch is a newly created Worker Preview after updating the Worker Previews Base secret `VICTORIA_API_TOKEN`. Cloudflare must create this Preview after the Base secret update so the new Preview inherits that secret. Use the branch Preview URL from the Worker build log in Pages Preview `VICTORIA_WORKER_BASE_URL`. Keep Production and `main` unchanged.
