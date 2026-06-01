# Manga Review Studio

Desktop video editor MVP for YouTubers who review manga or comics.

## Stack

- React + TypeScript
- Vite
- Tauri v2
- FFmpeg export service placeholder

## Scripts

```bash
npm run dev
npm run build
npm run lint
npm run tauri:dev
```

`npm run dev` starts the React UI at `http://127.0.0.1:1420`.

`npm run tauri:dev` requires the Windows Tauri toolchain:

- Rust via rustup
- Microsoft C++ Build Tools with MSVC and Windows SDK
- WebView2 Runtime

## Source Layout

```text
src/
  app/
  features/
    export-engine/
    media-library/
    preview-player/
    project-manager/
    timeline/
  services/
    ffmpeg/
  types/
src-tauri/
```
