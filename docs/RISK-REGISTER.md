# RISK-REGISTER — SIGHTX IoT System

| Atribut | Nilai |
|---|---|
| Versi | 0.1.0-draft |
| Tanggal | 30 November 2026 |
| Status | Draft — menunggu review |
| Induk | [PRD-IOT](PRD-IOT.md) |
| Terkait | [HARDWARE-SPECIFICATION](HARDWARE-SPECIFICATION.md) · [SYSTEM-ARCHITECTURE §9](SYSTEM-ARCHITECTURE.md) · [TESTING-PLAN](TESTING-PLAN.md) |

> Penilaian Probabilitas (P) dan Dampak (D) di bawah adalah **penilaian awal analis** berdasarkan desain, bukan data historis atau hasil uji. Tim harus menilai ulang saat review dan setelah pengujian. Kolom status seluruhnya **Terbuka**: belum ada mitigasi yang dinyatakan telah diterapkan atau terverifikasi.

---

## 1. Metode

| Skala | P (probabilitas) | D (dampak) |
|---|---|---|
| 1 | Sangat jarang | Dapat diabaikan |
| 2 | Jarang | Gangguan kecil, mudah dipulihkan |
| 3 | Mungkin | Fungsi sekunder terganggu atau kehilangan data kecil |
| 4 | Sering | Fungsi utama terganggu atau kehilangan data penting |
| 5 | Hampir pasti | Peringatan keselamatan gagal, atau dapat membahayakan pengguna/menyesatkan tentang keselamatan |

**Skor = P × D.** Tingkat: **Tinggi** ≥ 15, **Sedang** 8–14, **Rendah** ≤ 7.
Pemilik ditulis sebagai **peran usulan** (nama orang ditetapkan tim): HW = lead hardware, FW = lead firmware, BE = lead backend, FE = lead frontend, PM = product manager, OPS = penanggung jawab operasional gateway.

---

## 2. Ringkasan risiko tinggi

| ID | Risiko | Skor | Mengapa penting |
|---|---|---|---|
| R-01 | Sensor tunggal tidak mendeteksi semua jenis rintangan | 20 | Pengguna dapat mengira "tidak ada rintangan" padahal ada |
| R-02 | Cahaya ambien/matahari menurunkan jangkauan | 16 | Perilaku berbeda antar lingkungan |
| R-03 | `no_target` ambigu: kosong atau permukaan tak memantul | 15 | Dapat menjadi "bebas" palsu |
| R-05 | Dashboard dianggap sebagai jaminan keselamatan | 15 | Salah persepsi operator |
| R-06 | Konfigurasi jarak jauh menurunkan keselamatan | 15 | Ambang berbahaya bisa terkirim |
| R-25 | Klaim/regulasi untuk alat bantu tanpa kajian | 15 | Risiko hukum dan etika |

**DoD MVP (PRD §14.1)** mensyaratkan keenam risiko ini memiliki mitigasi yang diterapkan atau diterima tertulis.

---

## 3. Daftar risiko

### 3.1 Keselamatan dan sensing

| ID | Risiko | P | D | Skor | Tingkat | Mitigasi | Verifikasi | Pemilik | Status |
|---|---|:-:|:-:|:-:|---|---|---|---|---|
| R-01 | Satu sensor ToF titik tunggal (FoV sempit) tidak mendeteksi turunan, tangga turun, rintangan di atas sensor, benda di luar kerucut pandang, atau benda transparan/sangat gelap | 4 | 5 | 20 | Tinggi | Dokumentasikan keterbatasan (HARDWARE-SPEC §5); desain mekanik mengunci orientasi; tidak ada klaim "mendeteksi semua rintangan"; karakterisasi; evaluasi sensor tambahan di luar scope (TBD-25) | TC-HW-009, TC-HW-002 | PM, HW | Terbuka |
| R-02 | Cahaya ambien/IR kuat (matahari) menurunkan jangkauan efektif dan menambah bacaan tidak stabil | 4 | 4 | 16 | Tinggi | Mode jarak pendek/menengah, ROI, kirim `signal_kcps`/`ambient_kcps`, karakterisasi di FIELD, batas penggunaan didokumentasikan | TC-HW-009 | HW, FW | Terbuka |
| R-03 | `no_target` dapat berarti ruang kosong *atau* permukaan tak memantul; memperlakukannya sebagai `clear` menghasilkan "bebas" palsu | 3 | 5 | 15 | Tinggi | Laporkan dan hitung `no_target`; statistik di UI; kebijakan dapat ditinjau (TBD-13); karakterisasi material; label UI "Tidak ada pantulan" bukan "aman" | TC-FW-003, TC-HW-009 | FW, PM | Terbuka |
| R-04 | ESP32 *hang* tanpa peringatan (gagal diam-diam) | 2 | 5 | 10 | Sedang | Task watchdog; pola boot; health berkala; alert `DEVICE_OFFLINE` dan `DEVICE_DATA_STALE`; keterbatasan: hang saat offline tidak terdeteksi dashboard | TC-HW-011, TC-INT-005 | FW | Terbuka |
| R-05 | Operator atau pihak lain menganggap dashboard sebagai jaminan keselamatan | 3 | 5 | 15 | Tinggi | `SafetyNotice` permanen; tidak ada teks "Aman/Normal"; zona jarak netral (bukan hijau); pelatihan ringkas; offline = "tidak diketahui" | TC-FE-012, TC-UAT-001 | PM, FE | Terbuka |
| R-06 | Konfigurasi jarak jauh menurunkan keselamatan (ambang terlalu kecil, intensitas rendah, kanal dimatikan) | 3 | 5 | 15 | Tinggi | Batas aman ditegakkan firmware (danger ≥ 50%, minimal satu kanal, urutan ambang); `warnings` + konfirmasi UI; RBAC; audit; rollback | TC-FW-005, TC-BE-005, TC-FE-004 | FW, BE | Terbuka |
| R-07 | Perintah uji/getar tak terduga saat perangkat dipakai | 3 | 3 | 9 | Sedang | `busy_alert_active`; tidak ada antrean perintah; rate-limit; hanya operator/admin; label UI jelas | TC-FW-009, TC-BE-004 | FW, BE | Terbuka |
| R-33 | Perintah `reboot` menghentikan perlindungan beberapa detik | 2 | 4 | 8 | Sedang | Ditolak saat level ≠ `clear`; konfirmasi dua langkah; pesan dampak; TGT-02 | TC-FW-009, TC-HW-006 | FW, FE | Terbuka |
| R-26 | Banjir event/alert membuat operator mengabaikan peringatan penting | 3 | 3 | 9 | Sedang | Pisahkan proximity event dan alert sistem; dedup, cooldown, re-open; toast hanya untuk alert | TC-BE-006, TC-FE-006 | BE, FE | Terbuka |

### 3.2 Perangkat keras dan daya

| ID | Risiko | P | D | Skor | Tingkat | Mitigasi | Verifikasi | Pemilik | Status |
|---|---|:-:|:-:|:-:|---|---|---|---|---|
| R-08 | Brownout atau baterai habis tanpa peringatan | 3 | 4 | 12 | Sedang | Brownout detector; pemantauan baterai bila ada (TBD-03); alert `LOW_BATTERY`; uji runtime | TC-HW-010, TC-HW-004 | HW | Terbuka |
| R-09 | Motor getar menimbulkan lonjakan arus/noise → reset ESP32 atau galat I2C | 3 | 4 | 12 | Sedang | Driver MOSFET + dioda flyback, kapasitor, soft-start, jalur daya/ground tertata, kabel I2C pendek | TC-HW-004 | HW | Terbuka |
| R-10 | Bus I2C hang | 3 | 4 | 12 | Sedang | Reset XSHUT, bus-clear, deteksi `sensor_fault` | TC-HW-012, TC-HW-008 | FW | Terbuka |
| R-22 | Ketersediaan/varian hardware berbeda dari asumsi (pin, modul, tegangan) | 4 | 3 | 12 | Sedang | Inventaris dulu (HARDWARE-SPEC §3); pin mapping dipetakan ulang per varian; M2–M3 memakai simulator | Checklist bring-up | PM, HW | Terbuka |
| R-28 | Perilaku/pemetaan status library VL53L1X berbeda dari asumsi | 3 | 3 | 9 | Sedang | Tabel pemetaan di firmware dan diuji; pilih library dan kunci versi di M1 | TC-FW-003, TC-HW-002 | FW | Terbuka |
| R-34 | Nilai teknis komponen (rentang, timing budget, tegangan, perilaku TTP223) belum diverifikasi terhadap datasheet/modul nyata | 4 | 3 | 12 | Sedang | Verifikasi §13 HARDWARE-SPEC sebelum desain dikunci; catat hasil | Checklist bring-up | HW, FW | Terbuka |

### 3.3 Jaringan, gateway, dan data

| ID | Risiko | P | D | Skor | Tingkat | Mitigasi | Verifikasi | Pemilik | Status |
|---|---|:-:|:-:|:-:|---|---|---|---|---|
| R-11 | WiFi 2,4 GHz tidak stabil (interferensi, jarak, tubuh/enclosure meredam) | 4 | 3 | 12 | Sedang | Kanal tetap; uji jangkauan dengan enclosure; backoff + buffer; keselamatan tidak bergantung jaringan | TC-OFF-005, TC-HW-007 | HW, OPS | Terbuka |
| R-12 | Mode AP pada radio onboard Pi tidak stabil atau terbatas | 3 | 3 | 9 | Sedang | Uji beban AP; opsi B (router lokal) sebagai cadangan (TBD-02) | TC-NF-002, TC-OFF-005 | OPS | Terbuka |
| R-13 | Korupsi DB/sistem berkas akibat listrik padam (microSD) | 3 | 4 | 12 | Sedang | NVMe/SSD bila tersedia (TBD-09); WAL; backup harian; UPS HAT opsional; shutdown aman | TC-OFF-004 | OPS | Terbuka |
| R-14 | Keausan penyimpanan karena tulis telemetri | 3 | 3 | 9 | Sedang | Downsample 1 Hz; `synchronous_commit=off` hanya untuk telemetri; retensi; media tahan tulis | TC-NF-001 | BE, OPS | Terbuka |
| R-15 | Pi overheating/throttling | 3 | 3 | 9 | Sedang | Pendingin aktif; alert `GW_CPU_TEMP_HIGH`; ukur di soak | TC-NF-001, TC-NF-002 | OPS | Terbuka |
| R-16 | Jam tidak sinkron (tanpa internet/RTC) → timestamp salah | 4 | 2 | 8 | Sedang | chrony lokal; baterai RTC (TBD-16); `received_at`, `ts_source`; alert waktu | TC-OFF-007 | BE, OPS | Terbuka |
| R-17 | Kehilangan telemetri QoS 0 dan/atau event | 3 | 3 | 9 | Sedang | Event QoS 1 + sesi persisten + buffer perangkat; pantau celah `seq` | TC-MQ-007, TC-NF-005 | FW, BE | Terbuka |
| R-18 | Satu gateway = titik kegagalan tunggal untuk pemantauan | 3 | 3 | 9 | Sedang | Keselamatan di perangkat; auto-restart; backup; HA di luar scope (ASM-11) | TC-OFF-004, TC-OFF-010 | PM, OPS | Terbuka |
| R-30 | Konfigurasi retained basi atau konflik versi (DB direstore, versi mundur) | 2 | 3 | 6 | Rendah | Versi monoton; perangkat hanya menerima versi lebih besar; aturan setelah restore | TC-MQ-006 | BE | Terbuka |
| R-29 | Tanpa OTA: pembaruan manual via USB; ketidakcocokan versi firmware dengan protokol | 3 | 2 | 6 | Rendah | `schema` berversi; backend toleran; catat `fw_version`; OTA di F2 (TBD-15) | TC-MQ-001 | FW | Terbuka |

### 3.4 Keamanan dan privasi

| ID | Risiko | P | D | Skor | Tingkat | Mitigasi | Verifikasi | Pemilik | Status |
|---|---|:-:|:-:|:-:|---|---|---|---|---|
| R-19 | Trafik MQTT tanpa TLS dapat disadap/dipalsukan di LAN; kredensial lemah | 3 | 4 | 12 | Sedang | Kredensial acak per perangkat; ACL ketat; jaringan terisolasi; TLS sebagai target (TBD-07) | TC-MQ-002, TC-NF-004 | BE, OPS | Terbuka |
| R-20 | Akses tidak sah ke dashboard/API di LAN | 3 | 4 | 12 | Sedang | Auth wajib, argon2id, kunci akun, RBAC, audit, tanpa kredensial bawaan; HTTPS (TBD-11) | TC-BE-009, TC-NF-004 | BE | Terbuka |
| R-21 | Provisioning manual salah/membocorkan kredensial | 3 | 3 | 9 | Sedang | CLI `provision-device`; berkas rahasia 600; rotasi sandi; tidak ada rahasia di repo | TC-NF-004 | BE, OPS | Terbuka |
| R-31 | Data telemetri/gerak dapat terkait individu (privasi) | 2 | 3 | 6 | Rendah | Minimalkan data; retensi terbatas; akses berperan; tinjau peraturan pelindungan data pribadi yang berlaku bila terkait individu | Review | PM | Terbuka |

### 3.5 Proyek, proses, dan kepatuhan

| ID | Risiko | P | D | Skor | Tingkat | Mitigasi | Verifikasi | Pemilik | Status |
|---|---|:-:|:-:|:-:|---|---|---|---|---|
| R-25 | Penggunaan sebagai alat bantu tanpa kajian regulasi/klaim; dipersepsikan sebagai alat keselamatan bersertifikat | 3 | 5 | 15 | Tinggi | Tidak membuat klaim keselamatan/medis; kajian regulasi sebelum pilot dengan pengguna nyata (TBD-23); label produk dan dokumentasi jelas | Review PM/hukum | PM | Terbuka |
| R-23 | Scope creep ke AI/CV/kamera | 3 | 3 | 9 | Sedang | DEC-12 tegas; perubahan scope lewat revisi PRD | Review | PM | Terbuka |
| R-24 | Dokumen dan implementasi menyimpang (greenfield tanpa baseline) | 3 | 3 | 9 | Sedang | Kontrak (MQTT, API, DB) sebagai sumber kebenaran; CI kontrak; PR wajib memperbarui dokumen | TC-MQ-001, TC-BE-013 | PM | Terbuka |
| R-27 | Ketergantungan eksternal tersembunyi merusak operasi offline (CDN/font/paket) | 3 | 3 | 9 | Sedang | Aset lokal; CSP ketat; mirror paket; uji tanpa WAN | TC-FE-011, TC-OFF-006 | FE, OPS | Terbuka |
| R-32 | Hasil simulator disalahgunakan sebagai bukti kinerja/keselamatan | 3 | 4 | 12 | Sedang | Pelabelan SIM/BENCH; `fw_version` `sim-`; DoD mensyaratkan bukti BENCH | TESTING-PLAN §4 | PM | Terbuka |

---

## 4. Ketergantungan terhadap keputusan dan asumsi

| Risiko terkait | Bergantung pada |
|---|---|
| R-01, R-02, R-03 | ASM-02 (konteks penggunaan), TBD-06, TBD-13 |
| R-05, R-25 | ASM-03, TBD-23 |
| R-08, R-09 | TBD-03, TBD-05 |
| R-11, R-12 | ASM-04, ASM-06, TBD-02 |
| R-13, R-14 | TBD-09, TBD-22 |
| R-19, R-20, R-21 | TBD-07, TBD-08, TBD-11 |
| R-22, R-34 | ASM-09, TBD-01 |

---

## 5. Proses pengelolaan risiko

1. **Review awal:** seluruh tim menilai ulang P dan D, menambah risiko yang terlewat, dan menetapkan pemilik nyata sebelum M0 selesai.
2. **Pembaruan:** setiap akhir milestone dan setiap temuan Sev-1/Sev-2 (TESTING-PLAN §14).
3. **Penutupan:** risiko ditutup hanya dengan bukti uji (rujukan ID uji dan laporan), bukan pernyataan.
4. **Penerimaan:** risiko Tinggi yang tidak dapat dimitigasi sepenuhnya diterima secara **tertulis** oleh pemberi tugas, dengan batasan penggunaan yang disebutkan.
5. **Risiko baru dari pengujian** (mis. hasil TC-HW-009) ditambahkan di sini dengan ID berikutnya (R-35, …).
