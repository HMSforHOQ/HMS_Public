// Watches the temperature and the door of a medicine fridge. Board: Arduino Uno.
// Wiring and first use: README.md in this folder. The rules: rules.h.
#include <EEPROM.h>
#include <avr/wdt.h>
#include "rules.h"

const uint8_t DOOR = 2, BUZZER = 3, BUTTON = 4, GREEN = 8, YELLOW = 9, RED = 10, SENSOR = A0;
const float BETA = 3950, R25 = 10000, FIXED = 10000;                     // the thermistor, and the resistor above it

struct Saved { uint16_t mark; uint8_t check; float lowest, highest; };   // kept without power
const uint16_t MARK = 0x4633;
Saved saved;
FridgeWatch watch;
uint32_t lastStep = 0, lastLine = 0;
uint8_t held = 0;

void clearRange() { saved.lowest = 100; saved.highest = -100; }

void printLine(float t, bool works, bool door) {
  if (works) { Serial.print(t, 1); Serial.print(F(" C")); } else Serial.print(F("? C"));
  if (saved.highest > -100) { Serial.print(F(" (")); Serial.print(saved.lowest, 1); Serial.print(F(" to ")); Serial.print(saved.highest, 1); Serial.print(')'); }
  Serial.print(door ? F(", door open, ") : F(", door closed, "));
  switch (watch.problem) {
    case FridgeWatch::TOO_WARM: Serial.println(F("ALARM: too warm")); return;
    case FridgeWatch::TOO_COLD: Serial.println(F("ALARM: too cold")); return;
    case FridgeWatch::FROST: Serial.println(F("ALARM: frost")); return;
    case FridgeWatch::BAD_SENSOR: Serial.println(F("ALARM: sensor, check the cable")); return;
    default: break;
  }
  if (watch.doorOpen) Serial.println(F("close the door"));
  else if (watch.check) Serial.println(F("check the medicine, then press the button"));
  else Serial.println(F("good"));
}

void setup() {
  pinMode(BUZZER, OUTPUT); pinMode(GREEN, OUTPUT); pinMode(YELLOW, OUTPUT); pinMode(RED, OUTPUT);
  pinMode(DOOR, INPUT_PULLUP); pinMode(BUTTON, INPUT_PULLUP);
  Serial.begin(9600);
  EEPROM.get(0, saved);
  if (saved.mark != MARK) { saved.mark = MARK; saved.check = 0; clearRange(); }
  watch.begin(millis(), saved.check == 1);
  wdt_enable(WDTO_2S);
}

void loop() {
  uint32_t now = millis();
  if (now - lastStep < 100) return;
  lastStep = now;
  wdt_reset();

  uint16_t sum = 0;
  for (uint8_t i = 0; i < 32; i++) sum += analogRead(SENSOR);
  float raw = sum / 32.0, r = FIXED * raw / (1024 - raw);
  bool works = raw > 50 && raw < 970;                                    // outside: cable out, or a short circuit
  float t = works ? 1 / (log(r / R25) / BETA + 1 / 298.15) - 273.15 : 0;
  bool door = digitalRead(DOOR) == HIGH;                                 // a broken cable counts as open

  while (Serial.available()) if (Serial.read() == 'r') { clearRange(); EEPROM.put(0, saved); Serial.println(F("lowest and highest cleared")); }
  held = digitalRead(BUTTON) == LOW ? min(held + 1, 10) : 0;
  FridgeWatch::Problem before = watch.problem;
  watch.step(now, t, works, door, held == 2);

  bool changed = saved.check != watch.check;
  saved.check = watch.check;
  if (works && t <= saved.lowest - 0.3) { saved.lowest = t; changed = true; }      // steps of 0.3: the memory wears out
  if (works && t >= saved.highest + 0.3) { saved.highest = t; changed = true; }
  if (changed) EEPROM.put(0, saved);

  bool half = now % 1000 < 500, chirp = now % 3000 < 100;
  digitalWrite(RED, watch.problem && half);
  digitalWrite(BUZZER, (watch.sound() && half) || (watch.doorOpen && !watch.problem && chirp));
  digitalWrite(YELLOW, watch.doorOpen ? half : watch.check);
  digitalWrite(GREEN, !watch.problem && !watch.check && !watch.doorOpen);
  if (before != watch.problem || now - lastLine >= 2000) { lastLine = now; printLine(t, works, door); }
}
