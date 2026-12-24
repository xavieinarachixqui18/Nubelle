import * as THREE from 'three';

export interface ParkLobbySeat {
  index: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export const OXXO_PARK_CENTER = { x: 185.0, z: -21.0 };

export const OXXO_PARK_SEATS: ParkLobbySeat[] = [0, 1, 2, 3].map((i) => {
  const angle = Math.PI / 4 + i * (Math.PI / 2);
  const r = 1.92;
  const x = OXXO_PARK_CENTER.x + Math.cos(angle) * r;
  const z = OXXO_PARK_CENTER.z + Math.sin(angle) * r;
  const yaw = Math.atan2(OXXO_PARK_CENTER.x - x, OXXO_PARK_CENTER.z - z);
  return { index: i, x, y: 0.56, z, yaw };
});

export const OXXO_PARK_BOT_SPOTS = [
  { x: OXXO_PARK_CENTER.x - 3.65, z: OXXO_PARK_CENTER.z - 0.8, yaw: Math.PI / 2 },
  { x: OXXO_PARK_CENTER.x + 3.65, z: OXXO_PARK_CENTER.z - 0.8, yaw: -Math.PI / 2 },
  { x: OXXO_PARK_CENTER.x, z: OXXO_PARK_CENTER.z - 3.7, yaw: 0 },
];

function createParkSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff5fa';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#d94884';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.fillStyle = '#b82568';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PARQUE MULTIJUGADOR', 256, 62);
  ctx.fillStyle = '#1f7a44';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Siéntate para jugar · Máx 4 + 2 Bots', 256, 114);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createUmbrellaStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const colors = ['#ff7fa8', '#fff8f2', '#ffe066', '#fff8f2', '#70c8ff', '#fff8f2', '#9bf0b8', '#fff8f2'];
  const w = c.width / colors.length;
  colors.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(i * w, 0, w + 1, c.height);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export interface OxxoParkCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function buildOxxoParkLobby(params: {
  parent: THREE.Group;
  oxxoOriginX: number;
  oxxoOriginZ: number;
  colliders: OxxoParkCollider[];
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  maxAnisotropy: number;
}) {
  const {
    parent,
    oxxoOriginX,
    oxxoOriginZ,
    colliders,
    trackGeo,
    trackMat,
    trackTex,
    maxAnisotropy,
  } = params;

  const lx = OXXO_PARK_CENTER.x - oxxoOriginX;
  const lz = OXXO_PARK_CENTER.z - oxxoOriginZ;
  const group = new THREE.Group();
  group.position.set(lx, 0, lz);
  parent.add(group);

  const grassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x62cc72, roughness: 0.92 }));
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6e6d8, roughness: 0.8 }));
  const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.72 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc28144, roughness: 0.65 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x734522, roughness: 0.78 }));
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4250, metalness: 0.72, roughness: 0.34 })
  );
  const cushionColors = [0xff82b0, 0x70c8ff, 0xffe066, 0x7ee69b];
  const umbrellaTex = trackTex(createUmbrellaStripeTexture(maxAnisotropy));
  const umbrellaMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: umbrellaTex,
      roughness: 0.55,
      side: THREE.DoubleSide,
    })
  );
  const bulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5c0,
      emissive: 0xffd266,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );

  // Lush circular grass lawn border + stone patio disc
  const lawn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(6.6, 6.9, 0.08, 32)),
    grassMat
  );
  lawn.position.y = 0.04;
  lawn.receiveShadow = true;
  group.add(lawn);

  const patio = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(5.1, 5.25, 0.14, 28)),
    stoneMat
  );
  patio.position.y = 0.07;
  patio.receiveShadow = true;
  group.add(patio);

  const patioRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(5.15, 0.12, 8, 32)),
    rimMat
  );
  patioRim.rotation.x = Math.PI / 2;
  patioRim.position.y = 0.12;
  group.add(patioRim);

  // Cute decorative flower bushes around the lawn perimeter
  const petalPalette = [0xff7fa8, 0xffe066, 0x70c8ff, 0xc599ff];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    if (Math.abs(Math.cos(a)) < 0.3 && Math.sin(a) < 0) continue; // keep entrance open toward OXXO!
    const fx = Math.cos(a) * 5.85;
    const fz = Math.sin(a) * 5.85;
    const bush = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.45, 10, 8)),
      grassMat
    );
    bush.scale.set(1.15, 0.72, 1.15);
    bush.position.set(fx, 0.28, fz);
    group.add(bush);
    const flower = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.14, 8, 6)),
      trackMat(new THREE.MeshStandardMaterial({ color: petalPalette[i % 4], roughness: 0.5 }))
    );
    flower.position.set(fx + Math.cos(a * 3) * 0.16, 0.52, fz + Math.sin(a * 3) * 0.16);
    group.add(flower);
  }

  // Round lobby table (pedestal + solid top)
  const tableBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.65, 0.78, 0.14, 18)),
    metalMat
  );
  tableBase.position.y = 0.2;
  const tableStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 0.85, 12)),
    metalMat
  );
  tableStem.position.y = 0.62;
  const tableTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.22, 1.18, 0.14, 24)),
    woodMat
  );
  tableTop.position.y = 1.06;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.21, 0.04, 8, 28)),
    darkWoodMat
  );
  tableRim.rotation.x = Math.PI / 2;
  tableRim.position.y = 1.06;
  group.add(tableBase, tableStem, tableTop, tableRim);

  // Small table center collider so players walk around the table
  colliders.push({
    minX: OXXO_PARK_CENTER.x - 0.9,
    maxX: OXXO_PARK_CENTER.x + 0.9,
    minZ: OXXO_PARK_CENTER.z - 0.9,
    maxZ: OXXO_PARK_CENTER.z + 0.9,
  });

  // Grand Umbrella (sombrilla) covering the ENTIRE table + all 4 chairs + beyond!
  const pole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.095, 3.85, 12)),
    metalMat
  );
  pole.position.y = 2.95;
  pole.castShadow = true;
  const canopy = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(4.05, 1.35, 16, 1, true)),
    umbrellaMat
  );
  canopy.position.y = 4.45;
  canopy.castShadow = true;
  const canopyCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.22, 10, 8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffcb05, metalness: 0.5, roughness: 0.3 }))
  );
  canopyCap.position.y = 5.18;
  // Scalloped hanging valance rim around the umbrella
  const valance = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.04, 4.08, 0.32, 16, 1, true)),
    umbrellaMat
  );
  valance.position.y = 3.68;
  group.add(pole, canopy, canopyCap, valance);

  // Cozy warm glowing string bulbs underneath the umbrella canopy
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bx = Math.cos(a) * 2.9;
    const bz = Math.sin(a) * 2.9;
    const bulb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.095, 8, 6)),
      bulbMat
    );
    bulb.position.set(bx, 3.82, bz);
    group.add(bulb);
  }

  // 4 Lobby Chairs symmetrically around the round table
  OXXO_PARK_SEATS.forEach((seat, idx) => {
    const cx = seat.x - OXXO_PARK_CENTER.x;
    const cz = seat.z - OXXO_PARK_CENTER.z;
    const chair = new THREE.Group();
    chair.position.set(cx, 0.14, cz);
    chair.rotation.y = seat.yaw;

    const seatPlank = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.68, 0.1, 0.64)),
      woodMat
    );
    seatPlank.position.y = 0.44;
    seatPlank.castShadow = true;
    const cushion = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.58, 0.08, 0.54)),
      trackMat(new THREE.MeshStandardMaterial({ color: cushionColors[idx % 4], roughness: 0.62 }))
    );
    cushion.position.y = 0.51;
    const backRest = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.68, 0.56, 0.09)),
      darkWoodMat
    );
    backRest.position.set(0, 0.78, -0.28);
    backRest.castShadow = true;

    for (const sx of [-0.26, 0.26]) {
      for (const sz of [-0.24, 0.24]) {
        const leg = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.04, 0.036, 0.44, 6)),
          metalMat
        );
        leg.position.set(sx, 0.22, sz);
        chair.add(leg);
      }
    }
    chair.add(seatPlank, cushion, backRest);
    group.add(chair);
  });

  // 2 Bot Waiting Pads (Robotina & Alfa-5 pads beside the patio)
  OXXO_PARK_BOT_SPOTS.forEach((spot, i) => {
    const px = spot.x - OXXO_PARK_CENTER.x;
    const pz = spot.z - OXXO_PARK_CENTER.z;
    const pad = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.62, 0.72, 0.1, 16)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: i === 0 ? 0x9aa1ac : 0x7e8794,
          metalness: 0.72,
          roughness: 0.3,
        })
      )
    );
    pad.position.set(px, 0.16, pz);
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.56, 0.035, 6, 18)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38e8ff,
          emissive: 0x00b8d4,
          emissiveIntensity: 0.85,
          roughness: 0.2,
        })
      )
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(px, 0.22, pz);
    group.add(pad, ring);
  });

  // Wooden "PARQUE MULTIJUGADOR" welcome signpost facing OXXO entrance
  const signPost = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 2.35, 8)),
    darkWoodMat
  );
  signPost.position.set(-4.3, 1.18, -3.5);
  const signTex = trackTex(createParkSignTexture(maxAnisotropy));
  const signBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.9, 0.92, 0.14)),
    trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.38 }))
  );
  signBoard.position.set(-4.3, 2.32, -3.5);
  signBoard.rotation.y = 0.25;
  group.add(signPost, signBoard);

  return { group };
}
