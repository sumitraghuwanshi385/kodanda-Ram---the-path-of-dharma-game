import * as THREE from "three";
import { StageConfig } from "./types";
import { getRiverSignedDist, getTerrainHeight } from "./terrain";

export interface GoldenDeer {
  id: string;
  group: THREE.Group;
  position: THREE.Vector3;
  yaw: number;
  speed: number;
  turnTimer: number;
  phase: number;
}

export interface JatayuBird {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  center: THREE.Vector3;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
}

export function createGoldenDeer(
  scene: THREE.Scene,
  stage: StageConfig,
  count = 3
): GoldenDeer[] {
  const list: GoldenDeer[] = [];
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xf5b82e,
    emissive: 0x854d0e,
    emissiveIntensity: 0.42,
    roughness: 0.35,
    metalness: 0.35,
  });
  const spotMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.3,
    roughness: 0.4,
  });
  const antlerMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.45,
    metalness: 0.5,
  });

  for (let i = 0; i < count; i++) {
    const angle = (i / Math.max(1, count)) * Math.PI * 2 + 0.7;
    const dist = 16 + i * 7;
    let x = Math.cos(angle) * dist;
    let z = Math.sin(angle) * dist;
    if (getRiverSignedDist(x, z, stage) < stage.riverWidth * 0.5 + 3.0) {
      x += x >= 0 ? 7 : -7;
    }
    const y = getTerrainHeight(x, z, stage);

    const group = new THREE.Group();
    group.position.set(x, y, z);

    // Body
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 6, 10), coatMat);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.85;
    body.castShadow = true;
    group.add(body);

    // Golden spots
    for (let s = -1; s <= 1; s++) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), spotMat);
      spot.position.set(s * 0.25, 1.04, 0.26);
      group.add(spot);
    }

    // Neck & Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.55, 8), coatMat);
    neck.position.set(0.58, 1.22, 0);
    neck.rotation.z = -0.5;
    group.add(neck);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.26), coatMat);
    head.position.set(0.84, 1.45, 0);
    group.add(head);

    // Antlers
    for (const side of [-1, 1]) {
      const antler = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.42, 6), antlerMat);
      antler.position.set(0.8, 1.72, side * 0.12);
      antler.rotation.z = -0.25;
      antler.rotation.x = side * 0.35;
      group.add(antler);
    }

    // Legs
    for (const lx of [-0.42, 0.42]) {
      for (const lz of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.78, 6), coatMat);
        leg.position.set(lx, 0.39, lz);
        group.add(leg);
      }
    }

    scene.add(group);
    list.push({
      id: `golden_deer_${i}`,
      group,
      position: new THREE.Vector3(x, y, z),
      yaw: angle,
      speed: 2.3 + i * 0.35,
      turnTimer: 2 + i * 1.4,
      phase: i * 1.9,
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
      d.yaw += (Math.random() - 0.5) * 1.6;
      d.turnTimer = 2.5 + Math.random() * 3.5;
    }

    const nextX = d.position.x + Math.cos(d.yaw) * d.speed * dt;
    const nextZ = d.position.z + Math.sin(d.yaw) * d.speed * dt;
    const dist = Math.hypot(nextX, nextZ);

    if (dist > stage.arenaRadius - 10) {
      d.yaw = Math.atan2(-d.position.x, -d.position.z);
    } else if (getRiverSignedDist(nextX, nextZ, stage) < stage.riverWidth * 0.5 + 2.2) {
      d.yaw += Math.PI * 0.55;
    } else {
      d.position.x = nextX;
      d.position.z = nextZ;
    }

    d.position.y = getTerrainHeight(d.position.x, d.position.z, stage);
    d.group.position.copy(d.position);
    d.group.rotation.y = -d.yaw;
    d.group.position.y += Math.abs(Math.sin(elapsed * 5 + d.phase)) * 0.05;
  }
}

export function createJatayu(scene: THREE.Scene, stage: StageConfig): JatayuBird {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
    roughness: 0.4,
    metalness: 0.35,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.25,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.5,
  });

  const torso = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.8, 8), bodyMat);
  torso.rotation.x = Math.PI / 2;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), crownMat);
  head.position.set(0, 0.2, 1.5);
  group.add(head);

  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 1.4), wingMat);
  leftWing.position.set(-2.2, 0, 0);
  group.add(leftWing);

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 1.4), wingMat);
  rightWing.position.set(2.2, 0, 0);
  group.add(rightWing);

  const center = new THREE.Vector3(0, stage.mountainHeight + 12, -8);
  group.position.copy(center);
  scene.add(group);

  return {
    group,
    leftWing,
    rightWing,
    center,
    radiusX: Math.max(24, stage.arenaRadius * 0.52),
    radiusZ: Math.max(20, stage.arenaRadius * 0.44),
    speed: 0.22,
    phase: 0,
  };
}

export function updateJatayu(bird: JatayuBird, dt: number, elapsed: number): void {
  bird.phase += dt * bird.speed;
  const x = bird.center.x + Math.cos(bird.phase) * bird.radiusX;
  const z = bird.center.z + Math.sin(bird.phase) * bird.radiusZ;
  const y = bird.center.y + Math.sin(elapsed * 0.9) * 2.2;

  const nextX = bird.center.x + Math.cos(bird.phase + 0.05) * bird.radiusX;
  const nextZ = bird.center.z + Math.sin(bird.phase + 0.05) * bird.radiusZ;

  bird.group.position.set(x, y, z);
  bird.group.lookAt(nextX, y, nextZ);

  const flap = Math.sin(elapsed * 3.4) * 0.36;
  bird.leftWing.rotation.z = flap;
  bird.rightWing.rotation.z = -flap;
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
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };
  deerList.forEach((d) => disposeGroup(d.group));
  if (jatayu) disposeGroup(jatayu.group);
}
