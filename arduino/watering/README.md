# Plant watering with an Arduino Uno

A small real model of what Raed, the garden robot, does in the simulation: it measures the soil and waters one plant when it is dry.

**Try it first:** open `simulator.html` in a browser. It shows the board, the breadboard and the parts in 3D, runs this program on an Arduino in software, and works without internet. Nothing has to be bought for that.

The program is tested in the simulator only, not on a real board yet.

## Parts

| Part | Number | Note |
|---|---|---|
| Arduino Uno and USB cable | 1 | |
| Capacitive soil sensor | 1 | not the type with two bare metal legs, that one rusts |
| Small submersible pump, 5 V | 1 | |
| Float switch | 1 | |
| MOSFET IRLZ44N | 1 | the **L** matters: an IRFZ44N does not open fully with 5 V |
| Diode 1N4007 | 1 | |
| Supply 5 V, 1 A or more | 1 | only for the pump |
| Push button | 1 | |
| LEDs red, blue, green | 3 | |
| Resistors | 4 × 220 Ω, 1 × 10 kΩ, 1 × 1 MΩ | |
| Breadboard and wires | 1 | |
| Hose that fits the pump, water tank, pot with a saucer | 1 | tank of 1 litre or more |

## Wiring

![Wiring](wiring.svg)

| Uno pin | Goes to |
|---|---|
| A0 | Sensor output. Also 1 MΩ from A0 to GND, so that a cable that is out reads 0 |
| 5V, GND | Sensor + and − |
| 2 | Float switch, its other wire to GND. It must be closed when there is water |
| 4 | Button, its other side to GND |
| 5 | 220 Ω, then the gate of the MOSFET. Also 10 kΩ from the gate to GND |
| 8, 9, 10 | 220 Ω, then the long leg of the green, blue and red LED. Short legs to GND |

Pump: + to the + of the pump supply, − to the drain of the MOSFET. The source goes to GND. The diode sits across the pump, with its stripe on the + side. With the text of the IRLZ44N facing you, the legs are gate, drain, source from left to right.

**Before you connect the power**

- Never take the pump current from the Uno. Join only the GND of the pump supply with the GND of the Uno.
- The top part of the sensor, with the electronics, stays out of the soil and dry. Keep the board and the supply away from the water, and higher than the tank.
- The end of the hose must be higher than the water in the tank. If not, water keeps running after the pump stops.

## First use

1. Open `watering.ino` in the Arduino IDE, choose **Arduino Uno** and the port, and upload it. The red light blinks 5 times: not calibrated. The pump stays off until step 3 is done.
2. Open the serial monitor (9600). Hold the sensor in the air, dry, wait 2 seconds and send `d`.
3. Put it in a glass of water up to its line, wait 2 seconds and send `w`. The numbers are kept without power. Take the sensor out of the water at once and put it in the soil.
4. Test the pump over a cup: how much water comes in 2 seconds? For a small pot 30 to 60 ml is good. Change `DOSE_MS` in `rules.h` if needed.

## How it waters

- Under 35% it gives water for 2 seconds, waits a minute until the water has spread, and measures again. It goes on up to 65%, the same limits as Raed. They are a start, not right for every plant.
- **No water in the tank**: the pump stops at once and goes on after the refill.
- **Soil not 5% wetter after 3 doses**: it stops. The hose may be off, or the sensor out of the soil.
- **10 doses and still not wet enough**: it stops. Taking the power off does not reset this number.
- **Sensor cable out**: it stops.
- **Program hangs**: the board restarts by itself after about 2 seconds, with the pump off.

A sensor that is broken and always says *wet* cannot be noticed. Look at the plant now and then.

| Red light | Meaning | What to do |
|---|---|---|
| 1 blink | Tank empty | Fill it |
| 2 blinks | Sensor cable | Check it, press the button |
| 3 blinks | Soil does not get wetter | Check hose and sensor, press the button |
| 4 blinks | Too much water used | Check the plant, press the button |
| 5 blinks | Not calibrated | First use, steps 2 and 3 |

