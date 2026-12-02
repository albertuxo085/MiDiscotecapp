export type Format = 'vinyl' | 'cd' | 'cassette' | 'mp3';
export type Status = 'owned' | 'wishlist' | 'lent';
export type ViewMode = 'grid' | 'list';

export interface Album {
  id: string;
  title: string;
  artist: string;
  year: number;
  genre: string;
  format: Format;
  status: Status;
  rating: number; // 0-5
  notes: string;
  coverColor: string;
  coverUrl: string; // portada: URL de Cover Art Archive o imagen subida (data URL)
  song: string; // canción destacada
  condition: string; // estado físico (vinilo, CD, cassette)
  quality: string; // calidad del archivo (MP3)
  edition: string; // edición especial
  createdAt: string;
}

export type SortBy = 'title' | 'artist' | 'year' | 'createdAt' | 'rating';
export type SortOrder = 'asc' | 'desc';

export const FORMATS: Format[] = ['vinyl', 'cd', 'cassette', 'mp3'];
export const STATUSES: Status[] = ['owned', 'wishlist', 'lent'];
