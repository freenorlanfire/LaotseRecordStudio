# Canciones oficiales de Northland

## Flujo para publicar un tema

1. Suelta el audio aquí (y opcionalmente su portada con el mismo nombre):
   ```
   01 - Nombre del Tema.mp3
   01 - Nombre del Tema.jpg
   ```
2. Súbelo a Cloudinary (desde `frontend/`):
   ```
   npm run music:upload
   ```
   Sube lo que falte y guarda las URLs en `catalog.json`.
   Necesita `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET`
   en el `.env` de la raíz (las mismas de Railway). `-- --dry-run` muestra qué subiría.
3. Commit + push de `catalog.json`. Railway reconstruye y el tema aparece en `/northland`.

Los audios **no** van a git (están en `.gitignore`): solo viajan sus URLs en `catalog.json`.
En local (`npm run dev`) un audio recién soltado ya se oye sin subirlo, para probar.

## Nombres de archivo

- El número inicial fija el orden y se quita del título.
- Formatos: mp3, m4a, aac, wav, ogg, flac, opus, webm (recomendado: **mp3 320 kbps**).
- Sin portada propia se usa `cover.jpg` de esta carpeta o una foto del artista.

## Metadatos en `catalog.json`

La clave es el nombre exacto del archivo. `url` y `cover` los rellena el script; el resto lo puedes editar a mano:

```json
{
  "tracks": {
    "01 - Nombre del Tema.mp3": {
      "url": "https://res.cloudinary.com/…/nombre-del-tema.mp3",
      "title": "Nombre Real",
      "album": "Debut",
      "feat": "Otro Artista",
      "explicit": true,
      "released_at": "2027-01-15",
      "hidden": false
    }
  }
}
```

`"hidden": true` oculta un tema sin borrarlo.

La sección "La Bóveda" muestra las 35 composiciones; los candados se abren a medida que publicas.
Para cambiar el total o la biografía edita `frontend/src/data/northland.ts`.
