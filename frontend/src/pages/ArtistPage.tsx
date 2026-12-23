import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion'
import {
  Play, Pause, Shuffle, BadgeCheck, Lock, Music2, Disc3, Mic2, SlidersHorizontal,
  Clock3, X, ChevronLeft, ChevronRight, Sparkles, Share2, Film, Flame, Radio,
  Youtube, Instagram, ArrowRight, Check, Headphones, Calendar,
} from 'lucide-react'
import clsx from 'clsx'
import {
  NORTHLAND, officialTracks, previewTracks, featuredRelease, latestVideo, northlandVideos, shareLink,
} from '../data/northland'
import { usePlayerStore, useCurrentTrack } from '../store/playerStore'
import { formatDuration, Track } from '../lib/api'
import { Bars } from '../components/Layout/GlobalPlayer'

const GOLD = '#C8960C'
const eyebrow = 'font-display text-xs tracking-[0.4em] uppercase'

export default function ArtistPage() {
  const current   = useCurrentTrack()
  const { isPlaying, playQueue, togglePlay } = usePlayerStore()
  const durations = useTrackDurations([...officialTracks, ...previewTracks])
  const [following, setFollowing] = useFollow()
  const [lightbox, setLightbox]   = useState<number | null>(null)
  const { toast, share }          = useShare()

  useEffect(() => {
    const prev = document.title
    document.title = featuredRelease
      ? `${NORTHLAND.name} — ${featuredRelease.title} | ${NORTHLAND.label}`
      : `${NORTHLAND.name} | ${NORTHLAND.label}`
    // enlaces tipo /northland#videoclip: el router no hace scroll solo
    if (location.hash) setTimeout(() => document.querySelector(location.hash)?.scrollIntoView({ behavior: 'smooth' }), 300)
    return () => { document.title = prev }
  }, [])

  const { scrollY } = useScroll()
  const bannerY     = useTransform(scrollY, [0, 600], [0, 180])
  const bannerScale = useTransform(scrollY, [0, 600], [1.05, 1.15])

  const hasMusic        = officialTracks.length + previewTracks.length > 0
  const mainQueue       = officialTracks.length ? officialTracks : previewTracks
  const artistIsPlaying = current?.artist_id === 'northland' && isPlaying

  const playAll = () => {
    if (!hasMusic) return
    if (current?.artist_id === 'northland') return togglePlay()
    playQueue(mainQueue, 0)
  }
  const shuffleAll = () => {
    const all = [...officialTracks, ...previewTracks]
    if (!all.length) return
    playQueue([...all].sort(() => Math.random() - 0.5), 0)
  }
  const playRelease = () => {
    if (!featuredRelease) return
    if (current?.id === featuredRelease.id) return togglePlay()
    playQueue(officialTracks, Math.max(0, officialTracks.findIndex(t => t.id === featuredRelease.id)))
  }
  const sharePage = () => share(
    `${NORTHLAND.name}${featuredRelease ? ` — ${featuredRelease.title}` : ''}`,
    featuredRelease ? `Escucha "${featuredRelease.title}" de ${NORTHLAND.name} en ${NORTHLAND.label}` : `${NORTHLAND.name} en ${NORTHLAND.label}`,
  )

  return (
    <div className="min-h-screen pb-32 overflow-x-hidden">

      {/* ═══ HERO ═══════════════════════════════════════════════ */}
      <section className="relative h-[92vh] min-h-[600px] overflow-hidden">
        <img src={NORTHLAND.images.banner} alt="" aria-hidden
             className="absolute inset-0 w-full h-full object-cover blur-3xl scale-125 opacity-60" />
        <motion.img
          src={NORTHLAND.images.banner} alt={NORTHLAND.name}
          style={{
            y: bannerY, scale: bannerScale,
            maskImage: 'linear-gradient(to right, transparent 0%, #000 35%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 35%)',
          }}
          className="absolute right-0 top-0 h-full w-full md:w-[70%] lg:w-[60%] object-cover object-[30%_20%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-transparent to-transparent" />
        <div className="absolute inset-0 pointer-events-none opacity-[0.07]"
             style={{ backgroundImage: 'repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 3px)' }} />

        <div className="relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-6 flex flex-col justify-end pb-14">
          {featuredRelease && (
            <motion.button
              onClick={playRelease}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="self-start mb-6 flex items-center gap-3 pl-1.5 pr-4 py-1.5 rounded-full
                         bg-white/10 backdrop-blur-md border border-white/15 hover:bg-white/15 transition group"
            >
              <img src={featuredRelease.cover_url} alt="" className="w-9 h-9 rounded-full object-cover" />
              <span className="text-left leading-tight">
                <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.25em] font-bold" style={{ color: GOLD }}>
                  <Flame size={12} /> Nuevo single
                </span>
                <span className="text-sm text-white font-semibold">{featuredRelease.title} · ya disponible</span>
              </span>
              <Play size={16} className="text-white fill-white ml-1 group-hover:scale-110 transition" />
            </motion.button>
          )}

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="flex items-center gap-2 mb-3">
            <BadgeCheck size={22} className="text-sky-400 fill-sky-400/20" />
            <span className="text-sm text-white/80 font-medium">Artista principal · {NORTHLAND.label}</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
            className="font-black uppercase leading-[0.85] tracking-tighter text-white text-[15vw] sm:text-[13vw] lg:text-[11rem]"
            style={{ textShadow: '0 0 60px rgba(120,80,255,0.35), 0 10px 40px rgba(0,0,0,0.8)' }}
          >
            {NORTHLAND.name}
          </motion.h1>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
            className="mt-4 text-white/70 text-base sm:text-lg max-w-xl">
            {NORTHLAND.tagline}
          </motion.p>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.85 }}
            className="mt-6 flex flex-wrap gap-3">
            {featuredRelease && (
              <button onClick={playRelease} className="btn-gold px-7 py-3">
                {current?.id === featuredRelease.id && isPlaying
                  ? <><Pause size={18} className="fill-black" /> Pausar</>
                  : <><Play size={18} className="fill-black" /> Escuchar {featuredRelease.title}</>}
              </button>
            )}
            {latestVideo && (
              <a href="#videoclip" className="inline-flex items-center gap-2 px-7 py-3 rounded-full font-semibold text-white
                                              bg-white/10 border border-white/20 backdrop-blur hover:bg-white/20 transition">
                <Film size={18} /> Ver videoclip
              </a>
            )}
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}
            className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/60">
            <span><b className="text-white">{NORTHLAND.compositions}</b> composiciones</span>
            <Dot /><span>{NORTHLAND.genre}</span>
            <Dot /><span>{NORTHLAND.role}</span>
            {officialTracks.length > 0 && <><Dot /><span><b className="text-white">{officialTracks.length}</b> {officialTracks.length === 1 ? 'lanzamiento' : 'lanzamientos'}</span></>}
          </motion.div>
        </div>
      </section>

      {/* ═══ BARRA DE ACCIONES ══════════════════════════════════ */}
      <section className="sticky top-16 z-30 bg-gradient-to-b from-black via-black/95 to-black/0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex items-center gap-4 sm:gap-5">
          <button
            onClick={playAll} disabled={!hasMusic}
            title={hasMusic ? 'Reproducir' : 'Aún no hay temas publicados'}
            className="w-14 h-14 rounded-full flex items-center justify-center transition-all hover:scale-105 active:scale-95 disabled:opacity-40"
            style={{ background: GOLD, boxShadow: '0 8px 30px rgba(200,150,12,0.45)' }}
          >
            {artistIsPlaying
              ? <Pause size={24} className="text-black fill-black" />
              : <Play  size={24} className="text-black fill-black translate-x-0.5" />}
          </button>
          <button onClick={shuffleAll} disabled={!hasMusic} title="Aleatorio"
            className="p-2 text-white/50 hover:text-white transition-colors disabled:opacity-30">
            <Shuffle size={26} />
          </button>
          <button
            onClick={() => setFollowing(!following)}
            className={clsx('px-5 py-1.5 rounded-full border text-sm font-semibold tracking-wide transition-all',
              following ? 'border-gold text-gold' : 'border-white/30 text-white hover:border-white')}
          >
            {following ? 'Siguiendo' : 'Seguir'}
          </button>
          <button onClick={sharePage} title="Compartir" className="p-2 text-white/50 hover:text-white transition-colors">
            <Share2 size={22} />
          </button>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">

        {/* ═══ VIDEOCLIP ═════════════════════════════════════════ */}
        {latestVideo && (
          <section id="videoclip" className="mt-8 scroll-mt-36">
            <SectionHead eyebrow="Estreno" title={`${latestVideo.title} — Videoclip oficial`}
              right={<ShareBtn onClick={() => share(`${latestVideo.title} — ${NORTHLAND.name}`, `Mira el videoclip de "${latestVideo.title}" de ${NORTHLAND.name}`, `${location.origin}/northland#videoclip`)} />} />
            <VideoPlayer src={latestVideo.url} poster={latestVideo.poster_url ?? NORTHLAND.images.cover}
                         title={latestVideo.title} subtitle={latestVideo.subtitle} date={latestVideo.released_at} />
            {northlandVideos.length > 1 && (
              <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
                {northlandVideos.slice(1).map(v => (
                  <a key={v.id} href={v.url} target="_blank" rel="noopener noreferrer"
                     className="group relative aspect-video rounded-xl overflow-hidden bg-white/5">
                    {v.poster_url && <img src={v.poster_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" />
                    <p className="absolute bottom-2 left-3 right-3 text-sm font-semibold text-white truncate">{v.title}</p>
                  </a>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ═══ LANZAMIENTO DESTACADO ═════════════════════════════ */}
        {featuredRelease && (
          <ReleaseSpotlight
            track={featuredRelease}
            duration={durations[featuredRelease.id]}
            playing={current?.id === featuredRelease.id && isPlaying}
            onPlay={playRelease}
            onShare={sharePage}
          />
        )}

        {/* ═══ CANCIONES OFICIALES ═══════════════════════════════ */}
        <section className="mt-24">
          <SectionHead eyebrow="Discografía" title="Canciones oficiales"
            sub={officialTracks.length ? 'Versiones finales, masterizadas y listas para sonar.' : undefined} />
          {officialTracks.length
            ? <TrackList tracks={officialTracks} durations={durations} />
            : <ComingSoon />}
        </section>

        {/* ═══ PREVIEWS ══════════════════════════════════════════ */}
        {previewTracks.length > 0 && (
          <section className="mt-20">
            <SectionHead eyebrow="Solo en esta web" title="Previews exclusivos"
              sub="Adelantos y versiones de trabajo que no vas a encontrar en ninguna plataforma." />
            <TrackList tracks={previewTracks} durations={durations} badge="Preview" />
          </section>
        )}

        {/* ═══ BÓVEDA ════════════════════════════════════════════ */}
        <Vault released={officialTracks.length} total={NORTHLAND.compositions} />
      </div>

      {/* ═══ MARQUEE ════════════════════════════════════════════ */}
      <div className="mt-24 py-5 border-y border-white/10 overflow-hidden bg-[#06040c]">
        <motion.div
          className="flex whitespace-nowrap gap-10 text-4xl sm:text-6xl font-black uppercase tracking-tighter"
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
        >
          {Array.from({ length: 2 }).flatMap((_, k) =>
            [NORTHLAND.name, featuredRelease ? `${featuredRelease.title} — ya disponible` : NORTHLAND.genre, `${NORTHLAND.compositions} temas en la bóveda`, NORTHLAND.label, 'Productor · Artista'].map((w, i) => (
              <span key={`${k}-${i}`} className={i % 2 ? 'text-transparent' : 'text-white'}
                    style={i % 2 ? { WebkitTextStroke: '1px rgba(200,150,12,0.8)' } : undefined}>
                {w} <span style={{ color: GOLD }}>✦</span>
              </span>
            )))}
        </motion.div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">

        {/* ═══ BIOGRAFÍA + FICHA ═════════════════════════════════ */}
        <section className="mt-24 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.8 }}
            className="relative rounded-3xl overflow-hidden aspect-[8/9] group"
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
            <p className={eyebrow + ' mb-3'} style={{ color: 'rgba(200,150,12,0.8)' }}>Biografía</p>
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

        <PressKit />

        {/* ═══ GALERÍA ═══════════════════════════════════════════ */}
        <section className="mt-24">
          <SectionHead eyebrow="Visuales" title="Galería" />
          <div className="grid grid-cols-2 md:grid-cols-4 auto-rows-[170px] sm:auto-rows-[230px] gap-3">
            {NORTHLAND.images.gallery.map((src, i) => (
              <motion.button
                key={src}
                onClick={() => setLightbox(i)}
                initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.06 }}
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

        {/* ═══ CTA FINAL ═════════════════════════════════════════ */}
        <FinalCta following={following} onFollow={() => setFollowing(true)} onShare={sharePage} />
      </div>

      <Lightbox images={NORTHLAND.images.gallery} index={lightbox} onChange={setLightbox} />

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-28 left-1/2 -translate-x-1/2 z-[70] px-5 py-3 rounded-full bg-white text-black text-sm font-semibold
                       flex items-center gap-2 shadow-2xl">
            <Check size={16} /> {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════ */

function SectionHead({ eyebrow: eb, title, sub, right }: { eyebrow: string; title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-6">
      <div>
        <p className={eyebrow + ' mb-2'} style={{ color: 'rgba(200,150,12,0.8)' }}>{eb}</p>
        <h2 className="text-3xl sm:text-4xl font-black text-white">{title}</h2>
        {sub && <p className="text-white/45 mt-2 max-w-xl">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

function ShareBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/20 text-sm text-white/80
                 hover:border-white hover:text-white transition">
      <Share2 size={15} /> Compartir
    </button>
  )
}

/* ── Videoclip ─────────────────────────────────────────────────── */

function VideoPlayer({ src, poster, title, subtitle, date }: {
  src: string; poster: string; title: string; subtitle?: string; date?: string
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)
  const audioPlaying = usePlayerStore(s => s.isPlaying)

  // si arranca la música, se pausa el video (y viceversa, en onPlay)
  useEffect(() => { if (audioPlaying && ref.current && !ref.current.paused) ref.current.pause() }, [audioPlaying])

  const start = () => {
    setStarted(true)
    requestAnimationFrame(() => ref.current?.play().catch(() => {}))
  }

  return (
    <div className="relative rounded-3xl overflow-hidden bg-black aspect-video ring-1 ring-white/10 shadow-[0_30px_120px_rgba(124,58,237,0.25)]">
      <video
        ref={ref}
        src={src}
        controls={started}
        playsInline
        preload="metadata"
        onPlay={() => usePlayerStore.getState().pause()}
        className="absolute inset-0 w-full h-full object-contain bg-black"
      />
      <AnimatePresence>
        {!started && (
          <motion.button
            onClick={start}
            initial={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 group text-left"
            aria-label={`Reproducir videoclip ${title}`}
          >
            <img src={poster} alt="" className="absolute inset-0 w-full h-full object-cover blur-2xl scale-125 opacity-60" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-black/30" />
            <img src={poster} alt={title}
                 className="absolute right-[6%] top-1/2 -translate-y-1/2 h-[82%] aspect-square object-cover rounded-2xl shadow-2xl
                            ring-1 ring-white/20 hidden sm:block group-hover:scale-[1.02] transition-transform duration-500" />
            <div className="absolute inset-0 flex items-center justify-center sm:justify-start sm:pl-[7%]">
              <div className="flex flex-col items-center sm:items-start gap-4">
                <span className="relative flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full"
                      style={{ background: GOLD }}>
                  <span className="absolute inset-0 rounded-full animate-ping opacity-30" style={{ background: GOLD }} />
                  <Play size={34} className="relative text-black fill-black translate-x-1" />
                </span>
                <div className="text-center sm:text-left">
                  <p className="text-[11px] uppercase tracking-[0.35em] text-white/60 flex items-center gap-2 justify-center sm:justify-start">
                    <Film size={12} /> {subtitle ?? 'Videoclip'}
                  </p>
                  <p className="text-4xl sm:text-6xl font-black uppercase tracking-tight text-white mt-1">{title}</p>
                  <p className="text-white/60 mt-1">{NORTHLAND.name}{date ? ` · ${formatDate(date)}` : ''}</p>
                </div>
              </div>
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ── Lanzamiento destacado con vinilo ──────────────────────────── */

function ReleaseSpotlight({ track, duration, playing, onPlay, onShare }: {
  track: Track; duration?: number; playing: boolean; onPlay: () => void; onShare: () => void
}) {
  const platforms = [
    { key: 'spotify',    label: 'Spotify',     url: NORTHLAND.links.spotify,    Icon: Headphones },
    { key: 'appleMusic', label: 'Apple Music', url: NORTHLAND.links.appleMusic, Icon: Music2 },
    { key: 'youtube',    label: 'YouTube',     url: NORTHLAND.links.youtube,    Icon: Youtube },
  ]
  return (
    <section className="mt-24 relative">
      <div className="absolute -inset-x-20 -inset-y-10 pointer-events-none opacity-70"
           style={{ background: 'radial-gradient(ellipse at 25% 50%, rgba(124,58,237,0.22), transparent 55%), radial-gradient(ellipse at 75% 40%, rgba(234,88,12,0.15), transparent 55%)' }} />
      <div className="relative grid md:grid-cols-2 gap-10 lg:gap-16 items-center">
        {/* portada + vinilo */}
        <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }}
          className="relative mx-auto w-full max-w-[460px] aspect-square">
          <motion.div
            className="absolute inset-[4%] rounded-full shadow-2xl"
            style={{ background: 'repeating-radial-gradient(circle, #111 0 2px, #1a1a1a 2px 4px)' }}
            animate={{ x: playing ? '34%' : '18%', rotate: playing ? 360 : 0 }}
            transition={{ x: { duration: 0.8, ease: 'easeOut' }, rotate: playing ? { duration: 4, repeat: Infinity, ease: 'linear' } : { duration: 0.6 } }}
          >
            <img src={track.cover_url} alt="" className="absolute inset-[33%] rounded-full object-cover w-[34%] h-[34%]" />
            <span className="absolute inset-[48.5%] rounded-full bg-black" />
          </motion.div>
          <button onClick={onPlay} className="absolute inset-0 rounded-2xl overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.8)] ring-1 ring-white/15 group">
            <img src={track.cover_url} alt={track.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
            <span className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition flex items-center justify-center">
              <span className="w-16 h-16 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 transition"
                    style={{ background: GOLD }}>
                {playing ? <Pause size={26} className="text-black fill-black" /> : <Play size={26} className="text-black fill-black translate-x-0.5" />}
              </span>
            </span>
          </button>
        </motion.div>

        {/* info */}
        <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.3 }}
          transition={{ delay: 0.1 }}>
          <p className={eyebrow + ' mb-3 flex items-center gap-2'} style={{ color: GOLD }}><Flame size={14} /> Último lanzamiento</p>
          <h2 className="text-6xl sm:text-7xl lg:text-8xl font-black uppercase tracking-tighter text-white leading-[0.85]">{track.title}</h2>
          <p className="mt-4 text-white/60 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-white font-semibold">{NORTHLAND.name}</span>
            <Dot /><span>{track.album ?? 'Single'}</span>
            {track.released_at && <><Dot /><span className="flex items-center gap-1"><Calendar size={13} />{formatDate(track.released_at)}</span></>}
            {duration ? <><Dot /><span>{formatDuration(Math.round(duration))}</span></> : null}
            {track.explicit && <span className="text-[10px] font-bold bg-white/70 text-black rounded-sm px-1.5">E</span>}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <button onClick={onPlay} className="btn-gold px-8 py-3.5">
              {playing ? <><Pause size={18} className="fill-black" /> Pausar</> : <><Play size={18} className="fill-black" /> Escuchar ahora</>}
            </button>
            <ShareBtn onClick={onShare} />
          </div>

          <p className="mt-10 text-xs uppercase tracking-[0.3em] text-white/40 mb-3">Escúchalo en</p>
          <div className="flex flex-wrap gap-2">
            {platforms.map(({ key, label, url, Icon }) => url ? (
              <a key={key} href={url} target="_blank" rel="noopener noreferrer"
                 className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white hover:border-gold/60 hover:bg-white/10 transition">
                <Icon size={16} /> {label}
              </a>
            ) : (
              <span key={key} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-dashed border-white/10 text-white/40">
                <Icon size={16} /> {label} <span className="text-[10px] uppercase tracking-wider" style={{ color: GOLD }}>Próximamente</span>
              </span>
            ))}
            <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-white"
                  style={{ borderColor: 'rgba(200,150,12,0.5)', background: 'rgba(200,150,12,0.08)' }}>
              <Radio size={16} style={{ color: GOLD }} /> Aquí, en exclusiva
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

/* ── Listas de temas ───────────────────────────────────────────── */

function TrackList({ tracks, durations, badge }: { tracks: Track[]; durations: Record<string, number>; badge?: string }) {
  const current = useCurrentTrack()
  const { isPlaying, playQueue, togglePlay } = usePlayerStore()
  return (
    <div>
      <div className="hidden sm:grid grid-cols-[2.5rem_1fr_12rem_4rem] gap-4 px-4 pb-2 mb-2 border-b border-white/10 text-xs uppercase tracking-widest text-white/40">
        <span className="text-right">#</span><span>Título</span><span>Álbum</span>
        <span className="flex justify-end"><Clock3 size={14} /></span>
      </div>
      {tracks.map((t, i) => {
        const active = current?.id === t.id
        return (
          <TrackRow key={t.id} track={t} index={i} badge={badge}
            duration={durations[t.id]} active={active} playing={active && isPlaying}
            onPlay={() => (active ? togglePlay() : playQueue(tracks, i))} />
        )
      })}
    </div>
  )
}

function TrackRow({ track, index, duration, active, playing, onPlay, badge }: {
  track: Track; index: number; duration?: number; active: boolean; playing: boolean; onPlay: () => void; badge?: string
}) {
  return (
    <div
      onClick={onPlay} role="button"
      className={clsx(
        'group grid grid-cols-[2.5rem_1fr_4rem] sm:grid-cols-[2.5rem_1fr_12rem_4rem] gap-4 items-center',
        'px-4 py-2 rounded-lg transition-colors cursor-pointer select-none',
        active ? 'bg-white/10' : 'hover:bg-white/5',
      )}
    >
      <span className="flex justify-end text-white/50 tabular-nums" aria-label={playing ? 'Pausar' : 'Reproducir'}>
        <span className={clsx('group-hover:hidden', active && 'hidden')}>{index + 1}</span>
        <span className={clsx('hidden group-hover:block', active && '!block')}>
          {playing
            ? <><span className="group-hover:hidden"><Bars active /></span><Pause size={16} className="hidden group-hover:block text-white fill-white" /></>
            : <Play size={16} className="text-white fill-white" />}
        </span>
      </span>

      <div className="flex items-center gap-3 min-w-0">
        <img src={track.cover_url} alt="" className="w-11 h-11 rounded object-cover flex-shrink-0" />
        <div className="min-w-0">
          <p className={clsx('truncate font-medium flex items-center gap-2', active ? 'text-gold' : 'text-white')}>
            <span className="truncate">{track.title}</span>
            {badge && <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full flex-shrink-0"
                             style={{ color: GOLD, background: 'rgba(200,150,12,0.15)' }}>{badge}</span>}
          </p>
          <p className="text-sm text-white/50 truncate flex items-center gap-1.5">
            {track.explicit && <span className="text-[9px] font-bold bg-white/60 text-black rounded-sm px-1">E</span>}
            {track.artist?.username}
          </p>
        </div>
      </div>

      <p className="hidden sm:block text-sm text-white/50 truncate">{track.album ?? 'Single'}</p>
      <p className="text-sm text-white/50 text-right tabular-nums">{duration ? formatDuration(Math.round(duration)) : '—'}</p>
    </div>
  )
}

/* ── Bóveda ────────────────────────────────────────────────────── */

function Vault({ released, total }: { released: number; total: number }) {
  const slots = Math.max(total, released)
  const pct   = slots ? Math.round((released / slots) * 100) : 0
  return (
    <section className="mt-24 relative">
      <div className="absolute -inset-x-10 -top-10 h-72 pointer-events-none opacity-60"
           style={{ background: 'radial-gradient(ellipse at 30% 0%, rgba(124,58,237,0.25), transparent 60%), radial-gradient(ellipse at 80% 30%, rgba(14,165,233,0.18), transparent 60%)' }} />
      <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
        <div>
          <p className={eyebrow + ' mb-2'} style={{ color: 'rgba(200,150,12,0.8)' }}>La Bóveda</p>
          <h2 className="text-3xl sm:text-5xl font-black text-white">
            {total} temas. <span className="text-white/30">{released ? `${released} fuera.` : 'Cero filtrados.'}</span>
          </h2>
          <p className="text-white/50 mt-3 max-w-lg">
            Cada candado es una composición terminada esperando su fecha. Se abren con cada lanzamiento oficial.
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
          const t = open ? officialTracks[i] : undefined
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }} transition={{ delay: (i % 7) * 0.04 + Math.floor(i / 7) * 0.05 }}
              title={t ? t.title : 'Inédito'}
              className={clsx(
                'aspect-square rounded-xl border flex flex-col items-center justify-center gap-1 relative overflow-hidden',
                open ? 'border-gold/60' : 'border-white/10 bg-white/[0.02] hover:border-violet-400/40 transition-colors',
              )}
            >
              {t?.cover_url && <img src={t.cover_url} alt="" className="absolute inset-0 w-full h-full object-cover opacity-50" />}
              <span className="relative">{open ? <Sparkles size={18} style={{ color: GOLD }} /> : <Lock size={16} className="text-white/25" />}</span>
              <span className={clsx('relative text-[10px] sm:text-xs font-mono', open ? 'text-white font-bold' : 'text-white/30')}>
                #{String(i + 1).padStart(2, '0')}
              </span>
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}

/* ── Ficha de prensa ───────────────────────────────────────────── */

function PressKit() {
  const facts = [
    { k: 'Género',              v: NORTHLAND.genre },
    { k: 'Sello',               v: NORTHLAND.label },
    { k: 'Rol',                 v: 'Artista y productor' },
    { k: 'Composiciones',       v: String(NORTHLAND.compositions) },
    { k: 'Último lanzamiento',  v: featuredRelease?.title ?? 'Próximamente' },
    { k: 'Videoclip',           v: latestVideo?.title ?? 'Próximamente' },
  ]
  return (
    <section className="mt-20 card-studio p-6 sm:p-10 relative overflow-hidden">
      <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full pointer-events-none opacity-30"
           style={{ background: 'radial-gradient(circle, rgba(200,150,12,0.6), transparent 70%)', filter: 'blur(40px)' }} />
      <div className="relative flex flex-col lg:flex-row lg:items-center gap-8 justify-between">
        <div>
          <p className={eyebrow + ' mb-2'} style={{ color: 'rgba(200,150,12,0.8)' }}>Ficha de prensa</p>
          <h3 className="text-2xl sm:text-3xl font-black text-white">Booking, colaboraciones y prensa</h3>
          <dl className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-4">
            {facts.map(f => (
              <div key={f.k}>
                <dt className="text-[11px] uppercase tracking-widest text-white/35">{f.k}</dt>
                <dd className="text-white font-semibold mt-0.5">{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Link to="/services" className="btn-gold px-8 py-3.5 self-start lg:self-center flex-shrink-0">
          Contactar <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  )
}

/* ── CTA final ─────────────────────────────────────────────────── */

function FinalCta({ following, onFollow, onShare }: { following: boolean; onFollow: () => void; onShare: () => void }) {
  const socials = [
    { url: NORTHLAND.links.instagram, label: 'Instagram', Icon: Instagram },
    { url: NORTHLAND.links.youtube,   label: 'YouTube',   Icon: Youtube },
    { url: NORTHLAND.links.tiktok,    label: 'TikTok',    Icon: Music2 },
  ].filter(s => s.url)
  return (
    <section className="mt-28 relative rounded-[2rem] overflow-hidden">
      <img src={NORTHLAND.images.cover} alt="" className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-50" />
      <div className="absolute inset-0 bg-gradient-to-br from-black/90 via-black/70 to-violet-950/60" />
      <div className="relative px-6 sm:px-14 py-16 sm:py-24 text-center">
        <p className={eyebrow + ' mb-4'} style={{ color: GOLD }}>Únete al movimiento</p>
        <h2 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter text-white max-w-3xl mx-auto leading-[0.95]">
          Quedan {Math.max(NORTHLAND.compositions - officialTracks.length, 0)} temas por salir.
        </h2>
        <p className="text-white/60 mt-5 max-w-xl mx-auto text-lg">
          Sigue a {NORTHLAND.name} y comparte {featuredRelease ? `"${featuredRelease.title}"` : 'su música'}: cada escucha abre la bóveda un poco más.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <button onClick={onFollow} disabled={following}
            className={clsx('px-8 py-3.5 rounded-full font-semibold transition', following ? 'bg-white/10 text-gold border border-gold/50' : 'btn-gold')}>
            {following ? <span className="inline-flex items-center gap-2"><Check size={18} /> Ya lo sigues</span> : `Seguir a ${NORTHLAND.name}`}
          </button>
          <button onClick={onShare}
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full font-semibold text-white bg-white/10 border border-white/20 hover:bg-white/20 transition">
            <Share2 size={18} /> Compartir
          </button>
        </div>
        {socials.length > 0 && (
          <div className="mt-8 flex justify-center gap-3">
            {socials.map(({ url, label, Icon }) => (
              <a key={label} href={url} target="_blank" rel="noopener noreferrer" title={label}
                 className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition">
                <Icon size={18} />
              </a>
            ))}
          </div>
        )}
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
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(200,150,12,0.12)' }}>
          <Music2 size={28} style={{ color: GOLD }} />
        </div>
        <div className="flex-1">
          <p className="text-xl font-bold text-white">El debut se está cocinando.</p>
          <p className="text-white/50 mt-1">{NORTHLAND.compositions} composiciones listas en la bóveda. Sigue al artista para enterarte primero.</p>
        </div>
      </div>
    </div>
  )
}

/* ── Lightbox ──────────────────────────────────────────────────── */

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

/* ── Utilidades ────────────────────────────────────────────────── */

const Dot = () => <span className="w-1 h-1 rounded-full bg-white/40" />

function formatDate(iso: string) {
  const d = new Date(iso + (iso.length === 10 ? 'T12:00:00' : ''))
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })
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

function useShare() {
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2200)
    return () => clearTimeout(t)
  }, [toast])
  const share = async (title: string, text: string, url?: string) => {
    const r = await shareLink(title, text, url)
    if (r === 'copied') setToast('Enlace copiado')
  }
  return { toast, share }
}
