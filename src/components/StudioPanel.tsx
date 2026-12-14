import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  AudioWaveform,
  Bookmark,
  Check,
  Copy,
  Gauge,
  Loader2,
  Play,
  Square,
  Terminal,
  X,
} from 'lucide-react';
import { MAX_BPM, MIN_BPM } from '../hooks/useStrudelEngine';
import type {
  AudioVisualMetrics,
  EngineStatus,
  StrudelWidgetConfig,
} from '../types/mentor';
import { AudioVisualizer } from './AudioVisualizer';
import { StrudelCodeEditor } from './StrudelCodeEditor';

export interface StudioPanelProps {
  code: string;
  highlightedLine: number | null;
  highlightToken: number;
  widgets: StrudelWidgetConfig[];
  status: EngineStatus;
  isPlaying: boolean;
  isLoadingSamples: boolean;
  samplesLoaded: boolean;
  samplesWarning: string | null;
  evalError: string | null;
  bpm: number;
  favoritesCount: number;
  currentStepIndex: number;
  totalSteps: number;
  getAudioMetrics: () => AudioVisualMetrics;
  onCodeChange: (nextCode: string) => void;
  onChangeBpm: (nextBpm: number) => void;
  onPlay: () => void;
  onStop: () => void;
  onDismissError: () => void;
  onOpenFavorites: () => void;
}

export function StudioPanel({
  code,
  highlightedLine,
  highlightToken,
  widgets,
  status,
  isPlaying,
  isLoadingSamples,
  samplesLoaded,
  samplesWarning,
  evalError,
  bpm,
  favoritesCount,
  currentStepIndex,
  totalSteps,
  getAudioMetrics,
  onCodeChange,
  onChangeBpm,
  onPlay,
  onStop,
  onDismissError,
  onOpenFavorites,
}: StudioPanelProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const lineCount = code ? code.split('\n').length : 0;
  const cpsDisplay = (bpm / 60 / 4).toFixed(2);

  const handleCopyCode = async () => {
    if (!code.trim()) return;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(code);
      } else {
        const temp = document.createElement('textarea');
        temp.value = code;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }

      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const statusBadge = (() => {
    if (isLoadingSamples || status === 'loading') {
      return {
        label: isLoadingSamples ? 'Cargando samples...' : 'Iniciando audio...',
        dotClass: 'bg-amber-400 animate-pulse',
        pillClass: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
      };
    }
    if (isPlaying) {
      return {
        label: 'En vivo',
        dotClass: 'bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse',
        pillClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
      };
    }
    if (status === 'error') {
      return {
        label: 'Error de evaluación',
        dotClass: 'bg-rose-400',
        pillClass: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
      };
    }
    return {
      label: 'Detenido',
      dotClass: 'bg-zinc-500',
      pillClass: 'border-zinc-700 bg-zinc-800/70 text-zinc-400',
    };
  })();

  return (
    <section
      aria-label="Estudio Strudel"
      className="flex h-1/2 flex-col bg-zinc-950 lg:h-full lg:w-[58%]"
    >
      {/* Primary Transport Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900/90 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700/80 bg-zinc-950 text-emerald-400">
            <AudioWaveform className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-zinc-100">
              Estudio Strudel
            </h2>
            <p className="text-[11px] text-zinc-400">
              Live coding JS ·{' '}
              <span className="font-mono text-zinc-300">Ctrl+Enter</span> evalúa ·{' '}
              <span className="font-mono text-zinc-300">Ctrl+.</span> detiene
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Real-time Audio Spectrum & Beat Pulse Visualizer */}
          <AudioVisualizer isPlaying={isPlaying} getAudioMetrics={getAudioMetrics} />

          {/* Active Engine LED Status Indicator */}
          <div
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${statusBadge.pillClass}`}
          >
            <span className={`h-2 w-2 rounded-full ${statusBadge.dotClass}`} />
            <span>{statusBadge.label}</span>
          </div>

          {/* Play / Re-evaluate Button */}
          <button
            type="button"
            onClick={onPlay}
            disabled={status === 'loading'}
            title="Reproducir o actualizar código en vivo (Ctrl+Enter)"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === 'loading' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            <span>{isPlaying ? 'Actualizar' : 'Play'}</span>
          </button>

          {/* Stop Button */}
          <button
            type="button"
            onClick={onStop}
            title="Detener audio y secuencia (Ctrl+.)"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-rose-500/50 hover:bg-rose-500/15 hover:text-rose-200 active:scale-[0.98]"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>Stop</span>
          </button>
        </div>
      </header>

      {/* Secondary Studio Toolbar: BPM Control + Copy Code + Favorites Library */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-900/50 px-4 py-2">
        {/* Live BPM Slider & Numeric Input */}
        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
            <Gauge className="h-3.5 w-3.5 text-cyan-400" />
            <span>BPM</span>
          </div>

          <input
            type="range"
            aria-label="Deslizador de BPM"
            min={MIN_BPM}
            max={MAX_BPM}
            step={1}
            value={bpm}
            onChange={(e) => onChangeBpm(Number(e.target.value))}
            className="h-1.5 w-28 cursor-pointer accent-emerald-400 sm:w-36"
          />

          <input
            type="number"
            aria-label="Valor numérico de BPM"
            min={MIN_BPM}
            max={MAX_BPM}
            step={1}
            value={bpm}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              if (Number.isFinite(parsed)) {
                onChangeBpm(parsed);
              }
            }}
            className="w-16 rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-center font-mono text-xs text-emerald-300 focus:border-emerald-500 focus:outline-none"
          />

          <span
            className="hidden font-mono text-[11px] text-zinc-500 sm:inline"
            title="Ciclos por segundo aplicados con setcps(bpm / 60 / 4)"
          >
            {cpsDisplay} cps
          </span>
        </div>

        {/* Studio Utility Actions: Copy Code + Favorites */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyCode()}
            disabled={!code.trim()}
            title="Copiar código actual del editor"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
              copied
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:text-zinc-100'
            }`}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? 'Copiado' : 'Copiar código'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenFavorites}
            title="Abrir biblioteca local de favoritos y guardar snippets"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20"
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>Favoritos</span>
            {favoritesCount > 0 && (
              <span className="rounded-full bg-amber-500/25 px-1.5 py-0.2 text-[10px] font-semibold text-amber-200">
                {favoritesCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Non-destructive error / warning banners */}
      {evalError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 border-b border-rose-500/30 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-200"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div>
              <p className="font-semibold text-rose-300">Error al evaluar en Strudel</p>
              <p className="mt-0.5 font-mono text-[11px] text-rose-200/90">
                {evalError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Cerrar aviso de error"
            className="cursor-pointer rounded p-1 text-rose-300 hover:bg-rose-500/20"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {samplesWarning && !evalError && (
        <div className="flex items-center gap-2 border-b border-amber-500/20 bg-amber-950/30 px-4 py-2 text-[11px] text-amber-200">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>{samplesWarning}</span>
        </div>
      )}

      {/* CodeMirror Editor Container */}
      <div className="relative min-h-0 flex-1">
        <StrudelCodeEditor
          code={code}
          highlightedLine={highlightedLine}
          highlightToken={highlightToken}
          widgets={widgets}
          onChange={onCodeChange}
          onEvaluateShortcut={onPlay}
          onStopShortcut={onStop}
        />
      </div>

      {/* Studio Status Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 bg-zinc-900/70 px-4 py-1.5 text-[11px] text-zinc-400">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono">
            <Terminal className="h-3 w-3 text-emerald-400" />
            JavaScript / Strudel
          </span>
          <span>·</span>
          <span>
            {lineCount} {lineCount === 1 ? 'línea' : 'líneas'}
          </span>
          {highlightedLine !== null && (
            <>
              <span>·</span>
              <span className="text-emerald-400">
                Capa destacada: línea {highlightedLine}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          {totalSteps > 0 && currentStepIndex >= 0 && (
            <span className="rounded bg-zinc-800 px-2 py-0.5 font-medium text-zinc-200">
              Capa {currentStepIndex + 1} de {totalSteps}
            </span>
          )}
          <span className="text-zinc-500">
            Samples:{' '}
            <span
              className={
                samplesLoaded
                  ? 'text-emerald-400'
                  : isLoadingSamples
                    ? 'text-amber-400'
                    : 'text-zinc-400'
              }
            >
              {samplesLoaded
                ? 'dirt-samples listos'
                : isLoadingSamples
                  ? 'descargando...'
                  : 'al pulsar Play'}
            </span>
          </span>
        </div>
      </footer>
    </section>
  );
}
