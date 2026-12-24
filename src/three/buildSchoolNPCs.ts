import * as THREE from 'three';
import { PARK_ZONE, RoomSpec, SCHOOL_BUILDINGS } from './schoolMapData';
import type { InteractiveObject } from './buildSchoolWorld';

export interface PrefectSnapshot {
  id: string;
  name: string;
  x: number;
  z: number;
  yaw: number;
}

export interface SchoolNPCSystem {
  update: (dt: number, elapsed: number) => void;
  getPrefects: () => PrefectSnapshot[];
  transformNearestToSheep: (
    px: number,
    pz: number,
    maxRange: number
  ) => { hit: boolean; name: string; x: number; z: number };
}

interface RotatingSlot {
  room: RoomSpec;
  seatPos: THREE.Vector3;
  seatYaw: number;
  doorExit: THREE.Vector3;
  bench?: InteractiveObject;
  boardPos?: THREE.Vector3;
  boardYaw?: number;
}

interface NPCRig {
  id: string;
  name: string;
  role: 'teacher' | 'student' | 'prefect';
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  interactive: InteractiveObject;
  phaseOffset: number;
  cohortOffset: number;
  // Classroom & Park rotation slots
  slots?: RotatingSlot[];
  parkSpot?: THREE.Vector3;
  boardYaw: number;
  // Walker / Prefect patrol waypoints
  waypoints?: THREE.Vector3[];
  wpIndex?: number;
  pauseTimer?: number;
  speed?: number;
  // Fluffy sheep transformation (lasts 20 seconds)
  sheeped?: boolean;
  sheepTimer?: number;
  sheepGroup?: THREE.Group;
}

function getRoomDoorWaypoint(room: RoomSpec): THREE.Vector3 {
  const off = room.doorOffset ?? 0;
  if (room.doorSide === 'south') {
    return new THREE.Vector3(room.cx + off, 0, room.cz + room.depth / 2 + 3.2);
  }
  if (room.doorSide === 'north') {
    return new THREE.Vector3(room.cx + off, 0, room.cz - room.depth / 2 - 3.2);
  }
  if (room.doorSide === 'east') {
    return new THREE.Vector3(room.cx + room.width / 2 + 3.2, 0, room.cz + off);
  }
  return new THREE.Vector3(room.cx - room.width / 2 - 3.2, 0, room.cz + off);
}

function createNpcFaceTexture(
  kind: 'student' | 'teacher' | 'prefect',
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = kind === 'prefect' ? '#ffeede' : '#fff1f4';
  ctx.fillRect(0, 0, 256, 256);

  if (kind !== 'prefect') {
    ctx.fillStyle = 'rgba(255, 145, 180, 0.45)';
    ctx.beginPath();
    ctx.ellipse(54, 152, 22, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(202, 152, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  [82, 174].forEach((ex) => {
    ctx.fillStyle = '#241830';
    ctx.beginPath();
    ctx.ellipse(ex, 118, 22, kind === 'prefect' ? 20 : 28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle =
      kind === 'prefect' ? '#ff9933' : kind === 'teacher' ? '#78b4ff' : '#d68cff';
    ctx.beginPath();
    ctx.ellipse(ex, 122, 14, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 6, 108, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  if (kind === 'teacher') {
    ctx.strokeStyle = '#241830';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 86, 68, 60);
    ctx.strokeRect(140, 86, 68, 60);
    ctx.beginPath();
    ctx.moveTo(116, 114);
    ctx.lineTo(140, 114);
    ctx.stroke();
  } else if (kind === 'prefect') {
    // Stern eyebrows + mustache/serious line
    ctx.strokeStyle = '#1b1d2e';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(54, 86);
    ctx.lineTo(106, 98);
    ctx.moveTo(202, 86);
    ctx.lineTo(150, 98);
    ctx.stroke();
  }

  ctx.strokeStyle = '#3b243d';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (kind === 'prefect') {
    ctx.moveTo(104, 164);
    ctx.lineTo(152, 164);
  } else {
    ctx.arc(128, 152, 18, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export interface BuildNPCsDeps {
  group: THREE.Group;
  interactives: InteractiveObject[];
  registerInteractive: (item: InteractiveObject, targetMesh: THREE.Object3D) => void;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  maxAnisotropy: number;
}

export function buildSchoolNPCs(deps: BuildNPCsDeps): SchoolNPCSystem {
  const {
    group,
    interactives,
    registerInteractive,
    trackGeo,
    trackMat,
    trackTex,
    maxAnisotropy,
  } = deps;

  const npcs: NPCRig[] = [];
  const prefects: NPCRig[] = [];

  const blackOutlineMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x0f0b14, side: THREE.BackSide })
  );
  const blackEdgeMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0x0f0b14 })
  );
  const addOutline = (mesh: THREE.Mesh, sx = 1.09, sy = sx, sz = sx, edges = false) => {
    const hull = new THREE.Mesh(mesh.geometry, blackOutlineMat);
    hull.scale.set(sx, sy, sz);
    mesh.add(hull);
    if (edges) {
      const eGeo = trackGeo(new THREE.EdgesGeometry(mesh.geometry, 26));
      const lines = new THREE.LineSegments(eGeo, blackEdgeMat);
      lines.scale.setScalar(1.004);
      mesh.add(lines);
    }
  };

  const studentFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createNpcFaceTexture('student', maxAnisotropy)),
      roughness: 0.4,
    })
  );
  const teacherFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createNpcFaceTexture('teacher', maxAnisotropy)),
      roughness: 0.4,
    })
  );
  const prefectFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createNpcFaceTexture('prefect', maxAnisotropy)),
      roughness: 0.4,
    })
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff1f4, roughness: 0.5 })
  );
  const darkPantsMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4466, roughness: 0.72 })
  );
  const prefectSuitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e2c4f, roughness: 0.56 })
  );
  const prefectBadgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd24d,
      emissive: 0xffb82b,
      emissiveIntensity: 0.16,
      roughness: 0.28,
      metalness: 0.45,
    })
  );
  const whistleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdce6f7, roughness: 0.2, metalness: 0.85 })
  );
  const chalkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
  );

  const outfitPalette = [
    0xffa8cb,
    0x99d6ff,
    0xa5eba8,
    0xffe28a,
    0xcda8ff,
    0xffb894,
  ].map((c) => trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 })));

  const hairPalette = [
    0x5e3d4f,
    0xffc79e,
    0x99c9ff,
    0xffadd2,
    0xc5a8ff,
  ].map((c) => trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.68 })));

  const headGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.66, 0.68));
  const facePlaneGeo = trackGeo(new THREE.PlaneGeometry(0.68, 0.58));
  const hairCapGeo = trackGeo(new THREE.BoxGeometry(0.82, 0.34, 0.74));
  const torsoGeo = trackGeo(new THREE.BoxGeometry(0.64, 0.68, 0.38));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.58, 0.24));
  const legGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.62, 0.28));
  const backpackGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.5, 0.2));
  const chalkGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8));

  const createChibiRig = (
    id: string,
    name: string,
    role: 'teacher' | 'student' | 'prefect',
    outfitIdx: number,
    hairIdx: number,
    scale: number,
    lines: string[]
  ): NPCRig => {
    const root = new THREE.Group();
    root.scale.setScalar(scale);

    const body = new THREE.Group();
    root.add(body);

    const shirtMat =
      role === 'prefect'
        ? prefectSuitMat
        : outfitPalette[outfitIdx % outfitPalette.length];
    const hairMat = hairPalette[hairIdx % hairPalette.length];

    const buildLeg = (lx: number) => {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.62, 0);
      const leg = new THREE.Mesh(
        legGeo,
        role === 'prefect'
          ? prefectSuitMat
          : role === 'teacher'
            ? darkPantsMat
            : shirtMat
      );
      leg.position.y = -0.31;
      leg.castShadow = true;
      addOutline(leg, 1.12, 1.06, 1.12, true);
      lg.add(leg);
      body.add(lg);
      return lg;
    };
    const leftLeg = buildLeg(-0.16);
    const rightLeg = buildLeg(0.16);

    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.y = 0.96;
    torso.castShadow = true;
    addOutline(torso, 1.07, 1.06, 1.1, true);
    body.add(torso);

    if (role === 'student') {
      const pack = new THREE.Mesh(
        backpackGeo,
        outfitPalette[(outfitIdx + 2) % outfitPalette.length]
      );
      pack.position.set(0, 0.96, -0.28);
      addOutline(pack, 1.1, 1.1, 1.14, true);
      body.add(pack);
    }

    if (role === 'prefect') {
      const sash = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.68, 0.12, 0.42)),
        prefectBadgeMat
      );
      sash.position.set(0, 0.98, 0);
      sash.rotation.z = 0.35;
      body.add(sash);

      const whistle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10)),
        whistleMat
      );
      whistle.rotation.z = Math.PI / 2;
      whistle.position.set(0, 1.2, 0.24);
      body.add(whistle);
    }

    const buildArm = (ax: number, hasChalk = false) => {
      const ag = new THREE.Group();
      ag.position.set(ax, 1.24, 0);
      const arm = new THREE.Mesh(
        armGeo,
        role === 'prefect' ? prefectSuitMat : skinMat
      );
      arm.position.y = -0.26;
      arm.castShadow = true;
      addOutline(arm, 1.14, 1.06, 1.14, true);
      ag.add(arm);
      if (hasChalk) {
        const chalk = new THREE.Mesh(chalkGeo, chalkMat);
        chalk.rotation.x = Math.PI / 2;
        chalk.position.set(0, -0.54, 0.08);
        ag.add(chalk);
      }
      body.add(ag);
      return ag;
    };
    const leftArm = buildArm(-0.44, false);
    const rightArm = buildArm(0.44, role === 'teacher');

    const head = new THREE.Group();
    head.position.set(0, 1.64, 0);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.castShadow = true;
    addOutline(headMesh, 1.06, 1.07, 1.07, true);

    const facePlane = new THREE.Mesh(
      facePlaneGeo,
      role === 'prefect'
        ? prefectFaceMat
        : role === 'teacher'
          ? teacherFaceMat
          : studentFaceMat
    );
    facePlane.position.set(0, -0.01, 0.345);

    head.add(headMesh, facePlane);

    if (role === 'prefect') {
      const capTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.84, 0.24, 0.78)),
        prefectSuitMat
      );
      capTop.position.set(0, 0.36, 0.0);
      addOutline(capTop, 1.06, 1.1, 1.06, true);
      const capVisor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.76, 0.07, 0.34)),
        prefectBadgeMat
      );
      capVisor.position.set(0, 0.25, 0.44);
      addOutline(capVisor, 1.08);
      head.add(capTop, capVisor);
    } else {
      const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
      hairCap.position.set(0, 0.22, -0.03);
      addOutline(hairCap, 1.06, 1.1, 1.06, true);
      head.add(hairCap);
    }

    body.add(head);
    group.add(root);

    const interactive: InteractiveObject = {
      id,
      kind: 'npc',
      label: name,
      actionLabel: `Hablar (${name})`,
      mesh: root,
      worldPos: new THREE.Vector3(),
      radius: 2.3,
      npcLines: lines,
      npcLineIndex: 0,
    };
    registerInteractive(interactive, root);

    return {
      id,
      name,
      role,
      root,
      body,
      head,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      interactive,
      phaseOffset: Math.random() * Math.PI * 2,
      cohortOffset: 0,
      boardYaw: 0,
    };
  };

  // Collect rotating classroom slots (Matemáticas, Dibujo, Inglés)
  const classRooms = SCHOOL_BUILDINGS.filter(
    (r) => r.kind === 'classroom' || r.kind === 'main_hall'
  );

  const teacherRooms = [
    {
      roomId: 'salon-norte-b',
      rotateToRoomId: 'salon-este',
      name: 'Prof. Pitágoras (Matemáticas)',
      outfit: 2,
      hair: 0,
      cohort: 0,
      parkSpot: new THREE.Vector3(PARK_ZONE.cx - 8, 0, PARK_ZONE.cz - 4),
      lines: [
        'Prof. Pitágoras: ¡Soy el maestro de Matemáticas! Siéntate en una banca para el reto de 5 operaciones.',
        'Prof. Pitágoras: Cuando terminamos clase, rotamos al Parquesito Arcoíris.',
      ],
    },
    {
      roomId: 'salon-este',
      rotateToRoomId: 'salon-norte-b',
      name: 'Prof. Leo (Matemáticas)',
      outfit: 3,
      hair: 1,
      cohort: 27,
      parkSpot: new THREE.Vector3(PARK_ZONE.cx + 12, 0, PARK_ZONE.cz + 6),
      lines: [
        'Prof. Leo: ¡Clase de Matemáticas! Resuelve 5 operaciones para salir del salón.',
        'Prof. Leo: ¡A practicar sumas, restas y multiplicaciones!',
      ],
    },
    {
      roomId: 'salon-norte-a',
      rotateToRoomId: 'salon-oeste-b',
      name: 'Mtra. Luna (Dibujo)',
      outfit: 0,
      hair: 4,
      cohort: 0,
      parkSpot: new THREE.Vector3(PARK_ZONE.cx - 14, 0, PARK_ZONE.cz + 8),
      lines: [
        'Mtra. Luna: ¡Bienvenida a Dibujo! Siéntate para trazar una galleta, oso, estrella o figura K-Pop.',
        'Mtra. Luna: ¡Necesitas al menos 80% de similitud para pasar!',
      ],
    },
    {
      roomId: 'salon-oeste-b',
      rotateToRoomId: 'salon-norte-a',
      name: 'Prof. Sol (Dibujo)',
      outfit: 5,
      hair: 3,
      cohort: 27,
      parkSpot: new THREE.Vector3(PARK_ZONE.cx + 6, 0, PARK_ZONE.cz - 10),
      lines: [
        'Prof. Sol: ¡En Dibujo copiamos figuras divertidas! Toma asiento cuando quieras empezar.',
        'Prof. Sol: Luego salimos al parque a descansar.',
      ],
    },
    {
      roomId: 'salon-oeste-a',
      rotateToRoomId: 'academia-central',
      name: 'Miss Emma (Inglés)',
      outfit: 1,
      hair: 2,
      cohort: 0,
      parkSpot: new THREE.Vector3(PARK_ZONE.cx - 4, 0, PARK_ZONE.cz + 10),
      lines: [
        'Miss Emma: Hello! Soy maestra de Inglés. Siéntate para responder 5 preguntas Yes / No.',
        'Miss Emma: ¡Por ejemplo: "Yellow es amarillo? YES!"',
      ],
    },
    {
      roomId: 'academia-central',
      rotateToRoomId: 'salon-oeste-a',
      name: 'Dir. Aurora (Inglés)',
      outfit: 4,
      hair: 3,
      cohort: 27,
      parkSpot: new THREE.Vector3(PARK_ZONE.cx + 14, 0, PARK_ZONE.cz - 4),
      lines: [
        'Dir. Aurora: Welcome to Academia Arcoíris! Practica Inglés en las bancas.',
        'Dir. Aurora: ¡Ojo con los prefectos en los pasillos si golpeas a alguien!',
      ],
    },
  ];

  teacherRooms.forEach((tr) => {
    const rA = classRooms.find((r) => r.id === tr.roomId);
    const rB = classRooms.find((r) => r.id === tr.rotateToRoomId);
    if (!rA || !rB) return;

    const makeTeacherSlot = (room: RoomSpec): RotatingSlot => {
      const board = interactives.find((i) => i.id === `${room.id}-board`);
      const yaw = board ? board.mesh.rotation.y : 0;
      const pos = new THREE.Vector3(
        (board ? board.worldPos.x : room.cx) + Math.sin(yaw) * 1.75,
        0,
        (board ? board.worldPos.z : room.cz) + Math.cos(yaw) * 1.75
      );
      return {
        room,
        seatPos: pos,
        seatYaw: yaw,
        doorExit: getRoomDoorWaypoint(room),
        boardYaw: yaw,
      };
    };

    const slotA = makeTeacherSlot(rA);
    const slotB = makeTeacherSlot(rB);
    const rig = createChibiRig(
      `npc-teacher-${tr.roomId}`,
      tr.name,
      'teacher',
      tr.outfit,
      tr.hair,
      0.92,
      tr.lines
    );
    rig.slots = [slotA, slotB];
    rig.parkSpot = tr.parkSpot;
    rig.cohortOffset = tr.cohort;
    rig.boardYaw = slotA.seatYaw;
    rig.root.position.copy(slotA.seatPos);
    rig.root.rotation.y = slotA.seatYaw;
    rig.interactive.worldPos.set(slotA.seatPos.x, 1.1, slotA.seatPos.z);
    npcs.push(rig);
  });

  // =========================================================================
  // 2. ROTATING STUDENTS (Classrooms <-> Parquesito Arcoíris <-> Next Class)
  // =========================================================================
  const studentNames = [
    'Mía',
    'Sofi',
    'Lucas',
    'Valen',
    'Dani',
    'Camila',
    'Noah',
    'Emma',
    'Mateo',
    'Lía',
    'Tobi',
    'Abril',
  ];
  const studentSayings = [
    '¡Estamos rotando de clase de Matemáticas, Dibujo e Inglés!',
    '¡Cuando termina la clase nos vamos al Parquesito Arcoíris!',
    '¡Ten cuidado con los prefectos si peleas en la escuela!',
    '¡Siéntate en una banca para empezar tu clase!',
  ];

  // Collect 2 benches per classroom for students (leaving all remaining benches free for players!)
  const roomBenchSlots: RotatingSlot[][] = classRooms.map((room) => {
    const benches = interactives.filter(
      (i) =>
        i.kind === 'bench' &&
        i.id.startsWith(`${room.id}-`) &&
        !i.id.includes('teacher') &&
        i.seatPos
    );
    const doorExit = getRoomDoorWaypoint(room);
    return benches.slice(0, 2).map((b) => ({
      room,
      seatPos: b.seatPos!.clone(),
      seatYaw: b.seatYaw ?? 0,
      doorExit,
      bench: b,
    }));
  });

  let sIdx = 0;
  for (let c = 0; c < roomBenchSlots.length; c++) {
    const currentSlots = roomBenchSlots[c];
    const nextSlots = roomBenchSlots[(c + 1) % roomBenchSlots.length];
    for (let b = 0; b < currentSlots.length; b++) {
      const slotA = currentSlots[b];
      const slotB = nextSlots[b % nextSlots.length] ?? slotA;
      const name = studentNames[sIdx % studentNames.length];
      const cohort = sIdx % 2 === 0 ? 0 : 27;
      const parkSpot = new THREE.Vector3(
        PARK_ZONE.cx - 16 + ((sIdx * 7) % 32),
        0,
        PARK_ZONE.cz - 10 + ((sIdx * 5) % 20)
      );

      const rig = createChibiRig(
        `npc-student-rot-${sIdx}`,
        name,
        'student',
        sIdx + 1,
        sIdx + 2,
        0.78,
        studentSayings.map((line) => `${name}: ${line}`)
      );
      rig.slots = [slotA, slotB];
      rig.parkSpot = parkSpot;
      rig.cohortOffset = cohort;
      rig.root.position.set(slotA.seatPos.x, 0.36, slotA.seatPos.z);
      rig.root.rotation.y = slotA.seatYaw;
      rig.interactive.worldPos.set(slotA.seatPos.x, 1.0, slotA.seatPos.z);
      npcs.push(rig);
      sIdx++;
    }
  }

  // =========================================================================
  // 3. PATROLLING PREFECTS ("Prefectos" watching for fighting/misbehavior)
  // =========================================================================
  const prefectPatrols = [
    {
      name: 'Prefecto Bruno',
      pts: [
        new THREE.Vector3(-24.0, 0, -34.0),
        new THREE.Vector3(-8.0, 0, -34.0),
        new THREE.Vector3(-8.0, 0, 38.0),
        new THREE.Vector3(-24.0, 0, 38.0),
      ],
    },
    {
      name: 'Prefecta Valeria',
      pts: [
        new THREE.Vector3(26.0, 0, -34.0),
        new THREE.Vector3(38.0, 0, -34.0),
        new THREE.Vector3(38.0, 0, 36.0),
        new THREE.Vector3(26.0, 0, 36.0),
      ],
    },
    {
      name: 'Prefecto Héctor',
      pts: [
        new THREE.Vector3(-52.0, 0, 38.0),
        new THREE.Vector3(-14.0, 0, 38.0),
        new THREE.Vector3(-14.0, 0, 44.0),
        new THREE.Vector3(-56.0, 0, 44.0),
      ],
    },
  ];

  prefectPatrols.forEach((p, idx) => {
    const rig = createChibiRig(
      `npc-prefect-${idx}`,
      p.name,
      'prefect',
      0,
      0,
      0.96,
      [
        `${p.name}: ¡Soy prefecto! Nada de peleas ni golpes en la Academia.`,
        `${p.name}: Si te veo golpeando a otro jugador, te llevo directo a Detención y pierdes tus monedas.`,
      ]
    );
    rig.waypoints = p.pts;
    rig.wpIndex = 1;
    rig.pauseTimer = 0;
    rig.speed = 4.2;
    rig.root.position.copy(p.pts[0]);
    rig.interactive.worldPos.set(p.pts[0].x, 1.1, p.pts[0].z);
    npcs.push(rig);
    prefects.push(rig);
  });

  // Helper to move an NPC cleanly toward target (x, z)
  const walkToward = (
    npc: NPCRig,
    tx: number,
    tz: number,
    speed: number,
    dt: number,
    t: number
  ): boolean => {
    const dx = tx - npc.root.position.x;
    const dz = tz - npc.root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.35) {
      return true;
    }
    const step = Math.min(dist, speed * dt);
    npc.root.position.x += (dx / dist) * step;
    npc.root.position.z += (dz / dist) * step;
    npc.root.position.y = THREE.MathUtils.damp(npc.root.position.y, 0, 14, dt);
    const yaw = Math.atan2(dx, dz);
    let diff = yaw - npc.root.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    npc.root.rotation.y += diff * Math.min(1, dt * 10);

    const stride = Math.sin(t * 9) * 0.5;
    npc.leftLeg.rotation.x = stride;
    npc.rightLeg.rotation.x = -stride;
    npc.leftArm.rotation.x = -stride * 0.55;
    npc.rightArm.rotation.x = stride * 0.55;
    npc.body.position.y = Math.abs(Math.sin(t * 9)) * 0.04;
    return false;
  };

  // =========================================================================
  // 4. UPDATE LOOP: ROTATING CLASS <-> PARK SCHEDULES & PREFECT PATROLS
  // =========================================================================
  const CYCLE_LEN = 54; // 54s full class + park + rotation loop

  const buildCuteSheepRig = (
    trackGeoFn: <T extends THREE.BufferGeometry>(g: T) => T,
    trackMatFn: <T extends THREE.Material>(m: T) => T
  ): THREE.Group => {
    const sheep = new THREE.Group();
    const woolMat = trackMatFn(
      new THREE.MeshStandardMaterial({
        color: 0xfffaf0,
        roughness: 0.92,
        emissive: 0xfff2e6,
        emissiveIntensity: 0.14,
      })
    );
    const faceMat = trackMatFn(
      new THREE.MeshStandardMaterial({ color: 0x4b3d3a, roughness: 0.72 })
    );
    const pinkMat = trackMatFn(
      new THREE.MeshStandardMaterial({ color: 0xffb3c9, roughness: 0.55 })
    );
    const eyeWhiteMat = trackMatFn(
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const eyePupilMat = trackMatFn(
      new THREE.MeshBasicMaterial({ color: 0x1e1522 })
    );
    const puffGeo = trackGeoFn(new THREE.SphereGeometry(0.42, 10, 8));
    const bodyCore = new THREE.Mesh(puffGeo, woolMat);
    bodyCore.scale.set(1.25, 1.05, 1.55);
    bodyCore.position.set(0, 0.72, 0);
    sheep.add(bodyCore);
    const puffs: Array<[number, number, number, number]> = [
      [-0.36, 0.76, -0.22, 0.8],
      [0.36, 0.76, -0.22, 0.8],
      [-0.38, 0.72, 0.22, 0.76],
      [0.38, 0.72, 0.22, 0.76],
      [0, 1.05, -0.1, 0.82],
      [0, 0.98, 0.34, 0.74],
      [0, 0.72, -0.62, 0.52], // puffy tail
    ];
    for (const [px, py, pz, s] of puffs) {
      const m = new THREE.Mesh(puffGeo, woolMat);
      m.position.set(px, py, pz);
      m.scale.setScalar(s);
      sheep.add(m);
    }
    const legGeo = trackGeoFn(new THREE.CylinderGeometry(0.085, 0.075, 0.42, 8));
    const legs: Array<[number, number]> = [
      [-0.24, -0.34],
      [0.24, -0.34],
      [-0.24, 0.34],
      [0.24, 0.34],
    ];
    for (const [lx, lz] of legs) {
      const leg = new THREE.Mesh(legGeo, faceMat);
      leg.position.set(lx, 0.21, lz);
      sheep.add(leg);
    }
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 0.96, 0.68);
    const headSphere = new THREE.Mesh(
      trackGeoFn(new THREE.SphereGeometry(0.32, 12, 10)),
      faceMat
    );
    headSphere.scale.set(0.95, 0.92, 1.15);
    headGrp.add(headSphere);
    const hairTuft = new THREE.Mesh(puffGeo, woolMat);
    hairTuft.scale.set(0.56, 0.38, 0.52);
    hairTuft.position.set(0, 0.26, -0.02);
    headGrp.add(hairTuft);
    const earGeo = trackGeoFn(new THREE.SphereGeometry(0.14, 8, 6));
    const earL = new THREE.Mesh(earGeo, faceMat);
    earL.scale.set(1.35, 0.52, 0.72);
    earL.position.set(-0.34, 0.04, -0.04);
    earL.rotation.z = 0.42;
    const earR = new THREE.Mesh(earGeo, faceMat);
    earR.scale.set(1.35, 0.52, 0.72);
    earR.position.set(0.34, 0.04, -0.04);
    earR.rotation.z = -0.42;
    const blushL = new THREE.Mesh(
      trackGeoFn(new THREE.SphereGeometry(0.06, 6, 6)),
      pinkMat
    );
    blushL.position.set(-0.18, -0.07, 0.25);
    const blushR = blushL.clone();
    blushR.position.x = 0.18;
    const nose = new THREE.Mesh(
      trackGeoFn(new THREE.SphereGeometry(0.065, 8, 6)),
      pinkMat
    );
    nose.position.set(0, -0.08, 0.34);
    const eyeGeo = trackGeoFn(new THREE.SphereGeometry(0.088, 10, 8));
    const pupilGeo = trackGeoFn(new THREE.SphereGeometry(0.056, 8, 6));
    const glintGeo = trackGeoFn(new THREE.SphereGeometry(0.022, 6, 6));
    for (const side of [-1, 1]) {
      const ew = new THREE.Mesh(eyeGeo, eyeWhiteMat);
      ew.position.set(side * 0.14, 0.06, 0.25);
      const ep = new THREE.Mesh(pupilGeo, eyePupilMat);
      ep.position.set(side * 0.14, 0.06, 0.31);
      const eg = new THREE.Mesh(glintGeo, eyeWhiteMat);
      eg.position.set(side * 0.115, 0.09, 0.355);
      headGrp.add(ew, ep, eg);
    }
    headGrp.add(earL, earR, blushL, blushR, nose);
    headGrp.name = 'SheepHead';
    sheep.add(headGrp);
    return sheep;
  };

  const update = (dt: number, elapsed: number) => {
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      const t = elapsed + npc.phaseOffset;

      if (npc.sheeped && npc.sheepGroup) {
        if (npc.sheepTimer !== undefined) {
          npc.sheepTimer -= dt;
          if (npc.sheepTimer <= 0) {
            npc.sheeped = false;
            npc.sheepTimer = 0;
            npc.sheepGroup.visible = false;
            npc.body.visible = true;
            npc.head.visible = true;
            npc.leftArm.visible = true;
            npc.rightArm.visible = true;
            npc.leftLeg.visible = true;
            npc.rightLeg.visible = true;
            npc.interactive.label = npc.name;
            continue;
          }
        }
        // Cute fluffy sheep hops happily for 20s
        npc.sheepGroup.position.y = Math.abs(Math.sin(t * 4.8)) * 0.18;
        npc.sheepGroup.rotation.z = Math.sin(t * 4.8) * 0.05;
        const shHead = npc.sheepGroup.getObjectByName('SheepHead');
        if (shHead) shHead.rotation.x = Math.sin(t * 2.4) * 0.16;
      }

      if (npc.role === 'prefect' && npc.waypoints && npc.wpIndex !== undefined) {
        if (npc.pauseTimer && npc.pauseTimer > 0) {
          npc.pauseTimer -= dt;
          npc.leftLeg.rotation.x = THREE.MathUtils.damp(npc.leftLeg.rotation.x, 0, 10, dt);
          npc.rightLeg.rotation.x = THREE.MathUtils.damp(npc.rightLeg.rotation.x, 0, 10, dt);
          npc.leftArm.rotation.x = THREE.MathUtils.damp(npc.leftArm.rotation.x, 0, 10, dt);
          npc.rightArm.rotation.x = THREE.MathUtils.damp(npc.rightArm.rotation.x, 0, 10, dt);
          npc.head.rotation.y = Math.sin(t * 2.2) * 0.45;
        } else {
          const target = npc.waypoints[npc.wpIndex];
          const arrived = walkToward(npc, target.x, target.z, npc.speed ?? 4.2, dt, t);
          if (arrived) {
            npc.wpIndex = (npc.wpIndex + 1) % npc.waypoints.length;
            npc.pauseTimer = 1.1;
          }
        }
        npc.interactive.worldPos.set(npc.root.position.x, 1.1, npc.root.position.z);
        continue;
      }

      if (npc.slots && npc.slots.length >= 2 && npc.parkSpot) {
        const sched = (elapsed + npc.cohortOffset) % (CYCLE_LEN * 2);
        const slotIdx = sched < CYCLE_LEN ? 0 : 1;
        const phase = sched % CYCLE_LEN;
        const slot = npc.slots[slotIdx];
        const prevSlot = npc.slots[1 - slotIdx];

        if (phase < 24) {
          // 0..24s: Walk to classroom seat/podium & stay in class!
          const arrived = walkToward(npc, slot.seatPos.x, slot.seatPos.z, 6.2, dt, t);
          if (arrived) {
            if (npc.role === 'teacher') {
              npc.root.position.y = 0;
              npc.root.rotation.y = THREE.MathUtils.damp(
                npc.root.rotation.y,
                slot.seatYaw,
                6,
                dt
              );
              const teachCycle = t % 12;
              if (teachCycle < 7) {
                npc.leftArm.rotation.x = -0.5 + Math.sin(t * 4) * 0.35;
                npc.rightArm.rotation.x = -0.65 + Math.cos(t * 3.8) * 0.4;
                npc.leftLeg.rotation.x = THREE.MathUtils.damp(npc.leftLeg.rotation.x, 0, 8, dt);
                npc.rightLeg.rotation.x = THREE.MathUtils.damp(npc.rightLeg.rotation.x, 0, 8, dt);
                npc.head.rotation.y = Math.sin(t * 1.4) * 0.22;
              } else {
                npc.root.rotation.y = THREE.MathUtils.damp(
                  npc.root.rotation.y,
                  slot.seatYaw + Math.PI,
                  6,
                  dt
                );
                npc.rightArm.rotation.x = -1.7 + Math.sin(t * 8) * 0.22;
                npc.head.rotation.y = 0;
              }
            } else {
              // Seated student in classroom
              const targetY = (slot.seatPos.y ?? 0.78) - 0.42;
              npc.root.position.y = THREE.MathUtils.damp(npc.root.position.y, targetY, 12, dt);
              npc.root.rotation.y = THREE.MathUtils.damp(
                npc.root.rotation.y,
                slot.seatYaw,
                8,
                dt
              );
              npc.leftLeg.rotation.x = THREE.MathUtils.damp(
                npc.leftLeg.rotation.x,
                -Math.PI * 0.44,
                10,
                dt
              );
              npc.rightLeg.rotation.x = THREE.MathUtils.damp(
                npc.rightLeg.rotation.x,
                -Math.PI * 0.44,
                10,
                dt
              );
              const sCycle = t % 12;
              if (sCycle < 7) {
                npc.rightArm.rotation.x = -0.85 + Math.sin(t * 8) * 0.15;
                npc.leftArm.rotation.x = -0.5;
              } else {
                npc.rightArm.rotation.x = THREE.MathUtils.damp(
                  npc.rightArm.rotation.x,
                  -2.55,
                  10,
                  dt
                );
              }
            }
          }
        } else if (phase < 29) {
          // 24..29s: Exit classroom door heading toward Parquesito Arcoíris
          walkToward(npc, slot.doorExit.x, slot.doorExit.z, 7.2, dt, t);
        } else if (phase < 46) {
          // 29..46s: Walk to & play in Parquesito Arcoíris!
          const arrived = walkToward(npc, npc.parkSpot.x, npc.parkSpot.z, 9.5, dt, t);
          if (arrived) {
            const wanderX = npc.parkSpot.x + Math.sin(t * 0.7) * 3.5;
            const wanderZ = npc.parkSpot.z + Math.cos(t * 0.6) * 3.5;
            walkToward(npc, wanderX, wanderZ, 2.8, dt, t);
          }
        } else {
          // 46..54s: Walk from Park toward the rotated classroom door
          const nextSlot = prevSlot;
          walkToward(npc, nextSlot.doorExit.x, nextSlot.doorExit.z, 9.8, dt, t);
        }

        npc.interactive.worldPos.set(
          npc.root.position.x,
          npc.root.position.y + 1.0,
          npc.root.position.z
        );
      }
    }
  };

  const getPrefects = (): PrefectSnapshot[] =>
    prefects.map((p) => ({
      id: p.id,
      name: p.name,
      x: p.root.position.x,
      z: p.root.position.z,
      yaw: p.root.rotation.y,
    }));

  const transformNearestToSheep = (
    px: number,
    pz: number,
    maxRange: number
  ): { hit: boolean; name: string; x: number; z: number } => {
    let best: NPCRig | null = null;
    let bestD = maxRange;
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (npc.sheeped) continue;
      const d = Math.hypot(npc.root.position.x - px, npc.root.position.z - pz);
      if (d < bestD) {
        bestD = d;
        best = npc;
      }
    }
    if (!best) return { hit: false, name: '', x: 0, z: 0 };
    best.sheeped = true;
    best.sheepTimer = 20.0;
    best.body.visible = false;
    best.head.visible = false;
    best.leftArm.visible = false;
    best.rightArm.visible = false;
    best.leftLeg.visible = false;
    best.rightLeg.visible = false;
    if (!best.sheepGroup) {
      best.sheepGroup = buildCuteSheepRig(trackGeo, trackMat);
      best.root.add(best.sheepGroup);
    } else {
      best.sheepGroup.visible = true;
    }
    best.interactive.label = `🐑 ${best.name} (Borreguito)`;
    return {
      hit: true,
      name: best.name,
      x: best.root.position.x,
      z: best.root.position.z,
    };
  };

  return { update, getPrefects, transformNearestToSheep };
}
