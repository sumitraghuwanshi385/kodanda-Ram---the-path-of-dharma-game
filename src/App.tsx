import { useCallback, useEffect, useRef, useState } from "react";
import { GameCanvas } from "./components/GameCanvas";
import { GameHUD } from "./components/GameHUD";
import { MobileControls } from "./components/MobileControls";
import { STAGES } from "./game/stages";
import { DamagePopup, GamePhase, HudSnapshot } from "./game/types";
import { soundEngine } from "./game/audio";
import { RotateOverlay } from "./components/RotateOverlay";


const INITIAL_HUD: HudSnapshot = {
  hp: 150,
  maxHp: 150,
  stamina: 100,
  maxStamina: 100,
  brahmaCharge: 35,
  lakshmanCooldown: 0,
  lakshmanMaxCooldown: 14,
  activeAstra: "kodanda",
  astraCooldowns: {
    kodanda: 0,
    agneyastra: 0,
    vayuastra: 0,
    brahmastra: 0,
  },
  drawCharge: 0,
  isAiming: false,
  isParrying: false,
  isAirborne: false,
  pointerLocked: false,
  score: 0,
  combo: 0,
  maxCombo: 0,
  shotsFired: 0,
  shotsHit: 0,
  headshots: 0,
  demonsSlain: 0,
  taskIndex: 0,
  totalTasks: 4,
  currentTaskTitle: "",
  currentTaskDesc: "",
  currentTaskProgress: 0,
  currentTaskTarget: 1,
  tasks: [],
  beaconDistance: null,
  enemiesRemaining: 0,
  bossName: null,
  bossSanskrit: null,
  bossHp: 0,
  bossMaxHp: 1,
  bossPhase: 1,
  hitMarker: "none",
  bannerText: null,
  taskCompleteBanner: null,
  damageFlash: 0,
  stageElapsed: 0,
};

export function App() {
  const [stageIndex, setStageIndex] = useState(0);
  const [phase, setPhase] = useState<GamePhase>("menu");
  
  const isTouchDevice =typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0);
  
  const [runKey, setRunKey] = useState(1);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [popups, setPopups] = useState<DamagePopup[]>([]);
  const [muted, setMuted] = useState(false);
  const [diyasLit, setDiyasLit] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem("kodanda_diyas_lit");
      const parsed = saved ? parseInt(saved, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });

  const stage = STAGES[stageIndex];
  const popupTimersRef = useRef<number[]>([]);

  const clearPopupTimers = useCallback(() => {
    popupTimersRef.current.forEach((t) => window.clearTimeout(t));
    popupTimersRef.current = [];
  }, []);

  useEffect(() => clearPopupTimers, [clearPopupTimers]);

  const handlePopup = useCallback((popup: DamagePopup) => {
    setPopups((prev) => [...prev.slice(-14), popup]);
    const t = window.setTimeout(() => {
      setPopups((prev) => prev.filter((item) => item.id !== popup.id));
    }, 850);
    popupTimersRef.current.push(t);
  }, []);

  const handleStartStage = (idx: number) => {
    soundEngine.unlock();
    clearPopupTimers();
    setStageIndex(idx);
    setRunKey((k) => k + 1);
    setPopups([]);
    setPhase("chapter_intro");
  };

  const handleBeginPlaying = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playShankh();
    setPhase("playing");
  }, []);

  const handleMidChapterStory = useCallback(() => {
    setPhase("chapter_mid");
  }, []);

  const handleStageCleared = useCallback(
    (finalStats: HudSnapshot) => {
      setHud(finalStats);
      setDiyasLit((prev) => {
        const next = prev + 1;
        try {
          window.localStorage.setItem("kodanda_diyas_lit", String(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      if (stageIndex + 1 >= STAGES.length) {
        setPhase("victory");
      } else {
        setPhase("stage_clear");
      }
    },
    [stageIndex]
  );

  const handleDefeat = useCallback((finalStats: HudSnapshot) => {
    setHud(finalStats);
    setPhase("defeat");
  }, []);

  const handleToggleMute = () => {
    const next = !muted;
    soundEngine.muted = next;
    setMuted(next);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#040b08]">
      <GameCanvas
        stage={stage}
        phase={phase}
        runKey={runKey}
        onHudUpdate={setHud}
        onPopup={handlePopup}
        onMidChapterStory={handleMidChapterStory}
        onStageCleared={handleStageCleared}
        onDefeat={handleDefeat}
        onPauseRequest={() =>
          setPhase((p) => (p === "playing" ? "paused" : p))
        }
      />
  {phase === "playing" && isTouchDevice && <MobileControls />}

      <GameHUD
        phase={phase}
        stage={stage}
        stageIndex={stageIndex}
        hud={hud}
        popups={popups}
        muted={muted}
        diyasLit={diyasLit}
        onSelectStage={setStageIndex}
        onToggleMute={handleToggleMute}
        onStartStage={handleStartStage}
        onBeginPlaying={handleBeginPlaying}
        onPause={() => setPhase("paused")}
        onResume={() => setPhase("playing")}
        onNextStage={() => handleStartStage(stageIndex + 1)}
        onRetry={() => handleStartStage(stageIndex)}
        onReturnMenu={() => setPhase("menu")}
      />
    </div>
  );
}

{isTouchDevice && <RotateOverlay/>}

.rotate-lock-overlay {
  display: none;
}

@media (orientation: portrait) and (pointer: coarse) {
  .rotate-lock-overlay {
    display: flex;
  }
}

export default App;
