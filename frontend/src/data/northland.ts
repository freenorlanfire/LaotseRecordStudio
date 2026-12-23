import library from 'virtual:music-library'
import type { LibraryTrack } from 'virtual:music-library'
import type { Track } from '../lib/api'

/**
 * Perfil del artista principal del sello.
 * Textos y enlaces se editan aquí. Canciones, previews y videos se leen solos
 * de `frontend/public/music/northland/` + `catalog.json` (ver LEEME.md).
 */
export const NORTHLAND = {
  slug:          'northland',
  name:          'Northland',
  role:          'Artista · Productor · Fundador',
  genre:         'Urbano',
  label:         'Lao-tse Records',
  compositions:  35, // composiciones escritas (publicadas + inéditas)

  tagline: 'El que hace los beats es el mismo que los canta.',

  bio: [
    'Northland es el artista principal de Lao-tse Records y el productor detrás de cada sonido del sello. Compone, produce y canta: del primer acorde al último master, todo sale de sus manos.',
    'Con 35 composiciones escritas, abre la bóveda con "No Safe", su primer single oficial: calles de neón, cadenas heladas y una frialdad que no pide permiso.',
    'Esto es solo el principio. Lo que viene ya está grabado.',
  ],

  pillars: [
    { k: 'Compone',    v: 'Letras y melodías propias' },
    { k: 'Produce',    v: 'Beats hechos en casa' },
    { k: 'Interpreta', v: 'Voz principal del sello' },
  ],

  /**
   * Enlaces oficiales. Deja '' lo que aún no exista:
   * plataformas vacías se muestran como "Próximamente", redes vacías se ocultan.
   */
  links: {
    spotify:    '',
    appleMusic: '',
    youtube:    '',
    instagram:  '',
    tiktok:     '',
  },

  images: {
    banner:   '/img/northland/northland-06.jpg',
    portrait: '/img/northland/northland-03.jpg',
    avatar:   '/img/northland/northland-04.jpg',
    cover:    '/img/northland/no-safe-cover.jpg',
    gallery: [
      '/img/northland/no-safe-cover.jpg',
      '/img/northland/northland-05.jpg',
      '/img/northland/northland-03.jpg',
      '/img/northland/northland-06.jpg',
      '/img/northland/northland-02.jpg',
      '/img/northland/northland-04.jpg',
      '/img/northland/northland-01.jpg',
    ],
  },
} as const

const ARTIST_USER = {
  id:         'northland',
  username:   NORTHLAND.name,
  email:      '',
  role:       'artist' as const,
  avatar_url: NORTHLAND.images.avatar,
  created_at: '',
}

const lib = library[NORTHLAND.slug] ?? { tracks: [], videos: [] }

const toTrack = (t: LibraryTrack, i: number): Track => ({
  id:          t.id,
  title:       t.feat ? `${t.title} (feat. ${t.feat})` : t.title,
  artist_id:   ARTIST_USER.id,
  artist:      ARTIST_USER,
  album:       t.album,
  genre:       NORTHLAND.genre,
  file_url:    t.file_url,
  cover_url:   t.cover_url ?? NORTHLAND.images.gallery[i % NORTHLAND.images.gallery.length],
  play_count:  0,
  released_at: t.released_at,
  created_at:  '',
  explicit:    t.explicit,
  kind:        t.kind,
})

/** Canciones oficiales (las que abren candados de la bóveda). */
export const officialTracks: Track[] = lib.tracks.filter(t => t.kind === 'official').map(toTrack)
/** Adelantos / previews exclusivos de la web. */
export const previewTracks:  Track[] = lib.tracks.filter(t => t.kind === 'preview').map(toTrack)
/** Todo junto: oficiales primero. */
export const northlandTracks: Track[] = [...officialTracks, ...previewTracks]

/** Lanzamiento destacado: el marcado `featured` o el oficial más reciente. */
export const featuredRelease: Track | null = (() => {
  const featured = lib.tracks.find(t => t.kind === 'official' && t.featured)
  if (featured) return officialTracks.find(t => t.id === featured.id) ?? null
  return [...officialTracks].sort((a, b) => (b.released_at ?? '').localeCompare(a.released_at ?? ''))[0] ?? null
})()

/** Videos: el primero es el destacado o el último subido. */
export const northlandVideos = lib.videos
export const latestVideo     = lib.videos[0] ?? null

export const isLocalTrack = (id: string) => id.startsWith('local:')

/** Comparte la página (menú nativo en móvil, copia el enlace en escritorio). */
export async function shareLink(title: string, text: string, url = window.location.href): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share) { await navigator.share({ title, text, url }); return 'shared' }
    await navigator.clipboard.writeText(url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
