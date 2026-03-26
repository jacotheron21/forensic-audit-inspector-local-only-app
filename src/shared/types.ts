export interface AuditTagRow {
  /** Exiftool group prefix when using -G1 (e.g. PDF, EXIF) */
  group: string
  key: string
  value: string
}

export interface AuditFileResult {
  absolutePath: string
  fileName: string
  byteSize: number | null
  /** SHA-256 of raw file bytes (hex), when hashing succeeded */
  sha256: string | null
  success: boolean
  errorMessage?: string
  /** Flattened tag list for reports */
  tags: AuditTagRow[]
  /** ISO timestamp when extraction ran (local machine) */
  extractedAt: string
}

export interface ExportPayload {
  results: AuditFileResult[]
  outputPath: string
  /** ISO-8601 UTC timestamp when the report run started (shown in PDF/Excel; used in default filenames) */
  generatedAt: string
}
