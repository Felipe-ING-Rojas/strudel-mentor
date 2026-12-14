import { useEffect, useLayoutEffect, useRef } from 'react';
import { javascript } from '@codemirror/lang-javascript';
import { defaultHighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { EditorState, Prec, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import {
  basicSetup,
  flash,
  sliderPlugin,
  themes,
  updateSliderWidgets,
  updateWidgets,
  widgetPlugin,
} from '@strudel/codemirror';
import type { StrudelWidgetConfig } from '../types/mentor';

const setHighlightedLineEffect = StateEffect.define<number | null>();

const highlightedLineField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    let next = decorations.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(setHighlightedLineEffect)) {
        const lineNum = effect.value;
        if (lineNum === null || lineNum < 1 || lineNum > tr.state.doc.lines) {
          next = Decoration.none;
        } else {
          const line = tr.state.doc.line(lineNum);
          next = Decoration.set([
            Decoration.line({ class: 'cm-mentor-new-line' }).range(line.from),
          ]);
        }
      }
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

export interface StrudelCodeEditorProps {
  code: string;
  highlightedLine: number | null;
  highlightToken: number;
  widgets: StrudelWidgetConfig[];
  onChange: (nextCode: string) => void;
  onEvaluateShortcut: () => void;
  onStopShortcut: () => void;
}

export function StrudelCodeEditor({
  code,
  highlightedLine,
  highlightToken,
  widgets,
  onChange,
  onEvaluateShortcut,
  onStopShortcut,
}: StrudelCodeEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const isExternalSyncRef = useRef(false);

  const callbacksRef = useRef({ onChange, onEvaluateShortcut, onStopShortcut });
  useEffect(() => {
    callbacksRef.current = { onChange, onEvaluateShortcut, onStopShortcut };
  }, [onChange, onEvaluateShortcut, onStopShortcut]);

  useLayoutEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    let view: EditorView | null = null;
    try {
      const studioTheme = themes.tokyoNight ?? themes.strudelTheme ?? [];

      const state = EditorState.create({
        doc: code,
        extensions: [
          basicSetup,
          lineNumbers(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          EditorView.lineWrapping,
          javascript(),
          syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
          studioTheme,
          sliderPlugin,
          widgetPlugin,
          highlightedLineField,
          EditorView.updateListener.of((update) => {
            if (update.docChanged && !isExternalSyncRef.current) {
              callbacksRef.current.onChange(update.state.doc.toString());
            }
          }),
          Prec.highest(
            keymap.of([
              {
                key: 'Ctrl-Enter',
                run: () => {
                  callbacksRef.current.onEvaluateShortcut();
                  return true;
                },
              },
              {
                key: 'Mod-Enter',
                run: () => {
                  callbacksRef.current.onEvaluateShortcut();
                  return true;
                },
              },
              {
                key: 'Alt-Enter',
                run: () => {
                  callbacksRef.current.onEvaluateShortcut();
                  return true;
                },
              },
              {
                key: 'Ctrl-.',
                run: () => {
                  callbacksRef.current.onStopShortcut();
                  return true;
                },
              },
              {
                key: 'Alt-.',
                preventDefault: true,
                run: () => {
                  callbacksRef.current.onStopShortcut();
                  return true;
                },
              },
            ]),
          ),
        ],
      });

      view = new EditorView({ state, parent });
      viewRef.current = view;
    } catch (err) {
      console.error('[StrudelCodeEditor] Error al inicializar CodeMirror:', err);
    }

    return () => {
      view?.destroy();
      viewRef.current = null;
    };
    // Mount editor once; external code updates are synced in the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync programmatic code changes (e.g. from useStepSequencer) without recreating the editor
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    const currentDoc = view.state.doc.toString();
    if (currentDoc !== code) {
      isExternalSyncRef.current = true;
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: code },
      });
      isExternalSyncRef.current = false;
    }
  }, [code]);

  // Sync inline Strudel sliders (`slider(...)`) and visualizers (`._pianoroll()`, `._scope()`)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    const docLen = view.state.doc.length;
    const safeWidgets = widgets.filter(
      (w) =>
        typeof w.from === 'number' &&
        typeof w.to === 'number' &&
        w.from >= 0 &&
        w.to >= w.from &&
        w.to <= docLen,
    );

    const sliders = safeWidgets.filter((w) => w.type === 'slider');
    const blockWidgets = safeWidgets.filter((w) => w.type !== 'slider');

    try {
      updateSliderWidgets(view, sliders);
      updateWidgets(view, blockWidgets);
    } catch (err) {
      console.warn('[StrudelCodeEditor] widget sync warning:', err);
    }
  }, [widgets]);

  // Apply animated highlight decoration on linea_nueva whenever a new step fires
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    if (highlightedLine === null) {
      view.dispatch({ effects: setHighlightedLineEffect.of(null) });
      return;
    }

    const clampedLine = Math.min(
      Math.max(1, highlightedLine),
      view.state.doc.lines,
    );

    // Clear first and re-apply on next frame so the CSS animation reliably restarts
    view.dispatch({ effects: setHighlightedLineEffect.of(null) });
    const rafId = window.requestAnimationFrame(() => {
      if (!viewRef.current) return;
      const doc = viewRef.current.state.doc;
      const safeLine = Math.min(Math.max(1, clampedLine), doc.lines);
      const lineInfo = doc.line(safeLine);
      viewRef.current.dispatch({
        effects: [
          setHighlightedLineEffect.of(safeLine),
          EditorView.scrollIntoView(lineInfo.from, { y: 'center' }),
        ],
      });
      try {
        flash(viewRef.current, 180);
      } catch {
        // Optional flash feedback from @strudel/codemirror
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [highlightedLine, highlightToken]);

  return (
    <div
      ref={containerRef}
      className="strudel-editor-host h-full w-full overflow-hidden bg-zinc-950/90"
      aria-label="Editor de código Strudel"
    />
  );
}
