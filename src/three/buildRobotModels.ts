import * as THREE from 'three';
import {
  buildThemedHeadAccessories,
  NubelleAccessoryId,
  NubelleRig,
} from './buildNubelleModel';

export type RobotPaletteMode = 'gray' | 'gold';

function getRobotColors(mode: RobotPaletteMode) {
  if (mode === 'gray') {
    return {
      primary: 0x9aa1ac,
      secondary: 0x5c6470,
      accent: 0xc2c8d1,
      trim: 0x3b414a,
      metalness: 0.68,
      roughness: 0.34,
      visor: 0x38e8ff,
      visorEmissive: 0x00b8d4,
      chest: 0xd0d5dd,
      chestEmissive: 0x2a313c,
    };
  }
  return {
    primary: 0xffc83d,
    secondary: 0xc88900,
    accent: 0xffe485,
    trim: 0x704900,
    metalness: 0.82,
    roughness: 0.2,
    visor: 0x7bf0ff,
    visorEmissive: 0x00c8ff,
    chest: 0xff3b5c,
    chestEmissive: 0xff1f4b,
  };
}

function createStarBadgeGeo(outerR = 0.14, innerR = 0.065): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Robotina — inspired by classic retro maid-bot (Rosey from The Jetsons).
 * Metallic GRAY when controlled by an AI bot; shiny GOLD when chosen by a real player.
 */
export function buildRobotinaModel(
  maxAnisotropy = 4,
  isBot = false
): NubelleRig {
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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const palette = getRobotColors(isBot ? 'gray' : 'gold');
  const primaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.primary,
      metalness: palette.metalness,
      roughness: palette.roughness,
    })
  );
  const secondaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.secondary,
      metalness: palette.metalness * 0.9,
      roughness: palette.roughness + 0.12,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.accent,
      metalness: palette.metalness,
      roughness: Math.max(0.14, palette.roughness - 0.06),
    })
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.trim,
      metalness: 0.45,
      roughness: 0.55,
    })
  );
  const apronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7f9fc,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const visorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.visor,
      emissive: palette.visorEmissive,
      emissiveIntensity: 0.95,
      roughness: 0.12,
      metalness: 0.2,
    })
  );
  const starEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.visor,
      emissive: palette.visorEmissive,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    })
  );
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
    })
  );

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Rolling single-wheel caster base (flared skirt glides over a single shiny wheel!)
  const wheelY = 0.26;
  const casterWheel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 16)),
    trimMat
  );
  casterWheel.rotation.z = Math.PI / 2;
  casterWheel.position.set(0, wheelY, 0);
  casterWheel.castShadow = true;
  const wheelHub = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 12)),
    accentMat
  );
  wheelHub.rotation.z = Math.PI / 2;
  wheelHub.position.set(0, wheelY, 0);
  const wheelFork = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.1, 0.18, 0.36, 12)),
    secondaryMat
  );
  wheelFork.position.set(0, 0.45, 0);
  bodyGroup.add(casterWheel, wheelHub, wheelFork);

  // Flared retro maid-bot skirt dress (LatheGeometry silhouette!)
  const skirtPoints = [
    new THREE.Vector2(0.0, 0.5),
    new THREE.Vector2(0.62, 0.5),
    new THREE.Vector2(0.68, 0.56),
    new THREE.Vector2(0.58, 0.78),
    new THREE.Vector2(0.42, 1.05),
    new THREE.Vector2(0.32, 1.24),
    new THREE.Vector2(0.44, 1.48),
    new THREE.Vector2(0.38, 1.66),
    new THREE.Vector2(0.16, 1.72),
    new THREE.Vector2(0.0, 1.72),
  ];
  const skirtGeo = trackGeo(new THREE.LatheGeometry(skirtPoints, 20));
  const skirtMesh = new THREE.Mesh(skirtGeo, primaryMat);
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;
  bodyGroup.add(skirtMesh);

  // Skirt hem rim band
  const hemRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.63, 0.045, 8, 22)),
    secondaryMat
  );
  hemRing.rotation.x = Math.PI / 2;
  hemRing.position.y = 0.53;
  bodyGroup.add(hemRing);

  // White maid apron front panel & frilly waist bow
  const apronFront = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.35, 0.56, 0.62, 14, 1, true, -0.78, 1.56)),
    apronMat
  );
  apronFront.position.set(0, 0.86, 0.06);
  bodyGroup.add(apronFront);

  const waistBelt = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.34, 0.042, 8, 18)),
    apronMat
  );
  waistBelt.rotation.x = Math.PI / 2;
  waistBelt.position.y = 1.2;
  bodyGroup.add(waistBelt);

  const bowGroup = new THREE.Group();
  const bowL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.07)), apronMat);
  bowL.position.set(-0.14, 0, 0);
  bowL.rotation.z = 0.28;
  const bowR = bowL.clone();
  bowR.position.x = 0.14;
  bowR.rotation.z = -0.28;
  const bowCenter = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 10, 8)), accentMat);
  bowGroup.add(bowL, bowR, bowCenter);
  bowGroup.position.set(0, 1.2, 0.36);
  bodyGroup.add(bowGroup);

  // Chest badge buttons (classic retro panel)
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 8, 8)), visorMat);
    btn.position.set((i - 1) * 0.13, 1.47, 0.43);
    bodyGroup.add(btn);
  }

  // Articulated accordion neck
  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 12)),
    secondaryMat
  );
  neck.position.set(0, 1.79, 0);
  bodyGroup.add(neck);

  // Rounded TV-dome Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.22, 0);
  bodyGroup.add(headGroup);

  const headShell = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.46, 18, 16)),
    primaryMat
  );
  headShell.scale.set(1.12, 0.94, 0.96);
  headShell.castShadow = true;
  headGroup.add(headShell);

  // Retro recessed face screen + glowing visor eyes
  const facePlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.7, 0.42, 0.24)),
    trimMat
  );
  facePlate.position.set(0, 0.01, 0.36);
  headGroup.add(facePlate);

  const eyeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 12, 10)), visorMat);
  eyeL.position.set(-0.17, 0.04, 0.47);
  eyeL.scale.set(1.1, 0.9, 0.45);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.17;
  headGroup.add(eyeL, eyeR);

  // Cute glowing smile bar
  const smileBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.036, 0.04)),
    visorMat
  );
  smileBar.position.set(0, -0.11, 0.47);
  headGroup.add(smileBar);

  // Retro maid headband frill + bun + twin antennae
  const maidCap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.055, 8, 18, Math.PI)),
    apronMat
  );
  maidCap.position.set(0, 0.28, 0.06);
  maidCap.rotation.x = -0.35;
  headGroup.add(maidCap);

  const bun = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), secondaryMat);
  bun.position.set(0, 0.16, -0.44);
  headGroup.add(bun);

  for (const side of [-1, 1]) {
    const earCup = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12)),
      secondaryMat
    );
    earCup.rotation.z = Math.PI / 2;
    earCup.position.set(side * 0.52, 0.0, 0);
    const antStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 6)),
      accentMat
    );
    antStem.position.set(side * 0.54, 0.2, 0);
    antStem.rotation.z = side * -0.18;
    const antTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 8, 8)), visorMat);
    antTip.position.set(side * 0.57, 0.34, 0);
    headGroup.add(earCup, antStem, antTip);
  }

  // Arms (left & right articulated tubular robot arms + pincer cuffs)
  const buildArm = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.46, 1.56, 0);
    const shoulder = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.14, 10, 8)),
      secondaryMat
    );
    const tube = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.075, 0.068, 0.62, 10)),
      accentMat
    );
    tube.position.set(side * 0.05, -0.32, 0.02);
    const cuff = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.085, 0.026, 6, 12)),
      apronMat
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(side * 0.05, -0.58, 0.02);
    const hand = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.1, 10, 8)),
      secondaryMat
    );
    hand.position.set(side * 0.05, -0.68, 0.02);
    g.add(shoulder, tube, cuff, hand);
    bodyGroup.add(g);
    return g;
  };
  const leftArmGroup = buildArm(-1);
  const rightArmGroup = buildArm(1);

  // Floating hand & dummy leg/tail groups to fulfill NubelleRig contract cleanly
  const floatingHandGroup = new THREE.Group();
  floatingHandGroup.visible = false;
  bodyGroup.add(floatingHandGroup);

  const leftLegGroup = new THREE.Group();
  leftLegGroup.position.set(-0.18, 0.5, 0);
  const rightLegGroup = new THREE.Group();
  rightLegGroup.position.set(0.18, 0.5, 0);
  bodyGroup.add(leftLegGroup, rightLegGroup);

  const tailGroup = new THREE.Group();
  const tailKey = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.12, 0.032, 8, 12)),
    accentMat
  );
  tailKey.position.set(0, 1.12, -0.44);
  tailGroup.add(tailKey);
  bodyGroup.add(tailGroup);

  const starAccessory = new THREE.Group();
  const starMesh = new THREE.Mesh(trackGeo(createStarBadgeGeo()), starEmissiveMat);
  starAccessory.add(starMesh);
  starAccessory.position.set(0, 1.5, 0.44);
  starAccessory.visible = false;
  bodyGroup.add(starAccessory);

  const cloudAccessory = new THREE.Group();
  cloudAccessory.visible = false;
  bodyGroup.add(cloudAccessory);

  const themedHead = buildThemedHeadAccessories({
    headGroup,
    headTopY: 0.44,
    maxAnisotropy,
    trackGeo,
    trackMat,
    trackTex,
  });
  const makeEmptyAcc = () => {
    const g = new THREE.Group();
    g.visible = false;
    headGroup.add(g);
    return g;
  };
  const accessories: Record<NubelleAccessoryId, THREE.Group> = {
    starWand: makeEmptyAcc(),
    heartGlasses: makeEmptyAcc(),
    cloudBackpack: makeEmptyAcc(),
    tomatoRainbowBackpack: makeEmptyAcc(),
    rainbowWings: makeEmptyAcc(),
    starCrown: makeEmptyAcc(),
    ...themedHead,
  };
  const setAccessories = (equipped: Partial<Record<NubelleAccessoryId, boolean>>) => {
    (Object.keys(accessories) as NubelleAccessoryId[]).forEach((k) => {
      accessories[k].visible = Boolean(equipped[k]);
    });
  };

  const setColorMode = (modeId: string) => {
    const mode: RobotPaletteMode = modeId === 'gray' ? 'gray' : 'gold';
    const p = getRobotColors(mode);
    primaryMat.color.setHex(p.primary);
    primaryMat.metalness = p.metalness;
    primaryMat.roughness = p.roughness;
    secondaryMat.color.setHex(p.secondary);
    accentMat.color.setHex(p.accent);
    trimMat.color.setHex(p.trim);
    visorMat.color.setHex(p.visor);
    visorMat.emissive.setHex(p.visorEmissive);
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
    setColorMode,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

/**
 * Alfa-5 — inspired by Zordon's loyal assistant Alpha 5 from Power Rangers.
 * Wide saucer-disc helmet with glowing cyclops visor bar, triangular armored shoulder pads,
 * chest diamond/lightning badge.
 * Metallic GRAY when controlled by an AI bot; shiny GOLD when chosen by a real player.
 */
export function buildAlfa5Model(
  maxAnisotropy = 4,
  isBot = false
): NubelleRig {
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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const palette = getRobotColors(isBot ? 'gray' : 'gold');
  const primaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.primary,
      metalness: palette.metalness,
      roughness: palette.roughness,
    })
  );
  const secondaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.secondary,
      metalness: palette.metalness * 0.9,
      roughness: palette.roughness + 0.14,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.accent,
      metalness: palette.metalness,
      roughness: Math.max(0.14, palette.roughness - 0.08),
    })
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.trim,
      metalness: 0.5,
      roughness: 0.45,
    })
  );
  const visorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.visor,
      emissive: palette.visorEmissive,
      emissiveIntensity: 1.1,
      roughness: 0.1,
      metalness: 0.25,
    })
  );
  const chestBadgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.chest,
      emissive: palette.chestEmissive,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.4,
    })
  );
  const starEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.visor,
      emissive: palette.visorEmissive,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    })
  );
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })
  );

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Articulated legs + sturdy boots
  const buildLeg = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.22, 0.78, 0);
    const thigh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.13, 0.11, 0.34, 12)),
      secondaryMat
    );
    thigh.position.y = -0.17;
    const knee = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.11, 10, 8)),
      trimMat
    );
    knee.position.y = -0.36;
    const shin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.3, 12)),
      primaryMat
    );
    shin.position.y = -0.52;
    const boot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.16, 0.42)),
      secondaryMat
    );
    boot.position.set(0, -0.7, 0.06);
    boot.castShadow = true;
    g.add(thigh, knee, shin, boot);
    bodyGroup.add(g);
    return g;
  };
  const leftLegGroup = buildLeg(-1);
  const rightLegGroup = buildLeg(1);

  // Pelvis joint
  const pelvis = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.24, 0.42)),
    trimMat
  );
  pelvis.position.set(0, 0.84, 0);
  bodyGroup.add(pelvis);

  // Sleek armored chest torso
  const torso = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.48, 0.32, 0.76, 8)),
    primaryMat
  );
  torso.scale.set(1.06, 1, 0.78);
  torso.position.set(0, 1.3, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Iconic chest diamond / lightning badge
  const badgeBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.09)),
    trimMat
  );
  badgeBack.rotation.z = Math.PI / 4;
  badgeBack.position.set(0, 1.34, 0.35);
  const badgeCore = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.22, 0.11)),
    chestBadgeMat
  );
  badgeCore.rotation.z = Math.PI / 4;
  badgeCore.position.set(0, 1.34, 0.36);
  const badgeBolt = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.085, 0)),
    accentMat
  );
  badgeBolt.scale.set(0.6, 1.3, 0.5);
  badgeBolt.position.set(0, 1.34, 0.43);
  bodyGroup.add(badgeBack, badgeCore, badgeBolt);

  // Triangular armored shoulder pads (iconic Alpha 5 silhouette!)
  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.28, 0.58, 4)),
      accentMat
    );
    pad.rotation.z = side * -1.18;
    pad.position.set(side * 0.52, 1.62, 0);
    pad.castShadow = true;
    const collar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.26, 0.14, 0.32)),
      secondaryMat
    );
    collar.position.set(side * 0.36, 1.68, 0);
    collar.rotation.z = side * -0.25;
    bodyGroup.add(pad, collar);
  }

  // Ribbed neck column
  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.22, 12)),
    trimMat
  );
  neck.position.set(0, 1.78, 0);
  bodyGroup.add(neck);

  // Wide saucer-disc helmet head with glowing cyclops visor bar!
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.12, 0);
  bodyGroup.add(headGroup);

  const saucerPoints = [
    new THREE.Vector2(0.0, -0.18),
    new THREE.Vector2(0.32, -0.16),
    new THREE.Vector2(0.76, -0.02),
    new THREE.Vector2(0.82, 0.05),
    new THREE.Vector2(0.72, 0.15),
    new THREE.Vector2(0.38, 0.28),
    new THREE.Vector2(0.14, 0.34),
    new THREE.Vector2(0.0, 0.34),
  ];
  const saucerGeo = trackGeo(new THREE.LatheGeometry(saucerPoints, 24));
  const saucerMesh = new THREE.Mesh(saucerGeo, primaryMat);
  saucerMesh.castShadow = true;
  headGroup.add(saucerMesh);

  // Rim accent band around saucer edge
  const rim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.79, 0.036, 8, 28)),
    secondaryMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.04;
  headGroup.add(rim);

  // Iconic glowing cyclops visor bar across front of saucer
  const visorFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.18, 0.26)),
    trimMat
  );
  visorFrame.position.set(0, 0.06, 0.54);
  const visorBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.58, 0.1, 0.12)),
    visorMat
  );
  visorBar.position.set(0, 0.06, 0.65);
  headGroup.add(visorFrame, visorBar);

  // Top dome sensor fin
  const fin = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.12, 10, 8)),
    visorMat
  );
  fin.position.set(0, 0.34, 0);
  headGroup.add(fin);

  // Expressive articulated robot arms
  const buildArm = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.56, 1.54, 0);
    const upper = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.095, 0.085, 0.34, 10)),
      secondaryMat
    );
    upper.position.set(side * 0.04, -0.18, 0);
    const elbow = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.09, 10, 8)),
      trimMat
    );
    elbow.position.set(side * 0.05, -0.36, 0.02);
    const forearm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.3, 10)),
      primaryMat
    );
    forearm.position.set(side * 0.06, -0.52, 0.06);
    forearm.rotation.x = -0.22;
    const hand = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.14, 0.16)),
      accentMat
    );
    hand.position.set(side * 0.06, -0.68, 0.1);
    g.add(upper, elbow, forearm, hand);
    bodyGroup.add(g);
    return g;
  };
  const leftArmGroup = buildArm(-1);
  const rightArmGroup = buildArm(1);

  const floatingHandGroup = new THREE.Group();
  floatingHandGroup.visible = false;
  bodyGroup.add(floatingHandGroup);

  const tailGroup = new THREE.Group();
  const pack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.52, 0.22)),
    secondaryMat
  );
  pack.position.set(0, 1.32, -0.34);
  tailGroup.add(pack);
  bodyGroup.add(tailGroup);

  const starAccessory = new THREE.Group();
  const starMesh = new THREE.Mesh(trackGeo(createStarBadgeGeo()), starEmissiveMat);
  starAccessory.add(starMesh);
  starAccessory.position.set(0, 1.34, 0.45);
  starAccessory.visible = false;
  bodyGroup.add(starAccessory);

  const cloudAccessory = new THREE.Group();
  cloudAccessory.visible = false;
  bodyGroup.add(cloudAccessory);

  const themedHead = buildThemedHeadAccessories({
    headGroup,
    headTopY: 0.34,
    maxAnisotropy,
    trackGeo,
    trackMat,
    trackTex,
  });
  const makeEmptyAcc = () => {
    const g = new THREE.Group();
    g.visible = false;
    headGroup.add(g);
    return g;
  };
  const accessories: Record<NubelleAccessoryId, THREE.Group> = {
    starWand: makeEmptyAcc(),
    heartGlasses: makeEmptyAcc(),
    cloudBackpack: makeEmptyAcc(),
    tomatoRainbowBackpack: makeEmptyAcc(),
    rainbowWings: makeEmptyAcc(),
    starCrown: makeEmptyAcc(),
    ...themedHead,
  };
  const setAccessories = (equipped: Partial<Record<NubelleAccessoryId, boolean>>) => {
    (Object.keys(accessories) as NubelleAccessoryId[]).forEach((k) => {
      accessories[k].visible = Boolean(equipped[k]);
    });
  };

  const setColorMode = (modeId: string) => {
    const mode: RobotPaletteMode = modeId === 'gray' ? 'gray' : 'gold';
    const p = getRobotColors(mode);
    primaryMat.color.setHex(p.primary);
    primaryMat.metalness = p.metalness;
    primaryMat.roughness = p.roughness;
    secondaryMat.color.setHex(p.secondary);
    accentMat.color.setHex(p.accent);
    trimMat.color.setHex(p.trim);
    visorMat.color.setHex(p.visor);
    visorMat.emissive.setHex(p.visorEmissive);
    chestBadgeMat.color.setHex(p.chest);
    chestBadgeMat.emissive.setHex(p.chestEmissive);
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
    setColorMode,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
