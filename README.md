# Synaxarion

A desktop app for the day in the Orthodox church year, as kept in Greece, with a cyberpunk look. In English and Greek.

![The day in the church year](docs/images/today.png)

**[Download for Mac, Windows or Linux](https://github.com/NikosAvg/synaxarion/releases/latest)** · **[User guide](docs/GUIDE.md)**

## What it does

- **Synaxarion:** the day's feasts, name days, fast and tone, the week ahead, a month view, memorial dates, short daily prayers in Greek, and your own people's name days with reminders. Everything you enter can be saved to a backup file and restored.
- **Lumen Grid:** churches and monasteries on a living map with country names and, for churches abroad, Greek or English names where the map has them, with search and "celebrating near me".
- **Your parish:** mark it, and give any church its real feast day, fixed or moving with Pascha.
- **Churches visited:** tick the churches and monasteries you have been to, with the date.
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

The day card also shows the references of the Apostle and Gospel for the Liturgy (2026 and 2027). Click a reference to read the passage, in the original Greek, in Vamvas's translation or in English.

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
| Apostle and Gospel references, 2026 and 2027 | the published calendar of the [Greek Orthodox Archdiocese of America](https://www.goarch.org/chapel/calendar), taken from the data file in [orthocal-python](https://github.com/brianglass/orthocal-python) (MIT) | chapter and verse only, no text |
| Text of the readings | Greek: the Byzantine Textform (Robinson and Pierpont), from the [eBible corpus](https://github.com/BibleNLP/ebible); English: the World English Bible, from [open-bibles](https://github.com/seven1m/open-bibles) | public domain; New Testament only |
| Vamvas's translation (1850) | [scrollmapper/bible_databases](https://github.com/scrollmapper/bible_databases) | public domain; in katharevousa |
| Name days | [alexstyl/Greek-namedays](https://github.com/alexstyl/Greek-namedays) (2016) | public domain; a few common names it lacks (George, Mark, Maria, Anna and relatives) are added by hand in `src/calendar.rs` |
| Churches | OpenStreetMap, through the Overpass API; cached for a week | © OpenStreetMap contributors, ODbL |
| Country names | Natural Earth | public domain |
| Psalms in the daily prayers | Brenton's Greek Septuagint, from the [eBible corpus](https://github.com/BibleNLP/ebible), with a few places completed by hand | public domain |
| Coastlines | Natural Earth for the wide view, OpenStreetMap up close | public domain; ODbL |

Fasting follows general Greek practice and varies between places and people. Your parish or spiritual father has the last word. Corrections are welcome.

MIT licence.
