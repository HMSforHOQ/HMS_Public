# Water monitor with an Arduino Uno

It measures the tank, the flow and the floor of one ward, and closes the water valve when water is lost.

**In the hospital:** the water of one ward. A real hospital must never lose all its water, so such a valve belongs on one branch, never on the main pipe.

**Try it first:** open `simulator.html` in a browser. It shows the board, the breadboard and the parts in 3D, runs this program on an Arduino in software, and works without internet. Nothing has to be bought for that.

The program is tested in the simulator only, not on a real board yet. It is a student model, not a certified device.

## Before you connect the power

- Never take the valve current from the Uno. Join only the GND of the 12 V supply with the GND of the Uno.
- Keep the Uno, the supply and all cable ends dry and higher than the water.
- Use it with a small tank, not on the water pipe of a house.

## Parts

| Part | Number | Note |
|---|---|---|
| Arduino Uno and USB cable | 1 |  |
| Ultrasonic sensor HC-SR04 | 1 | over the tank |
| Flow sensor YF-S201 | 1 | 1 to 30 litres per minute |
| Two bare wires or a rain sensor plate | 1 | the floor probe |
| Solenoid valve 12 V, normally closed | 1 | for a small tank take one that works **without pressure**, many need 0.2 bar |
| MOSFET IRLZ44N | 1 | the **L** matters: an IRFZ44N does not open fully with 5 V |
| Diode 1N4007 | 1 | stripe to + |
| Supply 12 V, 1 A | 1 | only for the valve |
| LEDs green, yellow, red | 1 each |  |
| Active buzzer, 5 V, under 30 mA | 1 | active: it makes a sound with 5 V alone |
| Push button | 1 |  |
| Resistors | 4 × 220 Ω, 1 × 10 kΩ, 1 × 100 kΩ, 1 × 1 MΩ |  |
| Breadboard and wires | 1 |  |

## Wiring

![Wiring](wiring.svg)

| Uno pin | Goes to |
|---|---|
| 2 | Flow sensor, signal |
| 3 | Buzzer +, buzzer − to GND |
| 4 | Button, its other side to GND |
| 5 | 220 Ω, then the gate of the MOSFET. Also 10 kΩ from the gate to GND |
| 6, 7 | TRIG and ECHO of the level sensor |
| 8, 9, 10 | 220 Ω, then the long leg of the green, yellow and red LED. Short legs to GND |
| 12 | Floor probe, first wire |
| A0 | Floor probe, second wire. Also 100 kΩ from A0 to GND |
| 5V, GND | Level sensor and flow sensor |

## First use

1. Measure from the level sensor down to the empty and to the full tank. Write both in `EMPTY_CM` and `FULL_CM` in `water.ino`. The sensor needs at least 3 cm of air.
2. Open the `.ino` file in the Arduino IDE, choose **Arduino Uno** and the port, and upload it.
3. Open the serial monitor (9600). A line comes every 2 seconds.
4. Let 1 litre run into a measuring cup and look at *total*. If it is wrong, change `PULSES_PER_LITRE`.
5. Put a wet finger on the probe: the valve closes. Dry it and press the button.

## How it works

- **Water on the floor** for 2 seconds: the valve closes.
- **More than 8 litres a minute** for 5 seconds, a broken pipe: the valve closes.
- **Water runs for 30 minutes without a break**, a forgotten tap: the valve closes.
- Only the button opens the valve again, and not on a wet floor. Power off and on does not open it.
- **Water still runs with the valve closed**: it asks for the hand valve.
- The valve closes without power. If the program hangs, the board restarts by itself after about 2 seconds, with the valve closed until it knows more.
- The 1 MΩ goes across the far end of the floor probe. So the board can tell a dry floor from a broken cable.

| Light | Meaning |
|---|---|
| Green | All good |
| Red, with buzzer | The valve is closed. The serial monitor says why |
| Yellow, 1 blink | Tank under 20% |
| Yellow, 2 blinks | Cable of the floor probe |
| Yellow, 3 blinks | No echo from the level sensor |

**What it cannot notice:** a dripping tap (under 1 litre a minute), or a flow sensor that is stuck or unplugged.
