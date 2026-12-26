//! The church year: Pascha, feasts, fasting, the tone and name days.
//! Days are counted from 1 January 1970. Fixed feasts follow the Revised
//! Julian (new) calendar and Pascha the Julian, as in the Church of Greece.
//! Correct from 1924 to 2099.

use serde_json::{json, Value};
use std::sync::OnceLock;

pub fn day(y: i64, m: i64, d: i64) -> i64 {
    let y = y - i64::from(m <= 2);
    let era = y.div_euclid(400);
    let yoe = y - era * 400;
    let doy = (153 * ((m + 9) % 12) + 2) / 5 + d - 1;
    era * 146_097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719_468
}

pub fn civil(day: i64) -> (i64, i64, i64) {
    let z = day + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    (yoe + era * 400 + i64::from(m <= 2), m, doy - (153 * mp + 2) / 5 + 1)
}

/// 0 is Sunday.
pub fn weekday(day: i64) -> i64 {
    (day + 4).rem_euclid(7)
}

/// The Julian computus, moved 13 days to the civil calendar.
pub fn pascha(y: i64) -> i64 {
    let d = (19 * (y % 19) + 15) % 30;
    let e = (2 * (y % 4) + 4 * (y % 7) - d + 34) % 7;
    day(y, (d + e + 114) / 31, (d + e + 114) % 31 + 1) + 13
}

/// The tone of the week, 1 to 8; none in Holy and Bright Week.
pub fn tone(at: i64) -> Option<i64> {
    let y = civil(at).0;
    if (-7..7).contains(&(at - pascha(y))) {
        return None;
    }
    let thomas = |y| pascha(y) + 7;
    let start = if at >= thomas(y) { thomas(y) } else { thomas(y - 1) };
    Some((at - start) / 7 % 8 + 1)
}

/// The fast of a day in general Greek practice, and why.
pub fn fasting(at: i64) -> (&'static str, &'static str) {
    const NONE: &str = "No fast";
    const FISH: &str = "Fish allowed";
    const OIL: &str = "Oil and wine allowed";
    const FAST: &str = "Fast";
    const STRICT: &str = "Strict fast, no oil";
    let (y, m, d) = civil(at);
    let e = at - pascha(y);
    let w = weekday(at);
    let (wed_fri, weekend) = (w == 3 || w == 5, w == 0 || w == 6);

    if (m == 12 && d >= 25) || (m == 1 && d <= 4) {
        return (NONE, "the twelve days of Christmas");
    }
    if (-70..=-64).contains(&e) {
        return (NONE, "week of the Publican and the Pharisee");
    }
    if (0..7).contains(&e) {
        return (NONE, "Bright Week");
    }
    if (49..56).contains(&e) {
        return (NONE, "week after Pentecost");
    }
    if (m, d) == (1, 5) {
        return (if weekend { OIL } else { STRICT }, "eve of Theophany");
    }
    if (m, d) == (1, 6) {
        return (NONE, "Theophany");
    }
    if (-55..=-49).contains(&e) {
        return ("Dairy, eggs and fish, no meat", "cheesefare week");
    }
    if (-48..0).contains(&e) {
        return match (e, m, d) {
            (-7, _, _) => (FISH, "Palm Sunday"),
            (_, 3, 25) => (if e < -7 { FISH } else { OIL }, "Annunciation"),
            (-1, _, _) => (STRICT, "Holy Saturday"),
            (-3, _, _) => (OIL, "Holy Thursday"),
            _ => (if weekend { OIL } else { STRICT }, if e >= -6 { "Holy Week" } else { "Great Lent" }),
        };
    }
    if (m, d) == (3, 25) {
        return (FISH, "Annunciation");
    }
    if (m, d) == (8, 29) || (m, d) == (9, 14) {
        return (if weekend { OIL } else { FAST }, if m == 8 { "beheading of the Forerunner" } else { "Exaltation of the Cross" });
    }
    if m == 8 && d < 15 {
        return match d {
            6 => (FISH, "Transfiguration"),
            _ => (if weekend { OIL } else { STRICT }, "Dormition fast"),
        };
    }
    if e >= 57 && (m < 6 || (m == 6 && d <= 28)) {
        let level = match w {
            3 | 5 => FAST,
            1 => OIL,
            _ => FISH,
        };
        return (level, "Apostles' fast");
    }
    if (m == 11 && d >= 15) || (m == 12 && d <= 24) {
        let level = if (m, d) == (11, 21) {
            FISH
        } else if (m, d) == (12, 24) {
            if weekend { OIL } else { STRICT }
        } else if m == 12 && d >= 18 {
            if weekend { OIL } else { FAST }
        } else if wed_fri {
            FAST
        } else {
            FISH
        };
        return (level, "Nativity fast");
    }
    if wed_fri {
        let feast = matches!((m, d), (1, 7) | (2, 2) | (6, 24) | (6, 29) | (8, 6) | (8, 15) | (9, 8) | (11, 21));
        return if feast { (FISH, "feast on a fasting day") } else { (FAST, if w == 3 { "Wednesday" } else { "Friday" }) };
    }
    (NONE, "")
}

/// The long fast a day belongs to, if any.
fn long_fast_of(at: i64) -> Option<&'static str> {
    let (y, m, d) = civil(at);
    let e = at - pascha(y);
    match () {
        _ if (-48..0).contains(&e) => Some("Great Lent"),
        // It has no days at all in years when Pascha is very late.
        _ if e >= 57 && (m < 6 || (m == 6 && d <= 28)) => Some("Apostles' fast"),
        _ if m == 8 && d < 15 => Some("Dormition fast"),
        _ if (m == 11 && d >= 15) || (m == 12 && d <= 24) => Some("Nativity fast"),
        _ => None,
    }
}

/// The long fast being kept on a day, or else the next one: its name, first and last day.
pub fn long_fast(at: i64) -> Option<(&'static str, i64, i64)> {
    let (mut first, name) = (at..at + 400).find_map(|d| long_fast_of(d).map(|n| (d, n)))?;
    let mut last = first;
    while long_fast_of(first - 1) == Some(name) {
        first -= 1;
    }
    while long_fast_of(last + 1) == Some(name) {
        last += 1;
    }
    Some((name, first, last))
}

/// The season of the church year that sets the app's colours.
pub fn season(at: i64) -> &'static str {
    let (y, m, d) = civil(at);
    let e = at - pascha(y);
    if (-48..0).contains(&e) {
        "lent" // Great Lent and Holy Week
    } else if (0..39).contains(&e) {
        "pascha" // until the Ascension
    } else if (m == 12 && d >= 25) || (m == 1 && d <= 6) {
        "christmas"
    } else {
        "ordinary"
    }
}

/// A name-day date such as "23/04" in a given year. Saint George and Saint
/// Mark move into Bright Week when they would fall before Pascha.
fn name_date(y: i64, date: &str) -> Option<i64> {
    let (d, m) = date.split_once('/')?;
    let (d, m) = (d.parse().ok()?, m.parse().ok()?);
    let at = day(y, m, d);
    let moved = match (m, d) {
        (4, 23) if at <= pascha(y) => pascha(y) + 1,
        (4, 25) if at <= pascha(y) => pascha(y) + 2,
        _ => at,
    };
    Some(moved)
}

struct Names {
    fixed: Vec<(Vec<String>, String)>,
    moving: Vec<(Vec<String>, i64)>,
}

fn names() -> &'static Names {
    static NAMES: OnceLock<Names> = OnceLock::new();
    NAMES.get_or_init(|| {
        let read = |text: &str| serde_json::from_str::<Value>(text.trim_start_matches('\u{feff}')).expect("bundled name days");
        let list = |v: &Value| -> Vec<String> { v.as_array().map(|a| a.iter().filter_map(|n| n.as_str().map(str::to_string)).collect()).unwrap_or_default() };
        let fixed = read(include_str!("../assets/names_fixed.json"));
        let moving = read(include_str!("../assets/names_moving.json"));
        // Common names the bundled list lacks, added by hand.
        let added: [(&[&str], &str); 4] = [
            (&["Γεώργιος", "Γιώργος", "Γιώργης", "Γεωργία", "Γωγώ"], "23/04"),
            (&["Μάρκος", "Μαρκία"], "25/04"),
            (&["Μαρία", "Μαίρη", "Μάριος", "Παναγιώτης", "Παναγιώτα", "Δέσποινα"], "15/08"),
            (&["Άννα"], "09/12"),
        ];
        let added = added.iter().map(|(group, date)| (group.iter().map(|n| n.to_string()).collect(), date.to_string()));
        Names {
            fixed: fixed["data"].as_array().into_iter().flatten().filter_map(|e| Some((list(&e["names"]), e["date"].as_str()?.to_string()))).filter(|e| !e.0.is_empty()).chain(added).collect(),
            moving: moving["special"].as_array().into_iter().flatten().filter_map(|e| Some((list(&e["variations"]), e["toEaster"].as_i64()?))).filter(|e| !e.0.is_empty()).collect(),
        }
    })
}

/// The groups of names celebrating on a day.
pub fn name_days(at: i64) -> Vec<&'static [String]> {
    let y = civil(at).0;
    let n = names();
    n.fixed
        .iter()
        .filter(|e| name_date(y, &e.1) == Some(at))
        .map(|e| e.0.as_slice())
        .chain(n.moving.iter().filter(|e| pascha(y) + e.1 == at).map(|e| e.0.as_slice()))
        .collect()
}

/// Lower case without Greek accents, for matching.
pub fn plain(text: &str) -> String {
    text.to_lowercase()
        .chars()
        .map(|c| match c {
            'ά' => 'α',
            'έ' => 'ε',
            'ή' => 'η',
            'ί' | 'ϊ' | 'ΐ' => 'ι',
            'ό' => 'ο',
            'ύ' | 'ϋ' | 'ΰ' => 'υ',
            'ώ' => 'ω',
            'ς' => 'σ',
            other => other,
        })
        .collect()
}

/// When a name celebrates next: exact matches first, then names starting so.
pub fn find(name: &str, today: i64) -> Vec<(String, i64)> {
    let want = plain(name.trim());
    if want.chars().count() < 2 {
        return Vec::new();
    }
    let y = civil(today).0;
    let n = names();
    let next = |dates: [Option<i64>; 2]| dates.into_iter().flatten().find(|d| *d >= today);
    let mut found: Vec<(bool, i64, String)> = n
        .fixed
        .iter()
        .map(|e| (&e.0, next([name_date(y, &e.1), name_date(y + 1, &e.1)])))
        .chain(n.moving.iter().map(|e| (&e.0, next([Some(pascha(y) + e.1), Some(pascha(y + 1) + e.1)]))))
        .filter_map(|(group, at)| {
            let hit = group.iter().find(|g| plain(g) == want).or_else(|| group.iter().find(|g| plain(g).starts_with(&want)))?;
            Some((plain(hit) != want, at?, hit.clone()))
        })
        .collect();
    found.sort();
    found.into_iter().take(8).map(|f| (f.2, f.1)).collect()
}

/// Great and well-loved feasts, each with a word to match church names by.
pub fn feasts(at: i64) -> Vec<(&'static str, &'static str)> {
    let y = civil(at).0;
    let fixed: [(i64, i64, &str, &str); 24] = [
        (1, 1, "Περιτομή του Χριστού · Αγίου Βασιλείου", "βασιλει"),
        (1, 6, "Άγια Θεοφάνεια", "θεοφαν"),
        (1, 30, "Τριών Ιεραρχών", "ιεραρχ"),
        (2, 2, "Υπαπαντή του Κυρίου", "υπαπαντ"),
        (3, 25, "Ευαγγελισμός της Θεοτόκου", "ευαγγελισ"),
        (5, 21, "Αγίων Κωνσταντίνου και Ελένης", "κωνσταντιν"),
        (6, 24, "Γενέσιον του Προδρόμου", "προδρομ"),
        (6, 29, "Αγίων Πέτρου και Παύλου", "πετρου"),
        (7, 20, "Προφήτη Ηλία", "ηλια"),
        (8, 6, "Μεταμόρφωση του Σωτήρος", "μεταμορφωσ"),
        (8, 15, "Κοίμηση της Θεοτόκου", "κοιμησ"),
        (8, 29, "Αποτομή του Προδρόμου", "προδρομ"),
        (9, 8, "Γενέθλιον της Θεοτόκου", "γενεθλι"),
        (9, 14, "Ύψωση του Τιμίου Σταυρού", "σταυρ"),
        (10, 26, "Αγίου Δημητρίου", "δημητρι"),
        (11, 8, "Σύναξη των Αρχαγγέλων", "ταξιαρχ"),
        (11, 21, "Εισόδια της Θεοτόκου", "εισοδι"),
        (11, 30, "Αγίου Ανδρέα", "ανδρε"),
        (12, 6, "Αγίου Νικολάου", "νικολα"),
        (12, 12, "Αγίου Σπυρίδωνα", "σπυριδ"),
        (12, 17, "Αγίου Διονυσίου", "διονυσ"),
        (12, 25, "Χριστούγεννα", "χριστου"),
        (12, 26, "Σύναξη της Θεοτόκου", "παναγια"),
        (12, 27, "Αγίου Στεφάνου", "στεφαν"),
    ];
    let moving: [(i64, &str, &str); 10] = [
        (-48, "Καθαρά Δευτέρα", ""),
        (-42, "Κυριακή της Ορθοδοξίας", ""),
        (-7, "Κυριακή των Βαΐων", ""),
        (-2, "Μεγάλη Παρασκευή", ""),
        (0, "Άγιον Πάσχα", "αναστασ"),
        (5, "Ζωοδόχου Πηγής", "ζωοδοχ"),
        (39, "Ανάληψη του Κυρίου", "αναληψ"),
        (49, "Πεντηκοστή", "τριαδ"),
        (50, "Αγίου Πνεύματος", "πνευματ"),
        (56, "Αγίων Πάντων", "παντων"),
    ];
    let mut out: Vec<_> = moving.iter().filter(|f| pascha(y) + f.0 == at).map(|f| (f.1, f.2)).collect();
    out.extend(fixed.iter().filter(|f| day(y, f.0, f.1) == at).map(|f| (f.2, f.3)));
    if name_date(y, "23/04") == Some(at) {
        out.push(("Αγίου Γεωργίου", "γεωργι"));
    }
    out
}

/// Each feast of the list with the day it next falls on, soonest first.
pub fn upcoming(today: i64) -> Vec<(&'static str, i64)> {
    let mut out: Vec<(&'static str, i64)> = Vec::new();
    for at in today..today + 400 {
        for (name, _) in feasts(at) {
            if !out.iter().any(|f| f.0 == name) {
                out.push((name, at));
            }
        }
    }
    out
}

/// Word stems of today's saints, to light up churches that carry them.
pub fn stems(at: i64) -> Vec<String> {
    let mut out: Vec<String> = feasts(at).iter().map(|f| f.1.to_string()).filter(|s| !s.is_empty()).collect();
    // The very long list kept on All Saints is mostly not church names.
    for group in name_days(at).into_iter().filter(|g| g.len() < 60) {
        let first: Vec<char> = plain(&group[0]).chars().collect();
        if first.len() >= 5 {
            out.push(first[..first.len() - 2].iter().collect());
        }
    }
    out.sort();
    out.dedup();
    out
}

fn iso(at: i64) -> String {
    let (y, m, d) = civil(at);
    format!("{y:04}-{m:02}-{d:02}")
}

/// Everything the page shows about one day.
pub fn month(at: i64) -> Value {
    let (y, m, _) = civil(at);
    let next = if m == 12 { day(y + 1, 1, 1) } else { day(y, m + 1, 1) };
    (day(y, m, 1)..next)
        .map(|d| {
            let (fast, why) = fasting(d);
            json!({"date": iso(d), "weekday": weekday(d), "fast": fast, "why": why,
                "feasts": feasts(d).iter().map(|f| f.0).collect::<Vec<_>>(), "names": name_days(d)})
        })
        .collect()
}

pub fn about(at: i64) -> Value {
    let (level, why) = fasting(at);
    let next = (at + 1..at + 400).find(|d| !feasts(*d).is_empty());
    let y = civil(at).0;
    let easter = if at <= pascha(y) { pascha(y) } else { pascha(y + 1) };
    json!({
        "date": iso(at),
        "weekday": weekday(at),
        "tone": tone(at),
        "readings": crate::readings::on(&iso(at)),
        "season": season(at),
        "fast": level,
        "why": why,
        "feasts": feasts(at).iter().map(|f| f.0).collect::<Vec<_>>(),
        "names": name_days(at),
        "stems": stems(at),
        "next": next.map(|d| json!({"date": iso(d), "in": d - at, "name": feasts(d)[0].0})),
        "pascha": {"date": iso(easter), "in": easter - at},
        "longFast": long_fast(at).map(|(name, first, last)| json!({
            "name": name, "from": iso(first), "to": iso(last), "length": last - first + 1, "in": first - at,
        })),
        "week": (at + 1..at + 8).map(|d| json!({
            "date": iso(d), "weekday": weekday(d), "fast": fasting(d).0,
            "feasts": feasts(d).iter().map(|f| f.0).collect::<Vec<_>>(),
            "names": name_days(d).iter().filter(|g| g.len() < 60).map(|g| g[0].clone()).collect::<Vec<_>>(),
        })).collect::<Vec<_>>(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn has(at: i64, name: &str) -> bool {
        name_days(at).iter().any(|g| g.iter().any(|n| n == name))
    }

    #[test]
    fn pascha_falls_where_published() {
        for (y, m, d) in [(2023, 4, 16), (2024, 5, 5), (2025, 4, 20), (2026, 4, 12), (2027, 5, 2), (2028, 4, 16)] {
            assert_eq!(pascha(y), day(y, m, d), "{y}");
            assert_eq!(weekday(pascha(y)), 0);
        }
        assert_eq!(civil(day(2026, 12, 25)), (2026, 12, 25));
    }

    #[test]
    fn says_when_each_feast_comes_next() {
        let list = upcoming(day(2026, 12, 26));
        let when = |name: &str| list.iter().find(|f| f.0 == name).map(|f| civil(f.1));
        assert_eq!(list.len(), 35);
        assert_eq!(when("Άγιον Πάσχα"), Some((2027, 5, 2)));
        assert_eq!(when("Αγίου Νικολάου"), Some((2027, 12, 6)));
        assert_eq!(when("Σύναξη της Θεοτόκου"), Some((2026, 12, 26)));
    }

    #[test]
    fn looks_ahead_to_the_long_fasts() {
        let is = |at: i64, name: &str, from: (i64, i64, i64), to: (i64, i64, i64)| {
            let (found, first, last) = long_fast(at).unwrap();
            assert_eq!((found, civil(first), civil(last)), (name, from, to));
        };
        is(day(2026, 12, 26), "Great Lent", (2027, 3, 15), (2027, 5, 1));
        is(day(2027, 4, 1), "Great Lent", (2027, 3, 15), (2027, 5, 1));
        // Pascha late in 2027 leaves one day; later still in 2024, none at all.
        is(day(2027, 5, 2), "Apostles' fast", (2027, 6, 28), (2027, 6, 28));
        is(day(2024, 5, 10), "Dormition fast", (2024, 8, 1), (2024, 8, 14));
        is(day(2026, 11, 20), "Nativity fast", (2026, 11, 15), (2026, 12, 24));
    }

    #[test]
    fn lists_a_whole_month() {
        let feb = month(day(2028, 2, 14));
        assert_eq!(feb.as_array().unwrap().len(), 29);
        assert_eq!(feb[0]["date"], "2028-02-01");
        let dec = month(day(2026, 12, 31));
        assert_eq!(dec.as_array().unwrap().len(), 31);
        assert_eq!(dec[24]["feasts"][0], "Χριστούγεννα");
    }

    #[test]
    fn follows_the_fasts() {
        let f = |y, m, d| fasting(day(y, m, d)).0;
        assert_eq!(f(2026, 12, 25), "No fast"); // a Friday
        assert_eq!(f(2027, 1, 8), "Fast");
        assert_eq!(f(2027, 3, 15), "Strict fast, no oil"); // Clean Monday
        assert_eq!(f(2027, 3, 25), "Fish allowed");
        assert_eq!(f(2027, 5, 1), "Strict fast, no oil"); // Holy Saturday
        assert_eq!(f(2027, 5, 7), "No fast"); // Bright Friday
        assert_eq!(f(2026, 8, 6), "Fish allowed");
        assert_eq!(f(2026, 11, 17), "Fish allowed");
        assert_eq!(f(2026, 11, 18), "Fast");
    }

    #[test]
    fn knows_the_seasons() {
        let p = pascha(2027);
        assert_eq!([p - 49, p - 48, p - 1, p, p + 38, p + 39].map(season), ["ordinary", "lent", "lent", "pascha", "pascha", "ordinary"]);
        assert_eq!(season(day(2026, 12, 25)), "christmas");
        assert_eq!(season(day(2027, 1, 7)), "ordinary");
    }

    #[test]
    fn counts_the_tones() {
        let thomas = pascha(2027) + 7;
        assert_eq!(tone(thomas), Some(1));
        assert_eq!(tone(thomas + 7), Some(2));
        assert_eq!(tone(thomas + 56), Some(1));
        assert_eq!(tone(pascha(2027)), None);
        assert!(tone(day(2027, 1, 10)).is_some());
    }

    #[test]
    fn knows_the_name_days() {
        assert!(has(day(2026, 12, 6), "Νίκος"));
        assert!(has(pascha(2027), "Αναστασία"));
        // 23 April 2027 is in Lent, so George moves to Bright Monday.
        assert!(has(day(2027, 5, 3), "Γεώργιος"));
        assert!(!has(day(2027, 4, 23), "Γεώργιος"));
        assert!(has(day(2026, 4, 23), "Γεώργιος"));
        assert_eq!(find("νικος", day(2026, 12, 25))[0].1, day(2027, 12, 6));
        assert!(find("x", 0).is_empty());
        assert!(stems(day(2026, 12, 6)).iter().any(|s| s == "νικολα"));
    }
}
