<div align="center">

<img src="src/assets/monoframe-logo.png" alt="MonoFrame Logo" width="108" />

# MonoFrame — Web Photobooth

**Masuk, pose, jepret.**  
Web photobooth modern berbasis browser dengan terowongan 3D WebGL, 6 template kolase 9:16, kustomisasi bingkai & filter analog real-time, serta efek *pop-out* subjek yang diproses **100% lokal di perangkat Anda**.

[![Live Demo](https://img.shields.io/badge/Live_Demo-mono--frame--photobooth.vercel.app-FFF1C9?style=for-the-badge&logo=vercel&logoColor=05060A&labelColor=12141D)](https://mono-frame-photobooth.vercel.app/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-Photobooth--MonoFrame-E6E9F0?style=for-the-badge&logo=github&logoColor=05060A&labelColor=12141D)](https://github.com/IrfanArifandi/Photobooth-MonoFrame)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=05060A&labelColor=12141D)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white&labelColor=12141D)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-FFFFFF?style=for-the-badge&logo=threedotjs&logoColor=white&labelColor=12141D)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white&labelColor=12141D)](https://vite.dev/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-On--Device_AI-00A8E8?style=for-the-badge&labelColor=12141D)](https://developers.google.com/mediapipe)

[**Buka Live Demo ↗**](https://mono-frame-photobooth.vercel.app/) · [**Koleksi Template**](#koleksi-6-template) · [**Bukti Proyek**](#bukti-proyek-screenshots--verifikasi-live) · [**Arsitektur & Alur**](#alur-aplikasi) · [**Jalankan Lokal**](#menjalankan-secara-lokal)

</div>

---

<div align="center">
  <img src="docs/screenshots/desktop-hero.png" alt="MonoFrame 3D Vortex Hero — Live di Vercel" width="100%" />
  <br />
  <sub><em>Beranda terowongan 3D WebGL di <a href="https://mono-frame-photobooth.vercel.app/">mono-frame-photobooth.vercel.app</a> — gulir untuk menjelajah 6 template & dashboard interaktif.</em></sub>
</div>

---

## Ringkasan Singkat

| Aspek | Detail |
| :--- | :--- |
| **Status** | Live di Produksi (Vercel Edge) |
| **URL Produksi** | [https://mono-frame-photobooth.vercel.app/](https://mono-frame-photobooth.vercel.app/) |
| **Output Ekspor** | PNG resolusi tinggi rasio `9:16` (`1080×1920`) |
| **Template & Kustomisasi** | `6` template · `5` warna bingkai · `3` filter analog |
| **Pemrosesan AI & Privasi** | MediaPipe Selfie Segmenter on-device (WASM + TFLite lokal) · **0 upload server** |
| **Penyimpanan** | Galeri otomatis lokal via `IndexedDB` |

---

## Koleksi 6 Template

<div align="center">
  <img src="docs/screenshots/templates-showcase.jpg" alt="Showcase 6 Template MonoFrame 9:16" width="100%" />
</div>

| # | Template | Slot | Badge | Default | Karakter Visual |
| :-: | :--- | :-: | :--- | :--- | :--- |
| 1 | **About You** | `4 foto` | `Film 35mm` | `Film Gelap` · `Hitam-putih` | Strip film 35mm hitam-putih di atas kolase koran & piringan vinyl dengan timestamp vertikal. |
| 2 | **Fool For You** | `3 foto` | `Dual Strip` | `Merah Wine` · `Asli` | Dua strip miring warna kontras (burgundy & krem) lengkap dengan kode gelombang musik. |
| 3 | **Galeri Semua** | `2 foto` | `Pop-out` | `Putih Galeri` · `Asli` | Dua kartu melayang ala galeri `Tahun · Bulan · Semua` dengan **efek subjek keluar bingkai** (MediaPipe lokal). |
| 4 | **Red String** | `5 foto` | `Vintage` | `Krem Hangat` · `Hangat` | Lima bingkai polaroid & kartu vintage (`KUNST 1979`) di papan kliping koran, terhubung benang merah & pushpin 3D. |
| 5 | **Double Strip** | `4 foto` | `Rangkap 2` | `Merah Wine` · `Asli` | Strip studio rangkap `2×4` (mendukung toggle 1/2 strip) dengan piringan vinyl, klip kertas & cap bibir. |
| 6 | **Another Day** | `3 foto` | `Scrapbook` | `Putih Galeri` · `Asli` | Tiga kartu jepitan klip perak di atas latar ruang blur dengan **efek subjek pop-out** pada kartu depan. |

> Semua template mendukung **5 Warna Bingkai** (`Film Gelap`, `Merah Wine`, `Krem Hangat`, `Putih Galeri`, `Kertas Koran`) dan **3 Filter Analog** (`Asli`, `Hangat`, `Hitam-putih`).

---

## Bukti Proyek (Screenshots & Verifikasi Live)

Seluruh tangkapan layar berikut diambil langsung dari deployment produksi **[mono-frame-photobooth.vercel.app](https://mono-frame-photobooth.vercel.app/)** (bukan mockup statis).

### 1. Dashboard & Koleksi Template — Desktop (`1440×900`)
Filter berdasarkan jumlah foto (`Semua`, `2`, `3`, `4`, `5`), lengkap dengan pratinjau live dan metadata warna bingkai/filter default.
<div align="center">
  <img src="docs/screenshots/desktop-templates.png" alt="Dashboard Koleksi Template MonoFrame Desktop" width="100%" />
</div>

### 2. Playground Kustomisasi Real-Time — Desktop (`1440×900`)
Uji kombinasi template, 5 warna bingkai, dan 3 filter analog secara langsung sebelum membuka kamera — lalu lanjutkan dengan tombol **Gunakan kombinasi ini**.
<div align="center">
  <img src="docs/screenshots/desktop-playground.png" alt="Playground Coba Langsung MonoFrame Desktop" width="100%" />
</div>

### 3. Tampilan Mobile Responsif (`390×844` @ 2× DPR)
Grid 2 kolom ringkas, filter *swipe* horizontal, header solid otomatis saat di-scroll, serta kontrol playground yang nyaman di satu tangan.
<div align="center">
  <table>
    <tr>
      <td align="center" width="50%">
        <img src="docs/screenshots/mobile-templates.png" alt="Tampilan Mobile Koleksi Template" width="290" />
        <br />
        <sub><em>Koleksi Template (2 kolom)</em></sub>
      </td>
      <td align="center" width="50%">
        <img src="docs/screenshots/mobile-playground.png" alt="Tampilan Mobile Playground Coba Langsung" width="290" />
        <br />
        <sub><em>Playground Coba Langsung</em></sub>
      </td>
    </tr>
  </table>
</div>

### 4. Bukti Verifikasi Deployment & Build Produksi

Dicek langsung terhadap endpoint produksi dan source repository pada commit `7632ec5` (`27 Desember 2026`):

| Pemeriksaan | Target / Endpoint | Hasil |
| :--- | :--- | :--- |
| **Live Site Status** | `https://mono-frame-photobooth.vercel.app/` | `HTTP 200 OK` (Vercel Edge `sin1`) |
| **Favicon** | `/favicon.png` | `HTTP 200 OK` (`21,591 bytes`) |
| **Model Segmentasi AI** | `/mediapipe/selfie_segmenter.tflite` | `HTTP 200 OK` (`249,537 bytes`) |
| **WASM Runtime (JS)** | `/mediapipe/wasm/vision_wasm_internal.js` | `HTTP 200 OK` (`345,233 bytes`) |
| **WASM Runtime (Binary)** | `/mediapipe/wasm/vision_wasm_internal.wasm` | `HTTP 200 OK` (`13,793,926 bytes`) |
| **Camera Permission Header** | `Permissions-Policy` | `camera=(self), microphone=()` |
| **Security Headers** | `HSTS` · `X-Content-Type-Options` · `Referrer-Policy` | Aktif (`nosniff`, `strict-origin-when-cross-origin`, HSTS preload) |
| **TypeScript Check** | `npm run typecheck` (`tsc --noEmit`) | `Exit 0` (0 error) |
| **Production Build** | `npm run build` (`tsc && vite build`) | `Exit 0` (`2,306 modules`, `11.87s`) |
| **Kesamaan Bundle Live vs Lokal** | Chunk JS & CSS hasil build | **Cocok identik** (lihat detail di bawah) |

<details>
<summary><strong>Lihat rincian hash bundle produksi (bukti parity live ↔ repo)</strong></summary>

Hash file pada HTML live di `https://mono-frame-photobooth.vercel.app/` identik dengan output lokal `npm run build`:

```text
dist/index.html                            1.49 kB │ gzip:   0.72 kB
dist/assets/index-hC8wtXmf.css            36.90 kB │ gzip:   6.90 kB  ← Live match
dist/assets/react-Y2urkfG6.js              3.97 kB │ gzip:   1.44 kB  ← Live match
dist/assets/VortexScene-D5Wrk6UC.js        6.43 kB │ gzip:   2.97 kB
dist/assets/gsap-I1jVCVBc.js              70.47 kB │ gzip:  27.67 kB  ← Live match
dist/assets/vision_bundle-DsHi3bHm.js    167.12 kB │ gzip:  51.09 kB
dist/assets/index-CbpAsSwH.js            345.45 kB │ gzip: 110.07 kB  ← Live match
dist/assets/three-BCFqF1Xn.js            955.22 kB │ gzip: 257.16 kB  ← Live match
```

</details>

---

## Alur Aplikasi

```mermaid
flowchart LR
    A["VortexHero (3D WebGL)"] --> B["HomeDashboard & Playground"]
    A --> C["TemplatePicker (2-5 foto)"]
    B --> D["CameraPermission"]
    C --> D
    D --> E["CameraCapture / Unggah Foto"]
    E --> F["ReviewEditor (Filter, Bingkai, Cutout AI)"]
    F --> G["ResultView (Ekspor PNG 1080x1920)"]
    G --> H["GalleryView (IndexedDB Lokal)"]
```

---

## Fitur Utama

- **Terowongan 3D WebGL Interaktif**: Dibangun dengan React Three Fiber, Three.js, dan GSAP ScrollTrigger. Kartu strip melengkung berpusar menuju cahaya flash, lengkap dengan fallback otomatis ke grid statis jika WebGL tidak tersedia atau `prefers-reduced-motion` aktif.
- **Segmentasi Subjek *Pop-out* On-Device**: Model **MediaPipe Selfie Segmenter** (`selfie_segmenter.tflite`, ~249 KB) dan WASM dibundel lokal di `public/mediapipe/` dengan fallback GPU → CPU otomatis, memotong subjek tanpa mengirim gambar ke server eksternal.
- **Kamera Browser & Unggah Foto**: Preview cermin (*mirror*), timer **3 / 5 / 10 detik**, hitung mundur tabular dengan `aria-live="polite"`, efek flash **150ms**, ganti kamera depan/belakang, serta opsi unggah foto per slot.
- **Editor Tinjau Fleksibel**: Ulangi atau ganti foto per slot, ubah filter analog, warna bingkai, mode rangkap (khusus *Double Strip*), dan judul bawah strip dengan dukungan bottom sheet di layar mobile.
- **Ekspor PNG Tajam & Galeri Lokal**: Render Canvas `9:16` resolusi tinggi (`1080×1920`), tombol **Unduh foto**, **Bagikan** (Web Share API + fallback unduh otomatis), dan penyimpanan **Galeri** otomatis di `IndexedDB`.

---

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Framework & Language** | React 19, TypeScript 5.8, Vite 7 |
| **3D & Animasi** | Three.js, React Three Fiber, GSAP ScrollTrigger |
| **On-Device AI / Cutout** | `@mediapipe/tasks-vision` (WASM + Selfie Segmenter) |
| **Rendering & Storage** | HTML5 Canvas API, `getUserMedia`, IndexedDB |
| **Icons & Typography** | Lucide React, Bricolage Grotesque, Figtree, Playfair Display, Great Vibes |
| **Deployment** | Vercel (HTTPS otomatis untuk izin kamera browser) |

---

## Menjalankan Secara Lokal

**Persyaratan:** Node.js 20+ dan npm.

```bash
git clone https://github.com/IrfanArifandi/Photobooth-MonoFrame.git
cd Photobooth-MonoFrame
npm install
npm run dev
```

Buka `http://localhost:5173` di browser Anda.

> Catatan: Browser hanya mengizinkan akses kamera (`getUserMedia`) melalui `localhost` atau origin **HTTPS**.

### Build & Typecheck

```bash
npm run typecheck
npm run build
npm run preview
```

---

## Struktur Proyek

```text
├── docs/screenshots/            # Bukti screenshot live dari Vercel untuk README
├── public/
│   ├── favicon.png              # Favicon MonoFrame
│   └── mediapipe/               # WASM & model selfie_segmenter.tflite lokal
├── src/
│   ├── assets/
│   │   ├── monoframe-logo.png   # Logo emblem MonoFrame
│   │   └── sample-*.jpg         # Foto sampel pratinjau template
│   ├── components/
│   │   ├── Header.tsx           # Navigasi solid otomatis saat scroll
│   │   ├── VortexHero.tsx       # Pembungkus hero 3D & modal pratinjau
│   │   ├── VortexScene.tsx      # Scene 3D WebGL (React Three Fiber)
│   │   ├── StaticVortexGrid.tsx # Fallback non-WebGL / reduced motion
│   │   ├── HomeDashboard.tsx    # Dashboard, filter 6 template & playground
│   │   ├── TemplatePicker.tsx   # Halaman pilih template (2–5 foto)
│   │   ├── CameraPermission.tsx # Layar izin kamera & fallback error
│   │   ├── CameraCapture.tsx    # Kamera, timer, countdown & flash
│   │   ├── ReviewEditor.tsx     # Editor filter, bingkai & bottom sheet mobile
│   │   ├── ResultView.tsx       # Ekspor PNG, unduh & bagikan
│   │   ├── GalleryView.tsx      # Galeri lokal berbasis IndexedDB
│   │   └── StripArtwork.tsx     # Komponen pratinjau canvas 9:16
│   └── lib/
│       ├── templates.ts         # Definisi 6 template, 5 bingkai & 3 filter
│       ├── canvasExport.ts      # Renderer Canvas 9:16 & ekspor PNG
│       ├── personCutout.ts      # Segmentasi subjek MediaPipe on-device
│       ├── stripTextures.ts     # Tekstur kartu untuk terowongan 3D
│       ├── galleryStore.ts      # Persistensi IndexedDB lokal
│       └── webgl.ts             # Deteksi WebGL & reduced motion
├── vercel.json                  # Konfigurasi header & rewrite Vercel
└── vite.config.ts
```

---

## Privasi & Keamanan

Semua pemrosesan foto — mulai dari pengambilan kamera, penerapan filter, segmentasi subjek MediaPipe, hingga penyimpanan galeri (`IndexedDB`) — berjalan **100% di sisi klien (browser)**. Tidak ada backend, tidak ada pelacak pihak ketiga, dan foto tidak pernah keluar dari perangkat pengguna. Header `Permissions-Policy: camera=(self), microphone=()` memastikan mikrofon selalu dinonaktifkan dan kamera hanya dapat diakses oleh origin aplikasi sendiri.

---

<div align="center">

Dibuat oleh [**Irfan Arifandi**](https://github.com/IrfanArifandi) · Live di [**mono-frame-photobooth.vercel.app**](https://mono-frame-photobooth.vercel.app/)

</div>
