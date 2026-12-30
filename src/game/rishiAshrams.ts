import * as THREE from "three";
import { AstraType, StageConfig } from "./types";
import { getRiverSignedDist, getTerrainHeight } from "./terrain";

export interface RishiAshram {
  stageId: StageConfig["id"];
  rishiName: string;
  astra: AstraType;
  position: THREE.Vector3;
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  flameMesh: THREE.Mesh;
  blessed: boolean;
}

const STAGE_RISHI_CONFIG: Partial<
  Record<
    StageConfig["id"],
    { rishiName: string; astra: AstraType; color: number; angle: number }
  >
> = {
  dandaka: {
    rishiName: "Rishi Vishwamitra",
    astra: "agneyastra",
    color: 0xf97316,
    angle: -0.75,
  },
  kishkindha: {
    rishiName: "Rishi Agastya",
    astra: "vayuastra",
    color: 0x22d3ee,
    angle: 0.65,
  },
};

export function createRishiAshram(
  scene: THREE.Scene,
  stage: StageConfig
): RishiAshram | null {
  // Keep Lanka untouched for the future Golden Palace refactor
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
    color: 0x78716c,
    roughness: 0.85,
  });
  const robeMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.65,
  });
  const auraMat = new THREE.MeshBasicMaterial({
    color: cfg.color,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });

  const altar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.9, 0.45, 12),
    stoneMat
  );
  altar.position.y = 0.22;
  altar.receiveShadow = true;
  group.add(altar);

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 0.95, 6, 10),
    robeMat
  );
  body.position.set(0, 1.15, -0.35);
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xd6a377, roughness: 0.7 })
  );
  head.position.set(0, 1.92, -0.35);
  group.add(head);

  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(2.2, 2.65, 28),
    auraMat
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.08;
  group.add(ringMesh);

  const flameMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    new THREE.MeshBasicMaterial({ color: cfg.color })
  );
  flameMesh.position.set(0, 2.65, 0.35);
  group.add(flameMesh);

  scene.add(group);

  return {
    stageId: stage.id,
    rishiName: cfg.rishiName,
    astra: cfg.astra,
    position,
    group,
    ringMesh,
    flameMesh,
    blessed: false,
  };
}

export function updateRishiAshram(
  ashram: RishiAshram | null,
  elapsed: number,
  playerPos: THREE.Vector3,
  onBlessing: (ashram: RishiAshram) => void,
  triggerRadius = 4.2
): void {
  if (!ashram) return;

  ashram.ringMesh.rotation.z = elapsed * 0.9;
  ashram.flameMesh.position.y = 2.65 + Math.sin(elapsed * 3.2) * 0.22;
  ashram.flameMesh.rotation.y = elapsed * 2.1;

  if (ashram.blessed) return;

  const dist = Math.hypot(
    playerPos.x - ashram.position.x,
    playerPos.z - ashram.position.z
  );
  if (dist <= triggerRadius) {
    ashram.blessed = true;
    ashram.flameMesh.scale.setScalar(1.45);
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
