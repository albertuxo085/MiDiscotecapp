import { useState, useEffect } from 'react';
import { Album } from './types';

const STORAGE_KEY = 'midiscotecapp_albums';

const defaultAlbums: Album[] = [
  {
    id: '1',
    title: 'Abbey Road',
    artist: 'The Beatles',
    year: 1969,
    genre: 'Rock',
    format: 'vinyl',
    status: 'listened',
    rating: 5,
    notes: 'Un clásico imprescindible. La cara B es perfecta.',
    coverColor: '#4A90D9',
    condition: 'Excelente',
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
    status: 'listened',
    rating: 5,
    notes: 'Obra maestra del rock alternativo.',
    coverColor: '#2C3E50',
    condition: 'Como nuevo',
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
    status: 'listened',
    rating: 4,
    notes: 'Edición original de 180g.',
    coverColor: '#1A1A1A',
    condition: 'Muy bueno',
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
    status: 'listened',
    rating: 5,
    notes: 'Primera edición. Sonido increíble.',
    coverColor: '#0D0D0D',
    condition: 'Bueno',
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
    status: 'listening',
    rating: 4,
    notes: 'Cassette original con el booklet.',
    coverColor: '#3498DB',
    condition: 'Muy bueno',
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
    status: 'wantToListen',
    rating: 0,
    notes: 'Reedición de 2020. Pendiente de escuchar.',
    coverColor: '#1E3A5F',
    condition: 'Como nuevo',
    edition: 'Reedición 2020 Mobile Fidelity',
    createdAt: '2024-05-01T10:00:00Z',
  },
];

export function useAlbums() {
  const [albums, setAlbums] = useState<Album[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return defaultAlbums;
      }
    }
    return defaultAlbums;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(albums));
  }, [albums]);

  const addAlbum = (album: Omit<Album, 'id' | 'createdAt'>) => {
    const newAlbum: Album = {
      ...album,
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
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
        const imported = JSON.parse(e.target?.result as string);
        if (Array.isArray(imported)) {
          setAlbums(imported);
        }
      } catch {
        alert('Error al importar: archivo no válido');
      }
    };
    reader.readAsText(file);
  };

  return { albums, addAlbum, updateAlbum, deleteAlbum, exportData, importData };
}
