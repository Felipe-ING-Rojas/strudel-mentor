import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Disc3,
  Layers,
  Loader2,
  Play,
  Send,
  Settings2,
  Sparkles,
  Zap,
} from 'lucide-react';
import { MASTERCLASS_PRESETS } from '../data/masterclassPresets';
import {
  isLlmConfigReady,
  LLM_PROVIDER_PRESETS,
} from '../services/llmProviderService';
import type {
  ChatMessage,
  LearningMode,
  LlmProviderConfig,
  MasterclassPreset,
} from '../types/mentor';

const APP_VERSION = 'v2.1.0';

const EXAMPLE_PROMPTS = [
  'Crea un beat lo-fi relajado con batería, bajo y acordes cálidos',
  'Arma un groove techno hipnótico paso a paso en 4 capas',
  'Diseña una base ambient espacial con sintetizadores y reverb',
];

const LEARNING_MODES: Array<{
  id: LearningMode;
  label: string;
  shortDesc: string;
  icon: typeof Zap;
}> = [
  {
    id: 'fast',
    label: 'Rápido',
    shortDesc: 'Aplica el resultado final y dispara Play al instante',
    icon: Zap,
  },
  {
    id: 'auto',
    label: 'Guiado Auto',
    shortDesc: 'Añade cada capa automáticamente cada 5 segundos',
    icon: Clock,
  },
  {
    id: 'manual',
    label: 'Paso a Paso Manual',
    shortDesc: 'Pausa tras cada capa con botón "Siguiente capa ➔"',
    icon: Layers,
  },
];

export interface ChatMentorPanelProps {
  messages: ChatMessage[];
  llmConfig: LlmProviderConfig;
  learningMode: LearningMode;
  isSending: boolean;
  hasEditorCode: boolean;
  hasNextStep: boolean;
  isAutoRunning: boolean;
  currentStepIndex: number;
  totalSteps: number;
  onOpenAiSettings: () => void;
  onChangeLearningMode: (mode: LearningMode) => void;
  onSendMessage: (text: string) => void;
  onLaunchPreset: (preset: MasterclassPreset) => void;
  onNextStep: () => void;
}

export function ChatMentorPanel({
  messages,
  llmConfig,
  learningMode,
  isSending,
  hasEditorCode,
  hasNextStep,
  isAutoRunning,
  currentStepIndex,
  totalSteps,
  onOpenAiSettings,
  onChangeLearningMode,
  onSendMessage,
  onLaunchPreset,
  onNextStep,
}: ChatMentorPanelProps) {
  const [inputText, setInputText] = useState('');
  const [showPresetsBar, setShowPresetsBar] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const preset = LLM_PROVIDER_PRESETS[llmConfig.provider];
  const configReady = isLlmConfigReady(llmConfig);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, hasNextStep, isAutoRunning]);

  const submitPrompt = () => {
    const trimmed = inputText.trim();
    if (!trimmed || isSending) return;
    onSendMessage(trimmed);
    setInputText('');
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitPrompt();
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitPrompt();
    }
  };

  return (
    <aside
      aria-label="Chat Mentor"
      className="flex h-1/2 flex-col border-b border-zinc-800 bg-zinc-950 lg:h-full lg:w-[42%] lg:border-r lg:border-b-0"
    >
      {/* Top Brand + Multimodel AI Settings Trigger */}
      <header className="border-b border-zinc-800 bg-zinc-900/90 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 text-emerald-400 ring-1 ring-emerald-500/30">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
                  Strudel Mentor
                </h1>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                  {APP_VERSION}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Profesor interactivo de live coding musical
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAiSettings}
            title="Configurar proveedor de IA (Gemini, OpenAI-Compatible, Ollama o LM Studio)"
            className={`inline-flex max-w-[220px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              configReady
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {configReady
                ? `${preset.label} · ${llmConfig.model}`
                : 'Configurar IA'}
            </span>
          </button>
        </div>

        {/* Active AI Provider Summary Pill */}
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-1.5 text-[11px]">
          <div className="flex min-w-0 items-center gap-2 text-zinc-400">
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                configReady ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span className="truncate">
              Motor IA:{' '}
              <strong className="font-medium text-zinc-200">{preset.label}</strong>
              {' · '}
              <span className="font-mono text-zinc-300">{llmConfig.model}</span>
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPresetsBar((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1 font-medium text-cyan-400 hover:text-cyan-300"
            >
              <Disc3 className="h-3 w-3" />
              <span>Presets Pro</span>
            </button>
            <span className="text-zinc-700">·</span>
            <button
              type="button"
              onClick={onOpenAiSettings}
              className="cursor-pointer font-medium text-emerald-400 hover:text-emerald-300"
            >
              Cambiar
            </button>
          </div>
        </div>

        {/* Collapsible Quick Masterclass Presets Drawer */}
        {showPresetsBar && (
          <div className="mt-2.5 rounded-xl border border-cyan-500/25 bg-zinc-950/90 p-2.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-wide text-cyan-300 uppercase">
                Inspiración / Presets Pro (6 capas paso a paso)
              </span>
              <button
                type="button"
                onClick={() => setShowPresetsBar(false)}
                className="cursor-pointer text-[10px] text-zinc-400 hover:text-zinc-200"
              >
                Ocultar
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {MASTERCLASS_PRESETS.map((presetItem) => (
                <button
                  key={presetItem.id}
                  type="button"
                  onClick={() => {
                    onLaunchPreset(presetItem);
                    setShowPresetsBar(false);
                  }}
                  className="group flex cursor-pointer flex-col items-start rounded-lg border border-zinc-800 bg-zinc-900/70 p-2 text-left transition hover:border-cyan-500/40 hover:bg-zinc-900"
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-semibold text-zinc-100 group-hover:text-cyan-300">
                      {presetItem.title}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-emerald-400">
                      {presetItem.bpm} BPM
                    </span>
                  </div>
                  <span className="text-[10px] text-zinc-400">
                    {presetItem.artistInspiration}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Learning Speed Mode Selector */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase">
              Velocidad de aprendizaje
            </span>
            <span className="truncate text-[11px] text-zinc-500">
              {LEARNING_MODES.find((m) => m.id === learningMode)?.shortDesc}
            </span>
          </div>
          <div
            role="radiogroup"
            aria-label="Selector de velocidad de aprendizaje"
            className="grid grid-cols-3 gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 p-1"
          >
            {LEARNING_MODES.map((modeOption) => {
              const Icon = modeOption.icon;
              const isSelected = learningMode === modeOption.id;
              return (
                <button
                  key={modeOption.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onChangeLearningMode(modeOption.id)}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? 'bg-zinc-800 text-emerald-300 shadow-sm ring-1 ring-emerald-500/40'
                      : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{modeOption.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Conversational History */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4">
            <p className="text-sm font-medium text-zinc-200">
              ¡Bienvenido al estudio! ¿Qué vamos a componer hoy?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Pídeme cualquier ritmo, género o textura sonora usando Gemini, APIs
              compatibles con OpenAI o modelos locales (Ollama / LM Studio). Construiremos
              la pieza capa por capa en vivo y podrás pedir cambios iterativos en cualquier
              momento.
            </p>

            <div className="mt-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cyan-300 uppercase">
                  <Disc3 className="h-3.5 w-3.5" />
                  Inspiración / Presets Pro (Masterclass)
                </p>
                <span className="text-[10px] text-zinc-500">
                  Listos sin API Key
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {MASTERCLASS_PRESETS.map((presetItem) => (
                  <button
                    key={presetItem.id}
                    type="button"
                    onClick={() => onLaunchPreset(presetItem)}
                    className="group flex cursor-pointer flex-col items-start gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-2.5 text-left transition hover:border-cyan-500/40 hover:bg-zinc-900"
                  >
                    <div className="flex w-full items-center justify-between gap-1.5">
                      <span className="truncate text-xs font-semibold text-zinc-100 group-hover:text-cyan-300">
                        {presetItem.title}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300">
                        <Play className="h-2.5 w-2.5 fill-current" />
                        {presetItem.bpm}
                      </span>
                    </div>
                    <span className="text-[10px] font-medium text-cyan-400/90">
                      {presetItem.artistInspiration} · {presetItem.genre}
                    </span>
                    <p className="line-clamp-2 text-[10px] leading-snug text-zinc-400">
                      {presetItem.summary}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3.5 space-y-1.5">
              <p className="text-[11px] font-medium text-zinc-500 uppercase">
                O prueba un prompt con IA:
              </p>
              {EXAMPLE_PROMPTS.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setInputText(example)}
                  className="block w-full cursor-pointer rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-left text-xs text-zinc-300 transition hover:border-emerald-500/40 hover:bg-zinc-900 hover:text-emerald-200"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-50">
                    {msg.content}
                  </div>
                </div>
              );
            }

            if (msg.role === 'error') {
              return (
                <div
                  key={msg.id}
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-950/40 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <p>{msg.content}</p>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex justify-start">
                <div className="max-w-[92%] rounded-2xl rounded-bl-sm border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-200">
                  {msg.stepIndex !== undefined && msg.totalSteps !== undefined && (
                    <div className="mb-1.5 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                        Capa {msg.stepIndex + 1} de {msg.totalSteps}
                      </span>
                      {msg.highlightedLine !== undefined && (
                        <span className="font-mono text-[10px] text-zinc-400">
                          Línea {msg.highlightedLine}
                        </span>
                      )}
                    </div>
                  )}
                  <p className="whitespace-pre-line">{msg.content}</p>
                </div>
              </div>
            );
          })
        )}

        {/* Loading indicator while waiting for LLM */}
        {isSending && (
          <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2.5 text-xs text-zinc-300">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
            <span>Componiendo capas musicales con {preset.label}...</span>
          </div>
        )}

        {/* Auto-mode 5s countdown indicator */}
        {isAutoRunning && hasNextStep && (
          <div
            key={`auto-bar-${currentStepIndex}`}
            className="rounded-xl border border-cyan-500/25 bg-cyan-950/20 px-3.5 py-2.5"
          >
            <div className="flex items-center justify-between text-[11px] text-cyan-300">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock className="h-3.5 w-3.5" />
                Siguiente capa ({currentStepIndex + 2} de {totalSteps}) en 5s...
              </span>
              <button
                type="button"
                onClick={onNextStep}
                className="cursor-pointer font-semibold text-cyan-200 underline-offset-2 hover:underline"
              >
                Aplicar ahora
              </button>
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-zinc-800">
              <div className="animate-auto-countdown h-full rounded-full bg-cyan-400" />
            </div>
          </div>
        )}

        {/* Manual mode "Siguiente capa ➔" action button directly in chat */}
        {learningMode === 'manual' && hasNextStep && !isSending && (
          <div className="flex justify-start pt-1">
            <button
              type="button"
              onClick={onNextStep}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 shadow-md shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.98]"
            >
              <span>Siguiente capa ➔</span>
              <span className="rounded bg-zinc-950/20 px-1.5 py-0.5 text-[10px]">
                {currentStepIndex + 2}/{totalSteps}
              </span>
            </button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Chat Prompt Input Footer */}
      <form
        onSubmit={handleFormSubmit}
        className="border-t border-zinc-800 bg-zinc-900/80 p-3"
      >
        {hasEditorCode && (
          <div className="mb-2 flex items-center gap-1.5 text-[11px] text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>
              El código actual del editor se enviará como contexto para edición iterativa
            </span>
          </div>
        )}

        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleTextareaKeyDown}
            disabled={isSending}
            placeholder={
              hasEditorCode
                ? 'Pide un cambio ("hazlo más rápido", "quita el bajo", "añade reverb")...'
                : 'Describe la música que quieres crear (ej. "beat lo-fi relajado")...'
            }
            className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isSending || !inputText.trim()}
            aria-label="Enviar mensaje al mentor"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-95 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 disabled:shadow-none"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>
      </form>
    </aside>
  );
}
