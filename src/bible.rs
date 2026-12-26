//! The text of a reading such as "Acts 6:8-15; 7:1-5,47-60". Greek: the
//! Byzantine Textform of Robinson and Pierpont; Vamvas: his translation of
//! 1850; English: the World English Bible. All are public domain; the New
//! Testament only. Verses are numbered as in the Greek.

use serde_json::{json, Value};
use std::sync::OnceLock;

type Verse = (u32, u32);

/// Book, then the first and last verse of each stretch the citation names.
/// A piece may leave out the book or the chapter of the piece before it.
fn stretches(citation: &str) -> Option<Vec<(String, Verse, Verse)>> {
    let mut out = Vec::new();
    let (mut book, mut chapter) = (String::new(), 0);
    let number = |s: &str| s.trim().parse::<u32>().ok();
    for piece in citation.split([';', ',']) {
        let mut piece = piece.trim();
        // A book's name ends at the last space before the numbers.
        if let Some(at) = piece.find(|c: char| c.is_alphabetic()).and_then(|_| piece.rfind(' ')) {
            book = piece[..at].trim().to_string();
            piece = &piece[at + 1..];
        }
        let (from, to) = piece.split_once('-').unwrap_or((piece, ""));
        // "15.1" is used once or twice for "15:1".
        let from = match from.split_once([':', '.']) {
            Some((c, v)) => (number(c)?, number(v)?),
            None => (chapter, number(from)?),
        };
        let to = match to.split_once([':', '.']) {
            _ if to.is_empty() => from,
            Some((c, v)) => (number(c)?, number(v)?),
            None => (from.0, number(to)?),
        };
        if book.is_empty() || from.0 == 0 || to < from {
            return None;
        }
        chapter = to.0;
        out.push((book.clone(), from, to));
    }
    Some(out)
}

fn text() -> &'static Value {
    static TEXT: OnceLock<Value> = OnceLock::new();
    TEXT.get_or_init(|| serde_json::from_str(include_str!("../assets/bible.json")).expect("bundled New Testament"))
}

/// `{"verses": [{"book", "chapter", "verse", "el", "vamvas", "en", "gap"}]}`, or null if
/// the citation cannot be read. "gap" marks a jump over verses left out.
pub fn passage(citation: &str) -> Value {
    let Some(stretches) = stretches(citation) else { return Value::Null };
    let mut verses = Vec::new();
    for (book, from, to) in stretches {
        let mut gap = !verses.is_empty();
        let Some(chapters) = text()[&book].as_object() else { return Value::Null };
        for chapter in from.0..=to.0 {
            let Some(list) = chapters.get(&chapter.to_string()).and_then(Value::as_object) else { return Value::Null };
            let last = list.keys().filter_map(|k| k.parse::<u32>().ok()).max().unwrap_or(0);
            let first = if chapter == from.0 { from.1 } else { 1 };
            let end = if chapter == to.0 { to.1.min(last) } else { last };
            for verse in first..=end {
                let Some(words) = list.get(&verse.to_string()) else { continue };
                verses.push(json!({"book": &book, "chapter": chapter, "verse": verse, "el": words[0], "en": words[1], "vamvas": words[2], "gap": std::mem::take(&mut gap)}));
            }
        }
    }
    if verses.is_empty() { Value::Null } else { json!({ "verses": verses }) }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_citations() {
        let found = passage("Acts 6:8-15; 7:1-5,47-60");
        let verses = found["verses"].as_array().unwrap();
        assert_eq!(verses.len(), 8 + 5 + 14);
        assert_eq!((verses[8]["chapter"].as_u64(), verses[8]["gap"].as_bool()), (Some(7), Some(true)));
        assert!(passage("John 9:39-10:9")["verses"].as_array().unwrap().len() > 10);
        assert_eq!(passage("Nothing 1:1"), Value::Null);
        assert_eq!(passage("junk"), Value::Null);
        // The closing blessing is verse 13 in the Greek and 14 in the translations.
        let end = passage("2 Corinthians 13:13");
        assert!(end["verses"][0]["en"].as_str().unwrap().contains("grace"));
        assert!(end["verses"][0]["vamvas"].as_str().unwrap().starts_with("Η χάρις"));
    }

    #[test]
    fn every_listed_reading_has_its_text() {
        let list: Value = serde_json::from_str(include_str!("../assets/readings.json")).unwrap();
        for (day, both) in list.as_object().unwrap() {
            for citation in both.as_array().unwrap().iter().flat_map(|v| v.as_array().unwrap()) {
                let citation = citation.as_str().unwrap();
                let wanted = stretches(citation).unwrap_or_else(|| panic!("{day}: cannot read {citation}"));
                let found = passage(citation);
                let verses = found["verses"].as_array().unwrap_or_else(|| panic!("{day}: no text for {citation}"));
                // Each stretch starts and ends where the citation says, in both languages.
                for (book, from, to) in wanted {
                    for (chapter, verse) in [from, to] {
                        // The published list writes "1 Corinthians 13:11-14", but the chapter ends at 13.
                        let verse = if book == "1 Corinthians" && (chapter, verse) == (13, 14) { 13 } else { verse };
                        // The English joins 3 John 15 to verse 14.
                        let joined = book == "3 John" && verse == 15;
                        let there = verses.iter().any(|v| v["book"] == book.as_str() && v["chapter"] == chapter && v["verse"] == verse && v["el"] != "" && ((v["en"] != "" && v["vamvas"] != "") || joined));
                        assert!(there, "{day}: {citation} lacks {chapter}:{verse}");
                    }
                }
            }
        }
    }
}
