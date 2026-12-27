//! Synaxarion: the day in the church year, and Lumen Grid, its map.

pub mod bible;
pub mod calendar;
pub mod churches;
pub mod ics;
pub mod land;
mod memorials;
pub mod readings;

use serde_json::{json, Value};
use std::collections::BTreeMap;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

const PAGE: &str = include_str!("../assets/index.html");
const STYLE: &str = include_str!("../assets/style.css");
/// The page's program, one file for each feature.
macro_rules! script {
    ($name:literal) => {
        (concat!("/js/", $name, ".js"), include_str!(concat!("../assets/js/", $name, ".js")))
    };
}
const SCRIPTS: &[(&str, &str)] = &[
    script!("base"),
    script!("notes"),
    script!("today"),
    script!("month"),
    script!("memorials"),
    script!("prayers"),
    script!("people"),
    script!("map"),
    script!("churches"),
    script!("glow"),
    script!("rope"),
    script!("themes"),
    script!("time"),
    script!("bells"),
    script!("reminders"),
    script!("backup"),
    script!("find"),
    script!("start"),
];
const LAND: &str = include_str!("../assets/land.json");
const COUNTRIES: &str = include_str!("../assets/countries.json");
const PRAYERS: &str = include_str!("../assets/prayers.json");
const WEEK: u64 = 7 * 86_400;

#[derive(Default)]
struct Churches {
    busy: bool,
    ready: BTreeMap<String, Value>,
    failed: BTreeMap<String, (u64, String)>,
    /// All of Greece, once downloaded.
    greece: Option<Arc<Value>>,
    greece_busy: bool,
    greece_error: Option<String>,
}

#[derive(Clone)]
pub struct Engine {
    home: Arc<PathBuf>,
    demo: bool,
    churches: Arc<Mutex<Churches>>,
}

/// Sample churches for the demo.
fn demo_list() -> Value {
    json!([
        {"name": "Άγιος Σπυρίδων", "lat": 39.625, "lon": 19.922, "monastery": false},
        {"name": "Άγιος Νικόλαος", "lat": 39.66, "lon": 20.85, "monastery": false},
        {"name": "Ναός Χριστού Γεννήσεως", "lat": 37.98, "lon": 23.73, "monastery": false},
        {"name": "Ιερά Μονή Βατοπαιδίου", "lat": 40.317, "lon": 24.211, "monastery": true},
        {"name": "Ιερά Μονή Μεγάλου Μετεώρου", "lat": 39.726, "lon": 21.626, "monastery": true}
            
    ])
}

pub struct Answer {
    pub status: u16,
    pub kind: &'static str,
    pub body: Vec<u8>,
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_secs())
}

fn value<'a>(query: &'a str, name: &str) -> Option<&'a str> {
    query.split('&').find_map(|p| p.strip_prefix(name)?.strip_prefix('='))
}

/// Adds the churches and coastline of a fetched area, if any, to a reply.
fn with(area: Option<&Value>, mut reply: Value) -> Value {
    if let Some(area) = area {
        reply["list"] = area["list"].clone();
        reply["coast"] = area["coast"].clone();
        reply["land"] = area["land"].clone();
    }
    reply
}

/// Adds the filled land to a fetched area.
fn filled(mut area: Value, b: churches::Box4) -> Value {
    area["land"] = land::land(&area["coast"], b);
    area
}

/// Turns %XX escapes back into text, for Greek names in the address.
pub fn decode(text: &str) -> String {
    let b = text.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        let code = (b[i] == b'%').then(|| text.get(i + 1..i + 3)).flatten().and_then(|h| u8::from_str_radix(h, 16).ok());
        match code {
            Some(c) => {
                out.push(c);
                i += 3;
            }
            None => {
                out.push(b[i]);
                i += 1;
            }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// "YYYY-MM-DD" as a day number.
fn date(text: &str) -> Option<i64> {
    let mut p = text.splitn(3, '-').map(|n| n.parse::<i64>().ok());
    let (y, m, d) = (p.next()??, p.next()??, p.next()??);
    ((1924..=2098).contains(&y) && (1..=12).contains(&m) && (1..=31).contains(&d)).then(|| calendar::day(y, m, d))
}

impl Engine {
    pub fn new(home: PathBuf, demo: bool) -> Engine {
        Engine { home: Arc::new(home), demo, churches: Default::default() }
    }

    /// The downloaded list of all Greece, read from disk the first time.
    fn greece(&self) -> Option<Arc<Value>> {
        let mut state = self.churches.lock().unwrap();
        if state.greece.is_none() && !self.demo {
            let saved: Option<Value> = std::fs::read(self.home.join("greece.json")).ok().and_then(|b| serde_json::from_slice(&b).ok());
            state.greece = saved.map(Arc::new);
        }
        state.greece.clone()
    }

    /// What is downloaded, after starting a download if asked to.
    fn download(&self, start: bool) -> Value {
        let have = self.greece();
        let mut state = self.churches.lock().unwrap();
        if start && !state.greece_busy && !self.demo {
            state.greece_busy = true;
            state.greece_error = None;
            let engine = self.clone();
            std::thread::spawn(move || {
                let result = churches::fetch_greece().and_then(|all| {
                    // An empty answer must not replace a good copy.
                    if all["list"].as_array().is_none_or(Vec::is_empty) {
                        return Err("the map server sent nothing".to_string());
                    }
                    std::fs::create_dir_all(&*engine.home).and_then(|()| std::fs::write(engine.home.join("greece.json"), all.to_string())).map_err(|e| format!("could not save: {e}"))?;
                    Ok(all)
                });
                let mut state = engine.churches.lock().unwrap();
                state.greece_busy = false;
                match result {
                    Ok(all) => state.greece = Some(Arc::new(all)),
                    Err(error) => state.greece_error = Some(error),
                }
            });
        }
        let count = have.as_ref().and_then(|all| all["list"].as_array().map(Vec::len));
        json!({"count": count, "busy": state.greece_busy, "error": state.greece_error})
    }

    /// The churches of a view: the fresh list of its area, or else what the
    /// downloaded copy of Greece has there.
    fn churches(&self, view: &str) -> Value {
        let mut reply = self.area(view);
        if reply["list"].is_null() {
            if let (Some((b, near)), Some(all)) = (churches::request(view), self.greece()) {
                let here: Vec<Value> = all["list"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .filter(|c| {
                        let (Some(lat), Some(lon)) = (c["lat"].as_f64(), c["lon"].as_f64()) else { return false };
                        lat >= b.south && lat <= b.north && lon >= b.west && lon <= b.east && (near || c["monastery"] == true)
                    })
                    .cloned()
                    .collect();
                if !here.is_empty() {
                    reply["list"] = here.into();
                }
            }
        }
        reply
    }

    fn area(&self, view: &str) -> Value {
        if self.demo {
            return json!({"list": demo_list(), "near": false});
        }
        let Some((area, near)) = churches::request(view) else { return json!({"wide": true}) };
        let key = format!("{}_{}_{}_{}_{}", area.south, area.west, area.north, area.east, u8::from(near));
        let mut state = self.churches.lock().unwrap();
        if let Some(list) = state.ready.get(&key) {
            return with(Some(list), json!({"near": near}));
        }
        let file = self.home.join(format!("map_{key}.json"));
        let fresh = std::fs::metadata(&file).and_then(|m| m.modified()).ok().and_then(|t| t.elapsed().ok()).is_some_and(|age| age.as_secs() < WEEK);
        let cached: Option<Value> = std::fs::read(&file).ok().and_then(|b| serde_json::from_slice(&b).ok());
        if fresh && cached.as_ref().is_some_and(|c| c["names"] == churches::NAMES) {
            if let Some(list) = &cached {
                let list = filled(list.clone(), area);
                let reply = with(Some(&list), json!({"near": near}));
                state.ready.insert(key, list);
                return reply;
            }
        }
        if let Some((at, error)) = state.failed.get(&key) {
            if now() - at < 60 {
                return with(cached.as_ref(), json!({"error": error, "near": near}));
            }
        }
        // One request at a time, as the public service asks.
        if !state.busy {
            state.busy = true;
            let engine = self.clone();
            std::thread::spawn(move || {
                let result = churches::fetch(area, near);
                let mut state = engine.churches.lock().unwrap();
                state.busy = false;
                match result {
                    Ok(list) => {
                        let _ = std::fs::create_dir_all(&*engine.home);
                        let _ = std::fs::write(&file, list.to_string());
                        if state.ready.len() >= 40 {
                            state.ready.clear();
                        }
                        state.failed.remove(&key);
                        state.ready.insert(key, filled(list, area));
                    }
                    Err(error) => {
                        state.failed.insert(key, (now(), error));
                    }
                }
            });
        }
        with(cached.as_ref(), json!({"pending": true, "near": near}))
    }

    /// Churches whose name holds every word asked for, among the areas the map
    /// has already loaded. Accents and capitals do not matter.
    fn search(&self, text: &str) -> Value {
        let want = calendar::plain(text);
        let words: Vec<&str> = want.split_whitespace().collect();
        if words.iter().map(|w| w.chars().count()).sum::<usize>() < 3 {
            return json!([]);
        }
        let mut found = BTreeMap::new();
        let mut take = |list: &Value| {
            for church in list.as_array().into_iter().flatten() {
                let name = calendar::plain(church["name"].as_str().unwrap_or(""));
                // Any of its names will do: Greek, English or the local one.
                let any = ["en", "local"].iter().fold(name.clone(), |all, k| all + " " + &calendar::plain(church[*k].as_str().unwrap_or("")));
                if found.len() < 2000 && words.iter().all(|w| any.contains(w)) {
                    found.insert(format!("{name} {} {}", church["lat"], church["lon"]), church.clone());
                }
            }
        };
        if self.demo {
            take(&demo_list());
        }
        for entry in std::fs::read_dir(&*self.home).into_iter().flatten().flatten() {
            let name = entry.file_name();
            if !self.demo && (name == "greece.json" || name.to_string_lossy().starts_with("map_")) {
                if let Some(area) = std::fs::read(entry.path()).ok().and_then(|b| serde_json::from_slice::<Value>(&b).ok()) {
                    take(&area["list"]);
                }
            }
        }
        found.into_values().collect()
    }

    pub fn handle(&self, url: &str) -> Answer {
        let (path, query) = url.split_once('?').unwrap_or((url, ""));
        let json_answer = |v: Value| (200, "application/json", v.to_string().into_bytes());
        let bad = || (400, "text/plain", b"bad request".to_vec());
        let (status, kind, body) = match path {
            "/" => (200, "text/html; charset=utf-8", PAGE.as_bytes().to_vec()),
            "/style.css" => (200, "text/css; charset=utf-8", STYLE.as_bytes().to_vec()),
            script if script.starts_with("/js/") => match SCRIPTS.iter().find(|(path, _)| *path == script) {
                Some((_, text)) => (200, "text/javascript; charset=utf-8", text.as_bytes().to_vec()),
                None => (404, "text/plain", b"not found".to_vec()),
            },
            "/land.json" => (200, "application/json", LAND.as_bytes().to_vec()),
            "/countries.json" => (200, "application/json", COUNTRIES.as_bytes().to_vec()),
            "/prayers.json" => (200, "application/json", PRAYERS.as_bytes().to_vec()),
            "/api/day" => match value(query, "date").and_then(date) {
                Some(day) => json_answer(calendar::about(day)),
                None => bad(),
            },
            "/api/month" => match value(query, "date").and_then(date) {
                Some(day) => json_answer(calendar::month(day)),
                None => bad(),
            },
            "/api/memorials" => match (value(query, "death").and_then(date), value(query, "today").and_then(date)) {
                (death, Some(today)) => json_answer(json!({
                    "list": death.map(|d| memorials::after(d, today)),
                    "souls": memorials::soul_saturdays(today),
                })),
                _ => bad(),
            },
            "/api/feasts" => match value(query, "date").and_then(date) {
                Some(day) => json_answer(
                    calendar::upcoming(day)
                        .into_iter()
                        .map(|(name, at)| {
                            let (y, m, d) = calendar::civil(at);
                            json!({"name": name, "date": format!("{y:04}-{m:02}-{d:02}"), "in": at - day})
                        })
                        .collect(),
                ),
                None => bad(),
            },
            "/api/find" => match (value(query, "name"), value(query, "date").and_then(date)) {
                (Some(name), Some(day)) => json_answer(
                    calendar::find(&decode(name), day)
                        .into_iter()
                        .map(|(name, at)| {
                            let (y, m, d) = calendar::civil(at);
                            json!({"name": name, "date": format!("{y:04}-{m:02}-{d:02}"), "in": at - day})
                        })
                        .collect(),
                ),
                _ => bad(),
            },
            "/api/calendar" => match value(query, "date").and_then(date) {
                Some(day) => {
                    let names: Vec<String> = query.split('&').filter_map(|p| p.strip_prefix("name=")).map(decode).take(100).collect();
                    let church = decode(value(query, "church").unwrap_or(""));
                    let parish = value(query, "feast").and_then(|f| ics::Feast::read(&decode(f))).map(|f| (church.as_str(), f));
                    let file = ics::file(day, &names, parish, value(query, "lang") == Some("el"));
                    (200, "text/calendar; charset=utf-8", file.into_bytes())
                }
                None => bad(),
            },
            "/api/passage" => json_answer(bible::passage(&decode(value(query, "c").unwrap_or("")))),
            "/api/search" => json_answer(self.search(&decode(value(query, "q").unwrap_or("")))),
            "/api/greece" => json_answer(self.download(value(query, "download") == Some("1"))),
            "/api/churches" => json_answer(self.churches(&decode(value(query, "area").unwrap_or("")))),
            _ => (404, "text/plain", b"not found".to_vec()),
        };
        Answer { status, kind, body }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serves_the_day_and_finds_names() {
        let engine = Engine::new(PathBuf::new(), true);
        let get = |url: &str| serde_json::from_slice::<Value>(&engine.handle(url).body).unwrap();
        let day = get("/api/day?date=2026-12-25");
        assert_eq!(day["feasts"][0], "Χριστούγεννα");
        assert_eq!(day["pascha"]["date"], "2027-05-02");
        let found = get("/api/find?date=2026-12-25&name=%CE%9D%CE%AF%CE%BA%CE%BF%CF%82");
        assert_eq!(found[0]["date"], "2027-12-06");
        assert_eq!(engine.handle("/api/day?date=junk").status, 400);
        assert_eq!(engine.handle("/api/day?date=3000-01-01").status, 400);
        assert_eq!(engine.handle("/style.css").status, 200);
        // every script the page asks for is there
        for line in PAGE.lines().filter_map(|l| l.strip_prefix("<script src=\"")) {
            assert_eq!(engine.handle(line.split('"').next().unwrap()).status, 200, "{line}");
        }
        assert_eq!(engine.handle("/nothing").status, 404);
        assert!(get("/api/churches?area=34,19,42,30")["list"].is_array());
    }

    #[test]
    fn searches_the_loaded_areas() {
        let home = std::env::temp_dir().join(format!("synaxarion-test-{}", std::process::id()));
        std::fs::create_dir_all(&home).unwrap();
        let area = json!({"list": [{"name": "Άγιος Σπυρίδων", "lat": 39.6, "lon": 19.9, "monastery": false}]});
        std::fs::write(home.join("map_a.json"), area.to_string()).unwrap();
        std::fs::write(home.join("map_b.json"), area.to_string()).unwrap();
        let engine = Engine::new(home.clone(), false);
        assert_eq!(engine.search("σπυριδων αγιος").as_array().unwrap().len(), 1);
        assert_eq!(engine.search("Νικόλαος"), json!([]));
        assert_eq!(engine.search("α"), json!([]));
        // The downloaded copy of Greece serves the map and the search.
        let all = json!({"list": [{"name": "Άγιος Νικόλαος", "lat": 39.61, "lon": 19.91, "monastery": false}]});
        std::fs::write(home.join("greece.json"), all.to_string()).unwrap();
        assert_eq!(engine.download(false)["count"], 1);
        assert_eq!(engine.search("Νικόλαος").as_array().unwrap().len(), 1);
        std::fs::remove_dir_all(home).unwrap();
    }
}
