import { useCallback, useEffect, useRef, useState } from 'react';
import { AiSettingsModal } from './components/AiSettingsModal';
import { ChatMentorPanel } from './components/ChatMentorPanel';
import { FavoritesDrawer } from './components/FavoritesDrawer';
import { StudioPanel } from './components/StudioPanel';
import { useStepSequencer } from './hooks/useStepSequencer';
import { useStrudelEngine } from './hooks/useStrudelEngine';
import {
  createFavoriteSnippet,
  insertSnippetIntoStack,
  loadFavorites,
  saveFavorites,
} from './services/favoritesService';
import {
  askLlmMentor,
  isLlmConfigReady,
  LlmMentorError,
  loadLlmConfig,
  saveLlmConfig,
} from './services/llmProviderService';
import type {
  ChatMessage,
  ConversationTurn,
  FavoriteCategory,
  FavoriteSnippet,
  LearningMode,
  LlmProviderConfig,
  MasterclassPreset,
  MentorStep,
} from './types/mentor';

const LEARNING_MODE_STORAGE_KEY = 'strudel-mentor:learning-mode';

const INITIAL_STARTER_CODE = `// Pulsa Play (Ctrl+Enter) para probar el motor o pídele una pista al Mentor
stack(
  s("bd sd [~ bd] sd").gain(0.85),
  s("hh*8").gain(0.3).pan(0.6)
)`;

function readStoredLearningMode(): LearningMode {
  try {
    const saved = window.localStorage.getItem(LEARNING_MODE_STORAGE_KEY);
    if (saved === 'fast' || saved === 'auto' || saved === 'manual') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'auto';
}

function createMessageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function App() {
  const [llmConfig, setLlmConfig] = useState<LlmProviderConfig>(loadLlmConfig);
  const [learningMode, setLearningMode] = useState<LearningMode>(
    readStoredLearningMode,
  );
  const [favorites, setFavorites] = useState<FavoriteSnippet[]>(loadFavorites);
  const [isAiSettingsOpen, setIsAiSettingsOpen] = useState<boolean>(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState<boolean>(false);

  const [code, setCode] = useState<string>(INITIAL_STARTER_CODE);
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);
  const [highlightToken, setHighlightToken] = useState<number>(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState<boolean>(false);

  const codeRef = useRef(code);
  const historyRef = useRef<ConversationTurn[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    codeRef.current = code;
  }, [code]);

  const engine = useStrudelEngine();
  const {
    evaluate: evaluateAudio,
    stop: stopAudio,
    prepareAudio,
    clearError: clearEngineError,
    setBpm,
    getAudioMetrics,
    isPlaying,
  } = engine;

  const handleApplyStepCode = useCallback(
    (nextCode: string, newLine: number) => {
      codeRef.current = nextCode;
      setCode(nextCode);
      setHighlightedLine(newLine);
      setHighlightToken((prev) => prev + 1);
    },
    [],
  );

  const handleStepExplain = useCallback(
    (step: MentorStep, stepIndex: number, totalSteps: number) => {
      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: 'mentor',
          content: step.explicacion,
          timestamp: Date.now(),
          stepIndex,
          totalSteps,
          highlightedLine: step.linea_nueva,
        },
      ]);
    },
    [],
  );

  const sequencer = useStepSequencer({
    mode: learningMode,
    onApplyCode: handleApplyStepCode,
    onStepExplain: handleStepExplain,
    onEvaluateAudio: evaluateAudio,
  });
  const { startSequence, nextStep, cancelSequence } = sequencer;

  const handleSaveLlmConfig = useCallback((nextConfig: LlmProviderConfig) => {
    setLlmConfig(nextConfig);
    saveLlmConfig(nextConfig);
  }, []);

  const handleChangeLearningMode = useCallback((nextMode: LearningMode) => {
    setLearningMode(nextMode);
    try {
      window.localStorage.setItem(LEARNING_MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleCodeChange = useCallback((nextCode: string) => {
    codeRef.current = nextCode;
    setCode(nextCode);
  }, []);

  const handlePlay = useCallback(() => {
    void evaluateAudio(codeRef.current);
  }, [evaluateAudio]);

  const handleStop = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsSending(false);
    cancelSequence();
    stopAudio();
    setHighlightedLine(null);
  }, [cancelSequence, stopAudio]);

  const handleNextStep = useCallback(() => {
    void prepareAudio();
    void nextStep();
  }, [prepareAudio, nextStep]);

  const handleLaunchPreset = useCallback(
    async (preset: MasterclassPreset) => {
      // Unlock AudioContext immediately inside the user's preset click gesture
      void prepareAudio();

      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setIsSending(false);
      cancelSequence();
      setBpm(preset.bpm);

      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: 'user',
          content: `Masterclass Pro: ${preset.title} (${preset.artistInspiration} · ${preset.bpm} BPM)`,
          timestamp: Date.now(),
        },
      ]);

      const finalStep = preset.pasos[preset.pasos.length - 1];
      historyRef.current = [
        ...historyRef.current.slice(-6),
        {
          role: 'user',
          text: `Cargué el preset Masterclass "${preset.title}" (${preset.artistInspiration}, ${preset.bpm} BPM).`,
        },
        {
          role: 'model',
          text: JSON.stringify({
            resumen: finalStep.explicacion,
            codigo_final: finalStep.codigo_acumulado,
          }),
        },
      ];

      await startSequence(preset.pasos);
    },
    [prepareAudio, cancelSequence, setBpm, startSequence],
  );

  const handleSendMessage = useCallback(
    async (userText: string) => {
      const trimmed = userText.trim();
      if (!trimmed) return;

      // Unlock AudioContext immediately inside the user's submit gesture
      // only if the AI provider config is complete, so config errors never touch audio state.
      if (isLlmConfigReady(llmConfig)) {
        void prepareAudio();
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: 'user',
          content: trimmed,
          timestamp: Date.now(),
        },
      ]);

      setIsSending(true);
      try {
        const currentEditorCode = codeRef.current;
        const response = await askLlmMentor({
          config: llmConfig,
          userMessage: trimmed,
          currentCode: currentEditorCode,
          history: historyRef.current,
          signal: controller.signal,
        });

        const finalStep = response.pasos[response.pasos.length - 1];
        historyRef.current = [
          ...historyRef.current.slice(-6),
          { role: 'user', text: trimmed },
          {
            role: 'model',
            text: JSON.stringify({
              resumen: finalStep.explicacion,
              codigo_final: finalStep.codigo_acumulado,
            }),
          },
        ];

        setIsSending(false);
        await startSequence(response.pasos);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setIsSending(false);
          return;
        }

        const errorText =
          err instanceof LlmMentorError
            ? err.message
            : 'Ocurrió un error inesperado al consultar a la IA. El código actual de tu editor sigue intacto.';

        setMessages((prev) => [
          ...prev,
          {
            id: createMessageId(),
            role: 'error',
            content: errorText,
            timestamp: Date.now(),
          },
        ]);
        setIsSending(false);
      }
    },
    [llmConfig, prepareAudio, startSequence],
  );

  /* ===========================
   * Favorites Library Handlers
   * =========================== */

  const handleSaveFavorite = useCallback(
    (input: {
      title: string;
      code: string;
      category: FavoriteCategory;
      tags: string[];
      bpm: number;
    }) => {
      const nextSnippet = createFavoriteSnippet(input);
      setFavorites((prev) => {
        const updated = [nextSnippet, ...prev];
        saveFavorites(updated);
        return updated;
      });
    },
    [],
  );

  const handleDeleteFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      saveFavorites(updated);
      return updated;
    });
  }, []);

  const handleLoadFavorite = useCallback(
    (snippet: FavoriteSnippet) => {
      cancelSequence();
      codeRef.current = snippet.code;
      setCode(snippet.code);
      setHighlightedLine(1);
      setHighlightToken((prev) => prev + 1);

      if (snippet.bpm) {
        setBpm(snippet.bpm);
      }
      if (isPlaying) {
        void evaluateAudio(snippet.code);
      }
    },
    [cancelSequence, setBpm, isPlaying, evaluateAudio],
  );

  const handleInsertFavoriteIntoStack = useCallback(
    (snippet: FavoriteSnippet) => {
      cancelSequence();
      const mergedCode = insertSnippetIntoStack(codeRef.current, snippet.code);
      const totalLines = mergedCode.split('\n').length;
      const highlightTarget = Math.max(1, totalLines - 1);

      codeRef.current = mergedCode;
      setCode(mergedCode);
      setHighlightedLine(highlightTarget);
      setHighlightToken((prev) => prev + 1);

      if (isPlaying) {
        void evaluateAudio(mergedCode);
      }
    },
    [cancelSequence, isPlaying, evaluateAudio],
  );

  const handleImportFavorites = useCallback((incoming: FavoriteSnippet[]) => {
    setFavorites((prev) => {
      const existingIds = new Set(prev.map((item) => item.id));
      const newUnique = incoming.filter((item) => !existingIds.has(item.id));
      const updated = [...newUnique, ...prev];
      saveFavorites(updated);
      return updated;
    });
  }, []);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-zinc-950 text-zinc-100 lg:flex-row">
      <ChatMentorPanel
        messages={messages}
        llmConfig={llmConfig}
        learningMode={learningMode}
        isSending={isSending}
        hasEditorCode={code.trim().length > 0}
        hasNextStep={sequencer.hasNextStep}
        isAutoRunning={sequencer.isAutoRunning}
        currentStepIndex={sequencer.currentStepIndex}
        totalSteps={sequencer.totalSteps}
        onOpenAiSettings={() => setIsAiSettingsOpen(true)}
        onChangeLearningMode={handleChangeLearningMode}
        onSendMessage={handleSendMessage}
        onLaunchPreset={handleLaunchPreset}
        onNextStep={handleNextStep}
      />

      <StudioPanel
        code={code}
        highlightedLine={highlightedLine}
        highlightToken={highlightToken}
        widgets={engine.editorWidgets}
        status={engine.status}
        isPlaying={engine.isPlaying}
        isLoadingSamples={engine.isLoadingSamples}
        samplesLoaded={engine.samplesLoaded}
        samplesWarning={engine.samplesWarning}
        evalError={engine.evalError}
        bpm={engine.bpm}
        favoritesCount={favorites.length}
        currentStepIndex={sequencer.currentStepIndex}
        totalSteps={sequencer.totalSteps}
        getAudioMetrics={getAudioMetrics}
        onCodeChange={handleCodeChange}
        onChangeBpm={setBpm}
        onPlay={handlePlay}
        onStop={handleStop}
        onDismissError={clearEngineError}
        onOpenFavorites={() => setIsFavoritesOpen(true)}
      />

      <AiSettingsModal
        isOpen={isAiSettingsOpen}
        config={llmConfig}
        onClose={() => setIsAiSettingsOpen(false)}
        onSave={handleSaveLlmConfig}
      />

      <FavoritesDrawer
        isOpen={isFavoritesOpen}
        favorites={favorites}
        currentCode={code}
        currentBpm={engine.bpm}
        onClose={() => setIsFavoritesOpen(false)}
        onSaveFavorite={handleSaveFavorite}
        onDeleteFavorite={handleDeleteFavorite}
        onLoadFavorite={handleLoadFavorite}
        onInsertFavoriteIntoStack={handleInsertFavoriteIntoStack}
        onImportFavorites={handleImportFavorites}
      />
    </div>
  );
}

export default App;
