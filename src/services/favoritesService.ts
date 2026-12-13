import {
  FAVORITES_STORAGE_KEY,
  type FavoriteCategory,
  type FavoriteSnippet,
  type FavoritesStoreV1,
} from '../types/mentor';

export const FAVORITE_CATEGORIES: FavoriteCategory[] = [
  'Batería',
  'Bajo',
  'Melodía',
  'Pista Completa',
  'Efectos',
];

const VALID_CATEGORIES = new Set<string>(FAVORITE_CATEGORIES);

function createSnippetId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `fav-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeCategory(raw: unknown): FavoriteCategory {
  if (typeof raw === 'string' && VALID_CATEGORIES.has(raw)) {
    return raw as FavoriteCategory;
  }
  // Map legacy/English keys cleanly if imported from external JSON
  const lower = typeof raw === 'string' ? raw.toLowerCase() : '';
  if (lower.includes('drum') || lower.includes('bater') || lower.includes('sample')) {
    return 'Batería';
  }
  if (lower.includes('bass') || lower.includes('bajo')) {
    return 'Bajo';
  }
  if (lower.includes('melod') || lower.includes('synth') || lower.includes('chord')) {
    return 'Melodía';
  }
  if (lower.includes('fx') || lower.includes('efect')) {
    return 'Efectos';
  }
  return 'Pista Completa';
}

function sanitizeSnippet(raw: unknown): FavoriteSnippet | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;

  const title = typeof candidate.title === 'string' ? candidate.title.trim() : '';
  const code =
    typeof candidate.code === 'string'
      ? candidate.code.replace(/\r\n/g, '\n').trim()
      : '';

  if (!title || !code) return null;

  const id =
    typeof candidate.id === 'string' && candidate.id.trim()
      ? candidate.id.trim()
      : createSnippetId();

  const tags = Array.isArray(candidate.tags)
    ? candidate.tags
        .filter((t): t is string => typeof t === 'string')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10)
    : [];

  const bpmValue =
    typeof candidate.bpm === 'number' && Number.isFinite(candidate.bpm)
      ? Math.min(200, Math.max(60, Math.round(candidate.bpm)))
      : undefined;

  const now = Date.now();
  const createdAt =
    typeof candidate.createdAt === 'number' && Number.isFinite(candidate.createdAt)
      ? candidate.createdAt
      : now;
  const updatedAt =
    typeof candidate.updatedAt === 'number' && Number.isFinite(candidate.updatedAt)
      ? candidate.updatedAt
      : createdAt;

  return {
    id,
    title,
    code,
    category: normalizeCategory(candidate.category),
    tags,
    bpm: bpmValue,
    createdAt,
    updatedAt,
  };
}

export function loadFavorites(): FavoriteSnippet[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !('items' in parsed) ||
      !Array.isArray((parsed as { items: unknown }).items)
    ) {
      return [];
    }
    return (parsed as { items: unknown[] }).items
      .map(sanitizeSnippet)
      .filter((item): item is FavoriteSnippet => item !== null);
  } catch {
    return [];
  }
}

export function saveFavorites(items: FavoriteSnippet[]): void {
  const payload: FavoritesStoreV1 = {
    version: 1,
    items,
  };
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function createFavoriteSnippet(input: {
  title: string;
  code: string;
  category: FavoriteCategory;
  tags: string[];
  bpm?: number;
}): FavoriteSnippet {
  const now = Date.now();
  return {
    id: createSnippetId(),
    title: input.title.trim(),
    code: input.code.replace(/\r\n/g, '\n').trim(),
    category: input.category,
    tags: input.tags.map((t) => t.trim()).filter(Boolean),
    bpm: input.bpm,
    createdAt: now,
    updatedAt: now,
  };
}

export function serializeFavoritesExport(items: FavoriteSnippet[]): string {
  const store: FavoritesStoreV1 = {
    version: 1,
    items,
  };
  return JSON.stringify(store, null, 2);
}

export function parseFavoritesImport(rawJson: string): {
  items: FavoriteSnippet[];
  error?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      items: [],
      error: 'El archivo no contiene un JSON válido.',
    };
  }

  let candidateList: unknown[] = [];
  if (Array.isArray(parsed)) {
    candidateList = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    'items' in parsed &&
    Array.isArray((parsed as { items: unknown }).items)
  ) {
    candidateList = (parsed as { items: unknown[] }).items;
  } else {
    return {
      items: [],
      error: 'Estructura inválida: se esperaba un respaldo con { "version": 1, "items": [...] }.',
    };
  }

  const sanitized = candidateList
    .map(sanitizeSnippet)
    .filter((item): item is FavoriteSnippet => item !== null);

  if (sanitized.length === 0) {
    return {
      items: [],
      error: 'No se encontraron favoritos válidos dentro del archivo JSON.',
    };
  }

  return { items: sanitized };
}

function stripLeadingComments(code: string): string {
  return code
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n')
    .trim();
}

function extractLayerExpression(snippetCode: string): string {
  const cleaned = stripLeadingComments(snippetCode);
  const stackMatch = cleaned.match(/^stack\s*\(([\s\S]*)\)$/);
  if (stackMatch && stackMatch[1]) {
    return stackMatch[1].trim().replace(/,\s*$/, '');
  }
  return cleaned;
}

function indentBlock(text: string, spaces = '  '): string {
  return text
    .split('\n')
    .map((line) => (line.trim() ? `${spaces}${line.trim()}` : ''))
    .filter(Boolean)
    .join('\n');
}

/**
 * Inserts a favorite snippet as a new layer inside an existing `stack(...)` expression,
 * or wraps both the current code and the snippet inside a fresh `stack(...)`.
 */
export function insertSnippetIntoStack(currentCode: string, snippetCode: string): string {
  const trimmedCurrent = currentCode.trim();
  const newLayer = extractLayerExpression(snippetCode);

  if (!trimmedCurrent) {
    return snippetCode.trim();
  }
  if (!newLayer) {
    return trimmedCurrent;
  }

  const stackStart = trimmedCurrent.search(/\bstack\s*\(/);
  if (stackStart !== -1) {
    const openParenIdx = trimmedCurrent.indexOf('(', stackStart);
    let depth = 0;
    let inString: '"' | "'" | '`' | null = null;
    let escaped = false;
    let closeParenIdx = -1;

    for (let i = openParenIdx; i < trimmedCurrent.length; i++) {
      const ch = trimmedCurrent[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (inString) {
        if (ch === '\\') {
          escaped = true;
        } else if (ch === inString) {
          inString = null;
        }
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        inString = ch;
      } else if (ch === '(') {
        depth += 1;
      } else if (ch === ')') {
        depth -= 1;
        if (depth === 0) {
          closeParenIdx = i;
          break;
        }
      }
    }

    if (closeParenIdx !== -1) {
      const beforeClose = trimmedCurrent.slice(0, closeParenIdx).trimEnd();
      const afterClose = trimmedCurrent.slice(closeParenIdx);
      const innerContent = trimmedCurrent.slice(openParenIdx + 1, closeParenIdx).trim();
      const needsComma = innerContent.length > 0 && !beforeClose.endsWith(',');
      const separator = needsComma ? ',\n' : '\n';
      return `${beforeClose}${separator}${indentBlock(newLayer)}\n${afterClose}`;
    }
  }

  const existingExpr = stripLeadingComments(trimmedCurrent);
  if (!existingExpr) {
    return snippetCode.trim();
  }

  return `stack(\n${indentBlock(existingExpr)},\n${indentBlock(newLayer)}\n)`;
}
