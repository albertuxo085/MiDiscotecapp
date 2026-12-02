import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Disc3,
  Plus,
  Search,
  Filter,
  Star,
  Trash2,
  Edit3,
  X,
  Music2,
  Library,
  Heart,
  ArrowRightLeft,
  ChevronDown,
  SortAsc,
  SortDesc,
  Download,
  Upload,
  Grid3X3,
  AlignJustify,
  Moon,
  Sun,
  ImagePlus,
  Loader2,
} from 'lucide-react';
import { Album, Format, Status, SortBy, SortOrder, ViewMode, FORMATS, STATUSES } from './types';
import { useAlbums } from './useAlbums';
import { searchMusic, imageFileToDataUrl, MusicResult, SearchMode } from './musicbrainz';

const formatLabels: Record<Format, string> = {
  vinyl: 'Vinilo',
  cd: 'CD',
  cassette: 'Cassette',
  mp3: 'MP3',
};

const formatPlurals: Record<Format, string> = {
  vinyl: 'Vinilos',
  cd: 'CDs',
  cassette: 'Cassettes',
  mp3: 'MP3',
};

const formatIcons: Record<Format, string> = {
  vinyl: '💿',
  cd: '💽',
  cassette: '📼',
  mp3: '🎧',
};

const statusLabels: Record<Status, string> = {
  owned: 'En mi colección',
  wishlist: 'Lo quiero',
  lent: 'Prestado',
};

const statusColors: Record<Status, string> = {
  owned: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  wishlist: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  lent: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
};

const statusIcons: Record<Status, React.ReactNode> = {
  owned: <Library size={12} />,
  wishlist: <Heart size={12} />,
  lent: <ArrowRightLeft size={12} />,
};

const conditions = ['Como nuevo', 'Excelente', 'Muy bueno', 'Bueno', 'Aceptable', 'Regular'];
const qualities = ['128 kbps', '192 kbps', '256 kbps', '320 kbps', 'VBR', 'Sin pérdida (FLAC/ALAC)'];
const maxYear = new Date().getFullYear() + 1;

const coverColors = [
  '#E74C3C', '#3498DB', '#2ECC71', '#F39C12', '#9B59B6',
  '#1ABC9C', '#E67E22', '#34495E', '#16A085', '#C0392B',
  '#2980B9', '#27AE60', '#8E44AD', '#D35400', '#2C3E50',
  '#F1C40F', '#E91E63', '#00BCD4', '#795548', '#607D8B',
];

function getRandomColor() {
  return coverColors[Math.floor(Math.random() * coverColors.length)];
}

// Portada: imagen si la hay; si no (o si no carga), el icono del formato
function Cover({ album, emojiClass }: { album: Album; emojiClass: string }) {
  const [failed, setFailed] = useState(false);
  if (album.coverUrl && !failed) {
    return (
      <img
        src={album.coverUrl}
        alt={`Portada de ${album.title}`}
        loading="lazy"
        onError={() => setFailed(true)}
        className="absolute inset-0 w-full h-full object-cover"
      />
    );
  }
  return <div className={`${emojiClass} select-none`}>{formatIcons[album.format]}</div>;
}

// Theme hook
function useTheme() {
  const [isDark, setIsDark] = useState(() => {
    const stored = localStorage.getItem('midiscotecapp_theme');
    if (stored) return stored === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      localStorage.setItem('midiscotecapp_theme', next ? 'dark' : 'light');
      const root = document.documentElement;
      root.classList.toggle('dark', next);
      root.classList.toggle('light', !next);
      root.setAttribute('data-theme', next ? 'dark' : 'light');
      return next;
    });
  };

  return { isDark, toggleTheme };
}

// Album Card Component (Grid View)
function AlbumCard({
  album,
  onEdit,
  onDelete,
}: {
  album: Album;
  onEdit: (album: Album) => void;
  onDelete: (id: string) => void;
}) {
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.3 }}
      className="group relative bg-white dark:bg-gray-800 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 dark:border-gray-700"
    >
      {/* Cover */}
      <div
        className="h-48 relative overflow-hidden flex items-center justify-center"
        style={{ backgroundColor: album.coverColor }}
      >
        <Cover key={album.coverUrl} album={album} emojiClass="text-6xl opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        
        {/* Format badge */}
        <div className="absolute top-3 left-3 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm rounded-full px-3 py-1 text-xs font-semibold">
          {formatLabels[album.format]}
        </div>

        {/* Status badge */}
        <div className={`absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-semibold flex items-center gap-1 ${statusColors[album.status]}`}>
          {statusIcons[album.status]}
          {statusLabels[album.status]}
        </div>

        {/* Actions overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-300 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 pointer-coarse:bg-transparent pointer-coarse:items-end pointer-coarse:justify-end pointer-coarse:p-3">
          <button
            onClick={() => onEdit(album)}
            className="p-2 bg-white/90 rounded-full hover:bg-white transition-colors shadow-lg"
            title="Editar"
          >
            <Edit3 size={16} className="text-gray-700" />
          </button>
          <button
            onClick={() => setShowConfirm(true)}
            className="p-2 bg-white/90 rounded-full hover:bg-white transition-colors shadow-lg"
            title="Eliminar"
          >
            <Trash2 size={16} className="text-red-500" />
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-bold text-lg text-gray-900 dark:text-white truncate">
          {album.title}
        </h3>
        <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
          {album.artist} · {album.year}
        </p>
        <div className="flex items-center justify-between mt-3">
          <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full">
            {album.genre}
          </span>
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={14}
                className={
                  star <= album.rating
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-gray-300 dark:text-gray-600'
                }
              />
            ))}
          </div>
        </div>
        {album.song && (
          <p className="text-xs text-gray-600 dark:text-gray-300 mt-2 truncate">
            🎵 {album.song}
          </p>
        )}
        {album.edition && (
          <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-2 font-medium">
            📋 {album.edition}
          </p>
        )}
        {album.format === 'mp3'
          ? album.quality && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Calidad: {album.quality}
              </p>
            )
          : album.condition && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Estado: {album.condition}
              </p>
            )}
        {album.notes && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 line-clamp-2 italic">
            "{album.notes}"
          </p>
        )}
      </div>

      {/* Delete confirmation */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm flex flex-col items-center justify-center gap-3 p-4 z-10"
          >
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 text-center">
              ¿Eliminar "{album.title}"?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  onDelete(album.id);
                  setShowConfirm(false);
                }}
                className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors"
              >
                Eliminar
              </button>
              <button
                onClick={() => setShowConfirm(false)}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg text-sm font-medium hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// Album List Item Component (List View)
function AlbumListItem({
  album,
  onEdit,
  onDelete,
}: {
  album: Album;
  onEdit: (album: Album) => void;
  onDelete: (id: string) => void;
}) {
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.2 }}
      className="group bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 border border-gray-100 dark:border-gray-700 overflow-hidden"
    >
      <div className="flex items-center gap-4 p-4">
        {/* Mini cover */}
        <div
          className="relative w-14 h-14 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: album.coverColor }}
        >
          <Cover key={album.coverUrl} album={album} emojiClass="text-2xl" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-gray-900 dark:text-white truncate">
              {album.title}
            </h3>
            <span className={`flex-shrink-0 rounded-full px-2 py-0.5 text-xs font-medium flex items-center gap-1 ${statusColors[album.status]}`}>
              {statusIcons[album.status]}
              <span className="hidden sm:inline">{statusLabels[album.status]}</span>
            </span>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
            {album.artist} · {album.year} · {album.genre}
          </p>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">
              {formatLabels[album.format]}
            </span>
            {album.edition && (
              <span className="text-xs text-indigo-600 dark:text-indigo-400 hidden sm:inline">
                {album.edition}
              </span>
            )}
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={12}
                  className={
                    star <= album.rating
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-gray-300 dark:text-gray-600'
                  }
                />
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(album)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Editar"
          >
            <Edit3 size={16} className="text-gray-500 dark:text-gray-400" />
          </button>
          <button
            onClick={() => setShowConfirm(true)}
            className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
            title="Eliminar"
          >
            <Trash2 size={16} className="text-red-400" />
          </button>
        </div>
      </div>

      {/* Delete confirmation */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-gray-100 dark:border-gray-700"
          >
            <div className="flex items-center justify-center gap-3 p-3 bg-red-50 dark:bg-red-900/10">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                ¿Eliminar "{album.title}"?
              </p>
              <button
                onClick={() => {
                  onDelete(album.id);
                  setShowConfirm(false);
                }}
                className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-medium hover:bg-red-600 transition-colors"
              >
                Sí, eliminar
              </button>
              <button
                onClick={() => setShowConfirm(false)}
                className="px-3 py-1.5 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg text-xs font-medium hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
              >
                No
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// Album Form Modal
function AlbumFormModal({
  album,
  onSave,
  onClose,
}: {
  album?: Album | null;
  onSave: (data: Omit<Album, 'id' | 'createdAt'>) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(album?.title || '');
  const [artist, setArtist] = useState(album?.artist || '');
  const [year, setYear] = useState(album?.year || new Date().getFullYear());
  const [genre, setGenre] = useState(album?.genre || '');
  const [format, setFormat] = useState<Format>(album?.format || 'vinyl');
  const [status, setStatus] = useState<Status>(album?.status || 'owned');
  const [quality, setQuality] = useState(album?.quality || '320 kbps');
  const [rating, setRating] = useState(album?.rating || 0);
  const [notes, setNotes] = useState(album?.notes || '');
  const [coverColor, setCoverColor] = useState(album?.coverColor || getRandomColor());
  const [condition, setCondition] = useState(album?.condition || 'Como nuevo');
  const [edition, setEdition] = useState(album?.edition || '');
  const [coverUrl, setCoverUrl] = useState(album?.coverUrl || '');
  const [song, setSong] = useState(album?.song || '');
  const [searchMode, setSearchMode] = useState<SearchMode>('album');
  const [searchText, setSearchText] = useState('');
  const [searchArtist, setSearchArtist] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [results, setResults] = useState<MusicResult[] | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const runSearch = async () => {
    if (!searchText.trim() && !searchArtist.trim()) return;
    setSearching(true);
    setSearchError('');
    try {
      setResults(await searchMusic(searchText, searchArtist, searchMode));
    } catch (err) {
      setResults(null);
      setSearchError(err instanceof Error ? err.message : 'No se pudo buscar ahora mismo.');
    } finally {
      setSearching(false);
    }
  };

  const applyResult = (r: MusicResult) => {
    setTitle(r.title);
    setArtist(r.artist);
    if (r.year) setYear(r.year);
    if (r.genre) setGenre(r.genre);
    if (r.song) setSong(r.song);
    setCoverUrl(r.coverUrl);
    setResults(null);
  };

  const handleCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setCoverUrl(await imageFileToDataUrl(file));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'No se pudo cargar la imagen.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) return;
    onSave({
      title: title.trim(),
      artist: artist.trim(),
      year,
      genre: genre.trim(),
      format,
      status,
      rating,
      notes: notes.trim(),
      coverColor,
      coverUrl,
      song: song.trim(),
      condition: format === 'mp3' ? '' : condition,
      quality: format === 'mp3' ? quality : '',
      edition: edition.trim(),
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {album ? 'Editar álbum' : 'Nuevo álbum'}
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
            >
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Búsqueda de metadatos */}
            <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-indigo-900/10 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Buscar datos del disco</p>
                <div className="flex text-xs rounded-lg overflow-hidden border border-gray-300 dark:border-gray-600">
                  {(['album', 'song'] as SearchMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSearchMode(m)}
                      className={`px-2.5 py-1 ${searchMode === m ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
                    >
                      {m === 'album' ? 'Álbum' : 'Canción'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); runSearch(); } }}
                  placeholder={searchMode === 'album' ? 'Álbum' : 'Canción'}
                  className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  type="text"
                  value={searchArtist}
                  onChange={(e) => setSearchArtist(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); runSearch(); } }}
                  placeholder="Intérprete (opcional)"
                  className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={runSearch}
                  disabled={searching}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium"
                >
                  {searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                  Buscar
                </button>
              </div>
              {searchError && <p className="text-xs text-red-600 dark:text-red-400">{searchError}</p>}
              {results && (
                results.length === 0 ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">Sin resultados. Prueba con otras palabras o añade el intérprete.</p>
                ) : (
                  <ul className="max-h-60 overflow-y-auto divide-y divide-gray-200 dark:divide-gray-700 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                    {results.map((r) => (
                      <li key={r.key}>
                        <button
                          type="button"
                          onClick={() => applyResult(r)}
                          className="w-full flex items-center gap-3 p-2 text-left hover:bg-indigo-50 dark:hover:bg-gray-700"
                        >
                          <div className="relative w-10 h-10 rounded bg-gray-200 dark:bg-gray-700 overflow-hidden flex-shrink-0">
                            <img
                              src={r.coverUrl}
                              alt=""
                              loading="lazy"
                              onError={(e) => { e.currentTarget.style.display = 'none'; }}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                              {r.song ? `${r.song} · ` : ''}{r.title}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                              {[r.artist, r.year || '', r.type, r.genre].filter(Boolean).join(' · ')}
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )
              )}
              <p className="text-[11px] text-gray-400">Datos de MusicBrainz (portadas de Cover Art Archive) o, si no responde, de iTunes.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Título *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nombre del álbum"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Artista *
              </label>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Nombre del artista o banda"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Canción destacada
              </label>
              <input
                type="text"
                value={song}
                onChange={(e) => setSong(e.target.value)}
                placeholder="Opcional"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Año
                </label>
                <input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(parseInt(e.target.value) || 0)}
                  min="1900"
                  max={maxYear}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Género
                </label>
                <input
                  type="text"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  placeholder="Rock, Jazz, Pop..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Formato
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as Format)}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                >
                  {FORMATS.map((f) => (
                    <option key={f} value={f}>{formatIcons[f]} {formatLabels[f]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Situación
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Status)}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>{statusLabels[st]}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {format === 'mp3' ? 'Calidad' : 'Estado físico'}
                </label>
                {format === 'mp3' ? (
                  <select
                    value={quality}
                    onChange={(e) => setQuality(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  >
                    {qualities.map((q) => (
                      <option key={q} value={q}>{q}</option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                  >
                    {conditions.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Edición
                </label>
                <input
                  type="text"
                  value={edition}
                  onChange={(e) => setEdition(e.target.value)}
                  placeholder="Ej: Primera edición, Deluxe..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Puntuación
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star === rating ? 0 : star)}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      size={24}
                      className={
                        star <= rating
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-gray-300 dark:text-gray-600'
                      }
                    />
                  </button>
                ))}
                {rating > 0 && (
                  <span className="ml-2 text-sm text-gray-500">{rating}/5</span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Portada
              </label>
              <div className="flex items-center gap-3">
                <div
                  className="relative w-20 h-20 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: coverColor }}
                >
                  {coverUrl ? (
                    <img src={coverUrl} alt="Portada" className="absolute inset-0 w-full h-full object-cover" />
                  ) : (
                    <span className="text-3xl">{formatIcons[format]}</span>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    <ImagePlus size={16} />
                    Subir mi portada
                  </button>
                  {coverUrl && (
                    <button
                      type="button"
                      onClick={() => setCoverUrl('')}
                      className="text-xs text-red-500 hover:underline text-left"
                    >
                      Quitar portada
                    </button>
                  )}
                </div>
                <input ref={coverInputRef} type="file" accept="image/*" onChange={handleCoverFile} className="hidden" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Color de fondo (si no hay portada)
              </label>
              <div className="flex flex-wrap gap-2">
                {coverColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setCoverColor(color)}
                    className={`w-7 h-7 rounded-full transition-all ${
                      coverColor === color
                        ? 'ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-gray-800 scale-110'
                        : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Notas personales
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={format === 'mp3' ? 'Dónde lo tienes guardado, de dónde lo descargaste...' : 'Notas sobre tu copia, dónde lo compraste...'}
                rows={3}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition-colors shadow-lg shadow-indigo-500/25"
              >
                {album ? 'Guardar cambios' : 'Añadir a la colección'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
}

// Stats Component
const formatStatColors: Record<Format, string> = {
  vinyl: 'text-purple-600 dark:text-purple-400',
  cd: 'text-blue-600 dark:text-blue-400',
  cassette: 'text-amber-600 dark:text-amber-400',
  mp3: 'text-teal-600 dark:text-teal-400',
};

function StatBox({ value, label, color }: { value: string | number; label: string; color: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-3 text-center border border-gray-100 dark:border-gray-700">
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
    </div>
  );
}

function Stats({ albums }: { albums: Album[] }) {
  const owned = albums.filter((a) => a.status !== 'wishlist');
  const wishlist = albums.length - owned.length;
  const rated = albums.filter((a) => a.rating > 0);
  const avgRating = rated.length > 0
    ? (rated.reduce((sum, a) => sum + a.rating, 0) / rated.length).toFixed(1)
    : '—';

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
      <StatBox value={owned.length} label="En colección" color="text-indigo-600 dark:text-indigo-400" />
      {FORMATS.map((f) => (
        <StatBox
          key={f}
          value={owned.filter((a) => a.format === f).length}
          label={`${formatIcons[f]} ${formatPlurals[f]}`}
          color={formatStatColors[f]}
        />
      ))}
      <StatBox value={wishlist} label="❤️ Lo quiero" color="text-rose-600 dark:text-rose-400" />
      <StatBox value={avgRating} label="⭐ Media" color="text-gray-700 dark:text-gray-300" />
    </div>
  );
}

// Main App
export default function App() {
  const { albums, addAlbum, updateAlbum, deleteAlbum, exportData, importData } = useAlbums();
  const { isDark, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<Format | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<Status | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortBy>('createdAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [showForm, setShowForm] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredAlbums = albums
    .filter((album) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        [album.title, album.artist, album.genre, album.edition, album.notes, album.song]
          .some((field) => field.toLowerCase().includes(q));
      const matchesFormat = formatFilter === 'all' || album.format === formatFilter;
      const matchesStatus = statusFilter === 'all' || album.status === statusFilter;
      return matchesSearch && matchesFormat && matchesStatus;
    })
    .sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'artist':
          comparison = a.artist.localeCompare(b.artist);
          break;
        case 'year':
          comparison = a.year - b.year;
          break;
        case 'rating':
          comparison = a.rating - b.rating;
          break;
        case 'createdAt':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const handleSave = (data: Omit<Album, 'id' | 'createdAt'>) => {
    if (editingAlbum) {
      updateAlbum(editingAlbum.id, data);
    } else {
      addAlbum(data);
    }
    setShowForm(false);
    setEditingAlbum(null);
  };

  const handleEdit = (album: Album) => {
    setEditingAlbum(album);
    setShowForm(true);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      importData(file);
      e.target.value = '';
    }
  };

  return (
    <div className={isDark ? 'dark' : ''}>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/25">
                  <Disc3 size={22} className="text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                    MiDiscotecapp
                  </h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Vinilos, CDs, cassettes y MP3
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {/* Theme toggle */}
                <button
                  onClick={toggleTheme}
                  className="p-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                  title={isDark ? 'Modo claro' : 'Modo oscuro'}
                >
                  {isDark ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-gray-500" />}
                </button>
                {/* Add button */}
                <button
                  onClick={() => {
                    setEditingAlbum(null);
                    setShowForm(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition-all shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40"
                  aria-label="Añadir álbum"
                >
                  <Plus size={18} />
                  <span className="hidden sm:inline">Añadir</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
          {/* Stats */}
          <Stats albums={albums} />

          {/* Search and Filters */}
          <div className="space-y-3">
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por título, artista, género o notas..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all ${
                  showFilters
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400'
                    : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-gray-400'
                }`}
              >
                <Filter size={18} />
                <ChevronDown
                  size={14}
                  className={`transition-transform ${showFilters ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {/* Filter panel */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Formato
                        </label>
                        <select
                          value={formatFilter}
                          onChange={(e) => setFormatFilter(e.target.value as Format | 'all')}
                          className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="all">Todos los formatos</option>
                          {FORMATS.map((f) => (
                            <option key={f} value={f}>{formatIcons[f]} {formatPlurals[f]}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Situación
                        </label>
                        <select
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value as Status | 'all')}
                          className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="all">Todas</option>
                          {STATUSES.map((st) => (
                            <option key={st} value={st}>{statusLabels[st]}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                          Ordenar por
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as SortBy)}
                            className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            <option value="createdAt">Fecha añadido</option>
                            <option value="title">Título</option>
                            <option value="artist">Artista</option>
                            <option value="year">Año</option>
                            <option value="rating">Puntuación</option>
                          </select>
                          <button
                            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                            className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                          >
                            {sortOrder === 'asc' ? <SortAsc size={16} /> : <SortDesc size={16} />}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Toolbar: View mode + Import/Export + Results count */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {filteredAlbums.length} {filteredAlbums.length === 1 ? 'álbum' : 'álbumes'}
              {searchQuery && ` para "${searchQuery}"`}
            </p>
            <div className="flex items-center gap-2">
              {/* View mode toggle */}
              <div className="flex border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
                      : 'bg-white dark:bg-gray-800 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                  title="Vista cuadrícula"
                >
                  <Grid3X3 size={16} />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 transition-colors ${
                    viewMode === 'list'
                      ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
                      : 'bg-white dark:bg-gray-800 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                  title="Vista lista"
                >
                  <AlignJustify size={16} />
                </button>
              </div>
              {/* Export */}
              <button
                onClick={exportData}
                className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                title="Exportar colección"
              >
                <Download size={16} />
              </button>
              {/* Import */}
              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                title="Importar colección"
              >
                <Upload size={16} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </div>
          </div>

          {/* Album Grid or List */}
          {filteredAlbums.length > 0 ? (
            viewMode === 'grid' ? (
              <motion.div
                layout
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
              >
                <AnimatePresence mode="popLayout">
                  {filteredAlbums.map((album) => (
                    <AlbumCard
                      key={album.id}
                      album={album}
                      onEdit={handleEdit}
                      onDelete={deleteAlbum}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            ) : (
              <motion.div layout className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {filteredAlbums.map((album) => (
                    <AlbumListItem
                      key={album.id}
                      album={album}
                      onEdit={handleEdit}
                      onDelete={deleteAlbum}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            )
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                <Music2 size={32} className="text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-1">
                No se encontraron álbumes
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                {albums.length === 0
                  ? '¡Empieza a añadir música a tu colección!'
                  : 'Prueba a cambiar los filtros de búsqueda'}
              </p>
              {albums.length === 0 && (
                <button
                  onClick={() => setShowForm(true)}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition-colors"
                >
                  <Plus size={18} />
                  Añadir primer álbum
                </button>
              )}
            </motion.div>
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-gray-200 dark:border-gray-700 mt-12">
          <div className="max-w-7xl mx-auto px-4 py-6 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              🎵 MiDiscotecapp — Tu colección de música en un solo lugar
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Vinilos · CDs · Cassettes · MP3
            </p>
          </div>
        </footer>

        {/* Form Modal */}
        <AnimatePresence>
          {showForm && (
            <AlbumFormModal
              album={editingAlbum}
              onSave={handleSave}
              onClose={() => {
                setShowForm(false);
                setEditingAlbum(null);
              }}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
