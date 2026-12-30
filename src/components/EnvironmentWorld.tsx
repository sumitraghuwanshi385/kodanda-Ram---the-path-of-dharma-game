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

function createBarkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#4a3322";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 520; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 1.5 + Math.random() * 4.5;
    const h = 20 + Math.random() * 64;
    ctx.fillStyle =
      Math.random() > 0.5
        ? "rgba(20, 12, 7, 0.52)"
        : "rgba(162, 132, 96, 0.24)";
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  return tex;
}

function createRockTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#565952";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 700; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 2 + Math.random() * 10;
    ctx.fillStyle =
      Math.random() > 0.5
        ? "rgba(24, 27, 24, 0.36)"
        : "rgba(188, 196, 182, 0.2)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createFoliageClusterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 256);

  for (let i = 0; i < 140; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = Math.random() * 98;
    const x = 128 + Math.cos(angle) * rad;
    const y = 128 + Math.sin(angle) * rad;
    const rx = 10 + Math.random() * 18;
    const ry = 6 + Math.random() * 12;

    ctx.fillStyle =
      i % 4 === 0
        ? "rgba(168, 213, 118, 0.65)"
        : i % 2 === 0
        ? "rgba(86, 138, 68, 0.72)"
        : "rgba(46, 84, 45, 0.72)";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export const EnvironmentWorld: React.FC<EnvironmentWorldProps> = ({
  stage,
  beaconPos,
}) => {
  const trunksRef = useRef<THREE.InstancedMesh>(null);
  const canopiesRef = useRef<THREE.InstancedMesh>(null);
  const blossomTreesRef = useRef<THREE.InstancedMesh>(null);
  const bushesRef = useRef<THREE.InstancedMesh>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const wildflowersRef = useRef<THREE.InstancedMesh>(null);
  const stonesRef = useRef<THREE.InstancedMesh>(null);
  const fencePostsRef = useRef<THREE.InstancedMesh>(null);
  const fenceRailsRef = useRef<THREE.InstancedMesh>(null);
  const mountainsRef = useRef<THREE.InstancedMesh>(null);
  const beaconRingRef = useRef<THREE.Mesh>(null);

  const barkTex = useMemo(() => createBarkTexture(), []);
  const rockTex = useMemo(() => createRockTexture(), []);
  const foliageTex = useMemo(() => createFoliageClusterTexture(), []);

  useEffect(() => {
    return () => {
      barkTex.dispose();
      rockTex.dispose();
      foliageTex.dispose();
    };
  }, [barkTex, rockTex, foliageTex]);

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

  // Winding trail spline for fence rails & shore dock
  const trailPoints = useMemo(() => {
    const startX = stage.playerStart[0];
    const startZ = stage.playerStart[1];
    return [
      new THREE.Vector3(startX - 6, 0, startZ + 8),
      new THREE.Vector3(startX + 2, 0, startZ + 1),
      new THREE.Vector3(startX + 11, 0, startZ - 6),
      new THREE.Vector3(startX + 18, 0, startZ - 15),
    ];
  }, [stage.playerStart]);

  const terrainGeo = useMemo(() => {
    const size = stage.arenaRadius * 2 + 86;
    const segs = 128;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const colLow = new THREE.Color(stage.groundColor);
    const colHill = new THREE.Color(stage.groundHillColor);
    const colTrail = new THREE.Color("#6e583c");
    const colBank =
      stage.waterType === "lava"
        ? new THREE.Color("#451a12")
        : new THREE.Color("#5a5242");
    const colPeak =
      stage.id === "lanka"
        ? new THREE.Color("#331d1d")
        : stage.id === "kishkindha"
        ? new THREE.Color("#6b677d")
        : new THREE.Color("#576b59");
    const tmpCol = new THREE.Color();

    const curve = new THREE.CatmullRomCurve3(trailPoints);
    const sampledTrail = curve.getPoints(36);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z, stage);
      pos.setY(i, y);

      let minTrailDist = 999;
      for (let tIdx = 0; tIdx < sampledTrail.length; tIdx++) {
        const tp = sampledTrail[tIdx];
        const d = Math.hypot(x - tp.x, z - tp.z);
        if (d < minTrailDist) minTrailDist = d;
      }

      const riverDist = getRiverSignedDist(x, z, stage);
      if (riverDist < 1.8) {
        const t = Math.max(0, Math.min(1, (riverDist + 1.5) / 3.3));
        tmpCol.lerpColors(colBank, colLow, t);
      } else if (minTrailDist < 2.6 && stage.id !== "lanka") {
        const t = 1 - minTrailDist / 2.6;
        tmpCol.lerpColors(colHill, colTrail, t * 0.72);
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
  }, [stage, trailPoints]);

  const propsLayout = useMemo(() => {
    const trees: Array<{ x: number; y: number; z: number; h: number; r: number }> = [];
    const canopies: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
    const blossomTrees: Array<{ x: number; y: number; z: number; h: number; r: number }> = [];
    const bushes: Array<{ x: number; y: number; z: number; s: number }> = [];
    const grass: Array<{ x: number; y: number; z: number; h: number; rot: number; dry: boolean }> = [];
    const wildflowers: Array<{ x: number; y: number; z: number; s: number }> = [];
    const stones: Array<{
      x: number;
      y: number;
      z: number;
      rx: number;
      ry: number;
      rz: number;
      rot: number;
    }> = [];
    const fenceSegments: Array<{
      a: THREE.Vector3;
      b: THREE.Vector3;
      mid: THREE.Vector3;
      len: number;
      yaw: number;
    }> = [];
    const mountains: Array<{
      x: number;
      y: number;
      z: number;
      rx: number;
      ry: number;
      rz: number;
      rot: number;
    }> = [];

    // Distant jagged peak + rim skyline
    const mCount = 36;
    for (let i = 0; i < mCount; i++) {
      const a = (i / mCount) * Math.PI * 2;
      const dist = stage.arenaRadius + 26 + (i % 3) * 12;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      const isHeroPeak = i === 9;
      const h = stage.mountainHeight * (isHeroPeak ? 2.25 : 1.18 + ((i * 7) % 5) * 0.24);
      const w = isHeroPeak ? 26 : 16 + ((i * 11) % 9);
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

    // Forest trees + multi-cluster airy canopies
    const totalTrees = stage.id === "lanka" ? 36 : 92;
    for (let i = 0; i < totalTrees; i++) {
      const a = (i / totalTrees) * Math.PI * 2 + (i % 5) * 0.17;
      const ring = i < totalTrees * 0.45 ? 0 : 1;
      const dist =
        ring === 0
          ? stage.arenaRadius - 2 + (i % 4) * 4.5
          : 15 + ((i * 17) % Math.max(12, stage.arenaRadius - 18));
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      if (getRiverSignedDist(x, z, stage) < 4.2) continue;
      if (Math.hypot(x - stage.playerStart[0], z - stage.playerStart[1]) < 7) continue;

      const y = getTerrainHeight(x, z, stage);
      const h = 9.8 + ((i * 13) % 8);
      const r = 0.38 + ((i * 3) % 4) * 0.1;
      trees.push({ x, y, z, h, r });

      // 3 offset foliage clusters per tree for natural silhouette
      const offsets = [
        [0, h + 1.1, 0, r * 6.4, 3.6, r * 6.4],
        [r * 2.4, h - 0.3, r * 1.4, r * 4.5, 2.7, r * 4.5],
        [-r * 2.1, h + 0.3, -r * 1.8, r * 4.8, 2.9, r * 4.8],
      ];
      offsets.forEach(([ox, oy, oz, sx, sy, sz]) => {
        canopies.push({ x: x + ox, y: y + oy, z: z + oz, sx, sy, sz });
      });
    }

    // Distant pink/blossom-tinted forest band (matches reference image horizon accent)
    if (stage.id !== "lanka") {
      for (let i = 0; i < 42; i++) {
        const a = -0.9 + (i / 42) * 1.85;
        const dist = stage.arenaRadius + 10 + (i % 3) * 5;
        const x = Math.cos(a) * dist;
        const z = Math.sin(a) * dist - 18;
        const y = getTerrainHeight(x, z, stage);
        blossomTrees.push({
          x,
          y,
          z,
          h: 6.5 + (i % 4) * 1.8,
          r: 1.6 + (i % 3) * 0.45,
        });
      }
    }

    // Fence posts & rails along the trail
    const curve = new THREE.CatmullRomCurve3(trailPoints);
    const fSteps = 14;
    for (let i = 0; i < fSteps; i++) {
      const p1 = curve.getPoint(i / fSteps);
      const p2 = curve.getPoint((i + 1) / fSteps);
      const dir = new THREE.Vector3().subVectors(p2, p1).setY(0).normalize();
      const perp = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(2.4);

      const a = new THREE.Vector3(
        p1.x + perp.x,
        getTerrainHeight(p1.x + perp.x, p1.z + perp.z, stage),
        p1.z + perp.z
      );
      const b = new THREE.Vector3(
        p2.x + perp.x,
        getTerrainHeight(p2.x + perp.x, p2.z + perp.z, stage),
        p2.z + perp.z
      );
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      const len = a.distanceTo(b);
      const yaw = Math.atan2(b.x - a.x, b.z - a.z);
      fenceSegments.push({ a, b, mid, len, yaw });
    }

    const bushCount = stage.id === "lanka" ? 45 : 96;
    for (let i = 0; i < bushCount; i++) {
      const a = i * 2.39996;
      const r = 8 + Math.sqrt((i + 1) / bushCount) * (stage.arenaRadius - 4);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (getRiverSignedDist(x, z, stage) < 2.2) continue;
      const y = getTerrainHeight(x, z, stage);
      bushes.push({ x, y, z, s: 0.65 + ((i * 7) % 5) * 0.24 });
    }

    const grassCount = stage.id === "lanka" ? 190 : 560;
    for (let i = 0; i < grassCount; i++) {
      const a = i * 2.39996;
      const r = 3 + Math.sqrt((i + 1) / grassCount) * (stage.arenaRadius - 6);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (getRiverSignedDist(x, z, stage) < 1.6) continue;
      const y = getTerrainHeight(x, z, stage);
      grass.push({
        x,
        y,
        z,
        h: 0.68 + ((i * 11) % 7) * 0.15,
        rot: (i * 1.37) % (Math.PI * 2),
        dry: i % 3 === 0,
      });
    }

    for (let i = 0; i < 140; i++) {
      const a = i * 3.17;
      const r = 7 + ((i * 19) % Math.max(12, stage.arenaRadius - 12));
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (getRiverSignedDist(x, z, stage) < 2.5) continue;
      const y = getTerrainHeight(x, z, stage);
      wildflowers.push({ x, y, z, s: 0.16 + (i % 3) * 0.06 });
    }

    const stoneCount = stage.id === "lanka" ? 120 : 95;
    for (let i = 0; i < stoneCount; i++) {
      const a = i * 1.91;
      const r = 6 + ((i * 29) % Math.max(12, stage.arenaRadius - 10));
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (getRiverSignedDist(x, z, stage) < 1.4) continue;
      const y = getTerrainHeight(x, z, stage);
      const base = 0.5 + ((i * 5) % 6) * 0.28;
      stones.push({
        x,
        y,
        z,
        rx: base * 1.35,
        ry: base * 0.76,
        rz: base,
        rot: i * 0.8,
      });
    }

    return {
      trees,
      canopies,
      blossomTrees,
      bushes,
      grass,
      wildflowers,
      stones,
      fenceSegments,
      mountains,
    };
  }, [stage, trailPoints]);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (trunksRef.current) {
      propsLayout.trees.forEach((t, i) => {
        dummy.position.set(t.x, t.y + t.h * 0.45, t.z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(t.r, t.h, t.r);
        dummy.updateMatrix();
        trunksRef.current!.setMatrixAt(i, dummy.matrix);
      });
      trunksRef.current.instanceMatrix.needsUpdate = true;
    }

    if (canopiesRef.current) {
      propsLayout.canopies.forEach((c, i) => {
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(0.12 * (i % 3), i * 1.1, -0.08 * (i % 2));
        dummy.scale.set(c.sx, c.sy, c.sz);
        dummy.updateMatrix();
        canopiesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      canopiesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (blossomTreesRef.current) {
      propsLayout.blossomTrees.forEach((b, i) => {
        dummy.position.set(b.x, b.y + b.h * 0.55, b.z);
        dummy.rotation.set(0, i * 0.5, 0);
        dummy.scale.set(b.r, b.h, b.r);
        dummy.updateMatrix();
        blossomTreesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      blossomTreesRef.current.instanceMatrix.needsUpdate = true;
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

    if (wildflowersRef.current) {
      propsLayout.wildflowers.forEach((w, i) => {
        dummy.position.set(w.x, w.y + w.s * 0.6, w.z);
        dummy.rotation.set(0, i, 0);
        dummy.scale.setScalar(w.s);
        dummy.updateMatrix();
        wildflowersRef.current!.setMatrixAt(i, dummy.matrix);
      });
      wildflowersRef.current.instanceMatrix.needsUpdate = true;
    }

    if (stonesRef.current) {
      propsLayout.stones.forEach((st, i) => {
        dummy.position.set(st.x, st.y + st.ry * 0.25, st.z);
        dummy.rotation.set(0.15, st.rot, -0.1);
        dummy.scale.set(st.rx, st.ry, st.rz);
        dummy.updateMatrix();
        stonesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      stonesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (fencePostsRef.current && fenceRailsRef.current && stage.id !== "lanka") {
      propsLayout.fenceSegments.forEach((seg, i) => {
        dummy.position.set(seg.a.x, seg.a.y + 0.55, seg.a.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.14, 1.15, 0.14);
        dummy.updateMatrix();
        fencePostsRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(seg.mid.x, seg.mid.y + 0.82, seg.mid.z);
        dummy.rotation.set(0, seg.yaw, 0);
        dummy.scale.set(seg.len + 0.15, 0.11, 0.11);
        dummy.updateMatrix();
        fenceRailsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      fencePostsRef.current.instanceMatrix.needsUpdate = true;
      fenceRailsRef.current.instanceMatrix.needsUpdate = true;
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
  }, [propsLayout, stage.id]);

  const grassDummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    godRayMat.uniforms.uTime.value = t;
    waterMat.uniforms.uTime.value = t;
    beaconMat.uniforms.uTime.value = t;
    if (beaconRingRef.current) {
      beaconRingRef.current.rotation.z = t * 1.2;
    }

    if (grassRef.current) {
      const list = propsLayout.grass;
      for (let i = 0; i < list.length; i++) {
        const g = list[i];
        const sway = Math.sin(t * 2.1 + g.x * 0.28 + g.z * 0.22) * 0.14;
        grassDummy.position.set(g.x, g.y + g.h * 0.45, g.z);
        grassDummy.rotation.set(sway, g.rot, sway * 0.65);
        grassDummy.scale.set(0.32, g.h, 0.32);
        grassDummy.updateMatrix();
        grassRef.current.setMatrixAt(i, grassDummy.matrix);
      }
      grassRef.current.instanceMatrix.needsUpdate = true;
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

  const jugnuuColor =
    stage.id === "lanka"
      ? "#fb923c"
      : stage.id === "kishkindha"
      ? "#bef264"
      : "#fde047";

  return (
    <group>
      <fogExp2 attach="fog" args={[stage.fogColor, stage.fogDensity * 0.72]} />
      <ambientLight color={stage.ambientColor} intensity={stage.ambientIntensity * 1.18} />
      <hemisphereLight color="#dbeafe" groundColor={stage.groundHillColor} intensity={0.96} />
      <directionalLight
        position={[30, 44, -26]}
        color={stage.sunColor}
        intensity={stage.sunIntensity * 1.12}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={2}
        shadow-camera-far={135}
        shadow-camera-left={-58}
        shadow-camera-right={58}
        shadow-camera-top={58}
        shadow-camera-bottom={-58}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-28, 18, 24]} color="#fde68a" intensity={0.42} />

      {/* Sky Dome + Distant Pale Celestial Orb */}
      <mesh material={skyMat}>
        <sphereGeometry args={[185, 24, 16]} />
      </mesh>
      {stage.id !== "lanka" && (
        <mesh position={[-35, 58, -145]}>
          <sphereGeometry args={[24, 24, 24]} />
          <meshBasicMaterial color="#dbeafe" transparent opacity={0.45} fog={false} />
        </mesh>
      )}

      {/* Sculpted Freestyle Terrain */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial vertexColors map={floorTex} roughness={0.86} metalness={0.05} />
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
      <instancedMesh ref={mountainsRef} args={[undefined, undefined, propsLayout.mountains.length]}>
        <coneGeometry args={[1, 1, 7]} />
        <meshStandardMaterial
          map={rockTex}
          color={
            stage.id === "lanka"
              ? "#4a2420"
              : stage.id === "kishkindha"
              ? "#615b78"
              : "#4d6155"
          }
          roughness={0.9}
          flatShading
        />
      </instancedMesh>

      {/* Trail Wooden Fences */}
      {stage.id !== "lanka" && propsLayout.fenceSegments.length > 0 && (
        <>
          <instancedMesh ref={fencePostsRef} args={[undefined, undefined, propsLayout.fenceSegments.length]} castShadow>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial map={barkTex} color="#5c4028" roughness={0.92} />
          </instancedMesh>
          <instancedMesh ref={fenceRailsRef} args={[undefined, undefined, propsLayout.fenceSegments.length]} castShadow>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial map={barkTex} color="#6b4a2e" roughness={0.88} />
          </instancedMesh>
        </>
      )}

      {/* Jumpable Platforms, Bridges, Stepping Stones & Boulders */}
      {stage.platforms.map((p, idx) => {
        const baseGround = getTerrainHeight(p.x, p.z, stage);
        if (p.kind === "bridge") {
          const w = p.sizeX ?? 12;
          const d = p.sizeZ ?? 3.5;
          return (
            <group key={idx} position={[p.x, p.height, p.z]} rotation={[0, p.rotY ?? 0, 0]}>
              <mesh position={[0, -0.18, 0]} receiveShadow castShadow>
                <boxGeometry args={[w, 0.36, d]} />
                <meshStandardMaterial map={barkTex} color={stage.id === "lanka" ? "#5a2f2a" : "#7c5230"} roughness={0.82} />
              </mesh>
              <mesh position={[0, 0.32, d * 0.46]} castShadow>
                <boxGeometry args={[w, 0.22, 0.16]} />
                <meshStandardMaterial color={stage.accentColor} roughness={0.48} />
              </mesh>
              <mesh position={[0, 0.32, -d * 0.46]} castShadow>
                <boxGeometry args={[w, 0.22, 0.16]} />
                <meshStandardMaterial color={stage.accentColor} roughness={0.48} />
              </mesh>
            </group>
          );
        }

        if (p.kind === "stepping_stone") {
          const totalH = p.height - baseGround + 0.6;
          return (
            <mesh key={idx} position={[p.x, p.height - totalH * 0.5, p.z]} receiveShadow castShadow>
              <cylinderGeometry args={[p.radius, p.radius * 1.18, totalH, 8]} />
              <meshStandardMaterial map={rockTex} color={stage.id === "lanka" ? "#453030" : "#7a756d"} roughness={0.88} flatShading />
            </mesh>
          );
        }

        if (p.kind === "pillar") {
          const totalH = Math.max(1.2, p.height - baseGround + 0.6);
          return (
            <group key={idx} position={[p.x, p.height, p.z]}>
              <mesh position={[0, -totalH * 0.5, 0]} receiveShadow castShadow>
                <cylinderGeometry args={[p.radius * 0.94, p.radius * 1.08, totalH, 8]} />
                <meshStandardMaterial map={rockTex} color={stage.id === "lanka" ? "#54332b" : "#6c6560"} roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[p.radius * 0.65, p.radius * 0.88, 16]} />
                <meshBasicMaterial color={stage.accentColor} transparent opacity={0.55} />
              </mesh>
            </group>
          );
        }

        const totalH = Math.max(1.0, p.height - baseGround + 0.5);
        return (
          <mesh key={idx} position={[p.x, p.height - totalH * 0.48, p.z]} receiveShadow castShadow>
            <cylinderGeometry args={[p.radius * 0.88, p.radius * 1.18, totalH, 7]} />
            <meshStandardMaterial map={rockTex} color={stage.id === "lanka" ? "#4a3333" : "#636d5c"} roughness={0.9} flatShading />
          </mesh>
        );
      })}

      {/* Scattered Natural Stones */}
      {propsLayout.stones.length > 0 && (
        <instancedMesh ref={stonesRef} args={[undefined, undefined, propsLayout.stones.length]} receiveShadow castShadow>
          <dodecahedronGeometry args={[0.8, 0]} />
          <meshStandardMaterial map={rockTex} color={stage.id === "lanka" ? "#4b2c27" : "#6f7768"} roughness={0.9} flatShading />
        </instancedMesh>
      )}

      {/* Textured Trees + Layered Foliage Clusters */}
      {propsLayout.trees.length > 0 && (
        <>
          <instancedMesh ref={trunksRef} args={[undefined, undefined, propsLayout.trees.length]} castShadow>
            <cylinderGeometry args={[0.52, 0.98, 1, 8]} />
            <meshStandardMaterial map={barkTex} color={stage.id === "lanka" ? "#3b231e" : "#6b462b"} roughness={0.88} />
          </instancedMesh>
          <instancedMesh ref={canopiesRef} args={[undefined, undefined, propsLayout.canopies.length]} castShadow>
            <dodecahedronGeometry args={[1, 1]} />
            <meshStandardMaterial
              map={foliageTex}
              color={
                stage.id === "dandaka"
                  ? "#5a9c46"
                  : stage.id === "kishkindha"
                  ? "#4c6b7a"
                  : "#6b2b20"
              }
              roughness={0.82}
              flatShading
            />
          </instancedMesh>
        </>
      )}

      {/* Distant Blossom / Pink Forest Band */}
      {propsLayout.blossomTrees.length > 0 && (
        <instancedMesh ref={blossomTreesRef} args={[undefined, undefined, propsLayout.blossomTrees.length]}>
          <coneGeometry args={[1, 1, 6]} />
          <meshStandardMaterial color="#d4739a" roughness={0.88} flatShading />
        </instancedMesh>
      )}

      {/* Jungle Ferns & Bushes */}
      {propsLayout.bushes.length > 0 && (
        <instancedMesh ref={bushesRef} args={[undefined, undefined, propsLayout.bushes.length]}>
          <dodecahedronGeometry args={[0.75, 0]} />
          <meshStandardMaterial
            color={
              stage.id === "dandaka"
                ? "#4f8c3d"
                : stage.id === "kishkindha"
                ? "#4a6b7c"
                : "#6e3124"
            }
            roughness={0.86}
            flatShading
          />
        </instancedMesh>
      )}

      {/* Blue/Cyan Wildflower Accents */}
      {stage.id !== "lanka" && propsLayout.wildflowers.length > 0 && (
        <instancedMesh ref={wildflowersRef} args={[undefined, undefined, propsLayout.wildflowers.length]}>
          <octahedronGeometry args={[1, 0]} />
          <meshBasicMaterial color="#7dd3fc" />
        </instancedMesh>
      )}

      {/* Swaying Instanced Grass Tufts */}
      {propsLayout.grass.length > 0 && (
        <instancedMesh ref={grassRef} args={[undefined, undefined, propsLayout.grass.length]}>
          <coneGeometry args={[0.26, 1, 4]} />
          <meshStandardMaterial
            color={
              stage.id === "dandaka"
                ? "#8b9b49"
                : stage.id === "kishkindha"
                ? "#6d8f73"
                : "#8c4a27"
            }
            roughness={0.8}
          />
        </instancedMesh>
      )}

      {/* Active Dharma Quest Beacon */}
      {beaconPos && (
        <group position={[beaconPos[0], beaconY, beaconPos[1]]}>
          <mesh position={[0, 14, 0]} material={beaconMat}>
            <cylinderGeometry args={[1.3, 2.2, 28, 16, 1, true]} />
          </mesh>
          <mesh ref={beaconRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]}>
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
          <mesh key={i} position={ray.pos} rotation={ray.rot} material={godRayMat}>
            <cylinderGeometry args={[1.8, 5.8, 30, 14, 1, true]} />
          </mesh>
        ))}

      {/* Ground-Level Jugnuu (Fireflies) */}
      <Sparkles
        count={stage.id === "lanka" ? 130 : 165}
        scale={[stage.arenaRadius * 1.45, 3.6, stage.arenaRadius * 1.45]}
        position={[0, 1.8, 0]}
        size={stage.id === "lanka" ? 3.2 : 3.8}
        speed={0.45}
        color={jugnuuColor}
        opacity={0.92}
      />

      {/* High Canopy Motes / Embers */}
      <Sparkles
        count={stage.id === "lanka" ? 110 : 80}
        scale={[stage.arenaRadius * 1.7, 13, stage.arenaRadius * 1.7]}
        position={[0, 6.5, 0]}
        size={stage.id === "lanka" ? 3.4 : 2.3}
        speed={stage.id === "lanka" ? 0.78 : 0.3}
        color={stage.accentColor}
        opacity={0.68}
      />
    </group>
  );
};
