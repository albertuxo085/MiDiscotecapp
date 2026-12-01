export type Format = 'vinyl' | 'cd' | 'cassette';
export type Status = 'listening' | 'listened' | 'wantToListen';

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
  createdAt: string;
}

export type SortBy = 'title' | 'artist' | 'year' | 'createdAt' | 'rating';
export type SortOrder = 'asc' | 'desc';
