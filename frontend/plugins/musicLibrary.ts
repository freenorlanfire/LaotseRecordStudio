/**
 * musicLibrary — plugin de Vite
 *
 * Escanea `public/music/<artista>/` y expone el resultado como el módulo
 * virtual `virtual:music-library`. Así basta con soltar archivos de audio en
 * la carpeta: no hay que tocar código ni base de datos.
 *
 *   public/music/northland/
 *     01 - Nombre del Tema.mp3      → pista #1 "Nombre del Tema"
 *     01 - Nombre del Tema.jpg      → (opcional) portada propia de esa pista
 *     cover.jpg                     → (opcional) portada por defecto de la carpeta
 *     catalog.json                  → (opcional) metadatos extra por archivo
 *
 * En `npm run dev` la página se recarga sola al añadir o quitar archivos.
 * En producción la lista se fija al hacer `npm run build` (Railway/Docker).
 */
import fs   from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

const VIRTUAL_ID   = 'virtual:music-library'
const RESOLVED_ID  = '\0' + VIRTUAL_ID
const AUDIO_EXT    = ['.mp3', '.m4a', '.aac', '.wav', '.ogg', '.oga', '.flac', '.webm', '.opus']
const IMAGE_EXT    = ['.jpg', '.jpeg', '.png', '.webp']

export interface LibraryTrack {
  id:          string
  file:        string
  title:       string
  number:      number | null
  file_url:    string
  cover_url:   string | null
  album?:      string
  feat?:       string
  explicit?:   boolean
  released_at?: string
}

type CatalogEntry = Partial<Pick<LibraryTrack,
  'title' | 'album' | 'feat' | 'explicit' | 'released_at'>> & {
    /** URL remota (Cloudinary). Si existe, se usa en vez del archivo local. */
    url?: string
    cover?: string
    hidden?: boolean
    order?: number
  }

const isRemote = (s: string) => /^https?:\/\//.test(s)

const encodePath = (...parts: string[]) =>
  '/' + parts.map(p => encodeURIComponent(p)).join('/')

function parseName(base: string): { number: number | null; title: string } {
  // "01 - Tema", "01. Tema", "01_Tema", "1 Tema"
  const m = base.match(/^\s*(\d{1,3})\s*[-._)\s]\s*(.+)$/)
  const raw = m ? m[2] : base
  const title = raw.replace(/[_]+/g, ' ').replace(/\s{2,}/g, ' ').trim()
  return { number: m ? parseInt(m[1], 10) : null, title: title || base }
}

function scanArtist(publicDir: string, artist: string): LibraryTrack[] {
  const dir = path.join(publicDir, 'music', artist)
  if (!fs.existsSync(dir)) return []

  const files = fs.readdirSync(dir)
  const lower = new Map(files.map(f => [f.toLowerCase(), f]))

  let catalog: Record<string, CatalogEntry> = {}
  const catalogFile = path.join(dir, 'catalog.json')
  if (fs.existsSync(catalogFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(catalogFile, 'utf8'))
      catalog = parsed?.tracks ?? {}
    } catch (e) {
      console.warn(`[music-library] catalog.json inválido en ${artist}:`, (e as Error).message)
    }
  }

  const findImage = (base: string) => {
    for (const ext of IMAGE_EXT) {
      const hit = lower.get((base + ext).toLowerCase())
      if (hit) return encodePath('music', artist, hit)
    }
    return null
  }
  const folderCover = findImage('cover')

  // Archivos de audio presentes en la carpeta + entradas de catalog.json con URL remota
  // (en producción los audios no están en el repo: solo su URL de Cloudinary).
  const localAudio = files.filter(f => AUDIO_EXT.includes(path.extname(f).toLowerCase()))
  const remoteOnly = Object.keys(catalog).filter(k => catalog[k]?.url && !localAudio.includes(k))

  const tracks = [...localAudio, ...remoteOnly]
    .map((file): LibraryTrack & { order: number; hidden?: boolean } => {
      const base = path.basename(file, path.extname(file))
      const meta = catalog[file] ?? {}
      const { number, title } = parseName(base)
      const cover = meta.cover
        ? (isRemote(meta.cover) || meta.cover.startsWith('/') ? meta.cover : encodePath('music', artist, meta.cover))
        : findImage(base) ?? folderCover
      return {
        id:          `local:${artist}:${file}`,
        file,
        title:       meta.title ?? title,
        number,
        file_url:    meta.url ?? encodePath('music', artist, file),
        cover_url:   cover,
        album:       meta.album,
        feat:        meta.feat,
        explicit:    meta.explicit,
        released_at: meta.released_at,
        order:       meta.order ?? number ?? 9999,
        hidden:      meta.hidden,
      }
    })
    .filter(t => !t.hidden)
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'es'))

  return tracks.map(({ order, hidden, ...t }) => t)
}

export function musicLibrary(): Plugin {
  let publicDir = ''

  return {
    name: 'music-library',

    configResolved(cfg) { publicDir = cfg.publicDir },

    resolveId(id) { return id === VIRTUAL_ID ? RESOLVED_ID : undefined },

    load(id) {
      if (id !== RESOLVED_ID) return
      const root = path.join(publicDir, 'music')
      const artists = fs.existsSync(root)
        ? fs.readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)
        : []
      const library: Record<string, LibraryTrack[]> = {}
      for (const a of artists) library[a] = scanArtist(publicDir, a)
      return `export default ${JSON.stringify(library)}`
    },

    configureServer(server) {
      const musicDir = path.join(publicDir, 'music')
      server.watcher.add(musicDir)
      const refresh = (file: string) => {
        if (!path.resolve(file).startsWith(path.resolve(musicDir))) return
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', refresh)
      server.watcher.on('unlink', refresh)
      server.watcher.on('change', f => { if (f.endsWith('catalog.json')) refresh(f) })
    },
  }
}
