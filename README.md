# MiDiscotecapp

**[▶ Pruébala en el navegador](https://albertuxo085.github.io/MiDiscotecapp/)** — no necesita instalación.

Marcapáginas de Colección Musical: catálogo personal de vinilos, CDs, cassettes y MP3.

## Funciones
- Ficha por álbum: título, artista, año, género, formato, situación (en mi colección / lo quiero / prestado), puntuación, edición y notas.
- Estado físico para vinilo, CD y cassette; calidad (kbps, FLAC…) para MP3.
- Rellena los datos automáticamente buscando por álbum o canción en [MusicBrainz](https://musicbrainz.org): intérprete, año, género y portada (de [Cover Art Archive](https://coverartarchive.org)). Si MusicBrainz no responde, se usa el catálogo de iTunes.
- Busca sola las portadas de álbum (nunca de singles) de los discos que ya tienes guardados sin portada.
- Sube tu propia portada desde el equipo o el móvil.
- Búsqueda, filtros por formato y situación, ordenación, vista cuadrícula o lista, modo oscuro.
- Copia de seguridad: exportar e importar la colección en JSON.

Los datos se guardan en el navegador (localStorage). Exporta de vez en cuando para no perderlos.

## Uso
```bash
npm install
npm run dev      # desarrollo en http://localhost:3000
npm run build    # versión final en dist/
```

## Licencia
MIT. Consulta [LICENSE](LICENSE).
