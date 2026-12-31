# Energy monitor with an Arduino Uno

It measures current, power and energy of a small 12 V network. When it is too much, it switches the less important loads off first.

**In the hospital:** the same three groups as on sheets E-01 to E-04: essential loads always run, normal loads wait for the generator, comfort loads go first.

**Try it first:** open `simulator.html` in a browser. It shows the board, the breadboard and the parts in 3D, runs this program on an Arduino in software, and works without internet. Nothing has to be bought for that.

The program is tested in the simulator only, not on a real board yet. It is a student model, not a certified device.

## Before you connect the power

- **Only for 12 V. Never connect this to the mains.** Mains voltage kills, and a breadboard is not made for it. For a house use a finished meter with a certificate.
- The fuse comes first, right after the + of the supply.
- Check the 30 kΩ and 10 kΩ before you connect A1: swapped, 12 V would put 9 V on the pin and destroy it.
- Join the GND of the supply with the GND of the Uno.

## Parts

| Part | Number | Note |
|---|---|---|
| Arduino Uno and USB cable | 1 |  |
| Current sensor ACS712, **5 A** type | 1 |  |
| Supply 12 V, 3 A | 1 |  |
| Fuse 3 A with holder | 1 |  |
| 12 V loads: LED lamp, LED strip, fan | 3 | together about 1 to 2 A |
| MOSFET IRLZ44N | 2 | the **L** matters: an IRFZ44N does not open fully with 5 V |
| Diode 1N4007 | 2 | stripe to + |
| LEDs green, yellow, red | 1 each |  |
| Active buzzer, 5 V, under 30 mA | 1 | active: it makes a sound with 5 V alone |
| Push button | 1 |  |
| Resistors | 5 × 220 Ω, 3 × 10 kΩ, 1 × 30 kΩ, 1 × 1 MΩ |  |
| Breadboard and wires | 1 |  |

## Wiring

![Wiring](wiring.svg)

| Uno pin | Goes to |
|---|---|
| A0 | Current sensor OUT. Also 1 MΩ from A0 to GND |
| A1 | Between 30 kΩ (to the 12 V bus) and 10 kΩ (to GND) |
| 3 | Buzzer +, buzzer − to GND |
| 4 | Button, its other side to GND |
| 5, 6 | 220 Ω, then the gate of the MOSFET for the normal and for the comfort load. Also 10 kΩ from each gate to GND |
| 8, 9, 10 | 220 Ω, then the long leg of the green, yellow and red LED. Short legs to GND |
| 5V, GND | Current sensor |

## First use

1. Leave all loads unplugged. Open the `.ino` file in the Arduino IDE, choose **Arduino Uno** and the port, and upload it.
2. Open the serial monitor (9600). A line comes every 2 seconds. It should show about 12 V and 0 A.
3. Send `z`: this is the zero of your current sensor. It is kept without power.
4. Plug in the loads. After a minute the normal load comes on, then the comfort load.
5. `r` sets the energy to 0.

## How it works

- **More than 2 A** for 2 seconds: the comfort load goes off, then the normal load.
- A load comes back after a quiet minute, and only if everything then stays under 90% of the limit. So it does not switch on and off all the time.
- **Under 10.5 V**: both go off at once, like in a hospital that runs on its generator. They come back over 11.5 V.
- **The essential load is wired past the board.** No rule, no fault and no missing Uno can switch it off.
- **Current sensor out**: an alarm, and the loads stay as they are.
- The energy is saved every 10 Wh. Up to 10 Wh are lost when the power goes off.

| Light | Meaning |
|---|---|
| Green | All loads run |
| Yellow | At least one load is off |
| Red, with buzzer | Too much current with only the essential load left, or the current sensor is out. The button makes it quiet for 10 minutes |

**What it cannot notice:** a wrong zero of the sensor. The current is right to about 0.1 A, good for a model, not for a bill.
