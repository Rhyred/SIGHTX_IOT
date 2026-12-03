# UI-UX-SPECIFICATION — SIGHTX IoT System

| Atribut | Nilai |
|---|---|
| Versi | 0.1.1-draft |
| Tanggal | 3 Desember 2026 |
| Status | Draft — desain target integrasi. Prototipe dashboard berjalan dengan data simulasi. |
| Induk | [PRD-IOT](PRD-IOT.md) |
| Terkait | [API-SPECIFICATION](API-SPECIFICATION.md) · [SOFTWARE-SPECIFICATION §5](SOFTWARE-SPECIFICATION.md) · [SYSTEM-ARCHITECTURE §8–9](SYSTEM-ARCHITECTURE.md) · [TESTING-PLAN](TESTING-PLAN.md) · [RISK-REGISTER](RISK-REGISTER.md) |

> Prototipe memakai penggaris jarak, jejak telemetri, dan keadaan koneksi sebagai instrumen utama. Bagian berikut menjelaskan target perilaku saat dashboard terhubung ke gateway. [Panduan prototipe](DASHBOARD-SIMULATION.md) · [Review integrasi](PRD-IOT.md#161-gerbang-review-sebelum-integrasi-dashboard)

---

## 1. Tujuan dan persona

### 1.1 Subjek, audiens, pekerjaan utama (usulan — perlu konfirmasi)

| Aspek | Usulan |
|---|---|
| Subjek | Panel pemantauan dan pengaturan untuk perangkat peringatan jarak (getar + suara) berbasis ESP32 (ASM-02) |
| Audiens | Teknisi, operator uji, administrator; bekerja di meja uji atau lapangan, di laptop atau tablet (ASM-03) |
| Pekerjaan utama | (1) Memastikan perangkat hidup dan membaca jarak dengan benar; (2) menguji getar/buzzer; (3) menyetel ambang dan umpan balik tanpa flash ulang; (4) menelusuri riwayat bila ada masalah |
| Bukan audiens | Pengguna akhir pembawa perangkat. UI ini bukan alat bantu bagi mereka |

Bila ASM-02/ASM-03 keliru (mis. dashboard juga dipakai pengguna netra), persyaratan aksesibilitas (§9) dan beberapa keputusan visual harus ditinjau ulang.

### 1.2 Tugas pengguna utama

| Tugas | Persona | Frekuensi |
|---|---|---|
| Lihat apakah semua perangkat hidup dan bacaannya wajar | Semua | Terus-menerus |
| Uji getaran/buzzer satu perangkat | Operator | Sering |
| Ubah ambang dan lihat dampaknya | Operator | Sedang |
| Tanggapi alert (perangkat offline, sensor gagal) | Operator, admin | Insidental |
| Telusuri riwayat satu sesi uji | Teknisi | Sedang |
| Kelola pengguna, retensi, aturan alert | Admin | Jarang |

---

## 2. Prinsip UX

| ID | Prinsip | Turunan perilaku |
|---|---|---|
| UX-1 | **Jujur soal status.** | Nilai basi tidak pernah tampil seperti nilai terkini. Offline berarti "tidak diketahui", bukan "aman" (SP-6). |
| UX-2 | **Dashboard bukan kontrol keselamatan.** | Pemberitahuan keselamatan permanen (§8.1). Tidak ada label atau warna yang menyiratkan jaminan "aman". |
| UX-3 | **Jarak adalah isi utama.** | Satu instrumen jarak yang konsisten di Ringkasan, Detail, dan Konfigurasi. |
| UX-4 | **Aksi berisiko dibuat sulit tidak sengaja.** | Konfirmasi dua langkah, penjelasan dampak, batas yang terlihat. |
| UX-5 | **Setiap aksi punya umpan balik berjenjang.** | Dikirim → diterima perangkat → selesai/ditolak; tidak pernah berhenti di "berhasil" palsu. |
| UX-6 | **Bahasa pengguna, bukan bahasa sistem.** | "Uji getaran", bukan "kirim cmd vibration_test". Istilah teknis hanya di panel diagnostik. |
| UX-7 | **Tenang saat normal, tegas saat penting.** | Proximity event tidak memunculkan toast. Alert kritis tidak hilang sendiri. |
| UX-8 | **Bekerja tanpa internet.** | Semua aset lokal (§13). |

---

## 3. Arah visual

### 3.1 Rencana desain (sebelum tinjauan)

**Konsep:** *instrumen ukur di meja uji*. Dunia subjeknya adalah penggaris, skala, kalibrasi, dan lembar data, bukan "pusat komando". Ingatan visual utama: **Penggaris Jarak (`RangeRuler`)**, sebuah skala horizontal 0 hingga jangkauan sensor dengan pita zona (Bahaya, Peringatan, Waspada, Bebas) dan penanda jarak langsung. Komponen yang sama dipakai untuk melihat (Ringkasan), memeriksa (Detail), dan **mengubah** (Konfigurasi: pegangan ambang dapat digeser).

**Warna (nama dan nilai awal, belum diukur kontrasnya):**

| Nama | Hex | Peran |
|---|---|---|
| Meja Uji | `#E7EBEE` | Kanvas halaman (abu dingin kebiruan, terang) |
| Panel | `#F7F8F9` | Permukaan kerja |
| Tinta | `#13202B` | Teks utama, penanda ruler |
| Tinta Redam | `#46535F` | Teks sekunder |
| Biru Kalibrasi | `#0B5C9E` | Interaktif: tautan, tombol utama, fokus |
| Bebas | `#4F6D85` | Zona tanpa rintangan (**netral, bukan hijau**, agar tidak menyiratkan "aman") |
| Waspada | `#E0B100` (isi), teks `#5C4600` | Zona caution |
| Peringatan | `#D9730D` (isi), teks `#8A4600` | Zona warning |
| Bahaya | `#B3261E` | Zona danger, kegagalan sensor |
| Terhubung | `#1B7F5C` | Hanya untuk konektivitas dan status tersinkron |
| Garis / Basi | `#C3CBD2` / `#8793A0` | Pembatas, data basi/tidak diketahui |

Hijau **tidak** dipakai untuk zona jarak. Hijau hanya berarti "terhubung" atau "tersinkron", dan tidak pernah diperlakukan sebagai "aman".

**Tipografi:** satu keluarga, **Atkinson Hyperlegible** (dirancang untuk keterbacaan; lisensi OFL; di-host lokal). Bobot 400, 600, 700. Angka memakai `font-variant-numeric: tabular-nums` agar nilai yang berubah tidak bergoyang. Tidak memakai monospace terpisah untuk label data.

| Peran | Ukuran | Bobot | Catatan |
|---|---|---|---|
| Angka instrumen | `clamp(56px, 7vw, 96px)` | 700 | Satuan "mm" 40% ukuran angka |
| Judul halaman | 28 px | 700 | |
| Judul seksi | 19 px | 600 | |
| Isi | 16 px | 400 | Tinggi baris 1,5; lebar teks ≤ 70 karakter |
| Data tabel/label | 15 px | 400/600 | |
| Keterangan | 13 px | 400 | Tidak untuk informasi kritis |

**Tata letak:**

- Kerangka: bilah atas tipis (status gateway, alert, akun) + rel navigasi kiri; isi utama satu kolom lebar di Ringkasan dan dua kolom (instrumen + panel kontrol) di Detail.
- **Ringkasan = "rak instrumen"**: satu baris per perangkat (bukan kartu identik). Setiap baris: nama dan status, `RangeRuler` kompak, angka jarak, sparkline 60 detik, status sinkron.
- Perataan: teks rata kiri; angka rata kanan dalam kolom tabel; tidak ada teks rata tengah panjang.
- Bentuk: radius berbeda per hirarki: instrumen 2 px, kontrol 6 px, pil status penuh; **tanpa bayangan** kecuali dialog; pemisahan dengan perbedaan permukaan dan garis, bukan kartu bertumpuk.
- Gerak: hanya penanda ruler yang bergerak mengikuti data (interpolasi 120 ms). Tidak ada animasi masuk dekoratif. Menghormati `prefers-reduced-motion`.

### 3.2 Tinjauan rencana terhadap pola generik

| Pertanyaan tinjauan | Temuan awal | Revisi |
|---|---|---|
| Apakah ini "dasbor IoT gelap dengan aksen hijau neon"? | Naluri awal untuk dasbor sensor memang ke arah itu. Itu pola bawaan, bukan pilihan untuk subjek ini. | Diganti tema **terang** abu dingin; zona jarak berbasis semantik risiko, bukan estetika neon. Mode gelap ditunda ke F2 (TBD). |
| Apakah memakai krem + serif + terakota? | Tidak. | — |
| Apakah konten dipecah menjadi kartu identik berbayang? | Rak perangkat awalnya berupa grid kartu. | Diubah menjadi **baris instrumen**; panel di Detail berbeda ukuran/hirarki; tanpa bayangan. |
| Apakah ada "template chrome" (label huruf kapital di atas judul, rangkaian meta dengan titik tengah, panah di tombol)? | Draf label bagian memakai huruf kapital ber-tracking. | Dihapus: sentence case, tanpa eyebrow, tanpa titik tengah sebagai pemisah meta, tanpa panah pada tombol. |
| Apakah ada penomoran 01/02/03 dekoratif? | Tidak. Nomor hanya pada langkah berurutan (mis. prosedur kalibrasi F2). | — |
| Apakah warna menyiratkan jaminan keselamatan? | Zona jarak bebas awalnya hijau. | Diganti **Bebas** netral kebiruan (UX-2, R-05). |
| Apakah "keberanian" tersebar? | Semua elemen hendak diberi gaya. | Keberanian hanya di `RangeRuler`; elemen lain tenang dan disiplin. |

Hasil tinjauan: arah *instrumen ukur terang + Atkinson Hyperlegible + penggaris jarak sebagai pusat* dipertahankan.

---

## 4. Token desain

```css
:root {
  /* warna */
  --c-canvas: #E7EBEE;
  --c-panel: #F7F8F9;
  --c-ink: #13202B;
  --c-ink-muted: #46535F;
  --c-primary: #0B5C9E;
  --c-line: #C3CBD2;
  --c-stale: #8793A0;
  --c-zone-clear: #4F6D85;
  --c-zone-caution: #E0B100;   --c-zone-caution-text: #5C4600;
  --c-zone-warning: #D9730D;   --c-zone-warning-text: #8A4600;
  --c-zone-danger:  #B3261E;
  --c-connected: #1B7F5C;

  /* tipografi */
  --font-ui: "Atkinson Hyperlegible", system-ui, sans-serif;  /* fallback aman tanpa internet */
  --fs-caption: 13px; --fs-data: 15px; --fs-body: 16px;
  --fs-h3: 19px; --fs-h2: 23px; --fs-h1: 28px;
  --fs-instrument: clamp(56px, 7vw, 96px);

  /* ruang (skala 4 px) */
  --sp-1: 4px; --sp-2: 8px; --sp-3: 12px; --sp-4: 16px; --sp-6: 24px; --sp-8: 32px;

  /* bentuk */
  --r-instrument: 2px; --r-control: 6px; --r-pill: 999px;

  /* gerak */
  --t-marker: 120ms;
}
@media (prefers-reduced-motion: reduce) { :root { --t-marker: 0ms; } }
```

Nilai di atas adalah **titik awal** dan wajib diverifikasi kontras (TC-FE-009) sebelum dibekukan.

---

## 5. Arsitektur informasi dan navigasi

| Menu | Rute | Peran | Isi |
|---|---|---|---|
| Ringkasan | `/` | semua | Rak instrumen semua perangkat, alert terbuka, ringkasan gateway |
| Perangkat | `/devices` | semua | Daftar + (admin) tambah perangkat |
| Detail perangkat | `/devices/:deviceId` | semua | Tab: Langsung, Riwayat, Konfigurasi, Perintah, Event, Kesehatan |
| Peringatan | `/alerts` | semua | Pusat alert + aturan (admin) |
| Log | `/logs` | operator, admin | Tab Sistem, Audit (admin) |
| Sistem | `/system` | semua | Kesehatan gateway |
| Pengaturan | `/settings` | semua | Notifikasi saya; (admin) Pengguna, Aturan peringatan, Sistem |
| Masuk | `/login` | publik | |

Elemen kerangka yang selalu tampil: bilah atas (status gateway ringkas, lonceng alert, akun), **pemberitahuan keselamatan** di bagian bawah kerangka (§8.1), dan `ConnectionBanner` bila koneksi langsung ke server terputus.

---

## 6. Layar dan wireframe

Wireframe berupa sketsa tata letak, bukan tampilan akhir.

### 6.1 Ringkasan

```
+-------------------------------------------------------------------------------+
| SIGHTX      Gateway: Broker OK  Database OK  Waktu OK  52 °C      Alert 2   budi |
+----------+--------------------------------------------------------------------+
| Ringkasan| Perangkat                                 Alert terbuka: 1 kritis,  |
| Perangkat|                                           1 peringatan   [Lihat]    |
| Peringatan| -----------------------------------------------------------------  |
| Log      | sightx-01  [Terhubung]        842 mm   Peringatan                   |
| Sistem   |  |BBBB|PPPPPP|WWWWWWWW|BEBAS..........^..........|   [sparkline]   |
| Pengaturan|  Sinkron v8   Terlihat 1 dtk lalu                                  |
|          | -----------------------------------------------------------------  |
|          | sightx-02  [Tidak terhubung]  terakhir 03:14:10                      |
|          |  |//////// data tidak diketahui (bacaan terakhir 1.210 mm) ///////|  |
|          |  Perangkat tidak terhubung, kondisi tidak dapat dipastikan           |
|          | -----------------------------------------------------------------  |
|          | sightx-03  [Terhubung]        Sensor gagal                           |
|          |  |XXXXXXXX ruler berarsir merah: sensor gagal XXXXXXXXX|            |
+----------+--------------------------------------------------------------------+
| Dashboard hanya memantau dan mengatur. Peringatan jarak dijalankan oleh      |
| perangkat itu sendiri. Bila perangkat tidak terhubung, kondisinya tidak     |
| dapat dipastikan dari sini.                                                  |
+-------------------------------------------------------------------------------+
```

Urutan baris: perangkat dengan alert kritis di atas, lalu offline, lalu sisanya menurut nama. Perangkat simulasi diberi label "Simulasi".

### 6.2 Detail perangkat, tab Langsung

```
+-------------------------------------------------------------------------------+
| sightx-01  Unit uji 1   [Terhubung] [Sinkron v8] [Firmware 0.1.0]  [Mulai ulang]|
+--------------------------------------------------+----------------------------+
|  842 mm                         Peringatan       | Uji perangkat              |
|  |BBBB|PPPPPP|WWWWWWWW|BEBAS...........^.......|  | [Uji getaran]  durasi, %   |
|  0      0,5       1,0       1,5      ...   4,0 m | [Uji buzzer]               |
|  Kualitas bacaan: Terukur                        | [Bisukan buzzer]           |
|                                                  | [Temukan perangkat]        |
+--------------------------------------------------+ Hasil perintah terakhir:   |
| Jarak 5 menit terakhir   (garis + pita ambang    |  Uji getaran selesai 03:16 |
|  + penanda event)                                |                            |
|  [grafik uPlot]                                  | Diagnostik                 |
+--------------------------------------------------+  RSSI -61 dBm              |
| Event terbaru                                    |  Uptime 2 mnt 33 dtk       |
|  03:15:00 Bebas -> Peringatan (912 mm)           |  Heap bebas 178 KB         |
|  03:14:52 Sentuhan singkat (bisu buzzer)         |  Sinkron waktu: ya         |
+--------------------------------------------------+----------------------------+
```

Perintah aktuator dinonaktifkan dengan penjelasan bila: perangkat tidak terhubung, atau level bukan "Bebas" ("Perangkat sedang memberi peringatan jarak; uji ditunda").

### 6.3 Detail perangkat, tab Konfigurasi

```
+-------------------------------------------------------------------------------+
| Konfigurasi sightx-01        Aktif di perangkat: v7   Terbaru: v8 (menunggu)   |
+-------------------------------------------------------------------------------+
|  Ambang zona (geser pegangan atau isi angka)                                   |
|   |BBBB[]PPPPPP[]WWWWWWWW[]BEBAS...........................|                  |
|    Bahaya 500 mm   Peringatan 1.000 mm   Waspada 1.500 mm   Histeresis 100 mm |
+-----------------------------------+-------------------------------------------+
| Sensor                            | Umpan balik                               |
|  Mode jarak [Jauh v]              |  Getar  [x] Waspada 40%  Peringatan 70%   |
|  Anggaran waktu [50 ms v]         |         Bahaya 100% (minimal 50%)         |
|  Jeda antar-ukur [100 ms]         |  Buzzer [x] Nada 2.700 Hz                 |
|  Offset [0 mm]                    |  Pola   Waspada [Lambat v] Peringatan ... |
|  Batas valid 40 - 4.000 mm        | Telemetri dan sentuhan                    |
|  Batas sensor gagal [1.000 ms]    |  Interval [200 ms]  Kesehatan [30 dtk]    |
+-----------------------------------+-------------------------------------------+
| Perubahan yang akan dikirim:  Peringatan 1.000 -> 900 mm                       |
| Peringatan: zona peringatan menjadi lebih sempit. Peringatan muncul lebih lambat|
|  [Batalkan perubahan]                      [Simpan dan kirim ke perangkat]     |
+-------------------------------------------------------------------------------+
| Status: Menunggu perangkat menerapkan v8                                       |
+-------------------------------------------------------------------------------+
```

Status sinkron: `Menunggu perangkat menerapkan` → `Diterapkan di perangkat (v8)` / `Ditolak perangkat: <alasan>`. Pegangan ruler dan kolom angka selalu sinkron dua arah; pegangan dapat digeser dengan keyboard (§9). Batas dan nilai bawaan diambil dari `GET /config/schema`, bukan di-hardcode.

### 6.4 Detail perangkat, tab Riwayat

```
+-------------------------------------------------------------------------------+
| Rentang: [15 mnt] [1 j] [6 j] [24 j] [7 h] [Kustom]         [Unduh CSV]       |
+-------------------------------------------------------------------------------+
| Jarak (min/rata-rata/maks) dengan pita ambang aktif dan penanda event         |
|  [grafik uPlot; celah = perangkat tidak terhubung, tidak diisi nol]           |
+------------------------------------+------------------------------------------+
| Statistik rentang ini              | Event pada rentang ini                   |
|  Sampel 10.800                     |  daftar dapat disaring per jenis         |
|  Terukur 78,2%  Tanpa pantulan 20,1|                                          |
|  Tidak stabil 1,6%  Gagal 0,1%     |                                          |
|  Waktu terhubung 99,2%             |                                          |
+------------------------------------+------------------------------------------+
```

### 6.5 Peringatan

Tabel dengan kolom: tingkat (ikon + teks), jenis, perangkat, ringkasan, waktu pertama, jumlah kejadian, status. Filter: status, tingkat, perangkat. Panel detail di kanan: penjelasan, **apa yang perlu diperiksa** (langkah tindak lanjut singkat per jenis alert), riwayat kejadian, tombol **Akui** dan **Selesaikan** (operator ke atas). Penanda jelas: *peringatan sistem* (perlu perhatian operator) berbeda dari *event jarak* di tab Event perangkat.

### 6.6 Log

Dua tab (Sistem, Audit). Filter: tingkat, sumber, kode, perangkat, teks, rentang waktu. Tabel padat dengan baris yang dapat diperluas untuk konteks JSON. Tombol ekspor CSV.

### 6.7 Sistem

Daftar pemeriksaan, satu baris per item: Backend, Broker MQTT, Database, Sinkron waktu, CPU, Memori, Disk, Suhu CPU, Antrean ingest, Klien broker. Setiap baris: status (ikon + teks), nilai, ambang, mini-grafik 1 jam. Bila nilai tidak tersedia: "Tidak terbaca" (bukan 0).

### 6.8 Pengaturan

Bagian: Notifikasi saya (toast, suara, tingkat minimum), Pengguna (admin), Aturan peringatan (admin: aktif, tingkat, ambang, cooldown), Sistem (admin: retensi, batas waktu offline, interval simpan, zona waktu).

### 6.9 Masuk

Form sederhana; tidak ada tautan "lupa sandi" (reset oleh admin). Pesan galat tidak membedakan nama pengguna dan sandi. Pada login pertama dengan `must_change_password`, arahkan ke ganti sandi.

---

## 7. Komponen

| Komponen | Fungsi | Catatan perilaku |
|---|---|---|
| `RangeRuler` | Skala jarak dengan pita zona dan penanda langsung; mode `display` dan `edit` | Lihat §7.1 |
| `StatusBadge` | Pil status: ikon + teks (tidak warna saja) | Konektivitas, sinkron, kualitas, tingkat alert |
| `DeviceStrip` | Baris perangkat di Ringkasan | Memuat `RangeRuler` kompak, angka, sparkline |
| `LiveValue` | Angka instrumen dengan satuan | Tabular nums; menampilkan "—" bila tidak ada data |
| `FreshnessLabel` | "Terlihat 1 dtk lalu" / "Basi sejak 03:15:20" | Diperbarui tiap detik |
| `SparkTrace` | Grafik mini 60 detik | Tanpa interaksi |
| `TimeSeriesChart` | Grafik uPlot dengan pita ambang, penanda event, celah data | Zoom/pan; legenda aksesibel |
| `CommandPanel` | Tombol uji dengan parameter dan hasil | Menampilkan siklus perintah (§8.4) |
| `ConfigEditor` | Form konfigurasi + `RangeRuler` mode edit + diff | Validasi inline dari `/config/schema` |
| `SyncChip` | `Tersinkron`, `Menunggu perangkat`, `Ditolak perangkat` | |
| `AlertList` / `AlertDetail` | Pusat alert | |
| `AlertToast` | Notifikasi sementara | Kritis tidak hilang otomatis |
| `LogTable` | Tabel log dengan baris yang dapat diperluas | Virtualisasi bila besar |
| `GatewayChecklist` | Pemeriksaan gateway | |
| `ConfirmDialog` | Konfirmasi dua langkah | Untuk Mulai ulang, Rollback, Arsipkan |
| `EmptyState` | Keadaan kosong dengan langkah berikutnya | |
| `ConnectionBanner` | Status koneksi langsung ke server | |
| `SafetyNotice` | Pemberitahuan keselamatan permanen | Tidak dapat ditutup |

### 7.1 `RangeRuler`

**Anatomi:** (1) skala linear dari 0 ke `max_valid_mm` (bawaan 4.000 mm), kiri = dekat, kanan = jauh; (2) pita zona berurutan dari kiri: Bahaya, Peringatan, Waspada, Bebas; lebar pita mengikuti ambang aktif; (3) tanda skala: minor tiap 100 mm, mayor tiap 500 mm berlabel ("0", "0,5", "1,0 m"; format angka `id-ID` memakai koma desimal); (4) penanda jarak: garis vertikal 2 px berwarna zona saat ini + tutup segitiga + angka; (5) ekor jejak 5 detik dengan opasitas menurun; (6) di mode `edit`: pegangan ambang dan area histeresis.

**Pengkodean zona tidak hanya warna:** setiap pita memiliki label teks bila lebar memadai, plus pola isian berbeda (Bahaya padat, Peringatan garis diagonal rapat, Waspada garis diagonal jarang, Bebas polos) dan garis atas tebal berwarna.

| Keadaan | Tampilan |
|---|---|
| Terukur (`valid`) | Penanda penuh pada jarak |
| Tanpa pantulan (`no_target`) | Tidak ada penanda; label "Tidak ada pantulan"; ruler normal tanpa arsiran. Keterangan: bisa berarti kosong atau permukaan tidak memantul |
| Tidak stabil (`unreliable`) | Penanda putus-putus; label "Bacaan tidak stabil" |
| Sensor gagal (`error` / `sensor_fault`) | Seluruh ruler berarsir merah; label "Sensor gagal"; tidak ada penanda |
| Basi (data lebih tua dari ambang) | Penanda berongga abu; label "Basi sejak 03:15:20"; pita zona tetap terlihat redup |
| Tidak terhubung / tidak diketahui | Penanda berongga abu pada bacaan terakhir + "terakhir 03:14:10"; arsiran abu pada seluruh ruler; label "Tidak diketahui" |
| Belum ada data | Ruler kosong, label "Belum ada data" |

**Interaksi mode `edit`:** pegangan dapat diseret (pointer) atau difokuskan dan digeser dengan panah (±10 mm), Shift+panah (±100 mm); nilai tampil dan dapat diketik; pegangan tidak dapat melewati batas urutan (Bahaya < Peringatan < Waspada, selisih ≥ histeresis) atau batas aman dari `/config/schema`; pelanggaran ditampilkan sebagai pesan, bukan diam-diam dikoreksi.

**Performa:** SVG atau Canvas; pembaruan penanda di-*batch*; ≥ 5 instance kompak tetap halus (TC-FE-001, TC-NF-002).

---

## 8. State, pemberitahuan keselamatan, dan pesan

### 8.1 Pemberitahuan keselamatan (FR-SAF-008)

`SafetyNotice` selalu tampil di bagian bawah kerangka dan **tidak dapat ditutup**:

> Dashboard hanya memantau dan mengatur. Peringatan jarak dijalankan oleh perangkat itu sendiri, bukan oleh dashboard ini. Bila perangkat tidak terhubung, kondisinya tidak dapat dipastikan dari sini.

Aturan terkait: tidak ada teks "Aman", "Terlindungi", atau "Normal" untuk perangkat. Label zona memakai "Bebas" (artinya: tidak ada rintangan terdeteksi dalam jangkauan sensor).

### 8.2 Keadaan data

| Keadaan | Kriteria | Tampilan |
|---|---|---|
| Segar | Sampel ≤ `max(5 s, 3×interval)` | Normal |
| Basi | Perangkat `online` tetapi sampel lebih tua | Nilai redup + "Basi sejak …"; alert `DEVICE_DATA_STALE` |
| Tidak terhubung | `connectivity=offline` | Banner perangkat (§8.3) + ruler abu |
| Tidak diketahui | `connectivity=unknown` (belum pernah terlihat) | "Belum pernah terhubung" |
| Memuat | Menunggu respons pertama | Kerangka sementara; tanpa nilai palsu |
| Galat muat | REST gagal | Pesan spesifik + tombol "Coba lagi" |

### 8.3 Pesan keadaan (contoh teks)

| Konteks | Teks |
|---|---|
| Perangkat offline | "Perangkat tidak terhubung sejak 03:14:10. Angka di bawah adalah bacaan terakhir yang diketahui, bukan kondisi saat ini." |
| Data basi | "Data tidak diperbarui sejak 03:15:20 (12 detik lalu). Perangkat masih terhubung." |
| Koneksi langsung putus | "Koneksi langsung ke server terputus. Menyambung ulang… Data di layar mungkin sudah usang." |
| Setelah tersambung ulang | "Tersambung kembali. Data dimuat ulang." |
| Gateway: broker putus | "Server tidak terhubung ke broker MQTT. Data perangkat tidak masuk sampai broker pulih." |
| Gateway: database gagal | "Database tidak tersedia. Data baru tidak tersimpan; tampilan langsung masih berjalan." |
| Sensor gagal | "Sensor jarak gagal membaca. Perangkat sedang memberi pola peringatan sensor gagal." |

### 8.4 Siklus perintah

| Status | Teks |
|---|---|
| `sent` | "Perintah dikirim ke perangkat." |
| `accepted` | "Perangkat menerima perintah." |
| `completed` | "Selesai: uji getaran 1.000 ms pada 60%." |
| `rejected` (`busy_alert_active`) | "Ditolak perangkat: sedang ada peringatan jarak aktif. Coba lagi saat perangkat bebas." |
| `rejected` (`invalid_params`) | "Ditolak perangkat: nilai di luar batas. Periksa durasi dan intensitas." |
| `expired` / `timeout` | "Perangkat tidak merespons. Periksa sambungan perangkat lalu coba lagi." |
| Perangkat offline (409) | "Perangkat sedang tidak terhubung, perintah tidak dikirim." |

### 8.5 Dialog konfirmasi berisiko

| Aksi | Judul dan isi |
|---|---|
| Mulai ulang | "Mulai ulang sightx-01? Peringatan jarak tidak aktif selama beberapa detik saat perangkat menyala kembali." Tombol: **Mulai ulang perangkat** / Batal |
| Simpan konfigurasi dengan peringatan keselamatan | Menampilkan daftar `warnings` dari API; tombol: **Tetap kirim konfigurasi** / Kembali |
| Rollback | "Kembalikan ke konfigurasi versi 5? Ini akan diterbitkan sebagai versi baru (v9)." |
| Arsipkan perangkat | "Arsipkan sightx-01? Data riwayat tetap tersimpan. Alert offline tidak akan dibuat lagi." |

### 8.6 Notifikasi

| Jenis | Perlakuan |
|---|---|
| Event jarak (`alert_level_changed`) | **Tidak** memunculkan toast; hanya mengubah instrumen dan tab Event |
| Alert `info`/`warning` | Toast 8 detik, masuk badge dan pusat alert |
| Alert `critical` | Toast **menetap** hingga ditutup atau diakui; `aria-live="assertive"`; suara opsional (nada khas + padanan visual) |
| Hasil perintah | Muncul di `CommandPanel`; toast singkat hanya untuk penolakan/gagal |
| Konfigurasi | Perubahan `SyncChip` + toast bila ditolak |

---

## 9. Aksesibilitas (target WCAG 2.2 AA)

| Area | Persyaratan |
|---|---|
| Kontras | Teks ≥ 4,5:1, komponen non-teks dan pita zona ≥ 3:1 terhadap latar. Teks pada Waspada dan Peringatan memakai varian tua (`--c-zone-*-text`). Nilai kontras **belum diukur**; verifikasi di TC-FE-009 |
| Tidak hanya warna | Status memakai ikon + teks; zona memakai pola + label; kualitas bacaan memakai label |
| Keyboard | Semua fungsi dapat dijangkau dengan keyboard; urutan fokus logis; tautan lompat ke konten; pegangan `RangeRuler` dapat difokuskan (peran `slider`, `aria-valuemin/max/now`, `aria-valuetext` berbahasa Indonesia, mis. "Peringatan 1.000 milimeter") |
| Fokus | Indikator fokus selalu terlihat (≥ 3 px, kontras ≥ 3:1) |
| Pembaca layar | `lang="id"`; perubahan status ringkas lewat `aria-live="polite"`; alert kritis `assertive`; nilai jarak langsung **tidak** diumumkan terus-menerus (hanya perubahan level) |
| Gerak | `prefers-reduced-motion` menghilangkan interpolasi penanda dan animasi |
| Ukuran target | ≥ 24×24 px (WCAG 2.2), disarankan 44 px untuk kontrol sentuh |
| Zoom | Reflow pada 200% dan 400% tanpa scroll dua arah untuk konten utama |
| Waktu | Tidak ada batas waktu tersembunyi; toast kritis tidak hilang otomatis |
| Formulir | Label eksplisit, galat inline dengan teks dan hubungan `aria-describedby` |

---

## 10. Responsif

| Lebar | Perilaku |
|---|---|
| ≥ 1200 px (desktop) | Rel navigasi kiri; Detail dua kolom |
| 768–1199 px (tablet) | Rel menyempit (ikon + teks pendek); Detail satu kolom, panel Perangkat di bawah instrumen |
| < 768 px (ponsel) | Bilah atas + panel navigasi; baris perangkat menumpuk (ruler lebar penuh); form konfigurasi satu kolom; tabel log menjadi daftar; pegangan ruler tetap dapat dipakai dengan kolom angka sebagai alternatif utama |

Target browser: Chrome, Edge, Firefox, Safari dua versi mayor terakhir (ASM-08). Pengujian aksi berisiko di ponsel dilakukan khusus (salah sentuh).

---

## 11. Panduan penulisan

- Bahasa Indonesia, kalimat biasa (sentence case), kata kerja aktif.
- Tombol menyebut hasilnya: "Simpan dan kirim ke perangkat", bukan "Kirim". Nama aksi konsisten dari tombol ke toast ("Uji getaran" → "Uji getaran selesai").
- Galat spesifik, tanpa permintaan maaf, dengan langkah perbaikan.
- Keadaan kosong memberi langkah berikutnya.
- Format: angka `id-ID` (koma desimal, titik ribuan), satuan "mm"/"m", waktu 24 jam; zona waktu mengikuti pengaturan (ASM-12).

| Konteks | Teks |
|---|---|
| Belum ada perangkat | "Belum ada perangkat. Daftarkan perangkat pertama untuk mulai memantau." Tombol: **Daftarkan perangkat** (admin); non-admin: "Minta admin mendaftarkan perangkat." |
| Tidak ada alert | "Tidak ada peringatan terbuka." |
| Tidak ada riwayat | "Belum ada data pada rentang ini. Coba perluas rentang waktu." |
| Galat login | "Nama pengguna atau sandi salah." |
| Akun terkunci | "Akun terkunci sementara karena terlalu banyak percobaan. Coba lagi dalam 15 menit atau hubungi admin." |
| Tanpa izin | "Peran Anda tidak dapat melakukan ini. Hubungi admin bila perlu akses." |
| Validasi ambang | "Ambang Bahaya harus lebih kecil dari ambang Peringatan, dengan selisih minimal 100 mm." |

Istilah baku: **Perangkat**, **Peringatan** (zona), **Alert** dipakai untuk peringatan sistem di Pusat Alert, ditulis "Peringatan sistem" di UI agar tidak tertukar dengan zona Peringatan. **Bebas**, **Waspada**, **Peringatan**, **Bahaya**, **Sensor gagal**.

---

## 12. Perilaku real-time

| Aspek | Aturan |
|---|---|
| Sumber | WebSocket backend (API-SPEC §12); tidak ada polling telemetri |
| Pembaruan UI | Di-*batch* tiap ≤ 100 ms; penanda ruler diinterpolasi 120 ms (nol bila reduced motion) |
| Jendela grafik langsung | 5 menit, ring buffer di klien; riwayat lebih lama dari REST |
| Tab tersembunyi | Render dijeda; saat terlihat kembali, resync ringan |
| Kesegaran | Dihitung di klien dari `ts` sampel terakhir dan interval; `FreshnessLabel` diperbarui tiap detik |
| Reconnect | Backoff 1→15 s; `ConnectionBanner` selalu menyatakan keadaan; resync wajib setelah tersambung |
| Beberapa perangkat | Throttle server 10 pesan/detik/perangkat; UI sanggup 5 perangkat (TGT-14) |

---

## 13. Aset dan operasi offline

1. Font Atkinson Hyperlegible, ikon (SVG inline), dan semua aset disertakan di bundel; **tidak ada** CDN, Google Fonts, analitik, atau peta eksternal (NFR-OFF-001).
2. Tumpukan font memiliki *fallback* `system-ui` agar tampilan tetap layak bila berkas font gagal dimuat.
3. Header `Content-Security-Policy` ketat dari Nginx (`default-src 'self'`; `connect-src 'self' ws: wss:`), sehingga permintaan eksternal diblokir dan terdeteksi di uji (TC-FE-011).
4. Dashboard terintegrasi menerima data dan perintah melalui gateway. Aset disajikan lokal, dengan service worker di luar ruang lingkup MVP.

---

## 14. Hal yang belum diputuskan

| Item | Status |
|---|---|
| Persona dan konteks penggunaan (ASM-02, ASM-03) | Perlu konfirmasi; memengaruhi §1 dan §9 |
| Mode gelap | Ditunda ke F2 (perlu uji kontras ulang) |
| Pustaka grafik dan sistem styling (TBD-21) | Usulan uPlot + CSS variables |
| Label akhir zona dan istilah ("Bebas" vs alternatif) | Perlu validasi dengan operator |
| Gestur sentuh dan umpan balik status (TBD-12) | Memengaruhi teks diagnostik dan event `touch` |
| HTTPS dan cookie `Secure` (TBD-11) | Memengaruhi alur login dan WebSocket |
| Internasionalisasi | Di luar MVP (ASM-10) |
| Kalibrasi terpandu sensor | F2 (FR-CFG-010) |

---

## 15. Keterlacakan

| Layar/komponen | Requirement |
|---|---|
| `RangeRuler`, `DeviceStrip`, Ringkasan | FR-MON-007, FR-RT-002…003, FR-DEV-002 |
| Detail Langsung, `CommandPanel` | FR-CTL-001…012, FR-RT-004 |
| Konfigurasi, `ConfigEditor`, `SyncChip` | FR-CFG-001…009 |
| Riwayat, `TimeSeriesChart` | FR-HIS-003…005, FR-HIS-007 |
| Pusat alert, `AlertToast` | FR-ALR-001…006 |
| Log | FR-LOG-003…004 |
| Sistem | FR-CON-004…005 |
| `SafetyNotice`, keadaan data | FR-SAF-008, FR-RT-003 |
| Aksesibilitas, aset offline | NFR-USA-002, NFR-OFF-001 |
