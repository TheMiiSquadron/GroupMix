use std::{fs, path::PathBuf};

const PROJECT_EXTENSION: &str = "gmxp";
const LEGACY_PROJECT_EXTENSION: &str = "groupmix";

fn normalize_project_path(path: String, allow_legacy: bool) -> Result<PathBuf, String> {
    let mut path = PathBuf::from(path);

    if path.extension().is_none() {
        path.set_extension(PROJECT_EXTENSION);
    }

    let extension = path
        .extension()
        .and_then(|value| value.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();

    let legacy_allowed = allow_legacy && extension == LEGACY_PROJECT_EXTENSION;

    if extension != PROJECT_EXTENSION && !legacy_allowed {
        return Err(format!(
            "GroupMix project files must use the .{} extension.",
            PROJECT_EXTENSION
        ));
    }

    Ok(path)
}

#[tauri::command]
fn read_project_file(path: String) -> Result<String, String> {
    let path = normalize_project_path(path, true)?;
    fs::read_to_string(path).map_err(|error| format!("Unable to read project file: {error}"))
}

#[tauri::command]
fn write_project_file(path: String, contents: String) -> Result<String, String> {
    let path = normalize_project_path(path, false)?;

    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|error| format!("Unable to prepare project folder: {error}"))?;
    }

    fs::write(&path, contents).map_err(|error| format!("Unable to write project file: {error}"))?;
    Ok(path.to_string_lossy().to_string())
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .invoke_handler(tauri::generate_handler![
            read_project_file,
            write_project_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running GroupMix");
}
