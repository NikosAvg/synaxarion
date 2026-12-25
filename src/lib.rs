//! Synaxarion: the day in the church year, and Lumen Grid, its map.

pub mod calendar;
pub mod churches;

use serde_json::{json, Value};
use std::collections::BTreeMap;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

const PAGE: &str = include_str!("../assets/index.html");
const LAND: &str = include_str!("../assets/land.json");
const WEEK: u64 = 7 * 86_400;

#[derive(Default)]
struct Churches {
    busy: bool,
    ready: BTreeMap<String, Value>,
    failed: BTreeMap<String, (u64, String)>,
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
    }
    reply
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

    fn churches(&self, view: &str) -> Value {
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
        if fresh {
            if let Some(list) = &cached {
                state.ready.insert(key, list.clone());
                return with(Some(list), json!({"near": near}));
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
                        state.ready.insert(key, list);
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
                if found.len() < 2000 && words.iter().all(|w| name.contains(w)) {
                    found.insert(format!("{name} {} {}", church["lat"], church["lon"]), church.clone());
                }
            }
        };
        if self.demo {
            take(&demo_list());
        }
        for entry in std::fs::read_dir(&*self.home).into_iter().flatten().flatten() {
            let name = entry.file_name();
            if !self.demo && name.to_string_lossy().starts_with("map_") {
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
            "/land.json" => (200, "application/json", LAND.as_bytes().to_vec()),
            "/api/day" => match value(query, "date").and_then(date) {
                Some(day) => json_answer(calendar::about(day)),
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
            "/api/search" => json_answer(self.search(&decode(value(query, "q").unwrap_or("")))),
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
        std::fs::remove_dir_all(home).unwrap();
    }
}
