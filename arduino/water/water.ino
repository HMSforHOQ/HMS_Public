// Watches the water of one ward: tank level, flow and floor. Closes the valve when something is wrong. Board: Arduino Uno.
// Wiring and first use: README.md in this folder. The rules: rules.h.
#include <EEPROM.h>
#include <avr/wdt.h>
#include "rules.h"

const uint8_t FLOW = 2, BUZZER = 3, BUTTON = 4, VALVE = 5, TRIG = 6, ECHO = 7, GREEN = 8, YELLOW = 9, RED = 10, PROBE_POWER = 12, PROBE = A0;
const int EMPTY_CM = 30, FULL_CM = 5;        // from the level sensor down to the water. Measure your own tank
const float PULSES_PER_LITRE = 450;          // from the data sheet of the YF-S201

struct Saved { uint16_t mark; uint8_t problem; uint32_t litres; };       // kept without power
const uint16_t MARK = 0x4831;
Saved saved;
WaterGuard guard;
TankWarning tank;
volatile uint32_t pulses = 0;
uint32_t lastStep = 0, lastFlow = 0, lastPulses = 0, countedPulses = 0;
float flow = 0, smooth = -1;
int level = -1;
uint8_t held = 0, noEcho = 0;

void onPulse() { pulses++; }

uint32_t readPulses() { noInterrupts(); uint32_t n = pulses; interrupts(); return n; }

// In %, or -1 when there is no echo.
int readLevel() {
  digitalWrite(TRIG, HIGH); delayMicroseconds(10); digitalWrite(TRIG, LOW);
  uint32_t us = pulseIn(ECHO, HIGH, 12000);                              // 12 ms is 2 metres, enough for a tank
  if (us == 0) { if (noEcho < 5) noEcho++; return noEcho >= 5 ? -1 : level; }      // one lost echo is normal
  noEcho = 0;
  float now = constrain((EMPTY_CM - us / 58.0) * 100 / (EMPTY_CM - FULL_CM), 0, 100);     // sound needs 58 us per cm, there and back
  smooth = level < 0 ? now : (smooth * 3 + now) / 4;                     // because of the waves
  return smooth + 0.5;
}

// The probe gets power only while it is read, so it does not rust. About 90: dry. Under 40: cable out. Over 300: wet.
int readProbe() {
  digitalWrite(PROBE_POWER, HIGH); delay(3);
  analogRead(PROBE); int raw = analogRead(PROBE);
  digitalWrite(PROBE_POWER, LOW);
  return raw;
}

void setup() {
  digitalWrite(VALVE, LOW); pinMode(VALVE, OUTPUT);                      // closed until we know more
  pinMode(BUZZER, OUTPUT); pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT); pinMode(PROBE_POWER, OUTPUT);
  pinMode(GREEN, OUTPUT); pinMode(YELLOW, OUTPUT); pinMode(RED, OUTPUT);
  pinMode(FLOW, INPUT_PULLUP); pinMode(BUTTON, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(FLOW), onPulse, FALLING);
  Serial.begin(9600);
  EEPROM.get(0, saved);
  if (saved.mark != MARK) saved = { MARK, 0, 0 };
  guard.begin(millis(), saved.problem);
  wdt_enable(WDTO_2S);                       // if the program hangs, the board restarts with the valve closed
}

void printLine(bool cable) {
  Serial.print(F("tank ")); if (level < 0) Serial.print('?'); else Serial.print(level);
  Serial.print(F("%, flow ")); Serial.print(flow, 1);
  Serial.print(F(" L/min, total ")); Serial.print(saved.litres + (readPulses() - countedPulses) / PULSES_PER_LITRE, 1); Serial.print(F(" L, "));
  switch (guard.problem) {
    case WaterGuard::LEAK: Serial.println(F("CLOSED: water on the floor")); return;
    case WaterGuard::BURST: Serial.println(F("CLOSED: too much flow, a pipe may be broken")); return;
    case WaterGuard::LONG_USE: Serial.println(F("CLOSED: water ran too long, a tap may be open")); return;
    case WaterGuard::VALVE_STUCK: Serial.println(F("VALVE DOES NOT CLOSE: close the hand valve")); return;
    default: break;
  }
  if (tank.low) Serial.println(F("tank low: fill it"));
  else if (cable) Serial.println(F("floor probe: check the cable"));
  else if (level < 0) Serial.println(F("level sensor: no echo"));
  else Serial.println(F("all good"));
}

void loop() {
  uint32_t now = millis();
  if (now - lastStep < 100) return;
  lastStep = now;
  wdt_reset();

  if (now - lastFlow >= 1000) {              // once a second: flow and level
    uint32_t n = readPulses();
    flow = (n - lastPulses) / PULSES_PER_LITRE * 60000.0 / (now - lastFlow);
    lastPulses = n; lastFlow = now;
    level = readLevel(); tank.step(level);
    uint32_t litres = (n - countedPulses) / 450;
    if (litres >= 10) { saved.litres += litres; countedPulses += litres * 450; EEPROM.put(0, saved); }     // every 10 litres: the memory wears out
  }
  int probe = readProbe();
  bool cable = probe < 40;
  held = digitalRead(BUTTON) == LOW ? min(held + 1, 10) : 0;
  WaterGuard::Problem before = guard.problem;
  guard.step(now, probe > 300, flow, held == 2);                         // held for two steps: a real press

  digitalWrite(VALVE, guard.valveOpen());    // the valve first, then the memory
  if (saved.problem != guard.problem) { saved.problem = guard.problem; EEPROM.put(0, saved); }

  bool half = now % 1000 < 500;
  uint8_t warning = tank.low ? 1 : cable ? 2 : level < 0 && now > 6000 ? 3 : 0;    // blinks of the yellow light
  uint16_t t = now % 3000;
  digitalWrite(RED, guard.problem && half);
  digitalWrite(BUZZER, guard.problem && half);
  digitalWrite(YELLOW, warning && t / 400 < warning && t % 400 < 200);
  digitalWrite(GREEN, !guard.problem && !warning);
  static uint32_t lastLine = 0;
  if (before != guard.problem || now - lastLine >= 2000) { lastLine = now; printLine(cable); }
}
