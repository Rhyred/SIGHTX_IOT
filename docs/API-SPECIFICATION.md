# API-SPECIFICATION — SIGHTX IoT System

| Atribut | Nilai |
|---|---|
| Versi API | `v1` (basis `/api/v1`) |
| Versi dokumen | 0.1.0-draft |
| Tanggal | 30 November 2026 |
| Status | Draft — menunggu review. **Belum dibekukan sebagai kontrak v1** (PRD §16.1). |
| Induk | [PRD-IOT](PRD-IOT.md) |
| Terkait | [DATABASE-DESIGN](DATABASE-DESIGN.md) · [MQTT-PROTOCOL](MQTT-PROTOCOL.md) · [SOFTWARE-SPECIFICATION](SOFTWARE-SPECIFICATION.md) · [UI-UX-SPECIFICATION](UI-UX-SPECIFICATION.md) · [TESTING-PLAN](TESTING-PLAN.md) |

> Implementasi FastAPI akan menghasilkan `openapi.json`. Bila terjadi perbedaan, dokumen ini diperbarui dan perbedaan dicatat sebagai temuan (SOFTWARE-SPEC §4.6).

---

## 1. Prinsip

1. API **tidak** mengambil keputusan keselamatan perangkat; hanya mengamati dan mengonfigurasi (ADR-12).
2. Perintah aktuator ke perangkat offline **ditolak**, tidak diantrekan (ADR-04).
3. Semua aksi yang mengubah state tercatat di `audit_logs`.
4. Konfigurasi divalidasi di backend, tetapi **perangkat adalah otoritas akhir**; status penerapan dilaporkan kembali.
5. Pesan galat berbahasa Indonesia, spesifik, dan memberi arahan perbaikan.

---

## 2. Konvensi umum

| Topik | Aturan |
|---|---|
| Basis URL | `/api/v1` (satu origin lewat Nginx) |
| Format | JSON UTF-8; `Content-Type: application/json` |
| Identifier perangkat di URL | `device_id` (mis. `sightx-01`), bukan ID internal |
| Waktu pada REST | ISO 8601 UTC, mis. `2026-11-30T03:15:00.123Z` |
| Waktu pada array kolumnar dan WebSocket | Epoch milidetik UTC |
| Penamaan | `snake_case` |
| Paginasi daftar | Kursor: `?limit=50&cursor=…` (default 50, maks 200). Respons: `{"items":[…],"next_cursor":"…"\|null}` |
| Filter waktu | `from` dan `to` (ISO 8601); `to` default = sekarang |
| Idempotensi | `POST` perintah menghasilkan `cmd_id` baru; klien boleh mengirim header `Idempotency-Key` (opsional) untuk mencegah pengiriman ganda |
| Korelasi | Setiap respons membawa header `X-Request-Id` |
| Autentikasi | `Authorization: Bearer <access_token>` kecuali endpoint publik |

### 2.1 Format galat

```json
{
  "error": {
    "code": "device_offline",
    "message": "Perangkat sightx-01 sedang offline, perintah tidak dikirim. Tunggu hingga perangkat tersambung lalu coba lagi.",
    "details": { "device_id": "sightx-01", "last_seen_at": "2026-11-30T03:14:10Z" },
    "request_id": "9b2f1c6e"
  }
}
```

| HTTP | `code` | Arti |
|---|---|---|
| 400 | `bad_request` | Permintaan tidak dapat diurai |
| 401 | `unauthorized`, `token_expired` | Tidak/tidak valid terautentikasi |
| 403 | `forbidden`, `account_locked`, `account_disabled` | Tidak berwenang / akun terkunci atau nonaktif |
| 404 | `not_found` | Sumber daya tidak ada |
| 409 | `device_offline`, `device_inactive`, `config_conflict`, `conflict` | Konflik state |
| 422 | `validation_error`, `config_invalid` | Validasi gagal; `details.errors[]` berisi `path`, `code`, `detail` (kode sama dengan MQTT-PROTOCOL §8.3) |
| 429 | `rate_limited` | Terlalu banyak permintaan; `Retry-After` disertakan |
| 500 | `internal_error` | Kesalahan tak terduga |
| 503 | `db_unavailable`, `mqtt_unavailable` | Dependensi tidak tersedia |

---

## 3. Autentikasi dan otorisasi

### 3.1 Endpoint

| Metode | Path | Peran | Deskripsi |
|---|---|---|---|
| POST | `/auth/login` | Publik | Login; mengembalikan access token; mengatur cookie refresh |
| POST | `/auth/refresh` | Cookie refresh | Memutar refresh token; mengembalikan access token baru |
| POST | `/auth/logout` | Terautentikasi | Mencabut refresh token |
| GET | `/auth/me` | Terautentikasi | Profil dan peran |
| POST | `/auth/change-password` | Terautentikasi | Ganti sandi (wajib bila `must_change_password`) |
| POST | `/ws/ticket` | Terautentikasi | Tiket sekali pakai untuk WebSocket (berlaku 30 s) |

**`POST /auth/login`**

```json
// permintaan
{ "username": "budi", "password": "********" }
// respons 200
{
  "access_token": "eyJ...",
  "token_type": "Bearer",
  "expires_in": 900,
  "user": { "id": 3, "username": "budi", "display_name": "Budi", "role": "operator", "must_change_password": false }
}
```

Refresh token dikirim sebagai cookie `HttpOnly; SameSite=Strict; Path=/api/v1/auth` (`Secure` bila HTTPS, TBD-11).

### 3.2 Aturan token dan kunci akun

| Aturan | Nilai (dari `system_settings`) |
|---|---|
| Umur access token | 15 menit |
| Umur refresh token | 7 hari, dirotasi setiap `refresh`; pemakaian ulang token lama mencabut seluruh rantai |
| Kunci akun | Setelah 5 kegagalan berturut-turut, terkunci 15 menit |
| Rate-limit login | 10 permintaan/menit per IP |
| Pesan galat login | Tidak membedakan "username salah" vs "sandi salah" |

### 3.3 Matriks peran

| Kemampuan | `viewer` | `operator` | `admin` |
|---|:-:|:-:|:-:|
| Lihat perangkat, status, telemetri, riwayat, event, health | ✓ | ✓ | ✓ |
| Lihat alert dan notifikasi | ✓ | ✓ | ✓ |
| Lihat konfigurasi perangkat dan riwayatnya | ✓ | ✓ | ✓ |
| Lihat status gateway | ✓ | ✓ | ✓ |
| Ekspor CSV telemetri | ✓ | ✓ | ✓ |
| Lihat log sistem dan ekspor | ✗ | ✓ | ✓ |
| Lihat log audit | ✗ | ✗ | ✓ |
| Acknowledge / resolve alert | ✗ | ✓ | ✓ |
| Kirim perintah ke perangkat | ✗ | ✓ | ✓ |
| Ubah konfigurasi / rollback | ✗ | ✓ | ✓ |
| Daftarkan, ubah, arsipkan perangkat | ✗ | ✗ | ✓ |
| Kelola pengguna | ✗ | ✗ | ✓ |
| Ubah aturan alert dan pengaturan sistem | ✗ | ✗ | ✓ |
| Ubah pengaturan notifikasi sendiri | ✓ | ✓ | ✓ |

UI **harus** menyembunyikan/menonaktifkan aksi di luar peran, tetapi backend adalah penegak sebenarnya.

---

## 4. Pengguna

| Metode | Path | Peran | Deskripsi |
|---|---|---|---|
| GET | `/users` | admin | Daftar pengguna |
| POST | `/users` | admin | Buat pengguna (`username`, `display_name`, `role`, sandi awal, `must_change_password`) |
| PATCH | `/users/{id}` | admin | Ubah nama, peran, status aktif |
| POST | `/users/{id}/reset-password` | admin | Atur sandi sementara; mencabut refresh token |
| GET | `/users/me/notification-settings` | semua | Pengaturan notifikasi sendiri |
| PUT | `/users/me/notification-settings` | semua | `toast_enabled`, `sound_enabled`, `min_severity` |

Admin tidak dapat menonaktifkan atau menurunkan peran dirinya sendiri bila ia satu-satunya admin aktif (`409 conflict`).

---

## 5. Perangkat, status, dan health

| Metode | Path | Peran | Deskripsi |
|---|---|---|---|
| GET | `/devices` | semua | Daftar perangkat + ringkasan terkini |
| POST | `/devices` | admin | Daftarkan perangkat |
| GET | `/devices/{device_id}` | semua | Detail |
| PATCH | `/devices/{device_id}` | admin | Ubah `name`, `description` |
| POST | `/devices/{device_id}/archive` | admin | Nonaktifkan/arsipkan (`is_active=false`) |
| POST | `/devices/{device_id}/activate` | admin | Aktifkan kembali |
| GET | `/devices/{device_id}/status-history` | semua | Riwayat online/offline |
| GET | `/devices/{device_id}/health` | semua | Deret health (`from`, `to`, `limit`) |

**`POST /devices`**

```json
// permintaan
{ "device_id": "sightx-01", "name": "Unit uji 1", "description": "Prototipe di meja uji" }
// respons 201
{
  "device_id": "sightx-01",
  "name": "Unit uji 1",
  "is_active": true,
  "connectivity": "unknown",
  "provisioning": {
    "mqtt_username": "sightx-01",
    "note": "Kredensial MQTT dibuat lewat CLI 'provision-device' dan tidak dikirim melalui API."
  }
}
```

Validasi `device_id`: `^[a-z][a-z0-9-]{2,31}$`, bukan nama dicadangkan, unik (`409 conflict`).

**`GET /devices`** — item:

```json
{
  "device_id": "sightx-01",
  "name": "Unit uji 1",
  "is_active": true,
  "is_simulated": false,
  "connectivity": "online",
  "connectivity_changed_at": "2026-11-30T02:00:00Z",
  "last_seen_at": "2026-11-30T03:15:00Z",
  "freshness": "fresh",
  "latest": {
    "ts": "2026-11-30T03:15:00.123Z",
    "distance_mm": 842,
    "quality": "valid",
    "alert_level": "warning",
    "touch": false,
    "buzzer_muted": false
  },
  "health": {
    "fw_version": "0.1.0",
    "hw_rev": "A",
    "uptime_ms": 153456,
    "rssi_dbm": -61,
    "ip": "192.168.4.20",
    "reset_reason": "power_on",
    "sensor_state": "ok",
    "time_synced": true
  },
  "config": { "active_version": 7, "latest_version": 7, "sync_state": "synced" },
  "open_alerts": { "critical": 0, "warning": 0, "info": 0 }
}
```

| Bidang | Nilai |
|---|---|
| `connectivity` | `unknown` \| `online` \| `offline` |
| `freshness` | `fresh` \| `stale` \| `none` — `stale` bila sampel terakhir lebih tua dari `max(5 s, 3×interval)`; `none` bila belum ada data |
| `is_simulated` | `true` bila `fw_version` berawalan `sim-` |
| `latest` | Terakhir diketahui; **tetap dikirim saat offline** dengan `ts` aslinya. Klien wajib menampilkannya sebagai data basi (UI-UX §8) |
| `config.sync_state` | `synced` \| `pending` \| `rejected` \| `unknown` |

---

## 6. Telemetri, riwayat, dan event

| Metode | Path | Peran | Deskripsi |
|---|---|---|---|
| GET | `/devices/{device_id}/telemetry/latest` | semua | Sampel terakhir (dari cache) |
| GET | `/devices/{device_id}/telemetry` | semua | Deret riwayat |
| GET | `/devices/{device_id}/telemetry/stats` | semua | Statistik ringkas rentang waktu |
| GET | `/devices/{device_id}/telemetry/export` | semua | Ekspor CSV (stream) |
| GET | `/devices/{device_id}/events` | semua | Event perangkat (termasuk proximity event) |
| GET | `/events` | semua | Event lintas perangkat |

### 6.1 `GET /devices/{device_id}/telemetry`

| Parameter | Nilai | Keterangan |
|---|---|---|
| `from`, `to` | ISO 8601 | Wajib `from`; rentang maks 31 hari |
| `resolution` | `auto` (default) \| `raw` \| `1m` \| `5m` \| `1h` | `raw` hanya untuk rentang ≤ 7 hari dan sebatas data tersimpan (retensi) |
| `max_points` | 100–5000 (default 1500) | Server mengelompokkan ulang agar tidak melebihi |

Pemilihan `auto`: ≤ 6 jam → `raw`; ≤ 7 hari → `1m`/`5m`; selebihnya → `5m`/`1h`, selalu menghormati `max_points`.

Respons kolumnar (`resolution=raw`):

```json
{
  "device_id": "sightx-01",
  "resolution": "raw",
  "from": "2026-11-30T02:00:00Z",
  "to": "2026-11-30T03:00:00Z",
  "t": [1764468000000, 1764468001000],
  "distance_mm": [842, 830],
  "quality": ["valid", "valid"],
  "alert_level": ["warning", "warning"]
}
```

Respons agregat (`1m`, `5m`, `1h`):

```json
{
  "device_id": "sightx-01",
  "resolution": "1m",
  "t": [1764468000000, 1764468060000],
  "dist_min_mm": [412, 500],
  "dist_avg_mm": [830.5, 905.1],
  "dist_max_mm": [1480, 1500],
  "level_max": ["danger", "warning"],
  "invalid_ratio": [0.02, 0.0],
  "samples": [290, 300]
}
```

`invalid_ratio` = (`unreliable` + `error`) / `samples`; `no_target` dilaporkan terpisah di statistik. Celah data (perangkat offline) ditandai dengan **tidak adanya titik**, tidak diisi nol.

### 6.2 `GET /devices/{device_id}/telemetry/stats`

```json
{
  "from": "2026-11-30T00:00:00Z",
  "to": "2026-11-30T03:00:00Z",
  "samples": 10800,
  "distance_mm": { "min": 412, "avg": 902.4, "max": 3980 },
  "quality_pct": { "valid": 78.2, "no_target": 20.1, "unreliable": 1.6, "error": 0.1 },
  "level_pct": { "clear": 60.0, "caution": 20.0, "warning": 12.0, "danger": 7.9, "sensor_fault": 0.1 },
  "events": { "alert_level_changed": 142, "touch": 9, "sensor_fault": 1, "boot": 1 },
  "online_pct": 99.2
}
```

### 6.3 Event

Parameter: `event_type` (multi, dipisah koma), `from`, `to`, `limit`, `cursor`. Item:

```json
{
  "id": 9812,
  "device_id": "sightx-01",
  "event_type": "alert_level_changed",
  "ts": "2026-11-30T03:15:00.200Z",
  "ts_source": "device",
  "buffered": false,
  "level_from": "clear",
  "level_to": "warning",
  "distance_mm": 912,
  "data": {}
}
```

### 6.4 Ekspor CSV

`GET …/telemetry/export?from=…&to=…&resolution=raw|1m` → `text/csv; charset=utf-8`, header kolom sama dengan respons; zona waktu UTC; rentang maks 7 hari (raw) / 31 hari (agregat); dicatat di audit (`export.create`); rate-limit 5/menit.

---

## 7. Perintah

| Metode | Path | Peran | Deskripsi |
|---|---|---|---|
| POST | `/devices/{device_id}/commands` | operator, admin | Buat dan kirim perintah |
| GET | `/devices/{device_id}/commands` | semua | Riwayat perintah perangkat |
| GET | `/commands/{cmd_id}` | semua | Status satu perintah |

**`POST /devices/{device_id}/commands`**

```json
// permintaan
{ "type": "vibration_test", "params": { "duration_ms": 1000, "intensity_pct": 60 } }
// respons 202
{
  "cmd_id": "7f0c3b1e-4a2d-4a6e-9c53-1f6f0b0e8a11",
  "device_id": "sightx-01",
  "type": "vibration_test",
  "params": { "duration_ms": 1000, "intensity_pct": 60 },
  "status": "sent",
  "requested_at": "2026-11-30T03:16:00Z"
}
```

| `type` | `params` (batas sama dengan MQTT-PROTOCOL §7.1) |
|---|---|
| `vibration_test` | `duration_ms` 100–3000, `intensity_pct` 10–100 |
| `buzzer_test` | `duration_ms` 100–2000, `frequency_hz` (opsional) |
| `identify` | `duration_ms` 1000–5000 |
| `reboot` | — (UI wajib konfirmasi dua langkah) |
| `set_mute` | `muted` (bool) |
| `request_status` | — |

Perilaku:
- `409 device_offline` bila `connectivity ≠ online`; `409 device_inactive` bila perangkat diarsipkan.
- `202` berarti perintah **dikirim ke broker**, bukan sudah dijalankan. Hasil lewat `GET /commands/{cmd_id}` dan WebSocket `command_update`.
- Perangkat dapat menolak (`rejected`, mis. `busy_alert_active`) setelah `202`; ini normal dan ditampilkan sebagai hasil perintah, bukan galat HTTP.
- Rate-limit: maks 5 perintah/10 detik per perangkat dan 30/menit per pengguna.
- Status perintah: `pending` → `sent` → `accepted` → `completed`, atau `rejected` / `failed` / `expired` / `timeout` (SYSTEM-ARCHITECTURE §7.3).

Respons status perintah menambahkan: `accepted_at`, `finished_at`, `error_code`, `detail`, `requested_by`.

---

## 8. Konfigurasi

| Metode | Path | Peran | Deskripsi |
|---|---|---|---|
| GET | `/config/schema` | semua | Batas, nilai bawaan, dan enum konfigurasi (agar UI tidak meng-hardcode) |
| GET | `/devices/{device_id}/config` | semua | Desired, reported, dan `sync_state` |
| PUT | `/devices/{device_id}/config` | operator, admin | Terbitkan versi konfigurasi baru |
| GET | `/devices/{device_id}/config/history` | semua | Riwayat versi |
| POST | `/devices/{device_id}/config/rollback` | operator, admin | Terbitkan versi baru berisi isi versi lama |

**`GET /devices/{device_id}/config`**

```json
{
  "desired": { "version": 8, "status": "pending", "requested_at": "2026-11-30T03:20:00Z", "requested_by": "budi", "config": { "...": "MQTT-PROTOCOL §8.2" } },
  "reported": { "active_version": 7, "status": "applied", "reported_at": "2026-11-30T03:00:05Z", "errors": [] },
  "sync_state": "pending",
  "defaults": { "...": "nilai bawaan pabrik" }
}
```

**`PUT /devices/{device_id}/config`**

```json
// permintaan
{
  "base_version": 7,
  "reason": "Menurunkan ambang peringatan untuk uji lorong",
  "config": { "thresholds": { "warning_mm": 900 } }
}
// respons 202
{ "version": 8, "status": "pending", "sync_state": "pending",
  "warnings": [ { "code": "reduces_safety_margin", "path": "thresholds.warning_mm", "detail": "Zona peringatan lebih sempit dari versi sebelumnya." } ] }
```

Aturan:
- `config` boleh parsial; backend menggabungkan **mendalam** dengan versi terbaru lalu memvalidasi hasil lengkap (bukan hanya bagian yang dikirim).
- `base_version` wajib; bila berbeda dari versi terbaru ⇒ `409 config_conflict` (mencegah penimpaan tak sengaja).
- Validasi backend memakai batas MQTT-PROTOCOL §8.3; kegagalan ⇒ `422 config_invalid`.
- `warnings` (tidak memblokir): mis. `reduces_safety_margin` (zona bahaya/peringatan menyempit, intensitas turun, kanal dimatikan) agar UI dapat meminta konfirmasi (FR-CFG-009).
- Perangkat offline **diperbolehkan**: konfigurasi diterbitkan retained dan diterapkan saat perangkat tersambung; `sync_state=pending`.
- Hasil akhir (`applied`/`rejected`) tiba lewat `config/reported` dan WebSocket `config_update`.
- `POST …/config/rollback` body `{ "to_version": 5, "reason": "..." }` ⇒ `202` versi baru; versi tidak pernah dipakai ulang.

---

## 9. Alert dan notifikasi

| Metode | Path | Peran | Deskripsi |
|---|---|---|---|
| GET | `/alerts` | semua | Daftar (filter `state`, `severity`, `device_id`, `type`, `from`, `to`) |
| GET | `/alerts/summary` | semua | Hitungan terbuka per severity (untuk badge) |
| GET | `/alerts/{id}` | semua | Detail |
| POST | `/alerts/{id}/acknowledge` | operator, admin | Ack (`note` opsional) |
| POST | `/alerts/{id}/resolve` | operator, admin | Resolve manual (`note` opsional) |
| GET | `/alert-rules` | semua | Daftar aturan |
| PATCH | `/alert-rules/{code}` | admin | Ubah `enabled`, `severity`, `params`, `cooldown_s` |
| GET | `/notifications` | semua | Notifikasi (`unread=true`, `limit`, `cursor`) |
| POST | `/notifications/{id}/read` | semua | Tandai dibaca |
| POST | `/notifications/read-all` | semua | Tandai semua dibaca |

Item alert:

```json
{
  "id": 211,
  "type": "DEVICE_OFFLINE",
  "severity": "critical",
  "state": "active",
  "device_id": "sightx-01",
  "title": "Perangkat sightx-01 tidak terhubung",
  "message": "Tidak ada sinyal dari perangkat sejak 03:14:10. Kondisi perangkat tidak dapat dipastikan dari dashboard.",
  "first_triggered_at": "2026-11-30T03:14:40Z",
  "last_triggered_at": "2026-11-30T03:14:40Z",
  "occurrence_count": 1,
  "acknowledged_by": null,
  "acknowledged_at": null,
  "resolved_at": null,
  "resolution": null
}
```

Acknowledge pada alert yang sudah `resolved` ⇒ `409 conflict`. Perubahan `alert_level` perangkat **tidak** muncul di `/alerts`; lihat `/events` (FR-ALR-001).

---

## 10. Log

| Metode | Path | Peran | Deskripsi |
|---|---|---|---|
| GET | `/logs/system` | operator, admin | Filter: `level`, `source`, `event_code`, `device_id`, `q` (teks), `from`, `to`, `limit`, `cursor` |
| GET | `/logs/system/export` | operator, admin | CSV, rentang maks 7 hari |
| GET | `/logs/audit` | admin | Filter: `user_id`, `action`, `target_type`, `success`, `from`, `to` |
| GET | `/logs/audit/export` | admin | CSV |

Item log sistem: `id`, `ts`, `level`, `source`, `event_code`, `message`, `device_id`, `user`, `request_id`, `context`. Log tidak pernah memuat sandi/token/kredensial.

---

## 11. Sistem dan gateway

| Metode | Path | Peran | Deskripsi |
|---|---|---|---|
| GET | `/health/live` | Publik | `200` bila proses hidup |
| GET | `/health/ready` | Publik | `200` bila DB dan MQTT siap; selain itu `503`. Isi minimal: `{"status":"ok"\|"degraded"}` |
| GET | `/system/gateway` | semua | Status gateway terperinci |
| GET | `/system/gateway/metrics` | semua | Riwayat metrik gateway (`from`, `to`, `max_points`); respons kolumnar seperti §6.1 dengan `cpu_pct`, `mem_pct`, `disk_pct`, `cpu_temp_c`, `ingest_queue_len`, `db_latency_ms` |
| GET | `/system/version` | semua | Versi backend, skema DB, versi API, build |
| GET | `/system/settings` | operator, admin | Pengaturan sistem |
| PUT | `/system/settings` | admin | Ubah pengaturan (validasi tiap kunci) |

**`GET /system/gateway`**

```json
{
  "ts": "2026-11-30T03:16:30Z",
  "backend": { "status": "ok", "uptime_s": 86400, "version": "0.1.0" },
  "mqtt": { "connected": true, "broker_clients": 2, "ingest_queue_len": 3 },
  "database": { "status": "ok", "latency_ms": 2.1 },
  "time": { "ntp_synced": true, "clock_offset_ms": 4.2 },
  "host": { "cpu_pct": 12.4, "mem_pct": 38.0, "disk_pct": 21.5, "cpu_temp_c": 52.3, "uptime_s": 172800 }
}
```

Bila sumber tertentu tidak tersedia (mis. suhu CPU tidak terbaca di Docker), bidang bernilai `null`, **bukan** 0.

---

## 12. Real-time: WebSocket

### 12.1 Koneksi

1. `POST /ws/ticket` ⇒ `{ "ticket": "…", "expires_in": 30 }`.
2. Buka `wss://…/api/v1/ws?ticket=…` (atau `ws://` bila HTTP, TBD-11).
3. Server mengirim `hello`. Tiket sekali pakai; token akses panjang **tidak** ditaruh di URL.
4. Server memutus koneksi bila sesi/refresh token dicabut.

### 12.2 Amplop pesan

```json
{ "type": "telemetry", "ts": 1764468000123, "data": { } }
```

| Server → klien `type` | `data` | Catatan |
|---|---|---|
| `hello` | `{ "server_time": …, "heartbeat_s": 20, "max_msgs_per_sec": 10 }` | Pertama setelah terhubung |
| `telemetry` | `{ "device_id", "ts", "distance_mm", "quality", "alert_level", "touch", "buzzer_muted", "config_version", "freshness": "fresh" }` | Dikoalesi ≤ 10 pesan/detik/perangkat (sampel terbaru) |
| `device_status` | `{ "device_id", "connectivity", "changed_at", "reason", "health"?: {…} }` | Perubahan konektivitas dan health baru |
| `event` | Item event (§6.3) | Termasuk proximity event |
| `alert` | `{ "action": "created"\|"updated"\|"acknowledged"\|"resolved", "alert": {…} }` | |
| `notification` | Item notifikasi | Sudah disaring `min_severity` pengguna |
| `command_update` | Item perintah (status terbaru) | |
| `config_update` | `{ "device_id", "sync_state", "desired_version", "active_version", "errors" }` | |
| `gateway` | Ringkasan status gateway | Tiap 10 s atau saat berubah |
| `resync_required` | `{ "reason": "backpressure"\|"server_restart" }` | Klien harus memuat ulang state via REST |
| `pong` | `{}` | Balasan `ping` |

| Klien → server `type` | `data` |
|---|---|
| `subscribe` | `{ "device_ids": ["sightx-01"] \| "*", "streams": ["telemetry","device_status","event","alert","command_update","config_update","gateway"] }` (default: semua perangkat dan semua stream) |
| `ping` | `{}` (tiap 20 s) |

### 12.3 Aturan

- **Backpressure:** bila klien lambat, server membuang `telemetry` lama (hanya sampel terbaru dipertahankan). Bila `event`/`alert`/`command_update` terpaksa dibuang, server mengirim `resync_required`.
- **Urutan:** tidak dijamin lintas stream; klien memakai `ts` dan `changed_at`.
- **Resync:** setelah reconnect atau `resync_required`, klien memuat ulang `/devices`, `/alerts?state=active,acknowledged`, perintah berjalan, lalu melanjutkan streaming (FR-RT-005).
- **Kesegaran:** bila tidak ada `telemetry` untuk perangkat `online` melebihi ambang, klien mengubah tampilan menjadi `stale` tanpa menunggu server.

---

## 13. Versi dan kompatibilitas

| Perubahan | Aturan |
|---|---|
| Tambah bidang respons/opsional | Kompatibel; klien mengabaikan bidang tak dikenal |
| Ubah/hapus bidang, ubah makna | Versi baru (`/api/v2`), paralel selama transisi |
| Deprecation | Header `Deprecation` + dokumentasi; minimal satu rilis minor |
| Sumber tipe | `openapi.json` ⇒ `openapi-typescript` di frontend; CI gagal bila tipe tidak sinkron |

---

## 14. Rate limit (usulan)

| Sumber daya | Batas |
|---|---|
| Login | 10/menit/IP; kunci akun setelah 5 gagal beruntun |
| Perintah | 5 per 10 detik per perangkat; 30/menit per pengguna |
| Ekspor | 5/menit per pengguna |
| Umum | 120/menit per pengguna (WebSocket dikecualikan) |

Respons `429 rate_limited` menyertakan `Retry-After` (detik).
