import ExcelJS from 'exceljs'
import type { ExportPayload } from '../shared/types'

const SUMMARY_HEADERS = [
  'File name',
  'Full path',
  'Bytes',
  'SHA-256',
  'Extraction OK',
  'Error',
  'Tag count',
  'Extracted at (UTC)'
] as const

export async function writeAuditExcel(payload: ExportPayload): Promise<void> {
  const { results, outputPath, generatedAt } = payload
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Forensic Audit Inspector'
  wb.created = new Date(generatedAt)

  const summary = wb.addWorksheet('Summary', {
    views: [{ state: 'frozen', ySplit: 3 }]
  })
  summary.addRow([`Report generated at (UTC): ${generatedAt}`])
  summary.getRow(1).font = { italic: true }
  summary.addRow([`Documents in report: ${results.length}`])
  summary.getRow(2).font = { italic: true }
  summary.addRow([...SUMMARY_HEADERS])
  summary.getRow(3).font = { bold: true }

  for (const r of results) {
    summary.addRow([
      r.fileName,
      r.absolutePath,
      r.byteSize ?? '',
      r.sha256 ?? '',
      r.success ? 'Yes' : 'No',
      r.errorMessage ?? '',
      r.tags.length,
      r.extractedAt
    ])
  }

  summary.columns = [
    { width: 28 },
    { width: 50 },
    { width: 12 },
    { width: 54 },
    { width: 14 },
    { width: 36 },
    { width: 12 },
    { width: 26 }
  ]

  const detail = wb.addWorksheet('All metadata', {
    views: [{ state: 'frozen', ySplit: 3 }]
  })
  detail.addRow([`Report generated at (UTC): ${generatedAt}`])
  detail.getRow(1).font = { italic: true }
  detail.addRow([`Documents in report: ${results.length}`])
  detail.getRow(2).font = { italic: true }
  detail.addRow(['File name', 'Full path', 'Group', 'Tag', 'Value'])
  detail.getRow(3).font = { bold: true }

  let detailRowIndex = 4
  for (const r of results) {
    for (const t of r.tags) {
      detail.addRow([r.fileName, r.absolutePath, t.group, t.key, t.value])
      const row = detail.getRow(detailRowIndex)
      for (let c = 1; c <= 5; c++) {
        row.getCell(c).alignment = {
          vertical: 'top',
          wrapText: c === 5
        }
      }
      detailRowIndex++
    }
    if (r.tags.length === 0) {
      detail.addRow([
        r.fileName,
        r.absolutePath,
        '—',
        r.success ? '(no tags)' : '(failed)',
        r.errorMessage ?? ''
      ])
      const row = detail.getRow(detailRowIndex)
      for (let c = 1; c <= 5; c++) {
        row.getCell(c).alignment = { vertical: 'top', wrapText: c === 5 }
      }
      detailRowIndex++
    }
  }

  detail.columns = [
    { width: 28 },
    { width: 48 },
    { width: 14 },
    { width: 36 },
    { width: 80 }
  ]

  await wb.xlsx.writeFile(outputPath)
}
