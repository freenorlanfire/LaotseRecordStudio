import { useEffect, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Play, Pause, SkipBack, SkipForward, Volume2, Volume1, VolumeX,
  Repeat, Repeat1, Shuffle, ListMusic, PictureInPicture2, X, Loader2,
} from 'lucide-react'
import clsx from 'clsx'
import { usePlayerStore, useCurrentTrack, audio } from '../../store/playerStore'
import type { Track } from '../../lib/api'

const GOLD = '#C8960C'

const fmt = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0
  const m = Math.floor(s / 60)
  return `${m}:${Math.floor(s % 60).toString().padStart(2, '0')}`
}

/* ══════════════════════════════════════════════════════════════
   Barra inferior
   ══════════════════════════════════════════════════════════════ */
export function GlobalPlayer() {
  const track = useCurrentTrack()
  const { queueOpen, setQueueOpen } = usePlayerStore()
  const pip = useDocumentPip()

  useMediaSession(track, pip.open)
  useKeyboardShortcuts(!!track)

  return (
    <>
      <AnimatePresence>
        {track && (
          <motion.div
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
            className="fixed bottom-0 inset-x-0 z-50 bg-black/95 backdrop-blur-xl border-t border-gold/20
                       shadow-[0_-10px_60px_rgba(0,0,0,0.8)]"
          >
            <ProgressBar className="sm:hidden absolute -top-px inset-x-0" thin />

            <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-2.5 grid grid-cols-[1fr_auto] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] items-center gap-3 sm:gap-6">
              <NowPlaying track={track} />

              <div className="flex flex-col items-center gap-1 min-w-0">
                <Controls />
                <div className="hidden sm:flex w-full items-center gap-2">
                  <TimeLabel kind="current" />
                  <ProgressBar className="flex-1" />
                  <TimeLabel kind="duration" />
                </div>
              </div>

              <div className="hidden sm:flex items-center justify-end gap-1">
                <IconBtn title="Cola de reproducción" active={queueOpen} onClick={() => setQueueOpen(!queueOpen)}>
                  <ListMusic size={18} />
                </IconBtn>
                {pip.supported && (
                  <IconBtn title="Mini reproductor flotante (sigue visible al minimizar)" active={!!pip.window}
                           onClick={() => (pip.window ? pip.close() : pip.open())}>
                    <PictureInPicture2 size={18} />
                  </IconBtn>
                )}
                <VolumeControl />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{track && queueOpen && <QueuePanel onClose={() => setQueueOpen(false)} />}</AnimatePresence>

      {pip.window && track && createPortal(<PipPlayer onClose={pip.close} />, pip.window.document.body)}
    </>
  )
}

/* ── Piezas ────────────────────────────────────────────────────── */

function NowPlaying({ track }: { track: Track }) {
  const isPlaying = usePlayerStore(s => s.isPlaying)
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-md overflow-hidden flex-shrink-0 bg-studio-card border border-studio-border">
        {track.cover_url
          ? <img src={track.cover_url} alt="" className="w-full h-full object-cover" />
          : <div className="w-full h-full flex items-center justify-center"><Bars active={isPlaying} /></div>}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white truncate flex items-center gap-2">
          {track.title}
          {track.kind === 'preview' && <Badge>Preview</Badge>}
        </p>
        <p className="text-xs text-white/45 truncate flex items-center gap-1.5">
          {track.explicit && <span className="text-[9px] font-bold bg-white/60 text-black rounded-sm px-1 leading-tight">E</span>}
          {track.artist?.username ?? '—'}
        </p>
      </div>
      <span className="hidden md:block flex-shrink-0"><Bars active={isPlaying} /></span>
    </div>
  )
}

function Controls({ compact = false }: { compact?: boolean }) {
  const { isPlaying, isLoading, repeat, shuffle, togglePlay, next, prev, cycleRepeat, toggleShuffle } = usePlayerStore()
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat
  return (
    <div className="flex items-center gap-1 sm:gap-3">
      <IconBtn title={shuffle ? 'Aleatorio: activado' : 'Aleatorio'} active={shuffle} onClick={toggleShuffle}
               className={compact ? '' : 'hidden sm:inline-flex'}>
        <Shuffle size={17} />
      </IconBtn>
      <IconBtn title="Anterior" onClick={prev}>
        <SkipBack size={19} className="fill-current" />
      </IconBtn>
      <button
        onClick={togglePlay}
        title={isPlaying ? 'Pausar (espacio)' : 'Reproducir (espacio)'}
        className="w-10 h-10 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
        style={{ background: GOLD, boxShadow: '0 0 18px rgba(200,150,12,0.35)' }}
      >
        {isLoading
          ? <Loader2 size={18} className="text-black animate-spin" />
          : isPlaying
            ? <Pause size={18} className="text-black fill-black" />
            : <Play size={18} className="text-black fill-black translate-x-0.5" />}
      </button>
      <IconBtn title="Siguiente" onClick={next}>
        <SkipForward size={19} className="fill-current" />
      </IconBtn>
      <IconBtn
        title={{ off: 'Repetir', all: 'Repetir todo', one: 'Repetir esta canción' }[repeat]}
        active={repeat !== 'off'} onClick={cycleRepeat}
        className={compact ? '' : 'hidden sm:inline-flex'}
      >
        <RepeatIcon size={17} />
      </IconBtn>
    </div>
  )
}

function ProgressBar({ className, thin = false }: { className?: string; thin?: boolean }) {
  const { currentTime, duration, seek } = usePlayerStore()
  const pct = duration > 0 ? (currentTime / duration) * 100 : 0
  if (thin) {
    return (
      <div className={clsx('h-0.5 bg-white/10', className)}>
        <div className="h-full bg-gold-gradient" style={{ width: `${pct}%` }} />
      </div>
    )
  }
  return (
    <input
      type="range" min={0} max={duration || 0} step={0.1} value={Math.min(currentTime, duration || 0)}
      onChange={e => seek(Number(e.target.value))}
      aria-label="Posición"
      className={clsx('player-range', className)}
      style={{ '--pct': `${pct}%` } as React.CSSProperties}
    />
  )
}

function TimeLabel({ kind }: { kind: 'current' | 'duration' }) {
  const v = usePlayerStore(s => (kind === 'current' ? s.currentTime : s.duration))
  return <span className="text-[11px] text-white/45 tabular-nums w-9 text-center">{fmt(v)}</span>
}

function VolumeControl() {
  const { volume, isMuted, setVolume, toggleMute } = usePlayerStore()
  const v = isMuted ? 0 : volume
  const Icon = v === 0 ? VolumeX : v < 0.5 ? Volume1 : Volume2
  return (
    <div className="flex items-center gap-1.5 group">
      <IconBtn title="Silenciar (M)" onClick={toggleMute}><Icon size={18} /></IconBtn>
      <input
        type="range" min={0} max={1} step={0.01} value={v}
        onChange={e => setVolume(Number(e.target.value))}
        aria-label="Volumen"
        className="player-range w-24"
        style={{ '--pct': `${v * 100}%` } as React.CSSProperties}
      />
    </div>
  )
}

function QueuePanel({ onClose }: { onClose: () => void }) {
  const { queue, currentIndex, playAt, isPlaying } = usePlayerStore()
  const upcoming = queue.slice(currentIndex + 1)
  return (
    <motion.aside
      initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }}
      className="fixed right-3 sm:right-6 bottom-24 z-50 w-[min(92vw,380px)] max-h-[60vh] flex flex-col
                 rounded-2xl bg-[#0b0b0b]/98 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
        <p className="font-bold text-white">Cola de reproducción</p>
        <button onClick={onClose} className="p-1 text-white/50 hover:text-white"><X size={18} /></button>
      </div>
      <div className="overflow-y-auto p-2">
        <p className="px-3 pt-2 pb-1 text-[11px] uppercase tracking-widest text-white/40">Sonando ahora</p>
        {queue[currentIndex] && <QueueItem track={queue[currentIndex]} active playing={isPlaying} onClick={() => {}} />}
        <p className="px-3 pt-4 pb-1 text-[11px] uppercase tracking-widest text-white/40">
          {upcoming.length ? 'A continuación' : 'No hay más temas en la cola'}
        </p>
        {upcoming.map((t, i) => (
          <QueueItem key={t.id + i} track={t} onClick={() => playAt(currentIndex + 1 + i)} />
        ))}
      </div>
    </motion.aside>
  )
}

function QueueItem({ track, active, playing, onClick }: { track: Track; active?: boolean; playing?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={clsx('w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors',
        active ? 'bg-white/10' : 'hover:bg-white/5')}>
      <img src={track.cover_url} alt="" className="w-10 h-10 rounded object-cover flex-shrink-0 bg-white/5" />
      <div className="min-w-0 flex-1">
        <p className={clsx('text-sm truncate', active ? 'text-gold font-semibold' : 'text-white')}>{track.title}</p>
        <p className="text-xs text-white/45 truncate">{track.artist?.username}{track.kind === 'preview' ? ' · Preview' : ''}</p>
      </div>
      {active && <Bars active={!!playing} />}
    </button>
  )
}

/* ── Mini reproductor flotante (Document Picture-in-Picture) ──── */

function PipPlayer({ onClose }: { onClose: () => void }) {
  const track = useCurrentTrack()
  const isPlaying = usePlayerStore(s => s.isPlaying)
  if (!track) return null
  return (
    <div className="h-screen w-screen overflow-hidden bg-black text-white relative select-none font-body">
      {track.cover_url && (
        <img src={track.cover_url} alt="" className="absolute inset-0 w-full h-full object-cover blur-2xl scale-125 opacity-50" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/60 to-black" />
      <div className="relative h-full flex flex-col p-4 gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-[0.3em] text-white/50">Lao-tse Records</span>
          <button onClick={onClose} title="Volver a la página" className="p-1 text-white/50 hover:text-white"><X size={16} /></button>
        </div>
        <div className="flex-1 min-h-0 flex items-center justify-center">
          {track.cover_url && (
            <img src={track.cover_url} alt=""
                 className={clsx('max-h-full aspect-square object-cover rounded-xl shadow-2xl transition-transform duration-700',
                   isPlaying ? 'scale-100' : 'scale-95 opacity-80')} />
          )}
        </div>
        <div className="min-w-0">
          <p className="font-bold truncate flex items-center gap-2">{track.title}{track.kind === 'preview' && <Badge>Preview</Badge>}</p>
          <p className="text-xs text-white/50 truncate">{track.artist?.username}</p>
        </div>
        <div className="flex items-center gap-2">
          <TimeLabel kind="current" /><ProgressBar className="flex-1" /><TimeLabel kind="duration" />
        </div>
        <div className="flex justify-center"><Controls compact /></div>
      </div>
    </div>
  )
}

interface DocumentPip {
  requestWindow: (opts?: { width?: number; height?: number }) => Promise<Window>
  window: Window | null
}

function useDocumentPip() {
  const api = (typeof window !== 'undefined'
    ? (window as unknown as { documentPictureInPicture?: DocumentPip }).documentPictureInPicture
    : undefined)
  const [pipWindow, setPipWindow] = useState<Window | null>(null)

  const open = useCallback(async () => {
    if (!api || api.window) return
    try {
      const w = await api.requestWindow({ width: 320, height: 420 })
      // copiar estilos (Tailwind) a la ventana flotante
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          const style = w.document.createElement('style')
          style.textContent = Array.from(sheet.cssRules).map(r => r.cssText).join('\n')
          w.document.head.appendChild(style)
        } catch {
          if (sheet.href) {
            const link = w.document.createElement('link')
            link.rel = 'stylesheet'; link.href = sheet.href
            w.document.head.appendChild(link)
          }
        }
      }
      w.document.title = 'Lao-tse Records · Reproductor'
      w.addEventListener('pagehide', () => setPipWindow(null))
      setPipWindow(w)
    } catch { /* el usuario cerró o el navegador lo bloqueó */ }
  }, [api])

  const close = useCallback(() => { pipWindow?.close(); setPipWindow(null) }, [pipWindow])

  return { supported: !!api, window: pipWindow, open, close }
}

/* ── Controles del sistema: teclas multimedia, pantalla de bloqueo, auriculares ── */

function useMediaSession(track: Track | null, openPip: () => void) {
  const isPlaying = usePlayerStore(s => s.isPlaying)

  useEffect(() => {
    if (!('mediaSession' in navigator) || !track) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title:  track.title,
      artist: track.artist?.username ?? 'Lao-tse Records',
      album:  track.album ?? 'Lao-tse Records',
      artwork: track.cover_url
        ? [96, 192, 512].map(s => ({ src: new URL(track.cover_url!, location.href).href, sizes: `${s}x${s}`, type: 'image/jpeg' }))
        : [],
    })
  }, [track])

  useEffect(() => {
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused'
  }, [isPlaying])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const st = usePlayerStore.getState
    const handlers: [MediaSessionAction | 'enterpictureinpicture', MediaSessionActionHandler | null][] = [
      ['play',          () => st().play()],
      ['pause',         () => st().pause()],
      ['nexttrack',     () => st().next()],
      ['previoustrack', () => st().prev()],
      ['seekbackward',  d => st().seekBy(-(d.seekOffset ?? 10))],
      ['seekforward',   d => st().seekBy(d.seekOffset ?? 10)],
      ['seekto',        d => d.seekTime != null && st().seek(d.seekTime)],
      ['stop',          () => st().pause()],
      // Chrome: abre el mini reproductor solo al cambiar de pestaña o minimizar
      ['enterpictureinpicture', () => openPip()],
    ]
    for (const [a, h] of handlers) {
      try { navigator.mediaSession.setActionHandler(a as MediaSessionAction, h) } catch { /* no soportado */ }
    }
    const pos = () => {
      if (!audio.duration || !isFinite(audio.duration)) return
      try { navigator.mediaSession.setPositionState({ duration: audio.duration, position: Math.min(audio.currentTime, audio.duration), playbackRate: audio.playbackRate }) } catch { /* */ }
    }
    audio.addEventListener('loadedmetadata', pos)
    audio.addEventListener('seeked', pos)
    audio.addEventListener('play', pos)
    return () => {
      audio.removeEventListener('loadedmetadata', pos)
      audio.removeEventListener('seeked', pos)
      audio.removeEventListener('play', pos)
    }
  }, [openPip])
}

function useKeyboardShortcuts(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const fn = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'VIDEO'].includes(t.tagName)) return
      const s = usePlayerStore.getState()
      if (e.code === 'Space')                          { e.preventDefault(); s.togglePlay() }
      else if (e.key === 'm' || e.key === 'M')         s.toggleMute()
      else if (e.shiftKey && e.key === 'ArrowRight')   s.next()
      else if (e.shiftKey && e.key === 'ArrowLeft')    s.prev()
      else if (e.altKey && e.key === 'ArrowRight')     s.seekBy(10)
      else if (e.altKey && e.key === 'ArrowLeft')      s.seekBy(-10)
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [enabled])
}

/* ── UI básica ─────────────────────────────────────────────────── */

function IconBtn({ children, title, onClick, active, className }: {
  children: React.ReactNode; title: string; onClick: () => void; active?: boolean; className?: string
}) {
  return (
    <button
      title={title} aria-label={title} onClick={onClick}
      className={clsx('relative inline-flex p-2 rounded-full transition-colors',
        active ? 'text-gold' : 'text-white/55 hover:text-white', className)}
    >
      {children}
      {active && <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-gold" />}
    </button>
  )
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full flex-shrink-0"
          style={{ color: GOLD, background: 'rgba(200,150,12,0.15)' }}>
      {children}
    </span>
  )
}

export function Bars({ active }: { active: boolean }) {
  return (
    <span className="flex items-end gap-[2px] h-4">
      {[0, 1, 2, 3].map(i => (
        <span key={i} className="waveform-bar !w-[3px]"
              style={{ height: '100%', animationDelay: `${i * 0.15}s`, animationPlayState: active ? 'running' : 'paused' }} />
      ))}
    </span>
  )
}
