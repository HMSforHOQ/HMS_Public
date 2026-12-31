// The nurse call of one patient room: two beds, the bathroom cord and the button for the nurse. Board: Arduino Uno.
// A MODEL, not for real patients. Wiring: README.md in this folder. The rules: rules.h.
#include <avr/wdt.h>
#include "rules.h"

const uint8_t BED1 = 2, BED2 = 3, CORD = 4, PRESENCE = 5, BUZZER = 6, LIGHT1 = 8, LIGHT2 = 9, BATHROOM = 10, CORRIDOR = 11;
NurseCall room;
uint32_t lastStep = 0, lastLine = 0;
uint8_t held[4];

// True when the contact was the same for two steps, so a shaking contact is no call.
bool stable(uint8_t i, bool now) { held[i] = now ? min(held[i] + 1, 10) : 0; return held[i] >= 2; }

void printLine(uint32_t now) {
  if (!room.calls) { Serial.println(F("no calls")); return; }
  if (room.calls & NurseCall::BATHROOM) Serial.print(F("BATHROOM, "));
  if (room.calls & NurseCall::BED1) Serial.print(F("bed 1, "));
  if (room.calls & NurseCall::BED2) Serial.print(F("bed 2, "));
  if (room.calls & NurseCall::RESTART) Serial.print(F("power was off: check the room, "));
  Serial.println(room.late(now) ? F("LATE") : F("waiting"));
}

void setup() {
  const uint8_t inputs[] = { BED1, BED2, CORD, PRESENCE }, outputs[] = { BUZZER, LIGHT1, LIGHT2, BATHROOM, CORRIDOR };
  for (uint8_t pin : inputs) pinMode(pin, INPUT_PULLUP);
  for (uint8_t pin : outputs) pinMode(pin, OUTPUT);
  Serial.begin(9600);
  room.begin(millis());
  printLine(millis());
  wdt_enable(WDTO_2S);
}

void loop() {
  uint32_t now = millis();
  if (now - lastStep < 50) return;
  lastStep = now;
  wdt_reset();

  bool presence = stable(3, digitalRead(PRESENCE) == LOW) && held[3] == 2;         // one press, once
  uint8_t before = room.calls;
  // The cord opens its contact. So a broken cable is a call too, and not a silent room.
  room.step(now, stable(0, digitalRead(BED1) == LOW), stable(1, digitalRead(BED2) == LOW), stable(2, digitalRead(CORD) == HIGH), presence);
  if (room.answered) { Serial.print(F("nurse in the room after ")); Serial.print(room.waited / 1000); Serial.println(F(" s")); }

  bool fast = now % 400 < 200, slow = now % 1000 < 500, late = room.late(now), restart = room.calls & NurseCall::RESTART;
  digitalWrite(LIGHT1, room.calls & NurseCall::BED1);
  digitalWrite(LIGHT2, room.calls & NurseCall::BED2);
  digitalWrite(BATHROOM, room.urgent() && fast);
  digitalWrite(CORRIDOR, room.urgent() || late ? fast : restart ? slow : room.calls != 0);
  digitalWrite(BUZZER, room.calls && (room.urgent() || late ? fast : now % 5000 < 150));
  if (before != room.calls || now - lastLine >= 2000) { lastLine = now; printLine(now); }
}
