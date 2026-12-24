import * as THREE from 'three';
import { SCREAM_ARENA } from './schoolMapData';

export interface ScreamArenaSystem {
  group: THREE.Group;
  update: (elapsed: number) => void;
  dispose: () => void;
}

interface BuildScreamArenaDeps {
  maxAnisotropy: number;
}

function createCobbleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1b1d24';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle moonlight damp moss & dark earth
  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const r = 4 + (i % 7) * 2;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(34,54,42,0.28)' : 'rgba(42,45,56,0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cobblestone / worn flagstone grid
  const rows = 8;
  const cols = 6;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * cw + off + 3;
      const by = r * rh + 3;
      const bw = cw - 6;
      const bh = rh - 6;
      const v = 38 + ((r * 13 + c * 29) & 15);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 8})`;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = 'rgba(115, 130, 165, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createClapperboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#14151a';
  ctx.fillRect(0, 0, 512, 192);

  // Diagonal white/black cinema clap stripes on top
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 512, 46);
  ctx.clip();
  for (let i = -2; i < 14; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f4f4f8' : '#14151a';
    ctx.beginPath();
    ctx.moveTo(i * 48, 0);
    ctx.lineTo(i * 48 + 30, 0);
    ctx.lineTo(i * 48 + 10, 46);
    ctx.lineTo(i * 48 - 20, 46);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = '#ff385c';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 52, 500, 134);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SET DE TERROR · ESCENA 66', 256, 114);
  ctx.fillStyle = '#ffccd5';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('CEMENTERIO DEL SCREAM  ·  TOMA FINAL', 256, 158);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

/**
 * Giant 2x isolated Haunted Cemetery / Horror Movie Set Arena for Scream minigame.
 * Built with InstancedMesh for gravestones, fence posts, and dead trees to stay fast on mobile/Snapdragon.
 */
export function buildScreamArena(deps: BuildScreamArenaDeps): ScreamArenaSystem {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const tTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const { cx, cz, width, depth } = SCREAM_ARENA;
  const hw = width * 0.5;
  const hd = depth * 0.5;

  // Ground: damp moonlit cemetery cobblestones + outer dark turf skirt
  const cobbleTex = tTex(createCobbleTexture(deps.maxAnisotropy));
  const groundMat = tMat(
    new THREE.MeshStandardMaterial({
      map: cobbleTex,
      roughness: 0.92,
      metalness: 0.06,
      color: 0x9aa4bd,
    })
  );
  const ground = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(width + 8, depth + 8)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cx, 0, cz);
  ground.receiveShadow = true;
  group.add(ground);

  const outerSkirtMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x101319,
      roughness: 0.98,
      metalness: 0.02,
    })
  );
  const outerSkirt = new THREE.Mesh(tGeo(new THREE.RingGeometry(Math.max(hw, hd) + 2, Math.max(hw, hd) + 95, 24)), outerSkirtMat);
  outerSkirt.rotation.x = -Math.PI / 2;
  outerSkirt.position.set(cx, -0.04, cz);
  group.add(outerSkirt);

  // Subtle cross-shaped dirt/stone film-set walkways leading to center crypt circle
  const pathMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b3f4f,
      roughness: 0.9,
      metalness: 0.04,
    })
  );
  const pathEW = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(width - 4, 8)), pathMat);
  pathEW.rotation.x = -Math.PI / 2;
  pathEW.position.set(cx, 0.02, cz);
  const pathNS = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(8, depth - 4)), pathMat);
  pathNS.rotation.x = -Math.PI / 2;
  pathNS.position.set(cx, 0.02, cz);
  const centerCircle = new THREE.Mesh(tGeo(new THREE.CircleGeometry(10.5, 28)), pathMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.set(cx, 0.03, cz);
  group.add(pathEW, pathNS, centerCircle);

  // Crimson chalk/ritual ring on the center stone circle for strong spatial read
  const ringMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0x991b33,
      transparent: true,
      opacity: 0.52,
    })
  );
  const centerRing = new THREE.Mesh(tGeo(new THREE.RingGeometry(9.6, 10.2, 32)), ringMat);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.set(cx, 0.04, cz);
  group.add(centerRing);

  // Moonlit backdrop dome + giant glowing harvest moon
  const skyDomeMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0x101324,
      side: THREE.BackSide,
      fog: false,
    })
  );
  const skyDome = new THREE.Mesh(tGeo(new THREE.SphereGeometry(210, 20, 14)), skyDomeMat);
  skyDome.position.set(cx, 0, cz);
  group.add(skyDome);

  const moonMat = tMat(new THREE.MeshBasicMaterial({ color: 0xe6ecff, fog: false }));
  const moonHaloMat = tMat(
    new THREE.MeshBasicMaterial({ color: 0x6b7fb8, transparent: true, opacity: 0.25, fog: false })
  );
  const moon = new THREE.Mesh(tGeo(new THREE.SphereGeometry(14, 18, 16)), moonMat);
  moon.position.set(cx - 58, 72, cz - 110);
  const moonHalo = new THREE.Mesh(tGeo(new THREE.SphereGeometry(21, 16, 14)), moonHaloMat);
  moonHalo.position.copy(moon.position);
  group.add(moon, moonHalo);

  // Wrought-iron perimeter fence posts & horizontal rails (InstancedMesh)
  const fenceMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x222630,
      roughness: 0.52,
      metalness: 0.68,
    })
  );
  const pillarMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x454a57,
      roughness: 0.92,
      metalness: 0.08,
    })
  );
  const postPositions: Array<[number, number]> = [];
  for (let x = -hw; x <= hw; x += 6.4) {
    postPositions.push([cx + x, cz - hd]);
    postPositions.push([cx + x, cz + hd]);
  }
  for (let z = -hd + 6.4; z <= hd - 6.4; z += 6.4) {
    postPositions.push([cx - hw, cz + z]);
    postPositions.push([cx + hw, cz + z]);
  }
  const postGeo = tGeo(new THREE.BoxGeometry(0.45, 5.2, 0.45));
  const postInst = new THREE.InstancedMesh(postGeo, fenceMat, postPositions.length);
  const dummy = new THREE.Object3D();
  postPositions.forEach(([px, pz], i) => {
    dummy.position.set(px, 2.6, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postInst.setMatrixAt(i, dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  group.add(postInst);

  // Top iron rails around perimeter
  const railGeoEW = tGeo(new THREE.BoxGeometry(width + 0.6, 0.25, 0.28));
  const railGeoNS = tGeo(new THREE.BoxGeometry(0.28, 0.25, depth + 0.6));
  const railN = new THREE.Mesh(railGeoEW, fenceMat);
  railN.position.set(cx, 4.4, cz - hd);
  const railS = new THREE.Mesh(railGeoEW, fenceMat);
  railS.position.set(cx, 4.4, cz + hd);
  const railW = new THREE.Mesh(railGeoNS, fenceMat);
  railW.position.set(cx - hw, 4.4, cz);
  const railE = new THREE.Mesh(railGeoNS, fenceMat);
  railE.position.set(cx + hw, 4.4, cz);
  const railLowN = new THREE.Mesh(railGeoEW, fenceMat);
  railLowN.position.set(cx, 1.8, cz - hd);
  const railLowS = new THREE.Mesh(railGeoEW, fenceMat);
  railLowS.position.set(cx, 1.8, cz + hd);
  const railLowW = new THREE.Mesh(railGeoNS, fenceMat);
  railLowW.position.set(cx - hw, 1.8, cz);
  const railLowE = new THREE.Mesh(railGeoNS, fenceMat);
  railLowE.position.set(cx + hw, 1.8, cz);
  group.add(railN, railS, railW, railE, railLowN, railLowS, railLowW, railLowE);

  // Stone corner & gate pillars
  const cornerPillarGeo = tGeo(new THREE.BoxGeometry(2.4, 7.6, 2.4));
  [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
    [-11, -hd],
    [11, -hd],
  ].forEach(([dx, dz]) => {
    const p = new THREE.Mesh(cornerPillarGeo, pillarMat);
    p.position.set(cx + dx, 3.8, cz + dz);
    group.add(p);
  });

  // Cinema Set Clapperboard Archway on the North Gate!
  const clapperTex = tTex(createClapperboardTexture(deps.maxAnisotropy));
  const signMesh = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(26, 7.6, 0.9)),
    tMat(new THREE.MeshBasicMaterial({ map: clapperTex }))
  );
  signMesh.position.set(cx, 10.6, cz - hd);
  group.add(signMesh);

  // Mausoleum facade outside the North-West corner for strong haunted cemetery silhouette
  const cryptMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x3b3d4a, roughness: 0.9, metalness: 0.05 })
  );
  const cryptRoofMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x242630, roughness: 0.85, metalness: 0.1 })
  );
  const mausoleum = new THREE.Group();
  mausoleum.position.set(cx - 28, 0, cz - hd - 10);
  const mBody = new THREE.Mesh(tGeo(new THREE.BoxGeometry(18, 12, 12)), cryptMat);
  mBody.position.y = 6;
  const mRoof = new THREE.Mesh(tGeo(new THREE.ConeGeometry(13.5, 6.5, 4)), cryptRoofMat);
  mRoof.position.y = 15.2;
  mRoof.rotation.y = Math.PI / 4;
  const mDoor = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(4.2, 6.5, 0.5)),
    tMat(new THREE.MeshBasicMaterial({ color: 0x0b0c12 }))
  );
  mDoor.position.set(0, 3.25, 6.1);
  mausoleum.add(mBody, mRoof, mDoor);
  group.add(mausoleum);

  // Studio Movie Set Floodlight Towers around the 4 corners (no dynamic lights per tower — emissive glare + subtle cones)
  const trussMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x2d3038, roughness: 0.45, metalness: 0.72 })
  );
  const bulbMat = tMat(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  const coneMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0xdce7ff,
      transparent: true,
      opacity: 0.055,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const towerSpots: Array<[number, number]> = [
    [cx - hw - 4, cz - hd - 4],
    [cx + hw + 4, cz - hd - 4],
    [cx - hw - 4, cz + hd + 4],
    [cx + hw + 4, cz + hd + 4],
  ];
  const towerBeams: THREE.Mesh[] = [];
  towerSpots.forEach(([tx, tz]) => {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);
    tower.lookAt(cx, 0, cz);
    const pole = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.45, 0.7, 24, 8)), trussMat);
    pole.position.y = 12;
    const head = new THREE.Mesh(tGeo(new THREE.BoxGeometry(5.6, 2.2, 1.4)), trussMat);
    head.position.set(0, 23.6, 0.5);
    const lamp = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(4.8, 1.5)), bulbMat);
    lamp.position.set(0, 23.6, 1.24);
    const beam = new THREE.Mesh(tGeo(new THREE.ConeGeometry(16, 46, 12, 1, true)), coneMat);
    beam.position.set(0, 12, 22);
    beam.rotation.x = -Math.PI / 2 + 0.45;
    tower.add(pole, head, lamp, beam);
    group.add(tower);
    towerBeams.push(beam);
  });

  // Scattered Haunted Gravestones OUTSIDE the perimeter (so they frame the arena richly without blocking running!)
  // plus a handful of low visual marker stones along the far outer border
  const stoneMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x5c6270, roughness: 0.92, metalness: 0.04 })
  );
  const graveSpots: Array<{ x: number; z: number; rotY: number; tilt: number; sc: number }> = [];
  for (let i = 0; i < 64; i++) {
    const side = i % 4;
    let gx = cx;
    let gz = cz;
    const off = ((i * 37) % 100) / 100;
    const band = 5.5 + ((i * 19) % 16);
    if (side === 0) {
      gx = cx + (off - 0.5) * (width + 24);
      gz = cz - hd - band;
    } else if (side === 1) {
      gx = cx + (off - 0.5) * (width + 24);
      gz = cz + hd + band;
    } else if (side === 2) {
      gx = cx - hw - band;
      gz = cz + (off - 0.5) * (depth + 20);
    } else {
      gx = cx + hw + band;
      gz = cz + (off - 0.5) * (depth + 20);
    }
    graveSpots.push({
      x: gx,
      z: gz,
      rotY: ((i * 53) % 314) / 100 - 1.57,
      tilt: ((i * 17) % 24 - 12) * 0.015,
      sc: 0.9 + (i % 5) * 0.16,
    });
  }
  const graveGeo = tGeo(new THREE.BoxGeometry(1.9, 3.3, 0.55));
  const graveInst = new THREE.InstancedMesh(graveGeo, stoneMat, graveSpots.length);
  graveSpots.forEach((gs, i) => {
    dummy.position.set(gs.x, 1.5 * gs.sc, gs.z);
    dummy.rotation.set(0, gs.rotY, gs.tilt);
    dummy.scale.set(gs.sc, gs.sc, gs.sc);
    dummy.updateMatrix();
    graveInst.setMatrixAt(i, dummy.matrix);
  });
  graveInst.instanceMatrix.needsUpdate = true;
  group.add(graveInst);

  // Gnarled dead trees framing the outer cemetery perimeter (InstancedMesh trunks + crowns)
  const barkMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x261f21, roughness: 0.96, metalness: 0.02 })
  );
  const treeCount = 24;
  const trunkGeo = tGeo(new THREE.CylinderGeometry(0.45, 1.15, 12, 7));
  const branchGeo = tGeo(new THREE.CylinderGeometry(0.18, 0.42, 6.2, 6));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, barkMat, treeCount);
  const branchInst = new THREE.InstancedMesh(branchGeo, barkMat, treeCount);
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2;
    const rx = hw + 18 + (i % 3) * 7;
    const rz = hd + 18 + ((i + 1) % 3) * 6;
    const tx = cx + Math.cos(a) * rx;
    const tz = cz + Math.sin(a) * rz;
    const sc = 0.85 + (i % 4) * 0.25;
    dummy.position.set(tx, 6 * sc, tz);
    dummy.rotation.set(0, a, ((i % 3) - 1) * 0.08);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx + Math.cos(a + 0.6) * 1.4, 9.2 * sc, tz + Math.sin(a + 0.6) * 1.4);
    dummy.rotation.set(0.7, a + 0.6, 0.45);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    branchInst.setMatrixAt(i, dummy.matrix);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  branchInst.instanceMatrix.needsUpdate = true;
  group.add(trunkInst, branchInst);

  // Flickering wrought-iron cemetery lanterns along the interior edge
  const lanternGlowMat = tMat(
    new THREE.MeshBasicMaterial({ color: 0xffb347 })
  );
  const lanternMeshes: THREE.Mesh[] = [];
  const lanternSpots: Array<[number, number]> = [
    [cx - hw + 2.5, cz - hd + 2.5],
    [cx + hw - 2.5, cz - hd + 2.5],
    [cx - hw + 2.5, cz + hd - 2.5],
    [cx + hw - 2.5, cz + hd - 2.5],
    [cx - 22, cz - hd + 2.5],
    [cx + 22, cz - hd + 2.5],
    [cx - 22, cz + hd - 2.5],
    [cx + 22, cz + hd - 2.5],
  ];
  const lPoleGeo = tGeo(new THREE.CylinderGeometry(0.16, 0.22, 5.2, 6));
  const lBulbGeo = tGeo(new THREE.OctahedronGeometry(0.55, 0));
  lanternSpots.forEach(([lx, lz]) => {
    const lPole = new THREE.Mesh(lPoleGeo, fenceMat);
    lPole.position.set(lx, 2.6, lz);
    const lBulb = new THREE.Mesh(lBulbGeo, lanternGlowMat);
    lBulb.position.set(lx, 5.5, lz);
    group.add(lPole, lBulb);
    lanternMeshes.push(lBulb);
  });

  // Vintage movie camera silhouettes on tripods near the South border
  const camTripodSpots: Array<[number, number]> = [
    [cx - 18, cz + hd + 6],
    [cx + 18, cz + hd + 6],
  ];
  camTripodSpots.forEach(([tx, tz]) => {
    const camGroup = new THREE.Group();
    camGroup.position.set(tx, 0, tz);
    camGroup.lookAt(cx, 2, cz);
    const stand = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.25, 0.9, 3.8, 6)), trussMat);
    stand.position.y = 1.9;
    const body = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.8, 1.4, 2.6)), trussMat);
    body.position.set(0, 4.3, 0);
    const reelA = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.75, 0.75, 0.4, 10)), fenceMat);
    reelA.rotation.z = Math.PI / 2;
    reelA.position.set(0, 5.5, -0.5);
    const reelB = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.75, 0.75, 0.4, 10)), fenceMat);
    reelB.rotation.z = Math.PI / 2;
    reelB.position.set(0, 5.5, 0.8);
    const recDot = new THREE.Mesh(
      tGeo(new THREE.SphereGeometry(0.22, 8, 8)),
      tMat(new THREE.MeshBasicMaterial({ color: 0xff2233 }))
    );
    recDot.position.set(0.95, 4.7, 0.8);
    camGroup.add(stand, body, reelA, reelB, recDot);
    group.add(camGroup);
  });

  // Low rolling ground fog wisps around perimeter (lightweight transparent quads)
  const fogMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0x627091,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    })
  );
  const fogBanks: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }> = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fx = cx + Math.cos(a) * (hw + 6);
    const fz = cz + Math.sin(a) * (hd + 6);
    const fMesh = new THREE.Mesh(tGeo(new THREE.CircleGeometry(18, 10)), fogMat);
    fMesh.rotation.x = -Math.PI / 2;
    fMesh.position.set(fx, 0.35 + (i % 2) * 0.25, fz);
    group.add(fMesh);
    fogBanks.push({ mesh: fMesh, baseX: fx, baseZ: fz, phase: i * 0.9 });
  }

  return {
    group,
    update: (elapsed: number) => {
      for (let i = 0; i < lanternMeshes.length; i++) {
        const sc = 0.88 + Math.sin(elapsed * 9.5 + i * 2.1) * 0.14;
        lanternMeshes[i].scale.setScalar(sc);
      }
      for (let i = 0; i < fogBanks.length; i++) {
        const fb = fogBanks[i];
        fb.mesh.position.x = fb.baseX + Math.sin(elapsed * 0.25 + fb.phase) * 4.5;
        fb.mesh.position.z = fb.baseZ + Math.cos(elapsed * 0.22 + fb.phase) * 3.5;
      }
      for (let i = 0; i < towerBeams.length; i++) {
        towerBeams[i].rotation.y = Math.sin(elapsed * 0.45 + i * 1.6) * 0.12;
      }
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
