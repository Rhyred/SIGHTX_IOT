// SIGHTX - Jembatan ESP32-S3: ESP-NOW (dari/ke unit C3) <-> MQTT (Mosquitto).
//
// Library: PubSubClient, ArduinoJson (v7). Board: "ESP32S3 Dev Module".
// Catatan: PubSubClient hanya publish QoS 0. Kontrak (MQTT-PROTOCOL) meminta QoS 1
// untuk status/health/event/cmd-ack. Ganti ke esp-mqtt pada tahap berikutnya.

#include <WiFi.h>
#include <esp_now.h>
#include <esp_wifi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

#if __has_include("config.h")
#include "config.h"
#else
#error "Salin config.example.h menjadi config.h lalu isi Wi-Fi dan MQTT."
#endif
#include "sightx_protocol.h"

#define FW_VERSION "s3-bridge-0.1.0"
#define LINK_TIMEOUT_MS 15000
#define ACK_WAIT_MS 2000

struct RxItem {
  uint8_t mac[6];
  int8_t rssi;
  uint8_t len;
  uint8_t data[250];
};

static QueueHandle_t rxQueue;
static WiFiClient net;
static PubSubClient mqtt(net);

static char connectionId[9] = "00000000";
static char willMsg[220];
static char willTopic[96];

static bool unitLinked = false;
static uint8_t unitMac[6] = {0};
static uint32_t unitBootId = 0;
static int8_t unitRssi = 0;
static uint32_t lastUnitMs = 0;
static uint32_t lastMqttTry = 0;
static uint32_t lastWifiTry = 0;
static uint32_t cmdSeq = 0;

struct Pending {
  bool used;
  uint32_t seq;
  char cmdId[48];
  uint32_t deadline;
};
static Pending pending[8];

// ---------- util ----------
static void topicFor(char *out, size_t n, const char *suffix) {
  snprintf(out, n, "sightx/v1/devices/%s/%s", DEVICE_ID, suffix);
}

static void newConnectionId() {
  snprintf(connectionId, sizeof(connectionId), "%08lx", (unsigned long)esp_random());
}

static const char *levelName(uint8_t v) {
  switch (v) {
    case SX_L_CLEAR: return "clear";
    case SX_L_CAUTION: return "caution";
    case SX_L_WARNING: return "warning";
    case SX_L_DANGER: return "danger";
    case SX_L_SENSOR_FAULT: return "sensor_fault";
  }
  return "unknown";
}

static const char *qualityName(uint8_t v) {
  switch (v) {
    case SX_Q_VALID: return "valid";
    case SX_Q_NO_TARGET: return "no_target";
    case SX_Q_UNRELIABLE: return "unreliable";
    case SX_Q_ERROR: return "error";
  }
  return "error";
}

static const char *resetName(uint8_t v) {
  switch (v) {
    case 1: return "power_on";
    case 2: return "external";
    case 3: return "software";
    case 4: return "panic";
    case 5: return "int_wdt";
    case 6: return "task_wdt";
    case 7: return "wdt";
    case 8: return "deep_sleep";
    case 9: return "brownout";
  }
  return "unknown";
}

static const char *sensorStateName(uint8_t v) {
  return v == 0 ? "ok" : v == 1 ? "fault" : "not_found";
}

static const char *eventName(uint8_t v) {
  switch (v) {
    case SX_EV_BOOT: return "boot";
    case SX_EV_ALERT_LEVEL_CHANGED: return "alert_level_changed";
    case SX_EV_TOUCH: return "touch";
    case SX_EV_SENSOR_FAULT: return "sensor_fault";
    case SX_EV_SENSOR_RECOVERED: return "sensor_recovered";
  }
  return "unknown";
}

static void ensurePeer(const uint8_t *mac) {
  if (esp_now_is_peer_exist(mac)) return;
  esp_now_peer_info_t p = {};
  memcpy(p.peer_addr, mac, 6);
  p.channel = 0;  // 0 = pakai channel interface saat ini (channel router)
  p.encrypt = false;
  esp_now_add_peer(&p);
}

static void mqttPublish(const char *suffix, const char *payload, bool retain = false) {
  if (!mqtt.connected()) return;
  char topic[96];
  topicFor(topic, sizeof(topic), suffix);
  mqtt.publish(topic, payload, retain);
}

// ---------- status ----------
static void publishStatus(bool online, const char *reason) {
  char buf[256];
  snprintf(buf, sizeof(buf),
           "{\"schema\":1,\"device_id\":\"%s\",\"boot_id\":\"%08lx\",\"connection_id\":\"%s\","
           "\"connectivity\":\"%s\",\"reason\":\"%s\"}",
           DEVICE_ID, (unsigned long)unitBootId, connectionId, online ? "online" : "offline", reason);
  mqttPublish("status", buf, true);
  Serial.printf("[status] %s (%s)\n", online ? "online" : "offline", reason);
}

// ---------- ack perintah ----------
static void publishAck(const char *cmdId, const char *status, const char *err, const char *detail) {
  char buf[320];
  snprintf(buf, sizeof(buf),
           "{\"schema\":1,\"device_id\":\"%s\",\"boot_id\":\"%08lx\",\"connection_id\":\"%s\","
           "\"cmd_id\":\"%s\",\"status\":\"%s\",\"error_code\":%s%s%s,\"detail\":\"%s\"}",
           DEVICE_ID, (unsigned long)unitBootId, connectionId, cmdId, status,
           err ? "\"" : "", err ? err : "null", err ? "\"" : "", detail ? detail : "");
  mqttPublish("cmd/ack", buf);
}

static Pending *findPending(uint32_t seq) {
  for (auto &p : pending) if (p.used && p.seq == seq) return &p;
  return nullptr;
}

static Pending *newPending(uint32_t seq, const char *cmdId) {
  for (auto &p : pending) {
    if (!p.used) {
      p.used = true;
      p.seq = seq;
      strlcpy(p.cmdId, cmdId, sizeof(p.cmdId));
      p.deadline = millis() + ACK_WAIT_MS;
      return &p;
    }
  }
  return nullptr;
}

// ---------- MQTT: perintah masuk ----------
static void onMqtt(char *topic, byte *payload, unsigned int len) {
  size_t tl = strlen(topic);
  const char *suffix = "/cmd/request";
  if (tl < strlen(suffix) || strcmp(topic + tl - strlen(suffix), suffix) != 0) return;

  JsonDocument doc;
  if (deserializeJson(doc, payload, len)) return;
  const char *cmdId = doc["cmd_id"] | "";
  const char *type = doc["type"] | "";
  const char *dev = doc["device_id"] | DEVICE_ID;
  if (!cmdId[0] || strcmp(dev, DEVICE_ID) != 0) return;
  JsonObject params = doc["params"].as<JsonObject>();

  SxCmd cmd = {};
  uint32_t duration = params["duration_ms"] | 0;
  bool ok = true;

  if (!strcmp(type, "vibration_test")) {
    uint32_t pct = params["intensity_pct"] | 60;
    if (!duration) duration = 1000;
    ok = duration >= 100 && duration <= 3000 && pct >= 10 && pct <= 100;
    cmd.cmd_type = SX_CMD_VIBRATION_TEST; cmd.duration_ms = duration; cmd.value = pct;
  } else if (!strcmp(type, "buzzer_test")) {
    uint32_t hz = params["frequency_hz"] | 0;
    if (!duration) duration = 1000;
    ok = duration >= 100 && duration <= 2000;
    cmd.cmd_type = SX_CMD_BUZZER_TEST; cmd.duration_ms = duration; cmd.value = hz;
  } else if (!strcmp(type, "identify")) {
    if (!duration) duration = 3000;
    ok = duration >= 1000 && duration <= 5000;
    cmd.cmd_type = SX_CMD_IDENTIFY; cmd.duration_ms = duration;
  } else if (!strcmp(type, "reboot")) {
    cmd.cmd_type = SX_CMD_REBOOT;
  } else if (!strcmp(type, "set_mute")) {
    cmd.cmd_type = SX_CMD_SET_MUTE; cmd.value = (params["muted"] | false) ? 1 : 0;
  } else if (!strcmp(type, "request_status")) {
    cmd.cmd_type = SX_CMD_REQUEST_STATUS;
  } else {
    publishAck(cmdId, "rejected", "unsupported_type", "Jenis perintah tidak dikenal");
    return;
  }
  if (!ok) { publishAck(cmdId, "rejected", "invalid_params", "Parameter di luar batas"); return; }
  if (!unitLinked) { publishAck(cmdId, "failed", "unit_unreachable", "Unit C3 belum terhubung ke jembatan"); return; }

  cmdSeq++;
  sxInit(cmd.h, SX_CMD, cmdSeq);
  if (esp_now_send(unitMac, (const uint8_t *)&cmd, sizeof(cmd)) != ESP_OK) {
    publishAck(cmdId, "failed", "send_failed", "Gagal mengirim ke unit");
    return;
  }
  if (!newPending(cmdSeq, cmdId)) publishAck(cmdId, "failed", "busy", "Antrean perintah penuh");
  Serial.printf("[cmd] %s -> unit seq=%lu\n", type, (unsigned long)cmdSeq);
}

static bool mqttConnect() {
  newConnectionId();
  topicFor(willTopic, sizeof(willTopic), "status");
  snprintf(willMsg, sizeof(willMsg),
           "{\"schema\":1,\"device_id\":\"%s\",\"boot_id\":\"%08lx\",\"connection_id\":\"%s\","
           "\"connectivity\":\"offline\",\"reason\":\"lwt\"}",
           DEVICE_ID, (unsigned long)unitBootId, connectionId);
  const char *user = strlen(MQTT_USER) ? MQTT_USER : nullptr;
  const char *pass = strlen(MQTT_USER) ? MQTT_PASS : nullptr;
  Serial.printf("[mqtt] connect %s:%d ...\n", MQTT_HOST, MQTT_PORT);
  if (!mqtt.connect(DEVICE_ID, user, pass, willTopic, 1, true, willMsg, true)) {
    Serial.printf("[mqtt] gagal, state=%d\n", mqtt.state());
    return false;
  }
  char topic[96];
  topicFor(topic, sizeof(topic), "cmd/request");
  mqtt.subscribe(topic, 1);
  publishStatus(unitLinked, unitLinked ? "bridge_connected" : "unit_not_linked");
  Serial.println("[mqtt] tersambung");
  return true;
}

// ---------- ESP-NOW ----------
static void onEspNowRecv(const esp_now_recv_info_t *info, const uint8_t *data, int len) {
  if (len < (int)sizeof(SxHeader) || len > 250) return;
  RxItem item;
  memcpy(item.mac, info->src_addr, 6);
  item.rssi = info->rx_ctrl ? info->rx_ctrl->rssi : 0;
  item.len = len;
  memcpy(item.data, data, len);
  xQueueSend(rxQueue, &item, 0);
}

static void handleHello(const RxItem &it) {
  if (!sxValid(it.data, it.len, SX_HELLO, sizeof(SxHello))) return;
  const SxHello *m = (const SxHello *)it.data;
  bool wasLinked = unitLinked;
  bool newUnit = memcmp(unitMac, it.mac, 6) != 0 || unitBootId != m->boot_id;
  memcpy(unitMac, it.mac, 6);
  unitBootId = m->boot_id;
  unitRssi = it.rssi;
  lastUnitMs = millis();
  unitLinked = true;
  ensurePeer(unitMac);

  SxHelloAck ack = {};
  sxInit(ack.h, SX_HELLO_ACK, m->h.seq);
  uint8_t ch; wifi_second_chan_t sc;
  esp_wifi_get_channel(&ch, &sc);
  ack.channel = ch;
  WiFi.macAddress(ack.bridge_mac);
  esp_now_send(unitMac, (const uint8_t *)&ack, sizeof(ack));

  if (!wasLinked || newUnit) {
    Serial.printf("[link] unit %02X:%02X:%02X:%02X:%02X:%02X terhubung, channel %u\n",
                  unitMac[0], unitMac[1], unitMac[2], unitMac[3], unitMac[4], unitMac[5], ch);
    publishStatus(true, "unit_linked");
  }
}

static void handleTelemetry(const RxItem &it) {
  if (!sxValid(it.data, it.len, SX_TELEMETRY, sizeof(SxTelemetry))) return;
  const SxTelemetry *m = (const SxTelemetry *)it.data;
  unitRssi = it.rssi;
  lastUnitMs = millis();
  char dist[16];
  if (m->distance_mm < 0) strcpy(dist, "null"); else snprintf(dist, sizeof(dist), "%ld", (long)m->distance_mm);
  char buf[420];
  snprintf(buf, sizeof(buf),
           "{\"schema\":1,\"device_id\":\"%s\",\"boot_id\":\"%08lx\",\"connection_id\":\"%s\","
           "\"seq\":%lu,\"ts_ms\":null,\"uptime_ms\":%lu,\"time_synced\":false,"
           "\"distance_mm\":%s,\"range_status\":%u,\"quality\":\"%s\",\"alert_level\":\"%s\","
           "\"touch\":%s,\"buzzer_muted\":%s,\"config_version\":0}",
           DEVICE_ID, (unsigned long)m->boot_id, connectionId, (unsigned long)m->h.seq, (unsigned long)m->uptime_ms,
           dist, m->range_status, qualityName(m->quality), levelName(m->alert_level),
           m->touch ? "true" : "false", m->muted ? "true" : "false");
  mqttPublish("telemetry", buf);
}

static void handleHealth(const RxItem &it) {
  if (!sxValid(it.data, it.len, SX_HEALTH, sizeof(SxHealth))) return;
  const SxHealth *m = (const SxHealth *)it.data;
  unitRssi = it.rssi;
  lastUnitMs = millis();
  char bat[24], gps[160], ip[20];
  if (m->battery_pct == SX_BATTERY_UNKNOWN) strcpy(bat, "null"); else snprintf(bat, sizeof(bat), "%u", m->battery_pct);
  if (m->gps_fix) {
    snprintf(gps, sizeof(gps),
             "{\"fix\":true,\"lat\":%.6f,\"lng\":%.6f,\"satellites\":%u,\"hdop\":%.1f,\"altitude_m\":%d,\"speed_ms\":%.2f}",
             m->lat_e6 / 1e6, m->lng_e6 / 1e6, m->gps_sats, m->hdop_x10 / 10.0, m->alt_m, m->speed_cms / 100.0);
  } else {
    snprintf(gps, sizeof(gps), "{\"fix\":false,\"satellites\":%u}", m->gps_sats);
  }
  strlcpy(ip, WiFi.localIP().toString().c_str(), sizeof(ip));
  char buf[760];
  snprintf(buf, sizeof(buf),
           "{\"schema\":1,\"device_id\":\"%s\",\"boot_id\":\"%08lx\",\"connection_id\":\"%s\","
           "\"ts_ms\":null,\"uptime_ms\":%lu,\"time_synced\":false,"
           "\"fw_version\":\"" FW_VERSION "\",\"hw_rev\":\"esp32c3-supermini\",\"reset_reason\":\"%s\","
           "\"sensor_state\":\"%s\",\"ip\":\"%s\",\"rssi_dbm\":%d,\"heap_min_free_bytes\":%lu,"
           "\"dropped_events\":%u,\"battery_pct\":%s,\"battery_mv\":%u,\"charging\":%s,"
           "\"buzzer_muted\":%s,\"gps\":%s,\"bridge_wifi_rssi_dbm\":%d}",
           DEVICE_ID, (unsigned long)m->boot_id, connectionId, (unsigned long)m->uptime_ms,
           resetName(m->reset_reason), sensorStateName(m->sensor_state), ip, it.rssi,
           (unsigned long)m->heap_min_free, m->dropped_events, bat, m->battery_mv,
           m->charging == SX_CHARGING_UNKNOWN ? "null" : (m->charging ? "true" : "false"),
           m->muted ? "true" : "false", gps, WiFi.RSSI());
  mqttPublish("health", buf);
}

static void handleEvent(const RxItem &it) {
  if (!sxValid(it.data, it.len, SX_EVENT, sizeof(SxEvent))) return;
  const SxEvent *m = (const SxEvent *)it.data;
  unitRssi = it.rssi;
  lastUnitMs = millis();
  char data[200];
  switch (m->event_type) {
    case SX_EV_ALERT_LEVEL_CHANGED:
      snprintf(data, sizeof(data), "{\"level_from\":\"%s\",\"level_to\":\"%s\",\"distance_mm\":%ld}",
               levelName(m->level_from), levelName(m->level_to), (long)m->distance_mm);
      break;
    case SX_EV_TOUCH:
      snprintf(data, sizeof(data), "{\"gesture\":\"%s\",\"duration_ms\":%u}",
               m->gesture == SX_G_LONG_PRESS ? "long_press" : "tap", m->duration_ms);
      break;
    default:
      strcpy(data, "{}");
  }
  char buf[460];
  snprintf(buf, sizeof(buf),
           "{\"schema\":1,\"device_id\":\"%s\",\"boot_id\":\"%08lx\",\"connection_id\":\"%s\","
           "\"event_id\":\"%08lx-%lu\",\"event_type\":\"%s\",\"buffered\":false,\"ts_ms\":null,\"data\":%s}",
           DEVICE_ID, (unsigned long)m->boot_id, connectionId, (unsigned long)m->boot_id,
           (unsigned long)m->event_id, eventName(m->event_type), data);
  mqttPublish("event", buf);
}

static void handleCmdAck(const RxItem &it) {
  if (!sxValid(it.data, it.len, SX_CMD_ACK, sizeof(SxCmdAck))) return;
  const SxCmdAck *m = (const SxCmdAck *)it.data;
  lastUnitMs = millis();
  Pending *p = findPending(m->h.seq);
  if (!p) return;
  const char *status = m->status == SX_ACK_ACCEPTED ? "accepted" : m->status == SX_ACK_COMPLETED ? "completed"
                       : m->status == SX_ACK_REJECTED ? "rejected" : "failed";
  const char *err = nullptr;
  switch (m->error) {
    case SX_ERR_INVALID_PARAMS: err = "invalid_params"; break;
    case SX_ERR_BUSY_ALERT_ACTIVE: err = "busy_alert_active"; break;
    case SX_ERR_BUSY_ACTUATOR: err = "busy_actuator"; break;
    case SX_ERR_UNSUPPORTED_TYPE: err = "unsupported_type"; break;
  }
  publishAck(p->cmdId, status, err, "");
  if (m->status == SX_ACK_ACCEPTED) p->deadline = millis() + 8000;  // tunggu "completed"
  else p->used = false;
}

static void drainQueue() {
  RxItem it;
  while (xQueueReceive(rxQueue, &it, 0) == pdTRUE) {
    switch (((SxHeader *)it.data)->type) {
      case SX_HELLO: handleHello(it); break;
      case SX_TELEMETRY: handleTelemetry(it); break;
      case SX_HEALTH: handleHealth(it); break;
      case SX_EVENT: handleEvent(it); break;
      case SX_CMD_ACK: handleCmdAck(it); break;
    }
  }
}

// ---------- setup / loop ----------
void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\n=== SIGHTX S3 BRIDGE " FW_VERSION " ===");

  rxQueue = xQueueCreate(16, sizeof(RxItem));

  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);  // wajib agar ESP-NOW tidak terlewat saat Wi-Fi tersambung
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) { delay(400); Serial.print("."); }
  Serial.printf("\nWi-Fi OK  IP=%s  channel=%d  MAC=%s\n", WiFi.localIP().toString().c_str(), WiFi.channel(),
                WiFi.macAddress().c_str());

  if (esp_now_init() != ESP_OK) { Serial.println("ESP-NOW gagal init"); delay(2000); ESP.restart(); }
  esp_now_register_recv_cb(onEspNowRecv);

  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setBufferSize(1024);
  mqtt.setKeepAlive(15);
  mqtt.setCallback(onMqtt);
  Serial.println("Menunggu unit C3 ...");
}

void loop() {
  uint32_t now = millis();

  if (WiFi.status() != WL_CONNECTED) {
    if (now - lastWifiTry > 5000) { lastWifiTry = now; Serial.println("[wifi] putus, mencoba lagi"); WiFi.reconnect(); }
  } else if (!mqtt.connected() && now - lastMqttTry > 3000) {
    lastMqttTry = now;
    mqttConnect();
  }
  mqtt.loop();

  drainQueue();

  if (unitLinked && now - lastUnitMs > LINK_TIMEOUT_MS) {
    unitLinked = false;
    publishStatus(false, "link_lost");
  }
  for (auto &p : pending) {
    if (p.used && (int32_t)(now - p.deadline) > 0) {
      publishAck(p.cmdId, "failed", "timeout", "Unit tidak menjawab");
      p.used = false;
    }
  }
}
