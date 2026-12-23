/**
 * musicLibrary — plugin de Vite
 *
 * Escanea `public/music/<artista>/` y su `catalog.json`, y lo expone como el
 * módulo virtual `virtual:music-library`:
 *
 *   { [artista]: { tracks: LibraryTrack[], videos: LibraryVideo[] } }
 *
 *   01 - Tema.mp3 / 01 - Tema.jpg    → pista (+ portada)
 *   clip.mp4 / clip.jpg              → video (+ póster)
 *   cover.jpg                        → portada por defecto
 *   catalog.json                     → metadatos y URLs de Cloudinary
 *
 * Una entrada de catalog.json con `url` aparece aunque el archivo no esté en
 * disco (así funciona en producción: los audios/videos no van en git).
 * En `npm run dev` la página se recarga sola al añadir o quitar archivos.
 */
import fs   from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

const VIRTUAL_ID  = 'virtual:music-library'
const RESOLVED_ID = '\0' + VIRTUAL_ID
const AUDIO_EXT   = ['.mp3', '.m4a', '.aac', '.wav', '.ogg', '.oga', '.flac', '.opus']
const VIDEO_EXT   = ['.mp4', '.m4v', '.mov', '.webm']
const IMAGE_EXT   = ['.jpg', '.jpeg', '.png', '.webp']

export type TrackKind = 'official' | 'preview'

export interface LibraryTrack {
  id:           string
  file:         string
  kind:         TrackKind
  title:        string
  number:       number | null
  file_url:     string
  cover_url:    string | null
  album?:       string
  feat?:        string
  explicit?:    boolean
  featured?:    boolean
  released_at?: string
}

export interface LibraryVideo {
  id:           string
  file:         string
  title:        string
  subtitle?:    string
  url:          string
  poster_url:   string | null
  featured?:    boolean
  released_at?: string
}

interface BaseEntry { url?: string; cover?: string; title?: string; hidden?: boolean; order?: number; featured?: boolean; released_at?: string }
interface TrackEntry extends BaseEntry { type?: TrackKind; album?: string; feat?: string; explicit?: boolean }
interface VideoEntry extends BaseEntry { subtitle?: string; poster?: string }

const isRemote   = (s: string) => /^https?:\/\//.test(s)
const encodePath = (...parts: string[]) => '/' + parts.map(p => encodeURIComponent(p)).join('/')
const hasExt     = (f: string, exts: string[]) => exts.includes(path.extname(f).toLowerCase())
const baseOf     = (f: string) => path.basename(f, path.extname(f))

function parseName(base: string): { number: number | null; title: string } {
  // "01 - Tema", "01. Tema", "01_Tema", "1 Tema"
  const m = base.match(/^\s*(\d{1,3})\s*[-._)\s]\s*(.+)$/)
  const raw = m ? m[2] : base
  const title = raw.replace(/_+/g, ' ').replace(/\s{2,}/g, ' ').trim()
  return { number: m ? parseInt(m[1], 10) : null, title: title || base }
}

function scanArtist(publicDir: string, artist: string) {
  const dir = path.join(publicDir, 'music', artist)
  if (!fs.existsSync(dir)) return { tracks: [], videos: [] }

  const files = fs.readdirSync(dir)
  const lower = new Map(files.map(f => [f.toLowerCase(), f]))

  let catalog: { tracks?: Record<string, TrackEntry>; videos?: Record<string, VideoEntry> } = {}
  const catalogFile = path.join(dir, 'catalog.json')
  if (fs.existsSync(catalogFile)) {
    try { catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8')) ?? {} }
    catch (e) { console.warn(`[music-library] catalog.json inválido en ${artist}:`, (e as Error).message) }
  }
  const trackMeta = catalog.tracks ?? {}
  const videoMeta = catalog.videos ?? {}

  const localImage = (base: string) => {
    for (const ext of IMAGE_EXT) {
      const hit = lower.get((base + ext).toLowerCase())
      if (hit) return encodePath('music', artist, hit)
    }
    return null
  }
  const resolveImage = (value: string | undefined, base: string) =>
    value ? (isRemote(value) || value.startsWith('/') ? value : encodePath('music', artist, value)) : localImage(base)
  const folderCover = localImage('cover')

  // Archivos en disco + entradas del catálogo que solo tienen URL remota
  const collect = (exts: string[], meta: Record<string, BaseEntry>) => {
    const local = files.filter(f => hasExt(f, exts))
    return [...local, ...Object.keys(meta).filter(k => meta[k]?.url && !local.includes(k))]
      .filter(f => !meta[f]?.hidden)
  }

  const tracks: LibraryTrack[] = collect(AUDIO_EXT, trackMeta)
    .map(file => {
      const m = trackMeta[file] ?? {}
      const { number, title } = parseName(baseOf(file))
      const kind: TrackKind = m.type ?? (/preview|adelanto|demo|snippet/i.test(file) ? 'preview' : 'official')
      return {
        track: {
          id:          `local:${artist}:${file}`,
          file, kind,
          title:       m.title ?? title,
          number,
          file_url:    m.url ?? encodePath('music', artist, file),
          cover_url:   resolveImage(m.cover, baseOf(file)) ?? folderCover,
          album:       m.album,
          feat:        m.feat,
          explicit:    m.explicit,
          featured:    m.featured,
          released_at: m.released_at,
        },
        order: m.order ?? number ?? 9999,
      }
    })
    .sort((a, b) => a.order - b.order || a.track.title.localeCompare(b.track.title, 'es'))
    .map(x => x.track)

  // Videos: el destacado primero, luego del más reciente al más antiguo
  const videos: LibraryVideo[] = collect(VIDEO_EXT, videoMeta)
    .map(file => {
      const m = videoMeta[file] ?? {}
      return {
        id:          `video:${artist}:${file}`,
        file,
        title:       m.title ?? parseName(baseOf(file)).title,
        subtitle:    m.subtitle,
        url:         m.url ?? encodePath('music', artist, file),
        poster_url:  resolveImage(m.poster ?? m.cover, baseOf(file)),
        featured:    m.featured,
        released_at: m.released_at,
      }
    })
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured) ||
                    (b.released_at ?? '').localeCompare(a.released_at ?? ''))

  return { tracks, videos }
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
      const library: Record<string, ReturnType<typeof scanArtist>> = {}
      for (const a of artists) library[a] = scanArtist(publicDir, a)
      return `export default ${JSON.stringify(library)}`
    },

    configureServer(server) {
      const musicDir = path.resolve(publicDir, 'music')
      server.watcher.add(musicDir)
      const refresh = (file: string) => {
        if (!path.resolve(file).startsWith(musicDir)) return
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
