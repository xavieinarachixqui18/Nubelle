// Campus layout & building geometry matching the provided map (IMG_20261212_165651_58cb6fa8.jpg)
// Renamed to "Academia Arcoíris" & "Biblioteca Arcoíris" with large explorable classrooms and restrooms.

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
  // Center X, Z in campus space (campus spans approx X: -38..+38, Z: -30..+30)
  cx: number;
  cz: number;
  width: number;
  depth: number;
  height: number;
  wallColor: number;
  roofColor: number;
  doorSide: DoorSide;
  doorOffset?: number; // offset along the door wall
  signText?: string;
  hasSecondDoor?: { side: DoorSide; offset?: number };
}

export const CAMPUS_BOUNDS = {
  minX: -36,
  maxX: 36,
  minZ: -28,
  maxZ: 28,
};

// Map-faithful building placements:
// North border = Av. del Sol (-Z)
// West border = Vía Láctea (-X)
// South border = Diamante (+Z)
// East border = Jardín El Sol (+X)
export const SCHOOL_BUILDINGS: RoomSpec[] = [
  // 1. NW Entrance Booth (small square near Vía Láctea & Av. del Sol)
  {
    id: 'booth-nw',
    name: 'Caseta de Entrada',
    kind: 'booth',
    cx: -23,
    cz: -19,
    width: 5.5,
    depth: 5.0,
    height: 4.2,
    wallColor: 0xffe0ee,
    roofColor: 0xffa6cb,
    doorSide: 'south',
  },
  // 2. North Wing along Av. del Sol (Left & Right large classrooms)
  {
    id: 'salon-norte-a',
    name: 'Salón de Arte',
    kind: 'classroom',
    cx: -5,
    cz: -18.5,
    width: 14.5,
    depth: 8.5,
    height: 5.0,
    wallColor: 0xfff5dc,
    roofColor: 0xffe08a,
    doorSide: 'south',
    doorOffset: -2,
    signText: 'SALÓN DE ARTE',
  },
  {
    id: 'salon-norte-b',
    name: 'Salón de Música',
    kind: 'classroom',
    cx: 10.5,
    cz: -18.5,
    width: 14.5,
    depth: 8.5,
    height: 5.0,
    wallColor: 0xe6f8ea,
    roofColor: 0x9be3ad,
    doorSide: 'south',
    doorOffset: 2,
    signText: 'SALÓN DE MÚSICA',
  },
  // 3. Upper-Left Horizontal Wing (below NW courtyard)
  {
    id: 'salon-oeste-a',
    name: 'Salón 1-A',
    kind: 'classroom',
    cx: -17,
    cz: -6.5,
    width: 24.0,
    depth: 9.5,
    height: 5.2,
    wallColor: 0xe8f4ff,
    roofColor: 0x9ad1ff,
    doorSide: 'south',
    doorOffset: 4,
    signText: 'SALÓN 1-A',
  },
  // 4. Lower-Left Horizontal Wing (facing Diamante & central garden)
  {
    id: 'salon-oeste-b',
    name: 'Salón 2-B',
    kind: 'classroom',
    cx: -17,
    cz: 8.5,
    width: 24.0,
    depth: 9.5,
    height: 5.2,
    wallColor: 0xf6ebff,
    roofColor: 0xc9a8ff,
    doorSide: 'north',
    doorOffset: -3,
    signText: 'SALÓN 2-B',
  },
  // 5. Center Vertical Wing ("ACADEMIA ARCOÍRIS" Main Building, replacing Primaria Siglo XXI)
  {
    id: 'academia-central',
    name: 'Academia Arcoíris',
    kind: 'main_hall',
    cx: 3.5,
    cz: 1.5,
    width: 11.5,
    depth: 19.5,
    height: 5.8,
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
    cx: 21.5,
    cz: 1.5,
    width: 13.5,
    depth: 22.0,
    height: 5.4,
    wallColor: 0xfff8e6,
    roofColor: 0xffc68a,
    doorSide: 'west',
    doorOffset: 0,
    signText: 'SALÓN DE CIENCIAS',
  },
  // 7. South-Left Small Wing ("BIBLIOTECA ARCOÍRIS", replacing Biblioteca Siglo XXI)
  {
    id: 'biblioteca-arcoiris',
    name: 'Biblioteca Arcoíris',
    kind: 'library',
    cx: -4.5,
    cz: 19.5,
    width: 13.5,
    depth: 8.5,
    height: 5.0,
    wallColor: 0xebf8ff,
    roofColor: 0x8fd2ff,
    doorSide: 'north',
    doorOffset: 0,
    signText: 'BIBLIOTECA ARCOÍRIS',
  },
  // 8. South-Right Small Wing (BAÑOS - Men & Women / Accessible Restrooms)
  {
    id: 'banos-academia',
    name: 'Baños',
    kind: 'restroom',
    cx: 13.5,
    cz: 19.5,
    width: 13.5,
    depth: 8.5,
    height: 4.8,
    wallColor: 0xf4f0ff,
    roofColor: 0xb9b0ff,
    doorSide: 'north',
    doorOffset: 0,
    signText: 'BAÑOS',
  },
];

export const CAMPUS_STREETS = [
  { label: 'Av. del Sol', x: 0, z: -33.5, rot: 0 },
  { label: 'Vía Láctea', x: -41.5, z: 0, rot: -Math.PI / 2 },
  { label: 'Diamante', x: 0, z: 33.5, rot: 0 },
  { label: 'Jardín El Sol', x: 42, z: 22, rot: 0 },
];
