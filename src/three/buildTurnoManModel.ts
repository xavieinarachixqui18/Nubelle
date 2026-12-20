import * as THREE from 'three';
import {
  buildThemedHeadAccessories,
  createStarGeometry,
  NubelleAccessoryId,
  NubelleRig,
} from './buildNubelleModel';
import { buildRainbowTomatoBackpack } from './buildPetsAndBackpack';

export type TurnoColorModeId =
  | 'red_black'
  | 'blue_black'
  | 'green_black'
  | 'purple_black'
  | 'gold_black'
  | 'rainbow_black';

export interface TurnoColorPalette {
  id: TurnoColorModeId;
  label: string;
  emoji: string;
  darkHex: number;
  brightHex: number;
  emissiveHex: number;
  swatchHex: string;
  isRainbow?: boolean;
}

export const TURNO_COLOR_PALETTES: TurnoColorPalette[] = [
  {
    id: 'red_black',
    label: 'Negro / Rojo',
    emoji: '🔴',
    darkHex: 0x0b0b10,
    brightHex: 0xff162c,
    emissiveHex: 0xe6001f,
    swatchHex: '#ff162c',
  },
  {
    id: 'blue_black',
    label: 'Negro / Azul',
    emoji: '🔵',
    darkHex: 0x090d16,
    brightHex: 0x16b8ff,
    emissiveHex: 0x008cff,
    swatchHex: '#16b8ff',
  },
  {
    id: 'green_black',
    label: 'Negro / Verde',
    emoji: '🟢',
    darkHex: 0x09120c,
    brightHex: 0x1eff6d,
    emissiveHex: 0x00cf4d,
    swatchHex: '#1eff6d',
  },
  {
    id: 'purple_black',
    label: 'Negro / Morado',
    emoji: '🟣',
    darkHex: 0x100818,
    brightHex: 0xc03dff,
    emissiveHex: 0x9900ff,
    swatchHex: '#c03dff',
  },
  {
    id: 'gold_black',
    label: 'Negro / Dorado',
    emoji: '🟡',
    darkHex: 0x120e07,
    brightHex: 0xffc81c,
    emissiveHex: 0xff9d00,
    swatchHex: '#ffc81c',
  },
  {
    id: 'rainbow_black',
    label: 'Negro / Arcoíris',
    emoji: '🌈',
    darkHex: 0x0a0a0e,
    brightHex: 0xff2b7a,
    emissiveHex: 0xff2b7a,
    swatchHex: '#ff2b7a',
    isRainbow: true,
  },
];

export function normalizeTurnoColorMode(val: unknown): TurnoColorModeId {
  const s = String(val || 'red_black');
  return TURNO_COLOR_PALETTES.some((p) => p.id === s)
    ? (s as TurnoColorModeId)
    : 'red_black';
}

export function getTurnoPalette(id?: string): TurnoColorPalette {
  const clean = normalizeTurnoColorMode(id);
  return (
    TURNO_COLOR_PALETTES.find((p) => p.id === clean) || TURNO_COLOR_PALETTES[0]
  );
}

/** Creates a sleek beveled armored block */
function createArmorBlock(
  width: number,
  height: number,
  depth: number,
  radius = 0.06,
  bevel = 0.03
): THREE.ExtrudeGeometry {
  const w = Math.max(0.02, width - bevel * 2);
  const h = Math.max(0.02, height - bevel * 2);
  const r = Math.min(radius, w * 0.45, h * 0.45);
  const x = -w / 2;
  const y = -h / 2;

  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const extrudeDepth = Math.max(0.02, depth - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geo.center();
  return geo;
}

/** Builds a pointed hero crest fin for the helmet */
function createHelmetCrestGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.34, -0.02);
  shape.lineTo(0.18, 0.34);
  shape.lineTo(0.32, 0.24);
  shape.lineTo(0.14, -0.02);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.center();
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/** Builds a V-shaped chest energy emblem */
function createChestEmblemGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.2);
  shape.lineTo(0.28, 0.14);
  shape.lineTo(0.14, 0.18);
  shape.lineTo(0, 0.02);
  shape.lineTo(-0.14, 0.18);
  shape.lineTo(-0.28, 0.14);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Builds "Turno Man" — a stylized armored hero that continuously morphs & pulses
 * between deep obsidian black and vivid crimson red (or player-chosen accent color).
 */
export function buildTurnoManModel(maxAnisotropy = 4): NubelleRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Distinct PBR armor materials with staggered phase offsets so the suit ripples black <-> red
  const primaryArmorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0e0e14,
      emissive: 0xd90d1f,
      emissiveIntensity: 0.18,
      roughness: 0.24,
      metalness: 0.72,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14,
    })
  );
  const secondaryArmorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xff162c,
      emissive: 0xb80018,
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.65,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
    })
  );
  const limbMatA = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x121218,
      emissive: 0xff162c,
      emissiveIntensity: 0.12,
      roughness: 0.42,
      metalness: 0.48,
    })
  );
  const limbMatB = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd91426,
      emissive: 0xff162c,
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.56,
    })
  );
  const coreEnergyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff3b4d,
      emissive: 0xff1228,
      emissiveIntensity: 1.05,
      roughness: 0.12,
      metalness: 0.25,
    })
  );
  const visorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x16080c,
      emissive: 0xff162c,
      emissiveIntensity: 0.85,
      roughness: 0.08,
      metalness: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );
  const darkJointMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x171821,
      roughness: 0.58,
      metalness: 0.35,
    })
  );
  const edgeLineMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0xff2b3f })
  );

  const addHeroEdge = (mesh: THREE.Mesh, threshold = 26) => {
    const eGeo = trackGeo(new THREE.EdgesGeometry(mesh.geometry, threshold));
    const lines = new THREE.LineSegments(eGeo, edgeLineMat);
    lines.scale.setScalar(1.005);
    mesh.add(lines);
  };

  const root = new THREE.Group();
  root.name = 'TurnoMan';

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // 1. Armored Legs & Boots (bottom sits flush at y = 0)
  const buildLeg = (xPos: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xPos, 0.78, 0);

    const thigh = new THREE.Mesh(
      trackGeo(createArmorBlock(0.36, 0.42, 0.38, 0.06, 0.025)),
      limbMatA
    );
    thigh.position.set(0, -0.19, 0);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    addHeroEdge(thigh);
    legGroup.add(thigh);

    const shin = new THREE.Mesh(
      trackGeo(createArmorBlock(0.4, 0.38, 0.42, 0.06, 0.025)),
      secondaryArmorMat
    );
    shin.position.set(0, -0.52, 0.01);
    shin.castShadow = true;
    shin.receiveShadow = true;
    addHeroEdge(shin);
    legGroup.add(shin);

    const kneePad = new THREE.Mesh(
      trackGeo(createArmorBlock(0.24, 0.16, 0.1, 0.03, 0.015)),
      coreEnergyMat
    );
    kneePad.position.set(0, -0.34, 0.21);
    legGroup.add(kneePad);

    const bootSole = new THREE.Mesh(
      trackGeo(createArmorBlock(0.42, 0.14, 0.48, 0.04, 0.018)),
      darkJointMat
    );
    bootSole.position.set(0, -0.71, 0.04);
    bootSole.castShadow = true;
    legGroup.add(bootSole);

    return legGroup;
  };

  const leftLegGroup = buildLeg(-0.23);
  const rightLegGroup = buildLeg(0.23);
  bodyGroup.add(leftLegGroup, rightLegGroup);

  // 2. Sculpted Armored Torso + Energy Belt + V-Emblem Core
  const belt = new THREE.Mesh(
    trackGeo(createArmorBlock(0.84, 0.14, 0.5, 0.04, 0.02)),
    darkJointMat
  );
  belt.position.set(0, 0.82, 0);
  bodyGroup.add(belt);

  const beltBuckle = new THREE.Mesh(
    trackGeo(createArmorBlock(0.22, 0.12, 0.08, 0.03, 0.01)),
    coreEnergyMat
  );
  beltBuckle.position.set(0, 0.82, 0.26);
  bodyGroup.add(beltBuckle);

  const torsoMesh = new THREE.Mesh(
    trackGeo(createArmorBlock(0.92, 0.72, 0.52, 0.09, 0.035)),
    primaryArmorMat
  );
  torsoMesh.position.set(0, 1.21, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  addHeroEdge(torsoMesh);
  bodyGroup.add(torsoMesh);

  const chestPlate = new THREE.Mesh(
    trackGeo(createArmorBlock(0.82, 0.36, 0.14, 0.06, 0.02)),
    secondaryArmorMat
  );
  chestPlate.position.set(0, 1.34, 0.24);
  addHeroEdge(chestPlate);
  bodyGroup.add(chestPlate);

  const chestEmblem = new THREE.Mesh(
    trackGeo(createChestEmblemGeo()),
    coreEnergyMat
  );
  chestEmblem.position.set(0, 1.32, 0.33);
  bodyGroup.add(chestEmblem);

  // Back Turbo Energy Fins (subtle hero jet silhouette)
  const backPack = new THREE.Mesh(
    trackGeo(createArmorBlock(0.56, 0.5, 0.22, 0.07, 0.025)),
    darkJointMat
  );
  backPack.position.set(0, 1.26, -0.32);
  backPack.castShadow = true;
  bodyGroup.add(backPack);

  [-0.22, 0.22].forEach((fx) => {
    const fin = new THREE.Mesh(
      trackGeo(createArmorBlock(0.1, 0.56, 0.26, 0.03, 0.012)),
      limbMatB
    );
    fin.position.set(fx, 1.44, -0.44);
    fin.rotation.x = -0.32;
    fin.rotation.z = fx < 0 ? 0.18 : -0.18;
    addHeroEdge(fin);
    bodyGroup.add(fin);
  });

  // 3. Hero Shoulder Pauldrons & Energy Gauntlet Arms
  const buildArm = (xPos: number, side: number): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xPos, 1.44, 0);

    const pauldron = new THREE.Mesh(
      trackGeo(createArmorBlock(0.46, 0.28, 0.44, 0.08, 0.025)),
      secondaryArmorMat
    );
    pauldron.position.set(side * 0.03, 0.06, 0);
    pauldron.rotation.z = side * -0.18;
    pauldron.castShadow = true;
    addHeroEdge(pauldron);
    armGroup.add(pauldron);

    const upperArm = new THREE.Mesh(
      trackGeo(createArmorBlock(0.32, 0.38, 0.34, 0.05, 0.02)),
      limbMatA
    );
    upperArm.position.set(0, -0.18, 0);
    upperArm.castShadow = true;
    armGroup.add(upperArm);

    const gauntlet = new THREE.Mesh(
      trackGeo(createArmorBlock(0.36, 0.38, 0.38, 0.06, 0.022)),
      limbMatB
    );
    gauntlet.position.set(0, -0.5, 0.02);
    gauntlet.castShadow = true;
    addHeroEdge(gauntlet);
    armGroup.add(gauntlet);

    const cuffRing = new THREE.Mesh(
      trackGeo(createArmorBlock(0.38, 0.08, 0.4, 0.03, 0.01)),
      coreEnergyMat
    );
    cuffRing.position.set(0, -0.34, 0.02);
    armGroup.add(cuffRing);

    return armGroup;
  };

  const leftArmGroup = buildArm(-0.66, -1);
  const rightArmGroup = buildArm(0.66, 1);
  bodyGroup.add(leftArmGroup, rightArmGroup);

  const floatingHandGroup = new THREE.Group();
  floatingHandGroup.position.set(-0.66, 0.88, 0.24);
  bodyGroup.add(floatingHandGroup);

  // Subtle flowing energy cape tail anchor (compatible with NubelleRig.tailGroup)
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 1.46, -0.3);
  const capeGeo = trackGeo(createArmorBlock(0.76, 0.92, 0.06, 0.05, 0.015));
  const capeMesh = new THREE.Mesh(capeGeo, primaryArmorMat);
  capeMesh.position.set(0, -0.46, -0.1);
  capeMesh.rotation.x = 0.2;
  capeMesh.castShadow = true;
  addHeroEdge(capeMesh);
  tailGroup.add(capeMesh);
  bodyGroup.add(tailGroup);

  // 4. Sculpted Helmet Head + Glowing Visor + Hero Crest Fin
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.08, 0);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 12)),
    darkJointMat
  );
  neck.position.set(0, -0.48, 0);
  headGroup.add(neck);

  const helmetShell = new THREE.Mesh(
    trackGeo(createArmorBlock(1.06, 0.98, 1.0, 0.24, 0.05)),
    primaryArmorMat
  );
  helmetShell.castShadow = true;
  helmetShell.receiveShadow = true;
  addHeroEdge(helmetShell, 28);
  headGroup.add(helmetShell);

  const jawGuard = new THREE.Mesh(
    trackGeo(createArmorBlock(0.78, 0.34, 0.24, 0.07, 0.02)),
    secondaryArmorMat
  );
  jawGuard.position.set(0, -0.26, 0.44);
  addHeroEdge(jawGuard);
  headGroup.add(jawGuard);

  const visor = new THREE.Mesh(
    trackGeo(createArmorBlock(0.86, 0.3, 0.12, 0.08, 0.02)),
    visorMat
  );
  visor.position.set(0, 0.1, 0.48);
  headGroup.add(visor);

  // Glowing slanted heroic eyes inside the visor
  [-0.22, 0.22].forEach((ex) => {
    const eye = new THREE.Mesh(
      trackGeo(createArmorBlock(0.24, 0.085, 0.05, 0.02, 0.008)),
      coreEnergyMat
    );
    eye.position.set(ex, 0.11, 0.55);
    eye.rotation.z = ex < 0 ? -0.18 : 0.18;
    headGroup.add(eye);
  });

  // Ear antenna pods
  [-0.56, 0.56].forEach((ax) => {
    const pod = new THREE.Mesh(
      trackGeo(createArmorBlock(0.14, 0.36, 0.28, 0.04, 0.015)),
      limbMatB
    );
    pod.position.set(ax, 0.06, -0.02);
    addHeroEdge(pod);
    headGroup.add(pod);
  });

  // Center dorsal crest fin
  const crest = new THREE.Mesh(
    trackGeo(createHelmetCrestGeo()),
    coreEnergyMat
  );
  crest.position.set(0, 0.62, -0.02);
  crest.castShadow = true;
  headGroup.add(crest);

  // Dummy Nubelle-interface fields
  const starAccessory = new THREE.Group();
  const cloudAccessory = new THREE.Group();
  const starEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffd84d, emissive: 0xffaa00, emissiveIntensity: 0.4 })
  );
  const cloudMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff }));

  // Shared Shop Accessories
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffc83d,
      emissiveIntensity: 0.18,
      roughness: 0.25,
      metalness: 0.4,
    })
  );
  const bandMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff5577, roughness: 0.3 })
  );
  const lensMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xff3b6d,
      transparent: true,
      opacity: 0.62,
      roughness: 0.1,
    })
  );

  const starWand = new THREE.Group();
  starWand.position.set(0, 0.04, 0.14);
  starWand.rotation.set(0.45, 0, -0.35);
  starWand.visible = false;
  const wandStick = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.028, 0.72, 10)),
    bandMat
  );
  wandStick.position.y = 0.3;
  const wandStar = new THREE.Mesh(
    trackGeo(createStarGeometry(0.19, 0.09, 0.06, 0.015)),
    goldTrimMat
  );
  wandStar.position.y = 0.68;
  starWand.add(wandStick, wandStar);
  floatingHandGroup.add(starWand);

  const heartGlasses = new THREE.Group();
  heartGlasses.position.set(0, 0.1, 0.56);
  heartGlasses.visible = false;
  [-0.22, 0.22].forEach((gx) => {
    const lens = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 14)),
      lensMat
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(gx, 0, 0);
    heartGlasses.add(lens);
  });
  headGroup.add(heartGlasses);

  const cloudBackpack = new THREE.Group();
  cloudBackpack.position.set(0, 1.24, -0.45);
  cloudBackpack.visible = false;
  const packCube = new THREE.Mesh(
    trackGeo(createArmorBlock(0.56, 0.52, 0.26, 0.1, 0.02)),
    cloudMat
  );
  cloudBackpack.add(packCube);
  bodyGroup.add(cloudBackpack);

  const rainbowWings = new THREE.Group();
  rainbowWings.position.set(0, 1.38, -0.38);
  rainbowWings.visible = false;
  const wingPalette = [0xff476f, 0xffd166, 0x06d6a0, 0x118ab2];
  [-1, 1].forEach((side) => {
    const wingSide = new THREE.Group();
    wingSide.position.set(side * 0.22, 0, 0);
    wingSide.rotation.y = side * -0.32;
    wingPalette.forEach((col, wi) => {
      const featherMat = trackMat(
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.34, metalness: 0.2 })
      );
      const feather = new THREE.Mesh(
        trackGeo(createArmorBlock(0.56 - wi * 0.08, 0.14, 0.06, 0.04, 0.015)),
        featherMat
      );
      feather.position.set(side * (0.3 - wi * 0.03), 0.18 - wi * 0.13, 0);
      feather.rotation.z = side * (0.34 - wi * 0.16);
      wingSide.add(feather);
    });
    rainbowWings.add(wingSide);
  });
  bodyGroup.add(rainbowWings);

  const starCrown = new THREE.Group();
  starCrown.position.set(0, 0.62, 0.18);
  starCrown.visible = false;
  const crownStar = new THREE.Mesh(
    trackGeo(createStarGeometry(0.18, 0.08, 0.06, 0.015)),
    goldTrimMat
  );
  starCrown.add(crownStar);
  headGroup.add(starCrown);

  const themedHeadAccessories = buildThemedHeadAccessories({
    headGroup,
    headTopY: 0.52,
    maxAnisotropy,
    trackGeo,
    trackMat,
    trackTex: (t) => {
      textures.push(t);
      return t;
    },
  });

  const tomatoRainbowBackpack = buildRainbowTomatoBackpack(
    trackGeo,
    trackMat,
    (t) => {
      textures.push(t);
      return t;
    },
    maxAnisotropy
  );
  tomatoRainbowBackpack.position.set(0, 1.24, -0.46);
  tomatoRainbowBackpack.visible = false;
  bodyGroup.add(tomatoRainbowBackpack);

  const accessories: Record<NubelleAccessoryId, THREE.Group> = {
    starWand,
    heartGlasses,
    cloudBackpack,
    tomatoRainbowBackpack,
    rainbowWings,
    starCrown,
    ...themedHeadAccessories,
  };

  const setAccessories = (equipped: Partial<Record<NubelleAccessoryId, boolean>>) => {
    (Object.keys(accessories) as NubelleAccessoryId[]).forEach((key) => {
      accessories[key].visible = Boolean(equipped[key]);
    });
  };

  // --- Continuous Black <-> Red (or selected color) Morph Controller ---
  let currentPalette: TurnoColorPalette = TURNO_COLOR_PALETTES[0];
  let rainbowOverride = false;
  let lastElapsed = 0;

  const darkColor = new THREE.Color(currentPalette.darkHex);
  const brightColor = new THREE.Color(currentPalette.brightHex);
  const emissiveColor = new THREE.Color(currentPalette.emissiveHex);
  const tmpColor = new THREE.Color();
  const tmpEmissive = new THREE.Color();
  const tmpRainbowColor = new THREE.Color();
  const tmpRainbowEmissive = new THREE.Color();

  const shiftingSlots: Array<{
    mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
    phaseOffset: number;
    speedMul: number;
    emissiveBoost: number;
    minMix: number;
    maxMix: number;
  }> = [
    { mat: primaryArmorMat, phaseOffset: 0.0, speedMul: 1.0, emissiveBoost: 0.65, minMix: 0.0, maxMix: 1.0 },
    { mat: secondaryArmorMat, phaseOffset: Math.PI * 0.85, speedMul: 1.0, emissiveBoost: 0.9, minMix: 0.0, maxMix: 1.0 },
    { mat: limbMatA, phaseOffset: Math.PI * 0.45, speedMul: 1.08, emissiveBoost: 0.52, minMix: 0.0, maxMix: 0.95 },
    { mat: limbMatB, phaseOffset: Math.PI * 1.35, speedMul: 1.08, emissiveBoost: 0.82, minMix: 0.05, maxMix: 1.0 },
    { mat: coreEnergyMat, phaseOffset: Math.PI * 0.25, speedMul: 1.45, emissiveBoost: 1.45, minMix: 0.45, maxMix: 1.0 },
    { mat: visorMat, phaseOffset: Math.PI * 0.6, speedMul: 1.25, emissiveBoost: 1.15, minMix: 0.12, maxMix: 0.88 },
  ];

  const applyPaletteColors = (palette: TurnoColorPalette) => {
    currentPalette = palette;
    darkColor.setHex(palette.darkHex);
    brightColor.setHex(palette.brightHex);
    emissiveColor.setHex(palette.emissiveHex);
  };

  const updateColorShift = (elapsedSec: number) => {
    lastElapsed = elapsedSec;
    if (rainbowOverride) return;

    const baseRate = 2.6;
    for (let i = 0; i < shiftingSlots.length; i++) {
      const slot = shiftingSlots[i];
      const wave = 0.5 + 0.5 * Math.sin(elapsedSec * baseRate * slot.speedMul + slot.phaseOffset);
      // Slight contrast curve so both pure jet-black and intense vivid red shine clearly
      const shaped = wave * wave * (3 - 2 * wave);
      const mix = slot.minMix + (slot.maxMix - slot.minMix) * shaped;

      if (currentPalette.isRainbow) {
        const hue = ((elapsedSec * 0.35 + i * 0.14) % 1 + 1) % 1;
        tmpColor.setHSL(hue, 0.98, 0.52);
        tmpEmissive.setHSL(hue, 1.0, 0.48);
        slot.mat.color.copy(darkColor).lerp(tmpColor, mix);
        slot.mat.emissive.copy(tmpEmissive);
        slot.mat.emissiveIntensity = 0.04 + mix * slot.emissiveBoost;
      } else {
        slot.mat.color.copy(darkColor).lerp(brightColor, mix);
        slot.mat.emissive.copy(emissiveColor);
        slot.mat.emissiveIntensity = 0.03 + mix * slot.emissiveBoost;
      }
    }

    // Accent outline lines also pulse between crimson/accent and deep obsidian
    const edgeWave = 0.5 + 0.5 * Math.sin(elapsedSec * 3.1);
    if (currentPalette.isRainbow) {
      edgeLineMat.color.setHSL((elapsedSec * 0.4) % 1, 0.96, 0.55);
    } else {
      edgeLineMat.color.copy(darkColor).lerp(brightColor, 0.32 + edgeWave * 0.68);
    }
  };

  const setColorMode = (modeId: string) => {
    const next = getTurnoPalette(modeId);
    applyPaletteColors(next);
    if (!rainbowOverride) {
      updateColorShift(lastElapsed);
    }
  };

  const setRainbowHue = (intensity: number, phase: number) => {
    if (intensity <= 0.001) {
      if (!rainbowOverride) return;
      rainbowOverride = false;
      updateColorShift(lastElapsed);
      return;
    }
    rainbowOverride = true;
    const strength = Math.min(1, intensity);
    for (let i = 0; i < shiftingSlots.length; i++) {
      const slot = shiftingSlots[i];
      const hue = ((phase + i * 0.16) % 1 + 1) % 1;
      tmpRainbowColor.setHSL(hue, 0.96, 0.58);
      tmpRainbowEmissive.setHSL((hue + 0.08) % 1, 0.98, 0.48);
      slot.mat.color.copy(darkColor).lerp(tmpRainbowColor, 0.25 + strength * 0.75);
      slot.mat.emissive.copy(tmpRainbowEmissive);
      slot.mat.emissiveIntensity = 0.65 * strength;
    }
    edgeLineMat.color.setHSL((phase * 1.1) % 1, 0.98, 0.6);
  };

  // Initialize first frame
  updateColorShift(0);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArmGroup,
    rightArmGroup,
    floatingHandGroup,
    leftLegGroup,
    rightLegGroup,
    tailGroup,
    starAccessory,
    cloudAccessory,
    starEmissiveMat,
    cloudMat,
    accessories,
    setAccessories,
    setRainbowHue,
    setColorMode,
    updateColorShift,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
