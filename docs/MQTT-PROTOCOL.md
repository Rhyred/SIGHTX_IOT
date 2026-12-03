# MQTT-PROTOCOL — SIGHTX IoT System

Status **Draft kontrak v1 untuk review**. Nama bidang baru, batas berbasis hardware, dan kebijakan waktu masih perlu disepakati sebelum JSON Schema, simulator, dan firmware mengadopsinya. [PRD-IOT](PRD-IOT.md) · [API-SPECIFICATION](API-SPECIFICATION.md)

## 1. Konvensi

Gunakan MQTT 3.1.1, JSON UTF-8, `schema: 1`, dan prefiks `sightx/v1`. Pemisah namespace perangkat adalah `sightx/v1/devices/{device_id}` (usulan). `device_id` mengikuti PRD §15.1. Perangkat memakai satu identitas MQTT yang terikat pada `device_id`. Backend memeriksa topik, jenis pesan, versi skema, nilai wajib, dan identitas perangkat yang terdaftar. Bidang tambahan pada pesan perangkat dapat diabaikan agar penambahan yang kompatibel bisa dirilis bertahap.

## 2. Identitas pengiriman

`boot_id` berubah saat reboot dan `connection_id` berubah pada setiap koneksi yang berhasil. Kedua nilai diusulkan sebagai UUID. ID kejadian yang dikirim ulang tetap menggunakan `event_id` asli, sementara `seq` mengurutkan telemetri dalam satu boot. Identitas perangkat pada topik dan payload harus cocok dengan hak akun tersebut.

## 3. Topik perangkat

Setiap akhiran di tabel memakai prefiks `sightx/v1/devices/{device_id}/`.

| Akhiran | Penerbit → pelanggan | QoS | Retain |
|---|---|---:|---|
| `telemetry` | ESP32 → backend | 0 | Tidak |
| `health` | ESP32 → backend | 1 | Tidak |
| `status` | ESP32 atau LWT → backend | 1 | Ya |
| `event` | ESP32 → backend | 1 | Tidak |
| `log` | ESP32 → backend | 0 | Tidak |
| `cmd/request` | backend → ESP32 | 1 | Tidak |
| `cmd/ack` | ESP32 → backend | 1 | Tidak |
| `config/desired` | backend → ESP32 | 1 | Ya |
| `config/reported` | ESP32 → backend | 1 | Ya |

Backend dapat menerbitkan status proses di `sightx/v1/gateway/status` dengan QoS 1 dan retain. Status proses dan kesiapan DB/MQTT dipantau melalui mekanisme health API. Pola `$SYS` bersifat baca bagi backend jika statistik broker diaktifkan.

## 4. Sesi dan pengiriman ulang

Perangkat memakai `cleanSession=true`. Setelah subscribe ulang, perangkat menerima `config/desired` terbaru yang retained. Perintah memakai QoS 1 dan `retain=false`. Backend mengirim hanya ketika ada bukti sesi aktif dan mencegah pengiriman ulang yang tertahan di sisi penerbit setelah koneksi putus. Usulan pembatas tambahan adalah menyertakan `boot_id` dan `connection_id` tujuan dalam perintah dan memvalidasinya di perangkat.

Backend memakai `cleanSession=false`, `client_id` stabil, dan langganan QoS 1 yang telah aktif sebelum gangguan. Ukur kapasitas antrean broker sesuai jumlah perangkat dan laju pesan. TGT-13 mengukur backend berhenti ≤60 detik saat broker tetap hidup. Untuk gangguan perangkat terhadap broker, buffer RAM menyimpan event dengan ID asli dan menandai replay sebagai `buffered: true`. Perangkat menghapus event dari antrean kirim setelah konfirmasi broker, melaporkan overflow, dan membatasi laju replay. [OASIS MQTT 3.1.1, sesi dan QoS](https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/mqtt-v3.1.1.html)

## 5. Telemetri dan metadata pesan

Usulan metadata pesan perangkat berwaktu adalah `schema`, `device_id`, `boot_id`, `connection_id`, `ts_ms` (epoch UTC atau `null`), `uptime_ms`, dan `time_synced`. Untuk telemetri, `seq` meningkat per `boot_id` khusus stream telemetri. Nilai `seq` awal bebas selama monoton dan konsisten. Sesi koneksi baru dalam boot yang sama mempertahankan urutan sampel.

```json
{
  "schema": 1,
  "device_id": "sightx-01",
  "boot_id": "319423fd-17f9-49fb-8b26-938cf38119ed",
  "connection_id": "50136143-0eb2-4ab4-a1f7-869de79c4d81",
  "seq": 42,
  "ts_ms": null,
  "uptime_ms": 8500,
  "time_synced": false,
  "distance_mm": 842,
  "range_status": 0,
  "quality": "valid",
  "alert_level": "warning",
  "touch": false,
  "buzzer_muted": false,
  "config_version": 0
}
```

`quality` dan `alert_level` mengikuti enum PRD §15. Nilai jarak yang tidak tersedia berupa `null`. `range_status` mentah mengikuti library yang dikunci. Backend mencatat celah `seq` per boot untuk pengukuran kehilangan telemetri. Payload `event` membawa `event_id` stabil, `event_type`, `buffered`, dan `data` berisi atribut sesuai jenis, misalnya `level_from`, `level_to`, dan `distance_mm` untuk perubahan level. Daftar minimum yang diusulkan mencakup `boot`, `alert_level_changed`, `touch`, `sensor_fault`, `sensor_recovered`, dan `buffer_overflow`. Payload `log` menambahkan `level`, `event_code`, dan konteks terstruktur.

## 6. Status, LWT, dan health

`status` membawa `schema`, `device_id`, `boot_id`, `connection_id`, `connectivity` (`online` atau `offline`), dan `reason`. Buat `connection_id` baru setiap kali membentuk sesi MQTT, termasuk reconnect dalam boot yang sama. Daftarkan LWT offline untuk sesi itu. Perangkat menerbitkan status online setelah langganan perintah siap dan menerbitkan offline saat penghentian terkontrol. Waktu offline LWT dicatat dari saat penerimaan di gateway karena payload disiapkan saat koneksi mulai. Retained status menunjukkan publikasi terakhir dan perlu pemeriksaan kesegaran sebelum menerima perintah.

`health` membawa metadata pesan berwaktu dan `fw_version`, `hw_rev`, `reset_reason`, `sensor_state`, `ip`, `rssi_dbm`, `heap_min_free_bytes`, dan `dropped_events`. Interval awal 30 detik. Data yang tidak tersedia dilaporkan sebagai `null`. `fw_version` simulator diawali `sim-`.

## 7. Perintah

### 7.1 Permintaan

`cmd/request` membawa `schema`, `device_id`, `boot_id`, `connection_id`, `cmd_id` (UUID), `type`, `params`, dan `expires_at_ms`. Ketentuan `type` dan `params` mengikuti [API-SPECIFICATION §7](API-SPECIFICATION.md#7-perintah). Batas `frequency_hz` mengikuti model buzzer yang dipilih. Usulan penanganan waktu adalah perintah berbatas TTL ditolak jika kedaluwarsa atau waktu perangkat belum cukup tepercaya untuk memeriksa TTL. Selaraskan keputusan ini dengan SOFTWARE-SPECIFICATION §3.6.

### 7.2 ACK

`cmd/ack` membawa metadata perangkat, `cmd_id`, `status` (`accepted`, `completed`, `rejected`, `failed`, atau `expired`), `error_code`, dan `detail`. Usulan kode minimum `invalid_params`, `unsupported_type`, `busy_alert_active`, `busy_actuator`, `expired`, `invalid_session`, dan `time_unsynced`. Cache hasil berdasarkan `cmd_id` setidaknya selama perintah masih mungkin dikirim ulang. Saat menerima duplikat dengan ID yang sama, perangkat mengulang ACK terakhir. Jika alert lokal aktif saat uji aktuator berjalan, uji berhenti dan perangkat mendahulukan pola lokal. [Mesin status perintah](SYSTEM-ARCHITECTURE.md#73-perintah)

## 8. Konfigurasi

### 8.1 Alokasi versi

Gunakan versi monoton per perangkat. Versi `0` menandakan nilai bawaan firmware. Backend menyimpan versi, snapshot konfigurasi, dan target perangkat sebelum publish. Setelah restore DB, bandingkan versi tertinggi dengan versi aktif yang dilaporkan perangkat sebelum mengalokasikan versi baru.

### 8.2 Desired dan reported

`config/desired` membawa `schema`, `device_id`, `config_version`, dan objek `config` lengkap. Usulan kelompok konfigurasi adalah `sensor`, `thresholds`, `feedback`, `telemetry`, dan `touch` sesuai FR-CFG-001…004. Backend menggabungkan patch REST lalu menerbitkan dokumen lengkap. Untuk `config/reported`, perangkat mengirim metadata, `config_version` yang diperiksa, `active_version`, `status` (`applied` atau `rejected`), dan `errors`. Simpan dan laporkan versi aktif secara konsisten setelah commit NVS. Pengiriman ulang versi aktif boleh dijawab ulang tanpa penerapan baru. Versi yang lebih rendah diabaikan sesuai TC-MQ-006.

### 8.3 Validasi dan kode galat

| Kondisi | Usulan kode |
|---|---|
| Tipe salah atau bidang wajib kosong | `invalid_type`, `required` |
| Nilai di luar batas hardware dan kebijakan operator | `out_of_range`, `unsupported` |
| Urutan `danger_mm < warning_mm < caution_mm` gagal atau ambang di luar rentang valid | `threshold_order`, `out_of_range` |
| Interval pengukuran tidak mendukung timing budget/mode atau rentang valid terbalik | `incompatible_timing`, `invalid_range` |
| Semua kanal dinonaktifkan, getaran `danger` tidak terjamin, atau intensitas `danger` di bawah batas awal 50% | `unsafe_feedback` |

Gunakan `{path, code, detail}` pada `errors`. Batas numerik per perangkat untuk jarak, timing, ROI, frekuensi, dan gestur masih memerlukan keputusan M0 dan karakterisasi BENCH. Backend dan firmware menguji nilai batas dan kombinasi bidang yang sama. [FR-CFG-005 dan FR-SAF-006](PRD-IOT.md#115-sensor-configuration-fr-cfg)

### 8.4 Pola umpan balik

Nama usulan meliputi `slow`, `fast`, `continuous`, `fault`, `boot`, `identify`, dan `status_*`. Untuk setiap pola, spesifikasi final menetapkan `on_ms`, `off_ms`, jumlah pengulangan, kanal, dan prioritas. Tetapkan durasi setelah driver dan buzzer dipilih. `sensor_fault`, `danger`, `warning`, dan `caution` memiliki prioritas atas uji dan identifikasi. [TC-FW-010](TESTING-PLAN.md#5-uji-firmware-fw--unit-di-host)

## 9. Gestur sentuh

Usulan TBD-12: `tap` mengubah mute buzzer dan `long_press` meminta status. `touch` membawa jenis gestur dan durasi dalam `data`. Mute tidak mengubah getaran `danger`. Debounce dan ambang ketuk/tahan ditentukan setelah uji modul.

## 10. ACL

Broker menolak koneksi anonim. Akun perangkat menerbitkan hanya `telemetry`, `health`, `status`, `event`, `log`, `cmd/ack`, serta `config/reported` miliknya. Akun itu berlangganan hanya `cmd/request` dan `config/desired` miliknya. Backend memperoleh kebalikan izin tersebut dan hak baca `$SYS` bila digunakan. Kredensial dibuat per perangkat. TLS mengikuti TBD-07. TC-MQ-002 dan TC-MQ-008 memeriksa akses lintas perangkat, arah topik, dan koneksi anonim.

## 11. Pembatas pesan

Tentukan batas ukuran payload dan laju log per perangkat dari fixture kontrak dan uji beban. Gunakan interval kirim sesuai konfigurasi telemetri. Perlakukan telemetri reguler, replay event, dan pesan kendali sesuai prioritas antrean di arsitektur.

## 12. Kompatibilitas

Perubahan aditif boleh memperkenalkan bidang opsional. Perubahan pemaknaan, jenis, atau kewajiban bidang memerlukan versi skema baru. Jalankan uji kontrak terhadap perangkat, backend, dan simulator saat kontrak berubah.

## 13. Paket kontrak

### 13.1 Artefak kontrak

Sediakan JSON Schema per tipe pesan dan fixture yang dipakai bersama simulator serta uji backend setelah review v1.

### 13.2 Vektor minimum

- Payload telemetri di §5 diterima untuk akun/perangkat yang cocok. Uji `distance_mm: null` pada kualitas yang sesuai.
- Mutasi `schema: 2`, `quality: "unknown"`, jenis bidang salah, atau `device_id` yang berbeda dari topik ditolak. Bidang ekstra pada telemetri diabaikan.
- Pengulangan `seq` pada boot yang sama serta event dengan `event_id` sama menghasilkan penyimpanan tunggal. Uji replay event lama bersama telemetri baru.
- Uji LWT boot lama dan LWT koneksi lama dalam boot yang sama. Keduanya tidak menimpa status koneksi aktif.
- Uji ACK duplikat, perintah kedaluwarsa, perintah untuk sesi yang berbeda, serta konfigurasi versi lama.

Jalankan vektor ini melalui uji kontrak dan integrasi broker. [TC-MQ-001…008](TESTING-PLAN.md#71-mqtt-dan-kontrak-mq)
