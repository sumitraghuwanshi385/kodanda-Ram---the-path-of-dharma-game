import { StageConfig } from "./types";

/**
 * Shared procedural terrain & water evaluation used by both
 * EnvironmentWorld (mesh generation) and GameCanvas (physics, jumps, AI, arrows).
 */

export function getRiverCenterX(z: number, stage: StageConfig): number {
  return Math.sin(z * stage.riverCurveFreq) * stage.riverCurveAmp;
}

export function getRiverSignedDist(
  x: number,
  z: number,
  stage: StageConfig
): number {
  const cx = getRiverCenterX(z, stage);
  return Math.abs(x - cx) - stage.riverWidth * 0.5;
}

export function isInRiverChannel(
  x: number,
  z: number,
  stage: StageConfig
): boolean {
  return getRiverSignedDist(x, z, stage) < -0.25;
}

/**
 * Natural continuous terrain height (hills, river trough, outer mountain slopes).
 * Returns world Y for ground at (x, z).
 */
export function getTerrainHeight(
  x: number,
  z: number,
  stage: StageConfig
): number {
  const distFromCenter = Math.hypot(x, z);
  const riverSigned = getRiverSignedDist(x, z, stage);

  // Rolling hills inside the jungle / valley (kept >= 0.05 above water level)
  const hillAmp = stage.id === "kishkindha" ? 2.2 : stage.id === "dandaka" ? 1.4 : 1.0;
  const rawHill =
    Math.sin(x * 0.085 + 0.4) * Math.cos(z * 0.075 - 0.3) * 0.55 +
    Math.sin((x + z) * 0.055) * 0.35 +
    0.85;
  let h = Math.max(0.05, rawHill) * hillAmp;

  // Flatten player spawn & central battle clearings slightly
  const startDx = x - stage.playerStart[0];
  const startDz = z - stage.playerStart[1];
  const startDist = Math.hypot(startDx, startDz);
  if (startDist < 9) {
    const flatBlend = Math.min(1, Math.max(0, (startDist - 4) / 5));
    h *= flatBlend;
  }

  // Carve smooth river bed where river flows
  if (riverSigned < 3.2) {
    const bankT = Math.max(0, Math.min(1, (riverSigned + 2.2) / 5.4));
    const smooth = bankT * bankT * (3 - 2 * bankT);
    const bedDepth = -1.35;
    h = bedDepth * (1 - smooth) + h * smooth;
  }

  // Outer rising mountain rim around the exploration zone
  const rimStart = stage.arenaRadius - 3;
  if (distFromCenter > rimStart) {
    const over = distFromCenter - rimStart;
    const angle = Math.atan2(z, x);
    const ridgeNoise =
      0.65 +
      0.35 * Math.sin(angle * 7 + stage.index * 1.7) +
      0.22 * Math.cos(angle * 13 - stage.index);
    h += Math.pow(over, 1.32) * 0.42 * (stage.mountainHeight / 18) * ridgeNoise;
  }

  return h;
}

/**
 * Water surface Y level for rivers/rapids/lava moat.
 */
export const WATER_SURFACE_Y = -0.35;

/**
 * Checks whether (x, z) is on top of a jumpable boulder, stepping stone,
 * bridge, or cliff platform, returning the highest walkable Y at that spot.
 */
export function getWalkableSurfaceY(
  x: number,
  z: number,
  currentY: number,
  stage: StageConfig
): { y: number; onPlatform: boolean; inWater: boolean } {
  const terrainY = getTerrainHeight(x, z, stage);
  let bestY = terrainY;
  let onPlatform = false;

  for (const p of stage.platforms) {
    let inside = false;
    if (p.kind === "bridge" && p.sizeX && p.sizeZ) {
      const dx = x - p.x;
      const dz = z - p.z;
      const c = Math.cos(-(p.rotY ?? 0));
      const s = Math.sin(-(p.rotY ?? 0));
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      inside =
        Math.abs(lx) <= p.sizeX * 0.5 + 0.35 &&
        Math.abs(lz) <= p.sizeZ * 0.5 + 0.35;
    } else {
      const d = Math.hypot(x - p.x, z - p.z);
      inside = d <= p.radius + 0.32;
    }

    if (inside && p.height > bestY) {
      // Allow stepping onto platform if player is near or above its top surface,
      // or if it's a low stepping stone/bridge
      if (currentY >= p.height - 1.15 || p.height - terrainY <= 1.25) {
        bestY = p.height;
        onPlatform = true;
      }
    }
  }

  const inWater = !onPlatform && bestY < WATER_SURFACE_Y + 0.12 && isInRiverChannel(x, z, stage);
  if (inWater) {
    // Wading depth floor so player doesn't sink completely underwater
    bestY = Math.max(bestY, WATER_SURFACE_Y - 0.45);
  }

  return { y: bestY, onPlatform, inWater };
}

/**
 * Horizontal push-out for tall solid boulders/pillars when player jumps against their side.
 */
export function resolvePlatformSideCollision(
  pos: { x: number; y: number; z: number },
  playerRadius: number,
  stage: StageConfig
): void {
  for (const p of stage.platforms) {
    if (p.kind === "bridge" || p.kind === "stepping_stone") continue;
    // Only collide horizontally if player's feet are well below top of pillar/boulder
    if (pos.y < p.height - 0.95) {
      const dx = pos.x - p.x;
      const dz = pos.z - p.z;
      const d = Math.hypot(dx, dz);
      const minD = p.radius + playerRadius;
      if (d < minD && d > 0.0001) {
        const push = (minD - d) / d;
        pos.x += dx * push;
        pos.z += dz * push;
      }
    }
  }
}
