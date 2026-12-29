// When to water, and when to stop. No Arduino code in here, so the rules can be tested on a computer.
// The limits are the same as those of Raed, the garden robot in the simulation.
#pragma once
#include <stdint.h>

#ifndef SOAK_MS
#define SOAK_MS 60000UL                      // the water needs time to reach the sensor
#endif
const uint8_t  DRY = 35, ENOUGH = 65;        // start under 35 %, stop at 65 %
const uint32_t DOSE_MS = 2000;               // one dose: the pump runs for 2 seconds
const uint32_t REFILL_MS = 3000;             // the tank must have water for this long before work goes on
const uint8_t  MAX_DOSES = 10;               // never more than this before the soil is wet enough
const uint8_t  TRY_DOSES = 3, MIN_RISE = 5;  // after 3 doses the soil must be at least 5 % wetter
const uint8_t  BAD_READINGS = 5;             // this many bad readings in a row are a broken sensor

class Watering {
public:
  enum State : uint8_t { SOAKING, WAITING, PUMPING, TANK_EMPTY, STOPPED };
  enum Problem : uint8_t { NONE, BAD_SENSOR, NOT_WETTER, TOO_MUCH };

  // doses and problem are from before the power went off. So a restart cannot get around the limits.
  void begin(uint32_t now, uint8_t savedDoses, uint8_t savedProblem) {
    doses = savedDoses; tried = 0; bad = 0;
    problem = savedProblem <= TOO_MUCH ? (Problem) savedProblem : NONE;
    go(problem ? STOPPED : SOAKING, now);
  }

  // Call it about 10 times a second. level: water in the soil in %, or -1 when the sensor gives no sense.
  void step(uint32_t now, int level, bool tankHasWater, bool buttonPressed) {
    if (state == STOPPED) {                  // only a person can start it again
      if (buttonPressed) { problem = NONE; doses = tried = bad = 0; go(WAITING, now); }
      return;
    }
    if (!tankHasWater) { go(TANK_EMPTY, now); return; }          // a pump without water breaks
    if (state == TANK_EMPTY) { if (now - since >= REFILL_MS) go(SOAKING, now); return; }
    if (state == PUMPING) { if (now - since >= DOSE_MS) go(SOAKING, now); return; }
    if (state == SOAKING && now - since < SOAK_MS) return;

    if (level < 0) { if (++bad >= BAD_READINGS) stop(BAD_SENSOR, now); return; }
    bad = 0;
    if (level >= ENOUGH || (doses == 0 && level >= DRY)) { doses = tried = 0; go(WAITING, now); return; }
    if (doses >= MAX_DOSES) { stop(TOO_MUCH, now); return; }
    if (tried == 0) before = level;
    else if (tried >= TRY_DOSES && level < before + MIN_RISE) { stop(NOT_WETTER, now); return; }
    doses++; tried++;
    go(PUMPING, now);
  }

  bool pumpOn() const { return state == PUMPING; }
  State state = SOAKING;
  Problem problem = NONE;
  uint8_t doses = 0;                         // since the soil was last wet enough

private:
  void go(State s, uint32_t now) { state = s; since = now; }
  void stop(Problem p, uint32_t now) { problem = p; go(STOPPED, now); }
  uint32_t since = 0;
  uint8_t tried = 0, bad = 0;                // tried: doses since the start or the last restart
  int before = 0;
};
