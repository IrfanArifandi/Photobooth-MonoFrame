# MonoFrame — Web Photobooth

Web photobooth modern berbasis browser dengan konsep terowongan 3D (**MonoFrame**), dilengkapi dashboard interaktif, 6 template kolase & strip siap pakai, dan pemrosesan subjek pop-out lokal. Semua foto diproses langsung di perangkat Anda menggunakan Canvas API + MediaPipe dan **tidak pernah diunggah ke server**.

## Fitur utama

- **Beranda Terowongan 3D & Dashboard Interaktif**: Hero 3D WebGL (React Three Fiber + Three.js + GSAP ScrollTrigger) dengan fallback grid statis otomatis, dilanjutkan dashboard berisi ringkasan fitur, koleksi 6 template berfilter, playground **Coba Langsung** (uji warna bingkai & filter real-time), panduan 3 langkah, dan galeri terbaru.
- **6 Template Kurasi (2, 3, 4, & 5 foto)**:
  1. **About You** (4 foto · *Film 35mm*) — Strip film hitam-putih di atas kolase koran & piringan vinyl.
  2. **Fool For You** (3 foto · *Dual Strip*) — Dua strip miring berpasangan warna kontras dengan gelombang suara.
  3. **Galeri Semua** (2 foto · *Pop-out*) — Dua kartu melayang ala galeri `Tahun · Bulan · Semua` dengan efek subjek keluar bingkai (MediaPipe Selfie Segmenter lokal).
  4. **Red String** (5 foto · *Vintage*) — Polaroid & kartu `KUNST 1979` di papan kliping koran, terhubung benang merah & pushpin 3D.
  5. **Double Strip** (4 foto · *Rangkap 2*) — Strip studio rangkap `2×4` (bisa diganti ke 1 strip) dengan vinyl, klip binder, dan cap bibir.
  6. **Another Day** (3 foto · *Scrapbook*) — Kartu jepitan klip di atas latar ruang blur dengan efek subjek pop-out di kartu depan.
- **5 Warna Bingkai & 3 Filter Analog**: Pilih **Film Gelap**, **Merah Wine**, **Krem Hangat**, **Putih Galeri**, atau **Kertas Koran** serta filter **Asli**, **Hangat**, atau **Hitam-putih** yang langsung diterapkan di seluruh template.
- **Kamera Browser & Unggah Foto**: Preview cermin (mirror), timer **3 / 5 / 10 detik**, countdown tabular dengan `aria-live`, flash 150ms, ganti kamera depan/belakang, dan unggah foto per slot maupun sekaligus.
- **Responsif Mobile & Desktop**: Header solid otomatis saat di-scroll, grid 2 kolom ringkas, filter swipe horizontal, sticky action bar tipis, bottom sheet Filter/Bingkai di mobile, serta dukungan `safe-area-inset`.
- **Hasil & Galeri Lokal**: Ekspor PNG resolusi penuh via Canvas, tombol **Unduh foto**, **Bagikan** (Web Share API dengan fallback unduh), dan **Galeri** lokal berbasis `IndexedDB`.

## Menjalankan secara lokal

Persyaratan: Node.js 20+ dan npm.

```bash
npm install
npm run dev
```

Buka URL yang tampil di terminal (biasanya `http://localhost:5173`).

> Catatan: Browser hanya mengizinkan akses kamera (`getUserMedia`) pada `localhost` atau situs **HTTPS**.

## Build produksi

```bash
npm run typecheck
npm run build
npm run preview
```

## Deploy ke Vercel

1. Login ke [vercel.com](https://vercel.com) menggunakan akun GitHub Anda.
2. Klik **Add New → Project**, lalu impor repositori `IrfanArifandi/Photobooth-MonoFrame`.
3. Konfigurasi otomatis terbaca dari `vercel.json`:
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Klik **Deploy**. Vercel otomatis menyediakan HTTPS sehingga kamera (`getUserMedia`) langsung bekerja di desktop maupun mobile.

## Struktur singkat

```text
public/
  favicon.png              # Icon tab browser MonoFrame
  mediapipe/               # WASM & model selfie_segmenter.tflite lokal
src/
  assets/
    monoframe-logo.png     # Logo emblem MonoFrame (transparan)
    sample-*.jpg           # Foto sampel pratinjau template
  components/
    Header.tsx             # Header solid saat scroll, logo MonoFrame & tombol Galeri
    VortexHero.tsx         # Pembungkus hero 3D & modal pratinjau kartu
    VortexScene.tsx        # Terowongan 3D WebGL (React Three Fiber + Three.js)
    StaticVortexGrid.tsx   # Fallback non-WebGL / prefers-reduced-motion
    HomeDashboard.tsx      # Dashboard beranda, koleksi template & playground interaktif
    TemplatePicker.tsx     # Layar pilih template (2, 3, 4, 5 foto)
    CameraPermission.tsx   # Penjelasan izin kamera & error fallback
    CameraCapture.tsx      # Layar kamera, timer, countdown, flash
    ReviewEditor.tsx       # Tinjau foto, filter, bingkai, bottom sheet mobile
    ResultView.tsx         # Ekspor PNG, unduh, bagikan, simpan ke galeri
    GalleryView.tsx        # Galeri lokal berbasis IndexedDB
    StripArtwork.tsx       # Pratinjau mini canvas 9:16
  lib/
    templates.ts           # Definisi 6 template, 3 filter, dan 5 warna bingkai
    canvasExport.ts        # Renderer Canvas 9:16 untuk semua 6 template & ekspor PNG
    personCutout.ts        # Segmentasi subjek lokal via MediaPipe Tasks Vision
    stripTextures.ts       # Generator tekstur WebGL strip kartu
    galleryStore.ts        # Penyimpanan IndexedDB lokal
    webgl.ts               # Deteksi WebGL & preferensi reduced motion
```

## Privasi

Semua pemrosesan gambar (termasuk segmentasi subjek MediaPipe) dan penyimpanan galeri dilakukan 100% lokal di browser pengguna. Tidak ada backend, tidak ada pelacak pihak ketiga, dan foto tidak pernah keluar dari perangkat Anda.
