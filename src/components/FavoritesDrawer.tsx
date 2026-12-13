import { type ChangeEvent, type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Download,
  FolderOpen,
  Layers,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  FAVORITE_CATEGORIES,
  parseFavoritesImport,
  serializeFavoritesExport,
} from '../services/favoritesService';
import type { FavoriteCategory, FavoriteSnippet } from '../types/mentor';

export interface FavoritesDrawerProps {
  isOpen: boolean;
  favorites: FavoriteSnippet[];
  currentCode: string;
  currentBpm: number;
  onClose: () => void;
  onSaveFavorite: (input: {
    title: string;
    code: string;
    category: FavoriteCategory;
    tags: string[];
    bpm: number;
  }) => void;
  onDeleteFavorite: (id: string) => void;
  onLoadFavorite: (snippet: FavoriteSnippet) => void;
  onInsertFavoriteIntoStack: (snippet: FavoriteSnippet) => void;
  onImportFavorites: (incoming: FavoriteSnippet[]) => void;
}

function formatDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function FavoritesDrawer({
  isOpen,
  favorites,
  currentCode,
  currentBpm,
  onClose,
  onSaveFavorite,
  onDeleteFavorite,
  onLoadFavorite,
  onInsertFavoriteIntoStack,
  onImportFavorites,
}: FavoritesDrawerProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<FavoriteCategory>('Pista Completa');
  const [tagsInput, setTagsInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<
    FavoriteCategory | 'Todas'
  >('Todas');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredFavorites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return favorites.filter((item) => {
      if (activeCategoryFilter !== 'Todas' && item.category !== activeCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [favorites, searchQuery, activeCategoryFilter]);

  if (!isOpen) return null;

  const handleSaveSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanCode = currentCode.trim();
    if (!cleanTitle) {
      setFeedback({ type: 'error', text: 'Escribe un título para el favorito.' });
      return;
    }
    if (!cleanCode) {
      setFeedback({
        type: 'error',
        text: 'El editor está vacío; escribe o genera código antes de guardar.',
      });
      return;
    }

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    onSaveFavorite({
      title: cleanTitle,
      code: cleanCode,
      category,
      tags: parsedTags,
      bpm: currentBpm,
    });

    setTitle('');
    setTagsInput('');
    setFeedback({
      type: 'success',
      text: `"${cleanTitle}" guardado en tu biblioteca local.`,
    });
  };

  const handleExportJson = () => {
    if (favorites.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Aún no tienes favoritos guardados para exportar.',
      });
      return;
    }

    const json = serializeFavoritesExport(favorites);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `strudel-mentor-favoritos-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    setFeedback({
      type: 'success',
      text: `Exportados ${favorites.length} favoritos a JSON.`,
    });
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseFavoritesImport(text);
      if (result.error) {
        setFeedback({ type: 'error', text: result.error });
        return;
      }

      onImportFavorites(result.items);
      setFeedback({
        type: 'success',
        text: `Importados ${result.items.length} favoritos correctamente.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'No se pudo leer el archivo seleccionado.',
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="favorites-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-full max-w-md flex-col border-l border-zinc-800 bg-zinc-950 shadow-2xl">
        {/* Drawer Header */}
        <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-300">
              <Bookmark className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="favorites-drawer-title"
                className="text-sm font-semibold text-zinc-100"
              >
                Biblioteca de Favoritos
              </h2>
              <p className="text-[11px] text-zinc-400">
                {favorites.length}{' '}
                {favorites.length === 1 ? 'patrón guardado' : 'patrones guardados'} en localStorage
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar biblioteca de favoritos"
            className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Save Current Editor Code Form */}
        <form
          onSubmit={handleSaveSubmit}
          className="border-b border-zinc-800 bg-zinc-900/40 p-4"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wide text-zinc-300 uppercase">
              Guardar código actual del editor
            </span>
            <span className="font-mono text-[10px] text-zinc-500">
              {currentBpm} BPM
            </span>
          </div>

          <div className="space-y-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título (ej. Groove Lo-Fi con Rimshot)"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FavoriteCategory)}
                aria-label="Categoría del favorito"
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
              >
                {FAVORITE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Etiquetas (lofi, chill, 808)"
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={!currentCode.trim()}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Guardar en Favoritos</span>
            </button>
          </div>
        </form>

        {/* Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`flex items-center justify-between gap-2 border-b px-4 py-2 text-xs ${
              feedback.type === 'success'
                ? 'border-emerald-500/20 bg-emerald-950/30 text-emerald-300'
                : 'border-rose-500/30 bg-rose-950/40 text-rose-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Cerrar notificación"
              className="cursor-pointer rounded p-0.5 opacity-80 hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Search, Category Filter & JSON Import/Export */}
        <div className="space-y-2.5 border-b border-zinc-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por título, código o etiqueta..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 pr-2.5 pl-8 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleExportJson}
              title="Exportar biblioteca a JSON"
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Importar respaldo JSON"
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:border-cyan-500/40 hover:text-cyan-300"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Importar</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {(['Todas', ...FAVORITE_CATEGORIES] as const).map((cat) => {
              const active = activeCategoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategoryFilter(cat)}
                  className={`cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                    active
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                      : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Favorites List */}
        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4">
          {filteredFavorites.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-6 text-center">
              <p className="text-xs font-medium text-zinc-300">
                {favorites.length === 0
                  ? 'Todavía no has guardado ningún favorito'
                  : 'No hay coincidencias para este filtro'}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500">
                {favorites.length === 0
                  ? 'Guarda tus mejores baterías, bajos o pistas completas para reutilizarlas o combinarlas en stack(...).'
                  : 'Prueba otra búsqueda o cambia la categoría seleccionada.'}
              </p>
            </div>
          ) : (
            filteredFavorites.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 transition hover:border-zinc-700"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-xs font-semibold text-zinc-100">
                      {item.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-400">
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-medium text-amber-300">
                        {item.category}
                      </span>
                      {item.bpm && (
                        <span className="font-mono text-zinc-400">{item.bpm} BPM</span>
                      )}
                      <span>·</span>
                      <span>{formatDate(item.createdAt)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteFavorite(item.id)}
                    aria-label={`Eliminar favorito ${item.title}`}
                    title="Eliminar favorito"
                    className="cursor-pointer rounded p-1 text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {item.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    <Tag className="h-3 w-3 text-zinc-500" />
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <pre className="mt-2 max-h-24 overflow-auto rounded-lg border border-zinc-800/80 bg-zinc-950 p-2 font-mono text-[11px] leading-relaxed text-zinc-300">
                  {item.code}
                </pre>

                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onLoadFavorite(item);
                      onClose();
                    }}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    <span>Cargar en editor</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onInsertFavoriteIntoStack(item);
                      onClose();
                    }}
                    title="Insertar como nueva capa dentro del stack(...) actual"
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>+ Capa en stack</span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
