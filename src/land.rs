//! Turns OpenStreetMap coastline pieces into filled land for one box.
//! OpenStreetMap draws every coast with the land on its left, so an island runs
//! counterclockwise, and a mainland coast is closed by walking the edge of the
//! box counterclockwise from where it leaves to where one comes back in.

use crate::churches::Box4;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};

type Point = (f64, f64); // lon, lat
type Line = Vec<Point>;

fn key(p: Point) -> (u64, u64) {
    (p.0.to_bits(), p.1.to_bits())
}

/// Joins pieces that share an end into as few lines as possible.
fn stitch(pieces: Vec<Line>) -> Vec<Line> {
    let starts: HashMap<_, usize> = pieces.iter().enumerate().map(|(i, l)| (key(l[0]), i)).collect();
    let ends: HashSet<_> = pieces.iter().map(|l| key(l[l.len() - 1])).collect();
    let mut used = vec![false; pieces.len()];
    let mut out = Vec::new();
    // Heads of open lines first, then whatever is left, which forms loops.
    let heads = (0..pieces.len()).filter(|i| !ends.contains(&key(pieces[*i][0])));
    for first in heads.chain(0..pieces.len()) {
        if used[first] {
            continue;
        }
        used[first] = true;
        let mut line = pieces[first].clone();
        while let Some(&next) = starts.get(&key(line[line.len() - 1])) {
            if used[next] {
                break;
            }
            used[next] = true;
            line.extend_from_slice(&pieces[next][1..]);
        }
        out.push(line);
    }
    out
}

fn inside(p: Point, b: Box4) -> bool {
    p.0 >= b.west && p.0 <= b.east && p.1 >= b.south && p.1 <= b.north
}

/// The part of a segment inside the box, if any.
fn clip(a: Point, z: Point, b: Box4) -> Option<(Point, Point)> {
    let (dx, dy) = (z.0 - a.0, z.1 - a.1);
    let (mut from, mut to) = (0.0_f64, 1.0_f64);
    for (p, q) in [(-dx, a.0 - b.west), (dx, b.east - a.0), (-dy, a.1 - b.south), (dy, b.north - a.1)] {
        if p == 0.0 {
            if q < 0.0 {
                return None;
            }
        } else if p < 0.0 {
            from = from.max(q / p);
        } else {
            to = to.min(q / p);
        }
    }
    let at = |t: f64| if t <= 0.0 { a } else if t >= 1.0 { z } else { (a.0 + t * dx, a.1 + t * dy) };
    (from < to).then(|| (at(from), at(to)))
}

/// Where a point on the edge lies, 0 to 4, counterclockwise from the southwest.
fn edge(p: Point, b: Box4) -> Option<f64> {
    const NEAR: f64 = 1e-9;
    let (x, y) = ((p.0 - b.west) / (b.east - b.west), (p.1 - b.south) / (b.north - b.south));
    if y.abs() < NEAR {
        Some(x)
    } else if (x - 1.0).abs() < NEAR {
        Some(1.0 + y)
    } else if (y - 1.0).abs() < NEAR {
        Some(3.0 - x)
    } else if x.abs() < NEAR {
        Some(4.0 - y)
    } else {
        None
    }
}

/// Positive for a counterclockwise ring.
fn area(ring: &[Point]) -> f64 {
    ring.iter().zip(ring.iter().cycle().skip(1)).map(|(a, z)| a.0 * z.1 - z.0 * a.1).sum()
}

/// Rings to fill (nonzero rule). Empty when the pieces do not add up, so that
/// only the coast line is drawn.
pub fn land(coast: &Value, b: Box4) -> Value {
    let pieces: Vec<Line> = coast
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|line| {
            let line: Line = line.as_array()?.iter().filter_map(|p| Some((p[0].as_f64()?, p[1].as_f64()?))).collect();
            (line.len() > 1).then_some(line)
        })
        .collect();
    let mut rings: Vec<Line> = Vec::new();
    let mut open: Vec<Line> = Vec::new();
    for mut line in stitch(pieces) {
        if line[0] == line[line.len() - 1] {
            match line.iter().position(|p| !inside(*p, b)) {
                None => {
                    rings.push(line);
                    continue;
                }
                // Start a loop outside the box, so no piece is split in two.
                Some(out) => {
                    line.pop();
                    line.rotate_left(out);
                    line.push(line[0]);
                }
            }
        }
        let mut piece: Line = Vec::new();
        for pair in line.windows(2) {
            let Some((from, to)) = clip(pair[0], pair[1], b) else {
                if !piece.is_empty() {
                    open.push(std::mem::take(&mut piece));
                }
                continue;
            };
            if piece.is_empty() {
                piece.push(from);
            }
            piece.push(to);
            if to != pair[1] || !inside(pair[1], b) {
                open.push(std::mem::take(&mut piece));
            }
        }
        if !piece.is_empty() {
            open.push(piece);
        }
    }
    // Every piece must run from edge to edge.
    let Some(ends) = open.iter().map(|l| Some((edge(l[0], b)?, edge(l[l.len() - 1], b)?))).collect::<Option<Vec<_>>>() else {
        return json!([]);
    };
    let corners = [(1.0, (b.east, b.south)), (2.0, (b.east, b.north)), (3.0, (b.west, b.north)), (4.0, (b.west, b.south))];
    let mut used = vec![false; open.len()];
    for first in 0..open.len() {
        if used[first] {
            continue;
        }
        let (mut ring, mut at) = (Line::new(), first);
        loop {
            used[at] = true;
            ring.extend_from_slice(&open[at]);
            let left = ends[at].1;
            let ahead = |i: usize| (ends[i].0 - left).rem_euclid(4.0);
            let Some(next) = (0..open.len()).filter(|&i| i == first || !used[i]).min_by(|&i, &j| ahead(i).total_cmp(&ahead(j))) else { break };
            let mut passed: Vec<(f64, Point)> = corners.iter().map(|c| ((c.0 - left).rem_euclid(4.0), c.1)).filter(|c| c.0 > 0.0 && c.0 < ahead(next)).collect();
            passed.sort_by(|a, z| a.0.total_cmp(&z.0));
            ring.extend(passed.into_iter().map(|c| c.1));
            if next == first {
                break;
            }
            at = next;
        }
        rings.push(ring);
    }
    // Only inland water and no coast reaching the edge: the box itself is land.
    if open.is_empty() && !rings.is_empty() && rings.iter().all(|r| area(r) < 0.0) {
        rings.insert(0, corners.iter().map(|c| c.1).collect());
    }
    rings.iter().map(|r| r.iter().map(|p| json!([p.0, p.1])).collect::<Value>()).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    const B: Box4 = Box4 { south: 0.0, west: 0.0, north: 10.0, east: 10.0 };

    fn rings(coast: Value) -> Vec<Vec<Point>> {
        land(&coast, B).as_array().unwrap().iter().map(|r| r.as_array().unwrap().iter().map(|p| (p[0].as_f64().unwrap(), p[1].as_f64().unwrap())).collect()).collect()
    }

    fn size(r: &[Point]) -> f64 {
        area(r) / 2.0
    }

    #[test]
    fn fills_the_land_on_the_left_of_a_coast() {
        // Heading north along x = 4: land is to the west.
        let r = rings(json!([[[4, -1], [4, 5]], [[4, 5], [4, 11]]]));
        assert_eq!(r.len(), 1);
        assert_eq!(size(&r[0]), 40.0);
        // Heading south: land is to the east.
        assert_eq!(size(&rings(json!([[[4, 11], [4, -1]]]))[0]), 60.0);
    }

    #[test]
    fn keeps_islands_bays_and_lagoons() {
        let island = json!([[[1, 1], [3, 1], [3, 3]], [[3, 3], [1, 3], [1, 1]]]);
        assert_eq!(size(&rings(island)[0]), 4.0);
        let lagoon = rings(json!([[[1, 1], [1, 3], [3, 3], [3, 1], [1, 1]]]));
        assert_eq!(lagoon.iter().map(|r| size(r)).sum::<f64>(), 96.0);
        // In and out through the same side.
        let bay = rings(json!([[[8, -1], [8, 5], [2, 5], [2, -1]]]));
        assert_eq!(size(&bay[0]).abs(), 30.0);
    }

    #[test]
    fn gives_up_on_a_broken_coast() {
        assert!(rings(json!([[[4, -1], [4, 5]]])).is_empty());
        assert!(rings(json!([])).is_empty());
    }
}
