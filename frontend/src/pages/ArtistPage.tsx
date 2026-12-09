import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion'
import {
  Play, Pause, Shuffle, BadgeCheck, Lock, Music2, Disc3, Mic2,
  SlidersHorizontal, Clock3, X, ChevronLeft, ChevronRight, Sparkles,
} from 'lucide-react'
import { NORTHLAND, northlandTracks } from '../data/northland'
import { usePlayerStore, useCurrentTrack } from '../store/playerStore'
import { formatDuration, Track } from '../lib/api'
import clsx from 'clsx'

const GOLD = '#C8960C'

export default function ArtistPage() {
  const tracks   = northlandTracks
  const current  = useCurrentTrack()
  const { isPlaying, playQueue, togglePlay } = usePlayerStore()
  const durations = useTrackDurations(tracks)
  const [following, setFollowing] = useFollow()
  const [lightbox, setLightbox]   = useState<number | null>(null)

  const { scrollY } = useScroll()
  const bannerY     = useTransform(scrollY, [0, 600], [0, 180])
  const bannerScale = useTransform(scrollY, [0, 600], [1.05, 1.15])

  const artistIsPlaying = !!current && current.artist_id === 'northland' && isPlaying
  const hasMusic = tracks.length > 0

  const playAll = () => {
    if (!hasMusic) return
    if (current?.artist_id === 'northland') return togglePlay()
    playQueue(tracks, 0)
  }
  const shuffle = () => {
    if (!hasMusic) return
    const q = [...tracks].sort(() => Math.random() - 0.5)
    playQueue(q, 0)
  }

  return (
    <div className="min-h-screen pb-32">

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section className="relative h-[88vh] min-h-[560px] overflow-hidden">
        {/* fondo: misma foto difuminada para rellenar pantallas anchas */}
        <img src={NORTHLAND.images.banner} alt="" aria-hidden
             className="absolute inset-0 w-full h-full object-cover blur-3xl scale-125 opacity-60" />
        <motion.img
          src={NORTHLAND.images.banner}
          alt={NORTHLAND.name}
          style={{
            y: bannerY, scale: bannerScale,
            maskImage: 'linear-gradient(to right, transparent 0%, #000 35%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 35%)',
          }}
          className="absolute right-0 top-0 h-full w-full md:w-[70%] lg:w-[60%] object-cover object-[30%_20%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-transparent to-transparent" />
        {/* scanlines neón */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.07]"
             style={{ backgroundImage: 'repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 3px)' }} />

        <div className="relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-6 flex flex-col justify-end pb-14">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="flex items-center gap-2 mb-4">
            <BadgeCheck size={22} className="text-sky-400 fill-sky-400/20" />
            <span className="text-sm text-white/80 font-medium">Artista principal · {NORTHLAND.label}</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
            className="font-black uppercase leading-[0.85] tracking-tighter text-white
                       text-[18vw] sm:text-[14vw] lg:text-[11rem]"
            style={{ textShadow: '0 0 60px rgba(120,80,255,0.35), 0 10px 40px rgba(0,0,0,0.8)' }}
          >
            {NORTHLAND.name}
          </motion.h1>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
            className="mt-4 text-white/70 text-base sm:text-lg max-w-xl">
            {NORTHLAND.tagline}
          </motion.p>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}
            className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/60">
            <span><b className="text-white">{NORTHLAND.compositions}</b> composiciones</span>
            <Dot /><span>{NORTHLAND.genre}</span>
            <Dot /><span>{NORTHLAND.role}</span>
            {hasMusic && <><Dot /><span><b className="text-white">{tracks.length}</b> {tracks.length === 1 ? 'tema disponible' : 'temas disponibles'}</span></>}
          </motion.div>
        </div>
      </section>

      {/* ── ACTION BAR ───────────────────────────────────────── */}
      <section className="sticky top-16 z-30 bg-gradient-to-b from-black via-black/95 to-black/0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex items-center gap-5">
          <button
            onClick={playAll}
            disabled={!hasMusic}
            title={hasMusic ? 'Reproducir' : 'Aún no hay temas publicados'}
            className="w-14 h-14 rounded-full flex items-center justify-center transition-all
                       hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100"
            style={{ background: GOLD, boxShadow: '0 8px 30px rgba(200,150,12,0.45)' }}
          >
            {artistIsPlaying
              ? <Pause size={24} className="text-black fill-black" />
              : <Play  size={24} className="text-black fill-black translate-x-0.5" />}
          </button>
          <button onClick={shuffle} disabled={!hasMusic}
            className="p-2 text-white/50 hover:text-white transition-colors disabled:opacity-30" title="Aleatorio">
            <Shuffle size={26} />
          </button>
          <button
            onClick={() => setFollowing(!following)}
            className={clsx('px-5 py-1.5 rounded-full border text-sm font-semibold tracking-wide transition-all',
              following ? 'border-gold text-gold' : 'border-white/30 text-white hover:border-white')}
          >
            {following ? 'Siguiendo' : 'Seguir'}
          </button>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">

        {/* ── TRACKLIST ─────────────────────────────────────── */}
        <section className="mt-4">
          <h2 className="text-2xl font-bold text-white mb-4">{hasMusic ? 'Temas' : 'Música'}</h2>

          {hasMusic ? (
            <div>
              <div className="hidden sm:grid grid-cols-[2.5rem_1fr_12rem_4rem] gap-4 px-4 pb-2 mb-2
                              border-b border-white/10 text-xs uppercase tracking-widest text-white/40">
                <span className="text-right">#</span><span>Título</span><span>Álbum</span>
                <span className="flex justify-end"><Clock3 size={14} /></span>
              </div>
              {tracks.map((t, i) => (
                <TrackRow
                  key={t.id} track={t} index={i}
                  duration={durations[t.id]}
                  active={current?.id === t.id}
                  playing={current?.id === t.id && isPlaying}
                  onPlay={() => current?.id === t.id ? togglePlay() : playQueue(tracks, i)}
                />
              ))}
            </div>
          ) : (
            <ComingSoon />
          )}
        </section>

        {/* ── LA BÓVEDA ─────────────────────────────────────── */}
        <Vault released={tracks.length} total={NORTHLAND.compositions} />
      </div>

      {/* ── MARQUEE ──────────────────────────────────────────── */}
      <div className="mt-24 py-5 border-y border-white/10 overflow-hidden bg-[#06040c]">
        <motion.div
          className="flex whitespace-nowrap gap-10 text-4xl sm:text-6xl font-black uppercase tracking-tighter"
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
        >
          {Array.from({ length: 2 }).flatMap((_, k) =>
            ['Northland', 'Urbano', `${NORTHLAND.compositions} temas en la bóveda`, 'Lao-tse Records', 'Productor · Artista'].map((w, i) => (
              <span key={`${k}-${i}`} className={i % 2 ? 'text-transparent' : 'text-white'}
                    style={i % 2 ? { WebkitTextStroke: '1px rgba(200,150,12,0.8)' } : undefined}>
                {w} <span style={{ color: GOLD }}>✦</span>
              </span>
            )))}
        </motion.div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">

        {/* ── ABOUT ─────────────────────────────────────────── */}
        <section className="mt-24 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.8 }}
            className="relative rounded-3xl overflow-hidden aspect-[2/3] group"
          >
            <img src={NORTHLAND.images.portrait} alt={NORTHLAND.name}
                 className="w-full h-full object-cover transition-transform duration-[1.5s] group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-transparent" />
            <div className="absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/10" />
            <div className="absolute top-6 left-6 right-6">
              <p className="text-xs uppercase tracking-[0.4em] text-white/50">Sobre el artista</p>
              <p className="text-3xl font-black uppercase text-white mt-1">{NORTHLAND.name}</p>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.8, delay: 0.15 }}>
            <p className="font-display text-xs tracking-[0.4em] uppercase mb-3" style={{ color: 'rgba(200,150,12,0.8)' }}>
              Biografía
            </p>
            <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight mb-8">
              Del beat a la voz.<br /><span className="gold-text">Todo es suyo.</span>
            </h2>
            <div className="space-y-5 text-white/60 leading-relaxed text-lg">
              {NORTHLAND.bio.map((p, i) => <p key={i}>{p}</p>)}
            </div>

            <div className="mt-10 grid grid-cols-3 gap-3">
              {NORTHLAND.pillars.map((p, i) => {
                const Icon = [SlidersHorizontal, Disc3, Mic2][i]
                return (
                  <div key={p.k} className="card-studio p-4 sm:p-5">
                    <Icon size={20} style={{ color: GOLD }} />
                    <p className="text-white font-bold mt-3">{p.k}</p>
                    <p className="text-white/40 text-xs mt-1">{p.v}</p>
                  </div>
                )
              })}
            </div>
          </motion.div>
        </section>

        {/* ── GALERÍA ───────────────────────────────────────── */}
        <section className="mt-24">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="font-display text-xs tracking-[0.4em] uppercase mb-2" style={{ color: 'rgba(200,150,12,0.8)' }}>Visuales</p>
              <h2 className="text-3xl sm:text-4xl font-black text-white">Galería</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 auto-rows-[180px] sm:auto-rows-[240px] gap-3">
            {NORTHLAND.images.gallery.map((src, i) => (
              <motion.button
                key={src}
                onClick={() => setLightbox(i)}
                initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.07 }}
                className={clsx('relative overflow-hidden rounded-2xl group',
                  i === 0 && 'col-span-2 row-span-2',
                  i === 2 && 'row-span-2')}
              >
                <img src={src} alt="" loading="lazy"
                     className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-black/30 group-hover:bg-transparent transition-colors" />
                <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10 group-hover:ring-gold/60 transition" />
              </motion.button>
            ))}
          </div>
        </section>
      </div>

      <Lightbox images={NORTHLAND.images.gallery} index={lightbox} onChange={setLightbox} />
    </div>
  )
}

/* ──────────────────────────────────────────────────────────── */

function TrackRow({ track, index, duration, active, playing, onPlay }: {
  track: Track; index: number; duration?: number; active: boolean; playing: boolean; onPlay: () => void
}) {
  return (
    <div
      onClick={onPlay}
      role="button"
      className={clsx(
        'group grid grid-cols-[2.5rem_1fr_4rem] sm:grid-cols-[2.5rem_1fr_12rem_4rem] gap-4 items-center',
        'px-4 py-2 rounded-lg transition-colors cursor-pointer select-none',
        active ? 'bg-white/10' : 'hover:bg-white/5',
      )}
    >
      <button className="flex justify-end text-white/50 tabular-nums" aria-label={playing ? 'Pausar' : 'Reproducir'}>
        <span className={clsx('group-hover:hidden', active && 'hidden')}>{index + 1}</span>
        <span className={clsx('hidden group-hover:block', active && '!block')}>
          {playing
            ? <><span className="group-hover:hidden"><Bars /></span><Pause size={16} className="hidden group-hover:block text-white fill-white" /></>
            : <Play size={16} className="text-white fill-white" />}
        </span>
      </button>

      <div className="flex items-center gap-3 min-w-0">
        <img src={track.cover_url} alt="" className="w-10 h-10 rounded object-cover flex-shrink-0" />
        <div className="min-w-0">
          <p className={clsx('truncate font-medium', active ? 'text-gold' : 'text-white')}>{track.title}</p>
          <p className="text-sm text-white/50 truncate flex items-center gap-1.5">
            {track.explicit && <span className="text-[9px] font-bold bg-white/60 text-black rounded-sm px-1">E</span>}
            {track.artist?.username}
          </p>
        </div>
      </div>

      <p className="hidden sm:block text-sm text-white/50 truncate">{track.album ?? 'Single'}</p>
      <p className="text-sm text-white/50 text-right tabular-nums">
        {duration ? formatDuration(Math.round(duration)) : '—'}
      </p>
    </div>
  )
}

function Vault({ released, total }: { released: number; total: number }) {
  const slots = Math.max(total, released)
  const pct   = slots ? Math.round((released / slots) * 100) : 0
  return (
    <section className="mt-24 relative">
      <div className="absolute -inset-x-10 -top-10 h-72 pointer-events-none opacity-60"
           style={{ background: 'radial-gradient(ellipse at 30% 0%, rgba(124,58,237,0.25), transparent 60%), radial-gradient(ellipse at 80% 30%, rgba(14,165,233,0.18), transparent 60%)' }} />
      <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
        <div>
          <p className="font-display text-xs tracking-[0.4em] uppercase mb-2" style={{ color: 'rgba(200,150,12,0.8)' }}>
            La Bóveda
          </p>
          <h2 className="text-3xl sm:text-5xl font-black text-white">
            {total} temas. <span className="text-white/30">Cero filtrados.</span>
          </h2>
          <p className="text-white/50 mt-3 max-w-lg">
            Cada candado es una composición terminada esperando su fecha. Se abren a medida que salen.
          </p>
        </div>
        <div className="sm:w-64">
          <div className="flex justify-between text-xs text-white/50 mb-2">
            <span>{released} publicados</span><span>{slots - released} inéditos</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <motion.div className="h-full bg-gold-gradient" initial={{ width: 0 }}
              whileInView={{ width: `${Math.max(pct, 2)}%` }} viewport={{ once: true }} transition={{ duration: 1.2 }} />
          </div>
        </div>
      </div>

      <div className="relative grid grid-cols-5 sm:grid-cols-7 gap-2 sm:gap-3">
        {Array.from({ length: slots }).map((_, i) => {
          const open = i < released
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }} transition={{ delay: (i % 7) * 0.04 + Math.floor(i / 7) * 0.05 }}
              className={clsx(
                'aspect-square rounded-xl border flex flex-col items-center justify-center gap-1 relative overflow-hidden',
                open ? 'border-gold/50 bg-gold/10' : 'border-white/10 bg-white/[0.02] hover:border-violet-400/40 transition-colors',
              )}
            >
              {open ? <Sparkles size={18} style={{ color: GOLD }} /> : <Lock size={16} className="text-white/25" />}
              <span className={clsx('text-[10px] sm:text-xs font-mono', open ? 'text-gold' : 'text-white/30')}>
                #{String(i + 1).padStart(2, '0')}
              </span>
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}

function ComingSoon() {
  return (
    <div className="card-studio p-8 sm:p-12 relative overflow-hidden">
      <div className="absolute inset-0 opacity-30 pointer-events-none"
           style={{ background: 'radial-gradient(circle at 85% 50%, rgba(124,58,237,0.4), transparent 50%)' }} />
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-6">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0"
             style={{ background: 'rgba(200,150,12,0.12)' }}>
          <Music2 size={28} style={{ color: GOLD }} />
        </div>
        <div className="flex-1">
          <p className="text-xl font-bold text-white">El debut se está cocinando.</p>
          <p className="text-white/50 mt-1">
            {NORTHLAND.compositions} composiciones listas en la bóveda. Sigue al artista para enterarte primero.
          </p>
        </div>
      </div>
    </div>
  )
}

function Lightbox({ images, index, onChange }: {
  images: readonly string[]; index: number | null; onChange: (i: number | null) => void
}) {
  useEffect(() => {
    if (index === null) return
    const fn = (e: KeyboardEvent) => {
      if (e.key === 'Escape')     onChange(null)
      if (e.key === 'ArrowRight') onChange((index + 1) % images.length)
      if (e.key === 'ArrowLeft')  onChange((index - 1 + images.length) % images.length)
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [index, images.length, onChange])

  return (
    <AnimatePresence>
      {index !== null && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-black/95 backdrop-blur flex items-center justify-center p-4"
          onClick={() => onChange(null)}
        >
          <motion.img key={images[index]} src={images[index]} alt=""
            initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="max-h-[88vh] max-w-full rounded-2xl object-contain" onClick={e => e.stopPropagation()} />
          <button className="absolute top-5 right-5 p-2 text-white/60 hover:text-white" onClick={() => onChange(null)}><X size={28} /></button>
          <button className="absolute left-3 sm:left-8 p-3 rounded-full bg-white/5 hover:bg-white/15 text-white"
            onClick={e => { e.stopPropagation(); onChange((index - 1 + images.length) % images.length) }}><ChevronLeft size={28} /></button>
          <button className="absolute right-3 sm:right-8 p-3 rounded-full bg-white/5 hover:bg-white/15 text-white"
            onClick={e => { e.stopPropagation(); onChange((index + 1) % images.length) }}><ChevronRight size={28} /></button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const Dot = () => <span className="w-1 h-1 rounded-full bg-white/40" />

function Bars() {
  return (
    <span className="flex items-end gap-[2px] h-3.5">
      {[0, 1, 2, 3].map(i => (
        <span key={i} className="waveform-bar !w-[3px]" style={{ height: '100%', animationDelay: `${i * 0.15}s` }} />
      ))}
    </span>
  )
}

/** Lee la duración real de cada archivo (solo metadatos, sin descargar el audio entero). */
function useTrackDurations(tracks: Track[]) {
  const [map, setMap] = useState<Record<string, number>>({})
  const key = useMemo(() => tracks.map(t => t.id).join('|'), [tracks])
  useEffect(() => {
    const audios = tracks.map(t => {
      const a = new Audio()
      a.preload = 'metadata'
      a.onloadedmetadata = () => setMap(m => ({ ...m, [t.id]: a.duration }))
      a.src = t.file_url
      return a
    })
    return () => audios.forEach(a => { a.onloadedmetadata = null; a.removeAttribute('src'); a.load() })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return map
}

function useFollow(): [boolean, (v: boolean) => void] {
  const k = 'ltr_follow_northland'
  const [v, setV] = useState(() => localStorage.getItem(k) === '1')
  return [v, (n: boolean) => { setV(n); localStorage.setItem(k, n ? '1' : '0') }]
}
