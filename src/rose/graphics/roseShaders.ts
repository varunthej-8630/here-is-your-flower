import * as THREE from 'three';
import type { RoseTheme } from './themes';

export const ROSE_VERTEX_SHADER = /* glsl */ `
  attribute vec4 aUvRect;
  attribute vec4 aScatterPosScale;
  attribute vec4 aBudPosAspect;
  attribute vec4 aBudRot;
  attribute vec4 aBloomPosLayer;
  attribute vec4 aBloomRot;
  attribute vec4 aColorPart;
  attribute vec4 aBudColorSeed;
  attribute vec2 aTiming;
  attribute vec3 aHeartPos;
  attribute vec4 aHeartRot;

  uniform float uTime;
  uniform float uGatherProgress;
  uniform float uStemProgress;
  uniform float uBloomProgress;
  uniform float uHeartProgress;
  uniform float uBurst;
  uniform vec3 uBurstOrigin;

  varying vec2 vUv;
  varying vec2 vUvFlip;
  varying vec3 vColor;
  varying vec3 vBudColor;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vAlpha;
  varying float vLayerIndex;
  varying float vPartType;
  varying float vGatherFactor;
  varying float vSeed;
  varying float vBurstWave;

  float quintic(float t) {
    t = clamp(t, 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  vec3 rotateByQuat(vec3 v, vec4 q) {
    vec3 t = 2.0 * cross(q.xyz, v);
    return v + q.w * t + cross(q.xyz, t);
  }

  vec4 slerpQuat(vec4 q1, vec4 q2, float t) {
    float dotVal = dot(q1, q2);
    vec4 q2Adj = dotVal < 0.0 ? -q2 : q2;
    dotVal = abs(dotVal);
    if (dotVal > 0.9995) {
      return normalize(mix(q1, q2Adj, t));
    }
    float theta0 = acos(clamp(dotVal, -1.0, 1.0));
    float theta = theta0 * t;
    float sinTheta = sin(theta);
    float sinTheta0 = sin(theta0);
    float s0 = cos(theta) - dotVal * sinTheta / sinTheta0;
    float s1 = sinTheta / sinTheta0;
    return normalize(s0 * q1 + s1 * q2Adj);
  }

  void main() {
    vec3 aScatterPos = aScatterPosScale.xyz;
    float aQuadScale = aScatterPosScale.w;
    vec3 aBudPos = aBudPosAspect.xyz;
    float aAspect = aBudPosAspect.w;
    vec3 aBloomPos = aBloomPosLayer.xyz;
    float aLayerIndex = aBloomPosLayer.w;
    vec3 aColor = aColorPart.rgb;
    float aPartType = aColorPart.w;
    vec3 aBudColor = aBudColorSeed.rgb;
    float aSeed = aBudColorSeed.w;
    float aGatherDelay = aTiming.x;
    float aBloomDelay = aTiming.y;

    float vCoord = mix(aUvRect.y, aUvRect.w, uv.y);
    vUv = vec2(mix(aUvRect.x, aUvRect.z, uv.x), vCoord);
    vUvFlip = vec2(mix(aUvRect.z, aUvRect.x, uv.x), vCoord);

    vColor = aColor;
    vBudColor = aBudColor;
    vLayerIndex = aLayerIndex;
    vPartType = aPartType;
    vSeed = aSeed;

    bool isPetal = aPartType < 0.5;
    bool isSepal = abs(aPartType - 1.0) < 0.2;
    bool isLeaf = aPartType > 2.5;

    float gatherT = 1.0;
    float bloomT = 0.0;

    if (isPetal) {
      gatherT = quintic((uGatherProgress - aGatherDelay * 0.72) / 0.28);
      bloomT = quintic((uBloomProgress - aBloomDelay) / 0.22);
    } else if (isSepal) {
      gatherT = quintic((uStemProgress - (aGatherDelay - 0.45) * 0.85) / 0.45);
      bloomT = quintic((uBloomProgress - aBloomDelay * 0.45) / 0.55);
    } else if (isLeaf) {
      gatherT = quintic((uStemProgress - (aGatherDelay - 0.50) * 0.85) / 0.48);
      bloomT = quintic(clamp(gatherT * 0.92 + uBloomProgress * 0.08, 0.0, 1.0));
    } else {
      gatherT = quintic((uStemProgress - (aGatherDelay - 0.38) * 0.82) / 0.36);
      bloomT = 1.0;
    }

    vGatherFactor = gatherT;

    vec3 targetPos = mix(aBudPos, aBloomPos, bloomT);
    vec4 targetQuat = slerpQuat(aBudRot, aBloomRot, bloomT);

    if (isPetal) {
      vec3 radDir = normalize(vec3(aBloomPos.x, 0.0, aBloomPos.z) + vec3(0.0001, 0.0, 0.0001));
      float arc = sin(bloomT * 3.14159265) * 0.10 * (0.25 + 0.75 * aLayerIndex);
      float lift = sin(bloomT * 3.14159265) * 0.16 * aLayerIndex;
      targetPos += radDir * arc + vec3(0.0, lift, 0.0);
    }

    float swirlAngle = (1.0 - gatherT) * (1.1 + aSeed * 1.45);
    float cS = cos(swirlAngle);
    float sS = sin(swirlAngle);
    vec3 swirledScatter = vec3(
      aScatterPos.x * cS - aScatterPos.z * sS,
      aScatterPos.y + sin((1.0 - gatherT) * 3.14159) * (aSeed - 0.5) * 0.55,
      aScatterPos.x * sS + aScatterPos.z * cS
    );

    if (!isPetal && !isSepal && !isLeaf) {
      swirledScatter = mix(aBudPos, aScatterPos * 0.25 + vec3(0.0, -0.25, 0.0), 0.32);
    }

    vec3 pos = mix(swirledScatter, targetPos, gatherT);

    vec4 scatterQuat = vec4(0.0, 0.0, sin((aSeed - 0.5) * 0.15), cos((aSeed - 0.5) * 0.15));
    vec4 quat = slerpQuat(scatterQuat, targetQuat, smoothstep(0.18, 0.95, gatherT));

    // Morph smoothly between Rose and beating 3D Heart of 117 languages
    float heartT = quintic(uHeartProgress);
    if (heartT > 0.001) {
      float beatPhase = fract(uTime * 0.85);
      float lub = exp(-pow((beatPhase - 0.14) * 14.0, 2.0));
      float dub = exp(-pow((beatPhase - 0.30) * 16.0, 2.0)) * 0.65;
      float pulse = 1.0 + (lub + dub) * 0.045 * heartT;
      vec3 hPos = (aHeartPos - vec3(0.0, 0.25, 0.0)) * pulse + vec3(0.0, 0.25, 0.0);
      // Slight spiral arc mid-flight during Rose <-> Heart transition
      float arcAngle = sin(heartT * 3.14159265) * (0.45 + aSeed * 0.6);
      float cH = cos(arcAngle), sH = sin(arcAngle);
      vec3 midPos = mix(pos, hPos, heartT);
      pos = vec3(
        midPos.x * cH - midPos.z * sH,
        midPos.y + sin(heartT * 3.14159265) * (aSeed - 0.5) * 0.35,
        midPos.x * sH + midPos.z * cH
      );
      quat = slerpQuat(quat, aHeartRot, heartT);
    }

    float liveAmp = smoothstep(0.4, 1.0, gatherT);
    if (isPetal) {
      float breath = sin(uTime * 1.15 + aLayerIndex * 3.2 + aSeed * 4.0) * 0.012 * (0.25 + 0.75 * bloomT);
      vec3 outDir = normalize(vec3(pos.x, 0.15, pos.z) + vec3(0.0001));
      pos += outDir * breath * liveAmp;
      pos.y += cos(uTime * 0.9 + aSeed * 6.28) * 0.007 * liveAmp;
    } else {
      float stemSway = sin(uTime * 0.75 + pos.y * 0.4) * 0.015 * smoothstep(-0.2, -3.2, pos.y);
      pos.x += stemSway * liveAmp;
      if (isLeaf) {
        pos.y += sin(uTime * 1.05 + aSeed * 5.0) * 0.012 * liveAmp;
      }
    }

    // Click-to-burst radial shockwave ripple across petals
    float burstWave = 0.0;
    if (uBurst > 0.001) {
      float distToBurst = distance(pos, uBurstOrigin);
      float ringRadius = (1.0 - uBurst) * 4.6;
      float ring = exp(-pow((distToBurst - ringRadius) * 2.2, 2.0));
      burstWave = ring * uBurst;
      vec3 pushDir = normalize(pos - uBurstOrigin + vec3(0.0, 0.12, 0.0));
      pos += pushDir * burstWave * (isPetal ? 0.18 : 0.06);
    }
    vBurstWave = burstWave;

    float scatterScaleBoost = isPetal ? mix(1.45, 1.0, gatherT) : mix(0.65, 1.0, gatherT);
    float qH = aQuadScale * scatterScaleBoost * (1.0 + burstWave * 0.22);
    float qW = qH * aAspect;

    vec3 localQuad = vec3(position.x * qW, position.y * qH, 0.0);
    vec3 rotatedQuad = rotateByQuat(localQuad, quat);
    vec3 finalLocalPos = pos + rotatedQuad;

    vec3 localNormal = rotateByQuat(vec3(0.0, 0.0, 1.0), quat);

    vec4 worldPos = modelMatrix * vec4(finalLocalPos, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * localNormal);

    if (isPetal) {
      vAlpha = smoothstep(0.0, 0.18, gatherT) * mix(0.72, 1.0, gatherT);
    } else {
      vAlpha = smoothstep(0.02, 0.35, gatherT);
    }

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const ROSE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uBloomProgress;
  uniform float uMacroDim;
  uniform float uTime;
  uniform float uHeartProgress;

  uniform vec3 uThemeCore;
  uniform vec3 uThemeMid;
  uniform vec3 uThemeTip;
  uniform vec3 uThemeBud;
  uniform vec3 uThemeFoliage;
  uniform vec3 uThemeGlow;

  varying vec2 vUv;
  varying vec2 vUvFlip;
  varying vec3 vColor;
  varying vec3 vBudColor;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vAlpha;
  varying float vLayerIndex;
  varying float vPartType;
  varying float vGatherFactor;
  varying float vSeed;
  varying float vBurstWave;

  void main() {
    // Un-mirror backfaces so underside petals & stems always read left-to-right
    vec2 sampleUv = gl_FrontFacing ? vUv : vUvFlip;
    float mask = texture2D(uAtlas, sampleUv).a;
    if (mask < 0.22 || vAlpha < 0.02) discard;

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float ndotv = abs(dot(normalize(vWorldNormal), viewDir));
    float fresnel = pow(1.0 - ndotv, 1.85);

    bool isPetal = vPartType < 0.5;
    vec3 baseCol = vColor;

    if (isPetal) {
      // Preserve rich botanical light/shadow variation while applying live theme palette
      float lum = clamp(dot(vColor, vec3(0.299, 0.587, 0.114)) * 1.45, 0.0, 1.0);
      float layerT = smoothstep(0.0, 0.95, vLayerIndex);
      vec3 themedMature = mix(uThemeCore, uThemeMid, smoothstep(0.05, 0.55, layerT * 0.65 + lum * 0.35));
      themedMature = mix(themedMature, uThemeTip, smoothstep(0.55, 1.0, layerT * 0.58 + lum * 0.52));

      vec3 themedBud = mix(uThemeBud * 0.72, uThemeTip * 0.95, lum * 0.8 + vSeed * 0.2);
      float matureBlend = smoothstep(0.08, 0.72, uBloomProgress);
      baseCol = mix(themedBud, themedMature, matureBlend);

      float coreDepth = mix(0.92, 1.08, smoothstep(0.0, 0.88, vLayerIndex));
      baseCol *= coreDepth;
      baseCol += uThemeGlow * fresnel * (0.22 + 0.34 * vLayerIndex);
    } else {
      float lumG = clamp(dot(vColor, vec3(0.299, 0.587, 0.114)) * 1.6, 0.0, 1.0);
      vec3 foliageCol = mix(uThemeFoliage * 0.62, uThemeFoliage * 1.38 + vec3(0.16, 0.24, 0.18), lumG);
      foliageCol += uThemeFoliage * fresnel * 0.38;
      // When morphed into a 3D heart, blend foliage instances into the luminous heart palette
      vec3 heartFoliageCol = mix(uThemeMid, uThemeTip, lumG * 0.7 + vSeed * 0.3) + uThemeGlow * fresnel * 0.35;
      baseCol = mix(foliageCol, heartFoliageCol, smoothstep(0.15, 0.85, uHeartProgress));
    }

    // Distance-based macro separation without blowing out foreground text
    float camDist = length(cameraPosition - vWorldPos);
    float macroNearBoost = 1.0 + 0.18 * (1.0 - smoothstep(0.55, 2.0, camDist));
    float depthFalloff = mix(1.0, smoothstep(7.0, 1.35, camDist) * 0.65 + 0.35, uMacroDim);

    float gatherGlow = (1.0 - vGatherFactor) * 0.18;
    vec3 burstTint = uThemeGlow * vBurstWave * 0.95;
    vec3 finalCol = baseCol * macroNearBoost * depthFalloff + baseCol * gatherGlow + burstTint;

    float strokeAlpha = smoothstep(0.22, 0.72, mask);
    float outAlpha = strokeAlpha * vAlpha * (isPetal ? 0.92 : 0.95);
    if (outAlpha < 0.02) discard;

    gl_FragColor = vec4(finalCol, outAlpha);
  }
`;

export function createRoseMaterial(
  atlasTexture: THREE.Texture,
  initialTheme: RoseTheme
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: atlasTexture },
      uTime: { value: 0 },
      uGatherProgress: { value: 0 },
      uStemProgress: { value: 0 },
      uBloomProgress: { value: 0 },
      uMacroDim: { value: 0 },
      uHeartProgress: { value: 0 },
      uBurst: { value: 0 },
      uBurstOrigin: { value: new THREE.Vector3(0, 0.35, 0) },
      uThemeCore: { value: initialTheme.core.clone() },
      uThemeMid: { value: initialTheme.mid.clone() },
      uThemeTip: { value: initialTheme.tip.clone() },
      uThemeBud: { value: initialTheme.bud.clone() },
      uThemeFoliage: { value: initialTheme.foliage.clone() },
      uThemeGlow: { value: initialTheme.glow.clone() },
    },
    vertexShader: ROSE_VERTEX_SHADER,
    fragmentShader: ROSE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: true,
    depthTest: true,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });
}

export function applyThemeToMaterial(
  material: THREE.ShaderMaterial,
  theme: RoseTheme
): void {
  const u = material.uniforms;
  u.uThemeCore.value.copy(theme.core);
  u.uThemeMid.value.copy(theme.mid);
  u.uThemeTip.value.copy(theme.tip);
  u.uThemeBud.value.copy(theme.bud);
  u.uThemeFoliage.value.copy(theme.foliage);
  u.uThemeGlow.value.copy(theme.glow);
}
