import React, { useCallback, useRef } from 'react';
import { normalizeShadowAngle } from '../lib/shadowUtils';

interface ShadowAngleDialProps {
  /** Angle in degrees [0, 360). 0° = right, 90° = down, 180° = left, 270° = up. */
  angle: number;
  /** Visual distance strength [0..1] to stretch the needle slightly; 0 draws a centered glow dot. */
  distance?: number;
  maxDistance?: number;
  color?: string;
  size?: number;
  onChangeLive: (angle: number) => void;
  onCommit: (angle: number) => void;
}

/**
 * Interactive Photoshop-style polar angle dial for drop shadow direction.
 * Click or drag anywhere on the dial; hold Shift to snap to 15° increments.
 */
export const ShadowAngleDial: React.FC<ShadowAngleDialProps> = ({
  angle,
  distance = 0,
  maxDistance = 60,
  color = '#84CC16',
  size = 80,
  onChangeLive,
  onCommit,
}) => {
  const dialRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const lastAngleRef = useRef(normalizeShadowAngle(angle));

  const computeAngleFromEvent = useCallback((clientX: number, clientY: number, snap: boolean) => {
    const el = dialRef.current;
    if (!el) return lastAngleRef.current;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    deg = normalizeShadowAngle(deg);
    if (snap) {
      deg = normalizeShadowAngle(Math.round(deg / 15) * 15);
    }
    return deg;
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const next = computeAngleFromEvent(e.clientX, e.clientY, e.shiftKey);
    lastAngleRef.current = next;
    onChangeLive(next);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const next = computeAngleFromEvent(e.clientX, e.clientY, e.shiftKey);
    lastAngleRef.current = next;
    onChangeLive(next);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
    const next = computeAngleFromEvent(e.clientX, e.clientY, e.shiftKey);
    lastAngleRef.current = next;
    onCommit(next);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 15 : 1;
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      next = normalizeShadowAngle(angle + step);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      next = normalizeShadowAngle(angle - step);
    }
    if (next !== null) {
      e.preventDefault();
      lastAngleRef.current = next;
      onCommit(next);
    }
  };

  const normAngle = normalizeShadowAngle(angle);
  const rad = (normAngle * Math.PI) / 180;
  const cx = size / 2;
  const cy = size / 2;
  const trackR = size * 0.37;
  const strength = Math.max(0.35, Math.min(1, distance / Math.max(1, maxDistance * 0.6)));
  const knobR = distance > 0 ? trackR * (0.45 + 0.55 * strength) : 0;
  const kx = cx + Math.cos(rad) * knobR;
  const ky = cy + Math.sin(rad) * knobR;
  const rimX = cx + Math.cos(rad) * trackR;
  const rimY = cy + Math.sin(rad) * trackR;

  const ticks = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <div
      ref={dialRef}
      role="slider"
      tabIndex={0}
      aria-label="Shadow angle"
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={normAngle}
      title="Drag to set shadow cast angle (hold Shift to snap 15°)"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      style={{ width: size, height: size }}
      className="relative shrink-0 rounded-full bg-[#090B09] border border-[#2A332A] hover:border-[#3D4B3D] focus:outline-none focus:border-[#84CC16] cursor-crosshair select-none touch-none"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="block pointer-events-none">
        {/* Subtle inner guide ring */}
        <circle
          cx={cx}
          cy={cy}
          r={trackR}
          fill="none"
          stroke="#232B23"
          strokeWidth={1}
          strokeDasharray="2 3"
        />

        {/* 8 compass ticks */}
        {ticks.map((t) => {
          const tr = (t * Math.PI) / 180;
          const isCardinal = t % 90 === 0;
          const r1 = trackR + (isCardinal ? 2 : 3);
          const r2 = trackR + (isCardinal ? 6 : 5);
          return (
            <line
              key={t}
              x1={cx + Math.cos(tr) * r1}
              y1={cy + Math.sin(tr) * r1}
              x2={cx + Math.cos(tr) * r2}
              y2={cy + Math.sin(tr) * r2}
              stroke={isCardinal ? '#637061' : '#313B31'}
              strokeWidth={isCardinal ? 1.5 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Shadow cast vector line */}
        {distance > 0 && (
          <>
            <line
              x1={cx}
              y1={cy}
              x2={rimX}
              y2={rimY}
              stroke="#84CC16"
              strokeOpacity={0.28}
              strokeWidth={1.25}
              strokeLinecap="round"
            />
            <line
              x1={cx}
              y1={cy}
              x2={kx}
              y2={ky}
              stroke="#84CC16"
              strokeWidth={2}
              strokeLinecap="round"
            />
          </>
        )}

        {/* Center origin dot */}
        <circle cx={cx} cy={cy} r={2.5} fill={distance === 0 ? '#A3E635' : '#637061'} />

        {/* Direction handle dot */}
        {distance > 0 ? (
          <circle
            cx={kx}
            cy={ky}
            r={4.5}
            fill="#A3E635"
            stroke="#090B09"
            strokeWidth={1.5}
          />
        ) : (
          <circle
            cx={cx}
            cy={cy}
            r={9}
            fill={color}
            fillOpacity={0.22}
            stroke={color}
            strokeOpacity={0.75}
            strokeWidth={1}
          />
        )}
      </svg>
    </div>
  );
};
