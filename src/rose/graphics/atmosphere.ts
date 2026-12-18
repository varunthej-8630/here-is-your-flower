import * as THREE from 'three';
import type { RoseTheme } from './themes';

const STAR_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float twinkle = 0.55 + 0.45 * sin(uTime * (0.9 + mod(aPhase, 1.7)) + aPhase * 6.2831);
    vAlpha = twinkle * (0.45 + 0.45 * fract(aPhase * 3.17));
    gl_PointSize = aSize * uPixelRatio * (18.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const STAR_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(uColor, core * core * vAlpha * 0.85);
  }
`;

const EMBER_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aMix;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;
  varying float vMix;

  void main() {
    vec3 p = position;
    float t = uTime * 0.22 + aPhase * 10.0;
    p.y = mod(p.y + t * 0.45 + 4.5, 9.0) - 4.5;
    p.x += sin(t * 1.4 + aPhase * 6.28) * 0.35;
    p.z += cos(t * 1.15 + aPhase * 4.71) * 0.35;

    float edgeFade = smoothstep(-4.5, -2.5, p.y) * (1.0 - smoothstep(2.6, 4.5, p.y));
    float pulse = 0.6 + 0.4 * sin(uTime * 1.8 + aPhase * 12.0);
    vAlpha = edgeFade * pulse;
    vMix = aMix;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = aSize * uPixelRatio * (16.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const EMBER_FRAG = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying float vAlpha;
  varying float vMix;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    if (d > 0.5) discard;
    float glow = exp(-d * d * 14.0);
    vec3 col = mix(uColorA, uColorB, vMix);
    gl_FragColor = vec4(col * 1.35, glow * vAlpha * 0.85);
  }
`;

const BURST_VERT = /* glsl */ `
  attribute float aSize;
  uniform float uPixelRatio;
  varying float vAlpha;
  attribute float aLife;

  void main() {
    vAlpha = aLife;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (14.0 / max(0.6, -mvPos.z)) * (0.4 + 0.6 * aLife);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BURST_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    if (d > 0.5) discard;
    float glow = exp(-d * d * 12.0);
    gl_FragColor = vec4(uColor * 1.6, glow * vAlpha);
  }
`;

const PETAL_FALL_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;
  varying float vAngle;
  varying float vMix;

  void main() {
    vec3 p = position;
    float t = uTime * (0.28 + 0.12 * fract(aPhase * 5.3)) + aPhase * 12.0;
    p.y = 4.6 - mod(t * 0.65 + aPhase * 9.0, 9.2);
    p.x += sin(t * 1.2 + aPhase * 6.28) * 0.55;
    p.z += cos(t * 0.95 + aPhase * 4.71) * 0.55;

    float fade = smoothstep(-4.6, -2.8, p.y) * (1.0 - smoothstep(2.9, 4.6, p.y));
    vAlpha = fade * 0.72;
    vAngle = uTime * (0.7 + fract(aPhase * 3.1)) + aPhase * 6.28;
    vMix = fract(aPhase * 7.13);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = aSize * uPixelRatio * (22.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PETAL_FALL_FRAG = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying float vAlpha;
  varying float vAngle;
  varying float vMix;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float c = cos(vAngle), s = sin(vAngle);
    vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
    // Soft rose-petal teardrop silhouette
    rp.x *= 1.65;
    float d = length(rp + vec2(0.0, 0.08 * rp.x * rp.x));
    if (d > 0.44) discard;
    float shape = smoothstep(0.44, 0.12, d);
    vec3 col = mix(uColorA, uColorB, vMix);
    gl_FragColor = vec4(col * 1.15, shape * vAlpha);
  }
`;

export interface AtmosphereSystem {
  group: THREE.Group;
  setTheme: (theme: RoseTheme) => void;
  triggerBurst: (origin: THREE.Vector3) => void;
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

export function createAtmosphere(
  initialTheme: RoseTheme,
  pixelRatio: number
): AtmosphereSystem {
  const group = new THREE.Group();

  // 1. Deep 3D Starfield (1,400 stars)
  const STAR_COUNT = 1400;
  const starPos = new Float32Array(STAR_COUNT * 3);
  const starSize = new Float32Array(STAR_COUNT);
  const starPhase = new Float32Array(STAR_COUNT);

  for (let i = 0; i < STAR_COUNT; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = 15 + Math.random() * 24;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    starSize[i] = 1.4 + Math.random() * 3.2;
    starPhase[i] = Math.random();
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));

  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uColor: { value: initialTheme.starTint.clone() },
    },
    vertexShader: STAR_VERT,
    fragmentShader: STAR_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  // 2. Floating Golden Embers / Fireflies (260 particles)
  const EMBER_COUNT = 260;
  const emberPos = new Float32Array(EMBER_COUNT * 3);
  const emberSize = new Float32Array(EMBER_COUNT);
  const emberPhase = new Float32Array(EMBER_COUNT);
  const emberMix = new Float32Array(EMBER_COUNT);

  for (let i = 0; i < EMBER_COUNT; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.8 + Math.pow(Math.random(), 0.7) * 4.8;
    emberPos[i * 3] = Math.cos(angle) * radius;
    emberPos[i * 3 + 1] = (Math.random() - 0.5) * 9.0;
    emberPos[i * 3 + 2] = Math.sin(angle) * radius;
    emberSize[i] = 2.6 + Math.random() * 4.8;
    emberPhase[i] = Math.random();
    emberMix[i] = Math.random();
  }

  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  emberGeo.setAttribute('aSize', new THREE.BufferAttribute(emberSize, 1));
  emberGeo.setAttribute('aPhase', new THREE.BufferAttribute(emberPhase, 1));
  emberGeo.setAttribute('aMix', new THREE.BufferAttribute(emberMix, 1));

  const emberMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uColorA: { value: initialTheme.emberPrimary.clone() },
      uColorB: { value: initialTheme.emberSecondary.clone() },
    },
    vertexShader: EMBER_VERT,
    fragmentShader: EMBER_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const embers = new THREE.Points(emberGeo, emberMat);
  group.add(embers);

  // 3. Interactive Click-to-Burst Sparkle Particles (220 particles)
  const BURST_COUNT = 220;
  const burstPos = new Float32Array(BURST_COUNT * 3);
  const burstVel = new Float32Array(BURST_COUNT * 3);
  const burstSize = new Float32Array(BURST_COUNT);
  const burstLife = new Float32Array(BURST_COUNT);

  const burstGeo = new THREE.BufferGeometry();
  const burstPosAttr = new THREE.BufferAttribute(burstPos, 3);
  const burstLifeAttr = new THREE.BufferAttribute(burstLife, 1);
  burstGeo.setAttribute('position', burstPosAttr);
  burstGeo.setAttribute('aSize', new THREE.BufferAttribute(burstSize, 1));
  burstGeo.setAttribute('aLife', burstLifeAttr);

  for (let i = 0; i < BURST_COUNT; i++) {
    burstSize[i] = 3.0 + Math.random() * 5.0;
    burstLife[i] = 0;
  }

  const burstMat = new THREE.ShaderMaterial({
    uniforms: {
      uPixelRatio: { value: pixelRatio },
      uColor: { value: initialTheme.emberPrimary.clone() },
    },
    vertexShader: BURST_VERT,
    fragmentShader: BURST_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.frustumCulled = false;
  group.add(burstPoints);

  // 4. Falling Glowing Rose Petals (48 drifting petal flakes)
  const PETAL_COUNT = 48;
  const petalPos = new Float32Array(PETAL_COUNT * 3);
  const petalSize = new Float32Array(PETAL_COUNT);
  const petalPhase = new Float32Array(PETAL_COUNT);
  for (let i = 0; i < PETAL_COUNT; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 1.0 + Math.random() * 4.2;
    petalPos[i * 3] = Math.cos(ang) * rad;
    petalPos[i * 3 + 1] = (Math.random() - 0.5) * 9.0;
    petalPos[i * 3 + 2] = Math.sin(ang) * rad;
    petalSize[i] = 5.5 + Math.random() * 6.5;
    petalPhase[i] = Math.random();
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  petalGeo.setAttribute('aSize', new THREE.BufferAttribute(petalSize, 1));
  petalGeo.setAttribute('aPhase', new THREE.BufferAttribute(petalPhase, 1));
  const petalMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uColorA: { value: initialTheme.mid.clone() },
      uColorB: { value: initialTheme.tip.clone() },
    },
    vertexShader: PETAL_FALL_VERT,
    fragmentShader: PETAL_FALL_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fallingPetals = new THREE.Points(petalGeo, petalMat);
  group.add(fallingPetals);

  function triggerBurst(origin: THREE.Vector3) {
    for (let i = 0; i < BURST_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 0.7 + Math.random() * 2.4;
      burstPos[i * 3] = origin.x + (Math.random() - 0.5) * 0.16;
      burstPos[i * 3 + 1] = origin.y + (Math.random() - 0.5) * 0.16;
      burstPos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.16;

      burstVel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      burstVel[i * 3 + 1] = Math.cos(phi) * speed + 0.65;
      burstVel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
      burstLife[i] = 0.75 + Math.random() * 0.25;
    }
    burstPosAttr.needsUpdate = true;
    burstLifeAttr.needsUpdate = true;
  }

  function setTheme(theme: RoseTheme) {
    starMat.uniforms.uColor.value.copy(theme.starTint);
    emberMat.uniforms.uColorA.value.copy(theme.emberPrimary);
    emberMat.uniforms.uColorB.value.copy(theme.emberSecondary);
    burstMat.uniforms.uColor.value.copy(theme.emberPrimary);
    petalMat.uniforms.uColorA.value.copy(theme.mid);
    petalMat.uniforms.uColorB.value.copy(theme.tip);
  }

  function update(time: number, dt: number) {
    starMat.uniforms.uTime.value = time;
    emberMat.uniforms.uTime.value = time;
    petalMat.uniforms.uTime.value = time;
    stars.rotation.y = time * 0.012;

    let anyAlive = false;
    const step = Math.min(0.05, Math.max(0.001, dt));
    for (let i = 0; i < BURST_COUNT; i++) {
      if (burstLife[i] > 0) {
        anyAlive = true;
        burstLife[i] = Math.max(0, burstLife[i] - step * 0.75);
        burstVel[i * 3 + 1] -= step * 0.85; // gentle drift down
        burstVel[i * 3] *= 1 - step * 1.4;
        burstVel[i * 3 + 1] *= 1 - step * 1.1;
        burstVel[i * 3 + 2] *= 1 - step * 1.4;

        burstPos[i * 3] += burstVel[i * 3] * step;
        burstPos[i * 3 + 1] += burstVel[i * 3 + 1] * step;
        burstPos[i * 3 + 2] += burstVel[i * 3 + 2] * step;
      }
    }
    if (anyAlive) {
      burstPosAttr.needsUpdate = true;
      burstLifeAttr.needsUpdate = true;
    }
  }

  function dispose() {
    starGeo.dispose();
    starMat.dispose();
    emberGeo.dispose();
    emberMat.dispose();
    burstGeo.dispose();
    burstMat.dispose();
    petalGeo.dispose();
    petalMat.dispose();
  }

  return { group, setTheme, triggerBurst, update, dispose };
}
