// The gas panel: alarms, and the change from one bank of cylinders to the other. A MODEL, not for real gas.
// No Arduino code in here, so the rules can be tested on a computer.
#pragma once
#include <stdint.h>

#ifndef SILENCE_MS
#define SILENCE_MS 900000UL                  // the button keeps the buzzer quiet for 15 minutes
#endif
const float    LINE_LOW = 3.2, LINE_HIGH = 4.8;    // bar: 4 bar, 20 % less or more
const float    BACK = 0.1;                   // the pressure must come back this far before the alarm ends
const float    EMPTY_BAR = 15, USABLE_BAR = 20;    // a bank under 15 is empty, a bank from 20 can take over
const uint32_t HOLD_MS = 1000;               // shorter than this is no alarm
const uint32_t OVERLAP_MS = 1000;            // the new valve opens first, then the old one closes

class GasPanel {
public:
  enum Alarm : uint8_t { TOO_LOW = 1, TOO_HIGH = 2, LINE_CABLE = 4, BOTH_EMPTY = 8 };

  void begin(uint32_t now, uint8_t savedBank) {
    active = savedBank == 1; alarms = silenced = 0; changedAt = now - OVERLAP_MS; bankAt = now;
    for (uint8_t i = 0; i < 4; i++) since[i] = now;
  }

  // Call it about 10 times a second. In bar, or -1 when the sensor gives no sense.
  void step(uint32_t now, float line, float left, float right, bool buttonPressed) {
    float bank[2] = { left, right };
    if (bank[active] >= EMPTY_BAR) bankAt = now;                         // an unknown bank (-1) counts as empty
    else if (now - bankAt >= HOLD_MS && bank[!active] >= USABLE_BAR) { active = !active; changedAt = bankAt = now; }
    uint8_t was = alarms;
    set(0, now, line >= 0 && line < LINE_LOW + (alarms & TOO_LOW ? BACK : 0));
    set(1, now, line > LINE_HIGH - (alarms & TOO_HIGH ? BACK : 0));
    set(2, now, line < 0);
    set(3, now, left < EMPTY_BAR && right < EMPTY_BAR);
    reserveEmpty = bank[!active] < USABLE_BAR;

    if (alarms & ~was) silenced = 0;                                     // a new alarm is always heard
    if (buttonPressed && alarms) { silenced = 1; silentFrom = now; }
    if (silenced && now - silentFrom >= SILENCE_MS) silenced = 0;
  }

  bool valve(uint8_t bank, uint32_t now) const { return bank == active || now - changedAt < OVERLAP_MS; }
  bool sound() const { return alarms && !silenced; }
  uint8_t active = 0, alarms = 0;            // active: 0 left, 1 right
  bool reserveEmpty = false;

private:
  void set(uint8_t i, uint32_t now, bool bad) {
    if (!bad) { since[i] = now; alarms &= ~(1 << i); }
    else if (now - since[i] >= HOLD_MS) alarms |= 1 << i;
  }
  uint32_t since[4] = { 0, 0, 0, 0 }, changedAt = 0, bankAt = 0, silentFrom = 0;
  uint8_t silenced = 0;
};
