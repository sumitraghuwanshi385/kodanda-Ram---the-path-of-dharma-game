import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { StageConfig } from "../game/types";
import {
  getRiverSignedDist,
  getTerrainHeight,
  WATER_SURFACE_Y,
} from "../game/terrain";
import {
  createBeaconBeamMaterial,
  createGodRayMaterial,
  createSkyDomeMaterial,
  createStylizedWaterMaterial,
  getArenaFloorTexture,
  getMandalaTexture,
} from "../game/vfxShaders";

interface EnvironmentWorldProps {
  stage: StageConfig;
  beaconPos: [number, number] | null;
}

export const EnvironmentWorld: React.FC<EnvironmentWorldProps> = ({
  stage,
  beaconPos,
}) => {
  const trunksRef = useRef<THREE.InstancedMesh>(null);
  const canopiesRef = useRef<THREE.InstancedMesh>(null);
  const bushesRef = useRef<THREE.InstancedMesh>(null);
  const mountainsRef = useRef<THREE.InstancedMesh>(null);
  const beaconRingRef = useRef<THREE.Mesh>(null);

  const skyMat = useMemo(
    () => createSkyDomeMaterial(stage.skyTop, stage.skyBottom, stage.sunColor),
    [stage.skyTop, stage.skyBottom, stage.sunColor]
  );

  const godRayMat = useMemo(
    () => createGodRayMaterial(stage.sunColor),
    [stage.sunColor]
  );

  const waterMat = useMemo(
    () => createStylizedWaterMaterial(stage.waterType),
    [stage.waterType]
  );

  const beaconMat = useMemo(
    () => createBeaconBeamMaterial(stage.accentColor),
    [stage.accentColor]
  );

  const floorTex = useMemo(() => getArenaFloorTexture(), []);
  const mandalaTex = useMemo(() => getMandalaTexture(), []);

  // Build vertex-colored sculpted terrain geometry matching physics heightmap
  const terrainGeo = useMemo(() => {
    const size = stage.arenaRadius * 2 + 76;
    const segs = 112;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const colLow = new THREE.Color(stage.groundColor);
    const colHill = new THREE.Color(stage.groundHillColor);
    const colBank =
      stage.waterType === "lava"
        ? new THREE.Color("#451a12")
        : new THREE.Color("#6b5b43");
    const colPeak =
      stage.id === "lanka"
        ? new THREE.Color("#1f1414")
        : stage.id === "kishkindha"
        ? new THREE.Color("#57534e")
        : new THREE.Color("#3b4436");
    const tmpCol = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z, stage);
      pos.setY(i, y);

      const riverDist = getRiverSignedDist(x, z, stage);
      if (riverDist < 1.8) {
        const t = Math.max(0, Math.min(1, (riverDist + 1.5) / 3.3));
        tmpCol.lerpColors(colBank, colLow, t);
      } else if (y > 4.2) {
        const t = Math.min(1, (y - 4.2) / 10);
        tmpCol.lerpColors(colHill, colPeak, t);
      } else {
        const t = Math.max(0, Math.min(1, (y + 0.3) / 3.2));
        tmpCol.lerpColors(colLow, colHill, t);
      }

      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [stage]);

  // Procedural junglee trees, ferns/bushes, and distant mountain peaks
  const propsLayout = useMemo(() => {
    const trees: Array<{ x: number; y: number; z: number; h: number; r: number }> = [];
    const bushes: Array<{ x: number; y: number; z: number; s: number }> = [];
    const mountains: Array<{
      x: number;
      y: number;
      z: number;
      rx: number;
      ry: number;
      rz: number;
      rot: number;
    }> = [];

    // Outer mountain skyline ring
    const mCount = 34;
    for (let i = 0; i < mCount; i++) {
      const a = (i / mCount) * Math.PI * 2;
      const dist = stage.arenaRadius + 24 + (i % 3) * 11;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      const h = stage.mountainHeight * (1.2 + ((i * 7) % 5) * 0.25);
      const w = 16 + ((i * 11) % 9);
      mountains.push({
        x,
        y: getTerrainHeight(x, z, stage) * 0.3 + h * 0.36,
        z,
        rx: w,
        ry: h,
        rz: w * (0.85 + (i % 3) * 0.15),
        rot: i * 0.9,
      });
    }

    // Inner & perimeter junglee trees (avoid river channel & center clearings)
    const totalTrees = stage.id === "lanka" ? 32 : 84;
    for (let i = 0; i < totalTrees; i++) {
      const a = (i / totalTrees) * Math.PI * 2 + (i % 5) * 0.17;
      const ring = i < totalTrees * 0.45 ? 0 : 1;
      const dist =
        ring === 0
          ? stage.arenaRadius - 2 + (i % 4) * 4.5
          : 15 + ((i * 17) % Math.max(12, stage.arenaRadius - 18));
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      if (getRiverSignedDist(x, z, stage) < 4.0) continue;
      if (Math.hypot(x - stage.playerStart[0], z - stage.playerStart[1]) < 7) continue;

      const y = getTerrainHeight(x, z, stage);
      trees.push({
        x,
        y,
        z,
        h: 9.5 + ((i * 13) % 8),
        r: 0.42 + ((i * 3) % 4) * 0.12,
      });
    }

    // Dense jungle ferns / shrubs / rocky clusters
    const bushCount = stage.id === "lanka" ? 45 : 95;
    for (let i = 0; i < bushCount; i++) {
      const a = i * 2.39996; // golden angle spiral
      const r = 8 + Math.sqrt((i + 1) / bushCount) * (stage.arenaRadius - 4);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (getRiverSignedDist(x, z, stage) < 2.2) continue;
      const y = getTerrainHeight(x, z, stage);
      bushes.push({
        x,
        y,
        z,
        s: 0.65 + ((i * 7) % 5) * 0.24,
      });
    }

    return { trees, bushes, mountains };
  }, [stage]);

  // Populate InstancedMeshes when stage changes
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (trunksRef.current && canopiesRef.current) {
      propsLayout.trees.forEach((t, i) => {
        dummy.position.set(t.x, t.y + t.h * 0.45, t.z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(t.r, t.h, t.r);
        dummy.updateMatrix();
        trunksRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, t.y + t.h + 1.2, t.z);
        dummy.scale.set(t.r * 5.6, 4.4, t.r * 5.6);
        dummy.updateMatrix();
        canopiesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      trunksRef.current.instanceMatrix.needsUpdate = true;
      canopiesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (bushesRef.current) {
      propsLayout.bushes.forEach((b, i) => {
        dummy.position.set(b.x, b.y + b.s * 0.35, b.z);
        dummy.rotation.set(0, i * 1.1, 0);
        dummy.scale.set(b.s * 1.25, b.s * 0.85, b.s * 1.25);
        dummy.updateMatrix();
        bushesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bushesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (mountainsRef.current) {
      propsLayout.mountains.forEach((m, i) => {
        dummy.position.set(m.x, m.y, m.z);
        dummy.rotation.set(0, m.rot, 0);
        dummy.scale.set(m.rx, m.ry, m.rz);
        dummy.updateMatrix();
        mountainsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      mountainsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [propsLayout]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    godRayMat.uniforms.uTime.value = t;
    waterMat.uniforms.uTime.value = t;
    beaconMat.uniforms.uTime.value = t;
    if (beaconRingRef.current) {
      beaconRingRef.current.rotation.z = t * 1.2;
    }
  });

  const godRays = useMemo(
    () => [
      { pos: [-16, 13, -16] as [number, number, number], rot: [0.22, 0, -0.28] as [number, number, number] },
      { pos: [18, 14, -12] as [number, number, number], rot: [0.2, 0, -0.3] as [number, number, number] },
      { pos: [-10, 14, 16] as [number, number, number], rot: [0.24, 0, -0.26] as [number, number, number] },
      { pos: [14, 13, 18] as [number, number, number], rot: [0.22, 0, -0.28] as [number, number, number] },
    ],
    []
  );

  const beaconY = beaconPos
    ? getTerrainHeight(beaconPos[0], beaconPos[1], stage)
    : 0;

  return (
    <group>
      {/* Atmospheric Fog & Lighting */}
      <fogExp2 attach="fog" args={[stage.fogColor, stage.fogDensity]} />
      <ambientLight color={stage.ambientColor} intensity={stage.ambientIntensity} />
      <hemisphereLight
        color={stage.sunColor}
        groundColor={stage.groundColor}
        intensity={0.62}
      />
      <directionalLight
        position={[30, 44, -26]}
        color={stage.sunColor}
        intensity={stage.sunIntensity}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={2}
        shadow-camera-far={130}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
        shadow-bias={-0.0005}
      />

      {/* Sky Dome */}
      <mesh material={skyMat}>
        <sphereGeometry args={[185, 24, 16]} />
      </mesh>

      {/* Sculpted Freestyle Terrain */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={floorTex}
          roughness={0.92}
          metalness={0.04}
        />
      </mesh>

      {/* Stylized Flowing River / Rapids / Molten Moat */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, WATER_SURFACE_Y, 0]}
        material={waterMat}
      >
        <planeGeometry args={[stage.arenaRadius * 2 + 50, stage.arenaRadius * 2 + 50, 48, 48]} />
      </mesh>

      {/* Towering 3D Mountain Peaks Ring */}
      <instancedMesh
        ref={mountainsRef}
        args={[undefined, undefined, propsLayout.mountains.length]}
      >
        <coneGeometry args={[1, 1, 6]} />
        <meshStandardMaterial
          color={
            stage.id === "lanka"
              ? "#291515"
              : stage.id === "kishkindha"
              ? "#3b384d"
              : "#243428"
          }
          roughness={0.95}
          flatShading
        />
      </instancedMesh>

      {/* Jumpable Platforms, Bridges, Stepping Stones & Boulders */}
      {stage.platforms.map((p, idx) => {
        const baseGround = getTerrainHeight(p.x, p.z, stage);
        if (p.kind === "bridge") {
          const w = p.sizeX ?? 12;
          const d = p.sizeZ ?? 3.5;
          return (
            <group
              key={idx}
              position={[p.x, p.height, p.z]}
              rotation={[0, p.rotY ?? 0, 0]}
            >
              {/* Bridge Deck */}
              <mesh position={[0, -0.18, 0]} receiveShadow castShadow>
                <boxGeometry args={[w, 0.36, d]} />
                <meshStandardMaterial
                  color={stage.id === "lanka" ? "#3f201d" : "#6b4423"}
                  roughness={0.85}
                />
              </mesh>
              {/* Side Railings */}
              <mesh position={[0, 0.32, d * 0.46]} castShadow>
                <boxGeometry args={[w, 0.22, 0.16]} />
                <meshStandardMaterial color={stage.accentColor} roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.32, -d * 0.46]} castShadow>
                <boxGeometry args={[w, 0.22, 0.16]} />
                <meshStandardMaterial color={stage.accentColor} roughness={0.5} />
              </mesh>
            </group>
          );
        }

        if (p.kind === "stepping_stone") {
          const totalH = p.height - baseGround + 0.6;
          return (
            <mesh
              key={idx}
              position={[p.x, p.height - totalH * 0.5, p.z]}
              receiveShadow
              castShadow
            >
              <cylinderGeometry args={[p.radius, p.radius * 1.18, totalH, 8]} />
              <meshStandardMaterial
                color={stage.id === "lanka" ? "#271b1c" : "#64615b"}
                roughness={0.9}
                flatShading
              />
            </mesh>
          );
        }

        if (p.kind === "pillar") {
          const totalH = Math.max(1.2, p.height - baseGround + 0.6);
          return (
            <group key={idx} position={[p.x, p.height, p.z]}>
              <mesh position={[0, -totalH * 0.5, 0]} receiveShadow castShadow>
                <cylinderGeometry args={[p.radius * 0.94, p.radius * 1.08, totalH, 8]} />
                <meshStandardMaterial
                  color={stage.id === "lanka" ? "#3b231e" : "#524c48"}
                  roughness={0.82}
                />
              </mesh>
              <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[p.radius * 0.65, p.radius * 0.88, 16]} />
                <meshBasicMaterial color={stage.accentColor} transparent opacity={0.55} />
              </mesh>
            </group>
          );
        }

        // Default: Rugged jumpable boulder
        const totalH = Math.max(1.0, p.height - baseGround + 0.5);
        return (
          <mesh
            key={idx}
            position={[p.x, p.height - totalH * 0.48, p.z]}
            receiveShadow
            castShadow
          >
            <cylinderGeometry args={[p.radius * 0.88, p.radius * 1.18, totalH, 7]} />
            <meshStandardMaterial
              color={stage.id === "lanka" ? "#322222" : "#4b5246"}
              roughness={0.92}
              flatShading
            />
          </mesh>
        );
      })}

      {/* Junglee Trees (Dandaka, Kishkindha, and charred Lanka trees) */}
      {propsLayout.trees.length > 0 && (
        <>
          <instancedMesh
            ref={trunksRef}
            args={[undefined, undefined, propsLayout.trees.length]}
            castShadow
          >
            <cylinderGeometry args={[0.55, 1.0, 1, 7]} />
            <meshStandardMaterial
              color={stage.id === "lanka" ? "#261714" : "#3f2716"}
              roughness={0.92}
            />
          </instancedMesh>
          <instancedMesh
            ref={canopiesRef}
            args={[undefined, undefined, propsLayout.trees.length]}
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={
                stage.id === "dandaka"
                  ? "#1d4221"
                  : stage.id === "kishkindha"
                  ? "#233044"
                  : "#3b1712"
              }
              roughness={0.86}
              flatShading
            />
          </instancedMesh>
        </>
      )}

      {/* Jungle Ferns & Bushes */}
      {propsLayout.bushes.length > 0 && (
        <instancedMesh
          ref={bushesRef}
          args={[undefined, undefined, propsLayout.bushes.length]}
        >
          <dodecahedronGeometry args={[0.75, 0]} />
          <meshStandardMaterial
            color={
              stage.id === "dandaka"
                ? "#27582a"
                : stage.id === "kishkindha"
                ? "#2e4152"
                : "#4a1f16"
            }
            roughness={0.9}
            flatShading
          />
        </instancedMesh>
      )}

      {/* Active Dharma Quest Beacon (for reach_zone tasks) */}
      {beaconPos && (
        <group position={[beaconPos[0], beaconY, beaconPos[1]]}>
          <mesh position={[0, 14, 0]} material={beaconMat}>
            <cylinderGeometry args={[1.3, 2.2, 28, 16, 1, true]} />
          </mesh>
          <mesh
            ref={beaconRingRef}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.14, 0]}
          >
            <planeGeometry args={[8.5, 8.5]} />
            <meshBasicMaterial
              map={mandalaTex}
              color={stage.accentColor}
              transparent
              opacity={0.85}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* Volumetric Sunbeams / God-Rays */}
      {stage.id === "dandaka" &&
        godRays.map((ray, i) => (
          <mesh
            key={i}
            position={ray.pos}
            rotation={ray.rot}
            material={godRayMat}
          >
            <cylinderGeometry args={[1.8, 5.8, 30, 14, 1, true]} />
          </mesh>
        ))}

      {/* Ambient Fireflies / Twilight Motes / Lanka Embers */}
      <Sparkles
        count={stage.id === "lanka" ? 110 : 90}
        scale={[stage.arenaRadius * 1.7, 14, stage.arenaRadius * 1.7]}
        position={[0, 5.5, 0]}
        size={stage.id === "lanka" ? 3.5 : 2.6}
        speed={stage.id === "lanka" ? 0.75 : 0.35}
        color={stage.accentColor}
        opacity={0.72}
      />
    </group>
  );
};
