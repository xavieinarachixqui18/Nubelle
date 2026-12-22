import * as THREE from 'three';
import { AABB, RABBIT_ROOM_ARENA } from './schoolMapData';
import type { BuildingRuntime, FadeOccluder, InteractiveObject } from './buildSchoolWorld';

export interface FindRabbitRoomDeps {
  group: THREE.Group;
  colliders: AABB[];
  buildings: BuildingRuntime[];
  fadeOccluders: FadeOccluder[];
  getFadeMat: (mat: THREE.Material) => THREE.Material;
  registerInteractive: (item: InteractiveObject, targetMesh: THREE.Object3D) => void;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  addDarkEdges: (mesh: THREE.Mesh, thresholdAngle?: number) => void;
  woodMat: THREE.Material;
  maxAnisotropy: number;
}

export interface FindRabbitRoomSystem {
  spotCount: number;
  bunnyHitMesh: THREE.Object3D;
  setActiveSpot: (index: number) => void;
  getActiveSpotPos: () => { x: number; y: number; z: number };
  getStartPositions: () => {
    p1: { x: number; z: number; yaw: number };
    p2: { x: number; z: number; yaw: number };
  };
  update: (elapsed: number) => void;
}

function createClassroomWoodFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e7c391';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = (y / 16) % 2 === 0 ? '#dfb680' : '#ebd0a6';
    ctx.fillRect(0, y, 256, 15);
    ctx.fillStyle = '#ba8f5c';
    ctx.fillRect(0, y + 15, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createChalkboardTexture(title: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 224;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1f543b';
  ctx.fillRect(0, 0, 512, 224);
  ctx.strokeStyle = '#9e683b';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 210);
  ctx.fillStyle = '#eef7ec';
  ctx.font = 'bold 34px "Pixelify Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 86);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#ffe599';
  ctx.fillText('¡Busca detrás de libreros, sillas y lockers!', 256, 146);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export function buildFindRabbitRoom({
  group,
  colliders,
  buildings,
  fadeOccluders,
  getFadeMat,
  registerInteractive,
  trackGeo,
  trackMat,
  trackTex,
  addDarkEdges,
  woodMat,
  maxAnisotropy,
}: FindRabbitRoomDeps): FindRabbitRoomSystem {
  const { cx, cz, width, depth, height } = RABBIT_ROOM_ARENA;
  const hw = width / 2;
  const hd = depth / 2;
  const wt = 0.65;

  const roomGroup = new THREE.Group();
  group.add(roomGroup);

  // 1. Floor, Walls & Cutaway Roof
  const floorTex = trackTex(createClassroomWoodFloorTexture(maxAnisotropy));
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 })
  );
  const floor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(width, depth)),
    floorMat
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0.025, cz);
  floor.receiveShadow = true;
  roomGroup.add(floor);

  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff3e2, roughness: 0.78 })
  );
  const roofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffb3cf, roughness: 0.65 })
  );

  const addWall = (
    wx: number,
    wz: number,
    w: number,
    d: number,
    fadeOcclude = false
  ) => {
    const m = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, height, d)),
      wallMat
    );
    m.position.set(wx, height / 2, wz);
    m.castShadow = true;
    m.receiveShadow = true;
    addDarkEdges(m);
    roomGroup.add(m);
    colliders.push({
      id: `rabbit-wall-${wx}-${wz}`,
      minX: wx - w / 2,
      maxX: wx + w / 2,
      minZ: wz - d / 2,
      maxZ: wz + d / 2,
    });
    if (fadeOcclude) {
      fadeOccluders.push({
        minX: wx - w / 2,
        maxX: wx + w / 2,
        minY: 0,
        maxY: height,
        minZ: wz - d / 2,
        maxZ: wz + d / 2,
        entries: [{ target: m, solidMat: wallMat, fadeMat: getFadeMat(wallMat) }],
      });
    }
  };

  addWall(cx, cz - hd, width, wt, true);
  addWall(cx, cz + hd, width, wt, true);
  addWall(cx - hw, cz, wt, depth, true);
  addWall(cx + hw, cz, wt, depth, true);

  const roofGroup = new THREE.Group();
  const roof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(width + 1.2, 0.5, depth + 1.2)),
    roofMat
  );
  roof.position.set(cx, height + 0.25, cz);
  roofGroup.add(roof);
  roomGroup.add(roofGroup);

  buildings.push({
    spec: {
      id: RABBIT_ROOM_ARENA.id,
      name: RABBIT_ROOM_ARENA.name,
      kind: 'classroom',
      cx,
      cz,
      width,
      depth,
      height,
      wallColor: 0xfff3e2,
      roofColor: 0xffb3cf,
      doorSide: 'south',
    },
    roofGroup,
    interiorBounds: {
      minX: cx - hw + 0.5,
      maxX: cx + hw - 0.5,
      minZ: cz - hd + 0.5,
      maxZ: cz + hd - 0.5,
    },
  });

  // 2. Chalkboards ("Pizarrones")
  const boardTex1 = trackTex(createChalkboardTexture('¡ENCUENTRA AL CONEJO!', maxAnisotropy));
  const boardMat1 = trackMat(
    new THREE.MeshStandardMaterial({ map: boardTex1, roughness: 0.72 })
  );
  const boardNorth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.2, 3.6, 0.26)),
    boardMat1
  );
  boardNorth.position.set(cx, 3.2, cz - hd + 0.52);
  roomGroup.add(boardNorth);

  // Standing movable easel chalkboard inside the room (creates a great hiding gap behind it!)
  const easelGroup = new THREE.Group();
  easelGroup.position.set(cx + 6.8, 0, cz - 4.8);
  easelGroup.rotation.y = -0.35;
  const easelBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.2, 2.8, 0.22)),
    boardMat1
  );
  easelBoard.position.y = 2.1;
  addDarkEdges(easelBoard);
  easelGroup.add(easelBoard);
  [-1.8, 1.8].forEach((lx) => {
    const leg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 8)),
      woodMat
    );
    leg.position.set(lx, 1.5, 0);
    easelGroup.add(leg);
  });
  roomGroup.add(easelGroup);
  colliders.push({
    id: 'rabbit-easel',
    minX: cx + 4.9,
    maxX: cx + 8.7,
    minZ: cz - 5.5,
    maxZ: cz - 4.1,
  });

  // 3. School Lockers ("Lockers" — openable doors + hiding spots inside!)
  const lockerBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5789d6, roughness: 0.48 })
  );
  const lockerDoorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6ba1f0, roughness: 0.42 })
  );
  const lockerInsideMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x202b40, roughness: 0.85 })
  );
  const metalHandleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xedf2f7, roughness: 0.25, metalness: 0.6 })
  );

  const lockerSpecs: Array<{ x: number; z: number; rotY: number; id: string }> = [
    { x: cx - hw + 1.15, z: cz - 6.5, rotY: Math.PI / 2, id: 'rabbit-locker-1' },
    { x: cx - hw + 1.15, z: cz - 4.4, rotY: Math.PI / 2, id: 'rabbit-locker-2' },
    { x: cx - hw + 1.15, z: cz - 2.3, rotY: Math.PI / 2, id: 'rabbit-locker-3' },
    { x: cx + hw - 1.15, z: cz + 2.5, rotY: -Math.PI / 2, id: 'rabbit-locker-4' },
    { x: cx + hw - 1.15, z: cz + 4.6, rotY: -Math.PI / 2, id: 'rabbit-locker-5' },
  ];

  lockerSpecs.forEach((lk, idx) => {
    const g = new THREE.Group();
    g.position.set(lk.x, 0, lk.z);
    g.rotation.y = lk.rotY;

    // Back + sides + top creating hollow interior
    const back = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.7, 3.0, 0.16)),
      lockerBodyMat
    );
    back.position.set(0, 1.5, -0.55);
    g.add(back);

    const interiorBg = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.5, 2.75, 0.08)),
      lockerInsideMat
    );
    interiorBg.position.set(0, 1.48, -0.45);
    g.add(interiorBg);

    [-0.78, 0.78].forEach((sx) => {
      const side = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 3.0, 1.25)),
        lockerBodyMat
      );
      side.position.set(sx, 1.5, 0);
      addDarkEdges(side);
      g.add(side);
    });
    const top = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.7, 0.16, 1.25)),
      lockerBodyMat
    );
    top.position.set(0, 2.95, 0);
    g.add(top);

    // Hinged front door
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.74, 1.48, 0.62);
    const doorMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.48, 2.76, 0.1)),
      lockerDoorMat
    );
    doorMesh.position.set(0.74, 0, 0);
    addDarkEdges(doorMesh);
    doorPivot.add(doorMesh);

    const handle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.1, 0.34, 0.14)),
      metalHandleMat
    );
    handle.position.set(1.32, 0, 0.08);
    doorPivot.add(handle);
    g.add(doorPivot);
    roomGroup.add(g);

    colliders.push({
      id: `${lk.id}-col`,
      minX: lk.x - 0.85,
      maxX: lk.x + 0.85,
      minZ: lk.z - 0.9,
      maxZ: lk.z + 0.9,
    });

    // Make locker interactive so players can open/close it to peek for the rabbit!
    registerInteractive(
      {
        id: lk.id,
        kind: 'door',
        label: `Locker #${idx + 1}`,
        actionLabel: 'Abrir Locker',
        mesh: doorMesh,
        worldPos: new THREE.Vector3(lk.x, 1.2, lk.z),
        radius: 2.8,
        isOpen: false,
        pivot: doorPivot,
        closedAngle: 0,
        openAngle: -Math.PI * 0.62,
      },
      doorMesh
    );
  });

  // 4. Tall Bookshelves ("Libreros") with colorful books
  const shelfMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb87e4d, roughness: 0.7 })
  );
  const bookColors = [0xff6b8b, 0xffd166, 0x6ee79b, 0x62b6ff, 0xc38cff].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }))
  );

  const buildBookshelf = (bx: number, bz: number, rotY: number, idx: number) => {
    const sg = new THREE.Group();
    sg.position.set(bx, 0, bz);
    sg.rotation.y = rotY;

    const frameBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.4, 3.2, 0.14)),
      shelfMat
    );
    frameBack.position.set(0, 1.6, -0.38);
    sg.add(frameBack);

    [-1.62, 1.62].forEach((sx) => {
      const side = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 3.2, 0.88)),
        shelfMat
      );
      side.position.set(sx, 1.6, 0);
      addDarkEdges(side);
      sg.add(side);
    });

    for (let row = 0; row < 4; row++) {
      const plank = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.35, 0.12, 0.84)),
        shelfMat
      );
      plank.position.set(0, 0.25 + row * 0.92, 0);
      sg.add(plank);

      if (row < 3) {
        for (let b = 0; b < 6; b++) {
          const bk = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.32, 0.56 + (b % 2) * 0.12, 0.55)),
            bookColors[(row + b + idx) % bookColors.length]
          );
          bk.position.set(-1.18 + b * 0.46, 0.62 + row * 0.92, 0.04);
          sg.add(bk);
        }
      }
    }
    roomGroup.add(sg);
    const rot90 = Math.abs(Math.sin(rotY)) > 0.7;
    const hwB = rot90 ? 0.52 : 1.78;
    const hdB = rot90 ? 1.78 : 0.52;
    colliders.push({
      id: `rabbit-shelf-${idx}`,
      minX: bx - hwB,
      maxX: bx + hwB,
      minZ: bz - hdB,
      maxZ: bz + hdB,
    });
  };

  buildBookshelf(cx - 7.8, cz - 7.4, 0, 0);
  buildBookshelf(cx - 5.2, cz + 2.4, Math.PI / 2, 1);
  buildBookshelf(cx + 2.5, cz + 4.8, 0, 2);
  buildBookshelf(cx + 8.6, cz + 0.2, Math.PI / 2, 3);

  // 5. Chairs & Desks ("Sillas y Escritorios")
  const chairPlasticMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffa6c9, roughness: 0.45 })
  );
  const deskTopMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf0c995, roughness: 0.6 })
  );
  const chairCoords: [number, number][] = [
    [cx - 3.6, cz - 3.6],
    [cx + 0.4, cz - 3.6],
    [cx - 3.6, cz + 0.4],
    [cx + 0.4, cz + 0.4],
    [cx - 7.8, cz + 6.4],
    [cx + 5.6, cz + 6.8],
  ];
  chairCoords.forEach(([dx, dz], idx) => {
    const cg = new THREE.Group();
    cg.position.set(dx, 0, dz);

    // Desk
    const top = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.7, 0.14, 1.15)),
      deskTopMat
    );
    top.position.set(0, 1.05, -0.45);
    addDarkEdges(top);
    cg.add(top);
    [-0.72, 0.72].forEach((lx) => {
      const leg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.04, 8)),
        metalHandleMat
      );
      leg.position.set(lx, 0.52, -0.45);
      cg.add(leg);
    });

    // Chair
    const seat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.92, 0.12, 0.88)),
      chairPlasticMat
    );
    seat.position.set(0, 0.62, 0.58);
    cg.add(seat);
    const back = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.92, 0.68, 0.12)),
      chairPlasticMat
    );
    back.position.set(0, 0.98, 0.98);
    cg.add(back);

    roomGroup.add(cg);
    colliders.push({
      id: `rabbit-desk-${idx}`,
      minX: dx - 0.9,
      maxX: dx + 0.9,
      minZ: dz - 1.05,
      maxZ: dz + 1.05,
    });
  });

  // Teacher's Desk near front chalkboard
  const teacherDesk = new THREE.Group();
  teacherDesk.position.set(cx + 9.2, 0, cz - 8.2);
  const tdTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.4, 0.2, 1.65)),
    woodMat
  );
  tdTop.position.y = 1.18;
  addDarkEdges(tdTop);
  teacherDesk.add(tdTop);
  const tdFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.2, 1.05, 0.18)),
    shelfMat
  );
  tdFront.position.set(0, 0.55, 0.68);
  teacherDesk.add(tdFront);
  roomGroup.add(teacherDesk);
  colliders.push({
    id: 'rabbit-teacher-desk',
    minX: cx + 7.4,
    maxX: cx + 11.0,
    minZ: cz - 9.1,
    maxZ: cz - 7.3,
  });

  // Storage Crates & Potted Plants around corners
  const crateCoords: [number, number][] = [
    [cx - 11.5, cz + 8.5],
    [cx + 11.5, cz - 8.8],
    [cx - 1.8, cz + 8.6],
  ];
  crateCoords.forEach(([px, pz], i) => {
    const crate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.5, 1.3, 1.5)),
      shelfMat
    );
    crate.position.set(px, 0.65, pz);
    addDarkEdges(crate);
    roomGroup.add(crate);
    colliders.push({
      id: `rabbit-crate-${i}`,
      minX: px - 0.8,
      maxX: px + 0.8,
      minZ: pz - 0.8,
      maxZ: pz + 0.8,
    });
  });

  // Warm emissive ceiling panels (prebaked appearance without PointLight shader overhead)
  const ceilBulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff5dc }));
  const ceilBulbGeo = trackGeo(new THREE.BoxGeometry(3.2, 0.12, 1.1));
  [-5, 5].forEach((lx) => {
    const panel = new THREE.Mesh(ceilBulbGeo, ceilBulbMat);
    panel.position.set(cx + lx, height - 0.18, cz);
    roomGroup.add(panel);
  });

  // 6. Composite 3D Plush Bunny ("Peluche de Conejo")
  const plushWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff5ec, roughness: 0.78 })
  );
  const plushPinkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffa8c8, roughness: 0.75 })
  );
  const plushMintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7be0b4, roughness: 0.65 })
  );
  const buttonEyeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d1626, roughness: 0.25 })
  );

  const bunnyRoot = new THREE.Group();
  const bunnyVisual = new THREE.Group();
  bunnyRoot.add(bunnyVisual);

  const torso = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.42, 12, 12)),
    plushWhiteMat
  );
  torso.scale.set(1, 1.12, 0.9);
  torso.position.y = 0.44;
  torso.castShadow = true;
  bunnyVisual.add(torso);

  const tummyPatch = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.29, 10, 10)),
    plushPinkMat
  );
  tummyPatch.scale.set(1, 1.05, 0.45);
  tummyPatch.position.set(0, 0.42, 0.28);
  bunnyVisual.add(tummyPatch);

  const head = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.36, 12, 12)),
    plushWhiteMat
  );
  head.position.set(0, 0.96, 0.04);
  head.castShadow = true;
  bunnyVisual.add(head);

  // Two cute floppy plush ears
  [-0.17, 0.17].forEach((ex, i) => {
    const ear = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.095, 0.36, 6, 10)),
      plushWhiteMat
    );
    ear.position.set(ex, 1.38, -0.02);
    ear.rotation.z = i === 0 ? 0.28 : -0.45;
    ear.rotation.x = i === 1 ? 0.28 : 0.08;
    bunnyVisual.add(ear);

    const inner = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.055, 0.26, 4, 8)),
      plushPinkMat
    );
    inner.position.set(ex, 1.37, 0.04);
    inner.rotation.copy(ear.rotation);
    bunnyVisual.add(inner);
  });

  // Button eyes & pink plush nose
  [-0.13, 0.13].forEach((ex) => {
    const eye = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.055, 8, 8)),
      buttonEyeMat
    );
    eye.position.set(ex, 1.0, 0.36);
    bunnyVisual.add(eye);
  });
  const nose = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.05, 8, 8)),
    plushPinkMat
  );
  nose.position.set(0, 0.91, 0.4);
  bunnyVisual.add(nose);

  // Mint plush bow tie
  const bow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.12, 0.1)),
    plushMintMat
  );
  bow.position.set(0, 0.72, 0.34);
  bunnyVisual.add(bow);

  // Fluffy cotton tail
  const tail = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.16, 10, 10)),
    plushWhiteMat
  );
  tail.position.set(0, 0.28, -0.4);
  bunnyVisual.add(tail);

  // Stitched paws
  [-0.3, 0.3].forEach((px) => {
    const arm = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.13, 8, 8)),
      plushWhiteMat
    );
    arm.position.set(px, 0.56, 0.22);
    bunnyVisual.add(arm);

    const foot = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.15, 8, 8)),
      plushWhiteMat
    );
    foot.scale.set(0.9, 0.7, 1.3);
    foot.position.set(px * 0.78, 0.11, 0.16);
    bunnyVisual.add(foot);
  });

  // Invisible slightly-generous tap target sphere for direct click/tap grabbing
  const bunnyHitMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.85, 8, 8)),
    trackMat(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    )
  );
  bunnyHitMesh.position.y = 0.7;
  bunnyHitMesh.userData.interactiveId = 'find-rabbit-bunny';
  bunnyRoot.add(bunnyHitMesh);

  roomGroup.add(bunnyRoot);

  // 7. Curated Classroom Hiding Spots (Behind bookshelves, inside lockers, under/behind desks, easels, crates!)
  const hidingSpots: Array<{ x: number; y: number; z: number; yaw: number }> = [
    { x: cx - hw + 1.15, y: 0.18, z: cz - 6.5, yaw: Math.PI / 2 }, // Inside Locker #1
    { x: cx - hw + 1.15, y: 0.18, z: cz - 4.4, yaw: Math.PI / 2 }, // Inside Locker #2
    { x: cx + hw - 1.15, y: 0.18, z: cz + 4.6, yaw: -Math.PI / 2 }, // Inside Locker #5
    { x: cx - 7.8, y: 0.04, z: cz - 9.0, yaw: 0.2 }, // Behind North Bookshelf
    { x: cx - 6.6, y: 0.04, z: cz + 2.4, yaw: -1.2 }, // Behind West-Mid Bookshelf
    { x: cx + 2.5, y: 0.04, z: cz + 6.4, yaw: Math.PI }, // Behind South Bookshelf
    { x: cx + 10.2, y: 0.04, z: cz + 0.2, yaw: -Math.PI / 2 }, // Behind East Bookshelf
    { x: cx + 9.2, y: 0.04, z: cz - 6.4, yaw: 0 }, // Tucked under/front of Teacher Desk
    { x: cx + 7.4, y: 0.04, z: cz - 6.2, yaw: 0.4 }, // Behind Chalkboard Easel
    { x: cx - 3.6, y: 0.04, z: cz - 4.7, yaw: 0 }, // Under Student Desk #1
    { x: cx + 0.4, y: 0.04, z: cz + 1.8, yaw: -0.6 }, // Behind Student Chair #4
    { x: cx - 12.6, y: 0.04, z: cz + 9.4, yaw: 0.8 }, // Corner behind Storage Crate
  ];

  let activeSpotIdx = 0;
  const setActiveSpot = (index: number) => {
    activeSpotIdx = ((index % hidingSpots.length) + hidingSpots.length) % hidingSpots.length;
    const sp = hidingSpots[activeSpotIdx];
    bunnyRoot.position.set(sp.x, sp.y, sp.z);
    bunnyRoot.rotation.y = sp.yaw;
  };
  setActiveSpot(0);

  return {
    spotCount: hidingSpots.length,
    bunnyHitMesh,
    setActiveSpot,
    getActiveSpotPos: () => {
      const sp = hidingSpots[activeSpotIdx];
      return { x: sp.x, y: sp.y, z: sp.z };
    },
    getStartPositions: () => ({
      p1: { x: cx - 2.6, z: cz + 9.2, yaw: Math.PI },
      p2: { x: cx + 2.6, z: cz + 9.2, yaw: Math.PI },
    }),
    update: (elapsed: number) => {
      bunnyVisual.position.y = Math.abs(Math.sin(elapsed * 3.1)) * 0.08;
      bunnyVisual.rotation.z = Math.sin(elapsed * 2.4) * 0.06;
    },
  };
}
