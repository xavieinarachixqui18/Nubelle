// Campus layout & building geometry matching the provided map (IMG_20261212_165651_58cb6fa8.jpg)
// Scaled up ~1.4x for spacious, effortless exploration of "Academia Arcoíris", "Biblioteca Arcoíris",
// and the new "Parquesito Arcoíris".

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  id?: string;
  questTag?: 'tinyMode';
}

export type BuildingKind =
  | 'classroom'
  | 'main_hall'
  | 'library'
  | 'restroom'
  | 'booth'
  | 'house'
  | 'detention'
  | 'shop';

export type ClassSubject = 'math' | 'drawing' | 'english';

export type DoorSide = 'north' | 'south' | 'east' | 'west';

export interface RoomSpec {
  id: string;
  name: string;
  kind: BuildingKind;
  subject?: ClassSubject;
  // Center X, Z in enlarged campus space (campus spans X: -50..+50, Z: -39..+39)
  cx: number;
  cz: number;
  width: number;
  depth: number;
  height: number;
  wallColor: number;
  roofColor: number;
  doorSide: DoorSide;
  doorOffset?: number;
  signText?: string;
  hasSecondDoor?: { side: DoorSide; offset?: number };
}

export const DETENTION_ROOM_ID = 'detencion';

export const CAMPUS_BOUNDS = {
  minX: -100,
  maxX: 100,
  minZ: -78,
  maxZ: 78,
};

export const PARK_ZONE = {
  id: 'parquesito-arcoiris',
  name: 'Parquesito Arcoíris',
  cx: -65.0,
  cz: 57.0,
  width: 52,
  depth: 32,
};

// Map-faithful building placements (~2x grand scale relative to Nubelle):
// North border = Av. del Sol (-Z)
// West border = Vía Láctea (-X)
// South border = Diamante (+Z)
// East border = Jardín El Sol (+X)
export const SCHOOL_BUILDINGS: RoomSpec[] = [
  // 1. NW Entrance Booth
  {
    id: 'booth-nw',
    name: 'Caseta de Entrada',
    kind: 'booth',
    cx: -64.4,
    cz: -53.2,
    width: 16.0,
    depth: 14.8,
    height: 9.6,
    wallColor: 0xffe0ee,
    roofColor: 0xffa6cb,
    doorSide: 'south',
  },
  // 2. North Wing along Av. del Sol (Drawing & Math)
  {
    id: 'salon-norte-a',
    name: 'Salón de Dibujo',
    kind: 'classroom',
    subject: 'drawing',
    cx: -14.0,
    cz: -51.8,
    width: 40.6,
    depth: 24.4,
    height: 11.2,
    wallColor: 0xfff5dc,
    roofColor: 0xffe08a,
    doorSide: 'south',
    doorOffset: -5.6,
    signText: 'SALÓN DE DIBUJO',
  },
  {
    id: 'salon-norte-b',
    name: 'Salón de Matemáticas',
    kind: 'classroom',
    subject: 'math',
    cx: 29.4,
    cz: -51.8,
    width: 40.6,
    depth: 24.4,
    height: 11.2,
    wallColor: 0xe6f8ea,
    roofColor: 0x9be3ad,
    doorSide: 'south',
    doorOffset: 5.6,
    signText: 'MATEMÁTICAS',
  },
  // 3. Upper-Left Horizontal Wing (English)
  {
    id: 'salon-oeste-a',
    name: 'Salón de Inglés 1-A',
    kind: 'classroom',
    subject: 'english',
    cx: -47.6,
    cz: -18.2,
    width: 67.2,
    depth: 26.8,
    height: 11.6,
    wallColor: 0xe8f4ff,
    roofColor: 0x9ad1ff,
    doorSide: 'south',
    doorOffset: 11.2,
    signText: 'INGLÉS 1-A',
  },
  // 4. Lower-Left Horizontal Wing (Drawing)
  {
    id: 'salon-oeste-b',
    name: 'Salón de Dibujo 2-B',
    kind: 'classroom',
    subject: 'drawing',
    cx: -47.6,
    cz: 23.8,
    width: 67.2,
    depth: 26.8,
    height: 11.6,
    wallColor: 0xf6ebff,
    roofColor: 0xc9a8ff,
    doorSide: 'north',
    doorOffset: -8.4,
    signText: 'DIBUJO 2-B',
  },
  // 5. Center Vertical Wing ("ACADEMIA ARCOÍRIS" Main Building - English)
  {
    id: 'academia-central',
    name: 'Academia Arcoíris (Inglés)',
    kind: 'main_hall',
    subject: 'english',
    cx: 9.8,
    cz: 4.2,
    width: 32.8,
    depth: 54.6,
    height: 12.8,
    wallColor: 0xfff0f7,
    roofColor: 0xff9ec8,
    doorSide: 'west',
    doorOffset: 0,
    signText: 'ACADEMIA ARCOÍRIS',
    hasSecondDoor: { side: 'east', offset: 0 },
  },
  // 6. East Vertical Wing (Math)
  {
    id: 'salon-este',
    name: 'Salón de Matemáticas 2',
    kind: 'classroom',
    subject: 'math',
    cx: 60.2,
    cz: 4.2,
    width: 37.8,
    depth: 61.6,
    height: 12.0,
    wallColor: 0xfff8e6,
    roofColor: 0xffc68a,
    doorSide: 'west',
    doorOffset: 0,
    signText: 'MATEMÁTICAS 2',
  },
  // 7. South-Left Wing ("BIBLIOTECA ARCOÍRIS")
  {
    id: 'biblioteca-arcoiris',
    name: 'Biblioteca Arcoíris',
    kind: 'library',
    cx: -12.6,
    cz: 54.6,
    width: 37.8,
    depth: 24.4,
    height: 11.2,
    wallColor: 0xebf8ff,
    roofColor: 0x8fd2ff,
    doorSide: 'north',
    doorOffset: 0,
    signText: 'BIBLIOTECA ARCOÍRIS',
  },
  // 8. South-Right Wing (BAÑOS)
  {
    id: 'banos-academia',
    name: 'Baños',
    kind: 'restroom',
    cx: 37.8,
    cz: 54.6,
    width: 37.8,
    depth: 24.4,
    height: 10.8,
    wallColor: 0xf4f0ff,
    roofColor: 0xb9b0ff,
    doorSide: 'north',
    doorOffset: 0,
    signText: 'BAÑOS',
  },
  // 9. North-East Detention Room ("DETENCIÓN")
  {
    id: DETENTION_ROOM_ID,
    name: 'Salón de Detención',
    kind: 'detention',
    cx: 66.0,
    cz: -51.8,
    width: 20.0,
    depth: 20.0,
    height: 10.6,
    wallColor: 0xe3e7f2,
    roofColor: 0x626b8c,
    doorSide: 'south',
    doorOffset: 0,
    signText: 'DETENCIÓN',
  },
];

export const CAMPUS_STREETS = [
  { label: 'Av. del Sol', x: 0, z: -93.0, rot: 0 },
  { label: 'Vía Láctea', x: -115.0, z: 0, rot: -Math.PI / 2 },
  { label: 'Diamante', x: 0, z: 93.0, rot: 0 },
  { label: 'Jardín El Sol', x: 116.0, z: 60.0, rot: 0 },
];

export const SOCCER_FIELD = {
  id: 'cancha-arcoiris',
  name: 'Cancha de Fútbol Arcoíris',
  cx: 244,
  cz: 0,
  width: 64,
  depth: 48,
  cols: 8,
  rows: 6,
  tileSize: 8,
};

export interface LavaColorSpec {
  id: number;
  name: string;
  hex: string;
  num: number;
}

export const LAVA_COLORS: LavaColorSpec[] = [
  { id: 0, name: 'Rojo', hex: '#ff4769', num: 0xff4769 },
  { id: 1, name: 'Naranja', hex: '#ff9636', num: 0xff9636 },
  { id: 2, name: 'Amarillo', hex: '#ffe142', num: 0xffe142 },
  { id: 3, name: 'Verde', hex: '#44d97b', num: 0x44d97b },
  { id: 4, name: 'Azul', hex: '#38b6ff', num: 0x38b6ff },
  { id: 5, name: 'Morado', hex: '#b06bff', num: 0xb06bff },
];

export function generateBalancedLavaBoard(): number[] {
  const total = SOCCER_FIELD.cols * SOCCER_FIELD.rows;
  const board: number[] = [];
  for (let i = 0; i < total; i++) {
    board.push(i % LAVA_COLORS.length);
  }
  for (let i = board.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = board[i];
    board[i] = board[j];
    board[j] = tmp;
  }
  return board;
}

export const JUMP_ROPE_ARENA = {
  id: 'bosque-cuerda',
  name: 'Bosque Oscuro · Salta la Cuerda',
  cx: -235,
  cz: -30,
  radius: 34,
  ropeHalfSpan: 13.44,
  ropeAnchorY: 1.96,
  ropeSagRadius: 1.84,
};

export const KART_TRACK_ARENA = {
  id: 'pista-bocas',
  name: 'Pista de Bocas',
  cx: 0,
  cz: -340,
  targetLaps: 3,
  initialApples: 0,
  maxApples: 1,
};

export const RABBIT_ROOM_ARENA = {
  id: 'salon-conejo',
  name: 'Salón del Conejo Peluche',
  cx: 225,
  cz: -140,
  width: 30,
  depth: 24,
  height: 9.2,
  targetScore: 3,
};

export const RAINBOW_PARKOUR_ARENA = {
  id: 'parkour-arcoiris',
  name: 'Parkour Arcoíris 50',
  startX: 0,
  startZ: 150,
  checkpointX: 48,
  checkpointZ: 186,
  checkpointY: 4.5,
  endX: 48,
  endZ: 226.5,
  endY: 8.4,
  cloudDurationSec: 90,
};

export const EQUILIBRION_ARENA = {
  id: 'equilibrion',
  name: 'Equilibrion · Volcán y Cadena',
  cx: -320,
  cz: 260,
  chainLength: 480,
  bankY: 6.2,
  chainY: 6.1,
};

export const SCREAM_ARENA = {
  id: 'scream-cementerio',
  name: 'Cementerio · Set de Terror',
  cx: 520,
  cz: -320,
  width: 128,
  depth: 96,
};

