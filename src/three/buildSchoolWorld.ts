import * as THREE from 'three';
import {
  buildCollectiblesAndShop,
  RainbowCoin,
} from './buildCollectiblesAndShop';
import { buildParkZone } from './buildParkZone';
import { buildRainbowCloudCity } from './buildRainbowCity';
import { buildSchoolNPCs } from './buildSchoolNPCs';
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
  | 'desk'
  | 'chalkboard'
  | 'faucet'
  | 'toilet'
  | 'npc'
  | 'seesaw'
  | 'slide'
  | 'shop';

export interface InteractiveObject {
  id: string;
  kind: InteractiveKind;
  label: string;
  actionLabel: string;
  mesh: THREE.Object3D;
  worldPos: THREE.Vector3;
  radius: number;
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
  propGroup?: THREE.Group;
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
  clickableMeshes: THREE.Object3D[];
  coins: RainbowCoin[];
  updateNPCs: (dt: number, elapsed: number) => void;
  updateDynamicProps: (
    dt: number,
    elapsed: number,
    activeSeesawId?: string | null,
    seesawBoostPhase?: number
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

export function buildSchoolWorld(maxAnisotropy = 4): SchoolWorld {
  const group = new THREE.Group();
  const colliders: AABB[] = [];
  const fadeOccluders: FadeOccluder[] = [];
  const elevatedSurfaces: ElevatedSurface[] = [];
  const buildings: BuildingRuntime[] = [];
  const interactives: InteractiveObject[] = [];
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

  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb9efc1, roughness: 0.92, metalness: 0 })
  );
  const courtyardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff3f8, roughness: 0.8, metalness: 0.02 })
  );
  const walkwayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffe0ee, roughness: 0.72, metalness: 0.02 })
  );
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4459, roughness: 0.88, metalness: 0.04 })
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9e0ee, roughness: 0.78, metalness: 0.02 })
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

  // =========================================================================
  // 1. CONTINUOUS GROUND, SURROUNDING MAP STREETS & COURTYARD
  // =========================================================================
  const outerGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(360, 360)),
    grassMat
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Asphalt perimeter roads matching enlarged map (Av. del Sol, Vía Láctea, Diamante)
  const northRoad = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(210, 13)),
    asphaltMat
  );
  northRoad.rotation.x = -Math.PI / 2;
  northRoad.position.set(0, -0.02, -49.5);
  northRoad.receiveShadow = true;
  group.add(northRoad);

  const southRoad = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(210, 13)),
    asphaltMat
  );
  southRoad.rotation.x = -Math.PI / 2;
  southRoad.position.set(0, -0.02, 49.5);
  southRoad.receiveShadow = true;
  group.add(southRoad);

  const westRoad = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(13, 210)),
    asphaltMat
  );
  westRoad.rotation.x = -Math.PI / 2;
  westRoad.position.set(-60.5, -0.02, 0);
  westRoad.receiveShadow = true;
  group.add(westRoad);

  // Sidewalks around school block
  const sidewalk = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(108, 86)),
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
    trackGeo(new THREE.PlaneGeometry(9.6, 74)),
    walkwayMat
  );
  walkwayNS.rotation.x = -Math.PI / 2;
  walkwayNS.position.set(-8.4, 0.008, 0);
  walkwayNS.receiveShadow = true;
  addDarkEdges(walkwayNS);
  group.add(walkwayNS);

  const walkwayEW = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(92, 7.6)),
    walkwayMat
  );
  walkwayEW.rotation.x = -Math.PI / 2;
  walkwayEW.position.set(0, 0.008, 2.1);
  walkwayEW.receiveShadow = true;
  addDarkEdges(walkwayEW);
  group.add(walkwayEW);

  const walkwaySouth = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(52, 6.2)),
    walkwayMat
  );
  walkwaySouth.rotation.x = -Math.PI / 2;
  walkwaySouth.position.set(5.6, 0.008, 19.0);
  walkwaySouth.receiveShadow = true;
  addDarkEdges(walkwaySouth);
  group.add(walkwaySouth);

  const walkwayPark = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(16, 5.2)),
    walkwayMat
  );
  walkwayPark.rotation.x = -Math.PI / 2;
  walkwayPark.position.set(-19.5, 0.008, 21.5);
  walkwayPark.receiveShadow = true;
  addDarkEdges(walkwayPark);
  group.add(walkwayPark);

  // Flat flush ground flower emblem at the central plaza (zero colliders so Nubelle walks freely!)
  const plazaRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.15, 2.4, 28)),
    darkTrimMat
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.set(-9.5, 0.013, 2.1);
  const plazaDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(2.15, 28)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffd7ea, roughness: 0.7 }))
  );
  plazaDisc.rotation.x = -Math.PI / 2;
  plazaDisc.position.set(-9.5, 0.012, 2.1);
  group.add(plazaDisc, plazaRing);

  // Street signposts matching map names
  CAMPUS_STREETS.forEach((st) => {
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 10)),
      deskFrameMat
    );
    pole.position.set(st.x, 1.8, st.z);
    const tex = trackTex(createStreetSignTexture(st.label, maxAnisotropy));
    const board = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.4, 0.85, 0.14)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }))
    );
    board.position.set(st.x, 3.65, st.z);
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
    [72, 60, 0],
    [76, 66, 1],
    [69, 69, 2],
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

  // Gate openings: West gate on Vía Láctea (Z: -4.5..+4.5) & North-West gate on Av. del Sol (X: -37..-27)
  const isGateOpening = (x: number, z: number) => {
    if (Math.abs(x - CAMPUS_BOUNDS.minX) < 0.25 && Math.abs(z) < 4.5) return true;
    if (Math.abs(z - CAMPUS_BOUNDS.minZ) < 0.25 && x > -37.2 && x < -27.2) return true;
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
          isHorizontal ? length : 0.42,
          0.36,
          isHorizontal ? 0.42 : length
        )
      ),
      curbMat
    );
    curb.position.set(midX, 0.18, midZ);
    curb.castShadow = true;
    curb.receiveShadow = true;
    addDarkEdges(curb);
    group.add(curb);

    // Top & bottom cartoon white rails with crisp dark edges
    [0.72, 2.05].forEach((ry) => {
      const rail = new THREE.Mesh(
        trackGeo(
          new THREE.BoxGeometry(
            isHorizontal ? length : 0.14,
            0.14,
            isHorizontal ? 0.14 : length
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
      minX: midX - (isHorizontal ? length / 2 : 0.35),
      maxX: midX + (isHorizontal ? length / 2 : 0.35),
      minZ: midZ - (isHorizontal ? 0.35 : length / 2),
      maxZ: midZ + (isHorizontal ? 0.35 : length / 2),
    });

    // Bars & Posts along the segment
    const step = 0.56;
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

  // North fence (split by NW gate: -37.2..-27.2)
  addFenceSegment(CAMPUS_BOUNDS.minX, CAMPUS_BOUNDS.minZ, -37.2, CAMPUS_BOUNDS.minZ, true);
  addFenceSegment(-27.2, CAMPUS_BOUNDS.minZ, CAMPUS_BOUNDS.maxX, CAMPUS_BOUNDS.minZ, true);
  // South fence (continuous along Diamante)
  addFenceSegment(CAMPUS_BOUNDS.minX, CAMPUS_BOUNDS.maxZ, CAMPUS_BOUNDS.maxX, CAMPUS_BOUNDS.maxZ, true);
  // East fence (continuous along Jardín El Sol)
  addFenceSegment(CAMPUS_BOUNDS.maxX, CAMPUS_BOUNDS.minZ, CAMPUS_BOUNDS.maxX, CAMPUS_BOUNDS.maxZ, false);
  // West fence (split by Vía Láctea main gate: -4.5..+4.5)
  addFenceSegment(CAMPUS_BOUNDS.minX, CAMPUS_BOUNDS.minZ, CAMPUS_BOUNDS.minX, -4.5, false);
  addFenceSegment(CAMPUS_BOUNDS.minX, 4.5, CAMPUS_BOUNDS.minX, CAMPUS_BOUNDS.maxZ, false);

  // Instanced cartoon white vertical bars + pointed finials + dark inverted-hull outlines & collars
  if (barPositions.length > 0) {
    const barGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 2.25, 10));
    const barInst = new THREE.InstancedMesh(barGeo, whiteMat, barPositions.length);
    barInst.castShadow = true;

    const barOutlineInst = new THREE.InstancedMesh(barGeo, darkOutlineHullMat, barPositions.length);

    const tipGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.26, 8));
    const tipInst = new THREE.InstancedMesh(tipGeo, whiteMat, barPositions.length);
    const tipOutlineInst = new THREE.InstancedMesh(tipGeo, darkOutlineHullMat, barPositions.length);

    const collarGeo = trackGeo(new THREE.CylinderGeometry(0.112, 0.112, 0.09, 10));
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
      dummy.position.set(p.x, 1.32, p.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      barInst.setMatrixAt(idx, dummy.matrix);

      dummy.scale.set(1.24, 1.01, 1.24);
      dummy.updateMatrix();
      barOutlineInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, 2.55, p.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tipInst.setMatrixAt(idx, dummy.matrix);

      dummy.scale.set(1.24, 1.08, 1.24);
      dummy.updateMatrix();
      tipOutlineInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, 2.38, p.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      collarInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, 0.4, p.z);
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
    const postGeo = trackGeo(new THREE.BoxGeometry(0.36, 2.75, 0.36));
    const postInst = new THREE.InstancedMesh(postGeo, whiteMat, postPositions.length);
    postInst.castShadow = true;
    const postOutlineInst = new THREE.InstancedMesh(postGeo, darkOutlineHullMat, postPositions.length);

    const postCollarGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.12, 0.44));
    const postCollarInst = new THREE.InstancedMesh(postCollarGeo, darkTrimMat, postPositions.length);

    const capGeo = trackGeo(new THREE.SphereGeometry(0.22, 12, 10));
    const capInst = new THREE.InstancedMesh(capGeo, capMat, postPositions.length);
    const capOutlineInst = new THREE.InstancedMesh(capGeo, darkOutlineHullMat, postPositions.length);

    const dummy = new THREE.Object3D();
    postPositions.forEach((p, idx) => {
      dummy.position.set(p.x, 1.38, p.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postInst.setMatrixAt(idx, dummy.matrix);

      dummy.scale.set(1.13, 1.02, 1.13);
      dummy.updateMatrix();
      postOutlineInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, 2.68, p.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postCollarInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, 2.86, p.z);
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
  const archGeo = trackGeo(new THREE.TorusGeometry(4.6, 0.28, 12, 36, Math.PI));
  const archTexMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffb3d6, roughness: 0.35 })
  );
  const entranceArch = new THREE.Mesh(archGeo, archTexMat);
  entranceArch.position.set(CAMPUS_BOUNDS.minX, 3.0, 0);
  entranceArch.rotation.y = Math.PI / 2;
  const entranceArchOutline = new THREE.Mesh(archGeo, darkOutlineHullMat);
  entranceArchOutline.position.copy(entranceArch.position);
  entranceArchOutline.rotation.copy(entranceArch.rotation);
  entranceArchOutline.scale.setScalar(1.035);
  group.add(entranceArch, entranceArchOutline);

  // =========================================================================
  // 4. BUILD ALL 9 BUILDINGS WITH SEE-THROUGH WINDOWS, DOORS & INTERIORS
  // =========================================================================
  const wallThickness = 0.34;

  const buildDoorWithPivot = (
    id: string,
    label: string,
    wx: number,
    wz: number,
    rotY: number,
    doorWidth = 2.0,
    doorHeight = 3.1
  ) => {
    const pivot = new THREE.Group();
    // Hinge sits at left edge of doorway in local space
    const hingeOffsetX = -doorWidth / 2;
    const dx = Math.cos(rotY) * hingeOffsetX;
    const dz = -Math.sin(rotY) * hingeOffsetX;
    pivot.position.set(wx + dx, 0, wz + dz);
    pivot.rotation.y = rotY;

    const leaf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(doorWidth, doorHeight, 0.14)),
      doorMat
    );
    leaf.position.set(doorWidth / 2, doorHeight / 2, 0);
    leaf.castShadow = true;
    addDarkEdges(leaf);

    // Porthole glass in door + dark rim so you can see where the window sits
    const porthole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 16)),
      glassMat
    );
    porthole.rotation.x = Math.PI / 2;
    porthole.position.set(doorWidth / 2, 2.05, 0);
    const portholeRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.33, 0.032, 8, 18)),
      darkTrimMat
    );
    portholeRim.position.set(doorWidth / 2, 2.05, 0);

    const knobF = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.08, 10, 10)),
      knobMat
    );
    knobF.position.set(doorWidth - 0.24, 1.35, 0.1);
    const knobB = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.08, 10, 10)),
      knobMat
    );
    knobB.position.set(doorWidth - 0.24, 1.35, -0.1);

    pivot.add(leaf, porthole, portholeRim, knobF, knobB);
    group.add(pivot);

    // Closed door collider (toggled off when opened)
    const isHoriz = Math.abs(Math.sin(rotY)) < 0.5;
    const colliderIdx = colliders.length;
    const doorBox: AABB = {
      minX: wx - (isHoriz ? doorWidth / 2 : 0.25),
      maxX: wx + (isHoriz ? doorWidth / 2 : 0.25),
      minZ: wz - (isHoriz ? 0.25 : doorWidth / 2),
      maxZ: wz + (isHoriz ? 0.25 : doorWidth / 2),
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
        radius: 2.7,
        isOpen: false,
        pivot,
        closedAngle: rotY,
        openAngle: rotY + Math.PI * 0.48,
        doorColliderIndex: colliderIdx,
      },
      pivot
    );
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
      trackGeo(new THREE.BoxGeometry(winWidth + 0.2, 0.16, 0.48)),
      whiteMat
    );
    sill.position.y = -winHeight / 2;
    addDarkEdges(sill);
    const lintel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(winWidth + 0.2, 0.16, 0.44)),
      whiteMat
    );
    lintel.position.y = winHeight / 2;
    addDarkEdges(lintel);
    const sideL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, winHeight, 0.4)),
      whiteMat
    );
    sideL.position.x = -winWidth / 2;
    addDarkEdges(sideL);
    const sideR = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, winHeight, 0.4)),
      whiteMat
    );
    sideR.position.x = winWidth / 2;
    addDarkEdges(sideR);
    winGroup.add(sill, lintel, sideL, sideR);

    // Fixed glass half + Interactive sliding/tilting glass sash
    const fixedPane = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(winWidth * 0.5, winHeight - 0.16, 0.06)),
      glassMat
    );
    fixedPane.position.set(-winWidth * 0.24, 0, -0.04);
    winGroup.add(fixedPane);

    const sashPivot = new THREE.Group();
    sashPivot.position.set(winWidth * 0.24, 0, 0.04);
    const slidingPane = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(winWidth * 0.5, winHeight - 0.16, 0.06)),
      glassMat
    );
    const sashBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, winHeight - 0.16, 0.09)),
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
        radius: 2.8,
        isOpen: false,
        pivot: sashPivot,
        closedAngle: 0,
        openAngle: -Math.PI * 0.34,
      },
      sashPivot
    );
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
      const doorW = 3.0;
      const doorH = 3.55;
      const clampedOffset = THREE.MathUtils.clamp(
        doorOffset,
        -len / 2 + doorW / 2 + 1.2,
        len / 2 - doorW / 2 - 1.2
      );
      const leftLen = clampedOffset - doorW / 2 - -len / 2;
      const rightLen = len / 2 - (clampedOffset + doorW / 2);

      // Left wall chunk (with window if wide enough!)
      if (leftLen > 5.0) {
        const winW = Math.min(4.0, leftLen - 1.6);
        const winCenter = -len / 2 + leftLen / 2;
        addWallBox(-len / 2 + (leftLen - winW) / 4, (leftLen - winW) / 2, h, h / 2);
        addWallBox(
          clampedOffset - doorW / 2 - (leftLen - winW) / 4,
          (leftLen - winW) / 2,
          h,
          h / 2
        );
        // Sill & header around window
        addWallBox(winCenter, winW, 1.1, 0.55);
        addWallBox(winCenter, winW, h - 3.5, 3.5 + (h - 3.5) / 2, false);
        buildWindowUnit(
          `${room.id}-win-${side}-L`,
          isNS ? wx + winCenter : wx,
          isNS ? wz : wz + winCenter,
          rotY,
          winW,
          2.4,
          2.3
        );
      } else {
        addWallBox(-len / 2 + leftLen / 2, leftLen, h, h / 2);
      }

      // Right wall chunk (with window if wide enough!)
      if (rightLen > 5.0) {
        const winW = Math.min(4.0, rightLen - 1.6);
        const winCenter = len / 2 - rightLen / 2;
        addWallBox(
          clampedOffset + doorW / 2 + (rightLen - winW) / 4,
          (rightLen - winW) / 2,
          h,
          h / 2
        );
        addWallBox(len / 2 - (rightLen - winW) / 4, (rightLen - winW) / 2, h, h / 2);
        addWallBox(winCenter, winW, 1.1, 0.55);
        addWallBox(winCenter, winW, h - 3.5, 3.5 + (h - 3.5) / 2, false);
        buildWindowUnit(
          `${room.id}-win-${side}-R`,
          isNS ? wx + winCenter : wx,
          isNS ? wz : wz + winCenter,
          rotY,
          winW,
          2.4,
          2.3
        );
      } else {
        addWallBox(len / 2 - rightLen / 2, rightLen, h, h / 2);
      }

      // Lintel above door
      addWallBox(clampedOffset, doorW, h - doorH, doorH + (h - doorH) / 2, false);

      // Dark doorway jamb & header frame so entrances stand out sharply (and fade cleanly too!)
      const jambMeshes: THREE.Mesh[] = [];
      [-doorW / 2 - 0.04, doorW / 2 + 0.04].forEach((jOff) => {
        const jamb = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.1, doorH, wallThickness + 0.08)),
          darkTrimMat
        );
        const jLocal = clampedOffset + jOff;
        jamb.position.set(isNS ? wx + jLocal : wx, doorH / 2, isNS ? wz : wz + jLocal);
        jamb.rotation.y = rotY;
        group.add(jamb);
        jambMeshes.push(jamb);
      });
      const jambTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(doorW + 0.18, 0.12, wallThickness + 0.08)),
        darkTrimMat
      );
      jambTop.position.set(
        isNS ? wx + clampedOffset : wx,
        doorH + 0.04,
        isNS ? wz : wz + clampedOffset
      );
      jambTop.rotation.y = rotY;
      group.add(jambTop);
      jambMeshes.push(jambTop);
      const doorFrameCenterX = isNS ? wx + clampedOffset : wx;
      const doorFrameCenterZ = isNS ? wz : wz + clampedOffset;
      pushFadeOccluder(
        {
          minX: doorFrameCenterX - (isNS ? doorW / 2 + 0.15 : wallThickness / 2 + 0.08),
          maxX: doorFrameCenterX + (isNS ? doorW / 2 + 0.15 : wallThickness / 2 + 0.08),
          minY: 0,
          maxY: doorH + 0.15,
          minZ: doorFrameCenterZ - (isNS ? wallThickness / 2 + 0.08 : doorW / 2 + 0.15),
          maxZ: doorFrameCenterZ + (isNS ? wallThickness / 2 + 0.08 : doorW / 2 + 0.15),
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
    } else if (len >= 9.0) {
      // Wall with 1 or 2 wide see-through windows
      const numWin = len >= 18 ? 2 : 1;
      const winW = 4.2;
      const spacing = len / (numWin + 1);
      let cursor = -len / 2;
      for (let i = 0; i < numWin; i++) {
        const wCenter = -len / 2 + spacing * (i + 1);
        const pillarLen = wCenter - winW / 2 - cursor;
        addWallBox(cursor + pillarLen / 2, pillarLen, h, h / 2);
        addWallBox(wCenter, winW, 1.1, 0.55);
        addWallBox(wCenter, winW, h - 3.3, 3.3 + (h - 3.3) / 2, false);
        buildWindowUnit(
          `${room.id}-win-${side}-${i}`,
          isNS ? wx + wCenter : wx,
          isNS ? wz : wz + wCenter,
          rotY,
          winW,
          2.2,
          2.2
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
    facingYaw: number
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

    // Bench / Chair behind the desk (offset along -local Z)
    const seatDist = 0.74;
    const bx = dx - Math.sin(facingYaw) * seatDist;
    const bz = dz - Math.cos(facingYaw) * seatDist;
    const benchG = new THREE.Group();
    benchG.position.set(bx, 0, bz);
    benchG.rotation.y = facingYaw;

    const seat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.84, 0.08, 0.52)),
      benchSeatMat
    );
    seat.position.y = 0.52;
    seat.castShadow = true;
    addDarkEdges(seat);
    const backRest = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.84, 0.46, 0.08)),
      benchSeatMat
    );
    backRest.position.set(0, 0.8, -0.22);
    backRest.castShadow = true;
    addDarkEdges(backRest);
    benchG.add(seat, backRest);

    const bLegGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8));
    [
      [-0.36, -0.2],
      [0.36, -0.2],
      [-0.36, 0.2],
      [0.36, 0.2],
    ].forEach(([lx, lz]) => {
      const bl = new THREE.Mesh(bLegGeo, deskFrameMat);
      bl.position.set(lx, 0.26, lz);
      benchG.add(bl);
    });
    group.add(benchG);

    registerInteractive(
      {
        id: `${prefix}-bench`,
        kind: 'bench',
        label: 'Banca',
        actionLabel: 'Sentarse',
        mesh: benchG,
        worldPos: new THREE.Vector3(bx, 0.55, bz),
        radius: 1.9,
        seatPos: new THREE.Vector3(bx, 0.56, bz),
        seatYaw: facingYaw,
      },
      benchG
    );
  };

  // Helper: Interactive Chalkboard on classroom head wall
  const buildChalkboard = (
    id: string,
    roomName: string,
    cx: number,
    cz: number,
    rotY: number
  ) => {
    const boardG = new THREE.Group();
    boardG.position.set(cx, 2.35, cz);
    boardG.rotation.y = rotY;

    const frame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.4, 2.1, 0.14)),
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
      trackGeo(new THREE.PlaneGeometry(4.1, 1.82)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }))
    );
    slate.position.z = 0.08;

    const tray = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.2, 0.08, 0.22)),
      woodMat
    );
    tray.position.set(0, -0.98, 0.14);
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
        worldPos: new THREE.Vector3(cx, 2.1, cz),
        radius: 3.2,
        chalkIndex: 0,
        chalkCanvas: canvas,
        chalkTexture: tex,
      },
      boardG
    );
  };

  // Helper: Populate Classroom Interior (spacious 1.4x aisle spacing)
  const populateClassroom = (room: RoomSpec) => {
    const isWide = room.width >= room.depth;
    if (isWide) {
      const boardWallZ =
        room.doorSide === 'south'
          ? room.cz - room.depth / 2 + 0.32
          : room.cz + room.depth / 2 - 0.32;
      const boardYaw = room.doorSide === 'south' ? 0 : Math.PI;
      buildChalkboard(`${room.id}-board`, room.name, room.cx, boardWallZ, boardYaw);

      const tDeskZ =
        room.doorSide === 'south' ? boardWallZ + 2.4 : boardWallZ - 2.4;
      buildDeskAndBench(`${room.id}-teacher`, room.cx + 5.8, tDeskZ, boardYaw);

      const cols = room.width >= 26 ? [-9.0, -3.0, 3.0] : [-5.2, 0.4];
      const rows =
        room.doorSide === 'south'
          ? [room.cz - 0.3, room.cz + 3.1]
          : [room.cz + 0.3, room.cz - 3.1];
      cols.forEach((ox, ci) => {
        rows.forEach((rz, ri) => {
          buildDeskAndBench(
            `${room.id}-s-${ci}-${ri}`,
            room.cx + ox,
            rz,
            room.doorSide === 'south' ? Math.PI : 0
          );
        });
      });
    } else {
      const boardWallZ = room.cz - room.depth / 2 + 0.32;
      buildChalkboard(`${room.id}-board`, room.name, room.cx, boardWallZ, 0);
      buildDeskAndBench(`${room.id}-teacher`, room.cx + 4.0, boardWallZ + 2.5, 0);

      const cols = [-3.6, 3.6];
      const rows = [-6.2, -1.0, 4.2, 9.4];
      cols.forEach((ox, ci) => {
        rows.forEach((oz, ri) => {
          buildDeskAndBench(
            `${room.id}-s-${ci}-${ri}`,
            room.cx + ox,
            room.cz + oz,
            Math.PI
          );
        });
      });
    }
  };

  // Helper: Populate Library Interior
  const populateLibrary = (room: RoomSpec) => {
    const shelfMat = woodMat;
    const bookColors = [0xff94bd, 0xffe07d, 0x9ce8a8, 0x9cd6ff, 0xc9a8ff];
    const shelfX = [-6.5, 6.5];
    shelfX.forEach((ox, si) => {
      const shelfG = new THREE.Group();
      shelfG.position.set(room.cx + ox, 0, room.cz + 3.4);
      const body = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.2, 3.0, 0.78)),
        shelfMat
      );
      body.position.y = 1.5;
      body.castShadow = true;
      addDarkEdges(body);
      shelfG.add(body);

      for (let row = 0; row < 3; row++) {
        for (let b = 0; b < 6; b++) {
          const book = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.36, 0.58, 0.54)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: bookColors[(row + b + si) % bookColors.length],
                roughness: 0.6,
              })
            )
          );
          book.position.set(-1.1 + b * 0.44, 0.75 + row * 0.8, 0.16);
          addDarkEdges(book);
          shelfG.add(book);
        }
      }
      group.add(shelfG);
      colliders.push({
        minX: room.cx + ox - 1.7,
        maxX: room.cx + ox + 1.7,
        minZ: room.cz + 2.9,
        maxZ: room.cz + 3.9,
      });
    });

    buildDeskAndBench(`${room.id}-read-1`, room.cx - 2.8, room.cz - 0.8, 0);
    buildDeskAndBench(`${room.id}-read-2`, room.cx + 2.8, room.cz - 0.8, 0);
    buildChalkboard(
      `${room.id}-board`,
      'Biblioteca Arcoíris',
      room.cx,
      room.cz + room.depth / 2 - 0.32,
      Math.PI
    );
  };

  // Helper: Populate Bathroom Interior
  const populateRestroom = (room: RoomSpec) => {
    [-2.2, 2.2].forEach((oz, idx) => {
      const sx = room.cx - room.width / 2 + 1.25;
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
        trackGeo(new THREE.BoxGeometry(0.06, 1.15, 0.9)),
        mirrorMat
      );
      mirror.position.set(-0.62, 1.75, 0);
      addDarkEdges(mirror);
      const mirrorBacking = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.05, 1.25, 1.0)),
        darkTrimMat
      );
      mirrorBacking.position.set(-0.64, 1.75, 0);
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
          radius: 2.2,
          isOpen: false,
          leverMesh: handle,
          waterMesh: waterStream,
          waterSplash: splashG,
        },
        sinkG
      );
    });

    // 3 Spacious Bathroom Stalls with Doors & Interactive Toilets along East/South wall
    [-1.4, 2.2, 5.8].forEach((ox, idx) => {
      const tx = room.cx + ox;
      const tz = room.cz + room.depth / 2 - 1.55;

      // Left stall divider wall
      const divLeft = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 2.5, 2.6)),
        stallMat
      );
      divLeft.position.set(tx - 1.75, 1.25, tz);
      addDarkEdges(divLeft);
      group.add(divLeft);
      colliders.push({
        minX: tx - 1.85,
        maxX: tx - 1.65,
        minZ: tz - 1.3,
        maxZ: tz + 1.3,
      });

      if (idx === 2) {
        const divRight = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.14, 2.5, 2.6)),
          stallMat
        );
        divRight.position.set(tx + 1.75, 1.25, tz);
        addDarkEdges(divRight);
        group.add(divRight);
        colliders.push({
          minX: tx + 1.65,
          maxX: tx + 1.85,
          minZ: tz - 1.3,
          maxZ: tz + 1.3,
        });
      }

      // Stall Door (hinged)
      buildDoorWithPivot(
        `${room.id}-stall-door-${idx}`,
        `Puerta Cubículo ${idx + 1}`,
        tx,
        tz - 1.3,
        0,
        2.6,
        2.35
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
    const wallMat = trackMat(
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
      trackGeo(new THREE.BoxGeometry(room.width + 0.98, 0.1, room.depth + 0.98)),
      darkTrimMat
    );
    roofEaveTrim.position.set(room.cx, room.height + 0.02, room.cz);
    const roofSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(room.width + 0.9, 0.38, room.depth + 0.9)),
      roofMat
    );
    roofSlab.position.set(room.cx, room.height + 0.18, room.cz);
    roofSlab.castShadow = true;
    addDarkEdges(roofSlab);
    const roofTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(room.width - 0.6, 0.34, room.depth - 0.6)),
      whiteMat
    );
    roofTop.position.set(room.cx, room.height + 0.52, room.cz);
    addDarkEdges(roofTop);
    roofGroup.add(roofEaveTrim, roofSlab, roofTop);
    group.add(roofGroup);

    // Building Facade Signboard
    if (room.signText) {
      const isMain = room.kind === 'main_hall' || room.kind === 'library';
      const signTex = trackTex(
        createSignTexture(room.signText, '#fff9fc', isMain, maxAnisotropy)
      );
      const signW = Math.min(room.width * 0.72, 6.2);
      const signMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(signW, 1.05, 0.14)),
        trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }))
      );
      const isNS = room.doorSide === 'north' || room.doorSide === 'south';
      const signX =
        room.doorSide === 'east'
          ? room.cx + room.width / 2 + 0.22
          : room.doorSide === 'west'
            ? room.cx - room.width / 2 - 0.22
            : room.cx;
      const signZ =
        room.doorSide === 'south'
          ? room.cz + room.depth / 2 + 0.22
          : room.doorSide === 'north'
            ? room.cz - room.depth / 2 - 0.22
            : room.cz;
      signMesh.position.set(signX, room.height - 0.72, signZ);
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
          minX: signX - (isNS ? signW / 2 : 0.25),
          maxX: signX + (isNS ? signW / 2 : 0.25),
          minY: room.height - 1.3,
          maxY: room.height - 0.15,
          minZ: signZ - (isNS ? 0.25 : signW / 2),
          maxZ: signZ + (isNS ? 0.25 : signW / 2),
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
      buildDeskAndBench(`${room.id}-booth`, room.cx, room.cz - 0.5, 0);
    }

    buildings.push({
      spec: room,
      roofGroup,
      interiorBounds: {
        minX: room.cx - room.width / 2 + 0.2,
        maxX: room.cx + room.width / 2 - 0.2,
        minZ: room.cz - room.depth / 2 + 0.2,
        maxZ: room.cz + room.depth / 2 - 0.2,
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
    registerInteractive,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    darkTrimMat,
    woodMat,
    maxAnisotropy,
  });

  return {
    group,
    colliders,
    fadeOccluders,
    elevatedSurfaces,
    buildings,
    interactives,
    clickableMeshes,
    coins: collectiblesAndShop.coins,
    updateNPCs: npcSystem.update,
    updateDynamicProps: (
      dt: number,
      elapsed: number,
      activeSeesawId?: string | null,
      seesawBoostPhase = 0
    ) => {
      parkSystem.update(dt, elapsed, activeSeesawId, seesawBoostPhase);
      collectiblesAndShop.update(dt, elapsed);
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
