import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { StageConfig } from "./types";
import { getRiverSignedDist, getTerrainHeight } from "./terrain";

export interface GoldenDeer {
  id: string;
  group: THREE.Group;
  rig: THREE.Group;
  frontLeftLeg: THREE.Group;
  frontRightLeg: THREE.Group;
  backLeftLeg: THREE.Group;
  backRightLeg: THREE.Group;
  headGroup: THREE.Group;
  position: THREE.Vector3;
  yaw: number;
  speed: number;
  turnTimer: number;
  phase: number;
}

export interface JatayuEnemyTarget {
  id: number;
  hp: number;
  isBoss?: boolean;
  position: THREE.Vector3;
  hoverY?: number;
  height?: number;
}

export interface JatayuStrikeEvent {
  enemyId: number;
  damage: number;
  position: THREE.Vector3;
}

export interface JatayuBird {
  group: THREE.Group;
  headGroup: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  leftTips: THREE.Group;
  rightTips: THREE.Group;
  tailFan: THREE.Mesh;
  strikeFlash: THREE.Mesh;
  center: THREE.Vector3;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
  attackCooldown: number;
  diveTimer: number;
  diveDuration: number;
  diveTargetPos: THREE.Vector3 | null;
  diveTargetId: number | null;
  diveDamageDealt: boolean;
}

function createFurTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#d99b26");
  grad.addColorStop(0.55, "#b87314");
  grad.addColorStop(1, "#f3d58d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 6 + Math.random() * 14;
    ctx.strokeStyle =
      Math.random() > 0.5
        ? "rgba(255, 236, 179, 0.22)"
        : "rgba(74, 38, 6, 0.22)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createFeatherTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const bg = ctx.createLinearGradient(0, 0, 512, 512);
  bg.addColorStop(0, "#3b1d0e");
  bg.addColorStop(0.5, "#6b3416");
  bg.addColorStop(1, "#9a4d19");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 18; row++) {
    const y = row * 28;
    const offset = (row % 2) * 18;
    for (let col = -1; col < 22; col++) {
      const x = col * 26 + offset;
      ctx.fillStyle =
        (row + col) % 3 === 0
          ? "rgba(251, 191, 36, 0.42)"
          : (row + col) % 2 === 0
          ? "rgba(180, 83, 9, 0.52)"
          : "rgba(38, 17, 9, 0.58)";
      ctx.beginPath();
      ctx.ellipse(x + 13, y + 14, 16, 11, 0.12, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(254, 240, 138, 0.18)";
      ctx.lineWidth = 1;
      for (let s = -4; s <= 4; s += 2) {
        ctx.beginPath();
        ctx.moveTo(x + 13, y + 6);
        ctx.lineTo(x + 13 + s * 2.2, y + 25);
        ctx.stroke();
      }
    }
  }

  ctx.strokeStyle = "rgba(253, 224, 71, 0.35)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const x = i * 32 + 10;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 18, 512);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function makeLeg(mat: THREE.Material, hoofMat: THREE.Material): THREE.Group {
  const leg = new THREE.Group();

  const upper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.075, 0.48, 10),
    mat
  );
  upper.position.y = -0.24;
  upper.castShadow = true;
  leg.add(upper);

  const lower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.045, 0.44, 10),
    mat
  );
  lower.position.y = -0.66;
  lower.castShadow = true;
  leg.add(lower);

  const hoof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.065, 0.1, 8),
    hoofMat
  );
  hoof.position.y = -0.9;
  leg.add(hoof);

  return leg;
}

function makeAntlerBranch(mat: THREE.Material, side: number): THREE.Group {
  const antler = new THREE.Group();
  const mainBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.05, 0.62, 7),
    mat
  );
  mainBeam.position.set(0, 0.3, 0);
  mainBeam.rotation.z = -side * 0.28;
  mainBeam.rotation.x = -0.18;
  antler.add(mainBeam);

  const tine1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.032, 0.26, 6),
    mat
  );
  tine1.position.set(side * 0.12, 0.34, 0.08);
  tine1.rotation.x = 0.65;
  antler.add(tine1);

  const tine2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.032, 0.22, 6),
    mat
  );
  tine2.position.set(side * 0.18, 0.52, 0.06);
  tine2.rotation.z = -side * 0.55;
  antler.add(tine2);

  return antler;
}

export function createGoldenDeer(
  scene: THREE.Scene,
  stage: StageConfig,
  count = 3
): GoldenDeer[] {
  const list: GoldenDeer[] = [];
  const furTex = createFurTexture();

  const coatMat = new THREE.MeshStandardMaterial({
    map: furTex,
    color: 0xffd166,
    emissive: 0x6b3e07,
    emissiveIntensity: 0.22,
    roughness: 0.58,
    metalness: 0.12,
  });
  const hoofMat = new THREE.MeshStandardMaterial({
    color: 0x241912,
    roughness: 0.8,
  });
  const antlerMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xd97706,
    emissiveIntensity: 0.18,
    roughness: 0.35,
    metalness: 0.45,
  });

  const loader = new GLTFLoader();

  for (let i = 0; i < count; i++) {
    const angle = (i / Math.max(1, count)) * Math.PI * 2 + 0.65;
    const dist = 12 + i * 7;
    let x = Math.cos(angle) * dist;
    let z = Math.sin(angle) * dist;
    if (getRiverSignedDist(x, z, stage) < stage.riverWidth * 0.5 + 3.2) {
      x += x >= 0 ? 7.5 : -7.5;
    }
    const y = getTerrainHeight(x, z, stage);

    const group = new THREE.Group();
    group.position.set(x, y, z);

    const rig = new THREE.Group();
    group.add(rig);

    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.32, 0.92, 10, 16),
      coatMat
    );
    torso.rotation.z = Math.PI / 2;
    torso.position.set(0, 1.04, 0);
    torso.scale.set(1, 1.05, 0.86);
    torso.castShadow = true;
    rig.add(torso);

    const chest = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 14, 12),
      coatMat
    );
    chest.position.set(0.56, 1.08, 0);
    chest.scale.set(1.05, 1.05, 0.85);
    chest.castShadow = true;
    rig.add(chest);

    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.34, 8),
      antlerMat
    );
    tail.position.set(-0.82, 1.14, 0);
    tail.rotation.z = 0.85;
    rig.add(tail);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.23, 0.62, 12),
      coatMat
    );
    neck.position.set(0.76, 1.44, 0);
    neck.rotation.z = -0.58;
    neck.castShadow = true;
    rig.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(1.02, 1.72, 0);
    rig.add(headGroup);

    const cranium = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 14, 12),
      coatMat
    );
    cranium.scale.set(1.15, 0.95, 0.88);
    cranium.castShadow = true;
    headGroup.add(cranium);

    const snout = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.34, 10),
      coatMat
    );
    snout.rotation.z = -Math.PI / 2;
    snout.position.set(0.26, -0.05, 0);
    headGroup.add(snout);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, 0.24, 6),
        coatMat
      );
      ear.position.set(-0.04, 0.14, side * 0.18);
      ear.rotation.x = side * 0.95;
      headGroup.add(ear);

      const antler = makeAntlerBranch(antlerMat, side);
      antler.position.set(-0.02, 0.15, side * 0.09);
      headGroup.add(antler);
    }

    const frontLeftLeg = makeLeg(coatMat, hoofMat);
    frontLeftLeg.position.set(0.56, 0.95, 0.21);
    rig.add(frontLeftLeg);

    const frontRightLeg = makeLeg(coatMat, hoofMat);
    frontRightLeg.position.set(0.56, 0.95, -0.21);
    rig.add(frontRightLeg);

    const backLeftLeg = makeLeg(coatMat, hoofMat);
    backLeftLeg.position.set(-0.56, 0.95, 0.21);
    rig.add(backLeftLeg);

    const backRightLeg = makeLeg(coatMat, hoofMat);
    backRightLeg.position.set(-0.56, 0.95, -0.21);
    rig.add(backRightLeg);

    loader.load(
      "/models/golden_deer.glb",
      (gltf) => {
        rig.clear();
        const model = gltf.scene;
        model.scale.setScalar(1.25);
        model.traverse((obj) => {
          if (obj instanceof THREE.Mesh) obj.castShadow = true;
        });
        rig.add(model);
      },
      undefined,
      () => {}
    );

    scene.add(group);
    list.push({
      id: `golden_deer_${i}`,
      group,
      rig,
      frontLeftLeg,
      frontRightLeg,
      backLeftLeg,
      backRightLeg,
      headGroup,
      position: new THREE.Vector3(x, y, z),
      yaw: angle,
      speed: 2.2 + i * 0.3,
      turnTimer: 2 + i * 1.4,
      phase: i * 1.8,
    });
  }

  return list;
}

export function updateGoldenDeer(
  deerList: GoldenDeer[],
  dt: number,
  elapsed: number,
  stage: StageConfig
): void {
  for (const d of deerList) {
    d.turnTimer -= dt;
    if (d.turnTimer <= 0) {
      d.yaw += (Math.random() - 0.5) * 1.4;
      d.turnTimer = 2.6 + Math.random() * 3.4;
    }

    const nextX = d.position.x + Math.cos(d.yaw) * d.speed * dt;
    const nextZ = d.position.z + Math.sin(d.yaw) * d.speed * dt;
    const dist = Math.hypot(nextX, nextZ);

    if (dist > stage.arenaRadius - 10) {
      d.yaw = Math.atan2(-d.position.x, -d.position.z);
    } else if (
      getRiverSignedDist(nextX, nextZ, stage) <
      stage.riverWidth * 0.5 + 2.4
    ) {
      d.yaw += Math.PI * 0.55;
    } else {
      d.position.x = nextX;
      d.position.z = nextZ;
    }

    d.position.y = getTerrainHeight(d.position.x, d.position.z, stage);
    d.group.position.copy(d.position);
    d.group.rotation.y = -d.yaw;

    const stride = Math.sin(elapsed * 7.5 + d.phase) * 0.45;
    d.frontLeftLeg.rotation.z = stride;
    d.backRightLeg.rotation.z = stride;
    d.frontRightLeg.rotation.z = -stride;
    d.backLeftLeg.rotation.z = -stride;

    d.headGroup.rotation.y = Math.sin(elapsed * 2.1 + d.phase) * 0.22;
    d.rig.position.y = Math.abs(Math.cos(elapsed * 7.5 + d.phase)) * 0.06;
  }
}

function makeWing(
  featherMat: THREE.Material,
  covertMat: THREE.Material,
  tipMat: THREE.Material,
  side: number
): { wing: THREE.Group; tips: THREE.Group } {
  const wing = new THREE.Group();

  const innerSpan = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.13, 1.28),
    covertMat
  );
  innerSpan.position.set(side * 1.18, 0.02, -0.05);
  innerSpan.rotation.y = -side * 0.12;
  wing.add(innerSpan);

  for (let i = 0; i < 5; i++) {
    const sec = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.042, 0.38),
      featherMat
    );
    sec.position.set(side * (0.65 + i * 0.42), -0.02, -0.54 - i * 0.05);
    sec.rotation.y = -side * 0.18;
    sec.rotation.x = 0.08;
    wing.add(sec);
  }

  const tips = new THREE.Group();
  tips.position.set(side * 2.25, 0, -0.18);
  for (let i = 0; i < 8; i++) {
    const feather = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.04, 0.31),
      i >= 5 ? tipMat : featherMat
    );
    feather.position.set(side * (0.95 + i * 0.11), 0.03, -0.16 - i * 0.23);
    feather.rotation.y = -side * (0.42 + i * 0.085);
    feather.rotation.z = side * 0.05;
    tips.add(feather);
  }
  wing.add(tips);

  return { wing, tips };
}

export function createJatayu(scene: THREE.Scene, stage: StageConfig): JatayuBird {
  const group = new THREE.Group();
  const featherTex = createFeatherTexture();

  const bodyMat = new THREE.MeshStandardMaterial({
    map: featherTex,
    color: 0x92400e,
    emissive: 0x5c2d0c,
    emissiveIntensity: 0.24,
    roughness: 0.5,
    metalness: 0.2,
  });
  const covertMat = new THREE.MeshStandardMaterial({
    map: featherTex,
    color: 0xb45309,
    emissive: 0x78350f,
    emissiveIntensity: 0.24,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    map: featherTex,
    color: 0xd97706,
    emissive: 0x78350f,
    emissiveIntensity: 0.26,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.42,
    roughness: 0.32,
    metalness: 0.48,
    side: THREE.DoubleSide,
  });
  const beakMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.25,
    metalness: 0.6,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const browMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.5,
  });

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.5, 2.05, 10, 14),
    bodyMat
  );
  torso.rotation.x = Math.PI / 2;
  group.add(torso);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.4, 1.0, 10),
    bodyMat
  );
  neck.position.set(0, 0.2, 1.32);
  neck.rotation.x = 0.72;
  group.add(neck);

  // Detailed Head: brow ridge, crest plumes, glowing eyes, hooked eagle beak
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.5, 1.82);
  group.add(headGroup);

  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 14, 14),
    covertMat
  );
  cranium.scale.set(0.95, 0.96, 1.18);
  headGroup.add(cranium);

  // Royal Kalgi / Crest feathers
  for (let i = 0; i < 3; i++) {
    const crest = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.55 - i * 0.08, 6),
      tipMat
    );
    crest.position.set(0, 0.36 - i * 0.04, -0.18 - i * 0.16);
    crest.rotation.x = -0.85 - i * 0.12;
    headGroup.add(crest);
  }

  // Brow & glowing eyes
  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.26), browMat);
    brow.position.set(side * 0.23, 0.12, 0.12);
    brow.rotation.z = -side * 0.22;
    headGroup.add(brow);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), eyeMat);
    eye.position.set(side * 0.25, 0.05, 0.16);
    headGroup.add(eye);
  }

  // Upper hooked beak + lower mandible
  const upperBeak = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.68, 8),
    beakMat
  );
  upperBeak.rotation.x = Math.PI / 2 + 0.35;
  upperBeak.position.set(0, -0.02, 0.66);
  headGroup.add(upperBeak);

  const hookTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.085, 0.26, 6),
    beakMat
  );
  hookTip.rotation.x = Math.PI - 0.2;
  hookTip.position.set(0, -0.18, 0.96);
  headGroup.add(hookTip);

  const lowerBeak = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.48, 6),
    browMat
  );
  lowerBeak.rotation.x = Math.PI / 2 + 0.12;
  lowerBeak.position.set(0, -0.14, 0.56);
  headGroup.add(lowerBeak);

  const tailFan = new THREE.Mesh(
    new THREE.ConeGeometry(1.02, 1.8, 7),
    wingMat
  );
  tailFan.rotation.x = -Math.PI / 2;
  tailFan.scale.set(1, 1, 0.12);
  tailFan.position.set(0, -0.05, -2.02);
  group.add(tailFan);

  const left = makeWing(wingMat, covertMat, tipMat, -1);
  group.add(left.wing);

  const right = makeWing(wingMat, covertMat, tipMat, 1);
  group.add(right.wing);

  // Subtle golden talon strike burst mesh
  const strikeFlash = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 1.65, 18),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
    })
  );
  strikeFlash.rotation.x = -Math.PI / 2;
  strikeFlash.position.set(0, -0.75, 0.9);
  strikeFlash.visible = false;
  group.add(strikeFlash);

  const startY = Math.max(
    5.4,
    getTerrainHeight(0, -8, stage) + stage.mountainHeight * 0.24 + 2.6
  );
  const center = new THREE.Vector3(0, startY, -8);
  // Compact, well-proportioned Jatayu size
  group.scale.setScalar(1.06);
  group.position.copy(center);
  scene.add(group);

  const loader = new GLTFLoader();
  loader.load(
    "/models/jatayu.glb",
    (gltf) => {
      group.clear();
      const model = gltf.scene;
      model.scale.setScalar(1.25);
      group.add(model);
    },
    undefined,
    () => {}
  );

  return {
    group,
    headGroup,
    leftWing: left.wing,
    rightWing: right.wing,
    leftTips: left.tips,
    rightTips: right.tips,
    tailFan,
    strikeFlash,
    center,
    radiusX: Math.max(18, stage.arenaRadius * 0.34),
    radiusZ: Math.max(16, stage.arenaRadius * 0.28),
    speed: 0.25,
    phase: 0,
    attackCooldown: 3.5,
    diveTimer: 0,
    diveDuration: 1.15,
    diveTargetPos: null,
    diveTargetId: null,
    diveDamageDealt: false,
  };
}

export function updateJatayu(
  bird: JatayuBird,
  dt: number,
  elapsed: number,
  stage?: StageConfig,
  enemies?: JatayuEnemyTarget[]
): JatayuStrikeEvent | null {
  let strikeEvent: JatayuStrikeEvent | null = null;

  bird.attackCooldown = Math.max(0, bird.attackCooldown - dt);

  // Pick a non-boss demon within swoop range when cooldown finishes
  if (bird.diveTimer <= 0 && bird.attackCooldown <= 0 && enemies && enemies.length > 0) {
    const candidate = enemies.find(
      (e) => e.hp > 0 && !e.isBoss && e.position.distanceTo(bird.group.position) < 42
    );
    if (candidate) {
      bird.diveTimer = bird.diveDuration;
      bird.diveTargetId = candidate.id;
      bird.diveTargetPos = candidate.position.clone();
      bird.diveDamageDealt = false;
      bird.attackCooldown = 7.5;
    }
  }

  if (bird.diveTimer > 0 && bird.diveTargetPos) {
    bird.diveTimer = Math.max(0, bird.diveTimer - dt);
    const progress = 1 - bird.diveTimer / bird.diveDuration;
    const targetY = bird.diveTargetPos.y + 1.3;

    const curPos = bird.group.position;
    if (progress < 0.55) {
      // Swoop down onto the demon
      curPos.lerp(
        new THREE.Vector3(bird.diveTargetPos.x, targetY, bird.diveTargetPos.z),
        Math.min(1, dt * 6.5)
      );
      bird.group.lookAt(bird.diveTargetPos.x, targetY - 0.5, bird.diveTargetPos.z);
      bird.strikeFlash.visible = progress > 0.35;
    } else {
      // Deal one clean assist strike and pull back up
      if (!bird.diveDamageDealt && bird.diveTargetId !== null) {
        bird.diveDamageDealt = true;
        strikeEvent = {
          enemyId: bird.diveTargetId,
          damage: 34,
          position: bird.diveTargetPos.clone().setY(targetY),
        };
      }
      bird.strikeFlash.visible = progress < 0.72;
      const groundRef = stage ? getTerrainHeight(curPos.x, curPos.z, stage) : 0;
      const climbY = Math.max(6.2, groundRef + 6.2);
      curPos.lerp(new THREE.Vector3(curPos.x, climbY, curPos.z), Math.min(1, dt * 4.2));
      bird.group.lookAt(
        bird.center.x + Math.cos(bird.phase + 0.2) * bird.radiusX,
        climbY,
        bird.center.z + Math.sin(bird.phase + 0.2) * bird.radiusZ
      );
    }

    const diveFlap = Math.sin(elapsed * 12) * 0.52;
    bird.leftWing.rotation.z = diveFlap;
    bird.rightWing.rotation.z = -diveFlap;
    bird.headGroup.rotation.x = 0.25;
    return strikeEvent;
  }

  bird.strikeFlash.visible = false;
  bird.headGroup.rotation.x = Math.sin(elapsed * 2.2) * 0.08;

  bird.phase += dt * bird.speed;
  const x = bird.center.x + Math.cos(bird.phase) * bird.radiusX;
  const z = bird.center.z + Math.sin(bird.phase) * bird.radiusZ;
  const groundRef = stage ? getTerrainHeight(x, z, stage) : 0;
  const baseY = Math.max(5.2, groundRef + 5.8);
  const y = baseY + Math.sin(elapsed * 1.35) * 1.25;

  const nextPhase = bird.phase + 0.06;
  const nextX = bird.center.x + Math.cos(nextPhase) * bird.radiusX;
  const nextZ = bird.center.z + Math.sin(nextPhase) * bird.radiusZ;
  const nextGround = stage ? getTerrainHeight(nextX, nextZ, stage) : 0;
  const nextY =
    Math.max(5.2, nextGround + 5.8) + Math.sin((elapsed + 0.1) * 1.35) * 1.25;

  bird.group.position.set(x, y, z);
  bird.group.lookAt(nextX, nextY, nextZ);

  const stroke = Math.sin(elapsed * 4.4);
  const lag = Math.sin(elapsed * 4.4 - 0.85);
  const flutter = Math.sin(elapsed * 9.5) * 0.05;

  const shoulderAngle = stroke * 0.48;
  bird.leftWing.rotation.z = shoulderAngle;
  bird.rightWing.rotation.z = -shoulderAngle;

  bird.leftTips.rotation.z = lag * 0.26 + flutter;
  bird.rightTips.rotation.z = -lag * 0.26 - flutter;

  bird.tailFan.rotation.x = -Math.PI / 2 + stroke * 0.08;
  bird.group.rotation.z = -stroke * 0.18;

  return null;
}

export function disposeWildlife(
  scene: THREE.Scene,
  deerList: GoldenDeer[],
  jatayu?: JatayuBird | null
): void {
  const disposeGroup = (g: THREE.Group) => {
    scene.remove(g);
    g.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => {
            if ("map" in m && m.map) m.map.dispose();
            m.dispose();
          });
        } else {
          if ("map" in obj.material && obj.material.map) {
            obj.material.map.dispose();
          }
          obj.material.dispose();
        }
      }
    });
  };
  deerList.forEach((d) => disposeGroup(d.group));
  if (jatayu) disposeGroup(jatayu.group);
}
