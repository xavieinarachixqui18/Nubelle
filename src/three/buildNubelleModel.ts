import * as THREE from 'three';
import { createNubelleTextures, NubelleTextureSet } from './nubelleTextures';
import { buildRainbowTomatoBackpack } from './buildPetsAndBackpack';

export type NubelleAccessoryId =
  | 'starWand'
  | 'heartGlasses'
  | 'cloudBackpack'
  | 'tomatoRainbowBackpack'
  | 'rainbowWings'
  | 'starCrown'
  | 'starHeadband'
  | 'antennaHeadband'
  | 'heartHeadband'
  | 'chapulinAntennas'
  | 'chavoHat'
  | 'santaHat'
  | 'santaBeard'
  | 'grinchSkin'
  | 'rainbowHeadphones';

export interface NubelleRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmGroup: THREE.Group;
  rightArmGroup: THREE.Group;
  floatingHandGroup: THREE.Group;
  leftLegGroup: THREE.Group;
  rightLegGroup: THREE.Group;
  tailGroup: THREE.Group;
  starAccessory: THREE.Group;
  cloudAccessory: THREE.Group;
  starEmissiveMat: THREE.MeshStandardMaterial;
  cloudMat: THREE.MeshStandardMaterial;
  accessories: Record<NubelleAccessoryId, THREE.Group>;
  setAccessories: (equipped: Partial<Record<NubelleAccessoryId, boolean>>) => void;
  setRainbowHue?: (intensity: number, phase: number) => void;
  setColorMode?: (modeId: string) => void;
  updateColorShift?: (elapsedSec: number) => void;
  updatePhysics?: (dt: number, elapsedSec: number, speedHint?: number) => void;
  dispose: () => void;
}

/** Creates a Roblox-style beveled rounded box using ExtrudeGeometry */
function createBeveledBlock(
  width: number,
  height: number,
  depth: number,
  radius = 0.08,
  bevel = 0.035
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
    bevelSegments: 4,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

/** Creates a beveled 5-pointed star geometry */
export function createStarGeometry(
  outerR: number,
  innerR: number,
  depth: number,
  bevel = 0.025
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

/** Creates a fluffy multi-sphere cloud cluster */
function createCloudCluster(
  mat: THREE.Material,
  scale = 1,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T = (g) => g,
  outlineMat?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const puffs = [
    [0, 0, 0, 0.24],
    [-0.18, -0.05, 0.02, 0.17],
    [0.19, -0.04, 0.02, 0.18],
    [-0.08, 0.13, 0, 0.16],
    [0.11, 0.11, -0.01, 0.15],
    [0, -0.09, 0.04, 0.16],
  ];
  puffs.forEach(([x, y, z, r]) => {
    const geo = trackGeo(new THREE.SphereGeometry(r * scale, 18, 16));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x * scale, y * scale, z * scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (outlineMat) {
      const hull = new THREE.Mesh(geo, outlineMat);
      hull.scale.setScalar(1.1);
      mesh.add(hull);
    }
    g.add(mesh);
  });
  return g;
}

function createChavoPlaidTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3f7d41';
  ctx.fillRect(0, 0, 128, 128);

  // Classic olive / forest green plaid pattern
  for (let i = 0; i < 128; i += 32) {
    ctx.fillStyle = 'rgba(26, 62, 30, 0.55)';
    ctx.fillRect(i, 0, 14, 128);
    ctx.fillRect(0, i, 128, 14);
    ctx.fillStyle = 'rgba(182, 224, 134, 0.36)';
    ctx.fillRect(i + 18, 0, 6, 128);
    ctx.fillRect(0, i + 18, 128, 6);
    ctx.fillStyle = 'rgba(218, 72, 62, 0.42)';
    ctx.fillRect(i + 26, 0, 2, 128);
    ctx.fillRect(0, i + 26, 128, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export function buildThemedHeadAccessories(opts: {
  headGroup: THREE.Group;
  headTopY: number;
  maxAnisotropy: number;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  addOutline?: (mesh: THREE.Mesh, sx?: number, sy?: number, sz?: number) => void;
}) {
  const { headGroup, headTopY, maxAnisotropy, trackGeo, trackMat, trackTex, addOutline } = opts;

  const outline = (m: THREE.Mesh, sx = 1.09, sy = sx, sz = sx) => {
    if (addOutline) addOutline(m, sx, sy, sz);
  };

  const makeHeartGeo = (scale = 1) => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.11 * scale);
    s.bezierCurveTo(0.15 * scale, -0.02 * scale, 0.18 * scale, 0.13 * scale, 0.075 * scale, 0.145 * scale);
    s.bezierCurveTo(0.02 * scale, 0.155 * scale, 0, 0.095 * scale, 0, 0.07 * scale);
    s.bezierCurveTo(0, 0.095 * scale, -0.02 * scale, 0.155 * scale, -0.075 * scale, 0.145 * scale);
    s.bezierCurveTo(-0.18 * scale, 0.13 * scale, -0.15 * scale, -0.02 * scale, 0, -0.11 * scale);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.045 * scale,
      bevelEnabled: true,
      bevelThickness: 0.015 * scale,
      bevelSize: 0.015 * scale,
      bevelSegments: 2,
    });
    geo.center();
    return trackGeo(geo);
  };

  // 1. Diadema de Estrellas (starHeadband)
  const starHeadband = new THREE.Group();
  starHeadband.position.set(0, headTopY - 0.1, 0.06);
  starHeadband.visible = false;
  const bandPinkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff82b8, roughness: 0.34, metalness: 0.15 })
  );
  const starYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe45e,
      emissive: 0xffca28,
      emissiveIntensity: 0.32,
      roughness: 0.24,
      metalness: 0.25,
    })
  );
  const starCyanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x72ebff,
      emissive: 0x2cc8ff,
      emissiveIntensity: 0.26,
      roughness: 0.24,
      metalness: 0.22,
    })
  );
  const starArch = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.56, 0.045, 8, 28, Math.PI)),
    bandPinkMat
  );
  outline(starArch, 1.07);
  starHeadband.add(starArch);

  const starConfigs: Array<[number, number, number, THREE.Material, number]> = [
    [-0.36, 0.64, 0.22, starCyanMat, 0.11],
    [0, 0.78, 0, starYellowMat, 0.14],
    [0.36, 0.64, -0.22, starCyanMat, 0.11],
  ];
  const stemGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 8));
  starConfigs.forEach(([sx, sy, rotZ, mat, size]) => {
    const stem = new THREE.Mesh(stemGeo, bandPinkMat);
    stem.position.set(sx * 0.76, sy - 0.14, 0);
    stem.rotation.z = rotZ;
    const star = new THREE.Mesh(trackGeo(createStarGeometry(size, size * 0.48, 0.04, 0.01)), mat);
    star.position.set(sx, sy, 0.02);
    star.rotation.z = rotZ * 0.6;
    outline(star, 1.12);
    starHeadband.add(stem, star);
  });
  headGroup.add(starHeadband);

  // 2. Diadema de Antenas (antennaHeadband)
  const antennaHeadband = new THREE.Group();
  antennaHeadband.position.set(0, headTopY - 0.1, 0.06);
  antennaHeadband.visible = false;
  const bandMintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5be7b8, roughness: 0.32, metalness: 0.15 })
  );
  const orbGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa6ff6b,
      emissive: 0x62f238,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.18,
    })
  );
  const antArch = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.56, 0.044, 8, 28, Math.PI)),
    bandMintMat
  );
  outline(antArch, 1.07);
  antennaHeadband.add(antArch);
  [-1, 1].forEach((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.24, 0.5, 0),
      new THREE.Vector3(side * 0.34, 0.74, 0.06),
      new THREE.Vector3(side * 0.46, 0.94, 0.1),
    ]);
    const stalk = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 12, 0.024, 8, false)), bandMintMat);
    outline(stalk, 1.12);
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 14, 12)), orbGlowMat);
    bulb.position.set(side * 0.46, 0.96, 0.1);
    outline(bulb, 1.1);
    const haloRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.13, 0.015, 6, 18)), starCyanMat);
    haloRing.position.set(side * 0.46, 0.96, 0.1);
    haloRing.rotation.x = Math.PI / 2.6;
    antennaHeadband.add(stalk, bulb, haloRing);
  });
  headGroup.add(antennaHeadband);

  // 3. Diadema de Corazones (heartHeadband)
  const heartHeadband = new THREE.Group();
  heartHeadband.position.set(0, headTopY - 0.1, 0.06);
  heartHeadband.visible = false;
  const bandHotPinkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff4785, roughness: 0.32, metalness: 0.14 })
  );
  const heartRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2b6a,
      emissive: 0xff1e56,
      emissiveIntensity: 0.24,
      roughness: 0.26,
      metalness: 0.12,
    })
  );
  const heartArch = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.56, 0.044, 8, 28, Math.PI)),
    bandHotPinkMat
  );
  outline(heartArch, 1.07);
  heartHeadband.add(heartArch);
  const sharedHeartGeo = makeHeartGeo(1.05);
  [-1, 1].forEach((side) => {
    const stem = new THREE.Mesh(stemGeo, bandHotPinkMat);
    stem.position.set(side * 0.26, 0.62, 0.02);
    stem.rotation.z = -side * 0.24;
    const heart = new THREE.Mesh(sharedHeartGeo, heartRedMat);
    heart.position.set(side * 0.34, 0.78, 0.03);
    heart.rotation.z = -side * 0.18;
    outline(heart, 1.12);
    heartHeadband.add(stem, heart);
  });
  const centerHeart = new THREE.Mesh(makeHeartGeo(0.72), starYellowMat);
  centerHeart.position.set(0, 0.61, 0.05);
  outline(centerHeart, 1.12);
  heartHeadband.add(centerHeart);
  headGroup.add(heartHeadband);

  // 4. Antenitas de Vinil (Chapulín Colorado) (chapulinAntennas)
  const chapulinAntennas = new THREE.Group();
  chapulinAntennas.position.set(0, headTopY - 0.08, 0.04);
  chapulinAntennas.visible = false;
  const vinylRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe61c24,
      emissive: 0x990b10,
      emissiveIntensity: 0.12,
      roughness: 0.2,
      metalness: 0.12,
    })
  );
  const vinylYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffdf24,
      emissive: 0xffb800,
      emissiveIntensity: 0.22,
      roughness: 0.18,
      metalness: 0.15,
    })
  );
  const chapBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.57, 0.048, 8, 28, Math.PI)),
    vinylRedMat
  );
  outline(chapBand, 1.07);
  chapulinAntennas.add(chapBand);
  [-1, 1].forEach((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.18, 0.53, 0.02),
      new THREE.Vector3(side * 0.3, 0.8, 0.14),
      new THREE.Vector3(side * 0.44, 0.96, 0.28),
      new THREE.Vector3(side * 0.5, 0.9, 0.36),
    ]);
    const ant = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 16, 0.032, 8, false)), vinylRedMat);
    outline(ant, 1.1);
    const tip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 14, 12)), vinylYellowMat);
    tip.position.set(side * 0.5, 0.89, 0.37);
    outline(tip, 1.09);
    chapulinAntennas.add(ant, tip);
  });
  headGroup.add(chapulinAntennas);

  // 5. Sombrerito del Chavo del Ocho (chavoHat)
  const chavoHat = new THREE.Group();
  chavoHat.position.set(0, headTopY + 0.02, -0.02);
  chavoHat.visible = false;
  const plaidTex = trackTex(createChavoPlaidTexture(maxAnisotropy));
  const plaidMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: plaidTex,
      roughness: 0.82,
      metalness: 0.02,
    })
  );
  const visorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x264d29,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const capDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.56, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    plaidMat
  );
  capDome.scale.set(1.04, 0.72, 1.02);
  capDome.position.y = -0.04;
  capDome.castShadow = true;
  outline(capDome, 1.06);

  const capButton = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 10, 8)), visorMat);
  capButton.position.set(0, 0.36, 0);

  const capVisor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.5, 0.54, 0.05, 18, 1, false, -Math.PI * 0.36, Math.PI * 0.72)),
    visorMat
  );
  capVisor.position.set(0, -0.03, 0.32);
  capVisor.rotation.x = 0.14;
  capVisor.castShadow = true;
  outline(capVisor, 1.06);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-0.18, 0);
  flapShape.lineTo(0.18, 0);
  flapShape.quadraticCurveTo(0.22, -0.26, 0.1, -0.44);
  flapShape.quadraticCurveTo(0, -0.5, -0.1, -0.44);
  flapShape.quadraticCurveTo(-0.22, -0.26, -0.18, 0);
  const flapGeo = trackGeo(
    new THREE.ExtrudeGeometry(flapShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  flapGeo.center();
  [-1, 1].forEach((side) => {
    const flap = new THREE.Mesh(flapGeo, plaidMat);
    flap.position.set(side * 0.58, -0.2, -0.04);
    flap.rotation.y = side * (Math.PI / 2);
    flap.rotation.x = side * 0.14;
    flap.castShadow = true;
    outline(flap, 1.08);
    chavoHat.add(flap);
  });
  chavoHat.add(capDome, capButton, capVisor);
  headGroup.add(chavoHat);

  // 6. Gorrito picudo rojo de Santa con pompón (santaHat)
  const santaHat = new THREE.Group();
  santaHat.position.set(0, headTopY - 0.04, 0);
  santaHat.visible = false;
  const santaRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd91c2b,
      emissive: 0x5c0610,
      emissiveIntensity: 0.16,
      roughness: 0.62,
    })
  );
  const santaFurMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffaf5,
      emissive: 0x2b2420,
      emissiveIntensity: 0.06,
      roughness: 0.88,
    })
  );
  const santaBrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.56, 0.125, 12, 24)),
    santaFurMat
  );
  santaBrim.rotation.x = Math.PI / 2;
  santaBrim.scale.set(1.06, 0.96, 1.0);
  outline(santaBrim, 1.05);
  const santaConeBase = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.52, 0.86, 18)),
    santaRedMat
  );
  santaConeBase.position.set(-0.04, 0.44, -0.05);
  santaConeBase.rotation.set(-0.22, 0, -0.14);
  santaConeBase.castShadow = true;
  outline(santaConeBase, 1.06);
  const santaConeTip = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.24, 0.56, 14)),
    santaRedMat
  );
  santaConeTip.position.set(0.18, 0.72, -0.26);
  santaConeTip.rotation.set(-0.92, 0, -0.78);
  santaConeTip.castShadow = true;
  outline(santaConeTip, 1.06);
  const santaPom = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.19, 14, 12)),
    santaFurMat
  );
  santaPom.position.set(0.39, 0.56, -0.44);
  santaPom.castShadow = true;
  outline(santaPom, 1.06);
  santaHat.add(santaBrim, santaConeBase, santaConeTip, santaPom);
  headGroup.add(santaHat);

  // 7. Barba gigante de Santa (santaBeard)
  const santaBeard = new THREE.Group();
  santaBeard.position.set(0, headTopY - 0.88, 0.42);
  santaBeard.visible = false;
  const beardMain = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.52, 16, 12)),
    santaFurMat
  );
  beardMain.scale.set(1.18, 1.08, 0.72);
  beardMain.position.set(0, -0.14, 0.04);
  outline(beardMain, 1.04);
  santaBeard.add(beardMain);
  const beardPuffs: Array<[number, number, number, number]> = [
    [-0.36, -0.06, 0.08, 0.28],
    [0.36, -0.06, 0.08, 0.28],
    [-0.24, -0.42, 0.06, 0.30],
    [0.24, -0.42, 0.06, 0.30],
    [0, -0.66, 0.05, 0.34],
    [0, -0.92, 0.02, 0.24],
    // Giant handlebar mustache
    [-0.22, 0.16, 0.26, 0.19],
    [0.22, 0.16, 0.26, 0.19],
  ];
  beardPuffs.forEach(([px, py, pz, r]) => {
    const puff = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(r, 12, 10)),
      santaFurMat
    );
    puff.position.set(px, py, pz);
    puff.castShadow = true;
    santaBeard.add(puff);
  });
  headGroup.add(santaBeard);

  // 8. Skin de El Grinch muy ajustada (head fur crest & mischievous brows; body tint handled by rig)
  const grinchSkin = new THREE.Group();
  grinchSkin.position.set(0, headTopY - 0.06, 0);
  grinchSkin.visible = false;
  const grinchFurMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x62b824,
      emissive: 0x193805,
      emissiveIntensity: 0.16,
      roughness: 0.72,
    })
  );
  const grinchBrowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d4d06,
      roughness: 0.55,
    })
  );
  [-0.14, 0, 0.14].forEach((tx, idx) => {
    const tuft = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.11, idx === 1 ? 0.42 : 0.30, 8)),
      grinchFurMat
    );
    tuft.position.set(tx, 0.14 + (idx === 1 ? 0.08 : 0), -0.02);
    tuft.rotation.set(-0.2, 0, tx * 1.4);
    outline(tuft, 1.07);
    grinchSkin.add(tuft);
  });
  [-1, 1].forEach((side) => {
    const cheekTuft = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.10, 0.28, 7)),
      grinchFurMat
    );
    cheekTuft.position.set(side * 0.58, -0.58, 0.16);
    cheekTuft.rotation.z = side * -1.18;
    grinchSkin.add(cheekTuft);
    const brow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.075, 0.08)),
      grinchBrowMat
    );
    brow.position.set(side * 0.21, -0.34, 0.54);
    brow.rotation.z = side * 0.34;
    grinchSkin.add(brow);
  });
  headGroup.add(grinchSkin);

  // 9. Audífonos con orejeras grandes de arcoíris (rainbowHeadphones)
  const rainbowHeadphones = new THREE.Group();
  rainbowHeadphones.position.set(0, headTopY - 0.54, 0);
  rainbowHeadphones.visible = false;
  const hpBandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2230,
      metalness: 0.45,
      roughness: 0.28,
    })
  );
  const hpArch = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.66, 0.075, 10, 26, Math.PI)),
    hpBandMat
  );
  hpArch.position.y = 0.06;
  hpArch.castShadow = true;
  outline(hpArch, 1.06);
  rainbowHeadphones.add(hpArch);
  const rbColors = [0xff2e55, 0xff8c1a, 0xffe600, 0x26d958, 0x1f9bff, 0xa83dff];
  const rbMats = rbColors.map((hex) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.24,
        roughness: 0.28,
        metalness: 0.15,
      })
    )
  );
  [-1, 1].forEach((side) => {
    const cupGroup = new THREE.Group();
    cupGroup.position.set(side * 0.67, 0.02, 0.02);
    cupGroup.rotation.y = side * (Math.PI / 2);
    const cushion = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.16, 20)),
      hpBandMat
    );
    cushion.rotation.x = Math.PI / 2;
    cushion.castShadow = true;
    outline(cushion, 1.06);
    cupGroup.add(cushion);
    rbMats.forEach((rm, ri) => {
      const rOuter = 0.30 - ri * 0.042;
      const ring = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(rOuter, rOuter, 0.06 + ri * 0.018, 20)),
        rm
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.z = 0.08 + ri * 0.012;
      cupGroup.add(ring);
    });
    rainbowHeadphones.add(cupGroup);
  });
  headGroup.add(rainbowHeadphones);

  return {
    starHeadband,
    antennaHeadband,
    heartHeadband,
    chapulinAntennas,
    chavoHat,
    santaHat,
    santaBeard,
    grinchSkin,
    rainbowHeadphones,
  };
}

export function buildNubelleModel(maxAnisotropy = 4): NubelleRig {
  const textures: NubelleTextureSet = createNubelleTextures(maxAnisotropy);
  const extraTextures: THREE.Texture[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackExtraTex = <T extends THREE.Texture>(t: T): T => {
    extraTextures.push(t);
    return t;
  };

  // Crisp black outline & edge materials for Roblox-cartoon definition
  const blackEdgeMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0x0d0a12 })
  );
  const blackOutlineMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x0d0a12, side: THREE.BackSide })
  );
  const addBlackOutline = (
    mesh: THREE.Mesh,
    sx = 1.07,
    sy = sx,
    sz = sx,
    addEdges = false,
    edgeThreshold = 26
  ) => {
    const hull = new THREE.Mesh(mesh.geometry, blackOutlineMat);
    hull.scale.set(sx, sy, sz);
    mesh.add(hull);
    if (addEdges) {
      const edgeGeo = trackGeo(new THREE.EdgesGeometry(mesh.geometry, edgeThreshold));
      const lines = new THREE.LineSegments(edgeGeo, blackEdgeMat);
      lines.scale.setScalar(1.003);
      mesh.add(lines);
    }
  };

  // Materials (varied roughness >= 0.25 between plastic accessories, soft fabric, skin, and matte hair)
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3f6,
      roughness: 0.48,
      metalness: 0.02,
    })
  );
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.face,
      roughness: 0.36,
      metalness: 0.02,
    })
  );
  const dressMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.dress,
      roughness: 0.72,
      metalness: 0.0,
    })
  );
  const lavenderShortMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdcc4ff,
      roughness: 0.75,
      metalness: 0.0,
    })
  );
  const whiteTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.02,
    })
  );
  const bowPinkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffc8d8,
      roughness: 0.42,
      metalness: 0.05,
    })
  );
  const blueSockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb3dbff,
      roughness: 0.68,
      metalness: 0.02,
    })
  );
  const pinkSockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffb5d8,
      roughness: 0.68,
      metalness: 0.02,
    })
  );
  const sleevePinkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd1e3,
      roughness: 0.74,
      metalness: 0.0,
    })
  );
  const wingBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb4dcff,
      roughness: 0.58,
      metalness: 0.04,
    })
  );
  const floatingHandMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffc7dc,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.5,
      clearcoatRoughness: 0.2,
    })
  );
  const rainbowBandMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.rainbowBand,
      roughness: 0.32,
      metalness: 0.06,
    })
  );
  const starEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8b5,
      emissive: 0xffe97d,
      emissiveIntensity: 0.22,
      roughness: 0.26,
      metalness: 0.08,
    })
  );
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xeaf4ff,
      emissiveIntensity: 0.08,
      roughness: 0.82,
      metalness: 0.0,
    })
  );
  const ribbonPinkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffadd2,
      roughness: 0.45,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const ribbonYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3b2,
      roughness: 0.45,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const ribbonBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb8e0ff,
      roughness: 0.45,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const tailMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tail,
      roughness: 0.78,
      metalness: 0.0,
    })
  );
  const miniRainbowMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.miniRainbow,
      roughness: 0.3,
      metalness: 0.05,
    })
  );
  const earBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xaad8ff,
      roughness: 0.55,
      metalness: 0.03,
    })
  );
  const innerEarPinkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffcbd9,
      roughness: 0.55,
      metalness: 0.02,
    })
  );

  const root = new THREE.Group();
  root.name = 'Nubelle';

  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0, 0);
  root.add(bodyGroup);

  // =========================================================================
  // 1. LEGS & MISMATCHED SCALLOPED SOCKS (Bottom sits flush at y = 0)
  // =========================================================================
  const buildRobloxLeg = (sockMat: THREE.Material, xPos: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xPos, 0.74, 0);

    // Upper thigh (Roblox blocky beveled segment)
    const thighGeo = trackGeo(createBeveledBlock(0.32, 0.24, 0.34, 0.06, 0.025));
    const thigh = new THREE.Mesh(thighGeo, skinMat);
    thigh.position.set(0, -0.1, 0);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    addBlackOutline(thigh, 1.09, 1.09, 1.09, true, 28);
    legGroup.add(thigh);

    // Lower sock/boot (Roblox blocky beveled leg)
    const sockGeo = trackGeo(createBeveledBlock(0.35, 0.52, 0.38, 0.08, 0.03));
    const sock = new THREE.Mesh(sockGeo, sockMat);
    sock.position.set(0, -0.46, 0.01);
    sock.castShadow = true;
    sock.receiveShadow = true;
    addBlackOutline(sock, 1.09, 1.06, 1.09, true, 26);
    legGroup.add(sock);

    // Cute rounded shoe toe tip
    const toeGeo = trackGeo(new THREE.SphereGeometry(0.17, 16, 12));
    const toe = new THREE.Mesh(toeGeo, sockMat);
    toe.scale.set(1.0, 0.65, 1.15);
    toe.position.set(0, -0.64, 0.09);
    toe.castShadow = true;
    addBlackOutline(toe, 1.1, 1.12, 1.08);
    legGroup.add(toe);

    // White scalloped/frilly cuff around the top of the sock
    const cuffBase = new THREE.Mesh(
      trackGeo(createBeveledBlock(0.37, 0.07, 0.4, 0.04, 0.015)),
      whiteTrimMat
    );
    cuffBase.position.set(0, -0.2, 0.01);
    cuffBase.castShadow = true;
    addBlackOutline(cuffBase, 1.08, 1.22, 1.08, true, 24);
    legGroup.add(cuffBase);

    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const frill = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.055, 10, 10)),
        whiteTrimMat
      );
      frill.position.set(Math.cos(angle) * 0.15, -0.18, Math.sin(angle) * 0.16 + 0.01);
      addBlackOutline(frill, 1.16);
      legGroup.add(frill);
    }

    return legGroup;
  };

  // Viewer's left (-X) = baby blue sock; Viewer's right (+X) = pink sock
  const leftLegGroup = buildRobloxLeg(blueSockMat, -0.2);
  const rightLegGroup = buildRobloxLeg(pinkSockMat, 0.2);
  bodyGroup.add(leftLegGroup, rightLegGroup);

  // =========================================================================
  // 2. ROBLOX TORSO (Pastel Rainbow Tunic + Lavender Shorts + White Collar + Bow)
  // =========================================================================
  const pelvisMesh = new THREE.Mesh(
    trackGeo(createBeveledBlock(0.78, 0.22, 0.46, 0.07, 0.025)),
    lavenderShortMat
  );
  pelvisMesh.position.set(0, 0.74, 0);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  addBlackOutline(pelvisMesh, 1.05, 1.1, 1.08, true, 24);
  bodyGroup.add(pelvisMesh);

  // Tapered Roblox dress/tunic torso
  const torsoGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.46, 0.72, 24));
  const torso = new THREE.Mesh(torsoGeo, dressMat);
  torso.scale.set(1.08, 1, 0.72);
  torso.position.set(0, 1.12, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  addBlackOutline(torso, 1.06, 1.03, 1.08, true, 30);
  bodyGroup.add(torso);

  // Subtle boxy Roblox shoulder plate blend under the collar
  const chestBlock = new THREE.Mesh(
    trackGeo(createBeveledBlock(0.72, 0.34, 0.44, 0.08, 0.03)),
    dressMat
  );
  chestBlock.position.set(0, 1.3, 0);
  chestBlock.castShadow = true;
  addBlackOutline(chestBlock, 1.05, 1.08, 1.08, true, 26);
  bodyGroup.add(chestBlock);

  // White pointed/zigzag ruffled collar around neck
  const collarGroup = new THREE.Group();
  collarGroup.position.set(0, 1.46, 0.02);
  const collarPetals = 8;
  const petalGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.17, 4));
  for (let i = 0; i < collarPetals; i++) {
    const angle = (i / collarPetals) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, whiteTrimMat);
    petal.position.set(Math.sin(angle) * 0.24, -0.02, Math.cos(angle) * 0.19);
    petal.rotation.z = -Math.sin(angle) * 0.85;
    petal.rotation.x = Math.cos(angle) * 0.95;
    petal.castShadow = true;
    addBlackOutline(petal, 1.14, 1.12, 1.14, true, 20);
    collarGroup.add(petal);
  }
  const neckCollarRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.22, 0.055, 10, 24)),
    whiteTrimMat
  );
  neckCollarRing.rotation.x = Math.PI / 2;
  addBlackOutline(neckCollarRing, 1.08, 1.08, 1.18);
  collarGroup.add(neckCollarRing);
  bodyGroup.add(collarGroup);

  // Pastel Peach-Pink Bow at center chest
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 1.35, 0.27);
  const bowLoopGeo = trackGeo(new THREE.TorusGeometry(0.085, 0.038, 12, 20));
  const leftBowLoop = new THREE.Mesh(bowLoopGeo, bowPinkMat);
  leftBowLoop.position.set(-0.085, 0.01, 0);
  leftBowLoop.rotation.y = 0.25;
  leftBowLoop.scale.set(1.15, 0.9, 0.7);
  addBlackOutline(leftBowLoop, 1.12, 1.14, 1.18);
  const rightBowLoop = new THREE.Mesh(bowLoopGeo, bowPinkMat);
  rightBowLoop.position.set(0.085, 0.01, 0);
  rightBowLoop.rotation.y = -0.25;
  rightBowLoop.scale.set(1.15, 0.9, 0.7);
  addBlackOutline(rightBowLoop, 1.12, 1.14, 1.18);
  const bowKnot = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.048, 14, 14)),
    bowPinkMat
  );
  addBlackOutline(bowKnot, 1.16);
  const tailRibbonGeo = trackGeo(createBeveledBlock(0.055, 0.18, 0.025, 0.015, 0.006));
  const bowTailL = new THREE.Mesh(tailRibbonGeo, bowPinkMat);
  bowTailL.position.set(-0.05, -0.1, -0.01);
  bowTailL.rotation.z = -0.3;
  addBlackOutline(bowTailL, 1.18, 1.1, 1.35, true, 24);
  const bowTailR = new THREE.Mesh(tailRibbonGeo, bowPinkMat);
  bowTailR.position.set(0.05, -0.1, -0.01);
  bowTailR.rotation.z = 0.3;
  addBlackOutline(bowTailR, 1.18, 1.1, 1.35, true, 24);
  bowGroup.add(leftBowLoop, rightBowLoop, bowKnot, bowTailL, bowTailR);
  bodyGroup.add(bowGroup);

  // =========================================================================
  // 3. ASYMMETRIC ARMS + FLOATING HAND ORB WITH CLOUD-RAINBOW CHARM
  // =========================================================================
  // Viewer's left (-X): Short sky-blue wing/sleeve
  const leftArmGroup = new THREE.Group();
  leftArmGroup.position.set(-0.42, 1.36, 0);
  const wingMesh = new THREE.Mesh(
    trackGeo(createBeveledBlock(0.26, 0.16, 0.22, 0.06, 0.02)),
    wingBlueMat
  );
  wingMesh.position.set(-0.1, -0.04, 0);
  wingMesh.rotation.z = 0.45;
  wingMesh.castShadow = true;
  addBlackOutline(wingMesh, 1.1, 1.15, 1.12, true, 24);
  leftArmGroup.add(wingMesh);

  const wingTip = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.09, 0.22, 8)),
    wingBlueMat
  );
  wingTip.position.set(-0.22, -0.09, 0);
  wingTip.rotation.z = Math.PI / 2 + 0.35;
  addBlackOutline(wingTip, 1.15, 1.1, 1.15);
  leftArmGroup.add(wingTip);
  bodyGroup.add(leftArmGroup);

  // Floating Detached Pink Hand Orb + Mini Cloud-Rainbow Charm
  const floatingHandGroup = new THREE.Group();
  floatingHandGroup.position.set(-0.76, 0.86, 0.22);

  const handOrb = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.15, 22, 18)),
    floatingHandMat
  );
  handOrb.castShadow = true;
  addBlackOutline(handOrb, 1.1);
  floatingHandGroup.add(handOrb);

  // Mini rainbow arc around floating hand
  const miniArc = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.15, 0.042, 12, 24, Math.PI)),
    miniRainbowMat
  );
  miniArc.position.set(0.05, 0.08, 0.12);
  miniArc.rotation.z = Math.PI + 0.35;
  miniArc.rotation.y = 0.25;
  addBlackOutline(miniArc, 1.1, 1.1, 1.25);
  floatingHandGroup.add(miniArc);

  // Two mini fluffy white clouds at the ends of the mini rainbow
  const miniCloudA = createCloudCluster(cloudMat, 0.32, trackGeo, blackOutlineMat);
  miniCloudA.position.set(-0.08, 0.13, 0.15);
  const miniCloudB = createCloudCluster(cloudMat, 0.32, trackGeo, blackOutlineMat);
  miniCloudB.position.set(0.18, 0.04, 0.15);
  floatingHandGroup.add(miniCloudA, miniCloudB);
  bodyGroup.add(floatingHandGroup);

  // Viewer's right (+X): Long oversized flared pastel pink sleeve
  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(0.38, 1.38, 0);
  rightArmGroup.rotation.z = 0.28;

  const sleeveGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.24, 0.86, 16));
  const sleeveMesh = new THREE.Mesh(sleeveGeo, sleevePinkMat);
  sleeveMesh.scale.set(1, 1, 0.72);
  sleeveMesh.position.set(0.09, -0.4, 0);
  sleeveMesh.castShadow = true;
  sleeveMesh.receiveShadow = true;
  addBlackOutline(sleeveMesh, 1.09, 1.03, 1.12, true, 24);
  rightArmGroup.add(sleeveMesh);

  // Cuff rim + peek of cute Roblox hand inside sleeve
  const cuffHand = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.1, 14, 14)),
    skinMat
  );
  cuffHand.position.set(0.09, -0.78, 0.02);
  addBlackOutline(cuffHand, 1.12);
  rightArmGroup.add(cuffHand);
  bodyGroup.add(rightArmGroup);

  // =========================================================================
  // 4. BIG FLUFFY STARRY BANDAGED TAIL (Curving behind & out to viewer's right)
  // =========================================================================
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0.12, 0.82, -0.22);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.38, 0.06, -0.22),
    new THREE.Vector3(0.68, 0.34, -0.18),
    new THREE.Vector3(0.78, 0.84, -0.08),
    new THREE.Vector3(0.72, 1.32, -0.02),
  ]);
  const tailTubeGeo = trackGeo(new THREE.TubeGeometry(tailCurve, 32, 0.23, 18, false));
  const tailMesh = new THREE.Mesh(tailTubeGeo, tailMat);
  tailMesh.castShadow = true;
  tailMesh.receiveShadow = true;
  addBlackOutline(tailMesh, 1.07, 1.04, 1.07);
  tailGroup.add(tailMesh);

  // Rounded fluffy tail tip cap
  const tailTip = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.23, 18, 16)),
    tailMat
  );
  tailTip.position.set(0.72, 1.32, -0.02);
  tailTip.castShadow = true;
  addBlackOutline(tailTip, 1.08);
  tailGroup.add(tailTip);

  // Outer fur spike tufts along the tail curve
  const furSpikeGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.22, 8));
  const spike1 = new THREE.Mesh(furSpikeGeo, tailMat);
  spike1.position.set(0.86, 0.56, -0.12);
  spike1.rotation.z = -1.25;
  addBlackOutline(spike1, 1.14);
  const spike2 = new THREE.Mesh(furSpikeGeo, tailMat);
  spike2.position.set(0.88, 0.78, -0.08);
  spike2.rotation.z = -1.35;
  addBlackOutline(spike2, 1.14);
  tailGroup.add(spike1, spike2);

  // White bandage wrap criss-crossing around the middle of the tail
  const bandage1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.245, 0.245, 0.16, 18)),
    whiteTrimMat
  );
  bandage1.position.set(0.74, 0.92, -0.06);
  bandage1.rotation.z = 0.28;
  bandage1.castShadow = true;
  addBlackOutline(bandage1, 1.06, 1.14, 1.06, true, 24);

  const bandage2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.245, 0.245, 0.14, 18)),
    whiteTrimMat
  );
  bandage2.position.set(0.74, 0.84, -0.06);
  bandage2.rotation.z = -0.32;
  bandage2.castShadow = true;
  addBlackOutline(bandage2, 1.06, 1.14, 1.06, true, 24);
  tailGroup.add(bandage1, bandage2);

  bodyGroup.add(tailGroup);

  // =========================================================================
  // 5. ROBLOX CHIBI HEAD + CURLY CHEEKS + FACE + RAINBOW BANGS + EARS + HALO
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.98, 0);
  bodyGroup.add(headGroup);

  // Wide Roblox blocky-chibi head
  const headGeo = trackGeo(createBeveledBlock(1.36, 1.02, 1.02, 0.24, 0.05));
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  addBlackOutline(headMesh, 1.045, 1.055, 1.05, true, 30);
  headGroup.add(headMesh);

  // Front facial feature plane curved/offset seamlessly onto the head front
  const facePlaneGeo = trackGeo(new THREE.PlaneGeometry(1.18, 0.94));
  const facePlane = new THREE.Mesh(facePlaneGeo, faceMat);
  facePlane.position.set(0, -0.02, 0.515);
  faceMat.polygonOffset = true;
  faceMat.polygonOffsetFactor = -1;
  faceMat.polygonOffsetUnits = -1;
  headGroup.add(facePlane);

  // Curly fluffy cloud cheek tufts & side cat-ears on both cheeks
  const buildSideCheek = (dir: number) => {
    const cheekG = new THREE.Group();
    cheekG.position.set(dir * 0.68, -0.18, 0.08);

    const puff1 = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.18, 16, 14)),
      skinMat
    );
    puff1.position.set(0, 0.04, 0);
    addBlackOutline(puff1, 1.1);
    const puff2 = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.15, 16, 14)),
      skinMat
    );
    puff2.position.set(-dir * 0.08, -0.14, 0.04);
    addBlackOutline(puff2, 1.1);
    const sideEar = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.14, 0.24, 10)),
      skinMat
    );
    sideEar.position.set(dir * 0.06, 0.26, -0.02);
    sideEar.rotation.z = -dir * 0.55;
    addBlackOutline(sideEar, 1.12);
    const sideInnerEar = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.08, 0.16, 10)),
      innerEarPinkMat
    );
    sideInnerEar.position.set(dir * 0.05, 0.25, 0.04);
    sideInnerEar.rotation.z = -dir * 0.55;

    cheekG.add(puff1, puff2, sideEar, sideInnerEar);
    return cheekG;
  };
  headGroup.add(buildSideCheek(-1), buildSideCheek(1));

  // Back & side hair cap (soft pastel sky blue)
  const backHairCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.68, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.72)),
    wingBlueMat
  );
  backHairCap.scale.set(1.06, 0.92, 0.9);
  backHairCap.position.set(0, 0.08, -0.14);
  backHairCap.castShadow = true;
  addBlackOutline(backHairCap, 1.055);
  headGroup.add(backHairCap);

  // Pastel Rainbow Bangs (5 vertical sculpted locks across the forehead)
  const bangSpecs = [
    { x: -0.34, y: 0.36, z: 0.44, h: 0.44, w: 0.19, color: 0xffd1da, rotZ: 0.14 },
    { x: -0.17, y: 0.28, z: 0.5, h: 0.54, w: 0.19, color: 0xfff3b2, rotZ: 0.06 },
    { x: 0.0, y: 0.26, z: 0.52, h: 0.56, w: 0.19, color: 0xcdf7d5, rotZ: 0.02 },
    { x: 0.17, y: 0.29, z: 0.5, h: 0.5, w: 0.19, color: 0xbce4ff, rotZ: -0.06 },
    { x: 0.33, y: 0.36, z: 0.44, h: 0.42, w: 0.18, color: 0xf4ccff, rotZ: -0.15 },
  ];
  bangSpecs.forEach((b) => {
    const bangMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: b.color,
        roughness: 0.62,
        metalness: 0.02,
      })
    );
    const lock = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(b.w * 0.55, b.h, 8)),
      bangMat
    );
    lock.scale.set(1.15, 1, 0.55);
    lock.rotation.z = Math.PI + b.rotZ;
    lock.position.set(b.x, b.y, b.z);
    lock.castShadow = true;
    addBlackOutline(lock, 1.12, 1.06, 1.18);
    headGroup.add(lock);

    // Rounded hair crown puff at top of each bang
    const crownPuff = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(b.w * 0.56, 14, 12)),
      bangMat
    );
    crownPuff.position.set(b.x, b.y + b.h * 0.38, b.z - 0.08);
    addBlackOutline(crownPuff, 1.12);
    headGroup.add(crownPuff);
  });

  // Curled pastel blue + yellow side hair locks framing cheeks
  const buildSideHairLock = (dir: number) => {
    const lockGroup = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dir * 0.56, 0.32, 0.12),
      new THREE.Vector3(dir * 0.72, -0.04, 0.16),
      new THREE.Vector3(dir * 0.74, -0.34, 0.12),
      new THREE.Vector3(dir * 0.62, -0.46, 0.16),
    ]);
    const hairTube = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 18, 0.08, 10, false)),
      wingBlueMat
    );
    hairTube.castShadow = true;
    addBlackOutline(hairTube, 1.12, 1.06, 1.12);
    const tipBall = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.08, 0.2, 8)),
      ribbonYellowMat
    );
    tipBall.position.set(dir * 0.58, -0.49, 0.17);
    tipBall.rotation.z = dir * 1.1;
    addBlackOutline(tipBall, 1.15);
    lockGroup.add(hairTube, tipBall);
    return lockGroup;
  };
  headGroup.add(buildSideHairLock(-1), buildSideHairLock(1));

  // Two Big Pastel Sky-Blue Pointed Ears on top of head
  const buildTopEar = (dir: number) => {
    const earG = new THREE.Group();
    earG.position.set(dir * 0.4, 0.62, 0.04);
    earG.rotation.z = -dir * 0.24;

    const outerEar = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.24, 0.46, 4)),
      earBlueMat
    );
    outerEar.scale.set(1.15, 1, 0.55);
    outerEar.rotation.y = Math.PI / 4;
    outerEar.castShadow = true;
    addBlackOutline(outerEar, 1.08, 1.08, 1.14, true, 18);

    const innerEar = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.13, 0.28, 4)),
      skinMat
    );
    innerEar.scale.set(1.15, 1, 0.45);
    innerEar.rotation.y = Math.PI / 4;
    innerEar.position.set(0, -0.03, 0.07);
    addBlackOutline(innerEar, 1.08, 1.08, 1.12, true, 18);

    earG.add(outerEar, innerEar);
    return earG;
  };
  headGroup.add(buildTopEar(-1), buildTopEar(1));

  // =========================================================================
  // 6. RAINBOW HALO HEADBAND + BIG YELLOW STAR (LEFT) + CURLY CLOUD (RIGHT)
  // =========================================================================
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 0.52, 0.04);
  haloGroup.rotation.x = 0.08;
  headGroup.add(haloGroup);

  // Rainbow band encircling crown
  const haloGeo = trackGeo(new THREE.CylinderGeometry(0.86, 0.86, 0.15, 42, 1, true));
  const haloRing = new THREE.Mesh(haloGeo, rainbowBandMat);
  haloRing.scale.set(1.06, 1, 0.86);
  haloRing.castShadow = true;
  const haloEdgeGeo = trackGeo(new THREE.EdgesGeometry(haloGeo, 15));
  const haloEdges = new THREE.LineSegments(haloEdgeGeo, blackEdgeMat);
  haloRing.add(haloEdges);
  // Add inner thickness using torus with crisp black outline
  const haloRimTop = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.86, 0.035, 10, 40)),
    rainbowBandMat
  );
  haloRimTop.rotation.x = Math.PI / 2;
  haloRimTop.scale.set(1.06, 0.86, 1);
  addBlackOutline(haloRimTop, 1.04, 1.04, 1.16);
  haloGroup.add(haloRing, haloRimTop);

  // Big Pastel Yellow 5-Point Star on Viewer's Left (-X) + Flowing Pink Ribbon
  const starAccessory = new THREE.Group();
  starAccessory.position.set(-0.78, 0.05, 0.28);
  const bigStarGeo = trackGeo(createStarGeometry(0.42, 0.2, 0.13, 0.035));
  const bigStar = new THREE.Mesh(bigStarGeo, starEmissiveMat);
  bigStar.rotation.z = 0.22;
  bigStar.rotation.y = 0.22;
  bigStar.castShadow = true;
  addBlackOutline(bigStar, 1.08, 1.08, 1.18, true, 20);
  starAccessory.add(bigStar);

  // Flowing pink ribbon trailing down from star
  const pinkRibbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, -0.1, -0.04),
    new THREE.Vector3(-0.22, -0.35, -0.02),
    new THREE.Vector3(-0.25, -0.62, 0.05),
    new THREE.Vector3(-0.18, -0.78, 0.08),
  ]);
  const pinkRibbonMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(pinkRibbonCurve, 18, 0.055, 8, false)),
    ribbonPinkMat
  );
  pinkRibbonMesh.scale.set(1.4, 1, 0.45);
  pinkRibbonMesh.castShadow = true;
  addBlackOutline(pinkRibbonMesh, 1.1, 1.06, 1.28);
  starAccessory.add(pinkRibbonMesh);
  haloGroup.add(starAccessory);

  // Fluffy White Curly Cloud on Viewer's Right (+X) + Yellow & Blue Ribbons
  const cloudAccessory = new THREE.Group();
  cloudAccessory.position.set(0.76, 0.14, 0.24);
  const bigCloud = createCloudCluster(cloudMat, 1.35, trackGeo, blackOutlineMat);
  cloudAccessory.add(bigCloud);

  // Cute front swirl accent on the cloud
  const cloudSwirl = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.08, 0.022, 8, 18, Math.PI * 1.45)),
    earBlueMat
  );
  cloudSwirl.position.set(0.02, -0.04, 0.24);
  addBlackOutline(cloudSwirl, 1.12);
  cloudAccessory.add(cloudSwirl);

  // Twin ribbons (pastel yellow + sky blue) trailing down from cloud
  const yellowRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, -0.14, 0),
    new THREE.Vector3(0.08, -0.36, 0.04),
    new THREE.Vector3(0.06, -0.56, 0.06),
  ]);
  const yellowRib = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(yellowRibCurve, 14, 0.045, 8, false)),
    ribbonYellowMat
  );
  yellowRib.scale.set(1.3, 1, 0.45);
  addBlackOutline(yellowRib, 1.1, 1.06, 1.28);

  const blueRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.14, -0.12, -0.02),
    new THREE.Vector3(0.26, -0.36, -0.02),
    new THREE.Vector3(0.28, -0.58, 0.02),
  ]);
  const blueRib = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(blueRibCurve, 14, 0.05, 8, false)),
    ribbonBlueMat
  );
  blueRib.scale.set(1.3, 1, 0.45);
  addBlackOutline(blueRib, 1.1, 1.06, 1.28);
  cloudAccessory.add(yellowRib, blueRib);
  haloGroup.add(cloudAccessory);

  // =========================================================================
  // 7. EQUIPABLE SHOP ACCESSORIES (Hidden by default until bought & equipped)
  // =========================================================================
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffc83d,
      emissiveIntensity: 0.14,
      roughness: 0.25,
      metalness: 0.35,
    })
  );
  const lensPinkMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xff7eb6,
      transparent: true,
      opacity: 0.65,
      roughness: 0.1,
      metalness: 0.05,
    })
  );

  // 7a. Rainbow Star Wand (attached to floating hand)
  const starWand = new THREE.Group();
  starWand.position.set(-0.02, 0.04, 0.14);
  starWand.rotation.set(0.45, 0, -0.35);
  starWand.visible = false;
  const wandStick = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.028, 0.72, 10)),
    ribbonPinkMat
  );
  wandStick.position.y = 0.3;
  addBlackOutline(wandStick, 1.15, 1.03, 1.15);
  const wandStar = new THREE.Mesh(
    trackGeo(createStarGeometry(0.19, 0.09, 0.06, 0.015)),
    goldTrimMat
  );
  wandStar.position.y = 0.68;
  addBlackOutline(wandStar, 1.1, 1.1, 1.2);
  const wandGem = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.065, 0)),
    rainbowBandMat
  );
  wandGem.position.set(0, 0.68, 0.04);
  starWand.add(wandStick, wandStar, wandGem);
  floatingHandGroup.add(starWand);

  // 7b. Pastel Heart Sunglasses (attached to front of head)
  const heartGlasses = new THREE.Group();
  heartGlasses.position.set(0, 0.0, 0.545);
  heartGlasses.visible = false;
  const buildHeartShape = (s: number) => {
    const hs = new THREE.Shape();
    hs.moveTo(0, -0.14 * s);
    hs.bezierCurveTo(0.18 * s, -0.02 * s, 0.22 * s, 0.16 * s, 0.09 * s, 0.18 * s);
    hs.bezierCurveTo(0.02 * s, 0.19 * s, 0, 0.12 * s, 0, 0.09 * s);
    hs.bezierCurveTo(0, 0.12 * s, -0.02 * s, 0.19 * s, -0.09 * s, 0.18 * s);
    hs.bezierCurveTo(-0.22 * s, 0.16 * s, -0.18 * s, -0.02 * s, 0, -0.14 * s);
    return hs;
  };
  const heartLensGeo = trackGeo(
    new THREE.ExtrudeGeometry(buildHeartShape(1.15), {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    })
  );
  heartLensGeo.center();
  [-0.25, 0.25].forEach((gx) => {
    const lens = new THREE.Mesh(heartLensGeo, lensPinkMat);
    lens.position.set(gx, 0, 0);
    addBlackOutline(lens, 1.14, 1.14, 1.1);
    heartGlasses.add(lens);
  });
  const glassesBridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.035, 0.035)),
    goldTrimMat
  );
  glassesBridge.position.set(0, 0.05, 0.01);
  addBlackOutline(glassesBridge, 1.12);
  heartGlasses.add(glassesBridge);
  headGroup.add(heartGlasses);

  // 7c. Cloud Backpack (attached to lower back of body)
  const cloudBackpack = new THREE.Group();
  cloudBackpack.position.set(0, 1.12, -0.34);
  cloudBackpack.visible = false;
  const packBody = createCloudCluster(cloudMat, 0.92, trackGeo, blackOutlineMat);
  packBody.scale.set(1.15, 1.05, 0.72);
  const packRainbow = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.18, 0.04, 8, 18, Math.PI)),
    rainbowBandMat
  );
  packRainbow.position.set(0, 0.02, -0.16);
  addBlackOutline(packRainbow, 1.1);
  cloudBackpack.add(packBody, packRainbow);
  bodyGroup.add(cloudBackpack);

  // 7d. Rainbow Angel Wings (attached to upper back of body)
  const rainbowWings = new THREE.Group();
  rainbowWings.position.set(0, 1.32, -0.26);
  rainbowWings.visible = false;
  const wingPalette = [0xffa6c9, 0xffe488, 0xa8f0c6, 0x9ad8ff];
  [-1, 1].forEach((side) => {
    const wingSide = new THREE.Group();
    wingSide.position.set(side * 0.22, 0, 0);
    wingSide.rotation.y = side * -0.32;
    wingPalette.forEach((col, wi) => {
      const featherMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.08,
          roughness: 0.38,
        })
      );
      const feather = new THREE.Mesh(
        trackGeo(createBeveledBlock(0.56 - wi * 0.08, 0.16, 0.07, 0.06, 0.018)),
        featherMat
      );
      feather.position.set(side * (0.28 - wi * 0.03), 0.18 - wi * 0.13, 0);
      feather.rotation.z = side * (0.34 - wi * 0.16);
      addBlackOutline(feather, 1.08, 1.14, 1.2);
      wingSide.add(feather);
    });
    rainbowWings.add(wingSide);
  });
  bodyGroup.add(rainbowWings);

  // 7e. Golden Star Tiara / Crown (attached to crown front of head)
  const starCrown = new THREE.Group();
  starCrown.position.set(0, 0.62, 0.24);
  starCrown.rotation.x = -0.15;
  starCrown.visible = false;
  const crownBase = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.24, 0.042, 8, 22, Math.PI)),
    goldTrimMat
  );
  crownBase.rotation.z = Math.PI;
  crownBase.rotation.x = Math.PI / 2;
  addBlackOutline(crownBase, 1.1);
  const crownStar = new THREE.Mesh(
    trackGeo(createStarGeometry(0.16, 0.075, 0.05, 0.015)),
    goldTrimMat
  );
  crownStar.position.set(0, 0.14, 0.18);
  addBlackOutline(crownStar, 1.12, 1.12, 1.2);
  const crownGem = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.055, 10, 10)),
    rainbowBandMat
  );
  crownGem.position.set(0, 0.14, 0.22);
  starCrown.add(crownBase, crownStar, crownGem);
  headGroup.add(starCrown);

  const themedHeadAccessories = buildThemedHeadAccessories({
    headGroup,
    headTopY: 0.56,
    maxAnisotropy,
    trackGeo,
    trackMat,
    trackTex: trackExtraTex,
    addOutline: (m, sx = 1.08, sy = sx, sz = sx) => addBlackOutline(m, sx, sy, sz),
  });

  const tomatoRainbowBackpack = buildRainbowTomatoBackpack(
    trackGeo,
    trackMat,
    trackExtraTex,
    maxAnisotropy
  );
  tomatoRainbowBackpack.position.set(0, 1.14, -0.36);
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

  const baseBodyScale = bodyGroup.scale.clone();
  let grinchActive = false;
  const setAccessories = (equipped: Partial<Record<NubelleAccessoryId, boolean>>) => {
    (Object.keys(accessories) as NubelleAccessoryId[]).forEach((key) => {
      accessories[key].visible = Boolean(equipped[key]);
    });
    const wantGrinch = Boolean(equipped.grinchSkin);
    if (wantGrinch !== grinchActive) {
      grinchActive = wantGrinch;
      if (wantGrinch) {
        bodyGroup.scale.set(
          baseBodyScale.x * 0.84,
          baseBodyScale.y * 1.03,
          baseBodyScale.z * 0.78
        );
        skinMat.color.setHex(0x69c724);
        faceMat.color.setHex(0x74d12c);
        dressMat.color.setHex(0x3b8f12);
        lavenderShortMat.color.setHex(0x2f750e);
        sleevePinkMat.color.setHex(0x52ad1b);
        wingBlueMat.color.setHex(0x4ea31d);
      } else {
        bodyGroup.scale.copy(baseBodyScale);
        rainbowEntries.forEach((entry) => {
          entry.mat.color.copy(entry.baseColor);
          entry.mat.emissive.copy(entry.baseEmissive);
          entry.mat.emissiveIntensity = entry.baseEmissiveIntensity;
        });
      }
    }
  };

  const rainbowTargetMats: Array<THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial> = [
    skinMat,
    faceMat,
    dressMat,
    lavenderShortMat,
    whiteTrimMat,
    bowPinkMat,
    blueSockMat,
    pinkSockMat,
    sleevePinkMat,
    wingBlueMat,
    floatingHandMat,
    starEmissiveMat,
    cloudMat,
    ribbonPinkMat,
    ribbonYellowMat,
    ribbonBlueMat,
    tailMat,
    miniRainbowMat,
    earBlueMat,
    innerEarPinkMat,
  ];
  const rainbowEntries = rainbowTargetMats.map((mat, idx) => ({
    mat,
    baseColor: mat.color.clone(),
    baseEmissive: mat.emissive.clone(),
    baseEmissiveIntensity: mat.emissiveIntensity,
    offset: idx * 0.11,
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
      tmpRainbowColor.setHSL(hue, 0.94, 0.62);
      tmpRainbowEmissive.setHSL((hue + 0.09) % 1, 0.96, 0.52);
      entry.mat.color.copy(entry.baseColor).lerp(tmpRainbowColor, strength * 0.88);
      entry.mat.emissive.copy(entry.baseEmissive).lerp(tmpRainbowEmissive, strength * 0.72);
      entry.mat.emissiveIntensity = Math.max(entry.baseEmissiveIntensity, 0.45 * strength);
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
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      extraTextures.forEach((t) => t.dispose());
      textures.dispose();
    },
  };
}
