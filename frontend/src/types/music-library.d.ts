declare module 'virtual:music-library' {
  export interface LibraryTrack {
    id:           string
    file:         string
    title:        string
    number:       number | null
    file_url:     string
    cover_url:    string | null
    album?:       string
    feat?:        string
    explicit?:    boolean
    released_at?: string
  }
  const library: Record<string, LibraryTrack[]>
  export default library
}
