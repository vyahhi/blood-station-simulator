import { useEffect, useRef } from 'react';
import { soundEngine } from '../game/sound';

interface EcgMonitorProps {
  bpm: number;
  status: 'normal' | 'warning' | 'danger' | 'flatline' | 'perfect';
  pumping: boolean;
}

export function EcgMonitor({ bpm, status, pumping }: EcgMonitorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ bpm, status, pumping });
  stateRef.current = { bpm, status, pumping };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const width = canvas.width;
    const height = canvas.height;
    const midY = height * 0.56;

    const history = new Float32Array(width).fill(midY);
    let writeX = 0;
    let phase = 0;
    let lastTime = performance.now();
    let beepedInCycle = false;

    const sampleWaveform = (p: number): number => {
      // p in [0, 1) represents one heartbeat cycle (P-QRS-T)
      if (p > 0.12 && p < 0.2) {
        // P wave
        return -Math.sin(((p - 0.12) / 0.08) * Math.PI) * 5;
      }
      if (p >= 0.25 && p < 0.28) {
        // Q dip
        return ((p - 0.25) / 0.03) * 8;
      }
      if (p >= 0.28 && p < 0.32) {
        // R spike
        const t = (p - 0.28) / 0.04;
        return 8 - Math.sin(t * Math.PI) * 38;
      }
      if (p >= 0.32 && p < 0.36) {
        // S dip
        const t = (p - 0.32) / 0.04;
        return Math.sin(t * Math.PI) * 14;
      }
      if (p >= 0.48 && p < 0.62) {
        // T wave
        return -Math.sin(((p - 0.48) / 0.14) * Math.PI) * 9;
      }
      return 0;
    };

    const colorForStatus = (s: EcgMonitorProps['status']) => {
      switch (s) {
        case 'perfect':
          return '#34d399';
        case 'warning':
          return '#fbbf24';
        case 'danger':
        case 'flatline':
          return '#f43f5e';
        default:
          return '#22c55e';
      }
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const { bpm: curBpm, status: curStatus, pumping: isPumping } =
        stateRef.current;

      const pxPerSec = 140;
      const steps = Math.max(1, Math.round(pxPerSec * dt));
      const beatsPerSec = curStatus === 'flatline' ? 0 : curBpm / 60;

      for (let i = 0; i < steps; i++) {
        const stepDt = dt / steps;
        if (curStatus === 'flatline') {
          history[writeX] = midY + (Math.random() - 0.5) * 1.2;
        } else {
          phase += beatsPerSec * stepDt;
          if (phase >= 1) {
            phase -= 1;
            beepedInCycle = false;
          }
          if (phase >= 0.29 && !beepedInCycle && isPumping) {
            beepedInCycle = true;
            const intensity = Math.min(1, Math.max(0, (curBpm - 72) / 90));
            soundEngine.playEcgBeep(intensity);
          }
          const offset = sampleWaveform(phase);
          history[writeX] = midY + offset;
        }
        writeX = (writeX + 1) % width;
      }

      // Background
      ctx.fillStyle = '#07110d';
      ctx.fillRect(0, 0, width, height);

      // Subtle ECG grid
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const strokeColor = colorForStatus(curStatus);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.2;
      ctx.shadowColor = strokeColor;
      ctx.shadowBlur = 8;

      const gap = 14;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < width; i++) {
        const distBehind = (writeX - i + width) % width;
        if (distBehind < gap && distBehind > 0) {
          started = false;
          continue;
        }
        const y = history[i];
        if (!started) {
          ctx.moveTo(i, y);
          started = true;
        } else {
          ctx.lineTo(i, y);
        }
      }
      ctx.stroke();

      // Leading glowing dot
      const headX = (writeX - 1 + width) % width;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(headX, history[headX], 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div className="ecg-shell">
      <div className="ecg-meta">
        <span className="ecg-tag">ECG LEAD II</span>
        <span className={`ecg-bpm ecg-${status}`}>
          {status === 'flatline' ? '--- BPM' : `${Math.round(bpm)} BPM`}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={420}
        height={84}
        className="ecg-canvas"
      />
    </div>
  );
}
