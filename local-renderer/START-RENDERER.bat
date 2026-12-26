@echo off
setlocal
cd /d "%~dp0"
title Victoria Local Video Renderer

echo ============================================
echo   VICTORIA LOCAL VIDEO RENDERER
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js tidak ditemukan. Instal Node.js LTS terlebih dahulu.
  pause
  exit /b 1
)

if not exist "node_modules\ffmpeg-static\ffmpeg.exe" (
  echo Mengunduh dependensi renderer dan FFmpeg...
  call npm.cmd install
  if errorlevel 1 (
    echo.
    echo Instalasi gagal. Periksa koneksi internet dan coba lagi.
    pause
    exit /b 1
  )
)

echo.
echo Memulai renderer lokal...
echo Browser: http://127.0.0.1:8765
echo Tekan Ctrl+C untuk menghentikan.
echo.
call npm.cmd start
pause
