import * as THREE from 'three';
import type { EnemyKind, EnterableVenueDef, VehicleKind, WeaponId } from './types';
import type { BuildingFootprint } from './worldData';
import {
  createFabricWeaveTexture,
  createLicensePlateTexture,
  createNeonSignTexture,
  createSkinDetailTexture,
} from './textures';

const skinTexCache = new Map<string, THREE.CanvasTexture>();
function getSkinTex(hexNum: number): THREE.CanvasTexture {
  const hex = '#' + hexNum.toString(16).padStart(6, '0');
  let tex = skinTexCache.get(hex);
  if (!tex) {
    tex = createSkinDetailTexture(hex);
    skinTexCache.set(hex, tex);
  }
  return tex;
}

const fabricTexCache = new Map<string, THREE.CanvasTexture>();
function getFabricTex(hexNum: number): THREE.CanvasTexture {
  const hex = '#' + hexNum.toString(16).padStart(6, '0');
  let tex = fabricTexCache.get(hex);
  if (!tex) {
    tex = createFabricWeaveTexture(hex, 0.06);
    fabricTexCache.set(hex, tex);
  }
  return tex;
}

export interface HumanoidRig {
  root: THREE.Group;
  pelvisGroup: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  leftElbow: THREE.Group;
  rightArm: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightLeg: THREE.Group;
  rightKnee: THREE.Group;
  visorMat: THREE.MeshStandardMaterial;
  mouthMesh: THREE.Mesh;
  eyelids: THREE.Mesh[];
  witnessMarker: THREE.Mesh;
  pistolMesh: THREE.Group;
  rifleMesh: THREE.Group;
  shotgunMesh: THREE.Group;
  leftKnuckle: THREE.Mesh;
  rightKnuckle: THREE.Mesh;
  muzzleFlash: THREE.Mesh;
  muzzleAnchor: THREE.Object3D;
}

export type PlayerRig = HumanoidRig;

export interface NpcEnemyRig extends HumanoidRig {
  shieldMesh?: THREE.Mesh;
  telegraphRing: THREE.Mesh;
}

export type DroneRig = NpcEnemyRig;

export function createContactShadowDisc(shadowTex: THREE.CanvasTexture, radius: number): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 24);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.56,
  });
  const disc = new THREE.Mesh(geo, mat);
  disc.position.y = 0.025;
  return disc;
}

function createPistolMesh(): { group: THREE.Group; muzzle: THREE.Object3D } {
  const group = new THREE.Group();
  const gunmetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.26,
    metalness: 0.88,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.84,
    metalness: 0.14,
  });
  const coilMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.85,
    roughness: 0.2,
  });

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.068), gripMat);
  grip.position.set(0, -0.052, -0.032);
  grip.rotation.x = 0.22;
  group.add(grip);

  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.075, 0.3), gunmetal);
  slide.position.set(0, 0.04, 0.08);
  slide.castShadow = true;
  group.add(slide);

  const coil = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.022, 0.18), coilMat);
  coil.position.set(0, 0.048, 0.11);
  group.add(coil);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.08, 10), gunmetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.04, 0.25);
  group.add(barrel);

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.04, 0.31);
  group.add(muzzle);

  return { group, muzzle };
}

function createRifleMesh(): { group: THREE.Group; muzzle: THREE.Object3D } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x181c28,
    roughness: 0.32,
    metalness: 0.84,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.25,
    metalness: 0.88,
  });
  const plasmaMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xf43f5e,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.1, 0.22), bodyMat);
  stock.position.set(0, 0.02, -0.13);
  group.add(stock);

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.4), bodyMat);
  receiver.position.set(0, 0.04, 0.12);
  receiver.castShadow = true;
  group.add(receiver);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.14, 0.062), bodyMat);
  grip.position.set(0, -0.062, 0.02);
  grip.rotation.x = 0.2;
  group.add(grip);

  const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.068, 0.34), copperMat);
  shroud.position.set(0, 0.05, 0.42);
  group.add(shroud);

  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.024, 0.3), plasmaMat);
  rail.position.set(0, 0.05, 0.43);
  group.add(rail);

  const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.15, 10), bodyMat);
  scope.rotation.x = Math.PI / 2;
  scope.position.set(0, 0.118, 0.13);
  group.add(scope);

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.05, 0.62);
  group.add(muzzle);

  return { group, muzzle };
}

function createShotgunMesh(): { group: THREE.Group; muzzle: THREE.Object3D } {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.3,
    metalness: 0.85,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c2d16,
    roughness: 0.62,
    metalness: 0.12,
  });
  const plasmaMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.24), woodMat);
  stock.position.set(0, 0.01, -0.14);
  group.add(stock);

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.36), frameMat);
  receiver.position.set(0, 0.04, 0.12);
  receiver.castShadow = true;
  group.add(receiver);

  for (const bx of [-0.02, 0.02]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.019, 0.38, 10), frameMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(bx, 0.055, 0.44);
    group.add(barrel);
  }

  const pump = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.055, 0.22), woodMat);
  pump.position.set(0, -0.005, 0.38);
  group.add(pump);

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.026, 0.18), plasmaMat);
  core.position.set(0, 0.05, 0.18);
  group.add(core);

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.055, 0.65);
  group.add(muzzle);

  return { group, muzzle };
}

type HeadwearStyle = 'helmet' | 'police_cap' | 'hair' | 'turban' | 'chef_hat' | 'bun';
type ClothingStyle = 'jacket' | 'kurta' | 'blazer' | 'sari' | 'hoodie';

interface HumanoidPalette {
  jacket: number;
  shirt: number;
  accent: number;
  armor: number;
  pants: number;
  skin: number;
  visor: number;
  scale?: number;
  hasCrest?: boolean;
  headwear?: HeadwearStyle;
  clothingStyle?: ClothingStyle;
  hairColor?: number;
  hasBeard?: boolean;
  tacticalVest?: boolean;
  sunglasses?: boolean;
  irisColor?: number;
  shadowRadius?: number;
}

// Shared sculpted anatomical Lathe geometries (built once, zero per-NPC GC)
let _anatomyCache: {
  torsoCore: THREE.LatheGeometry;
  jacketShell: THREE.LatheGeometry;
  kurtaSkirt: THREE.LatheGeometry;
  upperArm: THREE.LatheGeometry;
  forearm: THREE.LatheGeometry;
  thigh: THREE.LatheGeometry;
  calf: THREE.LatheGeometry;
} | null = null;

function getAnatomyGeometries() {
  if (_anatomyCache) return _anatomyCache;

  const torsoPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.138, 0.02),
    new THREE.Vector2(0.134, 0.14), // natural waist taper
    new THREE.Vector2(0.158, 0.27), // lower ribs
    new THREE.Vector2(0.186, 0.39), // latissimus / pectoral chest
    new THREE.Vector2(0.172, 0.48), // shoulder slope
    new THREE.Vector2(0.068, 0.52), // neck base
  ];
  const torsoCore = new THREE.LatheGeometry(torsoPts, 20);

  // Open-front fitted jacket curve wrapping cleanly around ribs & back without protruding slab
  const jacketPts = [
    new THREE.Vector2(0.152, 0.01),
    new THREE.Vector2(0.146, 0.14),
    new THREE.Vector2(0.17, 0.27),
    new THREE.Vector2(0.198, 0.39),
    new THREE.Vector2(0.182, 0.485),
    new THREE.Vector2(0.09, 0.515),
  ];
  const jacketShell = new THREE.LatheGeometry(jacketPts, 20, 0.44, Math.PI * 2 - 0.88);

  const kurtaPts = [
    new THREE.Vector2(0.186, -0.22),
    new THREE.Vector2(0.168, -0.06),
    new THREE.Vector2(0.148, 0.08),
    new THREE.Vector2(0.168, 0.27),
    new THREE.Vector2(0.192, 0.4),
    new THREE.Vector2(0.175, 0.49),
    new THREE.Vector2(0.075, 0.525),
  ];
  const kurtaSkirt = new THREE.LatheGeometry(kurtaPts, 20);

  const upperArm = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.043, -0.265),
      new THREE.Vector2(0.052, -0.17),
      new THREE.Vector2(0.057, -0.09), // bicep/tricep swell
      new THREE.Vector2(0.062, -0.01), // deltoid head
      new THREE.Vector2(0.001, 0.01),
    ],
    14,
  );

  const forearm = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, -0.25),
      new THREE.Vector2(0.031, -0.24), // wrist
      new THREE.Vector2(0.037, -0.15),
      new THREE.Vector2(0.047, -0.06), // forearm flexor swell
      new THREE.Vector2(0.043, 0.0),
      new THREE.Vector2(0.001, 0.01),
    ],
    14,
  );

  const thigh = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, -0.415),
      new THREE.Vector2(0.055, -0.4), // knee top
      new THREE.Vector2(0.067, -0.25),
      new THREE.Vector2(0.082, -0.11), // quad / hamstring fullness
      new THREE.Vector2(0.08, 0.0),
      new THREE.Vector2(0.001, 0.015),
    ],
    14,
  );

  const calf = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, -0.39),
      new THREE.Vector2(0.037, -0.375), // ankle
      new THREE.Vector2(0.044, -0.27),
      new THREE.Vector2(0.061, -0.13), // gastrocnemius calf muscle
      new THREE.Vector2(0.055, -0.01),
      new THREE.Vector2(0.001, 0.01),
    ],
    14,
  );

  _anatomyCache = {
    torsoCore,
    jacketShell,
    kurtaSkirt,
    upperArm,
    forearm,
    thigh,
    calf,
  };
  return _anatomyCache;
}

/**
 * Realistic human-proportioned procedural 3D character (~1.78m height, 1:7.5 head-to-body ratio):
 * - Sculpted skull + jawline + cheekbones + ears + nose bridge + white sclera/colored iris/pupil/brows + expressive mouth
 * - Natural layered hair, beard, turban, or tactical headgear
 * - Tapered anatomical torso, open jacket lapels over undershirt, contoured limbs & multi-part articulated hands
 */
function buildArticulatedHumanoid(
  palette: HumanoidPalette,
  shadowTex: THREE.CanvasTexture,
): HumanoidRig {
  const root = new THREE.Group();
  root.add(createContactShadowDisc(shadowTex, palette.shadowRadius ?? 0.64));

  const scale = palette.scale ?? 1.0;
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.y = 0.91 * scale;
  if (scale !== 1) pelvisGroup.scale.setScalar(scale);
  root.add(pelvisGroup);

  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getFabricTex(palette.jacket),
    roughness: 0.74,
    metalness: 0.12,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getFabricTex(palette.shirt),
    roughness: 0.78,
    metalness: 0.06,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accent,
    roughness: 0.34,
    metalness: 0.68,
    emissive: palette.accent,
    emissiveIntensity: 0.16,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: palette.armor,
    roughness: 0.38,
    metalness: 0.65,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x161210,
    roughness: 0.56,
    metalness: 0.18,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getSkinTex(palette.skin),
    roughness: 0.64,
    metalness: 0.02,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: palette.visor,
    emissive: palette.visor,
    emissiveIntensity: 1.5,
    roughness: 0.14,
    metalness: 0.35,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getFabricTex(palette.pants),
    roughness: 0.82,
    metalness: 0.08,
  });

  const anatomy = getAnatomyGeometries();

  // Anatomical Pelvis & Leather Belt
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.15, 0.145, 18), pantsMat);
  pelvis.scale.set(1.16, 1, 0.74);
  pelvisGroup.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.151, 0.046, 18), leatherMat);
  belt.scale.set(1.18, 1, 0.76);
  belt.position.y = 0.058;
  pelvisGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.048, 0.022), accentMat);
  buckle.position.set(0, 0.058, 0.12);
  pelvisGroup.add(buckle);

  // Articulated Torso Pivot
  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 0.065;
  pelvisGroup.add(torsoPivot);

  const clothing = palette.clothingStyle ?? 'jacket';

  // Sculpted Lathe torso core (natural chest, ribs, waist taper)
  const chestCore = new THREE.Mesh(
    clothing === 'kurta' ? anatomy.kurtaSkirt : anatomy.torsoCore,
    clothing === 'kurta' ? jacketMat : shirtMat,
  );
  chestCore.scale.set(1.16, 1, 0.72);
  chestCore.castShadow = true;
  torsoPivot.add(chestCore);

  if (clothing === 'sari') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.21, 0.78, 18), jacketMat);
    skirt.scale.set(1.14, 1, 0.78);
    skirt.position.set(0, -0.42, 0);
    skirt.castShadow = true;
    pelvisGroup.add(skirt);

    const pallu = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.165, 0.48, 16, 1, false, -0.5, 3.2), accentMat);
    pallu.scale.set(1.18, 1, 0.75);
    pallu.rotation.z = -0.35;
    pallu.position.set(-0.02, 0.25, 0.01);
    torsoPivot.add(pallu);
  } else if (clothing === 'kurta') {
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.22, 0.02), accentMat);
    placket.position.set(0, 0.36, 0.128);
    torsoPivot.add(placket);
  } else {
    // Contoured wrap-around open-front jacket shell (smooth rounded back, zero boxy slab!)
    const jacketWrap = new THREE.Mesh(anatomy.jacketShell, jacketMat);
    jacketWrap.scale.set(1.16, 1, 0.73);
    jacketWrap.castShadow = true;
    torsoPivot.add(jacketWrap);

    if (clothing === 'hoodie') {
      const hood = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.042, 10, 18), jacketMat);
      hood.rotation.x = Math.PI / 2 + 0.35;
      hood.position.set(0, 0.49, -0.05);
      torsoPivot.add(hood);
    } else {
      for (const sx of [-1, 1]) {
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.024), accentMat);
        lapel.position.set(sx * 0.072, 0.37, 0.124);
        lapel.rotation.z = sx * 0.19;
        lapel.rotation.y = sx * -0.2;
        torsoPivot.add(lapel);
      }
    }
  }

  // Trapezius / Shoulders Bridge smoothly contoured into arm deltoids
  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.33, 10, 14), jacketMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.scale.set(0.95, 1, 0.8);
  shoulders.position.set(0, 0.482, -0.005);
  shoulders.castShadow = true;
  torsoPivot.add(shoulders);

  // Tailored Collar
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.022, 8, 18),
    clothing === 'kurta' ? accentMat : jacketMat,
  );
  collar.rotation.x = Math.PI / 2 + 0.16;
  collar.position.set(0, 0.522, 0.005);
  torsoPivot.add(collar);

  if (palette.tacticalVest) {
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.162, 0.3, 16), armorMat);
    vest.scale.set(1.16, 1, 0.76);
    vest.position.set(0, 0.31, 0.005);
    vest.castShadow = true;
    torsoPivot.add(vest);
  }

  // Realistic Neck & Sculpted Human Head (1:7.5 body proportion: ~0.23m head height)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.54, 0.01);
  torsoPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.11, 12), skinMat);
  neck.position.y = 0.045;
  headPivot.add(neck);

  const hairColor = palette.hairColor ?? 0x151314;
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.78,
    metalness: 0.05,
  });

  const headwear = palette.headwear ?? 'hair';
  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.112, 20, 18),
    headwear === 'helmet' ? armorMat : skinMat,
  );
  cranium.scale.set(0.88, 1.08, 0.98);
  cranium.position.set(0, 0.205, -0.005);
  cranium.castShadow = true;
  headPivot.add(cranium);

  // Sculpted Face Plane, Cheekbones & Jawline/Chin
  const cheekPlane = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.075, 0.085), skinMat);
  cheekPlane.position.set(0, 0.185, 0.055);
  headPivot.add(cheekPlane);

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.058, 0.075, 14), skinMat);
  jaw.scale.set(0.96, 1, 0.98);
  jaw.position.set(0, 0.138, 0.032);
  headPivot.add(jaw);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), skinMat);
  chin.scale.set(1.05, 0.8, 0.95);
  chin.position.set(0, 0.105, 0.056);
  headPivot.add(chin);

  // Anatomical Nose Bridge + Tip
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.048, 0.03), skinMat);
  noseBridge.position.set(0, 0.192, 0.104);
  noseBridge.rotation.x = -0.2;
  headPivot.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), skinMat);
  noseTip.position.set(0, 0.17, 0.116);
  headPivot.add(noseTip);

  // Ears (Left & Right)
  for (const ex of [-0.098, 0.098]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), skinMat);
    ear.scale.set(0.42, 1.25, 0.72);
    ear.position.set(ex, 0.192, -0.005);
    headPivot.add(ear);
  }

  // Expressive Mouth (animated vertically in cutscene dialogue)
  const lipMat = new THREE.MeshStandardMaterial({
    color: 0x5c2c24,
    roughness: 0.6,
  });
  const mouthMesh = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.012, 0.016), lipMat);
  mouthMesh.position.set(0, 0.134, 0.095);
  headPivot.add(mouthMesh);

  // Realistic Eyes (White Sclera + Colored Iris + Dark Pupil + Eyelids + Brows)
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({
    color: palette.irisColor ?? 0x3b2414,
    roughness: 0.22,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: 0.15 });
  const eyelidMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getSkinTex(palette.skin),
    roughness: 0.62,
  });
  const aviatorMat = new THREE.MeshPhysicalMaterial({
    color: 0x090f1c,
    roughness: 0.06,
    metalness: 0.88,
    clearcoat: 1.0,
  });

  const eyelids: THREE.Mesh[] = [];
  for (const ex of [-0.036, 0.036]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), scleraMat);
    sclera.scale.set(1.05, 0.78, 0.65);
    sclera.position.set(ex, 0.214, 0.092);
    headPivot.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), irisMat);
    iris.position.set(ex, 0.214, 0.101);
    headPivot.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), pupilMat);
    pupil.position.set(ex, 0.214, 0.106);
    headPivot.add(pupil);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.008, 0.016), eyelidMat);
    lid.position.set(ex, 0.223, 0.098);
    headPivot.add(lid);
    eyelids.push(lid);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.014), hairMat);
    brow.position.set(ex, 0.236, 0.098);
    brow.rotation.z = ex < 0 ? 0.08 : -0.08;
    headPivot.add(brow);
  }

  if (palette.hasBeard) {
    const beard = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.06, 0.07, 14), hairMat);
    beard.scale.set(0.98, 1, 0.96);
    beard.position.set(0, 0.125, 0.036);
    headPivot.add(beard);

    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.014, 0.022), hairMat);
    mustache.position.set(0, 0.148, 0.096);
    headPivot.add(mustache);
  }

  if (headwear === 'helmet') {
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.106, 0.106, 0.052, 16, 1, false, -0.95, 1.9),
      visorMat,
    );
    visor.position.set(0, 0.215, 0.018);
    headPivot.add(visor);

    if (palette.hasCrest !== false) {
      const crest = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.13, 4, 8), accentMat);
      crest.rotation.x = Math.PI / 2;
      crest.position.set(0, 0.33, -0.01);
      headPivot.add(crest);
    }
  } else if (headwear === 'police_cap') {
    const hairBack = new THREE.Mesh(
      new THREE.SphereGeometry(0.114, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat,
    );
    hairBack.position.set(0, 0.215, -0.01);
    headPivot.add(hairBack);

    const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.112, 0.068, 16), armorMat);
    capCrown.position.set(0, 0.285, -0.005);
    headPivot.add(capCrown);

    const capBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132, 0.132, 0.018, 16, 1, false, -0.82, 1.64),
      leatherMat,
    );
    capBrim.position.set(0, 0.252, 0.05);
    headPivot.add(capBrim);

    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.02, 0), accentMat);
    badge.position.set(0, 0.295, 0.115);
    headPivot.add(badge);
  } else if (headwear === 'turban') {
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.048, 10, 18), accentMat);
    turban.rotation.x = Math.PI / 2 + 0.12;
    turban.position.set(0, 0.275, -0.008);
    headPivot.add(turban);

    const turbanTop = new THREE.Mesh(new THREE.SphereGeometry(0.104, 14, 10), accentMat);
    turbanTop.scale.set(1, 0.68, 1.05);
    turbanTop.position.set(0, 0.285, -0.008);
    headPivot.add(turbanTop);
  } else if (headwear === 'chef_hat') {
    const toque = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.098, 0.15, 14), accentMat);
    toque.position.set(0, 0.31, 0);
    headPivot.add(toque);
  } else if (headwear === 'bun') {
    const hairDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.116, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat,
    );
    hairDome.scale.set(0.92, 1.04, 1.02);
    hairDome.position.set(0, 0.22, -0.016);
    headPivot.add(hairDome);

    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), hairMat);
    bun.position.set(0, 0.22, -0.13);
    headPivot.add(bun);
  } else {
    // Layered Hair Cap + Sideburns + Sculpted Front Wave
    const hairDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat,
    );
    hairDome.scale.set(0.92, 1.04, 1.02);
    hairDome.position.set(0, 0.222, -0.016);
    hairDome.rotation.x = -0.15;
    headPivot.add(hairDome);

    const frontLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.075, 6, 10), hairMat);
    frontLock.rotation.z = Math.PI / 2 + 0.18;
    frontLock.position.set(0.012, 0.285, 0.055);
    headPivot.add(frontLock);

    for (const sx of [-0.088, 0.088]) {
      const sideburn = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.068, 0.036), hairMat);
      sideburn.position.set(sx, 0.195, 0.018);
      headPivot.add(sideburn);
    }
  }

  if (palette.sunglasses) {
    for (const ex of [-0.036, 0.036]) {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.014), aviatorMat);
      lens.position.set(ex, 0.214, 0.106);
      headPivot.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.012), accentMat);
    bridge.position.set(0, 0.219, 0.109);
    headPivot.add(bridge);
  }

  // Witness Alert Floating Diamond (hidden unless NPC is witnessing/reporting crime)
  const witnessMarker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
  );
  witnessMarker.position.set(0, 0.55, 0);
  witnessMarker.visible = false;
  headPivot.add(witnessMarker);

  // Hierarchical Articulated Arms with Sculpted Lathe Muscles & Realistic Hands
  const makeArm = (side: number) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.238, 0.478, 0);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), jacketMat);
    deltoid.scale.set(0.95, 1.05, 0.92);
    shoulderPivot.add(deltoid);

    const upperArm = new THREE.Mesh(anatomy.upperArm, jacketMat);
    upperArm.castShadow = true;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = -0.27;
    shoulderPivot.add(elbowPivot);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.043, 10, 10), jacketMat);
    elbowPivot.add(elbowJoint);

    const forearm = new THREE.Mesh(
      anatomy.forearm,
      clothing === 'blazer' || clothing === 'hoodie' ? jacketMat : skinMat,
    );
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    const sleeveCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.045, 0.08, 12), jacketMat);
    sleeveCuff.position.y = -0.042;
    elbowPivot.add(sleeveCuff);

    // Multi-part Hand (Palm + Thumb + Fingers)
    const handGroup = new THREE.Group();
    handGroup.position.y = -0.255;
    elbowPivot.add(handGroup);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.068, 0.025), skinMat);
    palm.position.y = -0.012;
    handGroup.add(palm);

    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.043, 0.056, 0.021), skinMat);
    fingers.position.set(0, -0.064, 0.008);
    fingers.rotation.x = 0.2;
    handGroup.add(fingers);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.03, 4, 6), skinMat);
    thumb.position.set(-side * 0.025, -0.012, 0.018);
    thumb.rotation.z = side * 0.45;
    handGroup.add(thumb);

    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.032, 0.036), accentMat);
    knuckle.position.set(0, -0.27, 0.015);
    elbowPivot.add(knuckle);

    return { shoulderPivot, elbowPivot, knuckle };
  };

  // Facing +Z: anatomical Left = +X, anatomical Right = -X
  const left = makeArm(1);
  const right = makeArm(-1);
  torsoPivot.add(left.shoulderPivot, right.shoulderPivot);

  const handMount = new THREE.Group();
  handMount.position.set(0, -0.27, 0.035);
  handMount.rotation.x = Math.PI / 2;
  handMount.scale.setScalar(1.08);
  right.elbowPivot.add(handMount);

  const pistol = createPistolMesh();
  pistol.group.visible = false;
  handMount.add(pistol.group);

  const rifle = createRifleMesh();
  rifle.group.visible = false;
  handMount.add(rifle.group);

  const shotgun = createShotgunMesh();
  shotgun.group.visible = false;
  handMount.add(shotgun.group);

  const muzzleFlashMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.9,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.3, 8), muzzleFlashMat);
  muzzleFlash.rotation.x = Math.PI / 2;
  muzzleFlash.visible = false;
  handMount.add(muzzleFlash);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0.05, 0.54);
  handMount.add(muzzleAnchor);

  // Hierarchical Articulated Legs (Hip -> Muscular Lathe Thigh -> Knee -> Calf -> Rounded Shoe)
  const makeLeg = (side: number) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.106, -0.04, 0);

    const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 10), pantsMat);
    hipPivot.add(hipJoint);

    const thigh = new THREE.Mesh(anatomy.thigh, pantsMat);
    thigh.castShadow = true;
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.415;
    hipPivot.add(kneePivot);

    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), pantsMat);
    kneePivot.add(kneeJoint);

    const shin = new THREE.Mesh(anatomy.calf, pantsMat);
    shin.castShadow = true;
    kneePivot.add(shin);

    // Sculpted Rounded Shoe / Boot (heel + tapered toe capsule + rubber outsole)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.41, 0.032);
    const shoeVamp = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.115, 6, 12), leatherMat);
    shoeVamp.rotation.x = Math.PI / 2;
    shoeVamp.scale.set(0.95, 1, 0.72);
    shoeVamp.castShadow = true;
    const sole = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.047, 0.125, 4, 10),
      new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.92 }),
    );
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.0, 1, 0.3);
    sole.position.y = -0.028;
    shoeGroup.add(shoeVamp, sole);
    kneePivot.add(shoeGroup);

    return { hipPivot, kneePivot };
  };

  const leftLegObj = makeLeg(1);
  const rightLegObj = makeLeg(-1);
  pelvisGroup.add(leftLegObj.hipPivot, rightLegObj.hipPivot);

  return {
    root,
    pelvisGroup,
    torsoPivot,
    headPivot,
    leftArm: left.shoulderPivot,
    leftElbow: left.elbowPivot,
    rightArm: right.shoulderPivot,
    rightElbow: right.elbowPivot,
    leftLeg: leftLegObj.hipPivot,
    leftKnee: leftLegObj.kneePivot,
    rightLeg: rightLegObj.hipPivot,
    rightKnee: rightLegObj.kneePivot,
    visorMat,
    mouthMesh,
    eyelids,
    witnessMarker,
    pistolMesh: pistol.group,
    rifleMesh: rifle.group,
    shotgunMesh: shotgun.group,
    leftKnuckle: left.knuckle,
    rightKnuckle: right.knuckle,
    muzzleFlash,
    muzzleAnchor,
  };
}

/**
 * Protagonist: Aarav Verma — human-proportioned aerospace mechanic turned street courier.
 */
export function createPlayerModel(shadowTex: THREE.CanvasTexture): PlayerRig {
  const rig = buildArticulatedHumanoid(
    {
      jacket: 0x1e293b,
      shirt: 0xd97706,
      accent: 0xf59e0b,
      armor: 0x334155,
      pants: 0x141b29,
      skin: 0x9b643b,
      visor: 0x22d3ee,
      headwear: 'hair',
      hairColor: 0x121012,
      hasBeard: false,
      irisColor: 0x3d2414,
      shadowRadius: 0.64,
    },
    shadowTex,
  );
  setPlayerRigWeapon(rig, 'pistol');
  return rig;
}

/**
 * Named Story NPCs (Kiran Rao & Vikram Rana) for live cutscene dialogue & mission interactions.
 */
export function createStoryNpcModel(
  who: 'kiran' | 'vikram',
  shadowTex: THREE.CanvasTexture,
): HumanoidRig {
  const rig = buildArticulatedHumanoid(
    who === 'kiran'
      ? {
          jacket: 0x0f4c5c,
          shirt: 0xe2e8f0,
          accent: 0x22d3ee,
          armor: 0x1e293b,
          pants: 0x111827,
          skin: 0xa46b42,
          visor: 0x22d3ee,
          headwear: 'hair',
          hairColor: 0x1c1917,
          hasBeard: true,
          shadowRadius: 0.64,
        }
      : {
          jacket: 0x450a0a,
          shirt: 0x18181b,
          accent: 0xfbbf24,
          armor: 0x27272a,
          pants: 0x09090b,
          skin: 0x8f5631,
          visor: 0xf43f5e,
          headwear: 'hair',
          hairColor: 0x292524,
          hasBeard: true,
          sunglasses: true,
          scale: 1.05,
          shadowRadius: 0.68,
        },
    shadowTex,
  );
  setPlayerRigWeapon(rig, who === 'vikram' ? 'rifle' : 'fists');
  rig.leftKnuckle.visible = false;
  rig.rightKnuckle.visible = false;
  return rig;
}

export function setPlayerRigWeapon(rig: HumanoidRig, weapon: WeaponId): void {
  rig.leftKnuckle.visible = weapon === 'fists';
  rig.rightKnuckle.visible = weapon === 'fists';
  rig.pistolMesh.visible = weapon === 'pistol';
  rig.rifleMesh.visible = weapon === 'rifle';
  rig.shotgunMesh.visible = weapon === 'shotgun';
}

export interface VehicleRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  thrusterMeshes: THREE.Mesh[];
  vtolPods: THREE.Group[];
  weaponMuzzles: THREE.Object3D[];
  wheels: THREE.Group[];
  frontWheelSteerPivots: THREE.Group[];
  steeringWheel?: THREE.Object3D;
  driverGroup: THREE.Group;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  damageAnchor: THREE.Object3D;
  redBeaconMat?: THREE.MeshStandardMaterial;
  blueBeaconMat?: THREE.MeshStandardMaterial;
}

/**
 * Realistic multi-part Indian sci-fi vehicles:
 * - Visible interior cabin (dashboard gauges, steering wheel, front/rear seats) through transparent tinted glass
 * - Suspension-isolated `bodyGroup` for realistic accel/brake/corner pitch & roll
 * - Universal retractable VTOL side/rear thrusters (`vtolPods`) + nose twin autocannons on EVERY vehicle
 */
export function createVehicleModel(
  kind: VehicleKind,
  shadowTex: THREE.CanvasTexture,
): VehicleRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const thrusterMeshes: THREE.Mesh[] = [];
  const vtolPods: THREE.Group[] = [];
  const weaponMuzzles: THREE.Object3D[] = [];
  const wheels: THREE.Group[] = [];
  const frontWheelSteerPivots: THREE.Group[] = [];

  root.add(createContactShadowDisc(shadowTex, kind === 'rickshaw' ? 1.85 : 2.45));

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    roughness: 0.85,
    metalness: 0.08,
  });
  const alloyMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.2,
    metalness: 0.92,
  });
  const darkTrim = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.45,
    metalness: 0.55,
  });
  const leatherInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x292524,
    roughness: 0.72,
    metalness: 0.08,
  });
  const dashScreenMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.4,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f3b57,
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 2.2,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 2.0,
  });
  const cyanStripMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.7,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.25,
    metalness: 0.9,
  });

  const plateLabel =
    kind === 'rickshaw'
      ? 'MH08·AUTO'
      : kind === 'police_car'
        ? 'POLICE·08'
        : 'MH08·VX99';
  const plateMat = new THREE.MeshBasicMaterial({
    map: createLicensePlateTexture(plateLabel),
  });

  const makeWheel = (x: number, z: number, radius = 0.36, width = 0.24, isFront = false) => {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(x, radius, z);
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 12),
      alloyMat,
    );
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);

    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, radius * 1.12, 0.045), darkTrim);
      spoke.rotation.x = (s * Math.PI) / 5;
      wg.add(spoke);
    }

    const hubGlow = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.42, 0.02, 6, 14), cyanStripMat);
    hubGlow.rotation.y = Math.PI / 2;
    hubGlow.position.x = x >= 0 ? width * 0.52 : -width * 0.52;
    wg.add(hubGlow);

    steerPivot.add(wg);
    wheels.push(wg);
    if (isFront) frontWheelSteerPivots.push(steerPivot);
    root.add(steerPivot);
  };

  const addVtolPod = (px: number, py: number, pz: number) => {
    const pod = new THREE.Group();
    pod.position.set(px, py, pz);

    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.44, 12), darkTrim);
    housing.rotation.x = Math.PI / 2;
    pod.add(housing);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 8, 16), cyanStripMat);
    ring.position.z = -0.22;
    pod.add(ring);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.65, 10), cyanStripMat);
    flame.rotation.x = -Math.PI / 2;
    flame.position.z = -0.52;
    pod.add(flame);

    thrusterMeshes.push(flame);
    vtolPods.push(pod);
    bodyGroup.add(pod);
  };

  const addAutocannon = (ax: number, ay: number, az: number) => {
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.28), gunmetalMat);
    mount.position.set(ax, ay, az);
    bodyGroup.add(mount);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.42, 8), gunmetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(ax, ay, az + 0.24);
    bodyGroup.add(barrel);

    const muzzle = new THREE.Object3D();
    muzzle.position.set(ax, ay, az + 0.48);
    bodyGroup.add(muzzle);
    weaponMuzzles.push(muzzle);
  };

  const damageAnchor = new THREE.Object3D();
  damageAnchor.position.set(0, 1.05, 1.2);
  bodyGroup.add(damageAnchor);

  if (kind === 'rickshaw') {
    const saffronPaint = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      roughness: 0.22,
      metalness: 0.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });
    const charcoalCanopy = new THREE.MeshStandardMaterial({
      color: 0x171923,
      roughness: 0.65,
      metalness: 0.25,
    });

    const floorPan = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.26, 2.95), darkTrim);
    floorPan.position.y = 0.44;
    floorPan.castShadow = true;
    bodyGroup.add(floorPan);

    const frontCowl = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.72, 0.96, 14), saffronPaint);
    frontCowl.position.set(0, 0.98, 1.05);
    frontCowl.castShadow = true;
    bodyGroup.add(frontCowl);

    // Interior Handlebar & Digital Meter inside Auto
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.24), darkTrim);
    dash.position.set(0, 1.18, 0.78);
    bodyGroup.add(dash);
    const meter = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.1), dashScreenMat);
    meter.position.set(0, 1.22, 0.65);
    meter.rotation.y = Math.PI;
    bodyGroup.add(meter);
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), alloyMat);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 1.28, 0.62);
    bodyGroup.add(handleBar);

    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.85, 1.48), saffronPaint);
    rearBody.position.set(0, 0.96, -0.62);
    rearBody.castShadow = true;
    bodyGroup.add(rearBody);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.26, 0.55), leatherInteriorMat);
    seat.position.set(0, 0.95, -0.78);
    bodyGroup.add(seat);
    const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.48), leatherInteriorMat);
    driverSeat.position.set(0, 0.78, 0.22);
    bodyGroup.add(driverSeat);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.14, 2.38), charcoalCanopy);
    roof.position.set(0, 2.12, -0.2);
    roof.castShadow = true;
    bodyGroup.add(roof);

    const roofSign = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.34), saffronPaint);
    roofSign.position.set(0, 2.24, 0.48);
    bodyGroup.add(roofSign);

    for (const sx of [-0.78, 0.78]) {
      const fPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), darkTrim);
      fPillar.position.set(sx, 1.66, 0.72);
      fPillar.rotation.x = -0.22;
      const rPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.82, 8), darkTrim);
      rPillar.position.set(sx, 1.72, -1.24);
      bodyGroup.add(fPillar, rPillar);

      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.06), darkTrim);
      mirror.position.set(sx * 1.15, 1.45, 0.82);
      bodyGroup.add(mirror);
    }

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.72, 0.05), glassMat);
    windshield.position.set(0, 1.66, 0.78);
    windshield.rotation.x = -0.22;
    bodyGroup.add(windshield);

    const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14), headlightMat);
    headlight.rotation.x = Math.PI / 2;
    headlight.position.set(0, 0.94, 1.66);
    bodyGroup.add(headlight);

    for (const sx of [-0.62, 0.62]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.06), taillightMat);
      tail.position.set(sx, 0.78, -1.37);
      bodyGroup.add(tail);
    }

    addVtolPod(-0.96, 0.56, 0.25);
    addVtolPod(0.96, 0.56, 0.25);
    addVtolPod(-0.55, 0.48, -1.48);
    addVtolPod(0.55, 0.48, -1.48);
    addAutocannon(-0.52, 0.78, 1.38);
    addAutocannon(0.52, 0.78, 1.38);

    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.14), plateMat);
    plate.rotation.y = Math.PI;
    plate.position.set(0, 0.62, -1.38);
    bodyGroup.add(plate);

    makeWheel(0, 1.24, 0.34, 0.22, true);
    makeWheel(-0.92, -0.88, 0.36, 0.24, false);
    makeWheel(0.92, -0.88, 0.36, 0.24, false);

    const driverGroup = buildSeatedDriver(kind);
    driverGroup.visible = false;
    bodyGroup.add(driverGroup);

    return {
      root,
      bodyGroup,
      thrusterMeshes,
      vtolPods,
      weaponMuzzles,
      wheels,
      frontWheelSteerPivots,
      steeringWheel: handleBar,
      driverGroup,
      headlightMat,
      taillightMat,
      damageAnchor,
    };
  }

  // Sculpted Car Chassis with Visible Interior Cabin (dashboard, steering wheel, seats, pillars)
  const isSedan = kind === 'sedan';
  const isPolice = kind === 'police_car';

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: isPolice ? 0xf8fafc : isSedan ? 0xe2e8f0 : 0x1d4ed8,
    roughness: 0.16,
    metalness: isPolice ? 0.55 : 0.82,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const secondaryPaint = new THREE.MeshPhysicalMaterial({
    color: isPolice ? 0x0f2557 : isSedan ? 0x1e293b : 0x0f172a,
    roughness: 0.2,
    metalness: 0.75,
    clearcoat: 0.9,
  });
  const accentTrim = new THREE.MeshStandardMaterial({
    color: isPolice ? 0xfbbf24 : isSedan ? 0xf59e0b : 0xd97706,
    roughness: 0.24,
    metalness: 0.88,
  });

  // Lower sculpted beltline chassis (leaves greenhouse cabin hollow for real interior!)
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-2.14, 0.36);
  lowerShape.lineTo(2.16, 0.36);
  lowerShape.lineTo(2.2, 0.68);
  lowerShape.lineTo(1.8, 0.88);
  lowerShape.lineTo(0.84, 0.96);
  lowerShape.lineTo(-1.72, 0.98);
  lowerShape.lineTo(-2.14, 0.9);
  lowerShape.closePath();

  const chassisGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: 1.78,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  chassisGeo.translate(0, 0, -0.89);
  chassisGeo.rotateY(-Math.PI / 2);

  const chassisMesh = new THREE.Mesh(chassisGeo, bodyPaint);
  chassisMesh.castShadow = true;
  chassisMesh.receiveShadow = true;
  bodyGroup.add(chassisMesh);

  // Cabin Floor, Dashboard, Illuminated Cluster, Steering Column + Wheel & Twin Bucket Seats
  const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 2.0), darkTrim);
  cabinFloor.position.set(0, 0.54, -0.18);
  bodyGroup.add(cabinFloor);

  const dashboard = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.22, 0.44), darkTrim);
  dashboard.position.set(0, 0.87, 0.72);
  bodyGroup.add(dashboard);

  const gaugeCluster = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.095), dashScreenMat);
  gaugeCluster.position.set(-0.38, 0.99, 0.50);
  gaugeCluster.rotation.y = Math.PI;
  bodyGroup.add(gaugeCluster);

  const steerColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.28, 8), darkTrim);
  steerColumn.rotation.x = 0.82;
  steerColumn.position.set(-0.38, 0.95, 0.48);
  bodyGroup.add(steerColumn);

  const steerWheelPivot = new THREE.Group();
  steerWheelPivot.position.set(-0.38, 1.03, 0.40);
  steerWheelPivot.rotation.x = -0.34;
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.02, 8, 18), leatherInteriorMat);
  const steerSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.026, 0.018), alloyMat);
  const steerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.024, 10), dashScreenMat);
  steerHub.rotation.x = Math.PI / 2;
  steerWheelPivot.add(steerWheel, steerSpoke, steerHub);
  bodyGroup.add(steerWheelPivot);

  for (const sx of [-0.38, 0.38]) {
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.5), leatherInteriorMat);
    seatBase.position.set(sx, 0.7, -0.08);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.13), leatherInteriorMat);
    seatBack.position.set(sx, 0.98, -0.3);
    seatBack.rotation.x = -0.16;
    const headRest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.1), leatherInteriorMat);
    headRest.position.set(sx, 1.29, -0.36);
    bodyGroup.add(seatBase, seatBack, headRest);
  }
  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.36, 0.48), leatherInteriorMat);
  rearBench.position.set(0, 0.78, -0.82);
  bodyGroup.add(rearBench);

  // Roof Canopy + A/B/C Pillars + Translucent Glass Greenhouse
  const roofY = isSedan || isPolice ? 1.5 : 1.44;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.08, 1.38), secondaryPaint);
  roof.position.set(0, roofY, -0.4);
  roof.castShadow = true;
  bodyGroup.add(roof);

  for (const sx of [-0.82, 0.82]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.66, 0.085), darkTrim);
    aPillar.position.set(sx, (roofY + 0.92) * 0.5, 0.54);
    aPillar.rotation.x = -0.82;
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.58, 0.1), darkTrim);
    bPillar.position.set(sx, (roofY + 0.94) * 0.5, -0.34);
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 0.1), darkTrim);
    cPillar.position.set(sx, (roofY + 0.94) * 0.5, -1.24);
    cPillar.rotation.x = 0.82;
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.12), secondaryPaint);
    mirror.position.set(sx * 1.26, 0.98, 0.52);
    bodyGroup.add(aPillar, bPillar, cPillar, mirror);
  }

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.58, 0.04), glassMat);
  windshield.position.set(0, (roofY + 0.94) * 0.5, 0.54);
  windshield.rotation.x = -0.78;
  bodyGroup.add(windshield);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 0.04), glassMat);
  rearGlass.position.set(0, (roofY + 0.94) * 0.5, -1.24);
  rearGlass.rotation.x = 0.82;
  bodyGroup.add(rearGlass);

  for (const sx of [-0.84, 0.84]) {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.03, roofY - 0.98, 1.38), glassMat);
    sideGlass.position.set(sx, (roofY + 0.96) * 0.5, -0.34);
    bodyGroup.add(sideGlass);
  }

  if (isPolice) {
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.44, 1.56), secondaryPaint);
    doorPanel.position.set(0, 0.68, -0.15);
    bodyGroup.add(doorPanel);

    const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.09, 3.85), accentTrim);
    goldStripe.position.set(0, 0.72, 0);
    bodyGroup.add(goldStripe);

    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.34, 0.24), darkTrim);
    bullBar.position.set(0, 0.52, 2.24);
    bodyGroup.add(bullBar);
  } else {
    const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 1.28), accentTrim);
    hoodStripe.position.set(0, 0.96, 1.42);
    hoodStripe.rotation.x = 0.08;
    bodyGroup.add(hoodStripe);
  }

  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 0.12), darkTrim);
  frontGrille.position.set(0, 0.54, 2.2);
  bodyGroup.add(frontGrille);

  let redBeaconMat: THREE.MeshStandardMaterial | undefined;
  let blueBeaconMat: THREE.MeshStandardMaterial | undefined;

  if (isPolice) {
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.28), darkTrim);
    barBase.position.set(0, roofY + 0.08, -0.35);
    bodyGroup.add(barBase);

    redBeaconMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 2.6,
      roughness: 0.15,
    });
    blueBeaconMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.6,
      roughness: 0.15,
    });

    const leftPod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), redBeaconMat);
    leftPod.position.set(-0.34, roofY + 0.15, -0.35);
    const rightPod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), blueBeaconMat);
    rightPod.position.set(0.34, roofY + 0.15, -0.35);
    bodyGroup.add(leftPod, rightPod);
  } else if (!isSedan) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.34), darkTrim);
    wing.position.set(0, 1.15, -1.96);
    bodyGroup.add(wing);
  } else {
    const taxiBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.24), accentTrim);
    taxiBeacon.position.set(0, roofY + 0.09, -0.2);
    bodyGroup.add(taxiBeacon);
  }

  for (const sx of [-0.7, 0.7]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.08), headlightMat);
    hl.position.set(sx, 0.68, 2.21);
    bodyGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.08), taillightMat);
    tl.position.set(sx, 0.72, -2.18);
    bodyGroup.add(tl);
  }

  // 4 Retractable VTOL Flight Pods (side-fore + rear-aft) + Twin Nose Autocannons
  addVtolPod(-1.08, 0.52, 0.92);
  addVtolPod(1.08, 0.52, 0.92);
  addVtolPod(-0.74, 0.45, -2.14);
  addVtolPod(0.74, 0.45, -2.14);
  addAutocannon(-0.56, 0.5, 2.08);
  addAutocannon(0.56, 0.5, 2.08);

  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.16), plateMat);
  plate.rotation.y = Math.PI;
  plate.position.set(0, 0.56, -2.21);
  bodyGroup.add(plate);

  const driverGroup = buildSeatedDriver(kind);
  driverGroup.visible = false;
  bodyGroup.add(driverGroup);

  makeWheel(-0.98, 1.32, 0.37, 0.25, true);
  makeWheel(0.98, 1.32, 0.37, 0.25, true);
  makeWheel(-0.98, -1.32, 0.37, 0.25, false);
  makeWheel(0.98, -1.32, 0.37, 0.25, false);

  return {
    root,
    bodyGroup,
    thrusterMeshes,
    vtolPods,
    weaponMuzzles,
    wheels,
    frontWheelSteerPivots,
    steeringWheel: steerWheelPivot,
    driverGroup,
    headlightMat,
    taillightMat,
    damageAnchor,
    redBeaconMat,
    blueBeaconMat,
  };
}

function buildSeatedDriver(kind: VehicleKind): THREE.Group {
  const driver = new THREE.Group();
  if (kind === 'rickshaw') {
    driver.position.set(0, 0.8, 0.26);
  } else {
    driver.position.set(-0.38, 0.76, -0.05);
  }

  const shirtMat = new THREE.MeshStandardMaterial({
    color: kind === 'police_car' ? 0x1e3a8a : kind === 'rickshaw' ? 0x0f766e : 0x1e293b,
    roughness: 0.72,
  });
  const skinColor = kind === 'police_car' ? 0x9b643b : 0x8d5524;
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getSkinTex(skinColor),
    roughness: 0.62,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: kind === 'police_car' ? 0x0f2557 : kind === 'rickshaw' ? 0xf59e0b : 0x141214,
    roughness: 0.65,
  });
  const shadesMat = new THREE.MeshPhysicalMaterial({
    color: 0x090f1c,
    roughness: 0.08,
    metalness: 0.85,
    clearcoat: 1.0,
  });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.38, 12), shirtMat);
  torso.scale.set(1.15, 1, 0.72);
  torso.position.y = 0.22;
  driver.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.08, 8), skinMat);
  neck.position.y = 0.43;
  driver.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), skinMat);
  head.scale.set(0.88, 1.05, 0.96);
  head.position.y = 0.54;
  driver.add(head);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  cap.position.y = 0.555;
  driver.add(cap);

  for (const sx of [-0.034, 0.034]) {
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.02, 0.015), shadesMat);
    lens.position.set(sx, 0.545, 0.095);
    driver.add(lens);
  }

  for (const sx of [-0.17, 0.17]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.28, 8), shirtMat);
    arm.position.set(sx, 0.26, 0.16);
    arm.rotation.x = -1.08;
    driver.add(arm);
  }

  return driver;
}

/**
 * Diverse living Indian city civilians with natural human proportions, distinct clothing & skin tones.
 */
export function createCivilianModel(
  variantIdx: number,
  shadowTex: THREE.CanvasTexture,
): HumanoidRig {
  const outfits: HumanoidPalette[] = [
    {
      jacket: 0xb45309,
      shirt: 0xfef3c7,
      accent: 0xf59e0b,
      armor: 0x78350f,
      pants: 0xe2e8f0,
      skin: 0x9b643b,
      visor: 0x0f172a,
      clothingStyle: 'kurta',
      headwear: 'hair',
      hairColor: 0x161414,
      hasBeard: true,
    },
    {
      jacket: 0x0f766e,
      shirt: 0xf8fafc,
      accent: 0xf59e0b,
      armor: 0x134e4a,
      pants: 0x1e293b,
      skin: 0xa66d46,
      visor: 0x22d3ee,
      clothingStyle: 'kurta',
      headwear: 'turban',
      hasBeard: true,
    },
    {
      jacket: 0x9f1239,
      shirt: 0xfecdd3,
      accent: 0xfbbf24,
      armor: 0x4c0519,
      pants: 0x881337,
      skin: 0x8f5631,
      visor: 0x0f172a,
      clothingStyle: 'sari',
      headwear: 'bun',
      hairColor: 0x1c1917,
    },
    {
      jacket: 0x1d4ed8,
      shirt: 0x0f172a,
      accent: 0x38bdf8,
      armor: 0x1e3a8a,
      pants: 0x111827,
      skin: 0x925b34,
      visor: 0x38bdf8,
      clothingStyle: 'hoodie',
      headwear: 'hair',
      hairColor: 0x18181b,
    },
    {
      jacket: 0x3f6212,
      shirt: 0xecfccb,
      accent: 0xfbbf24,
      armor: 0x365314,
      pants: 0x292524,
      skin: 0x8a512a,
      visor: 0x0f172a,
      clothingStyle: 'jacket',
      headwear: 'hair',
      hairColor: 0x292524,
    },
    {
      jacket: 0x0369a1,
      shirt: 0xf8fafc,
      accent: 0x38bdf8,
      armor: 0x0c4a6e,
      pants: 0x312e81,
      skin: 0xa87049,
      visor: 0x0f172a,
      clothingStyle: 'sari',
      headwear: 'bun',
      hairColor: 0x141214,
    },
    {
      jacket: 0x334155,
      shirt: 0xf1f5f9,
      accent: 0x22d3ee,
      armor: 0x1e293b,
      pants: 0x0f172a,
      skin: 0x7c4820,
      visor: 0x22d3ee,
      clothingStyle: 'blazer',
      headwear: 'hair',
      hairColor: 0x141214,
      sunglasses: true,
    },
    {
      jacket: 0x7c2d12,
      shirt: 0xffedd5,
      accent: 0xf97316,
      armor: 0x431407,
      pants: 0x1c1917,
      skin: 0x965e36,
      visor: 0xf59e0b,
      clothingStyle: 'hoodie',
      headwear: 'hair',
      hairColor: 0x262120,
    },
  ];
  const palette = outfits[variantIdx % outfits.length];
  const heightVariance = 0.93 + (variantIdx % 4) * 0.032;
  const rig = buildArticulatedHumanoid(
    { ...palette, scale: heightVariance, shadowRadius: 0.58 },
    shadowTex,
  );
  setPlayerRigWeapon(rig, 'fists');
  rig.leftKnuckle.visible = false;
  rig.rightKnuckle.visible = false;
  return rig;
}

/**
 * Articulated NPC fighters, Syndicate Gunships, and Surya Police Officers.
 */
export function createNpcEnemyModel(
  kind: EnemyKind,
  shadowTex: THREE.CanvasTexture,
): NpcEnemyRig {
  const palette: HumanoidPalette =
    kind === 'police'
      ? {
          jacket: 0x7c532c,
          shirt: 0x5c3c1e,
          accent: 0xfbbf24,
          armor: 0x1e3a8a,
          pants: 0x172554,
          skin: 0x9b643b,
          visor: 0x38bdf8,
          scale: 1.01,
          headwear: 'police_cap',
          tacticalVest: true,
          sunglasses: true,
          hasBeard: true,
          shadowRadius: 0.68,
        }
      : kind === 'swarmer'
        ? {
            jacket: 0x45121d,
            shirt: 0x18181b,
            accent: 0xf43f5e,
            armor: 0x27272a,
            pants: 0x18181b,
            skin: 0x8d5524,
            visor: 0xfb7185,
            scale: 0.97,
            headwear: 'hair',
            sunglasses: true,
            shadowRadius: 0.64,
          }
        : kind === 'sniper'
          ? {
              jacket: 0x1e1b4b,
              shirt: 0x0f172a,
              accent: 0x38bdf8,
              armor: 0x334155,
              pants: 0x0f172a,
              skin: 0x925b34,
              visor: 0x38bdf8,
              scale: 1.0,
              headwear: 'helmet',
              tacticalVest: true,
              hasCrest: true,
              shadowRadius: 0.66,
            }
          : {
              jacket: 0x451a03,
              shirt: 0x1c1917,
              accent: 0xf59e0b,
              armor: 0x78350f,
              pants: 0x1c1917,
              skin: 0x8a512a,
              visor: 0xfbbf24,
              scale: 1.08,
              headwear: 'helmet',
              tacticalVest: true,
              hasCrest: true,
              shadowRadius: 0.78,
            };

  const rig = buildArticulatedHumanoid(palette, shadowTex);
  if (kind === 'swarmer') {
    setPlayerRigWeapon(rig, 'fists');
  } else if (kind === 'sniper' || kind === 'syndicate_gunship') {
    setPlayerRigWeapon(rig, 'rifle');
  } else {
    setPlayerRigWeapon(rig, 'pistol');
  }

  let shieldMesh: THREE.Mesh | undefined;
  if (kind === 'enforcer') {
    const shieldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.05,
      transparent: true,
      opacity: 0.42,
      roughness: 0.14,
      side: THREE.DoubleSide,
    });
    shieldMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.88, 0.06), shieldMat);
    shieldMesh.position.set(0.1, -0.14, 0.15);
    rig.leftElbow.add(shieldMesh);
  }

  const eyeColor =
    kind === 'police'
      ? 0x38bdf8
      : kind === 'swarmer'
        ? 0xf43f5e
        : kind === 'sniper'
          ? 0x38bdf8
          : 0xf59e0b;
  const teleMat = new THREE.MeshBasicMaterial({
    color: eyeColor,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(kind === 'enforcer' ? 0.8 : 0.65, kind === 'enforcer' ? 1.08 : 0.92, 24),
    teleMat,
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.06;
  rig.root.add(telegraphRing);

  return {
    ...rig,
    shieldMesh,
    telegraphRing,
  };
}

export const createDroneModel = createNpcEnemyModel;

/**
 * Multi-layered realistic Indo-futuristic buildings with ground-floor shopfronts,
 * recessed balconies, structural pilasters, rooftop water tanks & telecom dishes.
 */
export function createBuildingGroup(
  b: BuildingFootprint,
  maxAniso: number,
  sharedFacadeTex: THREE.CanvasTexture,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(b.x, 0, b.z);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sharedFacadeTex,
    roughness: 0.68,
    metalness: 0.18,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: b.accentColor,
    emissive: b.accentColor,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.55,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x222636,
    roughness: 0.82,
    metalness: 0.14,
  });
  const shopGlowMat = new THREE.MeshStandardMaterial({
    color: 0x261a10,
    emissive: 0xd97706,
    emissiveIntensity: 0.36,
    roughness: 0.22,
    metalness: 0.38,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.24,
    metalness: 0.88,
  });

  // Plinth / sidewalk base step
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, 0.35, b.d + 0.6), stoneMat);
  plinth.position.y = 0.175;
  plinth.receiveShadow = true;
  group.add(plinth);

  if (b.style === 'bazaar') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h * 0.78, b.d), bodyMat);
    base.position.y = (b.h * 0.78) * 0.5;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Street-level warm shopfront glass band with vertical mullions
    const shopFront = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.86, 2.4, b.d + 0.08),
      shopGlowMat,
    );
    shopFront.position.y = 1.65;
    group.add(shopFront);

    for (const mx of [-0.24, 0, 0.24]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.55, b.d + 0.14), stoneMat);
      mullion.position.set(mx * b.w, 1.65, 0);
      group.add(mullion);
    }

    // Structural colonnade pillars along corners
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.65), stoneMat);
        col.position.set(sx * (b.w * 0.48), 1.8, sz * (b.d * 0.48));
        group.add(col);
      }
    }

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(b.w + 1.0, 0.55, b.d + 1.0), stoneMat);
    cornice.position.y = b.h * 0.78;
    group.add(cornice);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(b.w + 1.5, 0.18, b.d + 1.5), trimMat);
    awning.position.y = 3.55;
    group.add(awning);

    // Rooftop Chhatri Dome + AC unit + water tank
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(Math.min(b.w, b.d) * 0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      goldMat,
    );
    dome.position.y = b.h * 0.78 + 0.3;
    group.add(dome);

    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.4, 10), stoneMat);
    tank.position.set(b.w * 0.25, b.h * 0.78 + 0.9, -b.d * 0.22);
    group.add(tank);
  } else if (b.style === 'temple_spire') {
    const tiers = 4;
    let curY = 0;
    for (let t = 0; t < tiers; t++) {
      const ratio = 1 - t * 0.19;
      const tierH = b.h / tiers;
      const tierMesh = new THREE.Mesh(
        new THREE.BoxGeometry(b.w * ratio, tierH, b.d * ratio),
        t % 2 === 0 ? bodyMat : stoneMat,
      );
      tierMesh.position.y = curY + tierH * 0.5;
      tierMesh.castShadow = true;
      tierMesh.receiveShadow = true;
      group.add(tierMesh);

      const band = new THREE.Mesh(
        new THREE.BoxGeometry(b.w * ratio + 0.42, 0.32, b.d * ratio + 0.42),
        trimMat,
      );
      band.position.y = curY + tierH;
      group.add(band);
      curY += tierH;
    }

    const finial = new THREE.Mesh(new THREE.ConeGeometry(1.3, 4.5, 8), goldMat);
    finial.position.y = curY + 2.25;
    group.add(finial);
  } else if (b.style === 'spaceport_pylon') {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), stoneMat);
    shaft.position.y = b.h * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    group.add(shaft);

    for (let r = 1; r <= 3; r++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.4, 0.4, b.d + 0.4), trimMat);
      strip.position.y = r * (b.h * 0.26);
      group.add(strip);
    }
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.5, 2.4, 6), goldMat);
    crown.position.y = b.h + 1.2;
    group.add(crown);
  } else if (b.style === 'skyscraper') {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f1f33,
      map: sharedFacadeTex,
      roughness: 0.16,
      metalness: 0.45,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    });
    const podiumH = Math.min(7, b.h * 0.24);
    const podium = new THREE.Mesh(new THREE.BoxGeometry(b.w, podiumH, b.d), stoneMat);
    podium.position.y = podiumH * 0.5;
    podium.castShadow = true;
    podium.receiveShadow = true;
    group.add(podium);

    const midH = b.h * 0.52;
    const midTower = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.84, midH, b.d * 0.84), glassMat);
    midTower.position.y = podiumH + midH * 0.5;
    midTower.castShadow = true;
    group.add(midTower);

    const topH = b.h - podiumH - midH;
    const topTower = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.62, topH, b.d * 0.62), glassMat);
    topTower.position.y = podiumH + midH + topH * 0.5;
    group.add(topTower);

    // Horizontal neon curtain-wall accent bands & corner mullions
    for (const frac of [0.24, 0.52, 0.76, 0.99]) {
      const bandW = frac < 0.3 ? b.w + 0.3 : frac < 0.77 ? b.w * 0.84 + 0.3 : b.w * 0.62 + 0.3;
      const bandD = frac < 0.3 ? b.d + 0.3 : frac < 0.77 ? b.d * 0.84 + 0.3 : b.d * 0.62 + 0.3;
      const band = new THREE.Mesh(new THREE.BoxGeometry(bandW, 0.26, bandD), trimMat);
      band.position.y = b.h * frac;
      group.add(band);
    }

    const helipad = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.28, 16), stoneMat);
    helipad.position.y = b.h + 0.14;
    group.add(helipad);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 8.5, 8), trimMat);
    spire.position.set(b.w * 0.18, b.h + 4.25, -b.d * 0.18);
    group.add(spire);
  } else if (b.style === 'residential') {
    const stuccoMat = new THREE.MeshStandardMaterial({ color: 0xb8b0a4, roughness: 0.84, metalness: 0.04 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.68, metalness: 0.08 });
    const warmWindowMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });

    const groundFloor = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h * 0.52, b.d), stuccoMat);
    groundFloor.position.y = b.h * 0.26;
    groundFloor.castShadow = true;
    groundFloor.receiveShadow = true;
    group.add(groundFloor);

    const upperFloor = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.86, b.h * 0.44, b.d * 0.86), stuccoMat);
    upperFloor.position.y = b.h * 0.72;
    group.add(upperFloor);

    // Dark window frames with glowing amber interior + dark porch pillars & timber door
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.68, 1.2, b.d + 0.14), warmWindowMat);
    winBand.position.y = 2.05;
    group.add(winBand);

    const upperWin = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.56, 1.0, b.d * 0.86 + 0.14), warmWindowMat);
    upperWin.position.y = b.h * 0.72;
    group.add(upperWin);

    for (const mx of [-0.22, 0.22]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.45, b.h * 0.9, b.d + 0.18), stoneMat);
      mullion.position.set(mx * b.w, b.h * 0.45, 0);
      group.add(mullion);
    }

    const balcony = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.94, 0.24, b.d * 0.94), stoneMat);
    balcony.position.y = b.h * 0.51;
    group.add(balcony);

    const roofCap = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.62, 2.2, 4), terracottaMat);
    roofCap.rotation.y = Math.PI / 4;
    roofCap.position.y = b.h + 0.9;
    group.add(roofCap);

    const gardenTrim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.9, 0.18, b.d + 0.9), trimMat);
    gardenTrim.position.y = 0.42;
    group.add(gardenTrim);
  } else if (b.style === 'industrial') {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.62, metalness: 0.58 });
    const rustMat = new THREE.MeshStandardMaterial({ color: 0x573626, roughness: 0.84, metalness: 0.22 });

    const hall = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h * 0.78, b.d), steelMat);
    hall.position.y = b.h * 0.39;
    hall.castShadow = true;
    hall.receiveShadow = true;
    group.add(hall);

    const bayDoor = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.46, 3.6, b.d + 0.14), rustMat);
    bayDoor.position.y = 1.8;
    group.add(bayDoor);

    const hazardBand = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.25, 0.42, b.d + 0.25), trimMat);
    hazardBand.position.y = b.h * 0.78;
    group.add(hazardBand);

    // Sawtooth industrial roof skylight ridges + dual smokestacks
    for (let rx = -0.26; rx <= 0.27; rx += 0.52) {
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.38, 1.8, b.d * 0.88), stoneMat);
      ridge.position.set(rx * b.w, b.h * 0.78 + 0.9, 0);
      group.add(ridge);
    }
    for (const sx of [-b.w * 0.3, b.w * 0.3]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.85, 5.2, 10), rustMat);
      stack.position.set(sx, b.h * 0.78 + 2.6, -b.d * 0.25);
      group.add(stack);
    }
  } else if (b.style === 'police_hq') {
    const precinctMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.45 });
    const blueGlowMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 1.8,
    });
    const crimsonGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 1.7,
    });

    const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h * 0.74, b.d), precinctMat);
    mainBlock.position.y = b.h * 0.37;
    mainBlock.castShadow = true;
    mainBlock.receiveShadow = true;
    group.add(mainBlock);

    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.68, b.h * 0.26, b.d * 0.72), stoneMat);
    upperDeck.position.y = b.h * 0.87;
    group.add(upperDeck);

    // Twin Red & Blue Precinct Light Bars + Entry Portico
    const blueBar = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.44, 0.36, b.d + 0.28), blueGlowMat);
    blueBar.position.set(-b.w * 0.26, b.h * 0.72, 0);
    const redBar = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.44, 0.36, b.d + 0.28), crimsonGlowMat);
    redBar.position.set(b.w * 0.26, b.h * 0.72, 0);
    group.add(blueBar, redBar);

    const portico = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 3.2), precinctMat);
    portico.position.set(0, 3.8, b.d * 0.5 + 1.3);
    group.add(portico);

    const radarDish = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 10), blueGlowMat);
    radarDish.position.set(b.w * 0.2, b.h + 1.1, 0);
    group.add(radarDish);
  } else if (b.style === 'hospital') {
    const clinicMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.14 });
    const cyanGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      roughness: 0.14,
      metalness: 0.32,
      clearcoat: 0.8,
    });
    const medCrossMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 1.9,
    });

    const wing = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h * 0.72, b.d), clinicMat);
    wing.position.y = b.h * 0.36;
    wing.castShadow = true;
    wing.receiveShadow = true;
    group.add(wing);

    const wardTower = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.65, b.h * 0.35, b.d * 0.75), cyanGlassMat);
    wardTower.position.y = b.h * 0.88;
    group.add(wardTower);

    // Glowing Red Cross Beacon on Roof & Front Facade
    const crossVert = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.4, 0.45), medCrossMat);
    crossVert.position.set(0, b.h * 0.85, -b.d * 0.38 - 0.15);
    const crossHoriz = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.0, 0.45), medCrossMat);
    crossHoriz.position.set(0, b.h * 0.85, -b.d * 0.38 - 0.15);
    group.add(crossVert, crossHoriz);

    // Covered Emergency Ambulance Bay Canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.42, 3.6), clinicMat);
    canopy.position.set(-b.w * 0.25, 3.6, -b.d * 0.5 - 1.5);
    group.add(canopy);
  } else if (b.style === 'prison') {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x333945, roughness: 0.88, metalness: 0.12 });
    const searchGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.7,
    });

    // Perimeter Fortress Wall + Central Cellblock
    const cellBlock = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.62, b.h, b.d * 0.56), concreteMat);
    cellBlock.position.y = b.h * 0.5;
    cellBlock.castShadow = true;
    group.add(cellBlock);

    const wallH = 5.4;
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(b.w, wallH, 0.8), concreteMat);
    frontWall.position.set(0, wallH * 0.5, b.d * 0.5 - 0.4);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(b.w, wallH, 0.8), concreteMat);
    backWall.position.set(0, wallH * 0.5, -b.d * 0.5 + 0.4);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, wallH, b.d - 1.6), concreteMat);
    leftWall.position.set(-b.w * 0.5 + 0.4, wallH * 0.5, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, wallH, b.d - 1.6), concreteMat);
    rightWall.position.set(b.w * 0.5 - 0.4, wallH * 0.5, 0);
    group.add(frontWall, backWall, leftWall, rightWall);

    // 4 Corner Guard Watchtowers
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 9.2, 2.6), concreteMat);
        tower.position.set(sx * (b.w * 0.5 - 1.3), 4.6, sz * (b.d * 0.5 - 1.3));
        const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.8, 8), searchGlowMat);
        beacon.position.set(sx * (b.w * 0.5 - 1.3), 9.6, sz * (b.d * 0.5 - 1.3));
        group.add(tower, beacon);
      }
    }
  } else {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), bodyMat);
    tower.position.y = b.h * 0.5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    group.add(tower);

    // Protruding mid-rise balcony ledges
    for (let by = 6; by < b.h - 3; by += 6) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.7, 0.35, b.d + 0.7), stoneMat);
      ledge.position.y = by;
      group.add(ledge);
    }

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.45, b.h + 0.8, 0.45), trimMat);
        rib.position.set(sx * (b.w * 0.5), (b.h + 0.8) * 0.5, sz * (b.d * 0.5));
        group.add(rib);
      }
    }

    const crown = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.55, 2.2, b.d * 0.55), stoneMat);
    crown.position.y = b.h + 1.1;
    group.add(crown);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 5.5, 8), goldMat);
    antenna.position.y = b.h + 4.8;
    group.add(antenna);
  }

  if (b.signText) {
    const signTex = createNeonSignTexture(b.signText, b.accentColor, maxAniso);
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const signGeo = new THREE.PlaneGeometry(Math.min(b.w * 0.85, 8.2), 2.5);

    const signZ = new THREE.Mesh(signGeo, signMat);
    const faceZ = b.z < 0 ? b.d * 0.5 + 0.18 : -b.d * 0.5 - 0.18;
    signZ.position.set(0, Math.min(b.h * 0.62, 6.2), faceZ);
    if (b.z >= 0) signZ.rotation.y = Math.PI;
    group.add(signZ);

    const signX = new THREE.Mesh(signGeo, signMat);
    const faceX = b.x < 0 ? b.w * 0.5 + 0.18 : -b.w * 0.5 - 0.18;
    signX.position.set(faceX, Math.min(b.h * 0.62, 6.2), 0);
    signX.rotation.y = b.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(signX);
  }

  return group;
}

export function createChakraMonument(): { group: THREE.Group; ring: THREE.Group } {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x1e2433,
    roughness: 0.72,
    metalness: 0.25,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0e7490,
    roughness: 0.06,
    metalness: 0.9,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.85,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.6,
    roughness: 0.15,
  });

  const basinRim = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.5, 24), stoneMat);
  basinRim.position.y = 0.25;
  basinRim.receiveShadow = true;
  group.add(basinRim);

  const waterPool = new THREE.Mesh(new THREE.CircleGeometry(5.0, 24), waterMat);
  waterPool.rotation.x = -Math.PI / 2;
  waterPool.position.y = 0.52;
  group.add(waterPool);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.3, 2.2, 12), stoneMat);
  plinth.position.y = 1.1;
  plinth.castShadow = true;
  group.add(plinth);

  const ring = new THREE.Group();
  ring.position.y = 4.6;
  group.add(ring);

  const outerWheel = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.16, 12, 32), goldMat);
  ring.add(outerWheel);

  const innerWheel = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.08, 10, 24), cyanMat);
  ring.add(innerWheel);

  for (let i = 0; i < 12; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.1, 6), goldMat);
    spoke.rotation.z = (i * Math.PI) / 6;
    ring.add(spoke);
  }

  return { group, ring };
}

export function createCorePickup(): THREE.Group {
  const g = new THREE.Group();
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.15,
    metalness: 0.7,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), coreMat);
  gem.position.y = 1.25;
  g.add(gem);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.06, 8, 20), ringMat);
  halo.position.y = 1.25;
  halo.rotation.x = Math.PI / 2;
  g.add(halo);

  return g;
}

/**
 * Monumental Sci-Fi Taj Mahal ("Taj-2099") placed on the North horizon
 * with Makrana marble facade, LatheGeometry onion dome, 4 corner minarets,
 * Charbagh reflection pool, and spinning holographic lotus halo.
 */
export function createTajMahalMonument(
  marbleTex: THREE.CanvasTexture,
  waterTex: THREE.CanvasTexture,
): { group: THREE.Group; halo: THREE.Mesh } {
  const group = new THREE.Group();

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: marbleTex,
    roughness: 0.34,
    metalness: 0.12,
    emissive: 0x1e293b,
    emissiveIntensity: 0.12,
  });
  const sandstoneMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d12,
    roughness: 0.78,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.9,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });
  const archGlowMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b2e,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e7490,
    map: waterTex,
    roughness: 0.08,
    metalness: 0.35,
    clearcoat: 1.0,
  });

  // Grand terraced marble plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(36, 3.0, 28), marbleMat);
  plinth.position.y = 1.5;
  plinth.receiveShadow = true;
  group.add(plinth);

  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(36.4, 0.35, 28.4), goldMat);
  plinthTrim.position.y = 3.05;
  group.add(plinthTrim);

  // Red sandstone base terrace extending south with Charbagh reflection pool
  const gardenBase = new THREE.Mesh(new THREE.BoxGeometry(26, 0.4, 34), sandstoneMat);
  gardenBase.position.set(0, 0.2, 26);
  gardenBase.receiveShadow = true;
  group.add(gardenBase);

  const charbaghPool = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 28), poolMat);
  charbaghPool.rotation.x = -Math.PI / 2;
  charbaghPool.position.set(0, 0.44, 26);
  group.add(charbaghPool);

  for (const sx of [-4.4, 4.4]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.25, 28), marbleMat);
    curb.position.set(sx, 0.5, 26);
    group.add(curb);
  }

  // Main Mausoleum Chamber
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(17.5, 11.5, 17.5), marbleMat);
  mainBody.position.y = 8.75;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  // Corner chamfered towers
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const chamfer = new THREE.Mesh(new THREE.BoxGeometry(3.8, 11.7, 3.8), marbleMat);
      chamfer.position.set(sx * 7.8, 8.8, sz * 7.8);
      chamfer.rotation.y = Math.PI / 4;
      group.add(chamfer);
    }
  }

  // Towering Pishtaq Iwan front & rear portal
  const pishtaq = new THREE.Mesh(new THREE.BoxGeometry(8.2, 13.6, 18.2), marbleMat);
  pishtaq.position.y = 9.8;
  group.add(pishtaq);

  const mainArch = new THREE.Mesh(new THREE.BoxGeometry(5.2, 8.8, 18.45), archGlowMat);
  mainArch.position.y = 7.4;
  group.add(mainArch);

  const archFrame = new THREE.Mesh(new THREE.BoxGeometry(6.0, 9.4, 18.35), goldMat);
  archFrame.position.y = 7.6;
  group.add(archFrame);

  // Side recessed niches
  for (const sx of [-6.0, 6.0]) {
    for (const ny of [5.8, 10.6]) {
      const niche = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 17.75), archGlowMat);
      niche.position.set(sx, ny, 0);
      group.add(niche);
    }
  }

  // Drum & LatheGeometry Onion Dome
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 5.1, 3.2, 24), marbleMat);
  drum.position.y = 16.0;
  group.add(drum);

  const drumRing = new THREE.Mesh(new THREE.TorusGeometry(5.15, 0.16, 8, 28), cyanGlowMat);
  drumRing.rotation.x = Math.PI / 2;
  drumRing.position.y = 17.5;
  group.add(drumRing);

  const domePts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const y = t * 8.6;
    const rad =
      t < 0.35
        ? 4.9 + Math.sin((t / 0.35) * (Math.PI / 2)) * 1.15
        : Math.cos(((t - 0.35) / 0.65) * (Math.PI / 2)) * 6.05;
    domePts.push(new THREE.Vector2(Math.max(0.05, rad), y));
  }
  const onionDome = new THREE.Mesh(new THREE.LatheGeometry(domePts, 28), marbleMat);
  onionDome.position.y = 17.4;
  onionDome.castShadow = true;
  group.add(onionDome);

  // Brass Kalash Finial + Spinning Holographic Chakra Halo
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.55, 4.2, 10), goldMat);
  finial.position.y = 27.6;
  group.add(finial);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.16, 10, 36), cyanGlowMat);
  halo.position.y = 22.8;
  halo.rotation.x = Math.PI * 0.38;
  group.add(halo);

  // 4 Secondary Chhatri Roof Cupolas
  for (const sx of [-5.8, 5.8]) {
    for (const sz of [-5.8, 5.8]) {
      const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1.8, 8), marbleMat);
      cupBase.position.set(sx, 15.4, sz);
      group.add(cupBase);
      const cupDome = new THREE.Mesh(
        new THREE.SphereGeometry(1.45, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
        marbleMat,
      );
      cupDome.position.set(sx, 16.3, sz);
      group.add(cupDome);
    }
  }

  // 4 Tall Corner Minarets with glowing balconies
  for (const sx of [-14.5, 14.5]) {
    for (const sz of [-11.5, 11.5]) {
      const minar = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.45, 18.5, 14), marbleMat);
      minar.position.set(sx, 12.2, sz);
      minar.castShadow = true;
      group.add(minar);

      for (const ry of [8.5, 13.8, 19.2]) {
        const balc = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.15, 8, 16), goldMat);
        balc.rotation.x = Math.PI / 2;
        balc.position.set(sx, ry, sz);
        group.add(balc);
      }
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
        goldMat,
      );
      cap.position.set(sx, 21.5, sz);
      group.add(cap);
    }
  }

  return { group, halo };
}

/**
 * Sacred Cyber-Ganga Riverfront along the East boundary (x = 64..108) with
 * Varanasi-style stepped ghats, Chhatri shrine pavilions, Lakshman-Jhula 2099
 * suspension bridge, and floating glowing diya lanterns.
 */
export function createGangaRiverAndGhats(
  waterTex: THREE.CanvasTexture,
): { group: THREE.Group; floatingDiyas: THREE.Group[] } {
  const group = new THREE.Group();
  const floatingDiyas: THREE.Group[] = [];

  const ghatStoneMat = new THREE.MeshStandardMaterial({
    color: 0x785038,
    roughness: 0.85,
    metalness: 0.08,
  });
  const trimStoneMat = new THREE.MeshStandardMaterial({
    color: 0x9a6b4c,
    roughness: 0.78,
    metalness: 0.1,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e7490,
    emissive: 0x083344,
    emissiveIntensity: 0.36,
    map: waterTex,
    roughness: 0.24,
    metalness: 0.14,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  });
  const saffronGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.9,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.6,
  });
  const bridgeSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.82,
  });

  // Luminous Ganga River Channel (North-South at x = 89, spanning z = -195..195)
  const river = new THREE.Mesh(new THREE.PlaneGeometry(38, 390), waterMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(89, -0.35, 0);
  group.add(river);

  // Drivable East Waterfront Quay bordering Sangam Beach Promenade (x = 107.5..112.5)
  const eastQuay = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.35, 360), trimStoneMat);
  eastQuay.position.set(109.5, -0.08, 0);
  eastQuay.receiveShadow = true;
  group.add(eastQuay);

  // Stepped Varanasi Ghats (x = 65..72)
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.25, 220), s % 2 === 0 ? ghatStoneMat : trimStoneMat);
    step.position.set(65.2 + s * 1.8, 0.02 - s * 0.14, 0);
    step.receiveShadow = true;
    group.add(step);
  }

  // Sandstone Chhatri Shrine Pavilions & Aarti Braziers along the Ghat promenade
  for (const gz of [-68, -46, -20, 20, 46, 68]) {
    const chhatri = new THREE.Group();
    chhatri.position.set(65.5, 0, gz);

    const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 4.4), trimStoneMat);
    base.position.y = 0.22;
    chhatri.add(base);

    for (const sx of [-1.6, 1.6]) {
      for (const sz of [-1.6, 1.6]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.6, 8), trimStoneMat);
        col.position.set(sx, 2.0, sz);
        chhatri.add(col);
      }
    }

    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.35, 4.6), ghatStoneMat);
    roof.position.y = 3.9;
    chhatri.add(roof);

    const cupola = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      saffronGlowMat,
    );
    cupola.position.y = 4.05;
    chhatri.add(cupola);

    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), saffronGlowMat);
    flame.position.set(3.2, 0.75, 0);
    chhatri.add(flame);

    group.add(chhatri);
  }

  // Lakshman-Jhula 2099 Suspension Bridge spanning Ganga along East Boulevard (z = 0)
  const bridge = new THREE.Group();
  bridge.position.set(89, 0, 0);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(48, 0.65, 12.0), bridgeSteelMat);
  deck.position.y = -0.18;
  bridge.add(deck);

  for (const px of [-15, 15]) {
    for (const pz of [-5.6, 5.6]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 15, 1.1), bridgeSteelMat);
      pylon.position.set(px, 7.5, pz);
      bridge.add(pylon);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.4, 6), saffronGlowMat);
      spire.position.set(px, 16.0, pz);
      bridge.add(spire);
    }
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 12.2), saffronGlowMat);
    crossBar.position.set(px, 13.5, 0);
    bridge.add(crossBar);
  }
  for (const pz of [-5.6, 5.6]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(48, 0.3, 0.25), cyanGlowMat);
    rail.position.set(0, 1.1, pz);
    bridge.add(rail);
  }
  group.add(bridge);

  // Twin Outer Expressway Ganga Bridges at ring intersections (x = 89, z = +-83.4)
  for (const [bz, yaw] of [[-83.4, 0.81], [83.4, -0.81]] as [number, number][]) {
    const expBridge = new THREE.Group();
    expBridge.position.set(89, 0, bz);
    expBridge.rotation.y = yaw;
    const expDeck = new THREE.Mesh(new THREE.BoxGeometry(58, 0.55, 15.0), bridgeSteelMat);
    expDeck.position.y = -0.15;
    expBridge.add(expDeck);
    for (const pz of [-7.2, 7.2]) {
      const girder = new THREE.Mesh(new THREE.BoxGeometry(58, 0.9, 0.4), cyanGlowMat);
      girder.position.set(0, 0.8, pz);
      expBridge.add(girder);
    }
    group.add(expBridge);
  }

  // Floating Glowing Ganga Diyas & Wooden River Boats
  for (let i = 0; i < 18; i++) {
    const diya = new THREE.Group();
    const dz = -78 + i * 9.2;
    const dx = 74 + ((i * 7) % 16);
    diya.position.set(dx, -0.22, dz);
    diya.userData.baseY = -0.22;
    diya.userData.phase = i * 0.9;

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.26, 0.22, 8), ghatStoneMat);
    diya.add(bowl);
    const wick = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), saffronGlowMat);
    wick.position.y = 0.22;
    diya.add(wick);

    floatingDiyas.push(diya);
    group.add(diya);
  }

  return { group, floatingDiyas };
}

/**
 * Kashmiri Dal Lake Oasis in the SW Quadrant with carved Shikara boats,
 * floating houseboat pavilion, and glowing lotus blooms.
 */
export function createDalLakeOasis(
  waterTex: THREE.CanvasTexture,
): { group: THREE.Group; boats: THREE.Group[] } {
  const group = new THREE.Group();
  const boats: THREE.Group[] = [];

  const stoneRimMat = new THREE.MeshStandardMaterial({
    color: 0x3f332c,
    roughness: 0.85,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3419,
    roughness: 0.72,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.55,
  });
  const saffronMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.4,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e7490,
    emissive: 0x083344,
    emissiveIntensity: 0.34,
    map: waterTex,
    roughness: 0.22,
    metalness: 0.16,
    clearcoat: 0.55,
  });

  // Dal Lake stepped stone rim & water surface
  const rim = new THREE.Mesh(new THREE.BoxGeometry(24, 0.22, 20), stoneRimMat);
  rim.position.y = 0.02;
  group.add(rim);

  const lake = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 17.6), waterMat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.y = 0.16;
  group.add(lake);

  // Floating Dal Houseboat Pavilion (North-West corner of Dal Lake)
  const houseboat = new THREE.Group();
  houseboat.position.set(-4.5, 0.22, -4.2);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.7, 3.2), woodMat);
  hull.position.y = 0.35;
  houseboat.add(hull);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.8, 2.6), woodMat);
  cabin.position.y = 1.6;
  houseboat.add(cabin);
  const winGlow = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.7, 2.68), saffronMat);
  winGlow.position.y = 1.65;
  houseboat.add(winGlow);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.3, 4), canopyMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 3.1;
  houseboat.add(roof);
  boats.push(houseboat);
  group.add(houseboat);

  // 2 Ornate Kashmiri Shikara Boats
  const shikaraOffsets: [number, number, number][] = [
    [4.2, 3.0, 0.4],
    [-2.5, 5.0, -0.5],
  ];
  for (let i = 0; i < shikaraOffsets.length; i++) {
    const [bx, bz, rot] = shikaraOffsets[i];
    const shikara = new THREE.Group();
    shikara.position.set(bx, 0.2, bz);
    shikara.rotation.y = rot;
    shikara.userData.phase = i * 2.1;

    const skHull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 4.4), woodMat);
    skHull.position.y = 0.18;
    shikara.add(skHull);

    const skProw = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.3, 4), woodMat);
    skProw.rotation.x = Math.PI / 2;
    skProw.position.set(0, 0.32, 2.6);
    shikara.add(skProw);

    const skCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 2.0), canopyMat);
    skCanopy.position.set(0, 1.15, -0.2);
    shikara.add(skCanopy);

    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), saffronMat);
    lantern.position.set(0, 0.72, 2.2);
    shikara.add(lantern);

    boats.push(shikara);
    group.add(shikara);
  }

  return { group, boats };
}

/**
 * Festive Indian Marigold/LED Torana Avenue Arches & Roadside Chai-Tapri Kiosks.
 */
export function createToranaAndChaiProps(): THREE.Group {
  const group = new THREE.Group();

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35 });
  const marigoldMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.4,
  });
  const stallWood = new THREE.MeshStandardMaterial({ color: 0x452a1b, roughness: 0.75 });
  const awningMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.55 });

  // Festive Torana Arches across the 4 avenues
  const arches: [number, number, number][] = [
    [0, -25, 0],
    [0, 25, 0],
    [-25, 0, Math.PI / 2],
    [25, 0, Math.PI / 2],
  ];
  for (const [ax, az, rot] of arches) {
    const arch = new THREE.Group();
    arch.position.set(ax, 0, az);
    arch.rotation.y = rot;

    for (const sx of [-7.6, 7.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.4, 8), poleMat);
      post.position.set(sx, 3.2, 0);
      arch.add(post);
    }
    const crossWire = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.14, 0.14), poleMat);
    crossWire.position.y = 6.2;
    arch.add(crossWire);

    for (let b = -6; b <= 6; b += 1.5) {
      const drop = Math.abs(b) * 0.08;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 8),
        Math.abs(Math.round(b)) % 2 === 0 ? marigoldMat : cyanMat,
      );
      bulb.position.set(b, 5.75 + drop, 0);
      arch.add(bulb);
    }
    group.add(arch);
  }

  // Roadside Chai-Tapri & Spice Stalls on inner corner sidewalks
  const stalls: [number, number, number][] = [
    [-11.5, -21, 0.4],
    [11.5, 21, -2.7],
  ];
  for (const [sx, sz, rot] of stalls) {
    const stall = new THREE.Group();
    stall.position.set(sx, 0.08, sz);
    stall.rotation.y = rot;

    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 1.3), stallWood);
    counter.position.y = 0.5;
    stall.add(counter);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.7), awningMat);
    roof.position.y = 2.35;
    roof.rotation.x = 0.12;
    stall.add(roof);

    const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.45, 10), marigoldMat);
    kettle.position.set(-0.5, 1.22, 0.1);
    stall.add(kettle);

    group.add(stall);
  }

  return group;
}

export interface EnterableVenueInstance {
  def: EnterableVenueDef;
  group: THREE.Group;
  doorPivot: THREE.Group;
  wallMeshes: THREE.Object3D[];
  animatedProps: THREE.Object3D[];
}

/**
 * Full 3D walk-in Indian-futuristic interior buildings with interactive pivoted doors,
 * storefronts, glowing signs, furniture, and indoor NPC shopkeepers/trainers/chefs.
 */
export function createEnterableVenueGroup(
  v: EnterableVenueDef,
  maxAniso: number,
  sharedFacadeTex: THREE.CanvasTexture,
  shadowTex: THREE.CanvasTexture,
): EnterableVenueInstance {
  const group = new THREE.Group();
  group.position.set(v.x, 0, v.z);
  const wallMeshes: THREE.Object3D[] = [];
  const animatedProps: THREE.Object3D[] = [];

  const halfW = v.w * 0.5;
  const halfD = v.d * 0.5;
  const wallT = 0.55;
  const doorH = 3.35;
  const wingW = Math.max(1.2, (v.w - v.doorWidth) * 0.5);
  const frontZ = v.doorSide === 'south' ? halfD - wallT * 0.5 : -halfD + wallT * 0.5;
  const backZ = v.doorSide === 'south' ? -halfD + wallT * 0.5 : halfD - wallT * 0.5;
  const outSign = v.doorSide === 'south' ? 1 : -1;

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sharedFacadeTex,
    roughness: 0.68,
    metalness: 0.16,
  });
  const interiorWallMat = new THREE.MeshStandardMaterial({
    color: 0x1c2333,
    roughness: 0.78,
    metalness: 0.12,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: v.kind === 'gym' ? 0x111827 : v.kind === 'safehouse' ? 0x452b1a : 0x262d3d,
    roughness: v.kind === 'gym' ? 0.85 : 0.42,
    metalness: 0.15,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: v.accentColor,
    emissive: v.accentColor,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3419,
    roughness: 0.62,
    metalness: 0.08,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.28,
    metalness: 0.86,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.42,
  });

  // Interior polished floor & welcome doormat
  const floor = new THREE.Mesh(new THREE.BoxGeometry(v.w - 0.3, 0.14, v.d - 0.3), floorMat);
  floor.position.y = 0.07;
  floor.receiveShadow = true;
  group.add(floor);

  const mat = new THREE.Mesh(new THREE.BoxGeometry(v.doorWidth * 0.9, 0.04, 1.4), accentMat);
  mat.position.set(0, 0.15, frontZ - outSign * 0.85);
  group.add(mat);

  const addWall = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    wallMeshes.push(m);
  };

  // Back, Left, Right walls (side walls fit cleanly between front & back walls to prevent corner Z-fighting)
  const sideInnerD = Math.max(1, v.d - wallT * 2);
  addWall(0, v.h * 0.5, backZ, v.w, v.h, wallT);
  addWall(-halfW + wallT * 0.5, v.h * 0.5, 0, wallT, v.h, sideInnerD);
  addWall(halfW - wallT * 0.5, v.h * 0.5, 0, wallT, v.h, sideInnerD);

  // Front doorway jamb walls + overhead lintel
  addWall(-v.doorWidth * 0.5 - wingW * 0.5, v.h * 0.5, frontZ, wingW, v.h, wallT);
  addWall(v.doorWidth * 0.5 + wingW * 0.5, v.h * 0.5, frontZ, wingW, v.h, wallT);
  addWall(0, doorH + (v.h - doorH) * 0.5, frontZ, v.doorWidth, v.h - doorH, wallT);

  // Rooftop cornice + skylight ceiling + glowing roof strip
  const roof = new THREE.Mesh(new THREE.BoxGeometry(v.w + 0.8, 0.45, v.d + 0.8), interiorWallMat);
  roof.position.y = v.h + 0.22;
  group.add(roof);

  const roofGlow = new THREE.Mesh(new THREE.BoxGeometry(v.w + 1.1, 0.16, v.d + 1.1), accentMat);
  roofGlow.position.y = v.h - 0.15;
  group.add(roofGlow);

  // Interior warm ceiling light strip
  const ceilingStrip = new THREE.Mesh(new THREE.BoxGeometry(v.w * 0.55, 0.12, 0.35), accentMat);
  ceilingStrip.position.set(0, v.h - 0.2, 0);
  group.add(ceilingStrip);

  // Storefront overhang canopy & exterior neon sign above doorway
  const awning = new THREE.Mesh(new THREE.BoxGeometry(v.w + 0.6, 0.22, 1.8), metalMat);
  awning.position.set(0, doorH + 0.32, frontZ + outSign * 0.9);
  group.add(awning);

  const signTex = createNeonSignTexture(v.signText, v.accentColor, maxAniso);
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.5),
    new THREE.MeshBasicMaterial({ map: signTex }),
  );
  signMesh.position.set(0, doorH + 1.45, frontZ + outSign * 0.35);
  if (outSign < 0) signMesh.rotation.y = Math.PI;
  group.add(signMesh);

  // Interactive Hinged 3D Door (pivoted at left jamb)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-v.doorWidth * 0.5, 0.12, frontZ);
  group.add(doorPivot);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(v.doorWidth - 0.12, doorH - 0.2, 0.14), woodMat);
  doorFrame.position.set(v.doorWidth * 0.5, (doorH - 0.2) * 0.5, 0);
  doorFrame.castShadow = true;
  doorPivot.add(doorFrame);

  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(v.doorWidth * 0.64, doorH * 0.56, 0.18), glassMat);
  doorGlass.position.set(v.doorWidth * 0.5, doorH * 0.56, 0);
  doorPivot.add(doorGlass);

  const doorLed = new THREE.Mesh(new THREE.BoxGeometry(0.12, doorH - 0.4, 0.2), accentMat);
  doorLed.position.set(v.doorWidth - 0.24, (doorH - 0.2) * 0.5, 0);
  doorPivot.add(doorLed);

  const doorHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 8), accentMat);
  doorHandle.position.set(v.doorWidth - 0.34, 1.35, outSign * 0.13);
  doorPivot.add(doorHandle);

  // Interior Counter / Furniture + Friendly Venue NPC
  const insideSign = -outSign;
  const placeNpc = (palette: HumanoidPalette, nx: number, nz: number, yaw: number) => {
    const npc = buildArticulatedHumanoid({ ...palette, scale: 0.98, shadowRadius: 0.6 }, shadowTex);
    setPlayerRigWeapon(npc, 'fists');
    npc.leftKnuckle.visible = false;
    npc.rightKnuckle.visible = false;
    npc.root.position.set(nx, 0.14, nz);
    npc.root.rotation.y = yaw;
    group.add(npc.root);
  };

  if (v.kind === 'weapon_shop') {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.05, 1.15), metalMat);
    counter.position.set(0, 0.65, insideSign * 2.1);
    group.add(counter);

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.08, 1.25), accentMat);
    counterTop.position.set(0, 1.2, insideSign * 2.1);
    group.add(counterTop);

    // Back wall glowing weapon display rack
    const rack = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.4, 0.25), woodMat);
    rack.position.set(0, 2.1, backZ - insideSign * 0.42);
    group.add(rack);

    for (let i = -2; i <= 2; i++) {
      const gunDisplay = createRifleMesh().group;
      gunDisplay.scale.setScalar(1.35);
      gunDisplay.position.set(i * 1.35, 2.2, backZ - insideSign * 0.65);
      gunDisplay.rotation.y = Math.PI / 2;
      group.add(gunDisplay);
    }

    placeNpc(
      {
        jacket: 0x3f1d2e,
        shirt: 0x1e293b,
        accent: 0xf43f5e,
        armor: 0x1e293b,
        pants: 0x0f172a,
        skin: 0x8d5524,
        visor: 0x22d3ee,
        headwear: 'turban',
      },
      0,
      insideSign * 3.1,
      outSign > 0 ? 0 : Math.PI,
    );
  } else if (v.kind === 'gym') {
    // Bench press station
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.55, 2.4), woodMat);
    bench.position.set(-2.6, 0.42, insideSign * 1.4);
    group.add(bench);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 8), metalMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(-2.6, 1.4, insideSign * 1.9);
    group.add(bar);
    for (const px of [-3.6, -1.6]) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 12), accentMat);
      plate.rotation.z = Math.PI / 2;
      plate.position.set(px, 1.4, insideSign * 1.9);
      group.add(plate);
    }

    // Swinging heavy punching bag
    const bagPivot = new THREE.Group();
    bagPivot.position.set(2.8, 3.6, insideSign * 1.5);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), metalMat);
    chain.position.y = -0.55;
    const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 1.25, 6, 12), woodMat);
    bag.position.y = -1.65;
    bagPivot.add(chain, bag);
    animatedProps.push(bagPivot);
    group.add(bagPivot);

    // Dumbbell rack along back wall
    const rack = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.9, 0.8), metalMat);
    rack.position.set(0, 0.55, backZ - insideSign * 0.7);
    group.add(rack);

    placeNpc(
      {
        jacket: 0x0c4a6e,
        shirt: 0x0f172a,
        accent: 0x38bdf8,
        armor: 0x1e293b,
        pants: 0x0f172a,
        skin: 0x8d5524,
        visor: 0x38bdf8,
        headwear: 'hair',
      },
      0,
      insideSign * 2.4,
      outSign > 0 ? 0 : Math.PI,
    );
  } else if (v.kind === 'food_store') {
    // Serving counter + glowing Tandoor oven
    const counter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.05, 1.2), woodMat);
    counter.position.set(0, 0.65, insideSign * 2.0);
    group.add(counter);

    const tandoor = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 1.25, 14), metalMat);
    tandoor.position.set(-2.2, 0.75, insideSign * 3.1);
    const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 12), accentMat);
    embers.position.set(-2.2, 1.38, insideSign * 3.1);
    group.add(tandoor, embers);

    // Brass Masala Kettle on counter
    const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.48, 10), accentMat);
    kettle.position.set(1.2, 1.42, insideSign * 2.0);
    group.add(kettle);

    // Two dining tables
    for (const tx of [-3.1, 3.1]) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 12), woodMat);
      top.position.set(tx, 0.92, -insideSign * 0.6);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.82, 8), metalMat);
      leg.position.set(tx, 0.5, -insideSign * 0.6);
      group.add(top, leg);
    }

    placeNpc(
      {
        jacket: 0xf1f5f9,
        shirt: 0xe2e8f0,
        accent: 0xf8fafc,
        armor: 0x9a3412,
        pants: 0x1e293b,
        skin: 0x8d5524,
        visor: 0x0f172a,
        headwear: 'chef_hat',
      },
      0,
      insideSign * 3.1,
      outSign > 0 ? 0 : Math.PI,
    );
  } else {
    // Surya Niwas Safe House interior: Bed + Diwan Sofa + Holo-Mandala TV
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 3.2), woodMat);
    bedFrame.position.set(-3.2, 0.35, insideSign * 1.9);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.26, 2.95), accentMat);
    mattress.position.set(-3.2, 0.72, insideSign * 1.9);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.6), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    pillow.position.set(-3.2, 0.92, insideSign * 2.9);
    group.add(bedFrame, mattress, pillow);

    // Lounge Sofa + Coffee Table + Holo TV
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 1.1), metalMat);
    sofa.position.set(2.4, 0.55, insideSign * 2.3);
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 1.0), woodMat);
    table.position.set(2.4, 0.36, insideSign * 0.7);
    const holoTv = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 0.12), accentMat);
    holoTv.position.set(2.4, 2.2, backZ - insideSign * 0.4);
    group.add(sofa, table, holoTv);
  }

  return { def: v, group, doorPivot, wallMeshes, animatedProps };
}

export function createStreetLampProp(): { group: THREE.Group; lampMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.8, 8), poleMat);
  post.position.y = 2.4;
  post.castShadow = true;
  group.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.09, 0.09), poleMat);
  arm.position.set(0.5, 4.75, 0);
  group.add(arm);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.26), lampMat);
  head.position.set(0.95, 4.68, 0);
  group.add(head);

  return { group, lampMat };
}

export function createTrafficLightProp(): {
  group: THREE.Group;
  redMat: THREE.MeshStandardMaterial;
  amberMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.4, 8), poleMat);
  mast.position.y = 2.2;
  group.add(mast);

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.3), housingMat);
  box.position.y = 4.05;
  group.add(box);

  const redMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.8 });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.2 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.2 });

  const lights: [number, THREE.MeshStandardMaterial][] = [
    [4.34, redMat],
    [4.05, amberMat],
    [3.76, greenMat],
  ];
  for (const [ly, mat] of lights) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), mat);
    bulb.position.set(0, ly, 0.16);
    group.add(bulb);
  }

  return { group, redMat, amberMat, greenMat };
}

export function createDestructibleProp(kind: 'crate' | 'cone' | 'barrier'): THREE.Group {
  const group = new THREE.Group();
  if (kind === 'cone') {
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), orangeMat);
    base.position.y = 0.03;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 10), orangeMat);
    cone.position.y = 0.36;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.15, 10), whiteMat);
    stripe.position.y = 0.38;
    group.add(base, cone, stripe);
  } else if (kind === 'barrier') {
    const steel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 });
    const hazard = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.45 });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.36, 0.18), hazard);
    rail.position.y = 0.65;
    rail.castShadow = true;
    group.add(rail);
    for (const sx of [-0.68, 0.68]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.38), steel);
      leg.position.set(sx, 0.42, 0);
      group.add(leg);
    }
  } else {
    const wood = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.8 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.4 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), wood);
    box.position.y = 0.475;
    box.castShadow = true;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 1.0), trim);
    frame.position.y = 0.48;
    group.add(box, frame);
  }
  return group;
}

export function createRoadblockProp(): THREE.Group {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.35 });
  const strobeMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 2.0,
  });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.95, 0.48), darkMat);
  bar.position.y = 0.48;
  bar.castShadow = true;
  g.add(bar);

  for (const sx of [-1.7, 0, 1.7]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.52), strobeMat);
    lamp.position.set(sx, 0.98, 0);
    g.add(lamp);
  }
  return g;
}

export function createSyndicateVaultProp(): THREE.Group {
  const g = new THREE.Group();
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.88, roughness: 0.24 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.9 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.65, 1.4), armorMat);
  body.position.y = 0.825;
  body.castShadow = true;
  g.add(body);
  const lockWheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 16), goldMat);
  lockWheel.position.set(0, 0.92, 0.72);
  g.add(lockWheel);
  return g;
}

export function createSyndicateGunshipModel(): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshPhysicalMaterial({
    color: 0x18181b,
    metalness: 0.85,
    roughness: 0.24,
    clearcoat: 0.9,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.8,
  });

  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.95, 3.6), hullMat);
  fuselage.castShadow = true;
  g.add(fuselage);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 1.4), crimsonMat);
  canopy.position.set(0, 0.5, 0.55);
  g.add(canopy);

  for (const sx of [-1.4, 1.4]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 1.2), hullMat);
    wing.position.set(sx, 0.05, -0.2);
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.9, 10), crimsonMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(sx * 1.35, -0.1, -0.2);
    g.add(wing, pod);
  }
  return g;
}

export function createHighwayGantryProp(
  label: string,
  maxAniso: number,
  accentHex = 0x10b981,
): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.34 });
  const signTex = createNeonSignTexture(label, accentHex, maxAniso);
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });

  for (const sx of [-8.2, 8.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 7.6, 0.55), steelMat);
    post.position.set(sx, 3.8, 0);
    post.castShadow = true;
    g.add(post);
  }
  const truss = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.7, 0.65), steelMat);
  truss.position.set(0, 7.35, 0);
  g.add(truss);

  const boardFront = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.0), signMat);
  boardFront.position.set(0, 7.35, 0.38);
  const boardBack = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.0), signMat);
  boardBack.position.set(0, 7.35, -0.38);
  boardBack.rotation.y = Math.PI;
  g.add(boardFront, boardBack);

  return g;
}

export function createSangamBeachStage(): THREE.Group {
  const g = new THREE.Group();
  const sandMat = new THREE.MeshStandardMaterial({
    color: 0xc29b61,
    roughness: 0.92,
    metalness: 0.02,
  });
  const boardwalkMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.76,
    metalness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.2,
  });

  // Golden Sand Waterfront Strip cleanly east of Surya Ring Expressway (x = 138..184)
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(46, 250), sandMat);
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(161, 0.03, 0);
  sand.receiveShadow = true;
  g.add(sand);

  // Coastal Boardwalk Promenade bordering Expressway East Curb (x = 130..138)
  const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.16, 230), boardwalkMat);
  boardwalk.position.set(134, 0.075, 0);
  boardwalk.receiveShadow = true;
  g.add(boardwalk);

  const boardEdge = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.2, 230), trimMat);
  boardEdge.position.set(130.0, 0.1, 0);
  g.add(boardEdge);

  // Waterfront Viewing Pier jutting over Cyber-Ganga South
  const pier = new THREE.Mesh(new THREE.BoxGeometry(14, 0.28, 7.5), boardwalkMat);
  pier.position.set(105, 0.14, 42);
  g.add(pier);

  return g;
}




