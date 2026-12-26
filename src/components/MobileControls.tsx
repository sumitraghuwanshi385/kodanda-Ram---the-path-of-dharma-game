import React, { useRef, useState } from "react";
import { mobileInput } from "../game/mobileInput";
import { soundEngine } from "../game/audio";

const JOYSTICK_RADIUS = 56;

export const MobileControls: React.FC = () => {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const movePointerId = useRef<number | null>(null);
  const moveOrigin = useRef({ x: 0, y: 0 });
  const lookPointerId = useRef<number | null>(null);
  const lookLast = useRef({ x: 0, y: 0 });

  const handleMoveDown = (e: React.PointerEvent<HTMLDivElement>) => {
    soundEngine.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    movePointerId.current = e.pointerId;
    moveOrigin.current = { x: e.clientX, y: e.clientY };
  };

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerId.current !== e.pointerId) return;
    const dx = e.clientX - moveOrigin.current.x;
    const dy = e.clientY - moveOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, JOYSTICK_RADIUS);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;

    setKnob({ x: kx, y: ky });
    mobileInput.moveX = kx / JOYSTICK_RADIUS;
    mobileInput.moveY = ky / JOYSTICK_RADIUS;
  };

  const handleMoveEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerId.current !== e.pointerId) return;
    movePointerId.current = null;
    setKnob({ x: 0, y: 0 });
    mobileInput.moveX = 0;
    mobileInput.moveY = 0;
  };

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    soundEngine.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    lookPointerId.current = e.pointerId;
    lookLast.current = { x: e.clientX, y: e.clientY };
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    mobileInput.lookDeltaX += e.clientX - lookLast.current.x;
    mobileInput.lookDeltaY += e.clientY - lookLast.current.y;
    lookLast.current = { x: e.clientX, y: e.clientY };
  };

  const handleLookEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30">
      {/* Right-side camera look zone */}
      <div
        className="game-touch-layer pointer-events-auto absolute inset-y-0 right-0 w-3/5"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookEnd}
        onPointerCancel={handleLookEnd}
      />

      {/* Left Virtual Joystick */}
      <div
        className="game-touch-layer pointer-events-auto fixed bottom-6 left-6 flex h-32 w-32 items-center justify-center rounded-full border border-white/25 bg-black/35 backdrop-blur-sm"
        style={{
          marginBottom: "env(safe-area-inset-bottom)",
          marginLeft: "env(safe-area-inset-left)",
        }}
        onPointerDown={handleMoveDown}
        onPointerMove={handleMove}
        onPointerUp={handleMoveEnd}
        onPointerCancel={handleMoveEnd}
      >
        <div
          className="h-12 w-12 rounded-full bg-amber-300/80 shadow-lg"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right Action Cluster */}
      <div
        className="pointer-events-auto fixed right-6 bottom-6 flex items-end gap-3"
        style={{
          marginBottom: "env(safe-area-inset-bottom)",
          marginRight: "env(safe-area-inset-right)",
        }}
      >
        <div className="flex flex-col gap-3">
          <button
            type="button"
            className="game-touch-layer h-14 w-14 rounded-full border border-white/30 bg-black/50 text-xs font-semibold text-white"
            onPointerDown={() => {
              soundEngine.unlock();
              mobileInput.jumpPressed = true;
            }}
          >
            JUMP
          </button>
          <button
            type="button"
            className="game-touch-layer h-14 w-14 rounded-full border border-sky-300/50 bg-sky-900/60 text-xs font-semibold text-white"
            onPointerDown={() => {
              soundEngine.unlock();
              mobileInput.astraPressed = true;
            }}
          >
            ASTRA
          </button>
        </div>

        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            className="game-touch-layer h-12 w-12 rounded-full border border-white/30 bg-black/50 text-[11px] font-semibold text-white"
            onPointerDown={() => {
              soundEngine.unlock();
              mobileInput.dashPressed = true;
            }}
          >
            DASH
          </button>
          <button
            type="button"
            className="game-touch-layer h-20 w-20 rounded-full border-2 border-amber-300 bg-amber-500/75 text-sm font-bold text-black shadow-xl"
            onPointerDown={() => {
              soundEngine.unlock();
              mobileInput.attackHeld = true;
            }}
            onPointerUp={() => (mobileInput.attackHeld = false)}
            onPointerCancel={() => (mobileInput.attackHeld = false)}
          >
            BOW
          </button>
        </div>
      </div>
    </div>
  );
};
