import { create } from 'zustand'
import { Track, api } from '../lib/api'

/**
 * Reproductor global.
 *
 * Un único <audio> vive fuera de React (`audio`): sigue sonando al cambiar de
 * página, con la pestaña minimizada y dentro de la ventana flotante (PiP).
 * El store refleja su estado y expone las acciones.
 */

export type RepeatMode = 'off' | 'all' | 'one'

export const audio: HTMLAudioElement =
  typeof Audio !== 'undefined' ? new Audio() : ({} as HTMLAudioElement)
audio.preload = 'auto'

// Las pistas servidas desde public/music no existen en la BD: no se reportan.
const reportPlay = (id?: string) => { if (id && !id.startsWith('local:')) api.tracks.play(id) }

const PREFS_KEY = 'ltr_player_prefs'
const prefs: { volume?: number; repeat?: RepeatMode; shuffle?: boolean; muted?: boolean } = (() => {
  try { return JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') } catch { return {} }
})()

function shuffled<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

interface PlayerState {
  queue:          Track[]
  originalQueue:  Track[]   // orden sin mezclar, para volver al desactivar aleatorio
  currentIndex:   number
  isPlaying:      boolean
  isLoading:      boolean
  volume:         number
  isMuted:        boolean
  currentTime:    number
  duration:       number
  repeat:         RepeatMode
  shuffle:        boolean
  queueOpen:      boolean

  playTrack:      (track: Track, queue?: Track[]) => void
  playQueue:      (queue: Track[], startIndex?: number) => void
  playAt:         (index: number) => void
  play:           () => void
  pause:          () => void
  togglePlay:     () => void
  next:           () => void
  prev:           () => void
  seek:           (time: number) => void
  seekBy:         (delta: number) => void
  setVolume:      (v: number) => void
  toggleMute:     () => void
  cycleRepeat:    () => void
  toggleShuffle:  () => void
  setQueueOpen:   (open: boolean) => void
  setCurrentTime: (t: number) => void
  setDuration:    (d: number) => void
  stop:           () => void
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  /** Carga la pista del índice dado y la reproduce. */
  const load = (queue: Track[], index: number, extra: Partial<PlayerState> = {}) => {
    const track = queue[index]
    if (!track) return
    const src = new URL(track.file_url, window.location.href).href
    if (audio.src !== src) audio.src = src
    audio.currentTime = 0
    set({ queue, currentIndex: index, currentTime: 0, duration: track.duration ?? 0, ...extra })
    audio.play().catch(() => set({ isPlaying: false }))
    reportPlay(track.id)
  }

  const savePrefs = () => {
    const { volume, repeat, shuffle, isMuted } = get()
    localStorage.setItem(PREFS_KEY, JSON.stringify({ volume, repeat, shuffle, muted: isMuted }))
  }

  return {
    queue:         [],
    originalQueue: [],
    currentIndex:  0,
    isPlaying:     false,
    isLoading:     false,
    volume:        prefs.volume ?? 0.8,
    isMuted:       prefs.muted ?? false,
    currentTime:   0,
    duration:      0,
    repeat:        prefs.repeat ?? 'off',
    shuffle:       prefs.shuffle ?? false,
    queueOpen:     false,

    playTrack: (track, queue) => {
      const q = queue ?? [track]
      const idx = Math.max(0, q.findIndex(t => t.id === track.id))
      get().playQueue(q, idx)
    },

    playQueue: (queue, startIndex = 0) => {
      if (!queue.length) return
      if (get().shuffle) {
        // la pista elegida suena primero; el resto, mezclado
        const first = queue[startIndex]
        const rest  = shuffled(queue.filter((_, i) => i !== startIndex))
        load([first, ...rest], 0, { originalQueue: queue })
      } else {
        load(queue, startIndex, { originalQueue: queue })
      }
    },

    playAt: (index) => load(get().queue, index),

    play: () => {
      if (!audio.src) return
      audio.play().catch(() => set({ isPlaying: false }))
    },
    pause: () => audio.pause?.(),
    togglePlay: () => (audio.paused ? get().play() : get().pause()),

    next: () => {
      const { queue, currentIndex, repeat } = get()
      if (!queue.length) return
      if (currentIndex < queue.length - 1) load(queue, currentIndex + 1)
      else if (repeat === 'all')           load(queue, 0)
      else { audio.pause(); audio.currentTime = 0 }
    },

    prev: () => {
      const { queue, currentIndex, repeat } = get()
      if (audio.currentTime > 3 || !queue.length) { audio.currentTime = 0; return }
      if (currentIndex > 0)        load(queue, currentIndex - 1)
      else if (repeat === 'all')   load(queue, queue.length - 1)
      else audio.currentTime = 0
    },

    seek: (time) => {
      if (!isFinite(time)) return
      audio.currentTime = Math.max(0, Math.min(time, audio.duration || time))
      set({ currentTime: audio.currentTime })
    },
    seekBy: (delta) => get().seek(audio.currentTime + delta),

    setVolume: (volume) => { set({ volume, isMuted: volume === 0 }); savePrefs() },
    toggleMute: () => { set(s => ({ isMuted: !s.isMuted })); savePrefs() },

    cycleRepeat: () => {
      const order: RepeatMode[] = ['off', 'all', 'one']
      set(s => ({ repeat: order[(order.indexOf(s.repeat) + 1) % order.length] }))
      savePrefs()
    },

    toggleShuffle: () => {
      const { shuffle, queue, currentIndex, originalQueue } = get()
      const current = queue[currentIndex]
      if (!shuffle) {
        const rest = shuffled(queue.filter((_, i) => i !== currentIndex))
        set({ shuffle: true, queue: current ? [current, ...rest] : rest, currentIndex: 0, originalQueue: originalQueue.length ? originalQueue : queue })
      } else {
        const base = originalQueue.length ? originalQueue : queue
        set({ shuffle: false, queue: base, currentIndex: Math.max(0, base.findIndex(t => t.id === current?.id)) })
      }
      savePrefs()
    },

    setQueueOpen:   (queueOpen) => set({ queueOpen }),
    setCurrentTime: (currentTime) => set({ currentTime }),
    setDuration:    (duration) => set({ duration }),

    stop: () => {
      audio.pause?.()
      audio.removeAttribute?.('src')
      set({ isPlaying: false, currentTime: 0, duration: 0, queue: [], originalQueue: [], currentIndex: 0, queueOpen: false })
    },
  }
})

// ── Sincroniza el <audio> con el store ───────────────────────────
if (typeof window !== 'undefined' && audio.addEventListener) {
  const s = usePlayerStore
  audio.addEventListener('play',           () => s.setState({ isPlaying: true }))
  audio.addEventListener('pause',          () => s.setState({ isPlaying: false }))
  audio.addEventListener('waiting',        () => s.setState({ isLoading: true }))
  audio.addEventListener('playing',        () => s.setState({ isLoading: false, isPlaying: true }))
  audio.addEventListener('canplay',        () => s.setState({ isLoading: false }))
  audio.addEventListener('timeupdate',     () => s.setState({ currentTime: audio.currentTime }))
  audio.addEventListener('loadedmetadata', () => s.setState({ duration: audio.duration || 0 }))
  audio.addEventListener('ended', () => {
    if (s.getState().repeat === 'one') { audio.currentTime = 0; audio.play().catch(() => {}) }
    else s.getState().next()
  })

  const applyVolume = () => {
    const { volume, isMuted } = s.getState()
    audio.volume = isMuted ? 0 : volume
  }
  applyVolume()
  s.subscribe(applyVolume)
}

export const useCurrentTrack = () =>
  usePlayerStore(s => s.queue[s.currentIndex] ?? null)
