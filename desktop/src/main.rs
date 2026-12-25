//! The desktop app. No network port is opened; the page talks to the engine
//! through a private `synax://` scheme.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use synaxarion::{Answer, Engine};
use tauri::{http, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_notification::NotificationExt;

/// Opens a map at "lat,lon" in the browser. Only two checked numbers from the
/// page reach the address.
fn directions(query: &str) -> bool {
    let Some((lat, lon)) = query.strip_prefix("at=").and_then(|q| q.split_once(',')) else { return false };
    let (Ok(lat), Ok(lon)) = (lat.parse::<f64>(), lon.parse::<f64>()) else { return false };
    if !(lat.abs() <= 90.0 && lon.abs() <= 180.0) {
        return false;
    }
    let (program, url): (&str, String) = if cfg!(target_os = "macos") {
        ("open", format!("https://maps.apple.com/?daddr={lat},{lon}"))
    } else {
        let url = format!("https://www.openstreetmap.org/?mlat={lat}&mlon={lon}#map=17/{lat}/{lon}");
        (if cfg!(windows) { "rundll32" } else { "xdg-open" }, url)
    };
    let mut command = std::process::Command::new(program);
    if cfg!(windows) {
        command.arg("url.dll,FileProtocolHandler");
    }
    command.arg(url).spawn().map(|mut child| std::thread::spawn(move || child.wait())).is_ok()
}

/// Shows a notification asked for by the page: "title=…&body=…".
fn notify(app: &tauri::AppHandle, query: &str) -> bool {
    let get = |name: &str| query.split('&').find_map(|p| p.strip_prefix(name)?.strip_prefix('=')).map(synaxarion::decode);
    let (Some(title), Some(body)) = (get("title"), get("body")) else { return false };
    app.notification().builder().title(title).body(body).show().is_ok()
}

fn main() {
    let demo = std::env::args().any(|a| a == "--demo");
    let engine: std::sync::Arc<std::sync::OnceLock<Engine>> = Default::default();
    let served = engine.clone();
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .register_uri_scheme_protocol("synax", move |context, request| {
            let answer = if request.uri().path() == "/api/directions" {
                let opened = directions(request.uri().query().unwrap_or(""));
                Answer { status: if opened { 200 } else { 400 }, kind: "application/json", body: b"{}".to_vec() }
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
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("could not start Synaxarion");
}
