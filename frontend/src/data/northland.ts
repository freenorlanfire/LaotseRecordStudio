import library from 'virtual:music-library'
import type { Track } from '../lib/api'

/**
 * Perfil del artista principal del sello.
 * Edita los textos aquí; las canciones se leen solas de
 * `frontend/public/music/northland/`.
 */
export const NORTHLAND = {
  slug:          'northland',
  name:          'Northland',
  role:          'Artista · Productor · Fundador',
  genre:         'Urbano',
  label:         'Lao-tse Records',
  compositions:  35, // composiciones escritas (lanzadas + inéditas)

  tagline: 'El que hace los beats es el mismo que los canta.',

  bio: [
    'Northland es el artista principal de Lao-tse Records y el productor detrás de cada sonido del sello. Compone, produce y canta: del primer acorde al último master, todo sale de sus manos.',
    'Con 35 composiciones escritas y guardadas en la bóveda, prepara su debut en la escena urbana. Calles de neón, cadenas heladas y una frialdad que no pide permiso: esa es la estética de un proyecto que se ha cocinado en silencio.',
    'Nada ha salido todavía. Cuando salga, va a salir todo.',
  ],

  pillars: [
    { k: 'Compone',  v: 'Letras y melodías propias' },
    { k: 'Produce',  v: 'Beats hechos en casa' },
    { k: 'Interpreta', v: 'Voz principal del sello' },
  ],

  images: {
    banner:   '/img/northland/northland-06.jpg', // panorámica
    portrait: '/img/northland/northland-03.jpg', // vertical
    avatar:   '/img/northland/northland-04.jpg',
    gallery: [
      '/img/northland/northland-06.jpg',
      '/img/northland/northland-05.jpg',
      '/img/northland/northland-03.jpg',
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

/** Pistas oficiales encontradas en public/music/northland, en formato Track del reproductor. */
export const northlandTracks: Track[] = (library[NORTHLAND.slug] ?? []).map((t, i) => ({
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
}))

export const isLocalTrack = (id: string) => id.startsWith('local:')
