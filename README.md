# Synaxarion

A desktop app for the day in the Orthodox church year, as kept in Greece, with a cyberpunk look.

- **Συναξάρι:** feasts, name days, the fast, the tone of the week, the days to Pascha, and "My people", which counts down to the name days you care about. It works offline for any year from 1924 to 2098.
- **Lumen Grid:** churches and monasteries on a dark map. Those whose names match today's feast or saints glow gold. Needs a connection. Up close it draws the OpenStreetMap coastline; the bundled map is only for the wide view.
- **Living map:** the lamps flicker, and churches celebrating today send out gold pulses. The pulses and flicker stop if your system is set to reduce motion.
- **Near me:** set your home on the map to list the churches within 25 km that are celebrating today, with distance and directions. Home stays on your computer; the churches around it are asked from OpenStreetMap.

Lives of the saints are not included yet: there is no source for them in Greek that this project has permission to reuse.
- **Κομποσκοίνι:** a prayer rope of 33, 50 or 100 knots. Press space for the next knot. It works offline, with an optional sound.
- **Church search:** find a church by name among the areas you have already opened on the map.
- **Reminders:** a notification for the name days of your people, and the evening before a fast begins. They arrive while the app is open.
- **Seasons:** the colours change for Great Lent, Pascha and Christmas. Press the Pascha line to jump ahead and see it.
- **Bells and semantron:** press the candle, or choose hours for them to sound while the app is open. The sounds are synthesized, not recordings.
- **Byzantine time:** a dial that counts from sunset, as on Mount Athos, for your home if you have set one. The sunset is calculated on your computer.
- **Ελληνικά / English:** one button, bottom right, switches the app's text. Church names stay as OpenStreetMap has them.

## Run

```sh
cargo run --release                 # in a browser, at http://127.0.0.1:7878
cd desktop && cargo tauri build     # the desktop app
```

## Sources

| Data | Source | Terms |
| --- | --- | --- |
| Name days | [alexstyl/Greek-namedays](https://github.com/alexstyl/Greek-namedays) (2016) | public domain; a few common names it lacks (George, Mark, Maria, Anna and relatives) are added by hand in `src/calendar.rs` |
| Churches | OpenStreetMap, through the Overpass API; cached for a week | © OpenStreetMap contributors, ODbL |
| Coastlines | Natural Earth | public domain; a few common names it lacks (George, Mark, Maria, Anna and relatives) are added by hand in `src/calendar.rs` |

Fasting follows general Greek practice and varies between places and people. Your parish or spiritual father has the last word. Corrections are welcome.

MIT licence.
