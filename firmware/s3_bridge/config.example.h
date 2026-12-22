// Salin file ini menjadi config.h lalu isi. config.h TIDAK ikut git.
#pragma once

#define WIFI_SSID   "NAMA_WIFI"
#define WIFI_PASS   "PASSWORD_WIFI"

// Broker Mosquitto (server teman). Isi sesuai yang diberikan.
#define MQTT_HOST   "192.168.0.10"
#define MQTT_PORT   1883
#define MQTT_USER   ""   // kosongkan bila broker tanpa login
#define MQTT_PASS   ""

// device_id yang dipakai di topik: sightx/v1/devices/{DEVICE_ID}/...
#define DEVICE_ID   "sightx-01"
