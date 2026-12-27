# design.md: Web Photobooth "Pusaran"

> Acuan: konsep "Vortex" dari Oversight Supply (https://supply.madebyoversight.com/sections/portfolio-vortex).
> Yang diambil dari deskripsi halamannya: tema gelap, 3D/WebGL, kartu melengkung yang berpusar ke titik cahaya, scroll untuk meluncur di dalam terowongan, dan klik kartu untuk membukanya.
> Warna, font, ukuran, dan timing di bawah adalah usulan, bukan hasil pengukuran dari acuan. "Pusaran" adalah nama sementara.

## 1. Ide utama
Foto-strip berpusar menuju satu cahaya, yaitu lampu flash. Pengunjung meluncur masuk, memilih satu strip sebagai template, lalu berfoto. Efek 3D hanya ada di beranda; layar kamera dibuat tenang.

## 2. Warna
| Token | Hex | Pemakaian |
|---|---|---|
| `--void` | `#05060A` | Latar utama |
| `--panel` | `#12141D` | Panel dan bottom sheet |
| `--line` | `#2A2E3D` | Garis pemisah |
| `--text` | `#F3F5FA` | Teks utama |
| `--muted` | `#9BA1B5` | Teks sekunder |
| `--flash` | `#FFF1C9` | Titik cahaya, tombol utama (teks `--void`) |
| `--danger` | `#FF7A7A` | Pesan error |

Warna-warni datang dari foto, bukan dari UI.

## 3. Tipografi
- Judul: **Bricolage Grotesque** 700, `clamp(2.5rem, 7vw, 5.5rem)`, line-height 1.
- Isi dan tombol: **Figtree** 400/600, 16px, line-height 1.5.
- Hitung mundur: Bricolage Grotesque, `40vmin`, angka tabular.

## 4. Spacing dan bentuk
- Skala: 4, 8, 16, 24, 40, 64px.
- Radius: tombol 999px, panel 20px, foto-strip 6px.
- Target sentuh minimal 48px.

## 5. Hero pusaran
- 14 kartu strip foto, dilengkungkan mengikuti silinder, tersusun spiral ke arah cahaya di tengah.
- Kartu makin jauh makin kecil dan redup.
- Scroll menggerakkan kamera masuk ke terowongan.
- Hover atau fokus: kartu terangkat sedikit dan nama template muncul.
- Klik: kartu terlepas dari spiral, menghadap layar, lalu tampil tombol **Pakai template ini**.
- Judul: "Masuk, pose, jepret." Tombol **Mulai foto** selalu terlihat tanpa perlu scroll.

```
┌──────────────────────────────┐
│ Pusaran              Galeri  │
│      ▱   ▱     ▱             │
│   ▱    ▱  ✦  ▱    ▱          │
│      ▱    ▱     ▱            │
│ Masuk, pose, jepret.         │
│ [ Mulai foto ]               │
└──────────────────────────────┘
```

## 6. Alur dan layar
1. **Beranda**: hero pusaran.
2. **Pilih template**: grid datar, pilihan 1, 3, atau 4 foto.
3. **Izin kamera**: jelaskan alasannya sebelum dialog browser muncul.
4. **Kamera**: preview di tengah (mirror), tombol jepret di bawah, timer 3/5/10 detik, indikator "Foto 2 dari 4".
5. **Tinjau**: ulangi per foto, pilih filter (Asli, Hangat, Hitam-putih) dan warna bingkai.
6. **Hasil**: **Unduh foto**, **Bagikan**, **Foto lagi**.

## 7. Komponen
- **Tombol utama**: latar `--flash`, satu per layar.
- **Tombol sekunder**: transparan, garis `--line`.
- **Kartu template**: rasio strip 1:3, status terpilih berupa garis `--flash` 2px dan ikon centang.
- **Bottom sheet**: filter dan bingkai di mobile.

## 8. Gerak
| Momen | Durasi |
|---|---|
| Kartu terlepas dari spiral | 700ms, `cubic-bezier(.2,.8,.2,1)` |
| Flash saat jepret | 150ms, satu kali |
| Perpindahan layar | 250ms fade |

`prefers-reduced-motion`: pusaran diganti grid statis, flash diganti garis tepi yang menyala.

## 9. Responsif dan performa
- Di bawah 768px: 8 kartu, spiral lebih rapat, kontrol di zona jempol.
- Muat 3D secara lazy; tekstur kartu WebP maksimal 512px lebar.
- Batasi pixel ratio ke 2 dan hentikan render saat hero tidak terlihat.
- Tanpa WebGL: tampilkan grid statis.

## 10. Aksesibilitas dan error
- Semua kartu bisa dipilih lewat keyboard; fokus terlihat jelas.
- Hitung mundur diumumkan lewat `aria-live`.
- Kamera ditolak: "Kamera belum diizinkan. Aktifkan lewat ikon di bilah alamat, lalu coba lagi."
- Kamera tidak ada: tawarkan **Unggah foto**.
- Foto diproses di perangkat dan tidak diunggah ke server.

## 11. Teknis (usulan)
Vite + React, Three.js (react-three-fiber), GSAP ScrollTrigger, `getUserMedia` (wajib HTTPS), Canvas untuk menyusun strip dan ekspor PNG.
