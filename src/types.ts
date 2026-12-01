export type Format = 'vinyl' | 'cd' | 'cassette';
export type Status = 'listening' | 'listened' | 'wantToListen';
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
  condition: string; // estado físico del disco
  edition: string; // edición especial
  createdAt: string;
}

export type SortBy = 'title' | 'artist' | 'year' | 'createdAt' | 'rating';
export type SortOrder = 'asc' | 'desc';
