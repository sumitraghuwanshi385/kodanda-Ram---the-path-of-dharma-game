import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { mobileInput, consumeMobileTriggers } from "../game/mobileInput";
import {
  createHealingShrines,
  disposeHealingShrines,
  HealingShrine,
  updateHealingShrines,
} from "../game/healingShrines";
import {
  createGoldenDeer,
  createJatayu,
  disposeWildlife,
  GoldenDeer,
  JatayuBird,
  updateGoldenDeer,
  updateJatayu,
} from "../game/wildlife";
import {
  createRishiAshram,
  disposeRishiAshram,
  RishiAshram,
  updateRishiAshram,
} from "../game/rishiAshrams";
import * as THREE from "three";
import {
  ASTRA_CONFIG,
  AstraType,
  DamagePopup,
  EnemyKind,
  GamePhase,
  HudSnapshot,
  StageConfig,
  StageTask,
  TaskHudItem,
} from "../game/types";
import { soundEngine } from "../game/audio";
import {
  getRiverSignedDist,
  getTerrainHeight,
  getWalkableSurfaceY,
  resolvePlatformSideCollision,
} from "../game/terrain";
import { RamaAvatar, RamaRenderState } from "./RamaAvatar";
import { ActiveEnemy, EnemyRenderer } from "./EnemyModels";
import { createVfxController, VfxPoolRenderer } from "./VfxPool";
import { EnvironmentWorld } from "./EnvironmentWorld";

interface GameSceneProps {
  stage: StageConfig;
  phase: GamePhase;
  runKey: number;
  onHudUpdate: (snap: HudSnapshot) => void;
  onPopup: (popup: DamagePopup) => void;
  onMidChapterStory: () => void;
  onStageCleared: (finalStats: HudSnapshot) => void;
  onDefeat: (finalStats: HudSnapshot) => void;
  onPauseRequest: () => void;
}

function closestPointOnSegment(
  a: THREE.Vector3,
  b: THREE.Vector3,
  p: THREE.Vector3,
  out: THREE.Vector3
): THREE.Vector3 {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abz = b.z - a.z;
  const lenSq = abx * abx + aby * aby + abz * abz;
  if (lenSq < 1e-6) return out.copy(a);
  const t = Math.max(
    0,
    Math.min(
      1,
      ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / lenSq
    )
  );
  return out.set(a.x + abx * t, a.y + aby * t, a.z + abz * t);
}

function createEnemy(
  id: number,
  kind: EnemyKind,
  pos: THREE.Vector3,
  stageIndex: number
): ActiveEnemy {
  const scaleHp = 1 + stageIndex * 0.2;
  switch (kind) {
    case "archer":
      return {
        id,
        kind,
        name: "Maya Archer",
        isBoss: false,
        position: pos.clone(),
        velocity: new THREE.Vector3(),
        yaw: 0,
        hp: Math.round(52 * scaleHp),
        maxHp: Math.round(52 * scaleHp),
        radius: 0.65,
        height: 1.9,
        headOffsetY: 1.68,
        headRadius: 0.34,
        speed: 4.3,
        attackTimer: 1.2 + Math.random() * 1.0,
        attackCooldown: 2.3,
        telegraphTimer: 0,
        telegraphDuration: 0.55,
        telegraphPos: new THREE.Vector3(),
        telegraphRadius: 0,
        telegraphType: "none",
        hitFlash: 0,
        burnTimer: 0,
        stunTimer: 0,
        phase: 1,
        hoverY: 0,
        seed: Math.random() * 10,
      };
    case "flyer":
      return {
        id,
        kind,
        name: "Nabhachara Demon",
        isBoss: false,
        position: pos.clone(),
        velocity: new THREE.Vector3(),
        yaw: 0,
        hp: Math.round(48 * scaleHp),
        maxHp: Math.round(48 * scaleHp),
        radius: 0.72,
        height: 1.0,
        headOffsetY: 0.58,
        headRadius: 0.36,
        speed: 6.0,
        attackTimer: 1.4 + Math.random() * 1.2,
        attackCooldown: 2.5,
        telegraphTimer: 0,
        telegraphDuration: 0.5,
        telegraphPos: new THREE.Vector3(),
        telegraphRadius: 0,
        telegraphType: "none",
        hitFlash: 0,
        burnTimer: 0,
        stunTimer: 0,
        phase: 1,
        hoverY: 2.6 + Math.random() * 0.7,
        seed: Math.random() * 10,
      };
    case "stalker":
      return {
        id,
        kind,
        name: "Chhaya Shadow Stalker",
        isBoss: false,
        position: pos.clone(),
        velocity: new THREE.Vector3(),
        yaw: 0,
        hp: Math.round(46 * scaleHp),
        maxHp: Math.round(46 * scaleHp),
        radius: 0.65,
        height: 1.35,
        headOffsetY: 1.08,
        headRadius: 0.32,
        speed: 7.4,
        attackTimer: 0.9 + Math.random() * 0.7,
        attackCooldown: 1.5,
        telegraphTimer: 0,
        telegraphDuration: 0.42,
        telegraphPos: new THREE.Vector3(),
        telegraphRadius: 2.0,
        telegraphType: "none",
        hitFlash: 0,
        burnTimer: 0,
        stunTimer: 0,
        phase: 1,
        hoverY: 0,
        seed: Math.random() * 10,
      };
    case "brute":
      return {
        id,
        kind,
        name: "Krodha Juggernaut",
        isBoss: false,
        position: pos.clone(),
        velocity: new THREE.Vector3(),
        yaw: 0,
        hp: Math.round(135 * scaleHp),
        maxHp: Math.round(135 * scaleHp),
        radius: 1.05,
        height: 2.7,
        headOffsetY: 2.4,
        headRadius: 0.44,
        speed: 3.6,
        attackTimer: 1.3 + Math.random() * 0.8,
        attackCooldown: 2.2,
        telegraphTimer: 0,
        telegraphDuration: 0.85,
        telegraphPos: new THREE.Vector3(),
        telegraphRadius: 4.0,
        telegraphType: "none",
        hitFlash: 0,
        burnTimer: 0,
        stunTimer: 0,
        phase: 1,
        hoverY: 0,
        seed: Math.random() * 10,
      };
    case "agni_mage":
      return {
        id,
        kind,
        name: "Jwala Agni-Shaman",
        isBoss: false,
        position: pos.clone(),
        velocity: new THREE.Vector3(),
        yaw: 0,
        hp: Math.round(74 * scaleHp),
        maxHp: Math.round(74 * scaleHp),
        radius: 0.75,
        height: 1.9,
        headOffsetY: 1.6,
        headRadius: 0.34,
        speed: 4.5,
        attackTimer: 1.5 + Math.random() * 0.8,
        attackCooldown: 2.6,
        telegraphTimer: 0,
        telegraphDuration: 0.55,
        telegraphPos: new THREE.Vector3(),
        telegraphRadius: 0,
        telegraphType: "none",
        hitFlash: 0,
        burnTimer: 0,
        stunTimer: 0,
        phase: 1,
        hoverY: 0.55,
        seed: Math.random() * 10,
      };
    case "yaksha_shield":
      return {
        id,
        kind,
        name: "Yaksha Shield Sentinel",
        isBoss: false,
        position: pos.clone(),
        velocity: new THREE.Vector3(),
        yaw: 0,
        hp: Math.round(115 * scaleHp),
        maxHp: Math.round(115 * scaleHp),
        radius: 0.85,
        height: 2.2,
        headOffsetY: 1.98,
        headRadius: 0.36,
        speed: 4.6,
        attackTimer: 1.0 + Math.random() * 0.6,
        attackCooldown: 1.75,
        telegraphTimer: 0,
        telegraphDuration: 0.55,
        telegraphPos: new THREE.Vector3(),
        telegraphRadius: 2.4,
        telegraphType: "none",
        hitFlash: 0,
        burnTimer: 0,
        stunTimer: 0,
        phase: 1,
        hoverY: 0,
        seed: Math.random() * 10,
      };
    case "totem":
      return {
        id,
        kind,
        name: "Maya Illusion Totem",
        isBoss: false,
        position: pos.clone(),
        velocity: new THREE.Vector3(),
        yaw: 0,
        hp: Math.round(105 * scaleHp),
        maxHp: Math.round(105 * scaleHp),
        radius: 0.95,
        height: 2.5,
        headOffsetY: 1.75,
        headRadius: 0.55,
        speed: 0,
        attackTimer: 2.0 + Math.random() * 1.2,
        attackCooldown: 3.1,
        telegraphTimer: 0,
        telegraphDuration: 0.5,
        telegraphPos: new THREE.Vector3(),
        telegraphRadius: 0,
        telegraphType: "none",
        hitFlash: 0,
        burnTimer: 0,
        stunTimer: 0,
        phase: 1,
        hoverY: 0,
        seed: Math.random() * 10,
      };
    case "maricha":
      return {
        id,
        kind,
        name: "Maricha the Illusionist",
        sanskrit: "मारीच",
        isBoss: true,
        position: pos.clone(),
        velocity: new THREE.Vector3(),
        yaw: 0,
        hp: 560,
        maxHp: 560,
        radius: 0.95,
        height: 2.75,
        headOffsetY: 2.4,
        headRadius: 0.42,
        speed: 6.4,
        attackTimer: 1.4,
        attackCooldown: 2.0,
        telegraphTimer: 0,
        telegraphDuration: 0.7,
        telegraphPos: new THREE.Vector3(),
        telegraphRadius: 3.4,
        telegraphType: "none",
        hitFlash: 0,
        burnTimer: 0,
        stunTimer: 0,
        phase: 1,
        hoverY: 0,
        seed: Math.random() * 10,
      };
    case "kumbhakarna":
      return {
        id,
        kind,
        name: "Kumbhakarna the Titan",
        sanskrit: "कुम्भकर्ण",
        isBoss: true,
        position: pos.clone(),
        velocity: new THREE.Vector3(),
        yaw: 0,
        hp: 900,
        maxHp: 900,
        radius: 1.45,
        height: 4.1,
        headOffsetY: 3.7,
        headRadius: 0.58,
        speed: 4.3,
        attackTimer: 1.7,
        attackCooldown: 2.25,
        telegraphTimer: 0,
        telegraphDuration: 0.9,
        telegraphPos: new THREE.Vector3(),
        telegraphRadius: 5.4,
        telegraphType: "none",
        hitFlash: 0,
        burnTimer: 0,
        stunTimer: 0,
        phase: 1,
        hoverY: 0,
        seed: Math.random() * 10,
      };
    case "ravana":
      return {
        id,
        kind,
        name: "Dashanan Ravana",
        sanskrit: "दशानन रावण",
        isBoss: true,
        position: pos.clone(),
        velocity: new THREE.Vector3(),
        yaw: 0,
        hp: 1280,
        maxHp: 1280,
        radius: 1.18,
        height: 3.2,
        headOffsetY: 2.75,
        headRadius: 0.58,
        speed: 6.6,
        attackTimer: 1.3,
        attackCooldown: 1.75,
        telegraphTimer: 0,
        telegraphDuration: 0.72,
        telegraphPos: new THREE.Vector3(),
        telegraphRadius: 4.4,
        telegraphType: "none",
        hitFlash: 0,
        burnTimer: 0,
        stunTimer: 0,
        phase: 1,
        hoverY: 0,
        seed: Math.random() * 10,
      };
    case "marauder":
    default:
      return {
        id,
        kind: "marauder",
        name: "Rakshasa Marauder",
        isBoss: false,
        position: pos.clone(),
        velocity: new THREE.Vector3(),
        yaw: 0,
        hp: Math.round(68 * scaleHp),
        maxHp: Math.round(68 * scaleHp),
        radius: 0.75,
        height: 1.95,
        headOffsetY: 1.68,
        headRadius: 0.34,
        speed: 5.2,
        attackTimer: 0.8 + Math.random() * 0.6,
        attackCooldown: 1.45,
        telegraphTimer: 0,
        telegraphDuration: 0.55,
        telegraphPos: new THREE.Vector3(),
        telegraphRadius: 2.2,
        telegraphType: "none",
        hitFlash: 0,
        burnTimer: 0,
        stunTimer: 0,
        phase: 1,
        hoverY: 0,
        seed: Math.random() * 10,
      };
  }
}

const GameScene: React.FC<GameSceneProps> = ({
  stage,
  phase,
  runKey,
  onHudUpdate,
  onPopup,
  onMidChapterStory,
  onStageCleared,
  onDefeat,
  onPauseRequest,
}) => {
  const { camera, gl, scene } = useThree();
  const shrinesRef = useRef<HealingShrine[]>([]);
  const ashramRef = useRef<RishiAshram | null>(null);

  const deerRef = useRef<GoldenDeer[]>([]);
  const jatayuRef = useRef<JatayuBird | null>(null);

  const ramaStateRef = useRef<RamaRenderState>({
    position: new THREE.Vector3(stage.playerStart[0], 0, stage.playerStart[1]),
    yaw: Math.PI,
    aimPitch: 0,
    speedRatio: 0,
    moveForward: 0,
    moveStrafe: 0,
    isAiming: false,
    drawCharge: 0,
    activeAstra: "kodanda",
    action: "idle",
    actionTimer: 0,
    isParrying: false,
    isDashing: false,
    invulnTimer: 0,
  });

  const vfxRef = useRef(createVfxController());
  const enemiesRef = useRef<ActiveEnemy[]>([]);
  const [enemyIds, setEnemyIds] = useState<number[]>([]);
  const [beaconPos, setBeaconPos] = useState<[number, number] | null>(null);

  const simRef = useRef({
    hp: 150,
    maxHp: 150,
    stamina: 100,
    maxStamina: 100,
    brahmaCharge: 35,
    lakshmanCooldown: 0,
    lakshmanMaxCooldown: 14,
    activeAstra: "kodanda" as AstraType,
    // Start with ONLY Kodanda unlocked; Rishis unlock Agneyastra & Vayuastra
    unlockedAstras: {
      kodanda: true,
      agneyastra: false,
      vayuastra: false,
      brahmastra: false,
    } as Record<AstraType, boolean>,
    astraCooldowns: {
      kodanda: 0,
      agneyastra: 0,
      vayuastra: 0,
      brahmastra: 0,
    } as Record<AstraType, number>,
    camYaw: -0.65,
    camPitch: 0.14,
    vy: 0,
    jumpsUsed: 0,
    grounded: true,
    wasInWater: false,
    waterTickAccum: 0,
    isFocusZoom: false,
    isDrawing: false,
    drawCharge: 0,
    drawSoundPlayed: false,
    parryTimer: 0,
    parryCooldown: 0,
    dashTimer: 0,
    dashDir: new THREE.Vector3(),
    meleeTimer: 0,
    meleeCooldown: 0,
    hitStop: 0,
    shake: 0,
    damageFlash: 0,
    hitMarker: "none" as HudSnapshot["hitMarker"],
    hitMarkerTimer: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    shotsFired: 0,
    shotsHit: 0,
    headshots: 0,
    demonsSlain: 0,
    taskIndex: 0,
    taskProgress: 0,
    completedTasks: [] as string[],
    taskCompleteBanner: null as string | null,
    taskCompleteTimer: 0,
    nextEnemyId: 1,
    nextPopupId: 1,
    bannerText: stage.title as string | null,
    bannerTimer: 2.8,
    stageElapsed: 0,
    hudSyncAccum: 0,
    ended: false,
    lakshmanStrikes: [] as Array<{ pos: THREE.Vector3; delay: number }>,
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const pointerLockedRef = useRef(false);

  const tmpV1 = useMemo(() => new THREE.Vector3(), []);
  const tmpV2 = useMemo(() => new THREE.Vector3(), []);
  const tmpV3 = useMemo(() => new THREE.Vector3(), []);
  const tmpCamPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLookAt = useMemo(() => new THREE.Vector3(), []);
  const tmpAimOrigin = useMemo(() => new THREE.Vector3(), []);
  const tmpAimDir = useMemo(() => new THREE.Vector3(), []);
  const tmpAimTarget = useMemo(() => new THREE.Vector3(), []);
  const tmpProj = useMemo(() => new THREE.Vector3(), []);

  const emitPopup = (
    worldPos: THREE.Vector3,
    amount: number,
    isCrit: boolean,
    opts?: { isHeal?: boolean; isParry?: boolean; label?: string }
  ) => {
    tmpProj.copy(worldPos).project(camera);
    if (tmpProj.z > 1) return;
    const x = (tmpProj.x * 0.5 + 0.5) * 100;
    const y = (-tmpProj.y * 0.5 + 0.5) * 100;
    const id = simRef.current.nextPopupId++;
    onPopup({
      id,
      x: Math.max(8, Math.min(92, x + (Math.random() - 0.5) * 3)),
      y: Math.max(10, Math.min(85, y)),
      amount: Math.round(amount),
      isCrit,
      ...opts,
    });
  };

  const selectAstra = (astra: AstraType) => {
    const s = simRef.current;
    if (!s.unlockedAstras[astra]) {
      const hint = ASTRA_CONFIG[astra].rishiHint ?? "Visit Rishi Ashram";
      s.bannerText = `Locked · ${hint}`;
      s.bannerTimer = 2.1;
      return;
    }
    s.activeAstra = astra;
    ramaStateRef.current.activeAstra = astra;
    const meta = ASTRA_CONFIG[astra];
    s.bannerText = `${meta.name} Equipped`;
    s.bannerTimer = 1.25;
    const p = ramaStateRef.current.position;
    vfxRef.current.spawnShockwave(
      new THREE.Vector3(p.x, p.y + 0.25, p.z),
      meta.color,
      3.0,
      0.38
    );
    vfxRef.current.spawnBurst(
      new THREE.Vector3(p.x, p.y + 1.25, p.z),
      meta.glow,
      14,
      5.2,
      0.18,
      1,
      0.34
    );
  };

  const spawnForTask = (task: StageTask) => {
    const spawned: ActiveEnemy[] = [...enemiesRef.current.filter((e) => e.hp > 0)];
    const px = ramaStateRef.current.position.x;
    const pz = ramaStateRef.current.position.z;

    if (task.kind === "reach_zone" && task.zonePos) {
      setBeaconPos(task.zonePos);
    } else {
      setBeaconPos(null);
    }

    if (task.spawns) {
      task.spawns.forEach((group) => {
        for (let i = 0; i < group.count; i++) {
          let sx = 0;
          let sz = 0;
          const spread = group.spreadRadius ?? 18;

          if (
            group.kind === "maricha" ||
            group.kind === "kumbhakarna" ||
            group.kind === "ravana"
          ) {
            sx = Math.max(10, Math.min(stage.arenaRadius - 10, px > 0 ? 18 : 20));
            sz = i === 0 ? 0 : (Math.random() - 0.5) * 14;
          } else if (group.kind === "totem") {
            const angle = (i / Math.max(1, group.count)) * Math.PI * 2 + 0.5;
            const dist = 16 + (i % 2) * 8;
            sx = Math.max(
              -stage.arenaRadius + 8,
              Math.min(stage.arenaRadius - 8, 12 + Math.cos(angle) * dist * 0.7)
            );
            sz = Math.max(
              -stage.arenaRadius + 8,
              Math.min(stage.arenaRadius - 8, Math.sin(angle) * dist * 0.85)
            );
            if (getRiverSignedDist(sx, sz, stage) < 2.6) {
              sx += sx >= 0 ? 6 : -6;
            }
          } else {
            const anchorX = task.zonePos ? task.zonePos[0] : Math.max(8, px * 0.4 + 8);
            const anchorZ = task.zonePos ? task.zonePos[1] : pz * 0.4;
            const angle = Math.random() * Math.PI * 2;
            const r = 8 + Math.random() * spread;
            sx = anchorX + Math.cos(angle) * r;
            sz = anchorZ + Math.sin(angle) * r;

            const d = Math.hypot(sx, sz);
            if (d > stage.arenaRadius - 6) {
              sx *= (stage.arenaRadius - 6) / d;
              sz *= (stage.arenaRadius - 6) / d;
            }
            if (getRiverSignedDist(sx, sz, stage) < 2.2) {
              sx += sx >= 0 ? 5.5 : -5.5;
            }
            if (Math.hypot(sx - px, sz - pz) < 9) {
              sx = -sx * 0.6 + 8;
            }
          }

          const sy = getTerrainHeight(sx, sz, stage);
          const pos = new THREE.Vector3(sx, sy, sz);
          const e = createEnemy(
            simRef.current.nextEnemyId++,
            group.kind,
            pos,
            stage.index
          );
          spawned.push(e);
          vfxRef.current.spawnShockwave(
            new THREE.Vector3(pos.x, pos.y + 0.12, pos.z),
            e.isBoss ? "#ef4444" : e.kind === "totem" ? "#a855f7" : "#f59e0b",
            e.isBoss ? 5.5 : 2.3,
            0.5
          );
        }
      });
    }

    enemiesRef.current = spawned;
    setEnemyIds(spawned.map((e) => e.id));
    simRef.current.bannerText = task.title;
    simRef.current.bannerTimer = 2.6;
    if (task.kind === "defeat_boss") {
      soundEngine.playShankh();
    }
  };

  const completeCurrentTask = () => {
    const s = simRef.current;
    if (s.ended) return;
    const finished = stage.tasks[s.taskIndex];
    if (!finished) return;

    if (!s.completedTasks.includes(finished.id)) {
      s.completedTasks.push(finished.id);
    }
    s.taskCompleteBanner = `TASK COMPLETE · ${finished.title}`;
    s.taskCompleteTimer = 2.8;
    s.score += 350;
    s.hp = Math.min(s.maxHp, s.hp + 20);
    soundEngine.playTaskComplete();
    emitPopup(
      ramaStateRef.current.position
        .clone()
        .setY(ramaStateRef.current.position.y + 2.3),
      20,
      false,
      {
        isHeal: true,
        label: "+20 PRANA",
      }
    );

    if (s.taskIndex + 1 < stage.tasks.length) {
      s.taskIndex++;
      s.taskProgress = 0;
      const nextTask = stage.tasks[s.taskIndex];
      spawnForTask(nextTask);
      if (nextTask.triggerMidStoryBefore) {
        onHudUpdate(buildHudSnapshot());
        onMidChapterStory();
      }
    } else {
      s.ended = true;
      ramaStateRef.current.action = "victory";
      setBeaconPos(null);
      soundEngine.playShankh();
      onStageCleared(buildHudSnapshot());
    }
  };

  useEffect(() => {
    if (shrinesRef.current.length > 0) {
      disposeHealingShrines(scene, shrinesRef.current);
      shrinesRef.current = [];
    }
    if (deerRef.current.length > 0 || jatayuRef.current) {
      disposeWildlife(scene, deerRef.current, jatayuRef.current);
      deerRef.current = [];
      jatayuRef.current = null;
    }
    if (ashramRef.current) {
      disposeRishiAshram(scene, ashramRef.current);
      ashramRef.current = null;
    }

    const s = simRef.current;
    s.hp = 150;
    s.maxHp = 150;
    s.stamina = 100;
    s.brahmaCharge = 35;
    s.lakshmanCooldown = 0;
    s.activeAstra = "kodanda";
    s.astraCooldowns = { kodanda: 0, agneyastra: 0, vayuastra: 0, brahmastra: 0 };
    s.camYaw = -0.65;
    s.camPitch = 0.14;
    s.vy = 0;
    s.jumpsUsed = 0;
    s.grounded = true;
    s.wasInWater = false;
    s.waterTickAccum = 0;
    s.isDrawing = false;
    s.drawCharge = 0;
    s.parryTimer = 0;
    s.parryCooldown = 0;
    s.dashTimer = 0;
    s.meleeTimer = 0;
    s.meleeCooldown = 0;
    s.hitStop = 0;
    s.shake = 0;
    s.damageFlash = 0;
    s.score = 0;
    s.combo = 0;
    s.maxCombo = 0;
    s.shotsFired = 0;
    s.shotsHit = 0;
    s.headshots = 0;
    s.demonsSlain = 0;
    s.taskIndex = 0;
    s.taskProgress = 0;
    s.completedTasks = [];
    s.taskCompleteBanner = null;
    s.taskCompleteTimer = 0;
    s.stageElapsed = 0;
    s.ended = false;
    s.lakshmanStrikes = [];

    const startX = stage.playerStart[0];
    const startZ = stage.playerStart[1];
    const startY = getTerrainHeight(startX, startZ, stage);
    ramaStateRef.current.position.set(startX, startY, startZ);
    ramaStateRef.current.yaw = Math.PI - 0.65;
    ramaStateRef.current.activeAstra = "kodanda";
    ramaStateRef.current.invulnTimer = 0;

    const candidateShrines: Array<[number, number]> = [
      [startX + 4, startZ - 4],
      [stage.tasks[0]?.zonePos?.[0] ?? 16, (stage.tasks[0]?.zonePos?.[1] ?? 4) - 6],
      [stage.platforms.find((p) => p.kind === "bridge")?.x ?? 0, -22],
    ];
    const shrineCoords: Array<[number, number, number]> = candidateShrines.map(
      ([cx, cz]) => {
        let sx = cx;
        let sz = cz;
        if (getRiverSignedDist(sx, sz, stage) < stage.riverWidth * 0.5 + 2.5) {
          const riverCenterX = Math.sin(sz * stage.riverCurveFreq) * stage.riverCurveAmp;
          sx = riverCenterX + (sx >= riverCenterX ? 1 : -1) * (stage.riverWidth * 0.5 + 4.2);
        }
        const dist = Math.hypot(sx, sz);
        const maxR = stage.arenaRadius - 6;
        if (dist > maxR) {
          sx *= maxR / dist;
          sz *= maxR / dist;
        }
        const terrainY = getTerrainHeight(sx, sz, stage);
        const surface = getWalkableSurfaceY(sx, sz, terrainY + 0.5, stage);
        return [sx, surface.y, sz];
      }
    );
    shrinesRef.current = createHealingShrines(scene, shrineCoords);

    deerRef.current = createGoldenDeer(scene, stage, 3);
    jatayuRef.current = createJatayu(scene, stage);
    ashramRef.current = createRishiAshram(scene, stage);

    enemiesRef.current = [];
    vfxRef.current.projectiles.forEach((p) => (p.active = false));
    vfxRef.current.shockwaves.forEach((w) => (w.active = false));

    if (stage.tasks[0]) {
      spawnForTask(stage.tasks[0]);
    }
    onHudUpdate(buildHudSnapshot());
    if (phase === "playing") {
      soundEngine.playShankh();
    }

    return () => {
      if (shrinesRef.current.length > 0) {
        disposeHealingShrines(scene, shrinesRef.current);
        shrinesRef.current = [];
      }
      if (deerRef.current.length > 0 || jatayuRef.current) {
        disposeWildlife(scene, deerRef.current, jatayuRef.current);
        deerRef.current = [];
        jatayuRef.current = null;
      }
      if (ashramRef.current) {
        disposeRishiAshram(scene, ashramRef.current);
        ashramRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage.id, runKey, scene]);

  const getCrosshairAimRay = () => {
    tmpAimOrigin.copy(camera.position);
    camera.getWorldDirection(tmpAimDir).normalize();

    let bestDist = 90;
    for (const e of enemiesRef.current) {
      if (e.hp <= 0) continue;
      const center = tmpV3.set(
        e.position.x,
        e.position.y + e.hoverY + e.height * 0.55,
        e.position.z
      );
      const toEnemy = tmpV2.copy(center).sub(tmpAimOrigin);
      const proj = toEnemy.dot(tmpAimDir);
      if (proj > 2 && proj < bestDist) {
        const perpSq = toEnemy.lengthSq() - proj * proj;
        const hitR = e.radius * 1.15;
        if (perpSq <= hitR * hitR) {
          bestDist = proj;
        }
      }
    }

    if (tmpAimDir.y < -0.02) {
      const groundT =
        (ramaStateRef.current.position.y - tmpAimOrigin.y) / tmpAimDir.y;
      if (groundT > 2 && groundT < bestDist) {
        bestDist = groundT;
      }
    }

    tmpAimTarget.copy(tmpAimOrigin).addScaledVector(tmpAimDir, bestDist);
    return tmpAimTarget;
  };

  const releaseBowShot = () => {
    const s = simRef.current;
    if (!s.isDrawing || s.ended) return;

    const charge = s.drawCharge;
    s.isDrawing = false;
    s.drawCharge = 0;
    s.drawSoundPlayed = false;

    const astra = s.activeAstra;
    const meta = ASTRA_CONFIG[astra];

    let firedAstra: AstraType = astra;
    if (!s.unlockedAstras[astra]) {
      firedAstra = "kodanda";
      s.activeAstra = "kodanda";
      ramaStateRef.current.activeAstra = "kodanda";
    } else if (astra === "brahmastra") {
      if (s.brahmaCharge < 100) {
        firedAstra = "kodanda";
      } else {
        s.brahmaCharge = 0;
        soundEngine.playShankh();
        s.shake = Math.max(s.shake, 0.35);
      }
    } else if (meta.cooldown > 0) {
      if (s.astraCooldowns[astra] > 0) {
        firedAstra = "kodanda";
      } else {
        s.astraCooldowns[astra] = meta.cooldown;
      }
    }

    const finalMeta = ASTRA_CONFIG[firedAstra];
    const target = getCrosshairAimRay();

    const ramaPos = ramaStateRef.current.position;
    const forwardX = Math.sin(ramaStateRef.current.yaw);
    const forwardZ = Math.cos(ramaStateRef.current.yaw);
    const origin = new THREE.Vector3(
      ramaPos.x + forwardX * 0.6,
      ramaPos.y + 1.42,
      ramaPos.z + forwardZ * 0.6
    );

    const dir = target.clone().sub(origin).normalize();
    const astraDamageMult: Record<AstraType, number> = {
      kodanda: 1.0,
      vayuastra: 1.25,
      agneyastra: 1.55,
      brahmastra: 2.4,
    };
    const powerMult = (0.72 + charge * 0.78) * astraDamageMult[firedAstra];
    const speed = finalMeta.speed * (0.88 + charge * 0.24);

    // Distinct arrow projectile visual + trail burst per Astra
    vfxRef.current.spawnProjectile({
      fromPlayer: true,
      astra: firedAstra,
      origin,
      direction: dir,
      speed,
      damage: finalMeta.baseDamage * powerMult,
      aoeRadius: finalMeta.aoeRadius,
      pierceLeft:
        firedAstra === "vayuastra"
          ? 3
          : firedAstra === "brahmastra"
          ? 5
          : charge > 0.85
          ? 1
          : 0,
      chargeRatio: charge,
      color: finalMeta.color,
    });

    vfxRef.current.spawnBurst(
      origin,
      finalMeta.color,
      firedAstra === "kodanda" ? 8 : 16,
      5.5,
      firedAstra === "kodanda" ? 0.14 : 0.24,
      1,
      0.34
    );
    vfxRef.current.spawnShockwave(origin, finalMeta.glow, 1.4, 0.22);
    soundEngine.playBowRelease(charge, firedAstra);

    s.shotsFired++;
    ramaStateRef.current.action = "release";
    ramaStateRef.current.actionTimer = 0.2;

    if (firedAstra === "brahmastra") {
      s.activeAstra = "kodanda";
      ramaStateRef.current.activeAstra = "kodanda";
    }
  };

  const triggerMelee = () => {
    const s = simRef.current;
    if (s.meleeCooldown > 0 || s.ended) return;
    s.meleeTimer = 0.32;
    s.meleeCooldown = 0.65;
    s.isDrawing = false;
    s.drawCharge = 0;
    ramaStateRef.current.action = "melee";
    ramaStateRef.current.actionTimer = 0.32;
    soundEngine.playMelee();

    const pos = ramaStateRef.current.position;
    vfxRef.current.spawnShockwave(
      new THREE.Vector3(pos.x, pos.y + 0.9, pos.z),
      "#fbbf24",
      3.5,
      0.32
    );

    const hitCenter = pos.clone();
    enemiesRef.current.forEach((e) => {
      if (e.hp <= 0) return;
      const dist = e.position.distanceTo(hitCenter);
      if (dist <= 3.7 + e.radius) {
        applyDamageToEnemy(e, 36, false, "melee");
        if (e.kind !== "totem") {
          const push = e.position.clone().sub(hitCenter).setY(0).normalize();
          e.position.addScaledVector(push, 2.2);
          e.stunTimer = Math.max(e.stunTimer, 0.65);
        }
      }
    });

    vfxRef.current.projectiles.forEach((p) => {
      if (!p.active || p.fromPlayer) return;
      if (p.position.distanceTo(hitCenter) < 4.0) {
        p.fromPlayer = true;
        p.astra = "kodanda";
        p.velocity.negate().multiplyScalar(1.8);
        p.damage = 42;
        p.color.set("#fbbf24");
        soundEngine.playParry();
      }
    });
  };

  const triggerLakshmanVolley = () => {
    const s = simRef.current;
    if (s.lakshmanCooldown > 0 || s.ended) return;
    s.lakshmanCooldown = s.lakshmanMaxCooldown;
    soundEngine.playShankh();

    const center =
      enemiesRef.current.length > 0
        ? enemiesRef.current[0].position.clone()
        : getCrosshairAimRay().clone();

    s.bannerText = "Lakshman's Nagapasha Volley!";
    s.bannerTimer = 1.9;

    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const r = i === 0 ? 0 : 3.2 + Math.random() * 2.5;
      const sx = center.x + Math.cos(a) * r;
      const sz = center.z + Math.sin(a) * r;
      s.lakshmanStrikes.push({
        pos: new THREE.Vector3(sx, getTerrainHeight(sx, sz, stage), sz),
        delay: i * 0.1,
      });
    }
  };

  const applyDamageToEnemy = (
    enemy: ActiveEnemy,
    rawDmg: number,
    isCrit: boolean,
    source: AstraType | "melee" | "burn" | "lakshman"
  ) => {
    const s = simRef.current;
    if (enemy.hp <= 0) return;

    let finalDmg = rawDmg;
    let blocked = false;
    if (
      enemy.kind === "yaksha_shield" &&
      !isCrit &&
      enemy.stunTimer <= 0 &&
      source !== "vayuastra" &&
      source !== "brahmastra" &&
      source !== "melee" &&
      source !== "burn"
    ) {
      finalDmg *= 0.45;
      blocked = true;
    }

    const sourceMult =
      source === "brahmastra"
        ? 1.55
        : source === "agneyastra"
        ? 1.35
        : source === "vayuastra"
        ? 1.15
        : 1.0;
    const dmg = Math.max(1, Math.round(finalDmg * sourceMult));
    enemy.hp = Math.max(0, enemy.hp - dmg);
    enemy.hitFlash = 1;

    if (source !== "burn") {
      s.combo++;
      s.comboTimer = 3.6;
      if (s.combo > s.maxCombo) s.maxCombo = s.combo;
      s.brahmaCharge = Math.min(100, s.brahmaCharge + (isCrit ? 14 : 7));
      s.hitMarker = enemy.hp <= 0 ? "kill" : isCrit ? "crit" : "normal";
      s.hitMarkerTimer = 0.22;
      soundEngine.playHit(isCrit);
    }

    const popupPos = new THREE.Vector3(
      enemy.position.x,
      enemy.position.y + enemy.hoverY + enemy.height * 0.85,
      enemy.position.z
    );
    const sourceLabel =
      source === "agneyastra"
        ? `${dmg} AGNI`
        : source === "vayuastra"
        ? `${dmg} VAYU`
        : source === "brahmastra"
        ? `${dmg} BRAHMA`
        : undefined;
    emitPopup(
      popupPos,
      dmg,
      isCrit || source !== "kodanda",
      blocked ? { label: `${dmg} SHIELD` } : sourceLabel ? { label: sourceLabel } : undefined
    );

    if (enemy.hp <= 0) {
      s.demonsSlain++;
      s.score +=
        (enemy.isBoss ? 1400 : enemy.kind === "totem" ? 250 : 130) + s.combo * 15;
      s.brahmaCharge = Math.min(
        100,
        s.brahmaCharge + (enemy.isBoss ? 40 : 12)
      );

      const currentTask = stage.tasks[s.taskIndex];
      if (currentTask) {
        if (currentTask.kind === "kill_demons" && enemy.kind !== "totem") {
          s.taskProgress++;
        } else if (currentTask.kind === "destroy_totems" && enemy.kind === "totem") {
          s.taskProgress++;
        } else if (currentTask.kind === "defeat_boss" && enemy.isBoss) {
          s.taskProgress++;
        }
      }

      vfxRef.current.spawnBurst(
        new THREE.Vector3(
          enemy.position.x,
          enemy.position.y + enemy.hoverY + 1.1,
          enemy.position.z
        ),
        enemy.isBoss ? "#f59e0b" : enemy.kind === "totem" ? "#a855f7" : "#ef4444",
        enemy.isBoss ? 52 : 24,
        enemy.isBoss ? 12 : 7.5,
        0.24,
        4,
        0.72
      );
      vfxRef.current.spawnShockwave(
        enemy.position,
        enemy.isBoss ? "#fde047" : enemy.kind === "totem" ? "#c084fc" : "#fb923c",
        enemy.isBoss ? 7.5 : 3.4,
        0.5
      );
      if (enemy.isBoss) {
        s.hitStop = 0.08;
        s.shake = 0.45;
        soundEngine.playExplosion(1.2);
      }
    }
  };

  useEffect(() => {
    const dom = gl.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (phase !== "playing") return;
      if (
        e.code === "Space" ||
        e.code === "ArrowUp" ||
        e.code === "ArrowDown" ||
        e.code === "ArrowLeft" ||
        e.code === "ArrowRight"
      ) {
        e.preventDefault();
      }

      if (e.code === "Escape" || e.code === "KeyP") {
        onPauseRequest();
        return;
      }

      if (e.code === "Digit1") {
        selectAstra("kodanda");
      } else if (e.code === "Digit2") {
        selectAstra("agneyastra");
      } else if (e.code === "Digit3") {
        selectAstra("vayuastra");
      } else if (e.code === "Digit4") {
        selectAstra("brahmastra");
      } else if (e.code === "Space") {
        const s = simRef.current;
        if (!s.ended && !e.repeat && s.jumpsUsed < 2) {
          const isDouble = s.jumpsUsed === 1;
          s.vy = isDouble ? 9.6 : 11.0;
          s.grounded = false;
          s.jumpsUsed++;
          soundEngine.playJump(isDouble);
          if (isDouble) {
            vfxRef.current.spawnShockwave(
              ramaStateRef.current.position.clone(),
              "#38bdf8",
              2.6,
              0.35
            );
            vfxRef.current.spawnBurst(
              ramaStateRef.current.position
                .clone()
                .setY(ramaStateRef.current.position.y + 0.3),
              "#bae6fd",
              10,
              4.5,
              0.15,
              2,
              0.32
            );
          }
        }
      } else if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
        const s = simRef.current;
        if (s.dashTimer <= 0 && s.stamina >= 25 && !s.ended) {
          s.stamina -= 25;
          s.dashTimer = 0.24;
          s.isDrawing = false;
          s.drawCharge = 0;
          const forward = new THREE.Vector3(
            -Math.sin(s.camYaw),
            0,
            -Math.cos(s.camYaw)
          );
          const right = new THREE.Vector3(
            Math.cos(s.camYaw),
            0,
            -Math.sin(s.camYaw)
          );
          const dir = new THREE.Vector3();
          if (keysRef.current["KeyW"] || keysRef.current["ArrowUp"])
            dir.add(forward);
          if (keysRef.current["KeyS"] || keysRef.current["ArrowDown"])
            dir.sub(forward);
          if (keysRef.current["KeyD"] || keysRef.current["ArrowRight"])
            dir.add(right);
          if (keysRef.current["KeyA"] || keysRef.current["ArrowLeft"])
            dir.sub(right);
          if (dir.lengthSq() < 0.01) dir.copy(forward);
          dir.normalize();
          s.dashDir.copy(dir);
          ramaStateRef.current.invulnTimer = Math.max(
            ramaStateRef.current.invulnTimer,
            0.36
          );
          vfxRef.current.spawnBurst(
            ramaStateRef.current.position
              .clone()
              .setY(ramaStateRef.current.position.y + 0.8),
            "#fde047",
            14,
            6,
            0.16,
            1,
            0.35
          );
          soundEngine.playDash();
        }
      } else if (e.code === "KeyF" || e.code === "KeyE") {
        triggerMelee();
      } else if (e.code === "KeyQ") {
        const s = simRef.current;
        if (s.parryCooldown <= 0 && s.parryTimer <= 0 && !s.ended) {
          s.parryTimer = 0.78;
          s.parryCooldown = 2.4;
          s.isDrawing = false;
          s.drawCharge = 0;
        }
      } else if (e.code === "KeyR" || e.code === "KeyB") {
        triggerLakshmanVolley();
      } else if (e.code === "KeyJ") {
        if (!simRef.current.isDrawing) {
          simRef.current.isDrawing = true;
          simRef.current.drawSoundPlayed = false;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      if (e.code === "KeyJ" && phase === "playing") {
        releaseBowShot();
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (phase !== "playing") return;
      soundEngine.unlock();

      if (e.button === 0) {
        const isTouch =
          "ontouchstart" in window || navigator.maxTouchPoints > 0;
        if (!isTouch && document.pointerLockElement !== dom) {
          try {
            Promise.resolve(dom.requestPointerLock?.()).catch(() => {});
          } catch {
            // Pointer lock blocked in embedded view
          }
        }
        simRef.current.isDrawing = true;
        simRef.current.drawSoundPlayed = false;
      } else if (e.button === 2) {
        simRef.current.isFocusZoom = true;
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0 && phase === "playing") {
        releaseBowShot();
      } else if (e.button === 2) {
        simRef.current.isFocusZoom = false;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (phase !== "playing") return;
      if (document.pointerLockElement === dom) {
        simRef.current.camYaw -= e.movementX * 0.0024;
        simRef.current.camPitch = THREE.MathUtils.clamp(
          simRef.current.camPitch + e.movementY * 0.002,
          -0.42,
          0.62
        );
      } else if (e.buttons & 2 || simRef.current.isDrawing) {
        simRef.current.camYaw -= e.movementX * 0.004;
        simRef.current.camPitch = THREE.MathUtils.clamp(
          simRef.current.camPitch + e.movementY * 0.003,
          -0.42,
          0.62
        );
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (phase !== "playing") return;
      const order: AstraType[] = [
        "kodanda",
        "agneyastra",
        "vayuastra",
        "brahmastra",
      ];
      const idx = order.indexOf(simRef.current.activeAstra);
      const next =
        order[(idx + (e.deltaY > 0 ? 1 : -1) + order.length) % order.length];
      selectAstra(next);
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onPointerLockChange = () => {
      pointerLockedRef.current = document.pointerLockElement === dom;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    dom.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousemove", onMouseMove);
    dom.addEventListener("wheel", onWheel, { passive: true });
    dom.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("pointerlockchange", onPointerLockChange);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      dom.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);
      dom.removeEventListener("wheel", onWheel);
      dom.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl.domElement, phase, stage.id]);

  useEffect(() => {
    if (phase !== "playing" && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [phase]);

  useFrame((state, rawDelta) => {
    if (phase === "menu") {
      const t = state.clock.elapsedTime;
      const perch = stage.platforms.find(
        (p) => p.kind === "boulder" || p.kind === "pillar"
      );
      const heroX = perch ? perch.x : -12;
      const heroZ = perch ? perch.z : 10;
      const heroY = perch ? perch.height : getTerrainHeight(heroX, heroZ, stage);
      const rama = ramaStateRef.current;
      rama.position.set(heroX, heroY, heroZ);
      rama.yaw = -0.35 + Math.sin(t * 0.45) * 0.04;
      rama.speedRatio = 0;
      rama.isAiming = false;
      rama.drawCharge = 0;
      rama.isParrying = false;
      rama.isDashing = false;
      rama.action = "idle";

      tmpCamPos.set(
        heroX - 3.3 + Math.sin(t * 0.25) * 0.22,
        heroY + 1.55 + Math.cos(t * 0.35) * 0.06,
        heroZ + 3.2
      );
      camera.position.lerp(tmpCamPos, 0.08);
      tmpLookAt.set(heroX - 1.65, heroY + 1.15, heroZ - 2.6);
      camera.lookAt(tmpLookAt);
      return;
    }

    if (phase !== "playing") return;
    const s = simRef.current;
    if (s.ended) return;

    const dt = Math.min(rawDelta, 0.05);

    if (s.hitStop > 0) {
      s.hitStop -= dt;
      return;
    }

    s.stageElapsed += dt;

    if (deerRef.current.length > 0) {
      updateGoldenDeer(deerRef.current, dt, s.stageElapsed, stage);
    }
    if (jatayuRef.current) {
      const strike = updateJatayu(
        jatayuRef.current,
        dt,
        s.stageElapsed,
        stage,
        enemiesRef.current
      );
      if (strike) {
        const targetEnemy = enemiesRef.current.find(
          (e) => e.id === strike.enemyId
        );
        if (targetEnemy && targetEnemy.hp > 0) {
          applyDamageToEnemy(targetEnemy, strike.damage, false, "kodanda");
          vfxRef.current.spawnShockwave(strike.position, "#fde047", 3.6, 0.42);
        }
      }
    }

    if (ashramRef.current && stage.id !== "lanka") {
      updateRishiAshram(
        ashramRef.current,
        s.stageElapsed,
        ramaStateRef.current.position,
        (blessedAshram) => {
          const meta = ASTRA_CONFIG[blessedAshram.astra];
          s.unlockedAstras[blessedAshram.astra] = true;
          s.activeAstra = blessedAshram.astra;
          ramaStateRef.current.activeAstra = blessedAshram.astra;
          s.bannerText = `${blessedAshram.rishiName} blessed ${meta.name}!`;
          s.bannerTimer = 3.2;
          soundEngine.playShankh();

          const rPos = ramaStateRef.current.position;
          vfxRef.current.spawnShockwave(
            new THREE.Vector3(rPos.x, rPos.y + 0.35, rPos.z),
            meta.color,
            7.5,
            0.75
          );
          vfxRef.current.spawnBurst(
            new THREE.Vector3(rPos.x, rPos.y + 1.4, rPos.z),
            meta.glow,
            34,
            9.5,
            0.25,
            4,
            0.65
          );
          emitPopup(
            blessedAshram.position.clone().setY(blessedAshram.position.y + 2.6),
            0,
            true,
            {
              isHeal: true,
              label: `${meta.name.toUpperCase()} UNLOCKED`,
            }
          );
        },
        dt
      );
    }

    if (mobileInput.lookDeltaX !== 0 || mobileInput.lookDeltaY !== 0) {
      s.camYaw -= mobileInput.lookDeltaX * 0.0045;
      s.camPitch = THREE.MathUtils.clamp(
        s.camPitch + mobileInput.lookDeltaY * 0.0035,
        -0.42,
        0.62
      );
      mobileInput.lookDeltaX = 0;
      mobileInput.lookDeltaY = 0;
    }

    const mTrig = consumeMobileTriggers();
    if (mTrig.jump && !s.ended && s.jumpsUsed < 2) {
      const isDouble = s.jumpsUsed === 1;
      s.vy = isDouble ? 9.6 : 11.0;
      s.grounded = false;
      s.jumpsUsed++;
      soundEngine.playJump(isDouble);
    }
    if (mTrig.dash && s.dashTimer <= 0 && s.stamina >= 25 && !s.ended) {
      s.stamina -= 25;
      s.dashTimer = 0.24;
      s.isDrawing = false;
      s.drawCharge = 0;
      const dir = new THREE.Vector3(
        -Math.sin(s.camYaw),
        0,
        -Math.cos(s.camYaw)
      );
      s.dashDir.copy(dir);
      ramaStateRef.current.invulnTimer = Math.max(
        ramaStateRef.current.invulnTimer,
        0.36
      );
      soundEngine.playDash();
    }
    if (mTrig.astra) {
      triggerMelee();
    }
    if (mobileInput.attackHeld && !s.isDrawing && !s.ended) {
      s.isDrawing = true;
      s.drawSoundPlayed = false;
    } else if (!mobileInput.attackHeld && s.isDrawing && !keysRef.current["KeyJ"]) {
      releaseBowShot();
    }

    (["kodanda", "agneyastra", "vayuastra", "brahmastra"] as AstraType[]).forEach(
      (k) => {
        if (s.astraCooldowns[k] > 0) {
          s.astraCooldowns[k] = Math.max(0, s.astraCooldowns[k] - dt);
        }
      }
    );
    if (s.lakshmanCooldown > 0)
      s.lakshmanCooldown = Math.max(0, s.lakshmanCooldown - dt);
    if (s.parryTimer > 0) s.parryTimer = Math.max(0, s.parryTimer - dt);
    if (s.parryCooldown > 0) s.parryCooldown = Math.max(0, s.parryCooldown - dt);
    if (s.meleeTimer > 0) s.meleeTimer = Math.max(0, s.meleeTimer - dt);
    if (s.meleeCooldown > 0) s.meleeCooldown = Math.max(0, s.meleeCooldown - dt);
    if (s.damageFlash > 0) s.damageFlash = Math.max(0, s.damageFlash - dt * 2.5);
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 2.4);
    if (s.hitMarkerTimer > 0) {
      s.hitMarkerTimer -= dt;
      if (s.hitMarkerTimer <= 0) s.hitMarker = "none";
    }
    if (s.bannerTimer > 0) {
      s.bannerTimer -= dt;
      if (s.bannerTimer <= 0) s.bannerText = null;
    }
    if (s.taskCompleteTimer > 0) {
      s.taskCompleteTimer -= dt;
      if (s.taskCompleteTimer <= 0) s.taskCompleteBanner = null;
    }
    if (s.comboTimer > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) s.combo = 0;
    }
    if (ramaStateRef.current.invulnTimer > 0) {
      ramaStateRef.current.invulnTimer = Math.max(
        0,
        ramaStateRef.current.invulnTimer - dt
      );
    }
    if (ramaStateRef.current.actionTimer > 0) {
      ramaStateRef.current.actionTimer = Math.max(
        0,
        ramaStateRef.current.actionTimer - dt
      );
      if (ramaStateRef.current.actionTimer <= 0) {
        ramaStateRef.current.action = "idle";
      }
    }

    s.stamina = Math.min(s.maxStamina, s.stamina + 20 * dt);

    if (keysRef.current["KeyZ"]) s.camYaw += 2.2 * dt;
    if (keysRef.current["KeyX"]) s.camYaw -= 2.2 * dt;

    const rama = ramaStateRef.current;
    const forward = tmpV1.set(-Math.sin(s.camYaw), 0, -Math.cos(s.camYaw));
    const right = tmpV2.set(Math.cos(s.camYaw), 0, -Math.sin(s.camYaw));

    let inF = mobileInput.moveY ? -mobileInput.moveY : 0;
    let inR = mobileInput.moveX || 0;
    if (keysRef.current["KeyW"] || keysRef.current["ArrowUp"]) inF += 1;
    if (keysRef.current["KeyS"] || keysRef.current["ArrowDown"]) inF -= 1;
    if (keysRef.current["KeyD"] || keysRef.current["ArrowRight"]) inR += 1;
    if (keysRef.current["KeyA"] || keysRef.current["ArrowLeft"]) inR -= 1;
    inF = THREE.MathUtils.clamp(inF, -1, 1);
    inR = THREE.MathUtils.clamp(inR, -1, 1);

    if (s.dashTimer > 0) {
      s.dashTimer -= dt;
      rama.isDashing = true;
      rama.position.addScaledVector(s.dashDir, 21 * dt);
      rama.speedRatio = 1;
      rama.yaw = Math.atan2(s.dashDir.x, s.dashDir.z);
    } else {
      rama.isDashing = false;
      const moveVec = tmpV3
        .set(0, 0, 0)
        .addScaledVector(forward, inF)
        .addScaledVector(right, inR);
      const hasMove = moveVec.lengthSq() > 0.01;
      const waterSlow = s.wasInWater ? 0.78 : 1.0;
      const moveSpeed = (s.isDrawing || s.isFocusZoom ? 5.8 : 9.2) * waterSlow;

      if (hasMove) {
        moveVec.normalize();
        rama.position.addScaledVector(moveVec, moveSpeed * dt);
        rama.speedRatio = THREE.MathUtils.lerp(
          rama.speedRatio,
          s.isDrawing ? 0.65 : 1,
          0.25
        );
      } else {
        rama.speedRatio = THREE.MathUtils.lerp(rama.speedRatio, 0, 0.25);
      }

      const targetYaw =
        s.isDrawing || s.isFocusZoom || s.parryTimer > 0 || s.meleeTimer > 0
          ? s.camYaw + Math.PI
          : hasMove
          ? Math.atan2(moveVec.x, moveVec.z)
          : rama.yaw;

      let diff = targetYaw - rama.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rama.yaw += diff * Math.min(1, dt * 14);
    }

    const distFromCenter = Math.hypot(rama.position.x, rama.position.z);
    const maxR = stage.arenaRadius - 1.5;
    if (distFromCenter > maxR) {
      rama.position.x *= maxR / distFromCenter;
      rama.position.z *= maxR / distFromCenter;
    }

    resolvePlatformSideCollision(rama.position, 0.52, stage);

    const aimingInAir = !s.grounded && (s.isDrawing || s.isFocusZoom) && s.vy < 0;
    const gravity = aimingInAir ? -11.5 : -24.0;
    s.vy += gravity * dt;
    rama.position.y += s.vy * dt;

    const surface = getWalkableSurfaceY(
      rama.position.x,
      rama.position.z,
      rama.position.y,
      stage
    );
    if (rama.position.y <= surface.y) {
      rama.position.y = surface.y;
      s.vy = 0;
      s.grounded = true;
      s.jumpsUsed = 0;
    } else if (rama.position.y > surface.y + 0.12) {
      s.grounded = false;
    }

    if (shrinesRef.current.length > 0 && s.hp < s.maxHp) {
      s.hp = updateHealingShrines(
        shrinesRef.current,
        dt,
        s.stageElapsed,
        rama.position,
        s.hp,
        s.maxHp,
        (nextHp, healed, screenPos) => {
          s.hp = nextHp;
          soundEngine.playTaskComplete();
          vfxRef.current.spawnShockwave(
            rama.position.clone().setY(rama.position.y + 0.3),
            "#4ade80",
            3.2,
            0.45
          );
          onPopup({
            id: s.nextPopupId++,
            amount: healed,
            x: screenPos?.x ?? 50,
            y: screenPos?.y ?? 42,
            isHeal: true,
            label: `+${healed} PRANA`,
          });
        },
        camera,
        { healAmount: 35, triggerRadius: 3.8, cooldownSeconds: 12 }
      );
    }

    const inWaterNow = surface.inWater && s.grounded;
    if (inWaterNow && !s.wasInWater) {
      soundEngine.playSplash();
      vfxRef.current.spawnBurst(
        rama.position.clone().setY(rama.position.y + 0.25),
        stage.waterType === "lava" ? "#fb923c" : "#bae6fd",
        12,
        4.5,
        0.16,
        8,
        0.4
      );
    }
    s.wasInWater = inWaterNow;

    if (inWaterNow) {
      s.waterTickAccum += dt;
      if (stage.waterType === "lava" && s.waterTickAccum >= 0.65) {
        s.waterTickAccum = 0;
        damagePlayer(8, rama.position.clone().setX(rama.position.x + 1));
        emitPopup(rama.position.clone().setY(rama.position.y + 2.0), 8, false, {
          label: "MOLTEN HEAT!",
        });
      } else if (
        stage.waterType !== "lava" &&
        s.waterTickAccum >= 0.35 &&
        rama.speedRatio > 0.2
      ) {
        s.waterTickAccum = 0;
        vfxRef.current.spawnBurst(
          rama.position.clone().setY(rama.position.y + 0.15),
          "#e0f2fe",
          4,
          2.8,
          0.12,
          7,
          0.3
        );
      }
    }

    if (s.isDrawing) {
      if (!s.drawSoundPlayed) {
        soundEngine.playBowDraw();
        s.drawSoundPlayed = true;
      }
      s.drawCharge = Math.min(1, s.drawCharge + dt * 1.55);
    }
    rama.isAiming = s.isDrawing || s.isFocusZoom;
    rama.drawCharge = s.drawCharge;
    rama.aimPitch = s.camPitch;
    rama.isParrying = s.parryTimer > 0;
    rama.moveForward = inF;
    rama.moveStrafe = inR;

    const aimingCamera = s.isDrawing || s.isFocusZoom;
    const camDist = aimingCamera ? 3.55 : 5.6;
    const shoulderOffset = aimingCamera ? 0.92 : 0.65;
    const camHeight = aimingCamera ? 1.85 : 2.35;

    const cosP = Math.cos(s.camPitch);
    const sinP = Math.sin(s.camPitch);

    tmpCamPos.set(
      rama.position.x +
        Math.sin(s.camYaw) * camDist * cosP +
        Math.cos(s.camYaw) * shoulderOffset,
      rama.position.y + camHeight + sinP * camDist * 0.72,
      rama.position.z +
        Math.cos(s.camYaw) * camDist * cosP -
        Math.sin(s.camYaw) * shoulderOffset
    );
    const camGround = getTerrainHeight(tmpCamPos.x, tmpCamPos.z, stage);
    tmpCamPos.y = Math.max(camGround + 0.65, tmpCamPos.y);

    if (s.shake > 0) {
      tmpCamPos.x += (Math.random() - 0.5) * s.shake * 0.45;
      tmpCamPos.y += (Math.random() - 0.5) * s.shake * 0.45;
    }

    camera.position.lerp(tmpCamPos, 0.32);

    tmpLookAt.set(
      rama.position.x -
        Math.sin(s.camYaw) * 10 * cosP +
        Math.cos(s.camYaw) * shoulderOffset * 0.4,
      rama.position.y + 1.55 - sinP * 8,
      rama.position.z -
        Math.cos(s.camYaw) * 10 * cosP -
        Math.sin(s.camYaw) * shoulderOffset * 0.4
    );
    camera.lookAt(tmpLookAt);

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = s.isFocusZoom ? 38 : s.isDrawing ? 44 : 55;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.18);
        camera.updateProjectionMatrix();
      }
    }

    if (s.lakshmanStrikes.length > 0) {
      for (let i = s.lakshmanStrikes.length - 1; i >= 0; i--) {
        const st = s.lakshmanStrikes[i];
        st.delay -= dt;
        if (st.delay <= 0) {
          vfxRef.current.spawnProjectile({
            fromPlayer: true,
            astra: "kodanda",
            origin: new THREE.Vector3(st.pos.x + 2, st.pos.y + 16, st.pos.z + 1),
            direction: new THREE.Vector3(-2, -16, -1).normalize(),
            speed: 58,
            damage: 58,
            aoeRadius: 3.8,
            color: "#fde047",
          });
          s.lakshmanStrikes.splice(i, 1);
        }
      }
    }

    const projs = vfxRef.current.projectiles;
    for (let i = 0; i < projs.length; i++) {
      const p = projs[i];
      if (!p.active) continue;

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }

      p.prevPosition.copy(p.position);
      p.position.addScaledVector(p.velocity, dt);

      if (p.fromPlayer && p.astra !== "kodanda" && Math.random() < 0.85) {
        const cfg = ASTRA_CONFIG[p.astra as AstraType];
        vfxRef.current.spawnBurst(
          p.position,
          p.life % 0.08 < 0.04 ? cfg.glow : cfg.color,
          2,
          2.2,
          0.22,
          0,
          0.32
        );
      }

      const projGroundY = getTerrainHeight(p.position.x, p.position.z, stage);
      if (p.position.y <= projGroundY + 0.08) {
        p.position.y = projGroundY + 0.08;
        if (p.aoeRadius > 0) {
          triggerProjectileAoe(p);
        } else {
          vfxRef.current.spawnBurst(
            p.position,
            "#" + p.color.getHexString(),
            6,
            4,
            0.12,
            5,
            0.3
          );
        }
        p.active = false;
        continue;
      }

      if (p.fromPlayer) {
        for (const e of enemiesRef.current) {
          if (e.hp <= 0) continue;
          const headCenter = tmpV1.set(
            e.position.x,
            e.position.y + e.hoverY + e.headOffsetY,
            e.position.z
          );
          const bodyCenter = tmpV2.set(
            e.position.x,
            e.position.y + e.hoverY + e.height * 0.45,
            e.position.z
          );

          const closestHead = closestPointOnSegment(
            p.prevPosition,
            p.position,
            headCenter,
            tmpV3
          );
          const isHeadshot = closestHead.distanceTo(headCenter) <= e.headRadius;

          let isBodyHit = false;
          if (!isHeadshot) {
            const closestBody = closestPointOnSegment(
              p.prevPosition,
              p.position,
              bodyCenter,
              tmpV3
            );
            isBodyHit = closestBody.distanceTo(bodyCenter) <= e.radius * 1.15;
          }

          if (isHeadshot || isBodyHit) {
            s.shotsHit++;
            if (isHeadshot) s.headshots++;
            const mult = isHeadshot ? 1.75 : 1.0;
            applyDamageToEnemy(
              e,
              p.damage * mult,
              isHeadshot,
              (p.astra as AstraType) || "kodanda"
            );

            if (p.astra === "agneyastra") {
              e.burnTimer = 3.8;
            } else if (p.astra === "vayuastra" && e.kind !== "totem") {
              e.stunTimer = 1.6;
              const push = p.velocity.clone().setY(0).normalize();
              e.position.addScaledVector(push, 4.2);
            }

            if (p.aoeRadius > 0) {
              triggerProjectileAoe(p, e.id);
            } else {
              vfxRef.current.spawnBurst(
                p.position,
                isHeadshot ? "#fde047" : "#" + p.color.getHexString(),
                isHeadshot ? 16 : 9,
                6,
                0.15,
                4,
                0.34
              );
            }

            if (p.pierceLeft > 0) {
              p.pierceLeft--;
            } else {
              p.active = false;
              break;
            }
          }
        }
      } else {
        const playerCenter = tmpV1.set(
          rama.position.x,
          rama.position.y + 1.15,
          rama.position.z
        );
        const closest = closestPointOnSegment(
          p.prevPosition,
          p.position,
          playerCenter,
          tmpV2
        );
        if (closest.distanceTo(playerCenter) <= 0.85) {
          damagePlayer(p.damage, p.position);
          p.active = false;
        }
      }
    }

    let anyDied = false;
    for (const e of enemiesRef.current) {
      if (e.hp <= 0) {
        anyDied = true;
        continue;
      }

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);

      if (e.burnTimer > 0) {
        const prevTick = Math.floor(e.burnTimer * 2);
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        if (Math.floor(e.burnTimer * 2) !== prevTick) {
          applyDamageToEnemy(e, 11, false, "burn");
        }
      }

      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        e.velocity.set(0, 0, 0);
        continue;
      }

      const toPlayer = tmpV1.copy(rama.position).sub(e.position);
      toPlayer.y = 0;
      const dist = toPlayer.length();
      if (dist > 0.001) toPlayer.divideScalar(dist);

      e.yaw = Math.atan2(toPlayer.x, toPlayer.z);

      if (e.isBoss && e.phase === 1 && e.hp <= e.maxHp * 0.55) {
        e.phase = 2;
        e.speed *= 1.18;
        e.attackCooldown *= 0.82;
        s.bannerText = `${e.name} enters Wrathful Phase!`;
        s.bannerTimer = 2.4;
        vfxRef.current.spawnShockwave(e.position, "#ef4444", 6.5, 0.6);
        soundEngine.playShankh();
      }

      if (e.telegraphTimer > 0) {
        e.telegraphTimer -= dt;
        if (e.telegraphTimer <= 0) {
          if (e.telegraphType === "pounce") {
            e.position.addScaledVector(toPlayer, Math.min(4.2, dist * 0.85));
            e.position.y = getTerrainHeight(e.position.x, e.position.z, stage);
            vfxRef.current.spawnBurst(
              e.position.clone().setY(e.position.y + 0.6),
              "#22d3ee",
              12,
              6,
              0.16,
              4,
              0.35
            );
            if (rama.position.distanceTo(e.position) <= 2.4) {
              damagePlayer(14, e.position);
            }
          } else if (e.telegraphType === "slam" || e.telegraphType === "slash") {
            const hitDist = Math.hypot(
              rama.position.x - e.telegraphPos.x,
              rama.position.z - e.telegraphPos.z
            );
            vfxRef.current.spawnShockwave(
              e.telegraphPos,
              "#ef4444",
              e.telegraphRadius,
              0.42
            );
            vfxRef.current.spawnBurst(
              e.telegraphPos.clone().setY(e.telegraphPos.y + 0.4),
              "#f97316",
              18,
              7,
              0.2,
              6,
              0.4
            );
            if (e.telegraphType === "slam") {
              soundEngine.playExplosion(0.75);
              s.shake = Math.max(s.shake, 0.25);
            }
            const groundY = getTerrainHeight(rama.position.x, rama.position.z, stage);
            const jumpedOver =
              e.telegraphType === "slam" && rama.position.y > groundY + 1.1;
            if (hitDist <= e.telegraphRadius) {
              if (jumpedOver) {
                emitPopup(
                  rama.position.clone().setY(rama.position.y + 2.1),
                  0,
                  true,
                  {
                    isParry: true,
                    label: "JUMP DODGE!",
                  }
                );
              } else {
                damagePlayer(
                  e.isBoss ? 24 : e.kind === "brute" ? 20 : 15,
                  e.position
                );
              }
            }
          }
          e.telegraphType = "none";
          e.attackTimer = e.attackCooldown;
        }
        e.velocity.set(0, 0, 0);
        continue;
      }

      e.attackTimer -= dt;

      if (e.kind === "totem") {
        if (e.attackTimer <= 0 && dist < 34) {
          e.attackTimer = e.attackCooldown;
          const origin = new THREE.Vector3(
            e.position.x,
            e.position.y + 1.8,
            e.position.z
          );
          const aim = rama.position
            .clone()
            .setY(rama.position.y + 1.15)
            .sub(origin)
            .normalize();
          vfxRef.current.spawnProjectile({
            fromPlayer: false,
            astra: "enemy_bolt",
            origin,
            direction: aim,
            speed: 15,
            damage: 12,
            aoeRadius: 0,
            color: "#a855f7",
          });
        }
      } else if (
        e.kind === "archer" ||
        e.kind === "flyer" ||
        e.kind === "agni_mage"
      ) {
        const idealMin = e.kind === "flyer" ? 10 : 13;
        const idealMax = e.kind === "flyer" ? 20 : 23;
        const strafe = tmpV2
          .set(-toPlayer.z, 0, toPlayer.x)
          .multiplyScalar(Math.sin(s.stageElapsed * 1.4 + e.seed) * 0.6);

        if (dist > idealMax) {
          e.velocity.copy(toPlayer).add(strafe).normalize().multiplyScalar(e.speed);
        } else if (dist < idealMin) {
          e.velocity
            .copy(toPlayer)
            .negate()
            .add(strafe)
            .normalize()
            .multiplyScalar(e.speed);
        } else {
          e.velocity.copy(strafe).normalize().multiplyScalar(e.speed * 0.65);
        }
        e.position.addScaledVector(e.velocity, dt);

        if (e.attackTimer <= 0 && dist < 40) {
          e.attackTimer = e.attackCooldown;
          const origin = new THREE.Vector3(
            e.position.x,
            e.position.y + e.hoverY + 1.4,
            e.position.z
          );
          const aim = rama.position
            .clone()
            .setY(rama.position.y + 1.15)
            .sub(origin)
            .normalize();
          vfxRef.current.spawnProjectile({
            fromPlayer: false,
            astra: e.kind === "agni_mage" ? "fireball" : "enemy_bolt",
            origin,
            direction: aim,
            speed: e.kind === "flyer" ? 21 : e.kind === "agni_mage" ? 17 : 19,
            damage: e.kind === "agni_mage" ? 17 : 14,
            aoeRadius: e.kind === "agni_mage" ? 2.2 : 0,
            color:
              e.kind === "agni_mage"
                ? "#f97316"
                : e.kind === "flyer"
                ? "#fbbf24"
                : "#c084fc",
          });
        }
      } else if (e.kind === "stalker") {
        const strafe = tmpV2
          .set(-toPlayer.z, 0, toPlayer.x)
          .multiplyScalar(Math.sin(s.stageElapsed * 2.4 + e.seed) * 0.55);
        if (dist > 5.0) {
          e.velocity.copy(toPlayer).add(strafe).normalize().multiplyScalar(e.speed);
          e.position.addScaledVector(e.velocity, dt);
        } else if (e.attackTimer <= 0) {
          e.telegraphType = "pounce";
          e.telegraphDuration = 0.42;
          e.telegraphTimer = 0.42;
          e.telegraphRadius = 1.9;
          e.telegraphPos.copy(rama.position);
        } else {
          e.velocity.copy(strafe).normalize().multiplyScalar(e.speed * 0.6);
          e.position.addScaledVector(e.velocity, dt);
        }
      } else if (
        e.kind === "marauder" ||
        e.kind === "yaksha_shield" ||
        e.kind === "brute"
      ) {
        const reach = e.kind === "brute" ? 3.2 : 2.25;
        if (dist > reach) {
          e.velocity.copy(toPlayer).multiplyScalar(e.speed);
          e.position.addScaledVector(e.velocity, dt);
        } else {
          e.velocity.set(0, 0, 0);
          if (e.attackTimer <= 0) {
            e.telegraphType = e.kind === "brute" ? "slam" : "slash";
            e.telegraphDuration = e.kind === "brute" ? 0.85 : 0.52;
            e.telegraphTimer = e.telegraphDuration;
            e.telegraphRadius = e.kind === "brute" ? 4.0 : 2.4;
            e.telegraphPos.copy(e.position).addScaledVector(toPlayer, 1.4);
          }
        }
      } else if (e.isBoss) {
        const meleeReach = e.kind === "kumbhakarna" ? 4.4 : 3.4;
        if (dist > meleeReach) {
          e.velocity.copy(toPlayer).multiplyScalar(e.speed);
          e.position.addScaledVector(e.velocity, dt);
        } else {
          e.velocity.set(0, 0, 0);
        }

        if (e.attackTimer <= 0) {
          if (dist <= meleeReach + 1.4) {
            e.telegraphType = "slam";
            e.telegraphDuration = e.kind === "kumbhakarna" ? 0.9 : 0.68;
            e.telegraphTimer = e.telegraphDuration;
            e.telegraphRadius = e.kind === "kumbhakarna" ? 5.4 : 4.2;
            e.telegraphPos.copy(e.position).addScaledVector(toPlayer, 1.8);
          } else {
            e.attackTimer = e.attackCooldown;
            const origin = new THREE.Vector3(
              e.position.x,
              e.position.y + 2.1,
              e.position.z
            );
            const boltCount = e.kind === "ravana" && e.phase === 2 ? 5 : 3;
            for (let b = 0; b < boltCount; b++) {
              const spread = (b - (boltCount - 1) / 2) * 0.22;
              const baseAngle = Math.atan2(toPlayer.x, toPlayer.z) + spread;
              const dir = new THREE.Vector3(
                Math.sin(baseAngle),
                -0.05,
                Math.cos(baseAngle)
              ).normalize();
              vfxRef.current.spawnProjectile({
                fromPlayer: false,
                astra: e.kind === "ravana" ? "boss_meteor" : "enemy_bolt",
                origin,
                direction: dir,
                speed: e.kind === "ravana" ? 24 : 20,
                damage: e.kind === "ravana" ? 20 : 16,
                aoeRadius: 0,
                color: e.kind === "maricha" ? "#fbbf24" : "#ef4444",
              });
            }

            if (
              (e.kind === "maricha" || e.kind === "ravana") &&
              Math.random() < 0.45
            ) {
              vfxRef.current.spawnShockwave(e.position, "#f59e0b", 3, 0.35);
              const randA = Math.random() * Math.PI * 2;
              const nx = rama.position.x + Math.cos(randA) * 12;
              const nz = rama.position.z + Math.sin(randA) * 12;
              e.position.set(nx, getTerrainHeight(nx, nz, stage), nz);
              vfxRef.current.spawnShockwave(e.position, "#ef4444", 3.5, 0.4);
            }
          }
        }
      }

      const ed = Math.hypot(e.position.x, e.position.z);
      if (ed > stage.arenaRadius - 2) {
        e.position.x *= (stage.arenaRadius - 2) / ed;
        e.position.z *= (stage.arenaRadius - 2) / ed;
      }
      e.position.y = getTerrainHeight(e.position.x, e.position.z, stage);
      if (e.telegraphTimer > 0) {
        e.telegraphPos.y = getTerrainHeight(
          e.telegraphPos.x,
          e.telegraphPos.z,
          stage
        );
      }
    }

    if (anyDied) {
      const alive = enemiesRef.current.filter((e) => e.hp > 0);
      enemiesRef.current = alive;
      setEnemyIds(alive.map((e) => e.id));
    }

    const currentTask = stage.tasks[s.taskIndex];
    if (currentTask && !s.ended) {
      if (currentTask.kind === "reach_zone" && currentTask.zonePos) {
        const dz = Math.hypot(
          rama.position.x - currentTask.zonePos[0],
          rama.position.z - currentTask.zonePos[1]
        );
        if (dz <= (currentTask.zoneRadius ?? 5.5)) {
          s.taskProgress = 1;
          completeCurrentTask();
        }
      } else if (currentTask.kind === "kill_demons") {
        if (s.taskProgress >= currentTask.targetCount) {
          completeCurrentTask();
        } else if (
          enemiesRef.current.filter((e) => e.kind !== "totem").length === 0
        ) {
          const remaining = currentTask.targetCount - s.taskProgress;
          const extra = Math.min(remaining, 3);
          const extraTask: StageTask = {
            ...currentTask,
            spawns: [{ kind: "stalker", count: extra, spreadRadius: 16 }],
          };
          spawnForTask(extraTask);
        }
      } else if (currentTask.kind === "destroy_totems") {
        if (
          s.taskProgress >= currentTask.targetCount ||
          enemiesRef.current.filter((e) => e.kind === "totem").length === 0
        ) {
          s.taskProgress = currentTask.targetCount;
          completeCurrentTask();
        }
      } else if (currentTask.kind === "defeat_boss") {
        if (
          s.taskProgress >= currentTask.targetCount ||
          enemiesRef.current.filter((e) => e.isBoss).length === 0
        ) {
          s.taskProgress = currentTask.targetCount;
          completeCurrentTask();
        }
      }
    }

    s.hudSyncAccum += dt;
    if (s.hudSyncAccum >= 0.055) {
      s.hudSyncAccum = 0;
      onHudUpdate(buildHudSnapshot());
    }
  });

  function triggerProjectileAoe(
    p: ReturnType<typeof createVfxController>["projectiles"][number],
    directHitId?: number
  ) {
    const astraKey = p.astra as AstraType;
    const cfg = ASTRA_CONFIG[astraKey];
    const col = cfg ? cfg.color : "#" + p.color.getHexString();
    const glow = cfg ? cfg.glow : col;
    vfxRef.current.spawnShockwave(p.position, col, p.aoeRadius, 0.52);
    vfxRef.current.spawnBurst(p.position, glow, 28, 9.5, 0.24, 5, 0.62);
    soundEngine.playExplosion(p.astra === "brahmastra" ? 1.2 : 0.75);
    simRef.current.shake = Math.max(
      simRef.current.shake,
      p.astra === "brahmastra" ? 0.35 : 0.16
    );
    if (p.astra === "brahmastra") {
      simRef.current.hitStop = 0.045;
    }

    if (!p.fromPlayer) {
      if (ramaStateRef.current.position.distanceTo(p.position) <= p.aoeRadius) {
        damagePlayer(p.damage * 0.75, p.position);
      }
      return;
    }

    for (const e of enemiesRef.current) {
      if (e.hp <= 0 || e.id === directHitId) continue;
      if (e.position.distanceTo(p.position) <= p.aoeRadius + e.radius) {
        applyDamageToEnemy(
          e,
          p.damage * 0.85,
          false,
          (p.astra as AstraType) || "kodanda"
        );
        if (p.astra === "agneyastra") e.burnTimer = 3.4;
        if (p.astra === "vayuastra" && e.kind !== "totem") e.stunTimer = 1.4;
      }
    }
  }

  function damagePlayer(amount: number, attackerPos: THREE.Vector3) {
    const s = simRef.current;
    const rama = ramaStateRef.current;
    if (rama.invulnTimer > 0 || s.ended) return;

    if (s.parryTimer > 0) {
      soundEngine.playParry();
      const perfect = s.parryTimer > 0.35;
      s.brahmaCharge = Math.min(100, s.brahmaCharge + (perfect ? 25 : 12));
      if (perfect) {
        s.hp = Math.min(s.maxHp, s.hp + 10);
      }
      vfxRef.current.spawnShockwave(
        rama.position.clone().setY(rama.position.y + 1.0),
        "#fde047",
        4.2,
        0.38
      );
      emitPopup(rama.position.clone().setY(rama.position.y + 2.2), 0, true, {
        isParry: true,
        label: perfect ? "PERFECT PARRY!" : "BLOCKED",
      });
      enemiesRef.current.forEach((e) => {
        if (e.kind !== "totem" && e.position.distanceTo(rama.position) < 4.5) {
          e.stunTimer = 1.1;
        }
      });
      return;
    }

    s.hp = Math.max(0, s.hp - amount);
    s.combo = 0;
    s.damageFlash = 1;
    s.shake = Math.max(s.shake, 0.28);
    rama.invulnTimer = 0.65;
    soundEngine.playPlayerHurt();

    const kb = rama.position.clone().sub(attackerPos).setY(0).normalize();
    rama.position.addScaledVector(kb, 0.9);

    if (s.hp <= 0) {
      s.ended = true;
      onDefeat(buildHudSnapshot());
    }
  }

  function buildHudSnapshot(): HudSnapshot {
    const s = simRef.current;
    const boss = enemiesRef.current.find((e) => e.isBoss);
    const curTask = stage.tasks[s.taskIndex];
    const tasks: TaskHudItem[] = stage.tasks.map((t, idx) => ({
      id: t.id,
      title: t.title,
      progress:
        idx < s.taskIndex
          ? t.targetCount
          : idx === s.taskIndex
          ? s.taskProgress
          : 0,
      target: t.targetCount,
      done: s.completedTasks.includes(t.id) || idx < s.taskIndex,
      active: idx === s.taskIndex && !s.ended,
    }));

    let beaconDistance: number | null = null;
    if (curTask?.kind === "reach_zone" && curTask.zonePos) {
      beaconDistance = Math.round(
        Math.hypot(
          ramaStateRef.current.position.x - curTask.zonePos[0],
          ramaStateRef.current.position.z - curTask.zonePos[1]
        )
      );
    }

    return {
      hp: Math.ceil(s.hp),
      maxHp: s.maxHp,
      stamina: Math.round(s.stamina),
      maxStamina: s.maxStamina,
      brahmaCharge: Math.round(s.brahmaCharge),
      lakshmanCooldown: Number(s.lakshmanCooldown.toFixed(1)),
      lakshmanMaxCooldown: s.lakshmanMaxCooldown,
      activeAstra: s.activeAstra,
      astraCooldowns: { ...s.astraCooldowns },
      drawCharge: s.drawCharge,
      isAiming: s.isDrawing || s.isFocusZoom,
      isParrying: s.parryTimer > 0,
      isAirborne: !s.grounded,
      pointerLocked: pointerLockedRef.current,
      score: s.score,
      combo: s.combo,
      maxCombo: s.maxCombo,
      shotsFired: s.shotsFired,
      shotsHit: s.shotsHit,
      headshots: s.headshots,
      demonsSlain: s.demonsSlain,
      taskIndex: s.taskIndex,
      totalTasks: stage.tasks.length,
      currentTaskTitle: curTask ? curTask.title : "",
      currentTaskDesc: curTask ? curTask.description : "",
      currentTaskProgress: Math.min(curTask?.targetCount ?? 1, s.taskProgress),
      currentTaskTarget: curTask?.targetCount ?? 1,
      tasks,
      beaconDistance,
      enemiesRemaining: enemiesRef.current.length,
      bossName: boss ? boss.name : null,
      bossSanskrit: boss?.sanskrit ?? null,
      bossHp: boss ? Math.ceil(boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      bossPhase: boss ? boss.phase : 1,
      hitMarker: s.hitMarker,
      bannerText: s.bannerText,
      taskCompleteBanner: s.taskCompleteBanner,
      damageFlash: s.damageFlash,
      stageElapsed: s.stageElapsed,
    };
  }

  return (
    <>
      <EnvironmentWorld stage={stage} beaconPos={beaconPos} />
      <RamaAvatar stateRef={ramaStateRef} />
      <EnemyRenderer enemyIds={enemyIds} enemiesRef={enemiesRef} />
      <VfxPoolRenderer vfxRef={vfxRef} />
    </>
  );
};

export const GameCanvas: React.FC<GameSceneProps> = (props) => {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [-18, 4.5, 29], fov: 55, near: 0.2, far: 260 }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      className="w-full h-full block"
    >
      <GameScene {...props} />
    </Canvas>
  );
};
