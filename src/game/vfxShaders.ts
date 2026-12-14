import * as THREE from "three";

let cachedGlowTex: THREE.CanvasTexture | null = null;
let cachedMandalaTex: THREE.CanvasTexture | null = null;
let cachedArenaTex: THREE.CanvasTexture | null = null;

export function getSoftGlowTexture(): THREE.CanvasTexture {
  if (cachedGlowTex) return cachedGlowTex;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,245,210,0.85)");
  grad.addColorStop(0.6, "rgba(255,200,120,0.22)");
  grad.addColorStop(1, "rgba(255,180,80,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  cachedGlowTex = new THREE.CanvasTexture(canvas);
  cachedGlowTex.needsUpdate = true;
  return cachedGlowTex;
}

export function getMandalaTexture(): THREE.CanvasTexture {
  if (cachedMandalaTex) return cachedMandalaTex;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.39, 0, Math.PI * 2);
  ctx.stroke();

  const petals = 12;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * size * 0.22;
    const y1 = cy + Math.sin(a) * size * 0.22;
    const x2 = cx + Math.cos(a) * size * 0.43;
    const y2 = cy + Math.sin(a) * size * 0.43;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const aMid = a + Math.PI / petals;
    ctx.beginPath();
    ctx.arc(
      cx + Math.cos(aMid) * size * 0.35,
      cy + Math.sin(aMid) * size * 0.35,
      size * 0.055,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  for (let s = 0; s < 2; s++) {
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i / 3) * Math.PI * 2 + (s * Math.PI) / 3;
      const px = cx + Math.cos(a) * size * 0.24;
      const py = cy + Math.sin(a) * size * 0.24;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  cachedMandalaTex = new THREE.CanvasTexture(canvas);
  cachedMandalaTex.needsUpdate = true;
  return cachedMandalaTex;
}

export function getArenaFloorTexture(): THREE.CanvasTexture {
  if (cachedArenaTex) return cachedArenaTex;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#b5b5b5";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 135 + Math.floor(Math.random() * 70);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  cachedArenaTex = new THREE.CanvasTexture(canvas);
  cachedArenaTex.wrapS = THREE.RepeatWrapping;
  cachedArenaTex.wrapT = THREE.RepeatWrapping;
  cachedArenaTex.repeat.set(8, 8);
  cachedArenaTex.needsUpdate = true;
  return cachedArenaTex;
}

export function createSkyDomeMaterial(
  topColor: string,
  bottomColor: string,
  sunColor: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(topColor) },
      uBottomColor: { value: new THREE.Color(bottomColor) },
      uSunColor: { value: new THREE.Color(sunColor) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.38, -0.78).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uBottomColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        float horizon = pow(1.0 - clamp(abs(dir.y), 0.0, 1.0), 3.0);
        vec3 col = mix(uBottomColor, uTopColor, smoothstep(0.45, 0.92, h));
        col += uSunColor * horizon * 0.18;

        float sunAmt = max(dot(dir, uSunDir), 0.0);
        col += uSunColor * pow(sunAmt, 24.0) * 0.45;
        col += vec3(1.0, 0.96, 0.85) * smoothstep(0.996, 0.9995, sunAmt) * 0.95;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createGodRayMaterial(color: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(abs(dot(vNormalView, viewDir)), 1.6);
        float verticalFade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        float shimmer = 0.82 + 0.18 * sin(uTime * 1.1 + vUv.x * 12.0);
        float alpha = fresnel * verticalFade * shimmer * 0.12;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

export function createDharmicShieldMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color("#fbbf24") },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mv.xyz);
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        float rim = 1.0 - abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float fresnel = pow(clamp(rim, 0.0, 1.0), 2.1);
        float hexWave = 0.65 + 0.35 * sin(vUv.y * 28.0 - uTime * 5.0) * sin(vUv.x * 28.0);
        float alpha = (fresnel * 0.85 + 0.12 * hexWave) * uOpacity;
        vec3 col = mix(uColor, vec3(1.0, 0.97, 0.8), fresnel);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Stylized Flowing River / Rapids / Lava Moat Shader
 * Adapted from open-source R3F stylized water shader patterns (thaslle/stylized-water)
 * with dual-octave scrolling wave interference, caustic foam bands, and edge froth.
 */
export function createStylizedWaterMaterial(
  waterType: "river" | "rapids" | "lava"
): THREE.ShaderMaterial {
  const isLava = waterType === "lava";
  const isRapids = waterType === "rapids";

  const deep = isLava
    ? new THREE.Color("#450a0a")
    : isRapids
    ? new THREE.Color("#0c4a6e")
    : new THREE.Color("#0f4c5c");
  const shallow = isLava
    ? new THREE.Color("#ea580c")
    : isRapids
    ? new THREE.Color("#0ea5e9")
    : new THREE.Color("#14b8a6");
  const foam = isLava
    ? new THREE.Color("#fde047")
    : new THREE.Color("#e0f2fe");

  return new THREE.ShaderMaterial({
    transparent: !isLava,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: { value: deep },
      uShallowColor: { value: shallow },
      uFoamColor: { value: foam },
      uFlowSpeed: { value: isLava ? 0.55 : isRapids ? 1.85 : 1.15 },
      uIsLava: { value: isLava ? 1.0 : 0.0 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uFlowSpeed;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float w1 = sin(pos.x * 0.55 + uTime * 2.2 * uFlowSpeed) * 0.07;
        float w2 = cos(pos.y * 0.7 - uTime * 2.8 * uFlowSpeed) * 0.06;
        pos.z += w1 + w2;
        vWave = w1 + w2;
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFoamColor;
      uniform float uFlowSpeed;
      uniform float uIsLava;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec2 flowUv = vWorldPos.xz * 0.22 + vec2(0.0, -uTime * 0.65 * uFlowSpeed);
        float n1 = valueNoise(flowUv * 2.4);
        float n2 = valueNoise(flowUv * 4.8 + vec2(uTime * 0.35, -uTime * 0.45));
        float caustic = n1 * 0.6 + n2 * 0.4;

        vec3 col = mix(uDeepColor, uShallowColor, smoothstep(0.28, 0.78, caustic));

        // Stylized crisp foam / molten bright veins
        float foamMask = smoothstep(0.70, 0.82, caustic + vWave * 1.4);
        col = mix(col, uFoamColor, foamMask * (uIsLava > 0.5 ? 0.92 : 0.72));

        // Subtle sun specular shimmer on water
        float glint = smoothstep(0.86, 0.95, n2) * (1.0 - uIsLava);
        col += vec3(0.45, 0.5, 0.55) * glint;

        float alpha = uIsLava > 0.5 ? 0.97 : 0.84;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Vertical Dharma Quest Beacon Beam for reach_zone tasks
 */
export function createBeaconBeamMaterial(color: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float pulse = 0.7 + 0.3 * sin(uTime * 3.5 - vUv.y * 8.0);
        float fadeY = (1.0 - smoothstep(0.1, 1.0, vUv.y)) * smoothstep(0.0, 0.08, vUv.y);
        float stripe = 0.75 + 0.25 * sin(vUv.x * 25.1327 + uTime * 2.5);
        float alpha = fadeY * pulse * stripe * 0.48;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}
