# TESTING-PLAN — SIGHTX IoT System

| Atribut | Nilai |
|---|---|
| Versi | 0.1.1-draft |
| Tanggal | 3 Desember 2026 |
| Status | Draft — menunggu review |
| Induk | [PRD-IOT](PRD-IOT.md) |
| Terkait | [HARDWARE-SPECIFICATION](HARDWARE-SPECIFICATION.md) · [MQTT-PROTOCOL](MQTT-PROTOCOL.md) · [API-SPECIFICATION](API-SPECIFICATION.md) · [UI-UX-SPECIFICATION](UI-UX-SPECIFICATION.md) · [RISK-REGISTER](RISK-REGISTER.md) |

> **Status pengujian formal: *Belum dijalankan*.** Catat perubahan status sesuai format bukti pada §13. Pemeriksaan cepat UI bisa dijalankan secara terpisah melalui skenario dashboard simulasi.

---

## 1. Tujuan dan prinsip

| Prinsip | Penjelasan |
|---|---|
| Bukti, bukan klaim | Lulus berarti ada bukti (log, tangkapan, pengukuran) yang tersimpan. |
| Pisahkan simulasi dan hardware | Hasil simulator **tidak** menjadi bukti kinerja atau keselamatan perangkat nyata. Setiap hasil diberi label lingkungan. |
| Uji kegagalan sama pentingnya dengan uji fungsi | Keselamatan offline (FR-SAF-*) diuji dengan injeksi kegagalan nyata. |
| Target adalah target | Hasil terhadap TGT dilaporkan sebagai angka terukur; TGT yang tidak tercapai dilaporkan apa adanya dan menjadi temuan, bukan disesuaikan. |
| Logika keselamatan diuji paling awal dan paling dalam | `core/` firmware diuji di host (unit) dan di perangkat (HIL). |

---

## 2. Strategi

```mermaid
flowchart TB
    U["Unit<br/>firmware core (native), backend, frontend"]
    C["Kontrak<br/>JSON Schema MQTT, OpenAPI"]
    I["Integrasi<br/>simulator + broker + backend + DB + UI"]
    H["Hardware-in-the-loop<br/>ESP32 + sensor + aktuator nyata"]
    F["Injeksi kegagalan & offline<br/>(perangkat nyata)"]
    N["Non-fungsional<br/>soak, beban, keamanan, aksesibilitas"]
    A["UAT<br/>skenario operator"]
    U --> C --> I --> H --> F --> N --> A
```

| Lapisan | Alat usulan | Dijalankan |
|---|---|---|
| Unit firmware | PlatformIO `native` + Unity | Tiap commit (CI) |
| Unit/integrasi backend | pytest + pytest-asyncio; Postgres dan Mosquitto lewat Docker Compose | Tiap PR (CI) |
| Kontrak | Validasi JSON Schema terhadap contoh dan keluaran simulator; diff OpenAPI | Tiap PR |
| Unit/komponen frontend | Vitest + Testing Library | Tiap PR |
| E2E UI | Playwright terhadap stack dengan simulator | Harian/rilis |
| Aksesibilitas | axe otomatis + audit manual keyboard/pembaca layar | Rilis |
| HIL, offline, soak | Manual terpandu dengan lembar uji; logger | Tiap milestone M1, M4, M5 |

---

## 3. Lingkungan uji

| Kode | Lingkungan | Komponen | Dipakai untuk | Bukti keselamatan? |
|---|---|---|---|---|
| **SIM** | Laptop/dev | Simulator browser untuk pemeriksaan UI, atau stack gateway dengan simulator MQTT untuk uji integrasi | Fungsi, kontrak, UI, alur | **Tidak** |
| **BENCH** | Meja uji | Pi 5 + ESP32 + sensor + aktuator nyata + alat ukur | HIL, offline, kinerja, soak | **Ya** (bila prosedur diikuti) |
| **FIELD** | Lokasi penggunaan | Konfigurasi pilot | UAT, jangkauan WiFi, karakterisasi lingkungan | Ya (terbatas pada kondisi yang diuji) |

Syarat awal BENCH/FIELD: inventaris hardware terverifikasi (HARDWARE-SPEC §3 dan §12), versi firmware/backend/skema tercatat, jam gateway diketahui.

### 3.1 Pemeriksaan cepat dashboard

Jalankan skenario pada panduan dashboard menggunakan profil browser baru, lalu periksa ulang tampilan pada lebar desktop dan ponsel. Catat versi frontend, browser, ukuran viewport, skenario, dan hasil yang terlihat. Gunakan stack gateway untuk kasus yang memerlukan respons API, reconnect WebSocket, pesan MQTT, atau data PostgreSQL. Pengukuran fisik dan keandalan peringatan saat jaringan putus mengikuti prosedur BENCH. [Skenario dashboard](DASHBOARD-SIMULATION.md#skenario-yang-bisa-dicoba)

---

## 4. Kriteria masuk, keluar, dan aturan pelaporan

**Masuk (per milestone):** dokumen relevan disetujui; build dapat direproduksi; lingkungan sesuai §3 tersedia; alat ukur terkalibrasi/terverifikasi.

**Keluar (MVP):** DoD PRD §14.1; semua test case berprioritas Must lulus pada lingkungan yang disyaratkan; tidak ada cacat Sev-1/Sev-2 terbuka tanpa penerimaan tertulis.

**Aturan pelaporan:**
1. Setiap eksekusi mencatat: ID uji, tanggal, penguji, lingkungan, versi (firmware, backend, skema DB, frontend, simulator), data/bukti, hasil (Lulus/Gagal/Terblokir), catatan.
2. Hasil **Lulus** tanpa bukti dianggap belum dijalankan.
3. Uji yang mengandalkan simulator ditandai SIM dan tidak boleh dipakai untuk menutup uji berlabel BENCH.
4. Pengukuran TGT mencatat nilai aktual, jumlah sampel, kondisi (konfigurasi, jarak, jaringan).
5. Bila TGT tidak tercapai: catat angka, buat cacat/risiko; **jangan** mengubah TGT untuk meluluskan uji tanpa persetujuan review.

---

## 5. Uji firmware (FW) — unit di host

Lingkungan: **SIM (native)**. Kode di `core/` tanpa dependensi platform.

| ID | Uji | Kriteria lulus | Req | Status |
|---|---|---|---|---|
| TC-FW-001 | Klasifikasi zona pada batas ambang (tepat di, ±1 mm dari `caution`/`warning`/`danger`) | Zona sesuai tabel; lompatan zona ditangani | FR-MON-001, 003 | Belum dijalankan |
| TC-FW-002 | Histeresis dan debounce: masukan berosilasi di sekitar ambang | Tidak ada *flapping*; eskalasi butuh `escalate_samples`, penurunan butuh `deescalate_samples` dan jarak > ambang + histeresis | FR-MON-003 | Belum dijalankan |
| TC-FW-003 | Penanganan `quality`: `no_target`, `unreliable` (hold), `error` + pemetaan status mentah → `quality` | `no_target` → `clear` dan terhitung; `unreliable` tidak menurunkan level selama `unreliable_hold_ms`; `error` tidak pernah dianggap `clear` | FR-MON-004, FR-SAF-003 | Belum dijalankan |
| TC-FW-004 | Deteksi dan pemulihan `sensor_fault` | Masuk fault setelah `fault_timeout_ms`; keluar setelah N bacaan valid; event dihasilkan | FR-MON-005, FR-SAF-003 | Belum dijalankan |
| TC-FW-005 | Validator konfigurasi: batas, urutan ambang, tipe, minimal satu kanal aktif, intensitas danger ≥ 50% | Semua kasus di MQTT-PROTOCOL §8.3 ditolak/diterima benar dengan kode galat sesuai | FR-CFG-005, FR-SAF-006 | Belum dijalankan |
| TC-FW-006 | Persistensi konfigurasi: slot A/B, last-known-good, NVS rusak, putus daya saat tulis (disimulasikan) | Selalu memuat konfigurasi valid atau default; `config_version=0` untuk default | FR-CFG-007, FR-SAF-005 | Belum dijalankan |
| TC-FW-007 | Gestur sentuh: tap, long press, debounce, sentuhan < 50 ms | Gestur dikenali sesuai definisi; event `touch` benar | FR-MON-002 | Belum dijalankan |
| TC-FW-008 | Mute: tap mengubah `buzzer_muted`; pada `danger` getaran tetap berjalan; mute reset saat boot | Sesuai aturan; (usulan TBD-12) `fault` tetap berbunyi | FR-SAF-009 | Belum dijalankan |
| TC-FW-009 | Pengendali perintah: batas parameter, duplikat `cmd_id`, `busy_alert_active`, `busy_actuator`, `expired`, tipe tak dikenal; tidak ada tipe yang mematikan peringatan | Kode `error_code` dan urutan `ack` sesuai MQTT-PROTOCOL §7 | FR-CTL-001, 002, 009, 010, 012 | Belum dijalankan |
| TC-FW-010 | Mesin pola: `slow`, `fast`, `continuous`, `fault`, `boot`, `identify`, `status_*`; prioritas sumber | Urutan dan durasi on/off sesuai tabel (toleransi ditetapkan saat M1) | FR-CFG-003 | Belum dijalankan |
| TC-FW-011 | Ring buffer event: isi, overflow (buang tertua), hitung `dropped_events`, urutan kirim ulang | Tidak ada kehilangan di bawah kapasitas; overflow dilaporkan | FR-SAF-007 | Belum dijalankan |

---

## 6. Uji hardware (HW) — HIL

Lingkungan: **BENCH**. Semua hasil adalah pengukuran aktual; tidak ada nilai yang diasumsikan.

| ID | Uji | Metode | Kriteria lulus | Req/TGT | Status |
|---|---|---|---|---|---|
| TC-HW-001 | I2C scan dan identitas sensor | Pindai bus; baca ID model VL53L1X | Perangkat di alamat yang diharapkan; bacaan awal berhasil | FR-MON-001 | Belum dijalankan |
| TC-HW-002 | Akurasi dan kestabilan jarak | Target datar pada beberapa jarak (mis. 100, 300, 500, 1000, 2000, 3000 mm) dengan meteran; ≥ 100 sampel per titik | Catat bias dan sebaran per titik; evaluasi terhadap ambang desain | FR-MON-001 | Belum dijalankan |
| TC-HW-003 | Latensi lokal | Logic analyzer/osiloskop: objek memasuki zona → perubahan output aktuator | Catat distribusi; bandingkan TGT-01 (≤ 300 ms) | TGT-01, FR-SAF-001 | Belum dijalankan |
| TC-HW-004 | Aktuator dan daya | Ukur arus motor/buzzer, tegangan 3,3 V saat start motor, pantau reset/brownout | Tidak ada reset/brownout pada seluruh pola; lonjakan tercatat | R-09 | Belum dijalankan |
| TC-HW-005 | Keandalan sentuh | Ketuk/tahan berulang, sentuhan tak sengaja (enclosure terpasang), noise | Laju salah-pemicu dan salah-lewat tercatat | FR-MON-002 | Belum dijalankan |
| TC-HW-006 | Waktu boot | Power-on → pola `boot`/logika aktif, tanpa jaringan | Catat; bandingkan TGT-02 (≤ 5 s) | TGT-02, FR-SAF-002, 012 | Belum dijalankan |
| TC-HW-007 | Peringatan lokal tanpa WiFi | Matikan AP/WiFi sebelum dan saat objek mendekat | Pola getar/buzzer tetap benar untuk semua zona | FR-SAF-001, FR-CON-003 | Belum dijalankan |
| TC-HW-008 | Sensor dicabut/rusak saat berjalan | Lepas SDA/SCL atau daya sensor | `sensor_fault` dalam `fault_timeout_ms` + pola `fault`; pulih setelah dipasang | FR-MON-005, FR-SAF-003 | Belum dijalankan |
| TC-HW-009 | Karakterisasi sensing | Material (putih, hitam, kaca, kain, logam mengkilap), sudut, cahaya ambien (gelap, ruangan, dekat jendela/matahari bila memungkinkan), ROI/mode | Matriks hasil didokumentasikan (jarak maks efektif, laju `no_target`/`unreliable`); masukkan ke R-01…R-03 | FR-MON-004 | Belum dijalankan |
| TC-HW-010 | Runtime baterai (bila ada) | Operasi tipikal hingga cut-off | Catat durasi dan kurva; isi anggaran daya | TBD-03 | Belum dijalankan |
| TC-HW-011 | Watchdog | Injeksi *hang* pada task keselamatan | Reboot terkontrol; `reset_reason=task_wdt`; event `boot` | FR-SAF-004 | Belum dijalankan |
| TC-HW-012 | Pemulihan hang I2C | Tahan SDA rendah/ganggu bus | Pemulihan lewat XSHUT/bus-clear atau masuk `sensor_fault` bila gagal | FR-MON-006 | Belum dijalankan |

---

## 7. Uji MQTT dan backend (MQ, BE)

### 7.1 MQTT dan kontrak (MQ)

| ID | Uji | Env | Kriteria lulus | Req | Status |
|---|---|---|---|---|---|
| TC-MQ-001 | Validasi payload semua topik terhadap JSON Schema (vektor MQTT-PROTOCOL §13.2) | SIM | Valid diterima; invalid ditolak dengan log; bidang ekstra diabaikan; duplikat sekali simpan; perangkat tak terdaftar diabaikan | FR-RT-001, FR-DEV-003 | Belum dijalankan |
| TC-MQ-002 | ACL | SIM, BENCH | Perangkat tidak bisa menulis ke `cmd/request`, `config/desired`, atau topik perangkat lain; tidak bisa membaca topik lain | NFR-SEC-001 | Belum dijalankan |
| TC-MQ-003 | LWT dan status retained | SIM, BENCH | Putus tak wajar ⇒ `offline` retained; pelanggan baru menerima status terakhir | FR-CON-001 | Belum dijalankan |
| TC-MQ-004 | LWT basi | SIM | `offline` dengan `boot_id` lama diabaikan setelah reconnect | FR-CON-007 | Belum dijalankan |
| TC-MQ-005 | Siklus perintah via MQTT | SIM, BENCH | `accepted → completed`, `rejected`, duplikat, `expired`; tidak ada perintah basi setelah reconnect (clean session) | FR-CTL-003…007 | Belum dijalankan |
| TC-MQ-006 | Konfigurasi retained | SIM, BENCH | Perangkat menerima `desired` terbaru saat reconnect; versi lebih kecil diabaikan; `reported` benar | FR-CFG-006 | Belum dijalankan |
| TC-MQ-007 | Event QoS 1 saat backend mati | SIM, BENCH | Event dari perangkat tertahan di sesi persisten dan diterima setelah backend kembali; 0 hilang untuk gangguan ≤ 60 s | TGT-13 | Belum dijalankan |
| TC-MQ-008 | Koneksi anonim/kredensial salah | SIM, BENCH | Ditolak | NFR-SEC-001 | Belum dijalankan |

### 7.2 Backend (BE)

| ID | Uji | Env | Kriteria lulus | Req | Status |
|---|---|---|---|---|---|
| TC-BE-001 | Ingest telemetri dan health ke DB (downsample) | SIM | ≤ 1 baris/`storage_interval_ms`; sampel transisi tersimpan; health tersimpan | FR-HIS-001, FR-DEV-003 | Belum dijalankan |
| TC-BE-002 | Dedup dan normalisasi waktu | SIM | `seq` lama dibuang; `ts_source` sesuai DATABASE-DESIGN §5.3 termasuk event buffered | FR-RT-001 | Belum dijalankan |
| TC-BE-003 | State machine konektivitas | SIM | Transisi sesuai diagram; riwayat tercatat; fallback timeout bekerja | FR-DEV-002, FR-CON-001, 002 | Belum dijalankan |
| TC-BE-004 | API perintah | SIM | 202 untuk online; 409 offline/inactive; 403 viewer; 422 parameter; 429 rate-limit; audit dibuat | FR-CTL-007, 008, 011 | Belum dijalankan |
| TC-BE-005 | API konfigurasi | SIM | Merge dalam, validasi, `base_version` (409), versi monoton, rollback membuat versi baru, `warnings` | FR-CFG-001…005, 008 | Belum dijalankan |
| TC-BE-006 | Mesin alert | SIM | Setiap aturan §7.2 DATABASE-DESIGN terpicu/resolve sesuai; dedup, cooldown (re-open), notifikasi hanya saat baru/naik/re-open; proximity event bukan alert | FR-ALR-001…003, 005, 006 | Belum dijalankan |
| TC-BE-007 | Retensi dan partisi | SIM | Partisi hari ini+3 ada; partisi lama di-drop sesuai pengaturan; `DELETE` batch tabel lain; penjaga disk | FR-HIS-006, FR-LOG-005, FR-SYS-002 | Belum dijalankan |
| TC-BE-008 | Agregat 1 menit | SIM | Hitungan mencakup seluruh pesan (bukan hanya baris tersimpan); upsert aditif aman terhadap restart di tengah menit | FR-HIS-002 | Belum dijalankan |
| TC-BE-009 | Autentikasi | SIM | Login, refresh berotasi, deteksi pemakaian ulang, kunci akun, kedaluwarsa, peran, admin pertama via CLI, tanpa kredensial bawaan | FR-AUTH-001…004 | Belum dijalankan |
| TC-BE-010 | Audit dan log sistem | SIM | Semua aksi minimal di DATABASE-DESIGN §9.2 tercatat; log tanpa rahasia; `request_id` ada | FR-LOG-001…003, FR-CTL-011 | Belum dijalankan |
| TC-BE-011 | WebSocket | SIM | Tiket sekali pakai; auth; siaran stream; throttle 10 pesan/detik; backpressure memicu `resync_required` | FR-RT-002, 004 | Belum dijalankan |
| TC-BE-012 | DB tidak tersedia | SIM | Proses tidak crash; `/health/ready` 503; API 503 `db_unavailable`; WS tetap berjalan; antrean berbatas; pulih otomatis | FR-SAF-011, FR-SYS-003 | Belum dijalankan |
| TC-BE-013 | Kontrak OpenAPI dan format galat; kueri riwayat/statistik | SIM | Respons sesuai skema; `resolution`/`max_points` dihormati; celah tidak diisi nol | FR-HIS-003, 007 | Belum dijalankan |
| TC-BE-014 | Ekspor CSV | SIM | Kolom, zona waktu UTC, batas rentang, rate-limit, audit | FR-HIS-005 | Belum dijalankan |
| TC-BE-015 | Registrasi perangkat | SIM | Validasi `device_id` (regex, dicadangkan, unik); arsip tidak menghapus data; tidak ada alert offline untuk nonaktif | FR-DEV-001, 004 | Belum dijalankan |
| TC-BE-016 | Penyimpanan log perangkat dan pembatasan laju | SIM | Log `info`+ tersimpan; pesan berlebih dibatasi | FR-LOG-002 | Belum dijalankan |
| TC-BE-017 | Status gateway dan metrik | SIM, BENCH | Nilai tidak tersedia = `null`, bukan 0; riwayat metrik; statistik `$SYS` | FR-CON-004, 005 | Belum dijalankan |

---

## 8. Uji frontend dan integrasi (FE, INT)

### 8.1 Frontend (FE)

| ID | Uji | Env | Kriteria lulus | Req | Status |
|---|---|---|---|---|---|
| TC-FE-001 | `RangeRuler`: semua keadaan (UI-UX §7.1), mode edit, keyboard, format `id-ID`, 5 instance | SIM | Tampilan dan nilai `aria` sesuai; tidak ada penanda saat `no_target`/`error`; arsir saat offline | FR-MON-007, FR-CFG-009 | Belum dijalankan |
| TC-FE-002 | Pembaruan langsung dan kesegaran | SIM | Nilai terkini tampil; saat data berhenti → "Basi" tanpa menunggu server; offline menampilkan bacaan terakhir dengan waktunya | FR-RT-003, FR-DEV-002 | Belum dijalankan |
| TC-FE-003 | Reconnect WebSocket dan resync | SIM | Banner tampil; backoff; setelah tersambung state dimuat ulang; tidak ada data ganda | FR-RT-004, 005 | Belum dijalankan |
| TC-FE-004 | Form konfigurasi | SIM | Validasi inline dari `/config/schema`; diff; peringatan keselamatan; status sinkron (`pending` → `synced`/`rejected`) | FR-CFG-001…004, 009 | Belum dijalankan |
| TC-FE-005 | Alur perintah | SIM | Konfirmasi untuk Mulai ulang; status berjenjang; penolakan perangkat tampil sebagai hasil; tombol nonaktif dengan alasan | FR-CTL-005, 007 | Belum dijalankan |
| TC-FE-006 | Pusat alert | SIM | Filter; ack/resolve; toast kritis menetap; event jarak tidak memunculkan toast | FR-ALR-001, 004, 005 | Belum dijalankan |
| TC-FE-007 | Riwayat | SIM | Rentang cepat dan kustom; overlay ambang dan event; celah tidak diisi; unduh CSV | FR-HIS-004, 005 | Belum dijalankan |
| TC-FE-008 | UI berbasis peran | SIM | Aksi di luar peran tidak tersedia; backend tetap menolak (403) | FR-AUTH-001 | Belum dijalankan |
| TC-FE-009 | Aksesibilitas | SIM | axe tanpa pelanggaran serius; kontras diukur (hasil dicatat); navigasi keyboard penuh; pembaca layar pada alur utama; reflow 200%/400%; reduced motion | NFR-USA-002 | Belum dijalankan |
| TC-FE-010 | Responsif dan peramban | SIM | Layout benar pada ≥1200, 768–1199, <768; peramban sesuai ASM-08 | NFR-USA-003 | Belum dijalankan |
| TC-FE-011 | Operasi tanpa internet | SIM, BENCH | Jaringan dengan WAN diputus: 0 permintaan ke host eksternal; font lokal termuat; CSP memblokir eksternal | NFR-OFF-001 | Belum dijalankan |
| TC-FE-012 | Pemberitahuan keselamatan dan keadaan tidak terhubung | SIM | `SafetyNotice` selalu ada dan tidak dapat ditutup; tidak ada teks "Aman/Normal"; banner offline sesuai UI-UX §8.3 | FR-SAF-008 | Belum dijalankan |
| TC-FE-013 | Halaman log | SIM | Filter, pencarian, perluas konteks, ekspor; audit hanya admin | FR-LOG-004 | Belum dijalankan |

### 8.2 Integrasi (INT)

| ID | Uji | Env | Kriteria lulus | Req | Status |
|---|---|---|---|---|---|
| TC-INT-001 | Telemetri end-to-end dengan simulator (1 dan 5 perangkat) | SIM | Data tampil di UI dan tersimpan; skenario `approach`, `no_target`, `sensor_fault`, `reboot` benar | FR-MON-007, FR-RT-001, FR-SYS-004 | Belum dijalankan |
| TC-INT-002 | Telemetri end-to-end dengan perangkat nyata | BENCH | Nilai UI sesuai pengamatan fisik; latensi diukur (TGT-03) | FR-RT-001, TGT-03 | Belum dijalankan |
| TC-INT-003 | Perintah end-to-end pada perangkat nyata | BENCH | Getaran/buzzer benar-benar bekerja; `busy_alert_active` terjadi saat objek di zona; latensi diukur (TGT-04) | FR-CTL-001, 002, 009 | Belum dijalankan |
| TC-INT-004 | Konfigurasi end-to-end, termasuk penolakan | BENCH | Ambang baru berlaku di perilaku fisik; nilai tidak valid ditolak perangkat dan tampil di UI; rollback bekerja | FR-CFG-006 | Belum dijalankan |
| TC-INT-005 | Alert end-to-end | BENCH | Perangkat dimatikan ⇒ `DEVICE_OFFLINE` ≤ TGT-05 ⇒ resolve otomatis saat kembali; sensor dicabut ⇒ `SENSOR_FAULT` | FR-ALR-002, 003 | Belum dijalankan |

---

## 9. Uji offline dan injeksi kegagalan (OFF)

**Wajib lulus di BENCH sebelum rilis (FR-SAF-010).** Setiap uji memeriksa dua hal: (a) perilaku perangkat tetap benar secara fisik, (b) pemulihan dan data setelahnya.

| ID | Skenario | Prosedur | Kriteria lulus | Status |
|---|---|---|---|---|
| TC-OFF-001 | Broker mati | Hentikan Mosquitto 5 menit sambil menggerakkan objek ke semua zona | Perangkat memberi peringatan benar sepanjang waktu; setelah broker pulih, reconnect ≤ TGT-06; event buffer terkirim berflag `buffered`; alert offline resolve | Belum dijalankan |
| TC-OFF-002 | Backend mati, broker hidup | Hentikan backend 60 s lalu pulihkan | Perangkat tidak terpengaruh; event tertahan diterima (TGT-13: 0 hilang); dashboard pulih dan resync | Belum dijalankan |
| TC-OFF-003 | Database mati | Hentikan PostgreSQL 2 menit | Backend tidak crash; `/health/ready` 503; tampilan langsung tetap berjalan; pulih otomatis; telemetri selama gangguan boleh hilang, event diprioritaskan | Belum dijalankan |
| TC-OFF-004 | Pi mati mendadak dan pulih; restore backup | Cabut daya Pi, nyalakan kembali; lalu uji restore dari backup | Semua layanan sehat ≤ TGT-11; DB konsisten; perangkat reconnect otomatis; restore berhasil dan terdokumentasi | Belum dijalankan |
| TC-OFF-005 | AP/WiFi mati dan kembali | Matikan AP 3 menit | Peringatan lokal tetap benar; perangkat ditandai offline ≤ TGT-05; reconnect ≤ TGT-06 | Belum dijalankan |
| TC-OFF-006 | Tanpa internet sama sekali | Cabut WAN/ Ethernet; operasikan semua fitur selama sesi penuh | Semua fungsi MVP bekerja; 0 permintaan eksternal; tidak ada galat akibat DNS/CDN | Belum dijalankan |
| TC-OFF-007 | Jam tidak sinkron | Mulai tanpa NTP/RTC sinkron; atur jam salah di gateway | `time_synced=false` dilaporkan; `received_at` dipakai; `ts_source` benar; `CLOCK_JUMP`/`GW_TIME_UNSYNCED` tercatat | Belum dijalankan |
| TC-OFF-008 | Disk hampir penuh | Isi disk hingga ≥ 95% (di lingkungan uji) | Alert disk; telemetri berhenti ditulis, event/audit tetap; tidak ada korupsi | Belum dijalankan |
| TC-OFF-009 | Buffer event setelah gangguan panjang | Hasilkan > kapasitas event saat offline | Overflow dilaporkan (`buffer_overflow`, `dropped_events`); urutan benar; tidak ada banjir pada broker saat flush (laju ≤ 10 pesan/detik) | Belum dijalankan |
| TC-OFF-010 | Gateway mati penuh selama sesi peringatan | Cabut daya Pi saat objek bergerak di zona | Perilaku peringatan perangkat tidak berubah (tidak ada jeda yang teramati di luar toleransi TGT-01) | Belum dijalankan |

---

## 10. Uji non-fungsional (NF)

| ID | Uji | Env | Kriteria | TGT/Req | Status |
|---|---|---|---|---|---|
| TC-NF-001 | Soak 72 jam | BENCH | Tanpa crash/reboot tak terduga; tren `heap_min_free_bytes` ESP32 dan RSS backend tidak menunjukkan kebocoran; ukuran DB sesuai perkiraan | TGT-09 | Belum dijalankan |
| TC-NF-002 | Beban 5 perangkat @5 Hz | SIM, BENCH | CPU rata-rata, RAM, suhu Pi dicatat dan dibandingkan TGT-10; latensi p95 dibandingkan TGT-03; UI tetap halus | TGT-03, 10, 14 | Belum dijalankan |
| TC-NF-003 | Kinerja kueri riwayat | SIM, BENCH | p95 24 jam dan 7 hari dibandingkan TGT-08 (data uji 7 hari × 5 perangkat) | TGT-08 | Belum dijalankan |
| TC-NF-004 | Keamanan | SIM, BENCH | Pindai port (hanya yang diizinkan terbuka); tidak ada kredensial bawaan; uji dasar SQLi/XSS/CSRF; audit dependensi; rate-limit; pemindaian rahasia di repo; PostgreSQL tidak terjangkau dari jaringan perangkat | NFR-SEC-001…005 | Belum dijalankan |
| TC-NF-005 | Kehilangan paket telemetri | BENCH | Celah `seq` pada LAN sehat dibandingkan TGT-12 | TGT-12 | Belum dijalankan |
| TC-NF-006 | Waktu start dan restart layanan | BENCH | Reboot Pi: semua layanan sehat ≤ TGT-11; restart policy bekerja | NFR-REL-001, TGT-11 | Belum dijalankan |
| TC-NF-007 | Pemuatan awal dashboard | BENCH | Waktu muat dan ukuran bundel dibandingkan TGT-07 | TGT-07 | Belum dijalankan |
| TC-NF-008 | Deteksi offline dan reconnect | BENCH | Waktu aktual dibandingkan TGT-05/TGT-06 (≥ 10 kali) | TGT-05, 06 | Belum dijalankan |

---

## 11. Uji penerimaan pengguna (UAT)

| ID | Skenario | Pelaku | Kriteria penerimaan | Status |
|---|---|---|---|---|
| TC-UAT-001 | Operator memeriksa kesehatan semua perangkat saat mulai sesi uji | Operator | Menemukan perangkat offline/bermasalah dalam waktu singkat tanpa bantuan; memahami bahwa dashboard bukan pengaman | Belum dijalankan |
| TC-UAT-002 | Operator mengubah ambang peringatan dan memverifikasi efeknya | Operator | Menyelesaikan "ubah → tersinkron → diuji fisik" tanpa panduan tambahan; memahami peringatan keselamatan | Belum dijalankan |
| TC-UAT-003 | Teknisi mendiagnosis sesi uji dari riwayat dan event | Teknisi | Dapat menemukan kapan level berubah, kualitas bacaan, dan gangguan koneksi | Belum dijalankan |

Metrik UAT mencatat keberhasilan, waktu, dan kesalahan; hasil digunakan memperbaiki UI sebelum rilis.

---

## 12. Matriks keterlacakan

### 12.1 Requirement fungsional → test case

| Requirement | Test case |
|---|---|
| FR-MON-001 | TC-FW-001, TC-HW-001, TC-HW-002 |
| FR-MON-002 | TC-FW-007, TC-HW-005 |
| FR-MON-003 | TC-FW-001, TC-FW-002 |
| FR-MON-004 | TC-FW-003, TC-HW-009 |
| FR-MON-005 | TC-FW-004, TC-HW-008 |
| FR-MON-006 | TC-HW-012 |
| FR-MON-007 | TC-FE-001, TC-FE-002, TC-INT-001 |
| FR-DEV-001, 004 | TC-BE-015 |
| FR-DEV-002 | TC-BE-003, TC-FE-002 |
| FR-DEV-003 | TC-MQ-001, TC-BE-001 |
| FR-DEV-005 | TC-BE-006, TC-HW-011 |
| FR-RT-001 | TC-MQ-001, TC-INT-001, TC-INT-002 |
| FR-RT-002 | TC-BE-011 |
| FR-RT-003 | TC-FE-002 |
| FR-RT-004, 005 | TC-BE-011, TC-FE-003 |
| FR-CTL-001, 002 | TC-FW-009, TC-HW-004, TC-INT-003 |
| FR-CTL-003…006 | TC-MQ-005, TC-FE-005 |
| FR-CTL-007 | TC-MQ-005, TC-BE-004, TC-FE-005 |
| FR-CTL-008 | TC-BE-004 |
| FR-CTL-009, 010 | TC-FW-009, TC-INT-003 |
| FR-CTL-011 | TC-BE-004, TC-BE-010 |
| FR-CTL-012 | TC-FW-009, TC-MQ-001 |
| FR-CFG-001…004 | TC-BE-005, TC-FE-004 |
| FR-CFG-005 | TC-FW-005, TC-BE-005 |
| FR-CFG-006 | TC-MQ-006, TC-INT-004 |
| FR-CFG-007 | TC-FW-006 |
| FR-CFG-008 | TC-BE-005, TC-INT-004 |
| FR-CFG-009 | TC-FE-001, TC-FE-004 |
| FR-ALR-001 | TC-BE-006, TC-FE-006 |
| FR-ALR-002, 003, 005, 006 | TC-BE-006, TC-INT-005 |
| FR-ALR-004 | TC-FE-006 |
| FR-ALR-007 | TC-OFF-006 |
| FR-HIS-001 | TC-BE-001 |
| FR-HIS-002 | TC-BE-008 |
| FR-HIS-003, 007 | TC-BE-013, TC-NF-003 |
| FR-HIS-004 | TC-FE-007 |
| FR-HIS-005 | TC-BE-014, TC-FE-007 |
| FR-HIS-006 | TC-BE-007 |
| FR-LOG-001, 003 | TC-BE-010 |
| FR-LOG-002 | TC-BE-016 |
| FR-LOG-004 | TC-FE-013 |
| FR-LOG-005 | TC-BE-007 |
| FR-CON-001, 002 | TC-MQ-003, TC-BE-003, TC-OFF-005 |
| FR-CON-003 | TC-HW-007, TC-OFF-001, TC-OFF-005 |
| FR-CON-004, 005 | TC-BE-017 |
| FR-CON-006 | TC-OFF-007 |
| FR-CON-007 | TC-MQ-004 |
| FR-SAF-001 | TC-HW-007, TC-OFF-001…006, TC-OFF-010 |
| FR-SAF-002, 012 | TC-HW-006 |
| FR-SAF-003 | TC-FW-003, TC-FW-004, TC-HW-008 |
| FR-SAF-004 | TC-HW-011 |
| FR-SAF-005 | TC-FW-006 |
| FR-SAF-006 | TC-FW-005 |
| FR-SAF-007 | TC-FW-011, TC-OFF-009 |
| FR-SAF-008 | TC-FE-012 |
| FR-SAF-009 | TC-FW-008 |
| FR-SAF-010 | Seluruh TC-OFF-* |
| FR-SAF-011 | TC-OFF-002, TC-OFF-003, TC-BE-012 |
| FR-AUTH-001…004 | TC-BE-009, TC-FE-008 |
| FR-SYS-001 | TC-OFF-004 |
| FR-SYS-002 | TC-BE-007 |
| FR-SYS-003 | TC-BE-012 |
| FR-SYS-004 | TC-INT-001 |
| FR-CFG-010, FR-ALR-008 | Di luar MVP (F2) |

### 12.2 Non-fungsional dan target → test case

| Item | Test case |
|---|---|
| NFR-REL-001 | TC-NF-006, TC-OFF-004 |
| NFR-REL-002, 003 | TC-OFF-001…003, TC-BE-012 |
| NFR-SEC-001 | TC-MQ-002, TC-MQ-008, TC-NF-004 |
| NFR-SEC-002…005 | TC-BE-009, TC-NF-004 |
| NFR-USA-002 | TC-FE-009 |
| NFR-USA-003 | TC-FE-010 |
| NFR-OFF-001 | TC-FE-011, TC-OFF-006 |
| NFR-RES-001 | TC-NF-002 |
| TGT-01 | TC-HW-003 |
| TGT-02 | TC-HW-006 |
| TGT-03 | TC-INT-002, TC-NF-002 |
| TGT-04 | TC-INT-003 |
| TGT-05, 06 | TC-NF-008, TC-OFF-001, TC-OFF-005 |
| TGT-07 | TC-NF-007 |
| TGT-08 | TC-NF-003 |
| TGT-09 | TC-NF-001 |
| TGT-10, 14 | TC-NF-002 |
| TGT-11 | TC-NF-006, TC-OFF-004 |
| TGT-12 | TC-NF-005 |
| TGT-13 | TC-MQ-007, TC-OFF-002 |

---

## 13. Template laporan hasil uji

| Bidang | Isi |
|---|---|
| ID uji | mis. TC-HW-003 |
| Tanggal dan penguji | |
| Lingkungan | SIM / BENCH / FIELD |
| Versi | Firmware, backend, skema DB, frontend, simulator (bila ada) |
| Konfigurasi uji | Versi konfigurasi perangkat, jarak, jaringan, alat ukur |
| Prosedur ringkas / penyimpangan | |
| Hasil terukur | Angka aktual (min/rata-rata/p95/maks), jumlah sampel |
| Bukti | Tautan berkas (log, tangkapan layar, rekaman logic analyzer) |
| Keputusan | Lulus / Gagal / Terblokir |
| Temuan | ID cacat atau risiko terkait |

---

## 14. Manajemen cacat

| Severity | Definisi | Contoh | Aturan rilis |
|---|---|---|---|
| Sev-1 | Peringatan lokal salah/tidak ada, atau perilaku yang dapat menyesatkan tentang keselamatan | Danger tidak berbunyi; offline ditampilkan "Normal" | Menghentikan rilis |
| Sev-2 | Fungsi utama rusak atau kehilangan data penting | Event hilang; konfigurasi tidak tersinkron | Harus diperbaiki atau diterima tertulis |
| Sev-3 | Fungsi sekunder rusak, ada jalan pintas | Filter log salah | Boleh dirilis dengan catatan |
| Sev-4 | Kosmetik/teks | Typo | Dijadwalkan |

Setiap cacat Sev-1/Sev-2 ditautkan ke test case dan risiko di RISK-REGISTER; uji regresi ditambahkan sebelum ditutup.
