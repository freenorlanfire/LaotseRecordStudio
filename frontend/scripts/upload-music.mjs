#!/usr/bin/env node
/**
 * Sube a Cloudinary los audios (y sus portadas) de public/music/<artista>/
 * y guarda las URLs en public/music/<artista>/catalog.json.
 *
 *   npm run music:upload              → sube lo que falte
 *   npm run music:upload -- --dry-run → solo muestra qué subiría
 *
 * Credenciales (las mismas que usa el backend), en el .env de la raíz
 * o en variables de entorno:
 *   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
 *
 * Después: commit de catalog.json. Los audios NO se suben a git (.gitignore).
 */
import fs     from 'node:fs'
import path   from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const HERE      = path.dirname(fileURLToPath(import.meta.url))
const MUSIC_DIR = path.resolve(HERE, '..', 'public', 'music')
const ROOT_ENV  = path.resolve(HERE, '..', '..', '.env')
const AUDIO_EXT = ['.mp3', '.m4a', '.aac', '.wav', '.ogg', '.oga', '.flac', '.webm', '.opus']
const IMAGE_EXT = ['.jpg', '.jpeg', '.png', '.webp']
const DRY_RUN   = process.argv.includes('--dry-run')

// ── credenciales ───────────────────────────────────────────────
function loadEnvFile(file) {
  if (!fs.existsSync(file)) return
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}
loadEnvFile(ROOT_ENV)

const CLOUD  = process.env.CLOUDINARY_CLOUD_NAME
const KEY    = process.env.CLOUDINARY_API_KEY
const SECRET = process.env.CLOUDINARY_API_SECRET

if (!DRY_RUN && (!CLOUD || !KEY || !SECRET)) {
  console.error('✖ Faltan CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET.')
  console.error('  Añádelas al .env de la raíz (las mismas que tienes en Railway).')
  process.exit(1)
}

// ── helpers ────────────────────────────────────────────────────
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'track'

export function sign(params, secret) {
  const toSign = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&') + secret
  return crypto.createHash('sha1').update(toSign).digest('hex')
}

async function upload(filePath, { resourceType, folder, publicId }) {
  const params = {
    folder,
    overwrite: 'true',
    public_id: publicId,
    timestamp: String(Math.floor(Date.now() / 1000)),
  }
  const form = new FormData()
  for (const [k, v] of Object.entries(params)) form.append(k, v)
  form.append('api_key', KEY)
  form.append('signature', sign(params, SECRET))
  form.append('file', new Blob([fs.readFileSync(filePath)]), path.basename(filePath))

  const res  = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/${resourceType}/upload`, { method: 'POST', body: form })
  const json = await res.json()
  if (!res.ok) throw new Error(json?.error?.message ?? `HTTP ${res.status}`)
  return json.secure_url
}

// ── main ───────────────────────────────────────────────────────
if (!fs.existsSync(MUSIC_DIR)) { console.log('No existe public/music.'); process.exit(0) }

let uploaded = 0, failed = 0
for (const artist of fs.readdirSync(MUSIC_DIR, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)) {
  const dir         = path.join(MUSIC_DIR, artist)
  const catalogFile = path.join(dir, 'catalog.json')
  const catalog     = fs.existsSync(catalogFile) ? JSON.parse(fs.readFileSync(catalogFile, 'utf8')) : {}
  catalog.tracks ??= {}

  const files = fs.readdirSync(dir)
  const audio = files.filter(f => AUDIO_EXT.includes(path.extname(f).toLowerCase()))
  const folder = `laotse/artists/${artist}`

  for (const file of audio) {
    const entry = (catalog.tracks[file] ??= {})
    const base  = path.basename(file, path.extname(file))
    const cover = files.find(f => IMAGE_EXT.includes(path.extname(f).toLowerCase()) &&
                                  path.basename(f, path.extname(f)).toLowerCase() === base.toLowerCase())

    const needsAudio = !entry.url
    const needsCover = cover && !(entry.cover && /^https?:\/\//.test(entry.cover))
    if (!needsAudio && !needsCover) continue

    console.log(`${DRY_RUN ? '·' : '↑'} ${artist}/${file}${needsCover ? `  (+ portada ${cover})` : ''}`)
    if (DRY_RUN) continue

    try {
      if (needsAudio) entry.url   = await upload(path.join(dir, file),  { resourceType: 'video', folder, publicId: slug(base) })
      if (needsCover) entry.cover = await upload(path.join(dir, cover), { resourceType: 'image', folder, publicId: `${slug(base)}-cover` })
      uploaded++
      // guardar tras cada tema: si algo falla a mitad, no se pierde lo ya subido
      fs.writeFileSync(catalogFile, JSON.stringify(catalog, null, 2) + '\n')
    } catch (e) {
      failed++
      console.error(`  ✖ ${file}: ${e.message}`)
    }
  }
}

console.log(DRY_RUN ? '\n(dry-run: no se subió nada)' : `\n✔ ${uploaded} subidos${failed ? `, ✖ ${failed} con error` : ''}. Haz commit de catalog.json.`)
process.exit(failed ? 1 : 0)
