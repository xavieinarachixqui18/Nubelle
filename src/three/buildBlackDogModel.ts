import * as THREE from 'three';
import {
  buildNubelleModel,
  buildThemedHeadAccessories,
  createStarGeometry,
  NubelleAccessoryId,
  NubelleRig,
} from './buildNubelleModel';
import { buildTurnoManModel } from './buildTurnoManModel';
import { buildAlfa5Model, buildRobotinaModel } from './buildRobotModels';
import { buildRainbowTomatoBackpack } from './buildPetsAndBackpack';
import { buildAlgodonModel } from './buildAlgodonModel';
import { buildInaraModel } from './buildInaraModel';

export type CharacterId = 'inara' | 'nubelle' | 'perrito' | 'turnoman' | 'robotina' | 'alfa5' | 'algodon';

export function normalizeCharacterId(val: unknown): CharacterId {
  if (val === 'nubelle') return 'nubelle';
  if (val === 'perrito') return 'perrito';
  if (val === 'turnoman') return 'turnoman';
  if (val === 'robotina') return 'robotina';
  if (val === 'alfa5') return 'alfa5';
  if (val === 'algodon') return 'algodon';
  return 'inara';
}

export function getCharacterDefaultName(id: CharacterId): string {
  if (id === 'nubelle') return 'Nubelle';
  if (id === 'perrito') return 'Perrito';
  if (id === 'turnoman') return 'Turno Man';
  if (id === 'robotina') return 'Robotina';
  if (id === 'alfa5') return 'Alfa-5';
  if (id === 'algodon') return 'Algodón';
  return 'Inara';
}

export const PERRITO_FACE_IMAGE_URL = '/assets/aistudio/IMG_20250823_234523_84e1b40f.jpg';

/** Creates a Roblox-style beveled rounded block */
function createRobloxBlock(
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

function createDogFaceCanvasTexture(maxAnisotropy: number): {
  texture: THREE.CanvasTexture;
  cancelLoad: () => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const drawFrame = () => {
    ctx.fillStyle = '#15161c';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#3f4456';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 248);
  };
  drawFrame();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, maxAnisotropy);

  let cancelled = false;
  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      drawFrame();
      // Crop square centered tightly on the Chihuahua's face (eyes, nose, blep tongue & ears)
      const sSize = Math.min(img.width * 0.84, img.height * 0.56);
      const sx = Math.max(0, (img.width - sSize) * 0.46);
      const sy = Math.max(0, img.height * 0.08);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(10, 10, 236, 236, 20);
      ctx.clip();
      ctx.drawImage(img, sx, sy, sSize, sSize, 10, 10, 236, 236);
      ctx.restore();
      ctx.strokeStyle = '#121318';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(10, 10, 236, 236, 20);
      ctx.stroke();
      texture.needsUpdate = true;
    };
    img.src = PERRITO_FACE_IMAGE_URL;
  }

  return {
    texture,
    cancelLoad: () => {
      cancelled = true;
    },
  };
}

export function buildBlackDogModel(maxAnisotropy = 4): NubelleRig {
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

  const { texture: faceTex, cancelLoad } = createDogFaceCanvasTexture(maxAnisotropy);
  textures.push(faceTex);

  // Jet-black Roblox plastic/matte body + subtle charcoal edge definition so limbs read cleanly
  const blackBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x121318,
      roughness: 0.42,
      metalness: 0.14,
    })
  );
  const darkSlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e212b,
      roughness: 0.5,
      metalness: 0.12,
    })
  );
  const edgeLineMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0x4b5166 })
  );
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.36,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const addRobloxEdges = (mesh: THREE.Mesh, threshold = 24) => {
    const eGeo = trackGeo(new THREE.EdgesGeometry(mesh.geometry, threshold));
    const lines = new THREE.LineSegments(eGeo, edgeLineMat);
    lines.scale.setScalar(1.004);
    mesh.add(lines);
  };

  const root = new THREE.Group();
  root.name = 'PerritoNegroRoblox';

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // 1. Blocky Roblox Legs (bottom sits flush at y = 0)
  const buildLeg = (xPos: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xPos, 0.74, 0);

    const legGeo = trackGeo(createRobloxBlock(0.38, 0.74, 0.4, 0.05, 0.025));
    const legMesh = new THREE.Mesh(legGeo, blackBodyMat);
    legMesh.position.set(0, -0.37, 0);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    addRobloxEdges(legMesh);
    legGroup.add(legMesh);

    const shoeSole = new THREE.Mesh(
      trackGeo(createRobloxBlock(0.4, 0.12, 0.44, 0.04, 0.015)),
      darkSlateMat
    );
    shoeSole.position.set(0, -0.68, 0.02);
    addRobloxEdges(shoeSole);
    legGroup.add(shoeSole);

    return legGroup;
  };

  const leftLegGroup = buildLeg(-0.22);
  const rightLegGroup = buildLeg(0.22);
  bodyGroup.add(leftLegGroup, rightLegGroup);

  // 2. Classic Blocky Roblox Torso
  const torsoMesh = new THREE.Mesh(
    trackGeo(createRobloxBlock(0.84, 0.76, 0.46, 0.06, 0.03)),
    blackBodyMat
  );
  torsoMesh.position.set(0, 1.12, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  addRobloxEdges(torsoMesh);
  bodyGroup.add(torsoMesh);

  // Subtle neck collar ring
  const collar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 12)),
    darkSlateMat
  );
  collar.position.set(0, 1.5, 0);
  bodyGroup.add(collar);

  // 3. Classic Blocky Roblox Arms
  const buildArm = (xPos: number): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xPos, 1.38, 0);

    const armMesh = new THREE.Mesh(
      trackGeo(createRobloxBlock(0.34, 0.74, 0.36, 0.05, 0.025)),
      blackBodyMat
    );
    armMesh.position.set(0, -0.28, 0);
    armMesh.castShadow = true;
    armMesh.receiveShadow = true;
    addRobloxEdges(armMesh);
    armGroup.add(armMesh);

    return armGroup;
  };

  const leftArmGroup = buildArm(-0.62);
  const rightArmGroup = buildArm(0.62);
  bodyGroup.add(leftArmGroup, rightArmGroup);

  // Anchor group for starWand accessory compatibility
  const floatingHandGroup = new THREE.Group();
  floatingHandGroup.position.set(-0.62, 0.86, 0.22);
  bodyGroup.add(floatingHandGroup);

  // 4. Cute Black Blocky Wagging Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.82, -0.24);
  const tailSeg = new THREE.Mesh(
    trackGeo(createRobloxBlock(0.16, 0.42, 0.16, 0.04, 0.02)),
    blackBodyMat
  );
  tailSeg.position.set(0, 0.16, -0.14);
  tailSeg.rotation.x = -0.65;
  tailSeg.castShadow = true;
  addRobloxEdges(tailSeg);
  tailGroup.add(tailSeg);
  bodyGroup.add(tailGroup);

  // 5. Rounded Roblox Head + Attached Chihuahua Photo Face
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.98, 0);
  bodyGroup.add(headGroup);

  const headMesh = new THREE.Mesh(
    trackGeo(createRobloxBlock(1.16, 1.04, 1.02, 0.22, 0.05)),
    blackBodyMat
  );
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  addRobloxEdges(headMesh, 28);
  headGroup.add(headMesh);

  const facePlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.0, 0.9)),
    faceMat
  );
  facePlane.position.set(0, 0, 0.515);
  headGroup.add(facePlane);

  // Dummy Nubelle-interface fields
  const starAccessory = new THREE.Group();
  const cloudAccessory = new THREE.Group();
  const starEmissiveMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffe97d }));
  const cloudMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff }));

  // Equipable Shop Accessories (shared compatibility with NubelleRig)
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffc83d,
      emissiveIntensity: 0.14,
      roughness: 0.25,
      metalness: 0.35,
    })
  );
  const rainbowBandMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff9ad0, roughness: 0.32 })
  );
  const lensPinkMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xff7eb6,
      transparent: true,
      opacity: 0.65,
      roughness: 0.1,
    })
  );

  const starWand = new THREE.Group();
  starWand.position.set(0, 0.04, 0.14);
  starWand.rotation.set(0.45, 0, -0.35);
  starWand.visible = false;
  const wandStick = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.028, 0.72, 10)),
    rainbowBandMat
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
  heartGlasses.position.set(0, 0.02, 0.545);
  heartGlasses.visible = false;
  [-0.24, 0.24].forEach((gx) => {
    const lens = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 14)),
      lensPinkMat
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(gx, 0, 0);
    heartGlasses.add(lens);
  });
  headGroup.add(heartGlasses);

  const cloudBackpack = new THREE.Group();
  cloudBackpack.position.set(0, 1.12, -0.34);
  cloudBackpack.visible = false;
  const packCube = new THREE.Mesh(
    trackGeo(createRobloxBlock(0.56, 0.54, 0.26, 0.1, 0.02)),
    cloudMat
  );
  cloudBackpack.add(packCube);
  bodyGroup.add(cloudBackpack);

  const rainbowWings = new THREE.Group();
  rainbowWings.position.set(0, 1.32, -0.28);
  rainbowWings.visible = false;
  const wingPalette = [0xffa6c9, 0xffe488, 0xa8f0c6, 0x9ad8ff];
  [-1, 1].forEach((side) => {
    const wingSide = new THREE.Group();
    wingSide.position.set(side * 0.22, 0, 0);
    wingSide.rotation.y = side * -0.32;
    wingPalette.forEach((col, wi) => {
      const featherMat = trackMat(
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.38 })
      );
      const feather = new THREE.Mesh(
        trackGeo(createRobloxBlock(0.54 - wi * 0.08, 0.15, 0.07, 0.04, 0.015)),
        featherMat
      );
      feather.position.set(side * (0.28 - wi * 0.03), 0.18 - wi * 0.13, 0);
      feather.rotation.z = side * (0.34 - wi * 0.16);
      wingSide.add(feather);
    });
    rainbowWings.add(wingSide);
  });
  bodyGroup.add(rainbowWings);

  const starCrown = new THREE.Group();
  starCrown.position.set(0, 0.58, 0.2);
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
  tomatoRainbowBackpack.position.set(0, 1.12, -0.36);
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

  const baseDogBodyScale = bodyGroup.scale.clone();
  let dogGrinchActive = false;
  const setAccessories = (equipped: Partial<Record<NubelleAccessoryId, boolean>>) => {
    (Object.keys(accessories) as NubelleAccessoryId[]).forEach((key) => {
      accessories[key].visible = Boolean(equipped[key]);
    });
    const wantGrinch = Boolean(equipped.grinchSkin);
    if (wantGrinch !== dogGrinchActive) {
      dogGrinchActive = wantGrinch;
      if (wantGrinch) {
        bodyGroup.scale.set(
          baseDogBodyScale.x * 0.84,
          baseDogBodyScale.y * 1.03,
          baseDogBodyScale.z * 0.78
        );
        blackBodyMat.color.setHex(0x5ab81e);
        darkSlateMat.color.setHex(0x3a8711);
        faceMat.color.setHex(0x74d12c);
      } else {
        bodyGroup.scale.copy(baseDogBodyScale);
        rainbowEntries.forEach((entry) => {
          entry.mat.color.copy(entry.baseColor);
          entry.mat.emissive.copy(entry.baseEmissive);
          entry.mat.emissiveIntensity = entry.baseEmissiveIntensity;
        });
      }
    }
  };

  const rainbowTargetMats = [blackBodyMat, darkSlateMat, faceMat];
  const rainbowEntries = rainbowTargetMats.map((mat, idx) => ({
    mat,
    baseColor: mat.color.clone(),
    baseEmissive: mat.emissive.clone(),
    baseEmissiveIntensity: mat.emissiveIntensity,
    offset: idx * 0.24,
  }));
  const tmpRainbowColor = new THREE.Color();
  const tmpRainbowEmissive = new THREE.Color();
  let rainbowActive = false;

  const setRainbowHue = (intensity: number, phase: number) => {
    if (intensity <= 0.001) {
      if (!rainbowActive) return;
      rainbowActive = false;
      for (let i = 0; i < rainbowEntries.length; i++) {
        const entry = rainbowEntries[i];
        entry.mat.color.copy(entry.baseColor);
        entry.mat.emissive.copy(entry.baseEmissive);
        entry.mat.emissiveIntensity = entry.baseEmissiveIntensity;
      }
      return;
    }
    rainbowActive = true;
    const strength = Math.min(1, intensity);
    for (let i = 0; i < rainbowEntries.length; i++) {
      const entry = rainbowEntries[i];
      const hue = ((phase + entry.offset) % 1 + 1) % 1;
      tmpRainbowColor.setHSL(hue, 0.95, 0.58);
      tmpRainbowEmissive.setHSL((hue + 0.1) % 1, 0.96, 0.48);
      entry.mat.color.copy(entry.baseColor).lerp(tmpRainbowColor, strength * 0.85);
      entry.mat.emissive.copy(entry.baseEmissive).lerp(tmpRainbowEmissive, strength * 0.78);
      entry.mat.emissiveIntensity = Math.max(entry.baseEmissiveIntensity, 0.52 * strength);
    }
  };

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
    dispose: () => {
      cancelLoad();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

export function createCharacterRig(
  characterId: CharacterId,
  maxAnisotropy = 4,
  isBot = false
): NubelleRig {
  if (characterId === 'perrito') {
    return buildBlackDogModel(maxAnisotropy);
  }
  if (characterId === 'turnoman') {
    return buildTurnoManModel(maxAnisotropy);
  }
  if (characterId === 'robotina') {
    return buildRobotinaModel(maxAnisotropy, isBot);
  }
  if (characterId === 'alfa5') {
    return buildAlfa5Model(maxAnisotropy, isBot);
  }
  if (characterId === 'algodon') {
    return buildAlgodonModel(maxAnisotropy);
  }
  if (characterId === 'inara') {
    return buildInaraModel(maxAnisotropy);
  }
  return buildNubelleModel(maxAnisotropy);
}
