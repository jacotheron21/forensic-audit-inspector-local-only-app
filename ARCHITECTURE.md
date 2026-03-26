# Architecture

**Forensic Audit Inspector** is a desktop application built with **Electron**, split into a **main process** (Node.js, privileged I/O), a **preload bridge** (isolated IPC API), and a **renderer** (React + Vite UI). Metadata extraction runs in the **main** process using **ExifTool** via **`exiftool-vendored`** (bundled binary, unpacked from the app archive at runtime).

## High-level system

```mermaid
flowchart TB
  subgraph UserDevice["User machine"]
    UI[Renderer: React UI]
    PRE[Preload: contextBridge API]
    MAIN[Main: Node + Electron]
    EXE[exiftool-vendored.exe]
    FS[(Local filesystem)]

    UI <--> PRE
    PRE <-->|IPC invoke/handle| MAIN
    MAIN --> EXE
    EXE --> FS
    MAIN --> FS
  end

  Cloud(("Internet / remote APIs")) -.->|not used for audit data| UI
  Cloud -.->|not used for audit data| MAIN
```

Audit file bytes and ExifTool output **never** leave the device through application logic: there is no HTTP client or cloud pipeline for those artifacts.

## Process and security boundaries

| Layer        | Role |
|-------------|------|
| **Renderer** | UI only: file list, results tables, theme, export triggers. No Node `fs`, no ExifTool. |
| **Preload**  | Exposes `window.auditApi` — thin wrappers around `ipcRenderer.invoke(...)`. |
| **Main**     | File dialogs, reading paths, hashing (`crypto`), `exiftool.read()`, Excel/PDF writers, `BrowserWindow`. |

```mermaid
sequenceDiagram
  participant R as Renderer
  participant P as Preload
  participant M as Main
  participant X as ExifTool

  R->>P: auditApi.runAudit(paths)
  P->>M: IPC audit:run
  M->>M: SHA-256 streams
  M->>X: read(path, -a -G1 ...)
  X-->>M: tags JSON
  M-->>P: AuditFileResult[]
  P-->>R: results
```

## Source layout

```
src/
├── main/
│   ├── index.ts        # App lifecycle, BrowserWindow, IPC handlers
│   ├── audit.ts        # exiftool.read, flattenTags, formatTagValue, sha256
│   ├── exportExcel.ts  # ExcelJS workbooks
│   └── exportPdf.ts    # PDFKit reports
├── preload/
│   └── index.ts        # contextBridge.exposeInMainWorld('auditApi', …)
├── renderer/
│   └── src/
│       ├── App.tsx     # UI, exports, theme
│       ├── tagDescriptions.ts
│       └── …
└── shared/
    └── types.ts        # AuditFileResult, ExportPayload, …
```

## Build and packaging

- **electron-vite** bundles **main**, **preload**, and **renderer** into `out/`.
- **electron-builder** packages `out/**` plus `build/icon.png` and `build/icon.ico`; **exiftool-vendored** is listed under **asarUnpack** so the ExifTool binary remains executable.

```mermaid
flowchart LR
  subgraph Dev["Development"]
    V[vite dev server]
    E[electron]
    V --- E
  end

  subgraph Prod["Production"]
    EV[electron-vite build]
    OUT[out/]
    EB[electron-builder]
    REL[release/]

    EV --> OUT
    OUT --> EB
    EB --> REL
  end
```

## Key design choices

- **Context isolation + no nodeIntegration in renderer** reduces exposure of Node APIs to untrusted web content (the UI loads local or dev URL only).
- **ExifTool** is the single metadata engine for broad format support; tag flattening and pretty-printed JSON values are centralized in **`audit.ts`**.
- **Export timestamp** (`generatedAt`) is chosen once in the renderer and passed in **`ExportPayload`** so PDF and Excel agree with default filenames.

## Related documents

- [SETUP.md](./SETUP.md) — install and build
- [SECURITY.md](./SECURITY.md) — trust and data handling
- [FORENSIC_METHODOLOGY.md](./FORENSIC_METHODOLOGY.md) — interpretation of outputs
