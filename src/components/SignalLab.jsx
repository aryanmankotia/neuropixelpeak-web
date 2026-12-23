import { useEffect, useRef, useState } from 'react';
import { withViewTransition } from '../utils/viewTransition';
import { useViewportActive } from '../hooks/useViewportActive';
import { useGpuTier } from '../hooks/useGpuTier';

const MODES = [
  {
    id: 'raw',
    label: 'Direct Decoder',
    status: 'High noise · Unfiltered spikes',
    note: 'Raw signal-to-action mapping reacts to every transient fluctuation and physiological artifact.',
  },
  {
    id: 'fatigue',
    label: 'Fatigue Drift',
    status: 'Elevated entropy · Static threshold',
    note: 'As session fatigue shifts baseline EEG rhythms, static decoders lose stability and drop intent.',
  },
  {
    id: 'axion',
    label: 'AXION Shared Control',
    status: 'Persistent intent · Bounded assistance',
    note: 'AXION filters uncertainty, maintains temporal intent context, and keeps the user in control.',
  },
];

export default function SignalLab() {
  const [mode, setMode] = useState('axion');
  const panelRef = useRef(null);
  const canvasRef = useRef(null);
  const modeRef = useRef(mode);
  const isActive = useViewportActive(panelRef, { rootMargin: '120px 0px' });
  const { effectiveQuality } = useGpuTier();
  const isStatic = effectiveQuality === 'static';
  modeRef.current = mode;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let rafId = 0;
    let t = 0;
    let w = 1;
    let h = 1;

    const drawFrame = () => {
      const currentMode = modeRef.current;

      ctx.clearRect(0, 0, w, h);

      // Background subtle baseline axis
      const midY = h * 0.52;
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const y = (h / 4) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Draw 3 subtle multi-channel surface EEG traces
      const channels = [
        { offset: -54, amp: 14, freq: 0.022, speed: 1.5 },
        { offset: 0, amp: 18, freq: 0.017, speed: 1.15 },
        { offset: 58, amp: 12, freq: 0.028, speed: 1.85 },
      ];

      channels.forEach((ch, idx) => {
        ctx.beginPath();
        const noiseScale = currentMode === 'raw' ? 1.55 : currentMode === 'fatigue' ? 1.15 : 0.48;
        ctx.strokeStyle =
          currentMode === 'axion'
            ? `rgba(148, 163, 184, ${0.16 + idx * 0.04})`
            : `rgba(200, 138, 90, ${0.18 + idx * 0.06})`;
        ctx.lineWidth = 1.15;

        for (let x = 0; x <= w; x += 4) {
          const drift = currentMode === 'fatigue' ? Math.sin(x * 0.004 + t * 0.4) * 26 : 0;
          const wave =
            Math.sin(x * ch.freq + t * ch.speed + idx) * ch.amp +
            Math.sin(x * 0.055 - t * 2.6 + idx * 2) * (9 * noiseScale) +
            Math.cos(x * 0.11 + t * 3.1) * (4.5 * noiseScale);
          const y = midY + ch.offset + wave + drift;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      // Draw target intent envelope
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(242, 245, 248, 0.25)';
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 1.25;
      for (let x = 0; x <= w; x += 5) {
        const y = midY + Math.sin(x * 0.0075 - t * 0.55) * (h * 0.22);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw decoded output trajectory
      ctx.beginPath();
      ctx.lineWidth = 2.6;
      const strokeGrad = ctx.createLinearGradient(0, 0, w, 0);
      if (currentMode === 'axion') {
        strokeGrad.addColorStop(0, '#38bdf8');
        strokeGrad.addColorStop(0.6, '#2dd4bf');
        strokeGrad.addColorStop(1, '#e0f2fe');
      } else if (currentMode === 'fatigue') {
        strokeGrad.addColorStop(0, '#c88a5a');
        strokeGrad.addColorStop(1, '#f59e0b');
      } else {
        strokeGrad.addColorStop(0, '#94a3b8');
        strokeGrad.addColorStop(1, '#f87171');
      }
      ctx.strokeStyle = strokeGrad;

      for (let x = 0; x <= w; x += 3) {
        const targetY = midY + Math.sin(x * 0.0075 - t * 0.55) * (h * 0.22);
        let err = 0;
        if (currentMode === 'raw') {
          err =
            Math.sin(x * 0.065 + t * 3.4) * 28 +
            Math.cos(x * 0.14 - t * 4.1) * 15;
        } else if (currentMode === 'fatigue') {
          err =
            Math.sin(x * 0.012 + t * 0.9) * 32 +
            Math.sin(x * 0.048 - t * 2.1) * 14 +
            (x / w) * 24;
        } else {
          err = Math.sin(x * 0.018 + t * 0.8) * 3.6;
        }
        const y = targetY + err;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Subtle leading focus marker near right side
      const probeX = w * 0.78;
      const probeTargetY = midY + Math.sin(probeX * 0.0075 - t * 0.55) * (h * 0.22);
      const probeErr =
        currentMode === 'axion'
          ? Math.sin(probeX * 0.018 + t * 0.8) * 3.6
          : currentMode === 'fatigue'
            ? Math.sin(probeX * 0.012 + t * 0.9) * 32 + 18
            : Math.sin(probeX * 0.065 + t * 3.4) * 28;

      ctx.beginPath();
      ctx.arc(probeX, probeTargetY + probeErr, 5, 0, Math.PI * 2);
      ctx.fillStyle = currentMode === 'axion' ? '#2dd4bf' : '#c88a5a';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(probeX, probeTargetY + probeErr, 12, 0, Math.PI * 2);
      ctx.strokeStyle =
        currentMode === 'axion' ? 'rgba(45, 212, 191, 0.35)' : 'rgba(200, 138, 90, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame();
    };

    resize();
    window.addEventListener('resize', resize);

    if (isStatic || !isActive) {
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    const tick = () => {
      drawFrame();
      t += 0.022;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isActive, isStatic, mode]);

  const active = MODES.find((m) => m.id === mode);

  return (
    <div ref={panelRef} className="lab-panel" aria-label="Interactive EEG Signal Simulation">
      <div className="lab-toolbar">
        <div className="lab-modes" role="tablist" aria-label="Signal simulation modes">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              className={`lab-mode-btn ${mode === m.id ? 'active' : ''}`}
              onClick={() => withViewTransition(() => setMode(m.id))}
            >
              {m.label}
            </button>
          ))}
        </div>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            letterSpacing: '0.06em',
            color: mode === 'axion' ? 'var(--accent-teal)' : 'var(--accent-copper)',
          }}
        >
          {active.status}
        </span>
      </div>

      <canvas ref={canvasRef} className="lab-canvas" />

      <div className="lab-footer">
        <span>{active.note}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', opacity: 0.7 }}>
          Illustrative simulation · Not live patient telemetry
        </span>
      </div>
    </div>
  );
}
