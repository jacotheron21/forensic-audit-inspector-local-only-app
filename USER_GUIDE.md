# User guide

**Forensic Audit Inspector** helps you collect **metadata** and a **SHA-256 hash** from files on your computer, then save a structured **Excel** and/or **PDF** report. Everything runs **locally** on your machine.

## What you need

- The **Forensic Audit Inspector** desktop app, either:
  - **Windows:** installed with **`Forensic Audit Inspector Setup <version>.exe`** (double-click the installer, then open the app from the **Start menu** or a shortcut), **or**
  - **Portable Windows build:** run the portable **`.exe`** from your release folder if you use that instead of the installer, **or**
  - **Development:** running from source with **`npm start`** (requires Node.js — see [SETUP.md](./SETUP.md)).
- **macOS:** install from the **`.dmg`** or **`.zip`** your team provides, then open the app from **Applications** (or the folder you unpacked to).
- Files you are allowed to analyze under your organization’s rules.

## Main window overview

```mermaid
flowchart TB
  subgraph Header["Header"]
    TITLE[Title and short description]
    THEME[Light / dark toggle]
  end

  subgraph Actions["Actions"]
    ADD[Add files]
    AUDIT[Run audit]
    CLEAR[Clear all]
  end

  subgraph Results["After Run audit"]
    LIST[Per-file expandable results]
    EXPX[Export Excel]
    EXPP[Export PDF]
  end

  Header --> Actions
  Actions --> Results
```

## Step-by-step

### 1. Add files

- Click **Add files…** and select one or more files, **or**
- **Drag and drop** files onto the window.

Supported types depend on **ExifTool** (PDFs, many Office and image formats, and more). Very old or proprietary formats may return fewer tags.

### 2. Run audit

Click **Run audit**. The app:

- Computes **SHA-256** of each file’s raw bytes (when readable).
- Calls **ExifTool** with grouped tags (`-G1`) and duplicate tags (`-a`).
- Shows a table per file: **Group**, **Tag**, **Value**.

**Tooltips**: Hover **Group** and **Tag** cells for short explanations (auditor-oriented hints).

**JSON values**: Object-like values are **pretty-printed** in the table (and in exports).

### 3. Review results

- Expand a file row to see all metadata rows.
- **SHA-256** appears **under the file name**; **size** and **tag count** stay on the same summary line.

### 4. Export (optional)

When you have results:

1. Click **Export Excel…** or **Export PDF…**.
2. Choose a save location. The suggested filename includes a **UTC timestamp** (filesystem-safe).
3. Open the report in Excel or a PDF reader.

**Excel**:

- **Summary** sheet: report time, document count, then one row per file (paths, sizes, SHA-256, tag counts, per-file extraction time).
- **All metadata**: one row per tag; **Value** column wraps for long or multi-line content.

**PDF**:

- Cover-style header with **Generated at (UTC)** matching the export run, then per-file sections with metadata tables.

### 5. Clear all

**Clear all** empties the file list, clears results, and clears error messages.

## Theme

- The **sun / moon** toggle switches light and dark mode.
- Until you manually switch, the app can **follow the OS** preference (see app behavior in your build).

## Limitations (user expectations)

- The app **reads** metadata; it does **not** prove **who** changed a file or **when** in a legal sense by itself.
- Timestamps in metadata can be **wrong**, **duplicated**, or **tool-written**. Use your organization’s procedures to interpret them.
- **SHA-256** is of the file **as read at audit time**; if the file changes later, the hash changes.

## Related documents

- [SETUP.md](./SETUP.md) — install and build
- [FORENSIC_METHODOLOGY.md](./FORENSIC_METHODOLOGY.md) — how to use outputs responsibly
- [SECURITY.md](./SECURITY.md) — privacy and environment
