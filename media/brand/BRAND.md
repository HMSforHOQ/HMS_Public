# HMS brand guide

**HMS - Care. Data. Control.** One source for the look of the application, the diagrams and the course documents.
In the application the values live in [Theme.java](../../app/src/hms/ui/Theme.java); screens never write a colour or a font themselves.

## Logo

`media/logo/logo.png`: crescent and network with the letters HMS. Use it on navy or white, keep its proportions,
leave free space of a quarter of its width around it, and do not go below 40 px. Do not recolour it or add effects.

## Colours

| Token | Value | Use |
|---|---|---|
| NAVY | `#091420` | Sidebar, headings, table heads in documents |
| NAVY_LIGHT | `#13243A` | Second navy: user box, occupied rooms, bars |
| TEAL | `#00C9A7` | The one main action, the open menu item, highlights. An area colour, never text on white (2.1:1) |
| TEAL_DARK | `#007A66` | Teal text and icons on white (5.3:1) |
| SURFACE / BORDER | `#F4F6F8` / `#DCE1E7` | Page background / lines between areas |
| OUTLINE | `#8C95A1` | Outline of fields and secondary buttons (3.0:1) |
| TEXT / MUTED | `#0F1B2A` / `#5B6470` | Text (17.4:1) / secondary text (6.0:1) |
| GRAY | `#8A8F98` | Logo gray: only on navy (5.7:1). On white it is too light (3.3:1), use MUTED |

Status colours are a pair, a tint for the area and a dark tone for the word. The word is always written; colour alone never carries the meaning.

| Status | Tint | Text | Words |
|---|---|---|---|
| Good | `#D5F7F0` | `#007A66` | Paid, Completed, Available, Active |
| Attention | `#FFF1D6` | `#8A5300` | Pending, Low stock, Urgent, Maintenance |
| Stop | `#FDE7E8` | `#C4262E` | Cancelled, Disabled, Out of stock |
| Neutral | `#EAEEF3` | `#0F1B2A` | Scheduled, Occupied |

Text needs a contrast of at least 4.5:1. `AppTest` checks these pairs, so a colour change that breaks this fails the tests.

## Type

Segoe UI everywhere in the application and the diagrams: titles 24 bold, card titles 16 bold, text 13, small text 12 (the minimum in the application).

## Components

| Component | Rule |
|---|---|
| Primary button | Teal with navy text. One per toolbar: the most common action |
| Secondary button | White with an outline |
| Danger button | `#C4262E` with white text, only for actions that cancel or delete; always asks first |
| Button states | Hover and pressed change the shade, disabled is gray, keyboard focus shows an inner ring |
| Field | Label always visible, corner radius 8, the outline turns teal while typing |
| Table | Gray head, rows 32 high, amounts aligned right, dates and status words never cut |
| Icons | Line icons from `components/Icons.java`, 24 grid, stroke 2, in the colour of their text. No emoji |
| Cards | White with a thin border. No coloured stripes |

## Diagrams

Navy for actors and headings, light teal for processes, white for details, red only for problems and serial links.
Most images have an editable `.drawio` file next to them.
