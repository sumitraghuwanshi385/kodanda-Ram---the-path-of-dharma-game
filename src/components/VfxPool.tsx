import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { AstraType } from "../game/types";
import { getMandalaTexture, getSoftGlowTexture } from "../game/vfxShaders";

export interface ProjectileData {
  active: boolean;
  fromPlayer: boolean;
  astra: AstraType | "enemy_bolt" | "boss_meteor" | "fireball";
  position: THREE.Vector3;
  prevPosition: THREE.Vector3;
  velocity: THREE.Vector3;
  damage: number;
  aoeRadius: number;
  pierceLeft: number;
  life: number;
  maxLife: number;
  chargeRatio: number;
  color: THREE.Color;
}

export interface ParticleData {
  active: boolean;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  color: THREE.Color;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface ShockwaveData {
  active: boolean;
  position: THREE.Vector3;
  color: THREE.Color;
  maxRadius: number;
  life: number;
  maxLife: number;
  tiltX: number;
}

export const MAX_PROJECTILES = 72;
export const MAX_PARTICLES = 420;
export const MAX_SHOCKWAVES = 18;

export interface VfxController {
  projectiles: ProjectileData[];
  particles: ParticleData[];
  shockwaves: ShockwaveData[];
  spawnProjectile: (opts: {
    fromPlayer: boolean;
    astra: ProjectileData["astra"];
    origin: THREE.Vector3;
    direction: THREE.Vector3;
    speed: number;
    damage: number;
    aoeRadius: number;
    pierceLeft?: number;
    chargeRatio?: number;
    color: string;
    maxLife?: number;
  }) => void;
  spawnBurst: (
    origin: THREE.Vector3,
    colorHex: string,
    count: number,
    speed: number,
    size?: number,
    gravity?: number,
    life?: number
  ) => void;
  spawnShockwave: (
    origin: THREE.Vector3,
    colorHex: string,
    maxRadius: number,
    duration?: number,
    flat?: boolean
  ) => void;
}

export function createVfxController(): VfxController {
  const projectiles: ProjectileData[] = Array.from(
    { length: MAX_PROJECTILES },
    () => ({
      active: false,
      fromPlayer: true,
      astra: "kodanda",
      position: new THREE.Vector3(),
      prevPosition: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      damage: 0,
      aoeRadius: 0,
      pierceLeft: 0,
      life: 0,
      maxLife: 2,
      chargeRatio: 0,
      color: new THREE.Color("#fbbf24"),
    })
  );

  const particles: ParticleData[] = Array.from(
    { length: MAX_PARTICLES },
    () => ({
      active: false,
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      color: new THREE.Color("#fbbf24"),
      size: 0.15,
      life: 0,
      maxLife: 0.5,
      gravity: 6,
    })
  );

  const shockwaves: ShockwaveData[] = Array.from(
    { length: MAX_SHOCKWAVES },
    () => ({
      active: false,
      position: new THREE.Vector3(),
      color: new THREE.Color("#fbbf24"),
      maxRadius: 4,
      life: 0,
      maxLife: 0.45,
      tiltX: -Math.PI / 2,
    })
  );

  let pCursor = 0;
  let partCursor = 0;
  let waveCursor = 0;

  return {
    projectiles,
    particles,
    shockwaves,
    spawnProjectile(opts) {
      for (let i = 0; i < MAX_PROJECTILES; i++) {
        const idx = (pCursor + i) % MAX_PROJECTILES;
        const p = projectiles[idx];
        if (!p.active) {
          pCursor = (idx + 1) % MAX_PROJECTILES;
          p.active = true;
          p.fromPlayer = opts.fromPlayer;
          p.astra = opts.astra;
          p.position.copy(opts.origin);
          p.prevPosition.copy(opts.origin);
          p.velocity.copy(opts.direction).normalize().multiplyScalar(opts.speed);
          p.damage = opts.damage;
          p.aoeRadius = opts.aoeRadius;
          p.pierceLeft = opts.pierceLeft ?? 0;
          p.chargeRatio = opts.chargeRatio ?? 0;
          p.life = 0;
          p.maxLife = opts.maxLife ?? 2.6;
          p.color.set(opts.color);
          return;
        }
      }
    },
    spawnBurst(
      origin,
      colorHex,
      count,
      speed,
      size = 0.18,
      gravity = 5,
      life = 0.48
    ) {
      for (let c = 0; c < count; c++) {
        const idx = partCursor;
        partCursor = (partCursor + 1) % MAX_PARTICLES;
        const pt = particles[idx];
        pt.active = true;
        pt.position.copy(origin);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = speed * (0.4 + Math.random() * 0.8);
        pt.velocity.set(
          Math.sin(phi) * Math.cos(theta) * spd,
          Math.abs(Math.cos(phi)) * spd + speed * 0.25,
          Math.sin(phi) * Math.sin(theta) * spd
        );
        pt.color.set(colorHex);
        pt.size = size * (0.7 + Math.random() * 0.6);
        pt.life = 0;
        pt.maxLife = life * (0.75 + Math.random() * 0.5);
        pt.gravity = gravity;
      }
    },
    spawnShockwave(origin, colorHex, maxRadius, duration = 0.45, flat = true) {
      const idx = waveCursor;
      waveCursor = (waveCursor + 1) % MAX_SHOCKWAVES;
      const w = shockwaves[idx];
      w.active = true;
      w.position.copy(origin);
      if (flat) w.position.y = origin.y + 0.08;
      w.color.set(colorHex);
      w.maxRadius = maxRadius;
      w.life = 0;
      w.maxLife = duration;
      w.tiltX = flat ? -Math.PI / 2 : 0;
    },
  };
}

interface VfxPoolProps {
  vfxRef: React.MutableRefObject<VfxController>;
}

export const VfxPoolRenderer: React.FC<VfxPoolProps> = ({ vfxRef }) => {
  const projMeshRef = useRef<THREE.InstancedMesh>(null);
  const trailMeshRef = useRef<THREE.InstancedMesh>(null);
  const partMeshRef = useRef<THREE.InstancedMesh>(null);
  const shockRefs = useRef<Array<THREE.Mesh | null>>([]);

  const mandalaTex = useMemo(() => getMandalaTexture(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const dirVec = useMemo(() => new THREE.Vector3(), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);
  const initCol = useMemo(() => new THREE.Color("#ffffff"), []);

  // Pre-initialize instanceColor buffers on mount to avoid mid-game shader recompile hitches
  useEffect(() => {
    if (projMeshRef.current) {
      for (let i = 0; i < MAX_PROJECTILES; i++) {
        projMeshRef.current.setColorAt(i, initCol);
      }
      if (projMeshRef.current.instanceColor) {
        projMeshRef.current.instanceColor.needsUpdate = true;
      }
    }
    if (trailMeshRef.current) {
      for (let i = 0; i < MAX_PROJECTILES; i++) {
        trailMeshRef.current.setColorAt(i, initCol);
      }
      if (trailMeshRef.current.instanceColor) {
        trailMeshRef.current.instanceColor.needsUpdate = true;
      }
    }
    if (partMeshRef.current) {
      for (let i = 0; i < MAX_PARTICLES; i++) {
        partMeshRef.current.setColorAt(i, initCol);
      }
      if (partMeshRef.current.instanceColor) {
        partMeshRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [initCol]);

  const shockMats = useMemo(
    () =>
      Array.from(
        { length: MAX_SHOCKWAVES },
        () =>
          new THREE.MeshBasicMaterial({
            map: mandalaTex,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
      ),
    [mandalaTex]
  );

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const vfx = vfxRef.current;

    // 1. Update Projectiles & Glowing Arrow Ribbon Trails
    if (projMeshRef.current && trailMeshRef.current) {
      for (let i = 0; i < MAX_PROJECTILES; i++) {
        const p = vfx.projectiles[i];
        if (!p.active) {
          dummy.position.set(0, -999, 0);
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          projMeshRef.current.setMatrixAt(i, dummy.matrix);
          trailMeshRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }

        dummy.position.copy(p.position);
        dirVec.copy(p.velocity);
        if (dirVec.lengthSq() > 0.001) {
          dirVec.normalize();
          quat.setFromUnitVectors(upVec, dirVec);
          dummy.quaternion.copy(quat);
        }

        if (p.fromPlayer) {
          const thickness =
            p.astra === "brahmastra"
              ? 2.2
              : p.astra === "agneyastra" || p.astra === "vayuastra"
              ? 1.45
              : 1.05;
          dummy.scale.set(thickness, 1.45 + p.chargeRatio * 0.45, thickness);
        } else {
          const s =
            p.astra === "boss_meteor"
              ? 2.6
              : p.astra === "fireball"
              ? 2.0
              : 1.5;
          dummy.scale.set(s, s * 0.55, s);
        }

        dummy.updateMatrix();
        projMeshRef.current.setMatrixAt(i, dummy.matrix);
        projMeshRef.current.setColorAt(i, p.color);

        // Trailing luminous streak behind projectile (inspired by wawa-vfx trails)
        const trailLen = p.fromPlayer ? 2.8 + p.chargeRatio * 2.2 : 1.6;
        dummy.position
          .copy(p.position)
          .addScaledVector(dirVec, -trailLen * 0.55);
        dummy.scale.set(
          p.fromPlayer ? 0.85 : 0.7,
          trailLen,
          p.fromPlayer ? 0.85 : 0.7
        );
        dummy.updateMatrix();
        trailMeshRef.current.setMatrixAt(i, dummy.matrix);
        trailMeshRef.current.setColorAt(i, p.color);
      }

      projMeshRef.current.instanceMatrix.needsUpdate = true;
      trailMeshRef.current.instanceMatrix.needsUpdate = true;
      if (projMeshRef.current.instanceColor) {
        projMeshRef.current.instanceColor.needsUpdate = true;
      }
      if (trailMeshRef.current.instanceColor) {
        trailMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    // 2. Step & Render Pooled Particles
    if (partMeshRef.current) {
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const pt = vfx.particles[i];
        if (!pt.active) {
          dummy.position.set(0, -999, 0);
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          partMeshRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }

        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          pt.active = false;
          dummy.position.set(0, -999, 0);
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          partMeshRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }

        pt.velocity.y -= pt.gravity * dt;
        pt.position.addScaledVector(pt.velocity, dt);

        const t = pt.life / pt.maxLife;
        const scale = pt.size * (1 - t * 0.85);
        dummy.position.copy(pt.position);
        dummy.quaternion.identity();
        dummy.scale.setScalar(Math.max(0.001, scale));
        dummy.updateMatrix();
        partMeshRef.current.setMatrixAt(i, dummy.matrix);
        partMeshRef.current.setColorAt(i, pt.color);
      }
      partMeshRef.current.instanceMatrix.needsUpdate = true;
      if (partMeshRef.current.instanceColor) {
        partMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    // 3. Step & Render Sacred Mandala Shockwaves
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const w = vfx.shockwaves[i];
      const mesh = shockRefs.current[i];
      const mat = shockMats[i];
      if (!mesh) continue;

      if (!w.active) {
        mesh.visible = false;
        continue;
      }

      w.life += dt;
      if (w.life >= w.maxLife) {
        w.active = false;
        mesh.visible = false;
        continue;
      }

      const p = w.life / w.maxLife;
      const eased = 1 - Math.pow(1 - p, 2.5);
      const radius = 0.4 + eased * w.maxRadius;

      mesh.visible = true;
      mesh.position.copy(w.position);
      mesh.rotation.set(w.tiltX, 0, p * 2.2);
      mesh.scale.setScalar(radius);
      mat.color.copy(w.color);
      mat.opacity = (1 - p) * 0.9;
    }
  });

  return (
    <group>
      {/* Pooled Projectiles */}
      <instancedMesh
        ref={projMeshRef}
        args={[undefined, undefined, MAX_PROJECTILES]}
        frustumCulled={false}
      >
        <coneGeometry args={[0.08, 0.95, 6]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* Pooled Additive Arrow Ribbon Trails */}
      <instancedMesh
        ref={trailMeshRef}
        args={[undefined, undefined, MAX_PROJECTILES]}
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.045, 0.005, 1, 6]} />
        <meshBasicMaterial
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Pooled Additive Sparks / Embers / Water Splash / Trail Particles */}
      <instancedMesh
        ref={partMeshRef}
        args={[undefined, undefined, MAX_PARTICLES]}
        frustumCulled={false}
      >
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial
          map={glowTex}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Pooled Sacred Mandala Shockwaves */}
      {shockMats.map((mat, i) => (
        <mesh
          key={i}
          ref={(el) => {
            shockRefs.current[i] = el;
          }}
          material={mat}
          visible={false}
        >
          <planeGeometry args={[2, 2]} />
        </mesh>
      ))}
    </group>
  );
};
