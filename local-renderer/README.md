# Victoria Local Video Renderer (Windows)

Renderer lokal untuk menggabungkan beberapa klip MP4, audio narasi, subtitle, dan musik latar opsional menjadi satu file MP4 vertikal 9:16.

## Prasyarat

- Windows 10/11 64-bit
- Node.js 18 atau lebih baru
- Koneksi internet saat instalasi pertama (untuk mengunduh paket npm dan binary FFmpeg)

## Cara menjalankan

1. Ekstrak repository Affiliate Creator Studio dari branch integrasi-cerita-pendek-v4.
2. Buka folder local-renderer.
3. Klik dua kali START-RENDERER.bat.
4. Tunggu proses npm install selesai saat pertama kali dijalankan.
5. Buka browser di http://127.0.0.1:8765.
6. Pilih klip MP4 berurutan (disarankan tiga klip 15 detik), audio narasi MP3, dan subtitle ASS/SRT.
7. Musik latar opsional akan dicampur pada volume 14% dari volume narasi.
8. Klik Render MP4 Final 9:16 dan unduh hasilnya.

## Batas dan keamanan

- Server hanya bind ke 127.0.0.1, bukan 0.0.0.0; tidak dibuka ke jaringan publik.
- Tidak membutuhkan API key atau token Cloudflare.
- Maksimal 6 klip, 180 MB per file, dan 500 MB total unggahan.
- Output MP4 H.264/AAC, 720 × 1280, 30 fps.
- Output sementara otomatis dihapus setelah 12 jam atau ketika folder sementara Windows dibersihkan.
- Proses penggabungan adalah cut langsung antar-klip, bukan transisi atau color grading otomatis.
- Audio asli dari klip AI dibuang; audio final memakai narasi TTS dan musik latar opsional.
- Video akan berakhir pada track yang lebih pendek. Pastikan durasi gabungan klip cukup untuk menutup durasi narasi.

## Catatan lisensi

Renderer menggunakan paket ffmpeg-static yang menyertakan FFmpeg. Paket tersebut mencantumkan lisensi GPL-3.0-or-later. Periksa kewajiban lisensi sebelum mendistribusikan ulang paket atau hasil bundel.
