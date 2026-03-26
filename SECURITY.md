# Security

This document describes how **Forensic Audit Inspector** handles data **by design**, and what remains **outside** the application’s control. It is **not** a formal security audit or certification.

## Threat model (application scope)

The app is aimed at users who need **local-only** metadata review and reporting. The **design intent** is:

- **No** upload of audited file contents or extracted metadata to vendor-controlled cloud services through **this codebase**.
- **No** embedded analytics, crash reporters, or telemetry hooks for audit payloads in **this codebase**.

Verification should include: code review, dependency review, and network monitoring appropriate to your **organizational policy**.

## Data flows

```mermaid
flowchart LR
  subgraph In["Inputs"]
    FILES[User-selected files]
  end

  subgraph App["Application"]
    HASH[SHA-256]
    META[ExifTool tags]
    UI[UI state]
    OUT[Excel / PDF on disk]
  end

  FILES --> HASH
  FILES --> META
  META --> UI
  UI --> OUT

  NET[External network] -.->|not used for audit I/O in app code| App
```

- **Inputs**: Absolute paths from file picker or drag-and-drop (Electron exposes paths to the main process).
- **Processing**: Main process reads bytes for hashing and invokes **ExifTool** locally.
- **Outputs**: Reports are written only to paths the user chooses in save dialogs.

## Sensitive data in outputs

Reports may contain:

- **Full file paths** (machine and user identifying).
- **Embedded metadata** (authors, software, dates, equipment, sometimes geolocation in images).
- **SHA-256** of file bytes at extraction time.

Treat exported **Excel** and **PDF** files according to your **classification** and **handling** policies.

## Dependencies

Runtime dependencies include **Electron**, **exiftool-vendored**, **exceljs**, **pdfkit**, and their transitive packages. **Install** and **update** steps use **npm** and may contact the registry over the internet; that is separate from **runtime** handling of your audited files.

Recommendations:

- Pin or review versions in lockfile.
- Run **`npm audit`** (and your org’s vulnerability process) on a schedule.

## OS and environment

The application **does not** control:

- **Antivirus** or **EDR** scanning file reads.
- **Backup**, **sync**, or **indexing** software touching the same paths.
- **Disk encryption** or **physical** access to the workstation.

For **high-sensitivity** work, use hardened hosts, **air-gapped** builds where required, and document **chain of custody** outside this tool.

## Electron surface

- **Context isolation** is enabled; **nodeIntegration** is disabled in the renderer.
- **Preload** exposes a **minimal** API (`auditApi`) instead of raw `ipcRenderer`.
- **Content Security Policy** in the renderer HTML restricts script and resource origins (see `src/renderer/index.html`).

## Reporting security issues

If you discover a vulnerability in **this repository’s code**, report it through the channel your organization or maintainer defines (issue tracker, email, etc.). This document does not bind a specific contact.

## Related documents

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [FORENSIC_METHODOLOGY.md](./FORENSIC_METHODOLOGY.md)
