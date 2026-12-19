# Changelog

Semua perubahan penting pada **Rupa Studio** dicatat di dokumen ini. Format mengacu pada [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-19

### Bahasa Indonesia
Rilis stabil pertama **Rupa Studio** — siap digunakan lokal maupun live di GitHub Pages (`github.io`).

#### Fitur Baru
- **Tema Obsidian & Lime** kontras tinggi dengan monogram **R** geometris dan favicon SVG.
- **Galeri Proyek Tersimpan (Cloud & Lokal)** dengan *thumbnail* pratinjau, simpan/simpan salinan, buka, ubah nama, dan hapus proyek multi-slide.
- **Brand Kit & Swatch Kustom**: simpan hingga 24 warna brand, *eyedropper*, font utama/sekunder, dan logo siap sisip ke kanvas.
- **Ekspor Carousel Lengkap**: unduh slide aktif, semua slide terpisah, satu file **ZIP**, atau **PDF** multi-halaman (PNG/JPG/WebP).
- **Efek Teks Melengkung (Curved Text)**: slider lengkungan penuh dari `-360°` hingga `+360°` untuk judul melingkar.
- **Template Layout 2×2 & Template Saya**: pratinjau grid 2×2 lega serta simpan layout teks, bentuk, dan latar kanvas buatan sendiri.
- **Elemen JPG/PNG/WebP Tersimpan**: unggah elemen gambar untuk dipakai kembali di berbagai desain dengan sinkronisasi Firebase Firestore.
- **Peningkatan Pengeditan Kanvas**: grup/ungrup layer (`Ctrl+G` / `Ctrl+Shift+G`), copy-paste antar slide (`Ctrl+C`/`X`/`V`), ubah nama layer langsung, menu klik kanan kanvas, dan tombol terapkan latar ke semua slide.
- **Siap GitHub Pages & Otomasi Rilis**: base path relatif (`./`), katalog Google Fonts statis *build-time* + fallback bawaan, workflow *auto-deploy* GitHub Pages, dan workflow rilis otomatis dari tag `v*`.

### English
First stable release of **Rupa Studio** — ready for local use and live hosting on GitHub Pages (`github.io`).

#### Highlights
- **Obsidian & Lime studio UI** with custom geometric lime **R** monogram and SVG favicon.
- **Saved Projects Gallery (Cloud & Local)** with preview thumbnails, save/save-copy, open, rename, and delete for multi-slide decks.
- **Brand Kit & Custom Swatches** supporting up to 24 saved colors, browser `EyeDropper`, primary/secondary Google Fonts, and quick-insert logo.
- **Flexible Carousel Export**: active slide, individual files, single **ZIP** archive, or multi-page **PDF** (PNG/JPG/WebP).
- **Curved Text (±360°)** slider for arched and circular headlines.
- **2×2 Layout Templates & My Templates** to save and reuse custom text, shape, and canvas background layouts.
- **Reusable JPG/PNG/WebP Elements** synced with Firebase Firestore and cached locally via IndexedDB.
- **Enhanced Canvas Editing**: group/ungroup (`Ctrl+G` / `Ctrl+Shift+G`), cross-slide copy-paste (`Ctrl+C`/`X`/`V`), inline layer renaming, canvas right-click context menu, and apply-background-to-all-slides.
- **GitHub Pages Ready & Automated Releases**: relative build base path (`./`), build-time static Google Fonts catalog with bundled fallback, GitHub Pages deploy workflow, and automated `v*` tag release workflow.
