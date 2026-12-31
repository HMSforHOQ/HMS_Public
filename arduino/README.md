# Arduino projects

Six small models of things that a hospital needs. Each folder has the program, the rules in a file of their own, the parts and the wiring.

**Try them in 3D:** open `index.html` in a browser (works without internet). The board, the breadboard and every wire are where you would put them, and an Arduino Uno in software runs the real program. Press the buttons, turn the tap, pull out a cable, and read the serial monitor and the program next to it.

| Project | What it does | When something is wrong |
|---|---|---|
| [Water monitor](water/) | Tank level, flow, water on the floor | Closes the valve |
| [Energy monitor](energy/) | Current, power and energy at 12 V | Switches off the less important loads first |
| [Medical gas panel](gases/) | Line pressure and two banks of cylinders, with knobs instead of gas | Alarm, and changes to the full bank |
| [Medicine fridge](fridge/) | 2 to 8 °C and the door | Alarm, and remembers that the medicine must be checked |
| [Nurse call](nurse_call/) | Two beds, bathroom cord, light in the corridor | Gets louder when nobody comes |
| [Plant watering](watering/) | Waters one plant | Stops the pump |

All of them need only the Arduino IDE, no extra library. They are student models and tested in software only: not for real patients, real gas or mains voltage.
