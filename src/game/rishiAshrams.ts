import * as THREE from "three";
import { AstraType, StageConfig } from "./types";
import { getRiverSignedDist, getTerrainHeight } from "./terrain";

export interface RishiAshram {
  stageId: StageConfig["id"];
  rishiName: string;import * as THREE from "three";
import { AstraType, StageConfig } from "./types";
import { getRiverSignedDist, getTerrainHeight } from "./terrain";

export interface RishiAshram {
  stageId: StageConfig["id"];
  rishiName: string;
  astra: AstraType;
  position: THREE.Vector3;
  group: THREE.Group;
  rishiRig: THREE.Group;
  headGroup: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  beardUpper: THREE.Mesh;
  beardLower: THREE.Mesh;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  pillarMesh: THREE.Mesh;
  diyaFlame: THREE.Mesh;
  diyaLight: THREE.PointLight;
  blessed: boolean;
  blessingGlowTimer: number;
}

const STAGE_RISHI_CONFIG: Record<
  StageConfig["id"],
  { rishiName: string; astra: AstraType; color: number; glow: number; angle: number }
> = {
  dandaka: {
    rishiName: "Rishi Vishwamitra",
    astra: "agneyastra",
    color: 0xf97316,
    glow: 0xfde047,
    angle: -0.75,
  },
  kishkindha: {
    rishiName: "Rishi Agastya",
    astra: "vayuastra",
    color: 0x22d3ee,
    glow: 0xa5f3fc,
    angle: 0.65,
  },
  lanka: {
    rishiName: "Maharishi Vasishtha",
    astra: "brahmastra",
    color: 0xc084fc,
    glow: 0xfef08a,
    angle: -0.45,
  },
};

export function createRishiAshram(
  scene: THREE.Scene,
  stage: StageConfig
): RishiAshram | null {
  const cfg = STAGE_RISHI_CONFIG[stage.id];
  if (!cfg) return null;

  const dist = Math.max(20, stage.arenaRadius * 0.42);
  let x = Math.cos(cfg.angle) * dist;
  let z = Math.sin(cfg.angle) * dist;

  if (getRiverSignedDist(x, z, stage) < stage.riverWidth * 0.5 + 3.5) {
    x += x >= 0 ? 7.5 : -7.5;
  }

  const y = getTerrainHeight(x, z, stage);
  const position = new THREE.Vector3(x, y, z);

  const group = new THREE.Group();
  group.position.copy(position);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x6b645c,
    roughness: 0.9,
  });
  const saffronMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.68,
  });
  const shawlMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.72,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc9966b,
    roughness: 0.72,
  });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.14,
    roughness: 0.85,
  });
  const eyeMat = new THREE.MeshBasicMaterial({
    color: cfg.glow,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.82,
    roughness: 0.28,
  });

  const altar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.55, 0.42, 16),
    stoneMat
  );
  altar.position.y = 0.21;
  altar.receiveShadow = true;
  group.add(altar);

  const rishiRig = new THREE.Group();
  rishiRig.position.set(0, 0.42, -0.2);
  group.add(rishiRig);

  const asana = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.12, 0.34, 14),
    saffronMat
  );
  asana.position.y = 0.17;
  asana.castShadow = true;
  rishiRig.add(asana);

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.56, 0.96, 12),
    saffronMat
  );
  torso.position.y = 0.76;
  torso.castShadow = true;
  rishiRig.add(torso);

  const shawl = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.1, 8, 18),
    shawlMat
  );
  shawl.rotation.x = Math.PI / 2 + 0.2;
  shawl.position.y = 1.16;
  rishiRig.add(shawl);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.1, 0.56, 6, 8),
      skinMat
    );
    arm.position.set(side * 0.48, 0.74, 0.22);
    arm.rotation.z = side * 0.75;
    arm.rotation.x = 0.55;
    rishiRig.add(arm);
  }

  // Head group with eyes, jata bun, and flowing white beard
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.5, 0.04);
  rishiRig.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
  leftEye.position.set(-0.095, 0.04, 0.24);
  headGroup.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
  rightEye.position.set(0.095, 0.04, 0.24);
  headGroup.add(rightEye);

  const jataBun = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 10),
    beardMat
  );
  jataBun.position.set(0, 0.32, -0.1);
  headGroup.add(jataBun);

  const mustache = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.08, 0.14),
    beardMat
  );
  mustache.position.set(0, -0.1, 0.21);
  headGroup.add(mustache);

  const beardUpper = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.52, 10),
    beardMat
  );
  beardUpper.rotation.x = Math.PI - 0.12;
  beardUpper.position.set(0, -0.26, 0.2);
  beardUpper.castShadow = true;
  headGroup.add(beardUpper);

  const beardLower = new THREE.Mesh(
    new THREE.ConeGeometry(0.21, 0.62, 10),
    beardMat
  );
  beardLower.rotation.x = Math.PI - 0.06;
  beardLower.position.set(0, -0.56, 0.24);
  beardLower.castShadow = true;
  headGroup.add(beardLower);

  // Brass Diya
  const diyaGroup = new THREE.Group();
  diyaGroup.position.set(0.95, 0.42, 1.15);
  group.add(diyaGroup);

  const diyaBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.18, 0.18, 14),
    brassMat
  );
  diyaBowl.position.y = 0.09;
  diyaBowl.castShadow = true;
  diyaGroup.add(diyaBowl);

  const diyaFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.32, 8),
    new THREE.MeshBasicMaterial({ color: cfg.glow })
  );
  diyaFlame.position.y = 0.31;
  diyaGroup.add(diyaFlame);

  const diyaLight = new THREE.PointLight(cfg.color, 2.4, 11);
  diyaLight.position.set(0, 0.65, 0);
  diyaGroup.add(diyaLight);

  // Sacred ground rings
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.85, 3.15, 36),
    new THREE.MeshBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.07;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.25, 2.42, 32),
    new THREE.MeshBasicMaterial({
      color: cfg.glow,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.11;
  group.add(innerRing);

  const pillarMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.35, 12, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  pillarMesh.position.y = 6.0;
  group.add(pillarMesh);

  scene.add(group);

  return {
    stageId: stage.id,
    rishiName: cfg.rishiName,
    astra: cfg.astra,
    position,
    group,
    rishiRig,
    headGroup,
    leftEye,
    rightEye,
    beardUpper,
    beardLower,
    outerRing,
    innerRing,
    pillarMesh,
    diyaFlame,
    diyaLight,
    blessed: false,
    blessingGlowTimer: 0,
  };
}

export function updateRishiAshram(
  ashram: RishiAshram | null,
  elapsed: number,
  playerPos: THREE.Vector3,
  onBlessing: (ashram: RishiAshram) => void,
  dt = 0.016,
  triggerRadius = 4.4
): void {
  if (!ashram) return;

  // Halki-fulki tapasya movement + head nod + beard sway + eye blink
  ashram.rishiRig.position.y = 0.42 + Math.sin(elapsed * 1.8) * 0.07;
  ashram.rishiRig.rotation.y = Math.sin(elapsed * 0.7) * 0.08;
  ashram.headGroup.rotation.x = Math.sin(elapsed * 1.2) * 0.05;
  ashram.headGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.08;

  const beardSway = Math.sin(elapsed * 2.3) * 0.05;
  ashram.beardUpper.rotation.z = beardSway;
  ashram.beardLower.rotation.z = -beardSway * 1.25;

  const blinkCycle = elapsed % 3.8;
  const eyeScaleY = blinkCycle > 3.64 ? 0.12 : 1.0;
  ashram.leftEye.scale.y = eyeScaleY;
  ashram.rightEye.scale.y = eyeScaleY;

  ashram.outerRing.rotation.z = elapsed * 0.55;
  ashram.innerRing.rotation.z = -elapsed * 0.9;

  const flicker = 1 + Math.sin(elapsed * 13) * 0.12 + Math.cos(elapsed * 21) * 0.07;
  ashram.diyaFlame.scale.set(flicker, 0.9 + flicker * 0.25, flicker);
  ashram.diyaLight.intensity = (ashram.blessed ? 1.5 : 2.6) * flicker;

  if (ashram.blessingGlowTimer > 0) {
    ashram.blessingGlowTimer = Math.max(0, ashram.blessingGlowTimer - dt);
    const p = ashram.blessingGlowTimer / 2.2;
    ashram.pillarMesh.scale.set(1 + (1 - p) * 2.6, 1.35, 1 + (1 - p) * 2.6);
    const mat = ashram.pillarMesh.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.14 + p * 0.52;
  } else {
    ashram.pillarMesh.scale.set(1, 1, 1);
    const mat = ashram.pillarMesh.material as THREE.MeshBasicMaterial;
    mat.opacity = ashram.blessed ? 0.06 : 0.15;
  }

  if (ashram.blessed) return;

  const dist = Math.hypot(
    playerPos.x - ashram.position.x,
    playerPos.z - ashram.position.z
  );
  if (dist <= triggerRadius) {
    ashram.blessed = true;
    ashram.blessingGlowTimer = 2.2;
    onBlessing(ashram);
  }
}

export function disposeRishiAshram(
  scene: THREE.Scene,
  ashram: RishiAshram | null
): void {
  if (!ashram) return;
  scene.remove(ashram.group);
  ashram.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}
  astra: AstraType;
  position: THREE.Vector3;
  group: THREE.Group;
  rishiRig: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  pillarMesh: THREE.Mesh;
  diyaFlame: THREE.Mesh;
  diyaLight: THREE.PointLight;
  blessed: boolean;
  blessingGlowTimer: number;
}

const STAGE_RISHI_CONFIG: Partial<
  Record<
    StageConfig["id"],
    { rishiName: string; astra: AstraType; color: number; glow: number; angle: number }
  >
> = {
  dandaka: {
    rishiName: "Rishi Vishwamitra",
    astra: "agneyastra",
    color: 0xf97316,
    glow: 0xfde047,
    angle: -0.75,
  },
  kishkindha: {
    rishiName: "Rishi Agastya",
    astra: "vayuastra",
    color: 0x22d3ee,
    glow: 0xa5f3fc,
    angle: 0.65,
  },
};

export function createRishiAshram(
  scene: THREE.Scene,
  stage: StageConfig
): RishiAshram | null {
  // Keep Lanka clean/untouched for the future Golden Palace refactor
  if (stage.id === "lanka") return null;

  const cfg = STAGE_RISHI_CONFIG[stage.id];
  if (!cfg) return null;

  const dist = Math.max(20, stage.arenaRadius * 0.42);
  let x = Math.cos(cfg.angle) * dist;
  let z = Math.sin(cfg.angle) * dist;

  if (getRiverSignedDist(x, z, stage) < stage.riverWidth * 0.5 + 3.5) {
    x += x >= 0 ? 7.5 : -7.5;
  }

  const y = getTerrainHeight(x, z, stage);
  const position = new THREE.Vector3(x, y, z);

  const group = new THREE.Group();
  group.position.copy(position);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x6b645c,
    roughness: 0.9,
  });
  const saffronMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.68,
  });
  const shawlMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.72,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc9966b,
    roughness: 0.72,
  });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.14,
    roughness: 0.85,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.82,
    roughness: 0.28,
  });

  // Stone meditation platform
  const altar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.55, 0.42, 16),
    stoneMat
  );
  altar.position.y = 0.21;
  altar.receiveShadow = true;
  group.add(altar);

  // Tapasya Rishi Rig (seated cross-legged posture + white beard + dhyana arms)
  const rishiRig = new THREE.Group();
  rishiRig.position.set(0, 0.42, -0.2);
  group.add(rishiRig);

  // Seated legs / asana base
  const asana = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.12, 0.34, 14),
    saffronMat
  );
  asana.position.y = 0.17;
  asana.castShadow = true;
  rishiRig.add(asana);

  // Draped torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.56, 0.96, 12),
    saffronMat
  );
  torso.position.y = 0.76;
  torso.castShadow = true;
  rishiRig.add(torso);

  // Uttariya / shoulder shawl
  const shawl = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.1, 8, 18),
    shawlMat
  );
  shawl.rotation.x = Math.PI / 2 + 0.2;
  shawl.position.y = 1.16;
  rishiRig.add(shawl);

  // Arms resting in meditation mudra
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.1, 0.56, 6, 8),
      skinMat
    );
    arm.position.set(side * 0.48, 0.74, 0.22);
    arm.rotation.z = side * 0.75;
    arm.rotation.x = 0.55;
    rishiRig.add(arm);
  }

  // Head + Jata bun
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), skinMat);
  head.position.set(0, 1.5, 0.04);
  head.castShadow = true;
  rishiRig.add(head);

  const jataBun = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 10),
    beardMat
  );
  jataBun.position.set(0, 1.82, -0.06);
  rishiRig.add(jataBun);

  // Badi flowing white beard (layered tapered cones + mustache)
  const mustache = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.08, 0.14),
    beardMat
  );
  mustache.position.set(0, 1.4, 0.25);
  rishiRig.add(mustache);

  const beardUpper = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.52, 10),
    beardMat
  );
  beardUpper.rotation.x = Math.PI - 0.12;
  beardUpper.position.set(0, 1.24, 0.24);
  beardUpper.castShadow = true;
  rishiRig.add(beardUpper);

  const beardLower = new THREE.Mesh(
    new THREE.ConeGeometry(0.21, 0.62, 10),
    beardMat
  );
  beardLower.rotation.x = Math.PI - 0.06;
  beardLower.position.set(0, 0.94, 0.28);
  beardLower.castShadow = true;
  rishiRig.add(beardLower);

  // Brass Diya (oil lamp + wick + flame + warm light) in front of Rishi
  const diyaGroup = new THREE.Group();
  diyaGroup.position.set(0.95, 0.42, 1.15);
  group.add(diyaGroup);

  const diyaBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.18, 0.18, 14),
    brassMat
  );
  diyaBowl.position.y = 0.09;
  diyaBowl.castShadow = true;
  diyaGroup.add(diyaBowl);

  const diyaFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.32, 8),
    new THREE.MeshBasicMaterial({ color: cfg.glow })
  );
  diyaFlame.position.y = 0.31;
  diyaGroup.add(diyaFlame);

  const diyaLight = new THREE.PointLight(cfg.color, 2.4, 11);
  diyaLight.position.set(0, 0.65, 0);
  diyaGroup.add(diyaLight);

  // Sacred ground rings (replaces harsh diamond)
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.85, 3.15, 36),
    new THREE.MeshBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.07;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.25, 2.42, 32),
    new THREE.MeshBasicMaterial({
      color: cfg.glow,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.11;
  group.add(innerRing);

  // Soft vertical blessing pillar (used for subtle beacon & switch VFX)
  const pillarMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.35, 12, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  pillarMesh.position.y = 6.0;
  group.add(pillarMesh);

  scene.add(group);

  return {
    stageId: stage.id,
    rishiName: cfg.rishiName,
    astra: cfg.astra,
    position,
    group,
    rishiRig,
    outerRing,
    innerRing,
    pillarMesh,
    diyaFlame,
    diyaLight,
    blessed: false,
    blessingGlowTimer: 0,
  };
}

export function updateRishiAshram(
  ashram: RishiAshram | null,
  elapsed: number,
  playerPos: THREE.Vector3,
  onBlessing: (ashram: RishiAshram) => void,
  dt = 0.016,
  triggerRadius = 4.4
): void {
  if (!ashram) return;

  // Gentle tapasya breathing + subtle levitation
  ashram.rishiRig.position.y = 0.42 + Math.sin(elapsed * 1.8) * 0.07;
  ashram.rishiRig.rotation.y = Math.sin(elapsed * 0.7) * 0.08;

  // Rotating sacred rings
  ashram.outerRing.rotation.z = elapsed * 0.55;
  ashram.innerRing.rotation.z = -elapsed * 0.9;

  // Diya flicker
  const flicker = 1 + Math.sin(elapsed * 13) * 0.12 + Math.cos(elapsed * 21) * 0.07;
  ashram.diyaFlame.scale.set(flicker, 0.9 + flicker * 0.25, flicker);
  ashram.diyaLight.intensity = (ashram.blessed ? 1.5 : 2.6) * flicker;

  // Post-blessing VFX pulse decay
  if (ashram.blessingGlowTimer > 0) {
    ashram.blessingGlowTimer = Math.max(0, ashram.blessingGlowTimer - dt);
    const p = ashram.blessingGlowTimer / 2.2;
    ashram.pillarMesh.scale.set(1 + (1 - p) * 2.6, 1.35, 1 + (1 - p) * 2.6);
    const mat = ashram.pillarMesh.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.14 + p * 0.52;
  } else {
    ashram.pillarMesh.scale.set(1, 1, 1);
    const mat = ashram.pillarMesh.material as THREE.MeshBasicMaterial;
    mat.opacity = ashram.blessed ? 0.06 : 0.15;
  }

  if (ashram.blessed) return;

  const dist = Math.hypot(
    playerPos.x - ashram.position.x,
    playerPos.z - ashram.position.z
  );
  if (dist <= triggerRadius) {
    ashram.blessed = true;
    ashram.blessingGlowTimer = 2.2;
    onBlessing(ashram);
  }
}

export function disposeRishiAshram(
  scene: THREE.Scene,
  ashram: RishiAshram | null
): void {
  if (!ashram) return;
  scene.remove(ashram.group);
  ashram.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}
