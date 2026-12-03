# SYSTEM-ARCHITECTURE — SIGHTX IoT System

Status **Draft M0 untuk review**. Desain mengikuti keputusan stack dan ruang lingkup [PRD-IOT](PRD-IOT.md). Topologi dan rancangan sesi di bawah merupakan usulan.

## 1. Komponen dan batas jaringan

```mermaid
flowchart LR
    subgraph Dev[ESP32]
        Inputs[VL53L1X dan TTP223] --> Local[Logika peringatan lokal]
        Local --> Output[Motor getar dan buzzer]
        Local -->|Antrean berbatas| Net[WiFi dan MQTT]
        Net -->|Permintaan tervalidasi| Local
    end
    subgraph Pi[Raspberry Pi 5]
        MQTT[Mosquitto] <--> Backend[FastAPI]
        Backend <--> DB[(PostgreSQL)]
        Web[Nginx dan aset React] <-->|REST dan WebSocket| Backend
        Clock[Jam lokal]
    end
    Net <-->|MQTT di LAN| MQTT
    Clock -->|SNTP| Net
    Browser[Browser operator] <-->|Satu origin di LAN| Web
```

Perangkat mengirim telemetri, health, dan event ke gateway. Gateway menyimpan data sesuai retensi dan menyiarkan pembaruan ke browser. PostgreSQL dan port proses backend berada di jaringan internal gateway. Nginx, TLS, AP/router, dan mekanisme deployment mengikuti keputusan TBD-02, TBD-07, TBD-11, dan TBD-24.

## 2. Firmware lokal

Saat boot, firmware memuat konfigurasi valid atau nilai bawaan, menginisialisasi sensor, dan memulai logika peringatan sebelum jaringan. Pisahkan kode sensor, klasifikasi, dan aktuator dari koneksi dan tulis persistensi. HIL mengukur waktu boot serta respons terhadap perubahan jarak dengan dan tanpa jaringan.

## 3. Akuisisi di gateway

Backend memvalidasi identitas dan isi setiap pesan, mendeduplikasi data, serta menormalisasi waktu. Sampel valid untuk stream memperbarui cache dan WebSocket. Jalur penyimpanan membatasi sampel raw, menghitung agregat, dan memproses event prioritas. [Spesifikasi ingest](SOFTWARE-SPECIFICATION.md#43-pipeline-ingest)

## 4. Pemantauan operator

Browser mengambil snapshot dan histori melalui REST. WebSocket mengirim pembaruan sensor, konektivitas, config, command, dan alert. Pemberitahuan keselamatan selalu tampil bersama indikator kehilangan koneksi atau data basi. [Keadaan dan pesan UI](UI-UX-SPECIFICATION.md#8-state-pemberitahuan-keselamatan-dan-pesan)

## 5. Perubahan konfigurasi

Gateway memvalidasi dan menyimpan versi konfigurasi, lalu menerbitkan `config/desired`. Firmware memvalidasi batas perangkat, menyimpan konfigurasi valid, dan melaporkan versi aktif lewat `config/reported`. Rollback menerbitkan versi baru dengan isi versi lama. [Kontrak konfigurasi](MQTT-PROTOCOL.md#8-konfigurasi)

## 6. Akses dan identitas

Gunakan akun perangkat terpisah dengan ACL per topik. Operator dan admin dapat mengajukan perintah, sedangkan viewer menggunakan pemantauan. Perubahan yang memerlukan otorisasi dicatat dalam audit. [Matriks peran API](API-SPECIFICATION.md#33-matriks-peran)

## 7. Mesin status

### 7.1 Level jarak

Untuk sampel `valid`, koreksi jarak dan nilai terhadap tiga ambang. Usulan batas inklusif `distance_mm ≤ danger_mm` menghasilkan kandidat `danger`, kemudian `≤ warning_mm` untuk `warning` dan `≤ caution_mm` untuk `caution`. Sampel di atas ketiganya memberi kandidat `clear`. Perpindahan boleh melompati zona setelah memenuhi jumlah sampel berturut-turut. Penurunan memerlukan jarak lebih besar dari ambang level aktif ditambah histeresis dan jumlah sampel yang ditentukan. Deteksi `sensor_fault` berjalan di perangkat dan mengambil prioritas aktuator.

Penurunan berdasarkan `no_target`, batas tahan `unreliable`, dan penentuan level ketika sensor pulih memerlukan keputusan TBD-13. Kandidat kebijakan untuk review adalah menahan level terakhir saat kualitas ambigu, menampilkan kualitas secara eksplisit, dan menghitung ulang zona dari bacaan valid saat pulih. Uji skenario pembacaan ambigu berkepanjangan dan objek dekat pada pemulihan sebelum menetapkan kebijakan. [PRD §15](PRD-IOT.md#15-kamus-data-inti-dan-nilai-bawaan-bersama) · [TC-FW-003/004](TESTING-PLAN.md#5-uji-firmware-fw--unit-di-host)

### 7.2 Konektivitas perangkat

```mermaid
stateDiagram-v2
    [*] --> unknown
    unknown --> online: Bukti sesi aktif
    online --> offline: LWT sesi aktif atau timeout
    offline --> online: Bukti sesi aktif kembali
```

Backend memisahkan `connectivity`, umur telemetri, status sinkronisasi konfigurasi, dan kualitas bacaan. Pesan buffered atau retained lama dapat dipakai sebagai konteks, dengan umur asli. Terapkan transisi `online` dan pembaruan `last_seen_at` hanya dari bukti aktivitas sesi aktif yang segar. Simpan transisi dengan alasan. Abaikan LWT dengan `boot_id` atau identitas koneksi yang lebih lama dari sesi aktif. Saat pengamatan broker putus, tandai pemantauan gateway terdegradasi dan blokir perintah sampai sesi aktif dikonfirmasi kembali. [Sesi MQTT](MQTT-PROTOCOL.md#4-sesi-dan-pengiriman-ulang)

### 7.3 Perintah

`pending → sent → accepted → completed`. ACK `rejected`, `failed`, atau `expired` mengakhiri perintah sesuai tahapnya. `timeout` berasal dari pengawas backend ketika tenggat terlewati. ACK duplikat tidak mengulang transisi. ACK terlambat dicatat bersama `cmd_id` untuk diagnosis dan tidak mengaktifkan kembali perintah yang sudah terminal. HTTP `202` menandakan pengiriman ke broker dan hasil perangkat dilaporkan terpisah. [Kontrak REST](API-SPECIFICATION.md#7-perintah)

## 8. Koneksi, observabilitas, dan waktu

- ESP32 membuat ulang koneksi WiFi dan MQTT dengan backoff dan jitter. Nilai usulan keepalive 15 detik dan fallback offline 45 detik mengikuti PRD §15.4. Verifikasi waktu aktual melalui TC-NF-008.
- Pi menyediakan waktu lokal dan melaporkan kualitas sinkronisasi. Waktu perangkat dipercaya hanya saat statusnya sinkron dan timestamp lolos pemeriksaan kewajaran. Catat waktu penerimaan beserta sumber waktu. Jalankan pengawas durasi dengan jam monotonik agar perubahan jam dinding tidak memicu timeout palsu. [Normalisasi waktu](DATABASE-DESIGN.md#53-normalisasi-waktu)
- Dashboard melakukan resync REST setelah koneksi WebSocket kembali. Informasi terakhir tetap ditampilkan dengan umur dan status yang sesuai. Aset web disajikan dari gateway untuk operasi tanpa WAN. [Kontrak real-time](API-SPECIFICATION.md#12-real-time-websocket) · [Keadaan data](UI-UX-SPECIFICATION.md#82-keadaan-data)

## 9. Kegagalan dan pemulihan

### 9.1 Dampak layanan

| Gangguan | Perilaku yang direncanakan |
|---|---|
| AP, broker, atau Pi mati | Peringatan lokal terus bekerja. Catat event di buffer perangkat dan coba sambung ulang tanpa memblokir siklus pengukuran. |
| Backend mati saat broker berjalan | Sesi MQTT persisten yang sudah berlangganan menahan event QoS 1 dalam batas broker. Setelah backend kembali, deduplikasi pesan dan bangun ulang tampilan langsung dari bukti sesi aktif. |
| PostgreSQL putus saat proses hidup | Liveness tetap `200`, readiness `503`, API yang memerlukan DB mengembalikan `db_unavailable`. Pemantauan langsung dapat berlanjut bagi sesi yang dapat dilayani dan penulisan pulih dengan backoff. |
| PostgreSQL tidak tersedia saat cold start | Usulan untuk review adalah proses tetap melayani liveness dan readiness terdegradasi, dengan retry DB. Ketidakcocokan migrasi diperlakukan sebagai kesalahan deployment yang perlu ditangani terpisah. Selaraskan dengan SOFTWARE-SPECIFICATION §4.1 sebelum implementasi. |
| Pembacaan sensor gagal | Perangkat mendeteksi kegagalan, mengaktifkan pola fault dan mencoba pemulihan terkontrol. Uji dengan jaringan mati. |

### 9.2 Setelah pemulihan

Konfirmasi sesi aktif, sinkronkan konfigurasi desired/reported, dan sambungkan ulang WebSocket dengan resync. Perintah dari sesi lama ditutup dengan hasil yang tercatat. Event yang dapat dipulihkan masuk ke riwayat dengan penanda replay.

### 9.3 Antrean dan tekanan balik

Jalur pengukuran dan aktuator memakai antrean non-blocking. Prioritaskan event, status, dan ACK atas telemetri berfrekuensi tinggi. Hitung kehilangan akibat buffer penuh dan laporkan saat koneksi memungkinkan. Backend memakai antrean berbatas untuk DB dengan prioritas serupa. Klien WebSocket yang tertinggal menerima indikasi `resync_required` sesuai kontrak API. Verifikasi batas buffer dan pemulihan dengan TC-MQ-007 dan TC-OFF-001…010.

## 10. Deployment lokal

Usulan awal menempatkan broker, backend, DB dan server web di Pi dengan volume persisten serta kebijakan restart. Gunakan LAN terisolasi dan server waktu lokal. Validasi pemulihan gateway setelah reboot dan jalankan uji tanpa akses WAN. [Spesifikasi deployment](SOFTWARE-SPECIFICATION.md#7-deployment-dan-konfigurasi)

## 11. Verifikasi integrasi

Pada M2, simulator menguji kontrak topik, ACL, data tersimpan, dan dampak putus layanan pada health. Pada M3, simulator juga menjadi sumber data untuk dashboard. Bukti bahwa perangkat memberi peringatan saat gateway mati dikumpulkan di BENCH menggunakan TC-OFF-010. [Rencana uji](TESTING-PLAN.md)

## 12. Catatan keputusan desain usulan

| ID | Usulan |
|---|---|
| ADR-04 | Perintah hanya untuk sesi aktif, tanpa retain atau pengiriman ulang aplikasi setelah putus. Perangkat memeriksa identitas sesi, TTL, dan kondisi lokal. |
| ADR-06 | Mulai M2 dengan satu proses FastAPI dan satu konsumen MQTT agar kepemilikan cache serta worker jelas. |
| ADR-09 | Gunakan jam lokal gateway dan `ts_source` untuk menelusuri kualitas waktu data perangkat. |
| ADR-12 | Prioritas dan eksekusi peringatan berada di ESP32. Gateway berperan dalam observasi, administrasi, dan pengiriman konfigurasi tervalidasi. |
