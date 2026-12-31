# Medical gas panel with an Arduino Uno

A model of the alarm panel for medical gas. It watches the pressure of the line and changes from an empty bank of cylinders to the full one.

**In the hospital:** the gas plant and the panel in the corridor, sheet M-04 (medical gas diagram).

**Try it first:** open `simulator.html` in a browser. It shows the board, the breadboard and the parts in 3D, runs this program on an Arduino in software, and works without internet. Nothing has to be bought for that.

The program is tested in the simulator only, not on a real board yet. It is a student model, not a certified device.

## Before you connect the power

- **Never connect this to oxygen or any other gas.** Oxygen makes fires fierce, and a pressure cylinder can kill. The three knobs show everything the program does.
- Real medical gas alarms are certified devices, installed and tested by licensed companies.

## Parts

| Part | Number | Note |
|---|---|---|
| Arduino Uno and USB cable | 1 |  |
| Potentiometer (knob) 10 kΩ | 3 | they stand for the pressure sensors |
| LEDs green, yellow, red | 1 each |  |
| LEDs blue | 2 | they stand for the two valves |
| Active buzzer, 5 V, under 30 mA | 1 | active: it makes a sound with 5 V alone |
| Push button | 1 |  |
| Resistors | 5 × 220 Ω, 3 × 1 MΩ |  |
| Breadboard and wires | 1 |  |

## Wiring

![Wiring](wiring.svg)

| Uno pin | Goes to |
|---|---|
| A0, A1, A2 | Middle leg of the knobs: line, left bank, right bank. Outer legs to 5V and GND. Also 1 MΩ from each pin to GND |
| 3 | Buzzer +, buzzer − to GND |
| 4 | Button, its other side to GND |
| 5, 6 | 220 Ω, then the blue LEDs: left and right valve |
| 8, 9, 10 | 220 Ω, then the long leg of the green, yellow and red LED. Short legs to GND |

## First use

1. Open the `.ino` file in the Arduino IDE, choose **Arduino Uno** and the port, and upload it. All lights and the buzzer work for a second, so you see a broken one.
2. Open the serial monitor (9600). A line comes every 2 seconds.
3. Turn the line knob until it says 4.0 bar, and both bank knobs to about 200 bar.
4. Turn the line knob down, and later the bank that is in use.

## How it works

- The knobs give 0 to 5 V. 0.5 V is no pressure and 4.5 V the most, as many industrial sensors do.
- **Line under 3.2 or over 4.8 bar** (4 bar, 20% less or more) for a second: alarm. These limits are for the model. A real plant follows its own standard.
- **Bank under 15 bar**: the other bank takes over if it has 20 bar or more. Its valve opens first, the old one closes a second later, so the line never has both closed.
- The empty bank does not come back by itself, and new cylinders wait for their turn.
- The button makes the buzzer quiet for 15 minutes. The red light stays, and a new alarm is heard at once.
- **Under 0.25 V or over 4.75 V**: a cable is out. For the line that is an alarm, a bank then counts as empty.
- The bank in use is kept without power.

| Light | Meaning |
|---|---|
| Green | Normal |
| Yellow | The bank that waits is empty: change its cylinders |
| Red, with buzzer | Pressure too low or too high, both banks empty, or the cable of the line sensor |
| Blue | This valve is open |

**What it cannot notice:** a sensor that is stuck at a normal value. Real plants have a second, separate alarm for that.
