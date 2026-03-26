/**
 * NSIS / makensis embeds installer icons differently than rcedit on the app exe.
 * Default png-to-ico adds a 256×256 entry using ICO width byte 0 (255+ convention);
 * that shape is a common cause of garbage / “neon” icons in Setup.exe.
 * We emit only 64/48/32/16 BMP-style images — NSIS and Explorer handle these reliably.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { imagesToIco } from 'png-to-ico'
import { readPNG, resize } from 'png-to-ico/lib/png.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const pngPath = path.join(root, 'build', 'icon.png')
const outPath = path.join(root, 'build', 'installerIcon.ico')

if (!fs.existsSync(pngPath)) {
  console.error('make-installer-ico: missing build/icon.png')
  process.exit(1)
}

const png = await readPNG(pngPath)
if (png.width !== png.height) {
  console.error('make-installer-ico: build/icon.png must be square')
  process.exit(1)
}

const base = png.width !== 256 ? resize(png, 256, 256) : png
const sizes = [64, 48, 32, 16]
const imgs = sizes.map((s) => resize(base, s, s))
const buf = imagesToIco(imgs)
fs.writeFileSync(outPath, buf)
console.log('make-installer-ico: wrote', path.relative(root, outPath), `(${sizes.join(', ')} px)`)
