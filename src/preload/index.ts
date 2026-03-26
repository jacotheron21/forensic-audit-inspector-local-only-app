import { contextBridge, ipcRenderer, webUtils } from 'electron'
import type { AuditFileResult, ExportPayload } from '../shared/types'

const api = {
  /** Real filesystem path for a File from drag-and-drop (required when `File.path` is not exposed in the renderer). */
  getPathForFile: (file: File): string => webUtils.getPathForFile(file),
  pickFiles: (): Promise<string[]> => ipcRenderer.invoke('dialog:pickFiles'),
  pickOutputDir: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickOutputDir'),
  saveFile: (opts: {
    defaultPath: string
    filters: { name: string; extensions: string[] }[]
  }): Promise<string | null> => ipcRenderer.invoke('dialog:saveFile', opts),
  runAudit: (filePaths: string[]): Promise<AuditFileResult[]> =>
    ipcRenderer.invoke('audit:run', filePaths),
  exportExcel: (payload: ExportPayload): Promise<{ ok: boolean }> =>
    ipcRenderer.invoke('export:excel', payload),
  exportPdf: (payload: ExportPayload): Promise<{ ok: boolean }> =>
    ipcRenderer.invoke('export:pdf', payload)
}

contextBridge.exposeInMainWorld('auditApi', api)

declare global {
  interface Window {
    auditApi: typeof api
  }
}
