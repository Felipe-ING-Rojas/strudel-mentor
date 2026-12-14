export interface MentorStep {
  explicacion: string;
  codigo_acumulado: string;
  linea_nueva: number;
}

export interface MentorResponse {
  pasos: MentorStep[];
}

export type LearningMode = 'fast' | 'auto' | 'manual';

export interface ChatMessage {
  id: string;
  role: 'user' | 'mentor' | 'error' | 'system';
  content: string;
  timestamp: number;
  stepIndex?: number;
  totalSteps?: number;
  highlightedLine?: number;
}

export type EngineStatus = 'idle' | 'loading' | 'playing' | 'error';

export interface ConversationTurn {
  role: 'user' | 'model';
  text: string;
}

/* ===========================
 * Multimodel LLM Provider Types
 * =========================== */

export type LlmProviderId = 'gemini' | 'openai-compatible' | 'ollama' | 'lm-studio';

export interface LlmProviderConfig {
  provider: LlmProviderId;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export interface LlmConnectionTestResult {
  ok: boolean;
  message: string;
  availableModels: string[];
  modelFound?: boolean;
}

/* ===========================
 * Local Favorites Library Types
 * =========================== */

export const FAVORITES_STORAGE_KEY = 'strudel_mentor_favorites_v1';

export type FavoriteCategory =
  | 'Batería'
  | 'Bajo'
  | 'Melodía'
  | 'Pista Completa'
  | 'Efectos';

export interface FavoriteSnippet {
  id: string;
  title: string;
  code: string;
  category: FavoriteCategory;
  tags: string[];
  bpm?: number;
  createdAt: number;
  updatedAt: number;
}

export interface FavoritesStoreV1 {
  version: 1;
  items: FavoriteSnippet[];
}

/* ===========================
 * Audio Telemetry (UI-safe, no AudioContext exposed)
 * =========================== */

export interface AudioVisualMetrics {
  bins: Uint8Array;
  rms: number;
  cycle: number;
  cyclePhase: number;
  beat: number;
}

export interface StrudelWidgetConfig {
  type: string;
  from: number;
  to: number;
  id?: string;
  value?: string | number;
  min?: number;
  max?: number;
  step?: number;
}

export interface MasterclassPreset {
  id: string;
  title: string;
  artistInspiration: string;
  genre: string;
  bpm: number;
  summary: string;
  pasos: MentorStep[];
}
