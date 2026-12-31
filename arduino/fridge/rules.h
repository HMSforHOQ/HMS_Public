// Watches a medicine fridge: 2 to 8 degrees. No Arduino code in here, so the rules can be tested on a computer.
#pragma once
#include <stdint.h>

#ifndef OUTSIDE_MS
#define OUTSIDE_MS 600000UL                  // 10 minutes too warm or too cold is an alarm
#endif
#ifndef DOOR_MS
#define DOOR_MS 60000UL                      // the door may be open for a minute
#endif
#ifndef SILENCE_MS
#define SILENCE_MS 1800000UL                 // the button keeps the buzzer quiet for 30 minutes
#endif
const float    COLDEST = 2.0, WARMEST = 8.0, FREEZING = 0.0;
const uint32_t FREEZE_MS = 5000;             // frost can destroy a vaccine: do not wait 10 minutes
const uint32_t SENSOR_MS = 2000;

class FridgeWatch {
public:
  enum Problem : uint8_t { NONE, TOO_WARM, TOO_COLD, FROST, BAD_SENSOR };

  // check: the medicine was in danger before the power went off, and nobody has looked at it yet.
  void begin(uint32_t now, bool savedCheck) { check = savedCheck; problem = NONE; coolAt = warmAt = noFrostAt = sensorAt = closedAt = now; silent = false; doorOpen = false; }

  // Call it about 10 times a second.
  void step(uint32_t now, float degrees, bool sensorWorks, bool door, bool buttonPressed) {
    if (sensorWorks) sensorAt = now;
    else degrees = 5;                                                    // unknown: the sensor alarm takes over
    if (degrees <= WARMEST) coolAt = now;
    if (degrees >= COLDEST) warmAt = now;
    if (degrees > FREEZING) noFrostAt = now;
    if (!door) closedAt = now;
    doorOpen = now - closedAt >= DOOR_MS;

    Problem was = problem;
    problem = now - sensorAt >= SENSOR_MS ? BAD_SENSOR : now - noFrostAt >= FREEZE_MS ? FROST
            : now - warmAt >= OUTSIDE_MS ? TOO_COLD : now - coolAt >= OUTSIDE_MS ? TOO_WARM : NONE;
    if (problem) check = true;               // stays when the temperature is good again
    if (problem && problem != was) silent = false;                       // a new problem is always heard
    if (buttonPressed) { if (problem) { silent = true; silentFrom = now; } else check = false; }
    if (silent && now - silentFrom >= SILENCE_MS) silent = false;
  }

  bool sound() const { return problem && !silent; }
  Problem problem = NONE;
  bool check = false, doorOpen = false;

private:
  uint32_t coolAt = 0, warmAt = 0, noFrostAt = 0, sensorAt = 0, closedAt = 0, silentFrom = 0;
  bool silent = false;
};
