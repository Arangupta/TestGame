import * as THREE from 'three';
import type { WaterQuality } from './types';

export interface WaterWakeImpulse {
  x: number;
  z: number;
  intensity: number; // 0..1
  radius: number; // meters
}

export interface WaterUpdateParams {
  time: number;
  sunDir: THREE.Vector3;
  sunColor: THREE.Color;
  skyZenith: THREE.Color;
  skyHorizon: THREE.Color;
  fogColor: THREE.Color;
  fogDensity: number;
  rainIntensity: number; // 0..1
  isNight: boolean;
  wakes: readonly WaterWakeImpulse[];
}

interface WaterBodyEntry {
  id: 'ganga' | 'dal_lake' | 'taj_pool' | 'park_lake' | 'harbour';
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  surfaceY: number;
  centerX: number;
  centerZ: number;
  halfW: number;
  halfD: number;
}

const BIAS_MATRIX = new THREE.Matrix4().set(
  0.5, 0.0, 0.0, 0.5,
  0.0, 0.5, 0.0, 0.5,
  0.0, 0.0, 0.5, 0.5,
  0.0, 0.0, 0.0, 1.0,
);

const WATER_VERTEX_SHADER = /* glsl */ `
uniform float uTime;
uniform float uWaterType; // 0 = Ganga river, 1 = Dal lake, 2 = Taj pool
uniform float uRainIntensity;
uniform float uQuality; // 0 = low, 1 = med, 2 = high, 3 = ultra
uniform mat4 uReflectMatrix;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec4 vReflectCoord;
varying float vWaveCrest;

// Directional Gerstner wave helper
vec3 evalWave(vec2 xz, vec2 dir, float freq, float steepness, float speed, float time, inout vec3 tangentX, inout vec3 tangentZ) {
  float phase = dot(dir, xz) * freq + time * speed;
  float c = cos(phase);
  float s = sin(phase);
  float a = steepness / freq;

  tangentX += vec3(-dir.x * dir.x * steepness * s, dir.x * steepness * c, -dir.x * dir.y * steepness * s);
  tangentZ += vec3(-dir.x * dir.y * steepness * s, dir.y * steepness * c, -dir.y * dir.y * steepness * s);
  return vec3(dir.x * a * c, a * s, dir.y * a * c);
}

void main() {
  vec4 worldBase = modelMatrix * vec4(position, 1.0);
  vec2 xz = worldBase.xz;

  // Damp waves near riverbanks / stone edges so shoreline stays grounded without clipping stone steps
  float edgeDamp = 1.0;
  float baseAmp = 1.0;
  if (uWaterType < 0.5) {
    float bankDist = min(abs(xz.x - 70.2), abs(107.8 - xz.x));
    edgeDamp = smoothstep(0.0, 4.2, bankDist);
    baseAmp = 1.0 + uRainIntensity * 0.65;
  } else if (uWaterType < 1.5) {
    float dx = max(0.0, 10.6 - abs(xz.x + 40.0));
    float dz = max(0.0, 8.6 - abs(xz.y - 44.0));
    edgeDamp = smoothstep(0.0, 2.5, min(dx, dz));
    baseAmp = 0.36 + uRainIntensity * 0.25;
  } else if (uWaterType < 2.5) {
    float dx = max(0.0, 3.8 - abs(xz.x));
    float dz = max(0.0, 14.0 - abs(xz.y + 150.0));
    edgeDamp = smoothstep(0.0, 1.4, min(dx, dz));
    baseAmp = 0.08 + uRainIntensity * 0.14;
  } else if (uWaterType < 3.5) {
    float distR = max(0.0, 34.0 - length(xz - vec2(-430.0, -410.0)));
    edgeDamp = smoothstep(0.0, 4.0, distR);
    baseAmp = 0.42 + uRainIntensity * 0.3;
  } else {
    float edgeX = min(max(0.0, xz.x - 260.0), max(0.0, 800.0 - xz.x));
    float edgeZ = min(max(0.0, xz.y - 320.0), max(0.0, 740.0 - xz.y));
    edgeDamp = smoothstep(0.0, 6.0, min(edgeX, edgeZ));
    baseAmp = 1.2 + uRainIntensity * 0.7;
  }

  vec3 tangentX = vec3(1.0, 0.0, 0.0);
  vec3 tangentZ = vec3(0.0, 0.0, 1.0);
  vec3 disp = vec3(0.0);

  float amp = baseAmp * edgeDamp;
  disp += evalWave(xz, normalize(vec2(0.28, -0.96)), 0.34, 0.14 * amp, 1.45, uTime, tangentX, tangentZ);
  disp += evalWave(xz, normalize(vec2(-0.62, -0.78)), 0.58, 0.10 * amp, 1.85, uTime, tangentX, tangentZ);

  if (uQuality >= 0.5) {
    disp += evalWave(xz, normalize(vec2(0.84, 0.54)), 0.95, 0.07 * amp, 2.25, uTime, tangentX, tangentZ);
    disp += evalWave(xz, normalize(vec2(-0.35, 0.94)), 1.48, 0.045 * amp, 2.75, uTime, tangentX, tangentZ);
  }

  vec4 displacedWorld = worldBase + vec4(disp, 0.0);
  vWorldPos = displacedWorld.xyz;
  vWorldNormal = normalize(cross(tangentZ, tangentX));
  vWaveCrest = clamp(disp.y * 3.8, -1.0, 1.0);
  vReflectCoord = uReflectMatrix * displacedWorld;

  gl_Position = projectionMatrix * viewMatrix * displacedWorld;
}
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uWaterType; // 0 = Ganga river, 1 = Dal lake, 2 = Taj pool
uniform float uQuality;
uniform float uRainIntensity;
uniform float uIsNight;
uniform float uFogDensity;
uniform float uHasPlanarReflection;
uniform sampler2D uReflectionMap;

uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyZenith;
uniform vec3 uSkyHorizon;
uniform vec3 uFogColor;
uniform vec4 uWakes[4];

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec4 vReflectCoord;
varying float vWaveCrest;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * valueNoise(p);
    p = rot * p * 2.05 + vec2(13.1, 7.7);
    a *= 0.5;
  }
  return v;
}

float waveHeightField(vec2 p, float t, float flowScale) {
  vec2 flow = vec2(0.0, -t * 1.1 * flowScale);
  float h = 0.0;
  h += sin(dot(p + flow, vec2(1.7, -2.3)) + t * 1.4) * 0.34;
  h += sin(dot(p - flow * 0.6, vec2(-2.9, -1.6)) + t * 1.9) * 0.24;
  if (uQuality >= 0.5) {
    h += (fbm((p + flow * 0.8) * 0.65) - 0.5) * 0.48;
    h += (fbm((p - flow * 0.5) * 1.65) - 0.5) * 0.24;
  }
  return h;
}

// Procedural concentric monsoon raindrop ripples across surface
vec2 rainRippleGrad(vec2 p, float t) {
  if (uRainIntensity <= 0.02 || uQuality < 0.5) return vec2(0.0);
  vec2 grad = vec2(0.0);
  for (int layer = 0; layer < 2; layer++) {
    float scale = layer == 0 ? 1.35 : 2.15;
    vec2 uv = p * scale;
    vec2 cell = floor(uv);
    vec2 local = fract(uv) - 0.5;
    float rnd = hash21(cell + float(layer) * 31.7);
    float age = fract(t * (0.95 + rnd * 0.55) + rnd);
    vec2 center = (vec2(hash21(cell + 3.1), hash21(cell + 9.4)) - 0.5) * 0.52;
    vec2 diff = local - center;
    float d = length(diff) + 0.0001;
    float ringR = age * 0.45;
    float envelope = exp(-abs(d - ringR) * 18.0) * (1.0 - age) * smoothstep(0.0, 0.12, age);
    float slope = sin((d - ringR) * 38.0) * envelope;
    grad += (diff / d) * slope * 0.28;
  }
  return grad * uRainIntensity;
}

void computeWaterGeometryInfo(vec2 xz, out float shoreDist, out float obstacleDist, out float depthMeters) {
  if (uWaterType < 0.5) {
    // Cyber-Ganga channel (x in [70.0 .. 108.0], z in [-920 .. 920])
    float leftBank = max(0.0, xz.x - 70.0);
    float rightBank = max(0.0, 108.0 - xz.x);
    float endCap = max(0.0, 918.0 - abs(xz.y));
    shoreDist = min(min(leftBank, rightBank), endCap);

    // Bridge & pier contact zones for realistic bridge foam
    float mainBridgePiers = min(
      length((xz - vec2(80.0, 0.0)) * vec2(1.0, 0.45)),
      length((xz - vec2(98.0, 0.0)) * vec2(1.0, 0.45))
    ) - 1.6;
    float pierDeck = max(abs(xz.x - 105.0) - 7.0, abs(xz.y - 42.0) - 3.8);
    float northBridge = abs(xz.y + 83.4 - (xz.x - 89.0) * 1.05) - 6.8;
    float southBridge = abs(xz.y - 83.4 + (xz.x - 89.0) * 1.05) - 6.8;
    float spanX = abs(xz.x - 89.0) - 18.5;
    float expressPiers = min(max(northBridge, spanX), max(southBridge, spanX));
    float ringPiers = min(abs(length(xz) - 420.0), abs(length(xz) - 780.0)) - 9.5;
    float aveBridges = min(abs(abs(xz.y) - 240.0), abs(abs(xz.y) - 520.0)) - 7.5;

    obstacleDist = min(min(mainBridgePiers, min(max(pierDeck, -2.0), expressPiers)), min(ringPiers, aveBridges));
    depthMeters = clamp(shoreDist * 0.24, 0.18, 2.2);
  } else if (uWaterType < 1.5) {
    // Dal Lake Oasis centered at (-40, 44), 21.6m x 17.6m
    float dx = max(0.0, 10.75 - abs(xz.x + 40.0));
    float dz = max(0.0, 8.75 - abs(xz.y - 44.0));
    shoreDist = min(dx, dz);
    float houseboat = max(abs(xz.x + 44.5) - 3.8, abs(xz.y - 39.8) - 1.8);
    obstacleDist = houseboat;
    depthMeters = clamp(shoreDist * 0.22, 0.14, 0.95);
  } else if (uWaterType < 2.5) {
    // Taj Charbagh Reflecting Pool centered at (0, -150), 7.6m x 28m
    float dx = max(0.0, 3.8 - abs(xz.x));
    float dz = max(0.0, 14.0 - abs(xz.y + 150.0));
    shoreDist = min(dx, dz);
    obstacleDist = 99.0;
    depthMeters = clamp(shoreDist * 0.35, 0.2, 0.8);
  } else if (uWaterType < 3.5) {
    // Surya Central Park Botanical Lake centered at (-430, -410), radius 34m
    shoreDist = max(0.0, 34.0 - length(xz - vec2(-430.0, -410.0)));
    obstacleDist = 99.0;
    depthMeters = clamp(shoreDist * 0.18, 0.16, 1.3);
  } else {
    // Sangam Deep Harbour Basin (x in [260..800], z in [320..740]) with two container piers
    float edgeX = min(max(0.0, xz.x - 260.0), max(0.0, 800.0 - xz.x));
    float edgeZ = min(max(0.0, xz.y - 320.0), max(0.0, 740.0 - xz.y));
    shoreDist = min(edgeX, edgeZ);
    float pierN = max(abs(xz.x - 423.0) - 167.0, abs(xz.y - 405.0) - 19.0);
    float pierS = max(abs(xz.x - 423.0) - 167.0, abs(xz.y - 615.0) - 19.0);
    float causeway = abs(length(xz) - 780.0) - 10.5;
    obstacleDist = min(min(pierN, pierS), causeway);
    depthMeters = clamp(shoreDist * 0.28, 0.22, 2.5);
  }
}

void main() {
  vec2 xz = vWorldPos.xz;
  float flowScale = uWaterType < 0.5 ? 1.0 : (uWaterType < 1.5 ? 0.28 : (uWaterType < 2.5 ? 0.08 : (uWaterType < 3.5 ? 0.32 : 0.72)));
  float normalStrength = uWaterType < 0.5 ? 0.24 : (uWaterType < 1.5 ? 0.13 : (uWaterType < 2.5 ? 0.055 : (uWaterType < 3.5 ? 0.14 : 0.26)));
  normalStrength *= (1.0 + uRainIntensity * 0.45);

  // World-space finite-difference normal perturbation + raindrop gradients
  float eps = 0.22;
  float hC = waveHeightField(xz, uTime, flowScale);
  float hX = waveHeightField(xz + vec2(eps, 0.0), uTime, flowScale);
  float hZ = waveHeightField(xz + vec2(0.0, eps), uTime, flowScale);
  vec2 rainG = rainRippleGrad(xz, uTime);

  vec3 detailN = normalize(vec3(
    (hC - hX) * normalStrength / eps - rainG.x,
    1.0,
    (hC - hZ) * normalStrength / eps - rainG.y
  ));
  vec3 N = normalize(vec3(
    vWorldNormal.x + detailN.x,
    vWorldNormal.y,
    vWorldNormal.z + detailN.z
  ));

  vec3 viewVec = cameraPosition - vWorldPos;
  float viewDist = length(viewVec);
  vec3 V = viewVec / max(0.0001, viewDist);
  vec3 L = normalize(uSunDir);
  vec3 R = reflect(-V, N);
  R.y = max(0.015, R.y);

  // Water geometry depth & shore info
  float shoreDist;
  float obstacleDist;
  float depthMeters;
  computeWaterGeometryInfo(xz, shoreDist, obstacleDist, depthMeters);
  float depth01 = clamp(depthMeters / 1.85, 0.0, 1.0);

  // Depth-based water absorption palette (jade shallows -> deep indigo-teal)
  vec3 shallowCol = uWaterType < 1.5
    ? mix(vec3(0.06, 0.42, 0.48), vec3(0.03, 0.22, 0.29), uIsNight * 0.72)
    : mix(vec3(0.05, 0.36, 0.44), vec3(0.02, 0.18, 0.26), uIsNight * 0.75);
  vec3 deepCol = mix(vec3(0.012, 0.105, 0.165), vec3(0.008, 0.042, 0.088), uIsNight * 0.8);
  vec3 waterBody = mix(shallowCol, deepCol, pow(depth01, 0.72));

  // Subtle sunlit riverbed caustics in shallow water
  if (uQuality >= 0.5) {
    float c1 = valueNoise(xz * 1.8 + vec2(uTime * 0.55, -uTime * 0.8));
    float c2 = valueNoise(xz * 2.4 - vec2(uTime * 0.4, uTime * 0.65));
    float caustic = pow(clamp(1.0 - abs(c1 - c2) * 3.8, 0.0, 1.0), 3.0);
    float shallowMask = (1.0 - depth01) * (1.0 - uRainIntensity * 0.65) * (1.0 - uIsNight * 0.6);
    waterBody += uSunColor * caustic * shallowMask * 0.22;
  }

  // Subsurface scattering glow through wave crests toward sunlight
  vec3 sssDir = normalize(L + N * 0.55);
  float sss = pow(clamp(dot(V, -sssDir), 0.0, 1.0), 3.0) * clamp(0.35 + vWaveCrest * 0.8, 0.0, 1.0);
  waterBody += vec3(0.04, 0.38, 0.42) * sss * (1.0 - uIsNight * 0.7) * 0.42;

  // Sky dome reflection + Surya Nagar night neon shimmer
  float skyT = pow(clamp(R.y, 0.0, 1.0), 0.52);
  vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, skyT);
  if (uIsNight > 0.05) {
    float cityGlow = pow(1.0 - clamp(R.y, 0.0, 1.0), 3.5);
    float neonMix = 0.5 + 0.5 * sin(xz.y * 0.09 + R.x * 2.8);
    vec3 neonBand = mix(vec3(0.96, 0.62, 0.08), vec3(0.13, 0.83, 0.93), neonMix);
    skyRefl += neonBand * cityGlow * uIsNight * 0.28;
  }

  // Real-time planar scene reflection on High / Ultra
  vec3 envRefl = skyRefl;
  if (uHasPlanarReflection > 0.5 && vReflectCoord.w > 0.001) {
    vec2 projUv = vReflectCoord.xy / vReflectCoord.w;
    float distortAmt = uWaterType > 1.5 ? 0.025 : 0.055;
    vec2 reflUv = projUv + N.xz * distortAmt;
    float uvBounds = step(0.005, reflUv.x) * step(reflUv.x, 0.995) * step(0.005, reflUv.y) * step(reflUv.y, 0.995);
    if (uvBounds > 0.5) {
      vec3 planar = texture2D(uReflectionMap, clamp(reflUv, 0.005, 0.995)).rgb;
      float edgeFade = smoothstep(0.0, 0.08, min(min(reflUv.x, 1.0 - reflUv.x), min(reflUv.y, 1.0 - reflUv.y)));
      envRefl = mix(skyRefl, planar, edgeFade * 0.88);
    }
  }

  // Sun / Moon specular highlights (crisp core + soft broad sheen)
  vec3 H = normalize(L + V);
  float specTight = pow(max(dot(N, H), 0.0), mix(180.0, 320.0, clamp(uQuality / 3.0, 0.0, 1.0)));
  float specBroad = pow(max(dot(N, H), 0.0), 28.0) * 0.14;
  float rainSpecDamp = 1.0 - uRainIntensity * 0.55;
  vec3 specular = uSunColor * (specTight * 1.45 + specBroad) * rainSpecDamp;

  // Schlick Fresnel reflection blend
  float NoV = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = clamp(0.03 + 0.97 * pow(1.0 - NoV, 4.6), 0.0, 0.96);
  vec3 color = mix(waterBody, envRefl, fresnel) + specular;

  // Animated lacy shoreline, bridge-pier, and dynamic wake foam
  float foamNoise = fbm(xz * 1.35 + vec2(uTime * 0.25, -uTime * 0.55));
  float shoreWave = sin(shoreDist * 4.5 - uTime * 2.6 + foamNoise * 3.0) * 0.5 + 0.5;
  float shoreFoam = (1.0 - smoothstep(0.0, 1.35, shoreDist)) * smoothstep(0.28, 0.72, foamNoise * 0.75 + shoreWave * 0.45);
  float pierFoam = (1.0 - smoothstep(0.0, 2.2, max(0.0, obstacleDist))) * smoothstep(0.32, 0.76, foamNoise);

  float wakeFoam = 0.0;
  for (int w = 0; w < 4; w++) {
    vec4 wk = uWakes[w];
    if (wk.z > 0.01) {
      float d = length(xz - wk.xy);
      float ring = abs(d - wk.w * (0.45 + fract(uTime * 1.1 + float(w) * 0.25) * 0.75));
      float innerRing = exp(-ring * 3.8) * smoothstep(wk.w * 2.2, 0.0, d);
      float centerChurn = smoothstep(wk.w * 0.9, 0.0, d) * 0.65;
      wakeFoam += (innerRing + centerChurn) * wk.z;
    }
  }

  float crestFoam = smoothstep(0.45, 0.9, vWaveCrest + foamNoise * 0.25) * (0.12 + uRainIntensity * 0.25);
  float totalFoam = clamp((shoreFoam * 0.68 + pierFoam * 0.72 + wakeFoam * 0.85 + crestFoam) * (uWaterType > 1.5 ? 0.35 : 1.0), 0.0, 0.92);
  vec3 foamColor = mix(vec3(0.84, 0.93, 0.96), vec3(0.42, 0.52, 0.62), uIsNight * 0.72);
  color = mix(color, foamColor, totalFoam);

  // Soft shoreline edge opacity + deep opacity
  float shoreAlpha = smoothstep(0.0, 0.28, shoreDist);
  float alpha = clamp(mix(0.68, 0.96, max(depth01, max(fresnel, totalFoam))) * shoreAlpha, 0.25, 0.98);

  // Match scene.fog (FogExp2) seamlessly
  float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * viewDist * viewDist);
  color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

  gl_FragColor = vec4(color, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export class WaterSystem {
  private readonly scene: THREE.Scene;
  private readonly bodies: WaterBodyEntry[] = [];
  private readonly reflectCamera = new THREE.PerspectiveCamera();
  private reflectTarget: THREE.WebGLRenderTarget | null = null;
  private readonly fallbackTex: THREE.DataTexture;
  private reflectResolution = 512;
  private quality: WaterQuality = 'high';
  private isSoftwareGl = false;
  private frameCounter = 0;
  private hasRenderedReflection = false;
  private lastReflectedBodyId: WaterBodyEntry['id'] | null = null;

  // Scratch math objects (zero GC allocations per frame)
  private readonly _reflectMatrix = new THREE.Matrix4();
  private readonly _mirrorNormal = new THREE.Vector3(0, 1, 0);
  private readonly _mirrorPoint = new THREE.Vector3();
  private readonly _clipPlane = new THREE.Plane();
  private readonly _clipVec4 = new THREE.Vector4();
  private readonly _qVec = new THREE.Vector4();
  private readonly _lookTarget = new THREE.Vector3();
  private readonly _camFwd = new THREE.Vector3();
  private readonly _wakeVecs: THREE.Vector4[] = [
    new THREE.Vector4(),
    new THREE.Vector4(),
    new THREE.Vector4(),
    new THREE.Vector4(),
  ];

  constructor(scene: THREE.Scene, quality: WaterQuality = 'high', isSoftwareGl = false) {
    this.scene = scene;
    this.isSoftwareGl = isSoftwareGl;
    this.fallbackTex = new THREE.DataTexture(new Uint8Array([12, 36, 52, 255]), 1, 1, THREE.RGBAFormat);
    this.fallbackTex.needsUpdate = true;
    this.setQuality(quality, isSoftwareGl);

    // 1. Cyber-Ganga River (East channel extended across 2 km city: x=89, z=-920..920, y=-0.35)
    this.addBody('ganga', {
      width: 38,
      depth: 1840,
      segX: 28,
      segZ: 340,
      x: 89,
      y: -0.35,
      z: 0,
      waterType: 0,
    });

    // 2. Dal Lake Oasis (SW Sanctuary: x=-40, z=44, y=0.24)
    this.addBody('dal_lake', {
      width: 21.6,
      depth: 17.6,
      segX: 40,
      segZ: 34,
      x: -40,
      y: 0.24,
      z: 44,
      waterType: 1,
    });

    // 3. Taj-2099 Charbagh Reflecting Pool (North Monument: x=0, z=-150, y=0.44)
    this.addBody('taj_pool', {
      width: 7.6,
      depth: 28,
      segX: 16,
      segZ: 48,
      x: 0,
      y: 0.44,
      z: -150,
      waterType: 2,
    });

    // 4. Surya Central Park Botanical Lake (NW Sector: x=-430, z=-410, y=0.08)
    this.addBody('park_lake', {
      width: 68,
      depth: 68,
      segX: 48,
      segZ: 48,
      x: -430,
      y: 0.08,
      z: -410,
      waterType: 3,
      circleRadius: 34,
    });

    // 5. Sangam Deep Harbour Basin (SE Port: x=530, z=530, 540m x 420m, y=-0.35)
    this.addBody('harbour', {
      width: 540,
      depth: 420,
      segX: 96,
      segZ: 76,
      x: 530,
      y: -0.35,
      z: 530,
      waterType: 4,
    });
  }

  private addBody(
    id: WaterBodyEntry['id'],
    cfg: {
      width: number;
      depth: number;
      segX: number;
      segZ: number;
      x: number;
      y: number;
      z: number;
      waterType: number;
      circleRadius?: number;
    },
  ): void {
    const geo = cfg.circleRadius
      ? new THREE.CircleGeometry(cfg.circleRadius, 56)
      : new THREE.PlaneGeometry(cfg.width, cfg.depth, cfg.segX, cfg.segZ);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      vertexShader: WATER_VERTEX_SHADER,
      fragmentShader: WATER_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: true,
      uniforms: {
        uTime: { value: 0 },
        uWaterType: { value: cfg.waterType },
        uQuality: { value: this.qualityScalar() },
        uRainIntensity: { value: 0 },
        uIsNight: { value: 0 },
        uFogDensity: { value: 0.0025 },
        uHasPlanarReflection: { value: 0 },
        uReflectionMap: { value: this.reflectTarget?.texture ?? this.fallbackTex },
        uReflectMatrix: { value: new THREE.Matrix4() },
        uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) },
        uSunColor: { value: new THREE.Color(0xfff5e4) },
        uSkyZenith: { value: new THREE.Color(0x3a6ea5) },
        uSkyHorizon: { value: new THREE.Color(0x7ca3cb) },
        uFogColor: { value: new THREE.Color(0x6088b5) },
        uWakes: { value: this._wakeVecs },
      },
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cfg.x, cfg.y, cfg.z);
    mesh.renderOrder = 2;
    this.scene.add(mesh);

    this.bodies.push({
      id,
      mesh,
      material: mat,
      surfaceY: cfg.y,
      centerX: cfg.x,
      centerZ: cfg.z,
      halfW: cfg.width * 0.5,
      halfD: cfg.depth * 0.5,
    });
  }

  private qualityScalar(): number {
    if (this.quality === 'low') return 0;
    if (this.quality === 'medium') return 1;
    if (this.quality === 'high') return 2;
    return 3;
  }

  public setQuality(quality: WaterQuality, isSoftwareGl = this.isSoftwareGl): void {
    this.quality = quality;
    this.isSoftwareGl = isSoftwareGl;
    const usePlanar = !isSoftwareGl && (quality === 'high' || quality === 'ultra');
    const desiredRes = quality === 'ultra' ? 768 : 512;

    if (usePlanar) {
      if (!this.reflectTarget || this.reflectResolution !== desiredRes) {
        this.reflectTarget?.dispose();
        this.reflectResolution = desiredRes;
        this.reflectTarget = new THREE.WebGLRenderTarget(desiredRes, desiredRes, {
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          format: THREE.RGBAFormat,
          depthBuffer: true,
        });
        this.hasRenderedReflection = false;
      }
    } else if (this.reflectTarget) {
      this.reflectTarget.dispose();
      this.reflectTarget = null;
      this.hasRenderedReflection = false;
      this.lastReflectedBodyId = null;
    }

    const qScalar = this.qualityScalar();
    for (const body of this.bodies) {
      body.material.uniforms.uQuality.value = qScalar;
      body.material.uniforms.uReflectionMap.value = this.reflectTarget?.texture ?? this.fallbackTex;
      if (!usePlanar) {
        body.material.uniforms.uHasPlanarReflection.value = 0;
      }
    }
  }

  public update(params: WaterUpdateParams): void {
    for (let i = 0; i < 4; i++) {
      const w = params.wakes[i];
      if (w && w.intensity > 0.005) {
        this._wakeVecs[i].set(w.x, w.z, w.intensity, w.radius);
      } else {
        this._wakeVecs[i].set(0, 0, 0, 1);
      }
    }

    const nightAmt = params.isNight ? 1.0 : 0.0;
    for (const body of this.bodies) {
      const u = body.material.uniforms;
      u.uTime.value = params.time;
      u.uSunDir.value.copy(params.sunDir);
      u.uSunColor.value.copy(params.sunColor);
      u.uSkyZenith.value.copy(params.skyZenith);
      u.uSkyHorizon.value.copy(params.skyHorizon);
      u.uFogColor.value.copy(params.fogColor);
      u.uFogDensity.value = params.fogDensity;
      u.uRainIntensity.value = params.rainIntensity;
      u.uIsNight.value = nightAmt;
    }
  }

  /**
   * Renders real-time planar reflection into an offscreen render target for High/Ultra quality
   * when the camera is near any water surface and above water level.
   */
  public renderReflection(renderer: THREE.WebGLRenderer, mainCamera: THREE.PerspectiveCamera): void {
    const usePlanar =
      !this.isSoftwareGl &&
      this.reflectTarget !== null &&
      (this.quality === 'high' || this.quality === 'ultra');

    if (!usePlanar || !this.reflectTarget) {
      for (const body of this.bodies) {
        body.material.uniforms.uHasPlanarReflection.value = 0;
      }
      return;
    }

    // Pick closest water body within 230m of camera
    let closestBody: WaterBodyEntry | null = null;
    let closestDist = 230;
    for (const body of this.bodies) {
      const dx = Math.max(0, Math.abs(mainCamera.position.x - body.centerX) - body.halfW);
      const dz = Math.max(0, Math.abs(mainCamera.position.z - body.centerZ) - body.halfD);
      const d = Math.hypot(dx, dz);
      if (d < closestDist) {
        closestDist = d;
        closestBody = body;
      }
    }

    if (!closestBody || mainCamera.position.y < closestBody.surfaceY + 0.08) {
      for (const body of this.bodies) {
        body.material.uniforms.uHasPlanarReflection.value = 0;
      }
      return;
    }

    // On High tier, throttle offscreen planar reflection to every 2nd frame for smooth 60fps mobile/laptop budgets
    // Always render immediately on the first frame or when switching active water bodies
    const switchedBody = this.lastReflectedBodyId !== closestBody.id;
    this.frameCounter = (this.frameCounter + 1) % 2;
    const planeY = closestBody.surfaceY;

    // Position mirrored reflection camera cleanly across y = planeY
    mainCamera.updateMatrixWorld();
    mainCamera.getWorldDirection(this._camFwd);
    this._lookTarget.copy(mainCamera.position).addScaledVector(this._camFwd, 20);

    this.reflectCamera.fov = mainCamera.fov;
    this.reflectCamera.aspect = mainCamera.aspect;
    this.reflectCamera.near = mainCamera.near;
    this.reflectCamera.far = mainCamera.far;
    this.reflectCamera.position.set(
      mainCamera.position.x,
      2 * planeY - mainCamera.position.y,
      mainCamera.position.z,
    );
    this.reflectCamera.up.set(0, 1, 0);
    this.reflectCamera.lookAt(
      this._lookTarget.x,
      2 * planeY - this._lookTarget.y,
      this._lookTarget.z,
    );
    this.reflectCamera.updateMatrixWorld();
    this.reflectCamera.updateProjectionMatrix();

    // Apply oblique near-plane clipping (Eric Lengyel method) so geometry below water plane isn't reflected
    this._mirrorPoint.set(0, planeY, 0);
    this._clipPlane.setFromNormalAndCoplanarPoint(this._mirrorNormal, this._mirrorPoint);
    this._clipPlane.applyMatrix4(this.reflectCamera.matrixWorldInverse);
    this._clipVec4.set(
      this._clipPlane.normal.x,
      this._clipPlane.normal.y,
      this._clipPlane.normal.z,
      this._clipPlane.constant,
    );

    const proj = this.reflectCamera.projectionMatrix;
    const elems = proj.elements;
    this._qVec.x = (Math.sign(this._clipVec4.x) + elems[8]) / elems[0];
    this._qVec.y = (Math.sign(this._clipVec4.y) + elems[9]) / elems[5];
    this._qVec.z = -1.0;
    this._qVec.w = (1.0 + elems[10]) / elems[14];
    this._clipVec4.multiplyScalar(2.0 / this._clipVec4.dot(this._qVec));
    elems[2] = this._clipVec4.x;
    elems[6] = this._clipVec4.y;
    elems[10] = this._clipVec4.z + 1.0;
    elems[14] = this._clipVec4.w;

    this._reflectMatrix
      .copy(BIAS_MATRIX)
      .multiply(this.reflectCamera.projectionMatrix)
      .multiply(this.reflectCamera.matrixWorldInverse);

    for (const body of this.bodies) {
      const samePlane = Math.abs(body.surfaceY - planeY) < 0.05;
      body.material.uniforms.uReflectMatrix.value.copy(this._reflectMatrix);
      body.material.uniforms.uReflectionMap.value = this.reflectTarget.texture;
      body.material.uniforms.uHasPlanarReflection.value = samePlane ? 1 : 0;
    }

    if (this.quality === 'high' && this.frameCounter === 1 && this.hasRenderedReflection && !switchedBody) {
      return;
    }

    // Render scene into reflection target with water meshes temporarily hidden
    for (const body of this.bodies) body.mesh.visible = false;
    const prevTarget = renderer.getRenderTarget();
    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.reflectTarget);
    renderer.state.buffers.depth.setMask(true);
    renderer.clear();
    renderer.render(this.scene, this.reflectCamera);
    renderer.setRenderTarget(prevTarget);
    renderer.shadowMap.autoUpdate = prevShadowAuto;
    for (const body of this.bodies) body.mesh.visible = true;
    this.hasRenderedReflection = true;
    this.lastReflectedBodyId = closestBody.id;
  }

  public dispose(): void {
    for (const body of this.bodies) {
      this.scene.remove(body.mesh);
      body.mesh.geometry.dispose();
      body.material.dispose();
    }
    this.bodies.length = 0;
    this.reflectTarget?.dispose();
    this.reflectTarget = null;
    this.fallbackTex.dispose();
  }
}
