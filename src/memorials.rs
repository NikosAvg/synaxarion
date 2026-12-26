//! The dates of memorials (mnemosyna) after a death, in general Greek practice.

use crate::calendar::{civil, day, pascha, weekday};
use serde_json::{json, Value};

/// Days on which memorials are not held: Lazarus Saturday to Thomas Sunday,
/// Ascension, Pentecost and the great feasts of the Lord and the Theotokos.
pub fn barred(at: i64) -> bool {
    let (y, m, d) = civil(at);
    let e = at - pascha(y);
    (-8..=7).contains(&e)
        || e == 39
        || e == 49
        || matches!((m, d), (1, 1) | (1, 6) | (2, 2) | (3, 25) | (8, 6) | (8, 15) | (9, 8) | (9, 14) | (11, 21) | (12, 25))
}

/// The same day of the month, so many months on, or the month's last day.
fn months_after(at: i64, n: i64) -> i64 {
    let (y, m, d) = civil(at);
    let months = y * 12 + (m - 1) + n;
    let (y, m) = (months.div_euclid(12), months.rem_euclid(12) + 1);
    let next = if m == 12 { day(y + 1, 1, 1) } else { day(y, m + 1, 1) };
    (day(y, m, 1) + d - 1).min(next - 1)
}

/// The nearest day of this weekday, on or before a date, that allows a memorial.
fn weekend_before(at: i64, wanted: i64) -> i64 {
    let mut d = at - (weekday(at) - wanted).rem_euclid(7);
    while barred(d) {
        d -= 7;
    }
    d
}

fn iso(at: i64) -> String {
    let (y, m, d) = civil(at);
    format!("{y:04}-{m:02}-{d:02}")
}

fn entry(kind: &str, years: i64, at: i64) -> Value {
    json!({"kind": kind, "years": years, "date": iso(at), "barred": barred(at),
        "saturday": iso(weekend_before(at, 6)), "sunday": iso(weekend_before(at, 0))})
}

/// Every memorial up to the third year, and after that the next yearly one.
/// The day of death counts as the first day.
pub fn after(death: i64, today: i64) -> Value {
    let mut list = vec![entry("3d", 0, death + 2), entry("9d", 0, death + 8), entry("40d", 0, death + 39)];
    for months in [3, 6, 9] {
        list.push(entry(&format!("{months}m"), 0, months_after(death, months)));
    }
    for years in 1..=3 {
        list.push(entry("year", years, months_after(death, 12 * years)));
    }
    if let Some(years) = (4..=150).find(|n| months_after(death, 12 * n) >= today) {
        if months_after(death, 36) < today {
            list.push(entry("year", years, months_after(death, 12 * years)));
        }
    }
    list.into()
}

/// The next Saturdays kept for all the departed: before Meatfare Sunday, the
/// first of Lent (Saint Theodore) and before Pentecost.
pub fn soul_saturdays(today: i64) -> Value {
    let year = civil(today).0;
    [year, year + 1]
        .iter()
        .flat_map(|&y| [(-57, "meatfare"), (-43, "theodore"), (48, "pentecost")].map(|(e, which)| (pascha(y) + e, which)))
        .filter(|(at, _)| *at >= today)
        .take(3)
        .map(|(at, which)| json!({"date": iso(at), "which": which}))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_from_the_day_of_death() {
        let list = after(day(2026, 11, 30), day(2026, 12, 1));
        let date = |i: usize| list[i]["date"].as_str().unwrap().to_string();
        assert_eq!(date(0), "2026-12-02");
        assert_eq!(date(1), "2026-12-08");
        assert_eq!(date(2), "2027-01-08");
        assert_eq!(date(3), "2027-02-28"); // no 30 February
        assert_eq!(date(6), "2027-11-30");
        assert_eq!(list.as_array().unwrap().len(), 9);
        assert_eq!(list[2]["saturday"], "2027-01-02");
        assert_eq!(list[2]["sunday"], "2027-01-03");
    }

    #[test]
    fn moves_off_days_without_memorials() {
        // Pascha 2027 is 2 May.
        assert!(barred(day(2027, 4, 24)) && barred(day(2027, 5, 9)));
        assert!(!barred(day(2027, 4, 17)) && !barred(day(2027, 5, 15)));
        assert_eq!(iso(weekend_before(day(2027, 5, 8), 6)), "2027-04-17");
        assert_eq!(iso(weekend_before(day(2027, 8, 15), 0)), "2027-08-08");
    }

    #[test]
    fn keeps_the_yearly_one_and_soul_saturdays() {
        let list = after(day(2010, 3, 10), day(2026, 12, 26));
        assert_eq!(list[9]["date"], "2027-03-10");
        assert_eq!(list[9]["years"], 17);
        let souls = soul_saturdays(day(2026, 12, 26));
        assert_eq!(souls[0]["date"], "2027-03-06");
        assert_eq!(souls[2]["date"], "2027-06-19");
    }
}
