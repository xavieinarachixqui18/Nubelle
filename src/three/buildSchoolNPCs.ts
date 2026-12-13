import * as THREE from 'three';
import { SCHOOL_BUILDINGS } from './schoolMapData';
import type { InteractiveObject } from './buildSchoolWorld';

export interface SchoolNPCSystem {
  update: (dt: number, elapsed: number) => void;
}

interface NPCRig {
  id: string;
  name: string;
  role: 'teacher' | 'student';
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  interactive: InteractiveObject;
  // Teacher state
  homePos: THREE.Vector3;
  faceStudentYaw: number;
  faceBoardYaw: number;
  chalkboard?: InteractiveObject;
  phaseOffset: number;
  lastSlideCycle?: number;
  // Seated student state
  seated?: boolean;
  // Wandering student state
  waypoints?: THREE.Vector3[];
  wpIndex?: number;
  pauseTimer?: number;
}

function createNpcFaceTexture(isTeacher: boolean, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fff1f4';
  ctx.fillRect(0, 0, 256, 256);

  // Cute rosy cheeks
  ctx.fillStyle = 'rgba(255, 145, 180, 0.45)';
  ctx.beginPath();
  ctx.ellipse(54, 152, 22, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(202, 152, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sparkling anime/Roblox eyes
  [82, 174].forEach((ex) => {
    ctx.fillStyle = '#241830';
    ctx.beginPath();
    ctx.ellipse(ex, 118, 22, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isTeacher ? '#78b4ff' : '#d68cff';
    ctx.beginPath();
    ctx.ellipse(ex, 124, 15, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 7, 108, 7, 0, Math.PI * 2);
    ctx.arc(ex + 6, 128, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Glasses for teachers
  if (isTeacher) {
    ctx.strokeStyle = '#241830';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 86, 68, 60);
    ctx.strokeRect(140, 86, 68, 60);
    ctx.beginPath();
    ctx.moveTo(116, 114);
    ctx.lineTo(140, 114);
    ctx.stroke();
  }

  // Cute smile
  ctx.strokeStyle = '#3b243d';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 152, 18, 0.15 * Math.PI, 0.85 * Math.PI);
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

  // Shared NPC Textures & Materials
  const studentFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createNpcFaceTexture(false, maxAnisotropy)),
      roughness: 0.4,
    })
  );
  const teacherFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createNpcFaceTexture(true, maxAnisotropy)),
      roughness: 0.4,
    })
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff1f4, roughness: 0.5 })
  );
  const darkPantsMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4466, roughness: 0.72 })
  );
  const chalkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
  );

  const outfitPalette = [
    0xffa8cb, // pastel pink
    0x99d6ff, // sky blue
    0xa5eba8, // mint green
    0xffe28a, // butter yellow
    0xcda8ff, // lavender
    0xffb894, // peach
  ].map((c) => trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 })));

  const hairPalette = [
    0x5e3d4f, // dark plum brown
    0xffc79e, // honey blonde
    0x99c9ff, // pastel blue
    0xffadd2, // cotton pink
    0xc5a8ff, // soft lilac
  ].map((c) => trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.68 })));

  // Shared Roblox-Chibi NPC Geometries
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
    role: 'teacher' | 'student',
    outfitIdx: number,
    hairIdx: number,
    scale: number,
    lines: string[]
  ): NPCRig => {
    const root = new THREE.Group();
    root.scale.setScalar(scale);

    const body = new THREE.Group();
    root.add(body);

    const shirtMat = outfitPalette[outfitIdx % outfitPalette.length];
    const hairMat = hairPalette[hairIdx % hairPalette.length];

    // Legs (pivot at hip y = 0.62)
    const buildLeg = (lx: number) => {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.62, 0);
      const leg = new THREE.Mesh(legGeo, role === 'teacher' ? darkPantsMat : shirtMat);
      leg.position.y = -0.31;
      leg.castShadow = true;
      addOutline(leg, 1.12, 1.06, 1.12, true);
      lg.add(leg);
      body.add(lg);
      return lg;
    };
    const leftLeg = buildLeg(-0.16);
    const rightLeg = buildLeg(0.16);

    // Torso
    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.y = 0.96;
    torso.castShadow = true;
    addOutline(torso, 1.07, 1.06, 1.1, true);
    body.add(torso);

    // Backpack for students
    if (role === 'student') {
      const pack = new THREE.Mesh(
        backpackGeo,
        outfitPalette[(outfitIdx + 2) % outfitPalette.length]
      );
      pack.position.set(0, 0.96, -0.28);
      addOutline(pack, 1.1, 1.1, 1.14, true);
      body.add(pack);
    }

    // Arms (pivot at shoulder y = 1.24)
    const buildArm = (ax: number, hasChalk = false) => {
      const ag = new THREE.Group();
      ag.position.set(ax, 1.24, 0);
      const arm = new THREE.Mesh(armGeo, skinMat);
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

    // Head
    const head = new THREE.Group();
    head.position.set(0, 1.64, 0);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.castShadow = true;
    addOutline(headMesh, 1.06, 1.07, 1.07, true);

    const facePlane = new THREE.Mesh(
      facePlaneGeo,
      role === 'teacher' ? teacherFaceMat : studentFaceMat
    );
    facePlane.position.set(0, -0.01, 0.345);

    const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
    hairCap.position.set(0, 0.22, -0.03);
    addOutline(hairCap, 1.06, 1.1, 1.06, true);

    head.add(headMesh, facePlane, hairCap);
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
      homePos: new THREE.Vector3(),
      faceStudentYaw: 0,
      faceBoardYaw: Math.PI,
      phaseOffset: Math.random() * Math.PI * 2,
    };
  };

  // =========================================================================
  // 1. PLACE TEACHERS (Maestros) IN EVERY CLASSROOM & LIBRARY
  // =========================================================================
  const teacherProfiles: Record<string, { name: string; lines: string[]; outfit: number; hair: number }> = {
    'salon-norte-a': {
      name: 'Prof. Luna',
      outfit: 0,
      hair: 4,
      lines: [
        'Prof. Luna: ¡Bienvenida al Salón de Arte, Nubelle!',
        'Prof. Luna: Hoy pintamos arcoíris con gis pastel.',
        'Prof. Luna: Puedes sentarte en cualquier banca libre.',
      ],
    },
    'salon-norte-b': {
      name: 'Prof. Sol',
      outfit: 3,
      hair: 1,
      lines: [
        'Prof. Sol: ¡Hola Nubelle! En Música practicamos melodías.',
        'Prof. Sol: ¡Do, Re, Mi, Fa, Sol, Arcoíris!',
      ],
    },
    'salon-oeste-a': {
      name: 'Mtra. Estrella',
      outfit: 1,
      hair: 2,
      lines: [
        'Mtra. Estrella: ¡Bienvenida al Salón 1-A!',
        'Mtra. Estrella: Lee la pizarra para ver los ejercicios de hoy.',
      ],
    },
    'salon-oeste-b': {
      name: 'Prof. Mateo',
      outfit: 4,
      hair: 0,
      lines: [
        'Prof. Mateo: ¡Qué gusto verte en el Salón 2-B!',
        'Prof. Mateo: Los alumnos están levantando la mano para participar.',
      ],
    },
    'academia-central': {
      name: 'Dir. Aurora',
      outfit: 5,
      hair: 3,
      lines: [
        'Dir. Aurora: ¡Bienvenida a la Academia Arcoíris!',
        'Dir. Aurora: Explora los salones, la biblioteca y la ciudad.',
      ],
    },
    'salon-este': {
      name: 'Prof. Leo',
      outfit: 2,
      hair: 0,
      lines: [
        'Prof. Leo: ¡Clase de Ciencias! Hoy estudiamos las nubes y colores.',
        'Prof. Leo: Revisa los cuadernos sobre las mesas.',
      ],
    },
    'biblioteca-arcoiris': {
      name: 'Bibl. Clara',
      outfit: 4,
      hair: 1,
      lines: [
        'Bibl. Clara: ¡Shh! Bienvenida a la Biblioteca Arcoíris.',
        'Bibl. Clara: Tenemos libros de todos los colores para leer.',
      ],
    },
  };

  SCHOOL_BUILDINGS.forEach((room) => {
    const profile = teacherProfiles[room.id];
    if (!profile) return;
    const board = interactives.find((i) => i.id === `${room.id}-board`);
    const boardYaw = board ? board.mesh.rotation.y : 0;
    // Stand 1.75m in front of the chalkboard along its facing normal (+local Z)
    const dirX = Math.sin(boardYaw);
    const dirZ = Math.cos(boardYaw);
    const tx = (board ? board.worldPos.x : room.cx) + dirX * 1.75;
    const tz = (board ? board.worldPos.z : room.cz) + dirZ * 1.75;

    const rig = createChibiRig(
      `npc-teacher-${room.id}`,
      profile.name,
      'teacher',
      profile.outfit,
      profile.hair,
      0.92,
      profile.lines
    );
    rig.root.position.set(tx, 0, tz);
    rig.homePos.set(tx, 0, tz);
    rig.faceStudentYaw = boardYaw;
    rig.faceBoardYaw = boardYaw + Math.PI;
    rig.chalkboard = board;
    rig.interactive.worldPos.set(tx, 1.1, tz);
    npcs.push(rig);
  });

  // =========================================================================
  // 2. PLACE SEATED STUDENTS ON REAL CLASSROOM BENCHES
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
    '¡Estoy tomando notas de la pizarra!',
    '¡Me encanta estudiar en la Academia Arcoíris!',
    '¡Levanté la mano porque me sé la respuesta!',
    '¡Mira qué bonitas se ven las ventanas!',
    '¿Ya visitaste las casas de nube afuera?',
  ];

  let sIdx = 0;
  SCHOOL_BUILDINGS.forEach((room) => {
    if (room.kind !== 'classroom' && room.kind !== 'main_hall' && room.kind !== 'library') {
      return;
    }
    const roomBenches = interactives.filter(
      (i) =>
        i.kind === 'bench' &&
        i.id.startsWith(`${room.id}-`) &&
        !i.id.includes('teacher') &&
        i.seatPos
    );
    // Seat 2 students per classroom (1 in library) so plenty of empty benches remain for Nubelle
    const count = room.kind === 'library' ? 1 : 2;
    for (let b = 0; b < Math.min(count, roomBenches.length); b++) {
      // Pick spread-out benches (index 0 and index 2 if available)
      const bench = roomBenches[b * 2 < roomBenches.length ? b * 2 : b];
      if (!bench.seatPos) continue;
      const name = studentNames[sIdx % studentNames.length];
      bench.occupiedBy = name;

      const rig = createChibiRig(
        `npc-student-${room.id}-${b}`,
        name,
        'student',
        sIdx + 1,
        sIdx + 2,
        0.78,
        studentSayings.map((line) => `${name}: ${line}`)
      );
      rig.seated = true;
      rig.root.position.set(bench.seatPos.x, (bench.seatPos.y ?? 0.78) - 0.42, bench.seatPos.z);
      rig.root.rotation.y = bench.seatYaw ?? 0;
      rig.homePos.copy(rig.root.position);
      rig.leftLeg.rotation.x = -Math.PI * 0.44;
      rig.rightLeg.rotation.x = -Math.PI * 0.44;
      rig.interactive.worldPos.set(bench.seatPos.x, 1.0, bench.seatPos.z);
      npcs.push(rig);
      sIdx++;
    }
  });

  // =========================================================================
  // 3. PLACE STROLLING STUDENTS ON ENLARGED SCHOOL WALKWAYS & PARK
  // =========================================================================
  const walkerLoops: { name: string; pts: THREE.Vector3[]; outfit: number; hair: number }[] = [
    {
      name: 'Kira',
      outfit: 0,
      hair: 2,
      pts: [
        new THREE.Vector3(-16.8, 0, -33.6),
        new THREE.Vector3(-16.8, 0, 37.6),
        new THREE.Vector3(-33.6, 0, 37.6),
        new THREE.Vector3(-33.6, 0, 4.2),
      ],
    },
    {
      name: 'Nico',
      outfit: 2,
      hair: 0,
      pts: [
        new THREE.Vector3(-50.4, 0, 4.2),
        new THREE.Vector3(-11.2, 0, 4.2),
        new THREE.Vector3(-11.2, 0, 37.6),
        new THREE.Vector3(-33.6, 0, 37.6),
      ],
    },
    {
      name: 'Hana',
      outfit: 4,
      hair: 3,
      pts: [
        new THREE.Vector3(33.6, 0, 37.6),
        new THREE.Vector3(-5.6, 0, 37.6),
        new THREE.Vector3(-5.6, 0, 4.2),
        new THREE.Vector3(33.6, 0, 4.2),
      ],
    },
    {
      name: 'Leo',
      outfit: 1,
      hair: 1,
      pts: [
        new THREE.Vector3(-84.0, 0, 44.0),
        new THREE.Vector3(-84.0, 0, 69.0),
        new THREE.Vector3(-74.0, 0, 69.0),
        new THREE.Vector3(-67.0, 0, 68.0),
      ],
    },
    {
      name: 'Mía P.',
      outfit: 5,
      hair: 2,
      pts: [
        new THREE.Vector3(-55.5, 0, 44.5),
        new THREE.Vector3(-55.5, 0, 68.0),
        new THREE.Vector3(-66.0, 0, 68.0),
        new THREE.Vector3(-66.0, 0, 44.5),
      ],
    },
  ];

  walkerLoops.forEach((w, idx) => {
    const isParkWalker = idx >= 3;
    const rig = createChibiRig(
      `npc-walker-${idx}`,
      w.name,
      'student',
      w.outfit,
      w.hair,
      0.8,
      isParkWalker
        ? [
            `${w.name}: ¡El puente arcoíris del parquesito está súper divertido!`,
            `${w.name}: ¿Ya te subiste al subibaja o a la resbaladilla del castillo?`,
            `${w.name}: ¡Mira la casita túnel con aros de colores!`,
          ]
        : [
            `${w.name}: ¡Voy camino a mi siguiente clase!`,
            `${w.name}: ¡Qué grande y espaciosa está la Academia Arcoíris!`,
            `${w.name}: ¿Ya visitaste el nuevo Parquesito Arcoíris al suroeste?`,
          ]
    );
    rig.waypoints = w.pts;
    rig.wpIndex = 1;
    rig.pauseTimer = 0;
    rig.root.position.copy(w.pts[0]);
    rig.interactive.worldPos.set(w.pts[0].x, 1.0, w.pts[0].z);
    npcs.push(rig);
  });

  // =========================================================================
  // 4. UPDATE LOOP FOR CLASSROOM & COURTYARD BEHAVIORS
  // =========================================================================
  const update = (dt: number, elapsed: number) => {
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      const t = elapsed + npc.phaseOffset;

      if (npc.role === 'teacher') {
        // 16s classroom cycle: 0..6 explaining, 6..11 writing on chalkboard, 11..16 pacing
        const cycle = t % 16;
        const cycleIdx = Math.floor(t / 16);
        const tangentX = Math.cos(npc.faceStudentYaw);
        const tangentZ = -Math.sin(npc.faceStudentYaw);

        if (cycle < 6) {
          // Explaining to students
          npc.root.rotation.y = THREE.MathUtils.damp(npc.root.rotation.y, npc.faceStudentYaw, 6, dt);
          npc.leftArm.rotation.x = -0.5 + Math.sin(t * 4.2) * 0.35;
          npc.rightArm.rotation.x = -0.65 + Math.cos(t * 3.8) * 0.4;
          npc.leftLeg.rotation.x = THREE.MathUtils.damp(npc.leftLeg.rotation.x, 0, 8, dt);
          npc.rightLeg.rotation.x = THREE.MathUtils.damp(npc.rightLeg.rotation.x, 0, 8, dt);
          npc.head.rotation.y = Math.sin(t * 1.4) * 0.22;
          npc.body.position.y = Math.sin(t * 2.5) * 0.015;
        } else if (cycle < 11) {
          // Writing on chalkboard
          npc.root.rotation.y = THREE.MathUtils.damp(npc.root.rotation.y, npc.faceBoardYaw, 6, dt);
          npc.rightArm.rotation.x = -1.75 + Math.sin(t * 8.5) * 0.22;
          npc.rightArm.rotation.z = Math.cos(t * 5.5) * 0.2;
          npc.leftArm.rotation.x = THREE.MathUtils.damp(npc.leftArm.rotation.x, -0.15, 8, dt);
          npc.head.rotation.y = 0;
          if (npc.lastSlideCycle !== cycleIdx && npc.chalkboard && cycle > 9.5) {
            npc.lastSlideCycle = cycleIdx;
            npc.chalkboard.chalkIndex = ((npc.chalkboard.chalkIndex ?? 0) + 1) % 4;
            if (npc.chalkboard.chalkCanvas && npc.chalkboard.chalkTexture) {
              // Lazy redraw is handled cleanly without importing circularly; simple chalk dot accent or keep intact
            }
          }
        } else {
          // Gentle pacing in front of class
          const paceOffset = Math.sin((cycle - 11) * 0.9) * 1.15;
          const targetX = npc.homePos.x + tangentX * paceOffset;
          const targetZ = npc.homePos.z + tangentZ * paceOffset;
          const dx = targetX - npc.root.position.x;
          const dz = targetZ - npc.root.position.z;
          if (Math.hypot(dx, dz) > 0.03) {
            npc.root.position.x += dx * Math.min(1, dt * 3);
            npc.root.position.z += dz * Math.min(1, dt * 3);
            const stride = Math.sin(t * 7) * 0.35;
            npc.leftLeg.rotation.x = stride;
            npc.rightLeg.rotation.x = -stride;
            npc.leftArm.rotation.x = -stride * 0.5;
            npc.rightArm.rotation.x = stride * 0.5;
          }
          npc.root.rotation.y = THREE.MathUtils.damp(npc.root.rotation.y, npc.faceStudentYaw, 6, dt);
          npc.rightArm.rotation.z = THREE.MathUtils.damp(npc.rightArm.rotation.z, 0, 8, dt);
        }
        npc.interactive.worldPos.set(npc.root.position.x, 1.1, npc.root.position.z);
      } else if (npc.seated) {
        // Seated student cycle: 0..6 listening, 6..11 writing_notes, 11..15 raising_hand
        const cycle = t % 15;
        if (cycle < 6) {
          npc.head.rotation.x = Math.sin(t * 1.5) * 0.06;
          npc.head.rotation.y = Math.sin(t * 0.9) * 0.14;
          npc.rightArm.rotation.x = THREE.MathUtils.damp(npc.rightArm.rotation.x, -0.45, 8, dt);
          npc.leftArm.rotation.x = THREE.MathUtils.damp(npc.leftArm.rotation.x, -0.45, 8, dt);
          npc.body.position.y = Math.sin(t * 2.2) * 0.01;
        } else if (cycle < 11) {
          // Writing notes on desk
          npc.head.rotation.x = 0.24;
          npc.head.rotation.y = 0;
          npc.rightArm.rotation.x = -0.85 + Math.sin(t * 10) * 0.18;
          npc.leftArm.rotation.x = -0.55;
        } else {
          // Raising hand eagerly!
          npc.head.rotation.x = -0.08;
          npc.rightArm.rotation.x = THREE.MathUtils.damp(npc.rightArm.rotation.x, -2.65, 10, dt);
          npc.body.position.y = Math.abs(Math.sin(t * 5.2)) * 0.04;
        }
      } else if (npc.waypoints && npc.wpIndex !== undefined) {
        // Strolling courtyard student
        if (npc.pauseTimer && npc.pauseTimer > 0) {
          npc.pauseTimer -= dt;
          npc.leftLeg.rotation.x = THREE.MathUtils.damp(npc.leftLeg.rotation.x, 0, 10, dt);
          npc.rightLeg.rotation.x = THREE.MathUtils.damp(npc.rightLeg.rotation.x, 0, 10, dt);
          npc.leftArm.rotation.x = THREE.MathUtils.damp(npc.leftArm.rotation.x, 0, 10, dt);
          npc.rightArm.rotation.x = THREE.MathUtils.damp(npc.rightArm.rotation.x, 0, 10, dt);
          npc.head.rotation.y = Math.sin(t * 2) * 0.25;
        } else {
          const target = npc.waypoints[npc.wpIndex];
          const dx = target.x - npc.root.position.x;
          const dz = target.z - npc.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.25) {
            npc.wpIndex = (npc.wpIndex + 1) % npc.waypoints.length;
            npc.pauseTimer = 1.4;
          } else {
            const speed = 3.2;
            npc.root.position.x += (dx / dist) * speed * dt;
            npc.root.position.z += (dz / dist) * speed * dt;
            const yaw = Math.atan2(dx, dz);
            let diff = yaw - npc.root.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            npc.root.rotation.y += diff * Math.min(1, dt * 8);

            const stride = Math.sin(t * 8) * 0.48;
            npc.leftLeg.rotation.x = stride;
            npc.rightLeg.rotation.x = -stride;
            npc.leftArm.rotation.x = -stride * 0.55;
            npc.rightArm.rotation.x = stride * 0.55;
            npc.head.rotation.y = 0;
          }
        }
        npc.interactive.worldPos.set(npc.root.position.x, 1.0, npc.root.position.z);
      }
    }
  };

  return { update };
}
