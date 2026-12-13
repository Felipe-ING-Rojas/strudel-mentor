import { useEffect, useRef, useState } from 'react';
import type { AudioVisualMetrics } from '../types/mentor';

export interface AudioVisualizerProps {
  isPlaying: boolean;
  getAudioMetrics: () => AudioVisualMetrics;
}

const BAR_COUNT = 20;

export function AudioVisualizer({
  isPlaying,
  getAudioMetrics,
}: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeBeat, setActiveBeat] = useState<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawFrame = (bins?: Uint8Array) => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const gap = 2;
      const barWidth = Math.max(2, (width - gap * (BAR_COUNT - 1)) / BAR_COUNT);

      for (let i = 0; i < BAR_COUNT; i++) {
        let level = 0;
        if (bins && bins.length > 0) {
          // Focus on the musically richest lower-mid frequency bins
          const binIdx = Math.min(
            bins.length - 1,
            Math.floor((i / BAR_COUNT) * Math.min(bins.length, 44)),
          );
          level = bins[binIdx] / 255;
        }

        const barHeight = Math.max(2, Math.round(level * (height - 2)));
        const x = i * (barWidth + gap);
        const y = height - barHeight;

        if (!bins || level < 0.04) {
          ctx.fillStyle = '#27272a';
        } else if (level > 0.72) {
          ctx.fillStyle = '#22d3ee';
        } else {
          ctx.fillStyle = '#34d399';
        }

        ctx.fillRect(x, y, barWidth, barHeight);
      }
    };

    if (!isPlaying) {
      setActiveBeat(0);
      drawFrame();
      return;
    }

    let rafId = 0;
    let lastBeat = -1;

    const renderLoop = () => {
      const metrics = getAudioMetrics();
      drawFrame(metrics.bins);
      if (metrics.beat !== lastBeat) {
        lastBeat = metrics.beat;
        setActiveBeat(metrics.beat);
      }
      rafId = window.requestAnimationFrame(renderLoop);
    };

    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, getAudioMetrics]);

  return (
    <div
      className="flex items-center gap-2.5 rounded-lg border border-zinc-800 bg-zinc-950/90 px-2.5 py-1"
      aria-label="Visualizador de actividad de audio y pulso"
    >
      <canvas
        ref={canvasRef}
        width={118}
        height={22}
        className="block h-[22px] w-[118px]"
      />
      <div
        className="flex items-center gap-1 border-l border-zinc-800 pl-2"
        title="Pulso del ciclo (4 tiempos)"
      >
        {[1, 2, 3, 4].map((step) => {
          const isLit = isPlaying && activeBeat === step;
          return (
            <span
              key={step}
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                isLit
                  ? step === 1
                    ? 'bg-cyan-400 shadow-[0_0_6px_#22d3ee]'
                    : 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                  : 'bg-zinc-700'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
