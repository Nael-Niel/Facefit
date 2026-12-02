# History & Technical Documentation — FaceFit

**FaceFit (Web-Based Eyewear Recommendation & Virtual Try-On System)**
Dokumen ini mencatat gambaran umum sistem, keputusan teknis, arsitektur *Client-Side AI*, spesifikasi logika geometri, matriks rekomendasi, spesifikasi *Virtual Try-On Canvas*, serta riwayat pengembangan awal proyek **FaceFit**.

---

## 1. Ringkasan Proyek & Tujuan

**FaceFit** adalah aplikasi web interaktif yang menggabungkan sistem rekomendasi bingkai kacamata berbasis analisis geometri wajah secara objektif dengan fitur **Virtual Try-On** *real-time* layaknya filter Instagram.

### Tujuan Utama
1. **Analisis Bentuk Wajah Objektif:** Mengukur proporsi wajah pengguna dari foto unggahan, foto sampel, atau umpan webcam secara otomatis tanpa penilaian subjektif.
2. **Rekomendasi Bingkai Terukur:** Memetakan bentuk wajah ke dalam 6 kategori standar (*Oval, Round, Square, Triangle, Heart, Diamond*) dan mencocokkannya dengan 5 tipe bingkai (*Cat-eye, Square, Aviator, Round, Oval*).
3. **Virtual Try-On Interaktif:** Menampilkan simulasi pemasangan kacamata SVG vektor beresolusi tajam langsung di atas `<canvas>` HTML5 dengan *auto-scaling*, *auto-rotation*, *center snapping*, serta opsi *fine-tuning* posisi dan ukuran.
4. **Privasi Mutlak & Zero-Backend:** Seluruh pemrosesan citra dan inferensi AI berjalan **100% di sisi klien (browser)**. Tidak ada foto atau aliran kamera pengguna yang dikirim ke server eksternal, tidak memerlukan API Key, tidak memerlukan GPU server, dan tidak memerlukan *training* model tambahan (*Zero-Training*).

---

## 2. Tech Stack & Struktur Proyek

| Komponen | Teknologi / Spesifikasi |
| :--- | :--- |
| **Framework** | Next.js 14 (`^14.2.23`, App Router) |
| **Bahasa** | TypeScript (`^5.7.2`) |
| **Styling & UI** | Tailwind CSS (`^3.4.17`), `clsx`, `tailwind-merge`, `lucide-react` (`^0.468.0`) |
| **Computer Vision (Client-Side)** | `@mediapipe/tasks-vision` (`^0.10.14` — `FaceLandmarker`) |
| **Rendering Try-On** | HTML5 `<canvas>` 2D API |
| **Palet Warna Brand** | Background: `#F8F6F2` & `#EDF2F4`; Primer: `#7C432B` & `#4A2C1D`; Sekunder: `#6B7F5E`; Teks: `#1E1E1E` |

### Struktur Direktori (`src/`)
- `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`: Tata letak utama App Router dan halaman terpadu (Landing, Analyzer, Try-On).
- `src/components/Navbar.tsx`: Header navigasi bergaya fashion modern.
- `src/components/HeroSection.tsx`: Ringkasan konsep dan pengantar matriks kecocokan.
- `src/components/FaceAnalyzer.tsx`: Antarmuka unggah foto, 3 foto sampel bawaan, webcam, serta kontrol interaktif Canvas Try-On.
- `src/components/AnalysisResultCard.tsx`: Kartu hasil bentuk wajah, *Confidence Score*, dan tabel metrik rasio geometri.
- `src/components/FrameRecommendation.tsx`: Katalog 5 tipe bingkai beserta badge tingkat kecocokan dan pemicu Try-On.
- `src/data/eyewearData.ts`: Definisi tipe bentuk wajah, matriks kecocokan, deskripsi gaya, dan aset SVG vektor kacamata.
- `src/data/samplePhotos.ts`: Data foto sampel bawaan untuk pengujian cepat.
- `src/utils/faceGeometry.ts`: Inisialisasi MediaPipe `FaceLandmarker`, ekstraksi koordinat landmark, rumus Euclidean, dan klasifikasi heuristik.
- `src/utils/canvasRenderer.ts`: Mesin *rendering* `<canvas>` untuk gambar dasar, *Face Mesh* opsional, dan overlay kacamata.

---

## 3. Detail Arsitektur Client-Side AI

Arsitektur FaceFit dirancang agar seluruh beban komputasi berjalan lokal di peramban pengguna menggunakan WebAssembly (WASM) dan WebGL/CPU dari MediaPipe:

1. **Inisialisasi WASM & Model Resmi:**
   - *WASM Fileset* dimuat dari CDN resmi:
     `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm`
   - Model *pre-trained* `FaceLandmarker` (478 titik wajah 3D ternormalisasi) dimuat dari CDN Google Storage:
     `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`
2. **Eksekusi Lokal 100% (`'use client'`):**
   - Seluruh komponen dan halaman yang berinteraksi dengan API browser, DOM, `<canvas>`, `MediaDevices` (webcam), dan `@mediapipe/tasks-vision` menggunakan directive `'use client'` (`src/app/page.tsx`, `src/components/Navbar.tsx`, `src/components/HeroSection.tsx`, `src/components/FaceAnalyzer.tsx`, `src/components/AnalysisResultCard.tsx`, `src/components/FrameRecommendation.tsx`).
   - Tidak ada *API Route* (`src/app/api/`) maupun *server action* yang menerima data citra/video pengguna.
3. **Penanganan Error State:**
   - Sistem mendeteksi kondisi ketika foto/frame tidak mengandung wajah atau terdeteksi lebih dari satu wajah, lalu menampilkan umpan balik yang informatif kepada pengguna.

---

## 4. Logika Geometri & Klasifikasi Heuristik (`src/utils/faceGeometry.ts`)

### A. Indeks Titik Landmark MediaPipe (478 Titik)
Ekstraksi koordinat piksel `(lm.x * width, lm.y * height)` dilakukan pada titik referensi berikut:
- **Tinggi Wajah ($P$):** Dahi atas (Landmark `10`) ke ujung dagu bawah (Landmark `152`).
- **Lebar Dahi ($L_{dahi}$):** Pelipis kiri (Landmark `103`) ke pelipis kanan (Landmark `332`).
- **Lebar Tulang Pipi ($L_{pipi}$):** Tulang pipi terluar kiri (Landmark `234`) ke kanan (Landmark `454`).
- **Lebar Rahang ($L_{rahang}$):** Sudut rahang kiri (Landmark `172`) ke sudut rahang kanan (Landmark `397`).
- **Titik Referensi Virtual Try-On:** Sudut luar mata kiri (`33`), sudut luar mata kanan (`263`), dan pangkal hidung / *nose bridge* (`168`).

### B. Rumus Jarak Euclidean
$$d(A, B) = \sqrt{(x_B - x_A)^2 + (y_B - y_A)^2}$$

### C. Rasio Geometri Utama
1. `lengthToWidthRatio` = $P / L_{pipi}$
2. `jawToCheekRatio` = $L_{rahang} / L_{pipi}$
3. `foreheadToCheekRatio` = $L_{dahi} / L_{pipi}$
4. `foreheadToJawRatio` = $L_{dahi} / L_{rahang}$

### D. Aturan Klasifikasi Heuristik (6 Bentuk Wajah)
| Bentuk Wajah | Kondisi Batas Klasifikasi (*Heuristic Rules*) |
| :--- | :--- |
| **Diamond** | `foreheadToCheekRatio < 0.82` dan `jawToCheekRatio < 0.80` |
| **Heart** | `foreheadToJawRatio > 1.15` dan `jawToCheekRatio < 0.83` |
| **Triangle** | `foreheadToJawRatio < 0.88` dan `jawToCheekRatio > 0.92` |
| **Round** | `lengthToWidthRatio < 1.22` dan `0.80 <= jawToCheekRatio <= 0.90` |
| **Square** | `jawToCheekRatio >= 0.90` dan `lengthToWidthRatio < 1.30` |
| **Oval** | `lengthToWidthRatio >= 1.25` dan `jawToCheekRatio < 0.90` |

### E. Perhitungan *Confidence Score*
Skor keyakinan dihitung pada rentang **78% – 96%** berdasarkan kedekatan nilai keempat rasio pengguna terhadap *centroid* rasio ideal (`SHAPE_CENTROIDS`) masing-masing kategori bentuk wajah dengan bobot spesifik per fitur.

---

## 5. Matriks Rekomendasi Kecocokan Bingkai (`src/data/eyewearData.ts`)

Matriks kecocokan memetakan 5 kategori bingkai vektor SVG terhadap 6 bentuk wajah dengan empat tingkat kesesuaian (*Very Suitable* = Hijau, *Suitable* = Biru, *Moderately Suitable* = Kuning, *Not Suitable* = Merah):

| Bentuk Wajah | Cat-eye | Square | Aviator | Round | Oval |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Oval** | Very Suitable | Very Suitable | Very Suitable | Not Suitable | Very Suitable |
| **Round** | Very Suitable | Very Suitable | Suitable | Not Suitable | Moderately Suitable |
| **Square** | Suitable | Not Suitable | Moderately Suitable | Very Suitable | Suitable |
| **Triangle** | Very Suitable | Moderately Suitable | Suitable | Very Suitable | Very Suitable |
| **Heart** | Suitable | Moderately Suitable | Suitable | Very Suitable | Very Suitable |
| **Diamond** | Suitable | Suitable | Suitable | Very Suitable | Very Suitable |

Saat analisis selesai, sistem secara otomatis memilih bingkai pertama yang berstatus **Very Suitable** sebagai pratinjau awal pada kanvas Try-On.

---

## 6. Spesifikasi Virtual Try-On Canvas (`src/utils/canvasRenderer.ts`)

Proses *rendering* pada HTML5 `<canvas>` bekerja secara berlapis dan responsif terhadap orientasi kepala pengguna:

1. **Kanvas Resolusi Asli & Foto Dasar:** Ukuran internal `<canvas>` diselaraskan dengan `naturalWidth`/`naturalHeight` (foto) atau `videoWidth`/`videoHeight` (webcam), lalu gambar pengguna digambar penuh ke kanvas.
2. **Auto-Scaling ($1.15 \times L_{pipi}$):**
   - Lebar dasar kacamata dihitung dari jarak tulang pipi (`234` ke `454`) dikalikan faktor `1.15`, kemudian dikalikan faktor penyesuaian manual (`scaleAdjustment`, default `1.0`).
   - Tinggi kacamata menjaga rasio aspek asli SVG (`frameHeight / frameWidth`).
3. **Auto-Rotation ($\theta$):**
   - Sudut kemiringan kepala dihitung menggunakan:
     $$\theta = \text{atan2}(y_{263} - y_{33},\; x_{263} - x_{33})$$
   - Kanvas dirotasi sebesar $\theta$ sebelum menggambar SVG kacamata agar bingkai selalu sejajar dengan garis mata pengguna.
4. **Center Snapping pada Landmark `168` (*Nose Bridge*):**
   - Titik pusat penempelan bingkai ditambatkan pada koordinat pangkal hidung (Landmark `168`) dengan proyeksi vektor tegak lurus sudut kepala `(-sin(angle), cos(angle))`, ditambah koreksi alami `-0.04 * glassesHeight` dan parameter geser manual `offsetYAdjustment`.
5. **Layer Tint Lensa & Warna Frame:**
   - Kelima aset SVG vektor (`Cat-eye`, `Square`, `Aviator`, `Round`, `Oval`) memiliki struktur berlapis yang mencakup warna bingkai khas, *nose bridge*, serta lapisan **tint lensa semi-transparan** sehingga mata pengguna tetap terlihat realistis melalui lensa.
   - SVG di-cache di memori (`svgImageCache`) melalui `Blob` URL agar pergantian bingkai dan *fine-tuning* berjalan mulus tanpa *flicker*.
6. **Face Mesh Toggle & Ekspor PNG:**
   - Pengguna dapat mengaktifkan/menonaktifkan visualisasi garis ukur geometri (dahi, pipi, rahang, panjang wajah, dan titik kunci) serta mengunduh hasil akhir Try-On sebagai berkas `.png`.

---

## 7. Catatan Riwayat Pengembangan

### Tahap 0 — Inisialisasi Proyek & Dokumentasi Arsitektur (`history.md`)
- **Inisialisasi Proyek:** Proyek Next.js 14 (App Router) dengan TypeScript dan Tailwind CSS telah diinisialisasi beserta utilitas inti (`faceGeometry.ts`, `canvasRenderer.ts`), data katalog & matriks (`eyewearData.ts`, `samplePhotos.ts`), dan seluruh komponen UI client-side.
- **Konfigurasi No-API Key:** Seluruh dependensi AI (`@mediapipe/tasks-vision` WASM & model `face_landmarker.task`) dimuat langsung dari CDN publik resmi tanpa membutuhkan kredensial, token, atau API key rahasia apa pun.
- **Kepatuhan Privasi 100%:** Dipastikan tidak ada endpoint backend untuk pemrosesan gambar atau pengiriman data kamera/foto ke pihak ketiga; seluruh analisis geometri dan *rendering* Try-On dieksekusi di memori browser pengguna.
- **Kepatuhan Aturan Keras (*Hard Rules*):**
  - Menjaga keutuhan logika 478 landmark MediaPipe, klasifikasi 6 bentuk wajah, formula *auto-scaling* `1.15 * L_pipi`, *auto-rotation* $\theta = \text{atan2}$, dan *center snapping* landmark `168`.
  - Memastikan seluruh file pengakses API browser/DOM menggunakan directive `'use client'`.
  - Mendokumentasikan sistem secara utuh melalui berkas `history.md` di direktori akar proyek.

### Tahap Bugfix — Perbaikan Pratinjau Foto & Virtual Try-On Canvas Renderer
- **Perbaikan Siklus Hidup Komponen (`src/app/page.tsx`):** Mempertahankan `<FaceAnalyzer>` pada posisi pohon React yang konsisten saat `classification` berubah dari `null` ke hasil analisis, sehingga state foto (`imageSource`, `imageSrc`), `currentMetrics`, dan `canvasRef` tidak ter-reset akibat *unmount/remount*.
- **Pemuatan Asinkron & Urutan Render Ketat (`src/utils/canvasRenderer.ts`):**
  - Menambahkan helper `loadImage(src: string)` agar gambar dasar termuat 100% (`naturalWidth > 0`, `naturalHeight > 0`) sebelum diproses di `<canvas>`.
  - Menambahkan penanganan `try-catch` serta pembersihan `URL.revokeObjectURL` pada `getOrCreateSvgImage`.
  - Menegakkan urutan render: *Clear Canvas* $\rightarrow$ *Draw Base Image* $\rightarrow$ *Draw Face Mesh* (jika aktif) $\rightarrow$ *Draw Glasses Overlay*.
- **Sinkronisasi State & Indikator Render (`src/components/FaceAnalyzer.tsx`):**
  - Menambahkan `analyzing` dan `imageSrc` ke `useEffect` render kanvas agar kanvas langsung tergambar setelah `<canvas>` terpasang.
  - Memperbarui `takeSnapshotNow()` untuk menangkap frame webcam ke data URL `image/png`, menghentikan stream kamera, lalu memproses landmark dan merender kanvas.
  - Menambahkan indikator status **"Rendering Try-On..."** di atas kanvas dan mereset state gambar jika deteksi wajah gagal.
- **Verifikasi:** `npx tsc --noEmit` dan `rm -rf .next && npm run build` sukses tanpa error.

### Tahap 2 — Integrasi Fitur Kustomisasi Warna Bingkai & Tint Lensa (Real-Time Swatch)
- **Definisi Opsi Swatch (`src/data/eyewearData.ts`):**
  - Menambahkan `FRAME_COLOR_OPTIONS`: Classic Black (`#1E1E1E`), Rose Gold (`#B76E79`), Metallic Gold (`#D4AF37`), Silver (`#C0C0C0`), dan Espresso Tortoise (`#4A2C1D`).
  - Menambahkan `LENS_TINT_OPTIONS`: Clear / Transparan (`#FFFFFF`, `alpha: 0.06`), Smoke Grey (`#333333`, `alpha: 0.4`), Vintage Amber (`#FFBF00`, `alpha: 0.35`), Ocean Blue (`#0077BE`, `alpha: 0.35`), dan Emerald Green (`#50C878`, `alpha: 0.35`).
- **Pewarnaan SVG Client-Side (`src/utils/canvasRenderer.ts`):**
  - Menambahkan parameter `frameColor` dan `lensTint` pada `RenderOptions` dan `renderTryOnCanvas`.
  - Mengimplementasikan `customizeEyewearSvg` dan `adjustHexBrightness` menggunakan `DOMParser` & `XMLSerializer` untuk memperbarui warna gradasi bingkai, *stroke*, dan opasitas tint lensa secara instan di browser dengan kunci cache kombinasi `${eyewear.id}__${frameColor?.id}__${lensTint?.id}`.
- **Antarmuka Swatch Real-Time (`src/components/FaceAnalyzer.tsx`):** Menambahkan panel **"Kustomisasi Gaya"** dengan palet tombol lingkaran warna bingkai dan tint lensa (serta tombol *Reset Warna Default*) yang langsung memicu *re-render* `<canvas>`.
- **Verifikasi:** `npx tsc --noEmit` dan `rm -rf .next && npm run build` sukses tanpa error.

### Tahap Bugfix UI — Perbaikan Pratinjau Thumbnail Foto Sampel Siap Pakai
- **Struktur Data Sampel (`src/data/samplePhotos.ts`):** Menambahkan properti `url: string` pada interface `SampleFace` dan seluruh item `SAMPLE_PHOTOS` (`Wajah Oval`, `Wajah Bulat (Round)`, `Wajah Kotak (Square)`).
- **Perbaikan Rendering Thumbnail (`src/components/FaceAnalyzer.tsx`):**
  - Mengganti `dangerouslySetInnerHTML={{ __html: sample.thumbnailUrl }}` (yang sebelumnya membocorkan teks mentah `data:image/...` ke UI) dengan elemen `<img src={sample.url} alt={sample.name} className="w-full h-full object-cover" />` di dalam wadah `w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-stone-200`.
  - Menambahkan fallback ikon avatar `User` melalui handler `onError` jika gambar sampel gagal dimuat.
- **Verifikasi:** `npx tsc --noEmit` dan `rm -rf .next && npm run build` sukses tanpa error.

### Tahap Fitur AR & Revisi Multi-Mode Input — Real-Time Webcam Stream AR Filter
- **Deteksi Video Stream MediaPipe (`src/utils/faceGeometry.ts`):**
  - Menambahkan `getVideoFaceLandmarker()` untuk menginisialisasi `FaceLandmarker` pada `runningMode: 'VIDEO'` (GPU delegate dengan *fallback* CPU).
  - Menambahkan helper `detectFaceLandmarksVideo(videoElement, timestampMs)` untuk ekstraksi 478 landmark secara *real-time* dari aliran webcam.
- **Dukungan Sumber Video di Kanvas (`src/utils/canvasRenderer.ts`):** Memperluas `RenderOptions.sourceImage` agar menerima `HTMLVideoElement` selain `HTMLImageElement` dan `string`, lengkap dengan validasi `readyState >= 2` dan dimensi `videoWidth`/`videoHeight`.
- **3 Mode Input Utama & Loop AR (`src/components/FaceAnalyzer.tsx`):**
  - Menyediakan bilah pemilih 3 mode input: **1. Upload Foto** (beserta 3 contoh foto sampel bawaan), **2. Tangkap Foto (Snapshot)** (dengan hitung mundur 3 detik), dan **3. AR Live Filter** (stream kamera aktif terus-menerus via `requestAnimationFrame` dengan dukungan kustomisasi warna, *Fine-Tuning*, *Face Mesh*, dan *Screenshot AR PNG*).
  - Menambahkan mekanisme *cleanup* terpusat `stopAllMediaAndAr()` (`cancelAnimationFrame`, `clearInterval`, dan `track.stop()`) saat berpindah mode input, reset, atau *unmount* untuk mencegah *memory leak*.
- **Verifikasi:** `npx tsc --noEmit` dan `rm -rf .next && npm run build` sukses tanpa error.
