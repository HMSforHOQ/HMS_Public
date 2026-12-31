// Measures a small 12 V network and switches off the less important loads when it is too much. Board: Arduino Uno.
// ONLY for 12 V. Never connect this to the mains. Wiring and first use: README.md in this folder. The rules: rules.h.
#include <EEPROM.h>
#include <avr/wdt.h>
#include "rules.h"

const uint8_t BUZZER = 3, BUTTON = 4, NORMAL_LOAD = 5, COMFORT_LOAD = 6, GREEN = 8, YELLOW = 9, RED = 10, CURRENT = A0, VOLTAGE = A1;
const float VOLTS_PER_AMP = 0.185;           // ACS712 for 5 A. For 20 A: 0.100
const float DIVIDER = 4.0;                   // 30 kOhm and 10 kOhm: 12 V becomes 3 V

struct Saved { uint16_t mark; float zero; uint32_t wh; };                // kept without power
const uint16_t MARK = 0x4532;
Saved saved;
LoadControl control;
uint32_t lastStep = 0, lastLine = 0, silentUntil = 0;
float wh = 0, amps = 0;
uint8_t held = 0;

float average(uint8_t pin) {
  uint32_t sum = 0;
  for (uint8_t i = 0; i < 64; i++) sum += analogRead(pin);
  return sum / 64.0;
}

void printLine(float volts) {
  Serial.print(volts, 1); Serial.print(F(" V, ")); Serial.print(amps, 2); Serial.print(F(" A, "));
  Serial.print(volts * amps, 1); Serial.print(F(" W, ")); Serial.print(saved.wh + wh, 2); Serial.print(F(" Wh, "));
  switch (control.problem) {
    case LoadControl::OVERLOAD: Serial.println(F("TOO MUCH: only the essential load is left, switch something off")); return;
    case LoadControl::SUPPLY_LOW: Serial.println(F("weak supply: only the essential load runs")); return;
    case LoadControl::BAD_SENSOR: Serial.println(F("CURRENT SENSOR: check the cable")); return;
    default: break;
  }
  if (control.on[0] && control.on[1]) Serial.println(F("all loads on"));
  else if (control.on[0]) Serial.println(F("comfort load off"));
  else Serial.println(F("normal and comfort loads off"));
}

void setup() {
  digitalWrite(NORMAL_LOAD, LOW); digitalWrite(COMFORT_LOAD, LOW); pinMode(NORMAL_LOAD, OUTPUT); pinMode(COMFORT_LOAD, OUTPUT);
  pinMode(BUZZER, OUTPUT); pinMode(GREEN, OUTPUT); pinMode(YELLOW, OUTPUT); pinMode(RED, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);
  Serial.begin(9600);
  EEPROM.get(0, saved);
  if (saved.mark != MARK) saved = { MARK, 512, 0 };
  control.begin(millis());
  wdt_enable(WDTO_2S);
}

void loop() {
  uint32_t now = millis();
  if (now - lastStep < 100) return;
  float hours = (now - lastStep) / 3600000.0;
  lastStep = now;
  wdt_reset();

  float raw = average(CURRENT), volts = average(VOLTAGE) * 5.0 / 1024 * DIVIDER;
  bool sensorWorks = raw > 250 && raw < 774;                             // outside: cable out, or more than 6 A
  amps = sensorWorks ? max(0.0, (raw - saved.zero) * 5.0 / 1024 / VOLTS_PER_AMP) : 0;
  if (amps < 0.05) amps = 0;                                             // noise
  while (Serial.available()) {
    char c = Serial.read();
    if (c == 'z' && raw > 450 && raw < 574) { saved.zero = raw; EEPROM.put(0, saved); Serial.println(F("zero saved")); }
    if (c == 'r') { saved.wh = 0; wh = 0; EEPROM.put(0, saved); Serial.println(F("energy set to 0")); }
  }
  wh += volts * amps * hours;
  if (wh >= 10) { saved.wh += 10; wh -= 10; EEPROM.put(0, saved); }      // every 10 Wh: the memory wears out

  LoadControl::Problem before = control.problem;
  bool n = control.on[0], c = control.on[1];
  control.step(now, amps, volts, sensorWorks);
  digitalWrite(NORMAL_LOAD, control.on[0]);
  digitalWrite(COMFORT_LOAD, control.on[1]);

  held = digitalRead(BUTTON) == LOW ? min(held + 1, 10) : 0;
  if (control.problem != before) silentUntil = now;                      // a new problem makes a sound again
  if (held == 2) silentUntil = now + 600000UL;                           // quiet for 10 minutes
  bool alarm = control.problem == LoadControl::OVERLOAD || control.problem == LoadControl::BAD_SENSOR, half = now % 1000 < 500;
  digitalWrite(RED, alarm && half);
  digitalWrite(BUZZER, alarm && half && (int32_t)(now - silentUntil) >= 0);
  digitalWrite(YELLOW, !alarm && !(control.on[0] && control.on[1]));
  digitalWrite(GREEN, !alarm && control.on[0] && control.on[1]);

  if (before != control.problem || n != control.on[0] || c != control.on[1] || now - lastLine >= 2000) { lastLine = now; printLine(volts); }
}
