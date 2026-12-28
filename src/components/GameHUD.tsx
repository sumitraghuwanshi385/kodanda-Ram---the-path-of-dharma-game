import React, { useEffect, useState } from "react";
import {
  ASTRA_CONFIG,
  AstraType,
  DamagePopup,
  GamePhase,
  HudSnapshot,
  StageConfig,
} from "../game/types";
import { STAGES } from "../game/stages";

interface GameHUDProps {
  phase: GamePhase;
  stage: StageConfig;
  stageIndex: number;
  hud: HudSnapshot;
  popups: DamagePopup[];
  muted: boolean;
  diyasLit: number;
  onSelectStage: (stageIndex: number) => void;
  onToggleMute: () => void;
  onStartStage: (stageIndex: number) => void;
  onBeginPlaying: () => void;
  onPause: () => void;
  onResume: () => void;
  onNextStage: () => void;
  onRetry: () => void;
  onReturnMenu: () => void;
}

const Keycap: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="inline-flex items-center justify-center px-1.5 py-0.5 min-w-[22px] rounded bg-white/[0.08] border border-white/20 text-[10px] font-semibold text-stone-100 shadow-inner">
    {children}
  </span>
);

const ASTRA_ORDER: AstraType[] = [
  "kodanda",
  "agneyastra",
  "vayuastra",
  "brahmastra",
];

export const GameHUD: React.FC<GameHUDProps> = ({
  phase,
  stage,
  stageIndex,
  hud,
  popups,
  muted,
  diyasLit,
  onSelectStage,
  onToggleMute,
  onStartStage,
  onBeginPlaying,
  onPause,
  onResume,
  onNextStage,
  onRetry,
  onReturnMenu,
}) => {
  const [heroImgVisible, setHeroImgVisible] = useState(true);
  const [taskExpanded, setTaskExpanded] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isSmallOrTouch =
      window.matchMedia("(max-width: 900px)").matches ||
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0;
    if (isSmallOrTouch) {
      setTaskExpanded(false);
    }
  }, []);

  const accuracy =
    hud.shotsFired > 0 ? Math.round((hud.shotsHit / hud.shotsFired) * 100) : 0;

  const activeMeta = ASTRA_CONFIG[hud.activeAstra];
  const spread = hud.isAiming
    ? Math.max(4, 22 - hud.drawCharge * 18)
    : 22;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-hidden">
      {/* Screen Damage Vignette */}
      {phase === "playing" && hud.damageFlash > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, transparent 45%, rgba(220,38,38,0.55) 100%)",
            opacity: hud.damageFlash,
          }}
        />
      )}

      {/* Floating Damage Numbers */}
      {phase === "playing" &&
        popups.map((p) => (
          <div
            key={p.id}
            className="animate-float-dmg fixed pointer-events-none font-extrabold tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              color: p.isParry
                ? "#fde047"
                : p.isHeal
                ? "#4ade80"
                : p.isCrit
                ? "#facc15"
                : "#f8fafc",
              fontSize: p.isCrit || p.isParry ? "1.35rem" : "1.02rem",
            }}
          >
            {p.label ? (
              p.label
            ) : (
              <>
                {p.amount}
                {p.isCrit && (
                  <span className="ml-1 text-[10px] uppercase tracking-widest text-amber-300">
                    CRIT
                  </span>
                )}
              </>
            )}
          </div>
        ))}

      {/* PLAYING HUD */}
      {phase === "playing" && (
        <>
          {/* TOP BAR */}
          <div className="flex items-start justify-between px-3 sm:px-5 pt-2.5 sm:pt-4 gap-2 sm:gap-4">
            {/* Left: Compact / Collapsible Task Tracker */}
            <div className="pointer-events-auto bg-black/45 backdrop-blur-sm border border-amber-500/30 rounded-xl px-2.5 sm:px-4 py-2 sm:py-3 w-[225px] sm:min-w-[270px] sm:max-w-[320px]">
              <button
                type="button"
                onClick={() => setTaskExpanded((v) => !v)}
                className="w-full text-left cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-amber-300/90 font-semibold truncate">
                    {stage.title}
                  </span>
                  <span className="shrink-0 text-[10px] sm:text-[11px] text-stone-200/90 bg-white/10 px-1.5 py-0.5 rounded">
                    {Math.min(hud.taskIndex + 1, hud.totalTasks)}/{hud.totalTasks}{" "}
                    {taskExpanded ? "▲" : "▼"}
                  </span>
                </div>

                <div className="text-xs sm:text-sm font-bold text-amber-100 mt-0.5 truncate">
                  {hud.currentTaskTitle}
                </div>
              </button>

              {/* Compact progress line (always visible) */}
              <div className="flex items-center justify-between mt-1.5 text-[10px] sm:text-xs gap-2">
                {hud.beaconDistance !== null ? (
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-semibold">
                    {hud.beaconDistance}m
                  </span>
                ) : (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-semibold">
                    {hud.currentTaskProgress}/{hud.currentTaskTarget}
                  </span>
                )}
                <span className="text-stone-300 truncate">
                  Demons: <strong className="text-amber-300">{hud.enemiesRemaining}</strong>
                </span>
              </div>

              {taskExpanded && (
                <>
                  <div className="text-[11px] text-stone-300/90 leading-snug mt-1.5">
                    {hud.currentTaskDesc}
                  </div>

                  {/* Mini Task Checklist */}
                  <div className="mt-2 pt-2 border-t border-white/10 space-y-1 max-h-28 overflow-y-auto">
                    {hud.tasks.map((t) => (
                      <div
                        key={t.id}
                        className={`flex items-center gap-1.5 text-[11px] ${
                          t.done
                            ? "text-emerald-400 line-through opacity-80"
                            : t.active
                            ? "text-amber-200 font-semibold"
                            : "text-stone-400"
                        }`}
                      >
                        <span>{t.done ? "✓" : t.active ? "▸" : "○"}</span>
                        <span className="truncate">{t.title}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 mt-2 pt-1.5 border-t border-white/10 text-xs text-stone-300">
                    <span>
                      Score:{" "}
                      <strong className="text-emerald-300">
                        {hud.score.toLocaleString()}
                      </strong>
                    </span>
                    {hud.combo > 1 && (
                      <span className="ml-auto px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 font-bold text-[11px]">
                        {hud.combo}x COMBO
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Mobile-only Top-Center PRANA & Stamina (clear of joystick) */}
            <div className="sm:hidden flex-1 max-w-[170px] mx-auto bg-black/50 backdrop-blur-sm border border-amber-500/25 rounded-lg px-2 py-1">
              <div className="flex items-center justify-between text-[9px] mb-0.5">
                <span className="font-semibold text-amber-200">PRANA</span>
                <span className="font-bold text-stone-100">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-stone-900 overflow-hidden mb-1">
                <div
                  className="h-full bg-gradient-to-r from-emerald-600 to-lime-400 transition-all duration-100"
                  style={{
                    width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[8px] text-stone-300 mb-0.5">
                <span>Stamina</span>
                <span>{hud.stamina}%</span>
              </div>
              <div className="h-1 w-full rounded-full bg-stone-900 overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-75"
                  style={{
                    width: `${Math.max(0, (hud.stamina / hud.maxStamina) * 100)}%`,
                  }}
                />
              </div>
            </div>

            {/* Center: Boss Bar */}
            {hud.bossName && (
              <div className="flex-1 max-w-xl mx-auto bg-black/60 backdrop-blur-sm border border-red-500/40 rounded-xl px-3 sm:px-5 py-2 shadow-lg">
                <div className="flex items-baseline justify-between mb-1">
                  <div className="flex items-baseline gap-2 truncate">
                    <span className="font-display text-sm sm:text-lg font-bold tracking-wide text-amber-100 truncate">
                      {hud.bossName}
                    </span>
                    {hud.bossSanskrit && (
                      <span className="hidden sm:inline font-devanagari text-xs text-amber-300/80">
                        {hud.bossSanskrit}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 text-[10px] sm:text-xs font-semibold text-red-300">
                    P{hud.bossPhase} · {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-stone-900/90 overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-red-700 via-red-500 to-amber-400 transition-all duration-100"
                    style={{
                      width: `${Math.max(
                        0,
                        (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Right: Audio + Pause */}
            <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
              <button
                onClick={onToggleMute}
                className="bg-black/45 hover:bg-black/75 border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-stone-200 transition cursor-pointer"
              >
                {muted ? "Off" : "Audio"}
              </button>
              <button
                onClick={onPause}
                className="bg-black/45 hover:bg-black/75 border border-white/15 rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-stone-200 transition cursor-pointer"
              >
                Pause
              </button>
            </div>
          </div>

          {/* CENTER BANNERS (Desktop hint hidden on mobile/compact screens) */}
          <div className="fixed inset-x-0 top-16 sm:top-24 flex flex-col items-center pointer-events-none gap-2 px-4">
            {hud.taskCompleteBanner && (
              <div className="bg-gradient-to-r from-transparent via-emerald-950/90 to-transparent px-8 sm:px-12 py-2 border-y border-emerald-400/60 shadow-xl">
                <div className="font-display text-lg sm:text-3xl font-bold tracking-wider text-emerald-300 text-center">
                  ✓ {hud.taskCompleteBanner}
                </div>
              </div>
            )}
            {hud.bannerText && !hud.taskCompleteBanner && (
              <div className="bg-gradient-to-r from-transparent via-black/75 to-transparent px-8 sm:px-12 py-1.5 border-y border-amber-400/35">
                <div className="font-display text-lg sm:text-3xl font-semibold tracking-wider text-amber-200 text-center drop-shadow">
                  {hud.bannerText}
                </div>
              </div>
            )}
      
            {!hud.pointerLocked && (
              <div className="hidden lg:block bg-black/65 border border-amber-400/40 rounded-full px-4 py-1 text-[11px] tracking-wide text-amber-200/95">
                Click world to lock aim · Space = Jump / Double Jump · Hold LMB = Shoot · ESC/P = Pause
              </div>
            )}
            
          </div>

          {/* DYNAMIC AIM CROSSHAIR */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
            <div className="relative flex items-center justify-center">
              <div
                className="w-1.5 h-1.5 rounded-full transition-transform duration-75"
                style={{
                  backgroundColor:
                    hud.drawCharge >= 0.92 ? "#ffffff" : activeMeta.color,
                  boxShadow: `0 0 8px ${activeMeta.color}`,
                }}
              />
              <div
                className="absolute w-2.5 h-[2px] rounded-full transition-all duration-75"
                style={{
                  backgroundColor: activeMeta.color,
                  transform: `translateX(-${spread}px)`,
                }}
              />
              <div
                className="absolute w-2.5 h-[2px] rounded-full transition-all duration-75"
                style={{
                  backgroundColor: activeMeta.color,
                  transform: `translateX(${spread}px)`,
                }}
              />
              <div
                className="absolute h-2.5 w-[2px] rounded-full transition-all duration-75"
                style={{
                  backgroundColor: activeMeta.color,
                  transform: `translateY(-${spread}px)`,
                }}
              />
              <div
                className="absolute h-2.5 w-[2px] rounded-full transition-all duration-75"
                style={{
                  backgroundColor: activeMeta.color,
                  transform: `translateY(${spread}px)`,
                }}
              />

              {hud.drawCharge > 0.04 && (
                <svg className="absolute w-14 h-14 -rotate-90" viewBox="0 0 48 48">
                  <circle
                    cx="24"
                    cy="24"
                    r="20"
                    fill="none"
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="2"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="20"
                    fill="none"
                    stroke={activeMeta.color}
                    strokeWidth="2.5"
                    strokeDasharray={125.6}
                    strokeDashoffset={125.6 * (1 - hud.drawCharge)}
                    strokeLinecap="round"
                  />
                </svg>
              )}

              {hud.hitMarker !== "none" && (
                <div
                  className="absolute w-7 h-7 pointer-events-none"
                  style={{
                    color:
                      hud.hitMarker === "kill"
                        ? "#ef4444"
                        : hud.hitMarker === "crit"
                        ? "#facc15"
                        : "#ffffff",
                  }}
                >
                  <svg viewBox="0 0 24 24" className="w-full h-full">
                    <path
                      d="M4 4l5 5M20 4l-5 5M4 20l5-5M20 20l-5-5"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM BAR (Compact on mobile/landscape) */}
        {/* BOTTOM BAR (Compact + shifted clear of mobile joystick & action buttons) */}
          <div className="flex items-end justify-between px-2.5 sm:px-5 pb-2 sm:pb-4 gap-2 sm:gap-4">
            <div className="hidden sm:block bg-black/50 backdrop-blur-sm border border-amber-500/25 rounded-xl p-3.5 w-72 shrink-0">
              <div className="flex items-center justify-between text-[9px] sm:text-xs mb-0.5 sm:mb-1">
                <span className="font-semibold text-amber-200 tracking-wide truncate">
                  PRANA
                </span>
                <span className="font-bold text-stone-100">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <div className="h-1.5 sm:h-2.5 w-full rounded-full bg-stone-900 overflow-hidden border border-white/10 mb-1 sm:mb-2">
                <div
                  className="h-full bg-gradient-to-r from-emerald-600 to-lime-400 transition-all duration-100"
                  style={{
                    width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%`,
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-[9px] sm:text-[11px] mb-0.5 sm:mb-1 text-stone-300">
                <span className="truncate">Stamina</span>
                <span>{hud.stamina}%</span>
              </div>
              <div className="h-1 sm:h-1.5 w-full rounded-full bg-stone-900 overflow-hidden mb-1 sm:mb-3">
                <div
                  className="h-full bg-sky-400 transition-all duration-75"
                  style={{
                    width: `${Math.max(
                      0,
                      (hud.stamina / hud.maxStamina) * 100
                    )}%`,
                  }}
                />
              </div>

              <div className="hidden sm:grid grid-cols-3 gap-1.5 text-[10px]">
                <div
                  className={`rounded-md px-2 py-1 border text-center ${
                    hud.isParrying
                      ? "bg-amber-500/30 border-amber-300 text-amber-200"
                      : "bg-white/5 border-white/10 text-stone-300"
                  }`}
                >
                  <div className="font-bold">Q</div>
                  <div>Parry</div>
                </div>
                <div className="rounded-md px-2 py-1 border bg-white/5 border-white/10 text-stone-300 text-center">
                  <div className="font-bold">E/F</div>
                  <div>Strike</div>
                </div>
                <div
                  className={`rounded-md px-2 py-1 border text-center ${
                    hud.lakshmanCooldown <= 0
                      ? "bg-amber-500/20 border-amber-400/50 text-amber-200"
                      : "bg-white/5 border-white/10 text-stone-400"
                  }`}
                >
                  <div className="font-bold">R</div>
                  <div>
                    {hud.lakshmanCooldown <= 0
                      ? "Lakshman"
                      : `${hud.lakshmanCooldown}s`}
                  </div>
                </div>
              </div>
            </div>

            <div className="mr-24 sm:mr-0 flex items-center gap-1 sm:gap-2.5 bg-black/50 backdrop-blur-sm border border-amber-500/25 rounded-xl p-1 sm:p-2 overflow-x-auto max-w-[44vw] sm:max-w-none">
              {ASTRA_ORDER.map((id) => {
                const m = ASTRA_CONFIG[id];
                const active = hud.activeAstra === id;
                const cd = hud.astraCooldowns[id];
                const isBrahma = id === "brahmastra";
                const ready = isBrahma ? hud.brahmaCharge >= 100 : cd <= 0;

                return (
                  <div
                    key={id}
                    className={`relative w-12 sm:w-24 shrink-0 rounded-lg px-1 sm:px-2.5 py-1 sm:py-2 border transition ${
                      active
                        ? "bg-amber-500/20 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.25)]"
                        : "bg-white/5 border-white/10 opacity-85"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-bold">
                      <span
                        className="px-1 py-0.5 rounded bg-black/50"
                        style={{ color: m.color }}
                      >
                        {m.key}
                      </span>
                      <span className="text-stone-300 truncate">
                        {isBrahma
                          ? `${hud.brahmaCharge}%`
                          : cd > 0
                          ? `${cd.toFixed(1)}s`
                          : "RDY"}
                      </span>
                    </div>
                    <div className="text-[9px] sm:text-xs font-bold text-stone-100 mt-0.5 truncate">
                      {m.name}
                    </div>
                    <div className="hidden sm:block font-devanagari text-[10px] text-stone-400 truncate">
                      {m.sanskrit}
                    </div>
                    {isBrahma && (
                      <div className="mt-1 h-1 w-full bg-stone-900 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-purple-500 to-amber-300"
                          style={{ width: `${hud.brahmaCharge}%` }}
                        />
                      </div>
                    )}
                    {!ready && !isBrahma && (
                      <div className="absolute inset-0 bg-black/45 rounded-lg pointer-events-none" />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="hidden lg:block bg-black/50 backdrop-blur-md border border-white/10 rounded-xl px-3.5 py-2.5 text-[11px] text-stone-300 space-y-1">
              <div>
                <strong className="text-amber-300">WASD</strong> Move ·{" "}
                <strong className="text-amber-300">Space (x2)</strong> Jump ·{" "}
                <strong className="text-amber-300">Shift</strong> Dash
              </div>
              <div>
                <strong className="text-amber-300">Hold LMB</strong> Draw & Shoot ·{" "}
                <strong className="text-amber-300">RMB</strong> Zoom
              </div>
              <div>
                <strong className="text-amber-300">1–4 / Scroll</strong> Astras ·{" "}
                <strong className="text-amber-300">Z/X</strong> Turn
              </div>
            </div>
          </div>
        </>
      )}

      {/* CENTERED CHAPTER EXPLANATION OVERLAY (Start of Chapter or Mid-Chapter Boss Story) */}
     {/* CENTERED CHAPTER EXPLANATION OVERLAY (Start of Chapter or Mid-Chapter Boss Story) */}
      {(phase === "chapter_intro" || phase === "chapter_mid") && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-black/75 backdrop-blur-md overflow-y-auto px-3 py-2.5 sm:p-6 flex items-start sm:items-center justify-center">
          <div className="my-auto max-w-xl sm:max-w-3xl w-full max-h-[92dvh] overflow-y-auto bg-gradient-to-b from-[#131914] to-[#0a0f0c] border border-amber-400/50 rounded-2xl sm:rounded-3xl p-3.5 sm:p-8 text-center space-y-2 sm:space-y-5 shadow-[0_0_60px_rgba(245,158,11,0.2)]">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="inline-block px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-[9px] sm:text-[11px] uppercase tracking-[0.18em] text-amber-300 font-semibold">
                {phase === "chapter_intro"
                  ? `Chapter ${stage.index + 1} · ${stage.riverName}`
                  : "Chapter Story · Boss Awakening"}
              </div>
              <div className="font-devanagari text-amber-400 text-xs sm:text-base">
                {phase === "chapter_intro"
                  ? stage.chapterIntro.sanskrit
                  : stage.midChapterStory.sanskrit}
              </div>
            </div>

            <h2 className="font-display text-xl sm:text-5xl font-bold text-amber-100 leading-tight">
              {phase === "chapter_intro"
                ? stage.chapterIntro.heading
                : stage.midChapterStory.heading}
            </h2>

            <p className="text-[11px] sm:text-base text-stone-200 leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
              {phase === "chapter_intro"
                ? stage.chapterIntro.body
                : stage.midChapterStory.body}
            </p>

            <div className="bg-black/45 border border-amber-500/30 rounded-lg sm:rounded-xl px-3 py-1.5 sm:px-4 sm:py-3 text-[10px] sm:text-sm text-amber-200 font-medium">
              {phase === "chapter_intro"
                ? stage.chapterIntro.highlight
                : stage.midChapterStory.highlight}
            </div>

            {phase === "chapter_intro" && (
              <div className="text-left bg-white/[0.03] border border-white/10 rounded-lg sm:rounded-xl p-2 sm:p-3.5 space-y-1 sm:space-y-1.5 text-[10px] sm:text-xs text-stone-300">
                <div className="text-amber-300 font-bold uppercase tracking-wider text-[9px] sm:text-[10px]">
                  Chapter Tasks
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                  {stage.tasks.map((t, i) => (
                    <div key={t.id} className="flex items-start gap-1.5">
                      <span className="text-amber-400 font-bold shrink-0">{i + 1}.</span>
                      <span className="truncate sm:whitespace-normal">
                        <strong className="text-stone-100">{t.title}</strong>
                        <span className="hidden sm:inline"> — {t.description}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onBeginPlaying}
              className="sticky bottom-0 w-full py-2.5 sm:py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-extrabold text-xs sm:text-sm tracking-wide transition shadow-lg cursor-pointer"
            >
              {phase === "chapter_intro"
                ? "Enter the Wilds & Begin Tasks →"
                : "Draw Kodanda & Face the Boss →"}
            </button>
          </div>
        </div>
      )}

      {/* MAIN MENU / EDITORIAL HERO LANDING PAGE */}
      {phase === "menu" && (
        <div className="pointer-events-auto fixed inset-0 overflow-y-auto">
          {heroImgVisible && (
            <img
              src="/hero-ramayana.jpg"
              alt="Shri Ram wielding the Kodanda bow overlooking the wilds"
              onError={() => setHeroImgVisible(false)}
              className="fixed inset-0 w-full h-full object-cover object-right pointer-events-none select-none"
            />
          )}

          <div
            className="fixed inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(90deg, rgba(5,10,8,0.94) 0%, rgba(7,14,10,0.84) 38%, rgba(7,14,10,0.38) 66%, rgba(5,10,8,0.12) 100%)",
            }}
          />

          <div className="relative z-10 min-h-full flex flex-col justify-between px-7 py-7 md:px-14 md:py-10 max-w-6xl">
            <div className="max-w-xl space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.28em] text-amber-300/90 font-semibold">
                  <span>VANAVASA CHRONICLES</span>
                  <span className="text-amber-500/50">·</span>
                  <span className="font-devanagari tracking-normal text-xs text-amber-200/85">
                    कोदण्ड धर्मपथ
                  </span>
                </div>
                <h1 className="font-display text-6xl sm:text-7xl font-semibold tracking-tight text-[#f7f1e3] leading-[0.95] drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]">
                  Kodanda
                </h1>
                <div className="font-display italic text-2xl sm:text-3xl text-amber-300/95 tracking-wide">
                  Path of Dharma
                </div>
                <p className="text-sm text-stone-300/95 pt-1 leading-relaxed max-w-md">
                  Play as Shri Ram through untamed junglee valleys, sacred rivers, and
                  mountain peaks. Complete every chapter task and vanquish the Rakshasa
                  hordes.
                </p>
              </div>

              <div className="h-[1px] w-72 bg-gradient-to-r from-amber-400/80 via-amber-200/30 to-transparent" />

              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  {STAGES.map((st, idx) => {
                    const selected = idx === stageIndex;
                    return (
                      <button
                        key={st.id}
                        onClick={() => onSelectStage(idx)}
                        className={`px-3.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                          selected
                            ? "bg-amber-400/20 border-amber-300 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.2)]"
                            : "bg-black/45 border-white/15 text-stone-300 hover:border-amber-400/50 hover:text-stone-100"
                        }`}
                      >
                        <div className="text-[10px] uppercase tracking-wider text-amber-300/90 font-semibold">
                          Chapter {idx + 1}
                        </div>
                        <div className="text-xs font-bold">{st.title}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="bg-black/45 backdrop-blur-md border border-white/10 rounded-2xl p-4 space-y-3 max-w-lg">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-amber-300 font-semibold">
                      {stage.subtitle}
                    </span>
                    <span className="text-stone-400">
                      {stage.tasks.length} Tasks · {stage.riverName}
                    </span>
                  </div>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    {stage.description}
                  </p>
                  <div className="flex items-center gap-2.5 pt-0.5">
                    <button
                      onClick={() => onStartStage(stageIndex)}
                      className="flex-1 py-2.5 px-5 rounded-xl bg-gradient-to-r from-[#f0d890] via-[#e9c46a] to-[#d9a441] hover:brightness-110 text-[#120d06] font-extrabold text-sm tracking-wide transition shadow-lg cursor-pointer"
                    >
                      Begin Chapter {stageIndex + 1} · Enter Trail →
                    </button>
                    <button
                      onClick={onToggleMute}
                      className="py-2.5 px-3.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 text-xs font-semibold text-stone-200 transition cursor-pointer"
                    >
                      {muted ? "Audio: Off" : "Audio: On"}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 pt-1 max-w-lg text-xs">
                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-stone-300">Move</span>
                  <span className="flex items-center gap-1">
                    <Keycap>W</Keycap>
                    <Keycap>A</Keycap>
                    <Keycap>S</Keycap>
                    <Keycap>D</Keycap>
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-stone-300">Look</span>
                  <span className="text-stone-200 font-medium">Mouse</span>
                </div>

                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-stone-300">Draw &amp; loose</span>
                  <span className="flex items-center gap-1.5 text-stone-300">
                    <span className="text-[11px]">Hold</span>
                    <Keycap>Left click</Keycap>
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-stone-300">Zoom aim</span>
                  <Keycap>Right click</Keycap>
                </div>

                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-stone-300">Jump / Double</span>
                  <Keycap>Space</Keycap>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-stone-300">Vayu Dash</span>
                  <Keycap>Shift</Keycap>
                </div>

                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-stone-300">Dharmic Parry</span>
                  <Keycap>Q</Keycap>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-stone-300">Bow Strike</span>
                  <span className="flex items-center gap-1">
                    <Keycap>E</Keycap>
                    <Keycap>F</Keycap>
                  </span>
                </div>

                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-stone-300">Astras &amp; Volley</span>
                  <span className="flex items-center gap-1">
                    <Keycap>1–4</Keycap>
                    <Keycap>R</Keycap>
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-stone-300">Pause</span>
                  <span className="flex items-center gap-1">
                    <Keycap>Esc</Keycap>
                    <Keycap>P</Keycap>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4 pt-6">
              <div className="text-[11px] text-stone-400 space-y-1">
                <div>Best experienced with audio on · 3D Three.js &amp; GLSL Water VFX</div>
                <div className="flex flex-wrap items-center gap-2 text-stone-300">
                  <span className="px-2.5 py-1 rounded-lg bg-[#e9c46a]/15 border border-[#e9c46a]/35 text-[#f0d890] font-semibold">
                    7+ Demon Types &amp; Bosses
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#e9c46a]/15 border border-[#e9c46a]/35 text-[#f0d890] font-semibold">
                    Freestyle Rivers &amp; Mountains
                  </span>
                </div>
              </div>

              <div className="fixed bottom-6 right-7 bg-black/60 backdrop-blur-md border border-amber-400/30 rounded-xl px-5 py-3.5 shadow-xl">
                <div className="flex items-center gap-2.5 text-lg font-bold text-[#f8f1df]">
                  <span
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500/20 text-amber-400"
                    aria-hidden="true"
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                      <path d="M12 2C9.5 6.2 7 9.1 7 13a5 5 0 0 0 10 0c0-3.9-2.5-6.8-5-11zm0 15a2.5 2.5 0 0 1-2.5-2.5c0-1.4.9-2.7 2.5-4.8 1.6 2.1 2.5 3.4 2.5 4.8A2.5 2.5 0 0 1 12 17z" />
                    </svg>
                  </span>
                  <span>{(1343 + diyasLit).toLocaleString()} diyas lit</span>
                </div>
                <div className="text-xs text-stone-300/90 mt-0.5">
                  {diyasLit > 0
                    ? `You have lit ${diyasLit} sacred ${diyasLit === 1 ? "diya" : "diyas"}.`
                    : "Complete a chapter to light yours."}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PAUSED OVERLAY */}
      {phase === "paused" && (
        <div className="pointer-events-auto fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-6">
          <div className="bg-[#0d1411] border border-amber-500/35 rounded-2xl p-7 max-w-sm w-full text-center space-y-5">
            <h2 className="font-display text-3xl font-bold text-amber-200">
              Battle Paused
            </h2>
            <p className="text-xs text-stone-300">
              {stage.title} · Task {hud.taskIndex + 1}/{hud.totalTasks}
            </p>
            <div className="space-y-2.5">
              <button
                onClick={onResume}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm transition cursor-pointer"
              >
                Resume Battle
              </button>
              <button
                onClick={onRetry}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-stone-100 font-semibold text-sm transition cursor-pointer"
              >
                Restart Chapter
              </button>
              <button
                onClick={onReturnMenu}
                className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-stone-300 font-semibold text-sm transition cursor-pointer"
              >
                Return to Trail Map
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE CLEAR / VICTORY / DEFEAT */}
      {(phase === "stage_clear" || phase === "victory" || phase === "defeat") && (
        <div className="pointer-events-auto fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-6">
          <div className="bg-[#0d1411] border border-amber-500/40 rounded-2xl p-7 max-w-md w-full text-center space-y-5 shadow-2xl">
            <div className="font-devanagari text-amber-400 text-sm">
              {phase === "defeat" ? "पुनः प्रयासः" : "धर्मो रक्षति रक्षितः"}
            </div>
            <h2 className="font-display text-4xl font-bold text-amber-200">
              {phase === "victory"
                ? "Victory Over Lanka!"
                : phase === "stage_clear"
                ? `All Tasks Complete · ${stage.title}`
                : "Fallen in Battle"}
            </h2>
            <p className="text-sm text-stone-300">
              {phase === "victory"
                ? "Dashanan Ravana has fallen before the sacred Kodanda. Dharma prevails across the three worlds!"
                : phase === "stage_clear"
                ? "Every sacred task in this chapter is complete. Advance onward to the next chapter!"
                : "Gather your strength, leap over heavy slams, time your Dharmic Parries, and rise again."}
            </p>

            <div className="grid grid-cols-2 gap-3 bg-black/40 border border-white/10 rounded-xl p-4 text-xs">
              <div>
                <div className="text-stone-400">Score</div>
                <div className="text-lg font-bold text-emerald-300">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-stone-400">Demons Slain</div>
                <div className="text-lg font-bold text-amber-300">
                  {hud.demonsSlain}
                </div>
              </div>
              <div>
                <div className="text-stone-400">Bow Accuracy</div>
                <div className="text-lg font-bold text-sky-300">{accuracy}%</div>
              </div>
              <div>
                <div className="text-stone-400">Headshots</div>
                <div className="text-lg font-bold text-yellow-300">
                  {hud.headshots}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {phase === "stage_clear" && (
                <button
                  onClick={onNextStage}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm transition cursor-pointer"
                >
                  Advance to Next Level →
                </button>
              )}
              <button
                onClick={onRetry}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-stone-100 font-semibold text-sm transition cursor-pointer"
              >
                {phase === "defeat" ? "Retry Chapter" : "Replay Chapter"}
              </button>
              <button
                onClick={onReturnMenu}
                className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-stone-300 font-semibold text-sm transition cursor-pointer"
              >
                Trail Map
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
