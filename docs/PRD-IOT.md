# PRD — SIGHTX IoT System

| Atribut | Nilai |
|---|---|
| Proyek | SIGHTX IoT System |
| Dokumen | Product Requirements Document (PRD) — dokumen induk |
| Versi | 0.1.1-draft |
| Tanggal | 3 Desember 2026 |
| Status | **Draft — menunggu review M0.** Dashboard tersedia dengan simulator browser. |
| Peran penulis | Senior IoT System Analyst & Product Manager |
| Dokumen terkait | [SYSTEM-ARCHITECTURE](SYSTEM-ARCHITECTURE.md) · [HARDWARE-SPECIFICATION](HARDWARE-SPECIFICATION.md) · [SOFTWARE-SPECIFICATION](SOFTWARE-SPECIFICATION.md) · [MQTT-PROTOCOL](MQTT-PROTOCOL.md) · [DATABASE-DESIGN](DATABASE-DESIGN.md) · [API-SPECIFICATION](API-SPECIFICATION.md) · [UI-UX-SPECIFICATION](UI-UX-SPECIFICATION.md) · [TESTING-PLAN](TESTING-PLAN.md) · [RISK-REGISTER](RISK-REGISTER.md) |

---

## 1. Cara membaca dokumen ini

### 1.1 Konvensi penanda

Setiap pernyataan dalam paket dokumentasi diberi penanda agar developer dapat membedakan apa yang **wajib**, apa yang **diasumsikan**, dan apa yang **belum diputuskan**.

| Penanda | Arti | Cara memperlakukannya |
|---|---|---|
| **DEC-nn** | Keputusan yang sudah ditetapkan di brief proyek (stack, scope). | Jangan diubah tanpa persetujuan pemberi tugas. |
| **REQ / FR-xxx-nnn / NFR-xxx-nnn** | Requirement: harus dipenuhi dan harus bisa diverifikasi lewat pengujian. | Diimplementasikan dan diuji. |
| **ASM-nn** | Asumsi: dianggap benar untuk perencanaan tetapi **belum terverifikasi**. | Validasi lebih awal; bila salah, revisi dokumen. |
| **TGT-nn** | Target kinerja: sasaran terukur, **bukan jaminan**. | Diukur saat pengujian; hasil dilaporkan apa adanya. |
| **TBD-nn** | Keputusan belum ditentukan. Sering disertai rekomendasi sementara. | Butuh konfirmasi sebelum bagian terkait dibangun. |
| **ADR-nn** | Keputusan desain yang **diusulkan** dokumen ini (lihat SYSTEM-ARCHITECTURE §12). | Berlaku sebagai baseline setelah review; dapat diubah lewat revisi. |

### 1.2 Prioritas dan fase

- Prioritas (MoSCoW): **M** Must, **S** Should, **C** Could, **W** Won't (untuk fase ini).
- Fase: **MVP** (rilis 1.0) atau **F2** (setelah MVP).

### 1.3 Prinsip kejujuran dokumen

1. Status pengujian formal dan prosedur pelaporan tercatat di [TESTING-PLAN](TESTING-PLAN.md). Pemeriksaan prototipe browser memiliki cakupan sebagaimana dijabarkan pada panduan dashboard.
2. Dokumen ini **tidak** menganggap ada perangkat keras yang sudah tersedia atau sudah teruji. Lihat HARDWARE-SPECIFICATION §3.
3. Angka seperti ambang jarak, retensi, dan interval adalah **nilai awal usulan**, bukan hasil validasi lapangan.
4. Spesifikasi komponen (VL53L1X, TTP223, Raspberry Pi 5, ESP32) ditulis berdasarkan pengetahuan umum datasheet. Nilai yang kritis **wajib diverifikasi** terhadap datasheet dan modul yang benar-benar dipakai.

---

## 2. Ringkasan eksekutif

SIGHTX IoT System dirancang sebagai sistem IoT lokal untuk perangkat peringatan jarak berbasis ESP32. Perangkat menggunakan VL53L1X untuk jarak, TTP223 untuk sentuhan, serta motor getar dan buzzer untuk umpan balik. Rancangan gateway Raspberry Pi 5 mencakup Mosquitto, FastAPI, PostgreSQL, dan dashboard React.

Tiga hal yang membentuk seluruh dokumen ini:

1. **Keselamatan ada di perangkat.** Seluruh logika peringatan dasar berjalan di ESP32 tanpa bergantung pada WiFi, MQTT, Raspberry Pi, atau dashboard. Dashboard hanya memantau dan mengatur; ia **bukan** kontrol keselamatan (DEC-14, FR-SAF-001, FR-SAF-008).
2. **Lokal dulu.** Seluruh fungsi berjalan tanpa internet (DEC-13). Tidak ada CDN, font eksternal, atau layanan cloud pada runtime.
3. **Scope hanya IoT.** Tidak ada AI, YOLO, computer vision, OCR, atau object detection (DEC-12).

Bentuk MVP: satu gateway, 1–5 perangkat (ASM-05), tiga peran pengguna, pemantauan real-time, riwayat, kontrol uji aktuator, konfigurasi sensor dan ambang, peringatan sistem, log, dan status konektivitas.

---

## 3. Hasil analisis repositori

Proyek dimulai dari kumpulan spesifikasi tanpa kode warisan (ASM-01). Repositori sekarang memuat dashboard React dan dokumentasi teknis.

| Bagian | Status |
|---|---|
| `frontend/` | Aplikasi React + Vite + TypeScript dengan simulator browser untuk pemantauan, konfigurasi, perintah, peringatan, dan log. |
| `docs/` | PRD, spesifikasi, kontrak, rencana uji, dan gambar referensi hardware. Review M0 masih terbuka. |
| Firmware ESP32 dan gateway | Rancangan implementasi mencakup firmware, Mosquitto, FastAPI, PostgreSQL, dan simulator perangkat MQTT. |

Lihat alur penggunaan dan batas cakupan aplikasi saat ini di [Panduan dashboard simulasi](DASHBOARD-SIMULATION.md).

---

## 4. Latar belakang, tujuan, dan non-tujuan

### 4.1 Latar belakang

SIGHTX dirancang sebagai perangkat yang memberi peringatan jarak melalui getaran dan suara (ASM-02). Developer membutuhkan sistem pendukung untuk memantau sensor, memastikan perangkat hidup dan terhubung, menyetel ambang tanpa flash ulang firmware, dan menelusuri riwayat saat menguji dan memelihara perangkat.

### 4.2 Tujuan produk

| ID | Tujuan |
|---|---|
| G-1 | Peringatan jarak bekerja andal di perangkat, dengan atau tanpa jaringan. |
| G-2 | Operator dapat melihat kondisi sensor dan perangkat secara real-time dari dashboard lokal. |
| G-3 | Operator dapat menguji aktuator dan mengubah konfigurasi sensor secara aman dan terlacak. |
| G-4 | Teknisi dapat menelusuri riwayat telemetri, event, alert, dan log untuk diagnosis. |
| G-5 | Seluruh sistem berjalan di jaringan lokal tanpa internet. |
| G-6 | Dokumentasi cukup jelas bagi developer untuk membangun tanpa bertanya ulang pada hal mendasar. |

### 4.3 Non-tujuan (di luar scope saat ini)

| Di luar scope | Alasan |
|---|---|
| AI, YOLO, Computer Vision, OCR, Object Detection, kamera | DEC-12. Scope saat ini hanya IoT. |
| Layanan cloud, akun cloud, remote access lewat internet | DEC-13. |
| Aplikasi mobile native | Dashboard web responsif sudah cukup untuk MVP. |
| Antarmuka untuk pengguna akhir pembawa perangkat | ASM-03. Pengguna akhir berinteraksi lewat getaran, suara, dan sentuhan, bukan dashboard. |
| Sertifikasi keselamatan atau klaim medis | TBD-23. Sistem **tidak** boleh dipasarkan atau dipresentasikan sebagai alat keselamatan bersertifikat. |
| OTA firmware update | TBD-15. Update via USB pada MVP. |
| Notifikasi eksternal (Telegram, email, SMS) | TBD-17. Hanya bila ada internet, dan bukan MVP. |
| Navigasi, GPS, peta | Tidak ada di brief. |

---

## 5. Pemangku kepentingan dan persona

| Persona | Peran sistem | Kebutuhan utama |
|---|---|---|
| **Teknisi / Developer IoT** | `admin` atau `operator` | Bring-up hardware, melihat telemetri mentah, log, dan health; mendiagnosis masalah. |
| **Operator / Penguji** | `operator` | Menyetel ambang dan umpan balik, menjalankan uji getaran/buzzer, memantau sesi uji. |
| **Administrator sistem** | `admin` | Kelola pengguna, retensi, aturan alert, backup, registrasi perangkat. |
| **Pengamat** | `viewer` | Melihat status dan riwayat tanpa mengubah apa pun. |
| *Pengguna akhir pembawa perangkat* | Bukan pengguna dashboard | Menerima peringatan lokal; harus aman meski seluruh sistem lain mati. |

---

## 6. Konteks sistem

```mermaid
flowchart LR
    subgraph Perangkat["Perangkat SIGHTX (ESP32)"]
        S1["VL53L1X<br/>sensor jarak"]
        S2["TTP223<br/>sensor sentuh"]
        L["Logika peringatan lokal<br/>(mandiri)"]
        A1["Motor getar"]
        A2["Buzzer"]
        S1 --> L
        S2 --> L
        L --> A1
        L --> A2
    end

    subgraph Gateway["Raspberry Pi 5 — gateway & server lokal"]
        B["Mosquitto<br/>MQTT broker"]
        API["FastAPI<br/>backend"]
        DB[("PostgreSQL")]
        WEB["Web dashboard<br/>React + Vite + TS"]
        B <--> API
        API <--> DB
        API --> WEB
    end

    Perangkat <-->|"WiFi 2.4 GHz lokal<br/>MQTT 3.1.1"| B
    U["Operator / Teknisi<br/>(browser di jaringan lokal)"] <-->|"HTTP(S) + WebSocket"| WEB
```

Batas penting: panah dari `Logika peringatan lokal` ke aktuator **tidak melewati jaringan**. Jika seluruh kotak Gateway hilang, perangkat tetap memberi peringatan.

---

## 7. Prinsip desain dan keselamatan

| ID | Prinsip |
|---|---|
| SP-1 | **Keselamatan lokal.** Peringatan dasar dihitung dan dijalankan di ESP32. Tidak ada jalur keselamatan yang bergantung pada jaringan. |
| SP-2 | **Fail-safe.** Ketiadaan data atau data tidak valid bukan berarti aman. Perangkat harus menandai kegagalan sensor dengan umpan balik yang berbeda. |
| SP-3 | **Dashboard ≠ kontrol keselamatan.** Dashboard tidak boleh dijadikan satu-satunya cara memberi peringatan, dan tidak boleh menyiratkan jaminan keselamatan. |
| SP-4 | **Perintah jarak jauh tidak boleh melemahkan keselamatan.** Remote tidak dapat mematikan logika peringatan. Konfigurasi dibatasi batas aman yang ditegakkan firmware. |
| SP-5 | **Tidak ada perintah basi.** Perintah aktuator tidak diantrekan untuk perangkat offline. |
| SP-6 | **Jujur soal status.** Bila tidak terhubung, dashboard menyatakan status tidak diketahui. Dashboard tidak mengklaim perangkat "bekerja normal". |
| SP-7 | **Lokal tanpa internet.** Tidak ada ketergantungan runtime pada layanan eksternal. |
| SP-8 | **Terlacak.** Perintah, perubahan konfigurasi, dan aksi pengguna masuk audit log. |

---

## 8. Keputusan yang sudah ditetapkan (DEC)

| ID | Keputusan |
|---|---|
| DEC-01 | Raspberry Pi 5 (4 GB) sebagai IoT gateway dan server lokal. |
| DEC-02 | ESP32 sebagai main IoT controller. |
| DEC-03 | VL53L1X sebagai sensor jarak. |
| DEC-04 | TTP223 sebagai touch sensor. |
| DEC-05 | Vibration motor sebagai aktuator. |
| DEC-06 | Buzzer sebagai indikator. |
| DEC-07 | MQTT sebagai protokol komunikasi. |
| DEC-08 | Mosquitto sebagai MQTT broker. |
| DEC-09 | FastAPI sebagai backend. |
| DEC-10 | PostgreSQL sebagai database. |
| DEC-11 | React + Vite + TypeScript sebagai web dashboard. |
| DEC-12 | Scope saat ini hanya IoT; tanpa AI/YOLO/CV/OCR/Object Detection. |
| DEC-13 | Sistem lokal tanpa ketergantungan internet. |
| DEC-14 | Logika peringatan dasar tetap berjalan di ESP32 saat Pi atau MQTT offline. |
| DEC-15 | Dokumentasi berbahasa Indonesia dengan diagram Mermaid. |

---

## 9. Asumsi (ASM)

Asumsi berikut berasal dari perencanaan awal. Bukti yang sudah tersedia dicatat pada baris terkait.

| ID | Asumsi | Cara validasi | Dampak bila salah |
|---|---|---|---|
| ASM-01 | Proyek bermula tanpa kode warisan. | Inventaris awal menemukan spesifikasi. Repositori berisi dokumentasi dan frontend baru sebagaimana dicatat pada §3. | Sesuaikan spesifikasi perangkat lunak dan data bila ditemukan sistem yang sudah berjalan. |
| ASM-02 | Perangkat berfungsi sebagai alat peringatan rintangan (getaran + suara) dengan satu sensor jarak. Bentuk fisik (wearable, tongkat, handheld) belum diketahui. | Konfirmasi dengan pemberi tugas. | Pola umpan balik, penempatan sensor, dan ambang berubah. |
| ASM-03 | Dashboard dipakai teknisi/operator, bukan pengguna akhir. | Konfirmasi persona. | Persyaratan aksesibilitas dan fitur dashboard berubah. |
| ASM-04 | Jaringan lokal WiFi 2.4 GHz (ESP32 klasik tidak mendukung 5 GHz). | Cek varian ESP32 (TBD-01). | Topologi jaringan berubah. |
| ASM-05 | Skala MVP: 1–5 perangkat dan ≤ 10 akun pengguna. | Konfirmasi kebutuhan. | Kapasitas, partisi DB, dan ACL berubah. |
| ASM-06 | Perangkat selalu berada dalam jangkauan WiFi gateway saat dipantau. | Uji jangkauan. | Lebih banyak waktu offline; buffering makin penting. |
| ASM-07 | Tidak ada internet. Sinkronisasi waktu hanya dari gateway. | Konfirmasi lingkungan. | Strategi waktu (ADR-09). |
| ASM-08 | Browser modern (Chrome, Edge, Firefox, Safari, dua versi mayor terakhir). | Konfirmasi klien. | Target build frontend. |
| ASM-09 | **Hardware belum dianggap tersedia atau teruji.** | Inventaris fisik (HARDWARE-SPEC §3). | Jadwal M1 dan semua klaim HIL. |
| ASM-10 | Bahasa UI hanya Indonesia (`id-ID`). | Konfirmasi. | Perlu i18n. |
| ASM-11 | Satu gateway tanpa redundansi. | Konfirmasi toleransi SPOF. | Arsitektur HA di luar scope. |
| ASM-12 | Zona waktu tampilan bawaan `Asia/Jakarta`, dapat diubah di pengaturan. | Konfirmasi. | Konfigurasi default. |
| ASM-13 | Perangkat ESP32 punya catu daya stabil (baterai atau USB). Jenis belum ditentukan (TBD-03). | Pilih desain daya. | Anggaran daya, event low-battery. |
| ASM-14 | Volume data: ±86.400 baris/hari/perangkat pada 1 Hz, ±100 B/baris termasuk indeks (perkiraan kasar). | Ukur saat M2. | Retensi dan ukuran disk. |
| ASM-15 | Ambang bawaan (500/1000/1500 mm) hanya titik awal untuk pengujian. | Uji dengan pengguna dan skenario nyata. | Angka default di semua dokumen. |

---

## 10. Keputusan belum ditentukan (TBD)

| ID | Keputusan | Rekomendasi sementara | Blokir untuk |
|---|---|---|---|
| TBD-01 | Varian ESP32: WROOM-32 DevKit, WROVER, S3, lainnya | ESP32 dual-core (mis. WROOM-32 atau S3) agar tugas keselamatan terpisah dari stack WiFi | Pin mapping, firmware |
| TBD-02 | Topologi jaringan: Pi sebagai Access Point atau router lokal yang sudah ada | Pi sebagai AP terisolasi (tanpa routing ke internet) bila tidak ada router | Jaringan, provisioning |
| TBD-03 | Catu daya unit ESP32: baterai (jenis, kapasitas, charger, proteksi), pemantauan baterai | Li-ion/LiPo dengan proteksi dan pembagi tegangan ke ADC1 | Daya, event low-battery |
| TBD-04 | Jenis buzzer: aktif atau pasif | Pasif bila butuh nada berbeda per level | Firmware, config `frequency_hz` |
| TBD-05 | Jenis motor getar (ERM koin / LRA) dan driver (MOSFET/transistor / driver haptic khusus) | ERM + MOSFET + dioda flyback untuk MVP | Hardware, pola getar |
| TBD-06 | Bentuk fisik, enclosure, penempatan dan orientasi sensor, jendela sensor | Tentukan setelah ASM-02 dikonfirmasi | Kalibrasi, ROI |
| TBD-07 | Autentikasi MQTT: password + ACL saja, atau TLS (server cert / client cert) di MVP | Password + ACL di MVP; TLS sebagai target hardening | Keamanan, firmware |
| TBD-08 | Provisioning perangkat (WiFi, kredensial MQTT, device_id): serial CLI atau captive portal | Serial CLI (USB) di MVP | Firmware, operasional |
| TBD-09 | Media penyimpanan Pi: microSD atau NVMe/SSD | NVMe/SSD untuk database bila tersedia | Reliabilitas DB |
| TBD-10 | Retensi data final | Lihat DATABASE-DESIGN §8 | Ukuran disk |
| TBD-11 | Penyajian frontend: Nginx atau FastAPI static; HTTPS (self-signed/CA lokal) atau HTTP | Nginx; HTTPS dengan CA lokal | Deploy, keamanan |
| TBD-12 | Gestur sentuh dan fungsinya | Usulan di MQTT-PROTOCOL §9 dan HARDWARE-SPEC §6 | Firmware, UI |
| TBD-13 | Ambang bawaan dan kebijakan kualitas bacaan (`no_target`, `unreliable`) | Nilai awal di §15; validasi empiris | Firmware, risiko R-03 |
| TBD-14 | Skala perangkat melebihi 5 | Tidak direncanakan | Kapasitas |
| TBD-15 | OTA firmware update | F2 | Firmware, keamanan |
| TBD-16 | Baterai RTC Raspberry Pi | Pasang baterai RTC bila waktu harus benar setelah mati total | Timestamp |
| TBD-17 | Notifikasi eksternal saat internet tersedia | F2 | Alert |
| TBD-18 | Model peran (3 peran cukup atau perlu lebih granular) | `admin`, `operator`, `viewer` | Auth |
| TBD-19 | Bahasa antarmuka tambahan / internasionalisasi | Hanya Indonesia (`id-ID`) di MVP (ASM-10); teks UI dipusatkan agar i18n mudah ditambahkan | UI |
| TBD-20 | Framework firmware: Arduino-ESP32 atau ESP-IDF | Arduino-ESP32 + PlatformIO + FreeRTOS | Firmware |
| TBD-21 | Pustaka UI: sistem styling dan chart | CSS variables + uPlot | Frontend |
| TBD-22 | Strategi dan lokasi backup DB | `pg_dump` terjadwal ke media eksternal | Operasional |
| TBD-23 | Aspek regulasi dan klaim produk bila dipakai sebagai alat bantu | Tinjau sebelum pilot dengan pengguna nyata | Rilis, risiko R-25 |
| TBD-24 | Deployment: Docker Compose atau systemd | Docker Compose | Deploy |
| TBD-25 | Perlakuan sensor tunggal vs penambahan sensor lain | Di luar scope; dicatat sebagai risiko R-01 | Keselamatan |

---

## 11. Kebutuhan fungsional

Kolom **Pri** = prioritas, **Fase** = MVP/F2. Verifikasi memetakan ke ID di [TESTING-PLAN](TESTING-PLAN.md).

### 11.1 Sensor monitoring (FR-MON)

| ID | Requirement | Pri | Fase |
|---|---|---|---|
| FR-MON-001 | Firmware membaca VL53L1X pada periode terkonfigurasi (default 10 Hz) dan menghasilkan `distance_mm`, `range_status` mentah, dan `quality`. | M | MVP |
| FR-MON-002 | Firmware membaca TTP223 dengan debounce, mengenali tap dan long press, dan mengirim event `touch`. | M | MVP |
| FR-MON-003 | Firmware menentukan `alert_level` (`clear`, `caution`, `warning`, `danger`, `sensor_fault`) dari jarak dengan histeresis dan debounce sampel. | M | MVP |
| FR-MON-004 | Bacaan non-valid tidak boleh diperlakukan sebagai "aman" secara diam-diam. `quality` (`valid`, `no_target`, `unreliable`, `error`) dilaporkan dan dihitung. | M | MVP |
| FR-MON-005 | Firmware mendeteksi kegagalan sensor (init gagal, I2C timeout, `error` berkelanjutan ≥ `fault_timeout_ms`), masuk `sensor_fault`, mengirim event, dan memberi umpan balik fail-safe. | M | MVP |
| FR-MON-006 | Firmware memulihkan sensor/bus I2C otomatis (reset XSHUT, re-init) dengan backoff. | S | MVP |
| FR-MON-007 | Dashboard menampilkan jarak terbaru, `alert_level`, `quality`, dan status sentuh per perangkat. | M | MVP |

### 11.2 Device status monitoring (FR-DEV)

| ID | Requirement | Pri | Fase |
|---|---|---|---|
| FR-DEV-001 | Admin dapat mendaftarkan perangkat (`device_id` unik, nama, deskripsi). | M | MVP |
| FR-DEV-002 | Dashboard menampilkan status `online`/`offline`/`unknown`, `last_seen`, uptime, versi firmware, revisi hardware, reset reason, IP, RSSI. | M | MVP |
| FR-DEV-003 | Perangkat mengirim health telemetry berkala (default 30 s). | M | MVP |
| FR-DEV-004 | Admin dapat menonaktifkan/mengarsipkan perangkat tanpa menghapus data historis. | S | MVP |
| FR-DEV-005 | Sistem mendeteksi reboot tak terduga dan mencatat `reset_reason`. | S | MVP |

### 11.3 Real-time telemetry (FR-RT)

| ID | Requirement | Pri | Fase |
|---|---|---|---|
| FR-RT-001 | Perangkat mem-publish telemetri sensor via MQTT pada interval terkonfigurasi (default 200 ms). | M | MVP |
| FR-RT-002 | Backend meneruskan telemetri ke dashboard lewat WebSocket, dibatasi maks 10 pesan/detik/perangkat. | M | MVP |
| FR-RT-003 | Dashboard menampilkan indikator kesegaran data (`fresh`/`stale`) dan tidak menampilkan data basi seolah-olah terkini. | M | MVP |
| FR-RT-004 | Perubahan status perangkat, alert, hasil perintah, dan status konfigurasi tampil real-time tanpa reload. | M | MVP |
| FR-RT-005 | Dashboard menyambung ulang WebSocket otomatis dengan backoff lalu melakukan resync state lewat REST. | M | MVP |

### 11.4 Device control (FR-CTL)

| ID | Requirement | Pri | Fase |
|---|---|---|---|
| FR-CTL-001 | Perintah `vibration_test` (durasi ≤ 3000 ms, intensitas 10–100%). | M | MVP |
| FR-CTL-002 | Perintah `buzzer_test` (durasi ≤ 2000 ms). | M | MVP |
| FR-CTL-003 | Perintah `set_mute` untuk bisukan/aktifkan buzzer. | S | MVP |
| FR-CTL-004 | Perintah `identify` (pola khas untuk menemukan perangkat). | C | MVP |
| FR-CTL-005 | Perintah `reboot` dengan konfirmasi dua langkah di UI. | S | MVP |
| FR-CTL-006 | Perintah `request_status` memaksa publish health segera. | S | MVP |
| FR-CTL-007 | Siklus hidup perintah dengan ACK: `pending → sent → accepted → completed`, atau `rejected`/`failed`/`expired`/`timeout`; tampil di UI. | M | MVP |
| FR-CTL-008 | Perintah aktuator **tidak diantrekan**; untuk perangkat offline ditolak dengan HTTP 409. | M | MVP |
| FR-CTL-009 | Perangkat menolak perintah aktuator saat `alert_level` bukan `clear` (`busy_alert_active`). | M | MVP |
| FR-CTL-010 | Perintah idempoten berdasarkan `cmd_id` (duplikat tidak dieksekusi ulang). | M | MVP |
| FR-CTL-011 | Semua perintah dicatat di audit log. | M | MVP |
| FR-CTL-012 | Tidak ada perintah yang dapat menonaktifkan logika peringatan lokal. | M | MVP |

### 11.5 Sensor configuration (FR-CFG)

| ID | Requirement | Pri | Fase |
|---|---|---|---|
| FR-CFG-001 | Konfigurasi sensor: `distance_mode`, `timing_budget_ms`, `inter_measurement_ms`, `offset_mm`, `min_valid_mm`, `max_valid_mm`, `fault_timeout_ms`, `unreliable_hold_ms`. ROI (`roi.width`/`roi.height`) sebagai opsi lanjutan. | M (ROI: C) | MVP |
| FR-CFG-002 | Konfigurasi ambang: `caution_mm`, `warning_mm`, `danger_mm`, `hysteresis_mm`, `escalate_samples`, `deescalate_samples`. | M | MVP |
| FR-CFG-003 | Konfigurasi umpan balik: getar (enable, intensitas per level), buzzer (enable, frekuensi bila pasif), pola preset per level. | M | MVP |
| FR-CFG-004 | Konfigurasi telemetri: `interval_ms`, `health_interval_s`; konfigurasi sentuh: `tap_max_ms`, `long_press_ms`. | M | MVP |
| FR-CFG-005 | Validasi dua lapis: backend (skema, batas) dan firmware (batas aman, urutan ambang). Firmware adalah otoritas akhir. | M | MVP |
| FR-CFG-006 | Pola *desired/reported* dengan `config_version`, pesan retained; UI menampilkan status `synced`/`pending`/`rejected`. | M | MVP |
| FR-CFG-007 | Firmware menyimpan konfigurasi di NVS, menjaga *last-known-good*, dan memiliki default aman terkompilasi. | M | MVP |
| FR-CFG-008 | Riwayat versi konfigurasi dan rollback ke versi sebelumnya. | S | MVP |
| FR-CFG-009 | UI menampilkan pratinjau ambang pada `RangeRuler` dan memperingatkan perubahan yang menurunkan keselamatan. | S | MVP |
| FR-CFG-010 | Kalibrasi offset/xtalk VL53L1X terpandu. | C | F2 |

### 11.6 Alert and notification (FR-ALR)

| ID | Requirement | Pri | Fase |
|---|---|---|---|
| FR-ALR-001 | Sistem membedakan **proximity event** (volume tinggi, riwayat saja) dari **system alert** (butuh perhatian operator). | M | MVP |
| FR-ALR-002 | Mesin aturan backend dengan aturan bawaan (DATABASE-DESIGN §7.2). | M | MVP |
| FR-ALR-003 | Siklus hidup alert: `active → acknowledged → resolved` (otomatis/manual), dengan deduplikasi dan cooldown. | M | MVP |
| FR-ALR-004 | Notifikasi in-app real-time: toast, badge, pusat alert; suara dapat dimatikan per pengguna. | M | MVP |
| FR-ALR-005 | Severity `info`/`warning`/`critical` dengan filter. | M | MVP |
| FR-ALR-006 | Admin dapat mengubah aturan (aktif, ambang, severity, cooldown). | S | MVP |
| FR-ALR-007 | Tidak ada ketergantungan pada layanan eksternal untuk alert. | M | MVP |
| FR-ALR-008 | Saluran eksternal (Telegram/email) bila internet tersedia. | W | F2 |

### 11.7 Telemetry history (FR-HIS)

| ID | Requirement | Pri | Fase |
|---|---|---|---|
| FR-HIS-001 | Backend menyimpan telemetri mentah ter-downsample (default 1 Hz) plus semua sampel yang menyertai transisi alert. | M | MVP |
| FR-HIS-002 | Backend membuat agregat per 1 menit. | M | MVP |
| FR-HIS-003 | API riwayat mendukung rentang waktu, resolusi, dan `max_points`. | M | MVP |
| FR-HIS-004 | UI menampilkan grafik riwayat dengan overlay ambang dan penanda event. | M | MVP |
| FR-HIS-005 | Ekspor CSV. | S | MVP |
| FR-HIS-006 | Retensi otomatis yang dapat dikonfigurasi. | M | MVP |
| FR-HIS-007 | Statistik ringkas: min/avg/max, persentase bacaan non-valid, jumlah event per level. | S | MVP |

### 11.8 System logs (FR-LOG)

| ID | Requirement | Pri | Fase |
|---|---|---|---|
| FR-LOG-001 | `system_logs` terstruktur (level, sumber, `event_code`, konteks). | M | MVP |
| FR-LOG-002 | Log perangkat via MQTT diterima dan disimpan dengan pembatasan laju. | S | MVP |
| FR-LOG-003 | `audit_logs` untuk login, manajemen pengguna, perintah, konfigurasi, ack alert, pengaturan sistem. | M | MVP |
| FR-LOG-004 | UI log dengan filter, pencarian, dan ekspor. | S | MVP |
| FR-LOG-005 | Retensi dan rotasi log (DB dan file). | M | MVP |

### 11.9 Device connectivity (FR-CON)

| ID | Requirement | Pri | Fase |
|---|---|---|---|
| FR-CON-001 | Deteksi online/offline lewat LWT dan timeout fallback. | M | MVP |
| FR-CON-002 | Riwayat transisi konektivitas beserta alasan. | M | MVP |
| FR-CON-003 | ESP32 menyambung ulang WiFi dan MQTT otomatis (backoff + jitter) tanpa memblokir logika lokal. | M | MVP |
| FR-CON-004 | Status gateway: broker, DB, backend, sinkronisasi waktu, CPU, memori, disk, suhu. | M | MVP |
| FR-CON-005 | Statistik broker dari topik `$SYS`. | S | MVP |
| FR-CON-006 | Sinkronisasi waktu lokal (chrony di Pi, SNTP di ESP32) dan flag `time_synced`. | M | MVP |
| FR-CON-007 | Backend mengabaikan LWT basi dari sesi `boot_id` lama. | M | MVP |

### 11.10 Safety and offline reliability (FR-SAF)

| ID | Requirement | Pri | Fase |
|---|---|---|---|
| FR-SAF-001 | Logika peringatan berjalan penuh di ESP32 tanpa WiFi, MQTT, Pi, atau dashboard. | M | MVP |
| FR-SAF-002 | Logika peringatan aktif sebelum dan terlepas dari koneksi jaringan; siap ≤ TGT-02. | M | MVP |
| FR-SAF-003 | Fail-safe: bacaan hilang/non-valid tidak dianggap aman; `sensor_fault` memiliki umpan balik tersendiri. | M | MVP |
| FR-SAF-004 | Task watchdog pada task keselamatan dengan reboot terkontrol bila macet. | M | MVP |
| FR-SAF-005 | Konfigurasi persisten di NVS dan default aman bila NVS kosong/rusak. | M | MVP |
| FR-SAF-006 | Firmware menegakkan batas aman konfigurasi terlepas dari asal perintah. | M | MVP |
| FR-SAF-007 | Buffer event offline (ring buffer RAM), dikirim ulang dengan flag `buffered=true`. | S | MVP |
| FR-SAF-008 | Dashboard menampilkan pemberitahuan keselamatan permanen dan banner "tidak terhubung"; tidak menyiratkan jaminan keselamatan. | M | MVP |
| FR-SAF-009 | Mute lokal/remote tidak menonaktifkan getaran pada level `danger`. | M | MVP |
| FR-SAF-010 | Pengujian offline wajib lulus sebelum rilis (TESTING-PLAN §9). | M | MVP |
| FR-SAF-011 | Kegagalan broker, backend, atau DB tidak membuat layanan lain crash; degradasi anggun. | M | MVP |
| FR-SAF-012 | Indikasi lokal saat boot/self-test (pola singkat) dan hasil self-test sensor. | S | MVP |

### 11.11 Autentikasi dan sistem (FR-AUTH, FR-SYS)

| ID | Requirement | Pri | Fase |
|---|---|---|---|
| FR-AUTH-001 | Login dengan peran `admin`, `operator`, `viewer` (matriks di API-SPEC §3.3). | M | MVP |
| FR-AUTH-002 | Admin pertama dibuat lewat CLI. Tidak ada kredensial bawaan. | M | MVP |
| FR-AUTH-003 | Admin mengelola pengguna (buat, nonaktifkan, reset sandi). | S | MVP |
| FR-AUTH-004 | Sesi dengan access token pendek dan refresh token dirotasi. | M | MVP |
| FR-SYS-001 | Backup DB terjadwal dan prosedur restore terdokumentasi. | S | MVP |
| FR-SYS-002 | Pengaturan sistem (retensi, `offline_timeout_s`, interval simpan) dapat diubah admin. | S | MVP |
| FR-SYS-003 | Endpoint health (`/health/live`, `/health/ready`). | M | MVP |
| FR-SYS-004 | Device simulator untuk pengembangan dan uji tanpa hardware. | S | MVP |

---

## 12. Kebutuhan non-fungsional

| ID | Kategori | Requirement |
|---|---|---|
| NFR-REL-001 | Keandalan | Semua layanan gateway start otomatis setelah reboot dan memiliki restart policy. |
| NFR-REL-002 | Keandalan | Kegagalan satu layanan (broker/backend/DB) tidak menghentikan peringatan lokal di perangkat. |
| NFR-REL-003 | Keandalan | Ingest backend memakai antrean berbatas dan tidak crash saat DB sementara tidak tersedia. |
| NFR-SEC-001 | Keamanan | MQTT: tanpa koneksi anonim; satu kredensial per perangkat; ACL per topik. |
| NFR-SEC-002 | Keamanan | Dashboard/API: autentikasi wajib; sandi di-hash (argon2id); rate-limit login; tanpa kredensial bawaan. |
| NFR-SEC-003 | Keamanan | PostgreSQL dan port internal tidak terekspos ke jaringan perangkat/klien. |
| NFR-SEC-004 | Keamanan | Rahasia (sandi DB, kunci JWT) tidak disimpan di repository. |
| NFR-SEC-005 | Keamanan | Trafik jaringan perangkat tidak di-route ke internet secara default. |
| NFR-USA-001 | Usabilitas | UI berbahasa Indonesia, sentence case, istilah konsisten. |
| NFR-USA-002 | Usabilitas | Target aksesibilitas WCAG 2.2 AA: navigasi keyboard, kontras, status tidak hanya dengan warna, `prefers-reduced-motion`. |
| NFR-USA-003 | Usabilitas | Layout utama untuk desktop/tablet; fungsional pada layar ponsel. |
| NFR-OFF-001 | Offline | Seluruh aset frontend (termasuk font dan ikon) di-host lokal. Tidak ada permintaan jaringan ke host eksternal. |
| NFR-MNT-001 | Pemeliharaan | Skema DB bermigrasi (Alembic); skema payload MQTT berversi (`schema`). |
| NFR-MNT-002 | Pemeliharaan | Kontrak API tersedia sebagai OpenAPI; tipe frontend dihasilkan darinya. |
| NFR-MNT-003 | Pemeliharaan | CI menjalankan lint, tes unit, dan tes kontrak. |
| NFR-RES-001 | Sumber daya | Seluruh stack gateway berjalan di Pi 5 4 GB dalam batas TGT-10. |

---

## 13. Target kinerja (TGT)

Semua nilai adalah **target**, bukan jaminan, dan belum diukur.

| ID | Parameter | Target | Metode ukur |
|---|---|---|---|
| TGT-01 | Latensi lokal: jarak memasuki zona → umpan balik berubah | ≤ 300 ms pada konfigurasi bawaan (10 Hz, `escalate_samples=2`) | HIL, logic analyzer/osiloskop |
| TGT-02 | Waktu dari power-on hingga logika peringatan aktif | ≤ 5 s tanpa jaringan | HIL, stopwatch/logic analyzer |
| TGT-03 | Latensi telemetri ESP32 → dashboard (p95) | ≤ 1 s, LAN sehat, 1 perangkat @5 Hz | Timestamp perangkat vs penerimaan di browser |
| TGT-04 | Latensi perintah: klik → `accepted` (p95) | ≤ 2 s | Log perintah |
| TGT-05 | Deteksi perangkat offline | ≤ 30 s (jalur LWT), ≤ 45 s (jalur timeout) | Cabut daya perangkat, ukur waktu |
| TGT-06 | Reconnect ESP32 setelah broker/AP pulih | ≤ 35 s | Matikan lalu hidupkan broker/AP |
| TGT-07 | Muat awal dashboard (cold, LAN) | ≤ 3 s; JS awal ≤ 500 KB gzip | Lighthouse/DevTools |
| TGT-08 | Query riwayat (`max_points=1500`) | p95 ≤ 1 s untuk 24 jam; ≤ 2 s untuk 7 hari | Uji beban DB |
| TGT-09 | Soak 72 jam | Tanpa crash/reboot tak terduga; tidak ada tren kebocoran memori | Log health + metrik |
| TGT-10 | Sumber daya Pi pada 5 perangkat @5 Hz | CPU rata-rata ≤ 30%; RAM terpakai ≤ 2 GB; suhu CPU ≤ 70 °C | Metrik gateway |
| TGT-11 | Pemulihan setelah reboot Pi | Semua layanan sehat ≤ 120 s | Stopwatch + health |
| TGT-12 | Kehilangan telemetri QoS 0 pada LAN sehat | ≤ 1% | Celah `seq` |
| TGT-13 | Event QoS 1 hilang saat backend mati ≤ 60 s | 0 | Uji injeksi kegagalan |
| TGT-14 | Skala perangkat simultan | 5 | Uji beban simulator |

---

## 14. Metrik keberhasilan dan kriteria penerimaan MVP

### 14.1 Definition of Done MVP

MVP dinyatakan selesai bila **semua** poin berikut terpenuhi dan bukti pengujiannya terdokumentasi:

1. Semua requirement berprioritas **M** fase MVP lulus uji (TESTING-PLAN, matriks §12).
2. Seluruh test case `TC-OFF-*` lulus pada **hardware nyata**, bukan hanya simulator.
3. TC-HW-003 (latensi lokal) dan TC-HW-006 (boot) diukur dan hasilnya dicatat, terlepas dari lulus atau tidak terhadap TGT.
4. Tidak ada temuan keamanan berseverity tinggi yang terbuka (TC-NF-004).
5. TBD berlabel "Blokir" untuk MVP telah diputuskan (§10).
6. Risiko dengan skor ≥ 15 di RISK-REGISTER memiliki mitigasi yang diterapkan atau diterima secara tertulis.
7. Dokumentasi diperbarui agar sesuai dengan implementasi akhir.

### 14.2 Metrik

| Metrik | Cara memantau |
|---|---|
| Persentase TGT yang tercapai | Laporan pengujian |
| Jumlah kegagalan peringatan lokal selama soak | Log perangkat + uji |
| Persentase bacaan non-valid per perangkat | Statistik riwayat |
| Jumlah alert sistem per hari (kebisingan) | Pusat alert |
| Waktu operator menyelesaikan "ubah ambang → tersinkron" | UAT |

---

## 15. Kamus data inti dan nilai bawaan bersama

Nilai ini dipakai konsisten di semua dokumen. Perubahan harus dilakukan di semua dokumen terkait.

### 15.1 Identitas dan topik

| Item | Nilai |
|---|---|
| Format `device_id` | `^[a-z][a-z0-9-]{2,31}$`, mis. `sightx-01`. Nama dicadangkan: `gateway`, `broker`, `system`, `all`. |
| Prefiks topik MQTT | `sightx/v1` |
| Versi MQTT | 3.1.1 (MQTT 5 tidak diwajibkan) |
| Format payload | JSON UTF-8, bidang `schema: 1` |

### 15.2 Level peringatan

| Nama (JSON) | Kode DB | Arti |
|---|---|---|
| `clear` | 0 | Tidak ada rintangan dalam zona. |
| `caution` | 1 | Rintangan di zona waspada. |
| `warning` | 2 | Rintangan di zona peringatan. |
| `danger` | 3 | Rintangan di zona bahaya. |
| `sensor_fault` | 4 | Sensor gagal; peringatan jarak tidak dapat diandalkan. |

### 15.3 Kualitas bacaan (`quality`)

| Nilai | Arti | Perlakuan firmware (usulan, TBD-13) |
|---|---|---|
| `valid` | Bacaan terpercaya dan berjarak. | Dipakai untuk menentukan zona. |
| `no_target` | Tidak ada pantulan memadai. Bisa berarti kosong, atau permukaan sangat gelap/transparan (ambigu). | Diperlakukan sebagai `clear` untuk zona, tetapi dihitung dan dilaporkan. Lihat risiko R-03. |
| `unreliable` | Ada jarak, tetapi bacaan lemah/tidak stabil. | Boleh menaikkan level; tidak boleh menurunkan level selama `unreliable_hold_ms`. |
| `error` | Kegagalan komunikasi/hardware. | Tidak dipakai; bila berkelanjutan ≥ `fault_timeout_ms` → `sensor_fault`. |

### 15.4 Nilai bawaan (usulan; ASM-15)

| Parameter | Bawaan |
|---|---|
| `caution_mm` / `warning_mm` / `danger_mm` | 1500 / 1000 / 500 |
| `hysteresis_mm` | 100 |
| `escalate_samples` / `deescalate_samples` | 2 / 3 |
| `distance_mode` / `timing_budget_ms` / `inter_measurement_ms` | `long` / 50 / 100 (≈10 Hz) |
| `fault_timeout_ms` / `unreliable_hold_ms` | 1000 / 500 |
| Interval telemetri / health | 200 ms / 30 s |
| MQTT keepalive | 15 s |
| `offline_timeout_s` (fallback backend) | 45 |
| Interval simpan DB (`storage_interval_ms`) | 1000 |
| Batas WebSocket | 10 pesan/detik/perangkat |
| Retensi (usulan, TBD-10) | mentah 7 hari; agregat 1 menit 90 hari; health 30 hari; event 180 hari; log sistem 30 hari; audit 365 hari |

---

## 16. Fase dan milestone

```mermaid
flowchart LR
    M0["M0<br/>Dokumen disetujui<br/>(gerbang review)"] --> M1["M1<br/>Bring-up hardware<br/>+ firmware lokal"]
    M0 --> M2["M2<br/>MQTT + backend + DB<br/>+ simulator"]
    M2 --> M3["M3<br/>Integrasi dashboard<br/>pemantauan"]
    UI["Prototipe UI<br/>simulator browser"] --> M3
    M1 --> M4["M4<br/>Kontrol &<br/>konfigurasi end-to-end"]
    M3 --> M4
    M4 --> M5["M5<br/>Hardening: uji offline,<br/>soak, keamanan"]
    M5 --> M6["M6<br/>UAT & rilis 1.0"]
```

| Milestone | Isi | Ketergantungan hardware |
|---|---|---|
| M0 | Review dan persetujuan dokumen, resolusi TBD yang memblokir. | Tidak |
| M1 | Bring-up komponen, firmware: sensor, state machine, aktuator, sentuh, NVS, watchdog; uji HIL lokal. | **Ya** (ASM-09) |
| M2 | Mosquitto + ACL, backend ingest, DB, simulator, status konektivitas. | Tidak (pakai simulator) |
| M3 | Integrasi login, ringkasan, detail perangkat, riwayat, peringatan, dan log dengan REST serta WebSocket. | Tidak (pakai simulator) |
| M4 | Perintah dan konfigurasi end-to-end pada perangkat nyata. | **Ya** |
| M5 | Pengujian offline, soak 72 jam, keamanan, performa. | **Ya** |
| M6 | UAT dan rilis. | **Ya** |

M2 dapat dimulai paralel dengan M1 menggunakan simulator perangkat MQTT. M3 menghubungkan UI yang sudah tersedia ke layanan M2. Bukti kinerja dan keselamatan perangkat dikumpulkan di BENCH sesuai TESTING-PLAN.

### 16.1 Gerbang review sebelum integrasi dashboard

Prototipe dashboard diprioritaskan dengan simulator browser sambil menunggu review M0. Integrasi dengan gateway mengikuti daftar persetujuan ini.

- [ ] PRD dan sembilan dokumen pendamping direview dan disetujui.
- [ ] TBD-01, 02, 04, 05, 07, 11, 12, 13 diputuskan atau rekomendasi sementara diterima secara tertulis.
- [ ] Kontrak payload MQTT (MQTT-PROTOCOL) dan kontrak API (API-SPECIFICATION) dibekukan sebagai v1.
- [ ] Arah visual (UI-UX-SPECIFICATION §3) disetujui.

TBD-01 dan TBD-02 membutuhkan inventaris papan serta jaringan. TBD-04 dan TBD-05 membutuhkan identifikasi model aktuator dan pengukuran beban. TBD-07 dan TBD-11 mencakup ACL, TLS MQTT, dan HTTPS lokal. TBD-12 dan TBD-13 mencakup gestur sentuh, ambang, dan respons terhadap kualitas bacaan. Rekomendasi awal ada di [daftar keputusan terbuka](#10-keputusan-belum-ditentukan-tbd).

### 16.2 Temuan lintas dokumen untuk review

- **Kualitas sensor.** FR-MON-004 dan FR-SAF-003 mengatur penanganan eksplisit bacaan nonvalid. §15.3 dan TC-FW-003 mengusulkan `no_target` sebagai kandidat `clear`. Putuskan kapan level boleh turun, perilaku setelah `unreliable_hold_ms`, serta penanganan saat sensor pulih. Selaraskan PRD, desain firmware, dan kriteria uji setelah keputusan tersebut. [Kualitas bacaan](#153-kualitas-bacaan-quality) · [Uji firmware](TESTING-PLAN.md#5-uji-firmware-fw--unit-di-host)
- **Health dan kegagalan database.** Selaraskan basis URL `/api/v1` dengan path health di PRD dan rencana uji. Tetapkan perilaku backend saat DB gagal pada cold start dan setelah proses berjalan. [API health](API-SPECIFICATION.md#11-sistem-dan-gateway) · [Pemulihan layanan](SYSTEM-ARCHITECTURE.md#9-kegagalan-dan-pemulihan)
- **Ketahanan pesan.** Ukur target nol event hilang selama backend berhenti hingga 60 detik dengan sesi MQTT persisten yang sudah berlangganan dan broker tetap tersedia. Uji gangguan broker dan daya gateway secara terpisah untuk menilai buffer serta persistensi broker. [Sesi MQTT](MQTT-PROTOCOL.md#4-sesi-dan-pengiriman-ulang) · [Uji offline](TESTING-PLAN.md#9-uji-offline-dan-injeksi-kegagalan-off)
- **Pratinjau konfigurasi.** FR-CFG-009 mengatur peringatan sebelum operator menerbitkan konfigurasi. Draft API mengembalikan `warnings` dalam respons `PUT` yang menerbitkan perubahan. Tetapkan cara menghitung peringatan pada tahap pratinjau. [Konfigurasi API](API-SPECIFICATION.md#8-konfigurasi) · [Desain UI konfigurasi](UI-UX-SPECIFICATION.md#63-detail-perangkat-tab-konfigurasi)
- **Batas titik riwayat.** API mengizinkan `resolution=raw` dan mewajibkan `max_points`. Tetapkan pilihan sampel atau resolusi aktual ketika hasil mentah melebihi batas. [Kontrak riwayat](API-SPECIFICATION.md#61-get-devicesdevice_idtelemetry)

---

## 17. Ketergantungan

| Ketergantungan | Jenis | Catatan |
|---|---|---|
| Ketersediaan hardware | Eksternal | ASM-09. Belum dikonfirmasi. |
| Datasheet dan library VL53L1X | Teknis | Nilai kritis harus diverifikasi (HARDWARE-SPEC §4). |
| Paket perangkat lunak (apt, pip, npm, Docker image) | Build-time | Harus tersedia sebelum deploy; runtime tanpa internet. Gunakan mirror/cache lokal bila perlu. |
| Font Atkinson Hyperlegible (lisensi OFL) | Frontend | Di-host lokal; verifikasi ketersediaan paket saat implementasi. |
| Jaringan WiFi lokal | Infrastruktur | TBD-02. |

---

## 18. Keterlacakan ringkas

| Area | Requirement | Dokumen utama | Pengujian |
|---|---|---|---|
| Monitoring sensor | FR-MON-* | HARDWARE-SPEC §4–5, SOFTWARE-SPEC §3 | TC-FW-001…004, TC-HW-001…002, TC-HW-008, TC-HW-009 |
| Status perangkat | FR-DEV-* | MQTT-PROTOCOL §6, DATABASE-DESIGN §5 | TC-BE-003, TC-MQ-003 |
| Telemetri real-time | FR-RT-* | MQTT-PROTOCOL §5, API-SPEC §12 | TC-BE-011, TC-FE-002, TC-FE-003, TC-INT-001 |
| Kontrol perangkat | FR-CTL-* | MQTT-PROTOCOL §7, API-SPEC §7 | TC-FW-009, TC-MQ-005, TC-BE-004, TC-INT-003 |
| Konfigurasi sensor | FR-CFG-* | MQTT-PROTOCOL §8, API-SPEC §8 | TC-FW-005, TC-FW-006, TC-MQ-006, TC-BE-005, TC-INT-004 |
| Alert dan notifikasi | FR-ALR-* | DATABASE-DESIGN §7, API-SPEC §9 | TC-BE-006, TC-FE-006, TC-INT-005 |
| Riwayat telemetri | FR-HIS-* | DATABASE-DESIGN §6, API-SPEC §6 | TC-BE-001, TC-BE-007, TC-BE-008, TC-BE-014, TC-FE-007, TC-NF-003 |
| Log sistem | FR-LOG-* | DATABASE-DESIGN §9, API-SPEC §10 | TC-BE-010 |
| Konektivitas | FR-CON-* | SYSTEM-ARCHITECTURE §8 | TC-MQ-003, TC-MQ-004, TC-OFF-001…007 |
| Keselamatan dan offline | FR-SAF-* | SYSTEM-ARCHITECTURE §9 | TC-HW-003, TC-HW-007, TC-HW-011, TC-OFF-* |
| Autentikasi | FR-AUTH-* | API-SPEC §3 | TC-BE-009, TC-FE-008 |

---

## 19. Glosarium

| Istilah | Arti |
|---|---|
| ACL | Access Control List; aturan topik MQTT per pengguna. |
| ADR | Architecture Decision Record. |
| Alert (sistem) | Kondisi yang butuh perhatian operator (mis. perangkat offline). Berbeda dari *proximity event*. |
| Proximity event | Perubahan level jarak di perangkat (mis. `clear → warning`). Volume tinggi; hanya riwayat. |
| Desired / reported | Konfigurasi yang diminta backend vs yang dilaporkan telah diterapkan perangkat. |
| Gateway | Raspberry Pi 5 yang menjalankan broker, backend, DB, dan dashboard. |
| HIL | Hardware-in-the-loop; pengujian dengan perangkat keras nyata. |
| LWT | Last Will and Testament; pesan MQTT otomatis saat klien terputus tidak wajar. |
| NVS | Non-Volatile Storage di flash ESP32. |
| ROI | Region of Interest pada sensor VL53L1X. |
| Retained | Pesan MQTT yang disimpan broker dan dikirim ke pelanggan baru. |
| Simulator | Program yang meniru perangkat melalui MQTT; bukan bukti kinerja hardware. |

---

## 20. Riwayat revisi

| Versi | Tanggal | Perubahan |
|---|---|---|
| 0.1.0-draft | 30 November 2026 | Draf awal paket dokumentasi. Belum direview. |
| 0.1.1-draft | 3 Desember 2026 | Status repositori diperbarui setelah prototipe dashboard dibuat. Temuan lintas dokumen dicatat untuk review integrasi. |
