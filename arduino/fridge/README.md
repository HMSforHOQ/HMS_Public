# Medicine fridge monitor with an Arduino Uno

It watches the temperature and the door of a fridge for medicine and vaccines, 2 to 8 °C. It also remembers that the medicine was in danger when nobody was there.

**In the hospital:** the pharmacy, the laboratory and the blood bank.

**Try it first:** open `simulator.html` in a browser. It shows the board, the breadboard and the parts in 3D, runs this program on an Arduino in software, and works without internet. Nothing has to be bought for that.

The program is tested in the simulator only, not on a real board yet. It is a student model, not a certified device.

## Before you connect the power

- Do not open the fridge or its cables. Only the thin sensor cable goes in, along the door seal.
- Do not trust it with real medicine: use it next to a calibrated thermometer.

## Parts

| Part | Number | Note |
|---|---|---|
| Arduino Uno and USB cable | 1 |  |
| Thermistor NTC 10 kΩ, B 3950, waterproof | 1 |  |
| Door contact (reed switch with magnet) | 1 | closed when the door is closed |
| LEDs green, yellow, red | 1 each |  |
| Active buzzer, 5 V, under 30 mA | 1 | active: it makes a sound with 5 V alone |
| Push button | 1 |  |
| Resistors | 3 × 220 Ω, 1 × 10 kΩ (1% if you can) |  |
| Breadboard and wires | 1 |  |

## Wiring

![Wiring](wiring.svg)

| Uno pin | Goes to |
|---|---|
| A0 | Between 10 kΩ (to 5V) and the thermistor (to GND) |
| 2 | Door contact, its other wire to GND |
| 3 | Buzzer +, buzzer − to GND |
| 4 | Button, its other side to GND |
| 8, 9, 10 | 220 Ω, then the long leg of the green, yellow and red LED. Short legs to GND |

## First use

1. Put the sensor in a small closed bottle of water in the middle of the fridge. So it feels what the medicine feels, not every opening of the door.
2. Open the `.ino` file in the Arduino IDE, choose **Arduino Uno** and the port, and upload it.
3. Open the serial monitor (9600). A line comes every 2 seconds.
4. Compare it with a good thermometer. Then send `r` to clear lowest and highest, and press the button if the yellow light is on.

## How it works

- **Over 8 °C or under 2 °C for 10 minutes**: alarm. **0 °C or less for 5 seconds**: alarm, because frost can destroy a vaccine.
- **When the temperature is good again, the yellow light stays**, also after a power cut, until somebody has checked the medicine and pressed the button.
- The lowest and the highest temperature are kept without power, in steps of 0.3 °C.
- **Door open for a minute**: a short beep every 3 seconds.
- During an alarm the button makes the buzzer quiet for 30 minutes. A new problem is heard at once.
- **Sensor cable out**: alarm after 2 seconds.

| Light | Meaning |
|---|---|
| Green | Good |
| Yellow | Check the medicine, then press the button |
| Yellow, blinking | Close the door |
| Red, with buzzer | Too warm, too cold, frost or sensor cable |

**What it cannot notice:** how warm it was while the board itself had no power. Give the Uno a USB power bank if that matters.
