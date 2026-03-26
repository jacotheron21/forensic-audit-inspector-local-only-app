import { useCallback, useEffect, useMemo, useState } from 'react'
import type { AuditFileResult } from '../../shared/types'
import {
  groupTooltip,
  tagTooltip,
  HEADER_GROUP,
  HEADER_TAG,
  HEADER_VALUE
} from './tagDescriptions'

function formatBytes(n: number | null): string {
  if (n == null) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}

/** Match report UTC time in filenames (`:` / `.` are invalid on Windows paths). */
function filenameFromReportTimestamp(isoUtc: string): string {
  return isoUtc.replace(/[:.]/g, '-')
}

function IconSun(): JSX.Element {
  return (
    <svg
      className="theme-icon"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  )
}

function IconMoon(): JSX.Element {
  return (
    <svg
      className="theme-icon"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

function IconExportExcel(): JSX.Element {
  return (
    <svg className="export-brand-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden>
      <rect width="24" height="24" rx="4" fill="#217346" />
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" fill="#fff" />
      <path
        fill="#217346"
        d="M6 6h5.5v4H6V6zm6.5 0H18v4h-5.5V6zM6 11.5h5.5V16H6v-4.5zm6.5 0H18V16h-5.5v-4.5zM6 17h5.5v3H6v-3zm6.5 0H18v3h-5.5v-3z"
      />
    </svg>
  )
}

function IconExportPdf(): JSX.Element {
  return (
    <svg className="export-brand-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden>
      <path fill="#E81123" d="M5 2h9.2L20 7.8V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
      <path fill="#fff" fillOpacity="0.95" d="M14.2 2v5.8H20L14.2 2z" />
      <path fill="#fff" fillOpacity="0.9" d="M7.5 10h9v1.3h-9V10zm0 2.8h9v1.3h-9v-1.3zm0 2.8h7v1.3h-7v-1.3z" />
    </svg>
  )
}

function initialThemeFromEnv(): 'light' | 'dark' {
  const s = localStorage.getItem('theme')
  if (s === 'light' || s === 'dark') return s
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function App(): JSX.Element {
  const [paths, setPaths] = useState<string[]>([])
  const [results, setResults] = useState<AuditFileResult[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [theme, setTheme] = useState<'light' | 'dark'>(initialThemeFromEnv)
  const [followsSystem, setFollowsSystem] = useState(() => {
    const s = localStorage.getItem('theme')
    return s !== 'light' && s !== 'dark'
  })

  useEffect(() => {
    if (!followsSystem) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      const next = mq.matches ? 'dark' : 'light'
      document.documentElement.setAttribute('data-theme', next)
      setTheme(next)
    }
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [followsSystem])

  const toggleTheme = useCallback(() => {
    setFollowsSystem(false)
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      document.documentElement.setAttribute('data-theme', next)
      localStorage.setItem('theme', next)
      return next
    })
  }, [])

  const addPaths = useCallback((next: string[]) => {
    setPaths((prev) => {
      const set = new Set(prev)
      for (const p of next) set.add(p)
      return Array.from(set)
    })
    setResults(null)
    setError(null)
  }, [])

  const clearAll = useCallback(() => {
    setPaths([])
    setResults(null)
    setError(null)
  }, [])

  const onPickFiles = useCallback(async () => {
    try {
      const picked = await window.auditApi.pickFiles()
      addPaths(picked)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [addPaths])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const files = Array.from(e.dataTransfer.files)
    const list: string[] = []
    for (const f of files) {
      try {
        list.push(window.auditApi.getPathForFile(f))
      } catch {
        const legacy = (f as File & { path?: string }).path
        if (legacy) list.push(legacy)
      }
    }
    if (list.length) addPaths(list)
  }, [addPaths])

  const runAudit = useCallback(async () => {
    if (paths.length === 0) return
    setBusy(true)
    setError(null)
    try {
      const out = await window.auditApi.runAudit(paths)
      setResults(out)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }, [paths])

  const exportExcel = useCallback(async () => {
    if (!results?.length) return
    const generatedAt = new Date().toISOString()
    const path = await window.auditApi.saveFile({
      defaultPath: `audit-metadata-report-${filenameFromReportTimestamp(generatedAt)}.xlsx`,
      filters: [{ name: 'Excel', extensions: ['xlsx'] }]
    })
    if (!path) return
    setBusy(true)
    setError(null)
    try {
      await window.auditApi.exportExcel({ results, outputPath: path, generatedAt })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }, [results])

  const exportPdf = useCallback(async () => {
    if (!results?.length) return
    const generatedAt = new Date().toISOString()
    const path = await window.auditApi.saveFile({
      defaultPath: `audit-metadata-report-${filenameFromReportTimestamp(generatedAt)}.pdf`,
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    })
    if (!path) return
    setBusy(true)
    setError(null)
    try {
      await window.auditApi.exportPdf({ results, outputPath: path, generatedAt })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }, [results])

  const summary = useMemo(() => {
    if (!results) return null
    const ok = results.filter((r) => r.success).length
    const tags = results.reduce((acc, r) => acc + r.tags.length, 0)
    return { files: results.length, ok, failed: results.length - ok, tags }
  }, [results])

  const hasFileList = paths.length > 0
  const canClear =
    paths.length > 0 || (results != null && results.length > 0) || error != null

  return (
    <div className="app" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <header className="header">
        <div>
          <h1>Forensic Audit Inspector</h1>
          <p className="subtitle">
            Local-only metadata extraction (ExifTool) for PDFs, Office documents, and images. Outputs are written
            where you choose—no cloud.
          </p>
        </div>
        <button
          type="button"
          className="theme-toggle-btn"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          <span className="theme-toggle-icon" key={theme} aria-hidden>
            {theme === 'dark' ? <IconSun /> : <IconMoon />}
          </span>
        </button>
      </header>

      <section className="panel">
        <div className={`file-box ${hasFileList ? 'has-files' : ''}`}>
          <div className="toolbar">
            <div className="toolbar-left">
              <button type="button" className="primary" onClick={onPickFiles} disabled={busy}>
                Add files…
              </button>
              <button type="button" className="primary" onClick={runAudit} disabled={busy || paths.length === 0}>
                {busy ? 'Working…' : 'Run audit'}
              </button>
            </div>
            <button type="button" className="toolbar-clear" onClick={clearAll} disabled={busy || !canClear}>
              Clear all
            </button>
          </div>
          <p className="hint">Or drag files onto this window. Processing stays on this computer.</p>

          {hasFileList && (
            <ul className="file-list">
              {paths.map((p) => (
                <li key={p} className="file-item">
                  {p}
                </li>
              ))}
            </ul>
          )}
        </div>

        {error && <div className="error">{error}</div>}

        {summary && (
          <div className="summary">
            <strong>Results:</strong> {summary.files} file(s), {summary.ok} extracted, {summary.failed} failed,{' '}
            {summary.tags} metadata rows total.
          </div>
        )}

        {results && results.length > 0 && (
          <div className="row export-row">
            <button type="button" className="export-btn export-btn-excel" onClick={exportExcel} disabled={busy}>
              <IconExportExcel />
              <span>Export Excel…</span>
            </button>
            <button type="button" className="export-btn export-btn-pdf" onClick={exportPdf} disabled={busy}>
              <IconExportPdf />
              <span>Export PDF…</span>
            </button>
          </div>
        )}

        {results && (
          <div className="results">
            {results.map((r) => (
              <details key={r.absolutePath} className="result-block" open={results.length <= 3}>
                <summary>
                  <div className="result-summary-top">
                    <span className={r.success ? 'ok' : 'bad'}>{r.success ? '✓' : '✗'}</span>
                    <div className="result-title-block">
                      <span className="fname">{r.fileName}</span>
                      {r.sha256 ? (
                        <div className="result-sha" title="Full SHA-256 of file bytes at audit time">
                          SHA-256: {r.sha256}
                        </div>
                      ) : (
                        <div className="result-sha result-sha-missing">SHA-256: —</div>
                      )}
                    </div>
                    <span className="meta">
                      {formatBytes(r.byteSize)} · {r.tags.length} tags
                    </span>
                  </div>
                </summary>
                {!r.success && r.errorMessage && <div className="err-line">{r.errorMessage}</div>}
                {r.success && r.tags.length > 0 && (
                  <table className="tag-table">
                    <thead>
                      <tr>
                        <th title={HEADER_GROUP}>Group</th>
                        <th title={HEADER_TAG}>Tag</th>
                        <th title={HEADER_VALUE}>Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.tags.map((t, i) => (
                        <tr key={`${t.group}:${t.key}:${i}`}>
                          <td className="g" title={groupTooltip(t.group)}>
                            {t.group}
                          </td>
                          <td className="k" title={tagTooltip(t.group, t.key)}>
                            {t.key}
                          </td>
                          <td className="v">{t.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </details>
            ))}
          </div>
        )}
      </section>

      <footer className="footer">
        Use these reports alongside your own chain-of-custody, hashing, and review policies. ExifTool reads many
        formats; always validate findings under your legal and technical standards.
      </footer>
    </div>
  )
}
