import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ASTRA_CONFIG, AstraType, PlayerActionAnim } from "../game/types";
import { createDharmicShieldMaterial, getSoftGlowTexture } from "../game/vfxShaders";

export interface RamaRenderState {
  position: THREE.Vector3;
  yaw: number;
  aimPitch: number;
  speedRatio: number; // 0..1
  moveForward: number; // -1..1
  moveStrafe: number; // -1..1
  isAiming: boolean;
  drawCharge: number; // 0..1
  activeAstra: AstraType;
  action: PlayerActionAnim;
  actionTimer: number;
  isParrying: boolean;
  isDashing: boolean;
  invulnTimer: number;
}

interface RamaAvatarProps {
  stateRef: React.MutableRefObject<RamaRenderState>;
}

const SKIN_MAT = new THREE.MeshStandardMaterial({
  color: "#d6a07e",
  roughness: 0.62,
  metalness: 0.04,
});

const HAIR_MAT = new THREE.MeshStandardMaterial({
  color: "#1b1412",
  roughness: 0.78,
  metalness: 0.05,
});

const DHOTI_MAT = new THREE.MeshStandardMaterial({
  color: "#d9841e",
  roughness: 0.72,
  metalness: 0.04,
});

const DHOTI_TRIM_MAT = new THREE.MeshStandardMaterial({
  color: "#9a271b",
  roughness: 0.65,
  metalness: 0.08,
});

const SASH_MAT = new THREE.MeshStandardMaterial({
  color: "#c2591b",
  roughness: 0.68,
  metalness: 0.05,
});

const LEATHER_MAT = new THREE.MeshStandardMaterial({
  color: "#5c3720",
  roughness: 0.75,
  metalness: 0.08,
});

const RUDRAKSHA_MAT = new THREE.MeshStandardMaterial({
  color: "#4a2414",
  roughness: 0.82,
  metalness: 0.05,
});

const GOLD_MAT = new THREE.MeshStandardMaterial({
  color: "#e6b43c",
  roughness: 0.3,
  metalness: 0.82,
});

const BOW_WOOD_MAT = new THREE.MeshStandardMaterial({
  color: "#6b3e1b",
  roughness: 0.48,
  metalness: 0.14,
});

const WHITE_MAT = new THREE.MeshStandardMaterial({
  color: "#f8fafc",
  roughness: 0.4,
});

const VERMILION_MAT = new THREE.MeshStandardMaterial({
  color: "#dc2626",
  roughness: 0.45,
});

const DARK_EYE_MAT = new THREE.MeshStandardMaterial({
  color: "#1a110d",
  roughness: 0.25,
});

// Helper component for Rudraksha bead ring
const RudrakshaRing: React.FC<{
  radius: number;
  count: number;
  beadRadius?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
}> = ({ radius, count, beadRadius = 0.017, position, rotation }) => {
  const beads = useMemo(() => {
    const arr: Array<[number, number, number]> = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      arr.push([Math.cos(a) * radius, 0, Math.sin(a) * radius]);
    }
    return arr;
  }, [radius, count]);

  return (
    <group position={position} rotation={rotation}>
      {beads.map((pos, idx) => (
        <mesh key={idx} position={pos} material={RUDRAKSHA_MAT} castShadow>
          <sphereGeometry args={[beadRadius, 7, 6]} />
        </mesh>
      ))}
    </group>
  );
};

export const RamaAvatar: React.FC<RamaAvatarProps> = ({ stateRef }) => {
  const rootRef = useRef<THREE.Group>(null);
  const pelvisRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  const leftShoulderRef = useRef<THREE.Group>(null);
  const leftElbowRef = useRef<THREE.Group>(null);
  const rightShoulderRef = useRef<THREE.Group>(null);
  const rightElbowRef = useRef<THREE.Group>(null);

  const leftHipRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightHipRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);

  const dhotiFrontRef = useRef<THREE.Mesh>(null);
  const sashTailRef = useRef<THREE.Mesh>(null);

  const bowGroupRef = useRef<THREE.Group>(null);
  const stringTopTipRef = useRef<THREE.Object3D>(null);
  const stringBotTipRef = useRef<THREE.Object3D>(null);
  const rightHandAnchorRef = useRef<THREE.Object3D>(null);
  const stringLineRef = useRef<THREE.Line | null>(null);
  const nockedArrowRef = useRef<THREE.Group>(null);
  const astraTipMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const chargeHaloRef = useRef<THREE.Sprite>(null);
  const shieldMeshRef = useRef<THREE.Mesh>(null);

  // Build bow curve geometry once
  const bowGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.72, -0.14),
      new THREE.Vector3(0, 0.52, 0.04),
      new THREE.Vector3(0, 0.24, 0.14),
      new THREE.Vector3(0, 0, 0.1),
      new THREE.Vector3(0, -0.24, 0.14),
      new THREE.Vector3(0, -0.52, 0.04),
      new THREE.Vector3(0, -0.72, -0.14),
    ]);
    return new THREE.TubeGeometry(curve, 28, 0.021, 8, false);
  }, []);

  // Build dynamic bowstring line
  const stringObject = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(9); // 3 points: top tip -> draw hand -> bottom tip
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: "#fef3c7",
      transparent: true,
      opacity: 0.92,
    });
    const line = new THREE.Line(geom, mat);
    line.frustumCulled = false;
    stringLineRef.current = line;
    return line;
  }, []);

  const shieldMat = useMemo(() => createDharmicShieldMaterial(), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  // Temp vectors for bowstring world->local calculation (zero GC)
  const tmpTop = useMemo(() => new THREE.Vector3(), []);
  const tmpBot = useMemo(() => new THREE.Vector3(), []);
  const tmpHand = useMemo(() => new THREE.Vector3(), []);
  const walkPhaseRef = useRef(0);
  const releaseBounceRef = useRef(0);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const s = stateRef.current;
    const t = state.clock.elapsedTime;

    if (!rootRef.current) return;

    // Position & facing
    rootRef.current.position.copy(s.position);
    rootRef.current.rotation.y = s.yaw;

    // Hit/invuln flicker
    if (s.invulnTimer > 0 && !s.isDashing) {
      rootRef.current.visible = Math.floor(s.invulnTimer * 22) % 2 === 0;
    } else {
      rootRef.current.visible = true;
    }

    // Walk cycle phase
    if (s.speedRatio > 0.05) {
      walkPhaseRef.current += dt * (6.5 + s.speedRatio * 5.5);
    } else {
      walkPhaseRef.current += dt * 1.6;
    }
    const wp = walkPhaseRef.current;
    const stride = Math.min(1, s.speedRatio) * 0.65;

    // Pelvis height & lean
    if (pelvisRef.current) {
      const bob = s.speedRatio > 0.08 ? Math.abs(Math.sin(wp)) * 0.055 : Math.sin(t * 2) * 0.012;
      const dashSquat = s.isDashing ? -0.14 : 0;
      pelvisRef.current.position.y = 0.94 + bob + dashSquat;
      pelvisRef.current.rotation.x = s.isDashing
        ? 0.34
        : s.moveForward * 0.08 * s.speedRatio;
    }

    // Legs
    if (leftHipRef.current && rightHipRef.current && leftKneeRef.current && rightKneeRef.current) {
      const lSwing = Math.sin(wp) * stride;
      const rSwing = Math.sin(wp + Math.PI) * stride;
      if (s.isAiming && s.speedRatio < 0.2) {
        // Planted archer stance
        leftHipRef.current.rotation.x = THREE.MathUtils.lerp(leftHipRef.current.rotation.x, -0.22, 0.2);
        rightHipRef.current.rotation.x = THREE.MathUtils.lerp(rightHipRef.current.rotation.x, 0.24, 0.2);
        leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, 0.25, 0.2);
        rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, 0.16, 0.2);
      } else {
        leftHipRef.current.rotation.x = lSwing;
        rightHipRef.current.rotation.x = rSwing;
        leftKneeRef.current.rotation.x = Math.max(0.06, -lSwing * 0.75 + 0.12);
        rightKneeRef.current.rotation.x = Math.max(0.06, -rSwing * 0.75 + 0.12);
      }
    }

    // Flowing Dhoti & Sash sway
    if (dhotiFrontRef.current) {
      dhotiFrontRef.current.rotation.x = -0.06 - s.speedRatio * 0.24 + Math.sin(wp * 2) * 0.04;
    }
    if (sashTailRef.current) {
      sashTailRef.current.rotation.x = 0.18 + s.speedRatio * 0.38 + Math.sin(t * 4.5) * 0.06;
    }

    // Upper body / Archer Aiming
    const aiming = s.isAiming || s.drawCharge > 0.02;
    if (s.action === "release") {
      releaseBounceRef.current = 1;
    } else {
      releaseBounceRef.current = Math.max(0, releaseBounceRef.current - dt * 5);
    }

    if (torsoRef.current && headRef.current) {
      if (s.action === "melee") {
        const swing = Math.sin((1 - s.actionTimer / 0.32) * Math.PI);
        torsoRef.current.rotation.y = THREE.MathUtils.lerp(-0.9, 1.1, swing);
        torsoRef.current.rotation.x = 0.18;
        headRef.current.rotation.y = -torsoRef.current.rotation.y * 0.45;
      } else if (aiming) {
        // Side-on heroic archer twist (left shoulder points forward toward target)
        torsoRef.current.rotation.y = THREE.MathUtils.lerp(torsoRef.current.rotation.y, -0.58, 0.28);
        torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, s.aimPitch * 0.55, 0.28);
        headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, 0.56, 0.28);
        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, s.aimPitch * 0.4, 0.28);
      } else {
        torsoRef.current.rotation.y = THREE.MathUtils.lerp(
          torsoRef.current.rotation.y,
          Math.sin(wp) * 0.08 * s.speedRatio,
          0.18
        );
        torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, 0.04, 0.18);
        headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, 0, 0.18);
        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0, 0.18);
      }
    }

    // Arms & Bow Pose
    if (
      leftShoulderRef.current &&
      leftElbowRef.current &&
      rightShoulderRef.current &&
      rightElbowRef.current &&
      bowGroupRef.current
    ) {
      if (s.action === "melee") {
        // Wide sweeping bow-strike arc
        const p = 1 - s.actionTimer / 0.32;
        leftShoulderRef.current.rotation.set(-1.1, 0.4, -0.9 + p * 2.2);
        leftElbowRef.current.rotation.set(-0.3, 0, 0);
        rightShoulderRef.current.rotation.set(-0.4, 0, 0.6);
        rightElbowRef.current.rotation.set(-0.7, 0, 0);
        bowGroupRef.current.rotation.set(0.3, 0, 1.3);
      } else if (s.isParrying) {
        // Raise Kodanda vertically in front as Dharmic ward
        leftShoulderRef.current.rotation.set(-1.15, -0.45, 0.2);
        leftElbowRef.current.rotation.set(-0.55, 0, 0);
        rightShoulderRef.current.rotation.set(-0.95, 0.45, -0.2);
        rightElbowRef.current.rotation.set(-0.65, 0, 0);
        bowGroupRef.current.rotation.set(0, 0, 0.25);
      } else if (aiming) {
        const pull = s.drawCharge;
        // Left arm holds Kodanda straight toward aim direction
        leftShoulderRef.current.rotation.set(
          -1.42 + s.aimPitch * 0.45,
          0.52,
          0.08
        );
        leftElbowRef.current.rotation.set(-0.15, 0, 0);
        bowGroupRef.current.rotation.set(0.05, 0, -0.12);

        // Right arm draws string smoothly back to cheek
        rightShoulderRef.current.rotation.set(
          -1.46 + s.aimPitch * 0.4,
          0.18 - pull * 0.45,
          -0.85 - pull * 0.5
        );
        rightElbowRef.current.rotation.set(-0.75 - pull * 1.1, 0, 0);
      } else {
        // Heroic stride / idle stance (inspired by Image 1!)
        const armSwing = Math.sin(wp) * 0.42 * s.speedRatio;
        leftShoulderRef.current.rotation.set(0.18 - armSwing * 0.65, 0.08, 0.22);
        leftElbowRef.current.rotation.set(-0.48, 0, 0);
        rightShoulderRef.current.rotation.set(0.12 + armSwing, -0.05, -0.2);
        rightElbowRef.current.rotation.set(-0.38, 0, 0);
        bowGroupRef.current.rotation.set(0.28, 0.15, -0.22);
      }
    }

    // Update Nocked Arrow & Glowing Astra Energy
    const astraMeta = ASTRA_CONFIG[s.activeAstra];
    const showNocked = aiming && s.action !== "melee" && !s.isParrying;
    if (nockedArrowRef.current) {
      nockedArrowRef.current.visible = showNocked;
      if (showNocked) {
        nockedArrowRef.current.position.z = 0.08 - s.drawCharge * 0.34;
      }
    }
    if (astraTipMatRef.current) {
      astraTipMatRef.current.color.set(astraMeta.color);
    }
    if (chargeHaloRef.current) {
      chargeHaloRef.current.visible = showNocked && s.drawCharge > 0.08;
      const scale = 0.22 + s.drawCharge * 0.55 + Math.sin(t * 18) * 0.04;
      chargeHaloRef.current.scale.set(scale, scale, 1);
      (chargeHaloRef.current.material as THREE.SpriteMaterial).color.set(
        s.drawCharge >= 0.92 ? astraMeta.glow : astraMeta.color
      );
      (chargeHaloRef.current.material as THREE.SpriteMaterial).opacity =
        0.35 + s.drawCharge * 0.6;
    }

    // Update live Bowstring positions in world space -> root local space
    if (
      stringLineRef.current &&
      stringTopTipRef.current &&
      stringBotTipRef.current &&
      rightHandAnchorRef.current &&
      bowGroupRef.current
    ) {
      stringTopTipRef.current.getWorldPosition(tmpTop);
      stringBotTipRef.current.getWorldPosition(tmpBot);
      if (aiming && !s.isParrying && s.action !== "melee") {
        rightHandAnchorRef.current.getWorldPosition(tmpHand);
        // Slightly damp recoil
        if (releaseBounceRef.current > 0) {
          tmpHand.lerpVectors(tmpTop, tmpBot, 0.5);
        }
      } else {
        tmpHand.lerpVectors(tmpTop, tmpBot, 0.5);
      }

      // Convert world positions into bowGroup local coordinates
      bowGroupRef.current.worldToLocal(tmpTop);
      bowGroupRef.current.worldToLocal(tmpBot);
      bowGroupRef.current.worldToLocal(tmpHand);

      const posAttr = stringLineRef.current.geometry.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      posAttr.setXYZ(0, tmpTop.x, tmpTop.y, tmpTop.z);
      posAttr.setXYZ(1, tmpHand.x, tmpHand.y, tmpHand.z);
      posAttr.setXYZ(2, tmpBot.x, tmpBot.y, tmpBot.z);
      posAttr.needsUpdate = true;
    }

    // Dharmic Shield update
    shieldMat.uniforms.uTime.value = t;
    const targetShieldOpacity = s.isParrying ? 0.92 : 0;
    shieldMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(
      shieldMat.uniforms.uOpacity.value,
      targetShieldOpacity,
      0.28
    );
    if (shieldMeshRef.current) {
      shieldMeshRef.current.visible = shieldMat.uniforms.uOpacity.value > 0.02;
      shieldMeshRef.current.rotation.y += dt * 1.4;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Dharmic Parry Shield */}
      <mesh
        ref={shieldMeshRef}
        position={[0, 1.1, 0]}
        material={shieldMat}
        visible={false}
      >
        <sphereGeometry args={[1.38, 28, 22]} />
      </mesh>

      {/* Pelvis / Root Joint */}
      <group ref={pelvisRef} position={[0, 0.94, 0]}>
        {/* Lower Waist / Saffron Dhoti Hip Wrap */}
        <mesh position={[0, -0.02, 0]} material={DHOTI_MAT} castShadow>
          <cylinderGeometry args={[0.205, 0.23, 0.34, 14]} />
        </mesh>

        {/* Leather/Cloth Waist Belt + Gold Clasp */}
        <mesh position={[0, 0.09, 0]} material={LEATHER_MAT} castShadow>
          <cylinderGeometry args={[0.212, 0.214, 0.11, 14]} />
        </mesh>
        <mesh position={[0, 0.09, 0.212]} material={GOLD_MAT}>
          <boxGeometry args={[0.09, 0.06, 0.025]} />
        </mesh>

        {/* Front Dhoti Pleated Drape with Crimson Border (Image 1) */}
        <mesh
          ref={dhotiFrontRef}
          position={[0, -0.34, 0.13]}
          material={DHOTI_MAT}
          castShadow
        >
          <boxGeometry args={[0.17, 0.56, 0.05]} />
          <mesh position={[-0.072, 0, 0.005]} material={DHOTI_TRIM_MAT}>
            <boxGeometry args={[0.028, 0.56, 0.052]} />
          </mesh>
          <mesh position={[0.072, 0, 0.005]} material={DHOTI_TRIM_MAT}>
            <boxGeometry args={[0.028, 0.56, 0.052]} />
          </mesh>
        </mesh>

        {/* Back Sash Tail */}
        <mesh
          ref={sashTailRef}
          position={[0.08, -0.26, -0.17]}
          material={SASH_MAT}
          castShadow
        >
          <boxGeometry args={[0.14, 0.44, 0.035]} />
        </mesh>

        {/* UPPER BODY / TORSO */}
        <group ref={torsoRef} position={[0, 0.14, 0]}>
          {/* Abdomen */}
          <mesh position={[0, 0.12, 0]} material={SKIN_MAT} castShadow>
            <cylinderGeometry args={[0.185, 0.165, 0.24, 12]} />
          </mesh>
          {/* Broad Sculpted Chest */}
          <mesh position={[0, 0.34, 0.01]} material={SKIN_MAT} castShadow>
            <cylinderGeometry args={[0.245, 0.185, 0.26, 14]} />
          </mesh>
          {/* Pectoral Definition */}
          <mesh position={[-0.085, 0.35, 0.16]} scale={[1.1, 0.8, 0.55]} material={SKIN_MAT}>
            <sphereGeometry args={[0.095, 10, 8]} />
          </mesh>
          <mesh position={[0.085, 0.35, 0.16]} scale={[1.1, 0.8, 0.55]} material={SKIN_MAT}>
            <sphereGeometry args={[0.095, 10, 8]} />
          </mesh>

          {/* Saffron Angavastram Diagonal Shoulder Sash (Image 2) */}
          <mesh
            position={[-0.02, 0.26, 0.01]}
            rotation={[0.08, 0.12, -0.68]}
            scale={[0.32, 1.0, 0.65]}
            material={SASH_MAT}
            castShadow
          >
            <cylinderGeometry args={[0.26, 0.28, 0.58, 12]} />
          </mesh>
          {/* Left Shoulder Cloth Drape */}
          <mesh
            position={[0.21, 0.44, 0]}
            rotation={[0, 0, -0.25]}
            material={SASH_MAT}
            castShadow
          >
            <sphereGeometry args={[0.115, 10, 8]} />
          </mesh>

          {/* Rudraksha Malas (Double-layered necklaces - Image 2) */}
          <RudrakshaRing
            radius={0.145}
            count={18}
            beadRadius={0.016}
            position={[0, 0.45, 0.06]}
            rotation={[0.42, 0, 0]}
          />
          <RudrakshaRing
            radius={0.185}
            count={22}
            beadRadius={0.015}
            position={[0, 0.36, 0.1]}
            rotation={[0.65, 0, 0]}
          />

          {/* Leather Quiver (Tarkash) + Feathered Arrows on Back (Image 1) */}
          <group position={[-0.04, 0.28, -0.22]} rotation={[0.16, 0, -0.36]}>
            <mesh material={LEATHER_MAT} castShadow>
              <cylinderGeometry args={[0.068, 0.052, 0.54, 10]} />
            </mesh>
            <mesh position={[0, 0.25, 0]} material={GOLD_MAT}>
              <torusGeometry args={[0.068, 0.012, 8, 14]} />
            </mesh>
            {/* Visible Arrow Fletchings */}
            {[-0.025, 0, 0.025].map((ox, i) => (
              <group key={i} position={[ox, 0.34, (i - 1) * 0.018]} rotation={[0, 0, (i - 1) * 0.08]}>
                <mesh material={BOW_WOOD_MAT}>
                  <cylinderGeometry args={[0.006, 0.006, 0.22, 6]} />
                </mesh>
                <mesh position={[0, 0.09, 0]} material={WHITE_MAT}>
                  <coneGeometry args={[0.022, 0.06, 4]} />
                </mesh>
              </group>
            ))}
          </group>

          {/* NECK & HEAD */}
          <group ref={headRef} position={[0, 0.49, 0.01]}>
            {/* Neck */}
            <mesh position={[0, 0.05, 0]} material={SKIN_MAT} castShadow>
              <cylinderGeometry args={[0.068, 0.082, 0.13, 10]} />
            </mesh>

            {/* Head Cranium + Jaw */}
            <mesh position={[0, 0.2, 0.01]} scale={[0.92, 1.08, 0.98]} material={SKIN_MAT} castShadow>
              <sphereGeometry args={[0.132, 14, 12]} />
            </mesh>
            {/* Nose Bridge */}
            <mesh position={[0, 0.195, 0.125]} rotation={[-0.2, 0, 0]} material={SKIN_MAT}>
              <boxGeometry args={[0.024, 0.055, 0.036]} />
            </mesh>
            {/* Eyes & Brows */}
            <mesh position={[-0.044, 0.218, 0.112]} material={DARK_EYE_MAT}>
              <sphereGeometry args={[0.014, 8, 6]} />
            </mesh>
            <mesh position={[0.044, 0.218, 0.112]} material={DARK_EYE_MAT}>
              <sphereGeometry args={[0.014, 8, 6]} />
            </mesh>
            <mesh position={[-0.044, 0.238, 0.115]} rotation={[0, 0, -0.06]} material={HAIR_MAT}>
              <boxGeometry args={[0.038, 0.009, 0.014]} />
            </mesh>
            <mesh position={[0.044, 0.238, 0.115]} rotation={[0, 0, 0.06]} material={HAIR_MAT}>
              <boxGeometry args={[0.038, 0.009, 0.014]} />
            </mesh>

            {/* Urdhva Pundra Tilak on Forehead */}
            <mesh position={[0, 0.265, 0.122]} material={WHITE_MAT}>
              <boxGeometry args={[0.022, 0.036, 0.008]} />
            </mesh>
            <mesh position={[0, 0.264, 0.125]} material={VERMILION_MAT}>
              <boxGeometry args={[0.009, 0.028, 0.008]} />
            </mesh>

            {/* Ears & Gold Kundalas */}
            <mesh position={[-0.124, 0.195, 0]} material={SKIN_MAT}>
              <sphereGeometry args={[0.024, 8, 6]} />
            </mesh>
            <mesh position={[0.124, 0.195, 0]} material={SKIN_MAT}>
              <sphereGeometry args={[0.024, 8, 6]} />
            </mesh>
            <mesh position={[-0.128, 0.165, 0.005]} rotation={[0, Math.PI / 2, 0]} material={GOLD_MAT}>
              <torusGeometry args={[0.014, 0.004, 6, 12]} />
            </mesh>
            <mesh position={[0.128, 0.165, 0.005]} rotation={[0, Math.PI / 2, 0]} material={GOLD_MAT}>
              <torusGeometry args={[0.014, 0.004, 6, 12]} />
            </mesh>

            {/* Hair Cap + Flowing Locks + Topknot Jata */}
            <mesh position={[0, 0.24, -0.01]} scale={[0.98, 0.94, 1.02]} material={HAIR_MAT} castShadow>
              <sphereGeometry args={[0.136, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
            </mesh>
            {/* Back Hair Locks */}
            <mesh position={[0, 0.14, -0.095]} rotation={[0.14, 0, 0]} material={HAIR_MAT} castShadow>
              <boxGeometry args={[0.2, 0.2, 0.08]} />
            </mesh>
            {/* Jata Topknot + Golden Band (Image 1 & 2) */}
            <mesh position={[0, 0.375, -0.015]} material={HAIR_MAT} castShadow>
              <sphereGeometry args={[0.068, 12, 10]} />
            </mesh>
            <mesh position={[0, 0.34, -0.015]} rotation={[Math.PI / 2, 0, 0]} material={GOLD_MAT}>
              <torusGeometry args={[0.065, 0.01, 8, 16]} />
            </mesh>
          </group>

          {/* LEFT ARM (Holds Kodanda Bow — +X in local right-handed coords when facing +Z is character's left!) */}
          <group ref={leftShoulderRef} position={[0.26, 0.43, 0]}>
            <mesh material={SKIN_MAT} castShadow>
              <sphereGeometry args={[0.075, 10, 8]} />
            </mesh>
            {/* Upper Arm */}
            <mesh position={[0.02, -0.14, 0]} material={SKIN_MAT} castShadow>
              <cylinderGeometry args={[0.062, 0.052, 0.28, 10]} />
            </mesh>
            {/* Rudraksha Bajuband (Armlet) */}
            <RudrakshaRing radius={0.06} count={11} beadRadius={0.012} position={[0.02, -0.14, 0]} />

            {/* Left Elbow & Forearm */}
            <group ref={leftElbowRef} position={[0.02, -0.28, 0]}>
              <mesh position={[0, -0.13, 0]} material={SKIN_MAT} castShadow>
                <cylinderGeometry args={[0.048, 0.038, 0.26, 10]} />
              </mesh>
              {/* Rudraksha Wristlet */}
              <RudrakshaRing radius={0.044} count={9} beadRadius={0.01} position={[0, -0.23, 0]} />
              {/* Left Hand */}
              <mesh position={[0, -0.28, 0]} material={SKIN_MAT}>
                <sphereGeometry args={[0.042, 8, 6]} />
              </mesh>

              {/* KODANDA BOW attached to Left Hand */}
              <group ref={bowGroupRef} position={[0, -0.28, 0.04]}>
                <mesh geometry={bowGeo} material={BOW_WOOD_MAT} castShadow />
                {/* Golden Bow Grip & Tips */}
                <mesh position={[0, 0, 0.1]} material={GOLD_MAT}>
                  <cylinderGeometry args={[0.028, 0.028, 0.15, 8]} />
                </mesh>
                <mesh position={[0, 0.72, -0.14]} material={GOLD_MAT}>
                  <sphereGeometry args={[0.026, 8, 6]} />
                </mesh>
                <mesh position={[0, -0.72, -0.14]} material={GOLD_MAT}>
                  <sphereGeometry args={[0.026, 8, 6]} />
                </mesh>

                {/* Bowstring Tip Anchors */}
                <object3D ref={stringTopTipRef} position={[0, 0.71, -0.14]} />
                <object3D ref={stringBotTipRef} position={[0, -0.71, -0.14]} />

                {/* Live Stretched Bowstring */}
                <primitive object={stringObject} />

                {/* Nocked Arrow + Glowing Astra Energy */}
                <group ref={nockedArrowRef} position={[0, 0.02, 0.08]} visible={false}>
                  <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.36]} material={BOW_WOOD_MAT}>
                    <cylinderGeometry args={[0.008, 0.008, 0.84, 6]} />
                  </mesh>
                  {/* Glowing Arrowhead */}
                  <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.8]}>
                    <coneGeometry args={[0.026, 0.09, 6]} />
                    <meshBasicMaterial ref={astraTipMatRef} color="#fbbf24" />
                  </mesh>
                  {/* Divine Charge Halo */}
                  <sprite ref={chargeHaloRef} position={[0, 0, 0.82]} visible={false}>
                    <spriteMaterial
                      map={glowTex}
                      color="#fbbf24"
                      transparent
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                    />
                  </sprite>
                </group>
              </group>
            </group>
          </group>

          {/* RIGHT ARM (Draws Bowstring — -X is character's right!) */}
          <group ref={rightShoulderRef} position={[-0.26, 0.43, 0]}>
            <mesh material={SKIN_MAT} castShadow>
              <sphereGeometry args={[0.075, 10, 8]} />
            </mesh>
            <mesh position={[-0.02, -0.14, 0]} material={SKIN_MAT} castShadow>
              <cylinderGeometry args={[0.062, 0.052, 0.28, 10]} />
            </mesh>
            <RudrakshaRing radius={0.06} count={11} beadRadius={0.012} position={[-0.02, -0.14, 0]} />

            <group ref={rightElbowRef} position={[-0.02, -0.28, 0]}>
              <mesh position={[0, -0.13, 0]} material={SKIN_MAT} castShadow>
                <cylinderGeometry args={[0.048, 0.038, 0.26, 10]} />
              </mesh>
              <RudrakshaRing radius={0.044} count={9} beadRadius={0.01} position={[0, -0.23, 0]} />
              <mesh position={[0, -0.28, 0]} material={SKIN_MAT}>
                <sphereGeometry args={[0.042, 8, 6]} />
              </mesh>
              <object3D ref={rightHandAnchorRef} position={[0, -0.29, 0.02]} />
            </group>
          </group>
        </group>

        {/* LEGS */}
        <group ref={leftHipRef} position={[0.115, -0.06, 0]}>
          {/* Thigh wrapped in Saffron Dhoti */}
          <mesh position={[0, -0.22, 0]} material={DHOTI_MAT} castShadow>
            <cylinderGeometry args={[0.088, 0.072, 0.42, 10]} />
          </mesh>
          <group ref={leftKneeRef} position={[0, -0.44, 0]}>
            <mesh position={[0, -0.2, 0]} material={DHOTI_MAT} castShadow>
              <cylinderGeometry args={[0.068, 0.048, 0.4, 10]} />
            </mesh>
            {/* Crimson Dhoti Hem */}
            <mesh position={[0, -0.36, 0]} material={DHOTI_TRIM_MAT}>
              <cylinderGeometry args={[0.053, 0.05, 0.05, 10]} />
            </mesh>
            {/* Bare/Sandaled Foot */}
            <mesh position={[0, -0.42, 0.04]} material={SKIN_MAT} castShadow>
              <boxGeometry args={[0.082, 0.055, 0.17]} />
            </mesh>
          </group>
        </group>

        <group ref={rightHipRef} position={[-0.115, -0.06, 0]}>
          <mesh position={[0, -0.22, 0]} material={DHOTI_MAT} castShadow>
            <cylinderGeometry args={[0.088, 0.072, 0.42, 10]} />
          </mesh>
          <group ref={rightKneeRef} position={[0, -0.44, 0]}>
            <mesh position={[0, -0.2, 0]} material={DHOTI_MAT} castShadow>
              <cylinderGeometry args={[0.068, 0.048, 0.4, 10]} />
            </mesh>
            <mesh position={[0, -0.36, 0]} material={DHOTI_TRIM_MAT}>
              <cylinderGeometry args={[0.053, 0.05, 0.05, 10]} />
            </mesh>
            <mesh position={[0, -0.42, 0.04]} material={SKIN_MAT} castShadow>
              <boxGeometry args={[0.082, 0.055, 0.17]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
};
