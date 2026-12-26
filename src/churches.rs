//! Churches and monasteries from OpenStreetMap, through the public Overpass
//! service. Answers are cached for a week to keep the requests few.

use serde_json::{json, Value};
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
pub const NAMES: u64 = 2;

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
    format!("[out:json][timeout:50];({what});out center 4000;{coast}")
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
    Ok(elements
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
            let name = tags["name:el"].as_str().or_else(|| tags["name"].as_str()).unwrap_or("");
            let monastery = tags["amenity"] == "monastery" || name.contains("Μονή");
            let mut church = json!({"name": name, "lat": lat, "lon": lon, "monastery": monastery});
            // For churches abroad: the English name, and the one written there.
            if let Some(en) = tags["name:en"].as_str().or_else(|| tags["int_name"].as_str()) {
                church["en"] = en.into();
            }
            if let Some(local) = tags["name"].as_str().filter(|l| *l != name) {
                church["local"] = local.into();
            }
            Some(church)
        })
        .collect())
}

/// Every church and monastery in Greece, in one large request.
pub fn fetch_greece() -> Result<Value, String> {
    let ask = r#"[out:json][timeout:180];area["ISO3166-1"="GR"]["admin_level"="2"]->.gr;(nwr["amenity"="place_of_worship"]["religion"="christian"](area.gr);nwr["amenity"="monastery"](area.gr););out center;"#;
    Ok(json!({"list": parse(&send(ask, 200)?)?, "names": NAMES}))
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
    fn takes_the_coastline_apart_from_the_churches() {
        let body = r#"{"elements":[{"type":"way","tags":{"natural":"coastline"},"geometry":[{"lat":39.6,"lon":19.9},{"lat":39.7,"lon":19.8}]},
            {"lat":1,"lon":2,"tags":{"name":"A"}}]}"#;
        assert_eq!(parse(body).unwrap().as_array().unwrap().len(), 1);
        assert_eq!(coast(body), json!([[[19.9, 39.6], [19.8, 39.7]]]));
        assert!(query(request("39.1,19.6,39.9,20.2").unwrap().0, true).contains("coastline"));
        assert!(!query(request("34.5,19,42,30").unwrap().0, false).contains("coastline"));
    }
}
