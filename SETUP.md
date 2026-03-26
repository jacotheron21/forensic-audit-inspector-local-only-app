# Setup

## Prerequisites

| Requirement | Notes |
|------------|--------|
| **Node.js** | `^20.19.0` or `>=22.12.0` (see `package.json` `engines`). |
| **npm** | Comes with Node. |
| **OS** | Windows and macOS are primary targets; **macOS installers** must be built on macOS (or macOS CI). |

## Install dependencies

```bash
cd inspector-tool-local
npm install
```

## Run in development

```bash
npm start
# same as:
npm run dev
```

This starts **electron-vite** in development mode: the renderer is served (typically via Vite), and Electron opens a **BrowserWindow** pointed at that URL.

## Typecheck only

```bash
npm run typecheck
```

## Icons

Maintain icons under **`build/`** yourself. **`npm run build`** does not regenerate them. The app prefers **`build/icon.png`** for the window (especially on Windows); **`package.json`** **`build.win.icon`** uses that PNG for the packaged **`.exe`** icon. See `src/main/index.ts` for fallbacks.

## Production build

Compile the app and package with **electron-builder**.

```bash
npm run build
```

Artifacts appear under **`release/`** (e.g. Windows NSIS installer and portable `.exe`, per `package.json` `build.win.target`).

Unpack directory only (no installer):

```bash
npm run build:dir
```

### If packaged icons look stale

Delete **`release/`** and run **`npm run build`** again so **electron-builder** re-embeds **`build/icon.ico`** / **`build/icon.png`**.

## Project scripts (summary)

| Script | Purpose |
|--------|---------|
| `npm start` / `npm run dev` | Dev Electron + Vite |
| `npm run build` | Vite build + electron-builder |
| `npm run build:dir` | Same, unpack folder only |
| `npm run preview` | electron-vite preview |
| `npm run typecheck` | TypeScript check |

## Troubleshooting

- **ExifTool / spawn errors in packaged app**: ensure **`asarUnpack`** still includes **`exiftool-vendored`** (see `package.json`).
- **Blank window in dev**: confirm Node version meets `engines` and that no firewall blocks **localhost** for Vite.
