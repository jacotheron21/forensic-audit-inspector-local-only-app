/**
 * Short explanations for auditors; aligned with common ExifTool tag names (-G1 groups may prefix).
 * Keys are normalized (lowercase, no spaces). Unknown tags fall back to a generic line.
 */

const GROUP_HINT: Record<string, string> = {
  pdf: 'PDF document properties (embedded in the file by authoring tools).',
  xmp: 'Extensible Metadata Platform block (often overlaps PDF/Office fields).',
  'xmp-dc': 'Dublin Core fields (title, creator, dates) in XMP.',
  'xmp-xmp': 'Adobe XMP core fields (CreatorTool, dates, IDs).',
  'xmp-pdf': 'PDF-specific XMP properties.',
  exif: 'Exchangeable Image File data (common for photos and some TIFFs).',
  'exif-ifd0': 'Main image IFD in EXIF (camera/scene metadata).',
  'exif-ifdexif': 'EXIF sub-IFD (exposure, lens, datetime).',
  iptc: 'International Press Telecommunications Council caption/credit fields.',
  png: 'PNG text chunks and embedded metadata.',
  gif: 'GIF comment/metadata.',
  jfif: 'JPEG File Interchange Format header (version, density).',
  composite: 'Values ExifTool derives or computes from other tags.',
  file: 'Basic filesystem-derived information (where applicable).',
  system: 'System or environment hints from the tool (not embedded in the file).',
  xml: 'Embedded XML metadata (common in Office Open XML).',
  track: 'Track / container metadata (video or document structure).'
}

const TAG_HINT: Record<string, string> = {
  author: 'Person or entity credited as author of the intellectual content (not necessarily who last saved the file).',
  creator: 'Often the user or application identity recorded at creation (Office/PDF/XMP). Compare with Producer and Author.',
  producer: 'Software that produced or converted the PDF (or similar); can indicate last tool in chain, not original author.',
  title: 'Human-readable document title from embedded metadata (may differ from the file name).',
  subject: 'Subject or topic string stored in metadata.',
  keywords: 'List of keywords or tags for search/indexing.',
  createdate: 'Timestamp recorded as creation time in metadata. May be local/UTC and can be edited by tools—verify against OS and content.',
  modifydate: 'Last modification time from metadata. Compare with CreateDate to spot re-saves or metadata-only edits.',
  creationdate: 'Alternate creation timestamp (often PDF or XMP); semantics depend on producer.',
  moddate: 'Short form of modification date from some formats.',
  creatortool: 'Application name and often version that wrote XMP (e.g. “Microsoft Word”).',
  software: 'Software string embedded with the image or file (camera firmware, editor, etc.).',
  datetimeoriginal: 'Date/time the original image data was captured (EXIF). Important for photos.',
  datetime: 'Generic EXIF date/time field; meaning depends on IFD (capture vs digitize).',
  artist: 'Photographer or creator credited in EXIF/IPTC for images.',
  copyright: 'Copyright notice or rights string embedded in the file.',
  ownername: 'Owner or rights holder name (some formats).',
  description: 'Long description or caption.',
  comment: 'User or tool comment text.',
  usercomment: 'EXIF user comment (encoding can vary).',
  documentid: 'Persistent identifier assigned inside some XMP workflows.',
  instanceid: 'Unique instance ID for this version in an XMP history.',
  pagecount: 'Number of pages for documents ExifTool recognizes.',
  imagesize: 'Pixel dimensions of a raster image.',
  imagewidth: 'Width in pixels.',
  imageheight: 'Height in pixels.',
  filesize: 'Size of the file on disk at extraction time.',
  filetype: 'Format classification reported by ExifTool.',
  mimetype: 'Declared or detected MIME type.',
  encrypted: 'Whether ExifTool reports encryption (e.g. some PDFs).',
  linearized: 'PDF fast web view flag (“linearized”).',
  trapped: 'PDF trapping flag (prepress).',
  pdfversion: 'Declared PDF specification version.',
  compression: 'Compression scheme for image streams or arrays.',
  resolutionunit: 'Units for X/Y resolution.',
  xpcomment: 'Windows Explorer comment (legacy).',
  xpauthor: 'Windows Explorer author field.',
  exiftoolversion: 'Version of ExifTool used to read metadata (audit transparency).',
  megapixels: 'Derived megapixel count for images.',
  duration: 'Media duration where applicable.',
  codepage: 'Character code page for some document metadata.',
  company: 'Company field from some Office/metadata blocks.',
  category: 'Category metadata where present.',
  language: 'Declared document or content language codes.',
  source: 'Source citation in some metadata schemas.',
  history: 'Prior edit history (often XMP) when tools record it.',
  documentnames: 'Names of embedded documents (some composites).',
  filepath: 'Path ExifTool read from (sensitive in reports—verify sharing).',
  filename: 'File name component (may be renamed on disk since creation).'
}

function norm(s: string): string {
  return s.replace(/[\s_-]+/g, '').toLowerCase()
}

function resolveGroupKey(g: string): string | undefined {
  const raw = g.trim().toLowerCase()
  if (!raw || raw === '—') return undefined
  const leaf = raw.split(/[/:|]/).pop()?.trim() ?? raw
  if (GROUP_HINT[leaf]) return leaf
  const flat = leaf.replace(/-/g, '')
  for (const key of Object.keys(GROUP_HINT)) {
    if (key.replace(/-/g, '') === flat) return key
  }
  return undefined
}

/** Tooltip for the “Group” column cell. */
export function groupTooltip(group: string): string {
  const key = resolveGroupKey(group)
  if (key && GROUP_HINT[key]) return GROUP_HINT[key]
  if (group && group !== '—') {
    return `ExifTool group “${group}”: namespace for the tag on this row.`
  }
  return 'Namespace or category for this tag as reported by ExifTool (-G1).'
}

/** Tooltip for the “Tag” column (field name). */
export function tagTooltip(group: string, tagName: string): string {
  const k = norm(tagName)
  const gKey = resolveGroupKey(group)

  const compositeKey = gKey ? `${gKey}:${k}` : k
  if (TAG_HINT[compositeKey]) return TAG_HINT[compositeKey]

  if (TAG_HINT[k]) {
    const gh = gKey && GROUP_HINT[gKey]
    return gh ? `${TAG_HINT[k]} ${gh}` : TAG_HINT[k]
  }

  if (gKey && GROUP_HINT[gKey]) {
    return `Field “${tagName}” under ${group}. ${GROUP_HINT[gKey]} Exact meaning depends on producer; compare with other dates and hashes.`
  }

  return `ExifTool tag “${tagName}”. Compare with file-type documentation; values may be tool-written and editable.`
}

/** Tooltip for column headers in the metadata table. */
export const HEADER_GROUP =
  'Metadata family ExifTool assigns (-G1), e.g. PDF, EXIF, XMP-dc. Hover a cell for namespace details.'
export const HEADER_TAG =
  'Field name as reported by ExifTool. Hover a cell for a plain-language explanation.'
export const HEADER_VALUE =
  'Stored value for this field at extraction time. Large values may be truncated in the table.'
