import { type FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Globe,
  HardDrive,
  Loader2,
  PlugZap,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  getDefaultConfigForProvider,
  LLM_PROVIDER_PRESETS,
  OPENAI_QUICK_ENDPOINTS,
  testLlmConnection,
} from '../services/llmProviderService';
import type {
  LlmConnectionTestResult,
  LlmProviderConfig,
  LlmProviderId,
} from '../types/mentor';

const PROVIDER_ORDER: LlmProviderId[] = [
  'gemini',
  'openai-compatible',
  'ollama',
  'lm-studio',
];

export interface AiSettingsModalProps {
  isOpen: boolean;
  config: LlmProviderConfig;
  onClose: () => void;
  onSave: (nextConfig: LlmProviderConfig) => void;
}

export function AiSettingsModal({
  isOpen,
  config,
  onClose,
  onSave,
}: AiSettingsModalProps) {
  const [draft, setDraft] = useState<LlmProviderConfig>(config);
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<LlmConnectionTestResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(config);
      setTestResult(null);
      setShowKey(false);
    }
  }, [isOpen, config]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activePreset = LLM_PROVIDER_PRESETS[draft.provider];

  const handleSelectProvider = (providerId: LlmProviderId) => {
    setTestResult(null);
    if (providerId === config.provider) {
      setDraft(config);
      return;
    }
    const defaults = getDefaultConfigForProvider(providerId);
    setDraft((prev) => ({
      ...defaults,
      // Keep API key if staying within same provider; clear when switching providers
      apiKey: prev.provider === providerId ? prev.apiKey : '',
    }));
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    const result = await testLlmConnection(draft);
    setTestResult(result);
    setIsTesting(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      provider: draft.provider,
      baseUrl: draft.baseUrl.trim() || activePreset.defaultBaseUrl,
      model: draft.model.trim() || activePreset.defaultModel,
      apiKey: draft.apiKey.trim(),
    });
    onClose();
  };

  const renderProviderIcon = (providerId: LlmProviderId) => {
    switch (providerId) {
      case 'gemini':
        return <Sparkles className="h-4 w-4" />;
      case 'openai-compatible':
        return <Globe className="h-4 w-4" />;
      case 'ollama':
        return <HardDrive className="h-4 w-4" />;
      case 'lm-studio':
        return <Cpu className="h-4 w-4" />;
    }
  };

  const discoveredModels = testResult?.availableModels ?? [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        {/* Modal Header */}
        <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950/70 px-5 py-4">
          <div>
            <h2
              id="ai-settings-title"
              className="text-base font-semibold tracking-tight text-zinc-100"
            >
              Configuración de IA Multimodelo
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Conecta Google Gemini, APIs compatibles con OpenAI o modelos locales (Ollama / LM Studio).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración de IA"
            className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Provider Grid */}
          <div>
            <span className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase">
              Proveedor de IA
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {PROVIDER_ORDER.map((providerId) => {
                const preset = LLM_PROVIDER_PRESETS[providerId];
                const isSelected = draft.provider === providerId;
                return (
                  <button
                    key={providerId}
                    type="button"
                    onClick={() => handleSelectProvider(providerId)}
                    className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-100 ring-1 ring-emerald-500/30'
                        : 'border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-950'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          isSelected ? 'text-emerald-300' : 'text-zinc-200'
                        }`}
                      >
                        {renderProviderIcon(providerId)}
                        {preset.label}
                      </span>
                      {preset.isLocal && (
                        <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300">
                          Local
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] leading-snug text-zinc-400">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Endpoint Presets for OpenAI-Compatible */}
          {draft.provider === 'openai-compatible' && (
            <div>
              <span className="text-[11px] font-medium text-zinc-400">
                Accesos rápidos OpenAI-Compatible:
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {OPENAI_QUICK_ENDPOINTS.map((ep) => (
                  <button
                    key={ep.label}
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        baseUrl: ep.baseUrl,
                        model: ep.model,
                      }));
                      setTestResult(null);
                    }}
                    className="cursor-pointer rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
                  >
                    {ep.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Base URL */}
          <div>
            <label
              htmlFor="llm-base-url"
              className="block text-xs font-medium text-zinc-300"
            >
              URL Base del Endpoint
            </label>
            <input
              id="llm-base-url"
              type="url"
              required
              value={draft.baseUrl}
              onChange={(e) => {
                setDraft((prev) => ({ ...prev, baseUrl: e.target.value }));
                setTestResult(null);
              }}
              placeholder={activePreset.defaultBaseUrl}
              className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            {activePreset.isLocal && (
              <p className="mt-1 text-[11px] text-zinc-400">
                {draft.provider === 'ollama'
                  ? 'Ollama usa http://localhost:11434/v1. Si usas navegador web, inicia con OLLAMA_ORIGINS=*.'
                  : 'Activa "Local Server" en LM Studio (por defecto http://localhost:1234/v1) con CORS habilitado.'}
              </p>
            )}
          </div>

          {/* Model Name */}
          <div>
            <label
              htmlFor="llm-model-name"
              className="block text-xs font-medium text-zinc-300"
            >
              Nombre del Modelo
            </label>
            <input
              id="llm-model-name"
              type="text"
              required
              value={draft.model}
              onChange={(e) => {
                setDraft((prev) => ({ ...prev, model: e.target.value }));
                setTestResult(null);
              }}
              placeholder={activePreset.defaultModel}
              className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {activePreset.suggestedModels.map((suggested) => (
                <button
                  key={suggested}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, model: suggested }))}
                  className={`cursor-pointer rounded border px-2 py-0.5 font-mono text-[10px] transition ${
                    draft.model === suggested
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  {suggested}
                </button>
              ))}
            </div>
          </div>

          {/* API Key */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="llm-api-key"
                className="text-xs font-medium text-zinc-300"
              >
                API Key {!activePreset.requiresApiKey && '(Opcional en modo local)'}
              </label>
              <span className="text-[10px] text-zinc-500">
                Solo se guarda en tu navegador (localStorage)
              </span>
            </div>
            <div className="relative mt-1.5">
              <input
                id="llm-api-key"
                type={showKey ? 'text' : 'password'}
                value={draft.apiKey}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, apiKey: e.target.value }));
                  setTestResult(null);
                }}
                placeholder={
                  activePreset.requiresApiKey
                    ? draft.provider === 'gemini'
                      ? 'AIza...'
                      : 'sk-...'
                    : 'No requerida para servidores locales'
                }
                autoComplete="off"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 py-2 pr-9 pl-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Ocultar API Key' : 'Mostrar API Key'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-zinc-400 hover:text-zinc-200"
              >
                {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* Connection Test Feedback */}
          {testResult && (
            <div
              role="status"
              className={`rounded-xl border p-3 text-xs ${
                testResult.ok
                  ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-200'
                  : 'border-rose-500/30 bg-rose-950/40 text-rose-200'
              }`}
            >
              <div className="flex items-start gap-2">
                {testResult.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                )}
                <p className="leading-relaxed">{testResult.message}</p>
              </div>

              {discoveredModels.length > 0 && (
                <div className="mt-2.5 border-t border-zinc-800/80 pt-2">
                  <p className="mb-1.5 text-[10px] font-medium tracking-wide text-zinc-400 uppercase">
                    Modelos detectados (clic para seleccionar):
                  </p>
                  <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                    {discoveredModels.slice(0, 18).map((modelName) => (
                      <button
                        key={modelName}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, model: modelName }))
                        }
                        className={`cursor-pointer rounded border px-2 py-0.5 font-mono text-[10px] transition ${
                          draft.model === modelName
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-emerald-500/40'
                        }`}
                      >
                        {modelName}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Modal Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-4">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isTesting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <PlugZap className="h-3.5 w-3.5" />
              )}
              <span>{isTesting ? 'Probando...' : 'Probar conexión'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                Guardar configuración
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
