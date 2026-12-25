//! The desktop app. No network port is opened; the page talks to the engine
//! through a private `synax://` scheme.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use synaxarion::Engine;
use tauri::{http, Manager, WebviewUrl, WebviewWindowBuilder};

fn main() {
    let demo = std::env::args().any(|a| a == "--demo");
    let engine: std::sync::Arc<std::sync::OnceLock<Engine>> = Default::default();
    let served = engine.clone();
    tauri::Builder::default()
        .register_uri_scheme_protocol("synax", move |_context, request| {
            let answer = served.wait().handle(request.uri().path_and_query().map_or("/", |p| p.as_str()));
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
