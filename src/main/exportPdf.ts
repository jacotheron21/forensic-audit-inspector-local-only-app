import PDFDocument from 'pdfkit'
import { createWriteStream } from 'fs'
import type { ExportPayload } from '../shared/types'
import type PDFKit from 'pdfkit'

const MARGIN = 50
const PAGE_BOTTOM_PAD = 56
const LINE_GAP = 1.25

const COLORS = {
  title: '#1a237e',
  headerBg: '#E3E6ED',
  headerText: '#1a1a2e',
  zebra: '#F6F7FA',
  white: '#ffffff',
  border: '#B4B8C4',
  muted: '#5c5c6c',
  body: '#222222'
}

function contentWidth(doc: PDFKit.PDFDocument): number {
  return doc.page.width - 2 * MARGIN
}

function pageBottom(doc: PDFKit.PDFDocument): number {
  return doc.page.height - PAGE_BOTTOM_PAD
}

function cellHeight(
  doc: PDFKit.PDFDocument,
  text: string,
  colW: number,
  pad: number,
  fontSize: number,
  font: string
): number {
  doc.font(font).fontSize(fontSize)
  const inner = Math.max(8, colW - 2 * pad)
  const h = doc.heightOfString(text || '—', { width: inner, lineGap: LINE_GAP })
  return h + 2 * pad
}

function drawHeaderRow(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  columnWidths: number[],
  labels: string[],
  fontSize: number,
  vPad: number
): number {
  let h = 0
  for (let i = 0; i < labels.length; i++) {
    h = Math.max(h, cellHeight(doc, labels[i], columnWidths[i], vPad, fontSize, 'Helvetica-Bold'))
  }
  const totalH = h
  const tableW = columnWidths.reduce((a, b) => a + b, 0)

  doc.save()
  doc.rect(x, y, tableW, totalH).fill(COLORS.headerBg)
  doc.restore()

  doc.fillColor(COLORS.headerText).font('Helvetica-Bold').fontSize(fontSize)
  let cx = x
  for (let i = 0; i < labels.length; i++) {
    doc.text(labels[i], cx + vPad, y + vPad, {
      width: columnWidths[i] - 2 * vPad,
      lineGap: LINE_GAP
    })
    cx += columnWidths[i]
  }

  doc.strokeColor(COLORS.border).lineWidth(0.35)
  let vx = x
  for (let i = 0; i < columnWidths.length - 1; i++) {
    vx += columnWidths[i]
    doc.moveTo(vx, y).lineTo(vx, y + totalH).stroke()
  }
  doc.lineWidth(0.65).moveTo(x, y).lineTo(x + tableW, y).stroke()
  doc.lineWidth(0.35).moveTo(x, y + totalH).lineTo(x + tableW, y + totalH).stroke()

  return totalH
}

function drawBodyRow(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  columnWidths: number[],
  cells: string[],
  fontSize: number,
  vPad: number,
  fill: string
): number {
  let rowH = 0
  for (let i = 0; i < cells.length; i++) {
    rowH = Math.max(rowH, cellHeight(doc, cells[i], columnWidths[i], vPad, fontSize, 'Helvetica'))
  }

  const tableW = columnWidths.reduce((a, b) => a + b, 0)
  doc.save()
  doc.rect(x, y, tableW, rowH).fill(fill)
  doc.restore()

  doc.fillColor(COLORS.body).font('Helvetica').fontSize(fontSize)
  let cx = x
  for (let i = 0; i < cells.length; i++) {
    doc.text(cells[i] || '—', cx + vPad, y + vPad, {
      width: columnWidths[i] - 2 * vPad,
      lineGap: LINE_GAP
    })
    cx += columnWidths[i]
  }

  doc.strokeColor(COLORS.border).lineWidth(0.35)
  let vx = x
  for (let i = 0; i < columnWidths.length - 1; i++) {
    vx += columnWidths[i]
    doc.moveTo(vx, y).lineTo(vx, y + rowH).stroke()
  }
  doc.moveTo(x, y + rowH).lineTo(x + tableW, y + rowH).stroke()

  return rowH
}

function strokeTableFrame(doc: PDFKit.PDFDocument, x: number, top: number, w: number, h: number): void {
  doc.strokeColor(COLORS.border).lineWidth(0.85).rect(x, top, w, h).stroke()
}

/**
 * Renders header + rows; repeats header after each page break. Draws a frame around each page “chunk”.
 */
function drawDataTable(
  doc: PDFKit.PDFDocument,
  startY: number,
  columnWidths: number[],
  header: string[],
  rows: string[][]
): number {
  const x = MARGIN
  const tableW = columnWidths.reduce((a, b) => a + b, 0)
  const headerFontSize = 8
  const bodyFontSize = 7.5
  const pad = 5
  let y = startY

  const drawOneHeader = (): void => {
    const hh = drawHeaderRow(doc, x, y, columnWidths, header, headerFontSize, pad)
    y += hh
  }

  let chunkTop = y
  drawOneHeader()

  for (let r = 0; r < rows.length; r++) {
    const cells = rows[r]
    let rowH = 0
    for (let i = 0; i < cells.length; i++) {
      rowH = Math.max(rowH, cellHeight(doc, cells[i], columnWidths[i], pad, bodyFontSize, 'Helvetica'))
    }

    if (y + rowH > pageBottom(doc)) {
      strokeTableFrame(doc, x, chunkTop, tableW, y - chunkTop)
      doc.addPage()
      y = MARGIN
      chunkTop = y
      drawOneHeader()
    }

    const fill = r % 2 === 0 ? COLORS.white : COLORS.zebra
    const rh = drawBodyRow(doc, x, y, columnWidths, cells, bodyFontSize, pad, fill)
    y += rh
  }

  strokeTableFrame(doc, x, chunkTop, tableW, y - chunkTop)
  return y + 14
}

/** Label / value rows with borders (file details). */
function drawKeyValueTable(
  doc: PDFKit.PDFDocument,
  startY: number,
  pairs: [string, string][]
): number {
  const labelW = 118
  const valueW = contentWidth(doc) - labelW
  const x = MARGIN
  const tableW = labelW + valueW

  const drawBlock = (fromIdx: number, yyStart: number): number => {
    let yy = yyStart
    const blockTop = yy

    for (let i = fromIdx; i < pairs.length; i++) {
      const [label, value] = pairs[i]
      const lh = cellHeight(doc, label, labelW, 6, 8, 'Helvetica-Bold')
      const vh = cellHeight(doc, value, valueW, 6, 7.5, 'Helvetica')
      const rowH = Math.max(lh, vh)

      if (yy + rowH > pageBottom(doc) && yy > blockTop) {
        strokeTableFrame(doc, x, blockTop, tableW, yy - blockTop)
        doc.addPage()
        return drawBlock(i, MARGIN)
      }

      doc.save()
      doc.rect(x, yy, tableW, rowH).fill(COLORS.zebra)
      doc.restore()

      doc.fillColor(COLORS.muted).font('Helvetica-Bold').fontSize(8)
      doc.text(label, x + 6, yy + 6, { width: labelW - 12, lineGap: LINE_GAP })
      doc.fillColor(COLORS.body).font('Helvetica').fontSize(7.5)
      doc.text(value, x + labelW + 6, yy + 6, { width: valueW - 12, lineGap: LINE_GAP })

      doc.strokeColor(COLORS.border).lineWidth(0.35)
      doc.moveTo(x, yy + rowH).lineTo(x + tableW, yy + rowH).stroke()
      doc.moveTo(x + labelW, yy).lineTo(x + labelW, yy + rowH).stroke()

      yy += rowH
    }

    strokeTableFrame(doc, x, blockTop, tableW, yy - blockTop)
    return yy + 14
  }

  return drawBlock(0, startY)
}

export function writeAuditPdf(payload: ExportPayload): Promise<void> {
  const { results, outputPath, generatedAt } = payload
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      margin: MARGIN,
      size: 'A4',
      info: { Title: 'Forensic metadata audit report', Author: 'Forensic Audit Inspector' }
    })
    const stream = createWriteStream(outputPath)
    doc.pipe(stream)

    let y = MARGIN

    doc.fillColor(COLORS.title).font('Helvetica-Bold').fontSize(20)
    doc.text('Forensic metadata audit report', MARGIN, y, { align: 'left' })
    y = doc.y + 6

    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(10)
    doc.text('Local extraction · ExifTool (bundled) · SHA-256 verification', MARGIN, y, {
      width: contentWidth(doc)
    })
    y = doc.y + 14

    doc
      .fillColor(COLORS.muted)
      .font('Helvetica-Oblique')
      .fontSize(8.5)
      .text(
        'Generated by Forensic Audit Inspector. Interpret metadata and hash results according to your organisation’s procedures and chain-of-custody requirements.',
        MARGIN,
        y,
        { width: contentWidth(doc), lineGap: 2 }
      )
    y = doc.y + 18

    doc.fillColor(COLORS.body).font('Helvetica').fontSize(9.5)
    doc.text(`Report generated (UTC): ${generatedAt}`, MARGIN, y)
    y = doc.y + 3
    doc.text(`Documents in report: ${results.length}`, MARGIN, y)
    y = doc.y + 16

    doc.fillColor(COLORS.headerText).font('Helvetica-Bold').fontSize(12)
    doc.text('Summary — all documents', MARGIN, y)
    y = doc.y + 8

    const sumW = contentWidth(doc)
    const cBytes = 38
    const cOk = 28
    const cTags = 32
    const rest = sumW - cBytes - cOk - cTags
    const cFile = Math.floor(rest * 0.22)
    const cPath = Math.floor(rest * 0.32)
    const cSha = Math.floor(rest * 0.3)
    const cWhen = sumW - cFile - cPath - cBytes - cSha - cOk - cTags
    const summaryWidths = [cFile, cPath, cBytes, cSha, cOk, cTags, cWhen]

    const summaryHeader = [
      'File name',
      'Full path',
      'Bytes',
      'SHA-256 (hex)',
      'OK',
      '# Tags',
      'Extracted (UTC)'
    ]
    const summaryRows = results.map((r) => [
      r.fileName,
      r.absolutePath,
      r.byteSize != null ? String(r.byteSize) : '—',
      r.sha256 ?? '—',
      r.success ? 'Yes' : 'No',
      String(r.tags.length),
      r.extractedAt
    ])
    y = drawDataTable(doc, y, summaryWidths, summaryHeader, summaryRows)

    for (let i = 0; i < results.length; i++) {
      const r = results[i]
      if (i > 0) {
        doc.addPage()
        y = MARGIN
      } else if (y > pageBottom(doc) - 100) {
        doc.addPage()
        y = MARGIN
      }

      doc.fillColor(COLORS.title).font('Helvetica-Bold').fontSize(15)
      doc.text(`${i + 1}. ${r.fileName}`, MARGIN, y, { width: contentWidth(doc) })
      y = doc.y + 10

      const kv: [string, string][] = [
        ['Full path', r.absolutePath],
        ['Size (bytes)', r.byteSize != null ? String(r.byteSize) : 'unknown'],
        ['SHA-256', r.sha256 ?? '(could not compute)'],
        ['Extraction', r.success ? 'success' : 'failed'],
        ...(r.errorMessage ? ([['Error', r.errorMessage]] as [string, string][]) : []),
        ['Extracted at (UTC)', r.extractedAt]
      ]
      y = drawKeyValueTable(doc, y, kv)

      doc.fillColor(COLORS.headerText).font('Helvetica-Bold').fontSize(12)
      doc.text('Metadata (ExifTool groups)', MARGIN, y)
      y = doc.y + 8

      const metaW = contentWidth(doc)
      const gw = Math.round(metaW * 0.15)
      const tw = Math.round(metaW * 0.28)
      const vw = metaW - gw - tw
      const metaWidths = [gw, tw, vw]
      const metaHeader = ['Group', 'Tag', 'Value']

      if (r.tags.length === 0) {
        doc.fillColor(COLORS.muted).font('Helvetica').fontSize(9.5)
        doc.text(
          r.success ? 'No metadata tags returned for this file.' : 'No metadata — extraction failed.',
          MARGIN,
          y
        )
        y = doc.y + 16
        continue
      }

      const metaRows = r.tags.map((t) => [t.group, t.key, t.value])
      y = drawDataTable(doc, y, metaWidths, metaHeader, metaRows)
    }

    doc.end()
    stream.on('finish', () => resolve())
    stream.on('error', reject)
  })
}
