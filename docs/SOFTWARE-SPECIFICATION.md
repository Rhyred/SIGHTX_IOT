# SOFTWARE-SPECIFICATION — SIGHTX IoT System

| Atribut | Nilai |
|---|---|
| Versi | 0.1.1-draft |
| Tanggal | 3 Desember 2026 |
| Status | Draft — menunggu review integrasi. Frontend simulasi tersedia dalam repositori. |
| Induk | [PRD-IOT](PRD-IOT.md) |
| Terkait | [SYSTEM-ARCHITECTURE](SYSTEM-ARCHITECTURE.md) · [HARDWARE-SPECIFICATION](HARDWARE-SPECIFICATION.md) · [MQTT-PROTOCOL](MQTT-PROTOCOL.md) · [DATABASE-DESIGN](DATABASE-DESIGN.md) · [API-SPECIFICATION](API-SPECIFICATION.md) · [UI-UX-SPECIFICATION](UI-UX-SPECIFICATION.md) · [TESTING-PLAN](TESTING-PLAN.md) |

> Versi frontend dikunci di [package-lock.json](../frontend/package-lock.json). Versi dependensi firmware dan backend dicatat pada konfigurasi atau lockfile masing-masing saat implementasi M1–M2.

---

## 1. Tujuan dan stack

### 1.1 Stack (DEC dan usulan)

| Lapisan | Teknologi | Status |
|---|---|---|
| Firmware | C/C++ untuk ESP32; Arduino-ESP32 + PlatformIO + FreeRTOS | Usulan (TBD-20) |
| Broker | Mosquitto | DEC-08 |
| Backend | Python + FastAPI, Pydantic v2, SQLAlchemy 2.x (async), Alembic, driver async PostgreSQL, klien MQTT async | FastAPI: DEC-09; sisanya usulan |
| Database | PostgreSQL | DEC-10 |
| Frontend | React + Vite + TypeScript | DEC-11 |
| Deploy | Docker Compose di Raspberry Pi OS 64-bit | Usulan (TBD-24) |

### 1.2 Prinsip implementasi

1. Kode keselamatan di firmware terpisah dari kode jaringan dan dapat diuji di host tanpa hardware.
2. Kontrak MQTT dan REST adalah sumber kebenaran; kode **mengikuti** kontrak, bukan sebaliknya.
3. Tidak ada ketergantungan runtime pada internet (NFR-OFF-001).
4. Setiap fitur memiliki test; setiap requirement memiliki jejak ke test (PRD §18).

---

## 2. Struktur repositori

### 2.1 Struktur saat ini

```text
├─ README.md                  # instalasi, build, dan navigasi proyek
├─ docs/                      # spesifikasi, panduan, dan aset hardware
└─ frontend/
   ├─ index.html
   ├─ package.json
   ├─ package-lock.json
   ├─ tsconfig.json
   └─ src/
      ├─ main.tsx
      ├─ app/                 # rute dan provider sesi
      ├─ components/          # penggaris jarak, grafik, badge, dan dialog
      ├─ features/            # overview, devices, alerts, logs, system, settings
      ├─ simulation/          # tipe, data awal, dan sampel simulasi
      └─ styles/              # fondasi, kerangka, dashboard, responsif
```

### 2.2 Rancangan struktur integrasi

Rencana direktori berikut mendukung implementasi firmware dan gateway serta penambahan klien integrasi ke frontend.

```
├─ firmware/
│  └─ esp32/
│     ├─ platformio.ini
│     ├─ include/             # config_defaults.h, pins.h, version.h
│     ├─ src/
│     │  ├─ main.cpp
│     │  ├─ core/             # logika murni (tanpa Arduino/ESP-IDF): alert_fsm, classifier,
│     │  │                    #   pattern_engine, config_validator, ring_buffer
│     │  ├─ drivers/          # vl53l1x_driver, touch_driver, actuator_driver
│     │  ├─ services/         # safety_task, net_task, config_store, command_handler,
│     │  │                    #   telemetry, time_sync, watchdog, logger
│     │  └─ platform/         # adaptor ESP32 (NVS, WiFi, MQTT, LEDC, I2C)
│     └─ test/
│        ├─ native/           # uji di host (Unity): core/*
│        └─ embedded/         # uji di perangkat (HIL ringan)
├─ backend/
│  ├─ pyproject.toml
│  ├─ app/
│  │  ├─ main.py              # lifespan: DB, MQTT, workers
│  │  ├─ api/                 # routers: auth, users, devices, telemetry, commands,
│  │  │                       #   configs, alerts, logs, system, ws
│  │  ├─ core/                # settings, security, errors, logging, deps
│  │  ├─ db/                  # models, session, repositories
│  │  ├─ mqtt/                # client, topics, handlers, schemas (pydantic)
│  │  ├─ services/            # ingest, connectivity, commands, configs,
│  │  │                       #   alert_engine, notifications, aggregator, metrics
│  │  ├─ realtime/            # ws_hub
│  │  ├─ workers/             # retention, partition_manager, offline_watchdog, metrics_collector
│  │  └─ cli.py               # create-admin, provision-device, rotate-device-secret
│  ├─ alembic/
│  ├─ schemas/                # JSON Schema payload MQTT (dipakai uji kontrak)
│  └─ tests/
├─ frontend/src/              # penambahan pada aplikasi yang tersedia
│  ├─ api/                    # klien REST dan tipe dari OpenAPI
│  ├─ realtime/               # klien WebSocket dan penyimpanan state
│  └─ test/                   # pengujian frontend
├─ deploy/
│  ├─ docker-compose.yml
│  ├─ mosquitto/              # mosquitto.conf, acl.template
│  ├─ nginx/                  # nginx.conf
│  ├─ postgres/               # init.sql (peran)
│  └─ host/                   # chrony.conf, nftables.conf, hotspot (opsi A)
├─ tools/
│  └─ simulator/              # simulator perangkat (MQTT)
├─ scripts/                   # backup.sh, restore.sh, provision_device.sh
└─ .github/ atau CI lokal     # lint, test, build
```

Validasi rancangan dan kontrak integrasi saat review M0. [Gerbang review](PRD-IOT.md#161-gerbang-review-sebelum-integrasi-dashboard)

---

## 3. Firmware ESP32

### 3.1 Arsitektur tugas

| Tugas | Inti (bila dual-core) | Prioritas | Periode | Tanggung jawab |
|---|---|---|---|---|
| `safety_task` | Inti aplikasi | Tertinggi aplikasi | Mengikuti `inter_measurement_ms` (default 100 ms) | Baca sensor, klasifikasi, FSM `alert_level`, perintah ke `actuator`, deteksi fault, feed watchdog |
| `actuator_task` | Inti aplikasi | Tinggi | 10 ms | Menjalankan pola on/off + PWM; sumber pola: FSM, perintah uji, boot |
| `touch_task` | Inti aplikasi | Sedang | 10 ms | Debounce, gestur, kirim ke antrean |
| `net_task` | Inti WiFi | Sedang | Event-driven | WiFi, MQTT, publish, terima perintah/konfigurasi, buffer |
| `housekeeping_task` | Sembarang | Rendah | 1 s | Health, SNTP, statistik memori, log |

Aturan keras:
1. `safety_task` dan `actuator_task` **tidak** memanggil API WiFi/MQTT/DNS/NVS-tulis-lama. Penyimpanan konfigurasi ke NVS dilakukan oleh `housekeeping_task`/`config_store` di luar jalur kritis.
2. Komunikasi antar-tugas lewat antrean berbatas dengan operasi **non-blocking** (timeout 0) dari sisi `safety_task`.
3. Bila antrean ke `net_task` penuh: telemetri dibuang, event dipertahankan (buang terlama bila perlu) (SYSTEM-ARCHITECTURE §9.3).
4. Tidak ada alokasi heap dinamis di jalur `safety_task` setelah inisialisasi.
5. Varian inti tunggal (TBD-01): prioritas dan *time slicing* harus dianalisis ulang; uji TGT-01 ulang.

### 3.2 Pipeline pengukuran dan klasifikasi

```mermaid
flowchart LR
    R["Baca VL53L1X<br/>(driver)"] --> Q["Petakan status → quality<br/>(tabel library)"]
    Q --> E{"quality"}
    E -->|"error"| F["Hitung durasi error<br/>≥ fault_timeout_ms → sensor_fault"]
    E -->|"no_target"| C0["Zona = clear<br/>(hitung dalam statistik)"]
    E -->|"unreliable"| H["Boleh naik, tidak boleh turun<br/>selama unreliable_hold_ms"]
    E -->|"valid"| Z["Zona dari distance_mm<br/>+ offset"]
    C0 --> FSM["FSM alert_level<br/>histeresis + debounce"]
    H --> FSM
    Z --> FSM
    F --> FSM
    FSM --> A["Perintah pola ke actuator_task"]
    FSM --> N["Event ke net_task (non-blocking)"]
```

Ketentuan:
- `distance_mm` dikoreksi `offset_mm` lalu dibatasi `min_valid_mm`…`max_valid_mm`; di luar batas dianggap `unreliable` (bila ada angka) atau `no_target`.
- Eskalasi: butuh `escalate_samples` bacaan berturut-turut pada zona yang lebih dalam. Penurunan butuh `deescalate_samples` bacaan berturut-turut dengan jarak > ambang + `hysteresis_mm` (atau `no_target`).
- Lompatan langsung ke zona lebih dalam diperbolehkan (SYSTEM-ARCHITECTURE §7.1).
- Pemetaan status mentah library → `quality` ditulis sebagai tabel konstan dan diuji (TC-FW-003). Kebijakan `no_target`/`unreliable` adalah TBD-13.

### 3.3 `sensor_fault` dan pemulihan

| Kondisi | Aksi |
|---|---|
| Init gagal saat boot | `sensor_fault` segera + event `sensor_fault(init_failed)` + pola `fault`; coba init ulang berkala (backoff 1 s → 30 s) |
| `error` berturut-turut ≥ `fault_timeout_ms` | `sensor_fault(no_valid_readings / i2c_timeout)` |
| Dalam `sensor_fault` | Pola `fault` tetap aktif; percobaan pemulihan: toggle `XSHUT`, re-init, bila gagal hentikan bus I2C lalu *bus-clear* (9 pulsa SCL) |
| Pulih | Setelah N bacaan `valid` berturut-turut (N=3, usulan) → `clear` + event `sensor_recovered` |

### 3.4 Mesin pola umpan balik

- Preset pola (MQTT-PROTOCOL §8.4) diimplementasikan sebagai tabel (`on_ms`, `off_ms`, `repeat`).
- Prioritas sumber: `sensor_fault` > `danger` > `warning` > `caution` > pola status/uji/identify > boot. Pola uji tidak pernah menimpa level jarak (perintah ditolak saat level ≠ `clear`).
- Getar: PWM LEDC dengan *soft-start*; buzzer: PWM LEDC (pasif) atau digital (aktif).
- Mute menahan kanal buzzer saja. **Usulan (TBD-12, perlu konfirmasi):** pola `fault` tetap membunyikan buzzer walau mute aktif, karena kegagalan sensor adalah kondisi keselamatan.

### 3.5 Config manager

| Aspek | Implementasi |
|---|---|
| Default | `config_defaults.h` (nilai PRD §15.4) dikompilasi ke firmware |
| NVS | Dua slot (A/B) + penanda aktif; tulis slot non-aktif → validasi ulang dibaca → alihkan penanda; slot lama = last-known-good |
| Validasi | `config_validator` (modul `core/`, tanpa dependensi platform) menegakkan §8.3 MQTT-PROTOCOL; digunakan oleh uji native |
| Penerapan | Konfigurasi diterapkan atomik ke `safety_task` pada batas siklus pengukuran; perubahan `distance_mode`/`timing_budget` memicu re-init sensor terkontrol |
| Gagal | NVS rusak/kosong → default + `config_version=0`; slot A/B rusak → coba LKG |
| Versi | Terapkan hanya bila `config_version > active_version` |

### 3.6 Penanganan perintah

- Validasi: tipe, batas, `cmd_id` (cache 16 terakhir), TTL (bila `time_synced`), `alert_level == clear` untuk perintah aktuator, tidak ada perintah aktuator lain berjalan.
- Respons `cmd/ack` sesuai MQTT-PROTOCOL §7.
- `reboot`: kirim `completed`, publish status `offline(reboot)`, tunggu ±500 ms, `esp_restart()`.

### 3.7 Jaringan, waktu, buffer

| Modul | Perilaku |
|---|---|
| WiFi | Non-blocking, backoff 1→30 s + jitter; kanal tetap di AP; `time_synced` menunggu SNTP |
| MQTT | Klien 3.1.1, clean session, keepalive 15 s, LWT; publish dari antrean; QoS sesuai MQTT-PROTOCOL §3 |
| SNTP | Server = `ntp_server` (IP gateway); `time_synced=true` setelah sinkron berhasil |
| Ring buffer event | 100 event (usulan), buang tertua saat penuh; kirim ulang dengan laju ≤ 10 pesan/detik |
| Provisioning | Serial CLI (TBD-08): perintah `set wifi`, `set mqtt`, `set id`, `show`, `factory-reset` (menghapus kredensial dan konfigurasi) |

### 3.8 Watchdog dan keandalan

- Task WDT (usulan 5 s) pada `safety_task` dan `actuator_task`; kegagalan → reboot, `reset_reason=task_wdt`, event `boot`.
- Brownout detector aktif; `reset_reason=brownout` dilaporkan.
- Statistik `heap_min_free_bytes` dikirim di health; ambang peringatan internal di log perangkat.
- Boot: muat konfigurasi → self-test sensor → `safety_task` aktif → pola `boot` → baru mulai WiFi (FR-SAF-002, TGT-02).

### 3.9 Build, versi, dan uji

| Topik | Aturan |
|---|---|
| Versi firmware | Semantic Versioning (`fw_version`), tertanam saat build; dilaporkan di `status` dan `health` |
| Uji native | PlatformIO `native` + Unity untuk `core/` (FSM, klasifikasi, pola, validator, ring buffer) — TC-FW-* |
| Uji perangkat | Uji embedded ringan + HIL manual — TC-HW-* |
| Analisis statis | `cppcheck`/`clang-tidy` (usulan) |
| Rilis | Binary `.bin` + changelog; flash via USB (OTA: TBD-15) |

---

## 4. Backend FastAPI

### 4.1 Proses dan lifespan

Satu proses uvicorn (ADR-06). Saat start (`lifespan`): muat pengaturan → koneksi DB → jalankan migrasi cek versi (gagal bila skema tidak cocok) → pastikan partisi → mulai klien MQTT → mulai worker → siap melayani. Saat stop: flush antrean ingest, upsert agregat, publish LWT backend (graceful), tutup koneksi.

### 4.2 Modul

| Modul | Tanggung jawab |
|---|---|
| `mqtt.client` | Koneksi persisten (clean session = false), reconnect backoff, langganan (MQTT-PROTOCOL §3), LWT backend, publish perintah/konfigurasi |
| `mqtt.handlers` | Parse + validasi (Pydantic) per topik; pesan invalid dibuang dan dicatat dibatasi laju |
| `services.ingest` | Dedup, normalisasi waktu (DATABASE-DESIGN §5.3), pembaruan `latest` di memori, throttle simpan, antrean berbatas, batch insert, dorong ke WS |
| `services.aggregator` | Akumulasi 1-menit di memori + upsert aditif |
| `services.connectivity` | State machine konektivitas (SYSTEM-ARCHITECTURE §7.2), LWT basi (`boot_id`), riwayat status |
| `services.commands` | Validasi, cek online (409), simpan, publish, lacak ack/ttl/timeout, audit |
| `services.configs` | Validasi skema + batas, alokasi versi, publish `desired`, pemrosesan `reported`, rollback |
| `services.alert_engine` | Evaluasi aturan (event-driven + periodik), dedup/cooldown/auto-resolve, buat notifikasi |
| `services.notifications` | Penyaringan per pengguna, dorong WS |
| `services.metrics` | Metrik host (CPU, mem, disk, suhu), `$SYS`, DB ping, status NTP |
| `realtime.ws_hub` | Koneksi, langganan, throttle 10 pesan/detik/perangkat, backpressure (buang telemetri lama klien lambat) |
| `workers.retention` / `partition_manager` | DATABASE-DESIGN §8 |
| `workers.offline_watchdog` | Tandai offline bila tak ada pesan > `offline_timeout_s` |
| `cli` | `create-admin`, `provision-device` (daftar + hasilkan sandi MQTT + perbarui `passwd`/ACL + reload broker), `rotate-device-secret` |

### 4.3 Pipeline ingest

```mermaid
flowchart LR
    M["Pesan MQTT"] --> V{"Valid?<br/>(schema, topik,<br/>perangkat terdaftar)"}
    V -->|"tidak"| L["Log dibatasi laju, buang"]
    V -->|"ya"| D{"Duplikat / seq lama?"}
    D -->|"ya"| X["Buang"]
    D -->|"tidak"| T["Normalisasi waktu"]
    T --> LAT["Perbarui cache latest + last_seen"]
    T --> AGG["Akumulasi agregat 1 menit"]
    T --> WS["Dorong ke ws_hub"]
    T --> TH{"Lolos throttle simpan<br/>atau dekat transisi?"}
    TH -->|"ya"| Q["Antrean batch<br/>(berbatas)"]
    Q --> DB[("PostgreSQL")]
    T --> AL["Alert engine"]
```

Antrean ingest berbatas (usulan 10.000 item). Bila penuh: buang telemetri terlama, **pertahankan event/ack/status**, tambahkan `GW_INGEST_BACKLOG`. Bila DB gagal: ulangi dengan backoff; bila melewati ambang, buang telemetri dan teruskan event ke antrean prioritas; log ke berkas.

### 4.4 Keandalan backend

| Kegagalan | Perilaku |
|---|---|
| Broker putus | Reconnect backoff; `/health/ready` gagal; `GW_BROKER_DISCONNECTED` |
| DB putus | Pool retry; antrean berbatas; API membaca `503` dengan `error.code=db_unavailable`; WebSocket tetap meneruskan data langsung |
| Exception di handler | Tertangkap per pesan; satu pesan buruk tidak menghentikan konsumen |
| Restart | Sesi MQTT persisten menerima event QoS 1 yang tertahan; cache `latest` dibangun ulang dari pesan baru |

### 4.5 Keamanan implementasi

- Hash sandi argon2id; JWT HS256/EdDSA dengan kunci dari rahasia lingkungan; access 15 menit, refresh 7 hari berotasi dengan deteksi pemakaian ulang.
- Rate-limit: login (per IP dan per username), perintah (per perangkat, mis. maks 5 per 10 detik), ekspor.
- CORS: hanya origin sendiri (Nginx proxy, satu origin).
- Validasi ketat Pydantic (`extra=forbid` untuk input API; `extra=ignore` untuk payload MQTT).
- SQL hanya lewat ORM/parameter; tidak ada interpolasi string.
- Log tidak boleh memuat sandi, token, atau kredensial MQTT.

### 4.6 Kontrak

OpenAPI dihasilkan otomatis dan disimpan sebagai artefak (`openapi.json`) pada CI; tipe frontend dihasilkan darinya (NFR-MNT-002). JSON Schema payload MQTT di `backend/schemas/` adalah satu-satunya definisi mesin-terbaca untuk uji kontrak (TC-MQ-001).

---

## 5. Frontend React + Vite + TypeScript

### 5.1 Implementasi saat ini dan usulan (TBD-21)

| Aspek | Frontend saat ini | Usulan integrasi |
|---|---|---|
| Routing | React Router | Tambahkan alur autentikasi dan sesi API. |
| Data server | Data simulasi di browser | TanStack Query untuk REST, cache, dan resync. |
| State real-time | React Context, timer, dan penyimpanan lokal | Store ringan, misalnya Zustand, yang diisi klien WebSocket. |
| Tipe data | Model TypeScript di `src/simulation/model.ts` | Tipe dari `openapi.json` melalui `openapi-typescript`, validasi WebSocket dengan Zod. |
| Styling | CSS variables dan stylesheet lokal | Evaluasi CSS Modules sesuai kebutuhan komponen. |
| Grafik | SVG dan CSS | Evaluasi uPlot untuk deret waktu yang lebih padat. |
| Ikon dan font | Lucide dan Atkinson Hyperlegible dari aset build | Pertahankan aset lokal dan verifikasi lisensi paket. |
| Build dan tes | Build Vite dengan pemeriksaan TypeScript `strict` | Vitest + Testing Library, Playwright, axe, serta ESLint + Prettier. |

Rute dan state simulasi dapat ditelusuri dari [App.tsx](../frontend/src/app/App.tsx) dan [DashboardProvider.tsx](../frontend/src/app/DashboardProvider.tsx).

### 5.2 Aturan frontend

1. **Tanpa permintaan jaringan eksternal** (font, ikon, analitik, CDN). Diuji di TC-FE-011.
2. Semua string UI berbahasa Indonesia, terpusat di satu modul teks (memudahkan perubahan konsistensi; ASM-10).
3. Data real-time tidak ditulis ke state React per pesan; pembaruan di-*batch* per `requestAnimationFrame`/100 ms agar UI halus pada 5 perangkat.
4. Setiap komponen yang menampilkan nilai sensor menerima `freshness` dan `connectivity`, dan menampilkan nilai basi dengan penanda waktu (FR-RT-003). Tidak ada komponen yang menampilkan "aman" tanpa data segar.
5. Aksi berisiko (reboot, rollback, nonaktifkan perangkat) memakai dialog konfirmasi dua langkah.
6. Aksesibilitas dibangun sejak awal (UI-UX-SPEC §9).
7. Bundel awal ≤ 500 KB gzip (TGT-07); pemuatan malas per halaman.

### 5.3 Klien WebSocket

Rancangan berikut ditujukan untuk integrasi gateway pada M3.

- Mengambil tiket (`POST /ws/ticket`), menyambung ke `/api/v1/ws?ticket=…`.
- Heartbeat `ping`/`pong` tiap 20 s; reconnect backoff 1→15 s + jitter; setelah tersambung ulang: **resync** (muat ulang state perangkat, alert aktif, perintah berjalan) lalu lanjut streaming (FR-RT-005).
- Indikator koneksi WS selalu terlihat (ConnectionBanner).

---

## 6. Simulator dan perkakas

### 6.1 Simulator perangkat (FR-SYS-004)

Simulator browser sudah tersedia untuk meninjau alur UI. Rancangan di bawah adalah simulator perangkat yang menerbitkan pesan MQTT untuk uji gateway M2–M3. [Panduan simulasi browser](DASHBOARD-SIMULATION.md)

| Kemampuan | Keterangan |
|---|---|
| Meniru satu atau banyak perangkat | Argumen `--devices N --prefix sightx-sim` |
| Skenario | `approach` (jarak mendekat/menjauh), `no_target`, `unreliable`, `sensor_fault`, `reboot`, `wifi_drop`, `flapping` |
| Perilaku protokol | LWT, `boot_id`, `seq`, buffer event offline, `desired/reported`, ack perintah dengan `busy_alert_active` |
| Pengaturan laju | Hingga 5 perangkat @5 Hz (TC-NF-002) |
| Label | Semua `fw_version` simulator berawalan `sim-` agar **tidak tertukar** dengan perangkat nyata; dashboard menandai perangkat simulasi |

> Hasil pengujian dengan simulator **bukan** bukti kinerja atau keselamatan hardware (PRD §16).

### 6.2 Perkakas lain

| Perkakas | Fungsi |
|---|---|
| `scripts/provision_device.sh` / `cli provision-device` | Daftarkan perangkat, hasilkan sandi, perbarui `passwd`/ACL, reload Mosquitto |
| `scripts/backup.sh`, `scripts/restore.sh` | Backup/restore DB |
| `tools/contract-check` | Validasi contoh payload terhadap JSON Schema |

---

## 7. Deployment dan konfigurasi

| Artefak | Isi |
|---|---|
| `deploy/docker-compose.yml` | Layanan `mosquitto`, `postgres`, `backend`, `web`; volume persisten; `restart: unless-stopped`; healthcheck; jaringan internal; hanya port yang diperlukan dipublikasikan |
| `deploy/mosquitto/` | `mosquitto.conf`, `acl` (MQTT-PROTOCOL §10), `passwd` (digenerate, **tidak** di-commit) |
| `deploy/nginx/nginx.conf` | Statis React (dengan fallback SPA), proxy `/api/`, upgrade WebSocket, header keamanan, kompresi; TLS sesuai TBD-11 |
| `deploy/host/` | `chrony.conf` (server NTP lokal), aturan firewall, konfigurasi hotspot (opsi A) |
| `.env` (tidak di-commit) | Rahasia dan parameter lingkungan |

### 7.1 Variabel lingkungan backend (usulan)

| Variabel | Contoh/Bawaan | Catatan |
|---|---|---|
| `SIGHTX_DB_URL` | `postgresql+asyncpg://sightx_app:***@postgres:5432/sightx` | Rahasia |
| `SIGHTX_MQTT_HOST` / `PORT` | `mosquitto` / `1883` | |
| `SIGHTX_MQTT_USER` / `PASSWORD` | `backend` / *** | Rahasia |
| `SIGHTX_JWT_SECRET` | *acak ≥ 32 byte* | Rahasia |
| `SIGHTX_LOG_LEVEL` | `INFO` | |
| `SIGHTX_ENV` | `dev` \| `bench` \| `field` | |
| `SIGHTX_INGEST_QUEUE_MAX` | `10000` | |
| `SIGHTX_METRICS_HOST_PROC` | `/host/proc` | Mount host (bila Docker) |

Pengaturan yang dapat diubah saat runtime berada di `system_settings` (DATABASE-DESIGN §9.3), bukan variabel lingkungan.

---

## 8. Standar pengembangan

| Topik | Aturan |
|---|---|
| Git | Cabang fitur → PR → review → merge; commit konvensional |
| CI | Lint + tes unit + tes kontrak + build di setiap PR (NFR-MNT-003) |
| Versi | SemVer per komponen; `schema` MQTT dan API (`/v1`) berversi sendiri |
| Dokumentasi | PR yang mengubah kontrak/skema wajib memperbarui dokumen terkait |
| Review | Perubahan pada `core/` firmware (logika keselamatan) wajib minimal satu reviewer lain |
| Dependensi | Dikunci lewat lockfile; audit kerentanan berkala (TC-NF-004); pasang dari mirror/cache lokal bila bench tanpa internet |
| Rahasia | Tidak ada di repository; pemindaian rahasia di CI |
| Bahasa | Kode dan komentar teknis: Inggris atau Indonesia secara konsisten per modul (putuskan di M0); UI dan dokumen: Indonesia |

---

## 9. Keterlacakan ke requirement

| Komponen | Requirement utama |
|---|---|
| Firmware §3 | FR-MON-*, FR-SAF-*, FR-CFG-005…007, FR-CTL-009…012, FR-CON-003 |
| Backend §4 | FR-DEV-*, FR-RT-001…002, FR-CTL-*, FR-CFG-*, FR-ALR-*, FR-HIS-*, FR-LOG-*, FR-CON-*, FR-AUTH-*, FR-SYS-* |
| Frontend §5 | FR-MON-007, FR-RT-003…005, FR-CFG-009, FR-HIS-004…005, FR-ALR-004, FR-SAF-008, NFR-USA-*, NFR-OFF-001 |
| Simulator §6 | FR-SYS-004 |
