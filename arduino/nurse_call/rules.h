// The calls of one patient room: two beds and the bathroom. No Arduino code in here, so the rules can be tested on a computer.
#pragma once
#include <stdint.h>

#ifndef LATE_MS
#define LATE_MS 180000UL                     // a call that waits longer than 3 minutes gets louder
#endif

class NurseCall {
public:
  enum Call : uint8_t { BED1 = 1, BED2 = 2, BATHROOM = 4, RESTART = 8 };

  // Calls are lost without power. So after a restart the room itself is a call: somebody has to look.
  void begin(uint32_t now) { calls = RESTART; first = now; answered = false; }

  // Call it about 20 times a second. presence: the nurse presses the button in the room.
  void step(uint32_t now, bool bed1, bool bed2, bool cordPulled, bool presence) {
    answered = false;
    if (presence && calls) { waited = now - first; calls = 0; answered = true; }
    uint8_t in = (bed1 ? BED1 : 0) | (bed2 ? BED2 : 0) | (cordPulled ? BATHROOM : 0);
    if (in && !calls) first = now;
    calls |= in;                             // a call stays until the nurse is in the room
  }

  bool urgent() const { return calls & BATHROOM; }
  bool late(uint32_t now) const { return calls && now - first >= LATE_MS; }
  uint8_t calls = 0;
  bool answered = false;                     // true for one step
  uint32_t waited = 0;                       // how long the last call waited

private:
  uint32_t first = 0;
};
