// Búsqueda de metadatos en MusicBrainz (https://musicbrainz.org) y portadas
// en Cover Art Archive (https://coverartarchive.org). Ambos son gratuitos,
// no necesitan clave y permiten llamadas desde el navegador.

export type SearchMode = 'album' | 'song';

export interface MusicResult {
  key: string;
  title: string; // título del álbum
  artist: string;
  year: number;
  genre: string;
  type: string; // Album, Single, EP...
  song?: string; // canción encontrada (búsqueda por canción)
  coverUrl: string;
  rank: number; // 0 álbum de estudio, 1 recopilatorio/directo, 2 EP, 3 single u otro
}

// Prioridad para que salgan antes los álbumes que los singles
function mbRank(rg: any): number {
  const primary = rg?.['primary-type'];
  if (primary === 'Album') return rg['secondary-types']?.length ? 1 : 0;
  if (primary === 'EP') return 2;
  return 3;
}

function itunesRank(collectionName: string): number {
  if (/ - Single$/i.test(collectionName)) return 3;
  if (/ - EP$/i.test(collectionName)) return 2;
  return 0;
}

const cleanItunesTitle = (name: string) => name.replace(/ - (Single|EP)$/i, '');

const byRank = (list: MusicResult[]) => list.map((r, i) => ({ r, i })).sort((a, b) => a.r.rank - b.r.rank || a.i - b.i).map((x) => x.r);

const API = 'https://musicbrainz.org/ws/2';

const coverFor = (releaseGroupId: string) =>
  `https://coverartarchive.org/release-group/${releaseGroupId}/front-250`;

const typeLabels: Record<string, string> = {
  Album: 'Álbum',
  Single: 'Single',
  EP: 'EP',
  Compilation: 'Recopilatorio',
  Live: 'Directo',
  Soundtrack: 'Banda sonora',
};

function artistName(credit: any[] | undefined): string {
  if (!Array.isArray(credit)) return '';
  return credit.map((c) => `${c.name ?? c.artist?.name ?? ''}${c.joinphrase ?? ''}`).join('').trim();
}

function yearOf(date: string | undefined): number {
  const y = parseInt((date ?? '').slice(0, 4), 10);
  return Number.isFinite(y) ? y : 0;
}

function topGenre(item: any): string {
  const list: any[] = item?.genres?.length ? item.genres : item?.tags ?? [];
  const best = [...list].sort((a, b) => (b.count ?? 0) - (a.count ?? 0))[0];
  if (!best?.name) return '';
  return best.name.replace(/\b\w/g, (c: string) => c.toUpperCase());
}

// Escapa los caracteres especiales de la sintaxis de búsqueda de MusicBrainz
function esc(text: string): string {
  return text.trim().replace(/([+\-&|!(){}[\]^"~*?:\\/])/g, '\\$1');
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// MusicBrainz limita a ~1 petición/segundo por IP y responde 503 si se supera:
// se reintenta automáticamente antes de rendirse.
async function get(path: string): Promise<any> {
  for (const delay of [0, 1200, 2500]) {
    if (delay) await wait(delay);
    const res = await fetch(`${API}/${path}`);
    if (res.ok) return res.json();
    if (res.status !== 503 && res.status !== 429) throw new Error(`MusicBrainz respondió con un error (${res.status}).`);
  }
  throw new Error('MusicBrainz está ocupado.');
}

// Búsqueda de reserva en el catálogo de iTunes (Apple) si MusicBrainz falla.
async function searchItunes(text: string, artist: string, mode: SearchMode): Promise<MusicResult[]> {
  const term = encodeURIComponent(`${artist} ${text}`.trim());
  const entity = mode === 'album' ? 'album' : 'song';
  const res = await fetch(`https://itunes.apple.com/search?term=${term}&entity=${entity}&country=ES&limit=15`);
  if (!res.ok) throw new Error();
  const data = await res.json();
  const seen = new Set<string>();
  const results: MusicResult[] = [];
  for (const it of data.results ?? []) {
    const key = String(mode === 'album' ? it.collectionId : it.trackId);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    results.push({
      key: `it-${key}`,
      title: cleanItunesTitle(it.collectionName ?? ''),
      artist: it.artistName ?? '',
      year: yearOf(it.releaseDate),
      genre: it.primaryGenreName ?? '',
      type: ['Álbum', 'Álbum', 'EP', 'Single'][itunesRank(it.collectionName ?? '')],
      rank: itunesRank(it.collectionName ?? ''),
      song: mode === 'song' ? it.trackName ?? '' : undefined,
      coverUrl: String(it.artworkUrl100 ?? '').replace('100x100bb', '300x300bb'),
    });
  }
  return byRank(results).slice(0, 12);
}

export async function searchMusic(text: string, artist: string, mode: SearchMode): Promise<MusicResult[]> {
  if (!text.trim() && !artist.trim()) return [];
  try {
    const found = await searchMusicBrainz(text, artist, mode);
    if (found.length) return found;
  } catch {
    // se intenta con iTunes
  }
  try {
    return await searchItunes(text, artist, mode);
  } catch {
    throw new Error('No se pudo buscar ahora mismo (MusicBrainz e iTunes no responden). Inténtalo en un momento.');
  }
}

async function searchMusicBrainz(text: string, artist: string, mode: SearchMode): Promise<MusicResult[]> {
  const parts: string[] = [];
  if (text.trim()) parts.push(`${mode === 'album' ? 'releasegroup' : 'recording'}:(${esc(text)})`);
  if (artist.trim()) parts.push(`artist:(${esc(artist)})`);
  if (!parts.length) return [];
  const query = encodeURIComponent(parts.join(' AND '));

  if (mode === 'album') {
    const data = await get(`release-group/?query=${query}&fmt=json&limit=25`);
    const list: MusicResult[] = (data['release-groups'] ?? []).map((rg: any) => ({
      key: rg.id,
      title: rg.title ?? '',
      artist: artistName(rg['artist-credit']),
      year: yearOf(rg['first-release-date']),
      genre: topGenre(rg),
      type: typeLabels[rg['primary-type']] ?? rg['primary-type'] ?? '',
      coverUrl: coverFor(rg.id),
      rank: mbRank(rg),
    }));
    return byRank(list).slice(0, 12);
  }

  const data = await get(`recording/?query=${query}&fmt=json&limit=25`);
  const results: MusicResult[] = [];
  const seen = new Set<string>();
  for (const rec of data.recordings ?? []) {
    for (const rel of rec.releases ?? []) {
      const rg = rel['release-group'];
      if (!rg?.id || seen.has(rg.id)) continue;
      seen.add(rg.id);
      results.push({
        key: `${rec.id}-${rg.id}`,
        title: rel.title ?? rg.title ?? '',
        artist: artistName(rec['artist-credit']),
        year: yearOf(rel.date ?? rec['first-release-date']),
        genre: topGenre(rec),
        type: typeLabels[rg['primary-type']] ?? rg['primary-type'] ?? '',
        song: rec.title ?? '',
        coverUrl: coverFor(rg.id),
        rank: mbRank(rg),
      });
    }
  }
  return byRank(results).slice(0, 12);
}

// Reduce una imagen subida por el usuario a un cuadrado JPEG pequeño
// (para que quepa en el almacenamiento del navegador).
export function imageFileToDataUrl(file: File, size = 300): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('El archivo no es una imagen.'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('No se pudo procesar la imagen.'));
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen.'));
    };
    img.src = url;
  });
}

// Comprueba que una portada existe de verdad (Cover Art Archive no tiene todas).
function imageExists(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > 1);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

const simplify = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

// Busca la portada de un álbum ya guardado. Devuelve '' si no la encuentra.
export async function findCover(title: string, artist: string): Promise<string> {
  // Solo portadas de álbum (nunca de singles ni EP)
  const results = (await searchMusic(title, artist, 'album')).filter((r) => r.rank <= 1);
  const t = simplify(title);
  // Primero los resultados cuyo título coincide, luego el resto
  const sorted = [...results.filter((r) => simplify(r.title) === t), ...results.filter((r) => simplify(r.title) !== t)];
  for (const r of sorted.slice(0, 3)) {
    if (r.coverUrl && (await imageExists(r.coverUrl))) return r.coverUrl;
  }
  return '';
}
