declare module '@strudel/core' {
  export interface StrudelPatternLike {
    getPainters?: () => Array<
      (
        ctx: CanvasRenderingContext2D | undefined,
        time: number,
        haps: unknown[],
        drawTime: [number, number],
      ) => void
    >;
  }

  export interface ReplState {
    schedulerError?: Error;
    evalError?: Error;
    error?: Error;
    code: string;
    activeCode: string;
    pattern?: StrudelPatternLike;
    miniLocations: Array<[number, number]>;
    widgets: Array<{
      type: string;
      from: number;
      to: number;
      id?: string;
      value?: string | number;
      min?: number;
      max?: number;
      step?: number;
    }>;
    pending: boolean;
    started: boolean;
    isDirty?: boolean;
  }

  export interface ReplScheduler {
    started: boolean;
    cps: number;
    start: () => Promise<void>;
    stop: () => void;
    pause: () => void;
    setCps: (cps?: number) => void;
    setPattern: (pattern: unknown, autostart?: boolean) => Promise<void>;
    now: () => number;
  }

  export interface ReplInstance {
    scheduler: ReplScheduler;
    evaluate: (code: string, autostart?: boolean, shouldHush?: boolean) => Promise<unknown>;
    start: () => Promise<void>;
    stop: () => void;
    pause: () => void;
    toggle: () => void;
    setCps: (cps: number) => unknown;
    setPattern: (pattern: unknown, autostart?: boolean) => Promise<unknown>;
    setCode: (code: string) => void;
    state: ReplState;
  }

  export interface ReplOptions {
    onSchedule: (hap: unknown, time: number, cps: number) => unknown;
    getTime: () => number;
    transpiler?: (code: string, options?: Record<string, unknown>) => unknown;
    onEvalError?: (error: Error) => void;
    beforeEval?: (bag: { code: string }) => Promise<void> | void;
    beforeStart?: () => Promise<void> | void;
    afterEval?: (options: {
      code: string;
      pattern: StrudelPatternLike;
      meta?: {
        miniLocations?: Array<[number, number]>;
        widgets?: ReplState['widgets'];
      };
    }) => void;
    onToggle?: (started: boolean) => void;
    onUpdateState?: (state: ReplState) => void;
    id?: string;
    sync?: boolean;
  }

  export function repl(options: ReplOptions): ReplInstance;
  export function evalScope(...scopes: Array<Promise<unknown> | Record<string, unknown>>): Promise<void>;
  export const silence: unknown;
}

declare module '@strudel/webaudio' {
  export interface SuperdoughControllerLike {
    output?: {
      destinationGain?: GainNode | null;
    };
  }

  export function initAudio(options?: {
    disableWorklets?: boolean;
    maxPolyphony?: number;
    audioDeviceName?: string;
    multiChannelOrbits?: boolean;
  }): Promise<void>;
  export function getAudioContext(): AudioContext;
  export function getSuperdoughAudioController(): SuperdoughControllerLike;
  export function webaudioOutput(hap: unknown, time: number, cps: number): Promise<void> | void;
  export function registerSynthSounds(): void;
  export function samples(
    sampleMap: string | Record<string, unknown>,
    baseUrl?: string,
    options?: Record<string, unknown>,
  ): Promise<void>;
  export function resetGlobalEffects(): void;
}

declare module '@strudel/mini' {
  export function mini(pattern: string): unknown;
}

declare module '@strudel/soundfonts' {
  export function registerSoundfonts(): Promise<void>;
}

declare module '@strudel/tonal' {
  export function scale(scaleName: string): unknown;
  export function chord(chordName: string): unknown;
}

declare module '@strudel/draw' {
  import type { ReplScheduler } from '@strudel/core';

  export class Drawer {
    constructor(
      onDraw: (
        haps: unknown[],
        time: number,
        drawTime: [number, number],
        painters?: Array<
          (
            ctx: CanvasRenderingContext2D | undefined,
            time: number,
            haps: unknown[],
            drawTime: [number, number],
          ) => void
        >,
      ) => void,
      drawTime?: [number, number],
    );
    start(scheduler: ReplScheduler): void;
    stop(): void;
    setDrawTime(drawTime: [number, number]): void;
    invalidate(scheduler: ReplScheduler, time?: number): void;
  }

  export function cleanupDraw(removeCanvases?: boolean, id?: string): void;
}

declare module '@strudel/transpiler' {
  export function transpiler(code: string, options?: Record<string, unknown>): {
    output: string;
    locations?: unknown;
  };
}

declare module '@strudel/codemirror' {
  import type { Extension } from '@codemirror/state';
  import type { EditorView, ViewUpdate } from '@codemirror/view';

  export function initEditor(options: {
    initialCode?: string;
    onChange?: (update: ViewUpdate) => void;
    onEvaluate?: () => void;
    onStop?: () => void;
    root: HTMLElement;
    mondo?: boolean;
  }): EditorView;

  export function flash(view: EditorView, ms?: number): void;
  export function activateTheme(themeName: string): void;
  export function initTheme(themeName: string): void;
  export function updateSliderWidgets(view: EditorView, widgets: unknown[]): void;
  export function updateWidgets(view: EditorView, widgets: unknown[]): void;
  export function slider(value: number, min?: number, max?: number, step?: number): unknown;
  export function sliderWithID(
    id: string,
    value: number,
    min?: number,
    max?: number,
    step?: number,
  ): unknown;
  export const sliderPlugin: Extension;
  export const widgetPlugin: Extension;
  export const themes: Record<string, Extension>;
  export const basicSetup: Extension;
}
