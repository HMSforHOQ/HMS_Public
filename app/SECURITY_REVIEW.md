# HMS security review

Reviewed and fixed on 25 December 2026, by reading the code, against OWASP ASVS 5.0.0 (requirement numbers below) and the OWASP Password
Storage Cheat Sheet. It is a review of the code, not a penetration test, and it does not certify compliance with PDPL or the NCA controls.
A desktop program that talks to the database directly cannot meet some of these requirements without a server in between; finding 3 says so.

## Still open

| # | Severity | What is open | Who | What to do |
|---|---|---|---|---|
| 3 | High | Roles are checked in the program, not in the database: a person who knows the database password can still read and change patient data (8.3.1) | Later project | A server between the program and the database |
| 3 | High | The limited database account exists as a script and is not active until somebody runs it (13.2.2) | Database administrator | Run `05_limited_user.sql`, then change `DATABASE_URL` |
| 8 | Medium | Two-step keys are encrypted only where `HMS_SECRET_KEY` is set (13.3.1) | Whoever installs HMS | Set the variable as in the README |
| 9 | Medium | An administrator of the database can still remove the triggers of the audit log; there is no copy on another system (16.4.3) | Later project | Send the log to a second system |
| 11 | Low | The common-password check uses about 150 words and their variations, not a list of 3,000 passwords (6.2.4) | Later | Add a published list |

## Findings and fixes

| # | Severity | Finding | Fix | Standard |
|---|---|---|---|---|
| 2 | High | Demo accounts with known passwords, never asked to change them | The first sign-in asks for a new password, and no screen opens before. The same after an administrator creates an account or resets a password. The setup also marks unchanged demo passwords in existing databases | 6.3.2, 6.4.1 |
| 3 | High | Roles checked only in the program, one powerful database account for all | Partly: script for an account that is limited to the HMS data | 8.3.1, 13.2.2 |
| 4 | High | The certificate of the database server was not checked | A server on another computer must prove its identity (`DB_SSL_CA` or a public certificate); otherwise HMS does not connect | 12.3.2 |
| 5 | High | A stored `.exe` or `.bat` would run when opened | Only pictures, sounds and PDF, checked by content when attaching and again when opening | 5.2.2 |
| 6 | High | Backups readable by anyone; restore ran any SQL | AES-256-GCM with a password; changed files and foreign statements are refused | 14.2.4 |
| 7 | Medium | PBKDF2 with 120,000 rounds | 600,000 rounds; older hashes are renewed at the next sign-in | 11.4.2 |
| 8 | Medium | Two-step keys in plain text | AES-256-GCM with a key outside the database; older keys are encrypted at the next sign-in | 13.3.1 |
| 9 | Medium | The audit log could be changed, and a restore replaced it | Triggers refuse UPDATE and DELETE; a restore only adds missing entries | 16.4.2 |
| 10 | Medium | HTML in medical notes not cleaned | Only basic formatting is kept, when saving and when showing older notes | 1.3.1 |
| 11 | Medium | Common passwords accepted | Common words with numbers or signs, and the own username, are refused | 6.2.4 |
| 12 | Medium | No limit on password attempts in My Profile | The same limit as the sign-in screen | 6.3.1 |
| 13 | Low | Messages revealed which usernames exist | One message for an unknown username, a wrong password and a locked account | 6.3.8 |
| 14 | Low | A lock lasted until an administrator opened it | The lock ends after 15 minutes | 6.3.1 |
| 15 | Low | Database error texts shown to the user | General message; the details go to a log file on the computer | 16.5.1 |
| 16 | Low | A failed audit entry was only printed to the console | Sign-in, opening a patient file, export and backup stop when they cannot be logged. For actions that are already done, the failure goes to the error log | 16.3.4 |
| 17 | Medium | Names, tooltips and lists from the database could be drawn as HTML and load a picture from outside | Shown as plain text | 1.2.1 |

## How it was checked

`AppTest` covers findings 2, 4 to 15 and the tables of 17. By hand, on a local MySQL 8.4 server: the right certificate connects, another authority
and a missing certificate do not; the limited account can sign in, back up, restore and run every report, and cannot delete audit entries
or change tables. With the right to write audit entries taken away, sign-in and backup stop (finding 16).

## Already in place before the review

- All values reach SQL through prepared statements.
- Salted password hashes, compared in constant time; the plain password is cleared from its array after sign-in.
- Two-step sign-in (TOTP) whose codes work only once; sign-out after 10 idle minutes.
- Sign-ins, failures, patient views, exports and data changes are logged; the security monitor checks eight patterns.
- CSV export stops spreadsheet formulas; attachments are limited to 10 MB.
- The database password comes only from an environment variable, and `.env` is ignored by git.
- An administrator cannot disable their own account.
