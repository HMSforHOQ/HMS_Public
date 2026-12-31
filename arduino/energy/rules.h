// Which loads may run. No Arduino code in here, so the rules can be tested on a computer.
// The essential load is wired past the board: no rule and no fault in here can switch it off.
#pragma once
#include <stdint.h>

#ifndef RETURN_MS
#define RETURN_MS 60000UL                    // a load comes back after a quiet minute
#endif
const float    LIMIT_A = 2.0;                // more than this for 2 seconds is too much
const float    ROOM = 0.9;                   // a load comes back only if everything then stays under 90 % of the limit
const float    LOW_V = 10.5, GOOD_V = 11.5;  // under 10.5 V the supply is weak: like a hospital on its generator
const uint32_t OVER_MS = 2000, LOW_MS = 1000, SETTLE_MS = 1000;

class LoadControl {
public:
  enum Group : uint8_t { NORMAL, COMFORT };  // comfort goes first and comes back last
  enum Problem : uint8_t { NONE, OVERLOAD, SUPPLY_LOW, BAD_SENSOR };

  void begin(uint32_t now) { on[0] = on[1] = false; drew[0] = drew[1] = 0; fineAt = lowAt = changedAt = now; quietAt = now; problem = NONE; measuring = -1; supplyLow = false; }

  // Call it about 10 times a second.
  void step(uint32_t now, float amps, float volts, bool sensorWorks) {
    if (volts >= LOW_V) lowAt = now;
    if (now - lowAt >= LOW_MS && !supplyLow) { supplyLow = true; on[0] = on[1] = false; measuring = -1; }
    if (supplyLow) {
      if (volts < GOOD_V) quietAt = now;
      if (now - quietAt < RETURN_MS) { problem = SUPPLY_LOW; return; }
      supplyLow = false; quietAt = now - RETURN_MS;
    }
    if (!sensorWorks) { problem = BAD_SENSOR; fineAt = quietAt = now; return; }    // blind: change nothing, call a person

    if (now - changedAt < SETTLE_MS) { fineAt = now; return; }           // let the current settle after a change
    if (measuring >= 0) { drew[measuring] = before > amps ? before - amps : 0; measuring = -1; }

    if (amps <= LIMIT_A) { fineAt = now; problem = NONE; }
    else {
      quietAt = now;
      if (now - fineAt < OVER_MS) return;
      if (on[COMFORT]) shed(COMFORT, amps, now);
      else if (on[NORMAL]) shed(NORMAL, amps, now);
      else problem = OVERLOAD;                                           // only the essential load is left
      return;
    }
    if (now - quietAt < RETURN_MS) return;
    for (uint8_t g = NORMAL; g <= COMFORT; g++) if (!on[g]) {            // one at a time, normal first
      if (amps + drew[g] <= LIMIT_A * ROOM) { on[g] = true; changedAt = now; }
      return;
    }
  }

  bool on[2] = { false, false };
  Problem problem = NONE;

private:
  void shed(uint8_t g, float amps, uint32_t now) { on[g] = false; before = amps; measuring = g; changedAt = quietAt = now; }
  uint32_t fineAt = 0, lowAt = 0, changedAt = 0, quietAt = 0;
  float drew[2] = { 0, 0 }, before = 0;      // drew: what a load took when it was switched off
  int8_t measuring = -1;
  bool supplyLow = false;
};
