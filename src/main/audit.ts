import { createHash } from 'crypto'
import { constants as fsConstants } from 'fs'
import { createReadStream } from 'fs'
import { access, stat } from 'fs/promises'
import { exiftool } from 'exiftool-vendored'
import type { Tags } from 'exiftool-vendored'
import type { AuditFileResult, AuditTagRow } from '../shared/types'

/** Pretty-print objects/arrays; try pretty-print JSON strings from ExifTool. */
function formatTagValue(raw: unknown): string {
  if (raw === undefined || raw === null) return ''

  if (typeof raw === 'object') {
    try {
      return JSON.stringify(raw, null, 2)
    } catch {
      return String(raw)
    }
  }

  if (typeof raw === 'string') {
    const t = raw.trim()
    if (
      (t.startsWith('{') && t.endsWith('}')) ||
      (t.startsWith('[') && t.endsWith(']'))
    ) {
      try {
        const parsed = JSON.parse(raw) as unknown
        if (parsed !== null && typeof parsed === 'object') {
          return JSON.stringify(parsed, null, 2)
        }
      } catch {
        /* keep original */
      }
    }
    return raw
  }

  return String(raw)
}

function flattenTags(tags: Tags): AuditTagRow[] {
  const rows: AuditTagRow[] = []
  const skip = new Set(['errors', 'Error'])

  for (const [key, raw] of Object.entries(tags)) {
    if (skip.has(key) || raw === undefined || raw === null) continue
    const value = formatTagValue(raw)

    const pipe = key.indexOf('|')
    const colon = key.indexOf(':')
    let group = '—'
    let shortKey = key
    if (pipe >= 0) {
      group = key.slice(0, pipe)
      shortKey = key.slice(pipe + 1)
    } else if (colon >= 0) {
      group = key.slice(0, colon)
      shortKey = key.slice(colon + 1)
    }
    rows.push({ group, key: shortKey, value })
  }

  rows.sort((a, b) => {
    const g = a.group.localeCompare(b.group)
    if (g !== 0) return g
    return a.key.localeCompare(b.key)
  })
  return rows
}

function sha256File(absolutePath: string): Promise<string | null> {
  return new Promise((resolve) => {
    const hash = createHash('sha256')
    const stream = createReadStream(absolutePath)
    stream.on('error', () => resolve(null))
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('end', () => resolve(hash.digest('hex')))
  })
}

export async function auditSingleFile(absolutePath: string): Promise<AuditFileResult> {
  const fileName = absolutePath.split(/[/\\]/).pop() ?? absolutePath
  const extractedAt = new Date().toISOString()

  try {
    await access(absolutePath, fsConstants.R_OK)
  } catch {
    return {
      absolutePath,
      fileName,
      byteSize: null,
      sha256: null,
      success: false,
      errorMessage: 'File not readable or does not exist.',
      tags: [],
      extractedAt
    }
  }

  let byteSize: number | null = null
  try {
    const st = await stat(absolutePath)
    byteSize = st.size
  } catch {
    byteSize = null
  }

  const sha256 = await sha256File(absolutePath)

  try {
    const tags = await exiftool.read(absolutePath, {
      defaultOptions: true,
      exiftoolArgs: [
        '-a',
        '-G1',
        '-charset',
        'filename=UTF8',
        '-q'
      ]
    })

    return {
      absolutePath,
      fileName,
      byteSize,
      sha256,
      success: true,
      tags: flattenTags(tags),
      extractedAt
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return {
      absolutePath,
      fileName,
      byteSize,
      sha256,
      success: false,
      errorMessage: msg,
      tags: [],
      extractedAt
    }
  }
}

export async function auditFiles(paths: string[]): Promise<AuditFileResult[]> {
  const out: AuditFileResult[] = []
  for (const p of paths) {
    out.push(await auditSingleFile(p))
  }
  return out
}
