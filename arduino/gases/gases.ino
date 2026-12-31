// A model of the medical gas panel: line pressure, two banks of cylinders, alarm with a silence button. Board: Arduino Uno.
// Three knobs stand for the pressure sensors, two lights for the valves. NO REAL GAS. Wiring: README.md in this folder. The rules: rules.h.
#include <EEPROM.h>
#include <avr/wdt.h>
#include "rules.h"

const uint8_t BUZZER = 3, BUTTON = 4, LEFT_VALVE = 5, RIGHT_VALVE = 6, GREEN = 8, YELLOW = 9, RED = 10, LINE = A0, LEFT = A1, RIGHT = A2;
GasPanel panel;
uint32_t lastStep = 0, lastLine = 0;
uint8_t held = 0;

// The usual industrial sensor: 0.5 V is no pressure, 4.5 V is the most. Outside of that: cable out or broken.
float readBar(uint8_t pin, float most) {
  uint16_t sum = 0;
  for (uint8_t i = 0; i < 16; i++) sum += analogRead(pin);
  float volts = sum / 16.0 * 5 / 1024;
  if (volts < 0.25 || volts > 4.75) return -1;
  return constrain((volts - 0.5) / 4 * most, 0, most);
}

void printBar(const __FlashStringHelper* name, float bar, uint8_t digits) {
  Serial.print(name); if (bar < 0) Serial.print('?'); else Serial.print(bar, digits); Serial.print(F(" bar, "));
}

void printLine(float line, float left, float right) {
  printBar(F("line "), line, 1); printBar(F("left "), left, 0); printBar(F("right "), right, 0);
  if (panel.alarms & GasPanel::TOO_LOW) Serial.println(F("ALARM: pressure too low"));
  else if (panel.alarms & GasPanel::TOO_HIGH) Serial.println(F("ALARM: pressure too high"));
  else if (panel.alarms & GasPanel::BOTH_EMPTY) Serial.println(F("ALARM: both banks empty"));
  else if (panel.alarms & GasPanel::LINE_CABLE) Serial.println(F("ALARM: line sensor, check the cable"));
  else if (panel.reserveEmpty) Serial.println(panel.active ? F("change the left cylinders") : F("change the right cylinders"));
  else Serial.println(panel.active ? F("normal, right bank in use") : F("normal, left bank in use"));
}

void setup() {
  const uint8_t outputs[] = { BUZZER, LEFT_VALVE, RIGHT_VALVE, GREEN, YELLOW, RED };
  for (uint8_t pin : outputs) pinMode(pin, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);
  Serial.begin(9600);
  uint8_t bank = EEPROM.read(0) == 1;
  digitalWrite(bank ? RIGHT_VALVE : LEFT_VALVE, HIGH);                   // the gas first
  digitalWrite(GREEN, HIGH); digitalWrite(YELLOW, HIGH); digitalWrite(RED, HIGH); digitalWrite(BUZZER, HIGH);
  delay(1000);                                                           // every light and the buzzer, to see that they work
  digitalWrite(BUZZER, LOW);
  panel.begin(millis(), bank);
  wdt_enable(WDTO_2S);
}

void loop() {
  uint32_t now = millis();
  if (now - lastStep < 100) return;
  lastStep = now;
  wdt_reset();

  float line = readBar(LINE, 10), left = readBar(LEFT, 250), right = readBar(RIGHT, 250);
  held = digitalRead(BUTTON) == LOW ? min(held + 1, 10) : 0;
  uint8_t alarms = panel.alarms, active = panel.active;
  panel.step(now, line, left, right, held == 2);
  digitalWrite(LEFT_VALVE, panel.valve(0, now));
  digitalWrite(RIGHT_VALVE, panel.valve(1, now));
  if (active != panel.active) EEPROM.update(0, panel.active);

  bool half = now % 600 < 300;
  digitalWrite(RED, panel.alarms && half);
  digitalWrite(BUZZER, panel.sound() && half);
  digitalWrite(YELLOW, panel.reserveEmpty);
  digitalWrite(GREEN, !panel.alarms && !panel.reserveEmpty);
  if (alarms != panel.alarms || active != panel.active || now - lastLine >= 2000) { lastLine = now; printLine(line, left, right); }
}
