import { useCallback, useEffect, useRef, useState } from 'react';
import type { LearningMode, MentorStep } from '../types/mentor';

const AUTO_STEP_INTERVAL_MS = 5000;

export interface UseStepSequencerOptions {
  mode: LearningMode;
  onApplyCode: (code: string, highlightedLine: number) => void;
  onStepExplain: (step: MentorStep, stepIndex: number, totalSteps: number) => void;
  onEvaluateAudio: (code: string) => Promise<boolean>;
}

export interface UseStepSequencerReturn {
  steps: MentorStep[];
  currentStepIndex: number;
  totalSteps: number;
  isSequenceActive: boolean;
  isAutoRunning: boolean;
  hasNextStep: boolean;
  startSequence: (steps: MentorStep[]) => Promise<void>;
  nextStep: () => Promise<void>;
  cancelSequence: () => void;
}

export function useStepSequencer({
  mode,
  onApplyCode,
  onStepExplain,
  onEvaluateAudio,
}: UseStepSequencerOptions): UseStepSequencerReturn {
  const [steps, setSteps] = useState<MentorStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [isAutoRunning, setIsAutoRunning] = useState(false);

  const stepsRef = useRef<MentorStep[]>([]);
  const indexRef = useRef(-1);
  const modeRef = useRef<LearningMode>(mode);
  const timerRef = useRef<number | null>(null);
  const runIdRef = useRef(0);

  const callbacksRef = useRef({ onApplyCode, onStepExplain, onEvaluateAudio });
  useEffect(() => {
    callbacksRef.current = { onApplyCode, onStepExplain, onEvaluateAudio };
  }, [onApplyCode, onStepExplain, onEvaluateAudio]);

  const clearScheduledTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsAutoRunning(false);
  }, []);

  const executeStep = useCallback(
    async (stepList: MentorStep[], index: number, activeRunId: number) => {
      if (activeRunId !== runIdRef.current) return;
      const step = stepList[index];
      if (!step) return;

      indexRef.current = index;
      setCurrentStepIndex(index);

      // Update editor code + trigger animated line highlight first
      callbacksRef.current.onApplyCode(step.codigo_acumulado, step.linea_nueva);
      callbacksRef.current.onStepExplain(step, index, stepList.length);

      // Automatically trigger Play on Step 1 and hot-swap live audio on Steps 2..N
      await callbacksRef.current.onEvaluateAudio(step.codigo_acumulado);

      if (activeRunId !== runIdRef.current) return;

      const hasMore = index + 1 < stepList.length;
      if (hasMore && modeRef.current === 'auto') {
        setIsAutoRunning(true);
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setIsAutoRunning(false);
          void executeStep(stepList, index + 1, activeRunId);
        }, AUTO_STEP_INTERVAL_MS);
      } else {
        setIsAutoRunning(false);
      }
    },
    [],
  );

  const cancelSequence = useCallback(() => {
    runIdRef.current += 1;
    clearScheduledTimer();
    stepsRef.current = [];
    indexRef.current = -1;
    setSteps([]);
    setCurrentStepIndex(-1);
  }, [clearScheduledTimer]);

  const startSequence = useCallback(
    async (incomingSteps: MentorStep[]) => {
      if (!incomingSteps.length) return;

      runIdRef.current += 1;
      const activeRunId = runIdRef.current;
      clearScheduledTimer();

      stepsRef.current = incomingSteps;
      setSteps(incomingSteps);

      if (modeRef.current === 'fast') {
        const lastIndex = incomingSteps.length - 1;
        const lastStep = incomingSteps[lastIndex];
        const combinedExplanation =
          incomingSteps.length > 1
            ? incomingSteps
                .map((s, idx) => `Capa ${idx + 1}: ${s.explicacion}`)
                .join('\n')
            : lastStep.explicacion;

        indexRef.current = lastIndex;
        setCurrentStepIndex(lastIndex);

        callbacksRef.current.onApplyCode(
          lastStep.codigo_acumulado,
          lastStep.linea_nueva,
        );
        callbacksRef.current.onStepExplain(
          { ...lastStep, explicacion: combinedExplanation },
          lastIndex,
          incomingSteps.length,
        );
        await callbacksRef.current.onEvaluateAudio(lastStep.codigo_acumulado);
        return;
      }

      await executeStep(incomingSteps, 0, activeRunId);
    },
    [clearScheduledTimer, executeStep],
  );

  const nextStep = useCallback(async () => {
    const stepList = stepsRef.current;
    const nextIdx = indexRef.current + 1;
    if (nextIdx <= 0 || nextIdx >= stepList.length) return;

    runIdRef.current += 1;
    clearScheduledTimer();
    const activeRunId = runIdRef.current;
    await executeStep(stepList, nextIdx, activeRunId);
  }, [clearScheduledTimer, executeStep]);

  // React cleanly if the user switches learning mode mid-sequence
  useEffect(() => {
    const previousMode = modeRef.current;
    modeRef.current = mode;

    if (previousMode === mode) return;

    const stepList = stepsRef.current;
    const currentIdx = indexRef.current;
    const hasMore = currentIdx >= 0 && currentIdx + 1 < stepList.length;

    if (!hasMore) {
      clearScheduledTimer();
      return;
    }

    if (mode === 'manual') {
      clearScheduledTimer();
      return;
    }

    if (mode === 'auto') {
      clearScheduledTimer();
      const activeRunId = runIdRef.current;
      setIsAutoRunning(true);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setIsAutoRunning(false);
        void executeStep(stepList, currentIdx + 1, activeRunId);
      }, AUTO_STEP_INTERVAL_MS);
      return;
    }

    if (mode === 'fast') {
      clearScheduledTimer();
      const activeRunId = runIdRef.current;
      const lastIndex = stepList.length - 1;
      void executeStep(stepList, lastIndex, activeRunId);
    }
  }, [mode, clearScheduledTimer, executeStep]);

  // Cleanup timer on unmount to prevent memory/timer leaks
  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const totalSteps = steps.length;
  const hasNextStep = currentStepIndex >= 0 && currentStepIndex + 1 < totalSteps;
  const isSequenceActive = totalSteps > 0 && currentStepIndex >= 0;

  return {
    steps,
    currentStepIndex,
    totalSteps,
    isSequenceActive,
    isAutoRunning,
    hasNextStep,
    startSequence,
    nextStep,
    cancelSequence,
  };
}
