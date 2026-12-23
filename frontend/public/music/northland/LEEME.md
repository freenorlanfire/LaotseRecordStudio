# Música y videos de Northland

## Publicar algo nuevo

1. Suelta el archivo aquí (y opcionalmente su imagen con el mismo nombre):
   ```
   02 - Nombre del Tema.mp3      + 02 - Nombre del Tema.jpg   (portada)
   nombre-del-clip.mp4           + nombre-del-clip.jpg        (póster del video)
   ```
2. Desde `frontend/`:
   ```
   npm run music:upload
   ```
   Sube a Cloudinary lo que falte y guarda las URLs en `catalog.json`.
   (Necesita `CLOUDINARY_*` en el `.env` de la raíz. `-- --dry-run` muestra qué subiría.)
3. Edita `catalog.json` para darle tipo, título, etc. (ver abajo).
4. Commit + push de `catalog.json`. Railway reconstruye y aparece en `/northland`.

Audios y videos **no** van a git (`.gitignore`): solo sus URLs en `catalog.json`.
En local (`npm run dev`) un archivo recién soltado ya funciona sin subirlo.

**Videos:** Cloudinary gratis admite hasta 100 MB por video. Comprímelos antes
(1080p H.264 queda en ~25–40 MB por minuto y medio):
```
ffmpeg -i entrada.mp4 -c:v libx264 -preset slow -crf 23 -maxrate 6M -bufsize 12M -c:a aac -b:a 160k -movflags +faststart salida.mp4
```

## `catalog.json`

```json
{
  "tracks": {
    "02 - Nombre del Tema.mp3": {
      "type": "official",          // "official" = canción oficial (abre un candado de la bóveda)
                                   // "preview"  = adelanto exclusivo de la web
      "title": "Nombre Real",
      "album": "Single",
      "feat": "Otro Artista",
      "explicit": true,
      "released_at": "2027-01-15",
      "featured": true,            // el lanzamiento destacado de la página
      "hidden": false              // true = ocultar sin borrar
    }
  },
  "videos": {
    "nombre-del-clip.mp4": {
      "title": "Nombre del Tema",
      "subtitle": "Videoclip oficial",
      "released_at": "2027-01-15",
      "featured": true             // el que sale en grande; si no, el más reciente
    }
  }
}
```

`url`, `cover` y `poster` los rellena el script. Si no pones `type`, los archivos
con "preview", "demo" o "adelanto" en el nombre cuentan como preview.

Biografía, enlaces a Spotify/Apple/YouTube/Instagram/TikTok y el total de la bóveda:
`frontend/src/data/northland.ts`.
