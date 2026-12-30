export type AstraType = "kodanda" | "agneyastra" | "vayuastra" | "brahmastra";

export type StageId = "dandaka" | "kishkindha" | "lanka";

export type GamePhase =
  | "menu"
  | "chapter_intro"
  | "playing"
  | "chapter_mid"
  | "paused"
  | "stage_clear"
  | "victory"
  | "defeat";

export type EnemyKind =
  | "marauder"
  | "archer"
  | "flyer"
  | "stalker"
  | "brute"
  | "agni_mage"
  | "yaksha_shield"
  | "totem"
  | "maricha"
  | "kumbhakarna"
  | "ravana";

export interface AstraMeta {
  id: AstraType;
  key: string;
  name: string;
  sanskrit: string;
  subtitle: string;
  color: string;
  glow: string;
  cooldown: number; // seconds (0 for basic)
  baseDamage: number;
  speed: number;
  aoeRadius: number;
  costBrahma?: number;
  rishiHint?: string;
}

export const ASTRA_CONFIG: Record<AstraType, AstraMeta> = {
  kodanda: {
    id: "kodanda",
    key: "1",
    name: "Kodanda Ban",
    sanskrit: "कोदण्ड बाण",
    subtitle: "Swift Sacred Arrow — Precision & Headshots",
    color: "#fbbf24",
    glow: "#fef08a",
    cooldown: 0,
    baseDamage: 30,
    speed: 66,
    aoeRadius: 0,
  },
  agneyastra: {
    id: "agneyastra",
    key: "2",
    name: "Agneyastra",
    sanskrit: "आग्नेयास्त्र",
    subtitle: "Solar Flame Burst — Heavy AoE & Burn",
    color: "#f97316",
    glow: "#fde047",
    cooldown: 3.5,
    baseDamage: 72,
    speed: 52,
    aoeRadius: 5.4,
    rishiHint: "Blessing: Rishi Vishwamitra (Dandaka)",
  },
  vayuastra: {
    id: "vayuastra",
    key: "3",
    name: "Vayuastra",
    sanskrit: "वायव्यास्त्र",
    subtitle: "Storm Gale — Pierce, Knockback & Stun",
    color: "#22d3ee",
    glow: "#a5f3fc",
    cooldown: 4.0,
    baseDamage: 46,
    speed: 74,
    aoeRadius: 4.6,
    rishiHint: "Blessing: Rishi Agastya (Kishkindha)",
  },
  brahmastra: {
    id: "brahmastra",
    key: "4",
    name: "Brahmastra",
    sanskrit: "ब्रह्मास्त्र",
    subtitle: "Celestial Sovereign — Full Meter",
    color: "#c084fc",
    glow: "#fef08a",
    cooldown: 0,
    baseDamage: 230,
    speed: 84,
    aoeRadius: 10.0,
    costBrahma: 100,
  },
};

export type TaskKind =
  | "reach_zone"
  | "kill_demons"
  | "destroy_totems"
  | "defeat_boss";

export interface StageTask {
  id: string;
  kind: TaskKind;
  title: string;
  description: string;
  targetCount: number;
  zonePos?: [number, number];
  zoneRadius?: number;
  spawns?: Array<{ kind: EnemyKind; count: number; spreadRadius?: number }>;
  triggerMidStoryBefore?: boolean;
}

export interface ChapterStory {
  heading: string;
  sanskrit: string;
  body: string;
  highlight: string;
}

export interface JumpPlatform {
  x: number;
  z: number;
  radius: number;
  height: number;
  kind: "boulder" | "pillar" | "stepping_stone" | "bridge";
  rotY?: number;
  sizeX?: number;
  sizeZ?: number;
}

export interface StageConfig {
  id: StageId;
  index: number;
  title: string;
  sanskrit: string;
  subtitle: string;
  description: string;
  arenaRadius: number;
  riverName: string;
  waterType: "river" | "rapids" | "lava";
  riverWidth: number;
  riverCurveAmp: number;
  riverCurveFreq: number;
  mountainHeight: number;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  groundColor: string;
  groundHillColor: string;
  accentColor: string;
  playerStart: [number, number];
  platforms: JumpPlatform[];
  chapterIntro: ChapterStory;
  midChapterStory: ChapterStory;
  tasks: StageTask[];
}

export type PlayerActionAnim =
  | "idle"
  | "run"
  | "jump"
  | "draw"
  | "release"
  | "dash"
  | "melee"
  | "parry"
  | "hit"
  | "victory";

export interface DamagePopup {
  id: number;
  x: number;
  y: number;
  amount: number;
  isCrit: boolean;
  isHeal?: boolean;
  isParry?: boolean;
  label?: string;
}

export interface TaskHudItem {
  id: string;
  title: string;
  progress: number;
  target: number;
  done: boolean;
  active: boolean;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  brahmaCharge: number;
  lakshmanCooldown: number;
  lakshmanMaxCooldown: number;
  activeAstra: AstraType;
  astraCooldowns: Record<AstraType, number>;
  drawCharge: number;
  isAiming: boolean;
  isParrying: boolean;
  isAirborne: boolean;
  pointerLocked: boolean;
  score: number;
  combo: number;
  maxCombo: number;
  shotsFired: number;
  shotsHit: number;
  headshots: number;
  demonsSlain: number;
  taskIndex: number;
  totalTasks: number;
  currentTaskTitle: string;
  currentTaskDesc: string;
  currentTaskProgress: number;
  currentTaskTarget: number;
  tasks: TaskHudItem[];
  beaconDistance: number | null;
  enemiesRemaining: number;
  bossName: string | null;
  bossSanskrit: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  hitMarker: "none" | "normal" | "crit" | "kill";
  bannerText: string | null;
  taskCompleteBanner: string | null;
  damageFlash: number;
  stageElapsed: number;
}
