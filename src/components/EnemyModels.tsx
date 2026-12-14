import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { EnemyKind } from "../game/types";

export interface ActiveEnemy {
  id: number;
  kind: EnemyKind;
  name: string;
  sanskrit?: string;
  isBoss: boolean;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  radius: number;
  height: number;
  headOffsetY: number;
  headRadius: number;
  speed: number;
  attackTimer: number;
  attackCooldown: number;
  telegraphTimer: number;
  telegraphDuration: number;
  telegraphPos: THREE.Vector3;
  telegraphRadius: number;
  telegraphType: "none" | "slam" | "slash" | "meteor" | "dash" | "pounce";
  hitFlash: number;
  burnTimer: number;
  stunTimer: number;
  phase: number;
  hoverY: number;
  seed: number;
}

const MAT_MARAUDER_SKIN = new THREE.MeshStandardMaterial({
  color: "#522126",
  roughness: 0.7,
});
const MAT_ARCHER_ROBE = new THREE.MeshStandardMaterial({
  color: "#311b47",
  roughness: 0.72,
});
const MAT_FLYER_SKIN = new THREE.MeshStandardMaterial({
  color: "#1e293b",
  roughness: 0.65,
});
const MAT_STALKER_SKIN = new THREE.MeshStandardMaterial({
  color: "#11221e",
  roughness: 0.58,
  metalness: 0.15,
});
const MAT_BRUTE_SKIN = new THREE.MeshStandardMaterial({
  color: "#3f1419",
  roughness: 0.72,
  metalness: 0.12,
});
const MAT_AGNI_ROBE = new THREE.MeshStandardMaterial({
  color: "#7c1d13",
  roughness: 0.62,
  metalness: 0.18,
});
const MAT_YAKSHA_SCALE = new THREE.MeshStandardMaterial({
  color: "#0f5132",
  roughness: 0.42,
  metalness: 0.35,
});
const MAT_YAKSHA_SHIELD = new THREE.MeshBasicMaterial({
  color: "#34d399",
  transparent: true,
  opacity: 0.65,
  side: THREE.DoubleSide,
});
const MAT_TOTEM_OBSIDIAN = new THREE.MeshStandardMaterial({
  color: "#181224",
  roughness: 0.35,
  metalness: 0.65,
});
const MAT_TOTEM_CRYSTAL = new THREE.MeshBasicMaterial({
  color: "#a855f7",
});
const MAT_MARICHA_GOLD = new THREE.MeshStandardMaterial({
  color: "#b45309",
  roughness: 0.45,
  metalness: 0.45,
});
const MAT_KUMBHA_BRONZE = new THREE.MeshStandardMaterial({
  color: "#5c2b22",
  roughness: 0.68,
  metalness: 0.2,
});
const MAT_RAVANA_ARMOR = new THREE.MeshStandardMaterial({
  color: "#eab308",
  roughness: 0.28,
  metalness: 0.85,
});
const MAT_RAVANA_CAPE = new THREE.MeshStandardMaterial({
  color: "#7f1d1d",
  roughness: 0.75,
});
const MAT_DARK_METAL = new THREE.MeshStandardMaterial({
  color: "#27272a",
  roughness: 0.35,
  metalness: 0.8,
});
const MAT_GOLD = new THREE.MeshStandardMaterial({
  color: "#f59e0b",
  roughness: 0.3,
  metalness: 0.85,
});
const MAT_HORN = new THREE.MeshStandardMaterial({
  color: "#e7e5e4",
  roughness: 0.5,
});
const MAT_EYE_RED = new THREE.MeshBasicMaterial({ color: "#ff2a2a" });
const MAT_EYE_VIOLET = new THREE.MeshBasicMaterial({ color: "#c084fc" });
const MAT_EYE_GOLD = new THREE.MeshBasicMaterial({ color: "#fde047" });
const MAT_EYE_CYAN = new THREE.MeshBasicMaterial({ color: "#22d3ee" });
const MAT_FIRE_ORB = new THREE.MeshBasicMaterial({ color: "#fb923c" });

const MAT_HP_BG = new THREE.MeshBasicMaterial({
  color: "#111827",
  transparent: true,
  opacity: 0.78,
});
const MAT_HP_FILL = new THREE.MeshBasicMaterial({ color: "#ef4444" });
const MAT_TELEGRAPH = new THREE.MeshBasicMaterial({
  color: "#ef4444",
  transparent: true,
  opacity: 0.34,
  side: THREE.DoubleSide,
  depthWrite: false,
});

interface SingleEnemyMeshProps {
  enemy: ActiveEnemy;
  enemiesRef: React.MutableRefObject<ActiveEnemy[]>;
}

const SingleEnemyMesh: React.FC<SingleEnemyMeshProps> = ({
  enemy,
  enemiesRef,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Mesh>(null);
  const rightWingRef = useRef<THREE.Mesh>(null);
  const orbitGroupRef = useRef<THREE.Group>(null);
  const hpFillRef = useRef<THREE.Mesh>(null);
  const hpGroupRef = useRef<THREE.Group>(null);
  const telegraphMeshRef = useRef<THREE.Mesh>(null);
  const flashRingRef = useRef<THREE.Mesh>(null);

  const ravanaSideHeads = useMemo(() => {
    const arr: Array<{ x: number; y: number; z: number; ry: number }> = [];
    const offsets = [-4, -3, -2, -1, 1, 2, 3, 4, 0];
    offsets.forEach((idx, i) => {
      if (i === 8) {
        arr.push({ x: 0, y: 0.34, z: -0.22, ry: 0 });
      } else {
        arr.push({
          x: idx * 0.2,
          y: -Math.abs(idx) * 0.02,
          z: -Math.abs(idx) * 0.04,
          ry: idx * 0.14,
        });
      }
    });
    return arr;
  }, []);

  useFrame((state) => {
    const live = enemiesRef.current.find((e) => e.id === enemy.id);
    if (!live || !groupRef.current) return;

    const t = state.clock.elapsedTime + live.seed;
    groupRef.current.position.copy(live.position);
    groupRef.current.rotation.y = live.yaw;

    // Subtle walk / hover / totem spin animation
    if (bodyRef.current) {
      if (live.kind === "flyer") {
        bodyRef.current.position.y = live.hoverY + Math.sin(t * 4.5) * 0.22;
        bodyRef.current.rotation.x = 0.2;
      } else if (live.kind === "agni_mage") {
        bodyRef.current.position.y = live.hoverY + Math.sin(t * 3.2) * 0.18;
      } else if (live.kind === "totem") {
        bodyRef.current.rotation.y = t * 1.4;
      } else {
        const moving = live.velocity.lengthSq() > 0.2;
        bodyRef.current.position.y = moving
          ? Math.abs(Math.sin(t * (live.kind === "stalker" ? 13 : 8))) * 0.09
          : Math.sin(t * 2.4) * 0.02;
        bodyRef.current.rotation.z =
          live.stunTimer > 0
            ? Math.sin(t * 25) * 0.14
            : Math.sin(t * 4) * 0.03;
      }

      const s = live.hitFlash > 0 ? 1 + live.hitFlash * 0.12 : 1;
      bodyRef.current.scale.setScalar(s * scaleMult);
    }

    // Wing flap for flyers
    if (leftWingRef.current && rightWingRef.current) {
      const flap = Math.sin(t * 11) * 0.55;
      leftWingRef.current.rotation.z = 0.25 + flap;
      rightWingRef.current.rotation.z = -0.25 - flap;
    }

    // Orbiting fire orbs / totem rune rings
    if (orbitGroupRef.current) {
      orbitGroupRef.current.rotation.y = t * 2.6;
    }

    // Weapon swing during attack telegraph / strike
    if (rightArmRef.current) {
      if (live.telegraphTimer > 0) {
        const p =
          1 - live.telegraphTimer / Math.max(0.01, live.telegraphDuration);
        rightArmRef.current.rotation.x = -1.7 + p * 0.5;
      } else {
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
          rightArmRef.current.rotation.x,
          -0.25 + Math.sin(t * 3) * 0.1,
          0.15
        );
      }
    }

    // World-space HP bar (non-bosses when damaged)
    if (hpGroupRef.current && hpFillRef.current) {
      const showHp = !live.isBoss && live.hp < live.maxHp;
      hpGroupRef.current.visible = showHp;
      if (showHp) {
        hpGroupRef.current.lookAt(state.camera.position);
        const pct = Math.max(0.01, live.hp / live.maxHp);
        hpFillRef.current.scale.x = pct;
        hpFillRef.current.position.x = -(1 - pct) * 0.55;
      }
    }

    // Telegraph ring on ground
    if (telegraphMeshRef.current) {
      const showTel = live.telegraphTimer > 0 && live.telegraphRadius > 0;
      telegraphMeshRef.current.visible = showTel;
      if (showTel) {
        const dx = live.telegraphPos.x - live.position.x;
        const dz = live.telegraphPos.z - live.position.z;
        const c = Math.cos(-live.yaw);
        const sYaw = Math.sin(-live.yaw);
        telegraphMeshRef.current.position.set(
          dx * c + dz * sYaw,
          0.08,
          -dx * sYaw + dz * c
        );
        const r = live.telegraphRadius;
        telegraphMeshRef.current.scale.set(r, r, 1);
      }
    }

    if (flashRingRef.current) {
      flashRingRef.current.visible = live.burnTimer > 0 || live.hitFlash > 0;
      if (flashRingRef.current.visible) {
        flashRingRef.current.rotation.y = t * 4;
      }
    }
  });

  const scaleMult =
    enemy.kind === "kumbhakarna"
      ? 2.05
      : enemy.kind === "ravana"
      ? 1.48
      : enemy.kind === "maricha"
      ? 1.32
      : enemy.kind === "brute"
      ? 1.42
      : enemy.kind === "yaksha_shield"
      ? 1.15
      : 1;

  return (
    <group ref={groupRef}>
      {/* Ground Telegraph Danger Circle */}
      <mesh
        ref={telegraphMeshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        material={MAT_TELEGRAPH}
        visible={false}
      >
        <ringGeometry args={[0.15, 1, 28]} />
      </mesh>

      {/* Non-boss floating HP bar */}
      <group
        ref={hpGroupRef}
        position={[0, enemy.hoverY + enemy.height + 0.55, 0]}
        visible={false}
      >
        <mesh material={MAT_HP_BG}>
          <planeGeometry args={[1.18, 0.14]} />
        </mesh>
        <mesh ref={hpFillRef} position={[0, 0, 0.01]} material={MAT_HP_FILL}>
          <planeGeometry args={[1.1, 0.085]} />
        </mesh>
      </group>

      {/* Burn / Hit Status Halo */}
      <mesh
        ref={flashRingRef}
        position={[0, enemy.hoverY + (enemy.kind === "flyer" ? 0.1 : 0.9), 0]}
        rotation={[Math.PI / 2, 0, 0]}
        visible={false}
      >
        <torusGeometry args={[enemy.radius * 0.95, 0.04, 6, 18]} />
        <meshBasicMaterial color="#f97316" transparent opacity={0.75} />
      </mesh>

      <group ref={bodyRef} scale={scaleMult}>
        {enemy.kind === "marauder" && (
          <group>
            <mesh position={[-0.16, 0.42, 0]} material={MAT_DARK_METAL} castShadow>
              <cylinderGeometry args={[0.1, 0.08, 0.84, 8]} />
            </mesh>
            <mesh position={[0.16, 0.42, 0]} material={MAT_DARK_METAL} castShadow>
              <cylinderGeometry args={[0.1, 0.08, 0.84, 8]} />
            </mesh>
            <mesh position={[0, 1.15, 0]} material={MAT_MARAUDER_SKIN} castShadow>
              <cylinderGeometry args={[0.32, 0.22, 0.72, 10]} />
            </mesh>
            <mesh position={[-0.36, 1.42, 0]} material={MAT_DARK_METAL} castShadow>
              <sphereGeometry args={[0.15, 8, 8]} />
            </mesh>
            <mesh position={[0.36, 1.42, 0]} material={MAT_DARK_METAL} castShadow>
              <sphereGeometry args={[0.15, 8, 8]} />
            </mesh>
            <group position={[0, 1.68, 0]}>
              <mesh material={MAT_MARAUDER_SKIN} castShadow>
                <sphereGeometry args={[0.2, 10, 8]} />
              </mesh>
              <mesh position={[-0.14, 0.18, 0]} rotation={[0, 0, 0.45]} material={MAT_HORN}>
                <coneGeometry args={[0.045, 0.22, 6]} />
              </mesh>
              <mesh position={[0.14, 0.18, 0]} rotation={[0, 0, -0.45]} material={MAT_HORN}>
                <coneGeometry args={[0.045, 0.22, 6]} />
              </mesh>
              <mesh position={[-0.07, 0.03, 0.18]} material={MAT_EYE_RED}>
                <sphereGeometry args={[0.025, 6, 6]} />
              </mesh>
              <mesh position={[0.07, 0.03, 0.18]} material={MAT_EYE_RED}>
                <sphereGeometry args={[0.025, 6, 6]} />
              </mesh>
            </group>
            <group ref={rightArmRef} position={[-0.36, 1.38, 0]}>
              <mesh position={[0, -0.25, 0.1]} material={MAT_MARAUDER_SKIN}>
                <cylinderGeometry args={[0.07, 0.06, 0.5, 8]} />
              </mesh>
              <mesh position={[0, -0.48, 0.35]} rotation={[Math.PI / 2, 0, 0]} material={MAT_DARK_METAL} castShadow>
                <boxGeometry args={[0.05, 0.78, 0.11]} />
              </mesh>
            </group>
          </group>
        )}

        {enemy.kind === "archer" && (
          <group>
            <mesh position={[0, 0.85, 0]} material={MAT_ARCHER_ROBE} castShadow>
              <coneGeometry args={[0.38, 1.65, 10]} />
            </mesh>
            <mesh position={[0, 1.68, 0]} material={MAT_ARCHER_ROBE} castShadow>
              <sphereGeometry args={[0.19, 10, 8]} />
            </mesh>
            <mesh position={[-0.06, 1.69, 0.16]} material={MAT_EYE_VIOLET}>
              <sphereGeometry args={[0.026, 6, 6]} />
            </mesh>
            <mesh position={[0.06, 1.69, 0.16]} material={MAT_EYE_VIOLET}>
              <sphereGeometry args={[0.026, 6, 6]} />
            </mesh>
            <group ref={rightArmRef} position={[0.28, 1.28, 0.2]}>
              <mesh rotation={[0, 0, 0.2]} material={MAT_EYE_VIOLET}>
                <torusGeometry args={[0.38, 0.024, 6, 16, Math.PI]} />
              </mesh>
            </group>
          </group>
        )}

        {enemy.kind === "flyer" && (
          <group>
            <mesh position={[0, 0, 0]} material={MAT_FLYER_SKIN} castShadow>
              <cylinderGeometry args={[0.24, 0.14, 0.9, 8]} />
            </mesh>
            <mesh position={[0, 0.58, 0.05]} material={MAT_FLYER_SKIN} castShadow>
              <sphereGeometry args={[0.18, 10, 8]} />
            </mesh>
            <mesh position={[-0.06, 0.6, 0.2]} material={MAT_EYE_GOLD}>
              <sphereGeometry args={[0.025, 6, 6]} />
            </mesh>
            <mesh position={[0.06, 0.6, 0.2]} material={MAT_EYE_GOLD}>
              <sphereGeometry args={[0.025, 6, 6]} />
            </mesh>
            <mesh ref={leftWingRef} position={[0.55, 0.2, -0.08]} material={MAT_RAVANA_CAPE}>
              <boxGeometry args={[0.95, 0.04, 0.45]} />
            </mesh>
            <mesh ref={rightWingRef} position={[-0.55, 0.2, -0.08]} material={MAT_RAVANA_CAPE}>
              <boxGeometry args={[0.95, 0.04, 0.45]} />
            </mesh>
          </group>
        )}

        {/* NEW DEMON 1: Chhaya Pishacha (Fast Shadow Stalker) */}
        {enemy.kind === "stalker" && (
          <group>
            {/* Hunched agile torso */}
            <mesh position={[0, 0.72, 0.08]} rotation={[0.55, 0, 0]} material={MAT_STALKER_SKIN} castShadow>
              <cylinderGeometry args={[0.22, 0.15, 0.78, 8]} />
            </mesh>
            {/* Digitigrade legs */}
            <mesh position={[-0.18, 0.34, -0.08]} rotation={[-0.25, 0, 0]} material={MAT_STALKER_SKIN} castShadow>
              <cylinderGeometry args={[0.08, 0.05, 0.68, 7]} />
            </mesh>
            <mesh position={[0.18, 0.34, -0.08]} rotation={[-0.25, 0, 0]} material={MAT_STALKER_SKIN} castShadow>
              <cylinderGeometry args={[0.08, 0.05, 0.68, 7]} />
            </mesh>
            {/* Dorsal spine spikes */}
            {[0.65, 0.84, 1.0].map((sy, idx) => (
              <mesh key={idx} position={[0, sy, -0.15 - idx * 0.04]} rotation={[-0.8, 0, 0]} material={MAT_EYE_CYAN}>
                <coneGeometry args={[0.04, 0.22, 4]} />
              </mesh>
            ))}
            {/* Prowling Head + Cyan Predator Eyes */}
            <group position={[0, 1.08, 0.36]}>
              <mesh material={MAT_STALKER_SKIN} castShadow>
                <sphereGeometry args={[0.19, 9, 8]} />
              </mesh>
              <mesh position={[-0.07, 0.03, 0.16]} material={MAT_EYE_CYAN}>
                <sphereGeometry args={[0.028, 6, 6]} />
              </mesh>
              <mesh position={[0.07, 0.03, 0.16]} material={MAT_EYE_CYAN}>
                <sphereGeometry args={[0.028, 6, 6]} />
              </mesh>
            </group>
            {/* Long Razor Claws */}
            <group ref={rightArmRef} position={[-0.26, 0.85, 0.18]}>
              <mesh position={[0, -0.25, 0.2]} rotation={[0.8, 0, 0]} material={MAT_DARK_METAL}>
                <coneGeometry args={[0.055, 0.56, 5]} />
              </mesh>
            </group>
            <mesh position={[0.26, 0.65, 0.36]} rotation={[0.8, 0, 0]} material={MAT_DARK_METAL}>
              <coneGeometry args={[0.055, 0.56, 5]} />
            </mesh>
          </group>
        )}

        {/* NEW DEMON 2: Krodha Juggernaut (Heavy Horned Brute) */}
        {enemy.kind === "brute" && (
          <group>
            <mesh position={[-0.22, 0.44, 0]} material={MAT_DARK_METAL} castShadow>
              <cylinderGeometry args={[0.14, 0.11, 0.88, 8]} />
            </mesh>
            <mesh position={[0.22, 0.44, 0]} material={MAT_DARK_METAL} castShadow>
              <cylinderGeometry args={[0.14, 0.11, 0.88, 8]} />
            </mesh>
            {/* Massive Broad Torso */}
            <mesh position={[0, 1.18, 0]} material={MAT_BRUTE_SKIN} castShadow>
              <cylinderGeometry args={[0.45, 0.3, 0.82, 10]} />
            </mesh>
            {/* Spiked Shoulder Boulders */}
            <mesh position={[-0.48, 1.48, 0]} material={MAT_DARK_METAL} castShadow>
              <dodecahedronGeometry args={[0.22, 0]} />
            </mesh>
            <mesh position={[0.48, 1.48, 0]} material={MAT_DARK_METAL} castShadow>
              <dodecahedronGeometry args={[0.22, 0]} />
            </mesh>
            {/* Head + Boar Tusks + Giant Curved Horns */}
            <group position={[0, 1.72, 0.06]}>
              <mesh material={MAT_BRUTE_SKIN} castShadow>
                <sphereGeometry args={[0.23, 10, 8]} />
              </mesh>
              <mesh position={[-0.22, 0.18, 0]} rotation={[0, 0, 0.72]} material={MAT_HORN}>
                <coneGeometry args={[0.06, 0.36, 6]} />
              </mesh>
              <mesh position={[0.22, 0.18, 0]} rotation={[0, 0, -0.72]} material={MAT_HORN}>
                <coneGeometry args={[0.06, 0.36, 6]} />
              </mesh>
              <mesh position={[-0.09, -0.06, 0.22]} rotation={[0.4, 0, 0.2]} material={MAT_HORN}>
                <coneGeometry args={[0.025, 0.15, 5]} />
              </mesh>
              <mesh position={[0.09, -0.06, 0.22]} rotation={[0.4, 0, -0.2]} material={MAT_HORN}>
                <coneGeometry args={[0.025, 0.15, 5]} />
              </mesh>
              <mesh position={[-0.08, 0.04, 0.2]} material={MAT_EYE_RED}>
                <sphereGeometry args={[0.028, 6, 6]} />
              </mesh>
              <mesh position={[0.08, 0.04, 0.2]} material={MAT_EYE_RED}>
                <sphereGeometry args={[0.028, 6, 6]} />
              </mesh>
            </group>
            {/* Giant Spiked War Club */}
            <group ref={rightArmRef} position={[-0.5, 1.38, 0]}>
              <mesh position={[0, -0.35, 0.15]} material={MAT_DARK_METAL} castShadow>
                <cylinderGeometry args={[0.06, 0.09, 0.95, 8]} />
              </mesh>
              <mesh position={[0, -0.8, 0.22]} material={MAT_GOLD} castShadow>
                <dodecahedronGeometry args={[0.2, 0]} />
              </mesh>
            </group>
          </group>
        )}

        {/* NEW DEMON 3: Jwala Agni-Shaman (Floating Fire Mage with Orbiting Orbs) */}
        {enemy.kind === "agni_mage" && (
          <group>
            <mesh position={[0, 0.75, 0]} material={MAT_AGNI_ROBE} castShadow>
              <coneGeometry args={[0.42, 1.45, 10]} />
            </mesh>
            <mesh position={[0, 1.58, 0]} material={MAT_DARK_METAL} castShadow>
              <sphereGeometry args={[0.2, 10, 8]} />
            </mesh>
            {/* Flame Crown */}
            <mesh position={[0, 1.85, 0]} material={MAT_FIRE_ORB}>
              <coneGeometry args={[0.16, 0.34, 6]} />
            </mesh>
            <mesh position={[-0.06, 1.59, 0.17]} material={MAT_EYE_GOLD}>
              <sphereGeometry args={[0.026, 6, 6]} />
            </mesh>
            <mesh position={[0.06, 1.59, 0.17]} material={MAT_EYE_GOLD}>
              <sphereGeometry args={[0.026, 6, 6]} />
            </mesh>
            {/* Flaming Trident Staff */}
            <group ref={rightArmRef} position={[-0.36, 1.25, 0.15]}>
              <mesh position={[0, -0.1, 0]} material={MAT_GOLD}>
                <cylinderGeometry args={[0.028, 0.028, 1.45, 6]} />
              </mesh>
              <mesh position={[0, 0.68, 0]} material={MAT_FIRE_ORB}>
                <octahedronGeometry args={[0.12, 0]} />
              </mesh>
            </group>
            {/* 3 Orbiting Fire Orbs */}
            <group ref={orbitGroupRef} position={[0, 1.2, 0]}>
              {[0, 1, 2].map((idx) => {
                const a = (idx / 3) * Math.PI * 2;
                return (
                  <mesh
                    key={idx}
                    position={[Math.cos(a) * 0.72, 0.15, Math.sin(a) * 0.72]}
                    material={MAT_FIRE_ORB}
                  >
                    <sphereGeometry args={[0.1, 8, 6]} />
                  </mesh>
                );
              })}
            </group>
          </group>
        )}

        {/* NEW DEMON 4: Lanka Yaksha Shield Sentinel */}
        {enemy.kind === "yaksha_shield" && (
          <group>
            <mesh position={[-0.17, 0.45, 0]} material={MAT_DARK_METAL} castShadow>
              <cylinderGeometry args={[0.11, 0.09, 0.9, 8]} />
            </mesh>
            <mesh position={[0.17, 0.45, 0]} material={MAT_DARK_METAL} castShadow>
              <cylinderGeometry args={[0.11, 0.09, 0.9, 8]} />
            </mesh>
            <mesh position={[0, 1.2, 0]} material={MAT_YAKSHA_SCALE} castShadow>
              <cylinderGeometry args={[0.34, 0.24, 0.78, 10]} />
            </mesh>
            <group position={[0, 1.72, 0]}>
              <mesh material={MAT_YAKSHA_SCALE} castShadow>
                <sphereGeometry args={[0.19, 10, 8]} />
              </mesh>
              <mesh position={[0, 0.22, 0]} material={MAT_GOLD}>
                <coneGeometry args={[0.12, 0.28, 6]} />
              </mesh>
              <mesh position={[-0.06, 0.03, 0.17]} material={MAT_EYE_GOLD}>
                <sphereGeometry args={[0.025, 6, 6]} />
              </mesh>
              <mesh position={[0.06, 0.03, 0.17]} material={MAT_EYE_GOLD}>
                <sphereGeometry args={[0.025, 6, 6]} />
              </mesh>
            </group>
            {/* Glowing Hexagonal Energy Shield */}
            <mesh position={[0.38, 1.18, 0.36]} rotation={[0, -0.25, 0]} material={MAT_YAKSHA_SHIELD}>
              <cylinderGeometry args={[0.52, 0.52, 0.06, 6]} />
            </mesh>
            {/* Golden Spear */}
            <group ref={rightArmRef} position={[-0.36, 1.35, 0]}>
              <mesh position={[0, -0.1, 0.35]} rotation={[Math.PI / 2, 0, 0]} material={MAT_GOLD}>
                <cylinderGeometry args={[0.028, 0.028, 1.35, 6]} />
              </mesh>
            </group>
          </group>
        )}

        {/* NEW WORLD TARGET: Maya Illusion Totem */}
        {enemy.kind === "totem" && (
          <group>
            {/* Stone Pedestal */}
            <mesh position={[0, 0.35, 0]} material={MAT_TOTEM_OBSIDIAN} castShadow>
              <cylinderGeometry args={[0.68, 0.88, 0.7, 6]} />
            </mesh>
            {/* Floating Obsidian Obelisk Crystal */}
            <mesh position={[0, 1.75, 0]} material={MAT_TOTEM_OBSIDIAN} castShadow>
              <octahedronGeometry args={[0.62, 0]} />
            </mesh>
            <mesh position={[0, 1.75, 0]} material={MAT_TOTEM_CRYSTAL}>
              <octahedronGeometry args={[0.34, 0]} />
            </mesh>
            {/* Spinning Rune Rings */}
            <group ref={orbitGroupRef} position={[0, 1.75, 0]}>
              <mesh rotation={[Math.PI / 3, 0, 0]} material={MAT_EYE_VIOLET}>
                <torusGeometry args={[0.92, 0.045, 6, 20]} />
              </mesh>
              <mesh rotation={[-Math.PI / 3, 0.6, 0]} material={MAT_EYE_VIOLET}>
                <torusGeometry args={[1.08, 0.035, 6, 20]} />
              </mesh>
            </group>
          </group>
        )}

        {enemy.kind === "maricha" && (
          <group>
            <mesh position={[-0.18, 0.46, 0]} material={MAT_DARK_METAL} castShadow>
              <cylinderGeometry args={[0.11, 0.08, 0.92, 8]} />
            </mesh>
            <mesh position={[0.18, 0.46, 0]} material={MAT_DARK_METAL} castShadow>
              <cylinderGeometry args={[0.11, 0.08, 0.92, 8]} />
            </mesh>
            <mesh position={[0, 1.24, 0]} material={MAT_MARICHA_GOLD} castShadow>
              <cylinderGeometry args={[0.36, 0.24, 0.8, 12]} />
            </mesh>
            <group position={[0, 1.82, 0]}>
              <mesh material={MAT_MARICHA_GOLD} castShadow>
                <sphereGeometry args={[0.21, 12, 10]} />
              </mesh>
              <mesh position={[-0.18, 0.26, 0]} rotation={[0, 0, 0.5]} material={MAT_GOLD}>
                <coneGeometry args={[0.04, 0.42, 6]} />
              </mesh>
              <mesh position={[0.18, 0.26, 0]} rotation={[0, 0, -0.5]} material={MAT_GOLD}>
                <coneGeometry args={[0.04, 0.42, 6]} />
              </mesh>
              <mesh position={[-0.07, 0.04, 0.19]} material={MAT_EYE_GOLD}>
                <sphereGeometry args={[0.03, 6, 6]} />
              </mesh>
              <mesh position={[0.07, 0.04, 0.19]} material={MAT_EYE_GOLD}>
                <sphereGeometry args={[0.03, 6, 6]} />
              </mesh>
            </group>
            <group ref={rightArmRef} position={[-0.42, 1.48, 0]}>
              <mesh position={[0, -0.3, 0.18]} rotation={[Math.PI / 2, 0, 0]} material={MAT_GOLD}>
                <cylinderGeometry args={[0.03, 0.03, 1.25, 8]} />
              </mesh>
            </group>
          </group>
        )}

        {enemy.kind === "kumbhakarna" && (
          <group>
            <mesh position={[-0.24, 0.48, 0]} material={MAT_KUMBHA_BRONZE} castShadow>
              <cylinderGeometry args={[0.16, 0.13, 0.96, 10]} />
            </mesh>
            <mesh position={[0.24, 0.48, 0]} material={MAT_KUMBHA_BRONZE} castShadow>
              <cylinderGeometry args={[0.16, 0.13, 0.96, 10]} />
            </mesh>
            <mesh position={[0, 1.25, 0]} material={MAT_KUMBHA_BRONZE} castShadow>
              <cylinderGeometry args={[0.48, 0.34, 0.85, 12]} />
            </mesh>
            <mesh position={[0, 1.48, 0]} material={MAT_GOLD}>
              <torusGeometry args={[0.4, 0.05, 8, 16]} />
            </mesh>
            <group position={[0, 1.86, 0]}>
              <mesh material={MAT_KUMBHA_BRONZE} castShadow>
                <sphereGeometry args={[0.24, 12, 10]} />
              </mesh>
              <mesh position={[-0.08, 0.04, 0.22]} material={MAT_EYE_RED}>
                <sphereGeometry args={[0.032, 6, 6]} />
              </mesh>
              <mesh position={[0.08, 0.04, 0.22]} material={MAT_EYE_RED}>
                <sphereGeometry args={[0.032, 6, 6]} />
              </mesh>
            </group>
            <group ref={rightArmRef} position={[-0.56, 1.42, 0]}>
              <mesh position={[0, -0.35, 0.1]} material={MAT_GOLD}>
                <cylinderGeometry args={[0.04, 0.04, 1.1, 8]} />
              </mesh>
              <mesh position={[0, -0.9, 0.15]} material={MAT_GOLD} castShadow>
                <sphereGeometry args={[0.26, 10, 8]} />
              </mesh>
            </group>
          </group>
        )}

        {enemy.kind === "ravana" && (
          <group>
            <mesh position={[0, 1.05, -0.26]} rotation={[0.15, 0, 0]} material={MAT_RAVANA_CAPE} castShadow>
              <boxGeometry args={[0.92, 1.5, 0.06]} />
            </mesh>
            <mesh position={[-0.18, 0.45, 0]} material={MAT_DARK_METAL} castShadow>
              <cylinderGeometry args={[0.11, 0.085, 0.9, 10]} />
            </mesh>
            <mesh position={[0.18, 0.45, 0]} material={MAT_DARK_METAL} castShadow>
              <cylinderGeometry args={[0.11, 0.085, 0.9, 10]} />
            </mesh>
            <mesh position={[0, 1.22, 0]} material={MAT_RAVANA_ARMOR} castShadow>
              <cylinderGeometry args={[0.38, 0.25, 0.82, 12]} />
            </mesh>
            <mesh position={[-0.44, 1.54, 0]} material={MAT_GOLD} castShadow>
              <sphereGeometry args={[0.18, 10, 8]} />
            </mesh>
            <mesh position={[0.44, 1.54, 0]} material={MAT_GOLD} castShadow>
              <sphereGeometry args={[0.18, 10, 8]} />
            </mesh>
            <group position={[0, 1.85, 0]}>
              <mesh material={MAT_MARAUDER_SKIN} castShadow>
                <sphereGeometry args={[0.19, 12, 10]} />
              </mesh>
              <mesh position={[0, 0.24, 0]} material={MAT_GOLD} castShadow>
                <coneGeometry args={[0.15, 0.34, 8]} />
              </mesh>
              <mesh position={[-0.06, 0.04, 0.17]} material={MAT_EYE_RED}>
                <sphereGeometry args={[0.026, 6, 6]} />
              </mesh>
              <mesh position={[0.06, 0.04, 0.17]} material={MAT_EYE_RED}>
                <sphereGeometry args={[0.026, 6, 6]} />
              </mesh>
              {ravanaSideHeads.map((h, i) => (
                <group
                  key={i}
                  position={[h.x, h.y, h.z]}
                  rotation={[0, h.ry, 0]}
                  scale={0.62}
                >
                  <mesh material={MAT_MARAUDER_SKIN}>
                    <sphereGeometry args={[0.17, 8, 8]} />
                  </mesh>
                  <mesh position={[0, 0.22, 0]} material={MAT_GOLD}>
                    <coneGeometry args={[0.13, 0.28, 6]} />
                  </mesh>
                  <mesh position={[-0.05, 0.03, 0.15]} material={MAT_EYE_RED}>
                    <sphereGeometry args={[0.022, 5, 5]} />
                  </mesh>
                  <mesh position={[0.05, 0.03, 0.15]} material={MAT_EYE_RED}>
                    <sphereGeometry args={[0.022, 5, 5]} />
                  </mesh>
                </group>
              ))}
            </group>
            <group ref={rightArmRef} position={[-0.45, 1.48, 0]}>
              <mesh position={[0, -0.24, 0.12]} material={MAT_RAVANA_ARMOR}>
                <cylinderGeometry args={[0.075, 0.065, 0.48, 8]} />
              </mesh>
              <mesh position={[0, -0.45, 0.56]} rotation={[Math.PI / 2, 0, 0]} material={MAT_EYE_GOLD}>
                <boxGeometry args={[0.06, 1.2, 0.12]} />
              </mesh>
            </group>
          </group>
        )}
      </group>
    </group>
  );
};

interface EnemyRendererProps {
  enemyIds: number[];
  enemiesRef: React.MutableRefObject<ActiveEnemy[]>;
}

export const EnemyRenderer: React.FC<EnemyRendererProps> = ({
  enemyIds,
  enemiesRef,
}) => {
  return (
    <group>
      {enemyIds.map((id) => {
        const enemy = enemiesRef.current.find((e) => e.id === id);
        if (!enemy) return null;
        return (
          <SingleEnemyMesh key={id} enemy={enemy} enemiesRef={enemiesRef} />
        );
      })}
    </group>
  );
};
