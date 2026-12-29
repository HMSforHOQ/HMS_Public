// Waters one plant: a soil sensor, a small pump and a water tank. Board: Arduino Uno.
// Wiring and first use: README.md in this folder. The rules for watering: rules.h.
#include <EEPROM.h>
#include <avr/wdt.h>
#include "rules.h"

const uint8_t SENSOR = A0, FLOAT_SWITCH = 2, BUTTON = 4, PUMP = 5, GREEN = 8, BLUE = 9, RED = 10;

struct Saved { uint16_t mark; int dry, wet; uint8_t doses, problem; };   // kept without power
const uint16_t MARK = 0x4857;
Saved saved;
Watering watering;
uint32_t lastStep = 0, lastLine = 0;
uint8_t held = 0;

// A dry sensor gives the higher number. Less than 100 apart is a mistake.
bool calibrated() { return saved.wet > 0 && saved.dry - saved.wet >= 100; }

int readSensor() {
  long sum = 0;
  for (uint8_t i = 0; i < 16; i++) sum += analogRead(SENSOR);
  return sum / 16;
}

int toLevel(int raw) {
  if (raw < 100 || raw > 900) return -1;     // cable out, or a short circuit
  return constrain(map(raw, saved.dry, saved.wet, 0, 100), 0, 100);
}

void save() { EEPROM.put(0, saved); }        // writes only the bytes that changed

// The number of blinks of the red light. 0: no problem.
uint8_t blinks() {
  if (!calibrated()) return 5;
  if (watering.state == Watering::TANK_EMPTY) return 1;
  return watering.problem ? watering.problem + 1 : 0;
}

void printLine(int raw, int level) {
  Serial.print(F("raw ")); Serial.print(raw);
  if (calibrated() && level >= 0) { Serial.print(F(", soil ")); Serial.print(level); Serial.print('%'); }
  Serial.print(F(", "));
  switch (blinks()) {
    case 1: Serial.println(F("tank empty: fill it")); return;
    case 2: Serial.println(F("STOPPED: check the sensor cable, then press the button")); return;
    case 3: Serial.println(F("STOPPED: soil does not get wetter, check hose and sensor, then press the button")); return;
    case 4: Serial.println(F("STOPPED: too much water used, check the plant, then press the button")); return;
    case 5: Serial.println(F("not calibrated: send d with the sensor dry, then w with it in water")); return;
  }
  if (watering.state == Watering::PUMPING) { Serial.print(F("watering, dose ")); Serial.println(watering.doses); }
  else if (watering.state == Watering::SOAKING) Serial.println(F("waiting for the water to spread"));
  else Serial.println(F("ready"));
}

void calibrate(int raw) {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == 'd') { saved.dry = raw; Serial.print(F("dry = ")); }
    else if (c == 'w') { saved.wet = raw; Serial.print(F("wet = ")); }
    else continue;
    Serial.println(raw);
    save();
  }
}

void setup() {
  digitalWrite(PUMP, LOW); pinMode(PUMP, OUTPUT);                        // the pump first: off
  pinMode(GREEN, OUTPUT); pinMode(BLUE, OUTPUT); pinMode(RED, OUTPUT);
  pinMode(FLOAT_SWITCH, INPUT_PULLUP); pinMode(BUTTON, INPUT_PULLUP);
  Serial.begin(9600);
  EEPROM.get(0, saved);
  if (saved.mark != MARK) saved = { MARK, 0, 0, 0, 0 };
  watering.begin(millis(), saved.doses, saved.problem);
  wdt_enable(WDTO_2S);                       // if the program hangs, the board restarts with the pump off
}

void loop() {
  uint32_t now = millis();
  if (now - lastStep < 100) return;
  lastStep = now;
  wdt_reset();                               // only here: a clock that stands still is caught too

  int raw = readSensor(), level = toLevel(raw);
  calibrate(raw);
  bool tankHasWater = digitalRead(FLOAT_SWITCH) == LOW;                  // a broken cable counts as empty
  held = digitalRead(BUTTON) == LOW ? min(held + 1, 10) : 0;
  Watering::State before = watering.state;
  if (calibrated()) watering.step(now, level, tankHasWater, held == 2);  // held for two steps: a real press

  // Save first, then switch the pump on. So a dose always counts, even if the power goes off now.
  if (saved.doses != watering.doses || saved.problem != watering.problem) {
    saved.doses = watering.doses; saved.problem = watering.problem; save();
  }
  bool pump = calibrated() && watering.pumpOn();
  digitalWrite(PUMP, pump);
  digitalWrite(BLUE, pump);

  uint8_t n = blinks();
  uint16_t t = now % 3000;                   // n short blinks, then a pause
  digitalWrite(RED, n && t / 400 < n && t % 400 < 200);
  digitalWrite(GREEN, n == 0);

  if (before != watering.state || now - lastLine >= 2000) { lastLine = now; printLine(raw, level); }
}
