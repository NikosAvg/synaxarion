//! Churches and monasteries from OpenStreetMap, through the public Overpass
//! service. Answers are cached for a week to keep the requests few.

use serde_json::{json, Value};
use std::collections::HashMap;
use std::io::Read;
use std::time::Duration;

#[derive(Clone, Copy, PartialEq, Debug)]
pub struct Box4 {
    pub south: f64,
    pub west: f64,
    pub north: f64,
    pub east: f64,
}

/// Which names a saved answer holds; an older one is asked for again.
pub const NAMES: u64 = 3;

/// The area to ask for: snapped outward to half degrees so that small moves
/// reuse the cache. `true` means near enough to list every church; otherwise
/// only monasteries. None when the view is too wide to ask at all.
pub fn request(view: &str) -> Option<(Box4, bool)> {
    let n: Vec<f64> = view.split(',').filter_map(|v| v.parse().ok()).collect();
    let [s, w, no, e] = n[..] else { return None };
    if !(n.iter().all(|v| v.is_finite()) && s < no && w < e && s >= -85.0 && no <= 85.0 && w >= -180.0 && e <= 180.0) {
        return None;
    }
    let (high, wide) = (no - s, e - w);
    if high > 14.0 || wide > 24.0 {
        return None;
    }
    let near = high <= 1.6 && wide <= 2.6;
    let step = if near { 0.5 } else { 2.0 };
    let down = |v: f64| (v / step).floor() * step;
    let up = |v: f64| (v / step).ceil() * step;
    Some((Box4 { south: down(s), west: down(w), north: up(no), east: up(e) }, near))
}

/// The outlines of the church buildings, to tell when a point is one of them.
const OUTLINES: &str = r#"way.all["building"]["amenity"="place_of_worship"];out geom qt;"#;

pub fn query(b: Box4, near: bool) -> String {
    let at = format!("({},{},{},{})", b.south, b.west, b.north, b.east);
    let what = if near {
        format!("nwr[\"amenity\"=\"place_of_worship\"][\"religion\"=\"christian\"]{at};nwr[\"amenity\"=\"monastery\"]{at};")
    } else {
        format!("nwr[\"amenity\"=\"monastery\"]{at};nwr[\"amenity\"=\"place_of_worship\"][\"religion\"=\"christian\"][\"name\"~\"Μονή\"]{at};")
    };
    // The bundled map is far too coarse up close, where churches by the shore
    // would seem to stand in the sea, so ask for the real coastline as well.
    let coast = if near { format!("way[\"natural\"=\"coastline\"]{at};out geom qt;") } else { String::new() };
    format!("[out:json][timeout:50];({what})->.all;.all out center 4000;{OUTLINES}{coast}")
}

/// The coastline pieces of an answer, each a line of [lon, lat] points.
pub fn coast(body: &str) -> Value {
    let all: Value = serde_json::from_str(body).unwrap_or_default();
    all["elements"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|e| e["tags"]["natural"] == "coastline")
        .filter_map(|e| e["geometry"].as_array())
        .map(|line| line.iter().filter_map(|p| Some(json!([p["lon"].as_f64()?, p["lat"].as_f64()?]))).collect::<Value>())
        .collect()
}

/// Orthodox and unmarked churches with their names and positions.
pub fn parse(body: &str) -> Result<Value, String> {
    let all: Value = serde_json::from_str(body).map_err(|e| format!("unreadable answer: {e}"))?;
    let elements = all["elements"].as_array().ok_or("no list in the answer")?;
    let found = elements
        .iter()
        .filter_map(|e| {
            let tags = &e["tags"];
            if tags["natural"] == "coastline" {
                return None;
            }
            if tags["denomination"].as_str().is_some_and(|d| !d.contains("orthodox")) {
                return None;
            }
            let lat = e["lat"].as_f64().or_else(|| e["center"]["lat"].as_f64())?;
            let lon = e["lon"].as_f64().or_else(|| e["center"]["lon"].as_f64())?;
            // Some carry their name only in one of the other name fields.
            let name = ["name:el", "name", "official_name:el", "official_name", "alt_name:el", "alt_name", "loc_name"]
                .iter()
                .find_map(|k| tags[*k].as_str())
                .map_or("", |n| n.split(';').next().unwrap_or("").trim());
            let monastery = tags["amenity"] == "monastery" || name.contains("Μονή");
            let mut church = json!({"name": name, "lat": lat, "lon": lon, "monastery": monastery});
            // For churches abroad: the English name, and the one written there.
            if let Some(en) = tags["name:en"].as_str().or_else(|| tags["int_name"].as_str()) {
                church["en"] = en.into();
            }
            if let Some(local) = tags["name"].as_str().filter(|l| *l != name) {
                church["local"] = local.into();
            }
            Some((e, church))
        })
        .collect();
    Ok(merge(elements, found))
}

/// A church is sometimes mapped twice, as its building and as a point inside
/// it. Only that is merged, never two churches that merely stand close, and a
/// point inside with a different name stays.
fn merge(elements: &[Value], found: Vec<(&Value, Value)>) -> Value {
    let at = |c: &Value| (c["lon"].as_f64().unwrap_or(0.0), c["lat"].as_f64().unwrap_or(0.0));
    let cell = |v: f64| (v * 100.0).floor() as i64;
    let mut points: HashMap<(i64, i64), Vec<usize>> = HashMap::new();
    let mut buildings: HashMap<u64, usize> = HashMap::new();
    for (i, (e, church)) in found.iter().enumerate() {
        if e["type"] == "node" && e["tags"]["amenity"] == "place_of_worship" {
            let (x, y) = at(church);
            points.entry((cell(x), cell(y))).or_default().push(i);
        } else if e["type"] == "way" {
            if let Some(id) = e["id"].as_u64() {
                buildings.insert(id, i);
            }
        }
    }
    let mut list: Vec<Option<Value>> = found.into_iter().map(|(_, c)| Some(c)).collect();
    for outline in elements.iter().filter(|e| e["geometry"].is_array()) {
        let Some(&building) = outline["id"].as_u64().and_then(|id| buildings.get(&id)) else { continue };
        let ring: Vec<(f64, f64)> = outline["geometry"].as_array().into_iter().flatten().filter_map(|p| Some((p["lon"].as_f64()?, p["lat"].as_f64()?))).collect();
        if ring.len() < 4 || ring.first() != ring.last() {
            continue;
        }
        let span = |v: fn(&(f64, f64)) -> f64| ring.iter().map(v).fold((f64::MAX, f64::MIN), |(lo, hi), v| (lo.min(v), hi.max(v)));
        let ((west, east), (south, north)) = (span(|p| p.0), span(|p| p.1));
        for x in cell(west)..=cell(east) {
            for y in cell(south)..=cell(north) {
                for &point in points.get(&(x, y)).into_iter().flatten() {
                    let (Some(p), Some(b)) = (&list[point], &list[building]) else { continue };
                    if !within(at(p), &ring) {
                        continue;
                    }
                    let (pn, bn) = (p["name"].as_str().unwrap_or(""), b["name"].as_str().unwrap_or(""));
                    // Which one goes: the one that says nothing the other does not.
                    let (gone, kept) = if pn.is_empty() || pn == bn {
                        (point, building)
                    } else if bn.is_empty() {
                        (building, point)
                    } else {
                        continue;
                    };
                    let Some(old) = list[gone].take() else { continue };
                    let Some(church) = list[kept].as_mut() else { continue };
                    for key in ["en", "local"] {
                        if church.get(key).is_none() {
                            if let Some(v) = old.get(key) {
                                church[key] = v.clone();
                            }
                        }
                    }
                    if old["monastery"] == true {
                        church["monastery"] = true.into();
                    }
                    // Where it was, so that a mark made there moves along.
                    let mut also = church["also"].as_array().cloned().unwrap_or_default();
                    also.push(json!([old["lat"], old["lon"]]));
                    also.extend(old["also"].as_array().cloned().unwrap_or_default());
                    church["also"] = also.into();
                }
            }
        }
    }
    list.into_iter().flatten().collect()
}

fn within(p: (f64, f64), ring: &[(f64, f64)]) -> bool {
    ring.windows(2).fold(false, |inside, w| {
        let ((ax, ay), (bx, by)) = (w[0], w[1]);
        let crosses = (ay > p.1) != (by > p.1) && p.0 < ax + (p.1 - ay) / (by - ay) * (bx - ax);
        inside != crosses
    })
}

/// Every church and monastery in Greece, in one large request.
pub fn fetch_greece() -> Result<Value, String> {
    let ask = r#"[out:json][timeout:180];area["ISO3166-1"="GR"]["admin_level"="2"]->.gr;(nwr["amenity"="place_of_worship"]["religion"="christian"](area.gr);nwr["amenity"="monastery"](area.gr);)->.all;.all out center;"#;
    Ok(json!({"list": parse(&send(&format!("{ask}{OUTLINES}"), 200)?)?, "names": NAMES}))
}

pub fn fetch(b: Box4, near: bool) -> Result<Value, String> {
    let body = send(&query(b, near), 60)?;
    Ok(json!({"list": parse(&body)?, "coast": coast(&body), "names": NAMES}))
}

fn send(ask: &str, seconds: u64) -> Result<String, String> {
    let agent = ureq::AgentBuilder::new().timeout(Duration::from_secs(seconds)).user_agent("synaxarion/0.8 (+https://github.com/NikosAvg/synaxarion)").build();
    let reply = agent.post("https://overpass-api.de/api/interpreter").send_form(&[("data", ask)]).map_err(|e| match e {
        ureq::Error::Status(429 | 504, _) => "the map server is busy, try again shortly".to_string(),
        ureq::Error::Status(code, _) => format!("the map server answered {code}"),
        other => format!("could not connect: {}", other.kind()),
    })?;
    // Coastlines are large: more than `into_string` accepts.
    let mut body = String::new();
    reply.into_reader().take(100_000_000).read_to_string(&mut body).map_err(|e| format!("cut off: {e}"))?;
    Ok(body)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn asks_for_less_when_far_away() {
        let (b, near) = request("39.1,19.6,39.9,20.2").unwrap();
        assert!(near);
        assert_eq!(b, Box4 { south: 39.0, west: 19.5, north: 40.0, east: 20.5 });
        assert!(!request("34.5,19,42,30").unwrap().1);
        assert!(request("-40,-90,60,90").is_none());
        assert!(request("1,2,x,4").is_none());
        assert!(query(b, true).contains("(39,19.5,40,20.5)"));
    }

    #[test]
    fn keeps_orthodox_and_unmarked_churches() {
        let body = r#"{"elements":[
            {"lat":1,"lon":2,"tags":{"name":"Άγιος Νικόλαος"}},
            {"center":{"lat":3,"lon":4},"tags":{"name":"Ιερά Μονή","denomination":"greek_orthodox"}},
            {"lat":5,"lon":6,"tags":{"name":"Duomo","denomination":"roman_catholic"}}]}"#;
        let list = parse(body).unwrap();
        assert_eq!(list.as_array().unwrap().len(), 2);
        assert_eq!(list[1]["monastery"], true);
        assert!(parse("<html>").is_err());
    }

    #[test]
    fn keeps_the_names_of_churches_abroad() {
        let body = r#"{"elements":[{"lat":1,"lon":2,"tags":{"name":"Свети Никола","name:el":"Άγιος Νικόλαος","name:en":"Saint Nicholas"}},
            {"lat":3,"lon":4,"tags":{"name":"Άγιος Δημήτριος"}}]}"#;
        let list = parse(body).unwrap();
        assert_eq!(list[0]["name"], "Άγιος Νικόλαος");
        assert_eq!(list[0]["en"], "Saint Nicholas");
        assert_eq!(list[0]["local"], "Свети Никола");
        assert!(list[1].get("local").is_none() && list[1].get("en").is_none());
    }

    #[test]
    fn merges_only_a_point_inside_its_own_building() {
        let square = r#""geometry":[{"lat":0,"lon":0},{"lat":0,"lon":1},{"lat":1,"lon":1},{"lat":1,"lon":0},{"lat":0,"lon":0}]"#;
        let answer = |building: &str, point: &str, lat: f64| {
            let body = format!(
                r#"{{"elements":[{{"type":"way","id":7,"center":{{"lat":0.5,"lon":0.5}},"tags":{{"amenity":"place_of_worship"{building}}}}},
                {{"type":"node","id":8,"lat":{lat},"lon":0.2,"tags":{{"amenity":"place_of_worship"{point}}}}},
                {{"type":"way","id":7,"tags":{{"amenity":"place_of_worship"}},{square}}}]}}"#
            );
            parse(&body).unwrap().as_array().unwrap().clone()
        };
        // An unnamed point inside is the same church, and so is one of the same name.
        let one = answer(r#","name":"Α""#, "", 0.3);
        assert_eq!((one.len(), &one[0]["name"]), (1, &json!("Α")));
        assert_eq!(one[0]["also"], json!([[0.3, 0.2]]));
        assert_eq!(answer(r#","name":"Α""#, r#","name":"Α""#, 0.3).len(), 1);
        // A named point in an unnamed building keeps its name.
        let named = answer("", r#","alt_name":"Β;Γ""#, 0.3);
        assert_eq!((named.len(), &named[0]["name"]), (1, &json!("Β")));
        // A different name, or a point outside, is another church.
        assert_eq!(answer(r#","name":"Α""#, r#","name":"Β""#, 0.3).len(), 2);
        assert_eq!(answer(r#","name":"Α""#, "", 1.5).len(), 2);
    }

    #[test]
    fn takes_the_coastline_apart_from_the_churches() {
        let body = r#"{"elements":[{"type":"way","tags":{"natural":"coastline"},"geometry":[{"lat":39.6,"lon":19.9},{"lat":39.7,"lon":19.8}]},
            {"lat":1,"lon":2,"tags":{"name":"A"}}]}"#;
        assert_eq!(parse(body).unwrap().as_array().unwrap().len(), 1);
        assert_eq!(coast(body), json!([[[19.9, 39.6], [19.8, 39.7]]]));
        assert!(query(request("39.1,19.6,39.9,20.2").unwrap().0, true).contains("coastline"));
        assert!(!query(request("34.5,19,42,30").unwrap().0, false).contains("coastline"));
    }
}
