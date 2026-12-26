# Synaxarion

A desktop app for the day in the Orthodox church year, as kept in Greece, with a cyberpunk look. In English and Greek.

![The day in the church year](docs/images/today.png)

**[Download for Mac, Windows or Linux](https://github.com/NikosAvg/synaxarion/releases/latest)** · **[User guide](docs/GUIDE.md)**

## What it does

- **Synaxarion:** the day's feasts, name days, fast and tone, the week ahead, and your own people's name days with reminders.
- **Lumen Grid:** churches and monasteries on a living map, with search and "celebrating near me".
- **Your parish:** mark it, and give any church its real feast day, fixed or moving with Pascha.
- **All of Greece:** download every church once, for search and Near me without waiting.
- **Prayer rope:** 33, 50 or 100 knots.
- **Add to calendar:** your people's name days and your parish's feast, for any calendar app.
- **Start at login:** open quietly in the menu bar when the computer starts.
- **Menu bar:** today's feast and fast. Closing the window keeps the app there, so reminders and bells go on; Quit ends it.
- **Byzantine time, bells and semantron, Pascha countdown, season colours.**
- **Themes:** Neon, Byzantine, Classical and Medieval, picked from the Theme menu in the bottom right corner.

The calendar, prayer rope and clock work offline. The map needs a connection. Lives of the saints are not included yet: there is no source for them in Greek that this project has permission to reuse.

![Lumen Grid, with sample churches](docs/images/map.png)

*The map above shows a few sample churches. The app loads real ones from OpenStreetMap.*

## Install on a Mac

1. Open the [latest release](https://github.com/NikosAvg/synaxarion/releases/latest) and download the `.dmg`: `aarch64` for Apple Silicon (M1 and later), `x64` for Intel.
2. Open it and drag Synaxarion to Applications.
3. The app is not signed by Apple, so macOS may call it damaged or from an unidentified developer. To allow it, run in Terminal:

```sh
xattr -cr /Applications/Synaxarion.app
```

## Install on Windows or Linux

From the same release, take the `.exe` or `.msi` for Windows, or the `.AppImage` or `.deb` for Linux. The apps are not signed, so Windows may warn before running: press **More info**, then **Run anyway**. These two builds are new and less tested than the Mac one.

## Build it yourself

```sh
cargo run --release                 # in a browser, at http://127.0.0.1:7878
cd desktop && cargo tauri build     # the desktop app
```

## Sources

| Data | Source | Terms |
| --- | --- | --- |
| Name days | [alexstyl/Greek-namedays](https://github.com/alexstyl/Greek-namedays) (2016) | public domain; a few common names it lacks (George, Mark, Maria, Anna and relatives) are added by hand in `src/calendar.rs` |
| Churches | OpenStreetMap, through the Overpass API; cached for a week | © OpenStreetMap contributors, ODbL |
| Coastlines | Natural Earth for the wide view, OpenStreetMap up close | public domain; ODbL |

Fasting follows general Greek practice and varies between places and people. Your parish or spiritual father has the last word. Corrections are welcome.

MIT licence.
