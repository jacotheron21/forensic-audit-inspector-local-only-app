import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'
import { exiftool } from 'exiftool-vendored'
import { auditFiles } from './audit'
import { writeAuditExcel } from './exportExcel'
import { writeAuditPdf } from './exportPdf'
import type { ExportPayload } from '../shared/types'

function isDev(): boolean {
  return Boolean(process.env.ELECTRON_RENDERER_URL)
}

/**
 * Use a filesystem path for `icon` / `setIcon`, not `nativeImage.createFromPath()` with `.ico`.
 * Some Windows `.ico` files (e.g. PNG-compressed) decode incorrectly and show as garbage pixels
 * in the taskbar; `build/icon.png` is loaded reliably.
 */
function windowIconPath(): string | undefined {
  const names = ['icon.png', 'icon.ico', 'larger.icon.ico']
  const bases = [join(__dirname, '../../build'), join(app.getAppPath(), 'build'), join(process.cwd(), 'build')]
  for (const base of bases) {
    for (const name of names) {
      const p = join(base, name)
      if (existsSync(p)) return p
    }
  }
  return undefined
}

function createWindow(): void {
  const iconPath = windowIconPath()
  const win = new BrowserWindow({
    width: 980,
    height: 760,
    show: false,
    autoHideMenuBar: true,
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.on('ready-to-show', () => {
    if (iconPath) win.setIcon(iconPath)
    win.show()
  })

  if (isDev() && process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.forensic.audit-inspector')
  }

  ipcMain.handle('dialog:pickFiles', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: [
        {
          name: 'Documents & media',
          extensions: [
            'pdf',
            'doc',
            'docx',
            'xls',
            'xlsx',
            'png',
            'jpg',
            'jpeg',
            'tif',
            'tiff',
            'gif',
            'webp',
            'heic',
            'bmp'
          ]
        },
        { name: 'All files', extensions: ['*'] }
      ]
    })
    if (canceled) return []
    return filePaths
  })

  ipcMain.handle('dialog:pickOutputDir', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory']
    })
    if (canceled || !filePaths[0]) return null
    return filePaths[0]
  })

  ipcMain.handle(
    'dialog:saveFile',
    async (
      _,
      opts: {
        defaultPath: string
        filters: { name: string; extensions: string[] }[]
      }
    ) => {
      const { canceled, filePath } = await dialog.showSaveDialog({
        defaultPath: opts.defaultPath,
        filters: opts.filters
      })
      if (canceled || !filePath) return null
      return filePath
    }
  )

  ipcMain.handle('audit:run', async (_, filePaths: string[]) => {
    const paths = Array.isArray(filePaths)
      ? filePaths.filter((p) => typeof p === 'string' && p.length > 0)
      : []
    return auditFiles(paths)
  })

  ipcMain.handle('export:excel', async (_, payload: ExportPayload) => {
    await writeAuditExcel(payload)
    return { ok: true }
  })

  ipcMain.handle('export:pdf', async (_, payload: ExportPayload) => {
    await writeAuditPdf(payload)
    return { ok: true }
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  void exiftool.end()
})
