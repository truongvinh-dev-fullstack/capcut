use serde::{Deserialize, Serialize};
use std::fs;
use std::process::Command;

#[derive(Debug, Deserialize)]
struct RunFfmpegRequest {
  args: Vec<String>,
}

#[derive(Debug, Serialize)]
struct RunFfmpegResponse {
  success: bool,
  progress: u8,
  code: Option<i32>,
  stdout: String,
  stderr: String,
  log: String,
}

#[tauri::command]
async fn read_project_file(path: String) -> Result<String, String> {
  fs::read_to_string(&path).map_err(|error| format!("Could not read project file \"{path}\": {error}"))
}

#[tauri::command]
async fn write_project_file(path: String, contents: String) -> Result<(), String> {
  fs::write(&path, contents).map_err(|error| format!("Could not write project file \"{path}\": {error}"))
}

#[tauri::command]
async fn run_ffmpeg(request: RunFfmpegRequest) -> Result<RunFfmpegResponse, String> {
  if request.args.is_empty() {
    return Err("No FFmpeg arguments were provided. Add at least one image clip and choose an output path.".to_string());
  }

  tauri::async_runtime::spawn_blocking(move || {
    ensure_ffmpeg_exists()?;

    let output = Command::new("ffmpeg")
      .args(&request.args)
      .output()
      .map_err(|error| format!("Failed to start FFmpeg: {error}"))?;

    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();
    let success = output.status.success();
    let code = output.status.code();
    let log = if success {
      "FFmpeg export completed successfully.".to_string()
    } else {
      format!("FFmpeg export failed with exit code {}.", code.map_or("unknown".to_string(), |value| value.to_string()))
    };

    Ok(RunFfmpegResponse {
      success,
      progress: if success { 100 } else { 0 },
      code,
      stdout,
      stderr,
      log,
    })
  })
  .await
  .map_err(|error| format!("FFmpeg task failed: {error}"))?
}

fn ensure_ffmpeg_exists() -> Result<(), String> {
  Command::new("ffmpeg")
    .arg("-version")
    .output()
    .map(|_| ())
    .map_err(|_| {
      "FFmpeg was not found in PATH. Install FFmpeg, then add its bin folder to PATH and restart the app. On Windows, you can install it with winget install Gyan.FFmpeg or download it from https://ffmpeg.org/download.html.".to_string()
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .invoke_handler(tauri::generate_handler![read_project_file, write_project_file, run_ffmpeg])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
