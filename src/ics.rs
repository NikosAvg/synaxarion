//! A calendar file of your people's name days and your parish's feast, for
//! any calendar app. Dates are written out one by one, because name days that
//! follow Pascha do not repeat on the same date.

use crate::calendar;

const YEARS: usize = 3;

/// When a parish keeps its feast.
#[derive(Clone, Copy)]
pub enum Feast {
    /// Day and month.
    Fixed(i64, i64),
    /// Days after Pascha, or before it if negative.
    Moving(i64),
}

impl Feast {
    /// Reads "DD/MM" or "P+39".
    pub fn read(text: &str) -> Option<Feast> {
        if let Some(after) = text.strip_prefix('P') {
            return after.parse().ok().filter(|n| (-70..=70).contains(n)).map(Feast::Moving);
        }
        let (day, month) = text.split_once('/')?;
        let (day, month) = (day.parse().ok()?, month.parse().ok()?);
        ((1..=31).contains(&day) && (1..=12).contains(&month)).then_some(Feast::Fixed(day, month))
    }
}

/// The next dates of a feast that moves with Pascha.
fn moving(today: i64, after: i64) -> Vec<i64> {
    let year = calendar::civil(today).0;
    (year..=year + YEARS as i64).map(|y| calendar::pascha(y) + after).filter(|at| *at >= today).take(YEARS).collect()
}

/// Text as iCalendar wants it.
fn escape(text: &str) -> String {
    text.replace('\\', "\\\\").replace(';', "\\;").replace(',', "\\,").replace(['\r', '\n'], " ")
}

/// Adds a line, folded so that none is longer than 75 bytes.
fn line(out: &mut String, text: &str) {
    let mut used = 0;
    for c in text.chars() {
        if used + c.len_utf8() > 75 {
            out.push_str("\r\n ");
            used = 1;
        }
        out.push(c);
        used += c.len_utf8();
    }
    out.push_str("\r\n");
}

fn stamp(day: i64) -> String {
    let (y, m, d) = calendar::civil(day);
    format!("{y:04}{m:02}{d:02}")
}

/// One all-day event. The same person and date always get the same ID.
fn event(out: &mut String, today: i64, day: i64, key: &str, title: &str) {
    let id: String = key.bytes().map(|b| format!("{b:02x}")).collect();
    for text in [
        "BEGIN:VEVENT".to_string(),
        format!("UID:{}-{id}@synaxarion", stamp(day)),
        format!("DTSTAMP:{}T000000Z", stamp(today)),
        format!("DTSTART;VALUE=DATE:{}", stamp(day)),
        format!("DTEND;VALUE=DATE:{}", stamp(day + 1)),
        format!("SUMMARY:{}", escape(title)),
        "TRANSP:TRANSPARENT".to_string(),
        "END:VEVENT".to_string(),
    ] {
        line(out, &text);
    }
}

/// The next dates of a feast kept on the same day and month each year.
fn yearly(today: i64, day: i64, month: i64) -> Vec<i64> {
    let year = calendar::civil(today).0;
    (year..=year + YEARS as i64)
        .map(|y| (calendar::day(y, month, day), month))
        // 29 February exists only in leap years.
        .filter(|(at, month)| *at >= today && calendar::civil(*at).1 == *month)
        .map(|(at, _)| at)
        .take(YEARS)
        .collect()
}

/// `names` are your people; `parish` is its name and feast.
pub fn file(today: i64, names: &[String], parish: Option<(&str, Feast)>, greek: bool) -> String {
    let mut out = String::new();
    for text in ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Synaxarion//EN", "CALSCALE:GREGORIAN"] {
        line(&mut out, text);
    }
    for name in names {
        let title = if greek { format!("Γιορτή: {name}") } else { format!("Name day: {name}") };
        let mut from = today;
        for _ in 0..YEARS {
            let Some((_, at)) = calendar::find(name, from).into_iter().next() else { break };
            event(&mut out, today, at, name, &title);
            from = at + 1;
        }
    }
    if let Some((church, feast)) = parish {
        let title = if greek { format!("Πανήγυρη: {church}") } else { format!("Parish feast: {church}") };
        let dates = match feast {
            Feast::Fixed(day, month) => yearly(today, day, month),
            Feast::Moving(after) => moving(today, after),
        };
        for at in dates {
            event(&mut out, today, at, church, &title);
        }
    }
    line(&mut out, "END:VCALENDAR");
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn writes_three_years_of_each() {
        let today = calendar::day(2026, 12, 26);
        let out = file(today, &["Νίκος".to_string(), "Γιώργος".to_string()], Some(("Άγιος Σπυρίδων, Κέρκυρα", Feast::Fixed(12, 12))), true);
        assert_eq!(out.matches("BEGIN:VEVENT").count(), 9);
        assert!(out.contains("DTSTART;VALUE=DATE:20271206"));
        // Saint George moves when Pascha comes late: 2027 is after 23 April.
        assert!(out.contains("DTSTART;VALUE=DATE:20270503"));
        assert!(out.contains("DTSTART;VALUE=DATE:20271212"));
        assert!(out.replace("\r\n ", "").contains("Άγιος Σπυρίδων\\, Κέρκυρα"));
        assert!(out.split("\r\n").all(|l| l.len() <= 75));
        // Ascension follows Pascha: 10 June 2027, 25 May 2028.
        let moved = file(today, &[], Feast::read("P+39").map(|f| ("Ανάληψη", f)), true);
        assert!(moved.contains("DTSTART;VALUE=DATE:20270610") && moved.contains("DTSTART;VALUE=DATE:20280525"));
        assert!(Feast::read("P+400").is_none() && Feast::read("32/1").is_none() && Feast::read("x").is_none());
    }
}
