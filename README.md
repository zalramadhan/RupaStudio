<div align="center">
  <img src="./public/favicon.svg" alt="Rupa Studio Logo" width="76" height="76" />
  <h1>Rupa Studio</h1>
  <p><strong>Editor desain grafis &amp; foto berbasis web — tema Obsidian &amp; Lime</strong></p>
  <p><em>Web-based graphic design &amp; photo editor — Obsidian &amp; Lime studio theme</em></p>

  <p>
    <img src="https://img.shields.io/badge/version-v1.0.0-84CC16?style=flat-square&labelColor=090B09" alt="Version v1.0.0" />
    <img src="https://img.shields.io/badge/React-19-84CC16?style=flat-square&labelColor=090B09" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-8-84CC16?style=flat-square&labelColor=090B09" alt="Vite" />
    <img src="https://img.shields.io/badge/Konva-Canvas-84CC16?style=flat-square&labelColor=090B09" alt="Konva" />
    <img src="https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-84CC16?style=flat-square&labelColor=090B09" alt="Firebase" />
  </p>

  <p>
    <a href="#-bahasa-indonesia">Bahasa Indonesia</a> ·
    <a href="#-english">English</a> ·
    <a href="./CHANGELOG.md">Changelog (v1.0.0)</a>
  </p>
</div>

---

## Deskripsi & Topik Repositori / Repository Description & Topics

Tempel ke panel **About** di halaman utama repositori GitHub Anda (*Paste into your GitHub repository About panel*):

> **Description**: `Editor desain grafis & foto berbasis web dengan template layout, curved text ±360°, carousel multi-slide (PNG/JPG/WebP/ZIP/PDF), Brand Kit, dan sinkronisasi Firebase. | Web-based graphic & photo editor with curved text, carousel export & Firebase sync.`
>
> **Topics**: `design-editor` `photo-editor` `konva` `react` `vite` `tailwindcss` `firebase` `carousel` `github-pages` `rupa-studio`

---

## 🇮🇩 Bahasa Indonesia

**Rupa Studio** adalah aplikasi editor desain grafis dan foto langsung di browser untuk membuat konten sosial media, poster editorial, dan *carousel* multi-slide tanpa perlu memasang aplikasi berat.

### Live Demo (GitHub Pages)
```text
https://<username>.github.io/<nama-repo>/
```
*(Ganti `<username>` dan `<nama-repo>` setelah mengaktifkan GitHub Pages di repositori Anda.)*

### Fitur Utama
- **Kanvas Interaktif (Konva)**: Drag & drop, resize proporsional, rotasi, *smart snapping guides*, *grid*, *rule of thirds*, dan *safe zone* sosial media (IG Post/Story, TikTok/Reels, YouTube, LinkedIn, X, Facebook, Pinterest).
- **Tipografi & Curved Text**: Katalog Google Fonts dinamis, pengaturan bobot/spasi/outline/bayangan/gradasi, serta efek **teks melengkung hingga ±360°**.
- **Template Layout 2×2 & Template Saya**: Galeri template siap pakai dalam grid 2×2 yang lega, plus fitur simpan layout teks, bentuk, dan latar kanvas buatan sendiri.
- **Elemen & Pengolahan Foto**: Simpan elemen JPG/PNG/WebP untuk dipakai ulang, *frame mask* (lingkaran, arch, hexagon, dll.), preset filter foto, crop & reframe, serta mode campur (*blend mode*).
- **Pengeditan Layer Lengkap**:
  - **Grup & Ungrup** beberapa layer (`Ctrl+G` / `Ctrl+Shift+G`).
  - **Copy-Paste antar slide** (`Ctrl+C` / `Ctrl+X` / `Ctrl+V`).
  - **Ubah nama layer** langsung di panel Layer (klik ganda atau ikon pensil).
  - **Menu klik kanan kanvas** untuk salin, potong, tempel, duplikat, urutan layer, kunci, dan hapus.
  - **Terapkan latar ke semua slide** dalam satu klik.
- **Brand Kit & Swatch Kustom**: Simpan palet warna brand (hingga 24 warna), *eyedropper* browser, font utama & sekunder, serta logo brand siap sisip.
- **Proyek Tersimpan & Sinkronisasi Cloud**: Galeri proyek multi-slide lengkap dengan *thumbnail*, ganti nama, hapus, dan simpan salinan. Sinkron ke **Firebase Firestore** saat login Google, dengan fallback lokal **IndexedDB** saat offline/keluar.
- **Ekspor Fleksibel**: Unduh slide aktif atau seluruh *carousel* sebagai **PNG / JPG / WebP**, arsip tunggal **ZIP**, atau **PDF** multi-halaman (beserta opsi salin gambar ke clipboard).

### Pintasan Keyboard
| Pintasan | Aksi |
| :--- | :--- |
| `Ctrl/Cmd + Z` | Urungkan (*Undo*) |
| `Ctrl/Cmd + Shift + Z` / `Y` | Ulangi (*Redo*) |
| `Ctrl/Cmd + C` / `X` / `V` | Salin / Potong / Tempel layer (lintas slide) |
| `Ctrl/Cmd + G` / `Shift + G` | Grup / Pisahkan grup layer |
| `Ctrl/Cmd + D` | Duplikat layer terpilih |
| `Ctrl/Cmd + A` | Pilih semua layer yang terbuka |
| `Arrow` / `Shift + Arrow` | Geser posisi `1px` / `10px` |
| `Delete` / `Backspace` | Hapus layer terpilih |
| `Esc` | Batal pilih / tutup menu |

### Menjalankan Secara Lokal
```bash
npm install
npm run dev
```
Aplikasi akan berjalan di `http://localhost:3000`.

### Deploy ke GitHub Pages (`github.io`) & Firebase
1. Dorong kode ini ke repositori GitHub Anda (branch `main`).
2. Buka **Settings → Pages** di repositori GitHub, lalu pada *Build and deployment* pilih **Source: GitHub Actions**.
3. Workflow `Deploy to GitHub Pages` akan otomatis mengambil katalog Google Fonts statis, membangun bundle produksi (`./`), dan menayangkan situs di `https://<username>.github.io/<nama-repo>/`.
4. **Agar login Google & sinkronisasi Firebase aktif di `github.io`**:
   - Buka **Firebase Console → Authentication → Settings → Authorized domains**.
   - Tambahkan `<username>.github.io` (tanpa `https://` dan tanpa path).
   - Pastikan aturan keamanan `firestore.rules` sudah di-deploy ke proyek Firebase Anda.

### Membuat GitHub Release `v1.0.0`
```bash
git tag v1.0.0
git push origin v1.0.0
```
Workflow `Create GitHub Release` akan otomatis menerbitkan rilis **Rupa Studio v1.0.0** menggunakan catatan dari [`CHANGELOG.md`](./CHANGELOG.md).

---

## 🇬🇧 English

**Rupa Studio** is a browser-based graphic design and photo editor crafted for social media visuals, editorial posters, and multi-slide carousels with a high-contrast Obsidian & Lime workspace.

### Live Demo (GitHub Pages)
```text
https://<username>.github.io/<repo-name>/
```
*(Replace `<username>` and `<repo-name>` once GitHub Pages is enabled on your repository.)*

### Key Features
- **Interactive Konva Canvas**: Drag, resize, rotate, smart snapping guides, grid, rule-of-thirds overlay, and social media safe zones (Instagram, TikTok/Reels, YouTube, LinkedIn, X, Facebook, Pinterest).
- **Typography & Curved Text**: Dynamic Google Fonts catalog (with build-time static JSON + bundled fallback for GitHub Pages), full weight/spacing/outline/shadow/gradient styling, and **curved text up to ±360°**.
- **2×2 Layout Templates & Custom Templates**: Clean 2×2 preview grid with built-in templates and one-click saving of your own text/shape/background layouts.
- **Reusable Elements & Photo Tools**: Upload and save JPG/PNG/WebP assets, shape mask frames, photo filter presets, in-frame crop/reframe, and blend modes.
- **Pro Layer Editing**:
  - **Group & Ungroup** multiple layers (`Ctrl+G` / `Ctrl+Shift+G`).
  - **Cross-slide Copy & Paste** (`Ctrl+C` / `Ctrl+X` / `Ctrl+V`).
  - **Inline layer renaming** in the Layers panel.
  - **Canvas right-click context menu** for clipboard, ordering, grouping, locking, and delete.
  - **Apply background to all slides** in one click.
- **Brand Kit & Custom Swatches**: Save brand colors (up to 24), browser `EyeDropper` support, primary/secondary brand fonts, and quick-insert logo.
- **Saved Projects Gallery & Cloud Sync**: Save, open, rename, duplicate, and delete multi-slide projects with preview thumbnails — synced via **Firebase Firestore** (Google Sign-In) with local **IndexedDB** fallback.
- **Flexible Carousel Export**: Export active slide or full multi-slide decks as **PNG / JPG / WebP**, single **ZIP** archive, or multi-page **PDF** (plus clipboard copy).

### Keyboard Shortcuts
| Shortcut | Action |
| :--- | :--- |
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Shift + Z` / `Y` | Redo |
| `Ctrl/Cmd + C` / `X` / `V` | Copy / Cut / Paste layers (across slides) |
| `Ctrl/Cmd + G` / `Shift + G` | Group / Ungroup layers |
| `Ctrl/Cmd + D` | Duplicate selected layers |
| `Ctrl/Cmd + A` | Select all unlocked visible layers |
| `Arrow` / `Shift + Arrow` | Nudge by `1px` / `10px` |
| `Delete` / `Backspace` | Delete selected layers |
| `Esc` | Clear selection / close menu |

### Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

### GitHub Pages Deployment & Firebase Setup
1. Push this repository to GitHub (branch `main`).
2. Navigate to **Settings → Pages** and select **Source: GitHub Actions**.
3. The included workflow fetches the Google Fonts metadata catalog into `public/fonts-catalog.json`, builds Vite with a relative base path (`./`), and deploys `./dist` to `https://<username>.github.io/<repo-name>/`.
4. **Enable Firebase Sign-In on `github.io`**:
   - Open **Firebase Console → Authentication → Settings → Authorized domains**.
   - Add `<username>.github.io`.
   - Confirm `firestore.rules` is deployed and reviewed before sharing broadly.

### Publishing Release `v1.0.0`
```bash
git tag v1.0.0
git push origin v1.0.0
```
GitHub Actions automatically creates the **Rupa Studio v1.0.0** release using [`CHANGELOG.md`](./CHANGELOG.md).

---

## Teknologi / Tech Stack
- **React 19** + **TypeScript** + **Vite**
- **Konva / react-konva** (2D Canvas Engine)
- **Tailwind CSS v4**
- **JSZip** & **jsPDF** (Carousel ZIP & PDF Export)
- **Firebase Authentication & Cloud Firestore** + **IndexedDB** local fallback
- **GitHub Actions** (GitHub Pages deploy & automated Releases)
