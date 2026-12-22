// SIGHTX - protokol ESP-NOW antara unit (C3) dan jembatan (S3).
//
// SUMBER KEBENARAN: file ini. Salinannya ada di c3_unit/ dan s3_bridge/ karena
// Arduino menyalin folder sketch saat build. Setelah mengubah file ini jalankan
// firmware/sync-protocol.ps1.
//
// Semua paket < 250 byte (batas ESP-NOW v1.0). Little-endian, packed.
#pragma once
#include <stdint.h>

#define SX_MAGIC 0x53
#define SX_VERSION 1

enum SxType : uint8_t {
  SX_HELLO = 1,      // C3 -> S3 : cari / jaga hubungan
  SX_HELLO_ACK = 2,  // S3 -> C3 : jawaban, membawa channel Wi-Fi S3
  SX_TELEMETRY = 3,  // C3 -> S3
  SX_EVENT = 4,      // C3 -> S3
  SX_HEALTH = 5,     // C3 -> S3
  SX_CMD = 6,        // S3 -> C3
  SX_CMD_ACK = 7,    // C3 -> S3
};

enum SxQuality : uint8_t { SX_Q_VALID = 0, SX_Q_NO_TARGET = 1, SX_Q_UNRELIABLE = 2, SX_Q_ERROR = 3 };

enum SxLevel : uint8_t {
  SX_L_CLEAR = 0, SX_L_CAUTION = 1, SX_L_WARNING = 2, SX_L_DANGER = 3, SX_L_SENSOR_FAULT = 4,
};

enum SxEventType : uint8_t {
  SX_EV_BOOT = 1, SX_EV_ALERT_LEVEL_CHANGED = 2, SX_EV_TOUCH = 3,
  SX_EV_SENSOR_FAULT = 4, SX_EV_SENSOR_RECOVERED = 5,
};

enum SxGesture : uint8_t { SX_G_NONE = 0, SX_G_TAP = 1, SX_G_LONG_PRESS = 2 };

// Sama dengan API-SPECIFICATION section 7
enum SxCmdType : uint8_t {
  SX_CMD_VIBRATION_TEST = 1, SX_CMD_BUZZER_TEST = 2, SX_CMD_IDENTIFY = 3,
  SX_CMD_REBOOT = 4, SX_CMD_SET_MUTE = 5, SX_CMD_REQUEST_STATUS = 6,
};

enum SxAckStatus : uint8_t { SX_ACK_ACCEPTED = 1, SX_ACK_COMPLETED = 2, SX_ACK_REJECTED = 3, SX_ACK_FAILED = 4 };

enum SxError : uint8_t {
  SX_ERR_NONE = 0, SX_ERR_INVALID_PARAMS = 1, SX_ERR_BUSY_ALERT_ACTIVE = 2,
  SX_ERR_BUSY_ACTUATOR = 3, SX_ERR_UNSUPPORTED_TYPE = 4,
};

#define SX_BATTERY_UNKNOWN 255   // belum ada sensor baterai terpasang
#define SX_CHARGING_UNKNOWN 2

struct __attribute__((packed)) SxHeader {
  uint8_t magic;
  uint8_t type;
  uint8_t version;
  uint8_t flags;
  uint32_t seq;
};

struct __attribute__((packed)) SxHello {
  SxHeader h;
  uint32_t boot_id;
};

struct __attribute__((packed)) SxHelloAck {
  SxHeader h;
  uint8_t channel;      // channel Wi-Fi S3 saat ini
  uint8_t bridge_mac[6];
};

struct __attribute__((packed)) SxTelemetry {
  SxHeader h;           // h.seq = urutan telemetri per boot
  uint32_t boot_id;
  uint32_t uptime_ms;
  int32_t distance_mm;  // -1 = tidak tersedia (JSON null)
  uint8_t range_status; // mentah dari library VL53L1X
  uint8_t quality;      // SxQuality
  uint8_t alert_level;  // SxLevel
  uint8_t touch;        // 1 = sedang disentuh
  uint8_t muted;
};

struct __attribute__((packed)) SxEvent {
  SxHeader h;
  uint32_t boot_id;
  uint32_t event_id;    // naik per boot
  uint8_t event_type;   // SxEventType
  uint8_t level_from;
  uint8_t level_to;
  uint8_t gesture;      // SxGesture
  int32_t distance_mm;
  uint16_t duration_ms;
};

struct __attribute__((packed)) SxHealth {
  SxHeader h;
  uint32_t boot_id;
  uint32_t uptime_ms;
  uint8_t reset_reason; // esp_reset_reason_t mentah
  uint8_t sensor_state; // 0 ok, 1 fault, 2 tidak ditemukan
  uint8_t muted;
  uint8_t battery_pct;  // SX_BATTERY_UNKNOWN bila tidak ada
  uint16_t battery_mv;  // 0 bila tidak ada
  uint8_t charging;     // 0 tidak, 1 ya, SX_CHARGING_UNKNOWN
  uint32_t heap_min_free;
  uint16_t dropped_events;
  uint8_t gps_fix;
  uint8_t gps_sats;
  int32_t lat_e6;
  int32_t lng_e6;
  int16_t hdop_x10;
  int16_t alt_m;
  uint16_t speed_cms;
};

struct __attribute__((packed)) SxCmd {
  SxHeader h;           // h.seq = nomor perintah (dipetakan ke cmd_id di S3)
  uint8_t cmd_type;     // SxCmdType
  uint16_t duration_ms;
  uint16_t value;       // intensity_pct / frequency_hz / muted
};

struct __attribute__((packed)) SxCmdAck {
  SxHeader h;           // h.seq = salinan seq perintah
  uint8_t status;       // SxAckStatus
  uint8_t error;        // SxError
};

static_assert(sizeof(SxTelemetry) < 250, "paket terlalu besar");
static_assert(sizeof(SxEvent) < 250, "paket terlalu besar");
static_assert(sizeof(SxHealth) < 250, "paket terlalu besar");
static_assert(sizeof(SxCmd) < 250, "paket terlalu besar");

static inline void sxInit(SxHeader &h, uint8_t type, uint32_t seq) {
  h.magic = SX_MAGIC;
  h.type = type;
  h.version = SX_VERSION;
  h.flags = 0;
  h.seq = seq;
}

static inline bool sxValid(const uint8_t *data, int len, uint8_t type, size_t size) {
  if (len < (int)sizeof(SxHeader)) return false;
  const SxHeader *h = (const SxHeader *)data;
  return h->magic == SX_MAGIC && h->version == SX_VERSION && h->type == type && (size_t)len >= size;
}
