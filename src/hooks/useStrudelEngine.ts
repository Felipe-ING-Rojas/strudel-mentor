import { useCallback, useEffect, useRef, useState } from 'react';
import { slider, sliderWithID } from '@strudel/codemirror';
import * as strudelCore from '@strudel/core';
import type { ReplInstance } from '@strudel/core';
import * as strudelDraw from '@strudel/draw';
import * as strudelMini from '@strudel/mini';
import * as strudelSoundfonts from '@strudel/soundfonts';
import * as strudelTonal from '@strudel/tonal';
import { transpiler } from '@strudel/transpiler';
import * as strudelWebaudio from '@strudel/webaudio';
import type {
  AudioVisualMetrics,
  EngineStatus,
  StrudelWidgetConfig,
} from '../types/mentor';

const DIRT_SAMPLES_SOURCE = 'github:tidalcycles/dirt-samples';
const REPL_ID = 'strudel-mentor-repl';
const DEFAULT_DRAW_TIME: [number, number] = [-2, 2];

export const MIN_BPM = 60;
export const MAX_BPM = 200;
export const DEFAULT_BPM = 120;

const EXPLICIT_TEMPO_REGEX = /\b(?:setcps|setCps|setcpm|setCpm)\s*\(/;

function clampBpm(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BPM;
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(value)));
}

function bpmToCps(bpm: number): number {
  return clampBpm(bpm) / 60 / 4;
}

export interface UseStrudelEngineReturn {
  status: EngineStatus;
  isPlaying: boolean;
  isReady: boolean;
  isLoadingSamples: boolean;
  samplesLoaded: boolean;
  samplesWarning: string | null;
  evalError: string | null;
  activeCode: string;
  bpm: number;
  editorWidgets: StrudelWidgetConfig[];
  setBpm: (nextBpm: number) => void;
  getAudioMetrics: () => AudioVisualMetrics;
  prepareAudio: () => Promise<boolean>;
  evaluate: (code: string) => Promise<boolean>;
  stop: () => void;
  clearError: () => void;
}

export function useStrudelEngine(): UseStrudelEngineReturn {
  const replRef = useRef<ReplInstance | null>(null);
  const drawerRef = useRef<strudelDraw.Drawer | null>(null);
  const audioUnlockedRef = useRef(false);
  const scopeReadyRef = useRef(false);
  const initPromiseRef = useRef<Promise<boolean> | null>(null);
  const samplesPromiseRef = useRef<Promise<void> | null>(null);
  const playRunIdRef = useRef(0);
  const mountedRef = useRef(true);

  const bpmRef = useRef<number>(DEFAULT_BPM);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const binsBufferRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(64));
  const tappedGainNodesRef = useRef<WeakSet<AudioNode>>(new WeakSet());

  const [status, setStatus] = useState<EngineStatus>('idle');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isLoadingSamples, setIsLoadingSamples] = useState(false);
  const [samplesLoaded, setSamplesLoaded] = useState(false);
  const [samplesWarning, setSamplesWarning] = useState<string | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [activeCode, setActiveCode] = useState('');
  const [bpm, setBpmState] = useState<number>(DEFAULT_BPM);
  const [editorWidgets, setEditorWidgets] = useState<StrudelWidgetConfig[]>([]);

  /**
   * Attaches a passive, read-only AnalyserNode tap to superdough's destinationGain
   * without altering the audio output routing or exposing AudioContext to UI layers.
   */
  const attachAudioAnalyser = useCallback(() => {
    if (!audioUnlockedRef.current) return;
    try {
      const controller = strudelWebaudio.getSuperdoughAudioController();
      const destGain = controller?.output?.destinationGain;
      if (!destGain) return;

      const ctx = strudelWebaudio.getAudioContext();
      if (!analyserRef.current || analyserRef.current.context !== ctx) {
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.78;
        analyserRef.current = analyser;
        binsBufferRef.current = new Uint8Array(analyser.frequencyBinCount);
      }

      if (!tappedGainNodesRef.current.has(destGain)) {
        destGain.connect(analyserRef.current);
        tappedGainNodesRef.current.add(destGain);
      }
    } catch {
      // Visual telemetry is non-critical; never interrupt audio playback
    }
  }, []);

  const ensureSamplesLoaded = useCallback(async () => {
    if (samplesPromiseRef.current) {
      return samplesPromiseRef.current;
    }

    const loadTask = (async () => {
      if (mountedRef.current) {
        setIsLoadingSamples(true);
        setSamplesWarning(null);
      }

      try {
        await strudelWebaudio.samples(DIRT_SAMPLES_SOURCE);
        try {
          await strudelSoundfonts.registerSoundfonts();
        } catch {
          // Soundfonts are optional; dirt-samples + native synths are sufficient.
        }
        if (mountedRef.current) {
          setSamplesLoaded(true);
        }
      } catch (err) {
        console.warn('[useStrudelEngine] No se pudieron cargar dirt-samples:', err);
        if (mountedRef.current) {
          setSamplesWarning(
            'No se pudieron descargar los samples externos (dirt-samples). Los sintetizadores nativos (supersaw, sawtooth, square, triangle, sine, white) siguen funcionando.',
          );
        }
      } finally {
        if (mountedRef.current) {
          setIsLoadingSamples(false);
        }
      }
    })();

    samplesPromiseRef.current = loadTask;
    return loadTask;
  }, []);

  /**
   * Live tempo control synced with Strudel via setcps(bpm / 60 / 4).
   * Updates the running scheduler in-place without interrupting the musical cycle.
   */
  const setBpm = useCallback((nextBpm: number) => {
    const clamped = clampBpm(nextBpm);
    bpmRef.current = clamped;
    setBpmState(clamped);

    if (replRef.current) {
      try {
        replRef.current.setCps(bpmToCps(clamped));
      } catch (err) {
        console.warn('[useStrudelEngine] setBpm warning:', err);
      }
    }
  }, []);

  /**
   * UI-safe telemetry snapshot for real-time spectrum/cycle visualizers.
   * Returns plain typed data without leaking Web Audio primitives.
   */
  const getAudioMetrics = useCallback((): AudioVisualMetrics => {
    const bins = binsBufferRef.current;
    const repl = replRef.current;

    if (!repl?.scheduler.started) {
      bins.fill(0);
      return {
        bins,
        rms: 0,
        cycle: 0,
        cyclePhase: 0,
        beat: 0,
      };
    }

    let sumSquares = 0;
    if (analyserRef.current) {
      analyserRef.current.getByteFrequencyData(bins);
      for (let i = 0; i < bins.length; i++) {
        const normalized = bins[i] / 255;
        sumSquares += normalized * normalized;
      }
    } else {
      bins.fill(0);
    }

    const rms = bins.length > 0 ? Math.sqrt(sumSquares / bins.length) : 0;
    const rawNow = Math.max(0, repl.scheduler.now());
    const cycle = Math.floor(rawNow);
    const cyclePhase = rawNow - cycle;
    const beat = Math.min(4, Math.floor(cyclePhase * 4) + 1);

    return {
      bins,
      rms,
      cycle,
      cyclePhase,
      beat,
    };
  }, []);

  /**
   * Must be invoked directly from a user gesture (Play click, Chat submit, Next Layer click)
   * so browsers never block AudioContext under autoplay policies.
   */
  const prepareAudio = useCallback(async (): Promise<boolean> => {
    if (initPromiseRef.current) {
      const ok = await initPromiseRef.current;
      if (ok) {
        const ctx = strudelWebaudio.getAudioContext();
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        attachAudioAnalyser();
      }
      return ok;
    }

    const task = (async () => {
      try {
        if (mountedRef.current) {
          setStatus('loading');
          setEvalError(null);
        }

        const audioContext = strudelWebaudio.getAudioContext();
        if (audioContext.state === 'suspended') {
          await audioContext.resume();
        }

        await strudelWebaudio.initAudio();

        // Guard against superdough's initAudio resume precedence quirk
        const activeCtx = strudelWebaudio.getAudioContext();
        if (activeCtx.state === 'suspended') {
          await activeCtx.resume();
        }

        audioUnlockedRef.current = true;
        attachAudioAnalyser();

        if (!scopeReadyRef.current) {
          strudelWebaudio.registerSynthSounds();
          await strudelCore.evalScope(
            strudelCore,
            strudelMini,
            strudelWebaudio,
            strudelSoundfonts,
            strudelTonal,
            strudelDraw,
            { slider, sliderWithID },
          );
          scopeReadyRef.current = true;
        }

        if (!drawerRef.current) {
          drawerRef.current = new strudelDraw.Drawer(
            (haps, time, drawTime, painters) => {
              painters?.forEach((painter) => {
                try {
                  painter(undefined, time, haps, drawTime);
                } catch {
                  // Prevent any inline canvas draw issue from interrupting audio
                }
              });
            },
            DEFAULT_DRAW_TIME,
          );
        }

        if (!replRef.current) {
          replRef.current = strudelCore.repl({
            id: REPL_ID,
            getTime: () => strudelWebaudio.getAudioContext().currentTime,
            onSchedule: strudelWebaudio.webaudioOutput,
            transpiler,
            beforeEval: () => {
              try {
                strudelDraw.cleanupDraw(true, REPL_ID);
              } catch {
                // Ignore cleanup warnings on fresh eval
              }
            },
            afterEval: ({ pattern, meta }) => {
              if (!mountedRef.current) return;
              const widgets = (meta?.widgets ?? []) as StrudelWidgetConfig[];
              setEditorWidgets(widgets);

              if (drawerRef.current && replRef.current) {
                const hasPainters = (pattern?.getPainters?.().length ?? 0) > 0;
                drawerRef.current.setDrawTime(hasPainters ? DEFAULT_DRAW_TIME : [0, 0]);
                drawerRef.current.invalidate(replRef.current.scheduler);
              }
            },
            onToggle: (started) => {
              if (!mountedRef.current) return;
              setIsPlaying(started);
              setStatus((prev) => {
                if (started) return 'playing';
                return prev === 'error' ? 'error' : 'idle';
              });

              if (started && drawerRef.current && replRef.current) {
                drawerRef.current.start(replRef.current.scheduler);
              } else {
                drawerRef.current?.stop();
                try {
                  strudelDraw.cleanupDraw(true, REPL_ID);
                } catch {
                  // Ignore cleanup errors
                }
              }
            },
            onEvalError: (err) => {
              if (!mountedRef.current) return;
              const message =
                err instanceof Error
                  ? err.message
                  : 'Error al evaluar el código Strudel.';
              setEvalError(message);
              setStatus('error');
            },
          });
          replRef.current.setCps(bpmToCps(bpmRef.current));
        }

        // Kick off sample loading asynchronously without blocking AudioContext unlock
        void ensureSamplesLoaded();

        if (mountedRef.current) {
          setIsReady(true);
          setStatus((prev) => (prev === 'loading' ? 'idle' : prev));
        }

        return true;
      } catch (err) {
        const message =
          err instanceof Error
            ? `No se pudo iniciar el motor de audio: ${err.message}`
            : 'No se pudo iniciar el motor de audio Web Audio.';
        console.error('[useStrudelEngine] init error:', err);
        if (mountedRef.current) {
          setEvalError(message);
          setStatus('error');
        }
        initPromiseRef.current = null;
        return false;
      }
    })();

    initPromiseRef.current = task;
    return task;
  }, [attachAudioAnalyser, ensureSamplesLoaded]);

  /**
   * Evaluates Strudel JS code and hot-swaps the live pattern without interrupting
   * the running musical cycle when already playing.
   */
  const evaluate = useCallback(
    async (code: string): Promise<boolean> => {
      const trimmed = code.trim();
      if (!trimmed) {
        setEvalError('El editor está vacío. Escribe código Strudel o pídele una pista al mentor.');
        setStatus('error');
        return false;
      }

      const runId = ++playRunIdRef.current;

      const ready = await prepareAudio();
      if (!ready || !replRef.current || runId !== playRunIdRef.current) {
        return false;
      }

      // Ensure sample map has resolved before first trigger if still fetching
      if (samplesPromiseRef.current) {
        await samplesPromiseRef.current;
      }

      if (runId !== playRunIdRef.current || !replRef.current) {
        return false;
      }

      const audioContext = strudelWebaudio.getAudioContext();
      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }

      if (runId !== playRunIdRef.current || !replRef.current) {
        return false;
      }

      // Re-attach analyser tap in case resetGlobalEffects() recreated destinationGain on Stop
      attachAudioAnalyser();
      setEvalError(null);

      const codeDeclaresTempo = EXPLICIT_TEMPO_REGEX.test(trimmed);

      let hadEvalError = false;
      try {
        const result = await replRef.current.evaluate(trimmed, true);

        // If Stop was pressed while repl.evaluate() was awaiting, halt immediately
        if (runId !== playRunIdRef.current) {
          replRef.current.stop();
          drawerRef.current?.stop();
          strudelWebaudio.resetGlobalEffects();
          return false;
        }

        if (replRef.current.state.evalError || result === undefined) {
          hadEvalError = true;
          const err = replRef.current.state.evalError;
          const message =
            err instanceof Error
              ? err.message
              : 'El código contiene un error de sintaxis o no devuelve un patrón válido.';
          if (mountedRef.current) {
            setEvalError(message);
            setStatus(replRef.current.scheduler.started ? 'playing' : 'error');
          }
          return false;
        }

        // Keep studio BPM control and scheduler CPS in sync
        if (codeDeclaresTempo) {
          const syncedBpm = clampBpm(replRef.current.scheduler.cps * 60 * 4);
          bpmRef.current = syncedBpm;
          if (mountedRef.current) {
            setBpmState(syncedBpm);
          }
        } else {
          replRef.current.setCps(bpmToCps(bpmRef.current));
        }

        if (mountedRef.current) {
          setActiveCode(trimmed);
          setIsPlaying(true);
          setStatus('playing');
          setEvalError(null);
        }
        return true;
      } catch (err) {
        if (!hadEvalError && mountedRef.current) {
          const message =
            err instanceof Error ? err.message : 'Error inesperado al reproducir el código.';
          setEvalError(message);
          setStatus(replRef.current?.scheduler.started ? 'playing' : 'error');
        }
        return false;
      }
    },
    [attachAudioAnalyser, prepareAudio],
  );

  /**
   * Idempotent clean stop: halts the Cyclist scheduler and inline Drawer,
   * disconnects all active oscillators/reverb/delay buses, and suspends AudioContext.
   */
  const stop = useCallback(() => {
    playRunIdRef.current += 1;

    try {
      drawerRef.current?.stop();
      if (replRef.current) {
        replRef.current.stop();
      }
      strudelDraw.cleanupDraw(true, REPL_ID);
      if (audioUnlockedRef.current) {
        strudelWebaudio.resetGlobalEffects();
        const audioContext = strudelWebaudio.getAudioContext();
        if (audioContext.state === 'running') {
          void audioContext.suspend();
        }
      }
      binsBufferRef.current.fill(0);
    } catch (err) {
      console.warn('[useStrudelEngine] stop warning:', err);
    } finally {
      if (mountedRef.current) {
        setIsPlaying(false);
        setStatus('idle');
        setEditorWidgets([]);
      }
    }
  }, []);

  const clearError = useCallback(() => {
    setEvalError(null);
    setStatus(isPlaying ? 'playing' : 'idle');
  }, [isPlaying]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      playRunIdRef.current += 1;
      try {
        drawerRef.current?.stop();
        replRef.current?.stop();
        strudelDraw.cleanupDraw(true, REPL_ID);
        if (audioUnlockedRef.current) {
          strudelWebaudio.resetGlobalEffects();
        }
      } catch {
        // Ignore cleanup errors on unmount
      }
    };
  }, []);

  return {
    status,
    isPlaying,
    isReady,
    isLoadingSamples,
    samplesLoaded,
    samplesWarning,
    evalError,
    activeCode,
    bpm,
    editorWidgets,
    setBpm,
    getAudioMetrics,
    prepareAudio,
    evaluate,
    stop,
    clearError,
  };
}
