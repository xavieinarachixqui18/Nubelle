import * as THREE from 'three';
import { AABB, KART_TRACK_ARENA } from './schoolMapData';

export interface KartTrackDeps {
  group: THREE.Group;
  colliders: AABB[];
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  addDarkEdges: (mesh: THREE.Mesh, thresholdAngle?: number) => void;
  woodMat: THREE.Material;
  maxAnisotropy: number;
}

export interface MouthKartRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Mesh[];
  exhaustFlames: THREE.Mesh[];
  mouthJaw: THREE.Group;
  dispose?: () => void;
}

export interface TurboPadSpec {
  x: number;
  z: number;
  radius: number;
}

export interface KartTrackSystem {
  curve: THREE.CatmullRomCurve3;
  trackWidth: number;
  turboPads: TurboPadSpec[];
  getStartTransform: (slotIndex: 0 | 1) => { x: number; z: number; yaw: number };
  sampleProgressAt: (x: number, z: number) => {
    t: number;
    distToCenter: number;
    closestX: number;
    closestZ: number;
    tangentX: number;
    tangentZ: number;
  };
  update: (elapsed: number) => void;
}

function createRedAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Rich crimson-red asphalt base ("de color asfalto a color rojo")
  ctx.fillStyle = '#9e1f2c';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt mineral grain
  for (let i = 0; i < 650; i++) {
    const x = (i * 137 + 23) % 512;
    const y = (i * 211 + 41) % 512;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(65, 8, 14, 0.25)' : 'rgba(255, 180, 190, 0.12)';
    ctx.fillRect(x, y, 3, 3);
  }

  // White racing borders along U (left/right edges of track width)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 22, 512);
  ctx.fillRect(490, 0, 22, 512);

  // Dashed center line
  ctx.fillStyle = '#ffe9ee';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(250, y, 12, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createCheckeredTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const sq = 16;
  for (let y = 0; y < 64; y += sq) {
    for (let x = 0; x < 256; x += sq) {
      ctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#ffffff' : '#1b1724';
      ctx.fillRect(x, y, sq, sq);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createRaceBannerTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#6e0d1c';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ffd54f';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Pixelify Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('META · PISTA BOCAS (3 VUELTAS)', 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createScoldBubbleTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff5f5';
  ctx.fillRect(4, 4, 152, 88);
  ctx.strokeStyle = '#c81e32';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 152, 88);
  ctx.fillStyle = '#c81e32';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¡NO CORRAS!', 80, 48);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export function buildMouthKartRig(
  variant: 'crimson' | 'pink' | 'purple' | 'teal' = 'crimson'
): MouthKartRig {
  const palettes: Record<
    string,
    { lip: number; accent: number; tongue: number; flame: number }
  > = {
    crimson: { lip: 0xe62942, accent: 0xffd24d, tongue: 0xff6b95, flame: 0xff8c1a },
    pink: { lip: 0xf54e96, accent: 0x7ae2ff, tongue: 0xff9ec2, flame: 0x4de8ff },
    purple: { lip: 0x8f3ee6, accent: 0xffe066, tongue: 0xff70a6, flame: 0xc26bff },
    teal: { lip: 0x1eb8a6, accent: 0xffd24d, tongue: 0xff6b8b, flame: 0x5effb8 },
  };
  const pal = palettes[variant] || palettes.crimson;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T) => {
    mats.push(m);
    return m;
  };

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const lipMat = tm(new THREE.MeshStandardMaterial({ color: pal.lip, roughness: 0.3 }));
  const insideMouthMat = tm(
    new THREE.MeshStandardMaterial({ color: 0x2b0814, roughness: 0.72 })
  );
  const tongueMat = tm(
    new THREE.MeshStandardMaterial({ color: pal.tongue, roughness: 0.45 })
  );
  const toothMat = tm(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
  );
  const tireMat = tm(
    new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: 0.78 })
  );
  const rimMat = tm(
    new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.25, metalness: 0.35 })
  );
  const chromeMat = tm(
    new THREE.MeshStandardMaterial({ color: 0xd9e2ec, roughness: 0.25, metalness: 0.75 })
  );
  const flameMat = tm(
    new THREE.MeshBasicMaterial({ color: pal.flame, transparent: true, opacity: 0.92 })
  );

  // Lower jaw / chassis tray
  const lowerChassis = new THREE.Mesh(
    tg(new THREE.BoxGeometry(1.75, 0.36, 2.55)),
    lipMat
  );
  lowerChassis.position.set(0, 0.38, 0);
  lowerChassis.castShadow = true;
  bodyGroup.add(lowerChassis);

  // Inner dark mouth floor
  const mouthFloor = new THREE.Mesh(
    tg(new THREE.BoxGeometry(1.42, 0.14, 1.95)),
    insideMouthMat
  );
  mouthFloor.position.set(0, 0.56, 0.2);
  bodyGroup.add(mouthFloor);

  // Lolling red/pink tongue sticking out front hood
  const tongue = new THREE.Mesh(
    tg(new THREE.BoxGeometry(0.95, 0.12, 1.35)),
    tongueMat
  );
  tongue.position.set(0, 0.58, 0.96);
  tongue.rotation.x = 0.12;
  bodyGroup.add(tongue);

  // Upper Jaw Arch (sculpted Mario Kart chomp mouth snout!)
  const mouthJaw = new THREE.Group();
  mouthJaw.position.set(0, 0.64, -0.15);
  bodyGroup.add(mouthJaw);

  const upperHood = new THREE.Mesh(
    tg(new THREE.BoxGeometry(1.72, 0.34, 1.48)),
    lipMat
  );
  upperHood.position.set(0, 0.42, 0.72);
  upperHood.rotation.x = -0.16;
  upperHood.castShadow = true;
  mouthJaw.add(upperHood);

  // Side cheek pillars connecting upper & lower mouth
  [-0.72, 0.72].forEach((cx) => {
    const cheek = new THREE.Mesh(
      tg(new THREE.BoxGeometry(0.28, 0.54, 1.1)),
      lipMat
    );
    cheek.position.set(cx, 0.22, 0.48);
    mouthJaw.add(cheek);
  });

  // Glossy white upper & lower teeth!
  const toothGeo = tg(new THREE.ConeGeometry(0.11, 0.22, 4));
  for (let i = -1.5; i <= 1.5; i += 1) {
    const uTooth = new THREE.Mesh(toothGeo, toothMat);
    uTooth.rotation.x = Math.PI;
    uTooth.position.set(i * 0.36, 0.22, 1.38);
    mouthJaw.add(uTooth);

    const lTooth = new THREE.Mesh(toothGeo, toothMat);
    lTooth.position.set(i * 0.36, 0.62, 1.24);
    bodyGroup.add(lTooth);
  }

  // Expressive Mario-Kart eyes perched above upper mouth lip
  const eyeWhiteGeo = tg(new THREE.SphereGeometry(0.2, 10, 10));
  const pupilGeo = tg(new THREE.SphereGeometry(0.09, 8, 8));
  [-0.44, 0.44].forEach((ex) => {
    const ew = new THREE.Mesh(eyeWhiteGeo, toothMat);
    ew.position.set(ex, 0.64, 0.96);
    mouthJaw.add(ew);
    const ep = new THREE.Mesh(pupilGeo, tireMat);
    ep.position.set(ex, 0.66, 1.12);
    mouthJaw.add(ep);
  });

  // Driver seat backrest & steering wheel
  const seatBack = new THREE.Mesh(
    tg(new THREE.BoxGeometry(0.95, 0.78, 0.22)),
    rimMat
  );
  seatBack.position.set(0, 0.85, -0.85);
  bodyGroup.add(seatBack);

  const steeringPole = new THREE.Mesh(
    tg(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 8)),
    chromeMat
  );
  steeringPole.rotation.x = -0.55;
  steeringPole.position.set(0, 0.84, 0.24);
  bodyGroup.add(steeringPole);

  const steeringWheel = new THREE.Mesh(
    tg(new THREE.TorusGeometry(0.19, 0.04, 8, 16)),
    tireMat
  );
  steeringWheel.position.set(0, 0.98, 0.14);
  steeringWheel.rotation.x = 0.72;
  bodyGroup.add(steeringWheel);

  // 4 Wide Kart Tires
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = tg(new THREE.CylinderGeometry(0.36, 0.36, 0.32, 14));
  const hubGeo = tg(new THREE.CylinderGeometry(0.18, 0.18, 0.35, 10));
  const wheelCoords: [number, number][] = [
    [-0.96, 0.88],
    [0.96, 0.88],
    [-0.98, -0.84],
    [0.98, -0.84],
  ];
  wheelCoords.forEach(([wx, wz]) => {
    const wMesh = new THREE.Mesh(wheelGeo, tireMat);
    wMesh.rotation.z = Math.PI / 2;
    wMesh.position.set(wx, 0.36, wz);
    wMesh.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, rimMat);
    wMesh.add(hub);
    bodyGroup.add(wMesh);
    wheels.push(wMesh);
  });

  // Dual Chrome Exhaust Pipes + Turbo Flame Cones
  const exhaustFlames: THREE.Mesh[] = [];
  const pipeGeo = tg(new THREE.CylinderGeometry(0.1, 0.12, 0.65, 10));
  const flameGeo = tg(new THREE.ConeGeometry(0.16, 0.72, 8));
  [-0.45, 0.45].forEach((px) => {
    const pipe = new THREE.Mesh(pipeGeo, chromeMat);
    pipe.rotation.x = Math.PI / 2.6;
    pipe.position.set(px, 0.68, -1.24);
    bodyGroup.add(pipe);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.rotation.x = -Math.PI / 2.6;
    flame.position.set(px, 0.76, -1.65);
    flame.visible = false;
    bodyGroup.add(flame);
    exhaustFlames.push(flame);
  });

  return {
    root,
    bodyGroup,
    wheels,
    exhaustFlames,
    mouthJaw,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export function buildKartTrack({
  group,
  colliders,
  trackGeo,
  trackMat,
  trackTex,
  addDarkEdges,
  woodMat,
  maxAnisotropy,
}: KartTrackDeps): KartTrackSystem {
  const { cx, cz } = KART_TRACK_ARENA;
  const trackGroup = new THREE.Group();
  group.add(trackGroup);

  // 1. Exciting Multi-Curve Closed Racetrack
  const rawPts = [
    new THREE.Vector3(cx - 8, 0.05, cz + 38),
    new THREE.Vector3(cx + 26, 0.05, cz + 38),
    new THREE.Vector3(cx + 54, 0.05, cz + 22),
    new THREE.Vector3(cx + 46, 0.05, cz - 2),
    new THREE.Vector3(cx + 22, 0.05, cz - 8),
    new THREE.Vector3(cx + 38, 0.05, cz - 34),
    new THREE.Vector3(cx + 8, 0.05, cz - 42),
    new THREE.Vector3(cx - 24, 0.05, cz - 26),
    new THREE.Vector3(cx - 52, 0.05, cz - 34),
    new THREE.Vector3(cx - 58, 0.05, cz + 4),
    new THREE.Vector3(cx - 38, 0.05, cz + 30),
  ];
  const curve = new THREE.CatmullRomCurve3(rawPts, true, 'catmullrom', 0.45);
  const trackWidth = 10.6;
  const SEGMENTS = 200;

  // Build flat red-asphalt ribbon mesh along the closed curve
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const halfW = trackWidth / 2;

  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS;
    const pt = curve.getPointAt(t % 1);
    const tan = curve.getTangentAt(t % 1).normalize();
    const nx = -tan.z;
    const nz = tan.x;

    positions.push(pt.x - nx * halfW, 0.048, pt.z - nz * halfW);
    positions.push(pt.x + nx * halfW, 0.048, pt.z + nz * halfW);
    uvs.push(0, t);
    uvs.push(1, t);

    if (i < SEGMENTS) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const roadGeo = trackGeo(new THREE.BufferGeometry());
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();

  const redRoadTex = trackTex(createRedAsphaltTexture(maxAnisotropy));
  const redRoadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: redRoadTex,
      roughness: 0.85,
      side: THREE.DoubleSide,
    })
  );
  const roadMesh = new THREE.Mesh(roadGeo, redRoadMat);
  roadMesh.receiveShadow = true;
  trackGroup.add(roadMesh);

  // Subtle green race apron under the track
  const infieldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4ca860, roughness: 0.9 })
  );
  const infield = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(148, 108)),
    infieldMat
  );
  infield.rotation.x = -Math.PI / 2;
  infield.position.set(cx, 0.015, cz);
  infield.receiveShadow = true;
  trackGroup.add(infield);

  // Checkered Finish Line Strip & Overhead Arch at t = 0
  const startPt = curve.getPointAt(0);
  const startTan = curve.getTangentAt(0).normalize();
  const startYaw = Math.atan2(startTan.x, startTan.z);

  const checkerTex = trackTex(createCheckeredTexture(maxAnisotropy));
  const checkerMat = trackMat(
    new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.45 })
  );
  const finishStrip = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(trackWidth, 2.2)),
    checkerMat
  );
  finishStrip.rotation.x = -Math.PI / 2;
  finishStrip.rotation.z = -startYaw;
  finishStrip.position.set(startPt.x, 0.064, startPt.z);
  trackGroup.add(finishStrip);

  const archGroup = new THREE.Group();
  archGroup.position.set(startPt.x, 0, startPt.z);
  archGroup.rotation.y = startYaw;
  const pillarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd62439, roughness: 0.45 })
  );
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 5.4, 10));
  [-halfW - 0.5, halfW + 0.5].forEach((px) => {
    const post = new THREE.Mesh(postGeo, pillarMat);
    post.position.set(px, 2.7, 0);
    post.castShadow = true;
    archGroup.add(post);
  });
  const bannerTex = trackTex(createRaceBannerTexture(maxAnisotropy));
  const bannerMat = trackMat(
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.4 })
  );
  const banner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(trackWidth + 1.8, 1.5, 0.45)),
    bannerMat
  );
  banner.position.set(0, 5.2, 0);
  addDarkEdges(banner);
  archGroup.add(banner);
  trackGroup.add(archGroup);

  // 2. Turbo Boost Pads along key straightaways & curve exits
  const turboPads: TurboPadSpec[] = [];
  const padTValues = [0.14, 0.34, 0.55, 0.74, 0.91];
  const padMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffeb3b,
      emissive: 0xff8800,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    })
  );
  const padArrowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x26e6ff })
  );
  const padBaseGeo = trackGeo(new THREE.BoxGeometry(3.4, 0.08, 2.6));
  const chevronGeo = trackGeo(new THREE.ConeGeometry(0.65, 1.1, 3));

  padTValues.forEach((ptVal) => {
    const p = curve.getPointAt(ptVal);
    const tg = curve.getTangentAt(ptVal).normalize();
    const padYaw = Math.atan2(tg.x, tg.z);
    const padG = new THREE.Group();
    padG.position.set(p.x, 0.06, p.z);
    padG.rotation.y = padYaw;

    const base = new THREE.Mesh(padBaseGeo, padMat);
    padG.add(base);
    const chev = new THREE.Mesh(chevronGeo, padArrowMat);
    chev.rotation.x = Math.PI / 2;
    chev.position.y = 0.09;
    padG.add(chev);

    trackGroup.add(padG);
    turboPads.push({ x: p.x, z: p.z, radius: 2.35 });
  });

  // Outer perimeter fence posts around the race complex so karts stay in bounds cleanly
  const fenceGeo = trackGeo(new THREE.BoxGeometry(1.0, 1.5, 1.0));
  const fenceRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.6 })
  );
  const fenceWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })
  );
  for (let x = cx - 72; x <= cx + 72; x += 6) {
    [cz - 52, cz + 52].forEach((fz, side) => {
      const m = new THREE.Mesh(
        fenceGeo,
        Math.abs(Math.round(x / 6)) % 2 === 0 ? fenceRedMat : fenceWhiteMat
      );
      m.position.set(x, 0.75, fz);
      trackGroup.add(m);
      void side;
    });
  }
  colliders.push(
    { id: 'kart-fence-n', minX: cx - 74, maxX: cx + 74, minZ: cz - 53.5, maxZ: cz - 51.5 },
    { id: 'kart-fence-s', minX: cx - 74, maxX: cx + 74, minZ: cz + 51.5, maxZ: cz + 53.5 },
    { id: 'kart-fence-w', minX: cx - 74, maxX: cx - 72, minZ: cz - 53.5, maxZ: cz + 53.5 },
    { id: 'kart-fence-e', minX: cx + 72, maxX: cx + 74, minZ: cz - 53.5, maxZ: cz + 53.5 }
  );

  // 3. Ambientación: Maestros Regañando a Niños around the track!
  const scoldBubbleTex = trackTex(createScoldBubbleTexture(maxAnisotropy));
  const scoldBubbleMat = trackMat(
    new THREE.MeshBasicMaterial({ map: scoldBubbleTex })
  );
  const teacherSuitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x393259, roughness: 0.6 })
  );
  const teacherShirtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.6 })
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffd5b8, roughness: 0.55 })
  );
  const kidShirtMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0x4ca6ff, roughness: 0.6 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xff75a0, roughness: 0.6 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffc145, roughness: 0.6 })),
  ];
  const tearMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x6ce5ff })
  );

  const animatedScoldRigs: Array<{
    arm: THREE.Group;
    head: THREE.Group;
    kidHead: THREE.Group;
    bubble: THREE.Mesh;
    phase: number;
  }> = [];

  const scoldSpots: [number, number, number][] = [
    [cx + 6, cz + 14, 0.3],
    [cx - 26, cz + 4, -0.4],
    [cx + 12, cz - 22, 2.2],
    [cx + 62, cz - 14, -1.6],
    [cx - 65, cz - 16, 1.4],
    [cx + 42, cz + 38, -2.5],
  ];

  scoldSpots.forEach(([sx, sz, rot], idx) => {
    const vignette = new THREE.Group();
    vignette.position.set(sx, 0, sz);
    vignette.rotation.y = rot;

    // Stern Teacher Rig
    const teacher = new THREE.Group();
    teacher.position.set(-0.95, 0, 0);
    teacher.rotation.y = Math.PI / 2;

    const tLegs = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.55, 0.9, 0.36)),
      teacherSuitMat
    );
    tLegs.position.y = 0.45;
    teacher.add(tLegs);

    const tTorso = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.75, 0.95, 0.44)),
      teacherSuitMat
    );
    tTorso.position.y = 1.38;
    addDarkEdges(tTorso);
    teacher.add(tTorso);

    const tCollar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 0.45, 0.46)),
      teacherShirtMat
    );
    tCollar.position.y = 1.56;
    teacher.add(tCollar);

    const tHeadGroup = new THREE.Group();
    tHeadGroup.position.y = 2.18;
    const tHead = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.62, 0.62, 0.62)),
      skinMat
    );
    tHeadGroup.add(tHead);
    // Angry eyebrows
    const browMat = teacherSuitMat;
    const browL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.06, 0.06)),
      browMat
    );
    browL.position.set(-0.14, 0.1, 0.33);
    browL.rotation.z = -0.35;
    tHeadGroup.add(browL);
    const browR = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.06, 0.06)),
      browMat
    );
    browR.position.set(0.14, 0.1, 0.33);
    browR.rotation.z = 0.35;
    tHeadGroup.add(browR);
    teacher.add(tHeadGroup);

    // Waving pointing arm with ruler
    const armPivot = new THREE.Group();
    armPivot.position.set(0.45, 1.72, 0.15);
    const armM = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.22, 0.72)),
      teacherSuitMat
    );
    armM.position.z = 0.34;
    armPivot.add(armM);
    const ruler = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.75)),
      woodMat
    );
    ruler.position.set(0, 0.08, 0.75);
    armPivot.add(ruler);
    teacher.add(armPivot);

    // Floating "¡NO CORRAS!" sign above teacher
    const bubble = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.1, 1.25)),
      scoldBubbleMat
    );
    bubble.position.set(0, 3.25, 0);
    teacher.add(bubble);
    vignette.add(teacher);

    // Scolded Kid Rig (cowering / teary)
    const kid = new THREE.Group();
    kid.position.set(0.95, 0, 0);
    kid.rotation.y = -Math.PI / 2;
    const kShirt = kidShirtMats[idx % kidShirtMats.length];

    const kLegs = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.62, 0.3)),
      teacherSuitMat
    );
    kLegs.position.y = 0.31;
    kid.add(kLegs);
    const kTorso = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.56, 0.64, 0.34)),
      kShirt
    );
    kTorso.position.y = 0.94;
    addDarkEdges(kTorso);
    kid.add(kTorso);

    const kidHeadGroup = new THREE.Group();
    kidHeadGroup.position.y = 1.54;
    const kHead = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.52, 0.52, 0.52)),
      skinMat
    );
    kidHeadGroup.add(kHead);
    // Tiny teardrops
    [-0.14, 0.14].forEach((tx) => {
      const tear = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 0.16, 0.05)),
        tearMat
      );
      tear.position.set(tx, -0.04, 0.27);
      kidHeadGroup.add(tear);
    });
    kid.add(kidHeadGroup);
    vignette.add(kid);

    trackGroup.add(vignette);
    animatedScoldRigs.push({
      arm: armPivot,
      head: tHeadGroup,
      kidHead: kidHeadGroup,
      bubble,
      phase: idx * 0.9,
    });
  });

  // Pre-sample curve LUT (240 points) for fast, allocation-free closest-t & lap projection!
  const LUT_N = 240;
  const lutPts: THREE.Vector3[] = [];
  const lutTans: THREE.Vector3[] = [];
  for (let i = 0; i < LUT_N; i++) {
    const t = i / LUT_N;
    lutPts.push(curve.getPointAt(t));
    lutTans.push(curve.getTangentAt(t).normalize());
  }

  return {
    curve,
    trackWidth,
    turboPads,
    getStartTransform: (slotIndex: 0 | 1) => {
      const pt = curve.getPointAt(0);
      const tan = curve.getTangentAt(0).normalize();
      const nx = -tan.z;
      const nz = tan.x;
      const laneOffset = slotIndex === 0 ? -2.2 : 2.2;
      return {
        x: pt.x + nx * laneOffset - tan.x * 2.5,
        z: pt.z + nz * laneOffset - tan.z * 2.5,
        yaw: Math.atan2(tan.x, tan.z),
      };
    },
    sampleProgressAt: (x: number, z: number) => {
      let bestIdx = 0;
      let bestDistSq = Infinity;
      for (let i = 0; i < LUT_N; i++) {
        const dx = x - lutPts[i].x;
        const dz = z - lutPts[i].z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = i;
        }
      }
      return {
        t: bestIdx / LUT_N,
        distToCenter: Math.sqrt(bestDistSq),
        closestX: lutPts[bestIdx].x,
        closestZ: lutPts[bestIdx].z,
        tangentX: lutTans[bestIdx].x,
        tangentZ: lutTans[bestIdx].z,
      };
    },
    update: (elapsed: number) => {
      for (let i = 0; i < animatedScoldRigs.length; i++) {
        const r = animatedScoldRigs[i];
        r.arm.rotation.x = -0.35 + Math.sin(elapsed * 8.5 + r.phase) * 0.45;
        r.head.rotation.y = Math.sin(elapsed * 4.5 + r.phase) * 0.25;
        r.kidHead.rotation.x = 0.24 + Math.abs(Math.sin(elapsed * 5 + r.phase)) * 0.12;
        r.kidHead.rotation.z = Math.sin(elapsed * 14 + r.phase) * 0.08;
        r.bubble.position.y = 3.25 + Math.sin(elapsed * 3.4 + r.phase) * 0.14;
      }
    },
  };
}
