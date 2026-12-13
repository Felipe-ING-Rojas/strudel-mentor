import {
  STRUDEL_SYSTEM_PROMPT,
  buildUserPromptWithContext,
} from '../prompts/strudelSystemPrompt';
import type {
  ConversationTurn,
  LlmConnectionTestResult,
  LlmProviderConfig,
  LlmProviderId,
  MentorResponse,
  MentorStep,
} from '../types/mentor';

export const LLM_CONFIG_STORAGE_KEY = 'strudel_mentor_llm_config_v1';
const LEGACY_GEMINI_KEY_STORAGE = 'strudel-mentor:gemini-api-key';

export interface LlmProviderPreset {
  id: LlmProviderId;
  label: string;
  description: string;
  defaultBaseUrl: string;
  defaultModel: string;
  requiresApiKey: boolean;
  isLocal: boolean;
  suggestedModels: string[];
}

export const LLM_PROVIDER_PRESETS: Record<LlmProviderId, LlmProviderPreset> = {
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    description: 'API oficial de Google Gemini con esquema JSON nativo',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-3.5-flash-lite',
    requiresApiKey: true,
    isLocal: false,
    suggestedModels: ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-pro'],
  },
  'openai-compatible': {
    id: 'openai-compatible',
    label: 'OpenAI-Compatible',
    description: 'OpenAI, Groq, OpenRouter, DeepSeek o cualquier API /v1',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    requiresApiKey: true,
    isLocal: false,
    suggestedModels: [
      'gpt-4o-mini',
      'llama-3.3-70b-versatile',
      'deepseek-chat',
      'anthropic/claude-3.5-sonnet',
    ],
  },
  ollama: {
    id: 'ollama',
    label: 'Ollama Local',
    description: 'Modelos locales en tu equipo sin API Key (puerto 11434)',
    defaultBaseUrl: 'http://localhost:11434/v1',
    defaultModel: 'qwen2.5-coder:7b',
    requiresApiKey: false,
    isLocal: true,
    suggestedModels: ['qwen2.5-coder:7b', 'llama3.2', 'mistral', 'gemma3:4b'],
  },
  'lm-studio': {
    id: 'lm-studio',
    label: 'LM Studio',
    description: 'Servidor local de LM Studio sin API Key (puerto 1234)',
    defaultBaseUrl: 'http://localhost:1234/v1',
    defaultModel: 'local-model',
    requiresApiKey: false,
    isLocal: true,
    suggestedModels: ['local-model', 'qwen2.5-coder-7b-instruct', 'llama-3.2-3b-instruct'],
  },
};

export const OPENAI_QUICK_ENDPOINTS: Array<{
  label: string;
  baseUrl: string;
  model: string;
}> = [
  { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  {
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
  },
  {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'google/gemini-2.5-flash',
  },
  { label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
];

export class LlmMentorError extends Error {
  readonly code:
    | 'MISSING_API_KEY'
    | 'INVALID_CONFIG'
    | 'AUTH'
    | 'RATE_LIMIT'
    | 'NETWORK'
    | 'PARSE'
    | 'API';

  constructor(
    message: string,
    code:
      | 'MISSING_API_KEY'
      | 'INVALID_CONFIG'
      | 'AUTH'
      | 'RATE_LIMIT'
      | 'NETWORK'
      | 'PARSE'
      | 'API',
  ) {
    super(message);
    this.name = 'LlmMentorError';
    this.code = code;
  }
}

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    pasos: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          explicacion: { type: 'STRING' },
          codigo_acumulado: { type: 'STRING' },
          linea_nueva: { type: 'INTEGER' },
        },
        required: ['explicacion', 'codigo_acumulado', 'linea_nueva'],
      },
    },
  },
  required: ['pasos'],
};

const HASKELL_TIDAL_PATTERN =
  /(?:^|\n)\s*d[1-9]\s*\$|\s#\s|(?:^|\n)\s*--\s|\b(?:xfade|clutch|jumpIn|interpolate)\b/;

function containsForbiddenHaskellSyntax(code: string): boolean {
  return HASKELL_TIDAL_PATTERN.test(code);
}

function stripMarkdownCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  return trimmed;
}

function extractJsonObject(raw: string): string {
  const cleaned = stripMarkdownCodeFences(raw);
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function isValidProviderId(value: unknown): value is LlmProviderId {
  return (
    value === 'gemini' ||
    value === 'openai-compatible' ||
    value === 'ollama' ||
    value === 'lm-studio'
  );
}

export function getDefaultConfigForProvider(provider: LlmProviderId): LlmProviderConfig {
  const preset = LLM_PROVIDER_PRESETS[provider];
  return {
    provider,
    baseUrl: preset.defaultBaseUrl,
    model: preset.defaultModel,
    apiKey: '',
  };
}

export function loadLlmConfig(): LlmProviderConfig {
  try {
    const raw = window.localStorage.getItem(LLM_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LlmProviderConfig>;
      const provider: LlmProviderId = isValidProviderId(parsed.provider)
        ? parsed.provider
        : 'gemini';
      const preset = LLM_PROVIDER_PRESETS[provider];
      return {
        provider,
        baseUrl:
          typeof parsed.baseUrl === 'string' && parsed.baseUrl.trim()
            ? parsed.baseUrl.trim()
            : preset.defaultBaseUrl,
        model:
          typeof parsed.model === 'string' && parsed.model.trim()
            ? parsed.model.trim()
            : preset.defaultModel,
        apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '',
      };
    }

    // Seamless migration from v1 Gemini-only localStorage key
    const legacyKey = window.localStorage.getItem(LEGACY_GEMINI_KEY_STORAGE)?.trim() ?? '';
    return {
      ...getDefaultConfigForProvider('gemini'),
      apiKey: legacyKey,
    };
  } catch {
    return getDefaultConfigForProvider('gemini');
  }
}

export function saveLlmConfig(config: LlmProviderConfig): void {
  const preset = LLM_PROVIDER_PRESETS[config.provider];
  const sanitized: LlmProviderConfig = {
    provider: config.provider,
    baseUrl: normalizeBaseUrl(config.baseUrl) || preset.defaultBaseUrl,
    model: config.model.trim() || preset.defaultModel,
    apiKey: config.apiKey.trim(),
  };

  try {
    window.localStorage.setItem(LLM_CONFIG_STORAGE_KEY, JSON.stringify(sanitized));
    // Keep legacy key synced when using Gemini so older sessions remain consistent
    if (sanitized.provider === 'gemini') {
      if (sanitized.apiKey) {
        window.localStorage.setItem(LEGACY_GEMINI_KEY_STORAGE, sanitized.apiKey);
      } else {
        window.localStorage.removeItem(LEGACY_GEMINI_KEY_STORAGE);
      }
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function isLlmConfigReady(config: LlmProviderConfig): boolean {
  const preset = LLM_PROVIDER_PRESETS[config.provider];
  if (!config.model.trim() || !config.baseUrl.trim()) return false;
  if (preset.requiresApiKey && !config.apiKey.trim()) return false;
  return true;
}

/**
 * Universal defensive parser for `{ "pasos": [...] }` responses from ANY provider
 * (Gemini, OpenAI, Groq, OpenRouter, DeepSeek, Ollama, LM Studio).
 * Validates types, clamps `linea_nueva`, and rejects invalid Haskell/TidalCycles syntax.
 */
export function parseMentorResponse(rawText: string): MentorResponse {
  if (!rawText || typeof rawText !== 'string') {
    throw new LlmMentorError(
      'El modelo devolvió una respuesta vacía. Tu código en el editor se mantiene intacto; intenta reformular tu petición.',
      'PARSE',
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJsonObject(rawText));
  } catch {
    throw new LlmMentorError(
      'El modelo devolvió un JSON incompleto o malformado. Tu código actual en el editor no se ha modificado; intenta nuevamente.',
      'PARSE',
    );
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !('pasos' in parsed) ||
    !Array.isArray((parsed as { pasos: unknown }).pasos)
  ) {
    throw new LlmMentorError(
      'La respuesta de la IA no contiene el arreglo "pasos" esperado. Tu editor permanece intacto.',
      'PARSE',
    );
  }

  const rawSteps = (parsed as { pasos: unknown[] }).pasos;
  if (rawSteps.length === 0) {
    throw new LlmMentorError(
      'El modelo no generó ningún paso musical. Intenta ser más específico con el estilo o cambio que buscas.',
      'PARSE',
    );
  }

  const validSteps: MentorStep[] = [];
  for (let i = 0; i < rawSteps.length; i++) {
    const step = rawSteps[i];
    if (!step || typeof step !== 'object') {
      continue;
    }

    const candidate = step as Record<string, unknown>;
    const explicacion =
      typeof candidate.explicacion === 'string' ? candidate.explicacion.trim() : '';
    const codigoAcumulado =
      typeof candidate.codigo_acumulado === 'string'
        ? candidate.codigo_acumulado.replace(/\r\n/g, '\n').trim()
        : '';

    if (!explicacion || !codigoAcumulado) {
      continue;
    }

    if (containsForbiddenHaskellSyntax(codigoAcumulado)) {
      throw new LlmMentorError(
        'El modelo generó sintaxis de TidalCycles en Haskell incompatible con Strudel JavaScript. Tu editor permanece intacto; intenta reformular tu petición.',
        'PARSE',
      );
    }

    const totalLines = Math.max(1, codigoAcumulado.split('\n').length);
    const parsedLine =
      typeof candidate.linea_nueva === 'number'
        ? Math.round(candidate.linea_nueva)
        : Number.parseInt(String(candidate.linea_nueva ?? 1), 10);

    const safeLine = Number.isFinite(parsedLine)
      ? Math.min(Math.max(parsedLine, 1), totalLines)
      : 1;

    validSteps.push({
      explicacion,
      codigo_acumulado: codigoAcumulado,
      linea_nueva: safeLine,
    });
  }

  if (validSteps.length === 0) {
    throw new LlmMentorError(
      'Los pasos recibidos estaban incompletos (faltaba explicación o código). Tu editor no se ha alterado.',
      'PARSE',
    );
  }

  return { pasos: validSteps };
}

function buildNetworkError(config: LlmProviderConfig): LlmMentorError {
  const preset = LLM_PROVIDER_PRESETS[config.provider];
  if (preset.isLocal) {
    const corsHint =
      config.provider === 'ollama'
        ? ' Si usas navegador web, asegúrate de iniciar Ollama con OLLAMA_ORIGINS=*.'
        : ' Verifica que el servidor local de LM Studio esté iniciado y con CORS habilitado.';
    return new LlmMentorError(
      `No se pudo conectar con ${preset.label} en ${config.baseUrl}.${corsHint}`,
      'NETWORK',
    );
  }

  return new LlmMentorError(
    `No se pudo conectar con ${preset.label} (${config.baseUrl}). Revisa tu conexión a internet y la URL configurada.`,
    'NETWORK',
  );
}

async function extractApiErrorMessage(response: Response): Promise<string> {
  try {
    const errorJson = (await response.json()) as {
      error?: { message?: string } | string;
      message?: string;
    };
    if (typeof errorJson?.error === 'string') return errorJson.error;
    if (errorJson?.error?.message) return errorJson.error.message;
    if (errorJson?.message) return errorJson.message;
  } catch {
    // Ignore secondary parse error on non-JSON error bodies
  }
  return '';
}

function mapHttpError(
  status: number,
  apiErrorMessage: string,
  providerLabel: string,
): LlmMentorError {
  if (status === 401 || status === 403) {
    return new LlmMentorError(
      apiErrorMessage
        ? `Credenciales rechazadas por ${providerLabel} (${status}): ${apiErrorMessage}`
        : `Tu API Key fue rechazada por ${providerLabel} (${status}). Verifica que sea válida y tenga permisos.`,
      'AUTH',
    );
  }

  if (status === 429) {
    return new LlmMentorError(
      `Límite de cuota excedido en ${providerLabel} (429). Espera unos segundos antes de volver a consultar.`,
      'RATE_LIMIT',
    );
  }

  return new LlmMentorError(
    apiErrorMessage
      ? `Error de ${providerLabel} (${status}): ${apiErrorMessage}`
      : `Error inesperado en ${providerLabel} (HTTP ${status}). Tu editor sigue intacto.`,
    'API',
  );
}

async function queryGeminiAdapter(
  config: LlmProviderConfig,
  contextualPrompt: string,
  history: ConversationTurn[],
  signal?: AbortSignal,
): Promise<string> {
  const baseUrl = normalizeBaseUrl(config.baseUrl) || LLM_PROVIDER_PRESETS.gemini.defaultBaseUrl;
  const model = config.model.trim() || LLM_PROVIDER_PRESETS.gemini.defaultModel;
  const endpoint = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent`;

  const recentHistory = history.slice(-8).map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text }],
  }));

  const payload = {
    systemInstruction: {
      parts: [{ text: STRUDEL_SYSTEM_PROMPT }],
    },
    contents: [
      ...recentHistory,
      {
        role: 'user',
        parts: [{ text: contextualPrompt }],
      },
    ],
    generationConfig: {
      temperature: 0.7,
      responseMimeType: 'application/json',
      responseSchema: GEMINI_RESPONSE_SCHEMA,
    },
  };

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.apiKey.trim(),
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw buildNetworkError(config);
  }

  if (!response.ok) {
    const apiMsg = await extractApiErrorMessage(response);
    if (response.status === 400 && /api.?key/i.test(apiMsg)) {
      throw mapHttpError(401, apiMsg, 'Gemini');
    }
    throw mapHttpError(response.status, apiMsg, 'Gemini');
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new LlmMentorError(
      'No se pudo leer la respuesta JSON de Gemini. Tu editor permanece intacto.',
      'PARSE',
    );
  }

  const candidateText = (
    data as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    }
  )?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? '')
    .join('')
    .trim();

  if (!candidateText) {
    throw new LlmMentorError(
      'Gemini no devolvió contenido generable para esta solicitud. Intenta reformular tu pedido.',
      'PARSE',
    );
  }

  return candidateText;
}

async function queryOpenAiCompatibleAdapter(
  config: LlmProviderConfig,
  contextualPrompt: string,
  history: ConversationTurn[],
  signal?: AbortSignal,
): Promise<string> {
  const preset = LLM_PROVIDER_PRESETS[config.provider];
  const baseUrl = normalizeBaseUrl(config.baseUrl) || preset.defaultBaseUrl;
  const model = config.model.trim() || preset.defaultModel;
  const endpoint = `${baseUrl}/chat/completions`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const cleanKey = config.apiKey.trim();
  if (cleanKey) {
    headers.Authorization = `Bearer ${cleanKey}`;
  }

  const messages = [
    { role: 'system', content: STRUDEL_SYSTEM_PROMPT },
    ...history.slice(-8).map((turn) => ({
      role: turn.role === 'model' ? 'assistant' : 'user',
      content: turn.text,
    })),
    { role: 'user', content: contextualPrompt },
  ];

  const sendCompletion = async (withJsonResponseFormat: boolean) => {
    const body: Record<string, unknown> = {
      model,
      messages,
      temperature: 0.7,
    };
    if (withJsonResponseFormat) {
      body.response_format = { type: 'json_object' };
    }

    try {
      return await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      throw buildNetworkError(config);
    }
  };

  let response = await sendCompletion(true);

  // Some local OpenAI-compatible servers (older LM Studio / Ollama models) reject response_format
  if (!response.ok && response.status === 400) {
    const firstError = await extractApiErrorMessage(response);
    if (/response_format|json_object/i.test(firstError)) {
      response = await sendCompletion(false);
    } else {
      throw mapHttpError(response.status, firstError, preset.label);
    }
  }

  if (!response.ok) {
    const apiMsg = await extractApiErrorMessage(response);
    throw mapHttpError(response.status, apiMsg, preset.label);
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new LlmMentorError(
      `No se pudo leer la respuesta JSON de ${preset.label}. Tu editor permanece intacto.`,
      'PARSE',
    );
  }

  const content = (
    data as {
      choices?: Array<{
        message?: { content?: string | Array<{ text?: string }> };
      }>;
    }
  )?.choices?.[0]?.message?.content;

  const text = Array.isArray(content)
    ? content.map((part) => part.text ?? '').join('').trim()
    : typeof content === 'string'
      ? content.trim()
      : '';

  if (!text) {
    throw new LlmMentorError(
      `${preset.label} no devolvió texto generable. Verifica el modelo seleccionado (${model}).`,
      'PARSE',
    );
  }

  return text;
}

export interface AskLlmMentorParams {
  config: LlmProviderConfig;
  userMessage: string;
  currentCode: string;
  history?: ConversationTurn[];
  signal?: AbortSignal;
}

export async function askLlmMentor({
  config,
  userMessage,
  currentCode,
  history = [],
  signal,
}: AskLlmMentorParams): Promise<MentorResponse> {
  const preset = LLM_PROVIDER_PRESETS[config.provider];

  if (preset.requiresApiKey && !config.apiKey.trim()) {
    throw new LlmMentorError(
      `Configura tu API Key para ${preset.label} en Configuración de IA antes de enviar un mensaje (o selecciona Ollama / LM Studio para usar IA local).`,
      'MISSING_API_KEY',
    );
  }

  if (!config.baseUrl.trim() || !config.model.trim()) {
    throw new LlmMentorError(
      'Completa la URL base y el nombre del modelo en Configuración de IA antes de enviar una consulta.',
      'INVALID_CONFIG',
    );
  }

  const trimmedMessage = userMessage.trim();
  if (!trimmedMessage) {
    throw new LlmMentorError('Escribe una instrucción musical para el mentor.', 'API');
  }

  const contextualPrompt = buildUserPromptWithContext(trimmedMessage, currentCode);

  const rawText =
    config.provider === 'gemini'
      ? await queryGeminiAdapter(config, contextualPrompt, history, signal)
      : await queryOpenAiCompatibleAdapter(config, contextualPrompt, history, signal);

  return parseMentorResponse(rawText);
}

/**
 * Verifies connectivity against the configured LLM endpoint and lists/validates
 * available models so the user can confirm setup before composing.
 */
export async function testLlmConnection(
  config: LlmProviderConfig,
  signal?: AbortSignal,
): Promise<LlmConnectionTestResult> {
  const preset = LLM_PROVIDER_PRESETS[config.provider];
  const baseUrl = normalizeBaseUrl(config.baseUrl) || preset.defaultBaseUrl;
  const targetModel = config.model.trim();

  if (preset.requiresApiKey && !config.apiKey.trim()) {
    return {
      ok: false,
      availableModels: [],
      message: `Falta la API Key requerida para ${preset.label}.`,
    };
  }

  if (!baseUrl) {
    return {
      ok: false,
      availableModels: [],
      message: 'Ingresa una URL base válida para probar la conexión.',
    };
  }

  try {
    if (config.provider === 'gemini') {
      const response = await fetch(`${baseUrl}/models`, {
        method: 'GET',
        headers: {
          'x-goog-api-key': config.apiKey.trim(),
        },
        signal,
      });

      if (!response.ok) {
        const apiMsg = await extractApiErrorMessage(response);
        return {
          ok: false,
          availableModels: [],
          message: apiMsg
            ? `Error ${response.status}: ${apiMsg}`
            : `Gemini respondió con HTTP ${response.status}. Verifica tu API Key.`,
        };
      }

      const json = (await response.json()) as {
        models?: Array<{
          name?: string;
          supportedGenerationMethods?: string[];
        }>;
      };

      const availableModels = (json.models ?? [])
        .filter((m) =>
          !m.supportedGenerationMethods ||
          m.supportedGenerationMethods.includes('generateContent'),
        )
        .map((m) => (m.name ?? '').replace(/^models\//, ''))
        .filter(Boolean);

      const modelFound = targetModel
        ? availableModels.includes(targetModel)
        : availableModels.length > 0;

      return {
        ok: true,
        availableModels,
        modelFound,
        message: modelFound
          ? `Conexión exitosa con Gemini · Modelo "${targetModel}" verificado (${availableModels.length} modelos disponibles).`
          : `Conexión exitosa con Gemini (${availableModels.length} modelos), pero "${targetModel}" no apareció en la lista. Selecciona uno disponible abajo.`,
      };
    }

    // OpenAI-Compatible / Ollama / LM Studio -> GET {baseUrl}/models
    const headers: Record<string, string> = {};
    if (config.apiKey.trim()) {
      headers.Authorization = `Bearer ${config.apiKey.trim()}`;
    }

    const response = await fetch(`${baseUrl}/models`, {
      method: 'GET',
      headers,
      signal,
    });

    if (!response.ok) {
      const apiMsg = await extractApiErrorMessage(response);
      return {
        ok: false,
        availableModels: [],
        message: apiMsg
          ? `Error ${response.status}: ${apiMsg}`
          : `${preset.label} respondió con HTTP ${response.status}. Verifica URL y credenciales.`,
      };
    }

    const json = (await response.json()) as {
      data?: Array<{ id?: string }>;
      models?: Array<{ name?: string; id?: string }>;
    };

    const rawIds = [
      ...(json.data ?? []).map((item) => item.id ?? ''),
      ...(json.models ?? []).map((item) => item.id ?? item.name ?? ''),
    ].filter(Boolean);

    const availableModels = Array.from(new Set(rawIds));
    const modelFound = targetModel
      ? availableModels.some(
          (id) =>
            id === targetModel ||
            id.toLowerCase() === targetModel.toLowerCase() ||
            id.startsWith(`${targetModel}:`),
        )
      : availableModels.length > 0;

    if (availableModels.length === 0) {
      return {
        ok: true,
        availableModels: [],
        modelFound: false,
        message: `Servidor ${preset.label} conectado, pero no reportó modelos cargados. Carga un modelo en ${preset.label} y vuelve a probar.`,
      };
    }

    return {
      ok: true,
      availableModels,
      modelFound,
      message: modelFound
        ? `Conexión exitosa con ${preset.label} · Modelo "${targetModel}" disponible (${availableModels.length} detectados).`
        : `Conexión exitosa con ${preset.label} (${availableModels.length} modelos detectados), pero "${targetModel}" no coincide exactamente. Haz clic en un modelo detectado abajo.`,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        availableModels: [],
        message: 'Prueba de conexión cancelada.',
      };
    }
    const netErr = buildNetworkError(config);
    return {
      ok: false,
      availableModels: [],
      message: netErr.message,
    };
  }
}
