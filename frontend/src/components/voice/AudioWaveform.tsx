import { useEffect, useRef, type MutableRefObject } from 'react';
import type { AudioFrameMetrics } from '../../services/audio/audioEngine';

interface AudioWaveformProps {
  metricsRef: MutableRefObject<AudioFrameMetrics>;
  isActive: boolean;
  isMuted: boolean;
}

export function AudioWaveform({ metricsRef, isActive, isMuted }: AudioWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = window.devicePixelRatio || 1;
          const rect = canvas.getBoundingClientRect();
          const width = Math.max(1, Math.floor(rect.width * dpr));
          const height = Math.max(1, Math.floor(rect.height * dpr));

          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }

          ctx.clearRect(0, 0, width, height);

          const midY = height / 2;
          const { waveform: samples, isVoiceActive, level } = metricsRef.current;
          const voiceDetected = isActive && !isMuted && isVoiceActive;
          const barCount = 48;
          const gap = width / barCount;
          const barWidth = Math.max(2 * dpr, gap * 0.45);

          ctx.fillStyle = voiceDetected ? '#6366f1' : 'rgba(113, 113, 122, 0.35)';

          for (let i = 0; i < barCount; i += 1) {
            const sampleIndex = Math.floor((i / barCount) * samples.length);
            const amplitude = voiceDetected ? Math.abs(samples[sampleIndex] || 0) : 0;
            const boosted = amplitude * (1.8 + level * 2.4);
            const barHeight = Math.max(3 * dpr, Math.min(height * 0.88, boosted * height));
            const x = i * gap + (gap - barWidth) / 2;
            const y = midY - barHeight / 2;

            ctx.beginPath();
            ctx.roundRect(x, y, barWidth, barHeight, barWidth / 2);
            ctx.fill();
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [isActive, isMuted, metricsRef]);

  return (
    <div className="w-full max-w-md mx-auto">
      <canvas
        ref={canvasRef}
        className="h-12 w-full rounded-xl bg-muted/40 border border-border/60"
        aria-label="Real-time microphone audio waveform"
      />
    </div>
  );
}
