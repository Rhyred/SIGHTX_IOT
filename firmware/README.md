# Firmware SIGHTX: ESP-NOW + MQTT

```
[C3 unit]  --ESP-NOW-->  [S3 jembatan]  --Wi-Fi / MQTT-->  [Mosquitto]
 VL53L1X, TTP223,       <--ESP-NOW--     PubSubClient       sightx/v1/devices/sightx-01/...
 motor, buzzer, GPS
```

Status: **draft awal, belum pernah dikompilasi atau diuji di perangkat.** Dibuat berdasarkan
`docs/MQTT-PROTOCOL.md`, `docs/API-SPECIFICATION.md` §7, Modul 5 (ESP-NOW), dan Modul Watchdog.

| Folder | Isi |
|---|---|
| `common/sightx_protocol.h` | Struct paket ESP-NOW (sumber kebenaran) |
| `c3_unit/` | Unit di kacamata. Peringatan jarak berjalan lokal |
| `s3_bridge/` | Jembatan ESP-NOW ke MQTT, juga meneruskan perintah dari dashboard |
| `sync-protocol.ps1` | Menyalin header ke kedua sketch setelah diubah |

## Persiapan Arduino IDE

Core ESP32 yang terpasang: 3.3.8.

Library Manager: **PubSubClient**, **ArduinoJson** (v7), **VL53L1X** (Pololu), **TinyGPSPlus**.

| | C3 unit | S3 jembatan |
|---|---|---|
| Board | ESP32C3 Dev Module | ESP32S3 Dev Module |
| USB CDC On Boot | Enabled | Enabled |
| Baud Serial Monitor | 115200 | 115200 |

## Langkah

1. **S3.** Salin `s3_bridge/config.example.h` menjadi `config.h`, isi Wi-Fi dan MQTT (host, port, user, password dari pemilik server). `config.h` tidak ikut git. Upload `s3_bridge.ino`.
2. Serial Monitor S3 menampilkan IP, channel Wi-Fi, dan `[mqtt] tersambung`.
3. **C3.** Cek pin di bagian atas `c3_unit.ino` sesuai rangkaian, lalu upload. Tanpa sensor pun C3 tetap jalan (masuk status sensor fault).
4. C3 mencari channel S3 otomatis (scan 1 sampai 13). Muncul `[link] terhubung` di C3 dan `[link] unit ... terhubung` di S3.
5. Cek di MQTT: subscribe `sightx/v1/devices/sightx-01/#`. Harus muncul `status` (retain), `telemetry` tiap 200 ms, `health` tiap 30 detik, `event`.
6. Perintah uji: publish ke `sightx/v1/devices/sightx-01/cmd/request`

```json
{"device_id":"sightx-01","cmd_id":"uji-1","type":"vibration_test","params":{"duration_ms":1000,"intensity_pct":60}}
```

Balasan `cmd/ack` berurutan `accepted` lalu `completed`. Perintah ditolak (`busy_alert_active`) bila ada peringatan jarak.

## Pin C3 (usulan, perlu dicek di rangkaian)

| Fungsi | GPIO | Catatan |
|---|---|---|
| VL53L1X SDA / SCL | 6 / 7 | Modul biasanya sudah punya pull-up |
| TTP223 OUT | 1 | Aktif HIGH |
| Motor getar | 4 | Basis TIP41C lewat resistor (1 kΩ), dioda flyback di motor |
| Buzzer | 10 | Buzzer aktif. Pakai driver bila arus besar |
| GPS RX | 3 | Disambung ke TX modul GPS. Baud 9600 |

GPIO 18 dan 19 di C3 dipakai USB, jadi pin modul praktikum tidak bisa dipakai apa adanya.

## Perilaku yang perlu diketahui

- **Channel.** ESP-NOW harus satu channel dengan Wi-Fi S3. C3 menemukannya lewat `HELLO` broadcast. Bila router pindah channel, link putus 15 detik lalu C3 mencari ulang.
- **Mute** hanya mematikan buzzer. Getaran bahaya tetap berjalan (PRD).
- **Baterai: belum ada sensornya.** `battery_pct` dilaporkan `null`, bukan angka palsu. Perlu pembagi tegangan ke ADC (GPIO0) atau pin CHRG TP4056.
- **Watchdog** 5 detik pada `loop()`. `reset_reason` ikut dikirim di `health`.

## Batasan yang diketahui (belum sesuai kontrak penuh)

- PubSubClient hanya publish QoS 0. Kontrak meminta QoS 1 untuk `status`, `health`, `event`, `cmd/ack`. Rencana: pindah ke esp-mqtt.
- `boot_id` dan `connection_id` berformat hex 8 digit, bukan UUID.
- `ts_ms` selalu `null` (belum ada sinkron waktu). `expires_at_ms` pada perintah belum diperiksa.
- `config/desired` dan `config/reported` belum ada. Ambang pakai nilai bawaan dashboard.
- Pemetaan `range_status` VL53L1X ke `quality` masih sementara (TC-HW-009).
- ACL, TLS, dan kredensial per perangkat bergantung pada konfigurasi broker.
