// SIGHTX - Unit ESP32-C3 Super Mini (di kacamata).
// Sensor VL53L1X, sentuh TTP223, motor getar, buzzer, GPS NEO-M8N/ATGM336H.
// Komunikasi ke jembatan S3 lewat ESP-NOW. Peringatan jarak berjalan LOKAL dan tidak
// bergantung pada jaringan.
//
// Library: VL53L1X (Pololu), TinyGPSPlus. Board: "ESP32C3 Dev Module",
// "USB CDC On Boot: Enabled".

#include <Wire.h>
#include <WiFi.h>
#include <esp_now.h>
#include <esp_wifi.h>
#include <esp_task_wdt.h>
#include <esp_system.h>
#include <VL53L1X.h>
#include <TinyGPSPlus.h>
#include "sightx_protocol.h"

#define FW_VERSION "c3-unit-0.1.0"

// ---------- PIN (USULAN, cocokkan dengan rangkaian Anda) ----------
// GPIO 18/19 di C3 dipakai USB dan tidak keluar di Super Mini, jadi tidak dipakai.
#define PIN_SDA     6    // VL53L1X SDA
#define PIN_SCL     7    // VL53L1X SCL
#define PIN_TOUCH   1    // TTP223 OUT (aktif HIGH)
#define PIN_MOTOR   4    // basis TIP41C lewat resistor -> motor getar
#define PIN_BUZZER  10   // buzzer aktif (langsung / lewat driver)
#define PIN_GPS_RX  3    // dihubungkan ke TX modul GPS
#define PIN_GPS_TX  -1   // tidak dipakai

// ---------- Konfigurasi (nilai bawaan sama dengan dashboard) ----------
static const uint16_t TH_DANGER = 500, TH_WARNING = 1000, TH_CAUTION = 1500, HYSTERESIS = 100;
static const uint8_t ESCALATE_N = 2, DEESCALATE_N = 3;
static const uint8_t PWR_CAUTION = 40, PWR_WARNING = 70, PWR_DANGER = 100;
static const uint16_t TELEMETRY_MS = 200;
static const uint32_t HEALTH_MS = 30000;
static const uint32_t FAULT_TIMEOUT_MS = 1000;
static const uint32_t UNRELIABLE_HOLD_MS = 500;
static const uint16_t TAP_MAX_MS = 250, HOLD_MIN_MS = 700;
static const uint32_t WDT_TIMEOUT_MS = 5000;
static const uint32_t KEEPALIVE_MS = 5000, LINK_TIMEOUT_MS = 15000;

// ---------- Objek ----------
static VL53L1X sensor;
static TinyGPSPlus gps;
static uint32_t bootId;

struct RxItem { uint8_t mac[6]; uint8_t len; uint8_t data[250]; };
static QueueHandle_t rxQueue;

// ---------- Status sensor & level ----------
static bool sensorOk = false;
static uint8_t sensorState = 2;  // 0 ok, 1 fault, 2 tidak ditemukan
static uint32_t lastSampleMs = 0, lastValidMs = 0, lastInitTry = 0;
static int32_t distance = -1;
static uint8_t quality = SX_Q_ERROR, rangeStatus = 255;
static uint8_t level = SX_L_CLEAR;
static uint8_t pendingCount = 0;
static int8_t pendingDir = 0;
static bool faultReported = false;

// ---------- Aktuator ----------
struct Step { uint8_t on; uint16_t ms; };
static const Step P_SLOW[] = {{1, 100}, {0, 900}};
static const Step P_FAST[] = {{1, 150}, {0, 250}};
static const Step P_CONT[] = {{1, 1000}};
static const Step P_FAULT[] = {{1, 80}, {0, 80}, {1, 80}, {0, 760}};
static const Step P_IDENT[] = {{1, 200}, {0, 200}};

static const Step *pat = nullptr;
static uint8_t patLen = 0, patIdx = 0;
static uint32_t patNext = 0;
static bool muted = false;

enum TestKind : uint8_t { T_NONE, T_VIBRATION, T_BUZZER, T_IDENTIFY };
static TestKind testKind = T_NONE;
static uint32_t testEnd = 0, testSeq = 0;
static uint8_t testPower = 0;

static void setMotor(uint8_t pct) { ledcWrite(PIN_MOTOR, (uint32_t)pct * 255 / 100); }
static void setBuzzer(bool on) { digitalWrite(PIN_BUZZER, on ? HIGH : LOW); }

// ---------- ESP-NOW / link ----------
enum LinkState : uint8_t { L_SEARCH, L_LINKED };
static LinkState linkState = L_SEARCH;
static uint8_t bridgeMac[6];
static uint8_t scanChannel = 0;
static uint32_t lastHelloMs = 0, lastAckMs = 0, lastTelemetryMs = 0, lastHealthMs = 0;
static uint32_t telemetrySeq = 0, eventSeq = 0, helloSeq = 0, dropped = 0;
static const uint8_t BROADCAST[6] = {0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF};

static bool sendToBridge(const void *pkt, size_t n) {
  if (linkState != L_LINKED) { dropped++; return false; }
  return esp_now_send(bridgeMac, (const uint8_t *)pkt, n) == ESP_OK;
}

static void onEspNowRecv(const esp_now_recv_info_t *info, const uint8_t *data, int len) {
  if (len < (int)sizeof(SxHeader) || len > 250) return;
  RxItem it;
  memcpy(it.mac, info->src_addr, 6);
  it.len = len;
  memcpy(it.data, data, len);
  xQueueSend(rxQueue, &it, 0);
}

static void sendHello(const uint8_t *to) {
  SxHello m = {};
  sxInit(m.h, SX_HELLO, ++helloSeq);
  m.boot_id = bootId;
  esp_now_send(to, (const uint8_t *)&m, sizeof(m));
}

static void startSearch() {
  if (linkState == L_LINKED) esp_now_del_peer(bridgeMac);
  linkState = L_SEARCH;
  Serial.println("[link] mencari jembatan ...");
}

static void sendEvent(uint8_t type, uint8_t from, uint8_t to, uint8_t gesture, uint16_t durMs) {
  SxEvent e = {};
  sxInit(e.h, SX_EVENT, ++eventSeq);
  e.boot_id = bootId;
  e.event_id = eventSeq;
  e.event_type = type; e.level_from = from; e.level_to = to; e.gesture = gesture;
  e.distance_mm = distance; e.duration_ms = durMs;
  sendToBridge(&e, sizeof(e));
}

static void sendHealth() {
  SxHealth h = {};
  sxInit(h.h, SX_HEALTH, ++helloSeq);
  h.boot_id = bootId;
  h.uptime_ms = millis();
  h.reset_reason = (uint8_t)esp_reset_reason();
  h.sensor_state = sensorState;
  h.muted = muted;
  h.battery_pct = SX_BATTERY_UNKNOWN;  // belum ada pembagi tegangan baterai
  h.battery_mv = 0;
  h.charging = SX_CHARGING_UNKNOWN;
  h.heap_min_free = esp_get_minimum_free_heap_size();
  h.dropped_events = dropped > 65535 ? 65535 : dropped;
  bool fix = gps.location.isValid() && gps.location.age() < 3000;
  h.gps_fix = fix;
  h.gps_sats = gps.satellites.isValid() ? gps.satellites.value() : 0;
  if (fix) {
    h.lat_e6 = (int32_t)(gps.location.lat() * 1e6);
    h.lng_e6 = (int32_t)(gps.location.lng() * 1e6);
    h.hdop_x10 = gps.hdop.isValid() ? (int16_t)(gps.hdop.hdop() * 10) : 0;
    h.alt_m = gps.altitude.isValid() ? (int16_t)gps.altitude.meters() : 0;
    h.speed_cms = gps.speed.isValid() ? (uint16_t)(gps.speed.mps() * 100) : 0;
  }
  sendToBridge(&h, sizeof(h));
  lastHealthMs = millis();
}

static void sendCmdAck(uint32_t seq, uint8_t status, uint8_t err) {
  SxCmdAck a = {};
  sxInit(a.h, SX_CMD_ACK, seq);
  a.status = status; a.error = err;
  sendToBridge(&a, sizeof(a));
}

static void handleCmd(const SxCmd &c) {
  uint32_t seq = c.h.seq;
  bool alertActive = level != SX_L_CLEAR;
  switch (c.cmd_type) {
    case SX_CMD_VIBRATION_TEST:
    case SX_CMD_BUZZER_TEST:
    case SX_CMD_IDENTIFY:
      if (alertActive) { sendCmdAck(seq, SX_ACK_REJECTED, SX_ERR_BUSY_ALERT_ACTIVE); return; }
      if (testKind != T_NONE) { sendCmdAck(seq, SX_ACK_REJECTED, SX_ERR_BUSY_ACTUATOR); return; }
      testKind = c.cmd_type == SX_CMD_VIBRATION_TEST ? T_VIBRATION : c.cmd_type == SX_CMD_BUZZER_TEST ? T_BUZZER : T_IDENTIFY;
      testPower = c.value > 0 && c.value <= 100 ? c.value : 60;
      testEnd = millis() + c.duration_ms;
      testSeq = seq;
      sendCmdAck(seq, SX_ACK_ACCEPTED, SX_ERR_NONE);
      break;
    case SX_CMD_SET_MUTE:
      muted = c.value != 0;
      sendCmdAck(seq, SX_ACK_COMPLETED, SX_ERR_NONE);
      break;
    case SX_CMD_REQUEST_STATUS:
      sendHealth();
      sendCmdAck(seq, SX_ACK_COMPLETED, SX_ERR_NONE);
      break;
    case SX_CMD_REBOOT:
      if (alertActive) { sendCmdAck(seq, SX_ACK_REJECTED, SX_ERR_BUSY_ALERT_ACTIVE); return; }
      sendCmdAck(seq, SX_ACK_ACCEPTED, SX_ERR_NONE);
      sendCmdAck(seq, SX_ACK_COMPLETED, SX_ERR_NONE);
      delay(500);
      esp_restart();
      break;
    default:
      sendCmdAck(seq, SX_ACK_REJECTED, SX_ERR_UNSUPPORTED_TYPE);
  }
}

static void drainRx() {
  RxItem it;
  while (xQueueReceive(rxQueue, &it, 0) == pdTRUE) {
    uint8_t type = ((SxHeader *)it.data)->type;
    if (type == SX_HELLO_ACK && sxValid(it.data, it.len, SX_HELLO_ACK, sizeof(SxHelloAck))) {
      const SxHelloAck *a = (const SxHelloAck *)it.data;
      lastAckMs = millis();
      if (linkState == L_SEARCH) {
        memcpy(bridgeMac, a->bridge_mac, 6);
        esp_wifi_set_channel(a->channel, WIFI_SECOND_CHAN_NONE);
        if (esp_now_is_peer_exist(bridgeMac)) esp_now_del_peer(bridgeMac);
        esp_now_peer_info_t p = {};
        memcpy(p.peer_addr, bridgeMac, 6);
        p.channel = 0;
        p.encrypt = false;
        if (esp_now_add_peer(&p) == ESP_OK) {
          linkState = L_LINKED;
          Serial.printf("[link] terhubung ke jembatan, channel %u\n", a->channel);
          sendEvent(SX_EV_BOOT, 0, 0, 0, 0);
          sendHealth();
        }
      }
    } else if (type == SX_CMD && sxValid(it.data, it.len, SX_CMD, sizeof(SxCmd))) {
      handleCmd(*(const SxCmd *)it.data);
    }
  }
}

static void linkTask(uint32_t now) {
  if (linkState == L_SEARCH) {
    if (now - lastHelloMs >= 250) {
      lastHelloMs = now;
      scanChannel = scanChannel >= 13 ? 1 : scanChannel + 1;
      esp_wifi_set_channel(scanChannel, WIFI_SECOND_CHAN_NONE);
      sendHello(BROADCAST);
    }
  } else {
    if (now - lastHelloMs >= KEEPALIVE_MS) { lastHelloMs = now; sendHello(bridgeMac); }
    if (now - lastAckMs > LINK_TIMEOUT_MS) startSearch();
  }
}

// ---------- Sensor & level ----------
static uint8_t classify(int32_t d) {
  if (d <= TH_DANGER) return SX_L_DANGER;
  if (d <= TH_WARNING) return SX_L_WARNING;
  if (d <= TH_CAUTION) return SX_L_CAUTION;
  return SX_L_CLEAR;
}

static void changeLevel(uint8_t to) {
  uint8_t from = level;
  level = to;
  pendingCount = 0;
  pendingDir = 0;
  Serial.printf("[level] %u -> %u (%ld mm)\n", from, to, (long)distance);
  sendEvent(SX_EV_ALERT_LEVEL_CHANGED, from, to, 0, 0);
}

static void updateLevel(int32_t d) {
  uint8_t raw = classify(d);
  uint8_t target = level;
  if (raw > level) target = raw;                                   // mendekat
  else if (raw < level) { uint8_t down = classify(d - HYSTERESIS); if (down < level) target = down; }
  if (target == level) { pendingCount = 0; pendingDir = 0; return; }
  int8_t dir = target > level ? 1 : -1;
  if (dir != pendingDir) { pendingDir = dir; pendingCount = 0; }
  pendingCount++;
  if (pendingCount >= (dir > 0 ? ESCALATE_N : DEESCALATE_N)) changeLevel(target);
}

static uint8_t mapQuality(uint8_t rs) {
  switch (rs) {
    case 0: return SX_Q_VALID;
    case 2: case 12: return SX_Q_NO_TARGET;
    case 1: case 3: case 4: case 7: case 8: case 9: case 11: return SX_Q_UNRELIABLE;
    default: return SX_Q_ERROR;
  }
}

static void initSensor() {
  lastInitTry = millis();
  sensor.setTimeout(200);
  if (!sensor.init()) { sensorOk = false; sensorState = 2; return; }
  sensor.setDistanceMode(VL53L1X::Long);
  sensor.setMeasurementTimingBudget(50000);
  sensor.startContinuous(100);
  sensorOk = true;
  sensorState = 0;
  lastValidMs = millis();
  Serial.println("[sensor] VL53L1X siap");
}

static void sensorTask(uint32_t now) {
  if (!sensorOk) {
    if (now - lastInitTry > 2000) initSensor();
  } else if (sensor.dataReady()) {
    sensor.read(false);
    rangeStatus = (uint8_t)sensor.ranging_data.range_status;
    quality = mapQuality(rangeStatus);
    lastSampleMs = now;
    if (quality == SX_Q_VALID) {
      distance = sensor.ranging_data.range_mm;
      lastValidMs = now;
      if (faultReported) { faultReported = false; sensorState = 0; sendEvent(SX_EV_SENSOR_RECOVERED, 0, 0, 0, 0); }
      if (level == SX_L_SENSOR_FAULT) level = SX_L_CLEAR;
      updateLevel(distance);
    } else if (quality == SX_Q_NO_TARGET) {
      distance = -1;
      lastValidMs = now;
      updateLevel(100000);  // tidak ada pantulan = tidak ada rintangan di jangkauan
    } else {
      distance = -1;        // unreliable: pertahankan level terakhir
    }
  }

  bool stale = sensorOk && (now - lastValidMs > FAULT_TIMEOUT_MS) && (now - lastValidMs > UNRELIABLE_HOLD_MS);
  if ((!sensorOk && now > 3000) || stale) {
    if (level != SX_L_SENSOR_FAULT) {
      uint8_t from = level;
      level = SX_L_SENSOR_FAULT;
      distance = -1;
      quality = SX_Q_ERROR;
      if (sensorOk) sensorState = 1;
      if (!faultReported) { faultReported = true; sendEvent(SX_EV_SENSOR_FAULT, from, SX_L_SENSOR_FAULT, 0, 0); }
    }
  }
}

// ---------- Aktuator ----------
static void actuatorTask(uint32_t now) {
  // Uji aktuator berhenti bila alert lokal aktif; alert lokal selalu menang.
  if (testKind != T_NONE && (level != SX_L_CLEAR || (int32_t)(now - testEnd) >= 0)) {
    bool done = level == SX_L_CLEAR;
    testKind = T_NONE;
    setMotor(0); setBuzzer(false);
    if (done) sendCmdAck(testSeq, SX_ACK_COMPLETED, SX_ERR_NONE);
    else sendCmdAck(testSeq, SX_ACK_FAILED, SX_ERR_BUSY_ALERT_ACTIVE);
  }

  const Step *want = nullptr; uint8_t n = 0, power = 0;
  bool useMotor = true, useBuzzer = true;
  if (level == SX_L_DANGER) { want = P_CONT; n = 1; power = PWR_DANGER; }
  else if (level == SX_L_WARNING) { want = P_FAST; n = 2; power = PWR_WARNING; }
  else if (level == SX_L_CAUTION) { want = P_SLOW; n = 2; power = PWR_CAUTION; }
  else if (level == SX_L_SENSOR_FAULT) { want = P_FAULT; n = 4; power = 60; }
  else if (testKind == T_VIBRATION) { want = P_CONT; n = 1; power = testPower; useBuzzer = false; }
  else if (testKind == T_BUZZER) { want = P_CONT; n = 1; useMotor = false; }
  else if (testKind == T_IDENTIFY) { want = P_IDENT; n = 2; power = 80; }

  if (!want) { pat = nullptr; setMotor(0); setBuzzer(false); return; }
  if (want != pat) { pat = want; patLen = n; patIdx = 0; patNext = 0; }
  if ((int32_t)(now - patNext) >= 0) {
    const Step &s = pat[patIdx];
    setMotor(s.on && useMotor ? power : 0);
    // Mute hanya mematikan buzzer. Getaran bahaya tetap berjalan.
    setBuzzer(s.on && useBuzzer && !(muted && level != SX_L_SENSOR_FAULT && testKind == T_NONE));
    patNext = now + s.ms;
    patIdx = (patIdx + 1) % patLen;
  }
}

// ---------- Sentuh ----------
static void touchTask(uint32_t now) {
  static bool down = false;
  static uint32_t downAt = 0;
  bool t = digitalRead(PIN_TOUCH) == HIGH;
  if (t && !down) { down = true; downAt = now; }
  else if (!t && down) {
    down = false;
    uint32_t dur = now - downAt;
    if (dur >= HOLD_MIN_MS) {
      sendEvent(SX_EV_TOUCH, 0, 0, SX_G_LONG_PRESS, dur);
      sendHealth();
    } else if (dur >= 30 && dur <= TAP_MAX_MS) {
      muted = !muted;
      sendEvent(SX_EV_TOUCH, 0, 0, SX_G_TAP, dur);
      Serial.printf("[touch] tap, muted=%d\n", muted);
    }
  }
}

// ---------- Kirim berkala ----------
static void reportTask(uint32_t now) {
  if (linkState != L_LINKED) return;
  if (now - lastTelemetryMs >= TELEMETRY_MS) {
    lastTelemetryMs = now;
    SxTelemetry t = {};
    sxInit(t.h, SX_TELEMETRY, ++telemetrySeq);
    t.boot_id = bootId;
    t.uptime_ms = now;
    t.distance_mm = distance;
    t.range_status = rangeStatus;
    t.quality = quality;
    t.alert_level = level;
    t.touch = digitalRead(PIN_TOUCH) == HIGH;
    t.muted = muted;
    sendToBridge(&t, sizeof(t));
  }
  if (now - lastHealthMs >= HEALTH_MS) sendHealth();
}

// ---------- setup / loop ----------
void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("\n=== SIGHTX C3 UNIT " FW_VERSION " ===");
  Serial.printf("Reset reason: %d\n", (int)esp_reset_reason());

  bootId = esp_random();

  // Watchdog: loop() harus memanggil esp_task_wdt_reset() < 5 detik (Modul Watchdog).
  esp_task_wdt_config_t wdt = {.timeout_ms = WDT_TIMEOUT_MS, .idle_core_mask = 0, .trigger_panic = true};
  if (esp_task_wdt_init(&wdt) == ESP_ERR_INVALID_STATE) esp_task_wdt_reconfigure(&wdt);
  if (esp_task_wdt_status(NULL) == ESP_ERR_NOT_FOUND) esp_task_wdt_add(NULL);

  pinMode(PIN_TOUCH, INPUT_PULLDOWN);
  pinMode(PIN_BUZZER, OUTPUT);
  setBuzzer(false);
  ledcAttach(PIN_MOTOR, 1000, 8);
  setMotor(0);

  Wire.begin(PIN_SDA, PIN_SCL);
  Wire.setClock(400000);
  initSensor();

  Serial1.begin(9600, SERIAL_8N1, PIN_GPS_RX, PIN_GPS_TX);

  rxQueue = xQueueCreate(8, sizeof(RxItem));
  WiFi.mode(WIFI_STA);
  WiFi.disconnect();
  Serial.printf("MAC unit: %s\n", WiFi.macAddress().c_str());
  if (esp_now_init() != ESP_OK) { Serial.println("ESP-NOW gagal init"); delay(2000); esp_restart(); }
  esp_now_register_recv_cb(onEspNowRecv);
  esp_now_peer_info_t b = {};
  memcpy(b.peer_addr, BROADCAST, 6);
  b.channel = 0;
  b.encrypt = false;
  esp_now_add_peer(&b);
  Serial.println("[link] mencari jembatan ...");
}

void loop() {
  esp_task_wdt_reset();
  uint32_t now = millis();

  while (Serial1.available()) gps.encode(Serial1.read());

  sensorTask(now);
  actuatorTask(now);
  touchTask(now);
  drainRx();
  linkTask(now);
  reportTask(now);
  delay(2);
}
