declare module 'virtual:music-library' {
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

  const library: Record<string, { tracks: LibraryTrack[]; videos: LibraryVideo[] }>
  export default library
}
