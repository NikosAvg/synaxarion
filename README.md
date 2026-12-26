# Synaxarion

A desktop app for the day in the Orthodox church year, as kept in Greece. In English and Greek.

![The day in the church year](docs/images/today.png)

**[Download for Mac, Windows or Linux](https://github.com/NikosAvg/synaxarion/releases/latest)** · **[User guide](docs/GUIDE.md)**

## What it does

**The day**
- The feast, name days, fast and tone, the week ahead and a month view.
- Find when a saint, feast or name day comes next.
- The Apostle and Gospel of the Liturgy for 2026 and 2027. Click one to read it in the original Greek, in Vamvas's translation or in English.
- Short morning, evening and compline prayers in Greek.
- A Pascha countdown, the next long fast, Byzantine time, bells and semantron.

**Your own**
- Your people's name days, with reminders and a calendar file for any calendar app.
- Memorial dates and Soul Saturdays.
- A prayer rope of 33, 50 or 100 knots.
- Backup and restore of everything you enter.

**Lumen Grid**
- Churches and monasteries on a living map with country names, search and "celebrating near me".
- Greek or English names for churches abroad, where the map has them.
- Mark your parish, set a church's real feast day, name an unnamed chapel, tick the churches you have visited and flag the ones you want to see.
- Download every church in Greece once, for search and Near me without waiting.

**The app**
- English and Greek; Neon, Byzantine, Classical, Medieval and Vigil themes; colours that follow the season.
- Today's feast and fast in the menu bar, and an option to start at login. Closing the window keeps the app there, so reminders and bells go on; Quit ends it.

| Month | Daily prayers |
| --- | --- |
| ![Month view](docs/images/month.png) | ![Daily prayers](docs/images/prayers.png) |

The calendar, readings, prayers, prayer rope and clock work offline. The map needs a connection. Lives of the saints are not included yet: there is no source for them in Greek that this project has permission to reuse.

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

From the same release, take the `.exe` or `.msi` for Windows, or the `.AppImage` or `.deb` for Linux. The apps are not signed, so Windows may warn before running: press **More info**, then **Run anyway**. These two builds have not been tested yet.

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
| Psalms in the daily prayers | Brenton's Greek Septuagint, from the [eBible corpus](https://github.com/BibleNLP/ebible), with a few places completed by hand; Psalm 69 as church books read it | public domain |
| Coastlines | Natural Earth for the wide view, OpenStreetMap up close | public domain; ODbL |

Fasting follows general Greek practice and varies between places and people. Your parish or spiritual father has the last word. Corrections are welcome.

MIT licence.
