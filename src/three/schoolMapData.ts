// Campus layout & building geometry matching the provided map (IMG_20261212_165651_58cb6fa8.jpg)
// Scaled up ~1.4x for spacious, effortless exploration of "Academia Arcoíris", "Biblioteca Arcoíris",
// and the new "Parquesito Arcoíris".

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  id?: string;
}

export type BuildingKind = 'classroom' | 'main_hall' | 'library' | 'restroom' | 'booth' | 'house';

export type DoorSide = 'north' | 'south' | 'east' | 'west';

export interface RoomSpec {
  id: string;
  name: string;
  kind: BuildingKind;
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

export const CAMPUS_BOUNDS = {
  minX: -50,
  maxX: 50,
  minZ: -39,
  maxZ: 39,
};

export const PARK_ZONE = {
  id: 'parquesito-arcoiris',
  name: 'Parquesito Arcoíris',
  cx: -32.5,
  cz: 28.5,
  width: 26,
  depth: 16,
};

// Map-faithful building placements (~1.4x scale):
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
    cx: -32.2,
    cz: -26.6,
    width: 8.0,
    depth: 7.4,
    height: 4.8,
    wallColor: 0xffe0ee,
    roofColor: 0xffa6cb,
    doorSide: 'south',
  },
  // 2. North Wing along Av. del Sol (Left & Right large classrooms)
  {
    id: 'salon-norte-a',
    name: 'Salón de Arte',
    kind: 'classroom',
    cx: -7.0,
    cz: -25.9,
    width: 20.3,
    depth: 12.2,
    height: 5.6,
    wallColor: 0xfff5dc,
    roofColor: 0xffe08a,
    doorSide: 'south',
    doorOffset: -2.8,
    signText: 'SALÓN DE ARTE',
  },
  {
    id: 'salon-norte-b',
    name: 'Salón de Música',
    kind: 'classroom',
    cx: 14.7,
    cz: -25.9,
    width: 20.3,
    depth: 12.2,
    height: 5.6,
    wallColor: 0xe6f8ea,
    roofColor: 0x9be3ad,
    doorSide: 'south',
    doorOffset: 2.8,
    signText: 'SALÓN DE MÚSICA',
  },
  // 3. Upper-Left Horizontal Wing
  {
    id: 'salon-oeste-a',
    name: 'Salón 1-A',
    kind: 'classroom',
    cx: -23.8,
    cz: -9.1,
    width: 33.6,
    depth: 13.4,
    height: 5.8,
    wallColor: 0xe8f4ff,
    roofColor: 0x9ad1ff,
    doorSide: 'south',
    doorOffset: 5.6,
    signText: 'SALÓN 1-A',
  },
  // 4. Lower-Left Horizontal Wing
  {
    id: 'salon-oeste-b',
    name: 'Salón 2-B',
    kind: 'classroom',
    cx: -23.8,
    cz: 11.9,
    width: 33.6,
    depth: 13.4,
    height: 5.8,
    wallColor: 0xf6ebff,
    roofColor: 0xc9a8ff,
    doorSide: 'north',
    doorOffset: -4.2,
    signText: 'SALÓN 2-B',
  },
  // 5. Center Vertical Wing ("ACADEMIA ARCOÍRIS" Main Building)
  {
    id: 'academia-central',
    name: 'Academia Arcoíris',
    kind: 'main_hall',
    cx: 4.9,
    cz: 2.1,
    width: 16.4,
    depth: 27.3,
    height: 6.4,
    wallColor: 0xfff0f7,
    roofColor: 0xff9ec8,
    doorSide: 'west',
    doorOffset: 0,
    signText: 'ACADEMIA ARCOÍRIS',
    hasSecondDoor: { side: 'east', offset: 0 },
  },
  // 6. East Vertical Wing (Large Classroom + Science/Study Hall)
  {
    id: 'salon-este',
    name: 'Salón de Ciencias',
    kind: 'classroom',
    cx: 30.1,
    cz: 2.1,
    width: 18.9,
    depth: 30.8,
    height: 6.0,
    wallColor: 0xfff8e6,
    roofColor: 0xffc68a,
    doorSide: 'west',
    doorOffset: 0,
    signText: 'SALÓN DE CIENCIAS',
  },
  // 7. South-Left Wing ("BIBLIOTECA ARCOÍRIS")
  {
    id: 'biblioteca-arcoiris',
    name: 'Biblioteca Arcoíris',
    kind: 'library',
    cx: -6.3,
    cz: 27.3,
    width: 18.9,
    depth: 12.2,
    height: 5.6,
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
    cx: 18.9,
    cz: 27.3,
    width: 18.9,
    depth: 12.2,
    height: 5.4,
    wallColor: 0xf4f0ff,
    roofColor: 0xb9b0ff,
    doorSide: 'north',
    doorOffset: 0,
    signText: 'BAÑOS',
  },
];

export const CAMPUS_STREETS = [
  { label: 'Av. del Sol', x: 0, z: -46.5, rot: 0 },
  { label: 'Vía Láctea', x: -57.5, z: 0, rot: -Math.PI / 2 },
  { label: 'Diamante', x: 0, z: 46.5, rot: 0 },
  { label: 'Jardín El Sol', x: 58, z: 30, rot: 0 },
];
