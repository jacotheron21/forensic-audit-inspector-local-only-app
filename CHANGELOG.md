# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] — 2026-03-26

First public release of **Forensic Audit Inspector** — a local-only desktop tool for metadata review and audit-style reporting.

### Added

- **Stack:** Electron, React 18, TypeScript, [electron-vite](https://electron-vite.org/), Vite; main/preload/renderer split with **context isolation** and **sandboxed renderer** (preload bridge only).
- **Local processing:** No in-app telemetry or cloud upload of file contents, metadata, or reports; analysis runs entirely on the user’s machine.
- **Metadata engine:** [exiftool-vendored](https://www.npmjs.com/package/exiftool-vendored) with a **bundled ExifTool** binary (`asarUnpack`); extraction uses grouped tag namespaces (ExifTool **`-G1`**) for readable **Group / Tag / Value** tables.
- **Coverage:** Broad format support inherited from ExifTool (e.g. PDF, common Office types where supported, images such as PNG, JPEG, TIFF, HEIC, WebP, GIF, and others depending on ExifTool).
- **Integrity:** **SHA-256** (hex) of raw file bytes per document when hashing succeeds; shown in the UI and in exports.
- **Files in:** Native **open-file** dialog (multi-select) and **drag-and-drop**; drop paths resolved with Electron **`webUtils.getPathForFile`** exposed from **preload** (no reliance on `File.path` in the renderer).
- **UI:** Results table with **light/dark** theme (optional **system** preference until overridden); **tooltips** for tag/group labels via `tagDescriptions`.
- **Excel export ([ExcelJS](https://github.com/exceljs/exceljs)):** **Summary** sheet (file names, paths, sizes, SHA-256, extraction status, tag counts, timestamps) and **All metadata** sheet with one row per tag; shared **`generatedAt`** (UTC) for the export run.
- **PDF export ([PDFKit](https://pdfkit.org/)):** Title block and disclaimer; **summary table** for all documents; per-file **key/value** detail block; **gridded metadata table** with header row, zebra rows, page breaks, and repeated headers; shared **`generatedAt`** aligned with Excel.
- **IPC (main):** `dialog:pickFiles`, `dialog:pickOutputDir`, `dialog:saveFile`, `audit:run`, `export:excel`, `export:pdf`; graceful **exiftool** shutdown on quit.
- **Windows packaging:** **NSIS** installer and **portable** target via electron-builder; **`build/installerIcon.ico`** generated before build ( **`png-to-ico`**, sizes 64/48/32/16 only for NSIS compatibility); **`win.icon`** from **`build/icon.png`**; explicit **`buildResources`** and NSIS `installerIcon` / `uninstallerIcon` / `installerHeaderIcon`.
- **macOS packaging:** **DMG** and **ZIP** targets (build on macOS).
- **Branding:** Committed assets under **`build/`** (`icon.png`, optional `.ico` fallbacks); window icon resolution prefers **PNG** where appropriate for reliable Chromium display.
- **Documentation:** `README.md` (overview, privacy, build), `ARCHITECTURE.md`, `SETUP.md`, `SECURITY.md`, `USER_GUIDE.md`, `FORENSIC_METHODOLOGY.md`, `LICENSE.md` (MIT); Mermaid diagrams where noted in those docs.
- **Repo hygiene:** This **CHANGELOG**; MIT **license** in `LICENSE.md` and `package.json`.
- **Windows (shipped behavior):** Explorer drag-and-drop via preload **`getPathForFile`**; **`BrowserWindow`** icon resolution favouring reliable **`icon.png`** paths; **`build/installerIcon.ico`** pipeline for a correct **NSIS** `Setup.exe` icon.
