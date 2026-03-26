/// <reference types="vite/client" />

import type { AuditFileResult, ExportPayload } from '../../shared/types'

declare global {
  interface Window {
    auditApi: {
      getPathForFile: (file: File) => string
      pickFiles: () => Promise<string[]>
      pickOutputDir: () => Promise<string | null>
      saveFile: (opts: {
        defaultPath: string
        filters: { name: string; extensions: string[] }[]
      }) => Promise<string | null>
      runAudit: (filePaths: string[]) => Promise<AuditFileResult[]>
      exportExcel: (payload: ExportPayload) => Promise<{ ok: boolean }>
      exportPdf: (payload: ExportPayload) => Promise<{ ok: boolean }>
    }
  }
}

export {}
