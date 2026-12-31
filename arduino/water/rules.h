// When to close the water valve. No Arduino code in here, so the rules can be tested on a computer.
#pragma once
#include <stdint.h>

#ifndef LONG_USE_MS
#define LONG_USE_MS 1800000UL                // 30 minutes without a break: a tap that somebody forgot
#endif
const float    MIN_FLOW = 1.0, BURST_FLOW = 8.0;   // litres per minute. The sensor cannot see less than 1
const uint32_t LEAK_MS = 2000;               // the floor must be wet for this long, a splash does not count
const uint32_t BURST_MS = 5000;              // this much flow for 5 seconds is a broken pipe
const uint32_t BREAK_MS = 5000;              // no water for 5 seconds ends one use
const uint32_t STUCK_MS = 5000;              // water still runs this long after the valve was closed

class WaterGuard {
public:
  enum Problem : uint8_t { NONE, LEAK, BURST, LONG_USE, VALVE_STUCK };

  // The problem from before the power went off. So a restart does not open the valve.
  void begin(uint32_t now, uint8_t saved) {
    problem = saved <= VALVE_STUCK ? (Problem) saved : NONE;
    dryAt = calmAt = noFlowAt = closedAt = useFrom = now; inUse = false;
  }

  // Call it about 10 times a second. flow: litres per minute.
  void step(uint32_t now, bool floorWet, float flow, bool buttonPressed) {
    if (buttonPressed && problem && !floorWet) { begin(now, NONE); return; }    // only a person can open it again, on a dry floor
    if (!floorWet) dryAt = now;
    if (flow < BURST_FLOW) calmAt = now;
    if (problem) {                                                        // the valve is closed
      if (flow < MIN_FLOW) closedAt = now;
      else if (now - closedAt >= STUCK_MS) problem = VALVE_STUCK;
      return;
    }
    if (flow < MIN_FLOW) { if (now - noFlowAt >= BREAK_MS) inUse = false; }
    else { if (!inUse) { inUse = true; useFrom = now; } noFlowAt = now; }

    if (now - dryAt >= LEAK_MS) close(LEAK, now);
    else if (now - calmAt >= BURST_MS) close(BURST, now);
    else if (inUse && now - useFrom >= LONG_USE_MS) close(LONG_USE, now);
  }

  bool valveOpen() const { return problem == NONE; }
  Problem problem = NONE;

private:
  void close(Problem p, uint32_t now) { problem = p; closedAt = now; }
  uint32_t dryAt = 0, calmAt = 0, noFlowAt = 0, closedAt = 0, useFrom = 0;
  bool inUse = false;
};

// The tank warning comes under 20 % and goes over 25 %, so it does not flicker on the waves.
class TankWarning {
public:
  void step(int level) { if (level < 0) return; if (level < 20) low = true; else if (level > 25) low = false; }
  bool low = false;
};
