import { useState, useEffect, useRef } from 'react';
import { findCover } from './musicbrainz';
import { Album, FORMATS, STATUSES } from './types';

const STORAGE_KEY = 'midiscotecapp_albums';
// Álbumes cuya portada ya se buscó sin éxito (para no repetir la búsqueda en cada visita)
const NO_COVER_KEY = 'midiscotecapp_sin_portada';
const COVERS_V2_KEY = 'midiscotecapp_portadas_album';

function readNoCover(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(NO_COVER_KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

const coverKey = (a: Album) => `${a.title}|${a.artist}`.toLowerCase();

const defaultAlbums: Album[] = [
  {
    id: '1',
    title: 'Abbey Road',
    artist: 'The Beatles',
    year: 1969,
    genre: 'Rock',
    format: 'vinyl',
    status: 'owned',
    rating: 5,
    notes: 'Un clásico imprescindible. La cara B es perfecta.',
    coverColor: '#4A90D9',
    condition: 'Excelente',
    quality: '',
    coverUrl: '',
    song: '',
    edition: 'Original UK pressing',
    createdAt: '2024-01-15T10:00:00Z',
  },
  {
    id: '2',
    title: 'OK Computer',
    artist: 'Radiohead',
    year: 1997,
    genre: 'Alternative Rock',
    format: 'cd',
    status: 'owned',
    rating: 5,
    notes: 'Obra maestra del rock alternativo.',
    coverColor: '#2C3E50',
    condition: 'Como nuevo',
    quality: '',
    coverUrl: '',
    song: '',
    edition: 'Primera edición',
    createdAt: '2024-02-20T10:00:00Z',
  },
  {
    id: '3',
    title: 'Rumours',
    artist: 'Fleetwood Mac',
    year: 1977,
    genre: 'Pop Rock',
    format: 'vinyl',
    status: 'owned',
    rating: 4,
    notes: 'Edición original de 180g.',
    coverColor: '#1A1A1A',
    condition: 'Muy bueno',
    quality: '',
    coverUrl: '',
    song: '',
    edition: 'Remasterizado 180g',
    createdAt: '2024-03-01T10:00:00Z',
  },
  {
    id: '4',
    title: 'The Dark Side of the Moon',
    artist: 'Pink Floyd',
    year: 1973,
    genre: 'Progressive Rock',
    format: 'vinyl',
    status: 'owned',
    rating: 5,
    notes: 'Primera edición. Sonido increíble.',
    coverColor: '#0D0D0D',
    condition: 'Bueno',
    quality: '',
    coverUrl: '',
    song: '',
    edition: 'Primera edición UK',
    createdAt: '2024-03-10T10:00:00Z',
  },
  {
    id: '5',
    title: 'Nevermind',
    artist: 'Nirvana',
    year: 1991,
    genre: 'Grunge',
    format: 'cassette',
    status: 'owned',
    rating: 4,
    notes: 'Cassette original con el booklet.',
    coverColor: '#3498DB',
    condition: 'Muy bueno',
    quality: '',
    coverUrl: '',
    song: '',
    edition: 'Original DGC Records',
    createdAt: '2024-04-05T10:00:00Z',
  },
  {
    id: '6',
    title: 'Kind of Blue',
    artist: 'Miles Davis',
    year: 1959,
    genre: 'Jazz',
    format: 'vinyl',
    status: 'wishlist',
    rating: 0,
    notes: 'Reedición de 2020. Pendiente de escuchar.',
    coverColor: '#1E3A5F',
    condition: 'Como nuevo',
    quality: '',
    coverUrl: '',
    song: '',
    edition: 'Reedición 2020 Mobile Fidelity',
    createdAt: '2024-05-01T10:00:00Z',
  },
  {
    id: '7',
    title: 'Random Access Memories',
    artist: 'Daft Punk',
    year: 2013,
    genre: 'Electrónica',
    format: 'mp3',
    status: 'owned',
    rating: 4,
    notes: 'Comprado en descarga digital.',
    coverColor: '#C9A227',
    condition: '',
    quality: '320 kbps',
    coverUrl: '',
    song: '',
    edition: '',
    createdAt: '2024-06-01T10:00:00Z',
  },
];

// Normaliza un álbum (datos antiguos o importados) al modelo actual
const legacyStatus: Record<string, Album['status']> = {
  listened: 'owned',
  listening: 'owned',
  wantToListen: 'wishlist',
};

function normalizeAlbum(raw: any): Album | null {
  if (!raw || typeof raw !== 'object' || !raw.title || !raw.artist) return null;
  const format = FORMATS.includes(raw.format) ? raw.format : 'cd';
  const status = STATUSES.includes(raw.status) ? raw.status : legacyStatus[raw.status] ?? 'owned';
  return {
    id: String(raw.id ?? newId()),
    title: String(raw.title),
    artist: String(raw.artist),
    year: Number(raw.year) || 0,
    genre: String(raw.genre ?? ''),
    format,
    status,
    rating: Math.min(5, Math.max(0, Number(raw.rating) || 0)),
    notes: String(raw.notes ?? ''),
    coverColor: String(raw.coverColor ?? '#607D8B'),
    coverUrl: String(raw.coverUrl ?? ''),
    song: String(raw.song ?? ''),
    condition: format === 'mp3' ? '' : String(raw.condition ?? ''),
    quality: format === 'mp3' ? String(raw.quality ?? '') : '',
    edition: String(raw.edition ?? ''),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
}

function normalizeList(list: unknown): Album[] | null {
  if (!Array.isArray(list)) return null;
  return list.map(normalizeAlbum).filter((a): a is Album => a !== null);
}

function newId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function useAlbums() {
  const [albums, setAlbums] = useState<Album[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const list = normalizeList(JSON.parse(stored)) ?? defaultAlbums;
        // Una sola vez: las portadas buscadas antes podían ser de singles; se vuelven
        // a buscar para que sean las del álbum. Las subidas por el usuario se conservan.
        if (!localStorage.getItem(COVERS_V2_KEY)) {
          localStorage.setItem(COVERS_V2_KEY, '1');
          localStorage.removeItem(NO_COVER_KEY);
          return list.map((a) => (a.coverUrl.startsWith('data:') ? a : { ...a, coverUrl: '' }));
        }
        return list;
      } catch {
        return defaultAlbums;
      }
    }
    return defaultAlbums;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(albums));
    } catch {
      alert('No queda espacio en el navegador para guardar la colección. Exporta una copia de seguridad y usa portadas de MusicBrainz en lugar de subidas.');
    }
  }, [albums]);

  // Busca automáticamente, de uno en uno, las portadas de los álbumes que no tienen
  const searchingCovers = useRef(false);
  const [coverPass, setCoverPass] = useState(0);
  useEffect(() => {
    if (searchingCovers.current) return;
    const noCover = readNoCover();
    const pending = albums.filter((a) => !a.coverUrl && noCover[a.id] !== coverKey(a));
    if (!pending.length) return;
    searchingCovers.current = true;
    (async () => {
      let failed = false;
      for (const album of pending) {
        try {
          const url = await findCover(album.title, album.artist);
          if (url) {
            setAlbums((prev) => prev.map((a) => (a.id === album.id && !a.coverUrl ? { ...a, coverUrl: url } : a)));
          } else {
            noCover[album.id] = coverKey(album);
            try {
              localStorage.setItem(NO_COVER_KEY, JSON.stringify(noCover));
            } catch {
              /* sin espacio: se reintentará en la próxima visita */
            }
          }
        } catch {
          failed = true;
          break; // sin conexión o servicio caído: se reintenta en la próxima visita
        }
        await new Promise((r) => setTimeout(r, 1100)); // límite de MusicBrainz: 1 petición/segundo
      }
      searchingCovers.current = false;
      if (!failed) setCoverPass((n) => n + 1); // repasa los añadidos mientras tanto
    })();
  }, [albums, coverPass]);

  const addAlbum = (album: Omit<Album, 'id' | 'createdAt'>) => {
    const newAlbum: Album = {
      ...album,
      id: newId(),
      createdAt: new Date().toISOString(),
    };
    setAlbums((prev) => [newAlbum, ...prev]);
  };

  const updateAlbum = (id: string, updates: Partial<Album>) => {
    setAlbums((prev) => prev.map((a) => (a.id === id ? { ...a, ...updates } : a)));
  };

  const deleteAlbum = (id: string) => {
    setAlbums((prev) => prev.filter((a) => a.id !== id));
  };

  const exportData = () => {
    const data = JSON.stringify(albums, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `midiscotecapp_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = normalizeList(JSON.parse(e.target?.result as string));
        if (!imported) throw new Error();
        if (confirm(`Se importarán ${imported.length} álbumes y se sustituirá la colección actual. ¿Continuar?`)) {
          setAlbums(imported);
        }
      } catch {
        alert('No se pudo importar: el archivo no es una copia de seguridad válida de MiDiscotecapp.');
      }
    };
    reader.readAsText(file);
  };

  return { albums, addAlbum, updateAlbum, deleteAlbum, exportData, importData };
}
