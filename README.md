# Forensic Audit Inspector

Desktop application for **local metadata extraction** and **audit-style reporting**. It is aimed at professionals who need to review embedded file properties (PDFs, Office documents, images, and many other formats ExifTool supports) and document a **byte-level fingerprint** (SHA-256) without sending those files to the internet.

## Privacy and local execution

- **All analysis runs on your machine.** The app reads files from paths you choose (or drag-and-drop). It does **not** upload file contents, metadata, or audit results to any remote service.
- **ExifTool** is invoked via [`exiftool-vendored`](https://www.npmjs.com/package/exiftool-vendored): a **bundled local binary** processes paths on disk. There is no ExifTool “cloud API” in this workflow.
- **Exports** (Excel and PDF) are written **only where you save them** on your computer.
- The application source does not implement telemetry, analytics, or third-party data exfiltration for your audited files.

**Practical caveat:** Your operating system, security tools, backup agents, or sync clients (for example cloud folders) may still copy or inspect files outside this app. That behaviour is environmental, not something this repo controls. For strict isolation, run the packaged app on an **air-gapped** or **policy-controlled** machine and review network egress under your own procedures.

## Features

- **Formats:** Broad coverage through ExifTool—common cases include **PDF**, **Office** (for example DOCX/XLSX where supported), and **images** (PNG, JPEG, TIFF, HEIC, WebP, GIF, and more, depending on ExifTool’s readers).
- **Metadata:** Reads tags with grouped namespaces (ExifTool `-G1` style) for clearer audit tables.
- **SHA-256** of raw file bytes per document, shown in the UI and in reports.
- **Reports:** Structured **Excel** workbook (summary + full tag list) and **PDF** report, with a shared UTC timestamp for the export run.
- **UI:** Light/dark theme (follows system preference until you choose a fixed theme).

## Documentation

| Document | Description |
|----------|-------------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Process model, IPC, folders, build flow (**includes Mermaid diagrams**). |
| [SETUP.md](./SETUP.md) | Prerequisites, install, dev, production build. |
| [SECURITY.md](./SECURITY.md) | Local-only design, data flows, dependencies, OS caveats (**diagram**). |
| [USER_GUIDE.md](./USER_GUIDE.md) | End-user steps in the app (**diagram**). |
| [FORENSIC_METHODOLOGY.md](./FORENSIC_METHODOLOGY.md) | How to interpret hashes/metadata responsibly (**diagram**). |
| [LICENSE.md](./LICENSE.md) | MIT license text and third-party note. |

Diagrams use [Mermaid](https://mermaid.js.org/); they render on GitHub, GitLab, and many Markdown viewers.

## Requirements

- **Node.js** `^20.19.0` or `>=22.12.0` (see `package.json` `engines`) — **only if you develop or build from source**.
- **Windows** and **macOS** desktop targets are supported via Electron; **macOS installers** must be built on a Mac (or macOS CI).

## Install on Windows (end users)

If you have a **Windows installer** (NSIS **`Forensic Audit Inspector Setup <version>.exe`** from a build or a copy someone gave you):

1. Run the **`.exe`** and follow the prompts (install location, shortcuts, etc.).
2. Start the app from the **Start menu** or the desktop shortcut, if you chose one during setup.

You do **not** need Node.js or this repository to use the installed app. For a **portable** build, use the separate portable **`.exe`** from the same release folder if provided — it runs without a full install.

See **[USER_GUIDE.md](./USER_GUIDE.md)** for how to use the application after it is installed.

## Getting started (development)

```bash
npm install
npm start
```

`npm start` (same as `npm run dev`) runs Electron with the Vite dev server for local testing.

## Production build

```bash
npm run build
```

**App icons live in `build/`** — maintain **`build/icon.png`** (and optional **`.ico`** fallbacks) yourself. **`npm run build`** writes **`build/installerIcon.ico`** (sizes 64×64 down to 16×16 only; no 256×256 entry, which often breaks **NSIS** / Explorer for `Setup.exe`). NSIS options use names relative to **`build`** (`installerIcon.ico`, etc.). The app **`.exe`** still uses **`build/icon.png`** via **`win.icon`**. The running window prefers **`icon.png`** first.

**electron-builder** packages the app. Output is under **`release/`** (Windows: NSIS installer and portable executable, per configuration).

**Stale output in `release/`:** delete **`release/`** before **`npm run build`** if an old packaged icon still appears.

Unpack folder only (no installer):

```bash
npm run build:dir
```

## Legal and procedural notice

Report output is **supporting technical information**. Decisions about **tampering**, **authenticity**, or **evidence** must follow your organisation’s policies, chain-of-custody, and applicable law. This tool does not replace formal digital forensics workflows or legal advice.

## License

MIT — see [LICENSE.md](./LICENSE.md) and `package.json` `"license"` field.
