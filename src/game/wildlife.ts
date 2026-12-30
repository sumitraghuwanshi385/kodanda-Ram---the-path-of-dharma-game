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

export interface JatayuBird {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  tailFan: THREE.Mesh;
  center: THREE.Vector3;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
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
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#5c2d16";
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 10) {
    for (let x = 0; x < 256; x += 18) {
      ctx.fillStyle =
        (x + y) % 20 === 0
          ? "rgba(245, 158, 11, 0.42)"
          : "rgba(32, 16, 10, 0.48)";
      ctx.beginPath();
      ctx.ellipse(x + 9, y + 6, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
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

    // Sculpted torso + chest + haunches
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

    // Tail
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.34, 8),
      antlerMat
    );
    tail.position.set(-0.82, 1.14, 0);
    tail.rotation.z = 0.85;
    rig.add(tail);

    // Neck + Head + Snout + Ears + Antlers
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

    // Optional external GLB override (if public/models/golden_deer.glb exists)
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
      () => {
        // Keep sculpted anatomical deer rig
      }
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
  tipMat: THREE.Material,
  side: number
): THREE.Group {
  const wing = new THREE.Group();

  const innerSpan = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.14, 1.35),
    featherMat
  );
  innerSpan.position.set(side * 1.3, 0, -0.1);
  innerSpan.rotation.y = -side * 0.14;
  wing.add(innerSpan);

  // Swept primary feathers
  for (let i = 0; i < 6; i++) {
    const feather = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.05, 0.34),
      i >= 4 ? tipMat : featherMat
    );
    feather.position.set(
      side * (2.85 + i * 0.14),
      0.04,
      -0.35 - i * 0.28
    );
    feather.rotation.y = -side * (0.48 + i * 0.09);
    feather.rotation.z = side * 0.06;
    wing.add(feather);
  }

  return wing;
}

export function createJatayu(scene: THREE.Scene, stage: StageConfig): JatayuBird {
  const group = new THREE.Group();
  const featherTex = createFeatherTexture();

  const bodyMat = new THREE.MeshStandardMaterial({
    map: featherTex,
    color: 0x8b4513,
    emissive: 0x5c2d0c,
    emissiveIntensity: 0.2,
    roughness: 0.55,
    metalness: 0.18,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    map: featherTex,
    color: 0xd97706,
    emissive: 0x78350f,
    emissiveIntensity: 0.22,
    roughness: 0.48,
    side: THREE.DoubleSide,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xb45309,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.45,
  });
  const beakMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.3,
    metalness: 0.5,
  });

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.55, 2.2, 10, 14),
    bodyMat
  );
  torso.rotation.x = Math.PI / 2;
  group.add(torso);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.44, 1.1, 10),
    bodyMat
  );
  neck.position.set(0, 0.22, 1.45);
  neck.rotation.x = 0.72;
  group.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), tipMat);
  head.position.set(0, 0.54, 1.98);
  group.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.78, 8), beakMat);
  beak.rotation.x = Math.PI / 2 + 0.25;
  beak.position.set(0, 0.42, 2.55);
  group.add(beak);

  const tailFan = new THREE.Mesh(
    new THREE.ConeGeometry(1.05, 1.85, 6),
    bodyMat
  );
  tailFan.rotation.x = -Math.PI / 2;
  tailFan.scale.set(1, 1, 0.14);
  tailFan.position.set(0, -0.05, -2.15);
  group.add(tailFan);

  const leftWing = makeWing(wingMat, tipMat, -1);
  group.add(leftWing);

  const rightWing = makeWing(wingMat, tipMat, 1);
  group.add(rightWing);

  const center = new THREE.Vector3(0, stage.mountainHeight * 0.65 + 6, -8);
  group.scale.setScalar(1.35);
  group.position.copy(center);
  scene.add(group);

  const loader = new GLTFLoader();
  loader.load(
    "/models/jatayu.glb",
    (gltf) => {
      group.clear();
      const model = gltf.scene;
      model.scale.setScalar(1.8);
      group.add(model);
    },
    undefined,
    () => {
      // Keep sculpted Jatayu eagle rig
    }
  );

  return {
    group,
    leftWing,
    rightWing,
    tailFan,
    center,
    radiusX: Math.max(24, stage.arenaRadius * 0.48),
    radiusZ: Math.max(20, stage.arenaRadius * 0.4),
    speed: 0.22,
    phase: 0,
  };
}

export function updateJatayu(
  bird: JatayuBird,
  dt: number,
  elapsed: number
): void {
  bird.phase += dt * bird.speed;
  const x = bird.center.x + Math.cos(bird.phase) * bird.radiusX;
  const z = bird.center.z + Math.sin(bird.phase) * bird.radiusZ;
  const y = bird.center.y + Math.sin(elapsed * 0.9) * 2.1;

  const nextX = bird.center.x + Math.cos(bird.phase + 0.05) * bird.radiusX;
  const nextZ = bird.center.z + Math.sin(bird.phase + 0.05) * bird.radiusZ;

  bird.group.position.set(x, y, z);
  bird.group.lookAt(nextX, y, nextZ);

  const flap = Math.sin(elapsed * 3.1) * 0.34;
  bird.leftWing.rotation.z = flap;
  bird.rightWing.rotation.z = -flap;
  bird.group.rotation.z = -flap * 0.25;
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
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  };
  deerList.forEach((d) => disposeGroup(d.group));
  if (jatayu) disposeGroup(jatayu.group);
}
