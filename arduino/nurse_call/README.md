# Nurse call with an Arduino Uno

The calls of one patient room: two beds, the bathroom cord, and a button for the nurse who comes.

**In the hospital:** every patient room. Room A-101 in the picture is one of the rooms of the 3D model.

**Try it first:** open `simulator.html` in a browser. It shows the board, the breadboard and the parts in 3D, runs this program on an Arduino in software, and works without internet. Nothing has to be bought for that.

The program is tested in the simulator only, not on a real board yet. It is a student model, not a certified device.

## Before you connect the power

- Not for real patients. A real nurse call is a certified system that checks itself.

## Parts

| Part | Number | Note |
|---|---|---|
| Arduino Uno and USB cable | 1 |  |
| Push button | 3 | bed 1, bed 2, nurse |
| Pull switch, normally closed | 1 | the bathroom cord. A push button of the normally closed type works too |
| LEDs: 2 blue, 1 red, 1 yellow | 4 |  |
| Active buzzer, 5 V, under 30 mA | 1 | active: it makes a sound with 5 V alone |
| Resistors 220 Ω | 4 |  |
| Breadboard and wires | 1 |  |

## Wiring

![Wiring](wiring.svg)

| Uno pin | Goes to |
|---|---|
| 2, 3 | Buttons of bed 1 and bed 2, other side to GND |
| 4 | Bathroom cord, other side to GND |
| 5 | Button for the nurse, in the room, other side to GND |
| 6 | Buzzer +, buzzer − to GND |
| 8, 9 | 220 Ω, then the blue LEDs over the beds |
| 10 | 220 Ω, then the red LED: bathroom |
| 11 | 220 Ω, then the yellow LED over the door in the corridor |

## First use

1. Open the `.ino` file in the Arduino IDE, choose **Arduino Uno** and the port, and upload it.
2. The room calls at once: *power was off*. Press the button for the nurse.
3. Try each call, and pull out the cable of the cord: that is a call too.

## How it works

- A call stays until the nurse presses the button **in the room**. It cannot be ended from outside.
- **Bathroom**: urgent at once, fast light and fast sound.
- **Nobody comes for 3 minutes**: the same fast light and sound, counted from the first call.
- The cord **opens** its contact. So a cut cable calls for help and does not stay silent.
- **Power off**: the old calls are lost, so the room calls by itself after every restart.
- The serial monitor shows how long each call waited.

| Light | Meaning |
|---|---|
| Blue | This bed calls |
| Red, fast | Bathroom |
| Yellow in the corridor | A call from this room. Fast: urgent or late. Slow: power was off |

**What it cannot notice:** a cut cable of a bed button. Test the buttons every day.
