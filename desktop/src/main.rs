//! The desktop app. No network port is opened; the page talks to the engine
//! through a private `synax://` scheme. Closing the window leaves it in the
//! menu bar, so reminders and bells keep working.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::io::Write;
use synaxarion::{Answer, Engine};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};
use tauri::image::Image;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::utils::config::BackgroundThrottlingPolicy;
use tauri::{http, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent};
use tauri_plugin_notification::NotificationExt;

/// Opens a map at "lat,lon" in the browser, or with "&edit" the OpenStreetMap
/// editor there. Only two checked numbers from the page reach the address.
fn directions(query: &str) -> bool {
    map_address(query).is_some_and(|address| open(std::ffi::OsStr::new(&address)))
}

fn map_address(query: &str) -> Option<String> {
    let at = query.strip_prefix("at=")?;
    let (at, edit) = at.strip_suffix("&edit").map_or((at, false), |at| (at, true));
    let (lat, lon) = at.split_once(',')?;
    let (lat, lon) = (lat.parse::<f64>().ok()?, lon.parse::<f64>().ok()?);
    if !(lat.abs() <= 90.0 && lon.abs() <= 180.0) {
        return None;
    }
    Some(if edit {
        format!("https://www.openstreetmap.org/edit?editor=id#map=19/{lat}/{lon}")
    } else if cfg!(target_os = "macos") {
        format!("https://maps.apple.com/?daddr={lat},{lon}")
    } else {
        format!("https://www.openstreetmap.org/?mlat={lat}&mlon={lon}#map=17/{lat}/{lon}")
    })
}

/// Shows a notification asked for by the page: "title=…&body=…".
fn notify(app: &tauri::AppHandle, query: &str) -> bool {
    let get = |name: &str| query.split('&').find_map(|p| p.strip_prefix(name)?.strip_prefix('=')).map(synaxarion::decode);
    let (Some(title), Some(body)) = (get("title"), get("body")) else { return false };
    app.notification().builder().title(title).body(body).show().is_ok()
}

/// What the menu bar menu says. The page sends it, so it follows the language.
struct Words {
    feast: String,
    fast: String,
    open: String,
    quit: String,
}

fn words(query: &str) -> Words {
    let get = |name: &str, otherwise: &str| {
        let sent = query.split('&').find_map(|p| p.strip_prefix(name)?.strip_prefix('=')).map(synaxarion::decode);
        sent.unwrap_or_else(|| otherwise.to_string())
    };
    Words { feast: get("feast", ""), fast: get("fast", ""), open: get("open", "Open Synaxarion"), quit: get("quit", "Quit") }
}

/// Today's feast and fast (as plain lines), then Open and Quit.
fn menu(app: &tauri::AppHandle, words: &Words) -> tauri::Result<Menu<tauri::Wry>> {
    let menu = Menu::new(app)?;
    for line in [&words.feast, &words.fast].into_iter().filter(|line| !line.is_empty()) {
        menu.append(&MenuItem::new(app, line, false, None::<&str>)?)?;
    }
    if !(words.feast.is_empty() && words.fast.is_empty()) {
        menu.append(&PredefinedMenuItem::separator(app)?)?;
    }
    menu.append(&MenuItem::with_id(app, "open", &words.open, true, None::<&str>)?)?;
    menu.append(&MenuItem::with_id(app, "quit", &words.quit, true, None::<&str>)?)?;
    Ok(menu)
}

fn show(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

/// The three-bar Orthodox cross, black on clear, which macOS tints to suit the menu bar.
fn cross() -> Image<'static> {
    const SIZE: u32 = 36;
    let inside = |x: f32, y: f32| {
        let bar = |left: f32, right: f32, top: f32, bottom: f32| x >= left && x < right && y >= top && y < bottom;
        // The footrest rises on the left as you look at it.
        let foot = (10.0..26.0).contains(&x) && (y - (23.5 + (x - 10.0) * 0.375)).abs() < 1.8;
        bar(16.0, 20.0, 1.0, 35.0) || bar(12.0, 24.0, 5.0, 8.0) || bar(6.0, 30.0, 12.0, 16.0) || foot
    };
    let mut pixels = vec![0; (SIZE * SIZE * 4) as usize];
    for y in 0..SIZE {
        for x in 0..SIZE {
            // Sixteen samples a pixel, so the slanted bar has smooth edges.
            let hit = (0..16).filter(|i| inside(x as f32 + ((i % 4) as f32 + 0.5) / 4.0, y as f32 + ((i / 4) as f32 + 0.5) / 4.0)).count();
            pixels[((y * SIZE + x) * 4 + 3) as usize] = (hit * 255 / 16) as u8;
        }
    }
    Image::new_owned(pixels, SIZE, SIZE)
}

/// Whether the app starts when you log in, after changing it if asked to.
fn autostart(app: &tauri::AppHandle, query: &str) -> Answer {
    let launcher = app.autolaunch();
    let changed = match query {
        "set=1" => launcher.enable(),
        "set=0" => launcher.disable(),
        _ => Ok(()),
    };
    match (changed, launcher.is_enabled()) {
        (Ok(()), Ok(on)) => Answer { status: 200, kind: "application/json", body: format!("{{\"on\":{on}}}").into_bytes() },
        _ => Answer { status: 500, kind: "application/json", body: b"{}".to_vec() },
    }
}

/// Opens a file or web page with whatever the computer uses for it.
fn open(what: &std::ffi::OsStr) -> bool {
    let mut command = std::process::Command::new(if cfg!(target_os = "macos") { "open" } else if cfg!(windows) { "rundll32" } else { "xdg-open" });
    if cfg!(windows) {
        command.arg("url.dll,FileProtocolHandler");
    }
    command.arg(what).spawn().map(|mut child| std::thread::spawn(move || child.wait())).is_ok()
}

/// Saves the calendar file to Downloads and hands it to the calendar app.
fn export(app: &tauri::AppHandle, engine: &Engine, query: &str) -> Answer {
    let file = engine.handle(&format!("/api/calendar?{query}"));
    let saved = app.path().download_dir().ok().map(|folder| folder.join("Synaxarion.ics"));
    match saved {
        Some(path) if file.status == 200 && std::fs::write(&path, &file.body).is_ok() && open(path.as_os_str()) => {
            Answer { status: 200, kind: "application/json", body: b"{}".to_vec() }
        }
        _ => Answer { status: 500, kind: "application/json", body: b"{}".to_vec() },
    }
}

/// Saves the backup to Downloads under today's date, never over an older file.
fn backup(app: &tauri::AppHandle, query: &str) -> Answer {
    let get = |name: &str| query.split('&').find_map(|p| p.strip_prefix(name)?.strip_prefix('=')).map(synaxarion::decode);
    let answer = |status, body: String| Answer { status, kind: "application/json", body: body.into_bytes() };
    let day = get("day").filter(|d| d.len() == 10 && d.chars().all(|c| c.is_ascii_digit() || c == '-'));
    let (Some(day), Some(data), Ok(folder)) = (day, get("data"), app.path().download_dir()) else { return answer(400, "{}".into()) };
    for n in 1..100 {
        let name = if n == 1 { format!("Synaxarion-backup-{day}.json") } else { format!("Synaxarion-backup-{day}-{n}.json") };
        match std::fs::File::options().write(true).create_new(true).open(folder.join(&name)) {
            Ok(mut file) => match file.write_all(data.as_bytes()) {
                Ok(()) => return answer(200, format!("{{\"name\":\"{name}\"}}")),
                Err(_) => break,
            },
            Err(error) if error.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(_) => break,
        }
    }
    answer(500, "{}".into())
}

fn main() {
    let demo = std::env::args().any(|a| a == "--demo");
    // Started at login: stay in the menu bar until asked for.
    let hidden = std::env::args().any(|a| a == "--hidden");
    let engine: std::sync::Arc<std::sync::OnceLock<Engine>> = Default::default();
    let served = engine.clone();
    tauri::Builder::default()
        // One copy at a time. This comes first, so a second one leaves before doing anything.
        .plugin(tauri_plugin_single_instance::init(|app, args, _| {
            // Opened again by hand: show the window. A second start at login stays quiet.
            if !args.iter().any(|a| a == "--hidden") {
                show(app);
            }
        }))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, Some(vec!["--hidden"])))
        .register_uri_scheme_protocol("synax", move |context, request| {
            let answer = if request.uri().path() == "/api/directions" {
                let opened = directions(request.uri().query().unwrap_or(""));
                Answer { status: if opened { 200 } else { 400 }, kind: "application/json", body: b"{}".to_vec() }
            } else if request.uri().path() == "/api/autostart" {
                autostart(context.app_handle(), request.uri().query().unwrap_or(""))
            } else if request.uri().path() == "/api/backup" {
                backup(context.app_handle(), request.uri().query().unwrap_or(""))
            } else if request.uri().path() == "/api/export" {
                export(context.app_handle(), served.wait(), request.uri().query().unwrap_or(""))
            } else if request.uri().path() == "/api/tray" {
                let app = context.app_handle().clone();
                let words = words(request.uri().query().unwrap_or(""));
                let queued = app.clone().run_on_main_thread(move || {
                    if let (Some(tray), Ok(menu)) = (app.tray_by_id("main"), menu(&app, &words)) {
                        let _ = tray.set_menu(Some(menu));
                    }
                });
                Answer { status: if queued.is_ok() { 200 } else { 500 }, kind: "application/json", body: b"{}".to_vec() }
            } else if request.uri().path() == "/api/notify" {
                let shown = notify(context.app_handle(), request.uri().query().unwrap_or(""));
                Answer { status: if shown { 200 } else { 400 }, kind: "application/json", body: b"{}".to_vec() }
            } else {
                served.wait().handle(request.uri().path_and_query().map_or("/", |p| p.as_str()))
            };
            http::Response::builder()
                .status(answer.status)
                .header("Content-Type", answer.kind)
                .header("Content-Security-Policy", "default-src 'self' 'unsafe-inline'")
                .body(answer.body)
                .expect("static headers")
        })
        .setup(move |app| {
            let data = app.path().app_data_dir()?;
            engine.get_or_init(|| Engine::new(data, demo));
            let url = WebviewUrl::CustomProtocol("synax://localhost/".parse()?);
            WebviewWindowBuilder::new(app, "main", url)
                .title("Synaxarion")
                .inner_size(1200.0, 820.0)
                .min_inner_size(820.0, 600.0)
                // Timers must run on time while the window is hidden.
                .background_throttling(BackgroundThrottlingPolicy::Disabled)
                .visible(!hidden)
                .build()?;
            TrayIconBuilder::with_id("main")
                .icon_templated(cross())
                .tooltip("Synaxarion")
                .menu(&menu(app.handle(), &words(""))?)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "open" => show(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .build(tauri::generate_context!())
        .expect("could not start Synaxarion")
        .run(|_app, _event| {
            // Pressing the Dock icon brings the window back.
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = _event {
                show(_app);
            }
        });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn opens_only_map_addresses_made_of_two_numbers() {
        assert!(map_address("at=39.6,19.9&edit").unwrap().ends_with("edit?editor=id#map=19/39.6/19.9"));
        assert!(map_address("at=39.6,19.9").unwrap().contains("39.6"));
        for bad in ["at=39.6,x", "at=200,19.9&edit", "at=39.6,19.9&other", "39.6,19.9"] {
            assert!(map_address(bad).is_none(), "{bad}");
        }
    }
}
