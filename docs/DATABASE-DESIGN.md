# DATABASE-DESIGN — SIGHTX IoT System

Status **Draft M0 untuk review**. Model logis PostgreSQL di bawah mengikuti kontrak API, kebutuhan retensi, dan pengujian integrasi. Tipe rinci, batas performa, dan strategi partisi final ditetapkan bersama migrasi M2. [PRD-IOT](PRD-IOT.md) · [API-SPECIFICATION](API-SPECIFICATION.md)

## 1. Model logis

```mermaid
erDiagram
    DEVICES ||--o{ TELEMETRY_RAW : menghasilkan
    DEVICES ||--o{ TELEMETRY_1M : diringkas
    DEVICES ||--o{ DEVICE_EVENTS : menghasilkan
    DEVICES ||--o{ DEVICE_HEALTH : melaporkan
    DEVICES ||--o{ CONNECTIVITY_HISTORY : memiliki
    DEVICES ||--o{ DEVICE_COMMANDS : menerima
    DEVICES ||--o{ DEVICE_CONFIG_VERSIONS : memakai
    DEVICES o|--o{ ALERTS : terkait
    ALERT_RULES ||--o{ ALERTS : memicu
    ALERTS ||--o{ NOTIFICATIONS : menghasilkan
    USERS ||--o{ NOTIFICATIONS : menerima
    USERS ||--o{ REFRESH_SESSIONS : memiliki
```

| Entitas | Kunci dan data utama |
|---|---|
| `devices` | PK `device_id` sesuai PRD. Nama, deskripsi, `is_active`, versi perangkat, dan snapshot status terakhir. Arsip menonaktifkan perangkat dengan mempertahankan riwayat. |
| `users`, `refresh_sessions` | Username unik yang telah dinormalisasi, peran, hash sandi, status akun. Simpan hash token refresh dan relasi rotasi/revokasi sesi. |
| `device_events`, `device_health`, `connectivity_history` | Riwayat kejadian, kesehatan, dan status per perangkat. Indeks perangkat dan waktu untuk rentang serta paginasi. |
| `telemetry_raw`, `telemetry_1m` | Sampel tersimpan dan agregat 1 menit. Kunci serta partisi dijabarkan di §6. |
| `device_commands` | UUID `cmd_id` unik, status, parameter, tenggat, aktor, perangkat, dan waktu tiap transisi yang dibutuhkan API. Kaitkan `Idempotency-Key` dengan pengguna dan operasi. |
| `device_config_versions` | PK (`device_id`, `config_version`), konfigurasi lengkap, hasil penerapan, aktor, alasan, dan waktu. Alokasi versi serta pengecekan `base_version` dilakukan dalam satu transaksi. |
| `alert_rules`, `alerts`, `notifications` | Aturan dan riwayat alert termasuk status, target, ACK, resolve, dan notifikasi pengguna. |
| `system_logs`, `audit_logs`, `system_settings`, `gateway_metrics` | Observabilitas, tindakan pengguna, pengaturan, dan metrik yang dapat ditelusuri dari API. |

JSONB sesuai untuk detail event, konteks log, dan snapshot konfigurasi. Kolom yang sering dipakai untuk menyaring dan mengurutkan ditempatkan sebagai kolom bertipe. Akses aplikasi memakai peran DB terbatas. Migrasi menggunakan peran operasional terpisah.

## 5. Status perangkat, deduplikasi, dan waktu

Simpan `last_seen_at`, koneksi terakhir, `boot_id`, dan `connection_id` pada snapshot perangkat. Tambahkan baris riwayat hanya saat nilai konektivitas berubah, dengan waktu dan alasan. Terapkan transisi dan pembaruan snapshot dalam satu transaksi. Backend memakai kursor `seq` per boot untuk menolak sampel lama dalam stream live. Replay event memakai identitas `event_id` yang stabil dengan batas unik (`device_id`, `event_id`), termasuk ketika replay tiba setelah telemetri baru. Gunakan transisi bersyarat untuk ACK perintah agar ACK duplikat tidak menggandakan efek.

### 5.3 Normalisasi waktu

- Simpan `received_at` dan `ts` efektif sebagai waktu UTC bertipe `timestamptz`. Pertahankan waktu asli perangkat jika tersedia, bersama `ts_source`.
- Gunakan `ts_source=device` bila perangkat sinkron dan `ts_ms` valid dalam batas kewajaran yang disepakati. Event buffered yang lama dapat memakai waktu aslinya bila valid. Terapkan batas retensi sesuai umur waktu efektif.
- Bila waktu tidak sinkron, hilang, atau di luar toleransi, gunakan `received_at` dan `ts_source=gateway`. Pertahankan `buffered=true` untuk mengenali replay yang waktu aslinya tidak diketahui.
- Hitung kesegaran live dari aktivitas penerimaan sesi aktif. Event buffered tidak memperbarui `last_seen_at`. Catat lompatan jam dan kualitas jam gateway bila tersedia.

## 6. Telemetri dan agregat

`telemetry_raw` menyimpan data setiap `storage_interval_ms` (awal 1.000 ms) serta sampel transisi. Untuk partisi harian berdasarkan `ts`, usulan kunci unik adalah (`device_id`, `ts`, `boot_id`, `seq`) dengan indeks berawalan (`device_id`, `ts`). Deduplikasi sampel berlangsung sebelum normalisasi dan saat retry penulisan. Retry memakai `ts` hasil normalisasi yang sama. PostgreSQL mengharuskan kunci unik pada tabel terpartisi mencakup kolom kunci partisi. [Dokumentasi partisi PostgreSQL](https://www.postgresql.org/docs/18/ddl-partitioning.html)

`telemetry_1m` memakai PK (`device_id`, `minute_at`). Hitung semua sampel yang diterima sesudah deduplikasi, termasuk yang tidak lolos downsampling raw. Simpan jumlah total, jumlah tiap kualitas/level, serta `sum`, `count`, `min`, dan `max` untuk jarak valid. Hitung rata-rata gabungan dari `sum/count`. Pertahankan celah waktu tanpa titik dan laporkan jarak agregat `null` jika `count` valid nol. Ukur dampak kueri dengan data lima perangkat sesuai TC-NF-003.

Usulan awal adalah melakukan upsert aditif per batch dengan ID flush yang stabil. Catat ID dan perubahan agregat dalam transaksi yang sama agar retry setelah hasil commit tidak diketahui tidak menambah hitungan dua kali. TC-BE-008 perlu menguji restart sebelum dan sesudah commit. Data QoS 0 yang hanya berada di RAM dapat hilang saat proses berhenti mendadak. Bila restart harus mempertahankan semua sampel yang sudah diterima, tetapkan penyimpanan batch tahan restart serta anggaran I/O sebelum implementasi.

## 7. Alert dan notifikasi

Dedup alert aktif berdasarkan kode dan target perangkat atau gateway. Kelola `active`, `acknowledged`, `resolved`, catat waktu dan aktor, serta simpan `occurrence_count`. Kirim notifikasi pada kejadian baru, peningkatan severity, dan pembukaan ulang sesuai cooldown. Simpan perubahan alert dan notifikasi dalam satu transaksi. `alert_level_changed` dari perangkat masuk `device_events` untuk riwayat.

### 7.2 Aturan awal untuk review

| Kode | Pemicu | Pemulihan |
|---|---|---|
| `DEVICE_OFFLINE` | Perangkat aktif yang pernah terlihat beralih ke `offline`. | Bukti sesi online baru. |
| `DEVICE_DATA_STALE` | Sesi online dan umur telemetri melebihi `max(5 s, 3 × interval)`. | Sampel segar atau perangkat beralih offline. |
| `SENSOR_FAULT` | Event fault atau health mengonfirmasi fault aktif. | Event pemulihan atau health segar yang mengonfirmasi sensor pulih. |
| `GW_BROKER_DISCONNECTED` | Koneksi broker putus. | Koneksi dan langganan pulih. |
| `GW_TIME_UNSYNCED` | Pemeriksaan jam lokal menunjukkan sinkronisasi hilang. | Sinkronisasi tervalidasi. |
| `GW_CPU_TEMP_HIGH`, `GW_DISK_HIGH`, `GW_INGEST_BACKLOG` | Metrik melewati ambang yang disetujui atau antrean menjatuhkan data. | Metrik kembali di bawah ambang pemulihan yang disetujui. |
| `LOW_BATTERY` | Data baterai tersedia dan melewati ambang yang dipilih untuk perangkat. | Tegangan pulih atau terisi ulang sesuai aturan. |

Gunakan severity `info`, `warning`, atau `critical`, ditetapkan per aturan dalam review M2. Tangani replay event lama sebagai riwayat agar alert fault yang sudah pulih tidak terbuka kembali. Saat DB gagal, kondisi gateway yang teramati dicatat melalui log lokal dan dievaluasi kembali setelah DB pulih. [TC-BE-006](TESTING-PLAN.md#72-backend-be)

## 8. Retensi, partisi, dan backup

| Data | Retensi awal usulan |
|---|---|
| Raw / agregat 1 menit | 7 / 90 hari |
| Health | 30 hari |
| Event | 180 hari |
| Log sistem / audit | 30 / 365 hari |

Siapkan partisi raw untuk hari UTC berjalan dan tiga hari berikutnya. Hapus partisi yang seluruh rentangnya berada di luar retensi. Bersihkan tabel lain dalam batch dengan indeks waktu. Untuk disk hampir penuh, hentikan penulisan raw lebih dahulu dan ukur apakah ruang yang tersisa cukup untuk event serta audit. Catat retensi tabel lain, ambang disk, metode backup, dan prosedur restore pada keputusan TBD-09, TBD-10, dan TBD-22. [TC-BE-007](TESTING-PLAN.md#72-backend-be) · [TC-OFF-004/008](TESTING-PLAN.md#9-uji-offline-dan-injeksi-kegagalan-off)

## 9. Log dan pengaturan

`system_logs` menyimpan waktu, level, sumber, `event_code`, `request_id` dan konteks. Batasi laju log perangkat dan buang rahasia dari data yang dicatat.

### 9.2 Audit yang wajib dicakup

Catat hasil autentikasi dan rotasi sesi, perubahan pengguna/peran, registrasi atau arsip perangkat, penerbitan perintah, penerbitan dan rollback konfigurasi, ACK/resolve alert, perubahan aturan atau pengaturan, serta ekspor. Simpan `request_id`, aktor, tindakan, target, hasil, dan metadata yang telah disaring. Perubahan bisnis dan baris audit disimpan atomik jika keduanya bergantung pada DB.

### 9.3 Pengaturan runtime

`system_settings` memuat pengaturan yang bisa diubah admin, termasuk retensi, `offline_timeout_s`, dan `storage_interval_ms`. Validasi per kunci, catat perubahan dalam audit, dan terapkan tanpa memerlukan perubahan rahasia deployment. [Kontrak API sistem](API-SPECIFICATION.md#11-sistem-dan-gateway)
