import * as THREE from "three";

export interface HealingShrine {
  id: string;
  position: THREE.Vector3;
  group: THREE.Group;
  lotusRing: THREE.Mesh;
  flame: THREE.Mesh;
  cooldownRemaining: number;
}

export interface HealingShrineConfig {
  healAmount?: number;
  triggerRadius?: number;
  cooldownSeconds?: number;
  healPerSecond?: number;
}

export function createHealingShrines(
  scene: THREE.Scene,
  coords: Array<[number, number, number]>
): HealingShrine[] {
  return coords.map(([x, y, z], idx) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    // Small stone pedestal
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.45, 0.35, 12),
      new THREE.MeshStandardMaterial({
        color: 0x3b332c,
        roughness: 0.85,
        metalness: 0.1,
      })
    );
    base.position.y = 0.18;
    group.add(base);

    // Glowing lotus ring
    const lotusRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.11, 10, 24),
      new THREE.MeshStandardMaterial({
        color: 0xffb4d6,
        emissive: 0xff5ca8,
        emissiveIntensity: 1.3,
        roughness: 0.3,
      })
    );
    lotusRing.rotation.x = Math.PI / 2;
    lotusRing.position.y = 0.48;
    group.add(lotusRing);

    // Soft sacred flame core
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.75, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0.9,
      })
    );
    flame.position.y = 0.85;
    group.add(flame);

    scene.add(group);

    return {
      id: `shrine_${idx}`,
      position: new THREE.Vector3(x, y, z),
      group,
      lotusRing,
      flame,
      cooldownRemaining: 0,
    };
  });
}

export function updateHealingShrines(
  shrines: HealingShrine[],
  dt: number,
  elapsed: number,
  playerPos: THREE.Vector3,
  hp: number,
  maxHp: number,
  onHeal: (nextHp: number, deltaHealed: number, screenPos?: { x: number; y: number }) => void,
  camera?: THREE.Camera,
  config: HealingShrineConfig = {}
): number {
  const triggerRadius = config.triggerRadius ?? 3.6;
  const cooldownSeconds = config.cooldownSeconds ?? 12;
  const healAmount = config.healAmount ?? 30;
  const healPerSecond = config.healPerSecond ?? 0;

  let currentHp = hp;

  for (const shrine of shrines) {
    // Subtle idle animation (does not touch character rig)
    shrine.lotusRing.rotation.z = elapsed * 0.6;
    const pulse = 1 + Math.sin(elapsed * 4.2) * 0.12;
    shrine.flame.scale.set(pulse, 1 + Math.cos(elapsed * 5.1) * 0.16, pulse);

    if (shrine.cooldownRemaining > 0) {
      shrine.cooldownRemaining = Math.max(0, shrine.cooldownRemaining - dt);
    }

    const dist = shrine.position.distanceTo(playerPos);
    const inRange = dist <= triggerRadius;

    if (inRange && currentHp < maxHp) {
      if (healPerSecond > 0) {
        const healed = Math.min(maxHp - currentHp, healPerSecond * dt);
        if (healed > 0.25) {
          currentHp += healed;
          onHeal(Math.round(currentHp), Math.round(healed));
        }
      } else if (shrine.cooldownRemaining <= 0) {
        const healed = Math.min(maxHp - currentHp, healAmount);
        currentHp += healed;
        shrine.cooldownRemaining = cooldownSeconds;

        let screenPos: { x: number; y: number } | undefined;
        if (camera) {
          const projected = shrine.position.clone().add(new THREE.Vector3(0, 1.8, 0)).project(camera);
          screenPos = {
            x: (projected.x * 0.5 + 0.5) * 100,
            y: (-projected.y * 0.5 + 0.5) * 100,
          };
        }
        onHeal(currentHp, healed, screenPos);
      }
    }

    const ready = shrine.cooldownRemaining <= 0;
    const ringMat = shrine.lotusRing.material as THREE.MeshStandardMaterial;
    ringMat.emissiveIntensity = ready ? 1.35 : 0.3;
  }

  return currentHp;
}

export function disposeHealingShrines(scene: THREE.Scene, shrines: HealingShrine[]): void {
  for (const shrine of shrines) {
    scene.remove(shrine.group);
    shrine.group.traverse((obj) => {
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
}
