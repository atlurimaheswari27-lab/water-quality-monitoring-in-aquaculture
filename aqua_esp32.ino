/* ESP32 water-quality node. Sends JSON to the Flask backend every 30 s.
   Libraries: OneWire, DallasTemperature.
   Calibrate every probe before trusting a value. A sensor you have not wired
   or calibrated is sent as null, and the website shows it as "No data".
   ESP32 ADC pins accept at most 3.3 V: use a voltage divider for 5 V modules. */
#include <WiFi.h>
#include <HTTPClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>

const char* WIFI_SSID  = "YOUR_WIFI";
const char* WIFI_PASS  = "YOUR_PASSWORD";
const char* SERVER_URL = "http://192.168.1.10:5000/api/readings";  // your computer's address
const char* DEVICE_KEY = "choose-a-secret";                        // same as the server

#define PIN_TEMP 4      // DS18B20 data (4.7k pull-up)
#define PIN_PH   34
#define PIN_DO   35
#define PIN_TURB 32
#define PIN_TRIG 5      // ultrasonic level sensor mounted above the water
#define PIN_ECHO 18     // through a voltage divider

// Set to true only after calibrating that probe.
const bool PH_CALIBRATED = false, DO_CALIBRATED = false, TURB_CALIBRATED = false, LEVEL_CALIBRATED = false;
// Calibration constants: replace with your own measurements.
const float PH_SLOPE = -5.70, PH_OFFSET = 21.34;   // pH = slope*V + offset (two buffer solutions)
const float DO_V_SAT = 1.60;                       // volts in air-saturated water
const float DO_SAT_MGL = 7.8;                      // saturation at calibration temperature
const float TURB_SLOPE = -100.0, TURB_OFFSET = 250.0;
const float SENSOR_HEIGHT_CM = 180, FULL_DEPTH_CM = 150;

OneWire oneWire(PIN_TEMP);
DallasTemperature tempSensor(&oneWire);

float volts(int pin) {
  uint32_t sum = 0;
  for (int i = 0; i < 20; i++) { sum += analogReadMilliVolts(pin); delay(10); }
  return sum / 20.0 / 1000.0;
}

float levelPercent() {
  digitalWrite(PIN_TRIG, LOW); delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  long us = pulseIn(PIN_ECHO, HIGH, 30000);
  if (us == 0) return NAN;
  float depth = SENSOR_HEIGHT_CM - us * 0.0343 / 2;
  return depth / FULL_DEPTH_CM * 100.0;
}

String field(const char* name, float v, bool ok) {
  return String("\"") + name + "\":" + ((ok && !isnan(v)) ? String(v, 3) : String("null"));
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  tempSensor.begin();
  WiFi.begin(WIFI_SSID, WIFI_PASS);
}

void loop() {
  tempSensor.requestTemperatures();
  float temp = tempSensor.getTempCByIndex(0);
  bool tempOk = temp != DEVICE_DISCONNECTED_C;
  float ph = PH_SLOPE * volts(PIN_PH) + PH_OFFSET;
  float dox = volts(PIN_DO) / DO_V_SAT * DO_SAT_MGL;   // add temperature compensation for field use
  float turb = max(0.0f, TURB_SLOPE * volts(PIN_TURB) + TURB_OFFSET);

  // Ammonia and chlorine need dedicated water probes with their own interface.
  // Do NOT use an MQ gas sensor: it measures air, not dissolved ammonia.
  String json = "{" + field("temp", temp, tempOk) + "," + field("ph", ph, PH_CALIBRATED) + "," +
                field("do", dox, DO_CALIBRATED) + "," + field("turb", turb, TURB_CALIBRATED) + "," +
                field("level", levelPercent(), LEVEL_CALIBRATED) + ",\"nh3\":null,\"cl\":null}";
  Serial.println(json);

  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(SERVER_URL);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-Device-Key", DEVICE_KEY);
    Serial.println(http.POST(json));
    http.end();
  } else {
    WiFi.reconnect();
  }
  delay(30000);
}
