import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const iconsDir = path.join(root, 'public/icons')

async function render(svgName, outName, size) {
  const svg = await readFile(path.join(iconsDir, svgName))
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(path.join(iconsDir, outName))
}

await mkdir(iconsDir, { recursive: true })
await render('icon.svg', 'icon-512.png', 512)
await render('icon.svg', 'icon-192.png', 192)
await render('icon.svg', 'apple-touch-icon.png', 180)
await render('icon.svg', 'favicon-32.png', 32)
await render('icon-maskable.svg', 'icon-512-maskable.png', 512)
console.log('PWA icons generated')
