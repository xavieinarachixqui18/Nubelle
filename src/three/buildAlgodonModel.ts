import * as THREE from 'three';
import {
  buildThemedHeadAccessories,
  createStarGeometry,
  NubelleAccessoryId,
  NubelleRig,
} from './buildNubelleModel';
import { buildRainbowTomatoBackpack } from './buildPetsAndBackpack';

/**
 * Procedural soft white woolly terrier fur albedo + bump textures
 * with layered wispy hair strokes so Algodón reads clearly from every angle.
 */
function createAlgodonFurTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Warm snowy-ivory wool base
  const grad = cCtx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.5, '#fbf9f6');
  grad.addColorStop(1, '#f2eee9');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random wispy fur locks
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 950; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 10 + rand() * 18;
    const curve = (rand() - 0.5) * 9;
    const bright = rand();

    cCtx.strokeStyle =
      bright > 0.62
        ? 'rgba(255, 255, 255, 0.85)'
        : bright > 0.25
          ? 'rgba(232, 226, 219, 0.52)'
          : 'rgba(210, 202, 194, 0.42)';
    cCtx.lineWidth = 1.1 + rand() * 1.4;
    cCtx.lineCap = 'round';
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.quadraticCurveTo(x + curve, y + len * 0.5, x + curve * 0.5, y + len);
    cCtx.stroke();

    const bVal = Math.floor(105 + bright * 145);
    bCtx.strokeStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.lineWidth = 1.4 + rand() * 1.4;
    bCtx.lineCap = 'round';
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.quadraticCurveTo(x + curve, y + len * 0.5, x + curve * 0.5, y + len);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = Math.max(1, maxAnisotropy);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = Math.max(1, maxAnisotropy);

  return { map, bumpMap };
}

/**
 * Procedural cream/beige patterned cloth texture matching Algodón's neck bandana.
 */
function createBandanaTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm cream-oatmeal base
  ctx.fillStyle = '#dfd0bd';
  ctx.fillRect(0, 0, size, size);

  // Subtle woven linen grain
  ctx.strokeStyle = 'rgba(182, 162, 138, 0.25)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < size; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Soft taupe/ivory bandana motifs
  for (let gy = 20; gy < size; gy += 44) {
    for (let gx = 20; gx < size; gx += 44) {
      const ox = gx + ((gy / 44) % 2 === 0 ? 0 : 20);
      ctx.fillStyle = '#f5ece0';
      ctx.beginPath();
      ctx.arc(ox, gy, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#b19476';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ox - 10, gy);
      ctx.lineTo(ox, gy - 10);
      ctx.lineTo(ox + 10, gy);
      ctx.lineTo(ox, gy + 10);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Decorative stitched border trim
  ctx.strokeStyle = '#997b5f';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  return tex;
}

/** Creates a tapered fluffy fur-lock cluster oriented along +Y from origin */
function createFurTuftGeometry(
  baseR: number,
  height: number,
  bendZ = 0.04,
  radialSegs = 8
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(baseR, height, radialSegs, 5);
  geo.translate(0, height * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, y / height));
    // Soft organic curl and mid-belly fullness
    const swell = 1 + Math.sin(t * Math.PI) * 0.28;
    pos.setX(i, pos.getX(i) * swell);
    pos.setZ(i, pos.getZ(i) * swell + t * t * bendZ);
  }
  geo.computeVertexNormals();
  return geo;
}

interface FurSpringNode {
  target: THREE.Group;
  restRx: number;
  restRy: number;
  restRz: number;
  rx: number;
  rz: number;
  vrx: number;
  vrz: number;
  stiffness: number;
  damping: number;
  fwdGain: number;
  sideGain: number;
  jumpGain: number;
  turnGain: number;
  breezePhase: number;
  breezeAmp: number;
  maxAngle: number;
}

export function buildAlgodonModel(maxAnisotropy = 4): NubelleRig {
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

  const furTex = createAlgodonFurTextures(maxAnisotropy);
  const bandanaTex = createBandanaTexture(maxAnisotropy);
  textures.push(furTex.map, furTex.bumpMap, bandanaTex);

  // Materials (varied roughness & specular response per surface)
  const whiteFurMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: furTex.map,
      bumpMap: furTex.bumpMap,
      bumpScale: 0.032,
      roughness: 0.86,
      metalness: 0.0,
    })
  );

  const softUnderFurMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4efe8,
      map: furTex.map,
      bumpMap: furTex.bumpMap,
      bumpScale: 0.024,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const hairTuftMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffefd,
      map: furTex.map,
      bumpMap: furTex.bumpMap,
      bumpScale: 0.036,
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  const innerEarPinkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf2c8ce,
      roughness: 0.72,
      metalness: 0.0,
    })
  );

  const noseMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x101116,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.75,
      clearcoatRoughness: 0.12,
    })
  );

  const eyeDarkMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x150d09,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );

  const glintWhiteMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
    })
  );

  const darkMouthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a1d1c,
      roughness: 0.55,
    })
  );

  const pawPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8b8b8,
      roughness: 0.75,
    })
  );

  const collarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2e2a,
      roughness: 0.58,
      metalness: 0.08,
    })
  );

  const bandanaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bandanaTex,
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const goldTagMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xefca62,
      roughness: 0.22,
      metalness: 0.85,
    })
  );

  const root = new THREE.Group();
  root.name = 'Algodon';

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const furSprings: FurSpringNode[] = [];
  const registerFurSpring = (
    target: THREE.Group,
    opts: {
      stiffness?: number;
      damping?: number;
      fwdGain?: number;
      sideGain?: number;
      jumpGain?: number;
      turnGain?: number;
      breezePhase?: number;
      breezeAmp?: number;
      maxAngle?: number;
    } = {}
  ) => {
    furSprings.push({
      target,
      restRx: target.rotation.x,
      restRy: target.rotation.y,
      restRz: target.rotation.z,
      rx: 0,
      rz: 0,
      vrx: 0,
      vrz: 0,
      stiffness: opts.stiffness ?? 155,
      damping: opts.damping ?? 11.5,
      fwdGain: opts.fwdGain ?? 0.048,
      sideGain: opts.sideGain ?? 0.045,
      jumpGain: opts.jumpGain ?? 0.055,
      turnGain: opts.turnGain ?? 0.09,
      breezePhase: opts.breezePhase ?? furSprings.length * 0.85,
      breezeAmp: opts.breezeAmp ?? 0.035,
      maxAngle: opts.maxAngle ?? 0.62,
    });
  };

  // Helper to build a layered spring-driven tuft cluster
  const addFurCluster = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    rotX: number,
    rotY: number,
    rotZ: number,
    strands: Array<{ r: number; h: number; bend?: number; ox?: number; oz?: number; tiltX?: number; tiltZ?: number }>,
    springOpts?: Parameters<typeof registerFurSpring>[1]
  ): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(rotX, rotY, rotZ);
    for (let i = 0; i < strands.length; i++) {
      const s = strands[i];
      const tuftGeo = trackGeo(createFurTuftGeometry(s.r, s.h, s.bend ?? 0.03));
      const mesh = new THREE.Mesh(tuftGeo, i % 2 === 0 ? hairTuftMat : whiteFurMat);
      mesh.position.set(s.ox ?? 0, 0, s.oz ?? 0);
      mesh.rotation.set(s.tiltX ?? 0, 0, s.tiltZ ?? 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    parent.add(g);
    registerFurSpring(g, springOpts);
    return g;
  };

  // =========================================================================
  // 1. PLUMP SEATED TERRIER TORSO (facing +Z, seated upright pose from video)
  // =========================================================================
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.56, -0.05);
  torsoPivot.rotation.x = 0.42; // Upright chest, sloped back like seated Westie
  bodyGroup.add(torsoPivot);

  // Smooth sculpted Lathe torso silhouette
  const torsoPoints = [
    new THREE.Vector2(0.0, -0.44),
    new THREE.Vector2(0.28, -0.40),
    new THREE.Vector2(0.41, -0.24),
    new THREE.Vector2(0.43, -0.04),
    new THREE.Vector2(0.39, 0.22),
    new THREE.Vector2(0.34, 0.46),
    new THREE.Vector2(0.28, 0.62),
    new THREE.Vector2(0.0, 0.68),
  ];
  const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoPoints, 20));
  torsoGeo.scale(0.95, 1.0, 1.08);
  const torsoMesh = new THREE.Mesh(torsoGeo, whiteFurMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoPivot.add(torsoMesh);

  // Soft chest swell & lower haunch plumpness
  const chestPlump = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.35, 18, 16)),
    softUnderFurMat
  );
  chestPlump.scale.set(0.94, 1.08, 0.92);
  chestPlump.position.set(0, 0.26, 0.14);
  chestPlump.castShadow = true;
  chestPlump.receiveShadow = true;
  torsoPivot.add(chestPlump);

  const bellyRump = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.38, 18, 16)),
    softUnderFurMat
  );
  bellyRump.scale.set(1.06, 0.88, 1.12);
  bellyRump.position.set(0, -0.24, -0.05);
  bellyRump.castShadow = true;
  bellyRump.receiveShadow = true;
  torsoPivot.add(bellyRump);

  // Shoulder-blade & upper-back fur layers (spring physics!)
  addFurCluster(
    torsoPivot,
    0,
    0.42,
    -0.31,
    -0.88,
    0,
    0,
    [
      { r: 0.11, h: 0.24, bend: 0.05 },
      { r: 0.08, h: 0.2, ox: -0.09, tiltZ: 0.18 },
      { r: 0.08, h: 0.2, ox: 0.09, tiltZ: -0.18 },
    ],
    { stiffness: 170, damping: 12, fwdGain: 0.05, jumpGain: 0.06 }
  );
  addFurCluster(
    torsoPivot,
    0,
    0.04,
    -0.39,
    -1.02,
    0,
    0,
    [
      { r: 0.12, h: 0.25, bend: 0.06 },
      { r: 0.09, h: 0.21, ox: -0.11, tiltZ: 0.2 },
      { r: 0.09, h: 0.21, ox: 0.11, tiltZ: -0.2 },
    ],
    { stiffness: 155, damping: 11, fwdGain: 0.055, jumpGain: 0.065 }
  );
  addFurCluster(
    torsoPivot,
    -0.31,
    -0.02,
    -0.14,
    -0.45,
    0,
    1.15,
    [
      { r: 0.1, h: 0.22, bend: 0.04 },
      { r: 0.075, h: 0.18, oz: 0.07, tiltX: 0.16 },
    ],
    { stiffness: 165, damping: 11, sideGain: 0.065, jumpGain: 0.06 }
  );
  addFurCluster(
    torsoPivot,
    0.31,
    -0.02,
    -0.14,
    -0.45,
    0,
    -1.15,
    [
      { r: 0.1, h: 0.22, bend: 0.04 },
      { r: 0.075, h: 0.18, oz: 0.07, tiltX: 0.16 },
    ],
    { stiffness: 165, damping: 11, sideGain: 0.065, jumpGain: 0.06 }
  );

  // Chest jabot & neck ruff fur locks (4 bouncy tufts around chest!)
  addFurCluster(
    torsoPivot,
    0,
    0.36,
    0.36,
    2.45,
    0,
    0,
    [
      { r: 0.095, h: 0.22, bend: 0.04 },
      { r: 0.075, h: 0.18, ox: -0.08, tiltZ: 0.16 },
      { r: 0.075, h: 0.18, ox: 0.08, tiltZ: -0.16 },
    ],
    { stiffness: 150, damping: 10.5, fwdGain: -0.052, jumpGain: 0.07 }
  );
  addFurCluster(
    torsoPivot,
    0,
    0.16,
    0.42,
    2.62,
    0,
    0,
    [
      { r: 0.09, h: 0.21, bend: 0.04 },
      { r: 0.07, h: 0.16, ox: -0.07, tiltZ: 0.14 },
      { r: 0.07, h: 0.16, ox: 0.07, tiltZ: -0.14 },
    ],
    { stiffness: 145, damping: 10, fwdGain: -0.055, jumpGain: 0.072 }
  );

  // =========================================================================
  // 2. COLLAR & CREAM/BEIGE PATTERNED BANDANA (with spring cloth tip!)
  // =========================================================================
  const neckCollarGroup = new THREE.Group();
  neckCollarGroup.position.set(0, 1.15, 0.22);
  neckCollarGroup.rotation.x = 0.24;
  bodyGroup.add(neckCollarGroup);

  const collarRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.31, 0.042, 10, 24)),
    collarMat
  );
  collarRing.rotation.x = Math.PI / 2;
  collarRing.castShadow = true;
  neckCollarGroup.add(collarRing);

  // Bandana upper neck wrap
  const bandanaWrap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.335, 0.365, 0.13, 22, 1, true)),
    bandanaMat
  );
  bandanaWrap.position.set(0, -0.03, 0.01);
  bandanaWrap.castShadow = true;
  neckCollarGroup.add(bandanaWrap);

  // Tiny gold collar tag
  const goldTag = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.018, 12)),
    goldTagMat
  );
  goldTag.rotation.x = Math.PI / 2;
  goldTag.position.set(0.04, -0.03, 0.355);
  neckCollarGroup.add(goldTag);

  // Triangular hanging bandana corner skewed gently to +X like the video
  const bandanaTipGroup = new THREE.Group();
  bandanaTipGroup.position.set(0.05, -0.06, 0.34);
  bandanaTipGroup.rotation.set(0.14, 0.12, -0.1);
  neckCollarGroup.add(bandanaTipGroup);

  const triShape = new THREE.Shape();
  triShape.moveTo(-0.24, 0.02);
  triShape.quadraticCurveTo(0, -0.03, 0.24, 0.02);
  triShape.lineTo(0.02, -0.34);
  triShape.closePath();

  const bandanaTriGeo = trackGeo(
    new THREE.ExtrudeGeometry(triShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    })
  );
  const bandanaTriMesh = new THREE.Mesh(bandanaTriGeo, bandanaMat);
  bandanaTriMesh.castShadow = true;
  bandanaTriMesh.receiveShadow = true;
  bandanaTipGroup.add(bandanaTriMesh);
  registerFurSpring(bandanaTipGroup, {
    stiffness: 118,
    damping: 8.5,
    fwdGain: -0.075,
    sideGain: 0.065,
    jumpGain: 0.088,
    turnGain: 0.12,
    breezeAmp: 0.055,
    maxAngle: 0.72,
  });

  // =========================================================================
  // 3. HIND HAUNCHES & FRONT PAWS (Flush at y = 0, animatable legs & arms!)
  // =========================================================================
  const buildPawGroup = (xPos: number, isFront: boolean): THREE.Group => {
    const grp = new THREE.Group();
    if (isFront) {
      // Front leg pivots cleanly at chest shoulder
      grp.position.set(xPos, 0.94, 0.25);

      const upperLimb = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.125, 0.56, 8, 12)),
        whiteFurMat
      );
      upperLimb.position.set(0, -0.42, 0.04);
      upperLimb.rotation.x = 0.08;
      upperLimb.castShadow = true;
      upperLimb.receiveShadow = true;
      grp.add(upperLimb);

      // Cute fluffy front ankle tuft (spring!)
      addFurCluster(
        grp,
        0,
        -0.56,
        -0.06,
        -2.3,
        0,
        0,
        [
          { r: 0.07, h: 0.15, bend: 0.03 },
          { r: 0.05, h: 0.12, ox: xPos < 0 ? -0.04 : 0.04, tiltZ: xPos < 0 ? 0.16 : -0.16 },
        ],
        { stiffness: 175, damping: 12, fwdGain: 0.045 }
      );

      // Padded front paw touching y = 0 exactly (0.94 - 0.85 - 0.09 = 0.0)
      const paw = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.145, 16, 12)),
        softUnderFurMat
      );
      paw.scale.set(0.95, 0.62, 1.32);
      paw.position.set(0, -0.85, 0.11);
      paw.castShadow = true;
      paw.receiveShadow = true;
      grp.add(paw);

      // Subtle sculpted toe divisions
      for (let t = -1; t <= 1; t++) {
        const toe = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.052, 10, 8)),
          whiteFurMat
        );
        toe.scale.set(0.9, 0.72, 1.2);
        toe.position.set(t * 0.052, -0.895, 0.23);
        grp.add(toe);
      }
    } else {
      // Hind thigh/leg sitting folded forward (y = 0.44 down to y = 0.0)
      grp.position.set(xPos, 0.44, -0.22);

      const thigh = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.24, 16, 14)),
        whiteFurMat
      );
      thigh.scale.set(0.76, 1.05, 1.18);
      thigh.position.set(xPos < 0 ? -0.03 : 0.03, -0.12, 0.02);
      thigh.castShadow = true;
      thigh.receiveShadow = true;
      grp.add(thigh);

      // Outer hip fur tuft (spring!)
      addFurCluster(
        grp,
        xPos < 0 ? -0.16 : 0.16,
        -0.06,
        -0.06,
        -0.55,
        0,
        xPos < 0 ? 1.15 : -1.15,
        [
          { r: 0.085, h: 0.18, bend: 0.04 },
          { r: 0.06, h: 0.15, oz: 0.05 },
        ],
        { stiffness: 165, damping: 11, sideGain: 0.06, jumpGain: 0.055 }
      );

      // Forward-resting hind foot touching y = 0 cleanly (0.44 - 0.35 - 0.09 = 0.0)
      const hindPaw = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.145, 16, 12)),
        softUnderFurMat
      );
      hindPaw.scale.set(0.88, 0.62, 1.55);
      hindPaw.position.set(xPos < 0 ? -0.04 : 0.04, -0.35, 0.24);
      hindPaw.castShadow = true;
      hindPaw.receiveShadow = true;
      grp.add(hindPaw);

      const pad = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.055, 10, 8)),
        pawPadMat
      );
      pad.scale.set(1.0, 0.3, 1.1);
      pad.position.set(xPos < 0 ? -0.04 : 0.04, -0.435, 0.28);
      grp.add(pad);
    }
    return grp;
  };

  const leftArmGroup = buildPawGroup(-0.24, true);
  const rightArmGroup = buildPawGroup(0.24, true);
  const leftLegGroup = buildPawGroup(-0.28, false);
  const rightLegGroup = buildPawGroup(0.28, false);
  bodyGroup.add(leftArmGroup, rightArmGroup, leftLegGroup, rightLegGroup);

  // Anchor group for starWand compatibility
  const floatingHandGroup = new THREE.Group();
  floatingHandGroup.position.set(-0.34, 0.52, 0.38);
  bodyGroup.add(floatingHandGroup);

  // =========================================================================
  // 4. SHORT FLUFFY ROUND BOBTAIL / POM TAIL (at rear -Z)
  // =========================================================================
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.24, -0.49);
  bodyGroup.add(tailGroup);

  const tailPomSpring = new THREE.Group();
  tailGroup.add(tailPomSpring);

  const tailCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.155, 14, 12)),
    whiteFurMat
  );
  tailCore.scale.set(0.95, 0.98, 1.18);
  tailCore.position.set(0, 0.06, -0.1);
  tailCore.castShadow = true;
  tailPomSpring.add(tailCore);

  addFurCluster(
    tailPomSpring,
    0,
    0.1,
    -0.18,
    -1.05,
    0,
    0,
    [
      { r: 0.085, h: 0.17, bend: 0.04 },
      { r: 0.065, h: 0.14, ox: -0.05, tiltZ: 0.2 },
      { r: 0.065, h: 0.14, ox: 0.05, tiltZ: -0.2 },
    ],
    { stiffness: 135, damping: 8.5, fwdGain: 0.075, sideGain: 0.08, jumpGain: 0.095, breezeAmp: 0.07 }
  );
  registerFurSpring(tailPomSpring, {
    stiffness: 130,
    damping: 8,
    fwdGain: 0.06,
    sideGain: 0.07,
    jumpGain: 0.085,
    turnGain: 0.13,
    breezeAmp: 0.06,
  });

  // =========================================================================
  // 5. EXPRESSIVE TERRIER HEAD + ASYMMETRIC EARS + SCRUFFY HAIR PHYSICS
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.5, 0.26);
  bodyGroup.add(headGroup);

  // Inner group holds the signature playful puppy head tilt from the video!
  const headInner = new THREE.Group();
  headInner.rotation.set(0.04, 0, -0.095);
  headGroup.add(headInner);

  // Rounded furry cranium
  const cranium = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.41, 22, 18)),
    whiteFurMat
  );
  cranium.scale.set(1.06, 0.98, 1.02);
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  headInner.add(cranium);

  // Scruffy protruding terrier snout / muzzle
  const muzzle = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.24, 18, 14)),
    softUnderFurMat
  );
  muzzle.scale.set(1.12, 0.88, 1.18);
  muzzle.position.set(0, -0.1, 0.34);
  muzzle.castShadow = true;
  muzzle.receiveShadow = true;
  headInner.add(muzzle);

  // Sculpted shiny jet-black button nose
  const nose = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.095, 16, 12)),
    noseMat
  );
  nose.scale.set(1.24, 0.86, 0.94);
  nose.position.set(0, -0.035, 0.59);
  nose.castShadow = true;
  headInner.add(nose);

  // Tiny nose sheen highlight
  const noseSheen = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.024, 8, 8)),
    glintWhiteMat
  );
  noseSheen.scale.set(1.3, 0.7, 0.6);
  noseSheen.position.set(-0.032, -0.005, 0.668);
  headInner.add(noseSheen);

  // Cute dark mouth cleft under nose
  const mouthBridge = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.012, 0.045, 4, 8)),
    darkMouthMat
  );
  mouthBridge.position.set(0, -0.125, 0.56);
  headInner.add(mouthBridge);

  const chinSmile = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.052, 0.011, 6, 12, Math.PI * 0.8)),
    darkMouthMat
  );
  chinSmile.rotation.z = Math.PI + Math.PI * 0.1;
  chinSmile.position.set(0, -0.135, 0.545);
  headInner.add(chinSmile);

  // Two large glossy dark button eyes + white catchlights
  [-0.17, 0.17].forEach((ex) => {
    const eyeSocket = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.072, 16, 14)),
      eyeDarkMat
    );
    eyeSocket.scale.set(0.96, 1.04, 0.85);
    eyeSocket.position.set(ex, 0.085, 0.375);
    headInner.add(eyeSocket);

    const catchlight = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.022, 8, 8)),
      glintWhiteMat
    );
    catchlight.position.set(ex - 0.022, 0.112, 0.432);
    headInner.add(catchlight);

    const tinyGlint = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.011, 6, 6)),
      glintWhiteMat
    );
    tinyGlint.position.set(ex + 0.02, 0.068, 0.432);
    headInner.add(tinyGlint);
  });

  // Eyebrow scruff tufts above each eye (spring!)
  addFurCluster(
    headInner,
    -0.17,
    0.2,
    0.34,
    0.72,
    0,
    0.24,
    [
      { r: 0.065, h: 0.14, bend: 0.03 },
      { r: 0.05, h: 0.11, ox: -0.04, tiltZ: 0.18 },
    ],
    { stiffness: 175, damping: 12, fwdGain: -0.045, jumpGain: 0.06 }
  );
  addFurCluster(
    headInner,
    0.17,
    0.2,
    0.34,
    0.72,
    0,
    -0.24,
    [
      { r: 0.065, h: 0.14, bend: 0.03 },
      { r: 0.05, h: 0.11, ox: 0.04, tiltZ: -0.18 },
    ],
    { stiffness: 175, damping: 12, fwdGain: -0.045, jumpGain: 0.06 }
  );

  // Scruffy cheek mutton-chops & chin beard tufts (all spring-driven!)
  addFurCluster(
    headInner,
    -0.33,
    -0.05,
    0.16,
    0.45,
    0,
    1.15,
    [
      { r: 0.095, h: 0.22, bend: 0.05 },
      { r: 0.075, h: 0.18, oz: 0.06, tiltX: 0.18 },
      { r: 0.065, h: 0.15, ox: -0.03, oz: -0.05, tiltZ: 0.18 },
    ],
    { stiffness: 145, damping: 10, fwdGain: -0.055, sideGain: 0.065, jumpGain: 0.065 }
  );
  addFurCluster(
    headInner,
    0.33,
    -0.05,
    0.16,
    0.45,
    0,
    -1.15,
    [
      { r: 0.095, h: 0.22, bend: 0.05 },
      { r: 0.075, h: 0.18, oz: 0.06, tiltX: 0.18 },
    ],
    { stiffness: 145, damping: 10, fwdGain: -0.055, sideGain: 0.065, jumpGain: 0.065 }
  );
  addFurCluster(
    headInner,
    -0.25,
    -0.2,
    0.26,
    1.55,
    0,
    0.58,
    [
      { r: 0.078, h: 0.17, bend: 0.04 },
      { r: 0.058, h: 0.14, ox: -0.05 },
    ],
    { stiffness: 142, damping: 9.8, fwdGain: -0.06, sideGain: 0.055, jumpGain: 0.07 }
  );
  addFurCluster(
    headInner,
    0.25,
    -0.2,
    0.26,
    1.55,
    0,
    -0.58,
    [
      { r: 0.078, h: 0.17, bend: 0.04 },
      { r: 0.058, h: 0.14, ox: 0.05 },
    ],
    { stiffness: 142, damping: 9.8, fwdGain: -0.06, sideGain: 0.055, jumpGain: 0.07 }
  );

  // Chin beard lock hanging under muzzle
  addFurCluster(
    headInner,
    0,
    -0.23,
    0.36,
    2.65,
    0,
    0,
    [
      { r: 0.085, h: 0.18, bend: 0.04 },
      { r: 0.06, h: 0.14, ox: -0.05, tiltZ: 0.15 },
      { r: 0.06, h: 0.14, ox: 0.05, tiltZ: -0.15 },
    ],
    { stiffness: 138, damping: 9.5, fwdGain: -0.062, jumpGain: 0.075 }
  );

  // Top-of-head crown cowlick tufts (3 springy locks!)
  addFurCluster(
    headInner,
    0,
    0.38,
    0.05,
    -0.14,
    0,
    0,
    [
      { r: 0.095, h: 0.22, bend: -0.04 },
      { r: 0.07, h: 0.17, ox: -0.07, tiltZ: 0.26 },
      { r: 0.07, h: 0.17, ox: 0.07, tiltZ: -0.26 },
    ],
    { stiffness: 128, damping: 8.8, fwdGain: -0.072, sideGain: 0.068, jumpGain: 0.082, breezeAmp: 0.05 }
  );
  addFurCluster(
    headInner,
    0,
    0.33,
    -0.18,
    -0.55,
    0,
    0,
    [
      { r: 0.09, h: 0.2, bend: 0.04 },
      { r: 0.065, h: 0.15, ox: -0.06, tiltZ: 0.2 },
      { r: 0.065, h: 0.15, ox: 0.06, tiltZ: -0.2 },
    ],
    { stiffness: 136, damping: 9.2, fwdGain: -0.065, jumpGain: 0.078 }
  );

  // =========================================================================
  // 6. SIGNATURE ASYMMETRIC EARS (Tall upright +X ear, Floppy folded -X ear!)
  // =========================================================================
  // +X Ear (Viewer's Right when facing camera): Tall pointed Westie ear!
  const uprightEarGroup = new THREE.Group();
  uprightEarGroup.position.set(0.24, 0.3, 0.02);
  uprightEarGroup.rotation.set(0.05, -0.14, -0.14);
  headInner.add(uprightEarGroup);

  const uprightOuter = new THREE.Mesh(
    trackGeo(createFurTuftGeometry(0.155, 0.56, -0.03, 12)),
    whiteFurMat
  );
  uprightOuter.scale.set(1.0, 1.0, 0.56);
  uprightOuter.castShadow = true;
  uprightOuter.receiveShadow = true;
  uprightEarGroup.add(uprightOuter);

  const uprightInner = new THREE.Mesh(
    trackGeo(createFurTuftGeometry(0.092, 0.38, -0.02, 10)),
    innerEarPinkMat
  );
  uprightInner.scale.set(1.0, 1.0, 0.35);
  uprightInner.position.set(0, 0.06, 0.048);
  uprightEarGroup.add(uprightInner);

  // Furry rim tufts on upright ear + bouncy ear tip spring!
  addFurCluster(
    uprightEarGroup,
    0,
    0.46,
    0,
    0,
    0,
    0,
    [
      { r: 0.055, h: 0.15, bend: -0.02 },
      { r: 0.042, h: 0.11, ox: -0.03, tiltZ: 0.2 },
    ],
    { stiffness: 190, damping: 12, fwdGain: -0.065, sideGain: 0.065, jumpGain: 0.08 }
  );
  registerFurSpring(uprightEarGroup, {
    stiffness: 220,
    damping: 14,
    fwdGain: -0.045,
    sideGain: 0.042,
    jumpGain: 0.06,
    maxAngle: 0.34,
  });

  // -X Ear (Viewer's Left when facing camera): Soft two-segment FLOPPY ear!
  const floppyEarBase = new THREE.Group();
  floppyEarBase.position.set(-0.27, 0.27, 0.03);
  floppyEarBase.rotation.set(0.18, 0.12, 0.92); // Folds outward & downward!
  headInner.add(floppyEarBase);

  const floppyBaseMesh = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.115, 0.16, 8, 12)),
    whiteFurMat
  );
  floppyBaseMesh.scale.set(1.05, 1.0, 0.56);
  floppyBaseMesh.position.set(0, 0.11, 0);
  floppyBaseMesh.castShadow = true;
  floppyEarBase.add(floppyBaseMesh);

  // Secondary chained tip of the floppy ear for realistic cloth/ear lag!
  const floppyEarTip = new THREE.Group();
  floppyEarTip.position.set(0, 0.21, 0.01);
  floppyEarTip.rotation.set(0.14, 0, 0.95);
  floppyEarBase.add(floppyEarTip);

  const floppyTipOuter = new THREE.Mesh(
    trackGeo(createFurTuftGeometry(0.125, 0.3, 0.02, 12)),
    hairTuftMat
  );
  floppyTipOuter.scale.set(1.05, 1.0, 0.48);
  floppyTipOuter.castShadow = true;
  floppyEarTip.add(floppyTipOuter);

  const floppyTipInner = new THREE.Mesh(
    trackGeo(createFurTuftGeometry(0.075, 0.22, 0.01, 10)),
    innerEarPinkMat
  );
  floppyTipInner.scale.set(1.0, 1.0, 0.32);
  floppyTipInner.position.set(0, 0.03, 0.032);
  floppyEarTip.add(floppyTipInner);

  registerFurSpring(floppyEarBase, {
    stiffness: 112,
    damping: 7.4,
    fwdGain: -0.075,
    sideGain: 0.095,
    jumpGain: 0.13,
    turnGain: 0.16,
    breezeAmp: 0.05,
    maxAngle: 0.72,
  });
  registerFurSpring(floppyEarTip, {
    stiffness: 88,
    damping: 6.2,
    fwdGain: -0.095,
    sideGain: 0.115,
    jumpGain: 0.16,
    turnGain: 0.2,
    breezeAmp: 0.065,
    maxAngle: 0.85,
  });

  // =========================================================================
  // 7. SHARED NUBELLE RIG ACCESSORIES & RAINBOW / GRINCH COMPATIBILITY
  // =========================================================================
  const starAccessory = new THREE.Group();
  const cloudAccessory = new THREE.Group();
  const starEmissiveMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffe97d }));
  const cloudMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff }));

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
    trackGeo(new THREE.CylinderGeometry(0.03, 0.026, 0.68, 10)),
    rainbowBandMat
  );
  wandStick.position.y = 0.28;
  const wandStar = new THREE.Mesh(
    trackGeo(createStarGeometry(0.17, 0.08, 0.055, 0.015)),
    goldTrimMat
  );
  wandStar.position.y = 0.64;
  starWand.add(wandStick, wandStar);
  floatingHandGroup.add(starWand);

  const heartGlasses = new THREE.Group();
  heartGlasses.position.set(0, 0.085, 0.445);
  heartGlasses.visible = false;
  [-0.17, 0.17].forEach((gx) => {
    const lens = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.125, 0.125, 0.025, 14)),
      lensPinkMat
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(gx, 0, 0);
    heartGlasses.add(lens);
  });
  headInner.add(heartGlasses);

  const cloudBackpack = new THREE.Group();
  cloudBackpack.position.set(0, 0.85, -0.44);
  cloudBackpack.visible = false;
  const packCube = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.28, 14, 12)),
    cloudMat
  );
  packCube.scale.set(1.15, 0.95, 0.72);
  cloudBackpack.add(packCube);
  bodyGroup.add(cloudBackpack);

  const rainbowWings = new THREE.Group();
  rainbowWings.position.set(0, 0.98, -0.38);
  rainbowWings.visible = false;
  const wingPalette = [0xffa6c9, 0xffe488, 0xa8f0c6, 0x9ad8ff];
  [-1, 1].forEach((side) => {
    const wingSide = new THREE.Group();
    wingSide.position.set(side * 0.2, 0, 0);
    wingSide.rotation.y = side * -0.32;
    wingPalette.forEach((col, wi) => {
      const featherMat = trackMat(
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.38 })
      );
      const feather = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.065, 0.36 - wi * 0.06, 6, 8)),
        featherMat
      );
      feather.position.set(side * (0.24 - wi * 0.03), 0.16 - wi * 0.11, 0);
      feather.rotation.z = side * (1.2 - wi * 0.16);
      wingSide.add(feather);
    });
    rainbowWings.add(wingSide);
  });
  bodyGroup.add(rainbowWings);

  const starCrown = new THREE.Group();
  starCrown.position.set(0, 0.48, 0.12);
  starCrown.visible = false;
  const crownStar = new THREE.Mesh(
    trackGeo(createStarGeometry(0.16, 0.075, 0.055, 0.015)),
    goldTrimMat
  );
  starCrown.add(crownStar);
  headInner.add(starCrown);

  const themedHeadAccessories = buildThemedHeadAccessories({
    headGroup: headInner,
    headTopY: 0.42,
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
  tomatoRainbowBackpack.position.set(0, 0.85, -0.44);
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

  const rainbowTargetMats = [
    whiteFurMat,
    softUnderFurMat,
    hairTuftMat,
    bandanaMat,
  ];
  const rainbowEntries = rainbowTargetMats.map((mat, idx) => ({
    mat,
    baseColor: mat.color.clone(),
    baseEmissive: mat.emissive.clone(),
    baseEmissiveIntensity: mat.emissiveIntensity,
    offset: idx * 0.22,
  }));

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
          baseBodyScale.x * 0.88,
          baseBodyScale.y * 1.04,
          baseBodyScale.z * 0.84
        );
        whiteFurMat.color.setHex(0x6bd426);
        softUnderFurMat.color.setHex(0x52b018);
        hairTuftMat.color.setHex(0x7be833);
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
      tmpRainbowColor.setHSL(hue, 0.92, 0.64);
      tmpRainbowEmissive.setHSL((hue + 0.1) % 1, 0.95, 0.5);
      entry.mat.color.copy(entry.baseColor).lerp(tmpRainbowColor, strength * 0.82);
      entry.mat.emissive.copy(entry.baseEmissive).lerp(tmpRainbowEmissive, strength * 0.72);
      entry.mat.emissiveIntensity = Math.max(entry.baseEmissiveIntensity, 0.48 * strength);
    }
  };

  // =========================================================================
  // 8. ZERO-ALLOCATION SECOND-ORDER SPRING SOLVER FOR FUR & BANDANA PHYSICS
  // =========================================================================
  let prevInitialized = false;
  let prevX = 0;
  let prevY = 0;
  let prevZ = 0;
  let prevYaw = 0;
  let prevVy = 0;

  const updatePhysics = (dtRaw: number, elapsedSec: number, speedHint = 0) => {
    const dt = Math.min(Math.max(dtRaw, 0.001), 0.05);

    const px = root.position.x;
    const py = root.position.y;
    const pz = root.position.z;
    const pyaw = root.rotation.y;

    let localFwdVel = 0;
    let localSideVel = 0;
    let vy = 0;
    let landJolt = 0;
    let angVel = 0;

    if (!prevInitialized) {
      prevInitialized = true;
      prevX = px;
      prevY = py;
      prevZ = pz;
      prevYaw = pyaw;
    } else {
      const invDt = 1 / dt;
      const vx = (px - prevX) * invDt;
      vy = (py - prevY) * invDt;
      const vz = (pz - prevZ) * invDt;

      // Project world velocity onto Algodón's local +Z forward and +X right axes
      const sinY = Math.sin(pyaw);
      const cosY = Math.cos(pyaw);
      localFwdVel = THREE.MathUtils.clamp(vx * sinY + vz * cosY, -24, 24);
      localSideVel = THREE.MathUtils.clamp(vx * cosY - vz * sinY, -24, 24);

      // Detect sudden upward bounce on landing impact (prevVy < -2 -> now >= -0.5)
      if (prevVy < -1.8 && vy - prevVy > 2.2) {
        landJolt = Math.min(14, (vy - prevVy) * 0.8);
      }
      prevVy = vy;

      let dyaw = pyaw - prevYaw;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      angVel = THREE.MathUtils.clamp(dyaw * invDt, -12, 12);

      prevX = px;
      prevY = py;
      prevZ = pz;
      prevYaw = pyaw;
    }

    // Subtle synthetic breeze/trot impulse when moving in-place or previewing
    const speedMag = Math.max(Math.hypot(localFwdVel, localSideVel), speedHint * 5.2);
    const windPulse = Math.sin(elapsedSec * 3.1) * 0.45 + Math.sin(elapsedSec * 5.7) * 0.25;

    for (let i = 0; i < furSprings.length; i++) {
      const sp = furSprings[i];
      const breezeX =
        Math.sin(elapsedSec * 3.6 + sp.breezePhase) *
        sp.breezeAmp *
        (1 + speedMag * 0.28);
      const breezeZ =
        Math.cos(elapsedSec * 4.3 + sp.breezePhase * 1.3) *
        sp.breezeAmp *
        (0.85 + speedMag * 0.24);

      const targetRx =
        localFwdVel * sp.fwdGain -
        vy * sp.jumpGain +
        landJolt * sp.jumpGain * 1.2 +
        windPulse * 0.025 +
        breezeX;
      const targetRz =
        -localSideVel * sp.sideGain -
        angVel * sp.turnGain +
        breezeZ;

      const ax = (targetRx - sp.rx) * sp.stiffness - sp.vrx * sp.damping;
      const az = (targetRz - sp.rz) * sp.stiffness - sp.vrz * sp.damping;

      sp.vrx += ax * dt;
      sp.vrz += az * dt;
      sp.rx = THREE.MathUtils.clamp(sp.rx + sp.vrx * dt, -sp.maxAngle, sp.maxAngle);
      sp.rz = THREE.MathUtils.clamp(sp.rz + sp.vrz * dt, -sp.maxAngle, sp.maxAngle);

      sp.target.rotation.x = sp.restRx + sp.rx;
      sp.target.rotation.z = sp.restRz + sp.rz;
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
    updatePhysics,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
