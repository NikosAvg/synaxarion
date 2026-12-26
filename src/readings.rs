//! The Apostle and Gospel of each day's Liturgy, as references only.
//! Copied from the published calendar of the Greek Orthodox Archdiocese of
//! America (goarch.org) for 2026 and 2027, by way of the orthocal project.
//! Nothing is worked out here: a day that is not in the list shows nothing.

use serde_json::Value;
use std::sync::OnceLock;

/// `{"epistle": [...], "gospel": [...]}` for a date such as "2026-12-26".
pub fn on(date: &str) -> Value {
    static LIST: OnceLock<Value> = OnceLock::new();
    let list = LIST.get_or_init(|| serde_json::from_str(include_str!("../assets/readings.json")).expect("bundled readings"));
    match list.get(date) {
        Some(day) => serde_json::json!({"epistle": day[0], "gospel": day[1]}),
        None => Value::Null,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_published_readings_and_nothing_otherwise() {
        assert_eq!(on("2026-12-26")["epistle"][0], "1 Timothy 6:11-16");
        assert_eq!(on("2026-12-26")["gospel"][0], "Matthew 12:15-21");
        assert_eq!(on("2027-03-17"), Value::Null); // a Lenten weekday has no Liturgy
        assert_eq!(on("2028-01-01"), Value::Null);
    }
}
