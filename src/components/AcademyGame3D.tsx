import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Check,
  Hammer,
  Map as MapIcon,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  buildNubelleModel,
  NubelleAccessoryId,
  NubelleRig,
} from '../three/buildNubelleModel';
import { SHOP_POSITION } from '../three/buildCollectiblesAndShop';
import {
  BreakableMaterialKind,
  BreakableObject,
  buildSchoolWorld,
  drawChalkboardSlide,
  FadeOccluder,
  InteractiveObject,
  SchoolWorld,
} from '../three/buildSchoolWorld';
import { PARK_ZONE, SCHOOL_BUILDINGS } from '../three/schoolMapData';
import { retroAudio, triggerAndroidHaptic } from '../utils/retroAudio';

type ShopItemId = NubelleAccessoryId | 'speedBoost';

interface ShopCatalogItem {
  id: ShopItemId;
  name: string;
  desc: string;
  price: number;
  emoji: string;
}

const SHOP_CATALOG: ShopCatalogItem[] = [
  {
    id: 'heartGlasses',
    name: 'Lentes Corazón',
    desc: 'Gafas pastel con cristales de corazón rosa.',
    price: 3,
    emoji: '🩷',
  },
  {
    id: 'speedBoost',
    name: 'Poción Brisa Veloz',
    desc: 'Corre más rápido por toda la escuela y ciudad.',
    price: 4,
    emoji: '⚡',
  },
  {
    id: 'starWand',
    name: 'Varita Estrella',
    desc: 'Varita mágica flotante en la mano de Nubelle.',
    price: 5,
    emoji: '🪄',
  },
  {
    id: 'cloudBackpack',
    name: 'Mochila Nube',
    desc: 'Mochila esponjosa con arcoíris en la espalda.',
    price: 6,
    emoji: '☁️',
  },
  {
    id: 'starCrown',
    name: 'Corona Estrella',
    desc: 'Tiara dorada brillante con gema arcoíris.',
    price: 7,
    emoji: '👑',
  },
  {
    id: 'rainbowWings',
    name: 'Alas Arcoíris',
    desc: 'Hermosas alas de colores pastel en la espalda.',
    price: 9,
    emoji: '🌈',
  },
];

interface EconomyState {
  coins: number;
  collectedIds: string[];
  owned: ShopItemId[];
  equipped: Partial<Record<ShopItemId, boolean>>;
}

const ECONOMY_STORAGE_KEY = 'pixel-heart-economy-v1';

function loadEconomyState(): EconomyState {
  if (typeof window === 'undefined') {
    return { coins: 0, collectedIds: [], owned: [], equipped: {} };
  }
  try {
    const raw = window.localStorage.getItem(ECONOMY_STORAGE_KEY);
    if (!raw) return { coins: 0, collectedIds: [], owned: [], equipped: {} };
    const parsed = JSON.parse(raw) as Partial<EconomyState>;
    return {
      coins: typeof parsed.coins === 'number' ? Math.max(0, parsed.coins) : 0,
      collectedIds: Array.isArray(parsed.collectedIds) ? parsed.collectedIds : [],
      owned: Array.isArray(parsed.owned) ? (parsed.owned as ShopItemId[]) : [],
      equipped: parsed.equipped && typeof parsed.equipped === 'object' ? parsed.equipped : {},
    };
  } catch {
    return { coins: 0, collectedIds: [], owned: [], equipped: {} };
  }
}

function saveEconomyState(state: EconomyState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ECONOMY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

interface AcademyGame3DProps {
  onBackHome: () => void;
  onOpenModelViewer: () => void;
  sfxEnabled: boolean;
  hapticsEnabled: boolean;
  volume: number;
}

const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _tmpVec = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export const AcademyGame3D: React.FC<AcademyGame3DProps> = ({
  onBackHome,
  onOpenModelViewer,
  sfxEnabled,
  hapticsEnabled,
  volume,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [zoneName, setZoneName] = useState('Patio Central');
  const [nearbyInteractive, setNearbyInteractive] = useState<{
    id: string;
    actionLabel: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [playerMapPos, setPlayerMapPos] = useState({ x: -19.0, z: 4.2 });
  const [isSitting, setIsSitting] = useState(false);
  const [ridingSeesaw, setRidingSeesaw] = useState(false);
  const [brokenCount, setBrokenCount] = useState(0);
  const [economy, setEconomy] = useState<EconomyState>(() => loadEconomyState());
  const [totalMapCoins, setTotalMapCoins] = useState(34);

  // Mutable refs accessed cleanly inside Three.js animation loop
  const keysRef = useRef<Record<string, boolean>>({});
  const joyVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const jumpQueuedRef = useRef(false);
  const punchQueuedRef = useRef(false);
  const repairAllRef = useRef(false);
  const interactRequestedRef = useRef<string | null>(null);
  const teleportQueueRef = useRef<{ x: number; z: number } | null>(null);
  const respawnCoinsRef = useRef(false);
  const nubelleRigRef = useRef<NubelleRig | null>(null);
  const economyRef = useRef<EconomyState>(economy);
  economyRef.current = economy;
  const settingsRef = useRef({ sfxEnabled, hapticsEnabled, volume });
  settingsRef.current = { sfxEnabled, hapticsEnabled, volume };

  // Touch joystick visual state
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0, active: false });
  const joyOriginRef = useRef<{ x: number; y: number; pointerId: number } | null>(
    null
  );

  // Sync equipped 3D accessories on Nubelle whenever economy state changes
  useEffect(() => {
    saveEconomyState(economy);
    if (nubelleRigRef.current) {
      nubelleRigRef.current.setAccessories({
        starWand: Boolean(economy.equipped.starWand),
        heartGlasses: Boolean(economy.equipped.heartGlasses),
        cloudBackpack: Boolean(economy.equipped.cloudBackpack),
        rainbowWings: Boolean(economy.equipped.rainbowWings),
        starCrown: Boolean(economy.equipped.starCrown),
      });
    }
  }, [economy]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2100);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdff2ff);
    scene.fog = new THREE.FogExp2(0xdff2ff, 0.0022);

    const w = mountEl.clientWidth || 390;
    const h = mountEl.clientHeight || 740;

    const camera = new THREE.PerspectiveCamera(48, w / h, 0.15, 420);
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mountEl.appendChild(renderer.domElement);

    // Studio Environment Reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Warm Sun + Cool Sky Hemisphere + Soft Pastel Fill
    const hemi = new THREE.HemisphereLight(0xeef8ff, 0xffdced, 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff6e3, 1.35);
    sun.position.set(42, 76, 36);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    const d = 120;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 260;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const world: SchoolWorld = buildSchoolWorld(maxAniso);
    scene.add(world.group);

    // Pre-allocated pooled shatter shard particles (zero per-frame allocations)
    const shardGeo = new THREE.BoxGeometry(0.24, 0.16, 0.09);
    const shardMats: Record<BreakableMaterialKind, THREE.MeshStandardMaterial> = {
      door: new THREE.MeshStandardMaterial({ color: 0xffb8d9, roughness: 0.48 }),
      window: new THREE.MeshStandardMaterial({
        color: 0xc2f0ff,
        transparent: true,
        opacity: 0.78,
        roughness: 0.12,
      }),
      wood: new THREE.MeshStandardMaterial({ color: 0xd9a26c, roughness: 0.6 }),
      plant: new THREE.MeshStandardMaterial({ color: 0x77d67b, roughness: 0.65 }),
    };
    interface ShardParticle {
      mesh: THREE.Mesh;
      active: boolean;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
      life: number;
    }
    const shardPool: ShardParticle[] = [];
    for (let i = 0; i < 42; i++) {
      const m = new THREE.Mesh(shardGeo, shardMats.wood);
      m.visible = false;
      scene.add(m);
      shardPool.push({
        mesh: m,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        life: 0,
      });
    }
    const spawnShards = (
      x: number,
      y: number,
      z: number,
      kind: BreakableMaterialKind,
      count: number
    ) => {
      let spawned = 0;
      for (let i = 0; i < shardPool.length && spawned < count; i++) {
        const p = shardPool[i];
        if (p.active) continue;
        p.active = true;
        p.life = 0.75 + Math.random() * 0.35;
        p.mesh.material = shardMats[kind];
        p.mesh.position.set(
          x + (Math.random() - 0.5) * 0.9,
          y + (Math.random() - 0.5) * 0.7,
          z + (Math.random() - 0.5) * 0.9
        );
        p.mesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
        p.mesh.scale.setScalar(0.8 + Math.random() * 0.7);
        p.mesh.visible = true;
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.4 + Math.random() * 4.2;
        p.vx = Math.cos(ang) * spd;
        p.vz = Math.sin(ang) * spd;
        p.vy = 2.8 + Math.random() * 4.4;
        p.rx = (Math.random() - 0.5) * 14;
        p.ry = (Math.random() - 0.5) * 14;
        spawned++;
      }
    };

    // Spawn playable Nubelle in the 2x enlarged central plaza
    const nubelle: NubelleRig = buildNubelleModel(maxAniso);
    nubelle.root.scale.setScalar(0.84);
    nubelle.root.position.set(-19.0, 0, 4.2);
    nubelle.root.rotation.y = Math.PI / 2;
    nubelle.setAccessories({
      starWand: Boolean(economyRef.current.equipped.starWand),
      heartGlasses: Boolean(economyRef.current.equipped.heartGlasses),
      cloudBackpack: Boolean(economyRef.current.equipped.cloudBackpack),
      rainbowWings: Boolean(economyRef.current.equipped.rainbowWings),
      starCrown: Boolean(economyRef.current.equipped.starCrown),
    });
    nubelleRigRef.current = nubelle;
    scene.add(nubelle.root);

    // Sync already-collected coins from localStorage
    setTotalMapCoins(world.coins.length);
    const collectedSet = new Set(economyRef.current.collectedIds);
    for (let i = 0; i < world.coins.length; i++) {
      const c = world.coins[i];
      if (collectedSet.has(c.id)) {
        c.collected = true;
        c.mesh.visible = false;
      }
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Player physics & camera state
    const player = {
      x: -19.0,
      y: 0,
      z: 4.2,
      vy: 0,
      yaw: Math.PI / 2,
      grounded: true,
      punchTimer: 0,
      sittingOn: null as InteractiveObject | null,
      seesawBoostPhase: 0,
      slideAnim: null as {
        stage: 'climb' | 'launch' | 'slide' | 'land';
        climb: THREE.Vector3;
        top: THREE.Vector3;
        start: THREE.Vector3;
        end: THREE.Vector3;
        land: THREE.Vector3;
        progress: number;
      } | null,
    };

    const camState = {
      yaw: -Math.PI * 0.52,
      pitch: 0.38,
      distance: 7.8,
      dragging: false,
      lastX: 0,
      lastY: 0,
      downX: 0,
      downY: 0,
      pointerId: -1,
    };

    const openDoorsSet = new Set<number>();
    const brokenCollidersSet = new Set<number>();

    const triggerInteraction = (item: InteractiveObject) => {
      const { sfxEnabled: sfx, hapticsEnabled: hap, volume: vol } =
        settingsRef.current;

      if (item.kind === 'door') {
        item.isOpen = !item.isOpen;
        if (item.doorColliderIndex !== undefined) {
          if (item.isOpen) openDoorsSet.add(item.doorColliderIndex);
          else openDoorsSet.delete(item.doorColliderIndex);
        }
        retroAudio.playDoor(Boolean(item.isOpen), sfx, vol);
        triggerAndroidHaptic(hap, 14);
        item.actionLabel = item.isOpen ? 'Cerrar Puerta' : 'Abrir Puerta';
        showToast(item.isOpen ? `${item.label} abierta` : `${item.label} cerrada`);
      } else if (item.kind === 'window') {
        item.isOpen = !item.isOpen;
        retroAudio.playWindow(sfx, vol);
        triggerAndroidHaptic(hap, 12);
        item.actionLabel = item.isOpen ? 'Cerrar Ventana' : 'Abrir Ventana';
        showToast(item.isOpen ? 'Ventana abierta' : 'Ventana cerrada');
      } else if (item.kind === 'bench') {
        if (item.occupiedBy) {
          retroAudio.playClick(sfx, vol);
          triggerAndroidHaptic(hap, 10);
          showToast(`${item.occupiedBy} está estudiando en esta banca`);
        } else if (player.sittingOn?.id === item.id) {
          player.sittingOn = null;
          player.y = 0;
          setIsSitting(false);
          retroAudio.playBack(sfx, vol);
        } else if (item.seatPos) {
          player.sittingOn = item;
          player.x = item.seatPos.x;
          player.z = item.seatPos.z;
          player.y = 0.22;
          player.yaw = item.seatYaw ?? 0;
          setIsSitting(true);
          retroAudio.playSit(sfx, vol);
          triggerAndroidHaptic(hap, 14);
          showToast(`Sentada en ${item.label.toLowerCase()} (muévete para levantarte)`);
        }
      } else if (item.kind === 'desk') {
        retroAudio.playClick(sfx, vol);
        triggerAndroidHaptic(hap, 12);
        if (item.propGroup) {
          item.propGroup.position.y = 1.08;
          window.setTimeout(() => {
            if (item.propGroup) item.propGroup.position.y = 0.88;
          }, 220);
        }
        showToast('Cuaderno arcoíris y lápices listos en la mesa');
      } else if (item.kind === 'chalkboard') {
        retroAudio.playChalk(sfx, vol);
        triggerAndroidHaptic(hap, 14);
        item.chalkIndex = ((item.chalkIndex ?? 0) + 1) % 4;
        if (item.chalkCanvas && item.chalkTexture) {
          drawChalkboardSlide(item.chalkCanvas, item.chalkIndex, 'Academia Arcoíris');
          item.chalkTexture.needsUpdate = true;
        }
        showToast('Pizarra actualizada con gis pastel');
      } else if (item.kind === 'faucet') {
        item.isOpen = !item.isOpen;
        retroAudio.playFaucet(Boolean(item.isOpen), sfx, vol);
        triggerAndroidHaptic(hap, 16);
        if (item.waterMesh) item.waterMesh.visible = Boolean(item.isOpen);
        if (item.waterSplash) item.waterSplash.visible = Boolean(item.isOpen);
        if (item.leverMesh) {
          item.leverMesh.rotation.x = item.isOpen ? 0.7 : 0;
        }
        item.actionLabel = item.isOpen ? 'Cerrar Grifo' : 'Abrir Grifo';
        showToast(item.isOpen ? 'Agua corriendo del grifo' : 'Grifo cerrado');
      } else if (item.kind === 'toilet') {
        item.flushTimer = 1.15;
        retroAudio.playToiletFlush(sfx, vol);
        triggerAndroidHaptic(hap, 22);
        showToast('¡Descargando escusado!');
      } else if (item.kind === 'npc' && item.npcLines && item.npcLines.length > 0) {
        retroAudio.playClick(sfx, vol);
        triggerAndroidHaptic(hap, 12);
        const lineIdx = item.npcLineIndex ?? 0;
        showToast(item.npcLines[lineIdx % item.npcLines.length]);
        item.npcLineIndex = (lineIdx + 1) % item.npcLines.length;
      } else if (item.kind === 'seesaw') {
        if (player.sittingOn?.id === item.id) {
          player.sittingOn = null;
          player.y = 0;
          nubelle.bodyGroup.rotation.z = 0;
          setIsSitting(false);
          setRidingSeesaw(false);
          retroAudio.playBack(sfx, vol);
        } else if (item.seatPos) {
          player.sittingOn = item;
          player.x = item.seatPos.x;
          player.z = item.seatPos.z;
          player.y = item.seatPos.y;
          player.yaw = item.seatYaw ?? 0;
          setIsSitting(true);
          setRidingSeesaw(true);
          retroAudio.playSit(sfx, vol);
          triggerAndroidHaptic(hap, 14);
          showToast('¡En el subibaja! Pulsa Impulso para mecerte más');
        }
      } else if (item.kind === 'slide' && item.slideStartPos && item.slideEndPos) {
        player.sittingOn = null;
        setIsSitting(false);
        setRidingSeesaw(false);
        const climb = item.slideClimbPos ?? item.slideStartPos;
        const top = item.slideTopPos ?? item.slideStartPos;
        const land = item.slideLandPos ?? item.slideEndPos;
        player.slideAnim = {
          stage: 'climb',
          climb,
          top,
          start: item.slideStartPos,
          end: item.slideEndPos,
          land,
          progress: 0,
        };
        player.x = climb.x;
        player.y = climb.y;
        player.z = climb.z;
        player.yaw = Math.PI / 2;
        retroAudio.playSit(sfx, vol);
        triggerAndroidHaptic(hap, 16);
        showToast('¡Subiendo a la resbaladilla arcoíris!');
      } else if (item.kind === 'shop') {
        retroAudio.playClick(sfx, vol);
        triggerAndroidHaptic(hap, 12);
        setShopOpen(true);
      }
    };

    // Pointer Orbit + Tap-to-Interact Raycasting
    const canvas = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (camState.pointerId !== -1) return;
      camState.pointerId = e.pointerId;
      camState.dragging = true;
      camState.lastX = e.clientX;
      camState.lastY = e.clientY;
      camState.downX = e.clientX;
      camState.downY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!camState.dragging || e.pointerId !== camState.pointerId) return;
      const dx = e.clientX - camState.lastX;
      const dy = e.clientY - camState.lastY;
      camState.lastX = e.clientX;
      camState.lastY = e.clientY;
      camState.yaw -= dx * 0.0075;
      camState.pitch = THREE.MathUtils.clamp(camState.pitch + dy * 0.006, 0.14, 1.15);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== camState.pointerId) return;
      const moveDist = Math.hypot(
        e.clientX - camState.downX,
        e.clientY - camState.downY
      );
      camState.dragging = false;
      camState.pointerId = -1;

      // Tap / click (< 8px drag) -> raycast interactive object
      if (moveDist < 8) {
        const rect = canvas.getBoundingClientRect();
        _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_pointerNdc, camera);
        const hits = _raycaster.intersectObjects(world.clickableMeshes, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.interactiveId as string | undefined;
          const item = world.interactives.find((i) => i.id === hitId);
          if (item && !item.broken) {
            const dist = Math.hypot(
              item.worldPos.x - player.x,
              item.worldPos.z - player.z
            );
            if (dist <= item.radius + 1.8) {
              triggerInteraction(item);
            } else {
              showToast(`Acércate a "${item.label}" para interactuar`);
            }
          }
        }
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camState.distance = THREE.MathUtils.clamp(
        camState.distance + e.deltaY * 0.006,
        3.5,
        18.0
      );
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (e.code === 'Space') {
        jumpQueuedRef.current = true;
      }
      if (e.code === 'KeyE') {
        interactRequestedRef.current = 'NEAREST';
      }
      if (e.code === 'KeyF') {
        punchQueuedRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      if (!mountEl) return;
      const nw = mountEl.clientWidth || 390;
      const nh = mountEl.clientHeight || 740;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    // Collision check helper (circle vs AABB) + Walkable bridge elevation lookup
    const collidesAt = (nx: number, nz: number): boolean => {
      const r = 0.42;
      if (nx < -185 || nx > 185 || nz < -165 || nz > 165) return true;
      for (let i = 0; i < world.colliders.length; i++) {
        if (openDoorsSet.has(i) || brokenCollidersSet.has(i)) continue;
        const c = world.colliders[i];
        if (
          nx + r > c.minX &&
          nx - r < c.maxX &&
          nz + r > c.minZ &&
          nz - r < c.maxZ
        ) {
          return true;
        }
      }
      return false;
    };

    const groundHeightAt = (gx: number, gz: number): number => {
      let maxH = 0;
      for (let i = 0; i < world.elevatedSurfaces.length; i++) {
        const s = world.elevatedSurfaces[i];
        if (gx >= s.minX && gx <= s.maxX && gz >= s.minZ && gz <= s.maxZ) {
          const h = s.getHeight(gx, gz);
          if (h > maxH) maxH = h;
        }
      }
      return maxH;
    };

    // Main Game Loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let uiSyncAccum = 0;
    let lastZone = 'Patio Central';
    let lastNearId = '';
    const activeFaded = new Set<FadeOccluder>();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      // Handle Coin Respawn request
      if (respawnCoinsRef.current) {
        respawnCoinsRef.current = false;
        for (let i = 0; i < world.coins.length; i++) {
          world.coins[i].collected = false;
          world.coins[i].mesh.visible = true;
        }
      }

      // Handle Repair All Breakables request
      if (repairAllRef.current) {
        repairAllRef.current = false;
        brokenCollidersSet.clear();
        openDoorsSet.clear();
        world.repairAllBreakables();
        setBrokenCount(0);
      }

      // Handle Teleport from Mini-Map
      if (teleportQueueRef.current) {
        player.sittingOn = null;
        player.slideAnim = null;
        nubelle.bodyGroup.rotation.set(0, 0, 0);
        setIsSitting(false);
        setRidingSeesaw(false);
        player.x = teleportQueueRef.current.x;
        player.z = teleportQueueRef.current.z;
        player.y = 0;
        player.vy = 0;
        teleportQueueRef.current = null;
      }

      // 1. Movement Input (Keyboard + Mobile Virtual Joystick)
      let moveX = 0;
      let moveZ = 0;
      const k = keysRef.current;
      if (k['KeyW'] || k['ArrowUp']) moveZ -= 1;
      if (k['KeyS'] || k['ArrowDown']) moveZ += 1;
      if (k['KeyA'] || k['ArrowLeft']) moveX -= 1;
      if (k['KeyD'] || k['ArrowRight']) moveX += 1;

      moveX += joyVecRef.current.x;
      moveZ += joyVecRef.current.y;

      const mag = Math.hypot(moveX, moveZ);
      let isMoving = false;
      if (!player.slideAnim && mag > 0.12) {
        isMoving = true;
        if (player.sittingOn) {
          player.sittingOn = null;
          player.y = 0;
          nubelle.bodyGroup.rotation.z = 0;
          setIsSitting(false);
          setRidingSeesaw(false);
        }
        const normX = moveX / Math.max(1, mag);
        const normZ = moveZ / Math.max(1, mag);

        // Rotate input relative to camera yaw
        const forwardX = -Math.sin(camState.yaw);
        const forwardZ = -Math.cos(camState.yaw);
        const rightX = Math.cos(camState.yaw);
        const rightZ = -Math.sin(camState.yaw);

        const worldMoveX = rightX * normX - forwardX * normZ;
        const worldMoveZ = rightZ * normX - forwardZ * normZ;

        const baseSpeed = economyRef.current.equipped.speedBoost ? 14.5 : 10.5;
        const speed = baseSpeed * Math.min(1, mag);
        const stepX = worldMoveX * speed * delta;
        const stepZ = worldMoveZ * speed * delta;

        if (!collidesAt(player.x + stepX, player.z)) {
          player.x += stepX;
        }
        if (!collidesAt(player.x, player.z + stepZ)) {
          player.z += stepZ;
        }

        const targetYaw = Math.atan2(worldMoveX, worldMoveZ);
        let diff = targetYaw - player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.yaw += diff * Math.min(1, delta * 12);
      }

      // 1a. Punch & Break Action (Golpear y Romper)
      if (punchQueuedRef.current) {
        punchQueuedRef.current = false;
        if (!player.slideAnim && player.punchTimer <= 0.05) {
          player.punchTimer = 0.28;
          const { sfxEnabled: sfx, hapticsEnabled: hap, volume: vol } =
            settingsRef.current;
          retroAudio.playPunch(sfx, vol);
          triggerAndroidHaptic(hap, 14);

          const fwdX = Math.sin(player.yaw);
          const fwdZ = Math.cos(player.yaw);
          let bestBreakable: BreakableObject | null = null;
          let bestScore = Infinity;

          for (let i = 0; i < world.breakables.length; i++) {
            const b = world.breakables[i];
            if (b.broken) continue;
            const dx = b.worldPos.x - player.x;
            const dz = b.worldPos.z - player.z;
            const dist = Math.hypot(dx, dz);
            if (dist > b.radius) continue;
            if (Math.abs(b.worldPos.y - (player.y + 1.1)) > 3.2) continue;
            const dot = dist > 0.05 ? (dx * fwdX + dz * fwdZ) / dist : 1;
            const score = dist - dot * 0.9;
            if (score < bestScore) {
              bestScore = score;
              bestBreakable = b;
            }
          }

          if (bestBreakable) {
            bestBreakable.hp -= 1;
            bestBreakable.shakeTimer = 0.28;
            const destroyed = bestBreakable.hp <= 0;
            spawnShards(
              bestBreakable.worldPos.x,
              Math.max(0.9, bestBreakable.worldPos.y),
              bestBreakable.worldPos.z,
              bestBreakable.kind,
              destroyed ? 14 : 6
            );

            if (destroyed) {
              bestBreakable.broken = true;
              for (let m = 0; m < bestBreakable.meshes.length; m++) {
                bestBreakable.meshes[m].visible = false;
              }
              if (bestBreakable.colliderIndices) {
                for (let c = 0; c < bestBreakable.colliderIndices.length; c++) {
                  brokenCollidersSet.add(bestBreakable.colliderIndices[c]);
                }
              }
              if (bestBreakable.linkedInteractiveId) {
                const linked = world.interactives.find(
                  (it) => it.id === bestBreakable!.linkedInteractiveId
                );
                if (linked) {
                  linked.broken = true;
                }
              }
              if (bestBreakable.kind === 'window') {
                retroAudio.playGlassBreak(sfx, vol);
              } else {
                retroAudio.playWoodBreak(sfx, vol);
              }
              triggerAndroidHaptic(hap, 28);
              setBrokenCount((prev) => prev + 1);

              const msg =
                bestBreakable.kind === 'window'
                  ? '¡Ventana rota!'
                  : bestBreakable.kind === 'door'
                    ? '¡Puerta rota!'
                    : bestBreakable.kind === 'plant'
                      ? '¡Maceta rota!'
                      : '¡Mesa rota!';
              showToast(msg);
            } else {
              if (bestBreakable.kind === 'window') {
                retroAudio.playGlassBreak(sfx, vol);
              } else {
                retroAudio.playHitWood(sfx, vol);
              }
              triggerAndroidHaptic(hap, 18);
              showToast(`¡Golpe a ${bestBreakable.label}! (1 más para romper)`);
            }
          }
        }
      }
      if (player.punchTimer > 0) {
        player.punchTimer = Math.max(0, player.punchTimer - delta);
      }

      // 1b. Multi-Stage Castle Slide Animation (Climb Stairs -> Sit at Top -> Slide Down -> Land Hop)
      let isSlidingPose = false;
      let isClimbingPose = false;
      if (player.slideAnim) {
        const sa = player.slideAnim;
        if (sa.stage === 'climb') {
          isClimbingPose = true;
          sa.progress = Math.min(1, sa.progress + delta * 1.5);
          player.x = THREE.MathUtils.lerp(sa.climb.x, sa.top.x, sa.progress);
          player.z = THREE.MathUtils.lerp(sa.climb.z, sa.top.z, sa.progress);
          player.y = THREE.MathUtils.lerp(sa.climb.y, sa.top.y, sa.progress);
          player.yaw = Math.PI / 2;
          if (sa.progress >= 1) {
            sa.stage = 'launch';
            sa.progress = 0;
          }
        } else if (sa.stage === 'launch') {
          isSlidingPose = true;
          sa.progress = Math.min(1, sa.progress + delta * 2.6);
          player.x = THREE.MathUtils.lerp(sa.top.x, sa.start.x, sa.progress);
          player.z = THREE.MathUtils.lerp(sa.top.z, sa.start.z, sa.progress);
          player.y =
            THREE.MathUtils.lerp(sa.top.y, sa.start.y, sa.progress) +
            Math.sin(sa.progress * Math.PI) * 0.25;
          player.yaw = THREE.MathUtils.lerp(Math.PI / 2, 0, sa.progress);
          if (sa.progress >= 1) {
            sa.stage = 'slide';
            sa.progress = 0;
            retroAudio.playSlide(settingsRef.current.sfxEnabled, settingsRef.current.volume);
            showToast('¡Wii! Resbalando por el arcoíris');
          }
        } else if (sa.stage === 'slide') {
          isSlidingPose = true;
          sa.progress = Math.min(1, sa.progress + delta * 1.18);
          const accel = Math.pow(sa.progress, 1.25);
          player.x = THREE.MathUtils.lerp(sa.start.x, sa.end.x, accel);
          player.z = THREE.MathUtils.lerp(sa.start.z, sa.end.z, accel);
          player.y = THREE.MathUtils.lerp(sa.start.y, sa.end.y, accel);
          player.yaw = 0;
          if (sa.progress >= 1) {
            sa.stage = 'land';
            sa.progress = 0;
            retroAudio.playJump(settingsRef.current.sfxEnabled, settingsRef.current.volume);
          }
        } else if (sa.stage === 'land') {
          isSlidingPose = true;
          sa.progress = Math.min(1, sa.progress + delta * 3.0);
          player.x = THREE.MathUtils.lerp(sa.end.x, sa.land.x, sa.progress);
          player.z = THREE.MathUtils.lerp(sa.end.z, sa.land.z, sa.progress);
          player.y =
            THREE.MathUtils.lerp(sa.end.y, sa.land.y, sa.progress) +
            Math.sin(sa.progress * Math.PI) * 0.36;
          player.yaw = 0;
          if (sa.progress >= 1) {
            player.slideAnim = null;
            player.y = 0;
            player.grounded = true;
            nubelle.bodyGroup.rotation.x = 0;
            nubelle.leftArmGroup.rotation.z = -0.25;
            nubelle.rightArmGroup.rotation.z = 0.28;
          }
        }
      } else {
        // 2. Jump Physics + Walkable Rainbow Bridge Elevation + Seesaw Boost
        const floorY = groundHeightAt(player.x, player.z);
        if (jumpQueuedRef.current) {
          if (player.sittingOn?.kind === 'seesaw') {
            player.seesawBoostPhase += 1.4;
            retroAudio.playJump(settingsRef.current.sfxEnabled, settingsRef.current.volume);
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 14);
          } else if (player.grounded && !player.sittingOn) {
            player.vy = 7.4;
            player.grounded = false;
            retroAudio.playJump(settingsRef.current.sfxEnabled, settingsRef.current.volume);
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 14);
          }
        }
        jumpQueuedRef.current = false;

        if (player.sittingOn?.kind === 'seesaw' && player.sittingOn.pivot) {
          const ang = player.sittingOn.pivot.rotation.z;
          const fx = player.sittingOn.fulcrumX ?? player.x;
          const fy = player.sittingOn.fulcrumY ?? 0.66;
          const off = player.sittingOn.seatOffset ?? 1.48;
          player.x = fx + Math.cos(ang) * off;
          player.y = fy + Math.sin(ang) * off;
        } else if (!player.sittingOn) {
          if (!player.grounded || player.y > floorY + 0.02) {
            player.vy -= 19.5 * delta;
            player.y += player.vy * delta;
            if (player.y <= floorY) {
              player.y = floorY;
              player.vy = 0;
              player.grounded = true;
            }
          } else {
            player.y = floorY;
            player.grounded = true;
          }
        }
      }

      // 3. Nubelle Character Animation
      nubelle.root.position.set(player.x, player.y, player.z);
      nubelle.root.rotation.y = player.yaw;

      nubelle.floatingHandGroup.position.y = 0.86 + Math.sin(t * 2.8) * 0.055;
      nubelle.tailGroup.rotation.y = Math.sin(t * (isMoving ? 6 : 2.6)) * 0.16;
      nubelle.starAccessory.rotation.z = Math.sin(t * 2.1) * 0.06;

      if (isSlidingPose) {
        // Seated cheering slide pose!
        nubelle.leftLegGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.leftLegGroup.rotation.x,
          -Math.PI * 0.46,
          14,
          delta
        );
        nubelle.rightLegGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.rightLegGroup.rotation.x,
          -Math.PI * 0.46,
          14,
          delta
        );
        nubelle.leftArmGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.leftArmGroup.rotation.x,
          -2.2 + Math.sin(t * 14) * 0.15,
          14,
          delta
        );
        nubelle.rightArmGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.rightArmGroup.rotation.x,
          -2.2 - Math.sin(t * 14) * 0.15,
          14,
          delta
        );
        nubelle.bodyGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.bodyGroup.rotation.x,
          -0.34,
          12,
          delta
        );
        nubelle.bodyGroup.position.y = 0;
      } else if (isClimbingPose) {
        const climbStride = Math.sin(t * 14) * 0.65;
        nubelle.leftLegGroup.rotation.x = climbStride;
        nubelle.rightLegGroup.rotation.x = -climbStride;
        nubelle.rightArmGroup.rotation.x = -climbStride * 0.85 - 0.5;
        nubelle.leftArmGroup.rotation.x = climbStride * 0.85 - 0.5;
        nubelle.bodyGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.bodyGroup.rotation.x,
          0.16,
          12,
          delta
        );
        nubelle.bodyGroup.position.y = Math.abs(Math.sin(t * 14)) * 0.04;
      } else if (player.sittingOn?.kind === 'seesaw' && player.sittingOn.pivot) {
        const ang = player.sittingOn.pivot.rotation.z;
        nubelle.leftLegGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.leftLegGroup.rotation.x,
          -Math.PI * 0.45,
          12,
          delta
        );
        nubelle.rightLegGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.rightLegGroup.rotation.x,
          -Math.PI * 0.45,
          12,
          delta
        );
        // Grip handle forward!
        nubelle.leftArmGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.leftArmGroup.rotation.x,
          -0.98 - ang * 0.4,
          12,
          delta
        );
        nubelle.rightArmGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.rightArmGroup.rotation.x,
          -0.98 - ang * 0.4,
          12,
          delta
        );
        nubelle.bodyGroup.rotation.z = THREE.MathUtils.damp(
          nubelle.bodyGroup.rotation.z,
          -ang * 0.52,
          10,
          delta
        );
        nubelle.bodyGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.bodyGroup.rotation.x,
          0.08,
          10,
          delta
        );
        nubelle.bodyGroup.position.y = Math.max(0, Math.sin(ang) * 0.04);
      } else if (player.sittingOn) {
        nubelle.leftLegGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.leftLegGroup.rotation.x,
          -Math.PI * 0.44 + Math.sin(t * 2.5) * 0.06,
          12,
          delta
        );
        nubelle.rightLegGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.rightLegGroup.rotation.x,
          -Math.PI * 0.44 - Math.sin(t * 2.5) * 0.06,
          12,
          delta
        );
        nubelle.bodyGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.bodyGroup.rotation.x,
          0,
          10,
          delta
        );
        nubelle.bodyGroup.rotation.z = THREE.MathUtils.damp(
          nubelle.bodyGroup.rotation.z,
          0,
          10,
          delta
        );
        nubelle.bodyGroup.position.y = Math.sin(t * 2.2) * 0.015;
      } else if (isMoving) {
        const stride = Math.sin(t * 11) * 0.55;
        nubelle.leftLegGroup.rotation.x = stride;
        nubelle.rightLegGroup.rotation.x = -stride;
        nubelle.rightArmGroup.rotation.x = stride * 0.6;
        nubelle.leftArmGroup.rotation.x = -stride * 0.5;
        nubelle.bodyGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.bodyGroup.rotation.x,
          0,
          10,
          delta
        );
        nubelle.bodyGroup.rotation.z = THREE.MathUtils.damp(
          nubelle.bodyGroup.rotation.z,
          0,
          10,
          delta
        );
        nubelle.bodyGroup.position.y = Math.abs(Math.sin(t * 11)) * 0.05;
      } else {
        nubelle.leftLegGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.leftLegGroup.rotation.x,
          0,
          10,
          delta
        );
        nubelle.rightLegGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.rightLegGroup.rotation.x,
          0,
          10,
          delta
        );
        nubelle.rightArmGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.rightArmGroup.rotation.x,
          0,
          10,
          delta
        );
        nubelle.leftArmGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.leftArmGroup.rotation.x,
          0,
          10,
          delta
        );
        nubelle.bodyGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.bodyGroup.rotation.x,
          0,
          10,
          delta
        );
        nubelle.bodyGroup.rotation.z = THREE.MathUtils.damp(
          nubelle.bodyGroup.rotation.z,
          0,
          10,
          delta
        );
        nubelle.bodyGroup.position.y = Math.sin(t * 2.2) * 0.02;
      }

      if (player.punchTimer > 0) {
        const punchSwing = Math.sin((1 - player.punchTimer / 0.28) * Math.PI);
        nubelle.rightArmGroup.rotation.x = -1.78 * punchSwing;
        nubelle.floatingHandGroup.position.z = 0.34 + punchSwing * 0.56;
        nubelle.bodyGroup.rotation.y = -0.36 * punchSwing;
      } else {
        nubelle.floatingHandGroup.position.z = THREE.MathUtils.damp(
          nubelle.floatingHandGroup.position.z,
          0.34,
          14,
          delta
        );
        nubelle.bodyGroup.rotation.y = THREE.MathUtils.damp(
          nubelle.bodyGroup.rotation.y,
          0,
          14,
          delta
        );
      }

      // 4. Update Interactive Objects (Doors, Windows, Running Water, Flushing Toilets)
      let closest: InteractiveObject | null = null;
      let closestDist = Infinity;

      for (let i = 0; i < world.interactives.length; i++) {
        const item = world.interactives[i];

        if ((item.kind === 'door' || item.kind === 'window') && item.pivot && !item.broken) {
          const targetAngle = item.isOpen
            ? item.openAngle ?? 0
            : item.closedAngle ?? 0;
          item.pivot.rotation.y = THREE.MathUtils.damp(
            item.pivot.rotation.y,
            targetAngle,
            10,
            delta
          );
        }

        if (item.kind === 'faucet' && item.isOpen && item.waterSplash) {
          item.waterSplash.rotation.y += delta * 6;
          const s = 0.85 + Math.sin(t * 16) * 0.15;
          item.waterSplash.scale.set(s, 1, s);
        }

        if (item.kind === 'toilet' && item.flushTimer && item.flushTimer > 0) {
          item.flushTimer = Math.max(0, item.flushTimer - delta);
          if (item.swirlMesh) {
            item.swirlMesh.rotation.z += delta * 14;
            item.swirlMesh.position.y =
              0.41 - Math.sin((item.flushTimer / 1.15) * Math.PI) * 0.06;
          }
          if (item.leverMesh) {
            item.leverMesh.rotation.z =
              -Math.sin((item.flushTimer / 1.15) * Math.PI) * 0.55;
          }
        }

        if (item.broken) continue;
        const dist = Math.hypot(
          item.worldPos.x - player.x,
          item.worldPos.z - player.z
        );
        if (dist <= item.radius && dist < closestDist) {
          closestDist = dist;
          closest = item;
        }
      }

      // Trigger queued interaction from button or KeyE
      if (interactRequestedRef.current) {
        const reqId = interactRequestedRef.current;
        interactRequestedRef.current = null;
        if (reqId === 'NEAREST' && closest) {
          triggerInteraction(closest);
        } else {
          const found = world.interactives.find((i) => i.id === reqId);
          if (found) triggerInteraction(found);
        }
      }

      // 4b. Update Teachers, Students, Park Seesaws, Rainbow Heart Coins & Break Shards
      world.updateNPCs(delta, t);
      const activeSeesawId =
        player.sittingOn?.kind === 'seesaw' ? player.sittingOn.id : null;
      world.updateDynamicProps(delta, t, activeSeesawId, player.seesawBoostPhase);

      for (let i = 0; i < shardPool.length; i++) {
        const p = shardPool[i];
        if (!p.active) continue;
        p.life -= delta;
        if (p.life <= 0) {
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        p.vy -= 18 * delta;
        p.mesh.position.x += p.vx * delta;
        p.mesh.position.y += p.vy * delta;
        p.mesh.position.z += p.vz * delta;
        if (p.mesh.position.y < 0.08) {
          p.mesh.position.y = 0.08;
          p.vy = Math.abs(p.vy) * 0.35;
          p.vx *= 0.72;
          p.vz *= 0.72;
        }
        p.mesh.rotation.x += p.rx * delta;
        p.mesh.rotation.y += p.ry * delta;
        p.mesh.scale.setScalar(Math.max(0.05, Math.min(1, p.life * 1.4)));
      }

      // 4c. Auto-Collect Rainbow Heart Coins on Proximity
      for (let i = 0; i < world.coins.length; i++) {
        const coin = world.coins[i];
        if (coin.collected) continue;
        const dx = coin.x - player.x;
        const dz = coin.z - player.z;
        const dy = Math.abs(coin.baseY - (player.y + 0.85));
        if (dx * dx + dz * dz < 1.38 * 1.38 && dy < 1.85) {
          coin.collected = true;
          coin.mesh.visible = false;
          retroAudio.playCoin(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
          triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 18);
          setEconomy((prev) => {
            if (prev.collectedIds.includes(coin.id)) return prev;
            return {
              ...prev,
              coins: prev.coins + coin.value,
              collectedIds: [...prev.collectedIds, coin.id],
            };
          });
          showToast(`+${coin.value} Corazón Arcoíris (${coin.label})`);
        }
      }

      // 5. Roof Cutaway & Current Room Detection (also hide roof near doorways/camera)
      let activeZone = 'Patio Central';
      if (
        player.x >= PARK_ZONE.cx - PARK_ZONE.width / 2 &&
        player.x <= PARK_ZONE.cx + PARK_ZONE.width / 2 &&
        player.z >= PARK_ZONE.cz - PARK_ZONE.depth / 2 &&
        player.z <= PARK_ZONE.cz + PARK_ZONE.depth / 2
      ) {
        activeZone = PARK_ZONE.name;
      }
      const camX = camera.position.x;
      const camZ = camera.position.z;
      for (let i = 0; i < world.buildings.length; i++) {
        const b = world.buildings[i];
        const inside =
          player.x >= b.interiorBounds.minX &&
          player.x <= b.interiorBounds.maxX &&
          player.z >= b.interiorBounds.minZ &&
          player.z <= b.interiorBounds.maxZ;
        const nearOrCamInside =
          (player.x >= b.interiorBounds.minX - 0.9 &&
            player.x <= b.interiorBounds.maxX + 0.9 &&
            player.z >= b.interiorBounds.minZ - 0.9 &&
            player.z <= b.interiorBounds.maxZ + 0.9) ||
          (camX >= b.interiorBounds.minX &&
            camX <= b.interiorBounds.maxX &&
            camZ >= b.interiorBounds.minZ &&
            camZ <= b.interiorBounds.maxZ);
        b.roofGroup.visible = !(inside || nearOrCamInside);
        if (inside) {
          activeZone = b.spec.name;
        }
      }

      // 6. Follow-Orbit Camera at comfortable distance + Occlusion Transparency behind Nubelle
      const lookX = player.x;
      const lookY = player.y + 1.32;
      const lookZ = player.z;
      const desiredCamX =
        lookX + Math.sin(camState.yaw) * Math.cos(camState.pitch) * camState.distance;
      const desiredCamY =
        lookY + Math.sin(camState.pitch) * camState.distance;
      const desiredCamZ =
        lookZ + Math.cos(camState.yaw) * Math.cos(camState.pitch) * camState.distance;

      if (camera.position.lengthSq() < 0.01) {
        camera.position.set(desiredCamX, desiredCamY, desiredCamZ);
      } else {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          desiredCamX,
          10,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          desiredCamY,
          10,
          delta
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          desiredCamZ,
          10,
          delta
        );
      }
      _tmpVec.set(lookX, lookY, lookZ);
      camera.lookAt(_tmpVec);

      // 7. Make any wall/door/jamb between camera and Nubelle semi-transparent so it never blocks the view
      activeFaded.forEach((occ) => {
        for (let j = 0; j < occ.entries.length; j++) {
          occ.entries[j].target.material = occ.entries[j].solidMat;
        }
      });
      activeFaded.clear();

      const segOx = camera.position.x;
      const segOy = camera.position.y;
      const segOz = camera.position.z;
      const segDx = lookX - segOx;
      const segDy = lookY - segOy;
      const segDz = lookZ - segOz;
      const padXZ = 0.55;
      const padY = 0.3;

      for (let i = 0; i < world.fadeOccluders.length; i++) {
        const occ = world.fadeOccluders[i];
        let tmin = 0;
        let tmax = 0.98;

        if (Math.abs(segDx) < 1e-6) {
          if (segOx < occ.minX - padXZ || segOx > occ.maxX + padXZ) continue;
        } else {
          const inv = 1 / segDx;
          let t1 = (occ.minX - padXZ - segOx) * inv;
          let t2 = (occ.maxX + padXZ - segOx) * inv;
          if (t1 > t2) {
            const tmp = t1;
            t1 = t2;
            t2 = tmp;
          }
          tmin = Math.max(tmin, t1);
          tmax = Math.min(tmax, t2);
          if (tmin > tmax) continue;
        }

        if (Math.abs(segDy) < 1e-6) {
          if (segOy < occ.minY - padY || segOy > occ.maxY + padY) continue;
        } else {
          const inv = 1 / segDy;
          let t1 = (occ.minY - padY - segOy) * inv;
          let t2 = (occ.maxY + padY - segOy) * inv;
          if (t1 > t2) {
            const tmp = t1;
            t1 = t2;
            t2 = tmp;
          }
          tmin = Math.max(tmin, t1);
          tmax = Math.min(tmax, t2);
          if (tmin > tmax) continue;
        }

        if (Math.abs(segDz) < 1e-6) {
          if (segOz < occ.minZ - padXZ || segOz > occ.maxZ + padXZ) continue;
        } else {
          const inv = 1 / segDz;
          let t1 = (occ.minZ - padXZ - segOz) * inv;
          let t2 = (occ.maxZ + padXZ - segOz) * inv;
          if (t1 > t2) {
            const tmp = t1;
            t1 = t2;
            t2 = tmp;
          }
          tmin = Math.max(tmin, t1);
          tmax = Math.min(tmax, t2);
          if (tmin > tmax) continue;
        }

        if (tmin <= tmax) {
          activeFaded.add(occ);
          for (let j = 0; j < occ.entries.length; j++) {
            occ.entries[j].target.material = occ.entries[j].fadeMat;
          }
        }
      }

      // Periodic UI sync (~10Hz to avoid excessive React re-renders)
      uiSyncAccum += delta;
      if (uiSyncAccum >= 0.1) {
        uiSyncAccum = 0;
        if (activeZone !== lastZone) {
          lastZone = activeZone;
          setZoneName(activeZone);
        }
        const nearId = closest?.id ?? '';
        if (nearId !== lastNearId || (closest && nearbyInteractive?.actionLabel !== closest.actionLabel)) {
          lastNearId = nearId;
          setNearbyInteractive(
            closest ? { id: closest.id, actionLabel: closest.actionLabel } : null
          );
        }
        setPlayerMapPos({ x: player.x, z: player.z });
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      nubelleRigRef.current = null;
      shardGeo.dispose();
      Object.values(shardMats).forEach((m) => m.dispose());
      world.dispose();
      nubelle.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Touch Virtual Joystick Handlers
  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      pointerId: e.pointerId,
    };
    updateJoyFromClient(e.clientX, e.clientY);
  };

  const updateJoyFromClient = (clientX: number, clientY: number) => {
    if (!joyOriginRef.current) return;
    const maxR = 36;
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setJoyKnob({ x: kx, y: ky, active: true });
    joyVecRef.current = { x: kx / maxR, y: ky / maxR };
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyOriginRef.current || e.pointerId !== joyOriginRef.current.pointerId)
      return;
    updateJoyFromClient(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyOriginRef.current || e.pointerId !== joyOriginRef.current.pointerId)
      return;
    joyOriginRef.current = null;
    setJoyKnob({ x: 0, y: 0, active: false });
    joyVecRef.current = { x: 0, y: 0 };
  };

  // Shop Trade Actions
  const handleBuyItem = (item: ShopCatalogItem) => {
    if (economy.owned.includes(item.id)) return;
    if (economy.coins < item.price) {
      retroAudio.playBack(sfxEnabled, volume);
      showToast(`Te faltan ${item.price - economy.coins} monedas corazón`);
      return;
    }
    retroAudio.playTrade(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 18);
    setEconomy((prev) => ({
      ...prev,
      coins: prev.coins - item.price,
      owned: [...prev.owned, item.id],
      equipped: { ...prev.equipped, [item.id]: true },
    }));
    showToast(`¡Obtuviste ${item.name}!`);
  };

  const handleToggleEquip = (item: ShopCatalogItem) => {
    if (!economy.owned.includes(item.id)) return;
    retroAudio.playClick(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 12);
    setEconomy((prev) => ({
      ...prev,
      equipped: { ...prev.equipped, [item.id]: !prev.equipped[item.id] },
    }));
  };

  const handleSellItem = (item: ShopCatalogItem) => {
    if (!economy.owned.includes(item.id)) return;
    retroAudio.playCoin(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 14);
    setEconomy((prev) => {
      const nextEquipped = { ...prev.equipped };
      delete nextEquipped[item.id];
      return {
        ...prev,
        coins: prev.coins + item.price,
        owned: prev.owned.filter((id) => id !== item.id),
        equipped: nextEquipped,
      };
    });
    showToast(`Cambiaste ${item.name} por +${item.price} monedas`);
  };

  const handleRespawnMapCoins = () => {
    retroAudio.playStart(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 18);
    respawnCoinsRef.current = true;
    setEconomy((prev) => ({ ...prev, collectedIds: [] }));
    showToast('¡Nuevas monedas corazón aparecieron en el mapa!');
  };

  return (
    <div className="relative w-full h-full bg-[#dff2ff] overflow-hidden select-none">
      {/* Isolated WebGL Canvas */}
      <div ref={mountRef} className="w-full h-full touch-none" />

      {/* Top HUD (Compact <= 15%, solid/alpha RGBA, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={() => {
            retroAudio.playBack(sfxEnabled, volume);
            triggerAndroidHaptic(hapticsEnabled, 12);
            onBackHome();
          }}
          className="pointer-events-auto min-h-[44px] px-2.5 bg-[#fff9fc]/95 hover:bg-white border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] flex items-center gap-1 font-pixel text-xs text-[#d96c98] active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden xs:inline">Inicio</span>
        </button>

        <div className="pointer-events-auto px-2.5 py-2 bg-[#fff9fc]/95 border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] truncate max-w-[130px]">
          <span className="font-pixel text-xs text-[#d96c98] whitespace-nowrap">
            {zoneName}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {/* Rainbow Heart Coin Counter Badge */}
          <button
            type="button"
            onClick={() => {
              retroAudio.playClick(sfxEnabled, volume);
              showToast(
                `Monedas Corazón: ${economy.coins} (${economy.collectedIds.length}/${totalMapCoins} del mapa)`
              );
            }}
            aria-label="Monedas corazón arcoíris"
            className="min-h-[44px] px-2.5 bg-[#fff9fc]/95 hover:bg-white border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] flex items-center gap-1.5 active:scale-95 transition-transform"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
              <defs>
                <linearGradient id="rainbowHeartHud" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ff5f8f" />
                  <stop offset="28%" stopColor="#ffbe4f" />
                  <stop offset="56%" stopColor="#6de58f" />
                  <stop offset="80%" stopColor="#59c7ff" />
                  <stop offset="100%" stopColor="#c485ff" />
                </linearGradient>
              </defs>
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                fill="url(#rainbowHeartHud)"
                stroke="#24192e"
                strokeWidth="1.6"
              />
            </svg>
            <span className="font-pixel text-xs text-[#c84d82]">{economy.coins}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              retroAudio.playClick(sfxEnabled, volume);
              setMapOpen(true);
            }}
            aria-label="Abrir mapa de la escuela"
            className="min-h-[44px] min-w-[44px] px-2 bg-[#fff9fc]/95 hover:bg-white border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] flex items-center justify-center text-[#d96c98] active:scale-95 transition-transform"
          >
            <MapIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.playClick(sfxEnabled, volume);
              onOpenModelViewer();
            }}
            aria-label="Ver modelo 3D de Nubelle"
            className="min-h-[44px] min-w-[44px] px-2 bg-[#fff9fc]/95 hover:bg-white border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] flex items-center justify-center text-[#d96c98] active:scale-95 transition-transform"
          >
            <User className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interaction Feedback Toast */}
      {toastMsg && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-20 px-4 py-2 bg-[#fff9fc]/95 border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] max-w-[88%]">
          <p className="font-pixel text-xs text-[#c85e8c] text-center whitespace-nowrap truncate">
            {toastMsg}
          </p>
        </div>
      )}

      {/* Bottom Touch Controls: Left Virtual Joystick + Right Jump & Contextual Interact */}
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-20 flex items-end justify-between">
        {/* Virtual Thumb Joystick */}
        <div
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          className="pointer-events-auto relative w-[96px] h-[96px] rounded-full bg-white/55 border-2 border-[#e68cb0] flex items-center justify-center touch-none shadow-[0_4px_14px_rgba(217,108,152,0.2)]"
          aria-label="Joystick de movimiento"
        >
          <div
            style={{
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
            }}
            className="w-10 h-10 rounded-full bg-[#f6b3ce] border-2 border-white shadow-sm"
          />
        </div>

        {/* Right Action Buttons: Interact + Golpear + Jump */}
        <div className="pointer-events-auto flex flex-col items-end gap-2.5">
          {(nearbyInteractive || isSitting) && (
            <button
              type="button"
              onClick={() => {
                if (nearbyInteractive) {
                  interactRequestedRef.current = nearbyInteractive.id;
                } else {
                  interactRequestedRef.current = 'NEAREST';
                }
              }}
              className="min-h-[46px] px-4 bg-[#ffe678] hover:bg-[#ffdf52] border-2 border-[#d49e1c] shadow-[3px_3px_0_rgba(180,120,10,0.3)] font-pixel text-xs text-[#694a06] active:scale-95 transition-transform whitespace-nowrap"
            >
              {isSitting && !nearbyInteractive
                ? 'Levantarse'
                : nearbyInteractive?.actionLabel}
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                punchQueuedRef.current = true;
              }}
              className="min-h-[52px] px-3.5 bg-[#ffb499] hover:bg-[#ffa07d] border-2 border-white shadow-[3px_3px_0_rgba(196,92,58,0.45)] font-pixel text-xs text-[#5e210e] flex items-center gap-1.5 active:scale-95 transition-transform"
              aria-label="Golpear y romper"
            >
              <Hammer className="w-4 h-4" />
              <span>Golpear</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                jumpQueuedRef.current = true;
              }}
              className="min-h-[52px] min-w-[78px] px-4 bg-[#f6b3ce] hover:bg-[#f29ec1] border-2 border-white shadow-[3px_3px_0_rgba(217,108,152,0.45)] font-pixel text-sm text-white active:scale-95 transition-transform"
            >
              {ridingSeesaw ? 'Impulso' : 'Saltar'}
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Campus Map Overlay (Respecting the uploaded map geometry!) */}
      {mapOpen && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b2944]/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Mapa de Academia Arcoíris"
        >
          <div className="w-full max-w-[360px] bg-[#14233c] border-[3px] border-[#8bb4e8] shadow-[6px_6px_0_rgba(0,0,0,0.4)] p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-sm text-white">
                Mapa · Academia Arcoíris
              </span>
              <button
                type="button"
                onClick={() => setMapOpen(false)}
                className="min-h-[36px] min-w-[36px] bg-[#21385e] text-white border border-[#5f8ac4] flex items-center justify-center"
                aria-label="Cerrar mapa"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="font-body text-xs text-[#b5d2f7]">
              Toca cualquier edificio para ir directo a su puerta:
            </p>

            {/* Map SVG matching the exact dark-blue layout of the user's map */}
            <div className="relative w-full aspect-[4/3] bg-[#0e1a2e] border border-[#2c4a7a] overflow-hidden">
              {/* Street labels */}
              <span className="absolute top-1 left-1/2 -translate-x-1/2 font-body text-[10px] text-[#ff8787] font-semibold">
                Av. del Sol
              </span>
              <span className="absolute left-1 top-1/2 -translate-y-1/2 -rotate-90 font-body text-[10px] text-[#9ec4f5]">
                Vía Láctea
              </span>
              <span className="absolute bottom-1 left-1/2 -translate-x-1/2 font-body text-[10px] text-[#9ec4f5]">
                Diamante
              </span>

              {/* Clickable Buildings mapped to 2x campus X: -108..108, Z: -84..84 */}
              {SCHOOL_BUILDINGS.map((b) => {
                const leftPct = ((b.cx - b.width / 2 + 108) / 216) * 100;
                const topPct = ((b.cz - b.depth / 2 + 84) / 168) * 100;
                const wPct = (b.width / 216) * 100;
                const hPct = (b.depth / 168) * 100;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      const doorOffset = b.doorOffset ?? 0;
                      const tx =
                        b.doorSide === 'east'
                          ? b.cx + b.width / 2 + 4.0
                          : b.doorSide === 'west'
                            ? b.cx - b.width / 2 - 4.0
                            : b.cx + doorOffset;
                      const tz =
                        b.doorSide === 'south'
                          ? b.cz + b.depth / 2 + 4.0
                          : b.doorSide === 'north'
                            ? b.cz - b.depth / 2 - 4.0
                            : b.cz + doorOffset;
                      teleportQueueRef.current = { x: tx, z: tz };
                      setMapOpen(false);
                      showToast(`Llegaste a ${b.name}`);
                    }}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: `${wPct}%`,
                      height: `${hPct}%`,
                    }}
                    className="absolute bg-[#223d6b] hover:bg-[#355a96] border border-[#6ea2e8] text-[9px] text-white font-body leading-tight flex items-center justify-center p-0.5 text-center transition-colors"
                  >
                    {b.name}
                  </button>
                );
              })}

              {/* Clickable Parquesito Arcoíris on Mini-Map */}
              <button
                type="button"
                onClick={() => {
                  teleportQueueRef.current = { x: -74.0, z: 68.5 };
                  setMapOpen(false);
                  showToast('¡Llegaste al Parquesito Arcoíris!');
                }}
                style={{
                  left: `${((PARK_ZONE.cx - PARK_ZONE.width / 2 + 108) / 216) * 100}%`,
                  top: `${((PARK_ZONE.cz - PARK_ZONE.depth / 2 + 84) / 168) * 100}%`,
                  width: `${(PARK_ZONE.width / 216) * 100}%`,
                  height: `${(PARK_ZONE.depth / 168) * 100}%`,
                }}
                className="absolute bg-[#2d5a4c] hover:bg-[#3f7a67] border border-[#8ce8b5] text-[9px] text-[#eafff2] font-body leading-tight flex items-center justify-center p-0.5 text-center transition-colors"
              >
                {PARK_ZONE.name}
              </button>

              {/* Clickable Tiendita Arcoíris on Mini-Map */}
              <button
                type="button"
                onClick={() => {
                  teleportQueueRef.current = { x: SHOP_POSITION.x, z: SHOP_POSITION.z + 3.6 };
                  setMapOpen(false);
                  showToast('¡Llegaste a la Tiendita Arcoíris!');
                }}
                style={{
                  left: `${((SHOP_POSITION.x - 5 + 108) / 216) * 100}%`,
                  top: `${((SHOP_POSITION.z - 3.5 + 84) / 168) * 100}%`,
                  width: `${(10 / 216) * 100}%`,
                  height: `${(7.5 / 168) * 100}%`,
                }}
                className="absolute bg-[#a8427c] hover:bg-[#c45192] border border-[#ffd0e8] text-[8px] text-white font-body leading-tight flex items-center justify-center p-0.5 text-center transition-colors"
              >
                Tienda
              </button>

              {/* Nubelle's live position indicator on the map */}
              <div
                style={{
                  left: `${Math.max(2, Math.min(98, ((playerMapPos.x + 108) / 216) * 100))}%`,
                  top: `${Math.max(2, Math.min(98, ((playerMapPos.z + 84) / 168) * 100))}%`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#ff7db8] border-2 border-white shadow"
              />
            </div>

            {brokenCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  retroAudio.playStart(sfxEnabled, volume);
                  triggerAndroidHaptic(hapticsEnabled, 18);
                  repairAllRef.current = true;
                  setMapOpen(false);
                  showToast('¡Todas las puertas y ventanas reparadas!');
                }}
                className="w-full min-h-[42px] px-3 bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28] flex items-center justify-center gap-2 active:scale-95 transition-transform"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reparar ({brokenCount} rotos)</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tiendita Arcoíris Trade / Commerce Modal */}
      {shopOpen && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b2944]/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tiendita Arcoíris"
        >
          <div className="w-full max-w-[380px] max-h-[86vh] flex flex-col bg-[#fff7fb] border-[3px] border-[#e68cb0] shadow-[6px_6px_0_rgba(217,108,152,0.45)] overflow-hidden">
            {/* Rainbow Accent Bar */}
            <div className="h-2 w-full flex">
              <div className="flex-1 bg-[#ff7fa8]" />
              <div className="flex-1 bg-[#ffb35c]" />
              <div className="flex-1 bg-[#ffe266]" />
              <div className="flex-1 bg-[#7ee69b]" />
              <div className="flex-1 bg-[#6cc8ff]" />
              <div className="flex-1 bg-[#c599ff]" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b-2 border-[#f4cde0] bg-white">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#d94884]" />
                <span className="font-pixel text-sm text-[#c84d82]">
                  Tiendita Arcoíris
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-[#ffe9f3] border border-[#e68cb0] font-pixel text-xs text-[#c84d82]">
                  ♡ {economy.coins}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.playBack(sfxEnabled, volume);
                    setShopOpen(false);
                  }}
                  className="min-h-[34px] min-w-[34px] bg-[#ffe8f2] text-[#c84d82] border border-[#e68cb0] flex items-center justify-center"
                  aria-label="Cerrar tiendita"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Shopkeeper Greeting */}
            <div className="px-3.5 py-2 bg-[#fff0f7] border-b border-[#f4cde0] flex items-center justify-between gap-2">
              <p className="font-body text-xs text-[#6d456b]">
                <strong className="text-[#c84d82]">Mochi:</strong> ¡Cambia tus monedas corazón por accesorios o véndelos cuando quieras!
              </p>
            </div>

            {/* Item Catalog */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {SHOP_CATALOG.map((item) => {
                const isOwned = economy.owned.includes(item.id);
                const isEquipped = Boolean(economy.equipped[item.id]);
                const canAfford = economy.coins >= item.price;

                return (
                  <div
                    key={item.id}
                    className="p-2.5 bg-white border-2 border-[#f2c4da] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-base leading-none">{item.emoji}</span>
                        <span className="font-pixel text-xs text-[#a83b6d] truncate">
                          {item.name}
                        </span>
                      </div>
                      <p className="font-body text-[11px] text-[#7a5b78] mt-0.5 leading-snug">
                        {item.desc}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isOwned ? (
                        <button
                          type="button"
                          onClick={() => handleBuyItem(item)}
                          disabled={!canAfford}
                          className={`min-h-[36px] px-2.5 border-2 font-pixel text-[11px] active:scale-95 transition-transform ${
                            canAfford
                              ? 'bg-[#ffe678] hover:bg-[#ffdf52] border-[#d49e1c] text-[#694a06]'
                              : 'bg-[#f1edf4] border-[#d2c8db] text-[#9b8ea8] cursor-not-allowed'
                          }`}
                        >
                          ♡ {item.price}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleEquip(item)}
                            className={`min-h-[36px] px-2 border-2 font-pixel text-[11px] flex items-center gap-1 active:scale-95 transition-transform ${
                              isEquipped
                                ? 'bg-[#8ee8ad] border-[#38a162] text-[#114a28]'
                                : 'bg-[#ffe8f2] border-[#e68cb0] text-[#b84479]'
                            }`}
                          >
                            {isEquipped && <Check className="w-3 h-3" />}
                            <span>{isEquipped ? 'Puesto' : 'Usar'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSellItem(item)}
                            className="min-h-[36px] px-2 bg-[#eef6ff] hover:bg-[#dcecff] border-2 border-[#8cbbe6] font-pixel text-[11px] text-[#285a8c] active:scale-95 transition-transform"
                            title="Cambiar de regreso por monedas"
                          >
                            +{item.price}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-3.5 py-2.5 border-t-2 border-[#f4cde0] bg-white flex items-center justify-between gap-2">
              <span className="font-body text-[11px] text-[#7a5b78]">
                Mapa: {economy.collectedIds.length}/{totalMapCoins} monedas
              </span>
              {economy.collectedIds.length >= totalMapCoins && (
                <button
                  type="button"
                  onClick={handleRespawnMapCoins}
                  className="min-h-[34px] px-2.5 bg-[#ffe678] border-2 border-[#d49e1c] font-pixel text-[11px] text-[#694a06] flex items-center gap-1 active:scale-95 transition-transform"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Reponer Mapa</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
