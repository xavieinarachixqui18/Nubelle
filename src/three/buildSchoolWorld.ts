import * as THREE from 'three';
import {
  buildCollectiblesAndShop,
  PowerUpQuestInfo,
  PowerUpQuestKind,
  RainbowCoin,
} from './buildCollectiblesAndShop';
import { buildParkZone } from './buildParkZone';
import { buildRainbowCloudCity } from './buildRainbowCity';
import { buildSchoolNPCs, PrefectSnapshot } from './buildSchoolNPCs';
import { buildSoccerField, SoccerArenaMode } from './buildSoccerField';
import {
  buildJumpRopeForest,
  JumpRopeForestSystem,
} from './buildJumpRopeForest';
import { buildKartTrack, KartTrackSystem } from './buildKartTrack';
import {
  buildFindRabbitRoom,
  FindRabbitRoomSystem,
} from './buildFindRabbitRoom';
import {
  buildRainbowParkour,
  RainbowParkourSystem,
} from './buildRainbowParkour';
import {
  buildEquilibrionArena,
  EquilibrionArenaSystem,
} from './buildEquilibrionArena';
import {
  buildManzanotasArena,
  ManzanotasArenaSystem,
} from './buildManzanotasArena';
import {
  buildWindowDuelArena,
  WindowDuelArenaSystem,
} from './buildWindowDuelArena';
import {
  buildCampusLuminarias,
  CampusDayCycle,
  createCobblestoneCourtyardTexture,
  createRealisticAsphaltTexture,
  createStonePaverTexture,
} from './buildCampusMaterialsAndLamps';
import {
  AABB,
  CAMPUS_BOUNDS,
  CAMPUS_STREETS,
  DoorSide,
  PARK_ZONE,
  RoomSpec,
  SCHOOL_BUILDINGS,
} from './schoolMapData';

export type InteractiveKind =
  | 'door'
  | 'window'
  | 'bench'
  | 'bed'
  | 'mirror'
  | 'house_prop'
  | 'desk'
  | 'chalkboard'
  | 'faucet'
  | 'toilet'
  | 'npc'
  | 'seesaw'
  | 'slide'
  | 'shop'
  | 'park_seat';

export type BreakableMaterialKind = 'door' | 'window' | 'wood' | 'plant';

export interface BreakableObject {
  id: string;
  kind: BreakableMaterialKind;
  label: string;
  worldPos: THREE.Vector3;
  radius: number;
  hp: number;
  maxHp: number;
  broken: boolean;
  shakeTimer: number;
  meshes: THREE.Object3D[];
  shakeTarget?: THREE.Object3D;
  colliderIndices?: number[];
  linkedInteractiveId?: string;
}

export interface InteractiveObject {
  id: string;
  kind: InteractiveKind;
  label: string;
  actionLabel: string;
  roomId?: string;
  mesh: THREE.Object3D;
  worldPos: THREE.Vector3;
  radius: number;
  broken?: boolean;
  // Kind-specific state & references
  isOpen?: boolean;
  pivot?: THREE.Group;
  closedAngle?: number;
  openAngle?: number;
  slideBaseX?: number;
  slideBaseZ?: number;
  slideAxis?: 'x' | 'z';
  doorColliderIndex?: number;
  seatPos?: THREE.Vector3;
  seatYaw?: number;
  occupiedBy?: string;
  propGroup?: THREE.Object3D;
  chalkIndex?: number;
  chalkCanvas?: HTMLCanvasElement;
  chalkTexture?: THREE.CanvasTexture;
  waterMesh?: THREE.Mesh;
  waterSplash?: THREE.Group;
  leverMesh?: THREE.Mesh;
  flushTimer?: number;
  swirlMesh?: THREE.Mesh;
  npcLines?: string[];
  npcLineIndex?: number;
  slideClimbPos?: THREE.Vector3;
  slideTopPos?: THREE.Vector3;
  slideStartPos?: THREE.Vector3;
  slideEndPos?: THREE.Vector3;
  slideLandPos?: THREE.Vector3;
  fulcrumX?: number;
  fulcrumY?: number;
  seatOffset?: number;
  // House interior & patio extensions
  bedPos?: THREE.Vector3;
  bedYaw?: number;
  mirrorLookPos?: THREE.Vector3;
  mirrorYaw?: number;
  mirrorSurfacePos?: THREE.Vector3;
  mirrorNormal?: THREE.Vector3;
  propActionKind?: 'coffee' | 'stove' | 'fridge' | 'lamp' | 'fountain' | 'garden_lights';
  toggleMeshes?: THREE.Object3D[];
  toggleMats?: THREE.MeshStandardMaterial[];
  swingPivot?: THREE.Group;
}

export interface BuildingRuntime {
  spec: RoomSpec;
  roofGroup: THREE.Group;
  interiorBounds: AABB;
}

export interface FadeEntry {
  target: THREE.Mesh | THREE.LineSegments;
  solidMat: THREE.Material;
  fadeMat: THREE.Material;
}

export interface FadeOccluder {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  entries: FadeEntry[];
  doorColliderIndex?: number;
}

export interface ElevatedSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  getHeight: (x: number, z: number) => number;
}

export interface SchoolWorld {
  group: THREE.Group;
  colliders: AABB[];
  fadeOccluders: FadeOccluder[];
  elevatedSurfaces: ElevatedSurface[];
  buildings: BuildingRuntime[];
  interactives: InteractiveObject[];
  breakables: BreakableObject[];
  clickableMeshes: THREE.Object3D[];
  coins: RainbowCoin[];
  questCoins: RainbowCoin[];
  activatePowerUpQuest: (kind: PowerUpQuestKind) => void;
  clearPowerUpQuest: () => void;
  getPowerUpQuestInfo: () => PowerUpQuestInfo;
  repairAllBreakables: () => void;
  setSoccerArenaMode: (
    mode: SoccerArenaMode,
    boardColors?: number[],
    targetColor?: number
  ) => void;
  isSoccerLavaAt: (x: number, z: number) => boolean;
  jumpRope: JumpRopeForestSystem;
  kartTrack: KartTrackSystem;
  findRabbit: FindRabbitRoomSystem;
  parkour: RainbowParkourSystem;
  equilibrion: EquilibrionArenaSystem;
  manzanotas: ManzanotasArenaSystem;
  windowDuel: WindowDuelArenaSystem;
  getPrefects: () => PrefectSnapshot[];
  updateNPCs: (dt: number, elapsed: number) => void;
  transformNearestNpcToSheep: (
    px: number,
    pz: number,
    maxRange: number
  ) => { hit: boolean; name: string; x: number; z: number };
  setRaceOnlyMode: (active: boolean) => void;
  setParkourOnlyMode: (active: boolean) => void;
  setEquilibrionOnlyMode: (active: boolean) => void;
  setScreamOnlyMode: (active: boolean) => void;
  setLavaOnlyMode: (active: boolean) => void;
  setManzanotasOnlyMode: (active: boolean) => void;
  setWindowDuelOnlyMode: (active: boolean) => void;
  updateDynamicProps: (
    dt: number,
    elapsed: number,
    activeSeesawId?: string | null,
    seesawBoostPhase?: number,
    focusZ?: number,
    kartPositions?: Array<{ x: number; y: number; z: number; speed: number }>
  ) => void;
  updateDayCycleLamps: (cycle: CampusDayCycle, elapsed: number) => void;
  updateWorldCulling: (
    camX: number,
    camZ: number,
    fwdX: number,
    fwdZ: number,
    playerX: number,
    playerZ: number,
    cam2X?: number,
    cam2Z?: number,
    fwd2X?: number,
    fwd2Z?: number,
    player2X?: number,
    player2Z?: number
  ) => void;
  dispose: () => void;
}

function createSignTexture(
  text: string,
  bgColor: string,
  accentRainbow: boolean,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 128);

  // Cartoon dark border for crisp legibility
  ctx.strokeStyle = '#24192e';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 118);

  if (accentRainbow) {
    const cols = ['#ff7fa8', '#ffe066', '#8de89a', '#7cc8ff', '#c599ff'];
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(14, 14 + i * 5, 484, 5);
    });
  }

  ctx.fillStyle = '#5e3d66';
  ctx.font = 'bold 34px "Pixelify Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, accentRainbow ? 78 : 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

function createDoorPlaqueTexture(
  room: RoomSpec,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  let bg = '#fff7fb';
  let bar = '#e68cb0';
  let fg = '#7a2550';
  let mainTitle = room.name.toUpperCase();
  let subtitle = 'SALÓN ESCOLAR';

  if (room.subject === 'math') {
    bg = '#e9fff1';
    bar = '#38a162';
    fg = '#12542b';
    mainTitle = 'MATEMÁTICAS';
    subtitle = room.name;
  } else if (room.subject === 'drawing') {
    bg = '#fff0f8';
    bar = '#d94884';
    fg = '#8c1e50';
    mainTitle = 'DIBUJO';
    subtitle = room.name;
  } else if (room.subject === 'english') {
    bg = '#eaf5ff';
    bar = '#2e7ec2';
    fg = '#134778';
    mainTitle = 'INGLÉS';
    subtitle = room.name;
  } else if (room.kind === 'detention') {
    bg = '#ffe8ee';
    bar = '#d64560';
    fg = '#7a1628';
    mainTitle = 'DETENCIÓN';
    subtitle = 'No pelear en el campus';
  } else if (room.kind === 'library') {
    bg = '#eef8ff';
    bar = '#4da6e8';
    fg = '#194f7a';
    mainTitle = 'BIBLIOTECA';
    subtitle = room.name;
  } else if (room.kind === 'restroom') {
    bg = '#f3efff';
    bar = '#8874e8';
    fg = '#3b2c7d';
    mainTitle = 'BAÑOS';
    subtitle = 'Lavabos y WC';
  } else if (room.kind === 'booth') {
    bg = '#fff4e6';
    bar = '#e8963a';
    fg = '#784107';
    mainTitle = 'CASETA';
    subtitle = 'Entrada Principal';
  }

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 144);
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, 512, 22);
  ctx.strokeStyle = '#24192e';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 134);

  ctx.fillStyle = fg;
  ctx.font = 'bold 42px "Pixelify Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(mainTitle, 256, 68);

  ctx.fillStyle = '#4a3d52';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(subtitle, 256, 112);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

function createStreetSignTexture(text: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1f4f7a';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 86);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 48);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

const CHALK_SLIDES = [
  { title: '¡Academia Arcoíris!', line1: 'Hoy: Arte y Colores', line2: '1 + 1 = ★   Nubelle ♡' },
  { title: 'Clase de Estrellas', line1: 'A B C D E F G', line2: '★ ☆ ☁ 🌈 ♡' },
  { title: 'Matemáticas Pastel', line1: '7 + 3 = 10   2 x 5 = 10', line2: '¡Muy bien!' },
  { title: 'Recreo en el Jardín', line1: 'Cuidemos las flores', line2: '¡Juega y explora!' },
];

export function drawChalkboardSlide(
  canvas: HTMLCanvasElement,
  slideIdx: number,
  roomName: string
) {
  const ctx = canvas.getContext('2d')!;
  const slide = CHALK_SLIDES[slideIdx % CHALK_SLIDES.length];
  ctx.fillStyle = '#2c5b46';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle chalk dust smudges
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(28, 30, 180, 40);
  ctx.fillRect(260, 150, 210, 50);

  ctx.fillStyle = '#fff5b8';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(slideIdx === 0 ? roomName : slide.title, 256, 68);

  ctx.fillStyle = '#ffffff';
  ctx.font = '24px sans-serif';
  ctx.fillText(slide.line1, 256, 134);

  ctx.fillStyle = '#ffb8db';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(slide.line2, 256, 192);
}

function createRedBrickTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Raw unplastered mortar background
  ctx.fillStyle = '#b6ada2';
  ctx.fillRect(0, 0, 256, 256);

  const brickColors = ['#9c392b', '#b14737', '#8b3024', '#bc513e', '#a43e2e', '#943528'];
  const rows = 8;
  const cols = 4;
  const brickH = 256 / rows;
  const brickW = 256 / cols;
  const mortar = 4;

  // Deterministic pseudo-random helper so texture renders crisply without flicker
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? brickW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const bx = c * brickW + offset + mortar * 0.5;
      const by = r * brickH + mortar * 0.5;
      const bw = brickW - mortar;
      const bh = brickH - mortar;
      const baseColor = brickColors[(r * 5 + c + 12) % brickColors.length];

      ctx.fillStyle = baseColor;
      ctx.fillRect(bx, by, bw, bh);

      // Top light bevel & bottom shadow bevel for rough raw brick depth
      ctx.fillStyle = 'rgba(255, 220, 195, 0.14)';
      ctx.fillRect(bx, by, bw, 3);
      ctx.fillStyle = 'rgba(40, 10, 6, 0.24)';
      ctx.fillRect(bx, by + bh - 3, bw, 3);

      // Rough clay/sand speckles across each brick
      for (let s = 0; s < 14; s++) {
        const sx = bx + 2 + rand() * (bw - 4);
        const sy = by + 2 + rand() * (bh - 4);
        ctx.fillStyle = rand() > 0.5 ? 'rgba(45, 14, 10, 0.22)' : 'rgba(235, 165, 130, 0.16)';
        ctx.fillRect(sx, sy, 2, 2);
      }
    }
  }

  // Subtle gritty mortar speckles
  for (let m = 0; m < 180; m++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(80, 72, 65, 0.18)' : 'rgba(235, 228, 218, 0.18)';
    ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 2.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

export function buildSchoolWorld(maxAnisotropy = 4): SchoolWorld {
  const group = new THREE.Group();
  const colliders: AABB[] = [];
  const fadeOccluders: FadeOccluder[] = [];
  const elevatedSurfaces: ElevatedSurface[] = [];
  const buildings: BuildingRuntime[] = [];
  const interactives: InteractiveObject[] = [];
  const breakables: BreakableObject[] = [];
  const clickableMeshes: THREE.Object3D[] = [];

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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const registerInteractive = (item: InteractiveObject, targetMesh: THREE.Object3D) => {
    targetMesh.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.interactiveId = item.id;
        clickableMeshes.push(child);
      }
    });
    interactives.push(item);
  };

  const registerBreakable = (item: BreakableObject) => {
    breakables.push(item);
  };

  // Shared PBR Materials & Dark Cartoon Edge Materials
  const darkEdgeMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0x221730 })
  );
  const fadeEdgeMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0x221730, transparent: true, opacity: 0.14 })
  );
  const darkOutlineHullMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x221730, side: THREE.BackSide })
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2e2140, roughness: 0.52, metalness: 0.08 })
  );
  const fadeMatCache = new Map<THREE.Material, THREE.Material>();
  const getFadeMat = (mat: THREE.Material): THREE.Material => {
    const existing = fadeMatCache.get(mat);
    if (existing) return existing;
    const clone = mat.clone();
    clone.transparent = true;
    clone.opacity = 0.2;
    clone.depthWrite = false;
    materials.push(clone);
    fadeMatCache.set(mat, clone);
    return clone;
  };
  const addDarkEdges = (mesh: THREE.Mesh, thresholdAngle = 18) => {
    const edgeGeo = trackGeo(new THREE.EdgesGeometry(mesh.geometry, thresholdAngle));
    const lines = new THREE.LineSegments(edgeGeo, darkEdgeMat);
    mesh.add(lines);
  };
  const pushFadeOccluder = (
    box: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number },
    meshes: THREE.Mesh[],
    doorColliderIndex?: number
  ) => {
    const entries: FadeEntry[] = [];
    meshes.forEach((m) => {
      const solidMat = m.material as THREE.Material;
      entries.push({ target: m, solidMat, fadeMat: getFadeMat(solidMat) });
      m.children.forEach((child) => {
        if ((child as THREE.LineSegments).isLineSegments) {
          entries.push({
            target: child as THREE.LineSegments,
            solidMat: darkEdgeMat,
            fadeMat: fadeEdgeMat,
          });
        }
      });
    });
    fadeOccluders.push({ ...box, entries, doorColliderIndex });
  };

  const courtyardCobbleTex = trackTex(
    createCobblestoneCourtyardTexture(maxAnisotropy, 16, 13)
  );
  const walkwayPaverTex = trackTex(
    createStonePaverTexture(maxAnisotropy, 6, 14, '#f2dde7')
  );
  const sidewalkPaverTex = trackTex(
    createStonePaverTexture(maxAnisotropy, 18, 14, '#d9e0ea')
  );
  const asphaltHorizTex = trackTex(
    createRealisticAsphaltTexture(maxAnisotropy, true, 16)
  );
  const asphaltVertTex = trackTex(
    createRealisticAsphaltTexture(maxAnisotropy, false, 16)
  );
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb9efc1, roughness: 0.92, metalness: 0 })
  );
  const courtyardMat = trackMat(
    new THREE.MeshStandardMaterial({ map: courtyardCobbleTex, roughness: 0.86, metalness: 0.03 })
  );
  const walkwayMat = trackMat(
    new THREE.MeshStandardMaterial({ map: walkwayPaverTex, roughness: 0.8, metalness: 0.03 })
  );
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ map: asphaltHorizTex, roughness: 0.92, metalness: 0.05 })
  );
  const asphaltVertMat = trackMat(
    new THREE.MeshStandardMaterial({ map: asphaltVertTex, roughness: 0.92, metalness: 0.05 })
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ map: sidewalkPaverTex, roughness: 0.84, metalness: 0.03 })
  );
  const whiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.05 })
  );
  const cartoonOutlineTrimMat = darkTrimMat;
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8e9cb8, roughness: 0.68, metalness: 0.04 })
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9a26c, roughness: 0.65, metalness: 0.02 })
  );
  const deskFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x415273, roughness: 0.42, metalness: 0.28 })
  );
  const benchSeatMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf7a8ca, roughness: 0.55, metalness: 0.02 })
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcff2ff,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const doorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffc9de, roughness: 0.52, metalness: 0.04 })
  );
  const knobMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.22, metalness: 0.75 })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2ecff, roughness: 0.18, metalness: 0.85 })
  );
  const ceramicMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.05 })
  );
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5cd6ff,
      emissive: 0x2fb9f0,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.78,
      roughness: 0.15,
    })
  );
  const mirrorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd8f2ff, roughness: 0.08, metalness: 0.88 })
  );
  const stallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4ccff, roughness: 0.55, metalness: 0.05 })
  );
  const roomFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.78, metalness: 0.02 })
  );
  const bathFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6f2ff, roughness: 0.45, metalness: 0.05 })
  );
  const redBrickTex = trackTex(createRedBrickTexture(maxAnisotropy));
  const classroomBrickMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: redBrickTex,
      roughness: 0.9,
      metalness: 0.02,
    })
  );

  // =========================================================================
  // 1. CONTINUOUS GROUND, SURROUNDING MAP STREETS & COURTYARD
  // =========================================================================
  const outerGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1300, 1300)),
    grassMat
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Asphalt perimeter roads matching 2x enlarged map (Av. del Sol, Vía Láctea, Diamante)
  const northRoad = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(420, 26)),
    asphaltMat
  );
  northRoad.rotation.x = -Math.PI / 2;
  northRoad.position.set(0, -0.02, -99);
  northRoad.receiveShadow = true;
  group.add(northRoad);

  const southRoad = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(420, 26)),
    asphaltMat
  );
  southRoad.rotation.x = -Math.PI / 2;
  southRoad.position.set(0, -0.02, 99);
  southRoad.receiveShadow = true;
  group.add(southRoad);

  const westRoad = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(26, 420)),
    asphaltVertMat
  );
  westRoad.rotation.x = -Math.PI / 2;
  westRoad.position.set(-121, -0.02, 0);
  westRoad.receiveShadow = true;
  group.add(westRoad);

  // Real street & courtyard luminarias with dynamic day-cycle lighting
  const campusLuminarias = buildCampusLuminarias({ trackGeo, trackMat });
  group.add(campusLuminarias.group);

  // Sidewalks around school block
  const sidewalk = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(216, 172)),
    sidewalkMat
  );
  sidewalk.rotation.x = -Math.PI / 2;
  sidewalk.position.set(0, -0.01, 0);
  sidewalk.receiveShadow = true;
  addDarkEdges(sidewalk);
  group.add(sidewalk);

  // Main campus courtyard ground inside the fence
  const campusFloor = new THREE.Mesh(
    trackGeo(
      new THREE.PlaneGeometry(
        CAMPUS_BOUNDS.maxX - CAMPUS_BOUNDS.minX,
        CAMPUS_BOUNDS.maxZ - CAMPUS_BOUNDS.minZ
      )
    ),
    courtyardMat
  );
  campusFloor.rotation.x = -Math.PI / 2;
  campusFloor.position.set(0, 0, 0);
  campusFloor.receiveShadow = true;
  addDarkEdges(campusFloor);
  group.add(campusFloor);

  // Pastel walkways connecting wings, park & gates with crisp dark borders
  const walkwayNS = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(19.2, 148)),
    walkwayMat
  );
  walkwayNS.rotation.x = -Math.PI / 2;
  walkwayNS.position.set(-16.8, 0.008, 0);
  walkwayNS.receiveShadow = true;
  addDarkEdges(walkwayNS);
  group.add(walkwayNS);

  const walkwayEW = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(184, 15.2)),
    walkwayMat
  );
  walkwayEW.rotation.x = -Math.PI / 2;
  walkwayEW.position.set(0, 0.008, 4.2);
  walkwayEW.receiveShadow = true;
  addDarkEdges(walkwayEW);
  group.add(walkwayEW);

  const walkwaySouth = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(104, 12.4)),
    walkwayMat
  );
  walkwaySouth.rotation.x = -Math.PI / 2;
  walkwaySouth.position.set(11.2, 0.008, 38.0);
  walkwaySouth.receiveShadow = true;
  addDarkEdges(walkwaySouth);
  group.add(walkwaySouth);

  const walkwayPark = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(32, 10.4)),
    walkwayMat
  );
  walkwayPark.rotation.x = -Math.PI / 2;
  walkwayPark.position.set(-39.0, 0.008, 43.0);
  walkwayPark.receiveShadow = true;
  addDarkEdges(walkwayPark);
  group.add(walkwayPark);

  // Flat flush ground flower emblem at the central plaza (zero colliders so Nubelle walks freely!)
  const plazaRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(4.1, 4.5, 28)),
    darkTrimMat
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.set(-19.0, 0.013, 4.2);
  const plazaDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(4.1, 28)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffd7ea, roughness: 0.7 }))
  );
  plazaDisc.rotation.x = -Math.PI / 2;
  plazaDisc.position.set(-19.0, 0.012, 4.2);
  group.add(plazaDisc, plazaRing);

  // Street signposts matching map names
  CAMPUS_STREETS.forEach((st) => {
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 4.6, 10)),
      deskFrameMat
    );
    pole.position.set(st.x, 2.3, st.z);
    const tex = trackTex(createStreetSignTexture(st.label, maxAnisotropy));
    const board = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.6, 1.05, 0.16)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }))
    );
    board.position.set(st.x, 4.65, st.z);
    board.rotation.y = st.rot;
    addDarkEdges(board);
    group.add(pole, board);
  });

  // =========================================================================
  // 2. EXTERIOR JARDÍN EL SOL TREES ONLY (Zero trees inside the school!)
  // =========================================================================
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa66a48, roughness: 0.85 })
  );
  const foliageMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0x9ce89e, roughness: 0.82 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffb8d9, roughness: 0.82 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xa6e3ff, roughness: 0.82 })),
  ];
  const exteriorTreePositions: [number, number, number][] = [
    [144, 120, 0],
    [152, 132, 1],
    [138, 138, 2],
  ];
  exteriorTreePositions.forEach(([tx, tz, cIdx]) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 1.8, 10)),
      trunkMat
    );
    trunk.position.y = 0.9;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.35, 14, 12)),
      foliageMats[cIdx % foliageMats.length]
    );
    crown.position.y = 2.55;
    crown.scale.set(1.05, 0.92, 1.05);
    crown.castShadow = true;
    const crownOutline = new THREE.Mesh(crown.geometry, darkOutlineHullMat);
    crownOutline.position.copy(crown.position);
    crownOutline.scale.set(1.11, 0.98, 1.11);
    tGroup.add(trunk, crown, crownOutline);
    group.add(tGroup);
  });

  // =========================================================================
  // 3. DETAILED CARTOON WHITE BAR FENCE (Valla en forma de barras blancas)
  // =========================================================================
  const barPositions: { x: number; z: number }[] = [];
  const postPositions: { x: number; z: number }[] = [];

  // Gate openings: West gate on Vía Láctea (Z: -9.0..+9.0) & North-West gate on Av. del Sol (X: -74.4..-54.4)
  const isGateOpening = (x: number, z: number) => {
    if (Math.abs(x - CAMPUS_BOUNDS.minX) < 0.35 && Math.abs(z) < 9.0) return true;
    if (Math.abs(z - CAMPUS_BOUNDS.minZ) < 0.35 && x > -74.4 && x < -54.4) return true;
    return false;
  };

  const addFenceSegment = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    isHorizontal: boolean
  ) => {
    const length = isHorizontal ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;

    // Cartoon curb plinth underneath
    const curb = new THREE.Mesh(
      trackGeo(
        new THREE.BoxGeometry(
          isHorizontal ? length : 0.54,
          0.46,
          isHorizontal ? 0.54 : length
        )
      ),
      curbMat
    );
    curb.position.set(midX, 0.23, midZ);
    curb.castShadow = true;
    curb.receiveShadow = true;
    addDarkEdges(curb);
    group.add(curb);

    // Top & bottom cartoon white rails with crisp dark edges
    [1.05, 2.95].forEach((ry) => {
      const rail = new THREE.Mesh(
        trackGeo(
          new THREE.BoxGeometry(
            isHorizontal ? length : 0.18,
            0.18,
            isHorizontal ? 0.18 : length
          )
        ),
        whiteMat
      );
      rail.position.set(midX, ry, midZ);
      rail.castShadow = true;
      addDarkEdges(rail);
      group.add(rail);
    });

    // Collision box for fence segment
    colliders.push({
      minX: midX - (isHorizontal ? length / 2 : 0.42),
      maxX: midX + (isHorizontal ? length / 2 : 0.42),
      minZ: midZ - (isHorizontal ? 0.42 : length / 2),
      maxZ: midZ + (isHorizontal ? 0.42 : length / 2),
    });

    // Bars & Posts along the segment
    const step = 0.92;
    const steps = Math.floor(length / step);
    for (let i = 0; i <= steps; i++) {
      const t = steps === 0 ? 0 : i / steps;
      const px = THREE.MathUtils.lerp(x1, x2, t);
      const pz = THREE.MathUtils.lerp(z1, z2, t);
      if (i % 10 === 0 || i === steps) {
        postPositions.push({ x: px, z: pz });
      } else {
        barPositions.push({ x: px, z: pz });
      }
    }
  };

  // North fence (split by NW gate: -74.4..-54.4)
  addFenceSegment(CAMPUS_BOUNDS.minX, CAMPUS_BOUNDS.minZ, -74.4, CAMPUS_BOUNDS.minZ, true);
  addFenceSegment(-54.4, CAMPUS_BOUNDS.minZ, CAMPUS_BOUNDS.maxX, CAMPUS_BOUNDS.minZ, true);
  // South fence (continuous along Diamante)
  addFenceSegment(CAMPUS_BOUNDS.minX, CAMPUS_BOUNDS.maxZ, CAMPUS_BOUNDS.maxX, CAMPUS_BOUNDS.maxZ, true);
  // East fence (continuous along Jardín El Sol)
  addFenceSegment(CAMPUS_BOUNDS.maxX, CAMPUS_BOUNDS.minZ, CAMPUS_BOUNDS.maxX, CAMPUS_BOUNDS.maxZ, false);
  // West fence (split by Vía Láctea main gate: -9.0..+9.0)
  addFenceSegment(CAMPUS_BOUNDS.minX, CAMPUS_BOUNDS.minZ, CAMPUS_BOUNDS.minX, -9.0, false);
  addFenceSegment(CAMPUS_BOUNDS.minX, 9.0, CAMPUS_BOUNDS.minX, CAMPUS_BOUNDS.maxZ, false);

  // Instanced cartoon white vertical bars + pointed finials + dark inverted-hull outlines & collars
  if (barPositions.length > 0) {
    const barGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 3.2, 10));
    const barInst = new THREE.InstancedMesh(barGeo, whiteMat, barPositions.length);
    barInst.castShadow = true;

    const barOutlineInst = new THREE.InstancedMesh(barGeo, darkOutlineHullMat, barPositions.length);

    const tipGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.34, 8));
    const tipInst = new THREE.InstancedMesh(tipGeo, whiteMat, barPositions.length);
    const tipOutlineInst = new THREE.InstancedMesh(tipGeo, darkOutlineHullMat, barPositions.length);

    const collarGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 10));
    const collarInst = new THREE.InstancedMesh(
      collarGeo,
      cartoonOutlineTrimMat,
      barPositions.length
    );
    const collarBottomInst = new THREE.InstancedMesh(
      collarGeo,
      cartoonOutlineTrimMat,
      barPositions.length
    );

    const dummy = new THREE.Object3D();
    barPositions.forEach((p, idx) => {
      if (isGateOpening(p.x, p.z)) {
        dummy.position.set(0, -10, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        barInst.setMatrixAt(idx, dummy.matrix);
        barOutlineInst.setMatrixAt(idx, dummy.matrix);
        tipInst.setMatrixAt(idx, dummy.matrix);
        tipOutlineInst.setMatrixAt(idx, dummy.matrix);
        collarInst.setMatrixAt(idx, dummy.matrix);
        collarBottomInst.setMatrixAt(idx, dummy.matrix);
        return;
      }
      dummy.position.set(p.x, 1.9, p.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      barInst.setMatrixAt(idx, dummy.matrix);

      dummy.scale.set(1.24, 1.01, 1.24);
      dummy.updateMatrix();
      barOutlineInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, 3.65, p.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tipInst.setMatrixAt(idx, dummy.matrix);

      dummy.scale.set(1.24, 1.08, 1.24);
      dummy.updateMatrix();
      tipOutlineInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, 3.42, p.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      collarInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, 0.52, p.z);
      dummy.updateMatrix();
      collarBottomInst.setMatrixAt(idx, dummy.matrix);
    });
    barInst.instanceMatrix.needsUpdate = true;
    barOutlineInst.instanceMatrix.needsUpdate = true;
    tipInst.instanceMatrix.needsUpdate = true;
    tipOutlineInst.instanceMatrix.needsUpdate = true;
    collarInst.instanceMatrix.needsUpdate = true;
    collarBottomInst.instanceMatrix.needsUpdate = true;
    barInst.computeBoundingSphere();
    barOutlineInst.computeBoundingSphere();
    tipInst.computeBoundingSphere();
    tipOutlineInst.computeBoundingSphere();
    collarInst.computeBoundingSphere();
    collarBottomInst.computeBoundingSphere();
    group.add(barInst, barOutlineInst, tipInst, tipOutlineInst, collarInst, collarBottomInst);
  }

  // Cartoon square pillars with dark outlines, dark collar band & pastel pink ball caps
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffa6cb, roughness: 0.4 })
  );
  if (postPositions.length > 0) {
    const postGeo = trackGeo(new THREE.BoxGeometry(0.46, 3.8, 0.46));
    const postInst = new THREE.InstancedMesh(postGeo, whiteMat, postPositions.length);
    postInst.castShadow = true;
    const postOutlineInst = new THREE.InstancedMesh(postGeo, darkOutlineHullMat, postPositions.length);

    const postCollarGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.14, 0.56));
    const postCollarInst = new THREE.InstancedMesh(postCollarGeo, darkTrimMat, postPositions.length);

    const capGeo = trackGeo(new THREE.SphereGeometry(0.28, 12, 10));
    const capInst = new THREE.InstancedMesh(capGeo, capMat, postPositions.length);
    const capOutlineInst = new THREE.InstancedMesh(capGeo, darkOutlineHullMat, postPositions.length);

    const dummy = new THREE.Object3D();
    postPositions.forEach((p, idx) => {
      dummy.position.set(p.x, 1.9, p.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postInst.setMatrixAt(idx, dummy.matrix);

      dummy.scale.set(1.13, 1.02, 1.13);
      dummy.updateMatrix();
      postOutlineInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, 3.74, p.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postCollarInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, 3.98, p.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      capInst.setMatrixAt(idx, dummy.matrix);

      dummy.scale.set(1.16, 1.16, 1.16);
      dummy.updateMatrix();
      capOutlineInst.setMatrixAt(idx, dummy.matrix);
    });
    postInst.instanceMatrix.needsUpdate = true;
    postOutlineInst.instanceMatrix.needsUpdate = true;
    postCollarInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    capOutlineInst.instanceMatrix.needsUpdate = true;
    postInst.computeBoundingSphere();
    postOutlineInst.computeBoundingSphere();
    postCollarInst.computeBoundingSphere();
    capInst.computeBoundingSphere();
    capOutlineInst.computeBoundingSphere();
    group.add(postInst, postOutlineInst, postCollarInst, capInst, capOutlineInst);
  }

  // Open Cartoon Gate Wings at Vía Láctea Entrance + Rainbow Archway
  const archGeo = trackGeo(new THREE.TorusGeometry(9.0, 0.46, 12, 36, Math.PI));
  const archTexMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffb3d6, roughness: 0.35 })
  );
  const entranceArch = new THREE.Mesh(archGeo, archTexMat);
  entranceArch.position.set(CAMPUS_BOUNDS.minX, 4.4, 0);
  entranceArch.rotation.y = Math.PI / 2;
  const entranceArchOutline = new THREE.Mesh(archGeo, darkOutlineHullMat);
  entranceArchOutline.position.copy(entranceArch.position);
  entranceArchOutline.rotation.copy(entranceArch.rotation);
  entranceArchOutline.scale.setScalar(1.035);
  group.add(entranceArch, entranceArchOutline);

  // =========================================================================
  // 4. BUILD ALL 9 BUILDINGS WITH SEE-THROUGH WINDOWS, DOORS & INTERIORS
  // =========================================================================
  const wallThickness = 0.44;

  const buildDoorWithPivot = (
    id: string,
    label: string,
    wx: number,
    wz: number,
    rotY: number,
    doorWidth = 4.6,
    doorHeight = 5.8
  ) => {
    const pivot = new THREE.Group();
    // Hinge sits at left edge of doorway in local space
    const hingeOffsetX = -doorWidth / 2;
    const dx = Math.cos(rotY) * hingeOffsetX;
    const dz = -Math.sin(rotY) * hingeOffsetX;
    pivot.position.set(wx + dx, 0, wz + dz);
    pivot.rotation.y = rotY;

    const leaf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(doorWidth, doorHeight, 0.18)),
      doorMat
    );
    leaf.position.set(doorWidth / 2, doorHeight / 2, 0);
    leaf.castShadow = true;
    addDarkEdges(leaf);

    // Porthole glass in door + dark rim so you can see where the window sits
    const portR = Math.min(0.55, doorWidth * 0.13);
    const portY = doorHeight * 0.64;
    const porthole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(portR, portR, 0.22, 16)),
      glassMat
    );
    porthole.rotation.x = Math.PI / 2;
    porthole.position.set(doorWidth / 2, portY, 0);
    const portholeRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(portR + 0.02, 0.04, 8, 18)),
      darkTrimMat
    );
    portholeRim.position.set(doorWidth / 2, portY, 0);

    const knobY = Math.min(1.65, doorHeight * 0.42);
    const knobF = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.11, 10, 10)),
      knobMat
    );
    knobF.position.set(doorWidth - 0.34, knobY, 0.12);
    const knobB = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.11, 10, 10)),
      knobMat
    );
    knobB.position.set(doorWidth - 0.34, knobY, -0.12);

    pivot.add(leaf, porthole, portholeRim, knobF, knobB);
    group.add(pivot);

    // Closed door collider (toggled off when opened or broken)
    const isHoriz = Math.abs(Math.sin(rotY)) < 0.5;
    const colliderIdx = colliders.length;
    const doorBox: AABB = {
      minX: wx - (isHoriz ? doorWidth / 2 : 0.32),
      maxX: wx + (isHoriz ? doorWidth / 2 : 0.32),
      minZ: wz - (isHoriz ? 0.32 : doorWidth / 2),
      maxZ: wz + (isHoriz ? 0.32 : doorWidth / 2),
      id,
    };
    colliders.push(doorBox);
    pushFadeOccluder(
      {
        minX: doorBox.minX,
        maxX: doorBox.maxX,
        minY: 0,
        maxY: doorHeight,
        minZ: doorBox.minZ,
        maxZ: doorBox.maxZ,
      },
      [leaf, portholeRim],
      colliderIdx
    );

    registerInteractive(
      {
        id,
        kind: 'door',
        label,
        actionLabel: 'Abrir Puerta',
        mesh: pivot,
        worldPos: new THREE.Vector3(wx, 1.5, wz),
        radius: Math.max(2.9, doorWidth * 0.85),
        isOpen: false,
        pivot,
        closedAngle: rotY,
        openAngle: rotY + Math.PI * 0.48,
        doorColliderIndex: colliderIdx,
      },
      pivot
    );

    registerBreakable({
      id: `${id}-break`,
      kind: 'door',
      label,
      worldPos: new THREE.Vector3(wx, 1.5, wz),
      radius: Math.max(2.8, doorWidth * 0.9),
      hp: 2,
      maxHp: 2,
      broken: false,
      shakeTimer: 0,
      meshes: [pivot],
      shakeTarget: pivot,
      colliderIndices: [colliderIdx],
      linkedInteractiveId: id,
    });
  };

  const buildWindowUnit = (
    id: string,
    wx: number,
    wz: number,
    rotY: number,
    winWidth: number,
    winHeight: number,
    sillY: number
  ) => {
    const winGroup = new THREE.Group();
    winGroup.position.set(wx, sillY, wz);
    winGroup.rotation.y = rotY;

    // White cartoon window frame with crisp dark edges
    const sill = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(winWidth + 0.28, 0.22, 0.62)),
      whiteMat
    );
    sill.position.y = -winHeight / 2;
    addDarkEdges(sill);
    const lintel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(winWidth + 0.28, 0.22, 0.56)),
      whiteMat
    );
    lintel.position.y = winHeight / 2;
    addDarkEdges(lintel);
    const sideL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, winHeight, 0.52)),
      whiteMat
    );
    sideL.position.x = -winWidth / 2;
    addDarkEdges(sideL);
    const sideR = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, winHeight, 0.52)),
      whiteMat
    );
    sideR.position.x = winWidth / 2;
    addDarkEdges(sideR);
    winGroup.add(sill, lintel, sideL, sideR);

    // Fixed glass half + Interactive sliding/tilting glass sash
    const fixedPane = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(winWidth * 0.5, winHeight - 0.22, 0.08)),
      glassMat
    );
    fixedPane.position.set(-winWidth * 0.24, 0, -0.05);
    winGroup.add(fixedPane);

    const sashPivot = new THREE.Group();
    sashPivot.position.set(winWidth * 0.24, 0, 0.05);
    const slidingPane = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(winWidth * 0.5, winHeight - 0.22, 0.08)),
      glassMat
    );
    const sashBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, winHeight - 0.22, 0.12)),
      darkTrimMat
    );
    sashBar.position.x = -winWidth * 0.23;
    addDarkEdges(sashBar);
    sashPivot.add(slidingPane, sashBar);
    winGroup.add(sashPivot);

    group.add(winGroup);

    registerInteractive(
      {
        id,
        kind: 'window',
        label: 'Ventana',
        actionLabel: 'Abrir Ventana',
        mesh: sashPivot,
        worldPos: new THREE.Vector3(wx, sillY, wz),
        radius: 3.4,
        isOpen: false,
        pivot: sashPivot,
        closedAngle: 0,
        openAngle: -Math.PI * 0.34,
      },
      sashPivot
    );

    registerBreakable({
      id: `${id}-break`,
      kind: 'window',
      label: 'Ventana',
      worldPos: new THREE.Vector3(wx, 1.5, wz),
      radius: Math.max(3.0, winWidth * 0.65),
      hp: 1,
      maxHp: 1,
      broken: false,
      shakeTimer: 0,
      meshes: [fixedPane, sashPivot],
      shakeTarget: winGroup,
      linkedInteractiveId: id,
    });
  };

  /** Builds one wall with either a doorway gap or see-through window openings */
  const buildPerimeterWall = (
    room: RoomSpec,
    side: DoorSide,
    hasDoor: boolean,
    doorOffset: number,
    wallMat: THREE.Material
  ) => {
    const isNS = side === 'north' || side === 'south';
    const len = isNS ? room.width : room.depth;
    const h = room.height;
    const wx =
      side === 'east'
        ? room.cx + room.width / 2
        : side === 'west'
          ? room.cx - room.width / 2
          : room.cx;
    const wz =
      side === 'south'
        ? room.cz + room.depth / 2
        : side === 'north'
          ? room.cz - room.depth / 2
          : room.cz;
    const rotY = isNS ? 0 : Math.PI / 2;

    const addWallBox = (
      localPos: number,
      segLen: number,
      segH: number,
      centerY: number,
      addCollider = true
    ) => {
      if (segLen <= 0.1) return;
      const box = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(segLen, segH, wallThickness)),
        wallMat
      );
      const px = isNS ? wx + localPos : wx;
      const pz = isNS ? wz : wz + localPos;
      box.position.set(px, centerY, pz);
      box.rotation.y = rotY;
      box.castShadow = true;
      box.receiveShadow = true;
      addDarkEdges(box);
      group.add(box);

      // Dark base plinth along floor edge so wall boundaries contrast cleanly
      const wallMeshes: THREE.Mesh[] = [box];
      if (centerY - segH / 2 < 0.15) {
        const plinth = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(segLen, 0.18, wallThickness + 0.06)),
          darkTrimMat
        );
        plinth.position.set(px, 0.09, pz);
        plinth.rotation.y = rotY;
        plinth.receiveShadow = true;
        group.add(plinth);
        wallMeshes.push(plinth);
      }

      const wallBox: AABB = {
        minX: px - (isNS ? segLen / 2 : wallThickness / 2),
        maxX: px + (isNS ? segLen / 2 : wallThickness / 2),
        minZ: pz - (isNS ? wallThickness / 2 : segLen / 2),
        maxZ: pz + (isNS ? wallThickness / 2 : segLen / 2),
      };
      if (addCollider) {
        colliders.push(wallBox);
      }
      pushFadeOccluder(
        {
          minX: wallBox.minX,
          maxX: wallBox.maxX,
          minY: centerY - segH / 2,
          maxY: centerY + segH / 2,
          minZ: wallBox.minZ,
          maxZ: wallBox.maxZ,
        },
        wallMeshes
      );
    };

    if (hasDoor) {
      const doorW = 4.6;
      const doorH = 5.8;
      const clampedOffset = THREE.MathUtils.clamp(
        doorOffset,
        -len / 2 + doorW / 2 + 2.0,
        len / 2 - doorW / 2 - 2.0
      );
      const leftLen = clampedOffset - doorW / 2 - -len / 2;
      const rightLen = len / 2 - (clampedOffset + doorW / 2);

      // Left wall chunk (with large 2x window if wide enough!)
      if (leftLen > 9.5) {
        const winW = Math.min(7.5, leftLen - 3.0);
        const winCenter = -len / 2 + leftLen / 2;
        addWallBox(-len / 2 + (leftLen - winW) / 4, (leftLen - winW) / 2, h, h / 2);
        addWallBox(
          clampedOffset - doorW / 2 - (leftLen - winW) / 4,
          (leftLen - winW) / 2,
          h,
          h / 2
        );
        // Sill & header around window
        addWallBox(winCenter, winW, 2.0, 1.0);
        addWallBox(winCenter, winW, h - 6.2, 6.2 + (h - 6.2) / 2, false);
        buildWindowUnit(
          `${room.id}-win-${side}-L`,
          isNS ? wx + winCenter : wx,
          isNS ? wz : wz + winCenter,
          rotY,
          winW,
          4.2,
          4.1
        );
      } else {
        addWallBox(-len / 2 + leftLen / 2, leftLen, h, h / 2);
      }

      // Right wall chunk (with large 2x window if wide enough!)
      if (rightLen > 9.5) {
        const winW = Math.min(7.5, rightLen - 3.0);
        const winCenter = len / 2 - rightLen / 2;
        addWallBox(
          clampedOffset + doorW / 2 + (rightLen - winW) / 4,
          (rightLen - winW) / 2,
          h,
          h / 2
        );
        addWallBox(len / 2 - (rightLen - winW) / 4, (rightLen - winW) / 2, h, h / 2);
        addWallBox(winCenter, winW, 2.0, 1.0);
        addWallBox(winCenter, winW, h - 6.2, 6.2 + (h - 6.2) / 2, false);
        buildWindowUnit(
          `${room.id}-win-${side}-R`,
          isNS ? wx + winCenter : wx,
          isNS ? wz : wz + winCenter,
          rotY,
          winW,
          4.2,
          4.1
        );
      } else {
        addWallBox(len / 2 - rightLen / 2, rightLen, h, h / 2);
      }

      // Lintel above door
      addWallBox(clampedOffset, doorW, h - doorH, doorH + (h - doorH) / 2, false);

      // Dark doorway jamb & header frame so entrances stand out sharply (and fade cleanly too!)
      const jambMeshes: THREE.Mesh[] = [];
      [-doorW / 2 - 0.05, doorW / 2 + 0.05].forEach((jOff) => {
        const jamb = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.14, doorH, wallThickness + 0.1)),
          darkTrimMat
        );
        const jLocal = clampedOffset + jOff;
        jamb.position.set(isNS ? wx + jLocal : wx, doorH / 2, isNS ? wz : wz + jLocal);
        jamb.rotation.y = rotY;
        group.add(jamb);
        jambMeshes.push(jamb);
      });
      const jambTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(doorW + 0.24, 0.16, wallThickness + 0.1)),
        darkTrimMat
      );
      jambTop.position.set(
        isNS ? wx + clampedOffset : wx,
        doorH + 0.06,
        isNS ? wz : wz + clampedOffset
      );
      jambTop.rotation.y = rotY;
      group.add(jambTop);
      jambMeshes.push(jambTop);
      const doorFrameCenterX = isNS ? wx + clampedOffset : wx;
      const doorFrameCenterZ = isNS ? wz : wz + clampedOffset;
      pushFadeOccluder(
        {
          minX: doorFrameCenterX - (isNS ? doorW / 2 + 0.2 : wallThickness / 2 + 0.1),
          maxX: doorFrameCenterX + (isNS ? doorW / 2 + 0.2 : wallThickness / 2 + 0.1),
          minY: 0,
          maxY: doorH + 0.2,
          minZ: doorFrameCenterZ - (isNS ? wallThickness / 2 + 0.1 : doorW / 2 + 0.2),
          maxZ: doorFrameCenterZ + (isNS ? wallThickness / 2 + 0.1 : doorW / 2 + 0.2),
        },
        jambMeshes
      );

      // Hinged door
      buildDoorWithPivot(
        `${room.id}-door-${side}`,
        `Puerta (${room.name})`,
        isNS ? wx + clampedOffset : wx,
        isNS ? wz : wz + clampedOffset,
        rotY,
        doorW,
        doorH
      );

      // Doorway Class/Room Sign directly above every door (visible from outside & inside)
      const plaqueTex = trackTex(createDoorPlaqueTexture(room, maxAnisotropy));
      const plaqueMat = trackMat(
        new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.42 })
      );
      const plaqueMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(doorW + 0.15, 1.24, 0.56)),
        plaqueMat
      );
      plaqueMesh.position.set(doorFrameCenterX, doorH + 0.88, doorFrameCenterZ);
      plaqueMesh.rotation.y = rotY;
      addDarkEdges(plaqueMesh);
      group.add(plaqueMesh);
      pushFadeOccluder(
        {
          minX: doorFrameCenterX - (isNS ? doorW / 2 + 0.2 : 0.35),
          maxX: doorFrameCenterX + (isNS ? doorW / 2 + 0.2 : 0.35),
          minY: doorH + 0.2,
          maxY: doorH + 1.55,
          minZ: doorFrameCenterZ - (isNS ? 0.35 : doorW / 2 + 0.2),
          maxZ: doorFrameCenterZ + (isNS ? 0.35 : doorW / 2 + 0.2),
        },
        [plaqueMesh]
      );
    } else if (len >= 18.0) {
      // Wall with 1 or 2 wide see-through windows (2x scale)
      const numWin = len >= 36 ? 2 : 1;
      const winW = 7.4;
      const spacing = len / (numWin + 1);
      let cursor = -len / 2;
      for (let i = 0; i < numWin; i++) {
        const wCenter = -len / 2 + spacing * (i + 1);
        const pillarLen = wCenter - winW / 2 - cursor;
        addWallBox(cursor + pillarLen / 2, pillarLen, h, h / 2);
        addWallBox(wCenter, winW, 2.0, 1.0);
        addWallBox(wCenter, winW, h - 6.0, 6.0 + (h - 6.0) / 2, false);
        buildWindowUnit(
          `${room.id}-win-${side}-${i}`,
          isNS ? wx + wCenter : wx,
          isNS ? wz : wz + wCenter,
          rotY,
          winW,
          4.0,
          4.0
        );
        cursor = wCenter + winW / 2;
      }
      const endLen = len / 2 - cursor;
      addWallBox(cursor + endLen / 2, endLen, h, h / 2);
    } else {
      addWallBox(0, len, h, h / 2);
    }
  };

  // Helper: Build Student Desk + Interactive Chair/Bench
  const buildDeskAndBench = (
    prefix: string,
    dx: number,
    dz: number,
    facingYaw: number,
    roomId?: string
  ) => {
    // Desk (Mesa)
    const deskG = new THREE.Group();
    deskG.position.set(dx, 0, dz);
    deskG.rotation.y = facingYaw;

    const top = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.25, 0.08, 0.72)),
      woodMat
    );
    top.position.y = 0.82;
    top.castShadow = true;
    top.receiveShadow = true;
    addDarkEdges(top);
    deskG.add(top);

    const legGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 8));
    [
      [-0.54, -0.28],
      [0.54, -0.28],
      [-0.54, 0.28],
      [0.54, 0.28],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, deskFrameMat);
      leg.position.set(lx, 0.4, lz);
      deskG.add(leg);
    });

    // Cute notebook + pencil prop on top of desk (bounces when interacted!)
    const propG = new THREE.Group();
    propG.position.set(0, 0.88, 0);
    const notebook = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.36, 0.04, 0.44)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: Math.random() > 0.5 ? 0xffa6cb : 0x9ad4ff,
          roughness: 0.5,
        })
      )
    );
    addDarkEdges(notebook);
    const pencil = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.4 }))
    );
    pencil.rotation.z = Math.PI / 2;
    pencil.rotation.y = 0.4;
    pencil.position.set(0.28, 0.01, 0.06);
    propG.add(notebook, pencil);
    deskG.add(propG);
    group.add(deskG);

    const deskColliderIdx = colliders.length;
    colliders.push({
      minX: dx - 0.65,
      maxX: dx + 0.65,
      minZ: dz - 0.45,
      maxZ: dz + 0.45,
    });

    registerInteractive(
      {
        id: `${prefix}-desk`,
        kind: 'desk',
        label: 'Mesa escolar',
        actionLabel: 'Revisar Mesa',
        mesh: deskG,
        worldPos: new THREE.Vector3(dx, 0.85, dz),
        radius: 2.0,
        propGroup: propG,
      },
      deskG
    );

    registerBreakable({
      id: `${prefix}-desk-break`,
      kind: 'wood',
      label: 'Mesa escolar',
      worldPos: new THREE.Vector3(dx, 0.85, dz),
      radius: 2.1,
      hp: 2,
      maxHp: 2,
      broken: false,
      shakeTimer: 0,
      meshes: [deskG],
      shakeTarget: deskG,
      colliderIndices: [deskColliderIdx],
      linkedInteractiveId: `${prefix}-desk`,
    });

    // Bench / Chair behind the desk (+40% larger proportions)
    const seatDist = 0.92;
    const bx = dx - Math.sin(facingYaw) * seatDist;
    const bz = dz - Math.cos(facingYaw) * seatDist;
    const benchG = new THREE.Group();
    benchG.position.set(bx, 0, bz);
    benchG.rotation.y = facingYaw;

    const seat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.18, 0.11, 0.73)),
      benchSeatMat
    );
    seat.position.y = 0.73;
    seat.castShadow = true;
    addDarkEdges(seat);
    const backRest = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.18, 0.64, 0.11)),
      benchSeatMat
    );
    backRest.position.set(0, 1.12, -0.31);
    backRest.castShadow = true;
    addDarkEdges(backRest);
    benchG.add(seat, backRest);

    const bLegGeo = trackGeo(new THREE.CylinderGeometry(0.049, 0.049, 0.73, 8));
    [
      [-0.5, -0.28],
      [0.5, -0.28],
      [-0.5, 0.28],
      [0.5, 0.28],
    ].forEach(([lx, lz]) => {
      const bl = new THREE.Mesh(bLegGeo, deskFrameMat);
      bl.position.set(lx, 0.365, lz);
      benchG.add(bl);
    });
    group.add(benchG);

    registerInteractive(
      {
        id: `${prefix}-bench`,
        kind: 'bench',
        label: 'Banca',
        actionLabel: 'Sentarse',
        roomId,
        mesh: benchG,
        worldPos: new THREE.Vector3(bx, 0.75, bz),
        radius: 2.2,
        seatPos: new THREE.Vector3(bx, 0.78, bz),
        seatYaw: facingYaw,
      },
      benchG
    );
  };

  // Helper: Interactive Chalkboard on classroom head wall (scaled for 2x tall walls)
  const buildChalkboard = (
    id: string,
    roomName: string,
    cx: number,
    cz: number,
    rotY: number
  ) => {
    const boardG = new THREE.Group();
    boardG.position.set(cx, 3.8, cz);
    boardG.rotation.y = rotY;

    const frame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.6, 3.4, 0.22)),
      darkTrimMat
    );
    addDarkEdges(frame);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    drawChalkboardSlide(canvas, 0, roomName);
    const tex = trackTex(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.max(1, maxAnisotropy);

    const slate = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(7.1, 3.0)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }))
    );
    slate.position.z = 0.12;

    const tray = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.2, 0.14, 0.34)),
      woodMat
    );
    tray.position.set(0, -1.58, 0.22);
    addDarkEdges(tray);

    boardG.add(frame, slate, tray);
    group.add(boardG);

    registerInteractive(
      {
        id,
        kind: 'chalkboard',
        label: 'Pizarra',
        actionLabel: 'Escribir en Pizarra',
        mesh: boardG,
        worldPos: new THREE.Vector3(cx, 2.2, cz),
        radius: 4.4,
        chalkIndex: 0,
        chalkCanvas: canvas,
        chalkTexture: tex,
      },
      boardG
    );
  };

  // Helper: Populate Classroom Interior (spacious 2x building proportions)
  const populateClassroom = (room: RoomSpec) => {
    const isWide = room.width >= room.depth;
    if (isWide) {
      const boardWallZ =
        room.doorSide === 'south'
          ? room.cz - room.depth / 2 + 0.42
          : room.cz + room.depth / 2 - 0.42;
      const boardYaw = room.doorSide === 'south' ? 0 : Math.PI;
      buildChalkboard(`${room.id}-board`, room.name, room.cx, boardWallZ, boardYaw);

      const tDeskZ =
        room.doorSide === 'south' ? boardWallZ + 4.0 : boardWallZ - 4.0;
      buildDeskAndBench(`${room.id}-teacher`, room.cx + 9.2, tDeskZ, boardYaw, room.id);

      const cols = room.width >= 50 ? [-14.5, -4.5, 5.5] : [-8.5, 1.5];
      const rows =
        room.doorSide === 'south'
          ? [room.cz - 1.0, room.cz + 6.5]
          : [room.cz + 1.0, room.cz - 6.5];
      cols.forEach((ox, ci) => {
        rows.forEach((rz, ri) => {
          buildDeskAndBench(
            `${room.id}-s-${ci}-${ri}`,
            room.cx + ox,
            rz,
            room.doorSide === 'south' ? Math.PI : 0,
            room.id
          );
        });
      });
    } else {
      const boardWallZ = room.cz - room.depth / 2 + 0.42;
      buildChalkboard(`${room.id}-board`, room.name, room.cx, boardWallZ, 0);
      buildDeskAndBench(`${room.id}-teacher`, room.cx + 7.5, boardWallZ + 4.2, 0, room.id);

      const cols = [-6.8, 6.8];
      const rows = [-11.5, -3.5, 4.5, 12.5];
      cols.forEach((ox, ci) => {
        rows.forEach((oz, ri) => {
          buildDeskAndBench(
            `${room.id}-s-${ci}-${ri}`,
            room.cx + ox,
            room.cz + oz,
            Math.PI,
            room.id
          );
        });
      });
    }
  };

  // Helper: Populate Library Interior
  const populateLibrary = (room: RoomSpec) => {
    const shelfMat = woodMat;
    const bookColors = [0xff94bd, 0xffe07d, 0x9ce8a8, 0x9cd6ff, 0xc9a8ff];
    const shelfX = [-11.0, 11.0];
    shelfX.forEach((ox, si) => {
      const shelfG = new THREE.Group();
      shelfG.position.set(room.cx + ox, 0, room.cz + 5.6);
      const body = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(4.8, 4.4, 1.1)),
        shelfMat
      );
      body.position.y = 2.2;
      body.castShadow = true;
      addDarkEdges(body);
      shelfG.add(body);

      for (let row = 0; row < 4; row++) {
        for (let b = 0; b < 7; b++) {
          const book = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.46, 0.72, 0.7)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: bookColors[(row + b + si) % bookColors.length],
                roughness: 0.6,
              })
            )
          );
          book.position.set(-1.7 + b * 0.56, 0.85 + row * 0.96, 0.25);
          addDarkEdges(book);
          shelfG.add(book);
        }
      }
      group.add(shelfG);
      colliders.push({
        minX: room.cx + ox - 2.5,
        maxX: room.cx + ox + 2.5,
        minZ: room.cz + 4.9,
        maxZ: room.cz + 6.3,
      });
    });

    buildDeskAndBench(`${room.id}-read-1`, room.cx - 5.2, room.cz - 2.0, 0);
    buildDeskAndBench(`${room.id}-read-2`, room.cx + 5.2, room.cz - 2.0, 0);
    buildChalkboard(
      `${room.id}-board`,
      'Biblioteca Arcoíris',
      room.cx,
      room.cz + room.depth / 2 - 0.42,
      Math.PI
    );
  };

  // Helper: Populate Bathroom Interior
  const populateRestroom = (room: RoomSpec) => {
    [-4.2, 4.2].forEach((oz, idx) => {
      const sx = room.cx - room.width / 2 + 1.4;
      const sz = room.cz + oz;
      const sinkG = new THREE.Group();
      sinkG.position.set(sx, 0, sz);

      // Pedestal + Basin
      const pedestal = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 0.85, 14)),
        ceramicMat
      );
      pedestal.position.y = 0.425;
      const basin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.8, 0.24, 1.0)),
        ceramicMat
      );
      basin.position.y = 0.92;
      basin.castShadow = true;
      addDarkEdges(basin);

      // Mirror on wall behind sink with dark frame contrast
      const mirror = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 1.4, 1.1)),
        mirrorMat
      );
      mirror.position.set(-0.72, 1.85, 0);
      addDarkEdges(mirror);
      const mirrorBacking = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.05, 1.52, 1.22)),
        darkTrimMat
      );
      mirrorBacking.position.set(-0.74, 1.85, 0);
      sinkG.add(mirrorBacking);

      // Chrome Faucet Spout + Handle
      const spoutBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 10)),
        chromeMat
      );
      spoutBase.position.set(-0.22, 1.12, 0);
      const spoutArm = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.24, 0.06, 0.06)),
        chromeMat
      );
      spoutArm.position.set(-0.1, 1.22, 0);

      const handle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 0.05, 0.16)),
        chromeMat
      );
      handle.position.set(-0.22, 1.25, 0.12);

      // Animated Water Stream + Splash Droplets (hidden until turned on)
      const waterStream = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.032, 0.045, 0.34, 10)),
        waterMat
      );
      waterStream.position.set(0.01, 1.04, 0);
      waterStream.visible = false;

      const splashG = new THREE.Group();
      splashG.position.set(0.01, 0.92, 0);
      for (let d = 0; d < 5; d++) {
        const drop = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.035, 8, 8)),
          waterMat
        );
        const a = (d / 5) * Math.PI * 2;
        drop.position.set(Math.cos(a) * 0.1, 0.02, Math.sin(a) * 0.1);
        splashG.add(drop);
      }
      splashG.visible = false;

      sinkG.add(pedestal, basin, mirror, spoutBase, spoutArm, handle, waterStream, splashG);
      group.add(sinkG);

      colliders.push({
        minX: sx - 0.5,
        maxX: sx + 0.5,
        minZ: sz - 0.55,
        maxZ: sz + 0.55,
      });

      registerInteractive(
        {
          id: `${room.id}-faucet-${idx}`,
          kind: 'faucet',
          label: `Grifo ${idx + 1}`,
          actionLabel: 'Abrir Grifo',
          mesh: sinkG,
          worldPos: new THREE.Vector3(sx, 1.15, sz),
          radius: 2.4,
          isOpen: false,
          leverMesh: handle,
          waterMesh: waterStream,
          waterSplash: splashG,
        },
        sinkG
      );
    });

    // 3 Spacious Bathroom Stalls with Doors & Interactive Toilets along East/South wall
    [-3.2, 3.4, 10.0].forEach((ox, idx) => {
      const tx = room.cx + ox;
      const tz = room.cz + room.depth / 2 - 2.6;

      // Left stall divider wall
      const divLeft = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 3.6, 3.8)),
        stallMat
      );
      divLeft.position.set(tx - 3.2, 1.8, tz);
      addDarkEdges(divLeft);
      group.add(divLeft);
      colliders.push({
        minX: tx - 3.3,
        maxX: tx - 3.1,
        minZ: tz - 1.9,
        maxZ: tz + 1.9,
      });

      if (idx === 2) {
        const divRight = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.18, 3.6, 3.8)),
          stallMat
        );
        divRight.position.set(tx + 3.2, 1.8, tz);
        addDarkEdges(divRight);
        group.add(divRight);
        colliders.push({
          minX: tx + 3.1,
          maxX: tx + 3.3,
          minZ: tz - 1.9,
          maxZ: tz + 1.9,
        });
      }

      // Stall Door (hinged & breakable)
      buildDoorWithPivot(
        `${room.id}-stall-door-${idx}`,
        `Puerta Cubículo ${idx + 1}`,
        tx,
        tz - 1.9,
        0,
        3.2,
        3.4
      );

      // Detailed Interactive Toilet (Escusado)
      const toiletG = new THREE.Group();
      toiletG.position.set(tx, 0, tz + 0.35);

      const base = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.45, 16)),
        ceramicMat
      );
      base.position.y = 0.225;
      const bowlRim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.25, 0.06, 10, 18)),
        ceramicMat
      );
      bowlRim.rotation.x = Math.PI / 2;
      bowlRim.position.set(0, 0.46, -0.05);
      const bowlEdge = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.29, 0.315, 20)),
        darkTrimMat
      );
      bowlEdge.rotation.x = -Math.PI / 2;
      bowlEdge.position.set(0, 0.46, -0.05);

      const tank = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.56, 0.56, 0.28)),
        ceramicMat
      );
      tank.position.set(0, 0.68, 0.28);
      tank.castShadow = true;
      addDarkEdges(tank);

      // Animated water disc inside toilet bowl
      const swirlWater = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(0.21, 16)),
        waterMat
      );
      swirlWater.rotation.x = -Math.PI / 2;
      swirlWater.position.set(0, 0.41, -0.05);

      // Chrome flush lever
      const flushLever = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.16, 0.04, 0.04)),
        darkTrimMat
      );
      flushLever.position.set(-0.24, 0.86, 0.13);

      toiletG.add(base, bowlRim, bowlEdge, tank, swirlWater, flushLever);
      group.add(toiletG);

      registerInteractive(
        {
          id: `${room.id}-toilet-${idx}`,
          kind: 'toilet',
          label: `Escusado ${idx + 1}`,
          actionLabel: 'Jalar al Escusado',
          mesh: toiletG,
          worldPos: new THREE.Vector3(tx, 0.6, tz + 0.35),
          radius: 2.3,
          leverMesh: flushLever,
          swirlMesh: swirlWater,
          flushTimer: 0,
        },
        toiletG
      );
    });
  };

  // Build every building from SCHOOL_BUILDINGS
  SCHOOL_BUILDINGS.forEach((room) => {
    const wallMat =
      room.kind === 'classroom'
        ? classroomBrickMat
        : trackMat(
            new THREE.MeshStandardMaterial({
              color: room.wallColor,
              roughness: 0.72,
              metalness: 0.02,
            })
          );
    const roofMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: room.roofColor,
        roughness: 0.55,
        metalness: 0.04,
      })
    );

    // Room floor slab with dark perimeter edge
    const floor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(room.width, 0.1, room.depth)),
      room.kind === 'restroom' ? bathFloorMat : roomFloorMat
    );
    floor.position.set(room.cx, 0.04, room.cz);
    floor.receiveShadow = true;
    addDarkEdges(floor);
    group.add(floor);

    // 4 Perimeter Walls with real doorway openings & see-through windows
    const sides: DoorSide[] = ['north', 'south', 'east', 'west'];
    sides.forEach((side) => {
      const isPrimaryDoor = room.doorSide === side;
      const isSecondDoor = room.hasSecondDoor?.side === side;
      const hasDoor = isPrimaryDoor || isSecondDoor;
      const offset = isPrimaryDoor
        ? room.doorOffset ?? 0
        : isSecondDoor
          ? room.hasSecondDoor?.offset ?? 0
          : 0;
      buildPerimeterWall(room, side, hasDoor, offset, wallMat);
    });

    // Overhanging Cartoon Roof with dark eave trim & edges (fades/hides when Nubelle walks inside!)
    const roofGroup = new THREE.Group();
    const roofEaveTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(room.width + 1.5, 0.16, room.depth + 1.5)),
      darkTrimMat
    );
    roofEaveTrim.position.set(room.cx, room.height + 0.04, room.cz);
    const roofSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(room.width + 1.4, 0.56, room.depth + 1.4)),
      roofMat
    );
    roofSlab.position.set(room.cx, room.height + 0.28, room.cz);
    roofSlab.castShadow = true;
    addDarkEdges(roofSlab);
    const roofTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(room.width - 0.8, 0.52, room.depth - 0.8)),
      whiteMat
    );
    roofTop.position.set(room.cx, room.height + 0.78, room.cz);
    addDarkEdges(roofTop);
    roofGroup.add(roofEaveTrim, roofSlab, roofTop);
    group.add(roofGroup);

    // Building Facade Signboard (2x scale)
    if (room.signText) {
      const isMain = room.kind === 'main_hall' || room.kind === 'library';
      const signTex = trackTex(
        createSignTexture(room.signText, '#fff9fc', isMain, maxAnisotropy)
      );
      const signW = Math.min(room.width * 0.68, 11.5);
      const signMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(signW, 1.9, 0.22)),
        trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }))
      );
      const isNS = room.doorSide === 'north' || room.doorSide === 'south';
      const signX =
        room.doorSide === 'east'
          ? room.cx + room.width / 2 + 0.34
          : room.doorSide === 'west'
            ? room.cx - room.width / 2 - 0.34
            : room.cx;
      const signZ =
        room.doorSide === 'south'
          ? room.cz + room.depth / 2 + 0.34
          : room.doorSide === 'north'
            ? room.cz - room.depth / 2 - 0.34
            : room.cz;
      signMesh.position.set(signX, room.height - 1.35, signZ);
      if (!isNS) {
        signMesh.rotation.y =
          room.doorSide === 'east' ? Math.PI / 2 : -Math.PI / 2;
      } else if (room.doorSide === 'north') {
        signMesh.rotation.y = Math.PI;
      }
      addDarkEdges(signMesh);
      group.add(signMesh);
      pushFadeOccluder(
        {
          minX: signX - (isNS ? signW / 2 : 0.35),
          maxX: signX + (isNS ? signW / 2 : 0.35),
          minY: room.height - 2.4,
          maxY: room.height - 0.3,
          minZ: signZ - (isNS ? 0.35 : signW / 2),
          maxZ: signZ + (isNS ? 0.35 : signW / 2),
        },
        [signMesh]
      );
    }

    // Populate Interiors
    if (room.kind === 'classroom' || room.kind === 'main_hall') {
      populateClassroom(room);
    } else if (room.kind === 'library') {
      populateLibrary(room);
    } else if (room.kind === 'restroom') {
      populateRestroom(room);
    } else if (room.kind === 'booth') {
      buildDeskAndBench(`${room.id}-booth`, room.cx, room.cz - 0.8, 0, room.id);
    } else if (room.kind === 'detention') {
      buildChalkboard(
        `${room.id}-board`,
        'DETENCIÓN: NO PELEAR',
        room.cx,
        room.cz - room.depth / 2 + 0.42,
        0
      );
      buildDeskAndBench(`${room.id}-desk-1`, room.cx - 3.6, room.cz + 1.2, Math.PI, room.id);
      buildDeskAndBench(`${room.id}-desk-2`, room.cx + 3.6, room.cz + 1.2, Math.PI, room.id);
    }

    buildings.push({
      spec: room,
      roofGroup,
      interiorBounds: {
        minX: room.cx - room.width / 2 + 0.25,
        maxX: room.cx + room.width / 2 - 0.25,
        minZ: room.cz - room.depth / 2 + 0.25,
        maxZ: room.cz + room.depth / 2 - 0.25,
      },
    });
  });

  // =========================================================================
  // 5. SURROUNDING EXPLORABLE RAINBOW-CLOUD CITY HOUSES AROUND THE SCHOOL
  // =========================================================================
  buildRainbowCloudCity({
    group,
    colliders,
    buildings,
    fadeOccluders,
    getFadeMat,
    registerInteractive,
    registerBreakable,
    buildDoorWithPivot,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    darkTrimMat,
    glassMat,
    chromeMat,
    ceramicMat,
    waterMat,
    woodMat,
    maxAnisotropy,
  });

  // =========================================================================
  // 5b. PARQUESITO ARCOÍRIS (PLAYGROUND PARK IN SW COURTYARD)
  // =========================================================================
  const parkSystem = buildParkZone({
    group,
    colliders,
    elevatedSurfaces,
    interactives,
    registerInteractive,
    registerBreakable,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    darkTrimMat,
    woodMat,
    maxAnisotropy,
  });
  // Keep PARK_ZONE referenced cleanly
  void PARK_ZONE;

  // =========================================================================
  // 6. CLASSROOM TEACHERS & STUDENTS (Estudiantes y Maestros con Clases)
  // =========================================================================
  const npcSystem = buildSchoolNPCs({
    group,
    interactives,
    registerInteractive,
    trackGeo,
    trackMat,
    trackTex,
    maxAnisotropy,
  });

  // =========================================================================
  // 7. RAINBOW HEART COINS & TIENDITA ARCOÍRIS (Monedas y Comercio)
  // =========================================================================
  const collectiblesAndShop = buildCollectiblesAndShop({
    group,
    colliders,
    elevatedSurfaces,
    buildings,
    registerInteractive,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    darkTrimMat,
    woodMat,
    maxAnisotropy,
  });

  // =========================================================================
  // 8. SOCCER FIELD & FLOOR IS LAVA ARENA (Cancha de Fútbol Arcoíris)
  // =========================================================================
  const soccerField = buildSoccerField({
    group,
    colliders,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    woodMat,
    maxAnisotropy,
  });

  // =========================================================================
  // 9. JUMP ROPE DARK FOREST, RED KART TRACK & FIND RABBIT CLASSROOM
  // =========================================================================
  const jumpRope = buildJumpRopeForest({
    group,
    colliders,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    woodMat,
    maxAnisotropy,
  });

  const kartTrack = buildKartTrack({
    group,
    colliders,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    woodMat,
    maxAnisotropy,
  });

  const findRabbit = buildFindRabbitRoom({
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
  });
  clickableMeshes.push(findRabbit.bunnyHitMesh);

  // =========================================================================
  // 10. RAINBOW ROBLOX PARKOUR ARENA (Parkour Arcoíris + Nube Voladora 1:30)
  // =========================================================================
  const parkour = buildRainbowParkour({
    group,
    colliders,
    elevatedSurfaces,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    woodMat,
    maxAnisotropy,
  });

  // 11. EQUILIBRION (Volcano + Chain Balance Arena, hidden unless playing)
  const equilibrion = buildEquilibrionArena({
    trackGeo,
    trackMat,
    trackTex,
    maxAnisotropy,
  });
  equilibrion.group.visible = false;
  group.add(equilibrion.group);

  const manzanotas = buildManzanotasArena();
  manzanotas.group.visible = false;
  group.add(manzanotas.group);

  const windowDuel = buildWindowDuelArena({ maxAnisotropy });
  windowDuel.group.visible = false;
  group.add(windowDuel.group);

  const repairAllBreakables = () => {
    for (let i = 0; i < breakables.length; i++) {
      const b = breakables[i];
      b.broken = false;
      b.hp = b.maxHp;
      b.shakeTimer = 0;
      if (b.shakeTarget) {
        b.shakeTarget.rotation.z = 0;
      }
      for (let m = 0; m < b.meshes.length; m++) {
        b.meshes[m].visible = true;
      }
      if (b.linkedInteractiveId) {
        const linked = interactives.find((item) => item.id === b.linkedInteractiveId);
        if (linked) {
          linked.broken = false;
          linked.isOpen = false;
          if (linked.kind === 'door') linked.actionLabel = 'Abrir Puerta';
          else if (linked.kind === 'window') linked.actionLabel = 'Abrir Ventana';
        }
      }
    }
  };

  // Directional view-cone & short-radius culling cache for free-roam outside minigames
  interface WorldCullEntry {
    obj: THREE.Object3D;
    x: number;
    z: number;
    radius: number;
    baseVis: boolean;
  }
  const isolatedOnlyGroups = new Set<THREE.Object3D>([
    equilibrion.group,
    manzanotas.group,
    windowDuel.group,
    parkour.group,
    kartTrack.group,
    soccerField.group,
  ]);
  const cullEntries: WorldCullEntry[] = [];
  const tmpCullBox = new THREE.Box3();
  const tmpCullCenter = new THREE.Vector3();
  const tmpCullSize = new THREE.Vector3();
  group.updateMatrixWorld(true);
  for (let i = 0; i < group.children.length; i++) {
    const ch = group.children[i];
    if (isolatedOnlyGroups.has(ch) || ch.userData?.alwaysVisible) continue;
    tmpCullBox.setFromObject(ch);
    if (tmpCullBox.isEmpty()) continue;
    tmpCullBox.getCenter(tmpCullCenter);
    tmpCullBox.getSize(tmpCullSize);
    const radius = Math.hypot(tmpCullSize.x, tmpCullSize.z) * 0.5;
    // Skip huge ground planes, campus asphalt base, and outer sky/horizon backdrops
    if (radius > 95) continue;
    cullEntries.push({
      obj: ch,
      x: tmpCullCenter.x,
      z: tmpCullCenter.z,
      radius,
      baseVis: ch.visible,
    });
  }
  const restoreAllCulled = () => {
    for (let i = 0; i < cullEntries.length; i++) {
      const e = cullEntries[i];
      if (!e.obj.visible && e.baseVis) e.obj.visible = true;
    }
  };
  const isVisibleToCamera = (
    e: WorldCullEntry,
    camX: number,
    camZ: number,
    fwdX: number,
    fwdZ: number,
    pX: number,
    pZ: number
  ): boolean => {
    // Always keep immediate surroundings visible around player or camera
    const pdx = e.x - pX;
    const pdz = e.z - pZ;
    const pNear = 18 + e.radius;
    if (pdx * pdx + pdz * pdz <= pNear * pNear) return true;
    const cdx = e.x - camX;
    const cdz = e.z - camZ;
    const distSq = cdx * cdx + cdz * cdz;
    const cNear = 15 + e.radius;
    if (distSq <= cNear * cNear) return true;
    // Tight free-roam radius cap (~82m beyond object extent)
    const maxDist = 82 + e.radius;
    if (distSq > maxDist * maxDist) return false;
    // Hide objects strictly behind the camera view cone
    const dist = Math.sqrt(distSq);
    if (dist > 0.001) {
      const dot = (cdx * fwdX + cdz * fwdZ) / dist;
      const coneTol = -0.18 - Math.min(0.95, (e.radius + 5.5) / dist);
      if (dot < coneTol) return false;
    }
    return true;
  };
  const updateWorldCulling = (
    camX: number,
    camZ: number,
    fwdX: number,
    fwdZ: number,
    playerX: number,
    playerZ: number,
    cam2X?: number,
    cam2Z?: number,
    fwd2X?: number,
    fwd2Z?: number,
    player2X?: number,
    player2Z?: number
  ) => {
    if (isolatedMode !== 'none') return;
    const hasCam2 =
      cam2X !== undefined &&
      cam2Z !== undefined &&
      fwd2X !== undefined &&
      fwd2Z !== undefined &&
      player2X !== undefined &&
      player2Z !== undefined;
    for (let i = 0; i < cullEntries.length; i++) {
      const e = cullEntries[i];
      if (!e.baseVis) continue;
      let vis = isVisibleToCamera(e, camX, camZ, fwdX, fwdZ, playerX, playerZ);
      if (!vis && hasCam2) {
        vis = isVisibleToCamera(e, cam2X, cam2Z, fwd2X, fwd2Z, player2X, player2Z);
      }
      if (e.obj.visible !== vis) e.obj.visible = vis;
    }
  };

  type IsolatedWorldMode =
    | 'none'
    | 'race'
    | 'parkour'
    | 'equilibrion'
    | 'scream'
    | 'lava'
    | 'manzanotas'
    | 'window_duel';
  let isolatedMode: IsolatedWorldMode = 'none';
  const savedWorldChildVis = new Map<THREE.Object3D, boolean>();
  const applyIsolatedMode = (next: IsolatedWorldMode) => {
    if (next === isolatedMode) return;
    // Restore culled visibility before snapshotting or switching isolated modes
    if (isolatedMode === 'none') {
      restoreAllCulled();
    } else {
      savedWorldChildVis.forEach((wasVis, ch) => {
        ch.visible = wasVis;
      });
      savedWorldChildVis.clear();
      kartTrack.setRaceHorizonVisible(false);
      parkour.setParkourHorizonVisible(false);
      equilibrion.group.visible = false;
      manzanotas.group.visible = false;
      windowDuel.group.visible = false;
      soccerField.setScreamHorizonVisible(false);
      soccerField.setLavaHorizonVisible(false);
    }
    isolatedMode = next;
    if (next !== 'none') {
      const keepGroup =
        next === 'race'
          ? kartTrack.group
          : next === 'parkour'
            ? parkour.group
            : next === 'equilibrion'
              ? equilibrion.group
              : next === 'manzanotas'
                ? manzanotas.group
                : next === 'window_duel'
                  ? windowDuel.group
                  : soccerField.group;
      for (let i = 0; i < group.children.length; i++) {
        const ch = group.children[i];
        if (ch === keepGroup) continue;
        savedWorldChildVis.set(ch, ch.visible);
        ch.visible = false;
      }
      keepGroup.visible = true;
      if (next === 'race') kartTrack.setRaceHorizonVisible(true);
      else if (next === 'parkour') parkour.setParkourHorizonVisible(true);
      else if (next === 'scream') soccerField.setScreamHorizonVisible(true);
      else if (next === 'lava') soccerField.setLavaHorizonVisible(true);
    }
  };
  const setRaceOnlyMode = (active: boolean) => {
    applyIsolatedMode(active ? 'race' : isolatedMode === 'race' ? 'none' : isolatedMode);
  };
  const setParkourOnlyMode = (active: boolean) => {
    applyIsolatedMode(active ? 'parkour' : isolatedMode === 'parkour' ? 'none' : isolatedMode);
  };
  const setEquilibrionOnlyMode = (active: boolean) => {
    applyIsolatedMode(active ? 'equilibrion' : isolatedMode === 'equilibrion' ? 'none' : isolatedMode);
  };
  const setScreamOnlyMode = (active: boolean) => {
    applyIsolatedMode(active ? 'scream' : isolatedMode === 'scream' ? 'none' : isolatedMode);
  };
  const setLavaOnlyMode = (active: boolean) => {
    applyIsolatedMode(active ? 'lava' : isolatedMode === 'lava' ? 'none' : isolatedMode);
  };
  const setManzanotasOnlyMode = (active: boolean) => {
    applyIsolatedMode(active ? 'manzanotas' : isolatedMode === 'manzanotas' ? 'none' : isolatedMode);
  };
  const setWindowDuelOnlyMode = (active: boolean) => {
    applyIsolatedMode(active ? 'window_duel' : isolatedMode === 'window_duel' ? 'none' : isolatedMode);
  };

  return {
    group,
    colliders,
    fadeOccluders,
    elevatedSurfaces,
    buildings,
    interactives,
    breakables,
    clickableMeshes,
    coins: collectiblesAndShop.coins,
    questCoins: collectiblesAndShop.questCoins,
    activatePowerUpQuest: collectiblesAndShop.activateQuest,
    clearPowerUpQuest: collectiblesAndShop.clearQuest,
    getPowerUpQuestInfo: collectiblesAndShop.getQuestInfo,
    repairAllBreakables,
    setSoccerArenaMode: soccerField.setMode,
    isSoccerLavaAt: soccerField.isLavaAt,
    kartTrack,
    jumpRope,
    findRabbit,
    parkour,
    equilibrion,
    manzanotas,
    windowDuel,
    getPrefects: npcSystem.getPrefects,
    updateNPCs: npcSystem.update,
    transformNearestNpcToSheep: npcSystem.transformNearestToSheep,
    setRaceOnlyMode,
    setParkourOnlyMode,
    setEquilibrionOnlyMode,
    setScreamOnlyMode,
    setLavaOnlyMode,
    setManzanotasOnlyMode,
    setWindowDuelOnlyMode,
    updateDynamicProps: (
      dt: number,
      elapsed: number,
      activeSeesawId?: string | null,
      seesawBoostPhase = 0,
      focusZ?: number,
      kartPositions?: Array<{ x: number; y: number; z: number; speed: number }>
    ) => {
      if (isolatedMode === 'race') {
        kartTrack.update(elapsed, dt, kartPositions);
        return;
      }
      if (isolatedMode === 'parkour') {
        parkour.update(elapsed);
        return;
      }
      if (isolatedMode === 'equilibrion') {
        equilibrion.update(elapsed, dt);
        return;
      }
      if (isolatedMode === 'scream' || isolatedMode === 'lava') {
        soccerField.update(elapsed);
        return;
      }
      if (isolatedMode === 'manzanotas') {
        return;
      }
      if (isolatedMode === 'window_duel') {
        windowDuel.update(elapsed, dt, focusZ);
        return;
      }
      for (let i = 0; i < breakables.length; i++) {
        const b = breakables[i];
        if (b.shakeTimer > 0 && b.shakeTarget) {
          b.shakeTimer = Math.max(0, b.shakeTimer - dt);
          b.shakeTarget.rotation.z =
            b.shakeTimer > 0
              ? Math.sin(b.shakeTimer * 52) * 0.085 * (b.shakeTimer / 0.28)
              : 0;
        }
      }
      for (let i = 0; i < interactives.length; i++) {
        const item = interactives[i];
        if (item.kind === 'bench' && item.swingPivot) {
          const isOccupied = Boolean(item.occupiedBy);
          item.swingPivot.rotation.x = Math.sin(elapsed * (isOccupied ? 2.6 : 1.5)) * (isOccupied ? 0.24 : 0.045);
        }
      }
      parkSystem.update(dt, elapsed, activeSeesawId, seesawBoostPhase);
      collectiblesAndShop.update(dt, elapsed);
      soccerField.update(elapsed);
      kartTrack.update(elapsed, dt, kartPositions);
      findRabbit.update(elapsed);
      parkour.update(elapsed);
    },
    updateDayCycleLamps: (cycle: CampusDayCycle, elapsed: number) => {
      if (isolatedMode !== 'none') return;
      campusLuminarias.updateDayCycle(cycle, elapsed);
    },
    updateWorldCulling,
    dispose: () => {
      kartTrack.dispose();
      equilibrion.dispose();
      manzanotas.dispose();
      windowDuel.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
