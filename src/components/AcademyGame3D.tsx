import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import {
  ArrowLeft,
  Backpack,
  Check,
  Cloud,
  Gamepad2,
  Hammer,
  Heart,
  Map as MapIcon,
  MessageCircle,
  Mic,
  MicOff,
  Monitor,
  Music,
  PhoneOff,
  RotateCcw,
  Send,
  Settings,
  ShoppingBag,
  Smile,
  Sparkles,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  NubelleAccessoryId,
  NubelleRig,
} from '../three/buildNubelleModel';
import {
  CharacterId,
  createCharacterRig,
} from '../three/buildBlackDogModel';
import {
  getTurnoPalette,
  normalizeTurnoColorMode,
  TURNO_COLOR_PALETTES,
  TurnoColorModeId,
} from '../three/buildTurnoManModel';
import { PowerUpQuestKind, SHOP_POSITION } from '../three/buildCollectiblesAndShop';
import {
  createSpartanAntiAppleShieldTexture,
  MANZANOTAS_ARENA,
} from '../three/buildManzanotasArena';
import {
  OXXO_PARK_BOT_SPOTS,
  OXXO_PARK_CENTER,
  OXXO_PARK_SEATS,
} from '../three/buildOxxoParkLobby';
import {
  buildFluffyDogPet,
  buildSphynxCatPet,
  PetKind,
  PetRig,
} from '../three/buildPetsAndBackpack';
import {
  buildBasicTomatoSplatMesh,
  buildMouthKartRig,
  buildPurpleJellyPuddleMesh,
  buildRottenTomatoHazardMesh,
  generateRandomTrackSequence,
  KART_TRACK_CHOICES,
  KART_TRACK_THEMES,
  KartTrackChoice,
  KartTrackTheme,
  MouthKartRig,
} from '../three/buildKartTrack';
import { createScreamGiantRig, ScreamGiantRig } from '../three/buildScreamGiant';
import {
  buildWindowDuelWeaponMesh,
  WINDOW_DUEL_ARENA,
  WINDOW_DUEL_WEAPONS,
  type PolicePhase,
  type StreetBreakableWindow,
  type WindowDuelWeaponId,
} from '../three/buildWindowDuelArena';
import {
  BreakableMaterialKind,
  BreakableObject,
  buildSchoolWorld,
  drawChalkboardSlide,
  FadeOccluder,
  InteractiveObject,
  SchoolWorld,
} from '../three/buildSchoolWorld';
import {
  ClassSubject,
  DETENTION_ROOM_ID,
  EQUILIBRION_ARENA,
  generateBalancedLavaBoard,
  JUMP_ROPE_ARENA,
  KART_TRACK_ARENA,
  LAVA_COLORS,
  PARK_ZONE,
  RABBIT_ROOM_ARENA,
  RAINBOW_PARKOUR_ARENA,
  SCHOOL_BUILDINGS,
  SOCCER_FIELD,
} from '../three/schoolMapData';
import {
  EmoteId,
  GameSessionConfig,
  getDefaultWsUrl,
  MultiplayerGameId,
  OnlineClientCallbacks,
  OnlineRoomClient,
  OnlineStatus,
  RemotePlayerState,
  VoiceChatState,
} from '../utils/multiplayerClient';
import { retroAudio, triggerAndroidHaptic } from '../utils/retroAudio';
import { ClassroomMinigamesModal } from './ClassroomMinigames';
import { MultiplayerModal } from './MultiplayerModal';
import { RESOLUTION_OPTIONS, ResolutionTarget } from './RetroModals';

type PowerUpId = 'highJump' | 'superSpeed' | 'tinyMode';
type ShopItemId = NubelleAccessoryId | 'speedBoost' | PowerUpId;
type DayCycleId = 'morning' | 'afternoon' | 'night';
type WeatherTypeId = 'sunny' | 'rain' | 'snow' | 'dust';

const DAY_CYCLE_ORDER: DayCycleId[] = ['afternoon', 'night'];
const DAY_CYCLE_META: Record<
  DayCycleId,
  { emoji: string; label: string; directive: string }
> = {
  morning: {
    emoji: '☀️',
    label: 'Mañana',
    directive: '☀️ ¡Es de mañana! Ve a la escuela',
  },
  afternoon: {
    emoji: '🌇',
    label: 'Tarde',
    directive: '🌇 ¡Es de tarde! Ve a casa',
  },
  night: {
    emoji: '🌙',
    label: 'Noche',
    directive: '🌙 ¡Es de noche! Ve a casa a dormir para descansar',
  },
};

const WEATHER_ORDER: WeatherTypeId[] = ['sunny', 'rain', 'snow', 'dust'];
const WEATHER_META: Record<WeatherTypeId, { emoji: string; label: string }> = {
  sunny: { emoji: '☀️', label: 'Soleado' },
  rain: { emoji: '🌧️', label: 'Lluvia' },
  snow: { emoji: '❄️', label: 'Nieve' },
  dust: { emoji: '🌪️', label: 'Tierra y Polvo' },
};

interface ShopCatalogItem {
  id: ShopItemId;
  name: string;
  desc: string;
  price: number;
  emoji: string;
  durationSec?: number;
}

const SHOP_CATALOG: ShopCatalogItem[] = [
  {
    id: 'highJump',
    name: 'Brinco Alto',
    desc: 'Salta 4 veces más alto durante 30 segundos.',
    price: 10,
    emoji: '🦘',
    durationSec: 30,
  },
  {
    id: 'superSpeed',
    name: 'Carrera Turbo',
    desc: 'Aumenta tu velocidad 3x durante 15 segundos.',
    price: 5,
    emoji: '💨',
    durationSec: 15,
  },
  {
    id: 'tinyMode',
    name: 'Enanismo 10x',
    desc: 'Encoge tu cuerpo 10x por 20s (¡todo se ve enorme!).',
    price: 10,
    emoji: '🔍',
    durationSec: 20,
  },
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
    desc: 'Varita mágica: convierte un NPC o enemigo en borrego lindo cada 10 min.',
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
  {
    id: 'starHeadband',
    name: 'Diadema de Estrellas',
    desc: 'Diadema brillante con tres estrellas mágicas en tu cabeza.',
    price: 6,
    emoji: '🌟',
  },
  {
    id: 'antennaHeadband',
    name: 'Diadema de Antenas',
    desc: 'Divertidas antenas espaciales con luces neón.',
    price: 6,
    emoji: '👽',
  },
  {
    id: 'heartHeadband',
    name: 'Diadema de Corazones',
    desc: 'Diadema adorable con corazones flotantes rosa.',
    price: 6,
    emoji: '💖',
  },
  {
    id: 'chapulinAntennas',
    name: 'Antenitas de Vinil',
    desc: 'Antenas rojas con puntas amarillas estilo Chapulín Colorado.',
    price: 8,
    emoji: '🦗',
  },
  {
    id: 'chavoHat',
    name: 'Sombrerito del Chavo',
    desc: 'Gorra clásica verde a cuadros con orejeras del Chavo del 8.',
    price: 9,
    emoji: '🧢',
  },
  {
    id: 'tomatoRainbowBackpack',
    name: 'Mochila Arcoíris Tomate',
    desc: '¡Super llamativa con arcoíris y tomates 3D! Guarda tu mascota y comida.',
    price: 150,
    emoji: '🎒',
  },
];

interface FoodCatalogItem {
  id: string;
  name: string;
  desc: string;
  price: number;
  healHp: number;
  emoji: string;
}

const OXXO_FOOD_CATALOG: FoodCatalogItem[] = [
  {
    id: 'botana',
    name: 'Galletas / Botana',
    desc: 'Snack rápido del OXXO. Recupera +20 de salud.',
    price: 100,
    healHp: 20,
    emoji: '🍪',
  },
  {
    id: 'refresco_papas',
    name: 'Refresco y Papas',
    desc: 'Clásico de la tienda. Recupera +35 de salud.',
    price: 150,
    healHp: 35,
    emoji: '🍟',
  },
  {
    id: 'torta_oxxo',
    name: 'Torta / Burrito OXXO',
    desc: 'Comida calientita. Recupera +55 de salud.',
    price: 220,
    healHp: 55,
    emoji: '🌯',
  },
  {
    id: 'combo_tomate',
    name: 'Combo Tomate Arcoíris',
    desc: 'Súper nutritivo. Recupera +80 de salud.',
    price: 320,
    healHp: 80,
    emoji: '🍅',
  },
  {
    id: 'banquete_oxxo',
    name: 'Banquete Especial',
    desc: '¡Salud al máximo! Recupera +100 de salud.',
    price: 400,
    healHp: 100,
    emoji: '🍱',
  },
];

interface PetCatalogItem {
  id: PetKind;
  name: string;
  desc: string;
  price: number;
  emoji: string;
}

const PET_CATALOG: PetCatalogItem[] = [
  {
    id: 'fluffyDog',
    name: 'Perro Peludo',
    desc: '¡Muy esponjoso con física en su pelo! Te sigue, puedes acariciarlo y jugar.',
    price: 1000,
    emoji: '🐶',
  },
  {
    id: 'sphynxCat',
    name: 'Gato Sin Pelo',
    desc: 'Piel brillante con enormes ojos saltones súper detallados y expresivos.',
    price: 1000,
    emoji: '🐱',
  },
];

const SHOP_CLOUD_PRICE = 500;
const SHOP_CLOUD_DURATION_SEC = 180; // 3 minutos (solo descuenta mientras se usa)

type ShopTabId = 'food' | 'pets' | 'cloud' | 'accessories' | 'powerups';

interface EconomyState {
  coins: number;
  collectedIds: string[];
  owned: ShopItemId[];
  equipped: Partial<Record<ShopItemId, boolean>>;
  classesPassed: number;
  classesFailed: number;
  rainbowHeartCups: number;
  ownedPets: PetKind[];
  activePet: PetKind | null;
  petHiddenInBackpack: boolean;
  foodInventory: Record<string, number>;
  playerHealth: number;
  petHealth: number;
  rewardCookies: number;
  cloudFuelSec: number;
  cloudActive: boolean;
}

const ECONOMY_STORAGE_KEY = 'pixel-heart-economy-v1';

const DEFAULT_ECONOMY: EconomyState = {
  coins: 0,
  collectedIds: [],
  owned: [],
  equipped: {},
  classesPassed: 0,
  classesFailed: 0,
  rainbowHeartCups: 0,
  ownedPets: [],
  activePet: null,
  petHiddenInBackpack: false,
  foodInventory: {},
  playerHealth: 100,
  petHealth: 100,
  rewardCookies: 0,
  cloudFuelSec: 0,
  cloudActive: false,
};

function loadEconomyState(): EconomyState {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_ECONOMY };
  }
  try {
    const raw = window.localStorage.getItem(ECONOMY_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_ECONOMY };
    }
    const parsed = JSON.parse(raw) as Partial<EconomyState>;
    const ownedPets: PetKind[] = Array.isArray(parsed.ownedPets)
      ? parsed.ownedPets.filter((p): p is PetKind => p === 'fluffyDog' || p === 'sphynxCat')
      : [];
    const activePet: PetKind | null =
      parsed.activePet === 'fluffyDog' || parsed.activePet === 'sphynxCat'
        ? parsed.activePet
        : ownedPets[0] ?? null;
    const fuel =
      typeof parsed.cloudFuelSec === 'number' ? Math.max(0, parsed.cloudFuelSec) : 0;
    return {
      coins: typeof parsed.coins === 'number' ? Math.max(0, parsed.coins) : 0,
      collectedIds: Array.isArray(parsed.collectedIds) ? parsed.collectedIds : [],
      owned: Array.isArray(parsed.owned) ? (parsed.owned as ShopItemId[]) : [],
      equipped:
        parsed.equipped && typeof parsed.equipped === 'object' ? parsed.equipped : {},
      classesPassed:
        typeof parsed.classesPassed === 'number' ? Math.max(0, parsed.classesPassed) : 0,
      classesFailed:
        typeof parsed.classesFailed === 'number' ? Math.max(0, parsed.classesFailed) : 0,
      rainbowHeartCups:
        typeof parsed.rainbowHeartCups === 'number'
          ? Math.max(0, parsed.rainbowHeartCups)
          : 0,
      ownedPets,
      activePet,
      petHiddenInBackpack: Boolean(parsed.petHiddenInBackpack),
      foodInventory:
        parsed.foodInventory && typeof parsed.foodInventory === 'object'
          ? parsed.foodInventory
          : {},
      playerHealth:
        typeof parsed.playerHealth === 'number'
          ? Math.max(0, Math.min(100, parsed.playerHealth))
          : 100,
      petHealth:
        typeof parsed.petHealth === 'number'
          ? Math.max(0, Math.min(100, parsed.petHealth))
          : 100,
      rewardCookies:
        typeof parsed.rewardCookies === 'number'
          ? Math.max(0, Math.floor(parsed.rewardCookies))
          : 0,
      cloudFuelSec: fuel,
      cloudActive: Boolean(parsed.cloudActive) && fuel > 0,
    };
  } catch {
    return { ...DEFAULT_ECONOMY };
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
  sessionConfig: GameSessionConfig;
  onUpdateSession: (next: GameSessionConfig) => void;
  existingOnlineClient?: OnlineRoomClient | null;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  sfxEnabled: boolean;
  hapticsEnabled: boolean;
  volume: number;
  resolution?: ResolutionTarget;
  onChangeResolution?: (res: ResolutionTarget) => void;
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

interface NameTagRuntime {
  sprite: THREE.Sprite;
  texture: THREE.CanvasTexture;
  material: THREE.SpriteMaterial;
  dispose: () => void;
}

function createNameTagSprite(text: string, bgColor = '#fff7fb', borderColor = '#d94884'): NameTagRuntime {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(12, 10, 232, 44, 14);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  ctx.fillStyle = borderColor === '#1f2029' ? '#1f2029' : '#8f2957';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 14), 128, 33);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, depthTest: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.75, 0.44, 1);
  sprite.position.set(0, 2.9, 0);
  sprite.renderOrder = 10;

  return {
    sprite,
    texture,
    material,
    dispose: () => {
      texture.dispose();
      material.dispose();
    },
  };
}

function createSleepZzzSprite(): NameTagRuntime {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 80;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 160, 80);
  ctx.fillStyle = '#fff9ff';
  ctx.strokeStyle = '#7b3fd9';
  ctx.lineWidth = 6;
  ctx.font = 'bold 42px "Pixelify Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText('zZz', 80, 42);
  ctx.fillText('zZz', 80, 42);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.25, 0.62, 1);
  sprite.position.set(0, 1.5, -0.35);
  sprite.visible = false;
  sprite.renderOrder = 12;

  return {
    sprite,
    texture,
    material,
    dispose: () => {
      texture.dispose();
      material.dispose();
    },
  };
}

const EMOTES_LIST: Array<{
  id: EmoteId;
  label: string;
  emoji: string;
  bubble: string;
  bg: string;
  border: string;
}> = [
  { id: 'saludo', label: 'Saludo', emoji: '👋', bubble: '👋 ¡Hola!', bg: '#fff2f8', border: '#e66ba0' },
  { id: 'adios', label: 'Adiós', emoji: '🙋', bubble: '🙋 ¡Adiós!', bg: '#eef7ff', border: '#4a98db' },
  { id: 'six_seven', label: 'Six Seven', emoji: '⚖️', bubble: '6️⃣7️⃣ Six Seven!', bg: '#fff8db', border: '#d99a1e' },
  { id: 'baile_feliz', label: 'Baile feliz', emoji: '💃', bubble: '💃 ¡Baile feliz!', bg: '#edfff3', border: '#33b567' },
  { id: 'burla', label: 'Burla', emoji: '😜', bubble: '😜 ¡Ñaca ñaca!', bg: '#fff0e6', border: '#e87838' },
  { id: 'sigueme', label: 'Sígueme', emoji: '👉', bubble: '👉 ¡Sígueme!', bg: '#f5eeff', border: '#8f59db' },
  { id: 'te_ganare', label: 'Te ganaré', emoji: '🏆', bubble: '🏆 ¡Te ganaré!', bg: '#fff2f2', border: '#de3e56' },
];

const EMOTE_META_MAP: Record<EmoteId, (typeof EMOTES_LIST)[number]> = EMOTES_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<EmoteId, (typeof EMOTES_LIST)[number]>
);

interface EmoteBubbleRuntime extends NameTagRuntime {
  setEmote: (emote: EmoteId | '' | null) => void;
}

function createEmoteBubbleSprite(): EmoteBubbleRuntime {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 76;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.05, 0.61, 1);
  sprite.position.set(0, 3.48, 0);
  sprite.visible = false;
  sprite.renderOrder = 14;

  let currentEmote: EmoteId | '' = '';

  const setEmote = (emote: EmoteId | '' | null) => {
    const next: EmoteId | '' = emote && EMOTE_META_MAP[emote] ? emote : '';
    if (next === currentEmote) return;
    currentEmote = next;
    if (!next) {
      sprite.visible = false;
      return;
    }
    const meta = EMOTE_META_MAP[next];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = meta.bg;
    ctx.beginPath();
    ctx.roundRect(10, 6, 236, 52, 16);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = meta.border;
    ctx.stroke();

    // Small comic speech tail
    ctx.fillStyle = meta.bg;
    ctx.beginPath();
    ctx.moveTo(116, 56);
    ctx.lineTo(128, 70);
    ctx.lineTo(140, 56);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(116, 58);
    ctx.lineTo(128, 70);
    ctx.lineTo(140, 58);
    ctx.stroke();

    ctx.fillStyle = '#331d2c';
    ctx.font = 'bold 23px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.bubble, 128, 33);

    texture.needsUpdate = true;
    sprite.visible = true;
  };

  return {
    sprite,
    texture,
    material,
    setEmote,
    dispose: () => {
      texture.dispose();
      material.dispose();
    },
  };
}

function animateCharacterRig(
  rig: NubelleRig,
  state: {
    isMoving: boolean;
    isSitting: boolean;
    isSliding: boolean;
    isLying?: boolean;
    isSleeping?: boolean;
    mirrorPoseTimer?: number;
    isClimbing?: boolean;
    seesawAngle?: number | null;
    punchTimer: number;
    reachTimer?: number;
    kickTimer?: number;
    emote?: EmoteId | null;
  },
  t: number,
  delta: number
) {
  rig.floatingHandGroup.position.y = 0.86 + Math.sin(t * 2.8) * 0.055;
  rig.tailGroup.rotation.y = Math.sin(t * (state.isMoving ? 6 : 2.6)) * 0.16;
  rig.starAccessory.rotation.z = Math.sin(t * 2.1) * 0.06;
  rig.updateColorShift?.(t);

  if (state.isLying) {
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.x,
      -Math.PI / 2,
      12,
      delta
    );
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.z,
      0,
      12,
      delta
    );
    rig.leftLegGroup.rotation.x = THREE.MathUtils.damp(
      rig.leftLegGroup.rotation.x,
      0.04,
      10,
      delta
    );
    rig.rightLegGroup.rotation.x = THREE.MathUtils.damp(
      rig.rightLegGroup.rotation.x,
      -0.04,
      10,
      delta
    );
    rig.leftArmGroup.rotation.x = THREE.MathUtils.damp(
      rig.leftArmGroup.rotation.x,
      -0.25,
      10,
      delta
    );
    rig.rightArmGroup.rotation.x = THREE.MathUtils.damp(
      rig.rightArmGroup.rotation.x,
      -0.25,
      10,
      delta
    );
    rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, 0, 10, delta);
    rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, 0, 10, delta);
    rig.headGroup.rotation.z = THREE.MathUtils.damp(
      rig.headGroup.rotation.z,
      state.isSleeping ? 0.15 : 0,
      8,
      delta
    );
    rig.bodyGroup.position.y = state.isSleeping
      ? 0.14 + Math.sin(t * 2.0) * 0.02
      : 0.14;
    return;
  }

  rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, 0, 10, delta);
  rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, 0, 10, delta);
  rig.headGroup.rotation.z = THREE.MathUtils.damp(
    rig.headGroup.rotation.z,
    0,
    10,
    delta
  );

  if (state.mirrorPoseTimer && state.mirrorPoseTimer > 0) {
    rig.leftLegGroup.rotation.x = THREE.MathUtils.damp(
      rig.leftLegGroup.rotation.x,
      0,
      10,
      delta
    );
    rig.rightLegGroup.rotation.x = THREE.MathUtils.damp(
      rig.rightLegGroup.rotation.x,
      0,
      10,
      delta
    );
    rig.leftArmGroup.rotation.x = THREE.MathUtils.damp(
      rig.leftArmGroup.rotation.x,
      -0.35,
      12,
      delta
    );
    rig.rightArmGroup.rotation.x = THREE.MathUtils.damp(
      rig.rightArmGroup.rotation.x,
      -2.35,
      14,
      delta
    );
    rig.rightArmGroup.rotation.z = 0.35 + Math.sin(t * 12) * 0.35;
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.x,
      0,
      10,
      delta
    );
    rig.bodyGroup.position.y = Math.abs(Math.sin(t * 7)) * 0.08;
    return;
  }

  const baseRightArmZ = rig.root.name === 'Nubelle' ? 0.28 : 0;
  rig.leftArmGroup.rotation.z = THREE.MathUtils.damp(
    rig.leftArmGroup.rotation.z,
    0,
    12,
    delta
  );
  rig.rightArmGroup.rotation.z = THREE.MathUtils.damp(
    rig.rightArmGroup.rotation.z,
    baseRightArmZ,
    12,
    delta
  );

  const canFullEmote =
    Boolean(state.emote) &&
    !state.isMoving &&
    !state.isSitting &&
    !state.isSliding &&
    !state.isClimbing &&
    (state.seesawAngle === null || state.seesawAngle === undefined) &&
    state.punchTimer <= 0 &&
    (!state.reachTimer || state.reachTimer <= 0);

  if (canFullEmote && state.emote) {
    const em = state.emote;
    rig.floatingHandGroup.position.z = THREE.MathUtils.damp(
      rig.floatingHandGroup.position.z,
      0.34,
      14,
      delta
    );
    rig.bodyGroup.rotation.y = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.y,
      0,
      12,
      delta
    );
    if (em === 'saludo') {
      rig.leftLegGroup.rotation.x = THREE.MathUtils.damp(rig.leftLegGroup.rotation.x, 0, 10, delta);
      rig.rightLegGroup.rotation.x = THREE.MathUtils.damp(rig.rightLegGroup.rotation.x, 0, 10, delta);
      rig.leftArmGroup.rotation.x = THREE.MathUtils.damp(rig.leftArmGroup.rotation.x, -0.18, 12, delta);
      rig.rightArmGroup.rotation.x = THREE.MathUtils.damp(rig.rightArmGroup.rotation.x, -2.52, 14, delta);
      rig.rightArmGroup.rotation.z = 0.42 + Math.sin(t * 11) * 0.36;
      rig.headGroup.rotation.z = Math.sin(t * 5.5) * 0.14;
      rig.floatingHandGroup.position.y = 1.24 + Math.sin(t * 11) * 0.12;
      rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, 0, 10, delta);
      rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, 0, 10, delta);
      rig.bodyGroup.position.y = Math.abs(Math.sin(t * 5.5)) * 0.05;
      return;
    } else if (em === 'adios') {
      rig.leftLegGroup.rotation.x = THREE.MathUtils.damp(rig.leftLegGroup.rotation.x, 0, 10, delta);
      rig.rightLegGroup.rotation.x = THREE.MathUtils.damp(rig.rightLegGroup.rotation.x, 0, 10, delta);
      rig.leftArmGroup.rotation.x = THREE.MathUtils.damp(rig.leftArmGroup.rotation.x, -0.14, 12, delta);
      rig.rightArmGroup.rotation.x = THREE.MathUtils.damp(rig.rightArmGroup.rotation.x, -2.7, 14, delta);
      rig.rightArmGroup.rotation.z = 0.48 + Math.sin(t * 7.5) * 0.46;
      rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, 0, 10, delta);
      rig.bodyGroup.rotation.z = Math.sin(t * 3.8) * 0.08;
      rig.headGroup.rotation.z = -0.1 + Math.sin(t * 3.8) * 0.09;
      rig.floatingHandGroup.position.y = 1.32 + Math.sin(t * 7.5) * 0.14;
      rig.bodyGroup.position.y = Math.sin(t * 3.8) * 0.03;
      return;
    } else if (em === 'six_seven') {
      const weigh = Math.sin(t * 10.5);
      rig.leftLegGroup.rotation.x = THREE.MathUtils.damp(rig.leftLegGroup.rotation.x, -0.08, 12, delta);
      rig.rightLegGroup.rotation.x = THREE.MathUtils.damp(rig.rightLegGroup.rotation.x, 0.08, 12, delta);
      rig.leftArmGroup.rotation.x = -1.28 + weigh * 0.48;
      rig.rightArmGroup.rotation.x = -1.28 - weigh * 0.48;
      rig.leftArmGroup.rotation.z = -0.22;
      rig.rightArmGroup.rotation.z = 0.22;
      rig.floatingHandGroup.position.y = 0.94 - weigh * 0.22;
      rig.floatingHandGroup.position.z = 0.48;
      rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, 0.06, 10, delta);
      rig.bodyGroup.rotation.z = weigh * 0.09;
      rig.headGroup.rotation.z = -weigh * 0.13;
      rig.bodyGroup.position.y = Math.abs(weigh) * 0.07;
      return;
    } else if (em === 'baile_feliz') {
      const beat = Math.sin(t * 13);
      const beatCos = Math.cos(t * 13);
      rig.leftLegGroup.rotation.x = beat * 0.48;
      rig.rightLegGroup.rotation.x = -beat * 0.48;
      rig.leftArmGroup.rotation.x = -1.35 + beatCos * 0.68;
      rig.rightArmGroup.rotation.x = -1.35 - beatCos * 0.68;
      rig.leftArmGroup.rotation.z = -0.34 + Math.sin(t * 6.5) * 0.18;
      rig.rightArmGroup.rotation.z = 0.34 - Math.sin(t * 6.5) * 0.18;
      rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, -0.05, 10, delta);
      rig.bodyGroup.rotation.z = Math.sin(t * 6.5) * 0.14;
      rig.headGroup.rotation.z = Math.sin(t * 6.5) * 0.16;
      rig.floatingHandGroup.position.y = 1.05 + Math.abs(beat) * 0.18;
      rig.bodyGroup.position.y = Math.abs(beat) * 0.14;
      return;
    } else if (em === 'burla') {
      const wag = Math.sin(t * 14);
      rig.leftLegGroup.rotation.x = THREE.MathUtils.damp(rig.leftLegGroup.rotation.x, 0.12, 10, delta);
      rig.rightLegGroup.rotation.x = THREE.MathUtils.damp(rig.rightLegGroup.rotation.x, -0.12, 10, delta);
      rig.leftArmGroup.rotation.x = -2.05 + wag * 0.22;
      rig.rightArmGroup.rotation.x = -2.05 - wag * 0.22;
      rig.leftArmGroup.rotation.z = -0.58 - Math.abs(Math.sin(t * 11)) * 0.26;
      rig.rightArmGroup.rotation.z = 0.58 + Math.abs(Math.sin(t * 11)) * 0.26;
      rig.bodyGroup.rotation.x = 0.16;
      rig.bodyGroup.rotation.z = Math.sin(t * 11) * 0.2;
      rig.headGroup.rotation.y = Math.sin(t * 13) * 0.34;
      rig.headGroup.rotation.z = Math.cos(t * 11) * 0.15;
      rig.bodyGroup.position.y = Math.abs(Math.sin(t * 11)) * 0.08;
      return;
    } else if (em === 'sigueme') {
      const beckon = Math.sin(t * 8.5) * 0.5 + 0.5;
      rig.leftLegGroup.rotation.x = THREE.MathUtils.damp(rig.leftLegGroup.rotation.x, 0, 10, delta);
      rig.rightLegGroup.rotation.x = THREE.MathUtils.damp(rig.rightLegGroup.rotation.x, 0, 10, delta);
      rig.leftArmGroup.rotation.x = THREE.MathUtils.damp(rig.leftArmGroup.rotation.x, -0.2, 10, delta);
      rig.rightArmGroup.rotation.x = -1.48 + beckon * 0.72;
      rig.rightArmGroup.rotation.z = 0.2;
      rig.floatingHandGroup.position.z = 0.62 - beckon * 0.32;
      rig.floatingHandGroup.position.y = 1.06 + Math.sin(t * 8.5) * 0.08;
      rig.bodyGroup.rotation.x = 0.08;
      rig.bodyGroup.rotation.y = -0.2 + Math.sin(t * 4.25) * 0.1;
      rig.bodyGroup.rotation.z = 0;
      rig.headGroup.rotation.z = 0.12;
      rig.bodyGroup.position.y = Math.sin(t * 4.25) * 0.03;
      return;
    } else if (em === 'te_ganare') {
      const pump = Math.abs(Math.sin(t * 9));
      rig.leftLegGroup.rotation.x = THREE.MathUtils.damp(rig.leftLegGroup.rotation.x, -0.15, 10, delta);
      rig.rightLegGroup.rotation.x = THREE.MathUtils.damp(rig.rightLegGroup.rotation.x, 0.15, 10, delta);
      rig.leftArmGroup.rotation.x = -2.05 + pump * 0.52;
      rig.rightArmGroup.rotation.x = -2.05 + pump * 0.52;
      rig.leftArmGroup.rotation.z = -0.44;
      rig.rightArmGroup.rotation.z = 0.44;
      rig.bodyGroup.rotation.x = -0.12;
      rig.bodyGroup.rotation.z = 0;
      rig.headGroup.rotation.x = Math.sin(t * 9) * 0.12;
      rig.floatingHandGroup.position.y = 1.12 + pump * 0.2;
      rig.bodyGroup.position.y = pump * 0.1;
      return;
    }
  }

  if (state.isSliding) {
    rig.leftLegGroup.rotation.x = THREE.MathUtils.damp(
      rig.leftLegGroup.rotation.x,
      -Math.PI * 0.46,
      14,
      delta
    );
    rig.rightLegGroup.rotation.x = THREE.MathUtils.damp(
      rig.rightLegGroup.rotation.x,
      -Math.PI * 0.46,
      14,
      delta
    );
    rig.leftArmGroup.rotation.x = THREE.MathUtils.damp(
      rig.leftArmGroup.rotation.x,
      -2.2 + Math.sin(t * 14) * 0.15,
      14,
      delta
    );
    rig.rightArmGroup.rotation.x = THREE.MathUtils.damp(
      rig.rightArmGroup.rotation.x,
      -2.2 - Math.sin(t * 14) * 0.15,
      14,
      delta
    );
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.x,
      -0.34,
      12,
      delta
    );
    rig.bodyGroup.position.y = 0;
  } else if (state.isClimbing) {
    const climbStride = Math.sin(t * 14) * 0.65;
    rig.leftLegGroup.rotation.x = climbStride;
    rig.rightLegGroup.rotation.x = -climbStride;
    rig.rightArmGroup.rotation.x = -climbStride * 0.85 - 0.5;
    rig.leftArmGroup.rotation.x = climbStride * 0.85 - 0.5;
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.x,
      0.16,
      12,
      delta
    );
    rig.bodyGroup.position.y = Math.abs(Math.sin(t * 14)) * 0.04;
  } else if (state.seesawAngle !== null && state.seesawAngle !== undefined) {
    const ang = state.seesawAngle;
    rig.leftLegGroup.rotation.x = THREE.MathUtils.damp(
      rig.leftLegGroup.rotation.x,
      -Math.PI * 0.45,
      12,
      delta
    );
    rig.rightLegGroup.rotation.x = THREE.MathUtils.damp(
      rig.rightLegGroup.rotation.x,
      -Math.PI * 0.45,
      12,
      delta
    );
    rig.leftArmGroup.rotation.x = THREE.MathUtils.damp(
      rig.leftArmGroup.rotation.x,
      -0.98 - ang * 0.4,
      12,
      delta
    );
    rig.rightArmGroup.rotation.x = THREE.MathUtils.damp(
      rig.rightArmGroup.rotation.x,
      -0.98 - ang * 0.4,
      12,
      delta
    );
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.z,
      -ang * 0.52,
      10,
      delta
    );
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.x,
      0.08,
      10,
      delta
    );
    rig.bodyGroup.position.y = Math.max(0, Math.sin(ang) * 0.04);
  } else if (state.isSitting) {
    rig.leftLegGroup.rotation.x = THREE.MathUtils.damp(
      rig.leftLegGroup.rotation.x,
      -Math.PI * 0.44 + Math.sin(t * 2.5) * 0.06,
      12,
      delta
    );
    rig.rightLegGroup.rotation.x = THREE.MathUtils.damp(
      rig.rightLegGroup.rotation.x,
      -Math.PI * 0.44 - Math.sin(t * 2.5) * 0.06,
      12,
      delta
    );
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.x,
      0,
      10,
      delta
    );
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.z,
      0,
      10,
      delta
    );
    rig.bodyGroup.position.y = Math.sin(t * 2.2) * 0.015;
  } else if (state.isMoving) {
    const stride = Math.sin(t * 11) * 0.55;
    rig.leftLegGroup.rotation.x = stride;
    rig.rightLegGroup.rotation.x = -stride;
    if (state.emote === 'saludo' || state.emote === 'adios' || state.emote === 'sigueme') {
      rig.rightArmGroup.rotation.x = state.emote === 'sigueme' ? -1.45 + Math.sin(t * 8.5) * 0.35 : -2.5;
      rig.rightArmGroup.rotation.z = 0.42 + Math.sin(t * 9) * 0.38;
    } else {
      rig.rightArmGroup.rotation.x = stride * 0.6;
    }
    rig.leftArmGroup.rotation.x = -stride * 0.5;
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.x,
      0,
      10,
      delta
    );
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.z,
      0,
      10,
      delta
    );
    rig.bodyGroup.position.y = Math.abs(Math.sin(t * 11)) * 0.05;
  } else {
    rig.leftLegGroup.rotation.x = THREE.MathUtils.damp(
      rig.leftLegGroup.rotation.x,
      0,
      10,
      delta
    );
    rig.rightLegGroup.rotation.x = THREE.MathUtils.damp(
      rig.rightLegGroup.rotation.x,
      0,
      10,
      delta
    );
    rig.rightArmGroup.rotation.x = THREE.MathUtils.damp(
      rig.rightArmGroup.rotation.x,
      0,
      10,
      delta
    );
    rig.leftArmGroup.rotation.x = THREE.MathUtils.damp(
      rig.leftArmGroup.rotation.x,
      0,
      10,
      delta
    );
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.x,
      0,
      10,
      delta
    );
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.z,
      0,
      10,
      delta
    );
    rig.bodyGroup.position.y = Math.sin(t * 2.2) * 0.02;
  }

  if (state.kickTimer && state.kickTimer > 0) {
    const kickSwing = Math.sin((1 - Math.min(1, state.kickTimer / 0.28)) * Math.PI);
    rig.rightLegGroup.rotation.x = -1.18 * kickSwing;
    rig.leftLegGroup.rotation.x = 0.24 * kickSwing;
    rig.bodyGroup.rotation.x = -0.14 * kickSwing;
  }

  if (state.punchTimer > 0) {
    const punchSwing = Math.sin((1 - state.punchTimer / 0.28) * Math.PI);
    rig.rightArmGroup.rotation.x = -1.78 * punchSwing;
    rig.floatingHandGroup.position.z = 0.34 + punchSwing * 0.56;
    rig.bodyGroup.rotation.y = -0.36 * punchSwing;
  } else if (state.reachTimer && state.reachTimer > 0) {
    rig.rightArmGroup.rotation.x = THREE.MathUtils.damp(
      rig.rightArmGroup.rotation.x,
      -1.36,
      16,
      delta
    );
    rig.floatingHandGroup.position.z = THREE.MathUtils.damp(
      rig.floatingHandGroup.position.z,
      0.66,
      16,
      delta
    );
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.x,
      0.16,
      12,
      delta
    );
    rig.bodyGroup.rotation.y = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.y,
      -0.14,
      12,
      delta
    );
  } else {
    rig.floatingHandGroup.position.z = THREE.MathUtils.damp(
      rig.floatingHandGroup.position.z,
      0.34,
      14,
      delta
    );
    rig.bodyGroup.rotation.y = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.y,
      0,
      14,
      delta
    );
  }
}

export const AcademyGame3D: React.FC<AcademyGame3DProps> = ({
  onBackHome,
  onOpenModelViewer,
  sessionConfig,
  onUpdateSession,
  existingOnlineClient = null,
  musicEnabled,
  onToggleMusic,
  sfxEnabled,
  hapticsEnabled,
  volume,
  resolution = 720,
  onChangeResolution,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const resolutionRef = useRef<ResolutionTarget>(resolution);
  const applyResolutionRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    resolutionRef.current = resolution;
    applyResolutionRef.current?.();
  }, [resolution]);

  const [selectedRaceTheme, setSelectedRaceTheme] = useState<KartTrackChoice>(
    sessionConfig.kartTrackTheme || 'random'
  );
  const selectedRaceThemeRef = useRef<KartTrackChoice>(
    sessionConfig.kartTrackTheme || 'random'
  );
  useEffect(() => {
    const nextTheme = sessionConfig.kartTrackTheme || 'random';
    setSelectedRaceTheme(nextTheme);
    selectedRaceThemeRef.current = nextTheme;
  }, [sessionConfig.kartTrackTheme]);
  const updateSelectedRaceTheme = (theme: KartTrackChoice) => {
    setSelectedRaceTheme(theme);
    selectedRaceThemeRef.current = theme;
  };

  // Turno Man live color-shift palette state (default Negro / Rojo)
  const [p1TurnoColor, setP1TurnoColor] = useState<TurnoColorModeId>(
    normalizeTurnoColorMode(sessionConfig.p1TurnoColor)
  );
  const p1TurnoColorRef = useRef<TurnoColorModeId>(
    normalizeTurnoColorMode(sessionConfig.p1TurnoColor)
  );
  const [p2TurnoColor, setP2TurnoColor] = useState<TurnoColorModeId>(
    normalizeTurnoColorMode(sessionConfig.p2TurnoColor)
  );
  const p2TurnoColorRef = useRef<TurnoColorModeId>(
    normalizeTurnoColorMode(sessionConfig.p2TurnoColor)
  );
  useEffect(() => {
    const c1 = normalizeTurnoColorMode(sessionConfig.p1TurnoColor);
    const c2 = normalizeTurnoColorMode(sessionConfig.p2TurnoColor);
    setP1TurnoColor(c1);
    p1TurnoColorRef.current = c1;
    setP2TurnoColor(c2);
    p2TurnoColorRef.current = c2;
    nubelleRigRef.current?.setColorMode?.(c1);
  }, [sessionConfig.p1TurnoColor, sessionConfig.p2TurnoColor]);

  // 2 Day Cycles (Tarde / Noche) & 4 Weathers (Soleado / Lluvia / Nieve / Tierra y Polvo)
  const [dayCycleHud, setDayCycleHud] = useState<{
    cycle: DayCycleId;
    weather: WeatherTypeId;
    inSchool: boolean;
    inHouse: boolean;
    isSleeping: boolean;
  }>({
    cycle: 'afternoon',
    weather: 'sunny',
    inSchool: false,
    inHouse: false,
    isSleeping: false,
  });
  const dayCycleRef = useRef<{
    cycle: DayCycleId;
    weather: WeatherTypeId;
    cycleTimer: number;
    weatherTimer: number;
    sleepAdvanceTimer: number;
  }>({
    cycle: 'afternoon',
    weather: 'sunny',
    cycleTimer: 0,
    weatherTimer: 0,
    sleepAdvanceTimer: 0,
  });

  const [zoneName, setZoneName] = useState('Patio Central');
  const [nearbyInteractive, setNearbyInteractive] = useState<{
    id: string;
    actionLabel: string;
  } | null>(null);
  const [nearbyInteractiveP2, setNearbyInteractiveP2] = useState<{
    id: string;
    actionLabel: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopTab, setShopTab] = useState<ShopTabId>('food');
  const [backpackOpen, setBackpackOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [minigamesOpen, setMinigamesOpen] = useState(false);
  const [mpModalOpen, setMpModalOpen] = useState(false);
  const [newPlayerJoinBanner, setNewPlayerJoinBanner] = useState<{
    name: string;
    character: CharacterId;
  } | null>(null);
  const newPlayerBannerTimerRef = useRef<number | null>(null);
  const [parkLobbyOpen, setParkLobbyOpen] = useState(false);
  const [parkSeatIndex, setParkSeatIndex] = useState<number>(-1);
  const [parkReady, setParkReady] = useState(false);
  const [parkSelectedGame, setParkSelectedGame] =
    useState<MultiplayerGameId>('jump_rope');
  const [parkBotCount, setParkBotCount] = useState<number>(0);
  const [parkStartPromptOpen, setParkStartPromptOpen] = useState(false);
  const [parkRemoteSeats, setParkRemoteSeats] = useState<
    Record<
      string,
      {
        name: string;
        character: CharacterId;
        seatIndex: number;
        ready: boolean;
        selectedGame: MultiplayerGameId;
        botCount: number;
      }
    >
  >({});
  const parkLobbyStateRef = useRef({
    seatIndex: -1,
    ready: false,
    selectedGame: 'jump_rope' as MultiplayerGameId,
    botCount: 0,
  });
  const parkBotCountRef = useRef(0);
  const parkBeepTimerRef = useRef(2.8);
  const triggerNewPlayerBanner = (name: string, character: CharacterId) => {
    setNewPlayerJoinBanner({ name, character });
    retroAudio.playNewPlayerJoinFanfare(
      settingsRef.current.sfxEnabled,
      settingsRef.current.volume
    );
    triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 32);
    if (newPlayerBannerTimerRef.current !== null) {
      window.clearTimeout(newPlayerBannerTimerRef.current);
    }
    newPlayerBannerTimerRef.current = window.setTimeout(() => {
      setNewPlayerJoinBanner(null);
      newPlayerBannerTimerRef.current = null;
    }, 4200);
  };
  const [healthHud, setHealthHud] = useState({
    player: 100,
    pet: 100,
    cloudFuel: 0,
    cloudActive: false,
    regenActive: false,
  });
  const petActionQueueRef = useRef<Array<'pet' | 'play'>>([]);
  const soloAiActiveRef = useRef(false);
  const playerHealthRef = useRef(100);
  const petHealthRef = useRef(100);
  const cookieRegenPoolRef = useRef(0);
  const cloudFuelSecRef = useRef(0);
  const cloudActiveRef = useRef(false);
  const [playerMapPos, setPlayerMapPos] = useState({ x: -19.0, z: 4.2 });
  const [isSitting, setIsSitting] = useState(false);
  const [isLying, setIsLying] = useState(false);
  const [isSleeping, setIsSleeping] = useState(false);
  const [inMirror, setInMirror] = useState(false);
  const [ridingSeesaw, setRidingSeesaw] = useState(false);
  const [isSittingP2, setIsSittingP2] = useState(false);
  const [isLyingP2, setIsLyingP2] = useState(false);
  const [isSleepingP2, setIsSleepingP2] = useState(false);
  const [inMirrorP2, setInMirrorP2] = useState(false);
  const [ridingSeesawP2, setRidingSeesawP2] = useState(false);
  const [brokenCount, setBrokenCount] = useState(0);
  const [economy, setEconomy] = useState<EconomyState>(() => loadEconomyState());
  const [totalMapCoins, setTotalMapCoins] = useState(34);

  // Timed Power-Ups HUD
  const [powerUpHud, setPowerUpHud] = useState<{
    highJump: number;
    superSpeed: number;
    tinyMode: number;
    cloudFloat: number;
  }>({ highJump: 0, superSpeed: 0, tinyMode: 0, cloudFloat: 0 });
  const powerUpsRef = useRef<{
    highJump: number;
    superSpeed: number;
    tinyMode: number;
    cloudFloat: number;
  }>({ highJump: 0, superSpeed: 0, tinyMode: 0, cloudFloat: 0 });
  const cloudHoldRef = useRef(false);
  const cloudHoldP2Ref = useRef(false);
  const wandSheepCdRef = useRef(0);
  const wandSheepSpellQueuedRef = useRef(false);
  const [wandSheepCdHud, setWandSheepCdHud] = useState(0);
  const parkourCheckpointRef = useRef<{ maxIdx: number; cooldown: number }>({
    maxIdx: -1,
    cooldown: 0,
  });
  const [inParkourHud, setInParkourHud] = useState(false);
  const [slapCdHud, setSlapCdHud] = useState(0);
  const slapQueuedRef = useRef(false);
  const slapStateRef = useRef<{
    p1Timer: number;
    p1Cd: number;
    p1KnockTimer: number;
    p1KnockVx: number;
    p1KnockVz: number;
    p2KnockTimer: number;
    p2KnockVx: number;
    p2KnockVz: number;
    slipVx: number;
    slipVz: number;
    wasOnWater: boolean;
    wasOnWaterP2: boolean;
    hazardCd: number;
    hazardCdP2: number;
    lastHudCd: number;
    lastInPk: boolean;
  }>({
    p1Timer: 0,
    p1Cd: 0,
    p1KnockTimer: 0,
    p1KnockVx: 0,
    p1KnockVz: 0,
    p2KnockTimer: 0,
    p2KnockVx: 0,
    p2KnockVz: 0,
    slipVx: 0,
    slipVz: 0,
    wasOnWater: false,
    wasOnWaterP2: false,
    hazardCd: 0,
    hazardCdP2: 0,
    lastHudCd: -1,
    lastInPk: false,
  });

  // Classroom Minigame Lock State
  const [lockedClassRoom, setLockedClassRoom] = useState<{
    roomId: string;
    roomName: string;
    subject: ClassSubject;
  } | null>(null);
  const [classModalOpen, setClassModalOpen] = useState(false);
  const lockedClassRef = useRef<{
    roomId: string;
    roomName: string;
    subject: ClassSubject;
  } | null>(null);
  const justPassedRoomRef = useRef<string | null>(null);
  const standUpP1QueuedRef = useRef(false);

  // Prefect Detention State
  const [detentionHud, setDetentionHud] = useState<{
    active: boolean;
    secondsLeft: number;
    canExit: boolean;
  }>({ active: false, secondsLeft: 0, canExit: false });
  const detentionRef = useRef<{
    active: boolean;
    lockedTimer: number;
    pendingFine: boolean;
    actorIsP1: boolean;
  }>({ active: false, lockedTimer: 0, pendingFine: false, actorIsP1: true });

  const [questHud, setQuestHud] = useState<{
    active: boolean;
    collected: number;
    total: number;
    distMeters: number;
  }>({ active: false, collected: 0, total: 20, distMeters: 0 });
  const questStartQueueRef = useRef<PowerUpQuestKind | null>(null);

  // Multiplayer Window Duel & Giant Apple Prize State
  const [giantApples, setGiantApples] = useState<{ p1: number; p2: number }>({
    p1: 0,
    p2: 0,
  });
  const [nearbyDuelTarget, setNearbyDuelTarget] = useState<{
    id: string;
    name: string;
    isLocal: boolean;
  } | null>(null);
  const [talkModalTarget, setTalkModalTarget] = useState<{
    id: string;
    name: string;
    isLocal: boolean;
  } | null>(null);
  const [incomingDuelInvite, setIncomingDuelInvite] = useState<{
    fromId: string;
    fromName: string;
  } | null>(null);
  const [duelWeaponChoice, setDuelWeaponChoice] =
    useState<WindowDuelWeaponId>('mazo');
  const [duelWinner, setDuelWinner] = useState<{
    winnerName: string;
    iWon: boolean;
    reason: string;
    opponentName: string;
    opponentId: string;
    isLocal: boolean;
    standings: Array<{
      id: string;
      name: string;
      score: number;
      arrested: boolean;
      weapon: WindowDuelWeaponId;
      isSelf?: boolean;
    }>;
  } | null>(null);
  const [duelHud, setDuelHud] = useState<{
    active: boolean;
    phase: 'weapon_select' | 'countdown' | 'playing' | 'ended';
    countdown: number;
    ahoraBanner: boolean;
    timeLeft: number;
    p1Score: number;
    p2Score: number;
    opponentName: string;
    weapon: WindowDuelWeaponId;
    policePhase: PolicePhase;
    policeSecLeft: number;
    neighborAlert: number;
    p1Slowed: boolean;
    p1StinkyAmmo: number;
    p1Arrested: boolean;
    spectating: boolean;
    nearRoofDog: boolean;
    scores: Array<{
      id: string;
      name: string;
      score: number;
      arrested: boolean;
      weapon: WindowDuelWeaponId;
      isSelf?: boolean;
    }>;
  }>({
    active: false,
    phase: 'weapon_select',
    countdown: 3,
    ahoraBanner: false,
    timeLeft: 0,
    p1Score: 0,
    p2Score: 0,
    opponentName: '',
    weapon: 'mazo',
    policePhase: 'clear',
    policeSecLeft: 0,
    neighborAlert: 0,
    p1Slowed: false,
    p1StinkyAmmo: 0,
    p1Arrested: false,
    spectating: false,
    nearRoofDog: false,
    scores: [],
  });
  const duelRef = useRef<{
    active: boolean;
    phase: 'weapon_select' | 'countdown' | 'playing' | 'ended';
    countdown: number;
    countdownAccum: number;
    ahoraTimer: number;
    timeLeft: number;
    p1Score: number;
    p2Score: number;
    bot0Score: number;
    bot1Score: number;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
    isSolo: boolean;
    p1Weapon: WindowDuelWeaponId;
    p2Weapon: WindowDuelWeaponId;
    bot0Weapon: WindowDuelWeaponId;
    bot1Weapon: WindowDuelWeaponId;
    remoteWeapons: Record<string, WindowDuelWeaponId>;
    p1Arrested: boolean;
    p2Arrested: boolean;
    bot0Arrested: boolean;
    bot1Arrested: boolean;
    remoteArrested: Record<string, boolean>;
    remoteScores: Record<string, number>;
    p1SlowTimer: number;
    p2SlowTimer: number;
    bot0SlowTimer: number;
    bot1SlowTimer: number;
    p1StinkyAmmo: number;
    p2StinkyAmmo: number;
    bot0StinkyAmmo: number;
    bot1StinkyAmmo: number;
    policePhase: PolicePhase;
    policeTimer: number;
    policeCooldown: number;
    neighborAlert: number;
    spectating: boolean;
    spectatorRoofSlot: number;
    bot0Active: boolean;
    bot1Active: boolean;
    bot0X: number;
    bot0Y: number;
    bot0Z: number;
    bot0Yaw: number;
    bot0PunchTimer: number;
    bot0DecisionTimer: number;
    bot1X: number;
    bot1Y: number;
    bot1Z: number;
    bot1Yaw: number;
    bot1PunchTimer: number;
    bot1DecisionTimer: number;
    hudSyncAccum: number;
  }>({
    active: false,
    phase: 'weapon_select',
    countdown: 3,
    countdownAccum: 0,
    ahoraTimer: 0,
    timeLeft: 0,
    p1Score: 0,
    p2Score: 0,
    bot0Score: 0,
    bot1Score: 0,
    opponentId: '',
    opponentName: '',
    isLocal: false,
    isSolo: false,
    p1Weapon: 'mazo',
    p2Weapon: 'manzana',
    bot0Weapon: 'escoba',
    bot1Weapon: 'corazon',
    remoteWeapons: {},
    p1Arrested: false,
    p2Arrested: false,
    bot0Arrested: false,
    bot1Arrested: false,
    remoteArrested: {},
    remoteScores: {},
    p1SlowTimer: 0,
    p2SlowTimer: 0,
    bot0SlowTimer: 0,
    bot1SlowTimer: 0,
    p1StinkyAmmo: 0,
    p2StinkyAmmo: 0,
    bot0StinkyAmmo: 0,
    bot1StinkyAmmo: 0,
    policePhase: 'clear',
    policeTimer: 0,
    policeCooldown: 12,
    neighborAlert: 0,
    spectating: false,
    spectatorRoofSlot: 0,
    bot0Active: false,
    bot1Active: false,
    bot0X: WINDOW_DUEL_ARENA.cx,
    bot0Y: 0,
    bot0Z: WINDOW_DUEL_ARENA.cz,
    bot0Yaw: 0,
    bot0PunchTimer: 0,
    bot0DecisionTimer: 0,
    bot1X: WINDOW_DUEL_ARENA.cx,
    bot1Y: 0,
    bot1Z: WINDOW_DUEL_ARENA.cz,
    bot1Yaw: 0,
    bot1PunchTimer: 0,
    bot1DecisionTimer: 0,
    hudSyncAccum: 0,
  });
  const localDuelStartQueueRef = useRef<{ opponentName: string } | null>(null);
  const duelWeaponPickQueueRef = useRef<WindowDuelWeaponId | null>(null);
  const duelStinkyQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const duelPetDogQueueRef = useRef(false);
  const duelStopQueueRef = useRef(false);
  const appleThrowQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const appleEatBurstQueueRef = useRef<Array<{ isP1: boolean }>>([]);

  // Lanzamiento de Manzanotas (10-hit match with rainbow trail + exclusive Slash & Side-Jump)
  const [manzanotasHud, setManzanotasHud] = useState<{
    active: boolean;
    p1Score: number;
    p2Score: number;
    targetScore: number;
    opponentName: string;
    throwCd: number;
    slashCd: number;
    dodgeCd: number;
    p2ThrowCd: number;
    p2SlashCd: number;
    p2DodgeCd: number;
    shieldActive?: boolean;
    sprintLeft?: number;
    aimFps?: boolean;
    p1Hp?: number;
    p2Hp?: number;
  }>({
    active: false,
    p1Score: 0,
    p2Score: 0,
    targetScore: 10,
    opponentName: '',
    throwCd: 0,
    slashCd: 0,
    dodgeCd: 0,
    p2ThrowCd: 0,
    p2SlashCd: 0,
    p2DodgeCd: 0,
    shieldActive: false,
    sprintLeft: 0,
    aimFps: false,
    p1Hp: 100,
    p2Hp: 100,
  });
  const [incomingManzanotasInvite, setIncomingManzanotasInvite] = useState<{
    fromId: string;
    fromName: string;
  } | null>(null);
  const [manzanotasWinner, setManzanotasWinner] = useState<{
    winnerName: string;
    iWon: boolean;
    p1Score: number;
    p2Score: number;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
  } | null>(null);
  const manzanotasRef = useRef<{
    active: boolean;
    p1Score: number;
    p2Score: number;
    targetScore: number;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
    p1ThrowCd: number;
    p1SlashCd: number;
    p1DodgeCd: number;
    p2ThrowCd: number;
    p2SlashCd: number;
    p2DodgeCd: number;
    p1DodgeDir: number;
    p2DodgeDir: number;
    autoInvitedOnline: boolean;
    p1ShieldActive?: boolean;
    p2ShieldActive?: boolean;
    p1SprintTimer?: number;
    p1AimFps?: boolean;
    p1Hp?: number;
    p2Hp?: number;
    clouds?: Array<{ x: number; y: number; z: number; life: number; ownerIsP1: boolean; mesh: THREE.Group }>;
  }>({
    active: false,
    p1Score: 0,
    p2Score: 0,
    targetScore: 10,
    opponentId: '',
    opponentName: '',
    isLocal: false,
    p1ThrowCd: 0,
    p1SlashCd: 0,
    p1DodgeCd: 0,
    p2ThrowCd: 0,
    p2SlashCd: 0,
    p2DodgeCd: 0,
    p1DodgeDir: 1,
    p2DodgeDir: 1,
    autoInvitedOnline: false,
    p1ShieldActive: false,
    p2ShieldActive: false,
    p1SprintTimer: 0,
    p1AimFps: false,
    p1Hp: 100,
    p2Hp: 100,
    clouds: [],
  });
  const manzanotasStartQueueRef = useRef<{ opponentName: string } | null>(null);
  const manzanotasThrowQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const slashQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const dodgeQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const manzanotasShieldToggleRef = useRef(false);
  const manzanotasSprintQueueRef = useRef(false);
  const manzanotasAimToggleRef = useRef(false);

  // 1. Salta la Cuerda (Bosque Oscuro · Mejor de 3)
  const [jumpRopeHud, setJumpRopeHud] = useState<{
    active: boolean;
    phase: 'countdown' | 'playing';
    countdown: number;
    round: number;
    p1Wins: number;
    p2Wins: number;
    level: number;
    survivedSec: number;
    opponentName: string;
  }>({
    active: false,
    phase: 'countdown',
    countdown: 3,
    round: 1,
    p1Wins: 0,
    p2Wins: 0,
    level: 1,
    survivedSec: 0,
    opponentName: '',
  });
  const [incomingRopeInvite, setIncomingRopeInvite] = useState<{
    fromId: string;
    fromName: string;
  } | null>(null);
  const [jumpRopeWinner, setJumpRopeWinner] = useState<{
    winnerName: string;
    loserName: string;
    iWon: boolean;
    p1Wins: number;
    p2Wins: number;
    totalRounds: number;
    level: number;
    survivedSec: number;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
  } | null>(null);
  const jumpRopeRef = useRef<{
    active: boolean;
    phase: 'idle' | 'countdown' | 'playing' | 'launching';
    countdown: number;
    round: number;
    p1Wins: number;
    p2Wins: number;
    localIsP1: boolean;
    ropeAngle: number;
    level: number;
    radPerSec: number;
    speedTimer: number;
    survivedSec: number;
    laughTimer: number;
    hitSent: boolean;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
    autoInvitedOnline: boolean;
  }>({
    active: false,
    phase: 'idle',
    countdown: 3,
    round: 1,
    p1Wins: 0,
    p2Wins: 0,
    localIsP1: true,
    ropeAngle: 0,
    level: 1,
    radPerSec: 3.1,
    speedTimer: 0,
    survivedSec: 0,
    laughTimer: 0,
    hitSent: false,
    opponentId: '',
    opponentName: '',
    isLocal: false,
    autoInvitedOnline: false,
  });
  const ropeLaunchRef = useRef<{
    active: boolean;
    timer: number;
    actorIsP1: boolean;
    vx: number;
    vy: number;
    vz: number;
    trailAccum: number;
    winnerName: string;
    p1Won: boolean;
    level: number;
    survivedSec: number;
    opponentName: string;
  } | null>(null);
  const ropeStartQueueRef = useRef<{ opponentName: string } | null>(null);

  // 2. Juego de Carreras (Copa Corazón Arcoíris · 3 Pistas Seguidas)
  const [kartRaceHud, setKartRaceHud] = useState<{
    active: boolean;
    phase: 'countdown' | 'racing';
    countdown: number;
    p1Lap: number;
    p2Lap: number;
    targetLaps: number;
    p1Apples: number;
    p2Apples: number;
    p1GiantPurple: boolean;
    p2GiantPurple: boolean;
    p1Shields: number;
    p2Shields: number;
    p1ShieldActive: boolean;
    p2ShieldActive: boolean;
    p1HasRotten: boolean;
    p2HasRotten: boolean;
    p1HasMissile: boolean;
    p2HasMissile: boolean;
    p1MissileActive: boolean;
    p2MissileActive: boolean;
    p1Rank: number;
    p2Rank: number;
    p1TurboCd: number;
    p2TurboCd: number;
    p1TurboActive: boolean;
    p2TurboActive: boolean;
    p1Spinning: boolean;
    p2Spinning: boolean;
    opponentName: string;
    trackTheme: KartTrackTheme;
    trackChoice: KartTrackChoice;
    seriesIndex: number;
    totalTracks: number;
    p1Wins: number;
    p2Wins: number;
  }>({
    active: false,
    phase: 'countdown',
    countdown: 3,
    p1Lap: 1,
    p2Lap: 1,
    targetLaps: 3,
    p1Apples: 0,
    p2Apples: 0,
    p1GiantPurple: false,
    p2GiantPurple: false,
    p1Shields: 0,
    p2Shields: 0,
    p1ShieldActive: false,
    p2ShieldActive: false,
    p1HasRotten: false,
    p2HasRotten: false,
    p1HasMissile: false,
    p2HasMissile: false,
    p1MissileActive: false,
    p2MissileActive: false,
    p1Rank: 1,
    p2Rank: 2,
    p1TurboCd: 0,
    p2TurboCd: 0,
    p1TurboActive: false,
    p2TurboActive: false,
    p1Spinning: false,
    p2Spinning: false,
    opponentName: '',
    trackTheme: 'volcano',
    trackChoice: 'volcano',
    seriesIndex: 0,
    totalTracks: 3,
    p1Wins: 0,
    p2Wins: 0,
  });
  const [incomingRaceInvite, setIncomingRaceInvite] = useState<{
    fromId: string;
    fromName: string;
    trackTheme: KartTrackChoice;
  } | null>(null);
  const [incomingEquilibrionInvite, setIncomingEquilibrionInvite] = useState<{
    fromId: string;
    fromName: string;
  } | null>(null);
  const [kartTrackBreakModal, setKartTrackBreakModal] = useState<{
    trackWinnerName: string;
    finishedTrack: KartTrackTheme;
    nextTrackTheme: KartTrackTheme;
    seriesIndex: number;
    totalTracks: number;
    seriesWins: Record<string, number>;
    seriesHistory: Array<{
      track: KartTrackTheme;
      winnerId: string;
      winnerName: string;
    }>;
    participantNames: Record<string, string>;
    countdown: number;
    isLocal: boolean;
  } | null>(null);
  const [kartRaceWinner, setKartRaceWinner] = useState<{
    winnerName: string;
    iWon: boolean;
    p1Lap: number;
    p2Lap: number;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
    trackTheme: KartTrackChoice;
    seriesWins?: Record<string, number>;
    seriesHistory?: Array<{
      track: KartTrackTheme;
      winnerId: string;
      winnerName: string;
    }>;
    isGrandPrixCup?: boolean;
    totalTracks?: number;
    participantNames?: Record<string, string>;
    p1Wins?: number;
    p2Wins?: number;
  } | null>(null);
  const kartRaceRef = useRef<{
    active: boolean;
    phase: 'idle' | 'countdown' | 'racing';
    countdown: number;
    targetLaps: number;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
    autoInvitedOnline: boolean;
    trackTheme: KartTrackTheme;
    trackChoice: KartTrackChoice;
    trackSequence: KartTrackTheme[];
    seriesIndex: number;
    totalTracks: number;
    seriesWins: Record<string, number>;
    seriesHistory: Array<{
      track: KartTrackTheme;
      winnerId: string;
      winnerName: string;
    }>;
    participantIds: string[];
    participantNames: Record<string, string>;
    remoteKarts: Record<
      string,
      {
        x: number;
        z: number;
        yaw: number;
        speed: number;
        turboTimer: number;
        turboCd: number;
        spinTimer: number;
        spinAccum: number;
        lap: number;
        maxCheckT: number;
        applesLeft: number;
        hasGiantPurple: boolean;
        shieldsLeft: number;
        shieldTimer: number;
        missileTimer: number;
        hasRottenTomato: boolean;
        hasMissileTomato: boolean;
        appleCd: number;
        rottenHintCd: number;
        missileHintCd: number;
        stopTimer?: number;
        purpleJellyTimer?: number;
        purpleJellyTrailAccum?: number;
      }
    >;
    p1: {
      x: number;
      z: number;
      yaw: number;
      speed: number;
      turboTimer: number;
      turboCd: number;
      spinTimer: number;
      spinAccum: number;
      lap: number;
      maxCheckT: number;
      applesLeft: number;
      hasGiantPurple: boolean;
      shieldsLeft: number;
      shieldTimer: number;
      missileTimer: number;
      hasRottenTomato: boolean;
      hasMissileTomato: boolean;
      appleCd: number;
      rottenHintCd: number;
      missileHintCd: number;
      stopTimer?: number;
      purpleJellyTimer?: number;
      purpleJellyTrailAccum?: number;
    };
    p2: {
      x: number;
      z: number;
      yaw: number;
      speed: number;
      turboTimer: number;
      turboCd: number;
      spinTimer: number;
      spinAccum: number;
      lap: number;
      maxCheckT: number;
      applesLeft: number;
      hasGiantPurple: boolean;
      shieldsLeft: number;
      shieldTimer: number;
      missileTimer: number;
      hasRottenTomato: boolean;
      hasMissileTomato: boolean;
      appleCd: number;
      rottenHintCd: number;
      missileHintCd: number;
      stopTimer?: number;
      purpleJellyTimer?: number;
      purpleJellyTrailAccum?: number;
    };
  }>({
    active: false,
    phase: 'idle',
    countdown: 3,
    targetLaps: 3,
    opponentId: '',
    opponentName: '',
    isLocal: false,
    autoInvitedOnline: false,
    trackTheme: 'volcano',
    trackChoice: 'volcano',
    trackSequence: ['volcano', 'ocean', 'dessert'],
    seriesIndex: 0,
    totalTracks: 3,
    seriesWins: {},
    seriesHistory: [],
    participantIds: [],
    participantNames: {},
    remoteKarts: {},
    p1: {
      x: 0,
      z: 0,
      yaw: 0,
      speed: 0,
      turboTimer: 0,
      turboCd: 0,
      spinTimer: 0,
      spinAccum: 0,
      lap: 1,
      maxCheckT: 0,
      applesLeft: 0,
      hasGiantPurple: false,
      shieldsLeft: 0,
      shieldTimer: 0,
      missileTimer: 0,
      hasRottenTomato: false,
      hasMissileTomato: false,
      appleCd: 0,
      rottenHintCd: 0,
      missileHintCd: 0,
    },
    p2: {
      x: 0,
      z: 0,
      yaw: 0,
      speed: 0,
      turboTimer: 0,
      turboCd: 0,
      spinTimer: 0,
      spinAccum: 0,
      lap: 1,
      maxCheckT: 0,
      applesLeft: 0,
      hasGiantPurple: false,
      shieldsLeft: 0,
      shieldTimer: 0,
      missileTimer: 0,
      hasRottenTomato: false,
      hasMissileTomato: false,
      appleCd: 0,
      rottenHintCd: 0,
      missileHintCd: 0,
    },
  });
  const raceStartQueueRef = useRef<{
    opponentName: string;
    challengerSlot?: boolean;
    opponentId?: string;
    isLocal: boolean;
    alreadyCountdown?: boolean;
    trackTheme?: KartTrackChoice;
    trackSequence?: KartTrackTheme[];
    participantIds?: string[];
    participantNames?: Record<string, string>;
  } | null>(null);
  const kartNextTrackQueueRef = useRef<{
    nextTrackTheme: KartTrackTheme;
    seriesIndex: number;
    countdownSec: number;
    seriesWins: Record<string, number>;
    seriesHistory: Array<{
      track: KartTrackTheme;
      winnerId: string;
      winnerName: string;
    }>;
  } | null>(null);
  const raceTurboQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const raceAppleQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const raceShieldQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const raceRottenQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const raceMissileQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const rottenDropQueueRef = useRef<
    Array<{ hazardId: string; ownerId: string; ownerName: string; x: number; z: number }>
  >([]);
  const rottenClearQueueRef = useRef<Array<{ hazardId: string }>>([]);

  // 3. Encontrar el Conejo de Peluche (Salón con Muebles)
  const [findRabbitHud, setFindRabbitHud] = useState<{
    active: boolean;
    p1Score: number;
    p2Score: number;
    targetScore: number;
    opponentName: string;
    nearP1: boolean;
    nearP2: boolean;
  }>({
    active: false,
    p1Score: 0,
    p2Score: 0,
    targetScore: 3,
    opponentName: '',
    nearP1: false,
    nearP2: false,
  });
  const [incomingRabbitInvite, setIncomingRabbitInvite] = useState<{
    fromId: string;
    fromName: string;
  } | null>(null);
  const [findRabbitWinner, setFindRabbitWinner] = useState<{
    winnerName: string;
    iWon: boolean;
    p1Score: number;
    p2Score: number;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
  } | null>(null);
  const findRabbitRef = useRef<{
    active: boolean;
    p1Score: number;
    p2Score: number;
    targetScore: number;
    spotIndex: number;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
    autoInvitedOnline: boolean;
  }>({
    active: false,
    p1Score: 0,
    p2Score: 0,
    targetScore: 3,
    spotIndex: 0,
    opponentId: '',
    opponentName: '',
    isLocal: false,
    autoInvitedOnline: false,
  });
  const rabbitStartQueueRef = useRef<{
    opponentName: string;
    opponentId?: string;
    spotIndex?: number;
    isLocal: boolean;
  } | null>(null);
  const rabbitClaimQueueRef = useRef<Array<{ isP1: boolean }>>([]);

  // 4. El Piso es Lava (Cancha de Fútbol Arcoíris + Ruleta de Colores)
  const [floorLavaHud, setFloorLavaHud] = useState<{
    active: boolean;
    phase: 'countdown' | 'white' | 'seek' | 'lava';
    countdown: number;
    round: number;
    targetColor: number;
    timeLeft: number;
    opponentName: string;
    rouletteIdx: number;
  }>({
    active: false,
    phase: 'countdown',
    countdown: 3,
    round: 1,
    targetColor: 0,
    timeLeft: 0,
    opponentName: '',
    rouletteIdx: 0,
  });
  const [incomingLavaInvite, setIncomingLavaInvite] = useState<{
    fromId: string;
    fromName: string;
  } | null>(null);
  const [floorLavaWinner, setFloorLavaWinner] = useState<{
    winnerName: string;
    iWon: boolean;
    round: number;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
  } | null>(null);
  const [lavaPainFlash, setLavaPainFlash] = useState(false);
  const floorLavaRef = useRef<{
    active: boolean;
    phase: 'idle' | 'countdown' | 'white' | 'seek' | 'lava';
    countdown: number;
    round: number;
    targetColor: number;
    boardColors: number[];
    phaseTimer: number;
    rouletteAccum: number;
    rouletteIdx: number;
    burnSent: boolean;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
    autoInvitedOnline: boolean;
  }>({
    active: false,
    phase: 'idle',
    countdown: 3,
    round: 1,
    targetColor: 0,
    boardColors: [],
    phaseTimer: 0,
    rouletteAccum: 0,
    rouletteIdx: 0,
    burnSent: false,
    opponentId: '',
    opponentName: '',
    isLocal: false,
    autoInvitedOnline: false,
  });
  const lavaStartQueueRef = useRef<{
    opponentName: string;
    opponentId?: string;
    isLocal: boolean;
  } | null>(null);

  // 5. Míniminijuego (Enanismo + Scream Gigante con Pies Crecientes + Jugo de Tomate)
  const [miniScreamRoleChoice, setMiniScreamRoleChoice] = useState<'survivor' | 'scream'>('survivor');
  const [miniScreamHud, setMiniScreamHud] = useState<{
    active: boolean;
    phase: 'countdown' | 'playing';
    countdown: number;
    footTier: number;
    nextGrowSec: number;
    p1Stomps: number;
    p2Stomps: number;
    opponentName: string;
    playerIsScream: boolean;
    survivorHp: number;
    timeLeft: number;
    pisotonCd: number;
    pisotonPhase: 'none' | 'windup' | 'slam' | 'stuck';
    pisotonBanner: boolean;
    mimicActive: boolean;
    leapCd: number;
    stunCharges: number;
    giantTomatoes: number;
    screamStunned: boolean;
    nearSparkle: boolean;
  }>({
    active: false,
    phase: 'countdown',
    countdown: 3,
    footTier: 0,
    nextGrowSec: 10,
    p1Stomps: 0,
    p2Stomps: 0,
    opponentName: '',
    playerIsScream: false,
    survivorHp: 100,
    timeLeft: 60,
    pisotonCd: 0,
    pisotonPhase: 'none',
    pisotonBanner: false,
    mimicActive: false,
    leapCd: 0,
    stunCharges: 0,
    giantTomatoes: 0,
    screamStunned: false,
    nearSparkle: false,
  });
  const [incomingMiniInvite, setIncomingMiniInvite] = useState<{
    fromId: string;
    fromName: string;
  } | null>(null);
  const [miniScreamWinner, setMiniScreamWinner] = useState<{
    winnerName: string;
    iWon: boolean;
    p1Stomps: number;
    p2Stomps: number;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
    reasonText?: string;
  } | null>(null);
  const [tomatoSplashFlash, setTomatoSplashFlash] = useState(false);
  const miniScreamRef = useRef<{
    active: boolean;
    phase: 'idle' | 'countdown' | 'playing';
    countdown: number;
    footTier: number;
    growTimer: number;
    giantX: number;
    giantZ: number;
    giantYaw: number;
    targetGiantX: number;
    targetGiantZ: number;
    targetGiantYaw: number;
    targetFootTier: number;
    giantMoving: boolean;
    p1Stomps: number;
    p2Stomps: number;
    p1Invuln: number;
    p2Invuln: number;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
    autoInvitedOnline: boolean;
    playerIsScream: boolean;
    survivorHp: number;
    timeLeft: number;
    pisotonPhase: 'none' | 'windup' | 'slam' | 'stuck';
    pisotonTimer: number;
    pisotonCd: number;
    pisotonTargetX: number;
    pisotonTargetZ: number;
    mimicActive: boolean;
    leapCd: number;
    leapTimer: number;
    leapVx: number;
    leapVz: number;
    survivorMaskTimer: number;
    stunTimer: number;
    stunCharges: number;
    giantTomatoes: number;
    craters: Array<{ x: number; z: number; r: number }>;
  }>({
    active: false,
    phase: 'idle',
    countdown: 3,
    footTier: 0,
    growTimer: 0,
    giantX: SOCCER_FIELD.cx,
    giantZ: SOCCER_FIELD.cz,
    giantYaw: 0,
    targetGiantX: SOCCER_FIELD.cx,
    targetGiantZ: SOCCER_FIELD.cz,
    targetGiantYaw: 0,
    targetFootTier: 0,
    giantMoving: false,
    p1Stomps: 0,
    p2Stomps: 0,
    p1Invuln: 0,
    p2Invuln: 0,
    opponentId: '',
    opponentName: '',
    isLocal: false,
    autoInvitedOnline: false,
    playerIsScream: false,
    survivorHp: 100,
    timeLeft: 60,
    pisotonPhase: 'none',
    pisotonTimer: 0,
    pisotonCd: 0,
    pisotonTargetX: SOCCER_FIELD.cx,
    pisotonTargetZ: SOCCER_FIELD.cz,
    mimicActive: false,
    leapCd: 0,
    leapTimer: 0,
    leapVx: 0,
    leapVz: 0,
    survivorMaskTimer: 0,
    stunTimer: 0,
    stunCharges: 0,
    giantTomatoes: 0,
    craters: [],
  });
  const miniStartQueueRef = useRef<{
    opponentName: string;
    opponentId?: string;
    isLocal: boolean;
    playerIsScream?: boolean;
  } | null>(null);
  const screamPisotonQueueRef = useRef(false);
  const screamMimicQueueRef = useRef(false);
  const screamLeapQueueRef = useRef(false);
  const screamUseStunQueueRef = useRef(false);
  const screamThrowTomatoQueueRef = useRef(false);
  const screamSparkleDigQueueRef = useRef(false);

  // Equilibrion (Volcán y Cadena — escenario aislado optimizado)
  const [equilibrionHud, setEquilibrionHud] = useState<{
    active: boolean;
    phase: 'countdown' | 'playing';
    countdown: number;
    zone: 'bank' | 'chain' | 'sway' | 'skull' | 'finish';
    progressPct: number;
    falls: number;
    opponentName: string;
    retro2dSec: number;
    isLocal: boolean;
    standings: Array<{ id: string; name: string; progressPct: number; falls: number }>;
  }>({
    active: false,
    phase: 'countdown',
    countdown: 3,
    zone: 'bank',
    progressPct: 0,
    falls: 0,
    opponentName: '',
    retro2dSec: 0,
    isLocal: true,
    standings: [],
  });
  const [equilibrionWinner, setEquilibrionWinner] = useState<{
    winnerName: string;
    iWon: boolean;
    falls: number;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
    standings: Array<{ id: string; name: string; progressPct: number; falls: number }>;
  } | null>(null);
  const equilibrionRef = useRef<{
    active: boolean;
    phase: 'idle' | 'countdown' | 'playing';
    countdown: number;
    falls: number;
    p1Zone: 'bank' | 'chain' | 'sway' | 'skull' | 'finish';
    opponentId: string;
    opponentName: string;
    participantIds: string[];
    participantNames: Record<string, string>;
    remoteProgress: Record<string, number>;
    remoteFalls: Record<string, number>;
    autoInvitedOnline: boolean;
    netSyncAccum: number;
    finishSent: boolean;
    isLocal: boolean;
    retro2dTimer: number;
    bots: Array<{
      active: boolean;
      name: string;
      x: number;
      y: number;
      z: number;
      vy: number;
      grounded: boolean;
      yaw: number;
      falls: number;
      progressPct: number;
      speedMult: number;
      waitTimer: number;
    }>;
  }>({
    active: false,
    phase: 'idle',
    countdown: 3,
    falls: 0,
    p1Zone: 'bank',
    opponentId: '',
    opponentName: '',
    participantIds: [],
    participantNames: {},
    remoteProgress: {},
    remoteFalls: {},
    autoInvitedOnline: false,
    netSyncAccum: 0,
    finishSent: false,
    isLocal: false,
    retro2dTimer: 0,
    bots: [],
  });
  const equilibrionStartQueueRef = useRef<{
    opponentId?: string;
    opponentName: string;
    isLocal: boolean;
    participantIds?: string[];
    participantNames?: Record<string, string>;
    countdownSec?: number;
  } | null>(null);

  // 6. Las Traes (Estira la mano -> Tocar -> Arcoíris + Acelerar 2s/15s + Manota Jaloncito 1s)
  const [tagHud, setTagHud] = useState<{
    active: boolean;
    timeLeft: number;
    p1IsIt: boolean;
    itName: string;
    p1DashCd: number;
    p1DashActive: boolean;
    p1HandCd: number;
    p2DashCd: number;
    p2DashActive: boolean;
    p2HandCd: number;
    p1Slowed: boolean;
    p2Slowed: boolean;
    opponentName: string;
  }>({
    active: false,
    timeLeft: 60,
    p1IsIt: true,
    itName: '',
    p1DashCd: 0,
    p1DashActive: false,
    p1HandCd: 0,
    p2DashCd: 0,
    p2DashActive: false,
    p2HandCd: 0,
    p1Slowed: false,
    p2Slowed: false,
    opponentName: '',
  });
  const [incomingTagInvite, setIncomingTagInvite] = useState<{
    fromId: string;
    fromName: string;
  } | null>(null);
  const [tagWinner, setTagWinner] = useState<{
    winnerName: string;
    iWon: boolean;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
  } | null>(null);
  const tagRef = useRef<{
    active: boolean;
    timeLeft: number;
    p1IsIt: boolean;
    itPlayerId: string;
    itName: string;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
    autoInvitedOnline: boolean;
    swapGraceTimer: number;
    p1ReachTimer: number;
    p2ReachTimer: number;
    p1DashTimer: number;
    p1DashCd: number;
    p2DashTimer: number;
    p2DashCd: number;
    p1HandCd: number;
    p2HandCd: number;
    p1SlowTimer: number;
    p2SlowTimer: number;
    p1RainbowTimer: number;
    p2RainbowTimer: number;
    remoteRainbowTimers: Record<string, number>;
  }>({
    active: false,
    timeLeft: 60,
    p1IsIt: true,
    itPlayerId: '',
    itName: '',
    opponentId: '',
    opponentName: '',
    isLocal: false,
    autoInvitedOnline: false,
    swapGraceTimer: 0,
    p1ReachTimer: 0,
    p2ReachTimer: 0,
    p1DashTimer: 0,
    p1DashCd: 0,
    p2DashTimer: 0,
    p2DashCd: 0,
    p1HandCd: 0,
    p2HandCd: 0,
    p1SlowTimer: 0,
    p2SlowTimer: 0,
    p1RainbowTimer: 0,
    p2RainbowTimer: 0,
    remoteRainbowTimers: {},
  });
  const tagStartQueueRef = useRef<{
    opponentName: string;
    opponentId?: string;
    isLocal: boolean;
    challengerIsIt?: boolean;
  } | null>(null);
  const tagDashQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const tagHandQueueRef = useRef<Array<{ isP1: boolean }>>([]);

  // 7. Fútbol Tomate 2v2 (Cancha verde al atardecer, meta 10 goles, IA porteros, Ultimate a los 6 goles)
  const [tomatoSoccerHud, setTomatoSoccerHud] = useState<{
    active: boolean;
    scoreA: number;
    scoreB: number;
    targetGoals: number;
    p1Team: 'A' | 'B';
    ultimateA: boolean;
    ultimateB: boolean;
    p1SprintCd: number;
    p1SprintActive: boolean;
    p2SprintCd: number;
    p2SprintActive: boolean;
    p1SlideCd: number;
    p1SlideActive: boolean;
    p2SlideCd: number;
    p2SlideActive: boolean;
    p1StealCd: number;
    p2StealCd: number;
    teamANames: string;
    teamBNames: string;
  }>({
    active: false,
    scoreA: 0,
    scoreB: 0,
    targetGoals: 10,
    p1Team: 'A',
    ultimateA: false,
    ultimateB: false,
    p1SprintCd: 0,
    p1SprintActive: false,
    p2SprintCd: 0,
    p2SprintActive: false,
    p1SlideCd: 0,
    p1SlideActive: false,
    p2SlideCd: 0,
    p2SlideActive: false,
    p1StealCd: 0,
    p2StealCd: 0,
    teamANames: '',
    teamBNames: '',
  });
  const [incomingSoccerInvite, setIncomingSoccerInvite] = useState<{
    fromId: string;
    fromName: string;
  } | null>(null);
  const [tomatoSoccerWinner, setTomatoSoccerWinner] = useState<{
    winnerTeam: 'A' | 'B';
    scoreA: number;
    scoreB: number;
    iWon: boolean;
    opponentId: string;
    opponentName: string;
    isLocal: boolean;
  } | null>(null);
  const tomatoSoccerRef = useRef<{
    active: boolean;
    isLocal: boolean;
    isSolo: boolean;
    autoInvitedOnline: boolean;
    teamAIds: string[];
    teamBIds: string[];
    names: Record<string, string>;
    p1Team: 'A' | 'B';
    scoreA: number;
    scoreB: number;
    targetGoals: number;
    goalResetTimer: number;
    ballX: number;
    ballY: number;
    ballZ: number;
    ballRenderX: number;
    ballRenderY: number;
    ballRenderZ: number;
    ballVx: number;
    ballVy: number;
    ballVz: number;
    ballOwnerId: string;
    ballLastHumanName: string;
    ballLastTouchedByBot: boolean;
    ballUltimateShot: boolean;
    p1SprintTimer: number;
    p1SprintCd: number;
    p2SprintTimer: number;
    p2SprintCd: number;
    p1SlideTimer: number;
    p1SlideCd: number;
    p2SlideTimer: number;
    p2SlideCd: number;
    p1StealCd: number;
    p2StealCd: number;
    p1StunTimer: number;
    p2StunTimer: number;
    p1KickTimer: number;
    p2KickTimer: number;
    ballKickLockTimer: number;
    ballLocalDribbleHold: number;
    ballTouchSyncAccum: number;
    ballSpin?: number;
    shotSpinFlip?: number;
    aiDecisionTimer: number;
    opponentId: string;
    opponentName: string;
  }>({
    active: false,
    isLocal: false,
    isSolo: false,
    autoInvitedOnline: false,
    teamAIds: [],
    teamBIds: [],
    names: {},
    p1Team: 'A',
    scoreA: 0,
    scoreB: 0,
    targetGoals: 10,
    goalResetTimer: 0,
    ballX: SOCCER_FIELD.cx,
    ballY: 0.45,
    ballZ: SOCCER_FIELD.cz,
    ballRenderX: SOCCER_FIELD.cx,
    ballRenderY: 0.52,
    ballRenderZ: SOCCER_FIELD.cz,
    ballVx: 0,
    ballVy: 0,
    ballVz: 0,
    ballOwnerId: '',
    ballLastHumanName: '',
    ballLastTouchedByBot: false,
    ballUltimateShot: false,
    p1SprintTimer: 0,
    p1SprintCd: 0,
    p2SprintTimer: 0,
    p2SprintCd: 0,
    p1SlideTimer: 0,
    p1SlideCd: 0,
    p2SlideTimer: 0,
    p2SlideCd: 0,
    p1StealCd: 0,
    p2StealCd: 0,
    p1StunTimer: 0,
    p2StunTimer: 0,
    p1KickTimer: 0,
    p2KickTimer: 0,
    ballKickLockTimer: 0,
    ballLocalDribbleHold: 0,
    ballTouchSyncAccum: 0,
    ballSpin: 0,
    shotSpinFlip: 1,
    aiDecisionTimer: 0,
    opponentId: '',
    opponentName: '',
  });
  const soccerStartQueueRef = useRef<{
    isLocal: boolean;
    isSolo: boolean;
    teamAIds?: string[];
    teamBIds?: string[];
    names?: Record<string, string>;
    opponentId?: string;
    opponentName?: string;
  } | null>(null);
  const soccerSprintQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const soccerPassQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const soccerShootQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const soccerSlideQueueRef = useRef<Array<{ isP1: boolean }>>([]);
  const soccerStealQueueRef = useRef<Array<{ isP1: boolean }>>([]);

  const mapOpenRef = useRef(false);
  mapOpenRef.current = mapOpen;

  // Online room live HUD state
  const [onlineStatus, setOnlineStatus] = useState<OnlineStatus>('disconnected');
  const [activeRoomCode, setActiveRoomCode] = useState(sessionConfig.roomCode || 'SOL1');
  const [onlinePlayerCount, setOnlinePlayerCount] = useState(1);
  const [p2pCount, setP2pCount] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<
    Array<{ id: string; name: string; text: string }>
  >([]);
  const [voiceState, setVoiceState] = useState<VoiceChatState>({
    enabled: false,
    connecting: false,
    muted: false,
    deafened: false,
    connectedPeers: 0,
    speakingPeers: [],
    error: null,
  });
  const [voicePanelOpen, setVoicePanelOpen] = useState(false);

  // Mutable refs accessed cleanly inside Three.js animation loop
  const keysRef = useRef<Record<string, boolean>>({});
  const joyVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joy2VecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const jumpQueuedRef = useRef(false);
  const jump2QueuedRef = useRef(false);
  const punchQueuedRef = useRef(false);
  const punch2QueuedRef = useRef(false);
  const repairAllRef = useRef(false);
  const interactRequestedRef = useRef<string | null>(null);
  const interact2RequestedRef = useRef<string | null>(null);
  const sleepToggleQueuedRef = useRef(false);
  const mirrorPoseQueuedRef = useRef(false);
  const sleepToggle2QueuedRef = useRef(false);
  const mirrorPose2QueuedRef = useRef(false);
  const teleportQueueRef = useRef<{ x: number; z: number } | null>(null);
  const [emotesOpen, setEmotesOpen] = useState(false);
  const [emoteTargetIsP2, setEmoteTargetIsP2] = useState(false);
  const emoteQueueRef = useRef<Array<{ emote: EmoteId; isP1: boolean }>>([]);
  const respawnCoinsRef = useRef(false);
  const nubelleRigRef = useRef<NubelleRig | null>(null);
  const onlineClientRef = useRef<OnlineRoomClient | null>(null);
  const economyRef = useRef<EconomyState>(economy);
  economyRef.current = economy;
  const settingsRef = useRef({ sfxEnabled, hapticsEnabled, volume });
  settingsRef.current = { sfxEnabled, hapticsEnabled, volume };

  // Touch joystick visual state (P1 + P2)
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0, active: false });
  const joyOriginRef = useRef<{ x: number; y: number; pointerId: number } | null>(
    null
  );
  const [joy2Knob, setJoy2Knob] = useState({ x: 0, y: 0, active: false });
  const joy2OriginRef = useRef<{ x: number; y: number; pointerId: number } | null>(
    null
  );

  // Sync equipped 3D accessories on P1 character whenever economy state changes
  useEffect(() => {
    saveEconomyState(economy);
    playerHealthRef.current = economy.playerHealth;
    petHealthRef.current = economy.petHealth;
    cloudFuelSecRef.current = economy.cloudFuelSec;
    cloudActiveRef.current = economy.cloudActive && economy.cloudFuelSec > 0;
    if (nubelleRigRef.current) {
      nubelleRigRef.current.setAccessories({
        starWand: Boolean(economy.equipped.starWand),
        heartGlasses: Boolean(economy.equipped.heartGlasses),
        cloudBackpack: Boolean(economy.equipped.cloudBackpack),
        rainbowWings: Boolean(economy.equipped.rainbowWings),
        starCrown: Boolean(economy.equipped.starCrown),
        starHeadband: Boolean(economy.equipped.starHeadband),
        antennaHeadband: Boolean(economy.equipped.antennaHeadband),
        heartHeadband: Boolean(economy.equipped.heartHeadband),
        chapulinAntennas: Boolean(economy.equipped.chapulinAntennas),
        chavoHat: Boolean(economy.equipped.chavoHat),
        tomatoRainbowBackpack: Boolean(economy.equipped.tomatoRainbowBackpack),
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

    const isLocalSplit = sessionConfig.mode === 'local';
    const isOnline = sessionConfig.mode === 'online';

    manzanotasRef.current = {
      active: false,
      p1Score: 0,
      p2Score: 0,
      targetScore: 10,
      opponentId: '',
      opponentName: '',
      isLocal: isLocalSplit,
      p1ThrowCd: 0,
      p1SlashCd: 0,
      p1DodgeCd: 0,
      p2ThrowCd: 0,
      p2SlashCd: 0,
      p2DodgeCd: 0,
      p1DodgeDir: 1,
      p2DodgeDir: 1,
      autoInvitedOnline: false,
    };
    setManzanotasHud({
      active: false,
      p1Score: 0,
      p2Score: 0,
      targetScore: 10,
      opponentName: '',
      throwCd: 0,
      slashCd: 0,
      dodgeCd: 0,
      p2ThrowCd: 0,
      p2SlashCd: 0,
      p2DodgeCd: 0,
    });
    setManzanotasWinner(null);
    jumpRopeRef.current = {
      active: false,
      phase: 'idle',
      countdown: 3,
      round: 1,
      p1Wins: 0,
      p2Wins: 0,
      localIsP1: true,
      ropeAngle: 0,
      level: 1,
      radPerSec: 3.1,
      speedTimer: 0,
      survivedSec: 0,
      laughTimer: 0,
      hitSent: false,
      opponentId: '',
      opponentName: '',
      isLocal: isLocalSplit,
      autoInvitedOnline: false,
    };
    setJumpRopeHud({
      active: false,
      phase: 'countdown',
      countdown: 3,
      round: 1,
      p1Wins: 0,
      p2Wins: 0,
      level: 1,
      survivedSec: 0,
      opponentName: '',
    });
    setJumpRopeWinner(null);
    kartRaceRef.current.active = false;
    kartRaceRef.current.autoInvitedOnline = false;
    setKartRaceHud((prev) => ({ ...prev, active: false }));
    setKartTrackBreakModal(null);
    setKartRaceWinner(null);
    findRabbitRef.current = {
      active: false,
      p1Score: 0,
      p2Score: 0,
      targetScore: 3,
      spotIndex: 0,
      opponentId: '',
      opponentName: '',
      isLocal: isLocalSplit,
      autoInvitedOnline: false,
    };
    setFindRabbitHud({
      active: false,
      p1Score: 0,
      p2Score: 0,
      targetScore: 3,
      opponentName: '',
      nearP1: false,
      nearP2: false,
    });
    setFindRabbitWinner(null);
    floorLavaRef.current = {
      active: false,
      phase: 'idle',
      countdown: 3,
      round: 1,
      targetColor: 0,
      boardColors: [],
      phaseTimer: 0,
      rouletteAccum: 0,
      rouletteIdx: 0,
      burnSent: false,
      opponentId: '',
      opponentName: '',
      isLocal: isLocalSplit,
      autoInvitedOnline: false,
    };
    setFloorLavaHud({
      active: false,
      phase: 'countdown',
      countdown: 3,
      round: 1,
      targetColor: 0,
      timeLeft: 0,
      opponentName: '',
      rouletteIdx: 0,
    });
    setFloorLavaWinner(null);
    miniScreamRef.current = {
      active: false,
      phase: 'idle',
      countdown: 3,
      footTier: 0,
      growTimer: 0,
      giantX: SOCCER_FIELD.cx,
      giantZ: SOCCER_FIELD.cz,
      giantYaw: 0,
      targetGiantX: SOCCER_FIELD.cx,
      targetGiantZ: SOCCER_FIELD.cz,
      targetGiantYaw: 0,
      targetFootTier: 0,
      giantMoving: false,
      p1Stomps: 0,
      p2Stomps: 0,
      p1Invuln: 0,
      p2Invuln: 0,
      opponentId: '',
      opponentName: '',
      isLocal: isLocalSplit,
      autoInvitedOnline: false,
      playerIsScream: false,
      survivorHp: 100,
      timeLeft: 60,
      pisotonPhase: 'none',
      pisotonTimer: 0,
      pisotonCd: 0,
      pisotonTargetX: SOCCER_FIELD.cx,
      pisotonTargetZ: SOCCER_FIELD.cz,
      mimicActive: false,
      leapCd: 0,
      leapTimer: 0,
      leapVx: 0,
      leapVz: 0,
      survivorMaskTimer: 0,
      stunTimer: 0,
      stunCharges: 0,
      giantTomatoes: 0,
      craters: [],
    };
    setMiniScreamHud({
      active: false,
      phase: 'countdown',
      countdown: 3,
      footTier: 0,
      nextGrowSec: 10,
      p1Stomps: 0,
      p2Stomps: 0,
      opponentName: '',
      playerIsScream: false,
      survivorHp: 100,
      timeLeft: 60,
      pisotonCd: 0,
      pisotonPhase: 'none',
      pisotonBanner: false,
      mimicActive: false,
      leapCd: 0,
      stunCharges: 0,
      giantTomatoes: 0,
      screamStunned: false,
      nearSparkle: false,
    });
    setMiniScreamWinner(null);
    equilibrionRef.current = {
      active: false,
      phase: 'idle',
      countdown: 3,
      falls: 0,
      p1Zone: 'bank',
      opponentId: '',
      opponentName: '',
      participantIds: [],
      participantNames: {},
      remoteProgress: {},
      remoteFalls: {},
      autoInvitedOnline: false,
      netSyncAccum: 0,
      finishSent: false,
      isLocal: isLocalSplit,
      retro2dTimer: 0,
      bots: [],
    };
    setEquilibrionHud({
      active: false,
      phase: 'countdown',
      countdown: 3,
      zone: 'bank',
      progressPct: 0,
      falls: 0,
      opponentName: '',
      retro2dSec: 0,
      isLocal: isLocalSplit,
      standings: [],
    });
    setEquilibrionWinner(null);
    setIncomingEquilibrionInvite(null);

    if (isLocalSplit && sessionConfig.gameMode === 'manzanotas') {
      manzanotasStartQueueRef.current = { opponentName: sessionConfig.p2Name };
    } else if (isLocalSplit && sessionConfig.gameMode === 'window_duel') {
      localDuelStartQueueRef.current = { opponentName: sessionConfig.p2Name };
    } else if (isLocalSplit && sessionConfig.gameMode === 'jump_rope') {
      ropeStartQueueRef.current = { opponentName: sessionConfig.p2Name };
      } else if (isLocalSplit && sessionConfig.gameMode === 'kart_race') {
      raceStartQueueRef.current = {
        opponentName: sessionConfig.p2Name,
        isLocal: true,
        challengerSlot: true,
        trackTheme: selectedRaceThemeRef.current,
      };
    } else if (isLocalSplit && sessionConfig.gameMode === 'find_rabbit') {
      rabbitStartQueueRef.current = {
        opponentName: sessionConfig.p2Name,
        isLocal: true,
      };
    } else if (isLocalSplit && sessionConfig.gameMode === 'floor_lava') {
      lavaStartQueueRef.current = {
        opponentName: sessionConfig.p2Name,
        isLocal: true,
      };
    } else if (isLocalSplit && sessionConfig.gameMode === 'mini_scream') {
      miniStartQueueRef.current = {
        opponentName: sessionConfig.p2Name,
        isLocal: true,
      };
    } else if (isLocalSplit && sessionConfig.gameMode === 'tag') {
      tagStartQueueRef.current = {
        opponentName: sessionConfig.p2Name,
        isLocal: true,
        challengerIsIt: true,
      };
    } else if (sessionConfig.gameMode === 'parkour') {
      teleportQueueRef.current = {
        x: RAINBOW_PARKOUR_ARENA.startX,
        z: RAINBOW_PARKOUR_ARENA.startZ,
      };
    } else if (sessionConfig.gameMode === 'equilibrion' && !isOnline) {
      equilibrionStartQueueRef.current = {
        opponentName: isLocalSplit ? sessionConfig.p2Name : '🤖 Rival IA',
        isLocal: true,
      };
    } else if (sessionConfig.gameMode === 'tomato_soccer' && !isOnline) {
      soccerStartQueueRef.current = {
        isLocal: isLocalSplit,
        isSolo: !isLocalSplit,
        opponentName: isLocalSplit ? sessionConfig.p2Name : 'Equipo IA',
      };
    }

    tagRef.current = {
      active: false,
      timeLeft: 60,
      p1IsIt: true,
      itPlayerId: '',
      itName: '',
      opponentId: '',
      opponentName: '',
      isLocal: isLocalSplit,
      autoInvitedOnline: false,
      swapGraceTimer: 0,
      p1ReachTimer: 0,
      p2ReachTimer: 0,
      p1DashTimer: 0,
      p1DashCd: 0,
      p2DashTimer: 0,
      p2DashCd: 0,
      p1HandCd: 0,
      p2HandCd: 0,
      p1SlowTimer: 0,
      p2SlowTimer: 0,
      p1RainbowTimer: 0,
      p2RainbowTimer: 0,
      remoteRainbowTimers: {},
    };
    setTagHud({
      active: false,
      timeLeft: 60,
      p1IsIt: true,
      itName: '',
      p1DashCd: 0,
      p1DashActive: false,
      p1HandCd: 0,
      p2DashCd: 0,
      p2DashActive: false,
      p2HandCd: 0,
      p1Slowed: false,
      p2Slowed: false,
      opponentName: '',
    });
    setTagWinner(null);

    const isSoftwareGl = detectSoftwareWebGL();
    const isMobile =
      typeof navigator !== 'undefined' &&
      (navigator.maxTouchPoints > 0 || window.innerWidth <= 900);
    const scene = new THREE.Scene();
    const daySkyColor = new THREE.Color(0xdff2ff);
    const afternoonSkyColor = new THREE.Color(0xffb885);
    const nightSkyColor = new THREE.Color(0x0b1024);
    const rainSkyTint = new THREE.Color(0x6d7d94);
    const snowSkyTint = new THREE.Color(0xdceeff);
    const dustSkyTint = new THREE.Color(0xd6a76c);
    const forestSkyColor = new THREE.Color(0x090d1a);
    const pitchAbyssSkyColor = new THREE.Color(0x020105);
    const sunsetSkyColor = new THREE.Color(0xff9a62);
    const raceVolcanoSkyColor = new THREE.Color(0x521b18);
    const raceOceanSkyColor = new THREE.Color(0x0c5b78);
    const raceDessertSkyColor = new THREE.Color(0xffe0ec);
    const raceCemeterySkyColor = new THREE.Color(0x183022);
    const raceSkySkyColor = new THREE.Color(0xa6d8ff);
    const raceJellySkyColor = new THREE.Color(0x521d70);
    const windowDuelSkyColor = new THREE.Color(0x7cc7ff);
    const dayHemiSkyColor = new THREE.Color(0xeef8ff);
    const dayHemiGroundColor = new THREE.Color(0xffdced);
    const afternoonHemiSkyColor = new THREE.Color(0xffcfa8);
    const afternoonHemiGroundColor = new THREE.Color(0x8c566e);
    const nightHemiSkyColor = new THREE.Color(0x28365e);
    const nightHemiGroundColor = new THREE.Color(0x181326);
    const sunsetHemiSkyColor = new THREE.Color(0xffcfa6);
    const sunsetHemiGroundColor = new THREE.Color(0x6e3a5c);
    const daySunColor = new THREE.Color(0xfff6e3);
    const afternoonSunColor = new THREE.Color(0xff9c54);
    const nightSunColor = new THREE.Color(0x5d74b8);
    const dustSunColor = new THREE.Color(0xf2c27c);
    const sunsetSunColor = new THREE.Color(0xff7e33);
    const _workSkyColor = new THREE.Color();
    const _workHemiSky = new THREE.Color();
    const _workHemiGround = new THREE.Color();
    const _workSunColor = new THREE.Color();
    const currentSkyColor = daySkyColor.clone();
    scene.background = currentSkyColor;
    scene.fog = new THREE.FogExp2(0xdff2ff, 0.0022);

    const w = mountEl.clientWidth || 390;
    const h = mountEl.clientHeight || 740;

    const camera = new THREE.PerspectiveCamera(
      48,
      isLocalSplit ? w / 2 / h : w / h,
      0.15,
      720
    );
    const camera2 = isLocalSplit
      ? new THREE.PerspectiveCamera(48, w / 2 / h, 0.15, 720)
      : null;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && !isMobile,
      powerPreference: isMobile ? 'default' : 'high-performance',
    });
    const calcPixelRatioTarget = (vw: number, vh: number) => {
      const shortSide = Math.max(1, Math.min(vw, vh));
      const targetScale = Math.min(720, Math.max(480, resolutionRef.current)) / shortSide;
      const dprCap = isMobile ? 1.75 : 2.0;
      return isSoftwareGl
        ? Math.min(1, targetScale)
        : Math.min(dprCap, window.devicePixelRatio || 1, targetScale);
    };
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(calcPixelRatioTarget(w, h));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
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
    sun.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
    const d = 52;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 220;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);
    scene.add(sun.target);
    let lastShadowHalfExtent = d;
    let lastShadowAnchorX = 0;
    let lastShadowAnchorZ = 0;

    // Dynamic lighting used during Equilibrion 8-bit 2D power-up mode
    const retroDynamicLight = new THREE.PointLight(0xff5a1f, 0, 52, 1.35);
    const retroRimLight = new THREE.PointLight(0x00f5ff, 0, 42, 1.45);
    scene.add(retroDynamicLight);
    scene.add(retroRimLight);

    const maxAniso = Math.min(isMobile ? 2 : 4, renderer.capabilities.getMaxAnisotropy());
    const world: SchoolWorld = buildSchoolWorld(maxAniso);
    scene.add(world.group);

    // Pre-allocated pooled shatter shard particles (zero per-frame allocations)
    type ShardKind =
      | BreakableMaterialKind
      | 'appleRed'
      | 'appleCream'
      | 'tomatoRed'
      | 'tomatoDark'
      | 'stinkyGreen'
      | 'rainbowPink'
      | 'purpleHeart'
      | 'sparkGold';
    const shardGeo = new THREE.BoxGeometry(0.24, 0.16, 0.09);
    const shardMats: Record<ShardKind, THREE.MeshStandardMaterial> = {
      door: new THREE.MeshStandardMaterial({ color: 0xffb8d9, roughness: 0.48 }),
      window: new THREE.MeshStandardMaterial({
        color: 0xc2f0ff,
        transparent: true,
        opacity: 0.78,
        roughness: 0.12,
      }),
      wood: new THREE.MeshStandardMaterial({ color: 0xd9a26c, roughness: 0.6 }),
      plant: new THREE.MeshStandardMaterial({ color: 0x77d67b, roughness: 0.65 }),
      appleRed: new THREE.MeshStandardMaterial({ color: 0xe6293c, roughness: 0.35 }),
      appleCream: new THREE.MeshStandardMaterial({ color: 0xfff3c4, roughness: 0.45 }),
      tomatoRed: new THREE.MeshStandardMaterial({ color: 0xeb172a, roughness: 0.2 }),
      tomatoDark: new THREE.MeshStandardMaterial({ color: 0x9c0817, roughness: 0.25 }),
      stinkyGreen: new THREE.MeshStandardMaterial({
        color: 0x84cc16,
        emissive: 0x365314,
        emissiveIntensity: 0.32,
        roughness: 0.35,
      }),
      rainbowPink: new THREE.MeshStandardMaterial({
        color: 0xff4fb8,
        emissive: 0xec4899,
        emissiveIntensity: 0.35,
        roughness: 0.22,
      }),
      purpleHeart: new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x6b21a8,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.88,
        roughness: 0.14,
      }),
      sparkGold: new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.42,
        roughness: 0.2,
      }),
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
    for (let i = 0; i < 84; i++) {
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
      kind: ShardKind,
      count: number
    ) => {
      let spawned = 0;
      for (let i = 0; i < shardPool.length && spawned < count; i++) {
        const p = shardPool[i];
        if (p.active) continue;
        p.active = true;
        p.life = 0.78 + Math.random() * 0.42;
        p.mesh.material = shardMats[kind];
        p.mesh.position.set(
          x + (Math.random() - 0.5) * 0.9,
          y + (Math.random() - 0.5) * 0.7,
          z + (Math.random() - 0.5) * 0.9
        );
        p.mesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
        p.mesh.scale.setScalar(0.85 + Math.random() * 0.85);
        p.mesh.visible = true;
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.6 + Math.random() * 4.8;
        p.vx = Math.cos(ang) * spd;
        p.vz = Math.sin(ang) * spd;
        p.vy = 2.9 + Math.random() * 4.8;
        p.rx = (Math.random() - 0.5) * 16;
        p.ry = (Math.random() - 0.5) * 16;
        spawned++;
      }
    };
    const spawnWindowBurstFx = (win: StreetBreakableWindow) => {
      const style = win.breakStyle;
      if (style === 'starburst') {
        spawnShards(win.x, win.y, win.z, 'window', 14);
        spawnShards(win.x, win.y, win.z, 'sparkGold', 6);
      } else if (style === 'cascade') {
        spawnShards(win.x, win.y, win.z, 'window', 14);
        spawnShards(win.x, win.y, win.z, 'wood', 6);
      } else if (style === 'rainbow_pop') {
        spawnShards(win.x, win.y, win.z, 'window', 8);
        spawnShards(win.x, win.y, win.z, 'rainbowPink', 7);
        spawnShards(win.x, win.y, win.z, 'sparkGold', 6);
      } else {
        spawnShards(win.x, win.y, win.z, 'window', 12);
        spawnShards(win.x, win.y, win.z, 'door', 5);
        spawnShards(win.x, win.y, win.z, 'sparkGold', 4);
      }
    };

    // Pre-allocated pool of 3D Giant Bouncing Apples (prize from Window Duel)
    const appleBodyGeo = new THREE.SphereGeometry(0.5, 16, 12);
    const appleStemGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.24, 6);
    const appleLeafGeo = new THREE.BoxGeometry(0.24, 0.05, 0.14);
    const appleBodyMat = new THREE.MeshStandardMaterial({
      color: 0xe82138,
      roughness: 0.25,
      metalness: 0.06,
    });
    const appleStemMat = new THREE.MeshStandardMaterial({
      color: 0x6b4123,
      roughness: 0.7,
    });
    const appleLeafMat = new THREE.MeshStandardMaterial({
      color: 0x45c458,
      roughness: 0.5,
    });

    // Pre-allocated 3D Mario-Kart-style Mouth Karts (up to 4 racers simultaneously)
    const p1KartRig: MouthKartRig = buildMouthKartRig('crimson');
    p1KartRig.root.visible = false;
    scene.add(p1KartRig.root);
    const p2KartRig: MouthKartRig = buildMouthKartRig('pink');
    p2KartRig.root.visible = false;
    scene.add(p2KartRig.root);
    const p3KartRig: MouthKartRig = buildMouthKartRig('purple');
    p3KartRig.root.visible = false;
    scene.add(p3KartRig.root);
    const p4KartRig: MouthKartRig = buildMouthKartRig('teal');
    p4KartRig.root.visible = false;
    scene.add(p4KartRig.root);
    const extraKartRigs = [p3KartRig, p4KartRig];
    const alfaRaceState = { t: 0.992, lanePhase: 0.7, speed: 24.5, wheelRot: 0 };
    const rottenHazards: Array<{
      id: string;
      ownerId: string;
      kind: 'stink' | 'splat' | 'purple_jelly';
      x: number;
      z: number;
      age: number;
      ownerGrace: number;
      group: THREE.Group;
      dispose: () => void;
    }> = [];
    const clearAllRottenHazards = () => {
      while (rottenHazards.length > 0) {
        const h = rottenHazards.pop()!;
        scene.remove(h.group);
        h.dispose();
      }
    };
    const spawnRottenHazard = (
      id: string,
      ownerId: string,
      x: number,
      z: number,
      ownerGrace: number,
      kind: 'stink' | 'splat' | 'purple_jelly' = 'stink'
    ) => {
      if (rottenHazards.some((h) => h.id === id)) return;
      if (rottenHazards.length >= 16) {
        const oldest = rottenHazards.shift()!;
        scene.remove(oldest.group);
        oldest.dispose();
      }
      const built =
        kind === 'splat'
          ? buildBasicTomatoSplatMesh()
          : kind === 'purple_jelly'
            ? buildPurpleJellyPuddleMesh()
            : buildRottenTomatoHazardMesh();
      built.group.position.set(x, 0.04, z);
      scene.add(built.group);
      rottenHazards.push({
        id,
        ownerId,
        kind,
        x,
        z,
        age: 0,
        ownerGrace,
        group: built.group,
        dispose: built.dispose,
      });
    };
    const removeRottenHazardById = (id: string) => {
      const idx = rottenHazards.findIndex((h) => h.id === id);
      if (idx >= 0) {
        const [removed] = rottenHazards.splice(idx, 1);
        scene.remove(removed.group);
        removed.dispose();
      }
    };
    let kartBumpCd = 0;
    let stinkToastCd = 0;

    // Pre-allocated Scream Giant Rig, Pisoton Shadow, Craters, Mask Slap & Tomato Juice Puddle Pool
    const screamGiant: ScreamGiantRig = createScreamGiantRig(maxAniso);
    screamGiant.root.scale.setScalar(1.68);
    screamGiant.root.visible = false;
    scene.add(screamGiant.root);

    // Big foot shadow decal telegraphing exact Pisotón landing spot
    const pisotonShadowGroup = new THREE.Group();
    const psInner = new THREE.Mesh(
      new THREE.CircleGeometry(2.5, 24),
      new THREE.MeshBasicMaterial({ color: 0x1a0308, transparent: true, opacity: 0.72 })
    );
    psInner.rotation.x = -Math.PI / 2;
    const psRing = new THREE.Mesh(
      new THREE.RingGeometry(2.28, 2.72, 24),
      new THREE.MeshBasicMaterial({ color: 0xff1e3c, transparent: true, opacity: 0.92 })
    );
    psRing.rotation.x = -Math.PI / 2;
    psRing.position.y = 0.015;
    pisotonShadowGroup.add(psInner, psRing);
    pisotonShadowGroup.position.set(SOCCER_FIELD.cx, 0.09, SOCCER_FIELD.cz);
    pisotonShadowGroup.visible = false;
    scene.add(pisotonShadowGroup);

    // Permanent crater meshes created when Scream misses a Pisotón
    const craterMeshes: THREE.Group[] = [];
    const craterPitGeo = new THREE.CircleGeometry(2.15, 20);
    const craterPitMat = new THREE.MeshBasicMaterial({ color: 0x140d0f });
    const craterRimGeo = new THREE.TorusGeometry(2.18, 0.34, 8, 20);
    craterRimGeo.rotateX(Math.PI / 2);
    const craterRimMat = new THREE.MeshStandardMaterial({ color: 0x453538, roughness: 0.95 });
    const clearScreamCraters = () => {
      miniScreamRef.current.craters = [];
      for (let i = 0; i < craterMeshes.length; i++) {
        scene.remove(craterMeshes[i]);
      }
      craterMeshes.length = 0;
    };
    const spawnScreamCrater = (cxPos: number, czPos: number) => {
      miniScreamRef.current.craters.push({ x: cxPos, z: czPos, r: 2.2 });
      const cg = new THREE.Group();
      const pit = new THREE.Mesh(craterPitGeo, craterPitMat);
      pit.rotation.x = -Math.PI / 2;
      pit.position.y = 0.08;
      const rim = new THREE.Mesh(craterRimGeo, craterRimMat);
      rim.position.y = 0.14;
      cg.add(pit, rim);
      cg.position.set(cxPos, 0, czPos);
      scene.add(cg);
      craterMeshes.push(cg);
    };

    // Scream Stun Lightning Halo (shown when Scream is paralyzed for 1s)
    const screamStunHalo = new THREE.Group();
    const stunRingMat = new THREE.MeshBasicMaterial({
      color: 0x38e8ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const stunRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.14, 6, 20), stunRingMat);
    stunRing1.rotation.x = Math.PI / 2;
    const stunRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.1, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9 })
    );
    stunRing2.rotation.x = Math.PI / 2;
    stunRing2.position.y = 0.65;
    screamStunHalo.add(stunRing1, stunRing2);
    screamStunHalo.visible = false;
    scene.add(screamStunHalo);

    // 3 Collectible Electric Stun Power-Up Orbs (paralyze Scream for 1s!)
    const screamStunOrbs: Array<{
      x: number;
      z: number;
      respawnTimer: number;
      group: THREE.Group;
      core: THREE.Mesh;
    }> = [];
    const stunOrbGeo = new THREE.OctahedronGeometry(0.62, 0);
    const stunOrbMat = new THREE.MeshStandardMaterial({
      color: 0x38e8ff,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.25,
      roughness: 0.15,
    });
    const stunBaseGeo = new THREE.RingGeometry(0.7, 1.05, 16);
    const stunBaseMat = new THREE.MeshBasicMaterial({
      color: 0xffe066,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const STUN_ORB_SLOTS: Array<[number, number]> = [
      [-12, -8],
      [12, 8],
      [0, -10],
    ];
    STUN_ORB_SLOTS.forEach(([ox, oz]) => {
      const og = new THREE.Group();
      const base = new THREE.Mesh(stunBaseGeo, stunBaseMat);
      base.rotation.x = -Math.PI / 2;
      base.position.y = 0.08;
      const core = new THREE.Mesh(stunOrbGeo, stunOrbMat);
      core.position.y = 0.95;
      og.add(base, core);
      og.position.set(SOCCER_FIELD.cx + ox, 0, SOCCER_FIELD.cz + oz);
      og.visible = false;
      scene.add(og);
      screamStunOrbs.push({
        x: SOCCER_FIELD.cx + ox,
        z: SOCCER_FIELD.cz + oz,
        respawnTimer: 0,
        group: og,
        core,
      });
    });

    // 4 Ground Sparkle Spots ("brillos en la tierra") -> tap to unearth a Giant Tomato!
    const screamSparkles: Array<{
      x: number;
      z: number;
      respawnTimer: number;
      group: THREE.Group;
      hitMesh: THREE.Mesh;
      starA: THREE.Mesh;
      starB: THREE.Mesh;
    }> = [];
    const screamSparkleHitMeshes: THREE.Mesh[] = [];
    const spRingGeo = new THREE.RingGeometry(0.35, 1.15, 14);
    const spRingMat = new THREE.MeshBasicMaterial({
      color: 0xfff08a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const spStarGeo = new THREE.OctahedronGeometry(0.34, 0);
    const spStarMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const spHitGeo = new THREE.SphereGeometry(1.75, 8, 6);
    const spHitMat = new THREE.MeshBasicMaterial({ visible: false });
    const SPARKLE_SLOTS: Array<[number, number]> = [
      [-10, 7],
      [10, -7],
      [-5, -2],
      [6, 3],
    ];
    SPARKLE_SLOTS.forEach(([sx, sz], idx) => {
      const sg = new THREE.Group();
      const ring = new THREE.Mesh(spRingGeo, spRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.09;
      const starA = new THREE.Mesh(spStarGeo, spStarMat);
      starA.position.set(0, 0.35, 0);
      const starB = new THREE.Mesh(spStarGeo, spRingMat);
      starB.position.set(0.32, 0.52, -0.2);
      starB.scale.setScalar(0.65);
      const hitMesh = new THREE.Mesh(spHitGeo, spHitMat);
      hitMesh.position.y = 0.65;
      hitMesh.userData.screamSparkleIdx = idx;
      sg.add(ring, starA, starB, hitMesh);
      sg.position.set(SOCCER_FIELD.cx + sx, 0, SOCCER_FIELD.cz + sz);
      sg.visible = false;
      scene.add(sg);
      screamSparkleHitMeshes.push(hitMesh);
      screamSparkles.push({
        x: SOCCER_FIELD.cx + sx,
        z: SOCCER_FIELD.cz + sz,
        respawnTimer: 0,
        group: sg,
        hitMesh,
        starA,
        starB,
      });
    });

    // Thrown Giant Tomato Projectile for Scream Minigame
    const screamTomatoProjGroup = new THREE.Group();
    const stBody = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xe61c2b,
        emissive: 0x6e0810,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      })
    );
    stBody.scale.set(1.12, 0.9, 1.12);
    const stStem = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.34, 6),
      new THREE.MeshStandardMaterial({ color: 0x2ea043, roughness: 0.45 })
    );
    stStem.rotation.x = Math.PI;
    stStem.position.y = 1.05;
    screamTomatoProjGroup.add(stBody, stStem);
    screamTomatoProjGroup.visible = false;
    scene.add(screamTomatoProjGroup);
    const screamTomatoProj = {
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
    };

    // Reusable Kart Boost Smoke & Fire Particle Pool (trails behind kart during empujones!)
    const kartFxPool: Array<{
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      life: number;
      maxLife: number;
      isFire: boolean;
    }> = [];
    const kartSmokeGeo = new THREE.SphereGeometry(0.44, 7, 6);
    const kartFireGeo = new THREE.SphereGeometry(0.36, 7, 6);
    const kartSmokeMat = new THREE.MeshBasicMaterial({
      color: 0x45454f,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const kartFireMat = new THREE.MeshBasicMaterial({
      color: 0xff6b1a,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const kartFireHotMat = new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const spawnKartExhaustFx = (x: number, y: number, z: number, yaw: number, count = 2, burst = false) => {
      if (kartFxPool.length > 72) return;
      const bx = x - Math.sin(yaw) * 1.9;
      const bz = z - Math.cos(yaw) * 1.9;
      const sideX = Math.cos(yaw);
      const sideZ = -Math.sin(yaw);
      for (let i = 0; i < count; i++) {
        const isFire = i % 2 === 0 || burst;
        const sideOff = (i % 2 === 0 ? -0.45 : 0.45) + (Math.random() - 0.5) * 0.28;
        const mat = isFire ? (Math.random() > 0.45 ? kartFireMat : kartFireHotMat) : kartSmokeMat;
        const mesh = new THREE.Mesh(isFire ? kartFireGeo : kartSmokeGeo, mat);
        mesh.position.set(
          bx + sideX * sideOff,
          y + 0.55 + Math.random() * 0.25,
          bz + sideZ * sideOff
        );
        const speedBack = burst ? 6.5 + Math.random() * 4.5 : 3.2 + Math.random() * 2.5;
        const scale0 = burst ? 1.15 : isFire ? 0.85 : 0.72;
        mesh.scale.setScalar(scale0);
        scene.add(mesh);
        kartFxPool.push({
          mesh,
          vx: -Math.sin(yaw) * speedBack + (Math.random() - 0.5) * 1.8,
          vy: (isFire ? 1.4 : 2.8) + Math.random() * 1.6,
          vz: -Math.cos(yaw) * speedBack + (Math.random() - 0.5) * 1.8,
          life: isFire ? 0.34 : 0.62,
          maxLife: isFire ? 0.34 : 0.62,
          isFire,
        });
      }
    };

    // Slapped Scream mask visual that floats on the survivor's face after Mimic Leap hit
    const maskSlapCanvas = document.createElement('canvas');
    maskSlapCanvas.width = 128;
    maskSlapCanvas.height = 128;
    const mctx = maskSlapCanvas.getContext('2d');
    if (mctx) {
      mctx.fillStyle = '#f8f7fc';
      mctx.beginPath();
      mctx.ellipse(64, 64, 42, 56, 0, 0, Math.PI * 2);
      mctx.fill();
      mctx.fillStyle = '#09090d';
      mctx.beginPath();
      mctx.ellipse(46, 48, 11, 16, 0.2, 0, Math.PI * 2);
      mctx.ellipse(82, 48, 11, 16, -0.2, 0, Math.PI * 2);
      mctx.fill();
      mctx.beginPath();
      mctx.ellipse(64, 92, 11, 20, 0, 0, Math.PI * 2);
      mctx.fill();
    }
    const maskSlapTex = new THREE.CanvasTexture(maskSlapCanvas);
    maskSlapTex.colorSpace = THREE.SRGBColorSpace;
    const slappedMaskSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: maskSlapTex, transparent: true })
    );
    slappedMaskSprite.scale.set(0.68, 0.84, 1);
    slappedMaskSprite.visible = false;
    scene.add(slappedMaskSprite);

    const volcanoSkyColor = new THREE.Color(0x2d0f12);
    const retroVolcanoSkyColor = new THREE.Color(0x160a2e);
    const lavaDarkSkyColor = new THREE.Color(0x160914);
    const manzanotasSkyColor = new THREE.Color(0xe8dfd0);

    const tomatoPuddleGeo = new THREE.CircleGeometry(0.65, 16);
    const tomatoPuddleMat = new THREE.MeshStandardMaterial({
      color: 0xd91224,
      emissive: 0x450309,
      emissiveIntensity: 0.25,
      roughness: 0.16,
      metalness: 0.05,
    });
    const tomatoPuddlePool: THREE.Mesh[] = [];
    let tomatoPuddleCursor = 0;
    for (let i = 0; i < 18; i++) {
      const pm = new THREE.Mesh(tomatoPuddleGeo, tomatoPuddleMat);
      pm.rotation.x = -Math.PI / 2;
      pm.position.set(SOCCER_FIELD.cx, 0.065, SOCCER_FIELD.cz);
      pm.visible = false;
      scene.add(pm);
      tomatoPuddlePool.push(pm);
    }
    const clearTomatoPuddles = () => {
      tomatoPuddleCursor = 0;
      for (let i = 0; i < tomatoPuddlePool.length; i++) {
        tomatoPuddlePool[i].visible = false;
      }
    };
    const spawnTomatoSplatter = (sx: number, sz: number) => {
      const pm = tomatoPuddlePool[tomatoPuddleCursor % tomatoPuddlePool.length];
      tomatoPuddleCursor++;
      pm.position.set(sx, 0.065, sz);
      pm.rotation.z = Math.random() * Math.PI * 2;
      pm.scale.setScalar(1.1 + Math.random() * 0.95);
      pm.visible = true;
      spawnShards(sx, 0.35, sz, 'tomatoRed', 14);
      spawnShards(sx, 0.45, sz, 'tomatoDark', 8);
    };

    // 3D Tomato Soccer Ball + 3 Pooled Medium-AI Bots for Fútbol Tomate 2v2
    const soccerBallGroup = new THREE.Group();
    const soccerTomatoGeo = new THREE.SphereGeometry(0.52, 18, 14);
    const soccerTomatoMat = new THREE.MeshStandardMaterial({
      color: 0xed1c2e,
      roughness: 0.22,
      metalness: 0.05,
    });
    const soccerTomatoMesh = new THREE.Mesh(soccerTomatoGeo, soccerTomatoMat);
    soccerTomatoMesh.scale.set(1.08, 0.86, 1.08);
    soccerTomatoMesh.castShadow = true;
    const soccerCalyxGeo = new THREE.BoxGeometry(0.38, 0.07, 0.14);
    const soccerCalyxMat = new THREE.MeshStandardMaterial({
      color: 0x2ca842,
      roughness: 0.45,
    });
    const soccerCalyx1 = new THREE.Mesh(soccerCalyxGeo, soccerCalyxMat);
    soccerCalyx1.position.y = 0.43;
    const soccerCalyx2 = new THREE.Mesh(soccerCalyxGeo, soccerCalyxMat);
    soccerCalyx2.position.y = 0.43;
    soccerCalyx2.rotation.y = Math.PI / 2;
    const soccerStemGeo = new THREE.CylinderGeometry(0.04, 0.06, 0.22, 6);
    const soccerStemMesh = new THREE.Mesh(soccerStemGeo, soccerCalyxMat);
    soccerStemMesh.position.y = 0.52;
    const soccerAuraGeo = new THREE.TorusGeometry(0.68, 0.06, 8, 24);
    const soccerAuraMat = new THREE.MeshBasicMaterial({
      color: 0xffe142,
      transparent: true,
      opacity: 0.85,
    });
    const soccerAuraRing = new THREE.Mesh(soccerAuraGeo, soccerAuraMat);
    soccerAuraRing.rotation.x = Math.PI / 2;
    soccerAuraRing.visible = false;
    soccerBallGroup.add(
      soccerTomatoMesh,
      soccerCalyx1,
      soccerCalyx2,
      soccerStemMesh,
      soccerAuraRing
    );
    soccerBallGroup.position.set(SOCCER_FIELD.cx, 0.45, SOCCER_FIELD.cz);
    soccerBallGroup.visible = false;
    scene.add(soccerBallGroup);

    // 3D Cloud Mount Helper (shown under player while Parkour Cloud Float 1:30 is active)
    const cloudMountPuffGeo = new THREE.SphereGeometry(0.36, 10, 8);
    const cloudMountMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      emissive: 0xcbeeff,
      emissiveIntensity: 0.35,
    });
    const createCloudMountMesh = () => {
      const g = new THREE.Group();
      const offsets: Array<[number, number, number, number]> = [
        [0, 0, 0, 1.2],
        [-0.45, -0.05, 0.08, 0.88],
        [0.45, -0.05, -0.08, 0.88],
        [0, -0.06, 0.4, 0.78],
        [0, -0.06, -0.4, 0.78],
      ];
      for (const [ox, oy, oz, sc] of offsets) {
        const m = new THREE.Mesh(cloudMountPuffGeo, cloudMountMat);
        m.position.set(ox, oy, oz);
        m.scale.set(sc * 1.1, sc * 0.65, sc * 1.1);
        g.add(m);
      }
      g.position.set(0, -0.14, 0);
      g.visible = false;
      return g;
    };

    interface GiantAppleRuntime {
      group: THREE.Group;
      active: boolean;
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      bouncesLeft: number;
      life: number;
      age: number;
      ownerIsP1: boolean;
      isRemote: boolean;
      rainbow: boolean;
      isMatchThrow: boolean;
      trailAccum: number;
      hueIndex: number;
    }
    const applePool: GiantAppleRuntime[] = [];
    for (let i = 0; i < 6; i++) {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(appleBodyGeo, appleBodyMat);
      body.scale.set(1.08, 0.96, 1.08);
      const stem = new THREE.Mesh(appleStemGeo, appleStemMat);
      stem.position.set(0, 0.52, 0);
      const leaf = new THREE.Mesh(appleLeafGeo, appleLeafMat);
      leaf.position.set(0.14, 0.56, 0);
      leaf.rotation.z = 0.38;
      grp.add(body, stem, leaf);
      grp.visible = false;
      scene.add(grp);
      applePool.push({
        group: grp,
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        bouncesLeft: 3,
        life: 0,
        age: 0,
        ownerIsP1: true,
        isRemote: false,
        rainbow: false,
        isMatchThrow: false,
        trailAccum: 0,
        hueIndex: 0,
      });
    }

    // Pre-allocated pool of Rainbow Trail particles for Lanzamiento de Manzanotas
    const rainbowTrailGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const rainbowColors = [0xff2f55, 0xff8a1f, 0xffe033, 0x6de58f, 0x38b6ff, 0xb266ff];
    const rainbowTrailMats = rainbowColors.map(
      (col) =>
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.92,
        })
    );
    interface RainbowTrailParticle {
      mesh: THREE.Mesh;
      active: boolean;
      life: number;
      maxLife: number;
      vx: number;
      vy: number;
      vz: number;
    }
    const rainbowTrailPool: RainbowTrailParticle[] = [];
    for (let i = 0; i < 150; i++) {
      const pm = new THREE.Mesh(rainbowTrailGeo, rainbowTrailMats[i % rainbowTrailMats.length]);
      pm.visible = false;
      scene.add(pm);
      rainbowTrailPool.push({
        mesh: pm,
        active: false,
        life: 0,
        maxLife: 0.48,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }
    const spawnRainbowTrail = (
      x: number,
      y: number,
      z: number,
      colorIdx: number,
      vx = 0,
      vy = 0,
      vz = 0,
      maxLife = 0.48
    ) => {
      for (let i = 0; i < rainbowTrailPool.length; i++) {
        const pt = rainbowTrailPool[i];
        if (pt.active) continue;
        pt.active = true;
        pt.life = maxLife;
        pt.maxLife = maxLife;
        pt.vx = vx;
        pt.vy = vy;
        pt.vz = vz;
        pt.mesh.material = rainbowTrailMats[colorIdx % rainbowTrailMats.length];
        pt.mesh.position.set(x, y, z);
        pt.mesh.rotation.set(Math.random() * 2, Math.random() * 2, 0);
        pt.mesh.scale.setScalar(1.0);
        pt.mesh.visible = true;
        return;
      }
    };

    // Pre-allocated pool of 3D Slash Crescent Arcs (exclusive to Manzanotas game)
    const slashArcGeo = new THREE.TorusGeometry(1.22, 0.085, 6, 18, Math.PI * 0.9);
    const slashArcOuterGeo = new THREE.TorusGeometry(1.36, 0.045, 5, 18, Math.PI * 0.85);
    const slashArcMat = new THREE.MeshBasicMaterial({
      color: 0x6ef7ff,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const slashArcRimMat = new THREE.MeshBasicMaterial({
      color: 0xff7ad9,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    interface SlashArcRuntime {
      group: THREE.Group;
      active: boolean;
      life: number;
      maxLife: number;
      baseYaw: number;
    }
    const slashArcPool: SlashArcRuntime[] = [];
    for (let i = 0; i < 4; i++) {
      const grp = new THREE.Group();
      const inner = new THREE.Mesh(slashArcGeo, slashArcMat);
      inner.rotation.x = Math.PI / 2;
      inner.rotation.z = -Math.PI * 0.45;
      const outer = new THREE.Mesh(slashArcOuterGeo, slashArcRimMat);
      outer.rotation.x = Math.PI / 2;
      outer.rotation.z = -Math.PI * 0.42;
      grp.add(inner, outer);
      grp.visible = false;
      scene.add(grp);
      slashArcPool.push({
        group: grp,
        active: false,
        life: 0,
        maxLife: 0.24,
        baseYaw: 0,
      });
    }
    const spawnSlashArc = (x: number, y: number, z: number, yaw: number) => {
      const slot = slashArcPool.find((s) => !s.active) ?? slashArcPool[0];
      slot.active = true;
      slot.life = 0.24;
      slot.maxLife = 0.24;
      slot.baseYaw = yaw;
      slot.group.position.set(x, y, z);
      slot.group.rotation.set(0, yaw - 0.55, 0);
      slot.group.scale.setScalar(1.0);
      slot.group.visible = true;
    };

    const spawnGiantAppleProjectile = (
      x: number,
      y: number,
      z: number,
      vx: number,
      vy: number,
      vz: number,
      ownerIsP1: boolean,
      isRemote: boolean,
      rainbow = false,
      isMatchThrow = false
    ) => {
      const slot = applePool.find((a) => !a.active) ?? applePool[0];
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.vx = vx;
      slot.vy = vy;
      slot.vz = vz;
      slot.bouncesLeft = isMatchThrow ? 2 : 3;
      slot.life = isMatchThrow ? 4.5 : 6.0;
      slot.age = 0;
      slot.ownerIsP1 = ownerIsP1;
      slot.isRemote = isRemote;
      slot.rainbow = rainbow;
      slot.isMatchThrow = isMatchThrow;
      slot.trailAccum = 0;
      slot.hueIndex = 0;
      slot.group.position.set(x, y, z);
      slot.group.rotation.set(0, 0, 0);
      slot.group.visible = true;
    };

    // Pre-allocated pool of Homing Red Tomato-Tip Missiles + Centerline Giant Purple Tomato (Kart Race)
    const tomatoBodyGeo = new THREE.SphereGeometry(0.32, 12, 10);
    const tomatoTipGeo = new THREE.ConeGeometry(0.28, 0.56, 10);
    const tomatoBodyMat = new THREE.MeshStandardMaterial({
      color: 0xeb1b2d,
      emissive: 0x6b050f,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.04,
    });
    const tomatoPurpleMat = new THREE.MeshStandardMaterial({
      color: 0x9b30ff,
      emissive: 0x560bad,
      emissiveIntensity: 0.52,
      roughness: 0.18,
      metalness: 0.08,
    });
    const tomatoTipRedMat = new THREE.MeshStandardMaterial({
      color: 0xff3b47,
      emissive: 0xa10f1a,
      emissiveIntensity: 0.48,
      roughness: 0.2,
      metalness: 0.14,
    });
    interface TomatoProjectileRuntime {
      group: THREE.Group;
      bodyMesh: THREE.Mesh;
      tipMesh: THREE.Mesh;
      active: boolean;
      isGiantPurple: boolean;
      scale: number;
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      launchFwdX: number;
      launchFwdZ: number;
      trackT: number;
      hitIds: string[];
      life: number;
      age: number;
      ownerIsP1: boolean;
      isRemote: boolean;
    }
    const tomatoProjPool: TomatoProjectileRuntime[] = [];
    for (let i = 0; i < 6; i++) {
      const grp = new THREE.Group();
      const tBody = new THREE.Mesh(tomatoBodyGeo, tomatoBodyMat);
      tBody.scale.set(1.12, 0.88, 1.12);
      const tCalyx = new THREE.Mesh(appleLeafGeo, appleLeafMat);
      tCalyx.position.set(0, 0.26, 0);
      tCalyx.scale.set(1.45, 1.15, 1.45);
      // Pointed tomato-tip nose cone showing homing direction clearly!
      const tTip = new THREE.Mesh(tomatoTipGeo, tomatoTipRedMat);
      tTip.rotation.x = Math.PI / 2;
      tTip.position.set(0, 0.0, 0.44);
      grp.add(tBody, tCalyx, tTip);
      grp.visible = false;
      scene.add(grp);
      tomatoProjPool.push({
        group: grp,
        bodyMesh: tBody,
        tipMesh: tTip,
        active: false,
        isGiantPurple: false,
        scale: 1,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        launchFwdX: 0,
        launchFwdZ: 1,
        trackT: 0,
        hitIds: [],
        life: 0,
        age: 0,
        ownerIsP1: true,
        isRemote: false,
      });
    }
    const spawnTomatoProjectile = (
      x: number,
      y: number,
      z: number,
      vx: number,
      vy: number,
      vz: number,
      ownerIsP1: boolean,
      isRemote: boolean,
      isGiantPurple = false,
      launchFwdX?: number,
      launchFwdZ?: number
    ) => {
      const slot = tomatoProjPool.find((p) => !p.active) ?? tomatoProjPool[0];
      const hLen = Math.max(0.001, Math.hypot(vx, vz));
      slot.active = true;
      slot.isGiantPurple = isGiantPurple;
      slot.scale = isGiantPurple ? 2.2 : 1.35;
      slot.bodyMesh.material = isGiantPurple ? tomatoPurpleMat : tomatoBodyMat;
      slot.tipMesh.visible = !isGiantPurple;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.vx = vx;
      slot.vy = vy;
      slot.vz = vz;
      slot.launchFwdX = launchFwdX !== undefined ? launchFwdX : vx / hLen;
      slot.launchFwdZ = launchFwdZ !== undefined ? launchFwdZ : vz / hLen;
      slot.trackT = world.kartTrack.sampleProgressAt(x, z).t;
      slot.hitIds.length = 0;
      slot.life = isGiantPurple ? 11.0 : 5.5;
      slot.age = 0;
      slot.ownerIsP1 = ownerIsP1;
      slot.isRemote = isRemote;
      slot.group.position.set(x, y, z);
      slot.group.scale.setScalar(slot.scale);
      slot.group.rotation.set(0, Math.atan2(slot.launchFwdX, slot.launchFwdZ), 0);
      slot.group.visible = true;
    };

    // Pooled 3D Weather Particle System (Lluvia / Nieve / Tierra y Polvo)
    const WEATHER_PARTICLE_COUNT = 360;
    const weatherPosArr = new Float32Array(WEATHER_PARTICLE_COUNT * 3);
    const weatherVelArr = new Float32Array(WEATHER_PARTICLE_COUNT * 3);
    for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
      weatherPosArr[i * 3] = (Math.random() - 0.5) * 52;
      weatherPosArr[i * 3 + 1] = Math.random() * 22;
      weatherPosArr[i * 3 + 2] = (Math.random() - 0.5) * 52;
      weatherVelArr[i * 3] = (Math.random() - 0.5) * 2.5;
      weatherVelArr[i * 3 + 1] = 0.7 + Math.random() * 0.6;
      weatherVelArr[i * 3 + 2] = (Math.random() - 0.5) * 2.5;
    }
    const weatherGeo = new THREE.BufferGeometry();
    const weatherPosAttr = new THREE.BufferAttribute(weatherPosArr, 3);
    weatherPosAttr.setUsage(THREE.DynamicDrawUsage);
    weatherGeo.setAttribute('position', weatherPosAttr);
    const weatherMat = new THREE.PointsMaterial({
      color: 0x8ccfff,
      size: 0.24,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
    weatherPoints.frustumCulled = false;
    weatherPoints.visible = false;
    scene.add(weatherPoints);

    // Pre-allocated pool of 3D Giant Stretching Hands ("Manota" for Las Traes chaser)
    const tagArmGeo = new THREE.CylinderGeometry(0.11, 0.14, 1, 8);
    tagArmGeo.rotateX(Math.PI / 2);
    tagArmGeo.translate(0, 0, 0.5);
    const tagPalmGeo = new THREE.BoxGeometry(0.86, 0.34, 0.92);
    const tagFingerGeo = new THREE.BoxGeometry(0.16, 0.24, 0.52);
    const tagCuffGeo = new THREE.TorusGeometry(0.24, 0.075, 6, 12);
    const tagSkinMat = new THREE.MeshStandardMaterial({
      color: 0xffd5b0,
      roughness: 0.42,
      metalness: 0.04,
      emissive: 0xff70aa,
      emissiveIntensity: 0.18,
    });
    const tagArmMat = new THREE.MeshStandardMaterial({
      color: 0xffb3d6,
      roughness: 0.35,
      emissive: 0xff4fa0,
      emissiveIntensity: 0.3,
    });
    const tagCuffMat = new THREE.MeshStandardMaterial({
      color: 0xffea61,
      roughness: 0.3,
      emissive: 0xffa629,
      emissiveIntensity: 0.38,
    });
    interface TagHandRuntime {
      group: THREE.Group;
      armBeam: THREE.Mesh;
      handMesh: THREE.Group;
      active: boolean;
      x: number;
      y: number;
      z: number;
      yaw: number;
      dirX: number;
      dirZ: number;
      life: number;
      maxLife: number;
      reach: number;
      ownerIsP1: boolean;
      isRemote: boolean;
      hitApplied: boolean;
    }
    const tagHandPool: TagHandRuntime[] = [];
    for (let i = 0; i < 3; i++) {
      const grp = new THREE.Group();
      const armBeam = new THREE.Mesh(tagArmGeo, tagArmMat);
      const handMesh = new THREE.Group();
      const palm = new THREE.Mesh(tagPalmGeo, tagSkinMat);
      handMesh.add(palm);
      for (let f = 0; f < 4; f++) {
        const finger = new THREE.Mesh(tagFingerGeo, tagSkinMat);
        finger.position.set(-0.3 + f * 0.2, 0.02, 0.62);
        finger.rotation.x = 0.22;
        handMesh.add(finger);
      }
      const thumb = new THREE.Mesh(tagFingerGeo, tagSkinMat);
      thumb.position.set(-0.5, 0.04, 0.16);
      thumb.rotation.y = -0.65;
      thumb.rotation.x = 0.18;
      handMesh.add(thumb);
      const cuff = new THREE.Mesh(tagCuffGeo, tagCuffMat);
      cuff.position.set(0, 0, -0.45);
      handMesh.add(cuff);
      grp.add(armBeam, handMesh);
      grp.visible = false;
      scene.add(grp);
      tagHandPool.push({
        group: grp,
        armBeam,
        handMesh,
        active: false,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        dirX: 0,
        dirZ: 1,
        life: 0,
        maxLife: 0.44,
        reach: 8.6,
        ownerIsP1: true,
        isRemote: false,
        hitApplied: false,
      });
    }
    const spawnTagHand = (
      x: number,
      y: number,
      z: number,
      yaw: number,
      ownerIsP1: boolean,
      isRemote: boolean
    ) => {
      const slot = tagHandPool.find((h) => !h.active) ?? tagHandPool[0];
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.yaw = yaw;
      slot.dirX = Math.sin(yaw);
      slot.dirZ = Math.cos(yaw);
      slot.life = 0.44;
      slot.maxLife = 0.44;
      slot.reach = 8.6;
      slot.ownerIsP1 = ownerIsP1;
      slot.isRemote = isRemote;
      slot.hitApplied = false;
      slot.group.position.set(x, y, z);
      slot.group.rotation.set(0, yaw, 0);
      slot.armBeam.scale.set(1, 1, 0.15);
      slot.handMesh.position.set(0, 0, 0.2);
      slot.group.visible = true;
    };

    // Spawn Player 1 (Nubelle or Roblox Black Dog)
    const nubelle: NubelleRig = createCharacterRig(sessionConfig.p1Character, maxAniso);
    nubelle.root.scale.setScalar(0.84);
    nubelle.root.position.set(-19.0, 0, 4.2);
    nubelle.root.rotation.y = Math.PI / 2;
    nubelle.setAccessories({
      starWand: Boolean(economyRef.current.equipped.starWand),
      heartGlasses: Boolean(economyRef.current.equipped.heartGlasses),
      cloudBackpack: Boolean(economyRef.current.equipped.cloudBackpack),
      rainbowWings: Boolean(economyRef.current.equipped.rainbowWings),
      starCrown: Boolean(economyRef.current.equipped.starCrown),
      starHeadband: Boolean(economyRef.current.equipped.starHeadband),
      antennaHeadband: Boolean(economyRef.current.equipped.antennaHeadband),
      heartHeadband: Boolean(economyRef.current.equipped.heartHeadband),
      chapulinAntennas: Boolean(economyRef.current.equipped.chapulinAntennas),
      chavoHat: Boolean(economyRef.current.equipped.chavoHat),
    });

    // Head-sized giant cartoon slap hand ("bofetada") mounted on P1's right arm
    const p1SlapHandGroup = new THREE.Group();
    const slapPalmMat = new THREE.MeshStandardMaterial({
      color: 0xffd5bc,
      emissive: 0xff6b8b,
      emissiveIntensity: 0.32,
      roughness: 0.42,
    });
    const slapPalm = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.64, 0.2),
      slapPalmMat
    );
    p1SlapHandGroup.add(slapPalm);
    for (let fi = 0; fi < 4; fi++) {
      const fMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.28, 0.16),
        slapPalmMat
      );
      fMesh.position.set(-0.21 + fi * 0.14, 0.42, 0);
      p1SlapHandGroup.add(fMesh);
    }
    const slapThumb = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, 0.16),
      slapPalmMat
    );
    slapThumb.position.set(0.38, -0.02, 0);
    slapThumb.rotation.z = -0.35;
    p1SlapHandGroup.add(slapThumb);
    p1SlapHandGroup.position.set(0, -0.58, 0.18);
    p1SlapHandGroup.visible = false;
    nubelle.rightArmGroup.add(p1SlapHandGroup);

    // Body-sized round Spartan Shield with crossed-out apple drawings for Lanzamiento de Manzanotas!
    const spartanShieldTex = createSpartanAntiAppleShieldTexture();
    const spartanShieldMat = new THREE.MeshStandardMaterial({
      map: spartanShieldTex,
      roughness: 0.34,
      metalness: 0.55,
      side: THREE.DoubleSide,
    });
    const spartanShieldRimMat = new THREE.MeshStandardMaterial({
      color: 0xd4a442,
      roughness: 0.25,
      metalness: 0.78,
    });
    const p1SpartanShield = new THREE.Group();
    const shieldFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.14, 24),
      [spartanShieldRimMat, spartanShieldMat, spartanShieldMat]
    );
    shieldFace.rotation.x = Math.PI / 2;
    p1SpartanShield.add(shieldFace);
    p1SpartanShield.position.set(0, 1.05, 0.85);
    p1SpartanShield.visible = false;
    nubelle.root.add(p1SpartanShield);

    // Tomato cloud pool for manzanota bursts (drains enemy HP inside the cloud!)
    const tomatoCloudMat = new THREE.MeshBasicMaterial({
      color: 0xe6293d,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    const tomatoCloudPuffGeo = new THREE.SphereGeometry(1.15, 9, 8);
    const waterSplashMat = new THREE.MeshBasicMaterial({
      color: 0x62e6ff,
      transparent: true,
      opacity: 0.92,
    });
    const waterSplashGeo = new THREE.SphereGeometry(0.18, 6, 5);
    const spawnWaterSplash = (wx: number, wy: number, wz: number) => {
      for (let wi = 0; wi < 12; wi++) {
        const drop = new THREE.Mesh(waterSplashGeo, waterSplashMat);
        drop.position.set(wx, wy, wz);
        scene.add(drop);
        const ang = (wi / 12) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 4.2 + Math.random() * 4.5;
        const vx = Math.cos(ang) * spd;
        const vz = Math.sin(ang) * spd;
        let vy = 3.2 + Math.random() * 3.8;
        let life = 0.55;
        const stepDrop = () => {
          life -= 0.032;
          if (life <= 0) {
            scene.remove(drop);
            return;
          }
          vy -= 14 * 0.032;
          drop.position.x += vx * 0.032;
          drop.position.y += vy * 0.032;
          drop.position.z += vz * 0.032;
          drop.scale.setScalar(Math.max(0.2, life * 1.8));
          window.setTimeout(stepDrop, 32);
        };
        window.setTimeout(stepDrop, 16);
      }
    };
    const spawnTomatoCloud = (cx: number, cy: number, cz: number, ownerIsP1: boolean) => {
      const cg = new THREE.Group();
      for (let ci = 0; ci < 5; ci++) {
        const puff = new THREE.Mesh(tomatoCloudPuffGeo, tomatoCloudMat);
        const ang = (ci / 5) * Math.PI * 2;
        puff.position.set(ci === 0 ? 0 : Math.cos(ang) * 1.25, 0.8 + (ci % 2) * 0.55, ci === 0 ? 0 : Math.sin(ang) * 1.25);
        puff.scale.setScalar(ci === 0 ? 1.35 : 0.95);
        cg.add(puff);
      }
      cg.position.set(cx, Math.max(0.2, cy - 0.5), cz);
      scene.add(cg);
      if (!manzanotasRef.current.clouds) manzanotasRef.current.clouds = [];
      manzanotasRef.current.clouds.push({ x: cx, y: cy, z: cz, life: 4.5, ownerIsP1, mesh: cg });
    };

    nubelle.setColorMode?.(p1TurnoColorRef.current);
    nubelleRigRef.current = nubelle;
    scene.add(nubelle.root);

    const p1Tag =
      isLocalSplit || isOnline
        ? createNameTagSprite(
            isLocalSplit ? `J1 · ${sessionConfig.p1Name}` : sessionConfig.p1Name,
            sessionConfig.p1Character === 'turnoman' ? '#240b12' : '#fff7fb',
            sessionConfig.p1Character === 'turnoman' ? '#ff162c' : '#d94884'
          )
        : null;
    if (p1Tag) nubelle.root.add(p1Tag.sprite);
    const p1SleepZzz = createSleepZzzSprite();
    const p1EmoteBubble = createEmoteBubbleSprite();
    nubelle.root.add(p1SleepZzz.sprite, p1EmoteBubble.sprite);

    const p1CloudMount = createCloudMountMesh();
    nubelle.root.add(p1CloudMount);

    // Single shared real-time Reflector (shown only when a player looks into a house mirror on GPU)
    const mirrorReflectorGeo = new THREE.PlaneGeometry(3.2, 2.1);
    const mirrorReflector = !isSoftwareGl
      ? new Reflector(mirrorReflectorGeo, {
          clipBias: 0.003,
          textureWidth: 512,
          textureHeight: 512,
          color: 0xdff6ff,
        })
      : null;
    if (mirrorReflector) {
      mirrorReflector.visible = false;
      scene.add(mirrorReflector);
    }

    // Spawn Player 2 for Local Split-Screen (or pooled metallic GRAY Robotina Bot for minigames)
    const p2Rig: NubelleRig | null =
      isLocalSplit || !isOnline
        ? createCharacterRig(
            isLocalSplit ? sessionConfig.p2Character : 'robotina',
            maxAniso,
            !isLocalSplit
          )
        : null;
    let p2Tag: NameTagRuntime | null = null;
    let p2SleepZzz: NameTagRuntime | null = null;
    let p2EmoteBubble: EmoteBubbleRuntime | null = null;
    let p2CloudMount: THREE.Group | null = null;
    if (p2Rig) {
      p2Rig.root.scale.setScalar(0.84);
      p2Rig.root.position.set(-15.8, 0, 4.2);
      p2Rig.root.rotation.y = Math.PI / 2;
      p2Rig.root.visible = isLocalSplit;
      p2Rig.setColorMode?.(isLocalSplit ? p2TurnoColorRef.current : 'gray');
      p2Tag = createNameTagSprite(
        isLocalSplit ? `J2 · ${sessionConfig.p2Name}` : '🤖 Robotina (Bot)',
        isLocalSplit && sessionConfig.p2Character === 'turnoman' ? '#240b12' : '#2a303a',
        isLocalSplit && sessionConfig.p2Character === 'turnoman' ? '#ff162c' : '#e2e8f0'
      );
      p2Rig.root.add(p2Tag.sprite);
      p2SleepZzz = createSleepZzzSprite();
      p2EmoteBubble = createEmoteBubbleSprite();
      p2CloudMount = createCloudMountMesh();
      p2Rig.root.add(p2SleepZzz.sprite, p2EmoteBubble.sprite, p2CloudMount);
      scene.add(p2Rig.root);
    }

    // 2 Smart AI Park Robot Bots (always metallic GRAY with periodic robot beeps!)
    const parkBots = [
      {
        id: 'bot-robotina',
        name: 'Robotina',
        character: 'robotina' as CharacterId,
        rig: createCharacterRig('robotina', maxAniso, true),
        tag: createNameTagSprite('🤖 Robotina (Bot)', '#2a303a', '#cbd5e1'),
        spot: OXXO_PARK_BOT_SPOTS[0],
        phase: 0,
      },
      {
        id: 'bot-alfa5',
        name: 'Alfa-5',
        character: 'alfa5' as CharacterId,
        rig: createCharacterRig('alfa5', maxAniso, true),
        tag: createNameTagSprite('🤖 Alfa-5 (Bot)', '#2a303a', '#cbd5e1'),
        spot: OXXO_PARK_BOT_SPOTS[1],
        phase: Math.PI * 0.8,
      },
    ];
    parkBots.forEach((b) => {
      b.rig.setColorMode?.('gray');
      b.rig.root.scale.setScalar(0.84);
      b.rig.root.position.set(b.spot.x, 0.14, b.spot.z);
      b.rig.root.rotation.y = b.spot.yaw;
      b.rig.root.add(b.tag.sprite);
      scene.add(b.rig.root);
    });

    // Rompeventanas 3D Handheld Destruction Weapons + Pooled Stinky Tomato Projectiles
    type DuelWeaponRigMap = Record<WindowDuelWeaponId, THREE.Group>;
    const attachDuelWeaponsToRig = (rig: NubelleRig): DuelWeaponRigMap => {
      const holder = new THREE.Group();
      holder.position.set(0, -0.52, 0.08);
      holder.rotation.x = Math.PI * 0.36;
      rig.rightArmGroup.add(holder);
      const map: DuelWeaponRigMap = {
        mazo: buildWindowDuelWeaponMesh('mazo'),
        manzana: buildWindowDuelWeaponMesh('manzana'),
        escoba: buildWindowDuelWeaponMesh('escoba'),
        corazon: buildWindowDuelWeaponMesh('corazon'),
      };
      (Object.keys(map) as WindowDuelWeaponId[]).forEach((wid) => {
        map[wid].visible = false;
        holder.add(map[wid]);
      });
      return map;
    };
    const syncDuelWeaponVisible = (
      map: DuelWeaponRigMap | null | undefined,
      activeWeapon: WindowDuelWeaponId | null
    ) => {
      if (!map) return;
      (Object.keys(map) as WindowDuelWeaponId[]).forEach((wid) => {
        map[wid].visible = activeWeapon === wid;
      });
    };
    const p1DuelWeapons = attachDuelWeaponsToRig(nubelle);
    const p2DuelWeapons = p2Rig ? attachDuelWeaponsToRig(p2Rig) : null;
    const botDuelWeapons = parkBots.map((b) => attachDuelWeaponsToRig(b.rig));
    const remoteDuelWeapons = new Map<string, DuelWeaponRigMap>();

    interface StinkyProjRuntime {
      active: boolean;
      ownerId: string;
      ownerName: string;
      targetId: string | null;
      homingActive: boolean;
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      life: number;
      group: THREE.Group;
    }
    const stinkyProjGeo = new THREE.SphereGeometry(0.28, 10, 8);
    const stinkyProjMat = new THREE.MeshStandardMaterial({
      color: 0x65a30d,
      emissive: 0x4d7c0f,
      emissiveIntensity: 0.4,
      roughness: 0.38,
    });
    const stinkyFumeGeo = new THREE.TorusGeometry(0.38, 0.05, 6, 12);
    const stinkyFumeMat = new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      transparent: true,
      opacity: 0.72,
    });
    const stinkyProjPool: StinkyProjRuntime[] = [];
    for (let si = 0; si < 8; si++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(stinkyProjGeo, stinkyProjMat);
      const fume = new THREE.Mesh(stinkyFumeGeo, stinkyFumeMat);
      fume.rotation.x = Math.PI / 2;
      g.add(body, fume);
      g.visible = false;
      scene.add(g);
      stinkyProjPool.push({
        active: false,
        ownerId: '',
        ownerName: '',
        targetId: null,
        homingActive: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        group: g,
      });
    }
    const spawnStinkyProjectile = (
      ownerId: string,
      ownerName: string,
      sx: number,
      sy: number,
      sz: number,
      yaw: number
    ) => {
      const slot = stinkyProjPool.find((sp) => !sp.active);
      if (!slot) return;

      const dr = duelRef.current;
      const fwdX = Math.sin(yaw);
      const fwdZ = Math.cos(yaw);
      const throwSpeed = 23.5;

      // Gather unarrested rival candidates for 80% effective auto-aim!
      const candidates: Array<{ id: string; x: number; y: number; z: number; score: number }> = [];
      const addCand = (id: string, tx: number, ty: number, tz: number) => {
        if (id === ownerId) return;
        const dx = tx - sx;
        const dz = tz - sz;
        const dist = Math.hypot(dx, dz);
        if (dist > 40 || dist < 0.4) return;
        const dot = (dx * fwdX + dz * fwdZ) / dist;
        // Prioritize targets ahead and close by
        candidates.push({ id, x: tx, y: ty, z: tz, score: dist - dot * 9.5 });
      };
      if (dr.active) {
        if (!dr.p1Arrested) addCand('self', player.x, player.y, player.z);
        if (isLocalSplit && !dr.p2Arrested) addCand('local-p2', player2.x, player2.y, player2.z);
        if (dr.bot0Active && !dr.bot0Arrested) addCand('bot0', dr.bot0X, dr.bot0Y, dr.bot0Z);
        if (dr.bot1Active && !dr.bot1Arrested) addCand('bot1', dr.bot1X, dr.bot1Y, dr.bot1Z);
        if (isOnline) {
          remotePlayers.forEach((rp, uid) => {
            if (!dr.remoteArrested[uid]) {
              addCand(`remote:${uid}`, rp.renderX, rp.renderY, rp.renderZ);
            }
          });
        }
      }
      candidates.sort((a, b) => a.score - b.score);
      const bestTarget = candidates[0] || null;

      let launchYaw = yaw;
      let vx = fwdX * throwSpeed;
      let vz = fwdZ * throwSpeed;
      let vy = 4.4;
      let targetId: string | null = null;
      let homingActive = false;

      if (bestTarget) {
        const dx = bestTarget.x - sx;
        const dz = bestTarget.z - sz;
        const hDist = Math.max(0.6, Math.hypot(dx, dz));
        const flightT = THREE.MathUtils.clamp(hDist / throwSpeed, 0.08, 1.85);
        const dy = bestTarget.y + 1.0 - (sy + 1.2);
        const exactYaw = Math.atan2(dx, dz);
        const isHuman = ownerId === 'self' || ownerId === 'local-p2';
        const autoAimHit = Math.random() < (isHuman ? 0.8 : 0.62);

        if (autoAimHit) {
          launchYaw = exactYaw;
          targetId = bestTarget.id;
          homingActive = true;
          vx = Math.sin(launchYaw) * throwSpeed;
          vz = Math.cos(launchYaw) * throwSpeed;
          vy = dy / flightT + 0.5 * 14.5 * flightT;
        } else {
          const missSign = Math.random() < 0.5 ? -1 : 1;
          launchYaw = exactYaw + missSign * (0.24 + Math.random() * 0.14);
          vx = Math.sin(launchYaw) * throwSpeed;
          vz = Math.cos(launchYaw) * throwSpeed;
          vy = Math.max(3.6, dy / flightT + 0.5 * 14.5 * flightT);
        }
        if (ownerId === 'self') player.yaw = launchYaw;
        else if (ownerId === 'local-p2') player2.yaw = launchYaw;
      }

      const lFwdX = Math.sin(launchYaw);
      const lFwdZ = Math.cos(launchYaw);
      slot.active = true;
      slot.ownerId = ownerId;
      slot.ownerName = ownerName;
      slot.targetId = targetId;
      slot.homingActive = homingActive;
      slot.x = sx + lFwdX * 0.85;
      slot.y = sy + 1.2;
      slot.z = sz + lFwdZ * 0.85;
      slot.vx = vx;
      slot.vy = vy;
      slot.vz = vz;
      slot.life = 2.6;
      slot.group.position.set(slot.x, slot.y, slot.z);
      slot.group.visible = true;
    };

    // Companion Pets (Fluffy Dog with fur physics & Glossy Hairless Sphynx Cat with giant detailed eyes)
    const petRigs: Record<PetKind, PetRig> = {
      fluffyDog: buildFluffyDogPet(),
      sphynxCat: buildSphynxCatPet(maxAniso),
    };
    petRigs.fluffyDog.root.visible = false;
    petRigs.sphynxCat.root.visible = false;
    scene.add(petRigs.fluffyDog.root, petRigs.sphynxCat.root);
    const petState = {
      x: -17.6,
      y: 0,
      z: 3.1,
      yaw: 0,
      playTimer: 0,
      playOrbitAng: 0,
      hungerAccum: 0,
      warnCooldown: 0,
    };
    let aiActionTimer = 0;
    let aiRandomSpotIdx = 0;

    // Pooled Goalkeeper & Support AI Bots (visible during Fútbol Tomate 2v2 when < 4 humans)
    interface SoccerBotRuntime {
      id: string;
      team: 'A' | 'B';
      role: 'gk' | 'support';
      rig: NubelleRig;
      tag: NameTagRuntime;
      x: number;
      z: number;
      yaw: number;
      active: boolean;
      moving: boolean;
      sprint: boolean;
      passCooldown: number;
      kickTimer: number;
      diveTimer?: number;
      diveDirZ?: number;
      diveOutcome?: 'none' | 'catch' | 'rebound' | 'fall';
      fallTimer?: number;
    }
    const soccerBotSpecs: Array<{
      id: string;
      team: 'A' | 'B';
      role: 'gk' | 'support';
      char: CharacterId;
      label: string;
      bg: string;
      fg: string;
    }> = [
      { id: 'bot-a', team: 'A', role: 'gk', char: 'perrito', label: 'IA A · Portero', bg: '#e6f6ff', fg: '#176db8' },
      { id: 'bot-b1', team: 'B', role: 'gk', char: 'nubelle', label: 'IA B · Portero', bg: '#fff3e0', fg: '#cc6012' },
      { id: 'bot-b2', team: 'B', role: 'support', char: 'perrito', label: 'IA B2 · Defensa', bg: '#fff3e0', fg: '#cc6012' },
    ];
    const soccerBots: SoccerBotRuntime[] = soccerBotSpecs.map((spec) => {
      const rig = createCharacterRig(spec.char, maxAniso);
      rig.root.scale.setScalar(0.84);
      rig.root.visible = false;
      const tag = createNameTagSprite(spec.label, spec.bg, spec.fg);
      rig.root.add(tag.sprite);
      scene.add(rig.root);
      return {
        id: spec.id,
        team: spec.team,
        role: spec.role,
        rig,
        tag,
        x: SOCCER_FIELD.cx,
        z: SOCCER_FIELD.cz,
        yaw: spec.team === 'A' ? Math.PI / 2 : -Math.PI / 2,
        active: false,
        moving: false,
        sprint: false,
        passCooldown: 0,
        kickTimer: 0,
        diveTimer: 0,
        diveDirZ: 1,
        diveOutcome: 'none',
        fallTimer: 0,
      };
    });



    // Remote Players Map (for Online WebSocket Multiplayer)
    interface RemotePlayerRuntime {
      state: RemotePlayerState;
      character: CharacterId;
      rig: NubelleRig;
      tag: NameTagRuntime;
      sleepZzz: NameTagRuntime;
      emoteBubble: EmoteBubbleRuntime;
      emote: EmoteId | null;
      emoteTimer: number;
      emoteLastSeq: number;
      renderX: number;
      renderY: number;
      renderZ: number;
      renderYaw: number;
      dodgeTimer: number;
      dodgeTilt: number;
    }
    const remotePlayers = new Map<string, RemotePlayerRuntime>();

    const spawnOrUpdateRemotePlayer = (rp: RemotePlayerState) => {
      let entry = remotePlayers.get(rp.id);
      if (!entry) {
        const rig = createCharacterRig(rp.character, maxAniso);
        rig.root.scale.setScalar(0.84);
        rig.root.position.set(rp.x, rp.y, rp.z);
        rig.root.rotation.y = rp.yaw;
        rig.setColorMode?.(rp.turnoColor || 'red_black');
        rig.setAccessories(rp.equipped || {});
        const tagBg =
          rp.character === 'turnoman'
            ? '#240b12'
            : rp.character === 'perrito'
              ? '#f1ecff'
              : '#eef8ff';
        const tagFg =
          rp.character === 'turnoman'
            ? '#ff162c'
            : rp.character === 'perrito'
              ? '#1f2029'
              : '#2e7ec2';
        const tag = createNameTagSprite(rp.name, tagBg, tagFg);
        const sleepZzz = createSleepZzzSprite();
        const emoteBubble = createEmoteBubbleSprite();
        const initEmote = rp.emote && EMOTE_META_MAP[rp.emote] ? rp.emote : null;
        if (initEmote) {
          emoteBubble.setEmote(initEmote);
        }
        rig.root.add(tag.sprite, sleepZzz.sprite, emoteBubble.sprite);
        scene.add(rig.root);
        entry = {
          state: { ...rp },
          character: rp.character,
          rig,
          tag,
          sleepZzz,
          emoteBubble,
          emote: initEmote,
          emoteTimer: initEmote ? 3.2 : 0,
          emoteLastSeq: Number(rp.emoteSeq || 0),
          renderX: rp.x,
          renderY: rp.y,
          renderZ: rp.z,
          renderYaw: rp.yaw,
          dodgeTimer: 0,
          dodgeTilt: 0,
        };
        remotePlayers.set(rp.id, entry);
      } else {
        if (entry.character !== rp.character) {
          scene.remove(entry.rig.root);
          entry.tag.dispose();
          entry.sleepZzz.dispose();
          entry.emoteBubble.dispose();
          entry.rig.dispose();
          const newRig = createCharacterRig(rp.character, maxAniso);
          newRig.root.scale.setScalar(0.84);
          newRig.root.position.set(entry.renderX, entry.renderY, entry.renderZ);
          newRig.root.rotation.y = entry.renderYaw;
          const tagBg2 =
            rp.character === 'turnoman'
              ? '#240b12'
              : rp.character === 'perrito'
                ? '#f1ecff'
                : '#eef8ff';
          const tagFg2 =
            rp.character === 'turnoman'
              ? '#ff162c'
              : rp.character === 'perrito'
                ? '#1f2029'
                : '#2e7ec2';
          const newTag = createNameTagSprite(rp.name, tagBg2, tagFg2);
          const newSleepZzz = createSleepZzzSprite();
          const newEmoteBubble = createEmoteBubbleSprite();
          newRig.root.add(newTag.sprite, newSleepZzz.sprite, newEmoteBubble.sprite);
          scene.add(newRig.root);
          entry.rig = newRig;
          entry.tag = newTag;
          entry.sleepZzz = newSleepZzz;
          entry.emoteBubble = newEmoteBubble;
          entry.character = rp.character;
        }
        const seq = Number(rp.emoteSeq || 0);
        if (seq !== entry.emoteLastSeq && rp.emote && EMOTE_META_MAP[rp.emote]) {
          entry.emoteLastSeq = seq;
          entry.emote = rp.emote;
          entry.emoteTimer = 3.2;
        } else if (!rp.emote && entry.emoteTimer <= 0) {
          entry.emote = null;
        }
        entry.state = { ...rp };
        entry.rig.setColorMode?.(rp.turnoColor || 'red_black');
        entry.rig.setAccessories(rp.equipped || {});
      }
      setOnlinePlayerCount(1 + remotePlayers.size);
    };

    const removeRemotePlayer = (id: string) => {
      const entry = remotePlayers.get(id);
      if (!entry) return;
      scene.remove(entry.rig.root);
      entry.tag.dispose();
      entry.sleepZzz.dispose();
      entry.emoteBubble.dispose();
      entry.rig.dispose();
      remotePlayers.delete(id);
      setOnlinePlayerCount(1 + remotePlayers.size);
    };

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

    // Player physics & camera state (P1 + P2)
    interface PlayerRuntime {
      x: number;
      y: number;
      z: number;
      vy: number;
      yaw: number;
      grounded: boolean;
      coyoteTimer: number;
      jumpBufferTimer: number;
      punchTimer: number;
      slashTimer: number;
      dodgeTimer: number;
      dodgeTilt: number;
      hurtTimer: number;
      knockVx: number;
      knockVz: number;
      stepSoundAccum: number;
      isMoving: boolean;
      sittingOn: InteractiveObject | null;
      lyingOn: InteractiveObject | null;
      isSleeping: boolean;
      mirrorTarget: InteractiveObject | null;
      mirrorPoseTimer: number;
      preSitPos: { x: number; z: number } | null;
      seesawBoostPhase: number;
      emote: EmoteId | null;
      emoteTimer: number;
      emoteSeq: number;
      slideAnim: {
        stage: 'climb' | 'launch' | 'slide' | 'land';
        climb: THREE.Vector3;
        top: THREE.Vector3;
        start: THREE.Vector3;
        end: THREE.Vector3;
        land: THREE.Vector3;
        progress: number;
      } | null;
    }

    const player: PlayerRuntime = {
      x: -19.0,
      y: 0,
      z: 4.2,
      vy: 0,
      yaw: Math.PI / 2,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      punchTimer: 0,
      slashTimer: 0,
      dodgeTimer: 0,
      dodgeTilt: 0,
      hurtTimer: 0,
      knockVx: 0,
      knockVz: 0,
      stepSoundAccum: 0.22,
      isMoving: false,
      sittingOn: null,
      lyingOn: null,
      isSleeping: false,
      mirrorTarget: null,
      mirrorPoseTimer: 0,
      preSitPos: null,
      seesawBoostPhase: 0,
      emote: null,
      emoteTimer: 0,
      emoteSeq: 0,
      slideAnim: null,
    };

    const player2: PlayerRuntime = {
      x: -15.8,
      y: 0,
      z: 4.2,
      vy: 0,
      yaw: Math.PI / 2,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      punchTimer: 0,
      slashTimer: 0,
      dodgeTimer: 0,
      dodgeTilt: 0,
      hurtTimer: 0,
      knockVx: 0,
      knockVz: 0,
      stepSoundAccum: 0.22,
      isMoving: false,
      sittingOn: null,
      lyingOn: null,
      isSleeping: false,
      mirrorTarget: null,
      mirrorPoseTimer: 0,
      preSitPos: null,
      seesawBoostPhase: 0,
      emote: null,
      emoteTimer: 0,
      emoteSeq: 0,
      slideAnim: null,
    };

    const camState = {
      yaw: -Math.PI * 0.52,
      pitch: 0.38,
      distance: 7.8,
      effectiveDist: 7.8,
      dragging: false,
      lastX: 0,
      lastY: 0,
      downX: 0,
      downY: 0,
      pointerId: -1,
    };

    const cam2State = {
      yaw: -Math.PI * 0.52,
      pitch: 0.38,
      distance: 7.8,
      effectiveDist: 7.8,
      dragging: false,
      lastX: 0,
      lastY: 0,
      downX: 0,
      downY: 0,
      pointerId: -1,
    };

    const openDoorsSet = new Set<number>();
    const brokenCollidersSet = new Set<number>();

    const applyRemoteBreak = (id: string, destroyed: boolean) => {
      const b = world.breakables.find((item) => item.id === id);
      if (!b || b.broken) return;
      b.shakeTimer = 0.28;
      spawnShards(
        b.worldPos.x,
        Math.max(0.9, b.worldPos.y),
        b.worldPos.z,
        b.kind,
        destroyed ? 12 : 5
      );
      if (destroyed) {
        b.hp = 0;
        b.broken = true;
        for (let m = 0; m < b.meshes.length; m++) {
          b.meshes[m].visible = false;
        }
        if (b.colliderIndices) {
          for (let c = 0; c < b.colliderIndices.length; c++) {
            brokenCollidersSet.add(b.colliderIndices[c]);
          }
        }
        if (b.linkedInteractiveId) {
          const linked = world.interactives.find(
            (it) => it.id === b.linkedInteractiveId
          );
          if (linked) linked.broken = true;
        }
        setBrokenCount((prev) => prev + 1);
      }
    };

    // Connect or reuse live Online Room Client if online mode is active
    let onlineClient: OnlineRoomClient | null = null;
    if (isOnline) {
      const onlineCallbacks: OnlineClientCallbacks = {
          onStatusChange: (status: OnlineStatus) => {
            setOnlineStatus(status);
          },
          onRoomError: (msg) => {
            showToast(msg);
          },
          onP2PChange: (count) => {
            setP2pCount(count);
          },
          onVoiceState: (vs) => {
            setVoiceState(vs);
          },
          onInit: (payload) => {
            setActiveRoomCode(payload.code);
            showToast(`Conectado a sala ${payload.code}`);
            payload.players.forEach((rp) => spawnOrUpdateRemotePlayer(rp));
            // Sync room doors, broken items & chalkboards
            Object.entries(payload.doors).forEach(([doorId, open]) => {
              const item = world.interactives.find((it) => it.id === doorId);
              if (item && item.kind === 'door') {
                item.isOpen = open;
                if (item.doorColliderIndex !== undefined) {
                  if (open) openDoorsSet.add(item.doorColliderIndex);
                  else openDoorsSet.delete(item.doorColliderIndex);
                }
                item.actionLabel = open ? 'Cerrar Puerta' : 'Abrir Puerta';
              }
            });
            Object.entries(payload.broken).forEach(([breakId, isBroken]) => {
              if (isBroken) applyRemoteBreak(breakId, true);
            });
            Object.entries(payload.chalkboards).forEach(([boardId, idx]) => {
              const board = world.interactives.find((it) => it.id === boardId);
              if (board && board.chalkCanvas && board.chalkTexture) {
                board.chalkIndex = idx;
                drawChalkboardSlide(board.chalkCanvas, idx, 'Academia Arcoíris');
                board.chalkTexture.needsUpdate = true;
              }
            });
            if (payload.players.length > 0) {
              const firstOpp = payload.players[0];
              if (
                sessionConfig.gameMode === 'manzanotas' &&
                !manzanotasRef.current.active &&
                !manzanotasRef.current.autoInvitedOnline
              ) {
                manzanotasRef.current.autoInvitedOnline = true;
                onlineClient?.sendManzanotasInvite(firstOpp.id);
                showToast(`🍎 Invitación de Manzanotas enviada a ${firstOpp.name}`);
              } else if (
                sessionConfig.gameMode === 'jump_rope' &&
                !jumpRopeRef.current.active &&
                !jumpRopeRef.current.autoInvitedOnline
              ) {
                jumpRopeRef.current.autoInvitedOnline = true;
                onlineClient?.sendRopeInvite(firstOpp.id);
                showToast(`🌲 Invitación de Salta la Cuerda enviada a ${firstOpp.name}`);
              } else if (
                sessionConfig.gameMode === 'kart_race' &&
                !kartRaceRef.current.active &&
                !kartRaceRef.current.autoInvitedOnline
              ) {
                kartRaceRef.current.autoInvitedOnline = true;
                payload.players.forEach((pl) => {
                  onlineClient?.sendRaceInvite(pl.id, selectedRaceThemeRef.current);
                });
                showToast(
                  payload.players.length > 1
                    ? `🏎️ Invitación de Carrera enviada a ${payload.players.length} jugadores`
                    : `🏎️ Invitación de Carrera Bocas enviada a ${firstOpp.name}`
                );
              } else if (
                sessionConfig.gameMode === 'find_rabbit' &&
                !findRabbitRef.current.active &&
                !findRabbitRef.current.autoInvitedOnline
              ) {
                findRabbitRef.current.autoInvitedOnline = true;
                onlineClient?.sendRabbitInvite(firstOpp.id);
                showToast(`🐰 Invitación de Encontrar al Conejo enviada a ${firstOpp.name}`);
              } else if (
                sessionConfig.gameMode === 'floor_lava' &&
                !floorLavaRef.current.active &&
                !floorLavaRef.current.autoInvitedOnline
              ) {
                floorLavaRef.current.autoInvitedOnline = true;
                onlineClient?.sendLavaInvite(firstOpp.id);
                showToast(`🌋 Invitación de El Piso es Lava enviada a ${firstOpp.name}`);
              } else if (
                sessionConfig.gameMode === 'mini_scream' &&
                !miniScreamRef.current.active &&
                !miniScreamRef.current.autoInvitedOnline
              ) {
                miniScreamRef.current.autoInvitedOnline = true;
                onlineClient?.sendMiniInvite(firstOpp.id);
                showToast(`👻 Invitación de Míniminijuego enviada a ${firstOpp.name}`);
              } else if (
                sessionConfig.gameMode === 'tag' &&
                !tagRef.current.active &&
                !tagRef.current.autoInvitedOnline
              ) {
                tagRef.current.autoInvitedOnline = true;
                onlineClient?.sendTagInvite(firstOpp.id);
                showToast(`🌈 Invitación de Las Traes enviada a ${firstOpp.name}`);
              } else if (
                sessionConfig.gameMode === 'tomato_soccer' &&
                !tomatoSoccerRef.current.active &&
                !tomatoSoccerRef.current.autoInvitedOnline
              ) {
                tomatoSoccerRef.current.autoInvitedOnline = true;
                payload.players.forEach((pl) => {
                  onlineClient?.sendSoccerInvite(pl.id);
                });
                showToast(
                  payload.players.length > 1
                    ? `🍅 Invitación de Fútbol 2v2 enviada a ${payload.players.length} jugadores`
                    : `🍅 Invitación de Fútbol Tomate 2v2 enviada a ${firstOpp.name}`
                );
              } else if (
                sessionConfig.gameMode === 'equilibrion' &&
                !equilibrionRef.current.active &&
                !equilibrionRef.current.autoInvitedOnline
              ) {
                equilibrionRef.current.autoInvitedOnline = true;
                onlineClient?.sendEquilibrionInvite(firstOpp.id);
                showToast(`🌋 Invitación de Equilibrion enviada a ${firstOpp.name}`);
              }
            }
          },
          onPlayerJoined: (rp) => {
            spawnOrUpdateRemotePlayer(rp);
            triggerNewPlayerBanner(rp.name, rp.character);
            showToast(`🎉 ¡${rp.name} se acaba de unir a la sala!`);
            if (
              sessionConfig.gameMode === 'manzanotas' &&
              !manzanotasRef.current.active &&
              !manzanotasRef.current.autoInvitedOnline
            ) {
              manzanotasRef.current.autoInvitedOnline = true;
              onlineClient?.sendManzanotasInvite(rp.id);
              showToast(`🍎 Invitación de Manzanotas enviada a ${rp.name}`);
            } else if (
              sessionConfig.gameMode === 'jump_rope' &&
              !jumpRopeRef.current.active &&
              !jumpRopeRef.current.autoInvitedOnline
            ) {
              jumpRopeRef.current.autoInvitedOnline = true;
              onlineClient?.sendRopeInvite(rp.id);
              showToast(`🌲 Invitación de Salta la Cuerda enviada a ${rp.name}`);
            } else if (
              sessionConfig.gameMode === 'kart_race' &&
              !kartRaceRef.current.active &&
              !kartRaceRef.current.autoInvitedOnline
            ) {
              kartRaceRef.current.autoInvitedOnline = true;
              onlineClient?.sendRaceInvite(rp.id, selectedRaceThemeRef.current);
              showToast(`🏎️ Invitación de Carrera Bocas enviada a ${rp.name}`);
            } else if (
              sessionConfig.gameMode === 'find_rabbit' &&
              !findRabbitRef.current.active &&
              !findRabbitRef.current.autoInvitedOnline
            ) {
              findRabbitRef.current.autoInvitedOnline = true;
              onlineClient?.sendRabbitInvite(rp.id);
              showToast(`🐰 Invitación de Encontrar al Conejo enviada a ${rp.name}`);
            } else if (
              sessionConfig.gameMode === 'floor_lava' &&
              !floorLavaRef.current.active &&
              !floorLavaRef.current.autoInvitedOnline
            ) {
              floorLavaRef.current.autoInvitedOnline = true;
              onlineClient?.sendLavaInvite(rp.id);
              showToast(`🌋 Invitación de El Piso es Lava enviada a ${rp.name}`);
            } else if (
              sessionConfig.gameMode === 'mini_scream' &&
              !miniScreamRef.current.active &&
              !miniScreamRef.current.autoInvitedOnline
            ) {
              miniScreamRef.current.autoInvitedOnline = true;
              onlineClient?.sendMiniInvite(rp.id);
              showToast(`👻 Invitación de Míniminijuego enviada a ${rp.name}`);
            } else if (
              sessionConfig.gameMode === 'tag' &&
              !tagRef.current.active &&
              !tagRef.current.autoInvitedOnline
            ) {
              tagRef.current.autoInvitedOnline = true;
              onlineClient?.sendTagInvite(rp.id);
              showToast(`🌈 Invitación de Las Traes enviada a ${rp.name}`);
            } else if (
              sessionConfig.gameMode === 'tomato_soccer' &&
              !tomatoSoccerRef.current.active &&
              !tomatoSoccerRef.current.autoInvitedOnline
            ) {
              tomatoSoccerRef.current.autoInvitedOnline = true;
              onlineClient?.sendSoccerInvite(rp.id);
              showToast(`🍅 Invitación de Fútbol Tomate 2v2 enviada a ${rp.name}`);
            } else if (
              sessionConfig.gameMode === 'equilibrion' &&
              !equilibrionRef.current.active &&
              !equilibrionRef.current.autoInvitedOnline
            ) {
              equilibrionRef.current.autoInvitedOnline = true;
              onlineClient?.sendEquilibrionInvite(rp.id);
              showToast(`🌋 Invitación de Equilibrion enviada a ${rp.name}`);
            }
          },
          onPlayerState: (rp) => {
            spawnOrUpdateRemotePlayer(rp);
          },
          onPlayerLeft: (id) => {
            const left = remotePlayers.get(id);
            if (left) showToast(`${left.state.name} salió de la sala`);
            removeRemotePlayer(id);
            setParkRemoteSeats((prev) => {
              if (!(id in prev)) return prev;
              const next = { ...prev };
              delete next[id];
              return next;
            });
          },
          onWorldDoor: (id, isOpen) => {
            const item = world.interactives.find((it) => it.id === id);
            if (item && item.kind === 'door') {
              item.isOpen = isOpen;
              if (item.doorColliderIndex !== undefined) {
                if (isOpen) openDoorsSet.add(item.doorColliderIndex);
                else openDoorsSet.delete(item.doorColliderIndex);
              }
              item.actionLabel = isOpen ? 'Cerrar Puerta' : 'Abrir Puerta';
            }
          },
          onWorldChalkboard: (id, chalkIndex) => {
            const board = world.interactives.find((it) => it.id === id);
            if (board && board.chalkCanvas && board.chalkTexture) {
              board.chalkIndex = chalkIndex;
              drawChalkboardSlide(board.chalkCanvas, chalkIndex, 'Academia Arcoíris');
              board.chalkTexture.needsUpdate = true;
            }
          },
          onWorldBreak: (id, destroyed) => {
            applyRemoteBreak(id, destroyed);
          },
          onWorldRepair: () => {
            brokenCollidersSet.clear();
            openDoorsSet.clear();
            world.repairAllBreakables();
            setBrokenCount(0);
            showToast('¡Sala reparada!');
          },
          onChatMsg: (msg) => {
            setChatMessages((prev) => [...prev.slice(-18), msg]);
            showToast(`${msg.name}: ${msg.text}`);
          },
          onDuelInvite: (payload) => {
            setIncomingDuelInvite({
              fromId: payload.fromId,
              fromName: payload.fromName,
            });
            retroAudio.playDuelStart(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
          },
          onDuelDeclined: (payload) => {
            showToast(`${payload.fromName} rechazó el duelo de ventanas`);
          },
          onDuelStart: (payload) => {
            const isChallenger = payload.challengerId === onlineClient?.selfId;
            const opponentId = isChallenger
              ? payload.opponentId
              : payload.challengerId;
            const opponentName = isChallenger
              ? payload.opponentName
              : payload.challengerName;
            brokenCollidersSet.clear();
            openDoorsSet.clear();
            world.repairAllBreakables();
            world.windowDuel.repairAll();
            setBrokenCount(0);
            setDuelWinner(null);
            const sp0 = world.windowDuel.getSpawnPos(isChallenger ? 0 : 1);
            player.sittingOn = null;
            player.preSitPos = null;
            player.slideAnim = null;
            player.x = sp0.x;
            player.y = sp0.y;
            player.z = sp0.z;
            player.vy = 0;
            player.yaw = sp0.yaw;
            duelRef.current = {
              ...duelRef.current,
              active: true,
              phase: 'weapon_select',
              countdown: 3,
              countdownAccum: 0,
              ahoraTimer: 0,
              timeLeft: payload.durationSec || WINDOW_DUEL_ARENA.durationSec,
              p1Score: 0,
              p2Score: 0,
              bot0Score: 0,
              bot1Score: 0,
              opponentId,
              opponentName,
              isLocal: false,
              isSolo: false,
              p1Arrested: false,
              p2Arrested: false,
              bot0Arrested: false,
              bot1Arrested: false,
              remoteWeapons: {},
              remoteArrested: {},
              remoteScores: {},
              p1SlowTimer: 0,
              p2SlowTimer: 0,
              bot0SlowTimer: 0,
              bot1SlowTimer: 0,
              p1StinkyAmmo: 0,
              p2StinkyAmmo: 0,
              bot0StinkyAmmo: 0,
              bot1StinkyAmmo: 0,
              policePhase: 'clear',
              policeTimer: 0,
              policeCooldown: 12,
              neighborAlert: 0,
              spectating: false,
              bot0Active: parkBotCountRef.current >= 1,
              bot1Active: parkBotCountRef.current >= 2,
            };
            setDuelHud({
              active: true,
              phase: 'weapon_select',
              countdown: 3,
              ahoraBanner: false,
              timeLeft: Math.ceil(payload.durationSec || WINDOW_DUEL_ARENA.durationSec),
              p1Score: 0,
              p2Score: 0,
              opponentName,
              weapon: duelRef.current.p1Weapon,
              policePhase: 'clear',
              policeSecLeft: 0,
              neighborAlert: 0,
              p1Slowed: false,
              p1StinkyAmmo: 0,
              p1Arrested: false,
              spectating: false,
              nearRoofDog: false,
              scores: [],
            });
            setTalkModalTarget(null);
            setIncomingDuelInvite(null);
            retroAudio.playDuelStart(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 28);
            showToast(
              `🔨 ¡Rompeventanas vs ${opponentName}! Elige tu arma en la calle mexicana`
            );
          },
          onDuelPoint: (payload) => {
            if (duelRef.current.active) {
              duelRef.current.remoteScores[payload.fromId] =
                (duelRef.current.remoteScores[payload.fromId] || 0) + 1;
              if (payload.fromId === duelRef.current.opponentId) {
                duelRef.current.p2Score += 1;
              }
            }
          },
          onDuelAction: (payload) => {
            const dr = duelRef.current;
            if (!dr.active) return;
            const { sfxEnabled: sfx, volume: vol } = settingsRef.current;
            if (payload.kind === 'weapon' && payload.weapon) {
              dr.remoteWeapons[payload.fromId] = payload.weapon as WindowDuelWeaponId;
            } else if (payload.kind === 'break' && typeof payload.winIndex === 'number') {
              const bw = world.windowDuel.breakWindowByIndex(payload.winIndex);
              if (bw) {
                spawnWindowBurstFx(bw);
                retroAudio.playGlassBurst(bw.index, sfx, vol * 0.8);
                world.windowDuel.agitateRandomDogs(2, 4.0);
                dr.neighborAlert = Math.min(100, dr.neighborAlert + 12);
                const extraPts = Math.max(0, bw.points - 1);
                if (extraPts > 0) {
                  dr.remoteScores[payload.fromId] =
                    (dr.remoteScores[payload.fromId] || 0) + extraPts;
                  if (payload.fromId === dr.opponentId) {
                    dr.p2Score += extraPts;
                  }
                }
              }
            } else if (payload.kind === 'stinky_throw') {
              const rp = remotePlayers.get(payload.fromId);
              if (rp) {
                spawnStinkyProjectile(
                  payload.fromId,
                  payload.fromName,
                  rp.renderX,
                  rp.renderY,
                  rp.renderZ,
                  rp.renderYaw
                );
              }
            } else if (payload.kind === 'stinky_hit') {
              if (payload.targetId === onlineClient?.selfId) {
                dr.p1SlowTimer = 2.0;
                spawnShards(player.x, player.y + 1.0, player.z, 'stinkyGreen', 10);
                retroAudio.playStinkySplat(sfx, vol);
                showToast(`🤢 ¡${payload.fromName} te dio con un Tomate Apestoso! (-50% vel 2s)`);
              }
            } else if (payload.kind === 'pet_dog') {
              world.windowDuel.agitateRandomDogs(3, 4.5);
              retroAudio.playDogBark(true, sfx, vol * 0.8);
              dr.neighborAlert = Math.min(100, dr.neighborAlert + 32);
              dr.policeCooldown = Math.max(0.5, dr.policeCooldown - 4.5);
            } else if (payload.kind === 'arrested') {
              dr.remoteArrested[payload.fromId] = true;
              showToast(`🚔 ¡La policía atrapó a ${payload.fromName}!`);
            }
          },
          onAppleThrow: (payload) => {
            spawnGiantAppleProjectile(
              payload.x,
              payload.y,
              payload.z,
              payload.vx,
              payload.vy,
              payload.vz,
              false,
              true,
              payload.rainbow,
              payload.isMatchThrow
            );
            if (payload.rainbow) {
              retroAudio.playRainbowThrow(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
            } else {
              retroAudio.playPunch(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
            }
          },
          onManzanotasInvite: (payload) => {
            setIncomingManzanotasInvite({
              fromId: payload.fromId,
              fromName: payload.fromName,
            });
            retroAudio.playDuelStart(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
          },
          onManzanotasDeclined: (payload) => {
            showToast(`${payload.fromName} rechazó Lanzamiento de Manzanotas`);
          },
          onManzanotasStart: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const isChallenger = payload.challengerId === selfId;
            const opponentId = isChallenger
              ? payload.opponentId
              : payload.challengerId;
            const opponentName = isChallenger
              ? payload.opponentName
              : payload.challengerName;
            const p1Score = payload.scores[selfId] ?? 0;
            const p2Score = payload.scores[opponentId] ?? 0;
            const targetScore = payload.targetScore || 10;

            if (manzanotasRef.current.clouds) {
              for (const cl of manzanotasRef.current.clouds) scene.remove(cl.mesh);
            }
            const mzSpawn = world.manzanotas.getSpawnPos(isChallenger ? 0 : 1);
            player.sittingOn = null;
            player.preSitPos = null;
            player.slideAnim = null;
            nubelle.bodyGroup.rotation.set(0, 0, 0);
            player.x = mzSpawn.x;
            player.y = mzSpawn.y;
            player.z = mzSpawn.z;
            player.vy = 0;
            player.yaw = mzSpawn.yaw;
            manzanotasRef.current = {
              active: true,
              p1Score,
              p2Score,
              targetScore,
              opponentId,
              opponentName,
              isLocal: false,
              p1ThrowCd: 0,
              p1SlashCd: 0,
              p1DodgeCd: 0,
              p2ThrowCd: 0,
              p2SlashCd: 0,
              p2DodgeCd: 0,
              p1DodgeDir: 1,
              p2DodgeDir: 1,
              autoInvitedOnline: true,
              p1ShieldActive: false,
              p2ShieldActive: false,
              p1SprintTimer: 0,
              p1AimFps: false,
              p1Hp: 100,
              p2Hp: 100,
              clouds: [],
            };
            setManzanotasWinner(null);
            setTalkModalTarget(null);
            setIncomingManzanotasInvite(null);
            setManzanotasHud({
              active: true,
              p1Score,
              p2Score,
              targetScore,
              opponentName,
              throwCd: 0,
              slashCd: 0,
              dodgeCd: 0,
              p2ThrowCd: 0,
              p2SlashCd: 0,
              p2DodgeCd: 0,
              shieldActive: false,
              sprintLeft: 0,
              aimFps: false,
              p1Hp: 100,
              p2Hp: 100,
            });
            retroAudio.playDuelStart(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 30);
            showToast(
              `🍎 ¡Lanzamiento de Manzanotas vs ${opponentName}! Primero en ${targetScore} puntos gana`
            );
          },
          onManzanotasScore: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const oppId = manzanotasRef.current.opponentId;
            const p1Score = payload.scores[selfId] ?? manzanotasRef.current.p1Score;
            const p2Score = payload.scores[oppId] ?? manzanotasRef.current.p2Score;
            manzanotasRef.current.p1Score = p1Score;
            manzanotasRef.current.p2Score = p2Score;
            setManzanotasHud((prev) => ({
              ...prev,
              p1Score,
              p2Score,
            }));
            if (payload.scorerId === selfId) {
              retroAudio.playCoin(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🍎 ¡Impacto! +1 punto (${p1Score}/${manzanotasRef.current.targetScore})`);
            } else {
              retroAudio.playAppleSplat(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🍎 ¡${payload.scorerName} anotó un punto!`);
            }
          },
          onManzanotasWin: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const oppId = manzanotasRef.current.opponentId;
            const oppName = manzanotasRef.current.opponentName;
            const p1Score = payload.scores[selfId] ?? manzanotasRef.current.p1Score;
            const p2Score = payload.scores[oppId] ?? manzanotasRef.current.p2Score;
            const iWon = payload.winnerId === selfId;

            manzanotasRef.current.active = false;
            setManzanotasHud((prev) => ({ ...prev, active: false, p1Score, p2Score }));
            setManzanotasWinner({
              winnerName: payload.winnerName,
              iWon,
              p1Score,
              p2Score,
              opponentId: oppId,
              opponentName: oppName,
              isLocal: false,
            });
            if (iWon) {
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
              retroAudio.playSuccess(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 40);
              showToast('🏆 ¡Ganaste Lanzamiento de Manzanotas! +100 monedas');
            } else {
              retroAudio.playFail(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🏆 ¡${payload.winnerName} ganó Lanzamiento de Manzanotas!`);
            }
          },
          onManzanotasAction: (payload) => {
            const rp = remotePlayers.get(payload.fromId);
            if (!rp) return;
            if (payload.kind === 'slash') {
              rp.state.punchTimer = 0.24;
              spawnSlashArc(rp.renderX, rp.renderY + 1.0, rp.renderZ, payload.yaw);
              retroAudio.playSlash(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
            } else if (payload.kind === 'dodge') {
              rp.dodgeTimer = 0.24;
              rp.dodgeTilt = 0.52;
              for (let k = 0; k < 5; k++) {
                spawnRainbowTrail(
                  rp.renderX + (Math.random() - 0.5) * 0.7,
                  rp.renderY + 0.5 + Math.random() * 0.5,
                  rp.renderZ + (Math.random() - 0.5) * 0.7,
                  k,
                  0,
                  1.5,
                  0,
                  0.36
                );
              }
              retroAudio.playSideDodge(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
            }
          },
          onManzanotasEnded: (payload) => {
            manzanotasRef.current.active = false;
            setManzanotasHud((prev) => ({ ...prev, active: false }));
            showToast(`Partida de Manzanotas terminada por ${payload.byName}`);
          },
          onRopeInvite: (payload) => {
            setIncomingRopeInvite({ fromId: payload.fromId, fromName: payload.fromName });
            retroAudio.playDuelStart(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
          },
          onRopeDeclined: (payload) => {
            showToast(`${payload.fromName} rechazó Salta la Cuerda`);
          },
          onRopeStart: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const isChallenger = payload.challengerId === selfId;
            const oppId = isChallenger ? payload.opponentId : payload.challengerId;
            const oppName = isChallenger ? payload.opponentName : payload.challengerName;
            const starts = world.jumpRope.getStartPositions();
            const myPos = isChallenger ? starts.p1 : starts.p2;
            player.sittingOn = null;
            player.preSitPos = null;
            player.slideAnim = null;
            player.x = myPos.x;
            player.z = myPos.z;
            player.y = 0;
            player.vy = 0;
            player.yaw = myPos.yaw;
            jumpRopeRef.current = {
              active: true,
              phase: 'countdown',
              countdown: payload.countdownSec || 3,
              round: 1,
              p1Wins: 0,
              p2Wins: 0,
              localIsP1: isChallenger,
              ropeAngle: 0,
              level: 1,
              radPerSec: 3.1,
              speedTimer: 0,
              survivedSec: 0,
              laughTimer: 2.6,
              hitSent: false,
              opponentId: oppId,
              opponentName: oppName,
              isLocal: false,
              autoInvitedOnline: true,
            };
            setJumpRopeWinner(null);
            setTalkModalTarget(null);
            setIncomingRopeInvite(null);
            setJumpRopeHud({
              active: true,
              phase: 'countdown',
              countdown: 3,
              round: 1,
              p1Wins: 0,
              p2Wins: 0,
              level: 1,
              survivedSec: 0,
              opponentName: oppName,
            });
            camState.yaw = 0.68;
            camState.pitch = 0.2;
            camState.distance = 17.6;
            retroAudio.playCountdownBeep(
              false,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            retroAudio.playDemonJumpStartScream(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(`😈🔥 ¡AHHHH SALTAAAAAR! je-je-je · vs ${oppName}`);
          },
          onRopeGo: (payload) => {
            if (!jumpRopeRef.current.active) return;
            jumpRopeRef.current.phase = 'playing';
            jumpRopeRef.current.countdown = 0;
            jumpRopeRef.current.level = payload.level || 1;
            jumpRopeRef.current.radPerSec = payload.radPerSec || 3.1;
            jumpRopeRef.current.laughTimer = 1.0;
            setJumpRopeHud((prev) => ({
              ...prev,
              phase: 'playing',
              countdown: 0,
              level: payload.level || 1,
            }));
            retroAudio.playCountdownBeep(
              true,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            retroAudio.playSinisterLaugh(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast('😈 ¡El perrito empezó a girar la cuerda!');
          },
          onRopeSpeed: (payload) => {
            if (!jumpRopeRef.current.active) return;
            jumpRopeRef.current.level = payload.level;
            jumpRopeRef.current.radPerSec = payload.radPerSec;
            jumpRopeRef.current.laughTimer = 0.8;
            setJumpRopeHud((prev) => ({ ...prev, level: payload.level }));
            retroAudio.playSinisterLaugh(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(`😈 ¡Velocidad Nivel ${payload.level}!`);
          },
          onRopeRound: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const jrCur = jumpRopeRef.current;
            if (!jrCur.active) return;
            const oppId = jrCur.opponentId;
            const myWins = payload.scores?.[selfId] ?? (payload.winnerId === selfId ? jrCur.p1Wins + 1 : jrCur.p1Wins);
            const oppWins = payload.scores?.[oppId] ?? (payload.winnerId !== selfId ? jrCur.p2Wins + 1 : jrCur.p2Wins);
            const starts = world.jumpRope.getStartPositions();
            const myPos = jrCur.localIsP1 ? starts.p1 : starts.p2;
            player.x = myPos.x;
            player.z = myPos.z;
            player.y = 0;
            player.vy = 0;
            player.yaw = myPos.yaw;
            jrCur.phase = 'countdown';
            jrCur.countdown = 4;
            jrCur.round = payload.nextRound;
            jrCur.p1Wins = myWins;
            jrCur.p2Wins = oppWins;
            jrCur.ropeAngle = 0;
            jrCur.level = 1;
            jrCur.radPerSec = 3.1;
            jrCur.speedTimer = 0;
            jrCur.survivedSec = 0;
            jrCur.hitSent = false;
            jrCur.laughTimer = 2.6;
            setJumpRopeHud((prev) => ({
              ...prev,
              active: true,
              phase: 'countdown',
              countdown: 4,
              round: payload.nextRound,
              p1Wins: myWins,
              p2Wins: oppWins,
              level: 1,
              survivedSec: 0,
            }));
            retroAudio.playCountdownBeep(
              false,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            retroAudio.playDemonJumpStartScream(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(
              `🔥 Ronda ${payload.finishedRound}: ¡Ganó ${payload.winnerName}! (${myWins}-${oppWins}) · ¡AHHHH SALTAAAAAR! je-je-je`
            );
          },
          onRopeWin: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const iWon = payload.winnerId === selfId;
            const oppId = jumpRopeRef.current.opponentId;
            const oppName = jumpRopeRef.current.opponentName;
            const myWins = payload.scores?.[selfId] ?? (iWon ? 2 : jumpRopeRef.current.p1Wins);
            const oppWins = payload.scores?.[oppId] ?? (!iWon ? 2 : jumpRopeRef.current.p2Wins);
            const totalRounds = payload.totalRounds || Math.max(2, myWins + oppWins);
            jumpRopeRef.current.active = false;
            jumpRopeRef.current.phase = 'idle';
            jumpRopeRef.current.p1Wins = myWins;
            jumpRopeRef.current.p2Wins = oppWins;
            setJumpRopeHud((prev) => ({ ...prev, active: false }));
            setJumpRopeWinner({
              winnerName: payload.winnerName,
              loserName: payload.loserName,
              iWon,
              p1Wins: myWins,
              p2Wins: oppWins,
              totalRounds,
              level: payload.level,
              survivedSec: payload.survivedSec,
              opponentId: oppId,
              opponentName: oppName,
              isLocal: false,
            });
            if (iWon) {
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
              retroAudio.playSuccess(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🏆 ¡Ganaste la serie ${myWins}-${oppWins}! +100 monedas`);
            } else {
              retroAudio.playRopeSnap(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`💥 ¡Perdiste 2 veces! Ganó ${payload.winnerName} (${oppWins}-${myWins})`);
            }
          },
          onRopeEnded: (payload) => {
            jumpRopeRef.current.active = false;
            jumpRopeRef.current.phase = 'idle';
            setJumpRopeHud((prev) => ({ ...prev, active: false }));
            showToast(`Salta la Cuerda terminado por ${payload.byName}`);
          },
          onPlayerSlap: (payload) => {
            const selfId = onlineClient?.selfId || '';
            if (payload.targetId && payload.targetId !== selfId) return;
            const mag = Math.hypot(payload.dirX, payload.dirZ) || 1;
            const knockDur = 0.24;
            const knockDist = 1.76; // 2x opponent width (~0.88m * 2)
            const speed = knockDist / knockDur;
            slapStateRef.current.p1KnockTimer = knockDur;
            slapStateRef.current.p1KnockVx = (payload.dirX / mag) * speed;
            slapStateRef.current.p1KnockVz = (payload.dirZ / mag) * speed;
            retroAudio.playGiantSlap(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 34);
            showToast(`👋 ¡${payload.fromName} te dio una bofetada!`);
          },
          onParkLobbyUpdate: (payload) => {
            setParkRemoteSeats((prev) => {
              const next = { ...prev };
              if (payload.seatIndex < 0) {
                delete next[payload.fromId];
              } else {
                next[payload.fromId] = {
                  name: payload.fromName,
                  character: payload.character,
                  seatIndex: payload.seatIndex,
                  ready: payload.ready,
                  selectedGame: payload.selectedGame,
                  botCount: payload.botCount,
                };
              }
              return next;
            });
          },
          onParkLaunch: (payload) => {
            setParkLobbyOpen(false);
            setParkStartPromptOpen(false);
            setParkBotCount(payload.botCount);
            parkBotCountRef.current = payload.botCount;
            showToast(
              `🎮 ¡${payload.fromName} inició partida multijugador${payload.botCount > 0 ? ` con ${payload.botCount} bot(s)` : ''}!`
            );
            const g = payload.selectedGame;
            if (
              g === 'kart_race' ||
              g === 'tomato_soccer' ||
              g === 'manzanotas' ||
              g === 'window_duel' ||
              g === 'jump_rope' ||
              g === 'find_rabbit' ||
              g === 'floor_lava' ||
              g === 'mini_scream' ||
              g === 'tag' ||
              g === 'parkour' ||
              g === 'equilibrion'
            ) {
              if (g === 'parkour') {
                teleportQueueRef.current = {
                  x: RAINBOW_PARKOUR_ARENA.startX,
                  z: RAINBOW_PARKOUR_ARENA.startZ,
                };
              } else if (g === 'equilibrion') {
                if (onlineClientRef.current && payload.fromId === onlineClientRef.current.selfId) {
                  const firstRemote = Array.from(remotePlayers.keys())[0];
                  if (firstRemote) {
                    onlineClientRef.current.sendEquilibrionInvite(firstRemote);
                    showToast('🌋 Reto de Equilibrion enviado a la sala...');
                  } else {
                    equilibrionStartQueueRef.current = {
                      opponentName: payload.fromName,
                      isLocal: true,
                    };
                  }
                } else {
                  equilibrionStartQueueRef.current = {
                    opponentName: payload.fromName,
                    isLocal: true,
                  };
                }
              } else if (g === 'jump_rope') {
                ropeStartQueueRef.current = { opponentName: payload.fromName };
              } else if (g === 'kart_race') {
                raceStartQueueRef.current = {
                  opponentName: payload.fromName,
                  isLocal: true,
                  challengerSlot: false,
                  trackTheme: selectedRaceThemeRef.current,
                };
              } else if (g === 'manzanotas') {
                manzanotasStartQueueRef.current = { opponentName: payload.fromName };
              } else if (g === 'window_duel') {
                localDuelStartQueueRef.current = { opponentName: payload.fromName };
              } else if (g === 'find_rabbit') {
                rabbitStartQueueRef.current = {
                  opponentName: payload.fromName,
                  isLocal: true,
                };
              } else if (g === 'floor_lava') {
                lavaStartQueueRef.current = {
                  opponentName: payload.fromName,
                  isLocal: true,
                };
              } else if (g === 'mini_scream') {
                miniStartQueueRef.current = {
                  opponentName: payload.fromName,
                  isLocal: true,
                  playerIsScream: false,
                };
              } else if (g === 'tag') {
                tagStartQueueRef.current = {
                  opponentName: payload.fromName,
                  isLocal: true,
                  challengerIsIt: false,
                };
              } else if (g === 'tomato_soccer') {
                soccerStartQueueRef.current = {
                  isLocal: false,
                  isSolo: false,
                  opponentName: payload.fromName,
                };
              }
            }
          },
          onRaceInvite: (payload) => {
            setIncomingRaceInvite({
              fromId: payload.fromId,
              fromName: payload.fromName,
              trackTheme: payload.trackTheme || 'volcano',
            });
            retroAudio.playDuelStart(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
          },
          onRaceDeclined: (payload) => {
            showToast(`${payload.fromName} rechazó la Carrera de Bocas`);
          },
          onEquilibrionInvite: (payload) => {
            setIncomingEquilibrionInvite({
              fromId: payload.fromId,
              fromName: payload.fromName,
            });
            retroAudio.playDuelStart(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
          },
          onEquilibrionDeclined: (payload) => {
            showToast(`${payload.fromName} rechazó Equilibrion`);
          },
          onEquilibrionStart: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const isChallenger = payload.challengerId === selfId;
            const oppId = isChallenger ? payload.opponentId : payload.challengerId;
            const oppName = isChallenger ? payload.opponentName : payload.challengerName;
            setEquilibrionWinner(null);
            setTalkModalTarget(null);
            setIncomingEquilibrionInvite(null);
            equilibrionStartQueueRef.current = {
              opponentId: oppId,
              opponentName: oppName,
              isLocal: false,
              participantIds: payload.participantIds,
              participantNames: payload.participantNames,
              countdownSec: payload.countdownSec,
            };
          },
          onEquilibrionGo: () => {
            if (equilibrionRef.current.active && equilibrionRef.current.phase === 'countdown') {
              equilibrionRef.current.phase = 'playing';
              equilibrionRef.current.countdown = 0;
              retroAudio.playCountdownBeep(
                true,
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('⛓️ ¡Equilibrion iniciado! Cruza hasta la corona del volcán');
            }
          },
          onEquilibrionProgress: (payload) => {
            const eq = equilibrionRef.current;
            if (!eq.active) return;
            eq.remoteProgress[payload.playerId] = payload.progressPct;
            eq.remoteFalls[payload.playerId] = payload.falls;
            if (payload.playerName) {
              eq.participantNames[payload.playerId] = payload.playerName;
            }
          },
          onEquilibrionWin: (payload) => {
            const eq = equilibrionRef.current;
            const selfId = onlineClient?.selfId || '';
            const iWon = payload.winnerId === selfId;
            eq.active = false;
            eq.phase = 'idle';
            eq.retro2dTimer = 0;
            world.equilibrion.setRetroMode(false);
            setEquilibrionHud((prev) => ({ ...prev, active: false, retro2dSec: 0 }));
            setEquilibrionWinner({
              winnerName: payload.winnerName,
              iWon,
              falls: iWon ? eq.falls : payload.falls,
              opponentId: eq.opponentId,
              opponentName: eq.opponentName,
              isLocal: false,
              standings: payload.standings,
            });
            if (iWon) {
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
              retroAudio.playSuccess(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('🏆 ¡Ganaste Equilibrion online! +100 monedas y +1 galleta');
            } else {
              retroAudio.playFail(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🌋 ¡${payload.winnerName} cruzó Equilibrion primero!`);
            }
          },
          onEquilibrionEnded: (payload) => {
            equilibrionRef.current.active = false;
            equilibrionRef.current.phase = 'idle';
            equilibrionRef.current.retro2dTimer = 0;
            world.equilibrion.setRetroMode(false);
            setEquilibrionHud((prev) => ({ ...prev, active: false, retro2dSec: 0 }));
            showToast(`${payload.byName} cerró la partida de Equilibrion`);
          },
          onRaceStart: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const isChallenger = payload.challengerId === selfId;
            const oppId = isChallenger ? payload.opponentId : payload.challengerId;
            const oppName = isChallenger ? payload.opponentName : payload.challengerName;
            setKartRaceWinner(null);
            setKartTrackBreakModal(null);
            setTalkModalTarget(null);
            setIncomingRaceInvite(null);
            raceStartQueueRef.current = {
              opponentName: oppName,
              opponentId: oppId,
              challengerSlot: isChallenger,
              isLocal: false,
              alreadyCountdown: true,
              trackTheme: payload.trackTheme || 'volcano',
              trackSequence: payload.trackSequence,
              participantIds: payload.participantIds,
              participantNames: payload.participantNames,
            };
          },
          onRaceNextTrack: (payload) => {
            const kr = kartRaceRef.current;
            if (!kr.active) return;
            kartNextTrackQueueRef.current = {
              nextTrackTheme: payload.nextTrackTheme,
              seriesIndex: payload.seriesIndex,
              countdownSec: payload.countdownSec || 4,
              seriesWins: payload.seriesWins,
              seriesHistory: payload.seriesHistory,
            };
            const nextMeta =
              KART_TRACK_THEMES.find((m) => m.id === payload.nextTrackTheme) ||
              KART_TRACK_THEMES[0];
            setKartTrackBreakModal({
              trackWinnerName: payload.trackWinnerName,
              finishedTrack: payload.finishedTrack,
              nextTrackTheme: payload.nextTrackTheme,
              seriesIndex: payload.seriesIndex,
              totalTracks: payload.totalTracks,
              seriesWins: payload.seriesWins,
              seriesHistory: payload.seriesHistory,
              participantNames: kr.participantNames,
              countdown: payload.countdownSec || 4,
              isLocal: false,
            });
            retroAudio.playSuccess(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(
              `🏁 ¡${payload.trackWinnerName} ganó la pista! Siguiente: ${nextMeta.emoji} ${nextMeta.label} (${payload.seriesIndex + 1}/${payload.totalTracks})`
            );
          },
          onRaceGo: () => {
            if (!kartRaceRef.current.active) return;
            kartRaceRef.current.phase = 'racing';
            kartRaceRef.current.countdown = 0;
            setKartTrackBreakModal(null);
            setKartRaceHud((prev) => ({ ...prev, phase: 'racing', countdown: 0 }));
            retroAudio.playBellTrumpetGo(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(
              `🏎️ ¡ARRANCAN! Pista ${kartRaceRef.current.seriesIndex + 1}/${kartRaceRef.current.totalTracks} · 3 vueltas`
            );
          },
          onRaceKart: (payload) => {
            const kr = kartRaceRef.current;
            if (!kr.active) return;
            const target =
              payload.fromId === kr.opponentId
                ? kr.p2
                : (kr.remoteKarts[payload.fromId] ||= {
                    x: payload.x,
                    z: payload.z,
                    yaw: payload.yaw,
                    speed: 0,
                    turboTimer: 0,
                    turboCd: 0,
                    spinTimer: 0,
                    spinAccum: 0,
                    lap: 1,
                    maxCheckT: 0,
                    applesLeft: 0,
                    hasGiantPurple: false,
                    shieldsLeft: 0,
                    shieldTimer: 0,
                    missileTimer: 0,
                    hasRottenTomato: false,
                    hasMissileTomato: false,
                    appleCd: 0,
                    rottenHintCd: 0,
                    missileHintCd: 0,
                  });
            target.x = payload.x;
            target.z = payload.z;
            target.yaw = payload.yaw;
            target.speed = payload.speed;
            target.turboTimer = payload.turboTimer;
            target.spinTimer = payload.spinTimer;
            target.lap = payload.lap;
            target.applesLeft = payload.applesLeft;
            if (payload.shieldTimer !== undefined) target.shieldTimer = payload.shieldTimer;
            if (payload.shieldsLeft !== undefined) target.shieldsLeft = payload.shieldsLeft;
            if (payload.hasGiantPurple !== undefined) target.hasGiantPurple = payload.hasGiantPurple;
            if (payload.missileTimer !== undefined) target.missileTimer = payload.missileTimer;
            if (payload.hasRottenTomato !== undefined) target.hasRottenTomato = payload.hasRottenTomato;
            if (payload.hasMissileTomato !== undefined) target.hasMissileTomato = payload.hasMissileTomato;
          },
          onRaceApple: (payload) => {
            spawnTomatoProjectile(
              payload.x,
              payload.y,
              payload.z,
              payload.vx,
              payload.vy,
              payload.vz,
              false,
              true,
              Boolean(payload.isGiantPurple)
            );
          },
          onRaceAppleHit: (payload) => {
            const selfId = onlineClient?.selfId || '';
            if (payload.victimId === selfId && kartRaceRef.current.active) {
              const k1 = kartRaceRef.current.p1;
              if (k1.shieldTimer > 0 || k1.missileTimer > 0) {
                retroAudio.playCoin(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                showToast(
                  k1.missileTimer > 0
                    ? '🚀 ¡El Tomate Misil te protegió del tomatazo!'
                    : '🛡️ ¡Tu escudo bloqueó el tomatazo!'
                );
                return;
              }
              k1.turboTimer = 0;
              k1.spinTimer = 1.5;
              k1.spinAccum = 0;
              k1.speed = Math.min(k1.speed, 6.5);
              retroAudio.playKartSpinout(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 34);
              showToast(`🍅 ¡${payload.attackerName} te dio un tomatazo y giras 2 vueltas!`);
            }
          },
          onRaceRottenDrop: (payload) => {
            if (!kartRaceRef.current.active) return;
            rottenDropQueueRef.current.push(payload);
          },
          onRaceRottenClear: (payload) => {
            rottenClearQueueRef.current.push(payload);
          },
          onRaceLap: (payload) => {
            if (!kartRaceRef.current.active) return;
            const selfId = onlineClient?.selfId || '';
            if (payload.playerId !== selfId) {
              kartRaceRef.current.p2.lap = payload.lap;
              setKartRaceHud((prev) => ({ ...prev, p2Lap: payload.lap }));
              showToast(`🏁 ${payload.playerName} entró a vuelta ${payload.lap}/3`);
            }
          },
          onRaceWin: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const iWon = payload.winnerId === selfId;
            const oppId = kartRaceRef.current.opponentId;
            const oppName = kartRaceRef.current.opponentName;
            const usedTheme = kartRaceRef.current.trackChoice;
            const sWins = payload.seriesWins || kartRaceRef.current.seriesWins;
            const p1Wins = sWins[selfId] || 0;
            const p2Wins = sWins[oppId] || 0;
            const pNames =
              payload.participantNames || kartRaceRef.current.participantNames;
            kartRaceRef.current.active = false;
            kartRaceRef.current.phase = 'idle';
            setKartTrackBreakModal(null);
            setKartRaceHud((prev) => ({ ...prev, active: false }));
            setKartRaceWinner({
              winnerName: payload.winnerName,
              iWon,
              p1Lap: Math.min(3, kartRaceRef.current.p1.lap),
              p2Lap: Math.min(3, kartRaceRef.current.p2.lap),
              opponentId: oppId,
              opponentName: oppName,
              isLocal: false,
              trackTheme: usedTheme,
              seriesWins: sWins,
              seriesHistory: payload.seriesHistory || kartRaceRef.current.seriesHistory,
              isGrandPrixCup: true,
              totalTracks: payload.totalTracks || 3,
              participantNames: pNames,
              p1Wins,
              p2Wins,
            });
            if (iWon) {
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rainbowHeartCups: (prev.rainbowHeartCups || 0) + 1,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
              retroAudio.playSuccess(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('🏆💖 ¡Ganaste la Copa Corazón Arcoíris! (+1 copa, +100 monedas)');
            } else {
              retroAudio.playFail(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(
                `🏆💖 ¡${payload.winnerName} ganó la Copa Corazón Arcoíris!`
              );
            }
          },
          onRaceEnded: (payload) => {
            kartRaceRef.current.active = false;
            kartRaceRef.current.phase = 'idle';
            setKartTrackBreakModal(null);
            setKartRaceHud((prev) => ({ ...prev, active: false }));
            showToast(`Carrera terminada por ${payload.byName}`);
          },
          onRabbitInvite: (payload) => {
            setIncomingRabbitInvite({ fromId: payload.fromId, fromName: payload.fromName });
            retroAudio.playDuelStart(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
          },
          onRabbitDeclined: (payload) => {
            showToast(`${payload.fromName} rechazó Encontrar el Conejo`);
          },
          onRabbitStart: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const isChallenger = payload.challengerId === selfId;
            const oppId = isChallenger ? payload.opponentId : payload.challengerId;
            const oppName = isChallenger ? payload.opponentName : payload.challengerName;
            setFindRabbitWinner(null);
            setTalkModalTarget(null);
            setIncomingRabbitInvite(null);
            rabbitStartQueueRef.current = {
              opponentName: oppName,
              opponentId: oppId,
              spotIndex: payload.spotIndex,
              isLocal: false,
            };
          },
          onRabbitPoint: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const oppId = findRabbitRef.current.opponentId;
            const p1Score = payload.scores[selfId] ?? findRabbitRef.current.p1Score;
            const p2Score = payload.scores[oppId] ?? findRabbitRef.current.p2Score;
            findRabbitRef.current.p1Score = p1Score;
            findRabbitRef.current.p2Score = p2Score;
            findRabbitRef.current.spotIndex = payload.nextSpotIndex;
            world.findRabbit.setActiveSpot(payload.nextSpotIndex);
            setFindRabbitHud((prev) => ({ ...prev, p1Score, p2Score }));
            retroAudio.playRabbitFound(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(
              payload.finderId === selfId
                ? `🐰 ¡Encontraste al conejo! (${p1Score}/3)`
                : `🐰 ¡${payload.finderName} encontró al conejo! (${p2Score}/3)`
            );
          },
          onRabbitWin: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const oppId = findRabbitRef.current.opponentId;
            const oppName = findRabbitRef.current.opponentName;
            const p1Score = payload.scores[selfId] ?? findRabbitRef.current.p1Score;
            const p2Score = payload.scores[oppId] ?? findRabbitRef.current.p2Score;
            const iWon = payload.winnerId === selfId;
            findRabbitRef.current.active = false;
            setFindRabbitHud((prev) => ({ ...prev, active: false, p1Score, p2Score }));
            setFindRabbitWinner({
              winnerName: payload.winnerName,
              iWon,
              p1Score,
              p2Score,
              opponentId: oppId,
              opponentName: oppName,
              isLocal: false,
            });
            if (iWon) {
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
              retroAudio.playSuccess(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('🏆 ¡Ganaste Encontrar al Conejo! +100 monedas');
            } else {
              retroAudio.playFail(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🏆 ¡${payload.winnerName} encontró los 3 conejos!`);
            }
          },
          onRabbitEnded: (payload) => {
            findRabbitRef.current.active = false;
            setFindRabbitHud((prev) => ({ ...prev, active: false }));
            showToast(`Encontrar el Conejo terminado por ${payload.byName}`);
          },
          onLavaInvite: (payload) => {
            setIncomingLavaInvite({ fromId: payload.fromId, fromName: payload.fromName });
            retroAudio.playDuelStart(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
          },
          onLavaDeclined: (payload) => {
            showToast(`${payload.fromName} rechazó El Piso es Lava`);
          },
          onLavaStart: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const isChallenger = payload.challengerId === selfId;
            const oppId = isChallenger ? payload.opponentId : payload.challengerId;
            const oppName = isChallenger ? payload.opponentName : payload.challengerName;
            manzanotasRef.current.active = false;
            duelRef.current.active = false;
            jumpRopeRef.current.active = false;
            kartRaceRef.current.active = false;
            findRabbitRef.current.active = false;
            miniScreamRef.current.active = false;
            clearTomatoPuddles();
            player.sittingOn = null;
            player.preSitPos = null;
            player.slideAnim = null;
            nubelle.bodyGroup.rotation.set(0, 0, 0);
            player.x = SOCCER_FIELD.cx + (isChallenger ? -4 : 4);
            player.z = SOCCER_FIELD.cz;
            player.y = 0;
            player.vy = 0;
            player.yaw = isChallenger ? Math.PI / 2 : -Math.PI / 2;
            world.setSoccerArenaMode('white');
            floorLavaRef.current = {
              active: true,
              phase: 'countdown',
              countdown: payload.countdownSec || 3,
              round: 1,
              targetColor: 0,
              boardColors: [],
              phaseTimer: payload.countdownSec || 3,
              rouletteAccum: 0,
              rouletteIdx: 0,
              burnSent: false,
              opponentId: oppId,
              opponentName: oppName,
              isLocal: false,
              autoInvitedOnline: true,
            };
            setFloorLavaWinner(null);
            setTalkModalTarget(null);
            setIncomingLavaInvite(null);
            setFloorLavaHud({
              active: true,
              phase: 'countdown',
              countdown: 3,
              round: 1,
              targetColor: 0,
              timeLeft: 3,
              opponentName: oppName,
              rouletteIdx: 0,
            });
            retroAudio.playCountdownBeep(
              false,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(`🌋 ¡El Piso es Lava vs ${oppName}! Tablero blanco listo`);
          },
          onLavaPhase: (payload) => {
            const fl = floorLavaRef.current;
            if (!fl.active) return;
            fl.phase = payload.phase;
            fl.round = payload.round;
            fl.boardColors = payload.boardColors;
            fl.targetColor = payload.targetColor;
            fl.phaseTimer = Math.max(0.2, (payload.durationMs || 3000) / 1000);
            fl.burnSent = false;
            if (payload.phase === 'white') {
              world.setSoccerArenaMode('white', payload.boardColors, payload.targetColor);
              retroAudio.playRouletteTick(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🎡 Ronda ${payload.round}: ¡Girando ruleta de color!`);
            } else if (payload.phase === 'seek') {
              world.setSoccerArenaMode('colors', payload.boardColors, payload.targetColor);
              retroAudio.playRouletteLand(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              const cName = LAVA_COLORS[payload.targetColor]?.name || 'Seguro';
              showToast(`🏃 ¡Párate en el color ${cName}!`);
            } else {
              world.setSoccerArenaMode('lava', payload.boardColors, payload.targetColor);
              retroAudio.playLavaErupt(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('🔥 ¡EL PISO ES LAVA! ¡No pises la lava!');
            }
          },
          onLavaWin: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const iWon = payload.winnerId === selfId;
            const oppId = floorLavaRef.current.opponentId;
            const oppName = floorLavaRef.current.opponentName;
            floorLavaRef.current.active = false;
            floorLavaRef.current.phase = 'idle';
            world.setSoccerArenaMode('grass');
            setFloorLavaHud((prev) => ({ ...prev, active: false }));
            setFloorLavaWinner({
              winnerName: payload.winnerName,
              iWon,
              round: payload.round,
              opponentId: oppId,
              opponentName: oppName,
              isLocal: false,
            });
            if (iWon) {
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
              retroAudio.playSuccess(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('🏆 ¡Ganaste El Piso es Lava! +100 monedas');
            } else {
              retroAudio.playLavaBurn(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🤕 ¡Te quemaste en la lava! Ganó ${payload.winnerName}`);
            }
          },
          onLavaEnded: (payload) => {
            floorLavaRef.current.active = false;
            floorLavaRef.current.phase = 'idle';
            world.setSoccerArenaMode('grass');
            setFloorLavaHud((prev) => ({ ...prev, active: false }));
            showToast(`El Piso es Lava terminado por ${payload.byName}`);
          },
          onMiniInvite: (payload) => {
            setIncomingMiniInvite({ fromId: payload.fromId, fromName: payload.fromName });
            retroAudio.playDuelStart(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
          },
          onMiniDeclined: (payload) => {
            showToast(`${payload.fromName} rechazó Míniminijuego`);
          },
          onMiniStart: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const isChallenger = payload.challengerId === selfId;
            const oppId = isChallenger ? payload.opponentId : payload.challengerId;
            const oppName = isChallenger ? payload.opponentName : payload.challengerName;
            manzanotasRef.current.active = false;
            duelRef.current.active = false;
            jumpRopeRef.current.active = false;
            kartRaceRef.current.active = false;
            findRabbitRef.current.active = false;
            floorLavaRef.current.active = false;
            world.setSoccerArenaMode('grass');
            clearTomatoPuddles();
            player.sittingOn = null;
            player.preSitPos = null;
            player.slideAnim = null;
            nubelle.bodyGroup.rotation.set(0, 0, 0);
            player.x = SOCCER_FIELD.cx + (isChallenger ? -6.5 : 6.5);
            player.z = SOCCER_FIELD.cz + (isChallenger ? -4 : 4);
            player.y = 0;
            player.vy = 0;
            screamGiant.setFootScale(1);
            miniScreamRef.current = {
              active: true,
              phase: 'countdown',
              countdown: payload.countdownSec || 3,
              footTier: 0,
              growTimer: 0,
              giantX: SOCCER_FIELD.cx,
              giantZ: SOCCER_FIELD.cz,
              giantYaw: 0,
              targetGiantX: SOCCER_FIELD.cx,
              targetGiantZ: SOCCER_FIELD.cz,
              targetGiantYaw: 0,
              targetFootTier: 0,
              giantMoving: false,
              p1Stomps: payload.stomps[selfId] ?? 0,
              p2Stomps: payload.stomps[oppId] ?? 0,
              p1Invuln: 0,
              p2Invuln: 0,
              opponentId: oppId,
              opponentName: oppName,
              isLocal: false,
              autoInvitedOnline: true,
              playerIsScream: false,
              survivorHp: 100,
              timeLeft: 60,
              mimicActive: false,
              pisotonPhase: 'none',
              pisotonTimer: 0,
              pisotonCd: 0,
              pisotonTargetX: SOCCER_FIELD.cx,
              pisotonTargetZ: SOCCER_FIELD.cz,
              leapTimer: 0,
              leapCd: 0,
              leapVx: 0,
              leapVz: 0,
              survivorMaskTimer: 0,
              stunTimer: 0,
              stunCharges: 0,
              giantTomatoes: 0,
              craters: [],
            };
            setMiniScreamWinner(null);
            setTalkModalTarget(null);
            setIncomingMiniInvite(null);
            setMiniScreamHud({
              active: true,
              phase: 'countdown',
              countdown: 3,
              footTier: 0,
              nextGrowSec: 10,
              p1Stomps: 0,
              p2Stomps: 0,
              opponentName: oppName,
              playerIsScream: false,
              survivorHp: 100,
              timeLeft: 60,
              mimicActive: false,
              pisotonPhase: 'none',
              pisotonCd: 0,
              leapCd: 0,
              pisotonBanner: false,
              stunCharges: 0,
              giantTomatoes: 0,
              screamStunned: false,
              nearSparkle: false,
            });
            retroAudio.playCountdownBeep(
              false,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(`👻 ¡Míniminijuego vs ${oppName}! ¡Esquiva al Scream gigante!`);
          },
          onMiniState: (payload) => {
            const ms = miniScreamRef.current;
            if (!ms.active) return;
            ms.targetGiantX = payload.gx;
            ms.targetGiantZ = payload.gz;
            ms.targetGiantYaw = payload.gyaw;
            ms.targetFootTier = payload.footTier;
            ms.giantMoving = payload.moving;
          },
          onMiniStomp: (payload) => {
            const ms = miniScreamRef.current;
            if (!ms.active) return;
            const selfId = onlineClient?.selfId || '';
            const oppId = ms.opponentId;
            ms.p1Stomps = payload.stomps[selfId] ?? ms.p1Stomps;
            ms.p2Stomps = payload.stomps[oppId] ?? ms.p2Stomps;
            spawnTomatoSplatter(payload.sx, payload.sz);
            retroAudio.playTomatoSplat(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            retroAudio.playPainScream(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            if (payload.victimId === selfId) {
              setTomatoSplashFlash(true);
              window.setTimeout(() => setTomatoSplashFlash(false), 850);
              showToast(`🍅 ¡Scream te aplastó! (${ms.p1Stomps}/3)`);
            } else {
              showToast(`🍅 ¡Scream aplastó a ${payload.victimName}! (${ms.p2Stomps}/3)`);
            }
          },
          onMiniWin: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const iWon = payload.winnerId === selfId;
            const oppId = miniScreamRef.current.opponentId;
            const oppName = miniScreamRef.current.opponentName;
            const p1St = payload.stomps[selfId] ?? miniScreamRef.current.p1Stomps;
            const p2St = payload.stomps[oppId] ?? miniScreamRef.current.p2Stomps;
            miniScreamRef.current.active = false;
            miniScreamRef.current.phase = 'idle';
            clearTomatoPuddles();
            setMiniScreamHud((prev) => ({ ...prev, active: false }));
            setMiniScreamWinner({
              winnerName: payload.winnerName,
              iWon,
              p1Stomps: p1St,
              p2Stomps: p2St,
              opponentId: oppId,
              opponentName: oppName,
              isLocal: false,
            });
            if (iWon) {
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
              retroAudio.playSuccess(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('🏆 ¡Sobreviviste al Scream Gigante! +100 monedas');
            } else {
              retroAudio.playFail(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🍅 ¡Te pisaron 3 veces! Ganó ${payload.winnerName}`);
            }
          },
          onMiniEnded: (payload) => {
            miniScreamRef.current.active = false;
            miniScreamRef.current.phase = 'idle';
            clearTomatoPuddles();
            setMiniScreamHud((prev) => ({ ...prev, active: false }));
            showToast(`Míniminijuego terminado por ${payload.byName}`);
          },
          onTagInvite: (payload) => {
            setIncomingTagInvite({ fromId: payload.fromId, fromName: payload.fromName });
            retroAudio.playDuelStart(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
          },
          onTagDeclined: (payload) => {
            showToast(`${payload.fromName} rechazó Las Traes`);
          },
          onTagStart: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const isChallenger = payload.challengerId === selfId;
            const oppId = isChallenger ? payload.opponentId : payload.challengerId;
            const oppName = isChallenger ? payload.opponentName : payload.challengerName;
            setTagWinner(null);
            setTalkModalTarget(null);
            setIncomingTagInvite(null);
            tagStartQueueRef.current = {
              opponentName: oppName,
              opponentId: oppId,
              isLocal: false,
              challengerIsIt: payload.itPlayerId === selfId,
            };
          },
          onTagSwap: (payload) => {
            const tr = tagRef.current;
            if (!tr.active) return;
            const selfId = onlineClient?.selfId || '';
            tr.itPlayerId = payload.itPlayerId;
            tr.itName = payload.itName;
            tr.p1IsIt = payload.itPlayerId === selfId;
            tr.swapGraceTimer = 1.65;
            if (tr.p1IsIt) {
              tr.p1RainbowTimer = 5.0;
              for (let r = 0; r < 10; r++) {
                spawnRainbowTrail(
                  player.x + (Math.random() - 0.5) * 0.9,
                  player.y + 0.7 + Math.random() * 0.9,
                  player.z + (Math.random() - 0.5) * 0.9,
                  r,
                  (Math.random() - 0.5) * 3.5,
                  2.4,
                  (Math.random() - 0.5) * 3.5,
                  0.65
                );
              }
            } else {
              tr.remoteRainbowTimers[payload.itPlayerId] = 5.0;
              const opp = remotePlayers.get(payload.itPlayerId);
              if (opp) {
                for (let r = 0; r < 10; r++) {
                  spawnRainbowTrail(
                    opp.renderX + (Math.random() - 0.5) * 0.9,
                    opp.renderY + 0.7 + Math.random() * 0.9,
                    opp.renderZ + (Math.random() - 0.5) * 0.9,
                    r,
                    (Math.random() - 0.5) * 3.5,
                    2.4,
                    (Math.random() - 0.5) * 3.5,
                    0.65
                  );
                }
              }
            }
            retroAudio.playTagTouch(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 30);
            showToast(
              tr.p1IsIt
                ? `🌈 ¡${payload.taggerName} te tocó! ¡Ahora TÚ las traes!`
                : `🌈 ¡Tocaron a ${payload.itName}! ¡Corre!`
            );
          },
          onTagDash: (payload) => {
            const rp = remotePlayers.get(payload.fromId);
            if (!rp) return;
            for (let k = 0; k < 6; k++) {
              spawnRainbowTrail(
                rp.renderX + (Math.random() - 0.5) * 0.7,
                rp.renderY + 0.4 + Math.random() * 0.7,
                rp.renderZ + (Math.random() - 0.5) * 0.7,
                k,
                0,
                1.6,
                0,
                0.45
              );
            }
            retroAudio.playSpeedBoost(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          },
          onTagHandPull: (payload) => {
            spawnTagHand(payload.x, payload.y, payload.z, payload.yaw, false, true);
            retroAudio.playRainbowThrow(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          },
          onTagHandHit: (payload) => {
            const selfId = onlineClient?.selfId || '';
            if (payload.victimId === selfId && tagRef.current.active) {
              tagRef.current.p1SlowTimer = 1.0;
              if (!collidesAt(payload.pullX, payload.pullZ, 0.42)) {
                player.x = payload.pullX;
                player.z = payload.pullZ;
              }
              for (let s = 0; s < 8; s++) {
                spawnRainbowTrail(
                  player.x + (Math.random() - 0.5) * 0.7,
                  player.y + 0.7 + Math.random() * 0.6,
                  player.z + (Math.random() - 0.5) * 0.7,
                  s,
                  (Math.random() - 0.5) * 2.5,
                  2.0,
                  (Math.random() - 0.5) * 2.5,
                  0.5
                );
              }
              retroAudio.playTagTouch(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 36);
              showToast(`🖐️ ¡${payload.fromName} te jaló con la Manota! Frenado 1s`);
            }
          },
          onTagWin: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const iWon = payload.winnerId === selfId;
            const oppId = tagRef.current.opponentId;
            const oppName = tagRef.current.opponentName;
            tagRef.current.active = false;
            nubelle.setRainbowHue?.(0, 0);
            remotePlayers.forEach((rp) => rp.rig.setRainbowHue?.(0, 0));
            setTagHud((prev) => ({ ...prev, active: false }));
            setTagWinner({
              winnerName: payload.winnerName,
              iWon,
              opponentId: oppId,
              opponentName: oppName,
              isLocal: false,
            });
            if (iWon) {
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
              retroAudio.playSuccess(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('🏆 ¡Ganaste Las Traes! +100 monedas');
            } else {
              retroAudio.playFail(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🖐️ ¡Se acabó el tiempo! Ganó ${payload.winnerName}`);
            }
          },
          onTagEnded: (payload) => {
            tagRef.current.active = false;
            nubelle.setRainbowHue?.(0, 0);
            remotePlayers.forEach((rp) => rp.rig.setRainbowHue?.(0, 0));
            setTagHud((prev) => ({ ...prev, active: false }));
            showToast(`Las Traes terminado por ${payload.byName}`);
          },
          onSoccerInvite: (payload) => {
            setIncomingSoccerInvite({ fromId: payload.fromId, fromName: payload.fromName });
            retroAudio.playDuelStart(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
          },
          onSoccerDeclined: (payload) => {
            showToast(`${payload.fromName} rechazó Fútbol Tomate 2v2`);
          },
          onSoccerStart: (payload) => {
            const selfId = onlineClient?.selfId || '';
            const oppId =
              payload.teamBIds.find((id) => id !== selfId) ||
              payload.teamAIds.find((id) => id !== selfId) ||
              '';
            const oppName = (oppId && payload.names[oppId]) || 'Rival';
            setTomatoSoccerWinner(null);
            setTalkModalTarget(null);
            setIncomingSoccerInvite(null);
            soccerStartQueueRef.current = {
              isLocal: false,
              isSolo: false,
              teamAIds: payload.teamAIds,
              teamBIds: payload.teamBIds,
              names: payload.names,
              opponentId: oppId,
              opponentName: oppName,
            };
          },
          onSoccerBall: (payload) => {
            const sr = tomatoSoccerRef.current;
            if (!sr.active) return;
            const selfId = onlineClient?.selfId || 'local-p1';
            const amHost = sr.isLocal || sr.isSolo || !isOnline || Boolean(onlineClient?.getIsHost());
            // Keep smooth local dribbling on non-host P2/P3/P4 without stale host overwrite
            if (!amHost && sr.ballLocalDribbleHold > 0 && payload.ownerId !== selfId) {
              return;
            }
            sr.ballX = payload.x;
            sr.ballY = payload.y;
            sr.ballZ = payload.z;
            sr.ballVx = payload.vx;
            sr.ballVy = payload.vy;
            sr.ballVz = payload.vz;
            sr.ballOwnerId = payload.ownerId;
            sr.ballUltimateShot = payload.ultimateShot;
          },
          onSoccerBotState: (payload) => {
            if (!tomatoSoccerRef.current.active || onlineClient?.getIsHost()) return;
            for (const bState of payload.bots) {
              const bot = soccerBots.find((sb) => sb.id === bState.id);
              if (!bot) continue;
              bot.active = true;
              bot.team = bState.team;
              bot.x = bState.x;
              bot.z = bState.z;
              bot.yaw = bState.yaw;
              bot.moving = bState.moving;
              bot.sprint = bState.sprint;
            }
          },
          onSoccerGoal: (payload) => {
            const sr = tomatoSoccerRef.current;
            if (!sr.active) return;
            sr.scoreA = payload.scoreA;
            sr.scoreB = payload.scoreB;
            sr.goalResetTimer = 1.4;
            sr.ballX = SOCCER_FIELD.cx;
            sr.ballY = 0.65;
            sr.ballZ = SOCCER_FIELD.cz;
            sr.ballVx = 0;
            sr.ballVy = 0;
            sr.ballVz = 0;
            sr.ballUltimateShot = false;
            retroAudio.playSuccess(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 32);
            const justUnlockedUlt =
              (payload.team === 'A' && payload.scoreA === 6) ||
              (payload.team === 'B' && payload.scoreB === 6);
            showToast(
              justUnlockedUlt
                ? `🌈 ¡GOL DE ${payload.scorerName}! ¡ULTIMATE ARCOÍRIS x2 ACTIVADO!`
                : `🍅 ¡GOL de ${payload.scorerName}! Equipo ${payload.team} (${payload.scoreA}-${payload.scoreB})`
            );
          },
          onSoccerWin: (payload) => {
            const sr = tomatoSoccerRef.current;
            const iWon = sr.p1Team === payload.winnerTeam;
            const oppId = sr.opponentId;
            const oppName = sr.opponentName;
            sr.active = false;
            world.setSoccerArenaMode('grass');
            nubelle.setRainbowHue?.(0, 0);
            remotePlayers.forEach((rp) => rp.rig.setRainbowHue?.(0, 0));
            setTomatoSoccerHud((prev) => ({ ...prev, active: false }));
            setTomatoSoccerWinner({
              winnerTeam: payload.winnerTeam,
              scoreA: payload.scoreA,
              scoreB: payload.scoreB,
              iWon,
              opponentId: oppId,
              opponentName: oppName,
              isLocal: false,
            });
            if (iWon) {
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
              retroAudio.playSuccess(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('🏆 ¡Ganaste Fútbol Tomate 2v2! +100 monedas');
            } else {
              retroAudio.playFail(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🍅 Ganó el Equipo ${payload.winnerTeam} (${payload.scoreA}-${payload.scoreB})`);
            }
          },
          onSoccerEnded: (payload) => {
            tomatoSoccerRef.current.active = false;
            world.setSoccerArenaMode('grass');
            nubelle.setRainbowHue?.(0, 0);
            remotePlayers.forEach((rp) => rp.rig.setRainbowHue?.(0, 0));
            setTomatoSoccerHud((prev) => ({ ...prev, active: false }));
            showToast(`Fútbol Tomate terminado por ${payload.byName}`);
          },
          onPlayerHit: (payload) => {
            const { sfxEnabled: sfx, hapticsEnabled: hap, volume: vol } =
              settingsRef.current;
            if (player.sittingOn) {
              exitSeatCleanly(player, nubelle, true);
            }
            player.knockVx = payload.knockX;
            player.knockVz = payload.knockZ;
            player.hurtTimer = 0.55;
            player.vy = 3.2;
            player.grounded = false;
            retroAudio.playHitPlayer(sfx, vol);
            triggerAndroidHaptic(hap, 26);
            spawnShards(player.x, player.y + 0.9, player.z, 'door', 6);
            showToast(`¡${payload.fromName} te golpeó!`);
          },
        };
      if (existingOnlineClient) {
        onlineClient = existingOnlineClient;
        onlineClient.setCallbacks(onlineCallbacks);
        setOnlineStatus(onlineClient.isConnected() ? 'connected' : 'connecting');
        setP2pCount(onlineClient.getP2PCount());
        setVoiceState(onlineClient.getVoiceState());
        onlineCallbacks.onInit?.(onlineClient.getSnapshotForGame());
      } else {
        onlineClient = new OnlineRoomClient(
          sessionConfig.serverUrl || getDefaultWsUrl(),
          {
            createNewRoom: sessionConfig.createNewRoom,
            code: sessionConfig.roomCode,
            gameMode: sessionConfig.gameMode,
            name: sessionConfig.p1Name,
            character: sessionConfig.p1Character,
            turnoColor: p1TurnoColorRef.current,
            x: player.x,
            y: player.y,
            z: player.z,
            yaw: player.yaw,
            equipped: economyRef.current.equipped as Record<string, boolean>,
          },
          onlineCallbacks
        );
      }
      onlineClientRef.current = onlineClient;
    }

    // Collision check helper (circle vs AABB) + Walkable bridge elevation lookup
    const collidesAt = (nx: number, nz: number, r = 0.42): boolean => {
      if (equilibrionRef.current.active) return false;
      if (duelRef.current.active) {
        return world.windowDuel.collidesAt(nx, player.y, nz, r);
      }
      if (manzanotasRef.current.active) {
        if (!world.manzanotas.isInBounds(nx, nz)) return true;
        return world.manzanotas.collidesAt(nx, player.y, nz, r);
      }
      if (miniScreamRef.current.active && miniScreamRef.current.craters.length > 0) {
        const cr = miniScreamRef.current.craters;
        for (let ci = 0; ci < cr.length; ci++) {
          if (Math.hypot(nx - cr[ci].x, nz - cr[ci].z) < cr[ci].r + r) {
            return true;
          }
        }
      }
      if (nx < -335 || nx > 335 || nz < -335 || nz > 335) return true;
      const activeQKind = world.getPowerUpQuestInfo().kind;
      for (let i = 0; i < world.colliders.length; i++) {
        if (openDoorsSet.has(i) || brokenCollidersSet.has(i)) continue;
        const c = world.colliders[i];
        if (c.questTag === 'tinyMode' && activeQKind !== 'tinyMode') continue;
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

    const overlapScoreAt = (nx: number, nz: number, r: number): number => {
      let score = 0;
      const activeQKind = world.getPowerUpQuestInfo().kind;
      for (let i = 0; i < world.colliders.length; i++) {
        if (openDoorsSet.has(i) || brokenCollidersSet.has(i)) continue;
        const c = world.colliders[i];
        if (c.questTag === 'tinyMode' && activeQKind !== 'tinyMode') continue;
        const ox = Math.min(nx + r, c.maxX) - Math.max(nx - r, c.minX);
        const oz = Math.min(nz + r, c.maxZ) - Math.max(nz - r, c.minZ);
        if (ox > 0 && oz > 0) {
          score += ox * oz;
        }
      }
      return score;
    };

    const groundHeightAt = (gx: number, gz: number): number => {
      if (duelRef.current.active) {
        const wh = world.windowDuel.sampleFloorAt(gx, player.y, gz);
        if (wh !== null) return wh;
      }
      if (manzanotasRef.current.active) {
        const mh = world.manzanotas.sampleFloorAt(gx, player.y, gz);
        if (mh !== null) return mh;
      }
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

    const findFreeSpotAround = (
      cx: number,
      cz: number,
      yaw: number,
      r: number
    ): { x: number; z: number } => {
      if (!collidesAt(cx, cz, r)) return { x: cx, z: cz };
      // Try behind & in front of facing direction first
      const bx = -Math.sin(yaw);
      const bz = -Math.cos(yaw);
      const primaryOffsets = [
        [bx * 1.25, bz * 1.25],
        [bx * 1.85, bz * 1.85],
        [-bx * 1.25, -bz * 1.25],
        [-bx * 1.85, -bz * 1.85],
      ];
      for (const [ox, oz] of primaryOffsets) {
        if (!collidesAt(cx + ox, cz + oz, r)) {
          return { x: cx + ox, z: cz + oz };
        }
      }
      const radii = [1.2, 1.75, 2.35, 3.0];
      for (const rad of radii) {
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          const tx = cx + Math.cos(ang) * rad;
          const tz = cz + Math.sin(ang) * rad;
          if (!collidesAt(tx, tz, r)) return { x: tx, z: tz };
        }
      }
      return { x: cx, z: cz };
    };

    const exitSeatCleanly = (
      actor: PlayerRuntime,
      actorRig: NubelleRig,
      isP1: boolean
    ) => {
      const r = isP1 && powerUpsRef.current.tinyMode > 0 ? 0.08 : 0.42;
      const setSittingFlag = isP1 ? setIsSitting : setIsSittingP2;
      const setLyingFlag = isP1 ? setIsLying : setIsLyingP2;
      const setSleepingFlag = isP1 ? setIsSleeping : setIsSleepingP2;
      const setMirrorFlag = isP1 ? setInMirror : setInMirrorP2;
      const setSeesawFlag = isP1 ? setRidingSeesaw : setRidingSeesawP2;

      actor.sittingOn = null;
      actor.lyingOn = null;
      actor.isSleeping = false;
      actor.mirrorTarget = null;
      actor.mirrorPoseTimer = 0;
      actorRig.bodyGroup.rotation.x = 0;
      actorRig.bodyGroup.rotation.z = 0;
      actorRig.bodyGroup.position.y = 0;
      actorRig.headGroup.rotation.z = 0;
      setSittingFlag(false);
      setLyingFlag(false);
      setSleepingFlag(false);
      setMirrorFlag(false);
      setSeesawFlag(false);
      if (isP1 && parkLobbyStateRef.current.seatIndex >= 0) {
        parkLobbyStateRef.current = {
          ...parkLobbyStateRef.current,
          seatIndex: -1,
          ready: false,
        };
        setParkSeatIndex(-1);
        setParkReady(false);
        setParkLobbyOpen(false);
        setParkStartPromptOpen(false);
        onlineClientRef.current?.sendParkLobbyState({
          seatIndex: -1,
          ready: false,
          selectedGame: parkLobbyStateRef.current.selectedGame,
          botCount: parkLobbyStateRef.current.botCount,
          character: sessionConfig.p1Character,
        });
      }

      if (actor.preSitPos && !collidesAt(actor.preSitPos.x, actor.preSitPos.z, r)) {
        actor.x = actor.preSitPos.x;
        actor.z = actor.preSitPos.z;
      } else {
        const free = findFreeSpotAround(actor.x, actor.z, actor.yaw, r);
        actor.x = free.x;
        actor.z = free.z;
      }
      actor.preSitPos = null;
      actor.y = groundHeightAt(actor.x, actor.z);
      actor.vy = 0;
      actor.grounded = true;
    };

    const triggerInteractionFor = (
      item: InteractiveObject,
      actor: PlayerRuntime,
      actorRig: NubelleRig,
      isP1: boolean
    ) => {
      const { sfxEnabled: sfx, hapticsEnabled: hap, volume: vol } =
        settingsRef.current;

      const setSittingFlag = isP1 ? setIsSitting : setIsSittingP2;
      const setLyingFlag = isP1 ? setIsLying : setIsLyingP2;
      const setSleepingFlag = isP1 ? setIsSleeping : setIsSleepingP2;
      const setMirrorFlag = isP1 ? setInMirror : setInMirrorP2;
      const setSeesawFlag = isP1 ? setRidingSeesaw : setRidingSeesawP2;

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
        onlineClient?.sendDoor(item.id, Boolean(item.isOpen));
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
        } else if (actor.sittingOn?.id === item.id) {
          exitSeatCleanly(actor, actorRig, isP1);
          retroAudio.playBack(sfx, vol);
        } else if (item.seatPos) {
          if (actor.lyingOn || actor.mirrorTarget) {
            exitSeatCleanly(actor, actorRig, isP1);
          } else if (!actor.sittingOn) {
            actor.preSitPos = { x: actor.x, z: actor.z };
          }
          actor.sittingOn = item;
          actor.x = item.seatPos.x;
          actor.z = item.seatPos.z;
          actor.y = Math.max(0.22, item.seatPos.y - 0.36);
          actor.yaw = item.seatYaw ?? 0;
          setSittingFlag(true);
          retroAudio.playSit(sfx, vol);
          triggerAndroidHaptic(hap, 14);

          const classRoomSpec = item.roomId
            ? SCHOOL_BUILDINGS.find((b) => b.id === item.roomId && b.subject)
            : undefined;
          if (
            isP1 &&
            classRoomSpec &&
            classRoomSpec.subject &&
            justPassedRoomRef.current !== classRoomSpec.id
          ) {
            const challenge = {
              roomId: classRoomSpec.id,
              roomName: classRoomSpec.name,
              subject: classRoomSpec.subject,
            };
            lockedClassRef.current = challenge;
            setLockedClassRoom(challenge);
            setClassModalOpen(true);
            showToast(`¡Iniciando clase en ${classRoomSpec.name}!`);
          } else {
            showToast(`Sentado en ${item.label.toLowerCase()} (muévete para levantarte)`);
          }
        }
      } else if (item.kind === 'bed') {
        if (actor.lyingOn?.id === item.id) {
          exitSeatCleanly(actor, actorRig, isP1);
          retroAudio.playBack(sfx, vol);
          showToast('Te levantaste de la cama');
        } else if (item.bedPos) {
          if (actor.sittingOn || actor.mirrorTarget) {
            exitSeatCleanly(actor, actorRig, isP1);
          } else if (!actor.lyingOn) {
            actor.preSitPos = { x: actor.x, z: actor.z };
          }
          actor.lyingOn = item;
          actor.isSleeping = false;
          actor.x = item.bedPos.x;
          actor.z = item.bedPos.z;
          actor.y = item.bedPos.y;
          actor.yaw = item.bedYaw ?? 0;
          setLyingFlag(true);
          setSleepingFlag(false);
          retroAudio.playSit(sfx, vol);
          triggerAndroidHaptic(hap, 16);
          showToast('🛏️ Acostado en la cama (toca Dormir o muévete para levantarte)');
        }
      } else if (item.kind === 'mirror') {
        if (actor.mirrorTarget?.id === item.id) {
          exitSeatCleanly(actor, actorRig, isP1);
          retroAudio.playBack(sfx, vol);
        } else if (item.mirrorLookPos) {
          if (actor.sittingOn || actor.lyingOn) {
            exitSeatCleanly(actor, actorRig, isP1);
          } else if (!actor.mirrorTarget) {
            actor.preSitPos = { x: actor.x, z: actor.z };
          }
          actor.mirrorTarget = item;
          actor.mirrorPoseTimer = 1.3;
          actor.x = item.mirrorLookPos.x;
          actor.z = item.mirrorLookPos.z;
          actor.y = groundHeightAt(actor.x, actor.z);
          actor.yaw = item.mirrorYaw ?? 0;
          setMirrorFlag(true);
          retroAudio.playMirrorSparkle(sfx, vol);
          triggerAndroidHaptic(hap, 14);
          showToast('🪞 Mirándote en el espejo nube neón (¡Posar o muévete para salir!)');
        }
      } else if (item.kind === 'house_prop') {
        const ak = item.propActionKind;
        if (ak === 'lamp' || ak === 'garden_lights') {
          item.isOpen = !item.isOpen;
          retroAudio.playClick(sfx, vol);
          triggerAndroidHaptic(hap, 12);
          if (item.toggleMats) {
            item.toggleMats.forEach((mat) => {
              mat.emissiveIntensity = item.isOpen ? 0.9 : 0.04;
            });
          }
          showToast(
            ak === 'lamp'
              ? item.isOpen
                ? '🍄 Lámpara hongo encendida'
                : '🍄 Lámpara hongo apagada'
              : item.isOpen
                ? '✨ Luces del patio encendidas'
                : '🌙 Luces del patio apagadas'
          );
        } else if (ak === 'fountain') {
          item.isOpen = !item.isOpen;
          retroAudio.playFaucet(Boolean(item.isOpen), sfx, vol);
          triggerAndroidHaptic(hap, 14);
          if (item.toggleMeshes) {
            item.toggleMeshes.forEach((m) => {
              m.visible = Boolean(item.isOpen);
            });
          }
          showToast(item.isOpen ? '⛲ Fuente corazón encendida' : '⛲ Fuente apagada');
        } else if (ak === 'stove') {
          retroAudio.playCookChime(sfx, vol);
          triggerAndroidHaptic(hap, 18);
          if (item.propGroup) {
            const baseY = item.propGroup.position.y;
            item.propGroup.position.y = baseY + 0.16;
            window.setTimeout(() => {
              if (item.propGroup) item.propGroup.position.y = baseY;
            }, 260);
          }
          showToast('🍰 ¡Cocinando pastel arcoíris en la estufa!');
        } else if (ak === 'coffee') {
          retroAudio.playCookChime(sfx, vol);
          triggerAndroidHaptic(hap, 16);
          showToast('☕ ¡Café arcoíris espumoso recién hecho!');
        } else if (ak === 'fridge') {
          retroAudio.playDoor(true, sfx, vol);
          triggerAndroidHaptic(hap, 14);
          showToast('🍓 ¡Tomaste fresas con crema del refri pastel!');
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
        onlineClient?.sendChalkboard(item.id, item.chalkIndex);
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
        if (actor.sittingOn?.id === item.id) {
          exitSeatCleanly(actor, actorRig, isP1);
          retroAudio.playBack(sfx, vol);
        } else if (item.seatPos) {
          if (!actor.sittingOn) {
            actor.preSitPos = { x: actor.x, z: actor.z };
          }
          actor.sittingOn = item;
          actor.x = item.seatPos.x;
          actor.z = item.seatPos.z;
          actor.y = item.seatPos.y;
          actor.yaw = item.seatYaw ?? 0;
          setSittingFlag(true);
          setSeesawFlag(true);
          retroAudio.playSit(sfx, vol);
          triggerAndroidHaptic(hap, 14);
          showToast('¡En el subibaja! Pulsa Impulso para mecerte más');
        }
      } else if (item.kind === 'slide' && item.slideStartPos && item.slideEndPos) {
        actor.sittingOn = null;
        actor.lyingOn = null;
        actor.isSleeping = false;
        actor.mirrorTarget = null;
        actor.preSitPos = null;
        setSittingFlag(false);
        setLyingFlag(false);
        setSleepingFlag(false);
        setMirrorFlag(false);
        setSeesawFlag(false);
        const climb = item.slideClimbPos ?? item.slideStartPos;
        const top = item.slideTopPos ?? item.slideStartPos;
        const land = item.slideLandPos ?? item.slideEndPos;
        actor.slideAnim = {
          stage: 'climb',
          climb,
          top,
          start: item.slideStartPos,
          end: item.slideEndPos,
          land,
          progress: 0,
        };
        actor.x = climb.x;
        actor.y = climb.y;
        actor.z = climb.z;
        actor.yaw = Math.PI / 2;
        retroAudio.playSit(sfx, vol);
        triggerAndroidHaptic(hap, 16);
        showToast('¡Subiendo a la resbaladilla arcoíris!');
      } else if (item.kind === 'shop') {
        retroAudio.playClick(sfx, vol);
        triggerAndroidHaptic(hap, 12);
        setShopOpen(true);
      } else if (item.kind === 'park_seat' && item.seatPos) {
        if (actor.sittingOn?.id === item.id) {
          exitSeatCleanly(actor, actorRig, isP1);
          retroAudio.playBack(sfx, vol);
          showToast('Saliste del lobby del parque');
        } else {
          if (actor.lyingOn || actor.mirrorTarget) {
            exitSeatCleanly(actor, actorRig, isP1);
          } else if (!actor.sittingOn) {
            actor.preSitPos = { x: actor.x, z: actor.z };
          }
          actor.sittingOn = item;
          actor.x = item.seatPos.x;
          actor.y = item.seatPos.y;
          actor.z = item.seatPos.z;
          actor.yaw = item.seatYaw ?? 0;
          setSittingFlag(true);
          retroAudio.playSit(sfx, vol);
          triggerAndroidHaptic(hap, 16);
          if (isP1) {
            const seatIdx = Number(item.id.split('-').pop() || '0');
            parkLobbyStateRef.current = {
              ...parkLobbyStateRef.current,
              seatIndex: seatIdx,
              ready: false,
            };
            setParkSeatIndex(seatIdx);
            setParkReady(false);
            setParkLobbyOpen(true);
            setParkStartPromptOpen(false);
            onlineClientRef.current?.sendParkLobbyState({
              seatIndex: seatIdx,
              ready: false,
              selectedGame: parkLobbyStateRef.current.selectedGame,
              botCount: parkLobbyStateRef.current.botCount,
              character: sessionConfig.p1Character,
            });
          }
        }
      }
    };

    // Pointer Orbit + Tap-to-Interact Raycasting (supports Left/Right split-screen halves)
    const canvas = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const isRightHalf =
        isLocalSplit && e.clientX >= rect.left + rect.width / 2;
      if (isRightHalf) {
        if (cam2State.pointerId !== -1) return;
        cam2State.pointerId = e.pointerId;
        cam2State.dragging = true;
        cam2State.lastX = e.clientX;
        cam2State.lastY = e.clientY;
        cam2State.downX = e.clientX;
        cam2State.downY = e.clientY;
      } else {
        if (camState.pointerId !== -1) return;
        camState.pointerId = e.pointerId;
        camState.dragging = true;
        camState.lastX = e.clientX;
        camState.lastY = e.clientY;
        camState.downX = e.clientX;
        camState.downY = e.clientY;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (camState.dragging && e.pointerId === camState.pointerId) {
        const dx = e.clientX - camState.lastX;
        const dy = e.clientY - camState.lastY;
        camState.lastX = e.clientX;
        camState.lastY = e.clientY;
        camState.yaw -= dx * 0.0075;
        camState.pitch = THREE.MathUtils.clamp(
          camState.pitch + dy * 0.006,
          0.14,
          1.15
        );
      }
      if (cam2State.dragging && e.pointerId === cam2State.pointerId) {
        const dx = e.clientX - cam2State.lastX;
        const dy = e.clientY - cam2State.lastY;
        cam2State.lastX = e.clientX;
        cam2State.lastY = e.clientY;
        cam2State.yaw -= dx * 0.0075;
        cam2State.pitch = THREE.MathUtils.clamp(
          cam2State.pitch + dy * 0.006,
          0.14,
          1.15
        );
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      const isP1Ptr = e.pointerId === camState.pointerId;
      const isP2Ptr = e.pointerId === cam2State.pointerId;
      if (!isP1Ptr && !isP2Ptr) return;

      const cs = isP2Ptr ? cam2State : camState;
      const moveDist = Math.hypot(e.clientX - cs.downX, e.clientY - cs.downY);
      cs.dragging = false;
      cs.pointerId = -1;

      if (moveDist < 8) {
        const rect = canvas.getBoundingClientRect();
        const targetCam = isP2Ptr && camera2 ? camera2 : camera;
        const targetActor = isP2Ptr ? player2 : player;
        const targetRig = isP2Ptr && p2Rig ? p2Rig : nubelle;
        if (isLocalSplit) {
          const half = rect.width / 2;
          const localX = isP2Ptr ? e.clientX - (rect.left + half) : e.clientX - rect.left;
          _pointerNdc.x = (localX / half) * 2 - 1;
        } else {
          _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        }
        _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_pointerNdc, targetCam);
        // Check Scream ground sparkles ("brillos en la tierra") tap first!
        if (miniScreamRef.current.active && !miniScreamRef.current.playerIsScream) {
          const spHits = _raycaster.intersectObjects(screamSparkleHitMeshes, false);
          for (let sh = 0; sh < spHits.length; sh++) {
            const idx = spHits[sh].object.userData.screamSparkleIdx as number | undefined;
            if (idx !== undefined) {
              const sp = screamSparkles[idx];
              if (sp && sp.group.visible && sp.respawnTimer <= 0) {
                sp.respawnTimer = 9.0;
                sp.group.visible = false;
                miniScreamRef.current.giantTomatoes = Math.min(2, miniScreamRef.current.giantTomatoes + 1);
                spawnShards(sp.x, 0.35, sp.z, 'tomatoRed', 10);
                retroAudio.playSparkleDig(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                showToast('🍅 ¡Desenterraste un TOMATE GIGANTE! Toca Lanzar para paralizar a Scream');
                return;
              }
            }
          }
        }
        const hits = _raycaster.intersectObjects(world.clickableMeshes, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.interactiveId as string | undefined;
          if (hitId === 'find-rabbit-bunny' && findRabbitRef.current.active) {
            const bPos = world.findRabbit.getActiveSpotPos();
            const bDist = Math.hypot(bPos.x - targetActor.x, bPos.z - targetActor.z);
            if (bDist <= 3.6) {
              rabbitClaimQueueRef.current.push({ isP1: !isP2Ptr });
            } else {
              showToast('¡Acércate más para atrapar el conejo!');
            }
          } else {
            const item = world.interactives.find((i) => i.id === hitId);
            if (item && !item.broken) {
              const dist = Math.hypot(
                item.worldPos.x - targetActor.x,
                item.worldPos.z - targetActor.z
              );
              if (dist <= item.radius + 1.8) {
                triggerInteractionFor(item, targetActor, targetRig, !isP2Ptr);
              } else {
                showToast(`Acércate a "${item.label}" para interactuar`);
              }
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
        28.0
      );
      if (isLocalSplit) {
        cam2State.distance = camState.distance;
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    const onKeyDown = (e: KeyboardEvent) => {
      // Skip movement hotkeys while typing inside online chat input
      const tagName = (e.target as HTMLElement | null)?.tagName;
      if (tagName === 'INPUT' || tagName === 'TEXTAREA') return;

      keysRef.current[e.code] = true;
      if (e.code === 'Space') {
        if (kartRaceRef.current.active) {
          raceTurboQueueRef.current.push({ isP1: true });
        } else {
          jumpQueuedRef.current = true;
        }
      }
      if (e.code === 'ShiftLeft') {
        if (kartRaceRef.current.active) {
          raceTurboQueueRef.current.push({ isP1: true });
        } else if (tomatoSoccerRef.current.active) {
          soccerSprintQueueRef.current.push({ isP1: true });
        } else if (tagRef.current.active) {
          if (tagRef.current.p1IsIt) {
            tagHandQueueRef.current.push({ isP1: true });
          } else {
            tagDashQueueRef.current.push({ isP1: true });
          }
        }
      }
      if (e.code === 'KeyE') {
        if (kartRaceRef.current.active) {
          raceShieldQueueRef.current.push({ isP1: true });
        } else if (tomatoSoccerRef.current.active) {
          soccerStealQueueRef.current.push({ isP1: true });
        } else if (findRabbitRef.current.active) {
          const bPos = world.findRabbit.getActiveSpotPos();
          const bDist = Math.hypot(bPos.x - player.x, bPos.z - player.z);
          if (bDist <= 3.0) {
            rabbitClaimQueueRef.current.push({ isP1: true });
          } else {
            interactRequestedRef.current = 'NEAREST';
          }
        } else if (duelRef.current.active) {
          duelPetDogQueueRef.current = true;
        } else {
          interactRequestedRef.current = 'NEAREST';
        }
      }
      if (e.code === 'KeyF') {
        if (kartRaceRef.current.active) {
          raceAppleQueueRef.current.push({ isP1: true });
        } else if (tomatoSoccerRef.current.active) {
          soccerShootQueueRef.current.push({ isP1: true });
        } else if (manzanotasRef.current.active) {
          slashQueueRef.current.push({ isP1: true });
        } else if (tagRef.current.active && tagRef.current.p1IsIt) {
          tagHandQueueRef.current.push({ isP1: true });
        } else {
          punchQueuedRef.current = true;
        }
      }
      if (e.code === 'KeyB') {
        slapQueuedRef.current = true;
      }
      if (e.code === 'KeyQ') {
        if (kartRaceRef.current.active) {
          raceShieldQueueRef.current.push({ isP1: true });
        } else if (tomatoSoccerRef.current.active) {
          soccerPassQueueRef.current.push({ isP1: true });
        } else if (manzanotasRef.current.active) {
          dodgeQueueRef.current.push({ isP1: true });
        } else if (duelRef.current.active) {
          duelStinkyQueueRef.current.push({ isP1: true });
        } else if (tagRef.current.active) {
          if (tagRef.current.p1IsIt) {
            tagHandQueueRef.current.push({ isP1: true });
          } else {
            tagDashQueueRef.current.push({ isP1: true });
          }
        }
      }
      if (e.code === 'KeyR') {
        if (kartRaceRef.current.active) {
          raceAppleQueueRef.current.push({ isP1: true });
        } else if (tomatoSoccerRef.current.active) {
          soccerSlideQueueRef.current.push({ isP1: true });
        } else if (manzanotasRef.current.active) {
          manzanotasThrowQueueRef.current.push({ isP1: true });
        }
      }
      if (e.code === 'KeyV' && kartRaceRef.current.active) {
        raceRottenQueueRef.current.push({ isP1: true });
      }
      if (e.code === 'KeyC' && kartRaceRef.current.active) {
        raceMissileQueueRef.current.push({ isP1: true });
      }
      if (isLocalSplit) {
        if (e.code === 'KeyM' && kartRaceRef.current.active) {
          raceRottenQueueRef.current.push({ isP1: false });
        }
        if (e.code === 'KeyN' && kartRaceRef.current.active) {
          raceMissileQueueRef.current.push({ isP1: false });
        }
        if (e.code === 'ShiftRight' || e.code === 'Enter' || e.code === 'Numpad0') {
          if (kartRaceRef.current.active) {
            raceTurboQueueRef.current.push({ isP1: false });
          } else if (e.code === 'ShiftRight' && tomatoSoccerRef.current.active) {
            soccerSprintQueueRef.current.push({ isP1: false });
          } else {
            jump2QueuedRef.current = true;
          }
        }
        if (e.code === 'KeyK') {
          if (kartRaceRef.current.active) {
            raceAppleQueueRef.current.push({ isP1: false });
          } else if (tomatoSoccerRef.current.active) {
            soccerShootQueueRef.current.push({ isP1: false });
          } else if (manzanotasRef.current.active) {
            slashQueueRef.current.push({ isP1: false });
          } else if (tagRef.current.active) {
            if (!tagRef.current.p1IsIt) {
              tagHandQueueRef.current.push({ isP1: false });
            } else {
              tagDashQueueRef.current.push({ isP1: false });
            }
          } else {
            punch2QueuedRef.current = true;
          }
        }
        if (e.code === 'KeyO') {
          if (kartRaceRef.current.active) {
            raceShieldQueueRef.current.push({ isP1: false });
          } else if (tomatoSoccerRef.current.active) {
            soccerPassQueueRef.current.push({ isP1: false });
          } else if (manzanotasRef.current.active) {
            dodgeQueueRef.current.push({ isP1: false });
          } else if (tagRef.current.active) {
            if (!tagRef.current.p1IsIt) {
              tagHandQueueRef.current.push({ isP1: false });
            } else {
              tagDashQueueRef.current.push({ isP1: false });
            }
          }
        }
        if (e.code === 'KeyU') {
          if (kartRaceRef.current.active) {
            raceAppleQueueRef.current.push({ isP1: false });
          } else if (tomatoSoccerRef.current.active) {
            soccerSlideQueueRef.current.push({ isP1: false });
          } else if (manzanotasRef.current.active) {
            manzanotasThrowQueueRef.current.push({ isP1: false });
          }
        }
        if (e.code === 'KeyL') {
          if (kartRaceRef.current.active) {
            raceShieldQueueRef.current.push({ isP1: false });
          } else if (tomatoSoccerRef.current.active) {
            soccerStealQueueRef.current.push({ isP1: false });
          } else if (findRabbitRef.current.active) {
            const bPos2 = world.findRabbit.getActiveSpotPos();
            const bDist2 = Math.hypot(bPos2.x - player2.x, bPos2.z - player2.z);
            if (bDist2 <= 3.0) {
              rabbitClaimQueueRef.current.push({ isP1: false });
            } else {
              interact2RequestedRef.current = 'NEAREST';
            }
          } else {
            interact2RequestedRef.current = 'NEAREST';
          }
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      if (!mountEl) return;
      const nw = mountEl.clientWidth || window.innerWidth || 390;
      const nh = mountEl.clientHeight || window.innerHeight || 740;
      if (nw < 16 || nh < 16) return;
      camera.aspect = isLocalSplit ? nw / 2 / nh : nw / nh;
      camera.updateProjectionMatrix();
      if (camera2) {
        camera2.aspect = nw / 2 / nh;
        camera2.updateProjectionMatrix();
      }
      renderer.setPixelRatio(calcPixelRatioTarget(nw, nh));
      renderer.setSize(nw, nh);
    };
    applyResolutionRef.current = onResize;
    let orientationTimerId = 0;
    const onOrientationResize = () => {
      onResize();
      window.clearTimeout(orientationTimerId);
      orientationTimerId = window.setTimeout(onResize, 140);
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            onResize();
          })
        : null;
    if (resizeObserver && mountEl) {
      resizeObserver.observe(mountEl);
    }
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onOrientationResize);

    const hasLineOfSight = (
      x1: number,
      z1: number,
      x2: number,
      z2: number
    ): boolean => {
      const steps = 6;
      for (let s = 1; s < steps; s++) {
        const u = s / steps;
        const sx = x1 + (x2 - x1) * u;
        const sz = z1 + (z2 - z1) * u;
        for (let i = 0; i < world.colliders.length; i++) {
          if (openDoorsSet.has(i) || brokenCollidersSet.has(i)) continue;
          const c = world.colliders[i];
          if (sx > c.minX && sx < c.maxX && sz > c.minZ && sz < c.maxZ) {
            return false;
          }
        }
      }
      return true;
    };

    const sendToDetention = (
      actor: PlayerRuntime,
      actorRig: NubelleRig,
      isP1: boolean,
      reason: 'punch' | 'window' = 'punch'
    ) => {
      const { sfxEnabled: sfx, hapticsEnabled: hap, volume: vol } =
        settingsRef.current;
      const detRoom = world.buildings.find((b) => b.spec.id === DETENTION_ROOM_ID);
      if (!detRoom) return;

      if (actor.sittingOn) {
        exitSeatCleanly(actor, actorRig, isP1);
      }
      actor.slideAnim = null;
      actor.knockVx = 0;
      actor.knockVz = 0;
      actor.x = detRoom.spec.cx;
      actor.z = detRoom.spec.cz;
      actor.y = 0;
      actor.vy = 0;
      actor.grounded = true;

      if (isP1) {
        lockedClassRef.current = null;
        setLockedClassRoom(null);
        setClassModalOpen(false);
      }

      detentionRef.current = {
        active: true,
        lockedTimer: 12,
        pendingFine: true,
        actorIsP1: isP1,
      };
      setDetentionHud({ active: true, secondsLeft: 12, canExit: false });

      retroAudio.playWhistle(sfx, vol);
      triggerAndroidHaptic(hap, 45);
      showToast(
        reason === 'window'
          ? '¡Un Prefecto te vio romper una ventana! A Detención (-30 monedas al salir)'
          : '¡Un Prefecto te vio golpear! A Detención (-30 monedas al salir)'
      );
    };

    const checkPrefectWitness = (
      offender: PlayerRuntime,
      offenderRig: NubelleRig,
      isP1: boolean,
      reason: 'punch' | 'window' = 'punch'
    ): boolean => {
      if (detentionRef.current.active) return true;
      const prefects = world.getPrefects();
      for (let i = 0; i < prefects.length; i++) {
        const p = prefects[i];
        const dx = offender.x - p.x;
        const dz = offender.z - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 26) continue;
        const fwdX = Math.sin(p.yaw);
        const fwdZ = Math.cos(p.yaw);
        const dot = dist > 0.1 ? (dx * fwdX + dz * fwdZ) / dist : 1;
        if (dist <= 11 || dot > 0.05) {
          if (hasLineOfSight(p.x, p.z, offender.x, offender.z)) {
            sendToDetention(offender, offenderRig, isP1, reason);
            return true;
          }
        }
      }
      return false;
    };

    const destroyBreakableObject = (
      b: BreakableObject,
      notifyOnline: boolean
    ) => {
      if (b.broken) return;
      b.hp = 0;
      b.broken = true;
      for (let m = 0; m < b.meshes.length; m++) {
        b.meshes[m].visible = false;
      }
      if (b.colliderIndices) {
        for (let c = 0; c < b.colliderIndices.length; c++) {
          brokenCollidersSet.add(b.colliderIndices[c]);
        }
      }
      if (b.linkedInteractiveId) {
        const linked = world.interactives.find(
          (it) => it.id === b.linkedInteractiveId
        );
        if (linked) {
          linked.broken = true;
        }
      }
      if (notifyOnline) {
        onlineClient?.sendBreak(b.id, true);
      }
      setBrokenCount((prev) => prev + 1);
    };

    const performPunchFor = (actor: PlayerRuntime, isP1: boolean) => {
      if (actor.slideAnim || actor.punchTimer > 0.05) return;
      const { sfxEnabled: sfx, hapticsEnabled: hap, volume: vol } =
        settingsRef.current;
      if (duelRef.current.active) {
        const dr = duelRef.current;
        if (dr.phase !== 'playing') return;
        if (isP1 && dr.p1Arrested) {
          showToast('🚔 Estás detenido en la azotea. ¡Acaricia al perro para apurar a la policía!');
          return;
        }
        if (!isP1 && dr.p2Arrested) return;
        actor.punchTimer = 0.34;
        retroAudio.playPunch(sfx, vol);
        triggerAndroidHaptic(hap, 16);
        const brokenWin = world.windowDuel.hitNearestWindow(
          actor.x,
          actor.y,
          actor.z,
          actor.yaw,
          4.6
        );
        if (brokenWin) {
          spawnWindowBurstFx(brokenWin);
          retroAudio.playGlassBurst(brokenWin.index, sfx, vol);
          triggerAndroidHaptic(hap, 32);
          if (dr.policePhase === 'patrol') {
            if (isP1) {
              dr.p1Arrested = true;
              dr.spectating = true;
              dr.spectatorRoofSlot = 0;
              const rpPos = world.windowDuel.getRoofSpectatorPos(0, actor.z);
              actor.x = rpPos.x;
              actor.y = rpPos.y;
              actor.z = rpPos.z;
              actor.vy = 0;
              actor.grounded = true;
              actor.yaw = rpPos.yaw;
              onlineClient?.sendDuelAction({ kind: 'arrested' });
              showToast('🚔 ¡TE ATRAPÓ LA POLICÍA! Pierdes y pasas a espectador en la azotea');
            } else {
              dr.p2Arrested = true;
              const rpPos = world.windowDuel.getRoofSpectatorPos(1, actor.z);
              actor.x = rpPos.x;
              actor.y = rpPos.y;
              actor.z = rpPos.z;
              actor.vy = 0;
              actor.grounded = true;
              actor.yaw = rpPos.yaw;
              showToast(`🚔 ¡La policía atrapó a ${dr.opponentName}!`);
            }
            retroAudio.playWhistle(sfx, vol);
            retroAudio.playFail(sfx, vol);
          } else {
            if (isP1) {
              dr.p1Score += brokenWin.points;
              onlineClient?.sendDuelPoint();
              onlineClient?.sendDuelAction({ kind: 'break', winIndex: brokenWin.index });
            } else if (isLocalSplit) {
              dr.p2Score += brokenWin.points;
            }
            dr.neighborAlert = Math.min(
              100,
              dr.neighborAlert + (brokenWin.floor === 2 ? 18 : 13)
            );
            world.windowDuel.agitateRandomDogs(
              brokenWin.floor === 2 ? 3 : 2,
              4.4,
              actor.z
            );
            if (Math.random() < 0.65) {
              retroAudio.playDogBark(false, sfx, vol * 0.78);
            }
            showToast(
              brokenWin.floor === 2
                ? '💥 +2 pts ¡Ventana alta destrozada!'
                : '💥 +1 pt ¡Ventana rota!'
            );
          }
        }
        return;
      }

      actor.punchTimer = 0.28;
      retroAudio.playPunch(sfx, vol);
      triggerAndroidHaptic(hap, 14);

      const actorRig = isP1 ? nubelle : p2Rig ?? nubelle;
      let hitAnotherPlayer = false;

      // 1. Check PvP hit in Local Split-Screen or Solo AI
      if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
        const target = isP1 ? player2 : player;
        const targetRig = isP1 ? p2Rig : nubelle;
        const dx = target.x - actor.x;
        const dz = target.z - actor.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 2.45) {
          hitAnotherPlayer = true;
          if (target.sittingOn) {
            exitSeatCleanly(target, targetRig, !isP1);
          }
          const nx = dist > 0.05 ? dx / dist : Math.sin(actor.yaw);
          const nz = dist > 0.05 ? dz / dist : Math.cos(actor.yaw);
          target.knockVx = nx * 9.5;
          target.knockVz = nz * 9.5;
          target.hurtTimer = 0.55;
          target.vy = 3.2;
          target.grounded = false;
          retroAudio.playHitPlayer(sfx, vol);
          triggerAndroidHaptic(hap, 28);
          spawnShards(target.x, target.y + 0.9, target.z, 'door', 6);
          showToast(
            isP1
              ? `¡Golpeaste a ${sessionConfig.p2Name}!`
              : `¡${sessionConfig.p2Name} te golpeó!`
          );
        }
      }

      // 2. Check PvP hit in Online Multiplayer
      if (isOnline && isP1) {
        let nearestRemote: RemotePlayerRuntime | null = null;
        let nearestDist = 2.45;
        remotePlayers.forEach((rp) => {
          const dist = Math.hypot(rp.renderX - actor.x, rp.renderZ - actor.z);
          if (dist < nearestDist) {
            nearestDist = dist;
            nearestRemote = rp;
          }
        });
        if (nearestRemote) {
          const rp = nearestRemote as RemotePlayerRuntime;
          hitAnotherPlayer = true;
          const dx = rp.renderX - actor.x;
          const dz = rp.renderZ - actor.z;
          const dist = Math.max(0.05, Math.hypot(dx, dz));
          const kx = (dx / dist) * 9.5;
          const kz = (dz / dist) * 9.5;
          onlineClient?.sendHitPlayer(rp.state.id, kx, kz);
          retroAudio.playHitPlayer(sfx, vol);
          triggerAndroidHaptic(hap, 28);
          spawnShards(rp.renderX, rp.renderY + 0.9, rp.renderZ, 'door', 6);
          showToast(`¡Golpeaste a ${rp.state.name}!`);
        }
      }

      if (hitAnotherPlayer) {
        checkPrefectWitness(actor, actorRig, isP1, 'punch');
      }

      const fwdX = Math.sin(actor.yaw);
      const fwdZ = Math.cos(actor.yaw);
      let bestBreakable: BreakableObject | null = null;
      let bestScore = Infinity;

      for (let i = 0; i < world.breakables.length; i++) {
        const b = world.breakables[i];
        if (b.broken) continue;
        const dx = b.worldPos.x - actor.x;
        const dz = b.worldPos.z - actor.z;
        const dist = Math.hypot(dx, dz);
        if (dist > b.radius) continue;
        if (Math.abs(b.worldPos.y - (actor.y + 1.1)) > 3.2) continue;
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

        let caughtBreakingWindow = false;
        if (bestBreakable.kind === 'window') {
          caughtBreakingWindow = checkPrefectWitness(
            actor,
            actorRig,
            isP1,
            'window'
          );
        }

        if (destroyed) {
          destroyBreakableObject(bestBreakable, true);
          if (bestBreakable.kind === 'window') {
            retroAudio.playGlassBreak(sfx, vol);
            if (duelRef.current.active && !caughtBreakingWindow) {
              if (isP1) {
                duelRef.current.p1Score += 1;
                onlineClient?.sendDuelPoint();
              } else if (isLocalSplit) {
                duelRef.current.p2Score += 1;
              }
              setDuelHud((prev) => ({
                ...prev,
                p1Score: duelRef.current.p1Score,
                p2Score: duelRef.current.p2Score,
              }));
            }
          } else {
            retroAudio.playWoodBreak(sfx, vol);
          }
          triggerAndroidHaptic(hap, 28);

          if (!caughtBreakingWindow) {
            const msg =
              bestBreakable.kind === 'window'
                ? '¡Ventana rota!'
                : bestBreakable.kind === 'door'
                  ? '¡Puerta rota!'
                  : bestBreakable.kind === 'plant'
                    ? '¡Maceta rota!'
                    : '¡Mesa rota!';
            showToast(msg);
          }
        } else {
          onlineClient?.sendBreak(bestBreakable.id, false);
          if (bestBreakable.kind === 'window') {
            retroAudio.playGlassBreak(sfx, vol);
          } else {
            retroAudio.playHitWood(sfx, vol);
          }
          triggerAndroidHaptic(hap, 18);
          if (!caughtBreakingWindow) {
            showToast(`¡Golpe a ${bestBreakable.label}! (1 más para romper)`);
          }
        }
      }
    };

    // Exclusive Manzanotas Skills: Rainbow Apple Throw, Slash (deflect), Side Dodge (Salto Lateral)
    const performManzanotaThrowFor = (actor: PlayerRuntime, isP1: boolean) => {
      if (!manzanotasRef.current.active || actor.slideAnim) return;
      if (isP1) {
        if (manzanotasRef.current.p1ThrowCd > 0) return;
        manzanotasRef.current.p1ThrowCd = 0.52;
      } else {
        if (manzanotasRef.current.p2ThrowCd > 0) return;
        manzanotasRef.current.p2ThrowCd = 0.52;
      }
      actor.punchTimer = 0.22;
      const fwdX = Math.sin(actor.yaw);
      const fwdZ = Math.cos(actor.yaw);
      const sx = actor.x + fwdX * 0.95;
      const sy = actor.y + 1.25;
      const sz = actor.z + fwdZ * 0.95;
      const vx = fwdX * 22.0;
      const vy = 5.2;
      const vz = fwdZ * 22.0;
      spawnGiantAppleProjectile(sx, sy, sz, vx, vy, vz, isP1, false, true, true);
      retroAudio.playRainbowThrow(
        settingsRef.current.sfxEnabled,
        settingsRef.current.volume
      );
      triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 16);
      if (isOnline && isP1) {
        onlineClient?.sendAppleThrow(sx, sy, sz, vx, vy, vz, true, true);
      }
    };

    const performSlashFor = (
      actor: PlayerRuntime,
      actorRig: NubelleRig,
      isP1: boolean
    ) => {
      if (!manzanotasRef.current.active || actor.slideAnim) return;
      if (isP1) {
        if (manzanotasRef.current.p1SlashCd > 0) return;
        manzanotasRef.current.p1SlashCd = 1.2;
      } else {
        if (manzanotasRef.current.p2SlashCd > 0) return;
        manzanotasRef.current.p2SlashCd = 1.2;
      }
      if (actor.sittingOn) {
        exitSeatCleanly(actor, actorRig, isP1);
      }
      actor.slashTimer = 0.24;
      actor.punchTimer = 0.24;
      const fwdX = Math.sin(actor.yaw);
      const fwdZ = Math.cos(actor.yaw);
      actor.knockVx = fwdX * 10.5;
      actor.knockVz = fwdZ * 10.5;
      spawnSlashArc(actor.x, actor.y + 1.0, actor.z, actor.yaw);
      retroAudio.playSlash(
        settingsRef.current.sfxEnabled,
        settingsRef.current.volume
      );
      triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 22);
      if (isOnline && isP1) {
        onlineClient?.sendManzanotasAction('slash', actor.yaw);
      }

      // Deflect incoming enemy Manzanotas mid-air
      const cx = actor.x + fwdX * 1.25;
      const cz = actor.z + fwdZ * 1.25;
      let deflected = 0;
      for (let i = 0; i < applePool.length; i++) {
        const ap = applePool[i];
        if (!ap.active) continue;
        const isEnemyApple = isOnline ? ap.isRemote : ap.ownerIsP1 !== isP1;
        if (!isEnemyApple) continue;
        const dist = Math.hypot(ap.x - cx, ap.z - cz);
        if (dist <= 2.75 && Math.abs(ap.y - (actor.y + 1.05)) <= 2.2) {
          ap.active = false;
          ap.group.visible = false;
          spawnShards(ap.x, Math.max(0.5, ap.y), ap.z, 'appleRed', 8);
          for (let r = 0; r < 6; r++) {
            spawnRainbowTrail(
              ap.x + (Math.random() - 0.5) * 0.6,
              ap.y + (Math.random() - 0.5) * 0.4,
              ap.z + (Math.random() - 0.5) * 0.6,
              r,
              (Math.random() - 0.5) * 6,
              3 + Math.random() * 2,
              (Math.random() - 0.5) * 6,
              0.45
            );
          }
          deflected++;
        }
      }
      if (deflected > 0) {
        retroAudio.playGlassBreak(
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        showToast('⚡ ¡Slash desvió la Manzanota!');
      }

      // Knockback nearby rival gently (without scoring)
      if (isLocalSplit && p2Rig) {
        const target = isP1 ? player2 : player;
        const dx = target.x - actor.x;
        const dz = target.z - actor.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.6) {
          const nx = d > 0.05 ? dx / d : fwdX;
          const nz = d > 0.05 ? dz / d : fwdZ;
          target.knockVx = nx * 8.5;
          target.knockVz = nz * 8.5;
          target.vy = 2.6;
          target.grounded = false;
        }
      }
    };

    const performSideDodgeFor = (
      actor: PlayerRuntime,
      actorRig: NubelleRig,
      cs: typeof camState,
      moveX: number,
      isP1: boolean
    ) => {
      if (!manzanotasRef.current.active || actor.slideAnim) return;
      if (isP1) {
        if (manzanotasRef.current.p1DodgeCd > 0) return;
        manzanotasRef.current.p1DodgeCd = 0.85;
      } else {
        if (manzanotasRef.current.p2DodgeCd > 0) return;
        manzanotasRef.current.p2DodgeCd = 0.85;
      }
      if (actor.sittingOn) {
        exitSeatCleanly(actor, actorRig, isP1);
      }

      let sideSign: number;
      if (Math.abs(moveX) > 0.15) {
        sideSign = moveX > 0 ? 1 : -1;
      } else if (isP1) {
        sideSign = manzanotasRef.current.p1DodgeDir;
        manzanotasRef.current.p1DodgeDir *= -1;
      } else {
        sideSign = manzanotasRef.current.p2DodgeDir;
        manzanotasRef.current.p2DodgeDir *= -1;
      }

      const rightX = Math.cos(cs.yaw);
      const rightZ = -Math.sin(cs.yaw);
      actor.knockVx = rightX * sideSign * 13.5;
      actor.knockVz = rightZ * sideSign * 13.5;
      actor.vy = 5.4;
      actor.grounded = false;
      actor.dodgeTimer = 0.24;
      actor.dodgeTilt = -sideSign * 0.52;

      for (let r = 0; r < 6; r++) {
        spawnRainbowTrail(
          actor.x + (Math.random() - 0.5) * 0.6,
          actor.y + 0.4 + Math.random() * 0.5,
          actor.z + (Math.random() - 0.5) * 0.6,
          r,
          -rightX * sideSign * 2.5,
          1.4,
          -rightZ * sideSign * 2.5,
          0.38
        );
      }
      retroAudio.playSideDodge(
        settingsRef.current.sfxEnabled,
        settingsRef.current.volume
      );
      triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 16);
      if (isOnline && isP1) {
        onlineClient?.sendManzanotasAction('dodge', actor.yaw);
      }
    };

    const stepPlayerRuntime = (
      actor: PlayerRuntime,
      actorRig: NubelleRig,
      cs: typeof camState,
      moveX: number,
      moveZ: number,
      jumpQueued: boolean,
      isP1: boolean,
      t: number,
      delta: number
    ) => {
      if (ropeLaunchRef.current?.active && ropeLaunchRef.current.actorIsP1 === isP1) {
        return;
      }
      const isMiniDwarf = miniScreamRef.current.active;
      const isTiny = isP1 && powerUpsRef.current.tinyMode > 0;
      const colR = isMiniDwarf ? 0.16 : isTiny ? 0.08 : 0.42;
      const targetScale = isMiniDwarf ? 0.26 : isTiny ? 0.084 : 0.84;
      const curScale = actorRig.root.scale.x;
      const nextScale = THREE.MathUtils.damp(curScale, targetScale, 10, delta);
      actorRig.root.scale.setScalar(nextScale);

      // Apply knockback velocity if hit by another player
      if (actor.hurtTimer > 0) {
        actor.hurtTimer = Math.max(0, actor.hurtTimer - delta);
      }
      if (Math.abs(actor.knockVx) > 0.05 || Math.abs(actor.knockVz) > 0.05) {
        const kx = actor.knockVx * delta;
        const kz = actor.knockVz * delta;
        if (!collidesAt(actor.x + kx, actor.z, colR)) actor.x += kx;
        if (!collidesAt(actor.x, actor.z + kz, colR)) actor.z += kz;
        const decay = Math.exp(-7 * delta);
        actor.knockVx *= decay;
        actor.knockVz *= decay;
      }

      const mag = Math.hypot(moveX, moveZ);
      let isMoving = false;
      if (!actor.slideAnim && mag > 0.12) {
        isMoving = true;
        if (actor.sittingOn || actor.lyingOn || actor.mirrorTarget) {
          exitSeatCleanly(actor, actorRig, isP1);
        }
        const normX = moveX / Math.max(1, mag);
        const normZ = moveZ / Math.max(1, mag);

        const eqActive = equilibrionRef.current.active;
        const eq2dActive = isP1 && eqActive && equilibrionRef.current.retro2dTimer > 0;
        let worldMoveX: number;
        let worldMoveZ: number;
        if (eq2dActive) {
          // Only lock lateral X axis during the 2D retro section; 3D Equilibrion stays unlocked!
          worldMoveX = 0;
          worldMoveZ =
            Math.abs(normX) >= Math.abs(normZ) ? normX : -normZ;
        } else {
          const moveYaw = cs.yaw;
          const forwardX = -Math.sin(moveYaw);
          const forwardZ = -Math.cos(moveYaw);
          const rightX = Math.cos(moveYaw);
          const rightZ = -Math.sin(moveYaw);
          worldMoveX = rightX * normX - forwardX * normZ;
          worldMoveZ = rightZ * normX - forwardZ * normZ;
        }

        let baseSpeed = 10.5;
        if (isP1 && manzanotasRef.current.active && (manzanotasRef.current.p1SprintTimer || 0) > 0) {
          baseSpeed = 19.5; // 10-second Correr sprint boost in Manzanotas!
        } else if (isP1 && powerUpsRef.current.superSpeed > 0) {
          baseSpeed = 31.5; // 3x speed boost
        } else if (isP1 && economyRef.current.equipped.speedBoost) {
          baseSpeed = 14.5;
        }
        // Inside Parkour, reduce airborne horizontal reach by 15% (pairs with +30% jump height)
        if (!actor.grounded && world.parkour.isInCourseBounds(actor.x, actor.z)) {
          baseSpeed *= 0.85;
        }
        if (
          powerUpsRef.current.cloudFloat > 0 ||
          (isP1 && cloudActiveRef.current && cloudFuelSecRef.current > 0)
        ) {
          baseSpeed *= 1.32;
        }
        if (tomatoSoccerRef.current.active) {
          const sr = tomatoSoccerRef.current;
          const stunT = isP1 ? sr.p1StunTimer : sr.p2StunTimer;
          const sprintT = isP1 ? sr.p1SprintTimer : sr.p2SprintTimer;
          if (stunT > 0) {
            baseSpeed = 0;
          } else if (sprintT > 0) {
            baseSpeed *= 1.58;
          }
        }
        if (tagRef.current.active) {
          const tr = tagRef.current;
          const isThisIt = tr.isLocal ? (isP1 ? tr.p1IsIt : !tr.p1IsIt) : isP1 && tr.p1IsIt;
          const slowT = isP1 ? tr.p1SlowTimer : tr.p2SlowTimer;
          const dashT = isP1 ? tr.p1DashTimer : tr.p2DashTimer;
          if (slowT > 0) {
            baseSpeed = 0;
          } else if (!isThisIt && dashT > 0) {
            baseSpeed *= 1.85;
          } else if (isThisIt) {
            baseSpeed *= 1.06;
          }
        }
        if (miniScreamRef.current.active && isP1 && miniScreamRef.current.playerIsScream) {
          const msRole = miniScreamRef.current;
          if (msRole.pisotonPhase === 'stuck' || msRole.pisotonPhase === 'windup' || msRole.stunTimer > 0) {
            baseSpeed = 0; // Rooted during Pisotón windup, 2s stuck struggle, or 1s stun paralysis
          } else if (msRole.mimicActive) {
            baseSpeed = 10.5 * 1.15; // +15% faster in tiny Mímica form
          } else {
            baseSpeed = 10.5 * 0.90; // 10% slower than survivor in normal Scream form
          }
        }
        if (duelRef.current.active) {
          const dSlow = isP1
            ? duelRef.current.p1SlowTimer
            : duelRef.current.p2SlowTimer;
          if (dSlow > 0) {
            baseSpeed *= 0.48; // Tomate Apestoso slows enemy ~50% for 2 seconds!
          }
        }
        const speed = baseSpeed * Math.min(1, mag);
        const stepX = worldMoveX * speed * delta;
        const stepZ = worldMoveZ * speed * delta;

        const currentlyStuck = collidesAt(actor.x, actor.z, colR);
        const curOverlap = currentlyStuck ? overlapScoreAt(actor.x, actor.z, colR) : 0;

        if (
          !collidesAt(actor.x + stepX, actor.z, colR) ||
          (currentlyStuck &&
            overlapScoreAt(actor.x + stepX, actor.z, colR) <= curOverlap)
        ) {
          actor.x += stepX;
        }
        if (
          !collidesAt(actor.x, actor.z + stepZ, colR) ||
          (currentlyStuck &&
            overlapScoreAt(actor.x, actor.z + stepZ, colR) <= curOverlap)
        ) {
          actor.z += stepZ;
        }

        const targetYaw = Math.atan2(worldMoveX, worldMoveZ);
        let diff = targetYaw - actor.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        actor.yaw += diff * Math.min(1, delta * 12);
      }
      actor.isMoving = isMoving;

      if (actor.punchTimer > 0) {
        actor.punchTimer = Math.max(0, actor.punchTimer - delta);
      }
      if (actor.slashTimer > 0) {
        actor.slashTimer = Math.max(0, actor.slashTimer - delta);
      }
      if (actor.dodgeTimer > 0) {
        actor.dodgeTimer = Math.max(0, actor.dodgeTimer - delta);
      }
      if (actor.mirrorPoseTimer > 0) {
        actor.mirrorPoseTimer = Math.max(0, actor.mirrorPoseTimer - delta);
      }
      if (actor.emoteTimer > 0) {
        actor.emoteTimer = Math.max(0, actor.emoteTimer - delta);
        if (actor.emoteTimer <= 0) {
          actor.emote = null;
        }
      }

      let isSlidingPose = false;
      let isClimbingPose = false;
      if (actor.slideAnim) {
        const sa = actor.slideAnim;
        if (sa.stage === 'climb') {
          isClimbingPose = true;
          sa.progress = Math.min(1, sa.progress + delta * 1.5);
          actor.x = THREE.MathUtils.lerp(sa.climb.x, sa.top.x, sa.progress);
          actor.z = THREE.MathUtils.lerp(sa.climb.z, sa.top.z, sa.progress);
          actor.y = THREE.MathUtils.lerp(sa.climb.y, sa.top.y, sa.progress);
          actor.yaw = Math.PI / 2;
          if (sa.progress >= 1) {
            sa.stage = 'launch';
            sa.progress = 0;
          }
        } else if (sa.stage === 'launch') {
          isSlidingPose = true;
          sa.progress = Math.min(1, sa.progress + delta * 2.6);
          actor.x = THREE.MathUtils.lerp(sa.top.x, sa.start.x, sa.progress);
          actor.z = THREE.MathUtils.lerp(sa.top.z, sa.start.z, sa.progress);
          actor.y =
            THREE.MathUtils.lerp(sa.top.y, sa.start.y, sa.progress) +
            Math.sin(sa.progress * Math.PI) * 0.25;
          actor.yaw = THREE.MathUtils.lerp(Math.PI / 2, 0, sa.progress);
          if (sa.progress >= 1) {
            sa.stage = 'slide';
            sa.progress = 0;
            retroAudio.playSlide(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast('¡Wii! Resbalando por el arcoíris');
          }
        } else if (sa.stage === 'slide') {
          isSlidingPose = true;
          sa.progress = Math.min(1, sa.progress + delta * 1.18);
          const accel = Math.pow(sa.progress, 1.25);
          actor.x = THREE.MathUtils.lerp(sa.start.x, sa.end.x, accel);
          actor.z = THREE.MathUtils.lerp(sa.start.z, sa.end.z, accel);
          actor.y = THREE.MathUtils.lerp(sa.start.y, sa.end.y, accel);
          actor.yaw = 0;
          if (sa.progress >= 1) {
            sa.stage = 'land';
            sa.progress = 0;
            retroAudio.playJump(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
        } else if (sa.stage === 'land') {
          isSlidingPose = true;
          sa.progress = Math.min(1, sa.progress + delta * 3.0);
          actor.x = THREE.MathUtils.lerp(sa.end.x, sa.land.x, sa.progress);
          actor.z = THREE.MathUtils.lerp(sa.end.z, sa.land.z, sa.progress);
          actor.y =
            THREE.MathUtils.lerp(sa.end.y, sa.land.y, sa.progress) +
            Math.sin(sa.progress * Math.PI) * 0.36;
          actor.yaw = 0;
          if (sa.progress >= 1) {
            actor.slideAnim = null;
            actor.y = 0;
            actor.grounded = true;
            actorRig.bodyGroup.rotation.x = 0;
            actorRig.leftArmGroup.rotation.z = -0.25;
            actorRig.rightArmGroup.rotation.z = 0.28;
          }
        }
      } else {
        const prevY = actor.y;
        const inEquilibrion = equilibrionRef.current.active;
        const eqHit = inEquilibrion
          ? world.equilibrion.sampleSurfaceAt(actor.x, actor.z, colR)
          : null;
        const floorY = inEquilibrion
          ? eqHit && eqHit.hit
            ? eqHit.y
            : -6
          : groundHeightAt(actor.x, actor.z);
        const pkHit = inEquilibrion
          ? { hit: false, y: 0, platformIndex: -1, isRotating: false, carryDx: 0, carryDy: 0, carryDz: 0, carryYaw: 0 }
          : world.parkour.sampleSurfaceAt(
              actor.x,
              actor.y,
              actor.z,
              colR,
              prevY,
              delta
            );
        const supportY = pkHit.hit && pkHit.y >= floorY ? pkHit.y : floorY;
        const inParkourZone = !inEquilibrion && world.parkour.isInCourseBounds(actor.x, actor.z);

        // Apply physical carry when standing on moving/swaying/bobbing Equilibrion chain segments
        if (
          inEquilibrion &&
          eqHit?.hit &&
          actor.grounded &&
          actor.y <= eqHit.y + 0.58 &&
          !actor.sittingOn &&
          !actor.lyingOn
        ) {
          actor.x += eqHit.swayDx;
          actor.y += eqHit.swayDy;
        }

        if (inEquilibrion && isP1 && eqHit) {
          equilibrionRef.current.p1Zone = eqHit.zone;
          // Dead-center the player only during the 2D retro chain; 3D mode allows full steering!
          if (eqHit.hit && equilibrionRef.current.retro2dTimer > 0) {
            const targetCenterX = eqHit.centerX;
            actor.x = THREE.MathUtils.damp(actor.x, targetCenterX, actor.grounded ? 28 : 12, delta);
          }
          // Short 3D-reset platform returns immediately to normal 3D mode before the 3 finale ropes!
          if (eqHit.hit && eqHit.isReset3d && equilibrionRef.current.retro2dTimer > 0) {
            equilibrionRef.current.retro2dTimer = 0;
            world.equilibrion.setRetroMode(false);
            retroAudio.playSparkleDig(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 28);
            showToast('🎮 ¡Regresaste a 3D! Equilibra las 3 cuerdas finales');
          }
        }

        // Apply physical carry when standing on a moving or rotating Rainbow Parkour platform
        if (
          pkHit.hit &&
          actor.grounded &&
          actor.y <= pkHit.y + 0.48 &&
          !actor.sittingOn &&
          !actor.lyingOn
        ) {
          actor.y += pkHit.carryDy;
          if (pkHit.isRotating) {
            actor.x += pkHit.carryDx;
            actor.z += pkHit.carryDz;
            actor.yaw += pkHit.carryYaw;
          }
        }

        // Crisp jump buffering & short coyote time for responsive Parkour jumping
        if (jumpQueued) {
          actor.jumpBufferTimer = 0.11;
        } else {
          actor.jumpBufferTimer = Math.max(0, actor.jumpBufferTimer - delta);
        }
        if (actor.grounded) {
          actor.coyoteTimer = 0.09;
        } else {
          actor.coyoteTimer = Math.max(0, actor.coyoteTimer - delta);
        }

        if (actor.jumpBufferTimer > 0) {
          if (actor.sittingOn?.kind === 'seesaw') {
            actor.jumpBufferTimer = 0;
            actor.seesawBoostPhase += 1.4;
            retroAudio.playJump(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 14);
          } else if ((actor.grounded || actor.coyoteTimer > 0) && !actor.sittingOn) {
            const hasHighJump = isP1 && powerUpsRef.current.highJump > 0;
            // Parkour jump tuned: +30% peak height (2.34m vs 1.80m) & -15% reach (6.85m vs 8.06m)
            // Equilibrion jump boosted so all 12 stepped high/low chain transitions are crisp & clearable
            actor.vy = hasHighJump ? 15.6 : inEquilibrion ? 11.4 : inParkourZone ? 12.22 : 8.2;
            actor.grounded = false;
            actor.coyoteTimer = 0;
            actor.jumpBufferTimer = 0;
            retroAudio.playJump(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 14);
          }
        }

        if (actor.sittingOn?.kind === 'seesaw' && actor.sittingOn.pivot) {
          const ang = actor.sittingOn.pivot.rotation.z;
          const fx = actor.sittingOn.fulcrumX ?? actor.x;
          const fy = actor.sittingOn.fulcrumY ?? 0.66;
          const off = actor.sittingOn.seatOffset ?? 1.48;
          actor.x = fx + Math.cos(ang) * off;
          actor.y = fy + Math.sin(ang) * off;
        } else if (actor.sittingOn?.swingPivot) {
          const ang = actor.sittingOn.swingPivot.rotation.x;
          const swingBase = actor.sittingOn.seatPos;
          if (swingBase) {
            actor.y = 0.85 + Math.cos(ang) * 0.14;
          }
        } else if (!actor.sittingOn && !actor.lyingOn) {
          const hasCloud =
            powerUpsRef.current.cloudFloat > 0 ||
            (isP1 && cloudActiveRef.current && cloudFuelSecRef.current > 0);
          const holdingFloat =
            hasCloud &&
            (isP1
              ? Boolean(keysRef.current['Space'] || cloudHoldRef.current)
              : Boolean(keysRef.current['Enter'] || keysRef.current['Numpad0'] || cloudHoldP2Ref.current));

          if (holdingFloat) {
            actor.vy = actor.y >= 22 ? Math.min(actor.vy, 0) : Math.min(7.2, Math.max(actor.vy + 20 * delta, 4.8));
            actor.grounded = false;
          }

          // Exact falling: drop immediately past the edge, while smoothly riding rising/falling platforms!
          const stepDownTol =
            actor.grounded && inEquilibrion && eqHit?.hit
              ? 0.68
              : actor.grounded && pkHit.hit
                ? 0.68
                : actor.grounded
                  ? 0.18
                  : 0.02;
          if (!actor.grounded || actor.y > supportY + stepDownTol) {
            actor.grounded = false;
            if (hasCloud && !holdingFloat) {
              actor.vy -= 4.5 * delta;
              actor.vy = Math.max(actor.vy, -2.4);
            } else if (!holdingFloat) {
              actor.vy -= (inParkourZone ? 31.85 : 21.0) * delta;
            }
            actor.y += actor.vy * delta;
            // Re-check surface at new Y while descending so moving/rotating tops catch cleanly
            const postPkHit =
              actor.vy <= 0
                ? world.parkour.sampleSurfaceAt(actor.x, actor.y, actor.z, colR, prevY, 0)
                : pkHit;
            const landY = postPkHit.hit && postPkHit.y >= floorY ? postPkHit.y : floorY;
            if (actor.vy <= 0 && actor.y <= landY) {
              actor.y = landY;
              actor.vy = 0;
              actor.grounded = true;
            }
          } else {
            actor.y = supportY;
            actor.vy = 0;
            actor.grounded = true;
          }
        }
      }

      // Clamp player inside locked classroom until test is passed
      if (isP1 && lockedClassRef.current) {
        const lockedBld = world.buildings.find(
          (b) => b.spec.id === lockedClassRef.current!.roomId
        );
        if (lockedBld) {
          actor.x = THREE.MathUtils.clamp(
            actor.x,
            lockedBld.interiorBounds.minX + 0.65,
            lockedBld.interiorBounds.maxX - 0.65
          );
          actor.z = THREE.MathUtils.clamp(
            actor.z,
            lockedBld.interiorBounds.minZ + 0.65,
            lockedBld.interiorBounds.maxZ - 0.65
          );
        }
      }

      // Clamp detained player inside Detention room while timer > 0
      if (
        detentionRef.current.active &&
        detentionRef.current.lockedTimer > 0 &&
        detentionRef.current.actorIsP1 === isP1
      ) {
        const detBld = world.buildings.find(
          (b) => b.spec.id === DETENTION_ROOM_ID
        );
        if (detBld) {
          actor.x = THREE.MathUtils.clamp(
            actor.x,
            detBld.interiorBounds.minX + 0.7,
            detBld.interiorBounds.maxX - 0.7
          );
          actor.z = THREE.MathUtils.clamp(
            actor.z,
            detBld.interiorBounds.minZ + 0.7,
            detBld.interiorBounds.maxZ - 0.7
          );
        }
      }

      // Suction-cup ("chupón") footstep SFX when walking grounded
      if (isMoving && actor.grounded && !actor.sittingOn && !actor.slideAnim) {
        actor.stepSoundAccum += delta;
        if (actor.stepSoundAccum >= 0.3) {
          actor.stepSoundAccum = 0;
          retroAudio.playStepChupon(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
        }
      } else {
        actor.stepSoundAccum = 0.22;
      }

      // Sync Transform & Pose
      actorRig.root.position.set(actor.x, actor.y, actor.z);
      actorRig.root.rotation.y = actor.yaw;
      actorRig.root.rotation.z =
        actor.dodgeTimer > 0
          ? actor.dodgeTilt * Math.sin((actor.dodgeTimer / 0.24) * Math.PI)
          : 0;

      const seesawAng =
        actor.sittingOn?.kind === 'seesaw' && actor.sittingOn.pivot
          ? actor.sittingOn.pivot.rotation.z
          : null;

      const sleepZzzSprite = isP1 ? p1SleepZzz.sprite : p2SleepZzz?.sprite;
      if (sleepZzzSprite) {
        sleepZzzSprite.visible = Boolean(actor.lyingOn && actor.isSleeping);
        if (sleepZzzSprite.visible) {
          sleepZzzSprite.position.y = 1.45 + Math.sin(t * 2.5) * 0.16;
        }
      }

      const activeEmote = actor.emoteTimer > 0 && actor.emote ? actor.emote : null;
      const emoteBubble = isP1 ? p1EmoteBubble : p2EmoteBubble;
      if (emoteBubble) {
        emoteBubble.setEmote(activeEmote);
        if (activeEmote) {
          emoteBubble.sprite.position.y = 3.48 + Math.sin(t * 4.2) * 0.045;
        }
      }

      if (isP1) {
        p1CloudMount.visible =
          powerUpsRef.current.cloudFloat > 0 ||
          (cloudActiveRef.current && cloudFuelSecRef.current > 0);
        if (p1CloudMount.visible) {
          p1CloudMount.position.y = -0.14 + Math.sin(t * 4.2) * 0.05;
        }
      } else if (p2CloudMount) {
        p2CloudMount.visible = powerUpsRef.current.cloudFloat > 0;
        if (p2CloudMount.visible) {
          p2CloudMount.position.y = -0.14 + Math.sin(t * 4.2 + 1) * 0.05;
        }
      }

      const trNow = tagRef.current;
      const srNow = tomatoSoccerRef.current;
      const reachTimer =
        trNow.active && (isP1 ? trNow.p1ReachTimer : trNow.p2ReachTimer) > 0
          ? isP1
            ? trNow.p1ReachTimer
            : trNow.p2ReachTimer
          : 0;
      if (trNow.active) {
        const isThisIt = trNow.isLocal ? (isP1 ? trNow.p1IsIt : !trNow.p1IsIt) : isP1 && trNow.p1IsIt;
        const rbT = isP1 ? trNow.p1RainbowTimer : trNow.p2RainbowTimer;
        const hueIntensity =
          rbT > 0 ? Math.min(1, rbT / 0.8) : isThisIt ? 0.78 : 0;
        actorRig.setRainbowHue?.(hueIntensity, t * 1.15);
      } else if (srNow.active) {
        const actorTeam: 'A' | 'B' = srNow.isLocal
          ? isP1
            ? 'A'
            : 'B'
          : srNow.p1Team;
        const hasUlt = actorTeam === 'A' ? srNow.scoreA >= 6 : srNow.scoreB >= 6;
        actorRig.setRainbowHue?.(hasUlt ? 1 : 0, t * 1.55);
      } else {
        actorRig.setRainbowHue?.(0, 0);
      }

      const soccerSliding = srNow.active && (isP1 ? srNow.p1SlideTimer : srNow.p2SlideTimer) > 0;
      animateCharacterRig(
        actorRig,
        {
          isMoving,
          isSitting: Boolean(actor.sittingOn),
          isSliding: isSlidingPose || soccerSliding,
          isLying: Boolean(actor.lyingOn),
          isSleeping: actor.isSleeping,
          mirrorPoseTimer: actor.mirrorPoseTimer,
          isClimbing: isClimbingPose,
          seesawAngle: seesawAng,
          punchTimer: actor.punchTimer,
          reachTimer,
          kickTimer: srNow.active ? (isP1 ? srNow.p1KickTimer : srNow.p2KickTimer) : 0,
          emote: activeEmote,
        },
        t,
        delta
      );
    };

    // Main Game Loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let isPageHidden = typeof document !== 'undefined' && document.hidden;
    let mobileSkipFrame = false;
    const onVisibilityChange = () => {
      isPageHidden = document.hidden;
      if (!isPageHidden) {
        clock.getDelta();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    let uiSyncAccum = 0;
    let netSyncAccum = 0;
    let shadowFrameIdx = 0;
    let lavaArenaDirty = false;
    let lastZone = 'Patio Central';
    let lastNearId = '';
    let lastNearIdP2 = '';
    let lastMapX = player.x;
    let lastMapZ = player.z;
    let lastPuHj = -1;
    let lastPuSs = -1;
    let lastPuTm = -1;
    let lastPuCf = -1;
    let lastQActive = false;
    let lastQCol = -1;
    let lastQDist = -1;
    let lastEqHudKey = '';
    const _cullFwd1 = new THREE.Vector3();
    const _cullFwd2 = new THREE.Vector3();
    const activeFaded = new Set<FadeOccluder>();

    const updateCameraFollow = (
      cam: THREE.PerspectiveCamera,
      actor: PlayerRuntime,
      cs: typeof camState,
      isP1: boolean,
      delta: number
    ) => {
      if (kartRaceRef.current.active) {
        const kState = isP1 ? kartRaceRef.current.p1 : kartRaceRef.current.p2;
        const targetFov = kState.turboTimer > 0 ? 60 : 48;
        if (Math.abs(cam.fov - targetFov) > 0.15) {
          cam.fov = THREE.MathUtils.damp(cam.fov, targetFov, 7, delta);
          cam.updateProjectionMatrix();
        }
        const fwdX = Math.sin(kState.yaw);
        const fwdZ = Math.cos(kState.yaw);
        const desiredCamX = kState.x - fwdX * 6.8;
        const desiredCamY = 3.25;
        const desiredCamZ = kState.z - fwdZ * 6.8;
        cam.position.x = THREE.MathUtils.damp(cam.position.x, desiredCamX, 11, delta);
        cam.position.y = THREE.MathUtils.damp(cam.position.y, desiredCamY, 11, delta);
        cam.position.z = THREE.MathUtils.damp(cam.position.z, desiredCamZ, 11, delta);
        _tmpVec.set(kState.x + fwdX * 2.2, 1.05, kState.z + fwdZ * 2.2);
        cam.lookAt(_tmpVec);
        return;
      }

      if (Math.abs(cam.fov - 48) > 0.2) {
        cam.fov = THREE.MathUtils.damp(cam.fov, 48, 8, delta);
        cam.updateProjectionMatrix();
      }

      if (actor.mirrorTarget?.mirrorSurfacePos && actor.mirrorTarget?.mirrorNormal) {
        const surf = actor.mirrorTarget.mirrorSurfacePos;
        const norm = actor.mirrorTarget.mirrorNormal;
        const sideX = -norm.z;
        const sideZ = norm.x;
        const desiredCamX = actor.x + norm.x * 2.55 + sideX * 0.85;
        const desiredCamY = actor.y + 2.35;
        const desiredCamZ = actor.z + norm.z * 2.55 + sideZ * 0.85;
        cam.position.x = THREE.MathUtils.damp(cam.position.x, desiredCamX, 9, delta);
        cam.position.y = THREE.MathUtils.damp(cam.position.y, desiredCamY, 9, delta);
        cam.position.z = THREE.MathUtils.damp(cam.position.z, desiredCamZ, 9, delta);
        _tmpVec.set(surf.x, surf.y - 0.65, surf.z);
        cam.lookAt(_tmpVec);
        return;
      }

      // Rooftop Spectator Camera during Rompeventanas (overlooking the street + rooftop dogs)
      if (isP1 && duelRef.current.active && duelRef.current.spectating) {
        cs.effectiveDist = THREE.MathUtils.damp(
          cs.effectiveDist,
          THREE.MathUtils.clamp(cs.distance, 6.5, 22.0),
          9,
          delta
        );
        const lookX = actor.x + (WINDOW_DUEL_ARENA.cx - actor.x) * 0.28;
        const lookY = actor.y + 1.35;
        const lookZ = actor.z;
        const desiredCamX =
          lookX + Math.sin(cs.yaw) * Math.cos(cs.pitch) * cs.effectiveDist;
        const desiredCamY = Math.max(
          actor.y + 1.4,
          lookY + Math.sin(cs.pitch) * cs.effectiveDist + 1.8
        );
        const desiredCamZ =
          lookZ + Math.cos(cs.yaw) * Math.cos(cs.pitch) * cs.effectiveDist;
        cam.position.x = THREE.MathUtils.damp(cam.position.x, desiredCamX, 9, delta);
        cam.position.y = THREE.MathUtils.damp(cam.position.y, desiredCamY, 9, delta);
        cam.position.z = THREE.MathUtils.damp(cam.position.z, desiredCamZ, 9, delta);
        _tmpVec.set(WINDOW_DUEL_ARENA.cx, actor.y - 1.4, actor.z);
        cam.lookAt(_tmpVec);
        return;
      }

      // First-Person Aim ("Mira") camera in Lanzamiento de Manzanotas!
      if (isP1 && manzanotasRef.current.active && manzanotasRef.current.p1AimFps) {
        const fwdX = -Math.sin(cs.yaw);
        const fwdZ = -Math.cos(cs.yaw);
        actor.yaw = Math.atan2(fwdX, fwdZ);
        cam.position.set(actor.x + fwdX * 0.25, actor.y + 1.55, actor.z + fwdZ * 0.25);
        _tmpVec.set(actor.x + fwdX * 18, actor.y + 1.45 - cs.pitch * 8.0, actor.z + fwdZ * 18);
        cam.lookAt(_tmpVec);
        return;
      }

      // Equilibrion 2D lateral side-view camera when 8-bit retro power-up is active
      if (isP1 && equilibrionRef.current.active && equilibrionRef.current.retro2dTimer > 0) {
        const desiredCamX = actor.x - 22.0;
        const desiredCamY = actor.y + 3.2;
        const desiredCamZ = actor.z;
        cam.position.x = THREE.MathUtils.damp(cam.position.x, desiredCamX, 9, delta);
        cam.position.y = THREE.MathUtils.damp(cam.position.y, desiredCamY, 9, delta);
        cam.position.z = THREE.MathUtils.damp(cam.position.z, desiredCamZ, 9, delta);
        if (Math.abs(cam.fov - 38) > 0.2) {
          cam.fov = THREE.MathUtils.damp(cam.fov, 38, 7, delta);
          cam.updateProjectionMatrix();
        }
        _tmpVec.set(actor.x, actor.y + 1.5, actor.z);
        cam.lookAt(_tmpVec);
        return;
      }

      // Salta la Cuerda: default side-view framing 15% closer, FULLY FREE to orbit/rotate!
      if (jumpRopeRef.current.active) {
        const jrCam = jumpRopeRef.current;
        const isIntro = jrCam.phase === 'countdown';
        const targetFov = isIntro ? 50 : 52;
        if (Math.abs(cam.fov - targetFov) > 0.15) {
          cam.fov = THREE.MathUtils.damp(cam.fov, targetFov, 6, delta);
          cam.updateProjectionMatrix();
        }
        cs.effectiveDist = THREE.MathUtils.damp(
          cs.effectiveDist,
          THREE.MathUtils.clamp(cs.distance, 6.0, 28.0),
          9,
          delta
        );
        const lookX = JUMP_ROPE_ARENA.cx - 0.4;
        const lookY = isIntro ? 3.0 : 2.55;
        const lookZ = JUMP_ROPE_ARENA.cz - (isIntro ? 3.4 : 2.1);
        const desiredCamX =
          lookX + Math.sin(cs.yaw) * Math.cos(cs.pitch) * cs.effectiveDist;
        const desiredCamY = Math.max(
          1.2,
          lookY + Math.sin(cs.pitch) * cs.effectiveDist
        );
        const desiredCamZ =
          lookZ + Math.cos(cs.yaw) * Math.cos(cs.pitch) * cs.effectiveDist;
        if (cam.position.lengthSq() < 0.01) {
          cam.position.set(desiredCamX, desiredCamY, desiredCamZ);
        } else {
          cam.position.x = THREE.MathUtils.damp(cam.position.x, desiredCamX, 9, delta);
          cam.position.y = THREE.MathUtils.damp(cam.position.y, desiredCamY, 9, delta);
          cam.position.z = THREE.MathUtils.damp(cam.position.z, desiredCamZ, 9, delta);
        }
        _tmpVec.set(lookX, lookY, lookZ);
        cam.lookAt(_tmpVec);
        return;
      }

      const isMiniDwarf = miniScreamRef.current.active;
      const isScreamGiantPlayer =
        isMiniDwarf && miniScreamRef.current.playerIsScream && !miniScreamRef.current.mimicActive;
      const isTiny = isP1 && powerUpsRef.current.tinyMode > 0;
      const targetDist = isScreamGiantPlayer
        ? 18.5
        : isMiniDwarf
          ? Math.min(cs.distance, 5.4)
          : isTiny
            ? Math.min(cs.distance, 1.35)
            : cs.distance;
      cs.effectiveDist = THREE.MathUtils.damp(
        cs.effectiveDist,
        targetDist,
        9,
        delta
      );
      const targetNear = isScreamGiantPlayer ? 0.25 : isMiniDwarf ? 0.08 : isTiny ? 0.04 : 0.15;
      if (Math.abs(cam.near - targetNear) > 0.005) {
        cam.near = targetNear;
        cam.updateProjectionMatrix();
      }

      const lookX = actor.x;
      const lookY = actor.y + (isScreamGiantPlayer ? 3.1 : isMiniDwarf ? 0.55 : isTiny ? 0.16 : 1.32);
      const lookZ = actor.z;
      const desiredCamX =
        lookX + Math.sin(cs.yaw) * Math.cos(cs.pitch) * cs.effectiveDist;
      const desiredCamY = lookY + Math.sin(cs.pitch) * cs.effectiveDist;
      const desiredCamZ =
        lookZ + Math.cos(cs.yaw) * Math.cos(cs.pitch) * cs.effectiveDist;

      if (cam.position.lengthSq() < 0.01) {
        cam.position.set(desiredCamX, desiredCamY, desiredCamZ);
      } else {
        cam.position.x = THREE.MathUtils.damp(cam.position.x, desiredCamX, 10, delta);
        cam.position.y = THREE.MathUtils.damp(cam.position.y, desiredCamY, 10, delta);
        cam.position.z = THREE.MathUtils.damp(cam.position.z, desiredCamZ, 10, delta);
      }
      _tmpVec.set(lookX, lookY, lookZ);
      cam.lookAt(_tmpVec);
    };

    const applyFadeOccludersFor = (
      cam: THREE.PerspectiveCamera,
      lookX: number,
      lookY: number,
      lookZ: number
    ) => {
      activeFaded.forEach((occ) => {
        for (let j = 0; j < occ.entries.length; j++) {
          occ.entries[j].target.material = occ.entries[j].solidMat;
        }
      });
      activeFaded.clear();

      const segOx = cam.position.x;
      const segOy = cam.position.y;
      const segOz = cam.position.z;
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
    };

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

    let prevRaceOnlyMode = false;
    let prevParkourOnlyMode = false;
    let prevEquilibrionOnlyMode = false;
    let prevScreamOnlyMode = false;
    let prevLavaOnlyMode = false;
    let prevManzanotasOnlyMode = false;
    let prevWindowDuelOnlyMode = false;
    let prevRetro8Bit = false;
    const kartAirMap = new WeakMap<object, { y: number; vy: number; rampCd: number }>();
    const getKartAir = (ks: object) => {
      let st = kartAirMap.get(ks);
      if (!st) {
        st = { y: 0, vy: 0, rampCd: 0 };
        kartAirMap.set(ks, st);
      }
      return st;
    };
    const sheepedRemoteIds = new Set<string>();
    const sheepRemoteMeshes = new Map<string, THREE.Group>();
    const buildRemoteCuteSheep = (): THREE.Group => {
      const g = new THREE.Group();
      const woolMat = new THREE.MeshStandardMaterial({
        color: 0xfffaf0,
        roughness: 0.92,
        emissive: 0xfff2e6,
        emissiveIntensity: 0.14,
      });
      const faceMat = new THREE.MeshStandardMaterial({ color: 0x4b3d3a, roughness: 0.72 });
      const pinkMat = new THREE.MeshStandardMaterial({ color: 0xffb3c9, roughness: 0.55 });
      const ewMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const epMat = new THREE.MeshBasicMaterial({ color: 0x1e1522 });
      const puffGeo = new THREE.SphereGeometry(0.42, 10, 8);
      const core = new THREE.Mesh(puffGeo, woolMat);
      core.scale.set(1.25, 1.05, 1.55);
      core.position.set(0, 0.72, 0);
      g.add(core);
      for (const [px, py, pz, s] of [
        [-0.36, 0.76, -0.22, 0.8],
        [0.36, 0.76, -0.22, 0.8],
        [-0.38, 0.72, 0.22, 0.76],
        [0.38, 0.72, 0.22, 0.76],
        [0, 1.05, -0.1, 0.82],
        [0, 0.98, 0.34, 0.74],
        [0, 0.72, -0.62, 0.52],
      ]) {
        const m = new THREE.Mesh(puffGeo, woolMat);
        m.position.set(px, py, pz);
        m.scale.setScalar(s);
        g.add(m);
      }
      const legGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.42, 8);
      for (const [lx, lz] of [[-0.24, -0.34], [0.24, -0.34], [-0.24, 0.34], [0.24, 0.34]]) {
        const leg = new THREE.Mesh(legGeo, faceMat);
        leg.position.set(lx, 0.21, lz);
        g.add(leg);
      }
      const head = new THREE.Group();
      head.position.set(0, 0.96, 0.68);
      head.name = 'SheepHead';
      const hs = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), faceMat);
      hs.scale.set(0.95, 0.92, 1.15);
      const tuft = new THREE.Mesh(puffGeo, woolMat);
      tuft.scale.set(0.56, 0.38, 0.52);
      tuft.position.set(0, 0.26, -0.02);
      const earGeo = new THREE.SphereGeometry(0.14, 8, 6);
      const earL = new THREE.Mesh(earGeo, faceMat);
      earL.scale.set(1.35, 0.52, 0.72);
      earL.position.set(-0.34, 0.04, -0.04);
      earL.rotation.z = 0.42;
      const earR = new THREE.Mesh(earGeo, faceMat);
      earR.scale.set(1.35, 0.52, 0.72);
      earR.position.set(0.34, 0.04, -0.04);
      earR.rotation.z = -0.42;
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), pinkMat);
      nose.position.set(0, -0.08, 0.34);
      const eyeGeo = new THREE.SphereGeometry(0.088, 10, 8);
      const pupilGeo = new THREE.SphereGeometry(0.056, 8, 6);
      const glintGeo = new THREE.SphereGeometry(0.022, 6, 6);
      for (const side of [-1, 1]) {
        const ew = new THREE.Mesh(eyeGeo, ewMat);
        ew.position.set(side * 0.14, 0.06, 0.25);
        const ep = new THREE.Mesh(pupilGeo, epMat);
        ep.position.set(side * 0.14, 0.06, 0.31);
        const eg = new THREE.Mesh(glintGeo, ewMat);
        eg.position.set(side * 0.115, 0.09, 0.355);
        head.add(ew, ep, eg);
      }
      head.add(hs, tuft, earL, earR, nose);
      g.add(head);
      return g;
    };
    const tick = () => {
      if (disposed) return;
      if (isPageHidden) {
        if (!isSoftwareGl) frameId = requestAnimationFrame(tick);
        else frameId = window.setTimeout(tick, 180);
        return;
      }
      if (isMobile && !isSoftwareGl) {
        mobileSkipFrame = !mobileSkipFrame;
        if (mobileSkipFrame) {
          frameId = requestAnimationFrame(tick);
          return;
        }
      }
      const delta = Math.min(clock.getDelta(), 0.068);
      const t = clock.getElapsedTime();

      // Stand up cleanly when classroom minigame passes
      if (standUpP1QueuedRef.current) {
        standUpP1QueuedRef.current = false;
        if (player.sittingOn || player.lyingOn || player.mirrorTarget) {
          exitSeatCleanly(player, nubelle, true);
        }
      }

      if (sleepToggleQueuedRef.current) {
        sleepToggleQueuedRef.current = false;
        if (player.lyingOn) {
          player.isSleeping = !player.isSleeping;
          setIsSleeping(player.isSleeping);
          if (player.isSleeping) {
            retroAudio.playSleepLullaby(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast('💤 ¡Dulces sueños!');
          } else {
            retroAudio.playClick(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast('☀️ Despertaste en la cama');
          }
        }
      }
      if (mirrorPoseQueuedRef.current) {
        mirrorPoseQueuedRef.current = false;
        if (player.mirrorTarget) {
          player.mirrorPoseTimer = 1.6;
          retroAudio.playMirrorSparkle(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
          showToast('✨ ¡Pose fabulosa frente al espejo!');
        }
      }
      if (isLocalSplit && p2Rig) {
        if (sleepToggle2QueuedRef.current) {
          sleepToggle2QueuedRef.current = false;
          if (player2.lyingOn) {
            player2.isSleeping = !player2.isSleeping;
            setIsSleepingP2(player2.isSleeping);
            if (player2.isSleeping) {
              retroAudio.playSleepLullaby(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
            }
          }
        }
        if (mirrorPose2QueuedRef.current) {
          mirrorPose2QueuedRef.current = false;
          if (player2.mirrorTarget) {
            player2.mirrorPoseTimer = 1.6;
            retroAudio.playMirrorSparkle(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
        }
      }

      // Start Local / 4P Rompeventanas (Calle Mexicana + Arma + Conteo 3-2-1-AHORA)
      if (localDuelStartQueueRef.current) {
        const info = localDuelStartQueueRef.current;
        localDuelStartQueueRef.current = null;
        brokenCollidersSet.clear();
        openDoorsSet.clear();
        world.repairAllBreakables();
        world.windowDuel.repairAll();
        setBrokenCount(0);
        setDuelWinner(null);
        const sp0 = world.windowDuel.getSpawnPos(0);
        player.sittingOn = null;
        player.preSitPos = null;
        player.slideAnim = null;
        nubelle.bodyGroup.rotation.set(0, 0, 0);
        player.x = sp0.x;
        player.y = sp0.y;
        player.z = sp0.z;
        player.vy = 0;
        player.yaw = sp0.yaw;
        player.grounded = true;
        if (isLocalSplit && p2Rig) {
          const sp1 = world.windowDuel.getSpawnPos(1);
          player2.sittingOn = null;
          player2.preSitPos = null;
          player2.slideAnim = null;
          p2Rig.bodyGroup.rotation.set(0, 0, 0);
          player2.x = sp1.x;
          player2.y = sp1.y;
          player2.z = sp1.z;
          player2.vy = 0;
          player2.yaw = sp1.yaw;
          player2.grounded = true;
        }
        const useBot0 = (!isOnline && !isLocalSplit) || parkBotCountRef.current >= 1;
        const useBot1 = (!isOnline && !isLocalSplit) || parkBotCountRef.current >= 2;
        const b0Sp = world.windowDuel.getSpawnPos(isLocalSplit ? 2 : 1);
        const b1Sp = world.windowDuel.getSpawnPos(isLocalSplit ? 3 : 2);
        duelRef.current = {
          active: true,
          phase: 'weapon_select',
          countdown: 3,
          countdownAccum: 0,
          ahoraTimer: 0,
          timeLeft: WINDOW_DUEL_ARENA.durationSec,
          p1Score: 0,
          p2Score: 0,
          bot0Score: 0,
          bot1Score: 0,
          opponentId: 'local-p2',
          opponentName: info.opponentName,
          isLocal: true,
          isSolo: !isLocalSplit && !isOnline,
          p1Weapon: 'mazo',
          p2Weapon: 'manzana',
          bot0Weapon: 'escoba',
          bot1Weapon: 'corazon',
          remoteWeapons: {},
          p1Arrested: false,
          p2Arrested: false,
          bot0Arrested: false,
          bot1Arrested: false,
          remoteArrested: {},
          remoteScores: {},
          p1SlowTimer: 0,
          p2SlowTimer: 0,
          bot0SlowTimer: 0,
          bot1SlowTimer: 0,
          p1StinkyAmmo: 0,
          p2StinkyAmmo: 0,
          bot0StinkyAmmo: 0,
          bot1StinkyAmmo: 0,
          policePhase: 'clear',
          policeTimer: 0,
          policeCooldown: 12,
          neighborAlert: 0,
          spectating: false,
          spectatorRoofSlot: 0,
          bot0Active: useBot0,
          bot1Active: useBot1,
          bot0X: b0Sp.x,
          bot0Y: b0Sp.y,
          bot0Z: b0Sp.z,
          bot0Yaw: b0Sp.yaw,
          bot0PunchTimer: 0,
          bot0DecisionTimer: 0.4,
          bot1X: b1Sp.x,
          bot1Y: b1Sp.y,
          bot1Z: b1Sp.z,
          bot1Yaw: b1Sp.yaw,
          bot1PunchTimer: 0,
          bot1DecisionTimer: 0.7,
          hudSyncAccum: 0,
        };
        setDuelHud({
          active: true,
          phase: 'weapon_select',
          countdown: 3,
          ahoraBanner: false,
          timeLeft: WINDOW_DUEL_ARENA.durationSec,
          p1Score: 0,
          p2Score: 0,
          opponentName: info.opponentName,
          weapon: 'mazo',
          policePhase: 'clear',
          policeSecLeft: 0,
          neighborAlert: 0,
          p1Slowed: false,
          p1StinkyAmmo: 0,
          p1Arrested: false,
          spectating: false,
          nearRoofDog: false,
          scores: [],
        });
        retroAudio.playDuelStart(
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 28);
        showToast('🔨 ¡Elige tu arma destructiva para Rompeventanas!');
      }

      if (duelWeaponPickQueueRef.current && duelRef.current.active) {
        const picked = duelWeaponPickQueueRef.current;
        duelWeaponPickQueueRef.current = null;
        const dr = duelRef.current;
        dr.p1Weapon = picked;
        dr.phase = 'countdown';
        dr.countdown = 3;
        dr.countdownAccum = 1.0;
        dr.ahoraTimer = 0;
        if (isOnline) {
          onlineClient?.sendDuelAction({ kind: 'weapon', weapon: picked });
        }
        retroAudio.playDollCountdown(
          3,
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        setDuelHud((prev) => ({
          ...prev,
          phase: 'countdown',
          countdown: 3,
          weapon: picked,
          ahoraBanner: false,
        }));
      }

      if (duelStopQueueRef.current) {
        duelStopQueueRef.current = false;
        if (duelRef.current.active) {
          duelRef.current.active = false;
          duelRef.current.phase = 'ended';
          setDuelHud((prev) => ({ ...prev, active: false, phase: 'ended' }));
          showToast('Saliste de Rompeventanas');
        }
      }

      // Eat Giant Apple burst particles
      while (appleEatBurstQueueRef.current.length > 0) {
        const req = appleEatBurstQueueRef.current.shift()!;
        const eater = req.isP1 || !isLocalSplit ? player : player2;
        spawnShards(eater.x, eater.y + 1.2, eater.z, 'appleRed', 8);
        spawnShards(eater.x, eater.y + 1.3, eater.z, 'appleCream', 6);
      }

      // Start Local Split-Screen Lanzamiento de Manzanotas cleanly
      if (manzanotasStartQueueRef.current) {
        const info = manzanotasStartQueueRef.current;
        manzanotasStartQueueRef.current = null;
        if (manzanotasRef.current.clouds) {
          for (const cl of manzanotasRef.current.clouds) scene.remove(cl.mesh);
        }
        const sp0 = world.manzanotas.getSpawnPos(0);
        const sp1 = world.manzanotas.getSpawnPos(1);
        player.sittingOn = null;
        player.preSitPos = null;
        player.slideAnim = null;
        nubelle.bodyGroup.rotation.set(0, 0, 0);
        player.x = sp0.x;
        player.y = sp0.y;
        player.z = sp0.z;
        player.vy = 0;
        player.yaw = sp0.yaw;
        if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
          player2.sittingOn = null;
          player2.preSitPos = null;
          player2.slideAnim = null;
          p2Rig.bodyGroup.rotation.set(0, 0, 0);
          player2.x = sp1.x;
          player2.y = sp1.y;
          player2.z = sp1.z;
          player2.vy = 0;
          player2.yaw = sp1.yaw;
        }
        manzanotasRef.current = {
          active: true,
          p1Score: 0,
          p2Score: 0,
          targetScore: 10,
          opponentId: 'local-p2',
          opponentName: info.opponentName,
          isLocal: true,
          p1ThrowCd: 0,
          p1SlashCd: 0,
          p1DodgeCd: 0,
          p2ThrowCd: 0,
          p2SlashCd: 0,
          p2DodgeCd: 0,
          p1DodgeDir: 1,
          p2DodgeDir: 1,
          autoInvitedOnline: false,
          p1ShieldActive: false,
          p2ShieldActive: false,
          p1SprintTimer: 0,
          p1AimFps: false,
          p1Hp: 100,
          p2Hp: 100,
          clouds: [],
        };
        setManzanotasWinner(null);
        setTalkModalTarget(null);
        setManzanotasHud({
          active: true,
          p1Score: 0,
          p2Score: 0,
          targetScore: 10,
          opponentName: info.opponentName,
          throwCd: 0,
          slashCd: 0,
          dodgeCd: 0,
          p2ThrowCd: 0,
          p2SlashCd: 0,
          p2DodgeCd: 0,
          shieldActive: false,
          sprintLeft: 0,
          aimFps: false,
          p1Hp: 100,
          p2Hp: 100,
        });
        retroAudio.playDuelStart(
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 30);
        showToast(
          `🍎 ¡Manzanotas en el Salón Gigante vs ${info.opponentName}!`
        );
      }

      // Tick Lanzamiento de Manzanotas Cooldowns, Shield, Sprint, Aim FPS & Tomato Clouds
      if (manzanotasRef.current.active) {
        const mr = manzanotasRef.current;
        mr.p1ThrowCd = Math.max(0, mr.p1ThrowCd - delta);
        mr.p1SlashCd = Math.max(0, mr.p1SlashCd - delta);
        mr.p1DodgeCd = Math.max(0, mr.p1DodgeCd - delta);
        mr.p2ThrowCd = Math.max(0, mr.p2ThrowCd - delta);
        mr.p2SlashCd = Math.max(0, mr.p2SlashCd - delta);
        mr.p2DodgeCd = Math.max(0, mr.p2DodgeCd - delta);
        if ((mr.p1SprintTimer || 0) > 0) {
          mr.p1SprintTimer = Math.max(0, (mr.p1SprintTimer || 0) - delta);
        }
        if (manzanotasShieldToggleRef.current) {
          manzanotasShieldToggleRef.current = false;
          mr.p1ShieldActive = !mr.p1ShieldActive;
          retroAudio.playClick(settingsRef.current.sfxEnabled, settingsRef.current.volume);
          showToast(mr.p1ShieldActive ? '🛡️ Escudo Espartano ACTIVADO' : '🛡️ Escudo guardado');
        }
        if (manzanotasSprintQueueRef.current) {
          manzanotasSprintQueueRef.current = false;
          mr.p1SprintTimer = 10.0;
          retroAudio.playPowerup(settingsRef.current.sfxEnabled, settingsRef.current.volume);
          showToast('🏃 ¡Sprint activado por 10 segundos!');
        }
        if (manzanotasAimToggleRef.current) {
          manzanotasAimToggleRef.current = false;
          mr.p1AimFps = !mr.p1AimFps;
          retroAudio.playClick(settingsRef.current.sfxEnabled, settingsRef.current.volume);
          showToast(mr.p1AimFps ? '🎯 Mira en primera persona ACTIVADA' : '🎥 Vista normal');
        }
        p1SpartanShield.visible = Boolean(mr.p1ShieldActive);
        if (player.y < -2 || !world.manzanotas.isInBounds(player.x, player.z)) {
          const safeX = THREE.MathUtils.clamp(player.x, MANZANOTAS_ARENA.cx - MANZANOTAS_ARENA.width * 0.44, MANZANOTAS_ARENA.cx + MANZANOTAS_ARENA.width * 0.44);
          const safeZ = THREE.MathUtils.clamp(player.z, MANZANOTAS_ARENA.cz - MANZANOTAS_ARENA.depth * 0.44, MANZANOTAS_ARENA.cz + MANZANOTAS_ARENA.depth * 0.44);
          player.x = safeX;
          player.z = safeZ;
          if (player.y < -2) { player.y = 0; player.vy = 0; }
        }
        if (mr.clouds && mr.clouds.length > 0) {
          for (let ci = mr.clouds.length - 1; ci >= 0; ci--) {
            const cl = mr.clouds[ci];
            cl.life -= delta;
            if (cl.life <= 0) {
              scene.remove(cl.mesh);
              mr.clouds.splice(ci, 1);
              continue;
            }
            const sc = 0.92 + Math.sin(t * 5.0 + ci) * 0.08 + Math.min(0.4, (4.5 - cl.life) * 0.14);
            cl.mesh.scale.setScalar(sc * Math.min(1, cl.life / 0.8));
            cl.mesh.rotation.y += delta * 0.6;
            if (!cl.ownerIsP1 && !mr.p1ShieldActive) {
              if (Math.hypot(player.x - cl.x, player.z - cl.z) < 2.65 && Math.abs(player.y - cl.y) < 2.8) {
                mr.p1Hp = Math.max(0, (mr.p1Hp ?? 100) - 16 * delta);
                if (mr.p1Hp <= 0) {
                  mr.p1Hp = 100;
                  mr.p2Score += 1;
                  const sp = world.manzanotas.getSpawnPos(0);
                  player.x = sp.x; player.y = sp.y; player.z = sp.z;
                  showToast(`☁️ ¡La nube de tomate te bajó la salud! (${mr.p1Score}-${mr.p2Score})`);
                }
              }
            }
            if (cl.ownerIsP1 && (isLocalSplit || soloAiActiveRef.current) && !mr.p2ShieldActive) {
              if (Math.hypot(player2.x - cl.x, player2.z - cl.z) < 2.65 && Math.abs(player2.y - cl.y) < 2.8) {
                mr.p2Hp = Math.max(0, (mr.p2Hp ?? 100) - 16 * delta);
                if (mr.p2Hp <= 0) {
                  mr.p2Hp = 100;
                  mr.p1Score += 1;
                  const sp = world.manzanotas.getSpawnPos(1);
                  player2.x = sp.x; player2.y = sp.y; player2.z = sp.z;
                  showToast(`☁️ ¡Tu nube de tomate derrotó al rival! (${mr.p1Score}-${mr.p2Score})`);
                  if (mr.p1Score >= mr.targetScore) {
                    mr.active = false;
                    setManzanotasHud((prev) => ({ ...prev, active: false, p1Score: mr.p1Score, p2Score: mr.p2Score }));
                    setManzanotasWinner({
                      winnerName: sessionConfig.p1Name,
                      iWon: true,
                      p1Score: mr.p1Score,
                      p2Score: mr.p2Score,
                      opponentId: mr.opponentId,
                      opponentName: mr.opponentName,
                      isLocal: mr.isLocal,
                    });
                    setEconomy((prev) => ({ ...prev, coins: prev.coins + 100, rewardCookies: (prev.rewardCookies || 0) + 1 }));
                    retroAudio.playSuccess(settingsRef.current.sfxEnabled, settingsRef.current.volume);
                    showToast('🏆 ¡Ganaste Lanzamiento de Manzanotas! +100 monedas');
                  }
                }
              }
            }
          }
        }
      } else {
        if (p1SpartanShield.visible) p1SpartanShield.visible = false;
        if (manzanotasRef.current.clouds && manzanotasRef.current.clouds.length > 0) {
          for (const cl of manzanotasRef.current.clouds) scene.remove(cl.mesh);
          manzanotasRef.current.clouds.length = 0;
        }
      }
      while (manzanotasThrowQueueRef.current.length > 0) {
        const req = manzanotasThrowQueueRef.current.shift()!;
        const thrower = req.isP1 || !(isLocalSplit || soloAiActiveRef.current) ? player : player2;
        performManzanotaThrowFor(thrower, req.isP1);
      }
      while (slashQueueRef.current.length > 0) {
        const req = slashQueueRef.current.shift()!;
        const actor = req.isP1 || !isLocalSplit ? player : player2;
        const rig = req.isP1 || !isLocalSplit ? nubelle : p2Rig ?? nubelle;
        performSlashFor(actor, rig, req.isP1);
      }
      while (dodgeQueueRef.current.length > 0) {
        const req = dodgeQueueRef.current.shift()!;
        const actor = req.isP1 || !isLocalSplit ? player : player2;
        const rig = req.isP1 || !isLocalSplit ? nubelle : p2Rig ?? nubelle;
        const cs = req.isP1 || !isLocalSplit ? camState : cam2State;
        let mx = 0;
        if (req.isP1) {
          if (keysRef.current['KeyA'] || (!isLocalSplit && keysRef.current['ArrowLeft'])) mx -= 1;
          if (keysRef.current['KeyD'] || (!isLocalSplit && keysRef.current['ArrowRight'])) mx += 1;
          mx += joyVecRef.current.x;
        } else {
          if (keysRef.current['ArrowLeft']) mx -= 1;
          if (keysRef.current['ArrowRight']) mx += 1;
          mx += joy2VecRef.current.x;
        }
        performSideDodgeFor(actor, rig, cs, mx, req.isP1);
      }

      // Throw Giant Apple Projectile
      while (appleThrowQueueRef.current.length > 0) {
        const req = appleThrowQueueRef.current.shift()!;
        const thrower = req.isP1 || !isLocalSplit ? player : player2;
        const fwdX = Math.sin(thrower.yaw);
        const fwdZ = Math.cos(thrower.yaw);
        const sx = thrower.x + fwdX * 0.95;
        const sy = thrower.y + 1.25;
        const sz = thrower.z + fwdZ * 0.95;
        const vx = fwdX * 18.0;
        const vy = 6.2;
        const vz = fwdZ * 18.0;
        spawnGiantAppleProjectile(sx, sy, sz, vx, vy, vz, req.isP1, false, false, false);
        retroAudio.playPunch(
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        if (isOnline && req.isP1) {
          onlineClient?.sendAppleThrow(sx, sy, sz, vx, vy, vz, false, false);
        }
      }

      // Tick Active Rompeventanas (Calle Mexicana 4J + Perros + Policía + Tomates Apestosos)
      if (duelRef.current.active) {
        const dr = duelRef.current;
        const { sfxEnabled: sfx, volume: vol } = settingsRef.current;

        const finalizeWindowDuel = (reason: string) => {
          dr.active = false;
          dr.phase = 'ended';
          setDuelHud((prev) => ({
            ...prev,
            active: false,
            phase: 'ended',
            ahoraBanner: false,
          }));

          const standings: Array<{
            id: string;
            name: string;
            score: number;
            arrested: boolean;
            weapon: WindowDuelWeaponId;
            isSelf?: boolean;
          }> = [
            {
              id: 'self',
              name: sessionConfig.p1Name,
              score: dr.p1Score,
              arrested: dr.p1Arrested,
              weapon: dr.p1Weapon,
              isSelf: true,
            },
          ];
          if (dr.isLocal && isLocalSplit) {
            standings.push({
              id: 'local-p2',
              name: sessionConfig.p2Name,
              score: dr.p2Score,
              arrested: dr.p2Arrested,
              weapon: dr.p2Weapon,
            });
          }
          if (dr.bot0Active) {
            standings.push({
              id: 'bot-robotina',
              name: '🤖 Robotina',
              score: dr.bot0Score,
              arrested: dr.bot0Arrested,
              weapon: dr.bot0Weapon,
            });
          }
          if (dr.bot1Active) {
            standings.push({
              id: 'bot-alfa5',
              name: '🤖 Alfa-5',
              score: dr.bot1Score,
              arrested: dr.bot1Arrested,
              weapon: dr.bot1Weapon,
            });
          }
          if (isOnline) {
            remotePlayers.forEach((rp, uid) => {
              standings.push({
                id: uid,
                name: rp.state.name,
                score: dr.remoteScores[uid] || 0,
                arrested: Boolean(dr.remoteArrested[uid]),
                weapon: dr.remoteWeapons[uid] || 'manzana',
              });
            });
          }
          standings.sort((a, b) => {
            if (a.arrested !== b.arrested) return a.arrested ? 1 : -1;
            return b.score - a.score;
          });

          const top = standings[0];
          const iWon = Boolean(top?.isSelf) && !dr.p1Arrested;
          setDuelWinner({
            winnerName: top ? top.name : sessionConfig.p1Name,
            iWon,
            reason,
            opponentName: dr.opponentName,
            opponentId: dr.opponentId,
            isLocal: dr.isLocal,
            standings,
          });

          if (iWon) {
            setGiantApples((prev) => ({ ...prev, p1: prev.p1 + 1 }));
            setEconomy((prev) => ({ ...prev, coins: prev.coins + 85 }));
            retroAudio.playSuccess(sfx, vol);
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 36);
            showToast(
              `🏆 ¡Ganaste Rompeventanas (${dr.p1Score} pts)! +85 monedas y 🍎 Manzana Gigante`
            );
          } else {
            retroAudio.playFail(sfx, vol);
            showToast(
              dr.p1Arrested
                ? `🚔 Perdiste por arresto · Ganó ${top?.name ?? dr.opponentName}`
                : `🏆 Ganó ${top?.name ?? dr.opponentName} (${top?.score ?? 0} pts)`
            );
          }
        };

        dr.p1SlowTimer = Math.max(0, dr.p1SlowTimer - delta);
        dr.p2SlowTimer = Math.max(0, dr.p2SlowTimer - delta);
        dr.bot0SlowTimer = Math.max(0, dr.bot0SlowTimer - delta);
        dr.bot1SlowTimer = Math.max(0, dr.bot1SlowTimer - delta);
        if (dr.ahoraTimer > 0) dr.ahoraTimer = Math.max(0, dr.ahoraTimer - delta);

        syncDuelWeaponVisible(p1DuelWeapons, dr.p1Arrested ? null : dr.p1Weapon);
        syncDuelWeaponVisible(
          p2DuelWeapons,
          isLocalSplit && !dr.p2Arrested ? dr.p2Weapon : null
        );

        if (dr.phase === 'countdown') {
          dr.countdownAccum -= delta;
          if (dr.countdownAccum <= 0) {
            dr.countdown -= 1;
            if (dr.countdown >= 1) {
              dr.countdownAccum = 1.0;
              retroAudio.playDollCountdown(dr.countdown as 3 | 2 | 1, sfx, vol);
            } else {
              dr.phase = 'playing';
              dr.countdown = 0;
              dr.ahoraTimer = 1.4;
              retroAudio.playDollCountdown(0, sfx, vol);
              showToast('🔔 ¡AHORA! ¡Rompe todas las ventanas posibles!');
            }
          }
        } else if (dr.phase === 'playing') {
          dr.timeLeft = Math.max(0, dr.timeLeft - delta);

          if (!dr.p1Arrested && world.windowDuel.collectNearestTomato(player.x, player.y, player.z)) {
            dr.p1StinkyAmmo += 1;
            retroAudio.playPowerup(sfx, vol);
            showToast('🤢 ¡Tomate Apestoso recogido! Auto-aim 80% · Ralentiza 2s al rival');
          }
          if (isLocalSplit && !dr.p2Arrested && world.windowDuel.collectNearestTomato(player2.x, player2.y, player2.z)) {
            dr.p2StinkyAmmo += 1;
            retroAudio.playPowerup(sfx, vol * 0.75);
          }

          while (duelStinkyQueueRef.current.length > 0) {
            const sq = duelStinkyQueueRef.current.shift()!;
            if (sq.isP1) {
              if (!dr.p1Arrested && dr.p1StinkyAmmo > 0) {
                dr.p1StinkyAmmo -= 1;
                player.punchTimer = 0.25;
                spawnStinkyProjectile('self', sessionConfig.p1Name, player.x, player.y, player.z, player.yaw);
                retroAudio.playPunch(sfx, vol);
                if (isOnline) onlineClient?.sendDuelAction({ kind: 'stinky_throw' });
              }
            } else if (isLocalSplit && !dr.p2Arrested && dr.p2StinkyAmmo > 0) {
              dr.p2StinkyAmmo -= 1;
              player2.punchTimer = 0.25;
              spawnStinkyProjectile('local-p2', sessionConfig.p2Name, player2.x, player2.y, player2.z, player2.yaw);
            }
          }

          if (duelPetDogQueueRef.current) {
            duelPetDogQueueRef.current = false;
            const petted = world.windowDuel.petNearestDog(player.x, player.y, player.z, dr.spectating ? 18 : 6.0);
            if (petted || dr.spectating) {
              if (!petted) world.windowDuel.agitateRandomDogs(2, 5.0, player.z);
              retroAudio.playDogBark(true, sfx, vol);
              dr.neighborAlert = Math.min(100, dr.neighborAlert + 38);
              dr.policeCooldown = Math.max(0.6, dr.policeCooldown - 5.5);
              if (isOnline) onlineClient?.sendDuelAction({ kind: 'pet_dog' });
              showToast('🐶 ¡Acariciaste al perrito! ¡Aviva el alboroto y la policía viene más rápido!');
            }
          }

          if (dr.policePhase === 'clear') {
            dr.policeCooldown -= delta;
            if (dr.neighborAlert >= 100 || dr.policeCooldown <= 0) {
              dr.policePhase = 'warning';
              dr.policeTimer = 3.5;
              dr.neighborAlert = 0;
              retroAudio.playPoliceSiren(sfx, vol);
              showToast('🚨 ¡VECINOS Y PERROS LLAMARON A LA POLICÍA! ¡VIENE EN 3.5s!');
            }
          } else if (dr.policePhase === 'warning') {
            dr.policeTimer -= delta;
            if (dr.policeTimer <= 0) {
              dr.policePhase = 'patrol';
              dr.policeTimer = 6.5;
              retroAudio.playPoliceSiren(sfx, vol);
              showToast('🚓 ¡POLICÍA EN LA CALLE! ¡NO ROMPAS NINGUNA VENTANA!');
            }
          } else if (dr.policePhase === 'patrol') {
            dr.policeTimer -= delta;
            if (dr.policeTimer <= 0) {
              dr.policePhase = 'clear';
              dr.policeCooldown = 11.5;
              showToast('✅ La patrulla se retiró. ¡Sigue rompiendo!');
            }
          }

          world.windowDuel.setPoliceVisual(
            dr.policePhase,
            t,
            dr.spectating ? player.x : undefined,
            player.z
          );

          const anyUnarrested =
            !dr.p1Arrested ||
            (dr.isLocal && isLocalSplit && !dr.p2Arrested) ||
            (dr.bot0Active && !dr.bot0Arrested) ||
            (dr.bot1Active && !dr.bot1Arrested) ||
            Array.from(remotePlayers.keys()).some((uid) => !dr.remoteArrested[uid]);

          if (dr.timeLeft <= 0 || !anyUnarrested) {
            finalizeWindowDuel(
              !anyUnarrested ? '¡Todos fueron arrestados!' : '¡Tiempo terminado!'
            );
          }
        }

        dr.hudSyncAccum -= delta;
        if (dr.hudSyncAccum <= 0) {
          dr.hudSyncAccum = 0.14;
          const nearDog = world.windowDuel.dogs.some(
            (d) =>
              Math.hypot(d.x - player.x, d.z - player.z) < 5.4 &&
              Math.abs(d.y - player.y) < 3.2
          );
          const scoresList: Array<{
            id: string;
            name: string;
            score: number;
            arrested: boolean;
            weapon: WindowDuelWeaponId;
            isSelf?: boolean;
          }> = [
            {
              id: 'self',
              name: sessionConfig.p1Name,
              score: dr.p1Score,
              arrested: dr.p1Arrested,
              weapon: dr.p1Weapon,
              isSelf: true,
            },
          ];
          if (dr.isLocal && isLocalSplit) {
            scoresList.push({
              id: 'local-p2',
              name: sessionConfig.p2Name,
              score: dr.p2Score,
              arrested: dr.p2Arrested,
              weapon: dr.p2Weapon,
            });
          }
          if (dr.bot0Active) {
            scoresList.push({
              id: 'bot-robotina',
              name: '🤖 Robotina',
              score: dr.bot0Score,
              arrested: dr.bot0Arrested,
              weapon: dr.bot0Weapon,
            });
          }
          if (dr.bot1Active) {
            scoresList.push({
              id: 'bot-alfa5',
              name: '🤖 Alfa-5',
              score: dr.bot1Score,
              arrested: dr.bot1Arrested,
              weapon: dr.bot1Weapon,
            });
          }
          if (isOnline) {
            remotePlayers.forEach((rp, uid) => {
              scoresList.push({
                id: uid,
                name: rp.state.name,
                score: dr.remoteScores[uid] || 0,
                arrested: Boolean(dr.remoteArrested[uid]),
                weapon: dr.remoteWeapons[uid] || 'manzana',
              });
            });
          }
          setDuelHud({
            active: dr.active,
            phase: dr.phase,
            countdown: Math.max(0, dr.countdown),
            ahoraBanner: dr.ahoraTimer > 0,
            timeLeft: Math.ceil(dr.timeLeft),
            p1Score: dr.p1Score,
            p2Score: dr.p2Score,
            opponentName: dr.opponentName,
            weapon: dr.p1Weapon,
            policePhase: dr.policePhase,
            policeSecLeft: Math.ceil(Math.max(0, dr.policeTimer)),
            neighborAlert: Math.round(dr.neighborAlert),
            p1Slowed: dr.p1SlowTimer > 0,
            p1StinkyAmmo: dr.p1StinkyAmmo,
            p1Arrested: dr.p1Arrested,
            spectating: dr.spectating,
            nearRoofDog: nearDog || dr.spectating,
            scores: scoresList,
          });
        }
      } else {
        syncDuelWeaponVisible(p1DuelWeapons, null);
        syncDuelWeaponVisible(p2DuelWeapons, null);
        duelPetDogQueueRef.current = false;
        duelStinkyQueueRef.current.length = 0;
        duelWeaponPickQueueRef.current = null;
      }

      // Step Pooled Stinky Tomato Projectiles (Rompeventanas with 80% Auto-Aim Homing!)
      for (let spi = 0; spi < stinkyProjPool.length; spi++) {
        const sp = stinkyProjPool[spi];
        if (!sp.active) continue;
        sp.life -= delta;

        const dr = duelRef.current;
        if (sp.homingActive && sp.targetId && dr.active) {
          let tx: number | null = null;
          let ty = 0;
          let tz = 0;
          if (sp.targetId === 'self' && !dr.p1Arrested) {
            tx = player.x; ty = player.y; tz = player.z;
          } else if (sp.targetId === 'local-p2' && isLocalSplit && !dr.p2Arrested) {
            tx = player2.x; ty = player2.y; tz = player2.z;
          } else if (sp.targetId === 'bot0' && dr.bot0Active && !dr.bot0Arrested) {
            tx = dr.bot0X; ty = dr.bot0Y; tz = dr.bot0Z;
          } else if (sp.targetId === 'bot1' && dr.bot1Active && !dr.bot1Arrested) {
            tx = dr.bot1X; ty = dr.bot1Y; tz = dr.bot1Z;
          } else if (sp.targetId.startsWith('remote:')) {
            const rUid = sp.targetId.slice(7);
            const rp = remotePlayers.get(rUid);
            if (rp && !dr.remoteArrested[rUid]) {
              tx = rp.renderX; ty = rp.renderY; tz = rp.renderZ;
            }
          }
          if (tx !== null) {
            const dx = tx - sp.x;
            const dz = tz - sp.z;
            const hDist = Math.hypot(dx, dz);
            if (hDist > 0.25) {
              const steerK = Math.min(1, delta * 8.0);
              const desiredVx = (dx / hDist) * 23.5;
              const desiredVz = (dz / hDist) * 23.5;
              sp.vx = THREE.MathUtils.lerp(sp.vx, desiredVx, steerK);
              sp.vz = THREE.MathUtils.lerp(sp.vz, desiredVz, steerK);
              const eta = Math.max(0.08, hDist / 23.5);
              const desiredVy = (ty + 1.0 - sp.y) / eta + 0.5 * 14.5 * eta;
              sp.vy = THREE.MathUtils.lerp(sp.vy, desiredVy, Math.min(1, delta * 4.5));
            }
          }
        }

        sp.vy -= 14.5 * delta;
        sp.x += sp.vx * delta;
        sp.y += sp.vy * delta;
        sp.z += sp.vz * delta;
        sp.group.position.set(sp.x, sp.y, sp.z);
        sp.group.rotation.y += delta * 9;
        sp.group.rotation.x += delta * 6;
        let hitSomething = false;
        if (dr.active && sp.life > 0) {
          if (sp.ownerId !== 'self' && !dr.p1Arrested && Math.hypot(player.x - sp.x, player.z - sp.z) < 2.35 && Math.abs(player.y + 1.0 - sp.y) < 2.4) {
            hitSomething = true;
            dr.p1SlowTimer = 2.0;
            showToast(`🤢 ¡${sp.ownerName} te pegó un Tomate Apestoso! (-50% vel 2s)`);
          } else if (sp.ownerId !== 'local-p2' && isLocalSplit && !dr.p2Arrested && Math.hypot(player2.x - sp.x, player2.z - sp.z) < 2.35 && Math.abs(player2.y + 1.0 - sp.y) < 2.4) {
            hitSomething = true;
            dr.p2SlowTimer = 2.0;
          } else if (sp.ownerId !== 'bot0' && dr.bot0Active && !dr.bot0Arrested && Math.hypot(dr.bot0X - sp.x, dr.bot0Z - sp.z) < 2.35 && Math.abs(dr.bot0Y + 1.0 - sp.y) < 2.4) {
            hitSomething = true;
            dr.bot0SlowTimer = 2.0;
            showToast('🤢 ¡Tomate Apestoso pegó a Robotina! Ralentizada 2s');
          } else if (sp.ownerId !== 'bot1' && dr.bot1Active && !dr.bot1Arrested && Math.hypot(dr.bot1X - sp.x, dr.bot1Z - sp.z) < 2.35 && Math.abs(dr.bot1Y + 1.0 - sp.y) < 2.4) {
            hitSomething = true;
            dr.bot1SlowTimer = 2.0;
            showToast('🤢 ¡Tomate Apestoso pegó a Alfa-5! Ralentizado 2s');
          } else if (isOnline && sp.ownerId === 'self') {
            remotePlayers.forEach((rp, uid) => {
              if (!hitSomething && Math.hypot(rp.renderX - sp.x, rp.renderZ - sp.z) < 2.4) {
                hitSomething = true;
                onlineClient?.sendDuelAction({ kind: 'stinky_hit', targetId: uid });
                showToast(`🤢 ¡Tomate Apestoso pegó a ${rp.state.name}!`);
              }
            });
          }
        }
        if (hitSomething || sp.life <= 0 || sp.y <= 0.2 || world.windowDuel.collidesAt(sp.x, sp.y, sp.z, 0.22)) {
          sp.active = false;
          sp.group.visible = false;
          spawnShards(sp.x, Math.max(0.4, sp.y), sp.z, 'stinkyGreen', 9);
          retroAudio.playStinkySplat(settingsRef.current.sfxEnabled, settingsRef.current.volume);
        }
      }

      // Activate Power-Up 20-Coin Quest Route when bought
      if (questStartQueueRef.current) {
        const qk = questStartQueueRef.current;
        questStartQueueRef.current = null;
        world.activatePowerUpQuest(qk);
        const qInfo = world.getPowerUpQuestInfo();
        setQuestHud({
          active: qInfo.active,
          collected: 0,
          total: qInfo.totalCoins,
          distMeters: Math.round(Math.hypot(qInfo.targetX - player.x, qInfo.targetZ - player.z)),
        });
      }

      // Tick Timed Power-Ups & Purchased Cloud Fuel (ONLY ticks while actively using/riding it!)
      const pu = powerUpsRef.current;
      const wasTiny = pu.tinyMode > 0;
      const wasCloud = pu.cloudFloat > 0;
      if (pu.highJump > 0) pu.highJump = Math.max(0, pu.highJump - delta);
      if (pu.superSpeed > 0) pu.superSpeed = Math.max(0, pu.superSpeed - delta);
      if (pu.tinyMode > 0) pu.tinyMode = Math.max(0, pu.tinyMode - delta);
      if (pu.cloudFloat > 0) pu.cloudFloat = Math.max(0, pu.cloudFloat - delta);
      if (cloudActiveRef.current && cloudFuelSecRef.current > 0) {
        cloudFuelSecRef.current = Math.max(0, cloudFuelSecRef.current - delta);
        if (cloudFuelSecRef.current <= 0) {
          cloudActiveRef.current = false;
          setEconomy((prev) => ({ ...prev, cloudFuelSec: 0, cloudActive: false }));
          showToast('☁️ Se acabó el tiempo de tu Nube Voladora (3 min)');
        }
      }

      const curQuestInfo = world.getPowerUpQuestInfo();
      if (curQuestInfo.active && curQuestInfo.kind && pu[curQuestInfo.kind] <= 0) {
        world.clearPowerUpQuest();
        setQuestHud({ active: false, collected: 0, total: 20, distMeters: 0 });
        showToast('Se acabó el tiempo de la ruta bonus');
      }

      if (wasTiny && pu.tinyMode <= 0) {
        // Ensure returning to full 1x size doesn't trap player inside furniture/walls
        if (collidesAt(player.x, player.z, 0.42)) {
          const safe = findFreeSpotAround(player.x, player.z, player.yaw, 0.42);
          player.x = safe.x;
          player.z = safe.z;
        }
        showToast('Tu tamaño volvió a la normalidad');
      }
      if (wasCloud && pu.cloudFloat <= 0) {
        showToast('☁️ Se acabó el tiempo de la Nube Voladora del Parkour');
      }

      // Rainbow Parkour 50 (Shapes & Rotating Platforms) Checkpoints, Finish Cloud Reward & Fall Respawn
      if (
        !tomatoSoccerRef.current.active &&
        !kartRaceRef.current.active &&
        !miniScreamRef.current.active
      ) {
        const cpIdx = world.parkour.getCheckpointReached(player.x, player.y, player.z);
        if (cpIdx > parkourCheckpointRef.current.maxIdx) {
          parkourCheckpointRef.current.maxIdx = cpIdx;
          const totalCps = world.parkour.getTotalCheckpoints();
          retroAudio.playCoin(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
          triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 16);
          showToast(
            `🚩 ¡Checkpoint ${cpIdx + 1}/${totalCps} del Parkour Arcoíris 50 alcanzado!`
          );
        }
        const finishCloudPos = world.parkour.getFinishCloudPos();
        const distToFinishCloud = Math.hypot(
          player.x - finishCloudPos.x,
          player.z - finishCloudPos.z
        );
        const dyFinishCloud = Math.abs(player.y + 0.85 - finishCloudPos.y);
        if (distToFinishCloud <= 2.45 && dyFinishCloud <= 2.3 && pu.cloudFloat < 87) {
          pu.cloudFloat = RAINBOW_PARKOUR_ARENA.cloudDurationSec;
          world.parkour.setCloudCollectedCooldown(3);
          setEconomy((prev) => ({
            ...prev,
            coins: prev.coins + 100,
            rewardCookies: (prev.rewardCookies || 0) + 1,
          }));
          for (let ci = 0; ci < 12; ci++) {
            const ang = (ci / 12) * Math.PI * 2;
            spawnRainbowTrail(
              finishCloudPos.x + Math.cos(ang) * 0.8,
              finishCloudPos.y,
              finishCloudPos.z + Math.sin(ang) * 0.8,
              ci,
              Math.cos(ang) * 3.2,
              2.2,
              Math.sin(ang) * 3.2,
              0.65
            );
          }
          retroAudio.playPowerup(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
          triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 28);
          showToast('☁️ ¡Nube Voladora activada por 1 min 30 s! (+100 monedas)');
        }
        if (
          pu.cloudFloat <= 0 &&
          world.parkour.isInCourseBounds(player.x, player.z) &&
          player.z > RAINBOW_PARKOUR_ARENA.startZ + 3.5 &&
          player.y <= 0.36
        ) {
          const respawn =
            parkourCheckpointRef.current.maxIdx >= 0
              ? world.parkour.getCheckpointPos(parkourCheckpointRef.current.maxIdx)
              : world.parkour.getStartPos();
          player.x = respawn.x;
          player.y = respawn.y;
          player.z = respawn.z;
          player.vy = 0;
          player.grounded = true;
          player.coyoteTimer = 0;
          player.jumpBufferTimer = 0;
          slapStateRef.current.slipVx = 0;
          slapStateRef.current.slipVz = 0;
          showToast('🌈 ¡Caíste! Volviendo al último checkpoint');
        }
        // Parkour 50 Obstacles (Water slip, Fire, Guillotines, Wrecking Balls, 4-Tick Spikes)
        const sl = slapStateRef.current;
        if (sl.hazardCd > 0) sl.hazardCd = Math.max(0, sl.hazardCd - delta);
        if (sl.hazardCdP2 > 0) sl.hazardCdP2 = Math.max(0, sl.hazardCdP2 - delta);
        const inPkNow =
          pu.cloudFloat <= 0 &&
          world.parkour.isInCourseBounds(player.x, player.z) &&
          player.z > RAINBOW_PARKOUR_ARENA.startZ + 2.0;
        if (inPkNow !== sl.lastInPk) {
          sl.lastInPk = inPkNow;
          setInParkourHud(inPkNow);
        }
        if (inPkNow) {
          const prevX = player.x;
          const prevZ = player.z;
          const ob = world.parkour.sampleObstaclesAt(player.x, player.y, player.z, 0.42);
          if (ob.nearSpikeTick >= 0 && ob.nearSpikeTick <= 3) {
            retroAudio.playParkourSpikeTick(
              ob.nearSpikeTick,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          } else if (ob.nearSpikeTick === 4) {
            retroAudio.playParkourSpikeSnap(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
          if (ob.onWater && player.grounded) {
            if (!sl.wasOnWater) {
              retroAudio.playParkourSplash(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('💧 ¡Agua resbaladiza! Cuidado con el impulso');
            }
            sl.wasOnWater = true;
            // Slippery low-friction drift across water puddles!
            const moveDirX = Math.sin(player.yaw);
            const moveDirZ = Math.cos(player.yaw);
            sl.slipVx = THREE.MathUtils.damp(sl.slipVx, moveDirX * 5.2, 2.2, delta);
            sl.slipVz = THREE.MathUtils.damp(sl.slipVz, moveDirZ * 5.2, 2.2, delta);
            player.x += sl.slipVx * delta;
            player.z += sl.slipVz * delta;
          } else {
            sl.wasOnWater = false;
            sl.slipVx = THREE.MathUtils.damp(sl.slipVx, 0, 6.0, delta);
            sl.slipVz = THREE.MathUtils.damp(sl.slipVz, 0, 6.0, delta);
            if (player.grounded && (Math.abs(sl.slipVx) > 0.25 || Math.abs(sl.slipVz) > 0.25)) {
              player.x += sl.slipVx * delta * 0.55;
              player.z += sl.slipVz * delta * 0.55;
            }
          }
          if (ob.hitHazard !== 'none' && sl.hazardCd <= 0) {
            sl.hazardCd = 1.0;
            sl.slipVx = 0;
            sl.slipVz = 0;
            const respawn =
              parkourCheckpointRef.current.maxIdx >= 0
                ? world.parkour.getCheckpointPos(parkourCheckpointRef.current.maxIdx)
                : world.parkour.getStartPos();
            spawnShards(prevX, player.y + 0.8, prevZ, 'appleRed', 6);
            player.x = respawn.x;
            player.y = respawn.y;
            player.z = respawn.z;
            player.vy = 0;
            player.grounded = true;
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 36);
            if (ob.hitHazard === 'fire') {
              retroAudio.playParkourFireBurn(settingsRef.current.sfxEnabled, settingsRef.current.volume);
              showToast('🔥 ¡Zona de fuego! No puedes pisarla');
            } else if (ob.hitHazard === 'guillotine') {
              retroAudio.playRopeSnap(settingsRef.current.sfxEnabled, settingsRef.current.volume);
              showToast('⚔️ ¡Te cerró la guillotina!');
            } else if (ob.hitHazard === 'wrecking_ball') {
              retroAudio.playPainScream(settingsRef.current.sfxEnabled, settingsRef.current.volume);
              showToast('💣 ¡Te golpeó la bola de demolición!');
            } else {
              retroAudio.playParkourSpikeSnap(settingsRef.current.sfxEnabled, settingsRef.current.volume);
              showToast('🔺 ¡Salieron los picos tras los 4 tics!');
            }
          }
        }
        if (
          isLocalSplit &&
          pu.cloudFloat <= 0 &&
          world.parkour.isInCourseBounds(player2.x, player2.z) &&
          player2.z > RAINBOW_PARKOUR_ARENA.startZ + 3.5 &&
          player2.y <= 0.36
        ) {
          const respawn =
            parkourCheckpointRef.current.maxIdx >= 0
              ? world.parkour.getCheckpointPos(parkourCheckpointRef.current.maxIdx)
              : world.parkour.getStartPos();
          player2.x = respawn.x + 1.2;
          player2.y = respawn.y;
          player2.z = respawn.z;
          player2.vy = 0;
          player2.grounded = true;
          player2.coyoteTimer = 0;
          player2.jumpBufferTimer = 0;
        }
        if (
          isLocalSplit &&
          pu.cloudFloat <= 0 &&
          world.parkour.isInCourseBounds(player2.x, player2.z) &&
          player2.z > RAINBOW_PARKOUR_ARENA.startZ + 2.0 &&
          sl.hazardCdP2 <= 0
        ) {
          const ob2 = world.parkour.sampleObstaclesAt(player2.x, player2.y, player2.z, 0.42);
          if (ob2.hitHazard !== 'none') {
            sl.hazardCdP2 = 1.0;
            const respawn =
              parkourCheckpointRef.current.maxIdx >= 0
                ? world.parkour.getCheckpointPos(parkourCheckpointRef.current.maxIdx)
                : world.parkour.getStartPos();
            player2.x = respawn.x + 1.2;
            player2.y = respawn.y;
            player2.z = respawn.z;
            player2.vy = 0;
            player2.grounded = true;
          }
        }
      }

      // Tick Detention Countdown & Exit Fine
      if (detentionRef.current.active) {
        const detActor =
          detentionRef.current.actorIsP1 || !p2Rig ? player : player2;
        const detBld = world.buildings.find(
          (b) => b.spec.id === DETENTION_ROOM_ID
        );
        if (detentionRef.current.lockedTimer > 0) {
          const prevSec = Math.ceil(detentionRef.current.lockedTimer);
          detentionRef.current.lockedTimer = Math.max(
            0,
            detentionRef.current.lockedTimer - delta
          );
          const nextSec = Math.ceil(detentionRef.current.lockedTimer);
          if (nextSec !== prevSec) {
            setDetentionHud({
              active: true,
              secondsLeft: nextSec,
              canExit: nextSec === 0,
            });
          }
          if (detentionRef.current.lockedTimer === 0) {
            setDetentionHud({ active: true, secondsLeft: 0, canExit: true });
            showToast('¡Tiempo cumplido! Al salir de detención perderás 30 monedas');
          }
        } else if (detBld) {
          const insideDet =
            detActor.x >= detBld.interiorBounds.minX &&
            detActor.x <= detBld.interiorBounds.maxX &&
            detActor.z >= detBld.interiorBounds.minZ &&
            detActor.z <= detBld.interiorBounds.maxZ;
          if (!insideDet && detentionRef.current.pendingFine) {
            detentionRef.current.pendingFine = false;
            detentionRef.current.active = false;
            setDetentionHud({ active: false, secondsLeft: 0, canExit: false });
            setEconomy((prev) => ({ ...prev, coins: Math.max(0, prev.coins - 30) }));
            retroAudio.playFail(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 32);
            showToast('¡Saliste de Detención (-30 monedas)!');
          }
        }
      }

      // Clear justPassedRoomRef once player walks outside that classroom
      if (justPassedRoomRef.current) {
        const passedBld = world.buildings.find(
          (b) => b.spec.id === justPassedRoomRef.current
        );
        if (
          passedBld &&
          (player.x < passedBld.interiorBounds.minX ||
            player.x > passedBld.interiorBounds.maxX ||
            player.z < passedBld.interiorBounds.minZ ||
            player.z > passedBld.interiorBounds.maxZ)
        ) {
          justPassedRoomRef.current = null;
        }
      }

      if (respawnCoinsRef.current) {
        respawnCoinsRef.current = false;
        for (let i = 0; i < world.coins.length; i++) {
          world.coins[i].collected = false;
          world.coins[i].mesh.visible = true;
        }
      }

      if (repairAllRef.current) {
        repairAllRef.current = false;
        brokenCollidersSet.clear();
        openDoorsSet.clear();
        world.repairAllBreakables();
        setBrokenCount(0);
        onlineClient?.sendRepair();
      }

      if (teleportQueueRef.current) {
        player.sittingOn = null;
        player.preSitPos = null;
        player.slideAnim = null;
        nubelle.bodyGroup.rotation.set(0, 0, 0);
        setIsSitting(false);
        setRidingSeesaw(false);
        player.x = teleportQueueRef.current.x;
        player.z = teleportQueueRef.current.z;
        player.y = groundHeightAt(
          teleportQueueRef.current.x,
          teleportQueueRef.current.z
        );
        player.vy = 0;
        if (isLocalSplit) {
          player2.sittingOn = null;
          player2.preSitPos = null;
          player2.slideAnim = null;
          p2Rig?.bodyGroup.rotation.set(0, 0, 0);
          setIsSittingP2(false);
          setRidingSeesawP2(false);
          player2.x = teleportQueueRef.current.x + 2.4;
          player2.z = teleportQueueRef.current.z;
          player2.y = groundHeightAt(
            teleportQueueRef.current.x + 2.4,
            teleportQueueRef.current.z
          );
          player2.vy = 0;
        }
        teleportQueueRef.current = null;
      }

      // Start Local Salta la Cuerda (Bosque Oscuro)
      if (ropeStartQueueRef.current) {
        const info = ropeStartQueueRef.current;
        ropeStartQueueRef.current = null;
        manzanotasRef.current.active = false;
        duelRef.current.active = false;
        kartRaceRef.current.active = false;
        findRabbitRef.current.active = false;
        const starts = world.jumpRope.getStartPositions();
        player.sittingOn = null;
        player.preSitPos = null;
        player.slideAnim = null;
        nubelle.bodyGroup.rotation.set(0, 0, 0);
        player.x = starts.p1.x;
        player.z = starts.p1.z;
        player.y = 0;
        player.vy = 0;
        player.yaw = starts.p1.yaw;
        if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
          player2.sittingOn = null;
          player2.preSitPos = null;
          player2.slideAnim = null;
          p2Rig.bodyGroup.rotation.set(0, 0, 0);
          player2.x = starts.p2.x;
          player2.z = starts.p2.z;
          player2.y = 0;
          player2.vy = 0;
          player2.yaw = starts.p2.yaw;
        }
        jumpRopeRef.current = {
          active: true,
          phase: 'countdown',
          countdown: 3,
          round: 1,
          p1Wins: 0,
          p2Wins: 0,
          localIsP1: true,
          ropeAngle: 0,
          level: 1,
          radPerSec: 3.1,
          speedTimer: 0,
          survivedSec: 0,
          laughTimer: 2.6,
          hitSent: false,
          opponentId: 'local-p2',
          opponentName: info.opponentName,
          isLocal: true,
          autoInvitedOnline: false,
        };
        setJumpRopeWinner(null);
        setTalkModalTarget(null);
        setJumpRopeHud({
          active: true,
          phase: 'countdown',
          countdown: 3,
          round: 1,
          p1Wins: 0,
          p2Wins: 0,
          level: 1,
          survivedSec: 0,
          opponentName: info.opponentName,
        });
        camState.yaw = 0.68;
        camState.pitch = 0.2;
        camState.distance = 17.6;
        retroAudio.playCountdownBeep(
          false,
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        retroAudio.playDemonJumpStartScream(
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        showToast(`😈🔥 ¡AHHHH SALTAAAAAR! je-je-je · vs ${info.opponentName}`);
      }

      // Start Carrera de Bocas (Local Split or Online)
      if (raceStartQueueRef.current) {
        const info = raceStartQueueRef.current;
        raceStartQueueRef.current = null;
        manzanotasRef.current.active = false;
        duelRef.current.active = false;
        jumpRopeRef.current.active = false;
        findRabbitRef.current.active = false;
        const chosenChoice: KartTrackChoice =
          info.trackTheme || selectedRaceThemeRef.current || 'random';
        const allShuffled = generateRandomTrackSequence(KART_TRACK_THEMES.length);
        const trackSequence: KartTrackTheme[] =
          info.trackSequence && info.trackSequence.length >= 3
            ? info.trackSequence.slice(0, 3)
            : chosenChoice === 'random'
              ? allShuffled.slice(0, 3)
              : [
                  chosenChoice as KartTrackTheme,
                  ...allShuffled.filter((t) => t !== chosenChoice).slice(0, 2),
                ];
        const initialTheme: KartTrackTheme = trackSequence[0] || 'volcano';
        world.kartTrack.setTheme(initialTheme);
        world.kartTrack.setDayCycle(dayCycleRef.current.cycle);
        world.kartTrack.resetTomatoPickups();
        alfaRaceState.t = 0.992;
        alfaRaceState.lanePhase = 0.7;
        alfaRaceState.speed = 24.5;
        clearAllRottenHazards();
        raceShieldQueueRef.current = [];
        raceTurboQueueRef.current = [];
        raceAppleQueueRef.current = [];
        raceRottenQueueRef.current = [];
        raceMissileQueueRef.current = [];
        rottenDropQueueRef.current = [];
        rottenClearQueueRef.current = [];
        kartNextTrackQueueRef.current = null;
        kartBumpCd = 0;
        const themeMeta =
          KART_TRACK_THEMES.find((tMeta) => tMeta.id === initialTheme) || KART_TRACK_THEMES[0];

        const selfIdForGrid = info.isLocal ? 'local-p1' : onlineClient?.selfId || '';
        const pIdsForGrid = info.participantIds || [];
        const myGridIdx = selfIdForGrid ? pIdsForGrid.indexOf(selfIdForGrid) : -1;
        const p1Slot =
          !info.isLocal && myGridIdx >= 0
            ? myGridIdx % 4
            : info.challengerSlot === false
              ? 1
              : 0;
        const oppGridIdx = info.opponentId ? pIdsForGrid.indexOf(info.opponentId) : -1;
        const p2Slot =
          !info.isLocal && oppGridIdx >= 0
            ? oppGridIdx % 4
            : p1Slot === 0
              ? 1
              : 0;
        const st1 = world.kartTrack.getStartTransform(p1Slot);
        const st2 = world.kartTrack.getStartTransform(p2Slot);

        player.sittingOn = null;
        player.preSitPos = null;
        player.slideAnim = null;
        player.x = st1.x;
        player.z = st1.z;
        player.y = 0;
        player.vy = 0;
        player.yaw = st1.yaw;
        if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
          player2.sittingOn = null;
          player2.preSitPos = null;
          player2.slideAnim = null;
          player2.x = st2.x;
          player2.z = st2.z;
          player2.y = 0;
          player2.vy = 0;
          player2.yaw = st2.yaw;
        }
        const initialP1Id = info.isLocal ? 'local-p1' : onlineClient?.selfId || 'self';
        const initialP2Id = info.opponentId || 'local-p2';
        const initNames: Record<string, string> = info.participantNames
          ? { ...info.participantNames }
          : {
              [initialP1Id]: sessionConfig.p1Name,
              [initialP2Id]: info.opponentName,
            };
        const initWins: Record<string, number> = {
          [initialP1Id]: 0,
          [initialP2Id]: 0,
        };
        (info.participantIds || []).forEach((pid) => {
          if (initWins[pid] === undefined) initWins[pid] = 0;
        });
        kartRaceRef.current = {
          active: true,
          phase: 'countdown',
          countdown: 3,
          targetLaps: 3,
          opponentId: initialP2Id,
          opponentName: info.opponentName,
          isLocal: info.isLocal,
          autoInvitedOnline: !info.isLocal,
          trackTheme: initialTheme,
          trackChoice: chosenChoice,
          trackSequence,
          seriesIndex: 0,
          totalTracks: 3,
          seriesWins: initWins,
          seriesHistory: [],
          participantIds: info.participantIds || [initialP1Id, initialP2Id],
          participantNames: initNames,
          remoteKarts: {},
          p1: {
            x: st1.x,
            z: st1.z,
            yaw: st1.yaw,
            speed: 0,
            turboTimer: 0,
            turboCd: 0,
            spinTimer: 0,
            spinAccum: 0,
            lap: 1,
            maxCheckT: 0,
            applesLeft: 0,
            hasGiantPurple: false,
            shieldsLeft: 0,
            shieldTimer: 0,
            missileTimer: 0,
            hasRottenTomato: false,
            hasMissileTomato: false,
            appleCd: 0,
            rottenHintCd: 0,
            missileHintCd: 0,
          },
          p2: {
            x: st2.x,
            z: st2.z,
            yaw: st2.yaw,
            speed: 0,
            turboTimer: 0,
            turboCd: 0,
            spinTimer: 0,
            spinAccum: 0,
            lap: 1,
            maxCheckT: 0,
            applesLeft: 0,
            hasGiantPurple: false,
            shieldsLeft: 0,
            shieldTimer: 0,
            missileTimer: 0,
            hasRottenTomato: false,
            hasMissileTomato: false,
            appleCd: 0,
            rottenHintCd: 0,
            missileHintCd: 0,
          },
        };
        setKartTrackBreakModal(null);
        setKartRaceWinner(null);
        setTalkModalTarget(null);
        setKartRaceHud({
          active: true,
          phase: 'countdown',
          countdown: 3,
          p1Lap: 1,
          p2Lap: 1,
          targetLaps: 3,
          p1Apples: 0,
          p2Apples: 0,
          p1GiantPurple: false,
          p2GiantPurple: false,
          p1Shields: 0,
          p2Shields: 0,
          p1ShieldActive: false,
          p2ShieldActive: false,
          p1HasRotten: false,
          p2HasRotten: false,
          p1HasMissile: false,
          p2HasMissile: false,
          p1MissileActive: false,
          p2MissileActive: false,
          p1Rank: 1,
          p2Rank: 2,
          p1TurboCd: 0,
          p2TurboCd: 0,
          p1TurboActive: false,
          p2TurboActive: false,
          p1Spinning: false,
          p2Spinning: false,
          opponentName: info.opponentName,
          trackTheme: initialTheme,
          trackChoice: chosenChoice,
          seriesIndex: 0,
          totalTracks: 3,
          p1Wins: 0,
          p2Wins: 0,
        });
        retroAudio.playCountdownBeep(
          false,
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        showToast(
          `🏆💖 ¡Copa Corazón Arcoíris (Pista 1/3): ${themeMeta.emoji} ${themeMeta.label} vs ${info.opponentName}!`
        );
      }

      // Start Encontrar el Conejo (Salón con Muebles)
      if (rabbitStartQueueRef.current) {
        const info = rabbitStartQueueRef.current;
        rabbitStartQueueRef.current = null;
        manzanotasRef.current.active = false;
        duelRef.current.active = false;
        jumpRopeRef.current.active = false;
        kartRaceRef.current.active = false;

        // Close all lockers in rabbit room cleanly at match start
        for (let i = 0; i < world.interactives.length; i++) {
          const it = world.interactives[i];
          if (it.id.startsWith('rabbit-locker-')) {
            it.isOpen = false;
            it.actionLabel = 'Abrir Locker';
          }
        }
        const spot =
          info.spotIndex !== undefined
            ? info.spotIndex
            : Math.floor(Math.random() * world.findRabbit.spotCount);
        world.findRabbit.setActiveSpot(spot);

        const starts = world.findRabbit.getStartPositions();
        player.sittingOn = null;
        player.preSitPos = null;
        player.slideAnim = null;
        nubelle.bodyGroup.rotation.set(0, 0, 0);
        player.x = starts.p1.x;
        player.z = starts.p1.z;
        player.y = 0;
        player.vy = 0;
        player.yaw = starts.p1.yaw;
        if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
          player2.sittingOn = null;
          player2.preSitPos = null;
          player2.slideAnim = null;
          p2Rig.bodyGroup.rotation.set(0, 0, 0);
          player2.x = starts.p2.x;
          player2.z = starts.p2.z;
          player2.y = 0;
          player2.vy = 0;
          player2.yaw = starts.p2.yaw;
        }
        findRabbitRef.current = {
          active: true,
          p1Score: 0,
          p2Score: 0,
          targetScore: 3,
          spotIndex: spot,
          opponentId: info.opponentId || 'local-p2',
          opponentName: info.opponentName,
          isLocal: info.isLocal,
          autoInvitedOnline: !info.isLocal,
        };
        setFindRabbitWinner(null);
        setTalkModalTarget(null);
        setFindRabbitHud({
          active: true,
          p1Score: 0,
          p2Score: 0,
          targetScore: 3,
          opponentName: info.opponentName,
          nearP1: false,
          nearP2: false,
        });
        retroAudio.playDuelStart(
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        showToast(
          `🐰 ¡Encuentra el Conejo Peluche vs ${info.opponentName}! Primero en 3 gana`
        );
      }

      // Start El Piso es Lava (Cancha de Fútbol Arcoíris)
      if (lavaStartQueueRef.current) {
        const info = lavaStartQueueRef.current;
        lavaStartQueueRef.current = null;
        manzanotasRef.current.active = false;
        duelRef.current.active = false;
        jumpRopeRef.current.active = false;
        kartRaceRef.current.active = false;
        findRabbitRef.current.active = false;
        miniScreamRef.current.active = false;
        clearTomatoPuddles();

        player.sittingOn = null;
        player.preSitPos = null;
        player.slideAnim = null;
        nubelle.bodyGroup.rotation.set(0, 0, 0);
        player.x = SOCCER_FIELD.cx - 4;
        player.z = SOCCER_FIELD.cz;
        player.y = 0;
        player.vy = 0;
        player.yaw = Math.PI / 2;
        if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
          player2.sittingOn = null;
          player2.preSitPos = null;
          player2.slideAnim = null;
          p2Rig.bodyGroup.rotation.set(0, 0, 0);
          player2.x = SOCCER_FIELD.cx + 4;
          player2.z = SOCCER_FIELD.cz;
          player2.y = 0;
          player2.vy = 0;
          player2.yaw = -Math.PI / 2;
        }
        const lavaRealHumans = isOnline ? remotePlayers.size + 1 : 1;
        if (lavaRealHumans <= 1) {
          parkBotCountRef.current = 2;
        } else if (lavaRealHumans < 4) {
          parkBotCountRef.current = Math.min(2, Math.max(1, 4 - lavaRealHumans));
        }
        soloAiActiveRef.current = parkBotCountRef.current > 0;
        world.setSoccerArenaMode('white');
        floorLavaRef.current = {
          active: true,
          phase: 'countdown',
          countdown: 3,
          round: 1,
          targetColor: 0,
          boardColors: [],
          phaseTimer: 3,
          rouletteAccum: 0,
          rouletteIdx: 0,
          burnSent: false,
          opponentId: info.opponentId || 'local-p2',
          opponentName: info.opponentName,
          isLocal: info.isLocal,
          autoInvitedOnline: !info.isLocal,
        };
        setFloorLavaWinner(null);
        setTalkModalTarget(null);
        setFloorLavaHud({
          active: true,
          phase: 'countdown',
          countdown: 3,
          round: 1,
          targetColor: 0,
          timeLeft: 3,
          opponentName: info.opponentName,
          rouletteIdx: 0,
        });
        retroAudio.playCountdownBeep(
          false,
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        showToast(`🌋 ¡El Piso es Lava vs ${info.opponentName}! Tablero blanco listo`);
      }

      // Start Míniminijuego (Enanismo + Scream Gigante)
      if (miniStartQueueRef.current) {
        const info = miniStartQueueRef.current;
        miniStartQueueRef.current = null;
        manzanotasRef.current.active = false;
        duelRef.current.active = false;
        jumpRopeRef.current.active = false;
        kartRaceRef.current.active = false;
        findRabbitRef.current.active = false;
        floorLavaRef.current.active = false;
        world.setSoccerArenaMode('grass');
        clearTomatoPuddles();

        player.sittingOn = null;
        player.preSitPos = null;
        player.slideAnim = null;
        nubelle.bodyGroup.rotation.set(0, 0, 0);
        player.x = SOCCER_FIELD.cx - 6.5;
        player.z = SOCCER_FIELD.cz - 4;
        player.y = 0;
        player.vy = 0;
        player.yaw = Math.PI / 4;
        if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
          player2.sittingOn = null;
          player2.preSitPos = null;
          player2.slideAnim = null;
          p2Rig.bodyGroup.rotation.set(0, 0, 0);
          player2.x = SOCCER_FIELD.cx + 6.5;
          player2.z = SOCCER_FIELD.cz + 4;
          player2.y = 0;
          player2.vy = 0;
          player2.yaw = -Math.PI * 0.75;
        }
        screamGiant.setFootScale(1);
        screamGiant.root.scale.setScalar(1.68);
        clearScreamCraters();
        pisotonShadowGroup.visible = false;
        slappedMaskSprite.visible = false;
        const isP1Scream = Boolean(info.playerIsScream);
        if (isP1Scream) {
          player.x = SOCCER_FIELD.cx;
          player.z = SOCCER_FIELD.cz;
          player.yaw = 0;
          nubelle.root.visible = false;
          if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
            player2.x = SOCCER_FIELD.cx + 7.5;
            player2.z = SOCCER_FIELD.cz + 6.5;
            player2.y = 0;
          }
        } else {
          nubelle.root.visible = true;
        }
        miniScreamRef.current = {
          active: true,
          phase: 'countdown',
          countdown: 3,
          footTier: 0,
          growTimer: 0,
          giantX: SOCCER_FIELD.cx,
          giantZ: SOCCER_FIELD.cz,
          giantYaw: 0,
          targetGiantX: SOCCER_FIELD.cx,
          targetGiantZ: SOCCER_FIELD.cz,
          targetGiantYaw: 0,
          targetFootTier: 0,
          giantMoving: false,
          p1Stomps: 0,
          p2Stomps: 0,
          p1Invuln: 0,
          p2Invuln: 0,
          opponentId: info.opponentId || 'local-p2',
          opponentName: info.opponentName,
          isLocal: info.isLocal,
          autoInvitedOnline: !info.isLocal,
          playerIsScream: isP1Scream,
          survivorHp: 100,
          timeLeft: 60,
          pisotonPhase: 'none',
          pisotonTimer: 0,
          pisotonCd: 0,
          pisotonTargetX: SOCCER_FIELD.cx,
          pisotonTargetZ: SOCCER_FIELD.cz,
          mimicActive: false,
          leapCd: 0,
          leapTimer: 0,
          leapVx: 0,
          leapVz: 0,
          survivorMaskTimer: 0,
          stunTimer: 0,
          stunCharges: 0,
          giantTomatoes: 0,
          craters: [],
        };
        screamTomatoProj.active = false;
        screamTomatoProjGroup.visible = false;
        screamStunHalo.visible = false;
        screamStunOrbs.forEach((o) => {
          o.respawnTimer = 0;
          o.group.visible = true;
        });
        screamSparkles.forEach((s) => {
          s.respawnTimer = 0;
          s.group.visible = true;
        });
        setMiniScreamWinner(null);
        setTalkModalTarget(null);
        setMiniScreamHud({
          active: true,
          phase: 'countdown',
          countdown: 3,
          footTier: 0,
          nextGrowSec: 10,
          p1Stomps: 0,
          p2Stomps: 0,
          opponentName: info.opponentName,
          playerIsScream: isP1Scream,
          survivorHp: 100,
          timeLeft: 60,
          pisotonCd: 0,
          pisotonPhase: 'none',
          pisotonBanner: false,
          mimicActive: false,
          leapCd: 0,
          stunCharges: 0,
          giantTomatoes: 0,
          screamStunned: false,
          nearSparkle: false,
        });
        retroAudio.playCountdownBeep(
          false,
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        showToast(
          isP1Scream
            ? `👻 ¡Eres El Scream! Usa Pisotón y Mímica para atrapar a ${info.opponentName}`
            : `👻 ¡Míniminijuego vs ${info.opponentName}! ¡Esquiva al Scream gigante!`
        );
      }

      // Start Equilibrion (Volcán y Cadena — isolated arena)
      if (equilibrionStartQueueRef.current) {
        const info = equilibrionStartQueueRef.current;
        equilibrionStartQueueRef.current = null;
        manzanotasRef.current.active = false;
        duelRef.current.active = false;
        jumpRopeRef.current.active = false;
        kartRaceRef.current.active = false;
        findRabbitRef.current.active = false;
        floorLavaRef.current.active = false;
        miniScreamRef.current.active = false;
        tagRef.current.active = false;
        tomatoSoccerRef.current.active = false;
        clearScreamCraters();
        nubelle.root.visible = true;
        const startPos = world.equilibrion.getStartPos();
        player.sittingOn = null;
        player.preSitPos = null;
        player.slideAnim = null;
        player.x = startPos.x - 1.2;
        player.y = startPos.y;
        player.z = startPos.z;
        player.vy = 0;
        player.grounded = true;
        player.yaw = 0;
        camState.yaw = Math.PI;
        if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
          player2.sittingOn = null;
          player2.preSitPos = null;
          player2.slideAnim = null;
          player2.x = startPos.x + 1.2;
          player2.y = startPos.y;
          player2.z = startPos.z;
          player2.vy = 0;
          player2.grounded = true;
          player2.yaw = 0;
        }
        world.equilibrion.resetPowerUps();
        world.equilibrion.setRetroMode(false);
        const eqBotCount = info.isLocal
          ? isLocalSplit
            ? Math.min(2, parkBotCountRef.current)
            : soloAiActiveRef.current
              ? Math.min(2, Math.max(1, parkBotCountRef.current))
              : 0
          : Math.min(2, parkBotCountRef.current);
        const initBots = parkBots.slice(0, eqBotCount).map((b, bi) => ({
          active: true,
          name: b.name,
          x: startPos.x + (bi === 0 ? 1.6 : -1.6),
          y: startPos.y,
          z: startPos.z,
          vy: 0,
          grounded: true,
          yaw: 0,
          falls: 0,
          progressPct: 0,
          speedMult: bi === 0 ? 0.92 : 0.84,
          waitTimer: 0,
        }));
        parkBots.forEach((b, bi) => {
          const ab = initBots[bi];
          b.rig.root.visible = Boolean(ab);
          if (ab) {
            b.rig.root.position.set(ab.x, ab.y, ab.z);
            b.rig.root.rotation.set(0, 0, 0);
          }
        });
        equilibrionRef.current = {
          active: true,
          phase: 'countdown',
          countdown: info.countdownSec ?? 3,
          falls: 0,
          p1Zone: 'bank',
          opponentId: info.opponentId || '',
          opponentName: info.opponentName,
          participantIds: info.participantIds || [],
          participantNames: info.participantNames || {},
          remoteProgress: {},
          remoteFalls: {},
          autoInvitedOnline: !info.isLocal,
          netSyncAccum: 0,
          finishSent: false,
          isLocal: info.isLocal,
          retro2dTimer: 0,
          bots: initBots,
        };
        lastEqHudKey = '';
        setEquilibrionWinner(null);
        setEquilibrionHud({
          active: true,
          phase: 'countdown',
          countdown: Math.ceil(info.countdownSec ?? 3),
          zone: 'bank',
          progressPct: 0,
          falls: 0,
          opponentName: info.opponentName,
          retro2dSec: 0,
          isLocal: info.isLocal,
          standings: [],
        });
        retroAudio.playCountdownBeep(
          false,
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        showToast('🌋⛓️ ¡Equilibrion! Cruza la cadena del volcán hasta la corona');
      }

      // Start Las Traes Minigame
      if (tagStartQueueRef.current) {
        const info = tagStartQueueRef.current;
        tagStartQueueRef.current = null;
        manzanotasRef.current.active = false;
        duelRef.current.active = false;
        jumpRopeRef.current.active = false;
        kartRaceRef.current.active = false;
        findRabbitRef.current.active = false;
        floorLavaRef.current.active = false;
        miniScreamRef.current.active = false;
        world.setSoccerArenaMode('grass');
        clearTomatoPuddles();

        player.sittingOn = null;
        player.preSitPos = null;
        player.slideAnim = null;
        nubelle.bodyGroup.rotation.set(0, 0, 0);
        player.x = -18;
        player.z = 3;
        player.y = 0;
        player.vy = 0;
        player.yaw = Math.PI / 2;
        if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
          player2.sittingOn = null;
          player2.preSitPos = null;
          player2.slideAnim = null;
          p2Rig.bodyGroup.rotation.set(0, 0, 0);
          player2.x = -8;
          player2.z = 3;
          player2.y = 0;
          player2.vy = 0;
          player2.yaw = -Math.PI / 2;
        }
        const p1StartsIt = info.challengerIsIt ?? true;
        const selfId = onlineClient?.selfId || 'local-p1';
        const oppId = info.opponentId || 'local-p2';
        const itId = info.isLocal
          ? p1StartsIt
            ? 'local-p1'
            : 'local-p2'
          : p1StartsIt
            ? selfId
            : oppId;
        const itName = p1StartsIt ? sessionConfig.p1Name : info.opponentName;
        const initRemoteRb: Record<string, number> = {};
        if (!info.isLocal && !p1StartsIt && oppId) {
          initRemoteRb[oppId] = 4.0;
        }
        tagRef.current = {
          active: true,
          timeLeft: 60,
          p1IsIt: p1StartsIt,
          itPlayerId: itId,
          itName,
          opponentId: oppId,
          opponentName: info.opponentName,
          isLocal: info.isLocal,
          autoInvitedOnline: !info.isLocal,
          swapGraceTimer: 1.0,
          p1ReachTimer: 0,
          p2ReachTimer: 0,
          p1DashTimer: 0,
          p1DashCd: 0,
          p2DashTimer: 0,
          p2DashCd: 0,
          p1HandCd: 0,
          p2HandCd: 0,
          p1SlowTimer: 0,
          p2SlowTimer: 0,
          p1RainbowTimer: p1StartsIt ? 4.0 : 0,
          p2RainbowTimer: info.isLocal && !p1StartsIt ? 4.0 : 0,
          remoteRainbowTimers: initRemoteRb,
        };
        tagDashQueueRef.current = [];
        tagHandQueueRef.current = [];
        setTagWinner(null);
        setTalkModalTarget(null);
        setTagHud({
          active: true,
          timeLeft: 60,
          p1IsIt: p1StartsIt,
          itName,
          p1DashCd: 0,
          p1DashActive: false,
          p1HandCd: 0,
          p2DashCd: 0,
          p2DashActive: false,
          p2HandCd: 0,
          p1Slowed: false,
          p2Slowed: false,
          opponentName: info.opponentName,
        });
        retroAudio.playDuelStart(
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        showToast(
          p1StartsIt
            ? '🖐️ ¡Las Traes (60s)! Toca a tu rival o estira la Manota para jalarlo y frenarlo 1s'
            : '🏃 ¡Las Traes (60s)! ¡Huye y usa ⚡ Acelerar para escapar!'
        );
      }

      // Tick Las Traes Minigame
      if (tagRef.current.active) {
        const tr = tagRef.current;
        tr.timeLeft = Math.max(0, tr.timeLeft - delta);
        if (tr.swapGraceTimer > 0) tr.swapGraceTimer = Math.max(0, tr.swapGraceTimer - delta);
        if (tr.p1ReachTimer > 0) tr.p1ReachTimer = Math.max(0, tr.p1ReachTimer - delta);
        if (tr.p2ReachTimer > 0) tr.p2ReachTimer = Math.max(0, tr.p2ReachTimer - delta);
        if (tr.p1DashTimer > 0) tr.p1DashTimer = Math.max(0, tr.p1DashTimer - delta);
        if (tr.p1DashCd > 0) tr.p1DashCd = Math.max(0, tr.p1DashCd - delta);
        if (tr.p2DashTimer > 0) tr.p2DashTimer = Math.max(0, tr.p2DashTimer - delta);
        if (tr.p2DashCd > 0) tr.p2DashCd = Math.max(0, tr.p2DashCd - delta);
        if (tr.p1HandCd > 0) tr.p1HandCd = Math.max(0, tr.p1HandCd - delta);
        if (tr.p2HandCd > 0) tr.p2HandCd = Math.max(0, tr.p2HandCd - delta);
        if (tr.p1SlowTimer > 0) tr.p1SlowTimer = Math.max(0, tr.p1SlowTimer - delta);
        if (tr.p2SlowTimer > 0) tr.p2SlowTimer = Math.max(0, tr.p2SlowTimer - delta);
        if (tr.p1RainbowTimer > 0) tr.p1RainbowTimer = Math.max(0, tr.p1RainbowTimer - delta);
        if (tr.p2RainbowTimer > 0) tr.p2RainbowTimer = Math.max(0, tr.p2RainbowTimer - delta);
        for (const rid of Object.keys(tr.remoteRainbowTimers)) {
          if (tr.remoteRainbowTimers[rid] > 0) {
            tr.remoteRainbowTimers[rid] = Math.max(0, tr.remoteRainbowTimers[rid] - delta);
          }
        }

        // Dash rainbow sparks
        if (tr.p1DashTimer > 0 && Math.random() < 0.45) {
          spawnRainbowTrail(
            player.x + (Math.random() - 0.5) * 0.5,
            player.y + 0.5 + Math.random() * 0.5,
            player.z + (Math.random() - 0.5) * 0.5,
            Math.floor(Math.random() * 6),
            0,
            1.1,
            0,
            0.35
          );
        }
        if (isLocalSplit && tr.p2DashTimer > 0 && Math.random() < 0.45) {
          spawnRainbowTrail(
            player2.x + (Math.random() - 0.5) * 0.5,
            player2.y + 0.5 + Math.random() * 0.5,
            player2.z + (Math.random() - 0.5) * 0.5,
            Math.floor(Math.random() * 6),
            0,
            1.1,
            0,
            0.35
          );
        }

        // Runner Speed Boost Power-Up (2s every 15s)
        while (tagDashQueueRef.current.length > 0) {
          const req = tagDashQueueRef.current.shift()!;
          const isRequesterIt = tr.isLocal ? (req.isP1 ? tr.p1IsIt : !tr.p1IsIt) : tr.p1IsIt;
          if (isRequesterIt) continue;
          if (req.isP1) {
            if (tr.p1DashCd > 0) continue;
            tr.p1DashTimer = 2.0;
            tr.p1DashCd = 15.0;
            for (let s = 0; s < 6; s++) {
              spawnRainbowTrail(
                player.x + (Math.random() - 0.5) * 0.7,
                player.y + 0.4 + Math.random() * 0.6,
                player.z + (Math.random() - 0.5) * 0.7,
                s,
                0,
                1.6,
                0,
                0.45
              );
            }
            retroAudio.playSpeedBoost(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 18);
            if (!tr.isLocal) onlineClient?.sendTagDash();
            showToast('⚡ ¡Turbo 2s activado!');
          } else if (isLocalSplit) {
            if (tr.p2DashCd > 0) continue;
            tr.p2DashTimer = 2.0;
            tr.p2DashCd = 15.0;
            for (let s = 0; s < 6; s++) {
              spawnRainbowTrail(
                player2.x + (Math.random() - 0.5) * 0.7,
                player2.y + 0.4 + Math.random() * 0.6,
                player2.z + (Math.random() - 0.5) * 0.7,
                s,
                0,
                1.6,
                0,
                0.45
              );
            }
            retroAudio.playSpeedBoost(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
        }

        // Chaser Giant Stretching Hand ("Manota" - jaloncito + detiene 1s al enemigo)
        while (tagHandQueueRef.current.length > 0) {
          const req = tagHandQueueRef.current.shift()!;
          const isRequesterIt = tr.isLocal ? (req.isP1 ? tr.p1IsIt : !tr.p1IsIt) : tr.p1IsIt;
          if (!isRequesterIt) continue;
          const thrower = req.isP1 || !(isLocalSplit || soloAiActiveRef.current) ? player : player2;
          const cd = req.isP1 ? tr.p1HandCd : tr.p2HandCd;
          if (cd > 0) continue;
          if (req.isP1) tr.p1HandCd = 4.5;
          else tr.p2HandCd = 4.5;

          let dirX = Math.sin(thrower.yaw);
          let dirZ = Math.cos(thrower.yaw);
          // Soft aim assist toward runner within reach cone
          let targetPos: { x: number; z: number } | null = null;
          if (tr.isLocal && (isLocalSplit || soloAiActiveRef.current)) {
            const runner = req.isP1 ? player2 : player;
            targetPos = { x: runner.x, z: runner.z };
          } else if (!tr.isLocal) {
            const opp = remotePlayers.get(tr.opponentId);
            if (opp) targetPos = { x: opp.renderX, z: opp.renderZ };
          }
          if (targetPos) {
            const dx = targetPos.x - thrower.x;
            const dz = targetPos.z - thrower.z;
            const d = Math.hypot(dx, dz);
            if (d > 0.5 && d < 10.5) {
              const nx = dx / d;
              const nz = dz / d;
              if (nx * dirX + nz * dirZ > 0.72) {
                dirX = nx;
                dirZ = nz;
              }
            }
          }
          const hy = thrower.y + 0.95;
          const hYaw = Math.atan2(dirX, dirZ);
          spawnTagHand(thrower.x, hy, thrower.z, hYaw, req.isP1, false);
          retroAudio.playRainbowThrow(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
          triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 18);
          if (!tr.isLocal && req.isP1) {
            onlineClient?.sendTagHandPull(
              thrower.x,
              hy,
              thrower.z,
              hYaw,
              thrower.x + dirX * 8.6,
              thrower.z + dirZ * 8.6
            );
          }
        }

        // Reach arm forward & Touch-to-Swap Rainbow Coloring
        if (tr.isLocal && (isLocalSplit || soloAiActiveRef.current) && p2Rig) {
          const chaser = tr.p1IsIt ? player : player2;
          const runner = tr.p1IsIt ? player2 : player;
          const d = Math.hypot(runner.x - chaser.x, runner.z - chaser.z);
          const dy = Math.abs(runner.y - chaser.y);
          if (tr.swapGraceTimer <= 0) {
            if (d <= 2.35 && dy <= 1.9) {
              if (tr.p1IsIt) tr.p1ReachTimer = 0.25;
              else tr.p2ReachTimer = 0.25;
            }
            if (d <= 1.45 && dy <= 1.65) {
              tr.p1IsIt = !tr.p1IsIt;
              tr.swapGraceTimer = 1.65;
              tr.itPlayerId = tr.p1IsIt ? 'local-p1' : 'local-p2';
              tr.itName = tr.p1IsIt ? sessionConfig.p1Name : sessionConfig.p2Name;
              if (tr.p1IsIt) tr.p1RainbowTimer = 5.0;
              else tr.p2RainbowTimer = 5.0;
              for (let r = 0; r < 10; r++) {
                spawnRainbowTrail(
                  runner.x + (Math.random() - 0.5) * 0.9,
                  runner.y + 0.7 + Math.random() * 0.9,
                  runner.z + (Math.random() - 0.5) * 0.9,
                  r,
                  (Math.random() - 0.5) * 3.5,
                  2.4,
                  (Math.random() - 0.5) * 3.5,
                  0.65
                );
              }
              retroAudio.playTagTouch(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 30);
              showToast(`🌈 ¡Tocaron a ${tr.itName}! ¡Ahora las trae en arcoíris!`);
            }
          }

          if (tr.timeLeft <= 0) {
            const p1Won = !tr.p1IsIt;
            const wName = p1Won ? sessionConfig.p1Name : sessionConfig.p2Name;
            tr.active = false;
            nubelle.setRainbowHue?.(0, 0);
            p2Rig.setRainbowHue?.(0, 0);
            setTagHud((prev) => ({ ...prev, active: false }));
            setTagWinner({
              winnerName: wName,
              iWon: p1Won,
              opponentId: 'local-p2',
              opponentName: tr.opponentName,
              isLocal: true,
            });
            if (p1Won) {
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
              retroAudio.playSuccess(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
            } else {
              retroAudio.playFail(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
            }
            showToast(`🏆 ¡Tiempo! ¡${wName} ganó Las Traes!`);
          }
        } else if (!tr.isLocal && isOnline) {
          const opp = remotePlayers.get(tr.opponentId);
          if (opp && tr.p1IsIt && tr.swapGraceTimer <= 0) {
            const d = Math.hypot(opp.renderX - player.x, opp.renderZ - player.z);
            const dy = Math.abs(opp.renderY - player.y);
            if (d <= 2.35 && dy <= 1.9) {
              tr.p1ReachTimer = 0.25;
            }
            if (d <= 1.45 && dy <= 1.65) {
              tr.swapGraceTimer = 1.65;
              onlineClient?.sendTagHit(tr.opponentId);
              retroAudio.playTagTouch(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
            }
          }
        }
      }

      // Start Fútbol Tomate 2v2 Minigame
      if (soccerStartQueueRef.current) {
        const info = soccerStartQueueRef.current;
        soccerStartQueueRef.current = null;
        duelRef.current.active = false;
        manzanotasRef.current.active = false;
        jumpRopeRef.current.active = false;
        kartRaceRef.current.active = false;
        findRabbitRef.current.active = false;
        floorLavaRef.current.active = false;
        miniScreamRef.current.active = false;
        tagRef.current.active = false;
        world.setSoccerArenaMode('grass');
        clearTomatoPuddles();

        const selfId = onlineClient?.selfId || 'local-p1';
        let teamAIds: string[] = [];
        let teamBIds: string[] = [];
        let namesMap: Record<string, string> = {};
        if (info.isSolo) {
          teamAIds = ['local-p1'];
          teamBIds = [];
          namesMap = { 'local-p1': sessionConfig.p1Name };
        } else if (info.isLocal) {
          teamAIds = ['local-p1'];
          teamBIds = ['local-p2'];
          namesMap = {
            'local-p1': sessionConfig.p1Name,
            'local-p2': sessionConfig.p2Name,
          };
        } else {
          teamAIds = info.teamAIds?.slice() || [selfId];
          teamBIds = info.teamBIds?.slice() || [];
          namesMap = { ...(info.names || {}) };
        }
        const p1Team: 'A' | 'B' =
          !info.isLocal && !info.isSolo && teamBIds.includes(selfId) ? 'B' : 'A';

        player.sittingOn = null;
        player.preSitPos = null;
        player.slideAnim = null;
        nubelle.bodyGroup.rotation.set(0, 0, 0);
        const aIdx = Math.max(0, teamAIds.indexOf(selfId));
        const bIdx = Math.max(0, teamBIds.indexOf(selfId));
        const socHalfW = SOCCER_FIELD.width / 2;
        const socHalfD = SOCCER_FIELD.depth / 2;
        const goalHalf = 4.2;

        if (p1Team === 'A') {
          player.x = SOCCER_FIELD.cx - 12.0;
          player.z = SOCCER_FIELD.cz + (aIdx === 0 ? -4.5 : 4.5);
          player.yaw = Math.PI / 2;
        } else {
          player.x = SOCCER_FIELD.cx + 12.0;
          player.z = SOCCER_FIELD.cz + (bIdx === 0 ? -4.5 : 4.5);
          player.yaw = -Math.PI / 2;
        }
        player.y = 0;
        player.vy = 0;

        if (isLocalSplit && p2Rig) {
          player2.sittingOn = null;
          player2.preSitPos = null;
          player2.slideAnim = null;
          p2Rig.bodyGroup.rotation.set(0, 0, 0);
          player2.x = SOCCER_FIELD.cx + 12.0;
          player2.z = SOCCER_FIELD.cz - 4.5;
          player2.y = 0;
          player2.vy = 0;
          player2.yaw = -Math.PI / 2;
        }

        // Activate dedicated Goalkeepers ("porteros") when < 4 humans
        const needBotA = teamAIds.length < 2;
        const needBotB1 = teamBIds.length < 2;
        const needBotB2 = teamBIds.length < 1;
        soccerBots.forEach((sb) => {
          sb.passCooldown = 0.5;
          sb.kickTimer = 0;
          sb.moving = false;
          sb.sprint = false;
          if (sb.id === 'bot-a') {
            sb.active = needBotA;
            sb.x = SOCCER_FIELD.cx - (socHalfW - 2.6);
            sb.z = SOCCER_FIELD.cz;
            sb.yaw = Math.PI / 2;
          } else if (sb.id === 'bot-b1') {
            sb.active = needBotB1;
            sb.x = SOCCER_FIELD.cx + (socHalfW - 2.6);
            sb.z = SOCCER_FIELD.cz;
            sb.yaw = -Math.PI / 2;
          } else {
            sb.active = needBotB2;
            sb.x = SOCCER_FIELD.cx + 10.5;
            sb.z = SOCCER_FIELD.cz - 6.0;
            sb.yaw = -Math.PI / 2;
          }
          sb.rig.root.visible = sb.active;
          sb.rig.root.position.set(sb.x, 0, sb.z);
          sb.rig.root.rotation.y = sb.yaw;
        });

        tomatoSoccerRef.current = {
          active: true,
          isLocal: info.isLocal,
          isSolo: info.isSolo,
          autoInvitedOnline: !info.isLocal && !info.isSolo,
          teamAIds,
          teamBIds,
          names: namesMap,
          p1Team,
          scoreA: 0,
          scoreB: 0,
          targetGoals: 10,
          goalResetTimer: 0.7,
          ballX: SOCCER_FIELD.cx,
          ballY: 0.52,
          ballZ: SOCCER_FIELD.cz,
          ballRenderX: SOCCER_FIELD.cx,
          ballRenderY: 0.52,
          ballRenderZ: SOCCER_FIELD.cz,
          ballVx: 0,
          ballVy: 0,
          ballVz: 0,
          ballOwnerId: '',
          ballLastHumanName: sessionConfig.p1Name,
          ballLastTouchedByBot: false,
          ballUltimateShot: false,
          p1SprintTimer: 0,
          p1SprintCd: 0,
          p2SprintTimer: 0,
          p2SprintCd: 0,
          p1SlideTimer: 0,
          p1SlideCd: 0,
          p2SlideTimer: 0,
          p2SlideCd: 0,
          p1StealCd: 0,
          p2StealCd: 0,
          p1StunTimer: 0,
          p2StunTimer: 0,
          p1KickTimer: 0,
          p2KickTimer: 0,
          ballKickLockTimer: 0,
          ballLocalDribbleHold: 0,
          ballTouchSyncAccum: 0,
          aiDecisionTimer: 0,
          opponentId: info.opponentId || '',
          opponentName: info.opponentName || 'Equipo B',
        };
        soccerSprintQueueRef.current = [];
        soccerPassQueueRef.current = [];
        soccerShootQueueRef.current = [];
        soccerSlideQueueRef.current = [];
        soccerStealQueueRef.current = [];
        setTomatoSoccerWinner(null);
        setTalkModalTarget(null);
        const tANames = [
          ...teamAIds.map((id) => namesMap[id] || 'Jugador'),
          ...(needBotA ? ['Portero A'] : []),
        ].join(' + ');
        const tBNames = [
          ...teamBIds.map((id) => namesMap[id] || 'Rival'),
          ...(needBotB1 ? ['Portero B'] : []),
          ...(needBotB2 ? ['IA B2'] : []),
        ].join(' + ');
        setTomatoSoccerHud({
          active: true,
          scoreA: 0,
          scoreB: 0,
          targetGoals: 10,
          p1Team,
          ultimateA: false,
          ultimateB: false,
          p1SprintCd: 0,
          p1SprintActive: false,
          p2SprintCd: 0,
          p2SprintActive: false,
          p1SlideCd: 0,
          p1SlideActive: false,
          p2SlideCd: 0,
          p2SlideActive: false,
          p1StealCd: 0,
          p2StealCd: 0,
          teamANames: tANames,
          teamBNames: tBNames,
        });
        retroAudio.playDuelStart(
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        showToast(
          '⚽🍅 ¡Fútbol Tomate 2v2 en Cancha Gigante! Porteros IA activos · Meta: 10 goles'
        );
      }

      // Tick Fútbol Tomate 2v2 Minigame
      const sr = tomatoSoccerRef.current;
      if (sr.active) {
        const socHalfW = SOCCER_FIELD.width / 2;
        const socHalfD = SOCCER_FIELD.depth / 2;
        const goalHalf = 4.2;

        soccerBallGroup.visible = true;
        if (sr.goalResetTimer > 0) sr.goalResetTimer = Math.max(0, sr.goalResetTimer - delta);
        if (sr.p1SprintTimer > 0) sr.p1SprintTimer = Math.max(0, sr.p1SprintTimer - delta);
        if (sr.p1SprintCd > 0) sr.p1SprintCd = Math.max(0, sr.p1SprintCd - delta);
        if (sr.p2SprintTimer > 0) sr.p2SprintTimer = Math.max(0, sr.p2SprintTimer - delta);
        if (sr.p2SprintCd > 0) sr.p2SprintCd = Math.max(0, sr.p2SprintCd - delta);
        if (sr.p1SlideTimer > 0) sr.p1SlideTimer = Math.max(0, sr.p1SlideTimer - delta);
        if (sr.p1SlideCd > 0) sr.p1SlideCd = Math.max(0, sr.p1SlideCd - delta);
        if (sr.p2SlideTimer > 0) sr.p2SlideTimer = Math.max(0, sr.p2SlideTimer - delta);
        if (sr.p2SlideCd > 0) sr.p2SlideCd = Math.max(0, sr.p2SlideCd - delta);
        if (sr.p1StealCd > 0) sr.p1StealCd = Math.max(0, sr.p1StealCd - delta);
        if (sr.p2StealCd > 0) sr.p2StealCd = Math.max(0, sr.p2StealCd - delta);
        if (sr.p1StunTimer > 0) sr.p1StunTimer = Math.max(0, sr.p1StunTimer - delta);
        if (sr.p2StunTimer > 0) sr.p2StunTimer = Math.max(0, sr.p2StunTimer - delta);
        if (sr.p1KickTimer > 0) sr.p1KickTimer = Math.max(0, sr.p1KickTimer - delta);
        if (sr.p2KickTimer > 0) sr.p2KickTimer = Math.max(0, sr.p2KickTimer - delta);
        if (sr.ballKickLockTimer > 0) sr.ballKickLockTimer = Math.max(0, sr.ballKickLockTimer - delta);
        if (sr.ballLocalDribbleHold > 0) sr.ballLocalDribbleHold = Math.max(0, sr.ballLocalDribbleHold - delta);

        // Sprint queue
        while (soccerSprintQueueRef.current.length > 0) {
          const ev = soccerSprintQueueRef.current.shift()!;
          if (ev.isP1) {
            if (sr.p1SprintCd <= 0 && sr.p1StunTimer <= 0) {
              sr.p1SprintTimer = 2.6;
              sr.p1SprintCd = 6.0;
              retroAudio.playSpeedBoost(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 18);
            }
          } else if (isLocalSplit && sr.p2SprintCd <= 0 && sr.p2StunTimer <= 0) {
            sr.p2SprintTimer = 2.6;
            sr.p2SprintCd = 6.0;
            retroAudio.playSpeedBoost(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
        }

        // Slide Tackle (Barrida) queue
        while (soccerSlideQueueRef.current.length > 0) {
          const ev = soccerSlideQueueRef.current.shift()!;
          if (!sr.isLocal && !ev.isP1) continue;
          const actor = ev.isP1 || !isLocalSplit ? player : player2;
          const cd = ev.isP1 ? sr.p1SlideCd : sr.p2SlideCd;
          const stun = ev.isP1 ? sr.p1StunTimer : sr.p2StunTimer;
          if (cd > 0 || stun > 0) continue;
          if (ev.isP1) {
            sr.p1SlideTimer = 0.48;
            sr.p1SlideCd = 4.5;
          } else {
            sr.p2SlideTimer = 0.48;
            sr.p2SlideCd = 4.5;
          }
          const fx = Math.sin(actor.yaw);
          const fz = Math.cos(actor.yaw);
          actor.knockVx = fx * 22.0;
          actor.knockVz = fz * 22.0;
          retroAudio.playSillyBoing(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
          if (ev.isP1) {
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
          }
        }

        // Continuous slide tackle hit & ball strip check while sliding
        const applySlideTackleCheck = (isP1Actor: boolean) => {
          const slideT = isP1Actor ? sr.p1SlideTimer : sr.p2SlideTimer;
          if (slideT <= 0 || sr.goalResetTimer > 0) return;
          const actor = isP1Actor ? player : player2;
          const actorId = isP1Actor ? onlineClient?.selfId || 'local-p1' : 'local-p2';
          const actorName = isP1Actor ? sessionConfig.p1Name : sessionConfig.p2Name;
          const fx = Math.sin(actor.yaw);
          const fz = Math.cos(actor.yaw);
          const dBall = Math.hypot(sr.ballX - actor.x, sr.ballZ - actor.z);
          if (dBall <= 2.95 && sr.ballOwnerId !== actorId) {
            sr.ballOwnerId = actorId;
            sr.ballLastHumanName = actorName;
            sr.ballLastTouchedByBot = false;
            sr.ballUltimateShot = false;
            sr.ballX = actor.x + fx * 1.15;
            sr.ballZ = actor.z + fz * 1.15;
            sr.ballVx = fx * 10.5;
            sr.ballVz = fz * 10.5;
            sr.ballVy = 1.6;
            sr.ballKickLockTimer = 0.16;
            sr.ballLocalDribbleHold = 0.35;
            if (!sr.isLocal && !sr.isSolo && isOnline) {
              onlineClient?.sendSoccerBall({
                x: sr.ballX,
                y: sr.ballY,
                z: sr.ballZ,
                vx: sr.ballVx,
                vy: sr.ballVy,
                vz: sr.ballVz,
                ownerId: actorId,
                ultimateShot: false,
              });
            }
            if (isP1Actor) {
              showToast('💥 ¡Barrida! Robaste el balón');
              triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 28);
            }
          }
          if (isLocalSplit) {
            const rival = isP1Actor ? player2 : player;
            const dRival = Math.hypot(rival.x - actor.x, rival.z - actor.z);
            const rivalStun = isP1Actor ? sr.p2StunTimer : sr.p1StunTimer;
            if (dRival <= 2.35 && rivalStun <= 0.1) {
              if (isP1Actor) sr.p2StunTimer = 0.85;
              else sr.p1StunTimer = 0.85;
              rival.knockVx = fx * 8.5;
              rival.knockVz = fz * 8.5;
              rival.hurtTimer = 0.35;
              retroAudio.playRainbowThrow(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`💥 ¡${actorName} hizo barrida!`);
            }
          }
        };
        applySlideTackleCheck(true);
        if (isLocalSplit) applySlideTackleCheck(false);

        // Steal / Dispossess (Quitar balón) queue
        while (soccerStealQueueRef.current.length > 0) {
          const ev = soccerStealQueueRef.current.shift()!;
          if (!sr.isLocal && !ev.isP1) continue;
          const isP1Actor = ev.isP1 || !isLocalSplit;
          const cd = isP1Actor ? sr.p1StealCd : sr.p2StealCd;
          const stun = isP1Actor ? sr.p1StunTimer : sr.p2StunTimer;
          if (cd > 0 || stun > 0 || sr.goalResetTimer > 0) continue;
          const actor = isP1Actor ? player : player2;
          const actorId = isP1Actor ? onlineClient?.selfId || 'local-p1' : 'local-p2';
          const actorName = isP1Actor ? sessionConfig.p1Name : sessionConfig.p2Name;
          if (isP1Actor) {
            sr.p1StealCd = 1.5;
            sr.p1KickTimer = 0.24;
          } else {
            sr.p2StealCd = 1.5;
            sr.p2KickTimer = 0.24;
          }
          const fx = Math.sin(actor.yaw);
          const fz = Math.cos(actor.yaw);
          actor.knockVx = fx * 8.0;
          actor.knockVz = fz * 8.0;
          const dBall = Math.hypot(sr.ballX - actor.x, sr.ballZ - actor.z);
          if (dBall <= 3.35) {
            sr.ballOwnerId = actorId;
            sr.ballLastHumanName = actorName;
            sr.ballLastTouchedByBot = false;
            sr.ballUltimateShot = false;
            sr.ballX = actor.x + fx * 1.05;
            sr.ballZ = actor.z + fz * 1.05;
            sr.ballVx = fx * 8.5;
            sr.ballVz = fz * 8.5;
            sr.ballVy = 0.9;
            sr.ballKickLockTimer = 0.14;
            sr.ballLocalDribbleHold = 0.35;
            if (isLocalSplit) {
              const rival = isP1Actor ? player2 : player;
              if (Math.hypot(rival.x - sr.ballX, rival.z - sr.ballZ) <= 2.6) {
                if (isP1Actor) sr.p2StunTimer = 0.45;
                else sr.p1StunTimer = 0.45;
                rival.knockVx = -fx * 4.5;
                rival.knockVz = -fz * 4.5;
              }
            }
            if (!sr.isLocal && !sr.isSolo && isOnline) {
              onlineClient?.sendSoccerBall({
                x: sr.ballX,
                y: sr.ballY,
                z: sr.ballZ,
                vx: sr.ballVx,
                vy: sr.ballVy,
                vz: sr.ballVz,
                ownerId: actorId,
                ultimateShot: false,
              });
            }
            retroAudio.playRainbowThrow(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            if (isP1Actor) {
              triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 20);
              showToast('🦶 ¡Balón quitado!');
            }
          }
        }

        const kickBallImmediate = (
          vx: number,
          vy: number,
          vz: number,
          ownerId: string,
          ultimateShot: boolean,
          spin = 0
        ) => {
          sr.ballVx = vx;
          sr.ballVy = vy;
          sr.ballVz = vz;
          sr.ballSpin = spin;
          sr.ballOwnerId = ownerId;
          sr.ballUltimateShot = ultimateShot;
          sr.ballKickLockTimer = 0.28;
          if (!sr.isLocal && !sr.isSolo && isOnline) {
            onlineClient?.sendSoccerBall({
              x: sr.ballX,
              y: sr.ballY,
              z: sr.ballZ,
              vx,
              vy,
              vz,
              ownerId,
              ultimateShot,
            });
          }
        };

        // Cross Pass queue (Pase Cruzado toward teammate)
        while (soccerPassQueueRef.current.length > 0) {
          const ev = soccerPassQueueRef.current.shift()!;
          const actor = ev.isP1 || !isLocalSplit ? player : player2;
          const actorTeam: 'A' | 'B' =
            sr.isLocal && !ev.isP1 ? 'B' : sr.p1Team;
          const actorName =
            ev.isP1 || !isLocalSplit ? sessionConfig.p1Name : sessionConfig.p2Name;
          const dBall = Math.hypot(sr.ballX - actor.x, sr.ballZ - actor.z);
          if (dBall <= 3.8 && sr.goalResetTimer <= 0) {
            if (ev.isP1) sr.p1KickTimer = 0.28;
            else sr.p2KickTimer = 0.28;
            let tx = actor.x + (actorTeam === 'A' ? 12 : -12);
            let tz =
              actor.z < SOCCER_FIELD.cz
                ? SOCCER_FIELD.cz + 8.5
                : SOCCER_FIELD.cz - 8.5;
            let foundMate = false;
            if (!sr.isLocal && !sr.isSolo && isOnline) {
              const mateIds = actorTeam === 'A' ? sr.teamAIds : sr.teamBIds;
              for (const mid of mateIds) {
                if (mid === (onlineClient?.selfId || '')) continue;
                const mrp = remotePlayers.get(mid);
                if (mrp) {
                  tx = mrp.renderX + (actorTeam === 'A' ? 3.5 : -3.5);
                  tz = mrp.renderZ;
                  foundMate = true;
                  break;
                }
              }
            }
            if (!foundMate) {
              const mateBot = soccerBots.find(
                (sb) => sb.active && sb.team === actorTeam
              );
              if (mateBot) {
                tx = mateBot.x + (actorTeam === 'A' ? 3.5 : -3.5);
                tz = mateBot.z;
              }
            }
            const dx = tx - sr.ballX;
            const dz = tz - sr.ballZ;
            const dist = Math.max(0.5, Math.hypot(dx, dz));
            const passSpeed = Math.min(22.0, Math.max(13.0, dist * 1.05));
            sr.ballLastHumanName = actorName;
            sr.ballLastTouchedByBot = false;
            kickBallImmediate(
              (dx / dist) * passSpeed,
              4.3,
              (dz / dist) * passSpeed,
              ev.isP1 ? onlineClient?.selfId || 'local-p1' : 'local-p2',
              false
            );
            retroAudio.playRainbowThrow(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 16);
          }
        }

        // Direct Shot queue (Tiro Directo - 2x force + rainbow glow when score >= 6)
        while (soccerShootQueueRef.current.length > 0) {
          const ev = soccerShootQueueRef.current.shift()!;
          const actor = ev.isP1 || !isLocalSplit ? player : player2;
          const actorTeam: 'A' | 'B' =
            sr.isLocal && !ev.isP1 ? 'B' : sr.p1Team;
          const actorName =
            ev.isP1 || !isLocalSplit ? sessionConfig.p1Name : sessionConfig.p2Name;
          const dBall = Math.hypot(sr.ballX - actor.x, sr.ballZ - actor.z);
          if (dBall <= 3.8 && sr.goalResetTimer <= 0) {
            if (ev.isP1) sr.p1KickTimer = 0.28;
            else sr.p2KickTimer = 0.28;
            const teamScore = actorTeam === 'A' ? sr.scoreA : sr.scoreB;
            const hasUlt = teamScore >= 6;
            const targetGoalX =
              actorTeam === 'A'
                ? SOCCER_FIELD.cx + socHalfW + 1.0
                : SOCCER_FIELD.cx - (socHalfW + 1.0);
            const aimZ = THREE.MathUtils.clamp(
              SOCCER_FIELD.cz + Math.cos(actor.yaw) * 2.4,
              SOCCER_FIELD.cz - (goalHalf - 0.9),
              SOCCER_FIELD.cz + (goalHalf - 0.9)
            );
            const dx = targetGoalX - sr.ballX;
            const dz = aimZ - sr.ballZ;
            const dist = Math.max(0.5, Math.hypot(dx, dz));
            const shotSpeed = hasUlt ? 42.0 : 23.0;
            sr.ballLastHumanName = actorName;
            sr.ballLastTouchedByBot = false;
            // Always curve ("con chanfle") so shots bend past the diving goalkeeper
            sr.shotSpinFlip = -(sr.shotSpinFlip || 1);
            const curveDir =
              Math.abs(Math.sin(actor.yaw)) > 0.12
                ? Math.sign(Math.sin(actor.yaw))
                : sr.shotSpinFlip;
            const curveSpin = curveDir * (hasUlt ? 1.35 : 1.15);
            const nx = dx / dist;
            const nz = dz / dist;
            const initCurveOffset = curveDir * 0.22;
            const launchVx = (nx - nz * initCurveOffset) * shotSpeed;
            const launchVz = (nz + nx * initCurveOffset) * shotSpeed;
            kickBallImmediate(
              launchVx,
              hasUlt ? 2.8 : 4.2,
              launchVz,
              ev.isP1 ? onlineClient?.selfId || 'local-p1' : 'local-p2',
              hasUlt,
              curveSpin
            );
            if (hasUlt) {
              for (let ri = 0; ri < 10; ri++) {
                spawnRainbowTrail(
                  sr.ballX,
                  sr.ballY,
                  sr.ballZ,
                  ri,
                  (Math.random() - 0.5) * 3,
                  1.8 + Math.random() * 2,
                  (Math.random() - 0.5) * 3,
                  0.55
                );
              }
              retroAudio.playPowerup(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('🌈 ¡TIRO ULTIMATE ARCOÍRIS x2!');
            } else {
              retroAudio.playRainbowThrow(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
            }
            triggerAndroidHaptic(
              settingsRef.current.hapticsEnabled,
              hasUlt ? 34 : 20
            );
          }
        }

        const isBallHost =
          sr.isLocal || sr.isSolo || !isOnline || Boolean(onlineClient?.getIsHost());

        // Fluid dribble helper usable by P1, local P2, and online P2/P3/P4
        const applyDribbleAt = (
          id: string,
          ax: number,
          ay: number,
          az: number,
          ayaw: number,
          aMoving: boolean,
          name: string
        ): boolean => {
          if (sr.goalResetTimer > 0 || sr.ballKickLockTimer > 0) return false;
          const dx = sr.ballX - ax;
          const dz = sr.ballZ - az;
          const dist = Math.hypot(dx, dz);
          if (dist < 1.32 && Math.abs(sr.ballY - ay) < 1.65) {
            const fwdX = Math.sin(ayaw);
            const fwdZ = Math.cos(ayaw);
            const pocketX = ax + fwdX * 0.96;
            const pocketZ = az + fwdZ * 0.96;
            const pushSpd = aMoving ? 11.0 : 3.4;
            sr.ballX = THREE.MathUtils.damp(sr.ballX, pocketX, aMoving ? 17 : 10, delta);
            sr.ballZ = THREE.MathUtils.damp(sr.ballZ, pocketZ, aMoving ? 17 : 10, delta);
            sr.ballVx = THREE.MathUtils.damp(sr.ballVx, fwdX * pushSpd, 15, delta);
            sr.ballVz = THREE.MathUtils.damp(sr.ballVz, fwdZ * pushSpd, 15, delta);
            sr.ballVy = Math.max(sr.ballVy, aMoving ? 0.45 : 0);
            sr.ballOwnerId = id;
            sr.ballLastHumanName = name;
            sr.ballLastTouchedByBot = false;
            sr.ballUltimateShot = false;
            return true;
          }
          return false;
        };

        if (isBallHost) {
          if (sr.p1StunTimer <= 0) {
            applyDribbleAt(
              onlineClient?.selfId || 'local-p1',
              player.x,
              player.y,
              player.z,
              player.yaw,
              player.isMoving,
              sessionConfig.p1Name
            );
          }
          if (isLocalSplit && sr.p2StunTimer <= 0) {
            applyDribbleAt(
              'local-p2',
              player2.x,
              player2.y,
              player2.z,
              player2.yaw,
              player2.isMoving,
              sessionConfig.p2Name
            );
          }
          // Online Players 2, 3, and 4 also carry the ball smoothly at their feet on host simulation
          if (!sr.isLocal && !sr.isSolo && isOnline) {
            remotePlayers.forEach((rp, rid) => {
              if (sr.teamAIds.includes(rid) || sr.teamBIds.includes(rid)) {
                applyDribbleAt(
                  rid,
                  rp.renderX,
                  rp.renderY,
                  rp.renderZ,
                  rp.renderYaw,
                  rp.state.isMoving,
                  rp.state.name
                );
              }
            });
          }

          // Dedicated AI Goalkeepers ("porteros") when < 4 humans, plus Solo Support Bot (never scores goals)
          for (let i = 0; i < soccerBots.length; i++) {
            const bot = soccerBots[i];
            if (!bot.active) continue;
            if (bot.passCooldown > 0) {
              bot.passCooldown = Math.max(0, bot.passCooldown - delta);
            }
            if (bot.kickTimer > 0) {
              bot.kickTimer = Math.max(0, bot.kickTimer - delta);
            }
            const attackDir = bot.team === 'A' ? 1 : -1;
            const dBall = Math.hypot(sr.ballX - bot.x, sr.ballZ - bot.z);

            if (bot.role === 'gk') {
              if ((bot.diveTimer || 0) > 0) {
                bot.diveTimer = Math.max(0, (bot.diveTimer || 0) - delta);
                bot.z = THREE.MathUtils.clamp(
                  bot.z + (bot.diveDirZ || 1) * 7.8 * delta,
                  SOCCER_FIELD.cz - (goalHalf - 0.25),
                  SOCCER_FIELD.cz + (goalHalf - 0.25)
                );
                if (bot.diveTimer <= 0 && bot.diveOutcome === 'fall') {
                  bot.fallTimer = 1.05;
                }
              } else if ((bot.fallTimer || 0) > 0) {
                bot.fallTimer = Math.max(0, (bot.fallTimer || 0) - delta);
                bot.moving = false;
              } else {
                const goalLineX =
                  bot.team === 'A'
                    ? SOCCER_FIELD.cx - (socHalfW - 2.6)
                    : SOCCER_FIELD.cx + (socHalfW - 2.6);
                const ballInOwnHalf =
                  bot.team === 'A'
                    ? sr.ballX < SOCCER_FIELD.cx - 8.0
                    : sr.ballX > SOCCER_FIELD.cx + 8.0;
                const gkTargetX = ballInOwnHalf
                  ? goalLineX + attackDir * 1.8
                  : goalLineX;
                const gkTargetZ = THREE.MathUtils.clamp(
                  sr.ballZ,
                  SOCCER_FIELD.cz - (goalHalf - 0.55),
                  SOCCER_FIELD.cz + (goalHalf - 0.55)
                );

                const mdx = gkTargetX - bot.x;
                const mdz = gkTargetZ - bot.z;
                const mdist = Math.hypot(mdx, mdz);
                if (mdist > 0.16 && sr.goalResetTimer <= 0) {
                  const gkSpeed = 6.2;
                  bot.x = THREE.MathUtils.clamp(
                    bot.x + (mdx / mdist) * gkSpeed * delta,
                    SOCCER_FIELD.cx - (socHalfW - 1.2),
                    SOCCER_FIELD.cx + (socHalfW - 1.2)
                  );
                  bot.z = THREE.MathUtils.clamp(
                    bot.z + (mdz / mdist) * gkSpeed * delta,
                    SOCCER_FIELD.cz - (goalHalf - 0.3),
                    SOCCER_FIELD.cz + (goalHalf - 0.3)
                  );
                  bot.yaw = Math.atan2(sr.ballX - bot.x, sr.ballZ - bot.z);
                  bot.moving = true;
                } else {
                  bot.moving = false;
                  bot.yaw = Math.atan2(attackDir, 0);
                }

                // Trigger acrobatic dive on fast incoming shots
                const shotComingTowardKeeper =
                  bot.team === 'A' ? sr.ballVx < -8.5 : sr.ballVx > 8.5;
                if (
                  sr.goalResetTimer <= 0 &&
                  shotComingTowardKeeper &&
                  dBall <= 7.8 &&
                  bot.passCooldown <= 0
                ) {
                  const roll = Math.random();
                  bot.diveOutcome =
                    roll < 0.25 ? 'catch' : roll < 0.6 ? 'rebound' : 'fall';
                  bot.diveTimer = 0.52;
                  bot.diveDirZ = sr.ballZ >= bot.z ? 1 : -1;
                }
              }

              // Goalkeeper contact resolution: ~25% catch, ~35% rebound, ~40% fall flat
              if (
                sr.goalResetTimer <= 0 &&
                dBall <= 2.15 &&
                bot.passCooldown <= 0 &&
                (bot.fallTimer || 0) <= 0
              ) {
                const outcome =
                  bot.diveOutcome && bot.diveOutcome !== 'none'
                    ? bot.diveOutcome
                    : Math.random() < 0.25
                      ? 'catch'
                      : Math.random() < 0.58
                        ? 'rebound'
                        : 'fall';
                bot.diveOutcome = 'none';
                if (outcome === 'fall') {
                  bot.diveTimer = 0;
                  bot.fallTimer = 1.15;
                  bot.passCooldown = 1.25;
                  showToast('🤸 ¡El portero se cayó intentando atajar!');
                } else if (outcome === 'rebound') {
                  bot.diveTimer = 0;
                  bot.fallTimer = 0.6;
                  bot.passCooldown = 1.05;
                  bot.kickTimer = 0.28;
                  sr.ballKickLockTimer = 0.22;
                  sr.ballVx = attackDir * (10.5 + Math.random() * 5.0);
                  sr.ballVy = 4.6;
                  sr.ballVz = (sr.ballZ >= SOCCER_FIELD.cz ? 1 : -1) * (8.5 + Math.random() * 5.5);
                  sr.ballSpin = 0;
                  sr.ballOwnerId = bot.id;
                  sr.ballLastTouchedByBot = true;
                  sr.ballUltimateShot = false;
                  retroAudio.playRainbowThrow(
                    settingsRef.current.sfxEnabled,
                    settingsRef.current.volume
                  );
                  showToast('🧤 ¡Rebote del portero!');
                } else {
                  bot.passCooldown = 1.15;
                  bot.kickTimer = 0.28;
                  sr.ballKickLockTimer = 0.25;
                  sr.ballSpin = 0;
                  let clearX = SOCCER_FIELD.cx;
                  let clearZ =
                    sr.ballZ >= SOCCER_FIELD.cz
                      ? SOCCER_FIELD.cz + 11.5
                      : SOCCER_FIELD.cz - 11.5;

                  if (bot.team === sr.p1Team) {
                    clearX = THREE.MathUtils.clamp(player.x + attackDir * 2.0, SOCCER_FIELD.cx - 18.0, SOCCER_FIELD.cx + 18.0);
                    clearZ = THREE.MathUtils.clamp(player.z, SOCCER_FIELD.cz - 16.0, SOCCER_FIELD.cz + 16.0);
                  } else if (sr.isLocal) {
                    clearX = THREE.MathUtils.clamp(player2.x + attackDir * 2.0, SOCCER_FIELD.cx - 18.0, SOCCER_FIELD.cx + 18.0);
                    clearZ = THREE.MathUtils.clamp(player2.z, SOCCER_FIELD.cz - 16.0, SOCCER_FIELD.cz + 16.0);
                  } else if (isOnline) {
                    const mateIds = bot.team === 'A' ? sr.teamAIds : sr.teamBIds;
                    for (const mid of mateIds) {
                      const mrp = remotePlayers.get(mid);
                      if (mrp) {
                        clearX = THREE.MathUtils.clamp(mrp.renderX + attackDir * 2.0, SOCCER_FIELD.cx - 18.0, SOCCER_FIELD.cx + 18.0);
                        clearZ = THREE.MathUtils.clamp(mrp.renderZ, SOCCER_FIELD.cz - 16.0, SOCCER_FIELD.cz + 16.0);
                        break;
                      }
                    }
                  }
                  const pdx = clearX - sr.ballX;
                  const pdz = clearZ - sr.ballZ;
                  const pdist = Math.max(0.5, Math.hypot(pdx, pdz));
                  const clearSpd = Math.min(18.5, Math.max(12.5, pdist * 0.82));
                  sr.ballVx = (pdx / pdist) * clearSpd;
                  sr.ballVy = 3.6;
                  sr.ballVz = (pdz / pdist) * clearSpd;
                  sr.ballOwnerId = bot.id;
                  sr.ballLastTouchedByBot = true;
                  sr.ballUltimateShot = false;
                  retroAudio.playRainbowThrow(
                    settingsRef.current.sfxEnabled,
                    settingsRef.current.volume
                  );
                }
              }
            } else {
              // Support AI (only active in 1P Solo mode): passes/advances, never scores directly
              const safeMaxX = SOCCER_FIELD.cx + (socHalfW - 8.5);
              const safeMinX = SOCCER_FIELD.cx - (socHalfW - 8.5);
              const targetX = THREE.MathUtils.clamp(sr.ballX - attackDir * 0.55, safeMinX, safeMaxX);
              const targetZ = THREE.MathUtils.clamp(sr.ballZ, SOCCER_FIELD.cz - (socHalfD - 3.5), SOCCER_FIELD.cz + (socHalfD - 3.5));
              const mdx = targetX - bot.x;
              const mdz = targetZ - bot.z;
              const mdist = Math.hypot(mdx, mdz);
              if (mdist > 0.35 && sr.goalResetTimer <= 0) {
                const botSpd = 6.2;
                bot.x = THREE.MathUtils.clamp(bot.x + (mdx / mdist) * botSpd * delta, safeMinX, safeMaxX);
                bot.z = THREE.MathUtils.clamp(bot.z + (mdz / mdist) * botSpd * delta, SOCCER_FIELD.cz - (socHalfD - 2.5), SOCCER_FIELD.cz + (socHalfD - 2.5));
                bot.yaw = Math.atan2(mdx, mdz);
                bot.moving = true;
              } else {
                bot.moving = false;
              }
              if (sr.goalResetTimer <= 0 && dBall <= 1.65 && bot.passCooldown <= 0) {
                bot.passCooldown = 1.25;
                bot.kickTimer = 0.28;
                sr.ballKickLockTimer = 0.25;
                const passX = SOCCER_FIELD.cx + attackDir * 8.5;
                const passZ = bot.z < SOCCER_FIELD.cz ? SOCCER_FIELD.cz + 9.0 : SOCCER_FIELD.cz - 9.0;
                const pdx = passX - sr.ballX;
                const pdz = passZ - sr.ballZ;
                const pdist = Math.max(0.5, Math.hypot(pdx, pdz));
                const passSpd = Math.min(16.0, Math.max(10.5, pdist * 0.85));
                sr.ballVx = (pdx / pdist) * passSpd;
                sr.ballVy = 2.6;
                sr.ballVz = (pdz / pdist) * passSpd;
                sr.ballOwnerId = bot.id;
                sr.ballLastTouchedByBot = true;
                sr.ballUltimateShot = false;
              }
            }
          }

          // Tomato ball physics with Magnus curve ("chanfle")
          if (sr.goalResetTimer <= 0) {
            if (sr.ballSpin && Math.abs(sr.ballSpin) > 0.02) {
              const curBSpd = Math.hypot(sr.ballVx, sr.ballVz);
              if (curBSpd > 2.5) {
                const perpX = -sr.ballVz / curBSpd;
                const perpZ = sr.ballVx / curBSpd;
                const curveAccel = sr.ballSpin * curBSpd * 0.48;
                sr.ballVx += perpX * curveAccel * delta;
                sr.ballVz += perpZ * curveAccel * delta;
                sr.ballSpin *= Math.exp(-0.55 * delta);
              } else {
                sr.ballSpin = 0;
              }
            }
            sr.ballVy -= 18.5 * delta;
            sr.ballX += sr.ballVx * delta;
            sr.ballY += sr.ballVy * delta;
            sr.ballZ += sr.ballVz * delta;
            if (sr.ballY <= 0.52) {
              sr.ballY = 0.52;
              if (Math.abs(sr.ballVy) > 1.8) {
                sr.ballVy = -sr.ballVy * 0.56;
              } else {
                sr.ballVy = 0;
              }
              const damp = Math.exp(-2.1 * delta);
              sr.ballVx *= damp;
              sr.ballVz *= damp;
              if (Math.hypot(sr.ballVx, sr.ballVz) < 0.25) {
                sr.ballUltimateShot = false;
              }
            }

            // Sideline walls
            const minZ = SOCCER_FIELD.cz - (socHalfD - 0.8);
            const maxZ = SOCCER_FIELD.cz + (socHalfD - 0.8);
            if (sr.ballZ < minZ) {
              sr.ballZ = minZ;
              sr.ballVz = Math.abs(sr.ballVz) * 0.72;
            } else if (sr.ballZ > maxZ) {
              sr.ballZ = maxZ;
              sr.ballVz = -Math.abs(sr.ballVz) * 0.72;
            }

            // Endlines (bounce off unless inside Goal Mouth |z - cz| <= goalHalf && y <= 3.1)
            const inGoalMouth =
              Math.abs(sr.ballZ - SOCCER_FIELD.cz) <= goalHalf && sr.ballY <= 3.1;
            if (!inGoalMouth) {
              if (sr.ballX < SOCCER_FIELD.cx - (socHalfW - 0.4)) {
                sr.ballX = SOCCER_FIELD.cx - (socHalfW - 0.4);
                sr.ballVx = Math.abs(sr.ballVx) * 0.72;
              } else if (sr.ballX > SOCCER_FIELD.cx + (socHalfW - 0.4)) {
                sr.ballX = SOCCER_FIELD.cx + (socHalfW - 0.4);
                sr.ballVx = -Math.abs(sr.ballVx) * 0.72;
              }
            } else if (
              sr.ballX > SOCCER_FIELD.cx + (socHalfW + 0.1) ||
              sr.ballX < SOCCER_FIELD.cx - (socHalfW + 0.1)
            ) {
              const scoringTeam: 'A' | 'B' =
                sr.ballX > SOCCER_FIELD.cx ? 'A' : 'B';
              const scorerName =
                sr.ballLastHumanName ||
                (scoringTeam === 'A' ? sessionConfig.p1Name : sr.opponentName);
              if (!sr.isLocal && !sr.isSolo && isOnline) {
                sr.goalResetTimer = 1.6;
                onlineClient?.sendSoccerGoalClaim(scoringTeam, scorerName);
              } else {
                if (scoringTeam === 'A') sr.scoreA += 1;
                else sr.scoreB += 1;
                sr.goalResetTimer = 1.4;
                sr.ballX = SOCCER_FIELD.cx;
                sr.ballY = 0.65;
                sr.ballZ = SOCCER_FIELD.cz;
                sr.ballVx = 0;
                sr.ballVy = 0;
                sr.ballVz = 0;
                sr.ballSpin = 0;
                sr.ballUltimateShot = false;
                if (sr.scoreA >= sr.targetGoals || sr.scoreB >= sr.targetGoals) {
                  const winTeam: 'A' | 'B' =
                    sr.scoreA >= sr.targetGoals ? 'A' : 'B';
                  const iWon = sr.p1Team === winTeam;
                  sr.active = false;
                  world.setSoccerArenaMode('grass');
                  nubelle.setRainbowHue?.(0, 0);
                  p2Rig?.setRainbowHue?.(0, 0);
                  setTomatoSoccerHud((prev) => ({ ...prev, active: false }));
                  setTomatoSoccerWinner({
                    winnerTeam: winTeam,
                    scoreA: sr.scoreA,
                    scoreB: sr.scoreB,
                    iWon,
                    opponentId: sr.opponentId,
                    opponentName: sr.opponentName,
                    isLocal: sr.isLocal,
                  });
                  if (iWon) {
                    setEconomy((prev) => ({
                      ...prev,
                      coins: prev.coins + 100,
                      rewardCookies: (prev.rewardCookies || 0) + 1,
                    }));
                    retroAudio.playSuccess(
                      settingsRef.current.sfxEnabled,
                      settingsRef.current.volume
                    );
                    showToast('🏆 ¡Ganaste Fútbol Tomate 2v2! +100 monedas');
                  } else {
                    retroAudio.playFail(
                      settingsRef.current.sfxEnabled,
                      settingsRef.current.volume
                    );
                    showToast(
                      `🍅 Ganó el Equipo ${winTeam} (${sr.scoreA}-${sr.scoreB})`
                    );
                  }
                } else {
                  const justUnlockedUlt =
                    (scoringTeam === 'A' && sr.scoreA === 6) ||
                    (scoringTeam === 'B' && sr.scoreB === 6);
                  retroAudio.playSuccess(
                    settingsRef.current.sfxEnabled,
                    settingsRef.current.volume
                  );
                  triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 32);
                  showToast(
                    justUnlockedUlt
                      ? `🌈 ¡GOL DE ${scorerName}! ¡ULTIMATE ARCOÍRIS x2 ACTIVADO!`
                      : `🍅 ¡GOL de ${scorerName}! (${sr.scoreA}-${sr.scoreB})`
                  );
                }
              }
            }
          }
        } else {
          // Non-host local player (Player 2 / 3 / 4 in online mode) can dribble smoothly & sync immediately
          const touchedByClient = applyDribbleAt(
            onlineClient?.selfId || 'local-p1',
            player.x,
            player.y,
            player.z,
            player.yaw,
            player.isMoving,
            sessionConfig.p1Name
          );
          if (touchedByClient) {
            sr.ballLocalDribbleHold = 0.22;
            sr.ballTouchSyncAccum += delta;
            if (sr.ballTouchSyncAccum >= 0.055) {
              sr.ballTouchSyncAccum = 0;
              onlineClient?.sendSoccerBall({
                x: sr.ballX,
                y: sr.ballY,
                z: sr.ballZ,
                vx: sr.ballVx,
                vy: sr.ballVy,
                vz: sr.ballVz,
                ownerId: sr.ballOwnerId,
                ultimateShot: sr.ballUltimateShot,
              });
            }
          } else {
            sr.ballTouchSyncAccum = 0.055;
          }
        }

        // Visual sync for 3D Tomato Ball & Soccer AI Bots (every client, smooth interpolation)
        const ballDamp = isBallHost ? 38 : 22;
        sr.ballRenderX = THREE.MathUtils.damp(sr.ballRenderX, sr.ballX, ballDamp, delta);
        sr.ballRenderY = THREE.MathUtils.damp(sr.ballRenderY, sr.ballY, ballDamp, delta);
        sr.ballRenderZ = THREE.MathUtils.damp(sr.ballRenderZ, sr.ballZ, ballDamp, delta);
        soccerBallGroup.position.set(sr.ballRenderX, sr.ballRenderY, sr.ballRenderZ);
        const bSpd = Math.hypot(sr.ballVx, sr.ballVz);
        if (bSpd > 0.1) {
          soccerBallGroup.rotation.z -= sr.ballVx * delta * 1.45;
          soccerBallGroup.rotation.x += sr.ballVz * delta * 1.45;
        }
        soccerAuraRing.visible = sr.ballUltimateShot;
        if (sr.ballUltimateShot) {
          soccerAuraRing.rotation.z = t * 5.0;
          if (Math.random() < 0.65) {
            spawnRainbowTrail(
              sr.ballRenderX,
              sr.ballRenderY,
              sr.ballRenderZ,
              Math.floor(t * 14),
              (Math.random() - 0.5) * 1.2,
              0.8,
              (Math.random() - 0.5) * 1.2,
              0.38
            );
          }
        }
        for (let i = 0; i < soccerBots.length; i++) {
          const bot = soccerBots[i];
          bot.rig.root.visible = bot.active;
          if (!bot.active) continue;
          const isDiving = (bot.diveTimer || 0) > 0;
          const isFallen = (bot.fallTimer || 0) > 0;
          bot.rig.root.position.set(bot.x, isDiving ? 0.35 : isFallen ? 0.12 : 0, bot.z);
          bot.rig.root.rotation.y = bot.yaw;
          if (isDiving) {
            bot.rig.bodyGroup.rotation.set((bot.diveDirZ || 1) * 1.15, 0, 0);
          } else if (isFallen) {
            bot.rig.bodyGroup.rotation.set(Math.PI * 0.48, 0, 0);
          } else {
            bot.rig.bodyGroup.rotation.set(0, 0, 0);
          }
          const botUlt =
            bot.team === 'A' ? sr.scoreA >= 6 : sr.scoreB >= 6;
          bot.rig.setRainbowHue?.(botUlt ? 1 : 0, t * 1.55);
          animateCharacterRig(
            bot.rig,
            {
              isMoving: bot.moving,
              isSitting: false,
              isSliding: false,
              isLying: false,
              isSleeping: false,
              punchTimer: 0,
              kickTimer: bot.kickTimer,
            },
            t,
            delta
          );
        }
      } else {
        soccerBallGroup.visible = false;
        for (let i = 0; i < soccerBots.length; i++) {
          if (soccerBots[i].active) {
            soccerBots[i].active = false;
          }
          if (soccerBots[i].rig.root.visible) {
            soccerBots[i].rig.root.visible = false;
          }
        }
      }

      // 3 Day Cycles (Mañana / Tarde / Noche) & 4 Weathers (Soleado / Lluvia / Nieve / Tierra y Polvo)
      const dc = dayCycleRef.current;
      dc.cycleTimer += delta;
      const cycleDuration = kartRaceRef.current.active ? 35.0 : 70.0;
      if (dc.cycleTimer >= cycleDuration) {
        dc.cycleTimer = 0;
        const nextCIdx = (DAY_CYCLE_ORDER.indexOf(dc.cycle) + 1) % DAY_CYCLE_ORDER.length;
        dc.cycle = DAY_CYCLE_ORDER[nextCIdx];
        setDayCycleHud((prev) => ({ ...prev, cycle: dc.cycle }));
      }
      dc.weatherTimer += delta;
      if (dc.weatherTimer >= 85.0) {
        dc.weatherTimer = 0;
        const nextWIdx = (WEATHER_ORDER.indexOf(dc.weather) + 1) % WEATHER_ORDER.length;
        dc.weather = WEATHER_ORDER[nextWIdx];
        showToast(`Clima: ${WEATHER_META[dc.weather].emoji} ${WEATHER_META[dc.weather].label}`);
      }

      let playerInHouse = false;
      let playerInSchool = false;
      let p2InHouse = false;
      for (let i = 0; i < world.buildings.length; i++) {
        const b = world.buildings[i];
        const in1 =
          player.x >= b.interiorBounds.minX &&
          player.x <= b.interiorBounds.maxX &&
          player.z >= b.interiorBounds.minZ &&
          player.z <= b.interiorBounds.maxZ;
        if (in1) {
          if (b.spec.kind === 'house') playerInHouse = true;
          else if (b.spec.kind !== 'shop') playerInSchool = true;
        }
        if (isLocalSplit) {
          const in2 =
            player2.x >= b.interiorBounds.minX &&
            player2.x <= b.interiorBounds.maxX &&
            player2.z >= b.interiorBounds.minZ &&
            player2.z <= b.interiorBounds.maxZ;
          if (in2 && b.spec.kind === 'house') {
            p2InHouse = true;
          }
        }
      }

      // Sleeping in a bed during night safely advances night -> afternoon (warm sunset)!
      const anySleeping = Boolean(
        player.isSleeping || (isLocalSplit && player2.isSleeping)
      );
      if (dc.cycle === 'night' && anySleeping) {
        dc.sleepAdvanceTimer += delta;
        if (dc.sleepAdvanceTimer >= 2.0) {
          dc.sleepAdvanceTimer = 0;
          dc.cycle = 'afternoon';
          dc.cycleTimer = 0;
          if (player.isSleeping) {
            player.isSleeping = false;
            setIsSleeping(false);
          }
          if (isLocalSplit && player2.isSleeping) {
            player2.isSleeping = false;
            setIsSleepingP2(false);
          }
          retroAudio.playSuccess(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
          showToast('🌇 ¡Llegó la tarde! Disfruta el atardecer');
        }
      } else {
        dc.sleepAdvanceTimer = 0;
      }

      const anyMiniActiveNow =
        duelRef.current.active ||
        manzanotasRef.current.active ||
        jumpRopeRef.current.active ||
        kartRaceRef.current.active ||
        findRabbitRef.current.active ||
        floorLavaRef.current.active ||
        miniScreamRef.current.active ||
        tagRef.current.active ||
        tomatoSoccerRef.current.active;

      // Companion Pet Actions, Follow Physics & Health System
      while (petActionQueueRef.current.length > 0) {
        const pAct = petActionQueueRef.current.shift()!;
        const aPet = economyRef.current.activePet;
        if (aPet) {
          const rig = petRigs[aPet];
          if (pAct === 'pet') {
            rig.triggerPetEffect();
            petHealthRef.current = Math.min(100, petHealthRef.current + 3);
            retroAudio.playHeart(settingsRef.current.sfxEnabled, settingsRef.current.volume);
            showToast(
              aPet === 'fluffyDog'
                ? '🐶 ¡Acariciaste al Perro Peludo! (+3 salud)'
                : '🐱 ¡Acariciaste al Gato Sin Pelo! Sus ojotes brillan (+3 salud)'
            );
          } else {
            petState.playTimer = 3.2;
            rig.triggerPlayEffect();
            petHealthRef.current = Math.min(100, petHealthRef.current + 4);
            retroAudio.playCoin(settingsRef.current.sfxEnabled, settingsRef.current.volume);
            showToast(
              aPet === 'fluffyDog'
                ? '🎾 ¡Jugando con el Perro Peludo! (+4 salud)'
                : '🧶 ¡Jugando con el Gato Sin Pelo! (+4 salud)'
            );
          }
        }
      }

      // Gentle hunger drain outside minigames (paused during all minigames & while sleeping!)
      // Reward cookie health-over-time regen (+30% over 10s, works everywhere!)
      if (cookieRegenPoolRef.current > 0) {
        const healStep = Math.min(cookieRegenPoolRef.current, delta * 3.0);
        cookieRegenPoolRef.current = Math.max(0, cookieRegenPoolRef.current - healStep);
        playerHealthRef.current = Math.min(100, playerHealthRef.current + healStep);
        petState.hungerAccum += delta;
        if (petState.hungerAccum >= 1.0) {
          petState.hungerAccum = 0;
          setEconomy((prev) => ({
            ...prev,
            playerHealth: Math.round(playerHealthRef.current),
            petHealth: Math.round(petHealthRef.current),
            cloudFuelSec: Math.round(cloudFuelSecRef.current),
            cloudActive: cloudActiveRef.current,
          }));
        }
      }
      if (!anyMiniActiveNow && !player.isSleeping) {
        const prevPh = playerHealthRef.current;
        playerHealthRef.current = Math.max(0, prevPh - delta * 0.28);
        if (economyRef.current.activePet) {
          petHealthRef.current = Math.max(0, petHealthRef.current - delta * 0.22);
        }
        petState.warnCooldown = Math.max(0, petState.warnCooldown - delta);
        if (petState.warnCooldown <= 0 && (playerHealthRef.current <= 20 || (economyRef.current.activePet && petHealthRef.current <= 20))) {
          petState.warnCooldown = 28;
          showToast(
            playerHealthRef.current <= 20
              ? '❤️ ¡Tu salud está baja! Come algo de tu mochila o compra en el OXXO'
              : '🐾 ¡Tu mascota tiene hambre! Dale comida desde la mochila'
          );
        }
        if (playerHealthRef.current <= 0) {
          playerHealthRef.current = 45;
          setEconomy((prev) => ({ ...prev, playerHealth: 45 }));
          retroAudio.playFail(settingsRef.current.sfxEnabled, settingsRef.current.volume);
          showToast('😵 ¡Te desmayaste de hambre! Recuperaste 45 de salud, ve al OXXO');
        }
        petState.hungerAccum += delta;
        if (petState.hungerAccum >= 2.0) {
          petState.hungerAccum = 0;
          setEconomy((prev) => ({
            ...prev,
            playerHealth: Math.round(playerHealthRef.current),
            petHealth: Math.round(petHealthRef.current),
            cloudFuelSec: Math.round(cloudFuelSecRef.current),
            cloudActive: cloudActiveRef.current,
          }));
        }
      }

      // Render & update active companion pet rig
      const activePetId = economyRef.current.activePet;
      const showPet =
        Boolean(activePetId) &&
        !economyRef.current.petHiddenInBackpack &&
        !kartRaceRef.current.active;
      petRigs.fluffyDog.root.visible = showPet && activePetId === 'fluffyDog';
      petRigs.sphynxCat.root.visible = showPet && activePetId === 'sphynxCat';
      if (showPet && activePetId) {
        const rig = petRigs[activePetId];
        const followOffX = -Math.cos(player.yaw) * 1.45 - Math.sin(player.yaw) * 1.1;
        const followOffZ = Math.sin(player.yaw) * 1.45 - Math.cos(player.yaw) * 1.1;
        let targetPetX = player.x + followOffX;
        let targetPetZ = player.z + followOffZ;
        if (petState.playTimer > 0) {
          petState.playTimer = Math.max(0, petState.playTimer - delta);
          petState.playOrbitAng += delta * 5.2;
          targetPetX = player.x + Math.cos(petState.playOrbitAng) * 2.1;
          targetPetZ = player.z + Math.sin(petState.playOrbitAng) * 2.1;
        }
        const pdx = targetPetX - petState.x;
        const pdz = targetPetZ - petState.z;
        const pDist = Math.hypot(pdx, pdz);
        if (pDist > 26) {
          petState.x = targetPetX;
          petState.z = targetPetZ;
        }
        let petSpd = 0;
        let petHop = false;
        let petVx = 0;
        let petVz = 0;
        let petYawDelta = 0;
        if (pDist > 0.25) {
          const maxPetSpd = petState.playTimer > 0 ? 11.5 : Math.min(13.5, Math.max(4.5, pDist * 4.2));
          petSpd = Math.min(maxPetSpd, pDist / Math.max(0.016, delta));
          petVx = (pdx / pDist) * petSpd;
          petVz = (pdz / pDist) * petSpd;
          petState.x += petVx * delta;
          petState.z += petVz * delta;
          const wantedYaw = Math.atan2(pdx, pdz);
          let yd = wantedYaw - petState.yaw;
          while (yd > Math.PI) yd -= Math.PI * 2;
          while (yd < -Math.PI) yd += Math.PI * 2;
          petYawDelta = yd * Math.min(1, delta * 9.5);
          petState.yaw += petYawDelta;
          petHop = petState.playTimer > 0 || pDist > 2.2;
        } else {
          // Face same direction as owner softly
          let yd = player.yaw - petState.yaw;
          while (yd > Math.PI) yd -= Math.PI * 2;
          while (yd < -Math.PI) yd += Math.PI * 2;
          petYawDelta = yd * Math.min(1, delta * 3.5);
          petState.yaw += petYawDelta;
        }
        const petFloorY = groundHeightAt(petState.x, petState.z);
        petState.y = THREE.MathUtils.damp(petState.y, Math.max(petFloorY, player.y > 0.8 ? player.y - 0.15 : petFloorY), 10, delta);
        rig.root.position.set(petState.x, petState.y, petState.z);
        rig.root.rotation.y = petState.yaw;
        const hopY = petHop ? Math.abs(Math.sin(t * 11.0)) * 0.22 : 0;
        const moodBoost = petHealthRef.current / 100;
        rig.update(
          delta,
          t,
          petVx,
          petVz,
          petYawDelta,
          hopY,
          moodBoost,
          petState.playTimer > 0
        );
      }

      // Dark-Forest, Day Cycle, Weather & Minigame Atmosphere Transitions
      const ropeDarkness = jumpRopeRef.current.active
        ? Math.min(
            1,
            (jumpRopeRef.current.phase === 'countdown' ? 0.24 : 0.34) +
              jumpRopeRef.current.survivedSec * 0.055 +
              Math.max(0, jumpRopeRef.current.level - 1) * 0.14
          )
        : 0;
      const inDarkForest =
        jumpRopeRef.current.active ||
        Math.hypot(player.x - JUMP_ROPE_ARENA.cx, player.z - JUMP_ROPE_ARENA.cz) <=
          JUMP_ROPE_ARENA.radius + 4;
      const inKartNight =
        kartRaceRef.current.active && dc.cycle === 'night';
      const inKartRace = kartRaceRef.current.active;
      const inEquilibrionOnly = equilibrionRef.current.active;
      const inScreamOnly = miniScreamRef.current.active;
      const inLavaOnly = floorLavaRef.current.active;
      const inManzanotasOnly = manzanotasRef.current.active;
      const inWindowDuelOnly = duelRef.current.active;
      const inParkourOnly =
        !inKartRace &&
        !inEquilibrionOnly &&
        !inScreamOnly &&
        !inLavaOnly &&
        !inManzanotasOnly &&
        !inWindowDuelOnly &&
        !tomatoSoccerRef.current.active &&
        !jumpRopeRef.current.active &&
        !tagRef.current.active &&
        player.z >= RAINBOW_PARKOUR_ARENA.startZ - 2 &&
        world.parkour.isInCourseBounds(player.x, player.z);
      if (
        inKartRace !== prevRaceOnlyMode ||
        inParkourOnly !== prevParkourOnlyMode ||
        inEquilibrionOnly !== prevEquilibrionOnlyMode ||
        inScreamOnly !== prevScreamOnlyMode ||
        inLavaOnly !== prevLavaOnlyMode ||
        inManzanotasOnly !== prevManzanotasOnlyMode ||
        inWindowDuelOnly !== prevWindowDuelOnlyMode
      ) {
        if (prevWindowDuelOnlyMode && !inWindowDuelOnly) {
          // Teleport cleanly back to school courtyard when exiting isolated 860m Rompeventanas street
          if (
            Math.abs(player.x - WINDOW_DUEL_ARENA.cx) < 80 &&
            Math.abs(player.z - WINDOW_DUEL_ARENA.cz) < WINDOW_DUEL_ARENA.depth * 0.65
          ) {
            player.x = -19.0;
            player.y = 0;
            player.z = 4.2;
            player.vy = 0;
            player.grounded = true;
          }
          if (
            isLocalSplit &&
            Math.abs(player2.x - WINDOW_DUEL_ARENA.cx) < 80 &&
            Math.abs(player2.z - WINDOW_DUEL_ARENA.cz) < WINDOW_DUEL_ARENA.depth * 0.65
          ) {
            player2.x = -17.0;
            player2.y = 0;
            player2.z = 4.2;
            player2.vy = 0;
            player2.grounded = true;
          }
        }
        prevRaceOnlyMode = inKartRace;
        prevParkourOnlyMode = inParkourOnly;
        prevEquilibrionOnlyMode = inEquilibrionOnly;
        prevScreamOnlyMode = inScreamOnly;
        prevLavaOnlyMode = inLavaOnly;
        prevManzanotasOnlyMode = inManzanotasOnly;
        prevWindowDuelOnlyMode = inWindowDuelOnly;
        if (inKartRace) world.setRaceOnlyMode(true);
        else if (inEquilibrionOnly) world.setEquilibrionOnlyMode(true);
        else if (inScreamOnly) world.setScreamOnlyMode(true);
        else if (inLavaOnly) world.setLavaOnlyMode(true);
        else if (inManzanotasOnly) world.setManzanotasOnlyMode(true);
        else if (inWindowDuelOnly) world.setWindowDuelOnlyMode(true);
        else if (inParkourOnly) world.setParkourOnlyMode(true);
        else {
          world.setRaceOnlyMode(false);
          world.setParkourOnlyMode(false);
          world.setEquilibrionOnlyMode(false);
          world.setScreamOnlyMode(false);
          world.setLavaOnlyMode(false);
          world.setManzanotasOnlyMode(false);
          world.setWindowDuelOnlyMode(false);
        }
        const targetFar = inWindowDuelOnly
          ? 260
          : inManzanotasOnly
            ? 180
            : inLavaOnly
              ? 190
              : inKartRace
                ? 310
                : inScreamOnly
                  ? 195
                  : inEquilibrionOnly
                    ? 220
                    : inParkourOnly
                      ? 240
                      : 118;
        if (Math.abs(camera.far - targetFar) > 0.5) {
          camera.far = targetFar;
          camera.updateProjectionMatrix();
        }
        if (camera2 && Math.abs(camera2.far - targetFar) > 0.5) {
          camera2.far = targetFar;
          camera2.updateProjectionMatrix();
        }
        renderer.shadowMap.needsUpdate = true;
      }
      const raceTheme = kartRaceRef.current.trackTheme;
      const inSunsetSoccer = tomatoSoccerRef.current.active;

      const baseCycleSky =
        dc.cycle === 'night'
          ? nightSkyColor
          : dc.cycle === 'afternoon'
            ? afternoonSkyColor
            : daySkyColor;
      _workSkyColor.copy(baseCycleSky);
      if (dc.weather === 'rain') {
        _workSkyColor.lerp(rainSkyTint, dc.cycle === 'night' ? 0.25 : 0.62);
      } else if (dc.weather === 'snow') {
        _workSkyColor.lerp(snowSkyTint, dc.cycle === 'night' ? 0.22 : 0.55);
      } else if (dc.weather === 'dust') {
        _workSkyColor.lerp(dustSkyTint, dc.cycle === 'night' ? 0.35 : 0.72);
      }

      const targetSkyCol = inWindowDuelOnly
        ? windowDuelSkyColor
        : inLavaOnly
          ? lavaDarkSkyColor
          : inManzanotasOnly
            ? manzanotasSkyColor
            : inEquilibrionOnly
              ? equilibrionRef.current.retro2dTimer > 0
                ? retroVolcanoSkyColor
                : volcanoSkyColor
              : inDarkForest
                ? _workSkyColor.copy(forestSkyColor).lerp(pitchAbyssSkyColor, ropeDarkness)
                : inKartRace
                  ? (() => {
                      const baseThemeSky =
                        raceTheme === 'volcano'
                          ? raceVolcanoSkyColor
                          : raceTheme === 'ocean'
                            ? raceOceanSkyColor
                            : raceTheme === 'dessert'
                              ? raceDessertSkyColor
                              : raceTheme === 'cemetery'
                                ? raceCemeterySkyColor
                                : raceTheme === 'jelly'
                                  ? raceJellySkyColor
                                  : raceSkySkyColor;
                      return _workSkyColor
                        .copy(baseThemeSky)
                        .lerp(baseCycleSky, dc.cycle === 'night' ? 0.58 : 0.34);
                    })()
                  : inSunsetSoccer
                    ? sunsetSkyColor
                    : _workSkyColor;
      currentSkyColor.lerp(targetSkyCol, Math.min(1, delta * (jumpRopeRef.current.active ? 2.4 : 3.5)));

      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(currentSkyColor);
        const weatherFogBase =
          dc.weather === 'dust'
            ? 0.0085
            : dc.weather === 'rain'
              ? 0.0052
              : dc.weather === 'snow'
                ? 0.0044
                : dc.cycle === 'night'
                  ? 0.0095
                  : 0.0072;
        const targetFog = inWindowDuelOnly
          ? 0.0038
          : inLavaOnly
            ? 0.014
            : inManzanotasOnly
              ? 0.0028
              : inEquilibrionOnly
                ? 0.0082
                : inScreamOnly
                  ? 0.0088
                  : inDarkForest
                    ? 0.011 + ropeDarkness * 0.0045
                    : inKartNight
                      ? 0.0074
                      : inKartRace && raceTheme === 'ocean'
                        ? 0.0072
                        : inKartRace && raceTheme === 'cemetery'
                          ? 0.0066
                          : inKartRace
                            ? 0.0044
                            : inParkourOnly
                              ? 0.0042
                              : inSunsetSoccer
                                ? 0.0032
                                : weatherFogBase;
        scene.fog.density = THREE.MathUtils.damp(
          scene.fog.density,
          targetFog,
          3.5,
          delta
        );
      }

      if (inSunsetSoccer) {
        _workHemiSky.copy(sunsetHemiSkyColor);
        _workHemiGround.copy(sunsetHemiGroundColor);
        _workSunColor.copy(sunsetSunColor);
      } else if (dc.cycle === 'night') {
        _workHemiSky.copy(nightHemiSkyColor);
        _workHemiGround.copy(nightHemiGroundColor);
        _workSunColor.copy(nightSunColor);
      } else if (dc.cycle === 'afternoon') {
        _workHemiSky.copy(afternoonHemiSkyColor);
        _workHemiGround.copy(afternoonHemiGroundColor);
        _workSunColor.copy(afternoonSunColor);
      } else {
        _workHemiSky.copy(dayHemiSkyColor);
        _workHemiGround.copy(dayHemiGroundColor);
        _workSunColor.copy(daySunColor);
      }
      if (!inSunsetSoccer && dc.weather === 'dust') {
        _workSunColor.lerp(dustSunColor, 0.55);
      }
      hemi.color.lerp(_workHemiSky, Math.min(1, delta * 3.5));
      hemi.groundColor.lerp(_workHemiGround, Math.min(1, delta * 3.5));
      sun.color.lerp(_workSunColor, Math.min(1, delta * 3.5));

      const targetSunX = inSunsetSoccer ? 175 : dc.cycle === 'afternoon' ? 115 : dc.cycle === 'night' ? -60 : 42;
      const targetSunY = inSunsetSoccer ? 22 : dc.cycle === 'afternoon' ? 30 : dc.cycle === 'night' ? 48 : 76;
      const targetSunZ = inSunsetSoccer ? -75 : dc.cycle === 'afternoon' ? -45 : dc.cycle === 'night' ? -40 : 36;
      // Quantized player-following shadow anchor (2m step prevents shadow edge shimmer)
      const qPx = Math.round(player.x * 0.5) * 2;
      const qPz = Math.round(player.z * 0.5) * 2;
      const wantShadowExtent =
        inKartRace || inParkourOnly || inWindowDuelOnly || inEquilibrionOnly ? 105 : 52;
      if (wantShadowExtent !== lastShadowHalfExtent) {
        lastShadowHalfExtent = wantShadowExtent;
        sun.shadow.camera.left = -wantShadowExtent;
        sun.shadow.camera.right = wantShadowExtent;
        sun.shadow.camera.top = wantShadowExtent;
        sun.shadow.camera.bottom = -wantShadowExtent;
        sun.shadow.camera.updateProjectionMatrix();
        renderer.shadowMap.needsUpdate = true;
      }
      if (qPx !== lastShadowAnchorX || qPz !== lastShadowAnchorZ) {
        lastShadowAnchorX = qPx;
        lastShadowAnchorZ = qPz;
        sun.target.position.set(qPx, 0, qPz);
        sun.target.updateMatrixWorld();
      }
      sun.position.x = THREE.MathUtils.damp(sun.position.x, qPx + targetSunX * 0.65, 3.0, delta);
      sun.position.y = THREE.MathUtils.damp(sun.position.y, targetSunY, 2.5, delta);
      sun.position.z = THREE.MathUtils.damp(sun.position.z, qPz + targetSunZ * 0.65, 3.0, delta);

      const baseHemiInt =
        dc.cycle === 'night' ? 0.34 : dc.cycle === 'afternoon' ? 0.90 : 0.95;
      const baseSunInt =
        dc.cycle === 'night' ? 0.35 : dc.cycle === 'afternoon' ? 1.48 : 1.35;
      const weatherDim = dc.weather === 'rain' || dc.weather === 'dust' ? 0.82 : 1.0;
      world.updateDayCycleLamps(dc.cycle, t);
      if (inKartRace) {
        world.kartTrack.setDayCycle(dc.cycle);
      }
      hemi.intensity = THREE.MathUtils.damp(
        hemi.intensity,
        inLavaOnly
          ? 0.16
          : inManzanotasOnly
            ? 0.88
            : inKartNight
              ? 0.34
              : inDarkForest
                ? THREE.MathUtils.lerp(0.28, 0.032, ropeDarkness)
                : inSunsetSoccer
                  ? 0.78
                  : baseHemiInt * weatherDim,
        3.5,
        delta
      );
      sun.intensity = THREE.MathUtils.damp(
        sun.intensity,
        inLavaOnly
          ? 0.08
          : inManzanotasOnly
            ? 0.35
            : inKartNight
              ? 0.28
              : inDarkForest
                ? THREE.MathUtils.lerp(0.22, 0.015, ropeDarkness)
                : inSunsetSoccer
                  ? 1.55
                  : baseSunInt * weatherDim,
        3.5,
        delta
      );

      // Update 3D Weather Particle Box (Lluvia / Nieve / Tierra y Polvo)
      const activeWeather: WeatherTypeId =
        inKartRace && raceTheme === 'ocean'
          ? 'sunny'
          : dc.weather;
      if (activeWeather === 'sunny') {
        weatherPoints.visible = false;
      } else {
        weatherPoints.visible = true;
        if (activeWeather === 'rain') {
          weatherMat.color.setHex(0x88ccff);
          weatherMat.size = 0.22;
          weatherMat.opacity = 0.78;
        } else if (activeWeather === 'snow') {
          weatherMat.color.setHex(0xffffff);
          weatherMat.size = 0.3;
          weatherMat.opacity = 0.9;
        } else {
          weatherMat.color.setHex(0xd49a5a);
          weatherMat.size = 0.34;
          weatherMat.opacity = 0.72;
        }
        const halfBox = 26;
        const heightBox = 22;
        for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
          const idx = i * 3;
          const seedVx = weatherVelArr[idx];
          const seedSp = weatherVelArr[idx + 1];
          const seedVz = weatherVelArr[idx + 2];
          let px = weatherPosArr[idx];
          let py = weatherPosArr[idx + 1];
          let pz = weatherPosArr[idx + 2];
          if (activeWeather === 'rain') {
            px += -2.8 * delta;
            py -= 23.0 * seedSp * delta;
            pz += 0.8 * delta;
          } else if (activeWeather === 'snow') {
            px += (Math.sin(t * 1.4 + i) * 1.2 + seedVx * 0.4) * delta;
            py -= 2.8 * seedSp * delta;
            pz += (Math.cos(t * 1.2 + i) * 1.1 + seedVz * 0.4) * delta;
          } else {
            px += (12.5 * seedSp + Math.sin(t * 2 + i) * 2.2) * delta;
            py += (Math.sin(t * 3 + i) * 1.1 - 0.8) * delta;
            pz += (5.2 * seedSp + seedVz) * delta;
          }
          // Wrap cleanly inside moving box centered on active player
          if (py < 0) py += heightBox;
          if (py > heightBox) py -= heightBox;
          const relX = px - player.x;
          if (relX > halfBox) px -= halfBox * 2;
          else if (relX < -halfBox) px += halfBox * 2;
          const relZ = pz - player.z;
          if (relZ > halfBox) pz -= halfBox * 2;
          else if (relZ < -halfBox) pz += halfBox * 2;
          weatherPosArr[idx] = px;
          weatherPosArr[idx + 1] = py;
          weatherPosArr[idx + 2] = pz;
        }
        weatherPosAttr.needsUpdate = true;
      }

      // Tick Jump Rope Forest Minigame (3x fiery rock rope + Demonic Nubelle + flying fire-trail loss)
      const jr = jumpRopeRef.current;
      if (jr.laughTimer > 0) {
        jr.laughTimer = Math.max(0, jr.laughTimer - delta);
      }
      if (jr.active) {
        // Optional 2nd Smart Bot (gray Alfa-5) jumping alongside Robotina & players in Salta la Cuerda!
        const alfaBot = parkBots[1];
        const showAlfaInRope = parkBotCountRef.current >= 2;
        if (alfaBot) {
          alfaBot.rig.root.visible = showAlfaInRope;
          if (showAlfaInRope) {
            const ropeLow = Math.max(0, Math.sin(jr.ropeAngle - Math.PI * 0.5));
            const hopY = jr.phase === 'playing' ? Math.pow(ropeLow, 1.8) * 1.45 : 0;
            const jrStarts = world.jumpRope.getStartPositions();
            alfaBot.rig.root.position.set(jrStarts.p2.x + 2.6, hopY, jrStarts.p2.z);
            alfaBot.rig.root.rotation.y = jrStarts.p2.yaw;
            alfaBot.rig.leftArmGroup.rotation.x = -0.35 - hopY * 0.4;
            alfaBot.rig.rightArmGroup.rotation.x = -0.35 - hopY * 0.4;
          }
        }
        if (parkBotCountRef.current >= 1 && jr.phase === 'playing') {
          parkBeepTimerRef.current -= delta;
          if (parkBeepTimerRef.current <= 0) {
            parkBeepTimerRef.current = 4.2 + Math.random() * 2.5;
            retroAudio.playRobotBeep(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume * 0.55
            );
          }
        }
        if (jr.phase === 'countdown') {
          const prevC = Math.ceil(jr.countdown);
          jr.countdown = Math.max(0, jr.countdown - delta);
          const nextC = Math.ceil(jr.countdown);
          if (nextC !== prevC && nextC > 0) {
            retroAudio.playCountdownBeep(
              false,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
          if (jr.countdown <= 0 && jr.isLocal) {
            jr.phase = 'playing';
            jr.laughTimer = 1.4;
            ropeLaunchRef.current = null;
            retroAudio.playCountdownBeep(
              true,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            retroAudio.playDemonicLaugh(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast('😈 ¡Nubelle demoníaca soltó la cuerda de fuego!');
          }
        } else if (jr.phase === 'launching') {
          const lr = ropeLaunchRef.current;
          if (lr && lr.active) {
            lr.timer -= delta;
            lr.trailAccum += delta;
            const loser = lr.actorIsP1 ? player : player2;
            const loserRig = lr.actorIsP1 ? nubelle : p2Rig;
            lr.vy -= 22.0 * delta;
            loser.x += lr.vx * delta;
            loser.y = Math.max(0.2, loser.y + lr.vy * delta);
            loser.z += lr.vz * delta;
            loser.grounded = false;
            if (loserRig) {
              loserRig.root.position.set(loser.x, loser.y, loser.z);
              loserRig.root.rotation.x += delta * 12.5;
              loserRig.root.rotation.z += delta * 9.0;
            }
            // Fiery embers & dark smoke trail behind flying loser!
            if (lr.trailAccum >= 0.04) {
              lr.trailAccum = 0;
              spawnShards(loser.x, loser.y + 0.6, loser.z, 'appleRed', 3);
              spawnShards(loser.x, loser.y + 0.5, loser.z, 'window', 1);
            }
            if (lr.timer <= 0) {
              lr.active = false;
              ropeLaunchRef.current = null;
              if (loserRig) {
                loserRig.root.rotation.x = 0;
                loserRig.root.rotation.z = 0;
              }
              if (lr.p1Won) {
                jr.p1Wins += 1;
              } else {
                jr.p2Wins += 1;
              }
              const finishedRound = jr.round;
              const matchDecided = jr.p1Wins >= 2 || jr.p2Wins >= 2;
              if (!matchDecided) {
                // Next round of Best of 3!
                jr.round += 1;
                jr.phase = 'countdown';
                jr.countdown = 3;
                jr.ropeAngle = 0;
                jr.level = 1;
                jr.radPerSec = 3.1;
                jr.speedTimer = 0;
                jr.survivedSec = 0;
                jr.laughTimer = 2.6;
                jr.hitSent = false;
                const starts = world.jumpRope.getStartPositions();
                player.x = starts.p1.x;
                player.z = starts.p1.z;
                player.y = 0;
                player.vy = 0;
                player.grounded = true;
                player.yaw = starts.p1.yaw;
                nubelle.root.rotation.set(0, 0, 0);
                if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
                  player2.x = starts.p2.x;
                  player2.z = starts.p2.z;
                  player2.y = 0;
                  player2.vy = 0;
                  player2.grounded = true;
                  player2.yaw = starts.p2.yaw;
                  p2Rig.root.rotation.set(0, 0, 0);
                }
                setJumpRopeHud((prev) => ({
                  ...prev,
                  active: true,
                  phase: 'countdown',
                  countdown: 3,
                  round: jr.round,
                  p1Wins: jr.p1Wins,
                  p2Wins: jr.p2Wins,
                  level: 1,
                  survivedSec: 0,
                }));
                retroAudio.playCountdownBeep(
                  false,
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                retroAudio.playDemonJumpStartScream(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                showToast(
                  `🔥 Ronda ${finishedRound}: ¡Ganó ${lr.winnerName}! (${jr.p1Wins}-${jr.p2Wins}) · ¡AHHHH SALTAAAAAR! je-je-je`
                );
              } else {
                const officialP1Won = jr.p1Wins >= 2;
                const officialWinner = officialP1Won
                  ? sessionConfig.p1Name
                  : sessionConfig.p2Name;
                const officialLoser = officialP1Won
                  ? sessionConfig.p2Name
                  : sessionConfig.p1Name;
                const finalP1Wins = jr.p1Wins;
                const finalP2Wins = jr.p2Wins;
                jr.active = false;
                jr.phase = 'idle';
                setJumpRopeHud((prev) => ({ ...prev, active: false }));
                setJumpRopeWinner({
                  winnerName: officialWinner,
                  loserName: officialLoser,
                  iWon: officialP1Won,
                  p1Wins: finalP1Wins,
                  p2Wins: finalP2Wins,
                  totalRounds: finishedRound,
                  level: lr.level,
                  survivedSec: lr.survivedSec,
                  opponentId: 'local-p2',
                  opponentName: lr.opponentName,
                  isLocal: true,
                });
                if (officialP1Won) {
                  setEconomy((prev) => ({
                    ...prev,
                    coins: prev.coins + 100,
                    rewardCookies: (prev.rewardCookies || 0) + 1,
                  }));
                  retroAudio.playSuccess(
                    settingsRef.current.sfxEnabled,
                    settingsRef.current.volume
                  );
                }
                showToast(
                  `🏆 ¡${officialWinner} ganó el Mejor de 3 (${finalP1Wins}-${finalP2Wins})! ${officialLoser} perdió 2 veces`
                );
              }
            }
          }
        } else if (jr.phase === 'playing') {
          const prevSin = Math.sin(jr.ropeAngle);
          jr.ropeAngle += jr.radPerSec * delta;
          const curSin = Math.sin(jr.ropeAngle);
          if (prevSin >= -0.82 && curSin < -0.82) {
            retroAudio.playRopeWhoosh(
              jr.radPerSec / 3.1,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            retroAudio.playFireEmbersCrackle(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
          if (prevSin >= -0.94 && curSin < -0.94) {
            retroAudio.playWhipCrack(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
          // Persistent mocking macabre laugh from Demonic Nubelle
          const prevLaughSlot = Math.floor(jr.survivedSec / 4.4);
          jr.survivedSec += delta;
          const curLaughSlot = Math.floor(jr.survivedSec / 4.4);
          if (curLaughSlot > prevLaughSlot && jr.laughTimer <= 0.1) {
            jr.laughTimer = 1.4;
            retroAudio.playDemonicLaugh(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }

          if (jr.isLocal) {
            jr.speedTimer += delta;
            if (jr.speedTimer >= 5.0) {
              jr.speedTimer -= 5.0;
              jr.level += 1;
              jr.radPerSec = Math.min(8.8, 3.1 + (jr.level - 1) * 0.65);
              jr.laughTimer = 1.05;
              retroAudio.playDemonicLaugh(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🔥😈 ¡Velocidad Nivel ${jr.level}!`);
            }
          }

          // Keep players inside the expanded forest jump zone during play
          const maxClearR = JUMP_ROPE_ARENA.radius - 4.5;
          const p1DistC = Math.hypot(
            player.x - JUMP_ROPE_ARENA.cx,
            player.z - JUMP_ROPE_ARENA.cz
          );
          if (p1DistC > maxClearR) {
            const ang = Math.atan2(
              player.z - JUMP_ROPE_ARENA.cz,
              player.x - JUMP_ROPE_ARENA.cx
            );
            player.x = JUMP_ROPE_ARENA.cx + Math.cos(ang) * maxClearR;
            player.z = JUMP_ROPE_ARENA.cz + Math.sin(ang) * maxClearR;
          }
          if (isLocalSplit) {
            const p2DistC = Math.hypot(
              player2.x - JUMP_ROPE_ARENA.cx,
              player2.z - JUMP_ROPE_ARENA.cz
            );
            if (p2DistC > maxClearR) {
              const ang2 = Math.atan2(
                player2.z - JUMP_ROPE_ARENA.cz,
                player2.x - JUMP_ROPE_ARENA.cx
              );
              player2.x = JUMP_ROPE_ARENA.cx + Math.cos(ang2) * maxClearR;
              player2.z = JUMP_ROPE_ARENA.cz + Math.sin(ang2) * maxClearR;
            }
          }

          const p1Hit = world.jumpRope.checkRopeHit(
            player.x,
            player.y,
            player.z,
            jr.ropeAngle
          );
          if (jr.isLocal) {
            const p2Hit =
              (isLocalSplit || soloAiActiveRef.current) &&
              world.jumpRope.checkRopeHit(
                player2.x,
                player2.y,
                player2.z,
                jr.ropeAngle
              );
            if (p1Hit || p2Hit) {
              const p1Won = !p1Hit;
              const wName = p1Won ? sessionConfig.p1Name : sessionConfig.p2Name;
              const survivedFinal = Number(jr.survivedSec.toFixed(1));
              jr.phase = 'launching';
              jr.laughTimer = 1.6;
              ropeLaunchRef.current = {
                active: true,
                timer: 1.45,
                actorIsP1: p1Hit,
                vx: p1Hit ? -6.5 : 6.5,
                vy: 18.5,
                vz: 14.5,
                trailAccum: 0,
                winnerName: wName,
                p1Won,
                level: jr.level,
                survivedSec: survivedFinal,
                opponentName: jr.opponentName,
              };
              retroAudio.playRopeSnap(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              retroAudio.playPainScream(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              retroAudio.playDemonicLaugh(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 44);
              showToast(`🔥💥 ¡${p1Hit ? sessionConfig.p1Name : sessionConfig.p2Name} salió volando en llamas!`);
            }
          } else if (p1Hit && !jr.hitSent) {
            jr.hitSent = true;
            retroAudio.playRopeSnap(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            retroAudio.playPainScream(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 36);
            onlineClient?.sendRopeHit();
            showToast('🔥💥 ¡Tocaste la cuerda de fuego!');
          }
        }
      }
      world.jumpRope.update(
        t,
        jr.active && jr.phase === 'playing' ? jr.ropeAngle : 0,
        jr.laughTimer,
        jr.active ? jr.level : 1,
        ropeDarkness
      );

      // Process Find Rabbit Claims
      while (rabbitClaimQueueRef.current.length > 0) {
        const req = rabbitClaimQueueRef.current.shift()!;
        const fr = findRabbitRef.current;
        if (!fr.active) continue;
        const claimer = req.isP1 || !(isLocalSplit || soloAiActiveRef.current) ? player : player2;
        const bPos = world.findRabbit.getActiveSpotPos();
        const dist = Math.hypot(bPos.x - claimer.x, bPos.z - claimer.z);
        if (dist > 3.2) {
          showToast('¡Acércate un poco más al conejo!');
          continue;
        }
        if (fr.isLocal) {
          if (req.isP1) fr.p1Score += 1;
          else fr.p2Score += 1;
          retroAudio.playRabbitFound(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
          triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 28);
          if (fr.p1Score >= fr.targetScore || fr.p2Score >= fr.targetScore) {
            const p1Won = fr.p1Score >= fr.targetScore;
            const wName = p1Won ? sessionConfig.p1Name : sessionConfig.p2Name;
            fr.active = false;
            setFindRabbitHud((prev) => ({
              ...prev,
              active: false,
              p1Score: fr.p1Score,
              p2Score: fr.p2Score,
            }));
            setFindRabbitWinner({
              winnerName: wName,
              iWon: p1Won,
              p1Score: fr.p1Score,
              p2Score: fr.p2Score,
              opponentId: 'local-p2',
              opponentName: fr.opponentName,
              isLocal: true,
            });
            if (p1Won) {
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
            }
            retroAudio.playSuccess(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(`🏆 ¡${wName} encontró 3 conejos de peluche!`);
          } else {
            let nextSpot = Math.floor(Math.random() * world.findRabbit.spotCount);
            if (nextSpot === fr.spotIndex && world.findRabbit.spotCount > 1) {
              nextSpot = (nextSpot + 1) % world.findRabbit.spotCount;
            }
            fr.spotIndex = nextSpot;
            world.findRabbit.setActiveSpot(nextSpot);
            // Re-close lockers cleanly on new round so searching stays fun
            for (let i = 0; i < world.interactives.length; i++) {
              const it = world.interactives[i];
              if (it.id.startsWith('rabbit-locker-') && it.isOpen) {
                it.isOpen = false;
                it.actionLabel = 'Abrir Locker';
              }
            }
            setFindRabbitHud((prev) => ({
              ...prev,
              p1Score: fr.p1Score,
              p2Score: fr.p2Score,
            }));
            showToast(
              `🐰 ¡Punto para ${req.isP1 ? sessionConfig.p1Name : sessionConfig.p2Name}! Busca el siguiente conejo`
            );
          }
        } else if (req.isP1) {
          onlineClient?.sendRabbitClaim(fr.spotIndex);
        }
      }

      // Tick El Piso es Lava Minigame
      const fl = floorLavaRef.current;
      if (fl.active) {
        lavaArenaDirty = true;
        const minPitchX = SOCCER_FIELD.cx - (SOCCER_FIELD.width / 2 - 0.8);
        const maxPitchX = SOCCER_FIELD.cx + (SOCCER_FIELD.width / 2 - 0.8);
        const minPitchZ = SOCCER_FIELD.cz - (SOCCER_FIELD.depth / 2 - 0.8);
        const maxPitchZ = SOCCER_FIELD.cz + (SOCCER_FIELD.depth / 2 - 0.8);
        player.x = THREE.MathUtils.clamp(player.x, minPitchX, maxPitchX);
        player.z = THREE.MathUtils.clamp(player.z, minPitchZ, maxPitchZ);
        if (isLocalSplit) {
          player2.x = THREE.MathUtils.clamp(player2.x, minPitchX, maxPitchX);
          player2.z = THREE.MathUtils.clamp(player2.z, minPitchZ, maxPitchZ);
        }

        if (fl.phase === 'countdown') {
          const prevC = Math.ceil(fl.countdown);
          fl.countdown = Math.max(0, fl.countdown - delta);
          fl.phaseTimer = fl.countdown;
          const nextC = Math.ceil(fl.countdown);
          if (nextC !== prevC && nextC > 0) {
            retroAudio.playCountdownBeep(
              false,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
          if (fl.countdown <= 0 && fl.isLocal) {
            fl.round = 1;
            fl.phase = 'white';
            fl.phaseTimer = 2.6;
            fl.rouletteAccum = 0;
            fl.boardColors = generateBalancedLavaBoard();
            fl.targetColor = Math.floor(Math.random() * LAVA_COLORS.length);
            fl.burnSent = false;
            world.setSoccerArenaMode('white', fl.boardColors, fl.targetColor);
            retroAudio.playRouletteTick(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast('🎡 Ronda 1: ¡Girando ruleta de color!');
          }
        } else if (fl.phase === 'white') {
          fl.phaseTimer = Math.max(0, fl.phaseTimer - delta);
          fl.rouletteAccum += delta;
          if (fl.rouletteAccum >= 0.11) {
            fl.rouletteAccum -= 0.11;
            fl.rouletteIdx = (fl.rouletteIdx + 1) % LAVA_COLORS.length;
            retroAudio.playRouletteTick(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
          if (fl.isLocal && fl.phaseTimer <= 0) {
            fl.phase = 'seek';
            fl.rouletteIdx = fl.targetColor;
            fl.phaseTimer = Math.max(3.6, 6.2 - (fl.round - 1) * 0.45);
            world.setSoccerArenaMode('colors', fl.boardColors, fl.targetColor);
            retroAudio.playRouletteLand(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            const cName = LAVA_COLORS[fl.targetColor]?.name || 'Seguro';
            showToast(`🏃 ¡Párate en el color ${cName}!`);
          }
        } else if (fl.phase === 'seek') {
          fl.phaseTimer = Math.max(0, fl.phaseTimer - delta);
          if (fl.isLocal && fl.phaseTimer <= 0) {
            fl.phase = 'lava';
            fl.phaseTimer = 3.2;
            fl.burnSent = false;
            world.setSoccerArenaMode('lava', fl.boardColors, fl.targetColor);
            retroAudio.playLavaErupt(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast('🔥 ¡EL PISO ES LAVA! ¡No pises la lava!');
          }
        } else if (fl.phase === 'lava') {
          fl.phaseTimer = Math.max(0, fl.phaseTimer - delta);
          const p1Burned = player.y <= 0.32 && world.isSoccerLavaAt(player.x, player.z);
          const p2Burned =
            fl.isLocal &&
            (isLocalSplit || soloAiActiveRef.current) &&
            player2.y <= 0.32 &&
            world.isSoccerLavaAt(player2.x, player2.z);

          if (p1Burned || p2Burned) {
            const burnedActor = p1Burned ? player : player2;
            spawnShards(burnedActor.x, 0.5, burnedActor.z, 'appleRed', 10);
            retroAudio.playLavaBurn(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            retroAudio.playPainScream(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 42);
            setLavaPainFlash(true);
            window.setTimeout(() => setLavaPainFlash(false), 1100);

            if (fl.isLocal) {
              const p1Won = !p1Burned;
              const wName = p1Won ? sessionConfig.p1Name : sessionConfig.p2Name;
              const bName = p1Burned ? sessionConfig.p1Name : sessionConfig.p2Name;
              fl.active = false;
              fl.phase = 'idle';
              world.setSoccerArenaMode('grass');
              lavaArenaDirty = false;
              setFloorLavaHud((prev) => ({ ...prev, active: false }));
              setFloorLavaWinner({
                winnerName: wName,
                iWon: p1Won,
                round: fl.round,
                opponentId: 'local-p2',
                opponentName: fl.opponentName,
                isLocal: true,
              });
              if (p1Won) {
                setEconomy((prev) => ({
                  ...prev,
                  coins: prev.coins + 100,
                  rewardCookies: (prev.rewardCookies || 0) + 1,
                }));
                retroAudio.playSuccess(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
              }
              showToast(`🤕 ¡AAAY! ¡${bName} se quemó en la lava! Ganó ${wName}`);
            } else if (!fl.burnSent) {
              fl.burnSent = true;
              onlineClient?.sendLavaBurned();
              showToast('🤕 ¡AAAY! ¡El piso es lava, me quemé!');
            }
          } else if (fl.isLocal && fl.phaseTimer <= 0) {
            fl.round += 1;
            fl.phase = 'white';
            fl.phaseTimer = 2.6;
            fl.rouletteAccum = 0;
            fl.boardColors = generateBalancedLavaBoard();
            fl.targetColor = Math.floor(Math.random() * LAVA_COLORS.length);
            world.setSoccerArenaMode('white', fl.boardColors, fl.targetColor);
            retroAudio.playRouletteTick(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(`🎡 Ronda ${fl.round}: ¡Girando ruleta de color!`);
          }
        }
      } else if (lavaArenaDirty) {
        lavaArenaDirty = false;
        world.setSoccerArenaMode('grass');
      }

      // Tick Míniminijuego (Enanismo + Scream Gigante + Jugo de Tomate)
      const ms = miniScreamRef.current;
      screamGiant.root.visible = ms.active;
      if (!ms.active) {
        if (pisotonShadowGroup.visible) pisotonShadowGroup.visible = false;
        if (slappedMaskSprite.visible) slappedMaskSprite.visible = false;
        if (screamStunHalo.visible) screamStunHalo.visible = false;
        if (screamTomatoProjGroup.visible) {
          screamTomatoProj.active = false;
          screamTomatoProjGroup.visible = false;
        }
        for (let oi = 0; oi < screamStunOrbs.length; oi++) screamStunOrbs[oi].group.visible = false;
        for (let si = 0; si < screamSparkles.length; si++) screamSparkles[si].group.visible = false;
        if (craterMeshes.length > 0) clearScreamCraters();
      }
      if (ms.active) {
        const minPitchX = SOCCER_FIELD.cx - (SOCCER_FIELD.width / 2 - 0.8);
        const maxPitchX = SOCCER_FIELD.cx + (SOCCER_FIELD.width / 2 - 0.8);
        const minPitchZ = SOCCER_FIELD.cz - (SOCCER_FIELD.depth / 2 - 0.8);
        const maxPitchZ = SOCCER_FIELD.cz + (SOCCER_FIELD.depth / 2 - 0.8);
        player.x = THREE.MathUtils.clamp(player.x, minPitchX, maxPitchX);
        player.z = THREE.MathUtils.clamp(player.z, minPitchZ, maxPitchZ);
        if (isLocalSplit) {
          player2.x = THREE.MathUtils.clamp(player2.x, minPitchX, maxPitchX);
          player2.z = THREE.MathUtils.clamp(player2.z, minPitchZ, maxPitchZ);
        }
        if (ms.p1Invuln > 0) ms.p1Invuln = Math.max(0, ms.p1Invuln - delta);
        if (ms.p2Invuln > 0) ms.p2Invuln = Math.max(0, ms.p2Invuln - delta);

        if (ms.phase === 'countdown') {
          if (ms.playerIsScream) {
            nubelle.root.visible = false;
            ms.giantX = player.x;
            ms.giantZ = player.z;
            ms.giantYaw = player.yaw;
          }
          const prevC = Math.ceil(ms.countdown);
          ms.countdown = Math.max(0, ms.countdown - delta);
          const nextC = Math.ceil(ms.countdown);
          if (nextC !== prevC && nextC > 0) {
            retroAudio.playCountdownBeep(
              false,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
          screamGiant.root.position.set(ms.giantX, 0, ms.giantZ);
          screamGiant.root.rotation.y = ms.giantYaw;
          screamGiant.update(t, false, ms.footTier);
          if (ms.countdown <= 0) {
            ms.phase = 'playing';
            ms.growTimer = 0;
            retroAudio.playCountdownBeep(
              true,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(
              ms.playerIsScream
                ? '👻 ¡Eres El Scream! Usa Pisotón o Mímica + Salto'
                : '👻 ¡Huye! ¡Los pies de Scream crecen cada 10s!'
            );
          }
        } else if (ms.phase === 'playing') {
          const isCoordinator = ms.isLocal || Boolean(onlineClient?.getIsHost());
          if (!ms.playerIsScream) {
          if (isCoordinator) {
            ms.growTimer += delta;
            if (ms.growTimer >= 10.0) {
              ms.growTimer -= 10.0;
              ms.footTier += 1;
              screamGiant.setFootScale(1 + ms.footTier * 0.48);
              retroAudio.playGiantStomp(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume,
                ms.footTier
              );
              triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 28);
              showToast(`👻 ¡Los pies de Scream crecieron! (Nivel ${ms.footTier + 1})`);
            }

            // Pick closest active player target (preferring non-invulnerable)
            let targetX = player.x;
            let targetZ = player.z;
            let bestScore = Math.hypot(player.x - ms.giantX, player.z - ms.giantZ) + (ms.p1Invuln > 0 ? 40 : 0);
            if (ms.isLocal && isLocalSplit) {
              const s2 = Math.hypot(player2.x - ms.giantX, player2.z - ms.giantZ) + (ms.p2Invuln > 0 ? 40 : 0);
              if (s2 < bestScore) {
                bestScore = s2;
                targetX = player2.x;
                targetZ = player2.z;
              }
            } else if (!ms.isLocal) {
              remotePlayers.forEach((rp) => {
                const sRem = Math.hypot(rp.renderX - ms.giantX, rp.renderZ - ms.giantZ);
                if (sRem < bestScore) {
                  bestScore = sRem;
                  targetX = rp.renderX;
                  targetZ = rp.renderZ;
                }
              });
            }

            const dx = targetX - ms.giantX;
            const dz = targetZ - ms.giantZ;
            const distToTarget = Math.hypot(dx, dz);
            if (ms.stunTimer > 0) {
              ms.giantMoving = false;
            } else if (distToTarget > 0.25) {
              ms.giantMoving = true;
              const speed = 6.9 + Math.min(3.4, ms.footTier * 0.42);
              const inv = 1 / distToTarget;
              ms.giantX = THREE.MathUtils.clamp(
                ms.giantX + dx * inv * speed * delta,
                SOCCER_FIELD.cx - (SOCCER_FIELD.width / 2 - 1.8),
                SOCCER_FIELD.cx + (SOCCER_FIELD.width / 2 - 1.8)
              );
              ms.giantZ = THREE.MathUtils.clamp(
                ms.giantZ + dz * inv * speed * delta,
                SOCCER_FIELD.cz - (SOCCER_FIELD.depth / 2 - 1.8),
                SOCCER_FIELD.cz + (SOCCER_FIELD.depth / 2 - 1.8)
              );
              const targetYaw = Math.atan2(dx, dz);
              let yDiff = targetYaw - ms.giantYaw;
              while (yDiff > Math.PI) yDiff -= Math.PI * 2;
              while (yDiff < -Math.PI) yDiff += Math.PI * 2;
              ms.giantYaw += yDiff * Math.min(1, delta * 8);
            } else {
              ms.giantMoving = false;
            }
          } else {
            ms.giantX = THREE.MathUtils.damp(ms.giantX, ms.targetGiantX, 12, delta);
            ms.giantZ = THREE.MathUtils.damp(ms.giantZ, ms.targetGiantZ, 12, delta);
            let yDiff = ms.targetGiantYaw - ms.giantYaw;
            while (yDiff > Math.PI) yDiff -= Math.PI * 2;
            while (yDiff < -Math.PI) yDiff += Math.PI * 2;
            ms.giantYaw += yDiff * Math.min(1, delta * 12);
            if (ms.targetFootTier !== ms.footTier) {
              ms.footTier = ms.targetFootTier;
              screamGiant.setFootScale(1 + ms.footTier * 0.48);
              retroAudio.playGiantStomp(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume,
                ms.footTier
              );
              showToast(`👻 ¡Los pies de Scream crecieron! (Nivel ${ms.footTier + 1})`);
            }
          }

          screamGiant.root.position.set(ms.giantX, 0, ms.giantZ);
          screamGiant.root.rotation.y = ms.giantYaw;
          screamGiant.update(t, ms.giantMoving, ms.footTier);

          // Check Stomp Collision on P1 (and P2 if local split) against both oversized feet
          const footScale = 1 + ms.footTier * 0.48;
          const stanceHalf = (0.28 + (footScale - 1) * 0.14) * 1.68;
          const hitR = 0.38 * 1.68 * footScale + 0.24;
          const cosY = Math.cos(ms.giantYaw);
          const sinY = Math.sin(ms.giantYaw);
          const leftFootX = ms.giantX - cosY * stanceHalf;
          const leftFootZ = ms.giantZ + sinY * stanceHalf;
          const rightFootX = ms.giantX + cosY * stanceHalf;
          const rightFootZ = ms.giantZ - sinY * stanceHalf;

          const checkStompOn = (actor: PlayerRuntime, invuln: number): boolean => {
            if (invuln > 0 || actor.y >= 0.75 * footScale) return false;
            const dL = Math.hypot(actor.x - leftFootX, actor.z - leftFootZ);
            const dR = Math.hypot(actor.x - rightFootX, actor.z - rightFootZ);
            return dL <= hitR || dR <= hitR;
          };

          if (checkStompOn(player, ms.p1Invuln)) {
            ms.p1Invuln = 1.7;
            const awayAng = Math.atan2(player.z - ms.giantZ, player.x - ms.giantX);
            player.knockVx = Math.cos(awayAng) * 9.5;
            player.knockVz = Math.sin(awayAng) * 9.5;
            player.vy = 5.2;
            player.grounded = false;
            spawnTomatoSplatter(player.x, player.z);
            retroAudio.playTomatoSplat(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            retroAudio.playPainScream(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 45);
            setTomatoSplashFlash(true);
            window.setTimeout(() => setTomatoSplashFlash(false), 850);

            if (ms.isLocal) {
              ms.p1Stomps += 1;
              if (ms.p1Stomps >= 3) {
                ms.active = false;
                ms.phase = 'idle';
                clearTomatoPuddles();
                setMiniScreamHud((prev) => ({ ...prev, active: false, p1Stomps: 3 }));
                setMiniScreamWinner({
                  winnerName: sessionConfig.p2Name,
                  iWon: false,
                  p1Stomps: 3,
                  p2Stomps: ms.p2Stomps,
                  opponentId: 'local-p2',
                  opponentName: ms.opponentName,
                  isLocal: true,
                });
                retroAudio.playFail(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                showToast(`🍅 ¡${sessionConfig.p1Name} fue pisado 3 veces! Ganó ${sessionConfig.p2Name}`);
              } else {
                showToast(`🍅 ¡Scream aplastó a ${sessionConfig.p1Name}! (${ms.p1Stomps}/3)`);
              }
            } else {
              onlineClient?.sendMiniStomp(onlineClient.selfId, player.x, player.z);
            }
          }

          if (ms.active && ms.isLocal && (isLocalSplit || soloAiActiveRef.current) && checkStompOn(player2, ms.p2Invuln)) {
            ms.p2Invuln = 1.7;
            const awayAng2 = Math.atan2(player2.z - ms.giantZ, player2.x - ms.giantX);
            player2.knockVx = Math.cos(awayAng2) * 9.5;
            player2.knockVz = Math.sin(awayAng2) * 9.5;
            player2.vy = 5.2;
            player2.grounded = false;
            spawnTomatoSplatter(player2.x, player2.z);
            retroAudio.playTomatoSplat(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            retroAudio.playPainScream(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 45);
            ms.p2Stomps += 1;
            if (ms.p2Stomps >= 3) {
              ms.active = false;
              ms.phase = 'idle';
              clearTomatoPuddles();
              setMiniScreamHud((prev) => ({ ...prev, active: false, p2Stomps: 3 }));
              setMiniScreamWinner({
                winnerName: sessionConfig.p1Name,
                iWon: true,
                p1Stomps: ms.p1Stomps,
                p2Stomps: 3,
                opponentId: 'local-p2',
                opponentName: ms.opponentName,
                isLocal: true,
              });
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
              retroAudio.playSuccess(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🏆 ¡${sessionConfig.p2Name} fue pisado 3 veces! ¡Ganaste!`);
            } else {
              showToast(`🍅 ¡Scream aplastó a ${sessionConfig.p2Name}! (${ms.p2Stomps}/3)`);
            }
          }
          }
          // Playable Scream abilities (Pisotón with shadow/shout/crater/stuck foot & Mímica + Salto Máscara)
          if (ms.pisotonCd > 0) ms.pisotonCd = Math.max(0, ms.pisotonCd - delta);
          if (ms.leapCd > 0) ms.leapCd = Math.max(0, ms.leapCd - delta);
          if (ms.survivorMaskTimer > 0) ms.survivorMaskTimer = Math.max(0, ms.survivorMaskTimer - delta);

          if (ms.playerIsScream) {
            nubelle.root.visible = false;
            ms.giantX = player.x;
            ms.giantZ = player.z;
            ms.giantYaw = player.yaw;
            ms.giantMoving = player.isMoving;
            ms.timeLeft = Math.max(0, ms.timeLeft - delta);

            // Handle Mimic transform toggle
            if (screamMimicQueueRef.current) {
              screamMimicQueueRef.current = false;
              if (ms.pisotonPhase === 'none') {
                ms.mimicActive = !ms.mimicActive;
                retroAudio.playMimicPoof(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                spawnShards(ms.giantX, 0.8, ms.giantZ, 'window', 10);
                showToast(
                  ms.mimicActive
                    ? '🪞 ¡MÍMICA activa! +15% velocidad y Salto con máscara'
                    : '👻 Volviste a tu forma Scream gigante'
                );
              }
            }

            // Trigger PISOTÓN (auto-aim onto survivor + 1.0s trembling overhead!)
            if (screamPisotonQueueRef.current) {
              screamPisotonQueueRef.current = false;
              if (!ms.mimicActive && ms.pisotonPhase === 'none' && ms.pisotonCd <= 0 && ms.stunTimer <= 0) {
                ms.pisotonPhase = 'windup';
                ms.pisotonTimer = 1.0;
                const rawDx = player2.x - ms.giantX;
                const rawDz = player2.z - ms.giantZ;
                const rawDist = Math.hypot(rawDx, rawDz);
                const maxAimReach = 12.5;
                if (rawDist > 0.01) {
                  ms.giantYaw = Math.atan2(rawDx, rawDz);
                }
                const clampedAim = Math.min(rawDist, maxAimReach);
                const aimDirX = rawDist > 0.01 ? rawDx / rawDist : Math.sin(ms.giantYaw);
                const aimDirZ = rawDist > 0.01 ? rawDz / rawDist : Math.cos(ms.giantYaw);
                ms.pisotonTargetX = THREE.MathUtils.clamp(
                  ms.giantX + aimDirX * clampedAim,
                  minPitchX + 1.5,
                  maxPitchX - 1.5
                );
                ms.pisotonTargetZ = THREE.MathUtils.clamp(
                  ms.giantZ + aimDirZ * clampedAim,
                  minPitchZ + 1.5,
                  maxPitchZ - 1.5
                );
                pisotonShadowGroup.position.set(ms.pisotonTargetX, 0.09, ms.pisotonTargetZ);
                pisotonShadowGroup.visible = true;
                retroAudio.playPisotonShout(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 36);
                showToast('🦶 ¡PISOOOOOOOTÓN AUTO-AIM! ¡Tiembla 1s, esquívalo!');
              }
            }

            // Trigger SALTO ADELANTE (only in Mímica mode)
            if (screamLeapQueueRef.current) {
              screamLeapQueueRef.current = false;
              if (ms.mimicActive && ms.leapCd <= 0) {
                ms.leapCd = 2.6;
                ms.leapTimer = 0.42;
                ms.leapVx = Math.sin(ms.giantYaw) * 19.5;
                ms.leapVz = Math.cos(ms.giantYaw) * 19.5;
                retroAudio.playSillyBoing(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
              }
            }

            // Update Leap motion & Mask slap hit check
            if (ms.leapTimer > 0) {
              ms.leapTimer = Math.max(0, ms.leapTimer - delta);
              player.x = THREE.MathUtils.clamp(player.x + ms.leapVx * delta, minPitchX, maxPitchX);
              player.z = THREE.MathUtils.clamp(player.z + ms.leapVz * delta, minPitchZ, maxPitchZ);
              ms.giantX = player.x;
              ms.giantZ = player.z;
              const distLeap = Math.hypot(player2.x - ms.giantX, player2.z - ms.giantZ);
              if (distLeap < 1.45 && ms.p2Invuln <= 0) {
                ms.p2Invuln = 1.9;
                ms.survivorMaskTimer = 2.4;
                ms.survivorHp = Math.max(0, ms.survivorHp - 15);
                ms.leapTimer = 0;
                retroAudio.playMaskSlap(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                spawnTomatoSplatter(player2.x, player2.z);
                showToast(`🎭 ¡Le pusiste la máscara! Salud superviviente: ${ms.survivorHp}%`);
              }
            }

            // Update Pisotón state machine
            const targetRigScale = ms.mimicActive ? 0.34 : 1.68;
            screamGiant.root.scale.setScalar(
              THREE.MathUtils.damp(screamGiant.root.scale.x, targetRigScale, 12, delta)
            );
            if (ms.pisotonPhase === 'windup') {
              ms.pisotonTimer -= delta;
              const tremble = 0.24;
              const pulse = 0.94 + Math.sin(t * 36) * 0.12;
              pisotonShadowGroup.scale.setScalar(pulse);
              pisotonShadowGroup.position.set(
                ms.pisotonTargetX + Math.sin(t * 72) * 0.09,
                0.09,
                ms.pisotonTargetZ + Math.cos(t * 68) * 0.09
              );
              const targetReachDist = Math.hypot(
                ms.pisotonTargetX - ms.giantX,
                ms.pisotonTargetZ - ms.giantZ
              );
              const curScale = Math.max(0.3, screamGiant.root.scale.x);
              screamGiant.rightFootGroup.scale.setScalar(2.65);
              // Intense 1s overhead trembling directly above target before slamming down
              screamGiant.rightFootGroup.position.set(
                0.3 + Math.sin(t * 78) * tremble,
                1.85 + Math.cos(t * 64) * 0.16,
                Math.min(7.5, targetReachDist / curScale) + Math.sin(t * 82) * tremble
              );
              screamGiant.rightFootGroup.rotation.z = Math.sin(t * 66) * 0.14;
              if (ms.pisotonTimer <= 0) {
                pisotonShadowGroup.visible = false;
                screamGiant.rightFootGroup.position.y = 0;
                screamGiant.rightFootGroup.rotation.z = 0;
                const dSurv = Math.hypot(
                  player2.x - ms.pisotonTargetX,
                  player2.z - ms.pisotonTargetZ
                );
                retroAudio.playGiantStomp(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume,
                  2
                );
                if (dSurv <= 2.65 && player2.y < 1.25 && ms.p2Invuln <= 0) {
                  ms.p2Invuln = 1.8;
                  ms.survivorHp = Math.max(0, ms.survivorHp - 15);
                  spawnTomatoSplatter(player2.x, player2.z);
                  retroAudio.playPainScream(
                    settingsRef.current.sfxEnabled,
                    settingsRef.current.volume
                  );
                  showToast(`💥 ¡PISOTÓN CERTERO! Salud superviviente: ${ms.survivorHp}%`);
                  ms.pisotonPhase = 'none';
                  ms.pisotonCd = 3.5;
                  screamGiant.bodyGroup.rotation.x = 0;
                  screamGiant.rightFootGroup.scale.setScalar(1);
                  screamGiant.rightFootGroup.position.set(0.3, 0, 0);
                } else {
                  // Missed! Create permanent crater & trap foot for 2 seconds!
                  spawnScreamCrater(ms.pisotonTargetX, ms.pisotonTargetZ);
                  ms.pisotonPhase = 'stuck';
                  ms.pisotonTimer = 2.0;
                  spawnShards(ms.pisotonTargetX, 0.25, ms.pisotonTargetZ, 'door', 14);
                  showToast('🕳️ ¡Fallaste! Cráter creado · ¡Pie atorado 2s!');
                }
              }
            } else if (ms.pisotonPhase === 'stuck') {
              ms.pisotonTimer -= delta;
              const targetReachDist = Math.hypot(
                ms.pisotonTargetX - ms.giantX,
                ms.pisotonTargetZ - ms.giantZ
              );
              const curScale = Math.max(0.3, screamGiant.root.scale.x);
              // Struggling animation pulling stretched stuck foot free
              screamGiant.rightFootGroup.position.z = Math.min(6.4, targetReachDist / curScale);
              screamGiant.rightFootGroup.position.y = -0.18;
              screamGiant.bodyGroup.rotation.x = -0.22 + Math.sin(t * 24) * 0.14;
              screamGiant.bodyGroup.rotation.z = Math.cos(t * 20) * 0.12;
              if (ms.pisotonTimer <= 0) {
                ms.pisotonPhase = 'none';
                ms.pisotonCd = 3.5;
                screamGiant.bodyGroup.rotation.x = 0;
                screamGiant.bodyGroup.rotation.z = 0;
                screamGiant.rightFootGroup.scale.setScalar(1);
                screamGiant.rightFootGroup.position.set(0.3, 0, 0);
                // Keep Scream just outside the crater rim so it never soft-locks itself
                const cDx = player.x - ms.pisotonTargetX;
                const cDz = player.z - ms.pisotonTargetZ;
                const cDist = Math.hypot(cDx, cDz);
                const minFree = 2.9;
                if (cDist < minFree) {
                  const nx = cDist > 0.01 ? cDx / cDist : -Math.sin(ms.giantYaw);
                  const nz = cDist > 0.01 ? cDz / cDist : -Math.cos(ms.giantYaw);
                  player.x = THREE.MathUtils.clamp(ms.pisotonTargetX + nx * minFree, minPitchX, maxPitchX);
                  player.z = THREE.MathUtils.clamp(ms.pisotonTargetZ + nz * minFree, minPitchZ, maxPitchZ);
                  ms.giantX = player.x;
                  ms.giantZ = player.z;
                }
              }
            } else {
              pisotonShadowGroup.visible = false;
              screamGiant.bodyGroup.rotation.x = 0;
              screamGiant.bodyGroup.rotation.z = 0;
            }

            screamGiant.root.position.set(
              ms.giantX,
              ms.leapTimer > 0 ? Math.sin((ms.leapTimer / 0.42) * Math.PI) * 1.45 : 0,
              ms.giantZ
            );
            screamGiant.root.rotation.y = ms.giantYaw;
            if (ms.pisotonPhase === 'none') {
              screamGiant.update(t, ms.giantMoving, ms.footTier);
            }

            // Show slapped mask on survivor's face
            if (ms.survivorMaskTimer > 0) {
              slappedMaskSprite.visible = true;
              slappedMaskSprite.position.set(player2.x, player2.y + 0.95, player2.z);
            } else {
              slappedMaskSprite.visible = false;
            }

            // End condition: Scream wins at 0% HP, Survivor wins at timer 0
            if (ms.survivorHp <= 0 || ms.timeLeft <= 0) {
              const screamWon = ms.survivorHp <= 0;
              ms.active = false;
              ms.phase = 'idle';
              nubelle.root.visible = true;
              pisotonShadowGroup.visible = false;
              slappedMaskSprite.visible = false;
              clearTomatoPuddles();
              clearScreamCraters();
              setMiniScreamHud((prev) => ({ ...prev, active: false }));
              setMiniScreamWinner({
                winnerName: screamWon ? sessionConfig.p1Name : ms.opponentName,
                iWon: screamWon,
                p1Stomps: ms.p1Stomps,
                p2Stomps: Math.round((100 - ms.survivorHp) / 15),
                opponentId: 'local-p2',
                opponentName: ms.opponentName,
                isLocal: true,
                reasonText: screamWon
                  ? '¡Dejaste al superviviente en 0% de salud!'
                  : `¡${ms.opponentName} sobrevivió los 60s con ${ms.survivorHp}% de salud!`,
              });
              if (screamWon) {
                setEconomy((prev) => ({
                  ...prev,
                  coins: prev.coins + 100,
                  rewardCookies: (prev.rewardCookies || 0) + 1,
                }));
                retroAudio.playSuccess(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
              }
            }
          }

          // Scream 1s paralysis timer & lightning halo + Electric Stun Orbs + Ground Sparkles & Giant Tomato
          if (ms.stunTimer > 0) {
            ms.stunTimer = Math.max(0, ms.stunTimer - delta);
            screamStunHalo.visible = true;
            screamStunHalo.position.set(ms.giantX, 1.35, ms.giantZ);
            screamStunHalo.rotation.y = t * 14;
            screamGiant.root.position.x = ms.giantX + Math.sin(t * 48) * 0.16;
            screamGiant.root.position.z = ms.giantZ + Math.cos(t * 48) * 0.16;
          } else {
            screamStunHalo.visible = false;
          }

          const survivorActor = ms.playerIsScream ? player2 : player;
          // 1. Update Electric Stun Power-Up Orbs
          for (let oi = 0; oi < screamStunOrbs.length; oi++) {
            const orb = screamStunOrbs[oi];
            if (orb.respawnTimer > 0) {
              orb.respawnTimer = Math.max(0, orb.respawnTimer - delta);
              orb.group.visible = orb.respawnTimer <= 0;
            } else {
              orb.group.visible = true;
              orb.core.rotation.y = t * 3.4 + oi;
              orb.core.position.y = 0.95 + Math.sin(t * 4.2 + oi) * 0.18;
              if (
                ms.active &&
                Math.hypot(survivorActor.x - orb.x, survivorActor.z - orb.z) <= 1.85
              ) {
                orb.respawnTimer = 11.0;
                orb.group.visible = false;
                if (ms.playerIsScream) {
                  // AI survivor triggers immediate 1s stun on player-Scream!
                  ms.stunTimer = 1.0;
                  retroAudio.playScreamStun(settingsRef.current.sfxEnabled, settingsRef.current.volume);
                  showToast(`⚡ ¡${ms.opponentName} usó un poder y te paralizó 1s!`);
                } else {
                  ms.stunCharges = Math.min(2, ms.stunCharges + 1);
                  retroAudio.playSparkleDig(settingsRef.current.sfxEnabled, settingsRef.current.volume);
                  showToast('⚡ ¡Poder obtenido! Toca "Paralizar" para congelar a Scream 1s');
                }
              }
            }
          }

          // 2. Update Ground Sparkles ("brillos en la tierra")
          for (let si = 0; si < screamSparkles.length; si++) {
            const sp = screamSparkles[si];
            if (sp.respawnTimer > 0) {
              sp.respawnTimer = Math.max(0, sp.respawnTimer - delta);
              sp.group.visible = sp.respawnTimer <= 0;
            } else {
              sp.group.visible = true;
              const tw = 0.72 + Math.sin(t * 8.5 + si * 1.9) * 0.35;
              sp.starA.scale.setScalar(tw);
              sp.starA.rotation.y = t * 5 + si;
              sp.starB.rotation.y = -t * 4 + si;
              sp.starB.position.y = 0.48 + Math.sin(t * 6.5 + si) * 0.14;
            }
          }

          // Survivor contextual button dig near sparkle
          if (screamSparkleDigQueueRef.current) {
            screamSparkleDigQueueRef.current = false;
            if (!ms.playerIsScream && ms.active) {
              for (let si = 0; si < screamSparkles.length; si++) {
                const sp = screamSparkles[si];
                if (sp.respawnTimer <= 0 && Math.hypot(player.x - sp.x, player.z - sp.z) <= 3.6) {
                  sp.respawnTimer = 9.0;
                  sp.group.visible = false;
                  ms.giantTomatoes = Math.min(2, ms.giantTomatoes + 1);
                  spawnShards(sp.x, 0.35, sp.z, 'tomatoRed', 10);
                  retroAudio.playSparkleDig(settingsRef.current.sfxEnabled, settingsRef.current.volume);
                  showToast('🍅 ¡Tomate gigante listo! Toca Lanzar contra Scream');
                  break;
                }
              }
            }
          }

          // Trigger Stun Power-Up charge
          if (screamUseStunQueueRef.current) {
            screamUseStunQueueRef.current = false;
            if (!ms.playerIsScream && ms.active && ms.stunCharges > 0) {
              ms.stunCharges -= 1;
              ms.stunTimer = 1.0;
              spawnShards(ms.giantX, 1.8, ms.giantZ, 'window', 14);
              retroAudio.playScreamStun(settingsRef.current.sfxEnabled, settingsRef.current.volume);
              showToast('⚡ ¡Paralizaste a Scream por 1 segundo!');
            }
          }

          // Throw Giant Tomato at Scream
          if (screamThrowTomatoQueueRef.current) {
            screamThrowTomatoQueueRef.current = false;
            if (!ms.playerIsScream && ms.active && ms.giantTomatoes > 0 && !screamTomatoProj.active) {
              ms.giantTomatoes -= 1;
              const dxT = ms.giantX - player.x;
              const dzT = ms.giantZ - player.z;
              const lenT = Math.max(0.1, Math.hypot(dxT, dzT));
              screamTomatoProj.active = true;
              screamTomatoProj.x = player.x + (dxT / lenT) * 1.4;
              screamTomatoProj.y = 1.5;
              screamTomatoProj.z = player.z + (dzT / lenT) * 1.4;
              screamTomatoProj.vx = (dxT / lenT) * 28.0;
              screamTomatoProj.vy = 2.6;
              screamTomatoProj.vz = (dzT / lenT) * 28.0;
              screamTomatoProj.life = 1.8;
              screamTomatoProjGroup.visible = true;
              retroAudio.playSillyBoing(settingsRef.current.sfxEnabled, settingsRef.current.volume);
            }
          }

          // Step Thrown Giant Tomato Projectile
          if (screamTomatoProj.active) {
            screamTomatoProj.life -= delta;
            screamTomatoProj.x += screamTomatoProj.vx * delta;
            screamTomatoProj.y += screamTomatoProj.vy * delta;
            screamTomatoProj.z += screamTomatoProj.vz * delta;
            screamTomatoProj.vy -= 5.5 * delta;
            screamTomatoProjGroup.position.set(
              screamTomatoProj.x,
              Math.max(0.9, screamTomatoProj.y),
              screamTomatoProj.z
            );
            screamTomatoProjGroup.rotation.x += delta * 10;
            const dHit = Math.hypot(
              screamTomatoProj.x - ms.giantX,
              screamTomatoProj.z - ms.giantZ
            );
            if (dHit <= 2.95) {
              screamTomatoProj.active = false;
              screamTomatoProjGroup.visible = false;
              ms.stunTimer = 1.0;
              const pushAng = Math.atan2(ms.giantZ - player.z, ms.giantX - player.x);
              ms.giantX = THREE.MathUtils.clamp(ms.giantX + Math.cos(pushAng) * 3.2, minPitchX + 1.4, maxPitchX - 1.4);
              ms.giantZ = THREE.MathUtils.clamp(ms.giantZ + Math.sin(pushAng) * 3.2, minPitchZ + 1.4, maxPitchZ - 1.4);
              spawnTomatoSplatter(ms.giantX, ms.giantZ);
              retroAudio.playTomatoSplat(settingsRef.current.sfxEnabled, settingsRef.current.volume);
              retroAudio.playScreamStun(settingsRef.current.sfxEnabled, settingsRef.current.volume);
              showToast('🍅💥 ¡Tomatazo gigante! Scream paralizado 1s');
            } else if (screamTomatoProj.life <= 0) {
              screamTomatoProj.active = false;
              screamTomatoProjGroup.visible = false;
            }
          }
        }
      }

      // Tick Equilibrion (Volcán y Cadena)
      const eq = equilibrionRef.current;
      if (eq.active) {
        const finPos = world.equilibrion.getFinishPos();
        const startPos = world.equilibrion.getStartPos();
        if (eq.phase === 'countdown') {
          const prevC = Math.ceil(eq.countdown);
          eq.countdown = Math.max(0, eq.countdown - delta);
          const nextC = Math.ceil(eq.countdown);
          if (nextC !== prevC && nextC > 0) {
            retroAudio.playCountdownBeep(
              false,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
          if (eq.countdown <= 0) {
            if (eq.isLocal) {
              eq.phase = 'playing';
              retroAudio.playCountdownBeep(
                true,
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('⛓️ ¡Equilibrion iniciado! Cruza hasta la corona del volcán');
            } else {
              // Wait briefly for server/host go signal, fallback after 0.6s grace
              eq.countdown = -0.6;
              eq.phase = 'playing';
            }
          }
        } else if (eq.phase === 'playing') {
          // Check glowing 8-bit 2D lateral mode power-up on the chain (20s duration)
          if (world.equilibrion.checkRetroPowerUpHit(player.x, player.y, player.z, 0.58)) {
            eq.retro2dTimer = 20.0;
            retroAudio.playSparkleDig(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 32);
            showToast('🕹️ ¡Modo 8-Bit 2D (20s)! Plataformas suben y bajan · Lava 3D');
          }
          if (eq.retro2dTimer > 0) {
            eq.retro2dTimer = Math.max(0, eq.retro2dTimer - delta);
            if (eq.retro2dTimer <= 0) {
              showToast('🎮 Volviste a la vista 3D normal');
            }
          }
          const haz = world.equilibrion.checkHazardHit(player.x, player.y, player.z, 0.36);
          if (haz || player.y <= 0.9) {
            eq.falls += 1;
            retroAudio.playLavaSplashPop(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 36);
            spawnShards(player.x, Math.max(0.5, player.y), player.z, 'appleRed', 10);
            player.x = startPos.x - 1.0;
            player.y = startPos.y;
            player.z = startPos.z;
            player.vy = 0;
            player.grounded = true;
            showToast(
              haz === 'skull'
                ? '💀 ¡Una calavera te tiró! Regresas a la orilla'
                : haz === 'rock'
                  ? '🪨 ¡Te golpeó una roca de lava! Regresas a la orilla'
                  : '🔥 ¡Caíste en la lava! Regresas a la orilla'
            );
          } else if (player.z >= finPos.z - 4.2 && player.y >= finPos.y - 1.4) {
            if (!eq.isLocal && onlineClientRef.current) {
              if (!eq.finishSent) {
                eq.finishSent = true;
                onlineClientRef.current.sendEquilibrionProgress(100, eq.falls);
                onlineClientRef.current.sendEquilibrionFinish(eq.falls);
              }
            } else {
              const standings = [
                {
                  id: 'p1',
                  name: sessionConfig.p1Name,
                  progressPct: 100,
                  falls: eq.falls,
                },
                ...(isLocalSplit
                  ? [
                      {
                        id: 'p2',
                        name: sessionConfig.p2Name,
                        progressPct: Math.round(
                          THREE.MathUtils.clamp(((player2.z - startPos.z) / (finPos.z - 4.2 - startPos.z)) * 100, 0, 99)
                        ),
                        falls: 0,
                      },
                    ]
                  : []),
                ...eq.bots
                  .filter((b) => b.active)
                  .map((b, bi) => ({
                    id: `bot-${bi}`,
                    name: `🤖 ${b.name}`,
                    progressPct: b.progressPct,
                    falls: b.falls,
                  })),
              ].sort((a, b) => b.progressPct - a.progressPct || a.falls - b.falls);
              eq.active = false;
              eq.phase = 'idle';
              eq.retro2dTimer = 0;
              parkBots.forEach((b) => {
                b.rig.root.visible = false;
              });
              setEquilibrionHud((prev) => ({ ...prev, active: false, progressPct: 100, retro2dSec: 0 }));
              setEquilibrionWinner({
                winnerName: sessionConfig.p1Name,
                iWon: true,
                falls: eq.falls,
                opponentId: eq.opponentId,
                opponentName: eq.opponentName,
                isLocal: true,
                standings,
              });
              setEconomy((prev) => ({
                ...prev,
                coins: prev.coins + 100,
                rewardCookies: (prev.rewardCookies || 0) + 1,
              }));
              retroAudio.playSuccess(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('🏆 ¡Ganaste Equilibrion! +100 monedas y +1 galleta');
            }
          } else if (
            eq.isLocal &&
            (isLocalSplit || soloAiActiveRef.current) &&
            player2.z >= finPos.z - 4.2 &&
            player2.y >= finPos.y - 1.4
          ) {
            const p1PctNow = Math.round(
              THREE.MathUtils.clamp(((player.z - startPos.z) / (finPos.z - 4.2 - startPos.z)) * 100, 0, 99)
            );
            const standings = [
              { id: 'p2', name: eq.opponentName, progressPct: 100, falls: 0 },
              { id: 'p1', name: sessionConfig.p1Name, progressPct: p1PctNow, falls: eq.falls },
              ...eq.bots
                .filter((b) => b.active)
                .map((b, bi) => ({
                  id: `bot-${bi}`,
                  name: `🤖 ${b.name}`,
                  progressPct: b.progressPct,
                  falls: b.falls,
                })),
            ].sort((a, b) => b.progressPct - a.progressPct || a.falls - b.falls);
            eq.active = false;
            eq.phase = 'idle';
            eq.retro2dTimer = 0;
            parkBots.forEach((b) => {
              b.rig.root.visible = false;
            });
            setEquilibrionHud((prev) => ({ ...prev, active: false, retro2dSec: 0 }));
            setEquilibrionWinner({
              winnerName: eq.opponentName,
              iWon: false,
              falls: eq.falls,
              opponentId: eq.opponentId,
              opponentName: eq.opponentName,
              isLocal: true,
              standings,
            });
            retroAudio.playFail(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(`🌋 ¡${eq.opponentName} cruzó el volcán primero!`);
          }
          // Step up to 2 racing AI bots (Robotina & Alfa-5) on the Equilibrion chain!
          const spanZ = Math.max(1, finPos.z - 4.2 - startPos.z);
          for (let bi = 0; bi < eq.bots.length; bi++) {
            const b = eq.bots[bi];
            const rigObj = parkBots[bi];
            if (!rigObj) continue;
            if (!b.active) {
              rigObj.rig.root.visible = false;
              continue;
            }
            rigObj.rig.root.visible = true;
            const curHit = world.equilibrion.sampleSurfaceAt(b.x, b.z, 0.35);
            if (b.grounded && curHit.hit) {
              b.x += curHit.swayDx;
              b.y += curHit.swayDy;
            }
            const threatAhead =
              world.equilibrion.getSkullThreatAhead(b.z) ||
              world.equilibrion.getGeyserThreatAhead(b.z);
            const aheadHit = world.equilibrion.sampleSurfaceAt(b.x, b.z + 1.35, 0.3);
            const farAheadHit = world.equilibrion.sampleSurfaceAt(b.x, b.z + 10.6, 0.6);
            const wantsWait = threatAhead && !farAheadHit.hit && b.grounded;
            let moving = false;
            if (!wantsWait) {
              const targetX = curHit.hit ? curHit.centerX : farAheadHit.hit ? farAheadHit.centerX : finPos.x;
              const steerX = THREE.MathUtils.clamp((targetX - b.x) * 4.5, -6.5, 6.5);
              b.x += steerX * delta;
              b.z += 9.5 * b.speedMult * delta;
              b.yaw = Math.atan2(steerX, 9.5);
              moving = true;
              if (b.grounded && curHit.hit && !aheadHit.hit) {
                b.vy = 11.4;
                b.grounded = false;
              }
            }
            if (!b.grounded || b.y > (curHit.hit ? curHit.y : -6) + 0.68) {
              b.grounded = false;
              b.vy -= 21.0 * delta;
              b.y += b.vy * delta;
              const postHit = world.equilibrion.sampleSurfaceAt(b.x, b.z, 0.35);
              if (postHit.hit && b.vy <= 0 && b.y <= postHit.y) {
                b.y = postHit.y;
                b.vy = 0;
                b.grounded = true;
              }
            } else if (curHit.hit) {
              b.y = curHit.y;
              b.vy = 0;
              b.grounded = true;
            }
            const botHaz = world.equilibrion.checkHazardHit(b.x, b.y, b.z, 0.34);
            if (botHaz || b.y <= 0.9) {
              b.falls += 1;
              b.x = startPos.x + (bi === 0 ? 1.6 : -1.6);
              b.y = startPos.y;
              b.z = startPos.z;
              b.vy = 0;
              b.grounded = true;
            }
            b.progressPct = Math.round(THREE.MathUtils.clamp(((b.z - startPos.z) / spanZ) * 100, 0, 100));
            rigObj.rig.root.position.set(b.x, b.y, b.z);
            rigObj.rig.root.rotation.set(0, b.yaw, 0);
            const stride = moving && b.grounded ? Math.sin(t * 11 + bi * 2.1) * 0.55 : 0;
            rigObj.rig.leftLegGroup.rotation.x = stride;
            rigObj.rig.rightLegGroup.rotation.x = -stride;
            rigObj.rig.leftArmGroup.rotation.x = -stride * 0.85;
            rigObj.rig.rightArmGroup.rotation.x = stride * 0.85;

            if (eq.active && eq.isLocal && b.z >= finPos.z - 4.2 && b.y >= finPos.y - 1.4) {
              const p1PctNow = Math.round(
                THREE.MathUtils.clamp(((player.z - startPos.z) / spanZ) * 100, 0, 99)
              );
              const standings = [
                { id: 'p1', name: sessionConfig.p1Name, progressPct: p1PctNow, falls: eq.falls },
                ...eq.bots
                  .filter((bb) => bb.active)
                  .map((bb, bbi) => ({
                    id: `bot-${bbi}`,
                    name: `🤖 ${bb.name}`,
                    progressPct: bbi === bi ? 100 : bb.progressPct,
                    falls: bb.falls,
                  })),
              ].sort((a, bb) => bb.progressPct - a.progressPct || a.falls - bb.falls);
              eq.active = false;
              eq.phase = 'idle';
              eq.retro2dTimer = 0;
              parkBots.forEach((pkb) => {
                pkb.rig.root.visible = false;
              });
              setEquilibrionHud((prev) => ({ ...prev, active: false, retro2dSec: 0 }));
              setEquilibrionWinner({
                winnerName: `🤖 ${b.name}`,
                iWon: false,
                falls: eq.falls,
                opponentId: eq.opponentId,
                opponentName: eq.opponentName,
                isLocal: true,
                standings,
              });
              retroAudio.playFail(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast(`🤖 ¡${b.name} cruzó Equilibrion primero!`);
              break;
            }
          }
          // Online progress broadcast (~6Hz)
          if (eq.active && !eq.isLocal && onlineClientRef.current) {
            eq.netSyncAccum += delta;
            if (eq.netSyncAccum >= 0.16) {
              eq.netSyncAccum = 0;
              const livePct = Math.round(THREE.MathUtils.clamp(((player.z - startPos.z) / spanZ) * 100, 0, 99));
              onlineClientRef.current.sendEquilibrionProgress(livePct, eq.falls);
            }
          }
          // Respawn AI / P2 if they fall
          if (eq.active && (isLocalSplit || soloAiActiveRef.current) && player2.y <= 0.9) {
            player2.x = startPos.x + 1.0;
            player2.y = startPos.y;
            player2.z = startPos.z;
            player2.vy = 0;
            player2.grounded = true;
          }
        }
      }

      // Sync hybrid 8-bit world (vertical moving pixel platforms + 8-bit caldera) with crisp 3D lava hazards!
      const retro8BitOn = eq.active && eq.retro2dTimer > 0;
      if (retro8BitOn !== prevRetro8Bit) {
        prevRetro8Bit = retro8BitOn;
        world.equilibrion.setRetroMode(retro8BitOn);
      }
      if (retro8BitOn) {
        const lavaPulse = 0.5 + 0.5 * Math.sin(t * 7.5);
        const skullFlash = Math.pow(Math.max(0, Math.sin(t * 3.1)), 6);
        retroDynamicLight.position.set(player.x + 3.2, player.y + 4.4, player.z + Math.sin(t * 2.2) * 3.0);
        retroDynamicLight.color.setHSL(0.05 + lavaPulse * 0.055, 1.0, 0.56);
        retroDynamicLight.intensity = 7.5 + lavaPulse * 6.5 + skullFlash * 5.0;
        retroRimLight.position.set(player.x - 5.5, player.y + 3.0, player.z - 2.5);
        retroRimLight.color.setHSL((t * 0.16) % 1, 0.95, 0.58);
        retroRimLight.intensity = 4.5 + Math.cos(t * 5.2) * 2.8;
      } else {
        if (retroDynamicLight.intensity > 0) retroDynamicLight.intensity = 0;
        if (retroRimLight.intensity > 0) retroRimLight.intensity = 0;
      }

      // 1. Movement Input (P1 + P2) or Kart Race Physics
      const k = keysRef.current;
      if (kartRaceRef.current.active) {
        const kr = kartRaceRef.current;

        // Handle smooth transition to next track in the 3-track Copa Corazón Arcoíris series
        if (kartNextTrackQueueRef.current) {
          const nt = kartNextTrackQueueRef.current;
          kartNextTrackQueueRef.current = null;
          world.kartTrack.setTheme(nt.nextTrackTheme);
          world.kartTrack.resetTomatoPickups();
          clearAllRottenHazards();
          raceShieldQueueRef.current = [];
          raceTurboQueueRef.current = [];
          raceAppleQueueRef.current = [];
          raceRottenQueueRef.current = [];
          raceMissileQueueRef.current = [];
          rottenDropQueueRef.current = [];
          rottenClearQueueRef.current = [];
          kartBumpCd = 0;

          const selfIdGrid = kr.isLocal ? 'local-p1' : onlineClient?.selfId || '';
          const selfIdx = selfIdGrid ? kr.participantIds.indexOf(selfIdGrid) : -1;
          const oppIdx = kr.opponentId ? kr.participantIds.indexOf(kr.opponentId) : -1;
          const st1 = world.kartTrack.getStartTransform(
            !kr.isLocal && selfIdx >= 0 ? selfIdx % 4 : 0
          );
          const st2 = world.kartTrack.getStartTransform(
            !kr.isLocal && oppIdx >= 0 ? oppIdx % 4 : 1
          );
          kr.trackTheme = nt.nextTrackTheme;
          kr.seriesIndex = nt.seriesIndex;
          kr.seriesWins = { ...nt.seriesWins };
          kr.seriesHistory = [...nt.seriesHistory];
          kr.phase = 'countdown';
          kr.countdown = Math.max(3.1, nt.countdownSec || 4);
          setKartRaceHud((prev) => ({
            ...prev,
            phase: 'countdown',
            countdown: Math.ceil(kr.countdown),
            trackTheme: nt.nextTrackTheme,
            seriesIndex: nt.seriesIndex,
          }));
          Object.assign(kr.p1, {
            x: st1.x,
            z: st1.z,
            yaw: st1.yaw,
            speed: 0,
            turboTimer: 0,
            turboCd: 0,
            spinTimer: 0,
            spinAccum: 0,
            lap: 1,
            maxCheckT: 0,
            applesLeft: 0,
            hasGiantPurple: false,
            shieldsLeft: 0,
            shieldTimer: 0,
            missileTimer: 0,
            hasRottenTomato: false,
            hasMissileTomato: false,
            appleCd: 0,
            rottenHintCd: 0,
            missileHintCd: 0,
            stopTimer: 0,
            purpleJellyTimer: 0,
            purpleJellyTrailAccum: 0,
          });
          Object.assign(kr.p2, {
            x: st2.x,
            z: st2.z,
            yaw: st2.yaw,
            speed: 0,
            turboTimer: 0,
            turboCd: 0,
            spinTimer: 0,
            spinAccum: 0,
            lap: 1,
            maxCheckT: 0,
            applesLeft: 0,
            hasGiantPurple: false,
            shieldsLeft: 0,
            shieldTimer: 0,
            missileTimer: 0,
            hasRottenTomato: false,
            hasMissileTomato: false,
            appleCd: 0,
            rottenHintCd: 0,
            missileHintCd: 0,
            stopTimer: 0,
            purpleJellyTimer: 0,
            purpleJellyTrailAccum: 0,
          });
          Object.values(kr.remoteKarts).forEach((rk) => {
            rk.speed = 0;
            rk.lap = 1;
            rk.maxCheckT = 0;
            rk.turboTimer = 0;
            rk.spinTimer = 0;
            rk.shieldTimer = 0;
            rk.missileTimer = 0;
            rk.applesLeft = 0;
            rk.shieldsLeft = 0;
            rk.hasGiantPurple = false;
            rk.hasRottenTomato = false;
            rk.hasMissileTomato = false;
          });
          player.x = st1.x;
          player.z = st1.z;
          player.yaw = st1.yaw;
          player.y = 0;
          player.vy = 0;
          if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
            player2.x = st2.x;
            player2.z = st2.z;
            player2.yaw = st2.yaw;
            player2.y = 0;
            player2.vy = 0;
          }
        }

        p1KartRig.root.visible = true;
        p2KartRig.root.visible = true;
        const useKartLights = dc.cycle === 'night';
        p1KartRig.setHeadlights(useKartLights);
        p2KartRig.setHeadlights(useKartLights);

        if (kr.phase === 'countdown') {
          const prevC = Math.ceil(kr.countdown);
          kr.countdown = Math.max(0, kr.countdown - delta);
          const nextC = Math.ceil(kr.countdown);
          if (nextC !== prevC && nextC > 0 && nextC <= 3) {
            retroAudio.playBellTrumpetCountdown(
              nextC,
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          }
          if (kr.countdown <= 0 && kr.isLocal) {
            kr.phase = 'racing';
            setKartTrackBreakModal(null);
            retroAudio.playBellTrumpetGo(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast(
              `🏎️ ¡ARRANCAN! Pista ${kr.seriesIndex + 1}/${kr.totalTracks} · 3 vueltas`
            );
          }
        }

        // Process Turbo Activations
        while (raceTurboQueueRef.current.length > 0) {
          const req = raceTurboQueueRef.current.shift()!;
          if (kr.phase !== 'racing') continue;
          if (!kr.isLocal && !req.isP1) continue;
          const kState = req.isP1 ? kr.p1 : kr.p2;
          if (kState.turboCd <= 0 && kState.spinTimer <= 0) {
            kState.turboTimer = 2.0;
            kState.turboCd = 4.5;
            retroAudio.playKartTurbo(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 22);
            for (let s = 0; s < 5; s++) {
              spawnRainbowTrail(
                kState.x + (Math.random() - 0.5) * 0.9,
                0.7,
                kState.z + (Math.random() - 0.5) * 0.9,
                s,
                0,
                1.6,
                0,
                0.38
              );
            }
          }
        }

        // Process Shield Activations (2 seconds immunity)
        while (raceShieldQueueRef.current.length > 0) {
          const req = raceShieldQueueRef.current.shift()!;
          if (kr.phase !== 'racing') continue;
          if (!kr.isLocal && !req.isP1) continue;
          const kState = req.isP1 ? kr.p1 : kr.p2;
          if (kState.shieldsLeft > 0 && kState.shieldTimer <= 0) {
            kState.shieldsLeft -= 1;
            kState.shieldTimer = 2.0;
            retroAudio.playPowerup(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 20);
            showToast('🛡️ ¡Escudo inmune activado por 2 segundos!');
          }
        }

        // Process Race Tomato Throws (Giant Purple Homing Tomato OR Regular Red Tomatoes)
        while (raceAppleQueueRef.current.length > 0) {
          const req = raceAppleQueueRef.current.shift()!;
          if (kr.phase !== 'racing') continue;
          if (!kr.isLocal && !req.isP1) continue;
          const kState = req.isP1 ? kr.p1 : kr.p2;
          if (
            (kState.hasGiantPurple || kState.applesLeft > 0) &&
            kState.appleCd <= 0 &&
            kState.spinTimer <= 0
          ) {
            const throwingGiant = kState.hasGiantPurple;
            if (throwingGiant) {
              kState.hasGiantPurple = false;
            } else {
              kState.applesLeft -= 1;
            }
            kState.appleCd = 0.45;
            const fwdX = Math.sin(kState.yaw);
            const fwdZ = Math.cos(kState.yaw);
            const spawnDist = throwingGiant ? 4.2 : 5.0;
            const sx = kState.x + fwdX * spawnDist;
            const sy = throwingGiant ? 1.65 : 1.15;
            const sz = kState.z + fwdZ * spawnDist;
            const launchSpeed = throwingGiant
              ? 58.0
              : Math.max(65.6, Math.abs(kState.speed) * 2.55);
            const vx = fwdX * launchSpeed;
            const vy = 0;
            const vz = fwdZ * launchSpeed;
            spawnTomatoProjectile(
              sx,
              sy,
              sz,
              vx,
              vy,
              vz,
              req.isP1,
              false,
              throwingGiant,
              fwdX,
              fwdZ
            );
            if (throwingGiant) {
              retroAudio.playGiantTomatoLaunch(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              showToast('🟣 ¡TOMATE MORADO GIGANTE lanzado a toda velocidad!');
            } else {
              retroAudio.playRainbowThrow(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
            }
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, throwingGiant ? 30 : 18);
            if (!kr.isLocal && req.isP1) {
              onlineClient?.sendRaceApple(sx, sy, sz, vx, vy, vz, throwingGiant);
            }
          }
        }

        // Process Rotten Tomato Drops (1st place hazard -> 2s drift & spinout)
        while (raceRottenQueueRef.current.length > 0) {
          const req = raceRottenQueueRef.current.shift()!;
          if (kr.phase !== 'racing') continue;
          if (!kr.isLocal && !req.isP1) continue;
          const kState = req.isP1 ? kr.p1 : kr.p2;
          if (!kState.hasRottenTomato || kState.spinTimer > 0) continue;
          kState.hasRottenTomato = false;
          const bx = kState.x - Math.sin(kState.yaw) * 1.95;
          const bz = kState.z - Math.cos(kState.yaw) * 1.95;
          const ownerId = req.isP1
            ? kr.isLocal
              ? 'local-p1'
              : onlineClient?.selfId || 'self'
            : 'local-p2';
          const hazardId = `${ownerId}-${Date.now()}-${Math.floor(Math.random() * 9999)}`;
          spawnRottenHazard(hazardId, ownerId, bx, bz, 1.6);
          retroAudio.playRainbowThrow(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
          triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 20);
          if (req.isP1) {
            showToast('🤢 ¡Tomate podrido tirado en la pista!');
          }
          if (!kr.isLocal && req.isP1) {
            onlineClient?.sendRaceRottenDrop(hazardId, bx, bz);
          }
        }

        // Process Tomato Missile Activations (10s turbo autopilot along the track centerline)
        while (raceMissileQueueRef.current.length > 0) {
          const req = raceMissileQueueRef.current.shift()!;
          if (kr.phase !== 'racing') continue;
          if (!kr.isLocal && !req.isP1) continue;
          const kState = req.isP1 ? kr.p1 : kr.p2;
          if (!kState.hasMissileTomato || kState.missileTimer > 0) continue;
          kState.hasMissileTomato = false;
          kState.missileTimer = 10.0;
          kState.spinTimer = 0;
          kState.spinAccum = 0;
          retroAudio.playPowerup(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
          retroAudio.playKartTurbo(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
          triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 32);
          showToast('🚀 ¡TOMATE MISIL! Piloto automático turbo por 10 segundos');
        }

        // Compute current race rankings across all active racers (up to 4)
        const getKartRankScore = (kObj: typeof kr.p1) =>
          kObj.lap + world.kartTrack.sampleProgressAt(kObj.x, kObj.z).t;
        const allRankEntries: Array<{ id: string; score: number }> = [
          { id: 'p1', score: getKartRankScore(kr.p1) },
          { id: 'p2', score: getKartRankScore(kr.p2) },
        ];
        if (!kr.isLocal) {
          Object.entries(kr.remoteKarts).forEach(([rid, rk]) => {
            allRankEntries.push({ id: rid, score: getKartRankScore(rk) });
          });
        }
        allRankEntries.sort((a, b) => b.score - a.score);
        const p1CurrentRank = Math.max(
          1,
          allRankEntries.findIndex((e) => e.id === 'p1') + 1
        );
        const p2CurrentRank = Math.max(
          1,
          allRankEntries.findIndex((e) => e.id === 'p2') + 1
        );

        const stepKart = (
          kState: typeof kr.p1,
          throttle: number,
          steer: number,
          isP1: boolean
        ) => {
          kState.turboCd = Math.max(0, kState.turboCd - delta);
          kState.appleCd = Math.max(0, kState.appleCd - delta);
          kState.rottenHintCd = Math.max(0, kState.rottenHintCd - delta);
          kState.missileHintCd = Math.max(0, kState.missileHintCd - delta);
          if (kState.shieldTimer > 0) {
            kState.shieldTimer = Math.max(0, kState.shieldTimer - delta);
          }
          if (kState.turboTimer > 0) {
            kState.turboTimer = Math.max(0, kState.turboTimer - delta);
          }
          if (kState.missileTimer > 0) {
            kState.missileTimer = Math.max(0, kState.missileTimer - delta);
          }
          if ((kState.stopTimer ?? 0) > 0) {
            kState.stopTimer = Math.max(0, (kState.stopTimer ?? 0) - delta);
          }
          if ((kState.purpleJellyTimer ?? 0) > 0) {
            kState.purpleJellyTimer = Math.max(0, (kState.purpleJellyTimer ?? 0) - delta);
            kState.purpleJellyTrailAccum = (kState.purpleJellyTrailAccum ?? 0) + delta;
            if (kState.purpleJellyTrailAccum >= 0.34 && kr.phase === 'racing') {
              kState.purpleJellyTrailAccum = 0;
              const jx = kState.x - Math.sin(kState.yaw) * 2.8;
              const jz = kState.z - Math.cos(kState.yaw) * 2.8;
              spawnRottenHazard(
                `pjelly-${Date.now()}-${Math.floor(Math.random() * 99999)}`,
                '',
                jx,
                jz,
                0,
                'purple_jelly'
              );
            }
          }

          const air = getKartAir(kState);
          air.rampCd = Math.max(0, air.rampCd - delta);
          if (kr.phase !== 'racing') {
            kState.speed = 0;
            air.y = 0;
            air.vy = 0;
            air.rampCd = 0;
            return;
          }

          const preProg = world.kartTrack.sampleProgressAt(kState.x, kState.z);
          if (kState.missileTimer > 0) {
            // 10s Tomato Missile Turbo Autopilot hugging the exact track centerline
            kState.spinTimer = 0;
            kState.spinAccum = 0;
            kState.stopTimer = 0;
            const nearPt = world.kartTrack.curve.getPointAt((preProg.t + 0.011) % 1);
            const farPt = world.kartTrack.curve.getPointAt((preProg.t + 0.022) % 1);
            const targetX = nearPt.x * 0.7 + farPt.x * 0.3;
            const targetZ = nearPt.z * 0.7 + farPt.z * 0.3;
            const desiredYaw = Math.atan2(targetX - kState.x, targetZ - kState.z);
            const yawDiff = Math.atan2(
              Math.sin(desiredYaw - kState.yaw),
              Math.cos(desiredYaw - kState.yaw)
            );
            kState.yaw += THREE.MathUtils.clamp(yawDiff, -delta * 10.5, delta * 10.5);
            kState.speed = THREE.MathUtils.lerp(kState.speed, 44.9, Math.min(1, delta * 6.5));
            // Smoothly recenter kart onto the track midline so it never grazes barriers
            kState.x = THREE.MathUtils.damp(kState.x, preProg.closestX, 5.2, delta);
            kState.z = THREE.MathUtils.damp(kState.z, preProg.closestZ, 5.2, delta);
            if (Math.random() < delta * 18) {
              spawnRainbowTrail(
                kState.x - Math.sin(kState.yaw) * 1.4,
                0.85,
                kState.z - Math.cos(kState.yaw) * 1.4,
                Math.floor(Math.random() * 6),
                0,
                1.2,
                0,
                0.42
              );
            }
          } else if ((kState.stopTimer ?? 0) > 0) {
            // Blasted by homing red tomato -> full 2s stop & zero speed!
            kState.speed = 0;
            kState.turboTimer = 0;
            kState.spinAccum += delta * 4.5;
          } else if (kState.spinTimer > 0) {
            kState.spinTimer = Math.max(0, kState.spinTimer - delta);
            kState.spinAccum += delta * ((Math.PI * 4) / 1.5);
            kState.speed *= Math.exp(-2.4 * delta);
          } else {
            kState.spinAccum = 0;
            // Check if kart is passing through a big green stink cloud (halves speed unless shielded/missile)
            const inStinkCloud =
              kState.shieldTimer <= 0 &&
              kState.missileTimer <= 0 &&
              rottenHazards.some(
                (h) => h.kind === 'stink' && Math.hypot(kState.x - h.x, kState.z - h.z) < 4.8
              );
            const stinkMult = inStinkCloud ? 0.5 : 1.0;
            // +7% base speed & accel boost across all karts
            const maxSpd = (kState.turboTimer > 0 ? 39.6 : 25.7) * stinkMult;
            const accel = (kState.turboTimer > 0 ? 47.1 : 26.8) * stinkMult;
            if (throttle > 0.1) {
              kState.speed += accel * throttle * delta;
            } else if (throttle < -0.1) {
              kState.speed += 19.3 * stinkMult * throttle * delta;
            } else {
              kState.speed *= Math.exp(-2.6 * delta);
            }
            if (inStinkCloud && Math.abs(kState.speed) > maxSpd) {
              const targetSpd = Math.sign(kState.speed) * maxSpd;
              kState.speed += (targetSpd - kState.speed) * Math.min(1, delta * 7.5);
            } else {
              kState.speed = THREE.MathUtils.clamp(kState.speed, -9.6 * stinkMult, maxSpd);
            }
            const turnSign = kState.speed >= -0.4 ? 1 : -1;
            const turnRate =
              (2.55 * (0.4 + 0.6 * Math.min(1, Math.abs(kState.speed) / 14))) *
              turnSign;
            kState.yaw -= steer * turnRate * delta;
          }

          kState.x += Math.sin(kState.yaw) * kState.speed * delta;
          kState.z += Math.cos(kState.yaw) * kState.speed * delta;

          const prog = world.kartTrack.sampleProgressAt(kState.x, kState.z);
          const halfRoad = world.kartTrack.trackWidth * 0.56;
          if (prog.distToCenter > halfRoad) {
            const dx = kState.x - prog.closestX;
            const dz = kState.z - prog.closestZ;
            const len = Math.max(0.001, Math.hypot(dx, dz));
            kState.x = prog.closestX + (dx / len) * halfRoad;
            kState.z = prog.closestZ + (dz / len) * halfRoad;
            kState.speed *= 0.88;
          }

          // Track Turbo Boost Pads
          for (let p = 0; p < world.kartTrack.turboPads.length; p++) {
            const pad = world.kartTrack.turboPads[p];
            if (Math.hypot(kState.x - pad.x, kState.z - pad.z) <= pad.radius) {
              if (kState.turboTimer < 1.15 && kState.spinTimer <= 0) {
                kState.turboTimer = 1.65;
                spawnKartExhaustFx(kState.x, air.y, kState.z, kState.yaw, 7, true);
                retroAudio.playKartBoostBog(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
              }
            }
          }

          // Track Jump Ramps & Airborne Kart Physics
          let onRampSurfY = -1;
          for (let r = 0; r < world.kartTrack.jumpRamps.length; r++) {
            const ramp = world.kartTrack.jumpRamps[r];
            const dx = kState.x - ramp.x;
            const dz = kState.z - ramp.z;
            const rc = Math.cos(ramp.yaw);
            const rs = Math.sin(ramp.yaw);
            const lx = dx * rc - dz * rs;
            const lz = dx * rs + dz * rc;
            if (Math.abs(lx) <= ramp.width * 0.5 + 0.65 && Math.abs(lz) <= ramp.length * 0.55) {
              const frac = THREE.MathUtils.clamp((lz + ramp.length * 0.5) / ramp.length, 0, 1);
              const surfY = frac * ramp.height;
              if (surfY > onRampSurfY) onRampSurfY = surfY;
              if (lz >= ramp.length * 0.16 && Math.abs(kState.speed) > 7.5 && air.rampCd <= 0) {
                air.vy = 11.4 + Math.min(4.8, Math.abs(kState.speed) * 0.14);
                air.y = Math.max(air.y, surfY);
                air.rampCd = 0.68;
                kState.speed = Math.max(kState.speed, 28.5);
                if (isP1) {
                  retroAudio.playSillyBoing(
                    settingsRef.current.sfxEnabled,
                    settingsRef.current.volume
                  );
                  triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
                  showToast('🛫 ¡Salto de rampa!');
                }
                spawnRainbowTrail(kState.x, air.y + 0.4, kState.z, Math.floor(Math.random() * 6), 0, 1.5, 0, 0.55);
              }
            }
          }
          if (air.y > 0 || air.vy > 0 || onRampSurfY >= 0) {
            if (onRampSurfY > air.y && air.vy <= 0.1) {
              air.y = onRampSurfY;
              air.vy = 0;
            } else {
              air.vy -= 26.0 * delta;
              air.y += air.vy * delta;
              const floorY = Math.max(0, onRampSurfY);
              if (air.y <= floorY) {
                air.y = floorY;
                if (air.vy < -5 && floorY === 0) {
                  spawnShards(kState.x, 0.15, kState.z, 'door', 4);
                }
                air.vy = 0;
              }
            }
          }

          // Trackside Immunity Shield Pickups (2s immune when activated)
          if (kState.shieldsLeft < 2 && world.kartTrack.tryCollectShield(kState.x, kState.z)) {
            kState.shieldsLeft += 1;
            retroAudio.playCoin(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            if (isP1) {
              triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 18);
              showToast(`🛡️ ¡Escudo recogido! (${kState.shieldsLeft}/2) Pulsa Escudo`);
            }
          }

          // Trackside Tomato Pickups (max carry: 3)
          if (kState.applesLeft < KART_TRACK_ARENA.maxApples) {
            if (world.kartTrack.tryCollectTomato(kState.x, kState.z)) {
              kState.applesLeft = Math.min(KART_TRACK_ARENA.maxApples, kState.applesLeft + 1);
              retroAudio.playCoin(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              if (isP1) {
                triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 16);
                showToast(`🍅 ¡Tomate recogido! (${kState.applesLeft}/3)`);
              }
            }
          }

          // Rotten Tomato Pickup (EXCLUSIVE to 1st place)
          const isFirstPlace = (isP1 ? p1CurrentRank : p2CurrentRank) === 1;
          // 1x Giant Purple Homing Tomato Pickup (BLOCKED for 1st place)
          if (!isFirstPlace) {
            if (!kState.hasGiantPurple && world.kartTrack.tryCollectGiantPurple(kState.x, kState.z)) {
              kState.hasGiantPurple = true;
              retroAudio.playPowerup(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              if (isP1) {
                triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
                showToast('🟣 ¡Tomate Morado Gigante recogido! Lánzalo hacia adelante');
              }
            }
          } else if (
            isP1 &&
            kState.rottenHintCd <= 0 &&
            !world.kartTrack.giantPurplePickup.collected &&
            Math.hypot(
              kState.x - world.kartTrack.giantPurplePickup.x,
              kState.z - world.kartTrack.giantPurplePickup.z
            ) < 2.85
          ) {
            kState.rottenHintCd = 3.0;
            showToast('🟣 El Tomate Morado Gigante no puede recogerlo el 1° lugar');
          }
          if (isFirstPlace) {
            if (
              !kState.hasRottenTomato &&
              world.kartTrack.tryCollectRottenTomato(kState.x, kState.z)
            ) {
              kState.hasRottenTomato = true;
              retroAudio.playPowerup(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              if (isP1) {
                triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 22);
                showToast('🤢 ¡Tomate Podrido recogido! Tíralo para nube de peste');
              }
            }
          } else if (isP1 && kState.rottenHintCd <= 0) {
            for (let ri = 0; ri < world.kartTrack.rottenPickups.length; ri++) {
              const rp = world.kartTrack.rottenPickups[ri];
              if (rp.respawnTimer <= 0 && Math.hypot(kState.x - rp.x, kState.z - rp.z) < 2.7) {
                kState.rottenHintCd = 3.0;
                showToast('🤢 El Tomate Podrido es exclusivo para el 1° lugar');
                break;
              }
            }
          }

          // Tomato Missile Pickup (EXCLUSIVE to non-1st place racers)
          if (!isFirstPlace) {
            if (
              !kState.hasMissileTomato &&
              kState.missileTimer <= 0 &&
              world.kartTrack.tryCollectMissileTomato(kState.x, kState.z)
            ) {
              kState.hasMissileTomato = true;
              retroAudio.playPowerup(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              if (isP1) {
                triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
                showToast('🚀 ¡Tomate Misil recogido! Actívalo para 10s de piloto turbo');
              }
            }
          } else if (isP1 && kState.missileHintCd <= 0) {
            for (let mi = 0; mi < world.kartTrack.missilePickups.length; mi++) {
              const mp = world.kartTrack.missilePickups[mi];
              if (mp.respawnTimer <= 0 && Math.hypot(kState.x - mp.x, kState.z - mp.z) < 2.7) {
                kState.missileHintCd = 3.0;
                showToast('🚀 El Tomate Misil es solo para quienes no van en 1°');
                break;
              }
            }
          }

          // Sequential Lap Checkpoint Progression
          if (
            kState.maxCheckT < 0.78 &&
            prog.t >= kState.maxCheckT &&
            prog.t < kState.maxCheckT + 0.34
          ) {
            kState.maxCheckT = prog.t;
          } else if (kState.maxCheckT >= 0.72 && prog.t < 0.14) {
            kState.lap += 1;
            kState.maxCheckT = prog.t;
            retroAudio.playCoin(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            if (!kr.isLocal && isP1) {
              onlineClient?.sendRaceLap(kState.lap);
              if (kState.lap <= kr.targetLaps) {
                showToast(`🏁 ¡Vuelta ${kState.lap}/${kr.targetLaps}!`);
              }
            } else if (kr.isLocal) {
              if (kState.lap > kr.targetLaps) {
                const winId = isP1 ? 'local-p1' : 'local-p2';
                const wName = isP1 ? sessionConfig.p1Name : sessionConfig.p2Name;
                const finishedTrack = kr.trackTheme;
                kr.seriesWins[winId] = (kr.seriesWins[winId] || 0) + 1;
                kr.seriesHistory.push({
                  track: finishedTrack,
                  winnerId: winId,
                  winnerName: wName,
                });
                if (kr.seriesIndex + 1 < kr.totalTracks) {
                  const nextIdx = kr.seriesIndex + 1;
                  const nextTheme = kr.trackSequence[nextIdx] || 'volcano';
                  const nextMeta =
                    KART_TRACK_THEMES.find((m) => m.id === nextTheme) ||
                    KART_TRACK_THEMES[0];
                  kartNextTrackQueueRef.current = {
                    nextTrackTheme: nextTheme,
                    seriesIndex: nextIdx,
                    countdownSec: 4,
                    seriesWins: { ...kr.seriesWins },
                    seriesHistory: [...kr.seriesHistory],
                  };
                  setKartTrackBreakModal({
                    trackWinnerName: wName,
                    finishedTrack,
                    nextTrackTheme: nextTheme,
                    seriesIndex: nextIdx,
                    totalTracks: kr.totalTracks,
                    seriesWins: { ...kr.seriesWins },
                    seriesHistory: [...kr.seriesHistory],
                    participantNames: { ...kr.participantNames },
                    countdown: 4,
                    isLocal: true,
                  });
                  retroAudio.playSuccess(
                    settingsRef.current.sfxEnabled,
                    settingsRef.current.volume
                  );
                  showToast(
                    `🏁 ¡${wName} ganó la pista ${kr.seriesIndex + 1}/3! Siguiente: ${nextMeta.emoji} ${nextMeta.label}`
                  );
                } else {
                  const p1Wins = kr.seriesWins['local-p1'] || 0;
                  const p2Wins = kr.seriesWins['local-p2'] || 0;
                  const p1WonCup = p1Wins > p2Wins || (p1Wins === p2Wins && isP1);
                  const cupWinnerName = p1WonCup
                    ? sessionConfig.p1Name
                    : sessionConfig.p2Name;
                  const usedTheme = kr.trackChoice;
                  const finalWins = { ...kr.seriesWins };
                  const finalHistory = [...kr.seriesHistory];
                  const finalNames = { ...kr.participantNames };
                  kr.active = false;
                  kr.phase = 'idle';
                  setKartTrackBreakModal(null);
                  setKartRaceHud((prev) => ({
                    ...prev,
                    active: false,
                    p1Lap: Math.min(3, kr.p1.lap),
                    p2Lap: Math.min(3, kr.p2.lap),
                    p1Wins,
                    p2Wins,
                  }));
                  setKartRaceWinner({
                    winnerName: cupWinnerName,
                    iWon: p1WonCup,
                    p1Lap: Math.min(3, kr.p1.lap),
                    p2Lap: Math.min(3, kr.p2.lap),
                    opponentId: 'local-p2',
                    opponentName: kr.opponentName,
                    isLocal: true,
                    trackTheme: usedTheme,
                    seriesWins: finalWins,
                    seriesHistory: finalHistory,
                    isGrandPrixCup: true,
                    totalTracks: kr.totalTracks,
                    participantNames: finalNames,
                    p1Wins,
                    p2Wins,
                  });
                  if (p1WonCup) {
                    setEconomy((prev) => ({
                      ...prev,
                      coins: prev.coins + 100,
                      rainbowHeartCups: (prev.rainbowHeartCups || 0) + 1,
                      rewardCookies: (prev.rewardCookies || 0) + 1,
                    }));
                  }
                  retroAudio.playSuccess(
                    settingsRef.current.sfxEnabled,
                    settingsRef.current.volume
                  );
                  showToast(
                    `🏆💖 ¡${cupWinnerName} ganó la Copa Corazón Arcoíris!`
                  );
                }
              } else {
                showToast(
                  `🏁 ¡${isP1 ? sessionConfig.p1Name : sessionConfig.p2Name} va en Vuelta ${kState.lap}/${kr.targetLaps}!`
                );
              }
            }
          }
        };

        let thr1 = 0;
        let str1 = 0;
        if (k['KeyW'] || (!isLocalSplit && k['ArrowUp'])) thr1 += 1;
        if (k['KeyS'] || (!isLocalSplit && k['ArrowDown'])) thr1 -= 1;
        if (k['KeyA'] || (!isLocalSplit && k['ArrowLeft'])) str1 -= 1;
        if (k['KeyD'] || (!isLocalSplit && k['ArrowRight'])) str1 += 1;
        thr1 -= joyVecRef.current.y;
        str1 += joyVecRef.current.x;
        stepKart(kr.p1, THREE.MathUtils.clamp(thr1, -1, 1), THREE.MathUtils.clamp(str1, -1, 1), true);

        if (kr.isLocal && isLocalSplit) {
          let thr2 = 0;
          let str2 = 0;
          if (k['ArrowUp']) thr2 += 1;
          if (k['ArrowDown']) thr2 -= 1;
          if (k['ArrowLeft']) str2 -= 1;
          if (k['ArrowRight']) str2 += 1;
          thr2 -= joy2VecRef.current.y;
          str2 += joy2VecRef.current.x;
          stepKart(kr.p2, THREE.MathUtils.clamp(thr2, -1, 1), THREE.MathUtils.clamp(str2, -1, 1), false);
        } else if (kr.isLocal && soloAiActiveRef.current) {
          // Robotina AI tracks exact centerline with natural edge-safe lane wandering
          const halfRoadW = world.kartTrack.trackWidth * 0.5;
          const aiProg = world.kartTrack.sampleProgressAt(kr.p2.x, kr.p2.z);
          const wanderOffset = Math.sin(t * 0.55) * (halfRoadW * 0.58);
          const aiNearPt = world.kartTrack.curve.getPointAt((aiProg.t + 0.012) % 1);
          const aiNearTan = world.kartTrack.curve.getTangentAt((aiProg.t + 0.012) % 1).normalize();
          const aiFarPt = world.kartTrack.curve.getPointAt((aiProg.t + 0.025) % 1);
          const nearLaneX = aiNearPt.x - aiNearTan.z * wanderOffset;
          const nearLaneZ = aiNearPt.z + aiNearTan.x * wanderOffset;
          const centerBlend = aiProg.distToCenter > halfRoadW * 0.68 ? 0.62 : 0.08;
          const aimX =
            (nearLaneX * 0.68 + aiFarPt.x * 0.32) * (1 - centerBlend) +
            aiProg.closestX * centerBlend;
          const aimZ =
            (nearLaneZ * 0.68 + aiFarPt.z * 0.32) * (1 - centerBlend) +
            aiProg.closestZ * centerBlend;
          const aiDesiredYaw = Math.atan2(aimX - kr.p2.x, aimZ - kr.p2.z);
          const aiYawDiff = Math.atan2(
            Math.sin(aiDesiredYaw - kr.p2.yaw),
            Math.cos(aiDesiredYaw - kr.p2.yaw)
          );
          const aiSteer = THREE.MathUtils.clamp(-aiYawDiff * 2.85, -1, 1);
          const aiThr =
            Math.abs(aiYawDiff) > 0.75
              ? 0.58
              : Math.abs(aiYawDiff) > 0.4
                ? 0.78
                : 0.94;
          if (kr.phase === 'racing') {
            // Pull back gracefully if drifting too close to outer kerbs so bot never gets stuck
            if (aiProg.distToCenter > halfRoadW * 0.74 && kr.p2.spinTimer <= 0) {
              kr.p2.x = THREE.MathUtils.damp(kr.p2.x, aiProg.closestX, 3.2, delta);
              kr.p2.z = THREE.MathUtils.damp(kr.p2.z, aiProg.closestZ, 3.2, delta);
            }
            if (kr.p2.turboCd <= 0 && Math.abs(aiYawDiff) < 0.18 && Math.random() < delta * 0.45) {
              raceTurboQueueRef.current.push({ isP1: false });
            }
            if (kr.p2.hasMissileTomato && Math.random() < delta * 0.9) {
              raceMissileQueueRef.current.push({ isP1: false });
            }
            if (kr.p2.hasRottenTomato && Math.random() < delta * 0.65) {
              raceRottenQueueRef.current.push({ isP1: false });
            }
          }
          stepKart(kr.p2, aiThr, aiSteer, false);
        }

        // Kart-to-Kart Solid Obstacle Collisions (up to 4 racers simultaneously)
        kartBumpCd = Math.max(0, kartBumpCd - delta);
        const KART_MIN_DIST = 3.1;
        const resolveKartCollision = (
          a: typeof kr.p1,
          b: typeof kr.p1,
          pushBoth: boolean
        ) => {
          const dx = a.x - b.x;
          const dz = a.z - b.z;
          const dist = Math.hypot(dx, dz);
          if (dist < KART_MIN_DIST) {
            const safeDist = Math.max(0.01, dist);
            const nx = dist > 0.01 ? dx / safeDist : Math.sin(a.yaw + Math.PI * 0.5);
            const nz = dist > 0.01 ? dz / safeDist : Math.cos(a.yaw + Math.PI * 0.5);
            const overlap = KART_MIN_DIST - dist;
            if (pushBoth) {
              a.x += nx * overlap * 0.52;
              a.z += nz * overlap * 0.52;
              b.x -= nx * overlap * 0.52;
              b.z -= nz * overlap * 0.52;
            } else {
              a.x += nx * overlap;
              a.z += nz * overlap;
            }
            if (a.missileTimer > 0 && b.missileTimer <= 0 && b.shieldTimer <= 0 && pushBoth) {
              b.turboTimer = 0;
              b.spinTimer = Math.max(b.spinTimer, 1.2);
              b.spinAccum = 0;
              b.speed = Math.min(b.speed, 6.0);
              showToast('🚀💥 ¡El Tomate Misil embistió al kart rival!');
            } else if (b.missileTimer > 0 && a.missileTimer <= 0 && a.shieldTimer <= 0) {
              a.turboTimer = 0;
              a.spinTimer = Math.max(a.spinTimer, 1.2);
              a.spinAccum = 0;
              a.speed = Math.min(a.speed, 6.0);
              showToast('🚀💥 ¡Un Tomate Misil te embistió!');
            } else {
              if (a.missileTimer <= 0 && a.shieldTimer <= 0) a.speed *= 0.86;
              if (pushBoth && b.missileTimer <= 0 && b.shieldTimer <= 0) b.speed *= 0.86;
            }
            if (kartBumpCd <= 0) {
              kartBumpCd = 0.32;
              retroAudio.playHitWood(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 16);
              spawnShards((a.x + b.x) * 0.5, 0.75, (a.z + b.z) * 0.5, 'appleRed', 4);
            }
          }
        };
        if (kr.phase === 'racing') {
          if (kr.isLocal && (isLocalSplit || soloAiActiveRef.current)) {
            resolveKartCollision(kr.p1, kr.p2, true);
          } else {
            resolveKartCollision(kr.p1, kr.p2, false);
            Object.values(kr.remoteKarts).forEach((rk) => {
              resolveKartCollision(kr.p1, rk, false);
            });
          }
        }

        // Sync Online Rotten Tomato Hazard queues & collisions (2s drift & spinout)
        while (rottenDropQueueRef.current.length > 0) {
          const rd = rottenDropQueueRef.current.shift()!;
          spawnRottenHazard(rd.hazardId, rd.ownerId, rd.x, rd.z, 0.4);
        }
        while (rottenClearQueueRef.current.length > 0) {
          const rc = rottenClearQueueRef.current.shift()!;
          removeRottenHazardById(rc.hazardId);
        }
        const selfOwnerId = kr.isLocal ? 'local-p1' : onlineClient?.selfId || 'self';
        stinkToastCd = Math.max(0, stinkToastCd - delta);
        for (let hi = rottenHazards.length - 1; hi >= 0; hi--) {
          const h = rottenHazards[hi];
          h.age += delta;
          h.ownerGrace = Math.max(0, h.ownerGrace - delta);
          if (h.kind === 'stink') {
            h.group.rotation.y += delta * 0.45;
            const pulseX = 1 + Math.sin(h.age * 2.4 + hi) * 0.04;
            const pulseY = 1 + Math.cos(h.age * 2.0 + hi) * 0.06;
            h.group.scale.set(pulseX, pulseY, pulseX);
          } else if (h.kind === 'purple_jelly') {
            const wob = Math.sin(h.age * 6.5 + hi) * 0.07;
            h.group.scale.set(1 + wob, 1 - wob * 0.8, 1 + wob);
          }
          const maxLife = h.kind === 'stink' ? 14 : h.kind === 'purple_jelly' ? 12 : 25;
          if (h.age > maxLife) {
            scene.remove(h.group);
            h.dispose();
            rottenHazards.splice(hi, 1);
            continue;
          }
          if (kr.phase !== 'racing') continue;
          if (h.kind === 'stink') {
            // Giant stink cloud slows anyone traversing it by half (does NOT vanish on touch)
            const warnStink = (kState: typeof kr.p1, kOwnerId: string, label: string) => {
              if (h.ownerId === kOwnerId && h.ownerGrace > 0) return;
              if (Math.hypot(kState.x - h.x, kState.z - h.z) < 4.8) {
                if (kState.shieldTimer <= 0 && kState.missileTimer <= 0 && stinkToastCd <= 0) {
                  stinkToastCd = 2.4;
                  retroAudio.playSillySlip(
                    settingsRef.current.sfxEnabled,
                    settingsRef.current.volume
                  );
                  showToast(`🤢 ¡${label} entró en la nube de peste! Velocidad a la mitad`);
                }
              }
            };
            warnStink(kr.p1, selfOwnerId, sessionConfig.p1Name);
            if (kr.isLocal && (isLocalSplit || soloAiActiveRef.current)) {
              warnStink(kr.p2, 'local-p2', sessionConfig.p2Name);
            }
            continue;
          }
          // Red splat (1s spin) OR Purple jelly puddle (2s slip & loss of control!)
          const isJelly = h.kind === 'purple_jelly';
          const hitDist = isJelly ? 2.85 : 2.45;
          const checkSplatHit = (kState: typeof kr.p1, label: string) => {
            if (isJelly && h.age < 0.65) return false; // brief grace right as puddle spawns behind victim
            if (Math.hypot(kState.x - h.x, kState.z - h.z) < hitDist) {
              if (kState.shieldTimer > 0 || kState.missileTimer > 0) {
                retroAudio.playCoin(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                showToast(
                  kState.missileTimer > 0
                    ? `🚀 ¡${label} ignoró la jalea con el misil!`
                    : `🛡️ ¡El escudo de ${label} bloqueó el charco!`
                );
              } else {
                kState.turboTimer = 0;
                kState.spinTimer = isJelly ? 2.0 : 1.0;
                kState.spinAccum = 0;
                kState.speed = Math.min(kState.speed, isJelly ? 5.2 : 6.5);
                retroAudio.playSillySlip(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                triggerAndroidHaptic(settingsRef.current.hapticsEnabled, isJelly ? 34 : 28);
                showToast(
                  isJelly
                    ? `🟣 ¡${label} resbaló en la jalea morada y pierde el control 2s!`
                    : `🍅 ¡${label} resbaló en la mancha de tomate y gira 1s!`
                );
              }
              return true;
            }
            return false;
          };
          const hitP1 = checkSplatHit(kr.p1, sessionConfig.p1Name);
          const hitP2 =
            !hitP1 && kr.isLocal && (isLocalSplit || soloAiActiveRef.current)
              ? checkSplatHit(kr.p2, sessionConfig.p2Name)
              : false;
          if (hitP1 || hitP2) {
            const clearedId = h.id;
            spawnShards(h.x, 0.35, h.z, isJelly ? 'purpleHeart' : 'appleRed', isJelly ? 8 : 6);
            scene.remove(h.group);
            h.dispose();
            rottenHazards.splice(hi, 1);
            if (!kr.isLocal && !isJelly) {
              onlineClient?.sendRaceRottenClear(clearedId);
            }
          }
        }

        // Sync P1 and P2 Mouth Kart meshes & driver avatars
        const syncKartVisual = (
          rig: MouthKartRig,
          kState: typeof kr.p1,
          driverRig: NubelleRig | null,
          driverActor: PlayerRuntime | null
        ) => {
          const air = getKartAir(kState);
          rig.root.position.set(kState.x, air.y, kState.z);
          rig.root.rotation.y = kState.yaw;
          rig.bodyGroup.rotation.y = kState.spinTimer > 0 ? kState.spinAccum : 0;
          rig.bodyGroup.rotation.x =
            air.y > 0.04 ? THREE.MathUtils.clamp(-air.vy * 0.032, -0.34, 0.3) : 0;
          rig.setShield(kState.shieldTimer > 0);
          rig.setMissileMode(kState.missileTimer > 0, t);
          const wheelSpin = kState.speed * delta * 1.4;
          for (let wIdx = 0; wIdx < rig.wheels.length; wIdx++) {
            rig.wheels[wIdx].rotation.x += wheelSpin;
          }
          const boostOn = kState.turboTimer > 0;
          for (let fIdx = 0; fIdx < rig.exhaustFlames.length; fIdx++) {
            rig.exhaustFlames[fIdx].visible = boostOn;
            if (boostOn) {
              const pulse = 1.05 + Math.sin(t * 34 + fIdx) * 0.38;
              rig.exhaustFlames[fIdx].scale.set(1.25, pulse, 1.25);
            }
          }
          if (boostOn) {
            // Subtle nose-up torque kick while boost smoke & fire stream out behind the kart
            rig.bodyGroup.rotation.x -= 0.08 + Math.sin(t * 42) * 0.025;
            if (Math.random() < 0.72) {
              spawnKartExhaustFx(kState.x, air.y, kState.z, kState.yaw, 2, false);
            }
          }
          rig.mouthJaw.rotation.x =
            0.08 + Math.abs(Math.sin(t * 6.5 + kState.speed * 0.14)) * 0.24;

          if (driverActor) {
            driverActor.x = kState.x;
            driverActor.z = kState.z;
            driverActor.y = 0.55 + air.y;
            driverActor.yaw = kState.yaw + (kState.spinTimer > 0 ? kState.spinAccum : 0);
          }
          if (driverRig) {
            // Ensure Robotina, P1, and all remote drivers ALWAYS stay visible inside their karts!
            driverRig.root.visible = kState.missileTimer <= 0;
            driverRig.root.scale.setScalar(0.56);
            driverRig.root.position.set(kState.x, 0.56 + air.y, kState.z);
            driverRig.root.rotation.y =
              kState.yaw + (kState.spinTimer > 0 || (kState.stopTimer ?? 0) > 0 ? kState.spinAccum : 0);
            driverRig.root.rotation.z = 0;
            animateCharacterRig(
              driverRig,
              { isMoving: false, isSitting: true, isSliding: false, punchTimer: 0 },
              t,
              delta
            );
          }
        };

        syncKartVisual(p1KartRig, kr.p1, nubelle, player);
        if (kr.isLocal && p2Rig) {
          syncKartVisual(p2KartRig, kr.p2, p2Rig, player2);
          // Optional 2nd Smart Bot (gray Alfa-5) independently tracking track centerline with safe edge wandering!
          const showAlfaKart = parkBotCountRef.current >= 2;
          p3KartRig.root.visible = showAlfaKart;
          if (showAlfaKart) {
            if (kr.phase === 'racing') {
              const trackLen = Math.max(120, world.kartTrack.curve.getLength());
              alfaRaceState.speed = 23.0 + Math.sin(t * 0.42 + 1.1) * 4.5;
              alfaRaceState.t = (alfaRaceState.t + (alfaRaceState.speed * delta) / trackLen) % 1;
            }
            const alfaPt = world.kartTrack.curve.getPointAt(alfaRaceState.t);
            const alfaTan = world.kartTrack.curve.getTangentAt(alfaRaceState.t).normalize();
            const alfaLane = Math.sin(t * 0.48 + alfaRaceState.lanePhase) * (world.kartTrack.trackWidth * 0.3);
            const alfaX = alfaPt.x - alfaTan.z * alfaLane;
            const alfaZ = alfaPt.z + alfaTan.x * alfaLane;
            const alfaYaw = Math.atan2(alfaTan.x, alfaTan.z);
            p3KartRig.setHeadlights(useKartLights);
            p3KartRig.root.position.set(alfaX, alfaPt.y, alfaZ);
            p3KartRig.root.rotation.set(0, alfaYaw, 0);
            const alfaWheelStep = (kr.phase === 'racing' ? alfaRaceState.speed : 0) * delta * 1.4;
            for (let wi = 0; wi < p3KartRig.wheels.length; wi++) {
              p3KartRig.wheels[wi].rotation.x += alfaWheelStep;
            }
            const alfaBot = parkBots[1];
            if (alfaBot) {
              alfaBot.rig.root.visible = true;
              alfaBot.rig.root.scale.setScalar(0.56);
              alfaBot.rig.root.position.set(alfaX, alfaPt.y + 0.56, alfaZ);
              alfaBot.rig.root.rotation.set(0, alfaYaw, 0);
              animateCharacterRig(
                alfaBot.rig,
                { isMoving: false, isSitting: true, isSliding: false, punchTimer: 0 },
                t,
                delta
              );
            }
          } else if (parkBots[1]) {
            parkBots[1].rig.root.visible = false;
          }
          p4KartRig.root.visible = false;
        } else {
          const oppEntry = remotePlayers.get(kr.opponentId);
          syncKartVisual(p2KartRig, kr.p2, oppEntry ? oppEntry.rig : null, null);
          const extraEntries = Object.entries(kr.remoteKarts);
          for (let ei = 0; ei < extraKartRigs.length; ei++) {
            const extraRig = extraKartRigs[ei];
            const pair = extraEntries[ei];
            if (pair) {
              extraRig.root.visible = true;
              extraRig.setHeadlights(useKartLights);
              const remEnt = remotePlayers.get(pair[0]);
              syncKartVisual(extraRig, pair[1], remEnt ? remEnt.rig : null, null);
            } else {
              extraRig.root.visible = false;
              extraRig.setHeadlights(false);
            }
          }
        }

        // Consume queued jumps/punches cleanly without leaking after race
        jumpQueuedRef.current = false;
        jump2QueuedRef.current = false;
        punchQueuedRef.current = false;
        punch2QueuedRef.current = false;
      } else {
        p1KartRig.root.visible = false;
        p2KartRig.root.visible = false;
        p3KartRig.root.visible = false;
        p4KartRig.root.visible = false;
        p1KartRig.setHeadlights(false);
        p2KartRig.setHeadlights(false);
        p3KartRig.setHeadlights(false);
        p4KartRig.setHeadlights(false);
        p1KartRig.setMissileMode(false);
        p2KartRig.setMissileMode(false);
        p3KartRig.setMissileMode(false);
        p4KartRig.setMissileMode(false);
        if (rottenHazards.length > 0) {
          clearAllRottenHazards();
        }

        while (emoteQueueRef.current.length > 0) {
          const eq = emoteQueueRef.current.shift()!;
          const targetActor = eq.isP1 ? player : isLocalSplit ? player2 : null;
          const targetRig = eq.isP1 ? nubelle : p2Rig;
          if (targetActor && targetRig) {
            if (targetActor.sittingOn || targetActor.lyingOn || targetActor.mirrorTarget) {
              exitSeatCleanly(targetActor, targetRig, eq.isP1);
            }
            targetActor.emote = eq.emote;
            targetActor.emoteTimer = 3.2;
            targetActor.emoteSeq += 1;
          }
        }

        let moveX1 = 0;
        let moveZ1 = 0;
        if (k['KeyW'] || (!isLocalSplit && k['ArrowUp'])) moveZ1 -= 1;
        if (k['KeyS'] || (!isLocalSplit && k['ArrowDown'])) moveZ1 += 1;
        if (k['KeyA'] || (!isLocalSplit && k['ArrowLeft'])) moveX1 -= 1;
        if (k['KeyD'] || (!isLocalSplit && k['ArrowRight'])) moveX1 += 1;
        moveX1 += joyVecRef.current.x;
        moveZ1 += joyVecRef.current.y;
        if (duelRef.current.active && duelRef.current.phase !== 'playing') {
          moveX1 = 0;
          moveZ1 = 0;
        }

        const p1Jump = jumpQueuedRef.current;
        jumpQueuedRef.current = false;
        if (punchQueuedRef.current) {
          punchQueuedRef.current = false;
          performPunchFor(player, true);
        }

        // Giant-hand slap ("bofetada") mechanic — hand grows to head-size and pushes opponent 2x width!
        const slState = slapStateRef.current;
        if (slState.p1Cd > 0) slState.p1Cd = Math.max(0, slState.p1Cd - delta);
        if (slapQueuedRef.current) {
          slapQueuedRef.current = false;
          if (slState.p1Cd <= 0) {
            slState.p1Timer = 0.38;
            slState.p1Cd = 1.5;
            retroAudio.playGiantSlap(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 26);
            const fwdX = Math.sin(player.yaw);
            const fwdZ = Math.cos(player.yaw);
            let slappedAny = false;
            // Local split / AI opponent knockback (2x character width = 1.76m, +100% reach = 6.2m!)
            if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
              const dP2 = Math.hypot(player2.x - player.x, player2.z - player.z);
              if (dP2 <= 6.2 && Math.abs(player2.y - player.y) <= 2.4) {
                const kx = dP2 > 0.05 ? (player2.x - player.x) / dP2 : fwdX;
                const kz = dP2 > 0.05 ? (player2.z - player.z) / dP2 : fwdZ;
                const kDur = 0.24;
                const kSpeed = 1.76 / kDur;
                slState.p2KnockTimer = kDur;
                slState.p2KnockVx = kx * kSpeed;
                slState.p2KnockVz = kz * kSpeed;
                slappedAny = true;
                spawnShards(player2.x, player2.y + 1.0, player2.z, 'window', 4);
                showToast(`👋 ¡Bofetada a ${sessionConfig.p2Name}!`);
              }
            }
            // Online multiplayer opponents knockback (+100% reach = 6.2m!)
            remotePlayers.forEach((rp, uid) => {
              const dR = Math.hypot(rp.renderX - player.x, rp.renderZ - player.z);
              if (dR <= 6.2 && Math.abs(rp.renderY - player.y) <= 2.4) {
                const kx = dR > 0.05 ? (rp.renderX - player.x) / dR : fwdX;
                const kz = dR > 0.05 ? (rp.renderZ - player.z) / dR : fwdZ;
                onlineClient?.sendPlayerSlap(uid, kx, kz);
                slappedAny = true;
                spawnShards(rp.renderX, rp.renderY + 1.0, rp.renderZ, 'window', 4);
                showToast(`👋 ¡Bofetada a ${rp.state.name}!`);
              }
            });
            if (!slappedAny) {
              showToast('👋 ¡Bofetada al aire! Acércate a un rival');
            }
          }
        }
        const curCdCeil = Math.ceil(slState.p1Cd);
        if (curCdCeil !== slState.lastHudCd) {
          slState.lastHudCd = curCdCeil;
          setSlapCdHud(curCdCeil);
        }
        // Apply active knockback slides (exact 2x opponent width = 1.76m)
        if (slState.p1KnockTimer > 0) {
          slState.p1KnockTimer = Math.max(0, slState.p1KnockTimer - delta);
          player.x += slState.p1KnockVx * delta;
          player.z += slState.p1KnockVz * delta;
        }
        if (slState.p2KnockTimer > 0) {
          slState.p2KnockTimer = Math.max(0, slState.p2KnockTimer - delta);
          player2.x += slState.p2KnockVx * delta;
          player2.z += slState.p2KnockVz * delta;
        }

        stepPlayerRuntime(
          player,
          nubelle,
          camState,
          moveX1,
          moveZ1,
          p1Jump,
          true,
          t,
          delta
        );

        // Animate head-sized giant slap palm sweeping across right after stepPlayerRuntime!
        if (slState.p1Timer > 0) {
          slState.p1Timer = Math.max(0, slState.p1Timer - delta);
          const prog = 1 - slState.p1Timer / 0.38; // 0 -> 1
          const sizePop = Math.sin(prog * Math.PI) * 1.15;
          p1SlapHandGroup.visible = true;
          p1SlapHandGroup.scale.setScalar(Math.max(0.6, sizePop * 3.0)); // +200% giant slap hand (3x scale)!
          nubelle.rightArmGroup.rotation.x = -1.58;
          nubelle.rightArmGroup.rotation.z = -1.3 + prog * 2.55;
        } else {
          p1SlapHandGroup.visible = false;
        }

        if (isLocalSplit && p2Rig) {
          p2Rig.root.visible = true;
          let moveX2 = 0;
          let moveZ2 = 0;
          if (k['ArrowUp']) moveZ2 -= 1;
          if (k['ArrowDown']) moveZ2 += 1;
          if (k['ArrowLeft']) moveX2 -= 1;
          if (k['ArrowRight']) moveX2 += 1;
          moveX2 += joy2VecRef.current.x;
          moveZ2 += joy2VecRef.current.y;

          const p2Jump = jump2QueuedRef.current;
          jump2QueuedRef.current = false;
          if (punch2QueuedRef.current) {
            punch2QueuedRef.current = false;
            performPunchFor(player2, false);
          }

          stepPlayerRuntime(
            player2,
            p2Rig,
            cam2State,
            moveX2,
            moveZ2,
            p2Jump,
            false,
            t,
            delta
          );
        } else if (!isOnline && p2Rig) {
          const soloAiOn =
            soloAiActiveRef.current &&
            (manzanotasRef.current.active ||
              jumpRopeRef.current.active ||
              findRabbitRef.current.active ||
              floorLavaRef.current.active ||
              miniScreamRef.current.active ||
              tagRef.current.active ||
              equilibrionRef.current.active);
          p2Rig.root.visible = soloAiOn && !equilibrionRef.current.active;
          if (soloAiOn && !equilibrionRef.current.active) {
            aiActionTimer = Math.max(0, aiActionTimer - delta);
            let aiMoveX = 0;
            let aiMoveZ = 0;
            let aiJump = false;
            const moveAiToward = (tx: number, tz: number) => {
              const dx = tx - player2.x;
              const dz = tz - player2.z;
              const d = Math.hypot(dx, dz);
              if (d > 0.35) {
                const fwdX = -Math.sin(cam2State.yaw);
                const fwdZ = -Math.cos(cam2State.yaw);
                const rgtX = Math.cos(cam2State.yaw);
                const rgtZ = -Math.sin(cam2State.yaw);
                const nx = dx / d;
                const nz = dz / d;
                aiMoveX = nx * rgtX + nz * rgtZ;
                aiMoveZ = -(nx * fwdX + nz * fwdZ);
                player2.yaw = Math.atan2(nx, nz);
              }
            };
            if (jumpRopeRef.current.active && jumpRopeRef.current.phase === 'playing') {
              const sAng = Math.sin(jumpRopeRef.current.ropeAngle);
              if (sAng < -0.52 && player2.grounded && Math.random() > Math.min(0.18, jumpRopeRef.current.level * 0.02)) {
                aiJump = true;
              }
            } else if (floorLavaRef.current.active && floorLavaRef.current.phase === 'seek') {
              const tCol = floorLavaRef.current.targetColor;
              const board = floorLavaRef.current.boardColors;
              // Find safe square matching target color
              const cols = 6;
              const rows = 4;
              let bestX = SOCCER_FIELD.cx;
              let bestZ = SOCCER_FIELD.cz;
              let bestD = Infinity;
              for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                  if (board[r * cols + c] === tCol) {
                    const sx = SOCCER_FIELD.cx - 24 + (c + 0.5) * (48 / cols);
                    const sz = SOCCER_FIELD.cz - 16 + (r + 0.5) * (32 / rows);
                    const d = Math.hypot(sx - player2.x, sz - player2.z);
                    if (d < bestD) {
                      bestD = d;
                      bestX = sx;
                      bestZ = sz;
                    }
                  }
                }
              }
              moveAiToward(bestX, bestZ);
            } else if (miniScreamRef.current.active && miniScreamRef.current.phase === 'playing') {
              const msNow = miniScreamRef.current;
              const ax = player2.x - msNow.giantX;
              const az = player2.z - msNow.giantZ;
              const tx = THREE.MathUtils.clamp(player2.x + ax * 1.4, SOCCER_FIELD.cx - 20, SOCCER_FIELD.cx + 20);
              const tz = THREE.MathUtils.clamp(player2.z + az * 1.4, SOCCER_FIELD.cz - 14, SOCCER_FIELD.cz + 14);
              moveAiToward(tx, tz);
            } else if (tagRef.current.active) {
              const trNow = tagRef.current;
              const d = Math.hypot(player.x - player2.x, player.z - player2.z);
              if (!trNow.p1IsIt) {
                moveAiToward(player.x, player.z);
                if (d < 9 && trNow.p2HandCd <= 0 && aiActionTimer <= 0) {
                  aiActionTimer = 1.6;
                  tagHandQueueRef.current.push({ isP1: false });
                }
              } else {
                const awayX = THREE.MathUtils.clamp(player2.x + (player2.x - player.x), -28, 28);
                const awayZ = THREE.MathUtils.clamp(player2.z + (player2.z - player.z), -22, 22);
                moveAiToward(awayX, awayZ);
                if (d < 7 && trNow.p2DashCd <= 0) {
                  tagDashQueueRef.current.push({ isP1: false });
                }
              }
            } else if (manzanotasRef.current.active) {
              const ang = t * 0.9;
              moveAiToward(player.x + Math.cos(ang) * 9, player.z + Math.sin(ang) * 9);
              player2.yaw = Math.atan2(player.x - player2.x, player.z - player2.z);
              if (aiActionTimer <= 0) {
                aiActionTimer = 1.35 + Math.random() * 0.65;
                manzanotasThrowQueueRef.current.push({ isP1: false });
              }
            } else if (findRabbitRef.current.active) {
              const activeSpot = world.findRabbit.getActiveSpotPos();
              if (aiActionTimer <= 0) {
                aiActionTimer = 2.6;
                aiRandomSpotIdx = Math.random() < 0.45 ? -1 : Math.floor(Math.random() * 5);
              }
              const tx =
                aiRandomSpotIdx < 0
                  ? activeSpot.x
                  : RABBIT_ROOM_ARENA.cx + (aiRandomSpotIdx - 2) * 3.8;
              const tz =
                aiRandomSpotIdx < 0
                  ? activeSpot.z
                  : RABBIT_ROOM_ARENA.cz + Math.sin(aiRandomSpotIdx * 1.9) * 3.5;
              moveAiToward(tx, tz);
              if (Math.hypot(activeSpot.x - player2.x, activeSpot.z - player2.z) < 2.2) {
                rabbitClaimQueueRef.current.push({ isP1: false });
              }
            } else if (equilibrionRef.current.active && equilibrionRef.current.phase === 'playing') {
              const finEq = world.equilibrion.getFinishPos();
              if (!world.equilibrion.getSkullThreatAhead(player2.z)) {
                moveAiToward(finEq.x, finEq.z);
              }
            } else if (miniScreamRef.current.active && miniScreamRef.current.playerIsScream) {
              // AI Survivor flees Scream and avoids Pisotón shadow!
              const msAi = miniScreamRef.current;
              const threatX = msAi.pisotonPhase === 'windup' ? msAi.pisotonTargetX : msAi.giantX;
              const threatZ = msAi.pisotonPhase === 'windup' ? msAi.pisotonTargetZ : msAi.giantZ;
              const fleeX = player2.x + (player2.x - threatX);
              const fleeZ = player2.z + (player2.z - threatZ);
              moveAiToward(
                THREE.MathUtils.clamp(fleeX, SOCCER_FIELD.cx - 12, SOCCER_FIELD.cx + 12),
                THREE.MathUtils.clamp(fleeZ, SOCCER_FIELD.cz - 10, SOCCER_FIELD.cz + 10)
              );
              if (msAi.pisotonPhase === 'windup' && Math.hypot(player2.x - msAi.pisotonTargetX, player2.z - msAi.pisotonTargetZ) < 3.4) {
                aiJump = true;
              }
            }
            stepPlayerRuntime(
              player2,
              p2Rig,
              cam2State,
              aiMoveX,
              aiMoveZ,
              aiJump,
              false,
              t,
              delta
            );
          }
        }
      }

      // 2. Interpolate & Animate Remote Online Players (skip active kart drivers seated in karts)
      remotePlayers.forEach((rp) => {
        if (
          kartRaceRef.current.active &&
          (rp.state.id === kartRaceRef.current.opponentId ||
            Boolean(kartRaceRef.current.remoteKarts[rp.state.id]))
        ) {
          return;
        }
        rp.rig.root.scale.setScalar(miniScreamRef.current.active ? 0.26 : 0.84);
        rp.renderX = THREE.MathUtils.damp(rp.renderX, rp.state.x, 12, delta);
        rp.renderY = THREE.MathUtils.damp(rp.renderY, rp.state.y, 12, delta);
        rp.renderZ = THREE.MathUtils.damp(rp.renderZ, rp.state.z, 12, delta);
        let yDiff = rp.state.yaw - rp.renderYaw;
        while (yDiff > Math.PI) yDiff -= Math.PI * 2;
        while (yDiff < -Math.PI) yDiff += Math.PI * 2;
        rp.renderYaw += yDiff * Math.min(1, delta * 12);

        const isRemoteSheep = sheepedRemoteIds.has(rp.state.id);
        rp.rig.root.visible = !isRemoteSheep;
        let sheepM = sheepRemoteMeshes.get(rp.state.id);
        if (isRemoteSheep) {
          if (!sheepM) {
            sheepM = buildRemoteCuteSheep();
            scene.add(sheepM);
            sheepRemoteMeshes.set(rp.state.id, sheepM);
          }
          sheepM.visible = true;
          sheepM.position.set(
            rp.renderX,
            rp.renderY + Math.abs(Math.sin(t * 4.8)) * 0.18,
            rp.renderZ
          );
          sheepM.rotation.y = rp.renderYaw;
          sheepM.rotation.z = Math.sin(t * 4.8) * 0.05;
          const shHead = sheepM.getObjectByName('SheepHead');
          if (shHead) shHead.rotation.x = Math.sin(t * 2.4) * 0.16;
          return;
        }
        rp.rig.root.position.set(rp.renderX, rp.renderY, rp.renderZ);
        rp.rig.root.rotation.y = rp.renderYaw;
        if (rp.dodgeTimer > 0) {
          rp.dodgeTimer = Math.max(0, rp.dodgeTimer - delta);
          rp.rig.root.rotation.z =
            rp.dodgeTilt * Math.sin((rp.dodgeTimer / 0.24) * Math.PI);
        } else {
          rp.rig.root.rotation.z = 0;
        }
        if (rp.state.punchTimer > 0) {
          rp.state.punchTimer = Math.max(0, rp.state.punchTimer - delta);
        }
        rp.sleepZzz.sprite.visible = Boolean(rp.state.isLying && rp.state.isSleeping);
        if (rp.sleepZzz.sprite.visible) {
          rp.sleepZzz.sprite.position.y = 1.45 + Math.sin(t * 2.5) * 0.16;
        }
        if (rp.emoteTimer > 0) {
          rp.emoteTimer = Math.max(0, rp.emoteTimer - delta);
          if (rp.emoteTimer <= 0) {
            rp.emote = null;
          }
        }
        const remoteActiveEmote = rp.emoteTimer > 0 && rp.emote ? rp.emote : null;
        rp.emoteBubble.setEmote(remoteActiveEmote);
        if (remoteActiveEmote) {
          rp.emoteBubble.sprite.position.y = 3.48 + Math.sin(t * 4.2) * 0.045;
        }
        const trNow = tagRef.current;
        let remoteReachTimer = 0;
        if (
          trNow.active &&
          !trNow.p1IsIt &&
          rp.state.id === trNow.itPlayerId &&
          trNow.swapGraceTimer <= 0
        ) {
          const dToP1 = Math.hypot(rp.renderX - player.x, rp.renderZ - player.z);
          if (dToP1 <= 2.35 && Math.abs(rp.renderY - player.y) <= 1.9) {
            remoteReachTimer = 0.25;
          }
        }
        if (trNow.active) {
          const isRemoteIt = rp.state.id === trNow.itPlayerId;
          const remRb = trNow.remoteRainbowTimers[rp.state.id] || 0;
          const hueInt = remRb > 0 ? Math.min(1, remRb / 0.8) : isRemoteIt ? 0.78 : 0;
          rp.rig.setRainbowHue?.(hueInt, t * 1.15);
        } else if (tomatoSoccerRef.current.active) {
          const srSoc = tomatoSoccerRef.current;
          const isTeamB = srSoc.teamBIds.includes(rp.state.id);
          const hasUlt = isTeamB ? srSoc.scoreB >= 6 : srSoc.scoreA >= 6;
          rp.rig.setRainbowHue?.(hasUlt ? 1 : 0, t * 1.55);
        } else {
          rp.rig.setRainbowHue?.(0, 0);
        }
        if (duelRef.current.active) {
          let rMap = remoteDuelWeapons.get(rp.state.id);
          if (!rMap) {
            rMap = attachDuelWeaponsToRig(rp.rig);
            remoteDuelWeapons.set(rp.state.id, rMap);
          }
          const remWep = duelRef.current.remoteWeapons[rp.state.id] || 'manzana';
          syncDuelWeaponVisible(
            rMap,
            duelRef.current.remoteArrested[rp.state.id] ? null : remWep
          );
        } else {
          const rMap = remoteDuelWeapons.get(rp.state.id);
          if (rMap) syncDuelWeaponVisible(rMap, null);
        }
        animateCharacterRig(
          rp.rig,
          {
            isMoving: rp.state.isMoving,
            isSitting: rp.state.isSitting,
            isSliding: rp.state.isSliding,
            isLying: Boolean(rp.state.isLying),
            isSleeping: Boolean(rp.state.isSleeping),
            punchTimer: rp.state.punchTimer,
            reachTimer: remoteReachTimer,
            emote: remoteActiveEmote,
          },
          t,
          delta
        );
      });

      // 3. Update Interactive Objects & Closest Targets (P1 & P2)
      let closest: InteractiveObject | null = null;
      let closestDist = Infinity;
      let closestP2: InteractiveObject | null = null;
      let closestDistP2 = Infinity;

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
        if (isLocalSplit) {
          const dist2 = Math.hypot(
            item.worldPos.x - player2.x,
            item.worldPos.z - player2.z
          );
          if (dist2 <= item.radius && dist2 < closestDistP2) {
            closestDistP2 = dist2;
            closestP2 = item;
          }
        }
      }

      if (interactRequestedRef.current) {
        const reqId = interactRequestedRef.current;
        interactRequestedRef.current = null;
        if (reqId === 'NEAREST' && closest) {
          triggerInteractionFor(closest, player, nubelle, true);
        } else {
          const found = world.interactives.find((i) => i.id === reqId);
          if (found) triggerInteractionFor(found, player, nubelle, true);
        }
      }

      if (isLocalSplit && p2Rig && interact2RequestedRef.current) {
        const reqId2 = interact2RequestedRef.current;
        interact2RequestedRef.current = null;
        if (reqId2 === 'NEAREST' && closestP2) {
          triggerInteractionFor(closestP2, player2, p2Rig, false);
        } else {
          const found2 = world.interactives.find((i) => i.id === reqId2);
          if (found2) triggerInteractionFor(found2, player2, p2Rig, false);
        }
      }

      // OXXO Magic Wand: Fluffy Cute Sheep Spell (10-minute cooldown, lasts until exiting session)
      if (wandSheepCdRef.current > 0) {
        wandSheepCdRef.current = Math.max(0, wandSheepCdRef.current - delta);
      }
      if (wandSheepSpellQueuedRef.current) {
        wandSheepSpellQueuedRef.current = false;
        if (!economyRef.current.equipped.starWand) {
          showToast('🪄 Compra y equipa la Varita Estrella en el OXXO');
        } else if (wandSheepCdRef.current > 0) {
          const left = Math.ceil(wandSheepCdRef.current);
          const mm = Math.floor(left / 60);
          const ss = String(left % 60).padStart(2, '0');
          showToast(`🪄 La varita recarga en ${mm}:${ss}`);
        } else {
          // Find nearest untransformed remote enemy/player or NPC within 16m
          let bestRemId: string | null = null;
          let bestRemName = '';
          let bestRemX = 0;
          let bestRemZ = 0;
          let bestRemDist = 16;
          remotePlayers.forEach((rp, rid) => {
            if (sheepedRemoteIds.has(rid)) return;
            const d = Math.hypot(rp.renderX - player.x, rp.renderZ - player.z);
            if (d < bestRemDist) {
              bestRemDist = d;
              bestRemId = rid;
              bestRemName = rp.state.name || 'Jugador';
              bestRemX = rp.renderX;
              bestRemZ = rp.renderZ;
            }
          });
          const npcHit = world.transformNearestNpcToSheep(player.x, player.z, bestRemDist);
          if (npcHit.hit) {
            wandSheepCdRef.current = 600;
            spawnShards(npcHit.x, 1.0, npcHit.z, 'window', 14);
            retroAudio.playSillyBoing(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            retroAudio.playPowerup(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 34);
            showToast(`🐑 ¡Convertiste a ${npcHit.name} en un borrego lindo y peludo!`);
          } else if (bestRemId) {
            sheepedRemoteIds.add(bestRemId);
            wandSheepCdRef.current = 600;
            spawnShards(bestRemX, 1.0, bestRemZ, 'window', 14);
            retroAudio.playSillyBoing(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            retroAudio.playPowerup(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 34);
            showToast(`🐑 ¡Convertiste a ${bestRemName} en un borrego lindo y peludo!`);
          } else {
            showToast('🪄 Acércate a un NPC o jugador para convertirlo en borrego');
          }
        }
      }
      // Clean up orphan sheep meshes if a remote player disconnects
      sheepRemoteMeshes.forEach((mesh, rid) => {
        if (!remotePlayers.has(rid)) {
          scene.remove(mesh);
          sheepRemoteMeshes.delete(rid);
        }
      });

      // 4. Update NPCs, Seesaws, Coins & Break Shards (skip heavy NPC simulation in isolated modes)
      // Animate Kart Boost Smoke & Fire Particles
      for (let kfi = kartFxPool.length - 1; kfi >= 0; kfi--) {
        const fx = kartFxPool[kfi];
        fx.life -= delta;
        if (fx.life <= 0) {
          scene.remove(fx.mesh);
          kartFxPool.splice(kfi, 1);
          continue;
        }
        fx.mesh.position.x += fx.vx * delta;
        fx.mesh.position.y += fx.vy * delta;
        fx.mesh.position.z += fx.vz * delta;
        const pct = fx.life / fx.maxLife;
        fx.mesh.scale.setScalar(fx.isFire ? 0.4 + pct * 1.15 : 0.75 + (1 - pct) * 1.55);
      }

      if (inWindowDuelOnly) {
        const dr = duelRef.current;
        const { sfxEnabled: sfx, volume: vol } = settingsRef.current;
        const stepStreetBot = (botIdx: 0 | 1) => {
          const b = parkBots[botIdx];
          if (!b) return;
          const isActive = botIdx === 0 ? dr.bot0Active : dr.bot1Active;
          b.rig.root.visible = isActive;
          syncDuelWeaponVisible(
            botDuelWeapons[botIdx],
            isActive && !(botIdx === 0 ? dr.bot0Arrested : dr.bot1Arrested)
              ? botIdx === 0
                ? dr.bot0Weapon
                : dr.bot1Weapon
              : null
          );
          if (!isActive) return;

          const arrested = botIdx === 0 ? dr.bot0Arrested : dr.bot1Arrested;
          let bx = botIdx === 0 ? dr.bot0X : dr.bot1X;
          let by = botIdx === 0 ? dr.bot0Y : dr.bot1Y;
          let bz = botIdx === 0 ? dr.bot0Z : dr.bot1Z;
          let byaw = botIdx === 0 ? dr.bot0Yaw : dr.bot1Yaw;
          let punchT = botIdx === 0 ? dr.bot0PunchTimer : dr.bot1PunchTimer;
          let decT = botIdx === 0 ? dr.bot0DecisionTimer : dr.bot1DecisionTimer;
          const slowT = botIdx === 0 ? dr.bot0SlowTimer : dr.bot1SlowTimer;
          let moving = false;

          punchT = Math.max(0, punchT - delta);
          decT = Math.max(0, decT - delta);

          if (dr.phase === 'playing') {
            if (arrested) {
              const rpPos = world.windowDuel.getRoofSpectatorPos(
                botIdx === 0 ? 2 : 3,
                bz
              );
              bx = rpPos.x;
              by = rpPos.y;
              bz = rpPos.z;
              byaw = Math.atan2(WINDOW_DUEL_ARENA.cx - bx, 0);
            } else {
              // Pick up street stinky tomatoes
              if (world.windowDuel.collectNearestTomato(bx, by, bz, 1.5)) {
                if (botIdx === 0) dr.bot0StinkyAmmo += 1;
                else dr.bot1StinkyAmmo += 1;
              }
              const ammo = botIdx === 0 ? dr.bot0StinkyAmmo : dr.bot1StinkyAmmo;
              // Throw stinky tomato at P1 if within range on street
              if (ammo > 0 && !dr.p1Arrested && Math.hypot(player.x - bx, player.z - bz) < 26 && decT <= 0) {
                if (botIdx === 0) dr.bot0StinkyAmmo -= 1;
                else dr.bot1StinkyAmmo -= 1;
                byaw = Math.atan2(player.x - bx, player.z - bz);
                spawnStinkyProjectile(
                  `bot${botIdx}`,
                  b.name,
                  bx,
                  by,
                  bz,
                  byaw
                );
                punchT = 0.25;
                decT = 1.1;
              } else {
                // Find nearest unbroken ground-floor street window
                let bestW: StreetBreakableWindow | null = null;
                let bestDist = Infinity;
                for (let wi = 0; wi < world.windowDuel.windows.length; wi++) {
                  const w = world.windowDuel.windows[wi];
                  if (w.broken || w.floor !== 1) continue;
                  const wd = Math.hypot(w.x - bx, w.z - bz);
                  if (wd < bestDist) {
                    bestDist = wd;
                    bestW = w;
                  }
                }
                if (bestW) {
                  // Approach sidewalk right in front of the window
                  const tx = bestW.x + bestW.normalX * 1.9;
                  const tz = bestW.z;
                  const dx = tx - bx;
                  const dz = tz - bz;
                  const d = Math.hypot(dx, dz);
                  if (d > 0.7) {
                    const spd = (slowT > 0 ? 3.8 : 7.8) * delta;
                    const nx = bx + (dx / d) * spd;
                    const nz = bz + (dz / d) * spd;
                    if (!world.windowDuel.collidesAt(nx, by, nz, 0.42)) {
                      bx = nx;
                      bz = nz;
                    }
                    byaw = Math.atan2(dx, dz);
                    moving = true;
                  } else {
                    byaw = Math.atan2(bestW.x - bx, bestW.z - bz);
                    // Bots hesitate when police patrol—only 16% chance to slip up and get arrested!
                    if (decT <= 0 && (dr.policePhase !== 'patrol' || Math.random() < 0.16)) {
                      decT = 1.35 + Math.random() * 0.6;
                      punchT = 0.34;
                      const hitW = world.windowDuel.hitNearestWindow(bx, by, bz, byaw, 4.4);
                      if (hitW) {
                        spawnWindowBurstFx(hitW);
                        retroAudio.playGlassBurst(hitW.index, sfx, vol * 0.65);
                        if (dr.policePhase === 'patrol') {
                          if (botIdx === 0) dr.bot0Arrested = true;
                          else dr.bot1Arrested = true;
                          retroAudio.playWhistle(sfx, vol);
                          showToast(`🚔 ¡La policía atrapó a ${b.name}!`);
                        } else {
                          if (botIdx === 0) dr.bot0Score += hitW.points;
                          else dr.bot1Score += hitW.points;
                          dr.neighborAlert = Math.min(100, dr.neighborAlert + 10);
                          world.windowDuel.agitateRandomDogs(2, 4.0, bz);
                        }
                      }
                    }
                  }
                }
              }
            }
          }

          if (botIdx === 0) {
            dr.bot0X = bx; dr.bot0Y = by; dr.bot0Z = bz;
            dr.bot0Yaw = byaw; dr.bot0PunchTimer = punchT; dr.bot0DecisionTimer = decT;
          } else {
            dr.bot1X = bx; dr.bot1Y = by; dr.bot1Z = bz;
            dr.bot1Yaw = byaw; dr.bot1PunchTimer = punchT; dr.bot1DecisionTimer = decT;
          }

          b.rig.root.scale.setScalar(0.84);
          b.rig.root.position.set(bx, by, bz);
          b.rig.root.rotation.set(0, byaw, 0);
          animateCharacterRig(
            b.rig,
            {
              isMoving: moving,
              isSitting: false,
              isSliding: false,
              isLying: false,
              isSleeping: false,
              punchTimer: punchT,
              reachTimer: 0,
              emote: null,
            },
            t,
            delta
          );
        };
        stepStreetBot(0);
        stepStreetBot(1);
      } else {
        syncDuelWeaponVisible(botDuelWeapons[0], null);
        syncDuelWeaponVisible(botDuelWeapons[1], null);
      }

      if (inLavaOnly) {
        parkBots.forEach((b, idx) => {
          const show = parkBotCountRef.current > idx;
          b.rig.root.visible = show;
          if (!show) return;
          const bx = SOCCER_FIELD.cx + (idx === 0 ? -5.5 : 5.5);
          const bz = SOCCER_FIELD.cz + (idx === 0 ? 4.5 : -4.5);
          const hop = Math.abs(Math.sin(t * 3.4 + b.phase)) * 0.25;
          b.rig.root.scale.setScalar(0.84);
          b.rig.root.position.set(bx, hop, bz);
          b.rig.root.rotation.set(0, Math.atan2(player.x - bx, player.z - bz), 0);
          b.rig.headGroup.rotation.y = Math.sin(t * 2.2 + b.phase) * 0.35;
        });
      }
      if (!inKartRace && !inParkourOnly && !inEquilibrionOnly && !inScreamOnly && !inLavaOnly && !inManzanotasOnly && !inWindowDuelOnly) {
        world.updateNPCs(delta, t);
        // Animate the 2 metallic gray park bots (Robotina & Alfa-5) & play robot beeps ONLY for bots!
        const distToPark = Math.hypot(
          player.x - OXXO_PARK_CENTER.x,
          player.z - OXXO_PARK_CENTER.z
        );
        parkBots.forEach((b, idx) => {
          if (idx === 1 && jumpRopeRef.current.active) return;
          const botActive =
            parkBotCountRef.current > idx || parkLobbyStateRef.current.seatIndex >= 0 || distToPark < 28;
          b.rig.root.visible = botActive;
          if (!botActive) return;
          const sway = Math.sin(t * 2.2 + b.phase);
          b.rig.root.scale.setScalar(0.84);
          b.rig.root.position.set(
            b.spot.x,
            0.14 + Math.max(0, sway) * 0.05,
            b.spot.z
          );
          b.rig.root.rotation.set(0, b.spot.yaw, 0);
          b.rig.headGroup.rotation.y = Math.sin(t * 1.4 + b.phase) * 0.35;
          b.rig.leftArmGroup.rotation.x = -0.25 + sway * 0.25;
          b.rig.rightArmGroup.rotation.x = -0.25 - sway * 0.25;
        });
        if (distToPark < 16) {
          parkBeepTimerRef.current -= delta;
          if (parkBeepTimerRef.current <= 0) {
            parkBeepTimerRef.current = 3.4 + Math.random() * 2.8;
            retroAudio.playRobotBeep(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume * 0.75
            );
          }
        }
      }
      const activeSeesawId =
        player.sittingOn?.kind === 'seesaw'
          ? player.sittingOn.id
          : isLocalSplit && player2.sittingOn?.kind === 'seesaw'
            ? player2.sittingOn.id
            : null;
      world.updateDynamicProps(
        delta,
        t,
        activeSeesawId,
        player.seesawBoostPhase + player2.seesawBoostPhase,
        player.z
      );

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

      // Step Bouncing & Shattering Giant Apple Projectiles
      const shatterApple = (ap: GiantAppleRuntime, skipCloud = false) => {
        ap.active = false;
        ap.group.visible = false;
        if (skipCloud) {
          spawnWaterSplash(ap.x, Math.max(0.55, ap.y), ap.z);
          retroAudio.playCoin(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume * 0.7
          );
          triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 18);
          return;
        }
        spawnShards(ap.x, Math.max(0.45, ap.y), ap.z, 'appleRed', 10);
        spawnShards(ap.x, Math.max(0.45, ap.y), ap.z, 'appleCream', 8);
        if (ap.isMatchThrow && manzanotasRef.current.active) {
          spawnTomatoCloud(ap.x, Math.max(0.4, ap.y), ap.z, ap.ownerIsP1);
        }
        retroAudio.playAppleSplat(
          settingsRef.current.sfxEnabled,
          settingsRef.current.volume
        );
        triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 24);
      };

      // Step Rainbow Trail & Slash Crescent Arcs
      for (let i = 0; i < rainbowTrailPool.length; i++) {
        const pt = rainbowTrailPool[i];
        if (!pt.active) continue;
        pt.life -= delta;
        if (pt.life <= 0) {
          pt.active = false;
          pt.mesh.visible = false;
          continue;
        }
        pt.mesh.position.x += pt.vx * delta;
        pt.mesh.position.y += pt.vy * delta;
        pt.mesh.position.z += pt.vz * delta;
        pt.mesh.rotation.x += delta * 5.0;
        pt.mesh.rotation.y += delta * 6.0;
        const frac = Math.max(0.05, pt.life / pt.maxLife);
        pt.mesh.scale.setScalar(frac * 1.15);
      }

      for (let i = 0; i < slashArcPool.length; i++) {
        const sa = slashArcPool[i];
        if (!sa.active) continue;
        sa.life -= delta;
        if (sa.life <= 0) {
          sa.active = false;
          sa.group.visible = false;
          continue;
        }
        const prog = 1 - sa.life / sa.maxLife;
        sa.group.rotation.y = sa.baseYaw - 0.55 + prog * 1.25;
        sa.group.scale.setScalar(0.92 + prog * 0.32);
      }

      for (let i = 0; i < applePool.length; i++) {
        const ap = applePool[i];
        if (!ap.active) continue;
        ap.life -= delta;
        ap.age += delta;
        if (ap.life <= 0) {
          shatterApple(ap);
          continue;
        }
        ap.vy -= (ap.isMatchThrow ? 11.5 : 19.5) * delta;
        const nextX = ap.x + ap.vx * delta;
        const nextY = ap.y + ap.vy * delta;
        const nextZ = ap.z + ap.vz * delta;

        ap.group.rotation.x += delta * 7.2;
        ap.group.rotation.z += delta * 4.5;

        if (ap.rainbow) {
          ap.trailAccum += delta;
          while (ap.trailAccum >= 0.016) {
            ap.trailAccum -= 0.016;
            spawnRainbowTrail(
              ap.x + (Math.random() - 0.5) * 0.14,
              ap.y + (Math.random() - 0.5) * 0.14,
              ap.z + (Math.random() - 0.5) * 0.14,
              ap.hueIndex,
              (Math.random() - 0.5) * 0.6,
              0.4,
              (Math.random() - 0.5) * 0.6,
              0.52
            );
            ap.hueIndex = (ap.hueIndex + 1) % 6;
          }
        }

        // 1. Check collision against breakables (skip during Manzanotas match so players battle cleanly)
        let hitBreakable: BreakableObject | null = null;
        if (!ap.isMatchThrow) {
          for (let bi = 0; bi < world.breakables.length; bi++) {
            const b = world.breakables[bi];
            if (b.broken) continue;
            const dist = Math.hypot(b.worldPos.x - nextX, b.worldPos.z - nextZ);
            if (
              dist <= b.radius + 0.45 &&
              Math.abs(b.worldPos.y - nextY) <= 2.9
            ) {
              hitBreakable = b;
              break;
            }
          }
        }
        if (hitBreakable) {
          spawnShards(
            hitBreakable.worldPos.x,
            Math.max(0.9, hitBreakable.worldPos.y),
            hitBreakable.worldPos.z,
            hitBreakable.kind,
            12
          );
          if (!ap.isRemote) {
            const ownerActor = ap.ownerIsP1 || !isLocalSplit ? player : player2;
            const ownerRig = ap.ownerIsP1 || !isLocalSplit ? nubelle : p2Rig ?? nubelle;
            let caught = false;
            if (hitBreakable.kind === 'window') {
              caught = checkPrefectWitness(
                ownerActor,
                ownerRig,
                ap.ownerIsP1,
                'window'
              );
            }
            destroyBreakableObject(hitBreakable, true);
            if (hitBreakable.kind === 'window') {
              retroAudio.playGlassBreak(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              if (duelRef.current.active && !caught) {
                if (ap.ownerIsP1) {
                  duelRef.current.p1Score += 1;
                  onlineClient?.sendDuelPoint();
                } else if (isLocalSplit) {
                  duelRef.current.p2Score += 1;
                }
                setDuelHud((prev) => ({
                  ...prev,
                  p1Score: duelRef.current.p1Score,
                  p2Score: duelRef.current.p2Score,
                }));
              }
            } else {
              retroAudio.playWoodBreak(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
            }
            if (!caught) {
              showToast(`¡Manzanazo rompió ${hitBreakable.label}!`);
            }
          }
          ap.x = nextX;
          ap.y = nextY;
          ap.z = nextZ;
          shatterApple(ap);
          continue;
        }

        // 2. Check collision against players (after brief 0.14s throw grace)
        let hitPlayer = false;
        if (ap.age > 0.14) {
          if ((isLocalSplit || soloAiActiveRef.current) && p2Rig) {
            const target = ap.ownerIsP1 ? player2 : player;
            const targetRig = ap.ownerIsP1 ? p2Rig : nubelle;
            if (
              Math.hypot(target.x - nextX, target.z - nextZ) < 1.25 &&
              Math.abs(target.y + 0.9 - nextY) < 1.45
            ) {
              const targetShielded =
                ap.isMatchThrow &&
                manzanotasRef.current.active &&
                (ap.ownerIsP1
                  ? Boolean(manzanotasRef.current.p2ShieldActive)
                  : Boolean(manzanotasRef.current.p1ShieldActive));
              if (targetShielded) {
                ap.x = nextX;
                ap.y = nextY;
                ap.z = nextZ;
                shatterApple(ap, true);
                showToast('🛡️ ¡Escudo Espartano bloqueó la manzanota!');
                continue;
              }
              hitPlayer = true;
              if (target.sittingOn) {
                exitSeatCleanly(target, targetRig, !ap.ownerIsP1);
              }
              const spd = Math.max(1, Math.hypot(ap.vx, ap.vz));
              target.knockVx = (ap.vx / spd) * 11.0;
              target.knockVz = (ap.vz / spd) * 11.0;
              target.vy = 4.5;
              target.hurtTimer = 0.65;
              target.grounded = false;
              retroAudio.playHitPlayer(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );

              if (ap.isMatchThrow && manzanotasRef.current.active) {
                const mr = manzanotasRef.current;
                if (ap.ownerIsP1) mr.p1Score += 1;
                else mr.p2Score += 1;
                retroAudio.playCoin(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                const won =
                  mr.p1Score >= mr.targetScore || mr.p2Score >= mr.targetScore;
                if (won) {
                  mr.active = false;
                  const p1Won = mr.p1Score >= mr.targetScore;
                  const wName = p1Won ? sessionConfig.p1Name : sessionConfig.p2Name;
                  setManzanotasHud((prev) => ({
                    ...prev,
                    active: false,
                    p1Score: mr.p1Score,
                    p2Score: mr.p2Score,
                  }));
                  setManzanotasWinner({
                    winnerName: wName,
                    iWon: p1Won,
                    p1Score: mr.p1Score,
                    p2Score: mr.p2Score,
                    opponentId: 'local-p2',
                    opponentName: mr.opponentName,
                    isLocal: true,
                  });
                  if (p1Won) {
                    setEconomy((prev) => ({
                      ...prev,
                      coins: prev.coins + 100,
                      rewardCookies: (prev.rewardCookies || 0) + 1,
                    }));
                  }
                  retroAudio.playSuccess(
                    settingsRef.current.sfxEnabled,
                    settingsRef.current.volume
                  );
                  showToast(`🏆 ¡${wName} ganó Lanzamiento de Manzanotas!`);
                } else {
                  setManzanotasHud((prev) => ({
                    ...prev,
                    p1Score: mr.p1Score,
                    p2Score: mr.p2Score,
                  }));
                  showToast(
                    `🍎 ¡Punto para ${
                      ap.ownerIsP1 ? sessionConfig.p1Name : sessionConfig.p2Name
                    }! (${mr.p1Score}-${mr.p2Score})`
                  );
                }
              } else {
                showToast('🍎 ¡Manzanazo directo!');
              }
            }
          } else if (isOnline && !ap.isRemote) {
            remotePlayers.forEach((rp) => {
              if (hitPlayer) return;
              if (
                Math.hypot(rp.renderX - nextX, rp.renderZ - nextZ) < 1.25 &&
                Math.abs(rp.renderY + 0.9 - nextY) < 1.45
              ) {
                hitPlayer = true;
                const spd = Math.max(1, Math.hypot(ap.vx, ap.vz));
                onlineClient?.sendHitPlayer(
                  rp.state.id,
                  (ap.vx / spd) * 11.0,
                  (ap.vz / spd) * 11.0
                );
                retroAudio.playHitPlayer(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                if (ap.isMatchThrow && manzanotasRef.current.active) {
                  onlineClient?.sendManzanotasHit(rp.state.id);
                } else {
                  showToast(`🍎 ¡Le diste a ${rp.state.name}!`);
                }
              }
            });
          } else if (isOnline && ap.isRemote) {
            if (
              Math.hypot(player.x - nextX, player.z - nextZ) < 1.25 &&
              Math.abs(player.y + 0.9 - nextY) < 1.45
            ) {
              if (
                ap.isMatchThrow &&
                manzanotasRef.current.active &&
                manzanotasRef.current.p1ShieldActive
              ) {
                ap.x = nextX;
                ap.y = nextY;
                ap.z = nextZ;
                shatterApple(ap, true);
                showToast('🛡️ ¡Escudo Espartano bloqueó la manzanota!');
                continue;
              }
              hitPlayer = true;
              if (player.sittingOn) {
                exitSeatCleanly(player, nubelle, true);
              }
              const spd = Math.max(1, Math.hypot(ap.vx, ap.vz));
              player.knockVx = (ap.vx / spd) * 11.0;
              player.knockVz = (ap.vz / spd) * 11.0;
              player.vy = 4.5;
              player.hurtTimer = 0.65;
              player.grounded = false;
              retroAudio.playHitPlayer(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              if (!ap.isMatchThrow) {
                showToast('🍎 ¡Te pegó una Manzana Gigante!');
              }
            }
          }
        }
        if (hitPlayer) {
          ap.x = nextX;
          ap.y = nextY;
          ap.z = nextZ;
          shatterApple(ap);
          continue;
        }

        // 3. Wall collision bounce or shatter
        const hitWall = collidesAt(nextX, nextZ, 0.45);
        if (hitWall) {
          if (ap.bouncesLeft > 0) {
            const hitX = collidesAt(nextX, ap.z, 0.45);
            const hitZ = collidesAt(ap.x, nextZ, 0.45);
            if (hitX) ap.vx = -ap.vx * 0.78;
            if (hitZ) ap.vz = -ap.vz * 0.78;
            if (!hitX && !hitZ) {
              ap.vx = -ap.vx * 0.78;
              ap.vz = -ap.vz * 0.78;
            }
            ap.bouncesLeft -= 1;
            ap.y = Math.max(0.48, nextY);
            retroAudio.playAppleBounce(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            ap.group.position.set(ap.x, ap.y, ap.z);
            continue;
          } else {
            shatterApple(ap);
            continue;
          }
        }

        ap.x = nextX;
        ap.z = nextZ;

        // 4. Ground bounce or shatter
        const floorH = groundHeightAt(ap.x, ap.z);
        if (nextY <= floorH + 0.48) {
          if (ap.bouncesLeft > 0 && Math.abs(ap.vy) > 2.2) {
            ap.y = floorH + 0.48;
            ap.vy = Math.abs(ap.vy) * 0.72;
            ap.vx *= 0.88;
            ap.vz *= 0.88;
            ap.bouncesLeft -= 1;
            retroAudio.playAppleBounce(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
          } else {
            ap.y = floorH + 0.48;
            shatterApple(ap);
            continue;
          }
        } else {
          ap.y = nextY;
        }
        ap.group.position.set(ap.x, ap.y, ap.z);
      }

      // Step Homing Red Tomato-Tip Missiles + Centerline Giant Purple Jelly Tomato (Kart Race)
      for (let i = 0; i < tomatoProjPool.length; i++) {
        const tp = tomatoProjPool[i];
        if (!tp.active) continue;
        tp.life -= delta;
        tp.age += delta;
        if (tp.life <= 0) {
          if (!tp.isGiantPurple && kartRaceRef.current.active) {
            spawnShards(tp.x, 0.7, tp.z, 'appleRed', 14);
            retroAudio.playTomatoSplat(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            spawnRottenHazard(
              `tcloud-${Date.now()}-${i}-${Math.floor(Math.random() * 999)}`,
              '',
              tp.x,
              tp.z,
              0,
              'stink'
            );
          }
          tp.active = false;
          tp.group.visible = false;
          continue;
        }
        if (tp.isGiantPurple && kartRaceRef.current.active) {
          // Follow exact track centerline along trackT so it hits EVERY enemy in its path up to 1st place!
          const kr = kartRaceRef.current;
          tp.scale = Math.min(14.5, tp.scale + delta * 18.0);
          tp.group.scale.setScalar(tp.scale);
          const trackLen = Math.max(120, world.kartTrack.curve.getLength());
          const chaseSpd = 56.0;
          tp.trackT = (tp.trackT + (chaseSpd * delta) / trackLen) % 1;
          const cp = world.kartTrack.curve.getPointAt(tp.trackT);
          const ctan = world.kartTrack.curve.getTangentAt(tp.trackT).normalize();
          tp.x = cp.x;
          tp.y = 1.85;
          tp.z = cp.z;
          tp.vx = ctan.x * chaseSpd;
          tp.vz = ctan.z * chaseSpd;
          tp.group.position.set(tp.x, tp.y, tp.z);
          tp.group.rotation.x += delta * 9;
          tp.group.rotation.z += delta * 5;
        } else if (kartRaceRef.current.active) {
          // Normal Red Tomato-Tip Missile: HOMING toward opponent IMMEDIATELY AHEAD!
          const kr = kartRaceRef.current;
          const shooterK = tp.ownerIsP1 ? kr.p1 : kr.p2;
          const shooterProg = shooterK.lap + world.kartTrack.sampleProgressAt(shooterK.x, shooterK.z).t;
          const candidates: Array<typeof kr.p1> = kr.isLocal
            ? [tp.ownerIsP1 ? kr.p2 : kr.p1]
            : tp.isRemote
              ? [kr.p1]
              : [kr.p2, ...Object.values(kr.remoteKarts)];
          let bestAhead: typeof kr.p1 | null = null;
          let bestGap = Infinity;
          for (let ci = 0; ci < candidates.length; ci++) {
            const rv = candidates[ci];
            const rp = rv.lap + world.kartTrack.sampleProgressAt(rv.x, rv.z).t;
            const gap = rp - shooterProg;
            if (gap > -0.02 && gap < bestGap) {
              bestGap = gap;
              bestAhead = rv;
            }
          }
          const homingSpd = 54.0;
          if (bestAhead) {
            const dx = bestAhead.x - tp.x;
            const dz = bestAhead.z - tp.z;
            const dLen = Math.max(0.05, Math.hypot(dx, dz));
            const tx = (dx / dLen) * homingSpd;
            const tz = (dz / dLen) * homingSpd;
            tp.vx = THREE.MathUtils.lerp(tp.vx, tx, Math.min(1, delta * 9.5));
            tp.vz = THREE.MathUtils.lerp(tp.vz, tz, Math.min(1, delta * 9.5));
          }
          tp.vy = 0;
          tp.y = 1.25;
          tp.x += tp.vx * delta;
          tp.z += tp.vz * delta;
          tp.group.position.set(tp.x, tp.y, tp.z);
          tp.group.rotation.set(0, Math.atan2(tp.vx, tp.vz), 0);
        } else {
          tp.vy = 0;
          tp.y = 1.15;
          tp.x += tp.vx * delta;
          tp.z += tp.vz * delta;
          tp.group.position.set(tp.x, tp.y, tp.z);
          tp.group.rotation.set(0, Math.atan2(tp.vx, tp.vz), 0);
        }

        let despawnProj = false;
        const hitRad = tp.isGiantPurple ? 8.4 : 2.65;
        if (tp.age > (tp.isGiantPurple ? 0.35 : 0.14) && kartRaceRef.current.active) {
          const kr = kartRaceRef.current;
          // Determine who is currently in 1st place
          const scoreEntries: Array<{ id: string; k: typeof kr.p1; score: number }> = [
            { id: 'local-p1', k: kr.p1, score: kr.p1.lap + world.kartTrack.sampleProgressAt(kr.p1.x, kr.p1.z).t },
            { id: kr.opponentId || 'local-p2', k: kr.p2, score: kr.p2.lap + world.kartTrack.sampleProgressAt(kr.p2.x, kr.p2.z).t },
          ];
          if (!kr.isLocal) {
            Object.entries(kr.remoteKarts).forEach(([rid, rk]) => {
              scoreEntries.push({ id: rid, k: rk, score: rk.lap + world.kartTrack.sampleProgressAt(rk.x, rk.z).t });
            });
          }
          scoreEntries.sort((a, b) => b.score - a.score);
          const leaderId = scoreEntries[0]?.id || '';

          if (kr.isLocal) {
            const targetId = tp.ownerIsP1 ? (kr.opponentId || 'local-p2') : 'local-p1';
            const targetK = tp.ownerIsP1 ? kr.p2 : kr.p1;
            if (Math.hypot(targetK.x - tp.x, targetK.z - tp.z) < hitRad && !tp.hitIds.includes(targetId)) {
              tp.hitIds.push(targetId);
              if (targetK.shieldTimer > 0 || targetK.missileTimer > 0) {
                retroAudio.playCoin(settingsRef.current.sfxEnabled, settingsRef.current.volume);
                showToast(
                  targetK.missileTimer > 0
                    ? '🚀 ¡El Tomate Misil ignoró el tomatazo!'
                    : '🛡️ ¡El escudo inmune bloqueó el tomate!'
                );
                if (!tp.isGiantPurple || targetId === leaderId) despawnProj = true;
              } else if (tp.isGiantPurple) {
                // Knocks back every enemy along centerline; explodes covering 1st place in purple jelly!
                const isLeader = targetId === leaderId;
                targetK.turboTimer = 0;
                targetK.spinTimer = isLeader ? 2.2 : 1.4;
                targetK.spinAccum = 0;
                targetK.speed = Math.min(targetK.speed, isLeader ? 4.5 : 8.0);
                retroAudio.playSillySlip(settingsRef.current.sfxEnabled, settingsRef.current.volume);
                triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 36);
                if (isLeader) {
                  targetK.purpleJellyTimer = 3.0;
                  targetK.purpleJellyTrailAccum = 0.25;
                  spawnShards(tp.x, 1.4, tp.z, 'purpleHeart', 18);
                  spawnKartExhaustFx(targetK.x, 0.8, targetK.z, targetK.yaw, 10, true);
                  showToast('🟣💥 ¡El Tomate Morado explotó en 1er lugar! Deja charcos de jalea 3s');
                  despawnProj = true;
                } else {
                  spawnShards(targetK.x, 1.0, targetK.z, 'purpleHeart', 8);
                  showToast('🟣 ¡El Tomate Morado golpeó a un rival en su camino!');
                }
              } else {
                // Homing red tomato -> BIG explosion + FULL 2s stop + slowing stink cloud!
                targetK.turboTimer = 0;
                targetK.stopTimer = 2.0;
                targetK.spinAccum = 0;
                targetK.speed = 0;
                spawnShards(tp.x, 1.0, tp.z, 'appleRed', 22);
                spawnKartExhaustFx(targetK.x, 0.9, targetK.z, targetK.yaw, 12, true);
                retroAudio.playTomatoSplat(settingsRef.current.sfxEnabled, settingsRef.current.volume);
                triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 38);
                spawnRottenHazard(
                  `tcloud-${Date.now()}-${i}-${Math.floor(Math.random() * 999)}`,
                  '',
                  targetK.x,
                  targetK.z,
                  0,
                  'stink'
                );
                showToast(
                  `🍅💥 ¡${
                    tp.ownerIsP1 ? sessionConfig.p1Name : sessionConfig.p2Name
                  } explotó el kart rival! Parado 2s + nube lenta`
                );
                despawnProj = true;
              }
            }
          } else if (!tp.isRemote && kr.opponentId) {
            const rivals: Array<[string, typeof kr.p1]> = [
              [kr.opponentId, kr.p2],
              ...Object.entries(kr.remoteKarts),
            ];
            for (let rv = 0; rv < rivals.length; rv++) {
              const [rvId, rvK] = rivals[rv];
              if (tp.hitIds.includes(rvId)) continue;
              if (Math.hypot(rvK.x - tp.x, rvK.z - tp.z) < hitRad) {
                tp.hitIds.push(rvId);
                if (rvK.shieldTimer > 0 || rvK.missileTimer > 0) {
                  showToast('🛡️ ¡El rival bloqueó el tomate!');
                } else {
                  retroAudio.playSillySlip(settingsRef.current.sfxEnabled, settingsRef.current.volume);
                  onlineClient?.sendRaceAppleHit(rvId);
                  if (!tp.isGiantPurple) {
                    spawnRottenHazard(
                      `tcloud-${Date.now()}-${i}-${Math.floor(Math.random() * 999)}`,
                      '',
                      rvK.x,
                      rvK.z,
                      0,
                      'stink'
                    );
                    showToast('🍅💥 ¡Explosión teledirigida! Rival parado 2s + nube lenta');
                  } else if (rvId === leaderId) {
                    spawnShards(tp.x, 1.4, tp.z, 'purpleHeart', 18);
                    showToast('🟣💥 ¡Tomate Morado explotó en 1er lugar!');
                  } else {
                    spawnShards(rvK.x, 1.0, rvK.z, 'purpleHeart', 8);
                  }
                }
                if (!tp.isGiantPurple || rvId === leaderId) {
                  despawnProj = true;
                  break;
                }
              }
            }
          } else if (tp.isRemote) {
            if (Math.hypot(kr.p1.x - tp.x, kr.p1.z - tp.z) < hitRad && !tp.hitIds.includes('self')) {
              tp.hitIds.push('self');
              if (!tp.isGiantPurple) {
                kr.p1.stopTimer = 2.0;
                kr.p1.speed = 0;
                kr.p1.turboTimer = 0;
                spawnRottenHazard(
                  `tcloud-${Date.now()}-${i}-${Math.floor(Math.random() * 999)}`,
                  '',
                  kr.p1.x,
                  kr.p1.z,
                  0,
                  'stink'
                );
                despawnProj = true;
              } else if (leaderId === 'local-p1' || leaderId === (onlineClient?.selfId || 'self')) {
                kr.p1.purpleJellyTimer = 3.0;
                kr.p1.purpleJellyTrailAccum = 0.25;
                despawnProj = true;
              }
            }
          }
        }
        if (despawnProj) {
          spawnShards(tp.x, Math.max(0.5, tp.y), tp.z, tp.isGiantPurple ? 'purpleHeart' : 'appleRed', tp.isGiantPurple ? 16 : 12);
          tp.active = false;
          tp.group.visible = false;
          continue;
        }
        if (!tp.isGiantPurple) {
          const hitWorldWall = kartRaceRef.current.active ? false : collidesAt(tp.x, tp.z, 0.25);
          if (hitWorldWall) {
            spawnShards(tp.x, Math.max(0.32, tp.y), tp.z, 'appleRed', 8);
            retroAudio.playTomatoSplat(settingsRef.current.sfxEnabled, settingsRef.current.volume);
            tp.active = false;
            tp.group.visible = false;
          }
        }
      }

      // Step Giant Stretching Hand ("Manota" in Las Traes: pulls victim & freezes 1s)
      for (let i = 0; i < tagHandPool.length; i++) {
        const hp = tagHandPool[i];
        if (!hp.active) continue;
        hp.life -= delta;
        if (hp.life <= 0) {
          hp.active = false;
          hp.group.visible = false;
          continue;
        }
        const progress = 1 - hp.life / hp.maxLife;
        const reachDist = Math.max(0.25, Math.sin(progress * Math.PI) * hp.reach);
        hp.armBeam.scale.set(1, 1, reachDist);
        hp.handMesh.position.set(0, 0, reachDist);

        if (!hp.isRemote && !hp.hitApplied && tagRef.current.active && progress < 0.72) {
          const tr = tagRef.current;
          const tipX = hp.x + hp.dirX * reachDist;
          const tipZ = hp.z + hp.dirZ * reachDist;
          const segDx = tipX - hp.x;
          const segDz = tipZ - hp.z;
          const segLenSq = segDx * segDx + segDz * segDz;

          if (tr.isLocal && (isLocalSplit || soloAiActiveRef.current)) {
            const target = hp.ownerIsP1 ? player2 : player;
            const proj =
              segLenSq > 0.001
                ? THREE.MathUtils.clamp(
                    ((target.x - hp.x) * segDx + (target.z - hp.z) * segDz) / segLenSq,
                    0,
                    1
                  )
                : 0;
            const nearX = hp.x + segDx * proj;
            const nearZ = hp.z + segDz * proj;
            const dSeg = Math.hypot(target.x - nearX, target.z - nearZ);
            if (dSeg < 1.38 && Math.abs(target.y + 0.9 - hp.y) < 1.65) {
              hp.hitApplied = true;
              const distFromChaser = Math.hypot(target.x - hp.x, target.z - hp.z);
              const pullStep = Math.min(2.5, Math.max(0, distFromChaser - 1.25));
              const toChaserX = distFromChaser > 0.05 ? (hp.x - target.x) / distFromChaser : -hp.dirX;
              const toChaserZ = distFromChaser > 0.05 ? (hp.z - target.z) / distFromChaser : -hp.dirZ;
              const pullX = target.x + toChaserX * pullStep;
              const pullZ = target.z + toChaserZ * pullStep;
              if (!collidesAt(pullX, pullZ, 0.42)) {
                target.x = pullX;
                target.z = pullZ;
              }
              if (hp.ownerIsP1) tr.p2SlowTimer = 1.0;
              else tr.p1SlowTimer = 1.0;
              for (let s = 0; s < 8; s++) {
                spawnRainbowTrail(
                  target.x + (Math.random() - 0.5) * 0.7,
                  target.y + 0.7 + Math.random() * 0.6,
                  target.z + (Math.random() - 0.5) * 0.7,
                  s,
                  (Math.random() - 0.5) * 2.5,
                  2.0,
                  (Math.random() - 0.5) * 2.5,
                  0.5
                );
              }
              retroAudio.playTagTouch(
                settingsRef.current.sfxEnabled,
                settingsRef.current.volume
              );
              triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 34);
              showToast('🖐️ ¡Manota! ¡Jaloncito y freno de 1s!');
            }
          } else if (isOnline) {
            const opp = remotePlayers.get(tr.opponentId);
            if (opp) {
              const proj =
                segLenSq > 0.001
                  ? THREE.MathUtils.clamp(
                      ((opp.renderX - hp.x) * segDx + (opp.renderZ - hp.z) * segDz) /
                        segLenSq,
                      0,
                      1
                    )
                  : 0;
              const nearX = hp.x + segDx * proj;
              const nearZ = hp.z + segDz * proj;
              const dSeg = Math.hypot(opp.renderX - nearX, opp.renderZ - nearZ);
              if (dSeg < 1.45 && Math.abs(opp.renderY + 0.9 - hp.y) < 1.65) {
                hp.hitApplied = true;
                const distFromChaser = Math.hypot(opp.renderX - hp.x, opp.renderZ - hp.z);
                const pullStep = Math.min(2.5, Math.max(0, distFromChaser - 1.25));
                const toChaserX =
                  distFromChaser > 0.05 ? (hp.x - opp.renderX) / distFromChaser : -hp.dirX;
                const toChaserZ =
                  distFromChaser > 0.05 ? (hp.z - opp.renderZ) / distFromChaser : -hp.dirZ;
                const pullX = opp.renderX + toChaserX * pullStep;
                const pullZ = opp.renderZ + toChaserZ * pullStep;
                for (let s = 0; s < 8; s++) {
                  spawnRainbowTrail(
                    opp.renderX + (Math.random() - 0.5) * 0.7,
                    opp.renderY + 0.7 + Math.random() * 0.6,
                    opp.renderZ + (Math.random() - 0.5) * 0.7,
                    s,
                    (Math.random() - 0.5) * 2.5,
                    2.0,
                    (Math.random() - 0.5) * 2.5,
                    0.5
                  );
                }
                retroAudio.playTagTouch(
                  settingsRef.current.sfxEnabled,
                  settingsRef.current.volume
                );
                triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 32);
                onlineClient?.sendTagHandHit(opp.state.id, pullX, pullZ);
                showToast(`🖐️ ¡Manota a ${opp.state.name}! ¡Jaloncito 1s!`);
              }
            }
          }
        }
      }

      // Auto-collect Rainbow Heart Coins (P1 or P2 in local mode!)
      for (let i = 0; i < world.coins.length; i++) {
        const coin = world.coins[i];
        if (coin.collected) continue;
        const p1Hit =
          Math.hypot(coin.x - player.x, coin.z - player.z) < 1.38 &&
          Math.abs(coin.baseY - (player.y + 0.85)) < 1.85;
        const p2Hit =
          isLocalSplit &&
          Math.hypot(coin.x - player2.x, coin.z - player2.z) < 1.38 &&
          Math.abs(coin.baseY - (player2.y + 0.85)) < 1.85;
        if (p1Hit || p2Hit) {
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

      // Auto-collect Power-Up 20-Coin Cluster
      const qInfoNow = world.getPowerUpQuestInfo();
      if (qInfoNow.active) {
        let collectedNow = 0;
        for (let i = 0; i < world.questCoins.length; i++) {
          const qc = world.questCoins[i];
          if (qc.collected) continue;
          const p1Hit =
            Math.hypot(qc.x - player.x, qc.z - player.z) < 1.48 &&
            Math.abs(qc.baseY - (player.y + 0.68)) < 1.95;
          const p2Hit =
            isLocalSplit &&
            Math.hypot(qc.x - player2.x, qc.z - player2.z) < 1.48 &&
            Math.abs(qc.baseY - (player2.y + 0.68)) < 1.95;
          if (p1Hit || p2Hit) {
            qc.collected = true;
            qc.mesh.visible = false;
            collectedNow++;
          }
        }
        if (collectedNow > 0) {
          retroAudio.playCoin(
            settingsRef.current.sfxEnabled,
            settingsRef.current.volume
          );
          triggerAndroidHaptic(settingsRef.current.hapticsEnabled, 18);
          setEconomy((prev) => ({
            ...prev,
            coins: prev.coins + collectedNow,
          }));
          const updatedInfo = world.getPowerUpQuestInfo();
          if (updatedInfo.remainingCoins === 0) {
            const completedKind = qInfoNow.kind;
            world.clearPowerUpQuest();
            setQuestHud({ active: false, collected: 20, total: 20, distMeters: 0 });
            if (completedKind) {
              powerUpsRef.current[completedKind] += 30;
              setPowerUpHud({
                highJump: Math.ceil(powerUpsRef.current.highJump),
                superSpeed: Math.ceil(powerUpsRef.current.superSpeed),
                tinyMode: Math.ceil(powerUpsRef.current.tinyMode),
                cloudFloat: Math.ceil(powerUpsRef.current.cloudFloat),
              });
            }
            retroAudio.playSuccess(
              settingsRef.current.sfxEnabled,
              settingsRef.current.volume
            );
            showToast('¡20/20 monedas! +30s extra en tu power-up 🌟');
          } else {
            showToast(
              `+${collectedNow} moneda(s) bonus (${updatedInfo.totalCoins - updatedInfo.remainingCoins}/20)`
            );
          }
        }
      }

      // 5. Roof Cutaway & Current Zone Detection
      let activeZone = 'Patio Central';
      if (
        player.x >= PARK_ZONE.cx - PARK_ZONE.width / 2 &&
        player.x <= PARK_ZONE.cx + PARK_ZONE.width / 2 &&
        player.z >= PARK_ZONE.cz - PARK_ZONE.depth / 2 &&
        player.z <= PARK_ZONE.cz + PARK_ZONE.depth / 2
      ) {
        activeZone = PARK_ZONE.name;
      } else if (
        Math.hypot(player.x - JUMP_ROPE_ARENA.cx, player.z - JUMP_ROPE_ARENA.cz) <=
        JUMP_ROPE_ARENA.radius
      ) {
        activeZone = JUMP_ROPE_ARENA.name;
      } else if (
        Math.abs(player.x - KART_TRACK_ARENA.cx) <= 172 &&
        Math.abs(player.z - KART_TRACK_ARENA.cz) <= 108
      ) {
        activeZone = KART_TRACK_ARENA.name;
      } else if (
        Math.abs(player.x - RABBIT_ROOM_ARENA.cx) <= RABBIT_ROOM_ARENA.width / 2 &&
        Math.abs(player.z - RABBIT_ROOM_ARENA.cz) <= RABBIT_ROOM_ARENA.depth / 2
      ) {
        activeZone = RABBIT_ROOM_ARENA.name;
      } else if (world.parkour.isInCourseBounds(player.x, player.z)) {
        activeZone = RAINBOW_PARKOUR_ARENA.name;
      } else if (duelRef.current.active) {
        activeZone = 'Calle Mexicana · Rompeventanas';
      } else if (
        Math.abs(player.x - SOCCER_FIELD.cx) <= SOCCER_FIELD.width / 2 + 2 &&
        Math.abs(player.z - SOCCER_FIELD.cz) <= SOCCER_FIELD.depth / 2 + 2
      ) {
        activeZone = SOCCER_FIELD.name;
      }

      updateCameraFollow(camera, player, camState, true, delta);
      if (isLocalSplit && camera2) {
        updateCameraFollow(camera2, player2, cam2State, false, delta);
      }

      const camX = camera.position.x;
      const camZ = camera.position.z;
      const cam2X = camera2 ? camera2.position.x : camX;
      const cam2Z = camera2 ? camera2.position.z : camZ;

      // Directional view-cone & short-radius culling outside minigames
      if (
        !inKartRace &&
        !inParkourOnly &&
        !inEquilibrionOnly &&
        !inScreamOnly &&
        !inLavaOnly &&
        !inManzanotasOnly &&
        !inWindowDuelOnly
      ) {
        camera.getWorldDirection(_cullFwd1);
        const f1Len = Math.hypot(_cullFwd1.x, _cullFwd1.z) || 1;
        if (isLocalSplit && camera2) {
          camera2.getWorldDirection(_cullFwd2);
          const f2Len = Math.hypot(_cullFwd2.x, _cullFwd2.z) || 1;
          world.updateWorldCulling(
            camX,
            camZ,
            _cullFwd1.x / f1Len,
            _cullFwd1.z / f1Len,
            player.x,
            player.z,
            cam2X,
            cam2Z,
            _cullFwd2.x / f2Len,
            _cullFwd2.z / f2Len,
            player2.x,
            player2.z
          );
        } else {
          world.updateWorldCulling(
            camX,
            camZ,
            _cullFwd1.x / f1Len,
            _cullFwd1.z / f1Len,
            player.x,
            player.z
          );
        }
      }

      for (let i = 0; i < world.buildings.length; i++) {
        const b = world.buildings[i];
        const inside1 =
          player.x >= b.interiorBounds.minX &&
          player.x <= b.interiorBounds.maxX &&
          player.z >= b.interiorBounds.minZ &&
          player.z <= b.interiorBounds.maxZ;
        const inside2 =
          isLocalSplit &&
          player2.x >= b.interiorBounds.minX &&
          player2.x <= b.interiorBounds.maxX &&
          player2.z >= b.interiorBounds.minZ &&
          player2.z <= b.interiorBounds.maxZ;
        const near1 =
          (player.x >= b.interiorBounds.minX - 0.9 &&
            player.x <= b.interiorBounds.maxX + 0.9 &&
            player.z >= b.interiorBounds.minZ - 0.9 &&
            player.z <= b.interiorBounds.maxZ + 0.9) ||
          (camX >= b.interiorBounds.minX &&
            camX <= b.interiorBounds.maxX &&
            camZ >= b.interiorBounds.minZ &&
            camZ <= b.interiorBounds.maxZ);
        const near2 =
          isLocalSplit &&
          ((player2.x >= b.interiorBounds.minX - 0.9 &&
            player2.x <= b.interiorBounds.maxX + 0.9 &&
            player2.z >= b.interiorBounds.minZ - 0.9 &&
            player2.z <= b.interiorBounds.maxZ + 0.9) ||
            (cam2X >= b.interiorBounds.minX &&
              cam2X <= b.interiorBounds.maxX &&
              cam2Z >= b.interiorBounds.minZ &&
              cam2Z <= b.interiorBounds.maxZ));

        b.roofGroup.visible = !(inside1 || near1 || inside2 || near2);
        if (inside1) {
          activeZone = b.spec.name;
        }
      }

      // Send online state update at ~18Hz
      if (onlineClient) {
        netSyncAccum += delta;
        if (netSyncAccum >= 0.055) {
          netSyncAccum = 0;
          if (kartRaceRef.current.active) {
            const k1 = kartRaceRef.current.p1;
            onlineClient.sendRaceKart({
              x: Number(k1.x.toFixed(2)),
              z: Number(k1.z.toFixed(2)),
              yaw: Number(k1.yaw.toFixed(3)),
              speed: Number(k1.speed.toFixed(2)),
              turboTimer: Number(k1.turboTimer.toFixed(2)),
              spinTimer: Number(k1.spinTimer.toFixed(2)),
              lap: k1.lap,
              applesLeft: k1.applesLeft,
              shieldTimer: Number(k1.shieldTimer.toFixed(2)),
              shieldsLeft: k1.shieldsLeft,
              hasGiantPurple: k1.hasGiantPurple,
              missileTimer: Number(k1.missileTimer.toFixed(2)),
              hasRottenTomato: k1.hasRottenTomato,
              hasMissileTomato: k1.hasMissileTomato,
            });
          } else {
            onlineClient.sendPlayerUpdate({
              name: sessionConfig.p1Name,
              character: sessionConfig.p1Character,
              turnoColor: p1TurnoColorRef.current,
              x: Number(player.x.toFixed(3)),
              y: Number(player.y.toFixed(3)),
              z: Number(player.z.toFixed(3)),
              yaw: Number(player.yaw.toFixed(3)),
              isMoving: player.isMoving,
              isSitting: Boolean(player.sittingOn),
              isSliding: Boolean(player.slideAnim),
              isLying: Boolean(player.lyingOn),
              isSleeping: player.isSleeping,
              punchTimer: Number(player.punchTimer.toFixed(2)),
              emote: player.emoteTimer > 0 && player.emote ? player.emote : '',
              emoteSeq: player.emoteSeq,
              equipped: economyRef.current.equipped as Record<string, boolean>,
            });
            if (
              miniScreamRef.current.active &&
              miniScreamRef.current.phase === 'playing' &&
              onlineClient.getIsHost()
            ) {
              onlineClient.sendMiniState({
                gx: miniScreamRef.current.giantX,
                gz: miniScreamRef.current.giantZ,
                gyaw: miniScreamRef.current.giantYaw,
                footTier: miniScreamRef.current.footTier,
                moving: miniScreamRef.current.giantMoving,
              });
            }
            if (tomatoSoccerRef.current.active && onlineClient.getIsHost()) {
              const srSync = tomatoSoccerRef.current;
              onlineClient.sendSoccerBall({
                x: srSync.ballX,
                y: srSync.ballY,
                z: srSync.ballZ,
                vx: srSync.ballVx,
                vy: srSync.ballVy,
                vz: srSync.ballVz,
                ownerId: srSync.ballOwnerId,
                ultimateShot: srSync.ballUltimateShot,
              });
              onlineClient.sendSoccerBotState(
                soccerBots
                  .filter((sb) => sb.active)
                  .map((sb) => ({
                    id: sb.id,
                    team: sb.team,
                    x: sb.x,
                    z: sb.z,
                    yaw: sb.yaw,
                    moving: sb.moving,
                    sprint: sb.sprint,
                  }))
              );
            }
          }
        }
      }

      // Periodic UI sync (~10Hz)
      uiSyncAccum += delta;
      if (uiSyncAccum >= 0.1) {
        uiSyncAccum = 0;
        if (activeZone !== lastZone) {
          lastZone = activeZone;
          setZoneName(activeZone);
        }
        const nearId = closest?.id ?? '';
        if (
          nearId !== lastNearId ||
          (closest && nearbyInteractive?.actionLabel !== closest.actionLabel)
        ) {
          lastNearId = nearId;
          setNearbyInteractive(
            closest ? { id: closest.id, actionLabel: closest.actionLabel } : null
          );
        }
        if (isLocalSplit) {
          const nearId2 = closestP2?.id ?? '';
          if (nearId2 !== lastNearIdP2) {
            lastNearIdP2 = nearId2;
            setNearbyInteractiveP2(
              closestP2
                ? { id: closestP2.id, actionLabel: closestP2.actionLabel }
                : null
            );
          }
        }
        if (
          mapOpenRef.current &&
          (Math.abs(player.x - lastMapX) > 0.25 || Math.abs(player.z - lastMapZ) > 0.25)
        ) {
          lastMapX = player.x;
          lastMapZ = player.z;
          setPlayerMapPos({ x: player.x, z: player.z });
        }
        const puHj = Math.ceil(powerUpsRef.current.highJump);
        const puSs = Math.ceil(powerUpsRef.current.superSpeed);
        const puTm = Math.ceil(powerUpsRef.current.tinyMode);
        const puCf = Math.ceil(powerUpsRef.current.cloudFloat);
        if (
          puHj !== lastPuHj ||
          puSs !== lastPuSs ||
          puTm !== lastPuTm ||
          puCf !== lastPuCf
        ) {
          lastPuHj = puHj;
          lastPuSs = puSs;
          lastPuTm = puTm;
          lastPuCf = puCf;
          setPowerUpHud({
            highJump: puHj,
            superSpeed: puSs,
            tinyMode: puTm,
            cloudFloat: puCf,
          });
        }
        // Throttled Equilibrion HUD sync (~10Hz with change check instead of 60fps re-renders!)
        if (equilibrionRef.current.active) {
          const eqSync = equilibrionRef.current;
          const startPosSync = world.equilibrion.getStartPos();
          const finPosSync = world.equilibrion.getFinishPos();
          const spanSync = Math.max(1, finPosSync.z - 4.2 - startPosSync.z);
          const pctSync = Math.round(
            THREE.MathUtils.clamp(((player.z - startPosSync.z) / spanSync) * 100, 0, 100)
          );
          const cdSync = Math.max(0, Math.ceil(eqSync.countdown));
          const r2dSync = Math.ceil(eqSync.retro2dTimer);
          const standingsNow: Array<{ id: string; name: string; progressPct: number; falls: number }> = [
            { id: 'self', name: sessionConfig.p1Name, progressPct: pctSync, falls: eqSync.falls },
          ];
          if (eqSync.isLocal && isLocalSplit) {
            standingsNow.push({
              id: 'p2',
              name: sessionConfig.p2Name,
              progressPct: Math.round(THREE.MathUtils.clamp(((player2.z - startPosSync.z) / spanSync) * 100, 0, 100)),
              falls: 0,
            });
          }
          if (!eqSync.isLocal) {
            const selfNetId = onlineClientRef.current?.selfId || '';
            Object.entries(eqSync.remoteProgress).forEach(([pid, rPct]) => {
              if (pid === selfNetId) return;
              standingsNow.push({
                id: pid,
                name: eqSync.participantNames[pid] || 'Rival',
                progressPct: Math.round(rPct),
                falls: eqSync.remoteFalls[pid] || 0,
              });
            });
          }
          eqSync.bots.forEach((b, bi) => {
            if (b.active) {
              standingsNow.push({
                id: `bot-${bi}`,
                name: `🤖 ${b.name}`,
                progressPct: b.progressPct,
                falls: b.falls,
              });
            }
          });
          standingsNow.sort((a, b) => b.progressPct - a.progressPct || a.falls - b.falls);
          const standingsSig = standingsNow.map((s) => `${s.id}:${s.progressPct}:${s.falls}`).join(',');
          const nextEqKey = `${eqSync.phase}|${cdSync}|${eqSync.p1Zone}|${pctSync}|${eqSync.falls}|${r2dSync}|${standingsSig}`;
          if (nextEqKey !== lastEqHudKey) {
            lastEqHudKey = nextEqKey;
            setEquilibrionHud({
              active: eqSync.active,
              phase: eqSync.phase === 'countdown' ? 'countdown' : 'playing',
              countdown: cdSync,
              zone: eqSync.p1Zone,
              progressPct: pctSync,
              falls: eqSync.falls,
              opponentName: eqSync.opponentName,
              retro2dSec: r2dSync,
              isLocal: eqSync.isLocal,
              standings: standingsNow,
            });
          }
        }
        const qStatus = world.getPowerUpQuestInfo();
        const qCol = qStatus.active ? qStatus.totalCoins - qStatus.remainingCoins : 0;
        const qDist = qStatus.active
          ? Math.round(Math.hypot(qStatus.targetX - player.x, qStatus.targetZ - player.z))
          : 0;
        if (
          qStatus.active !== lastQActive ||
          (qStatus.active && (qCol !== lastQCol || qDist !== lastQDist))
        ) {
          lastQActive = qStatus.active;
          lastQCol = qCol;
          lastQDist = qDist;
          if (qStatus.active) {
            setQuestHud({
              active: true,
              collected: qCol,
              total: qStatus.totalCoins,
              distMeters: qDist,
            });
          } else {
            setQuestHud((prev) => (prev.active ? { ...prev, active: false } : prev));
          }
        }

        if (manzanotasRef.current.active) {
          const mr = manzanotasRef.current;
          setManzanotasHud((prev) => ({
            ...prev,
            throwCd: Number(mr.p1ThrowCd.toFixed(1)),
            slashCd: Number(mr.p1SlashCd.toFixed(1)),
            dodgeCd: Number(mr.p1DodgeCd.toFixed(1)),
            p2ThrowCd: Number(mr.p2ThrowCd.toFixed(1)),
            p2SlashCd: Number(mr.p2SlashCd.toFixed(1)),
            p2DodgeCd: Number(mr.p2DodgeCd.toFixed(1)),
            shieldActive: Boolean(mr.p1ShieldActive),
            sprintLeft: Math.ceil(mr.p1SprintTimer || 0),
            aimFps: Boolean(mr.p1AimFps),
            p1Hp: Math.round(mr.p1Hp ?? 100),
            p2Hp: Math.round(mr.p2Hp ?? 100),
          }));
        }

        if (jumpRopeRef.current.active) {
          const jrNow = jumpRopeRef.current;
          setJumpRopeHud((prev) => ({
            ...prev,
            active: true,
            phase: jrNow.phase === 'countdown' ? 'countdown' : 'playing',
            countdown: Math.ceil(jrNow.countdown),
            round: jrNow.round,
            p1Wins: jrNow.p1Wins,
            p2Wins: jrNow.p2Wins,
            level: jrNow.level,
            survivedSec: Number(jrNow.survivedSec.toFixed(1)),
          }));
        }

        setDayCycleHud((prev) => {
          if (
            prev.cycle === dc.cycle &&
            prev.weather === dc.weather &&
            prev.inSchool === playerInSchool &&
            prev.inHouse === playerInHouse &&
            prev.isSleeping === player.isSleeping
          ) {
            return prev;
          }
          return {
            cycle: dc.cycle,
            weather: dc.weather,
            inSchool: playerInSchool,
            inHouse: playerInHouse,
            isSleeping: player.isSleeping,
          };
        });
        setHealthHud((prev) => {
          const pl = Math.round(playerHealthRef.current);
          const pt = Math.round(petHealthRef.current);
          const cf = Math.ceil(cloudFuelSecRef.current);
          const ca = cloudActiveRef.current;
          const ra = cookieRegenPoolRef.current > 0.05;
          if (
            prev.player === pl &&
            prev.pet === pt &&
            prev.cloudFuel === cf &&
            prev.cloudActive === ca &&
            prev.regenActive === ra
          ) {
            return prev;
          }
          return { player: pl, pet: pt, cloudFuel: cf, cloudActive: ca, regenActive: ra };
        });
        const wsLeft = Math.ceil(wandSheepCdRef.current);
        setWandSheepCdHud((prev) => (prev === wsLeft ? prev : wsLeft));

        if (kartRaceRef.current.active) {
          const krNow = kartRaceRef.current;
          const selfIdForHud = krNow.isLocal
            ? 'local-p1'
            : onlineClient?.selfId || 'self';
          const p1WinsNow = krNow.seriesWins[selfIdForHud] || 0;
          const p2WinsNow = krNow.seriesWins[krNow.opponentId] || 0;
          const rankScoreHud = (kObj: typeof krNow.p1) =>
            kObj.lap + world.kartTrack.sampleProgressAt(kObj.x, kObj.z).t;
          const hudRanks: Array<{ id: string; score: number }> = [
            { id: 'p1', score: rankScoreHud(krNow.p1) },
            { id: 'p2', score: rankScoreHud(krNow.p2) },
          ];
          if (!krNow.isLocal) {
            Object.entries(krNow.remoteKarts).forEach(([rid, rk]) => {
              hudRanks.push({ id: rid, score: rankScoreHud(rk) });
            });
          }
          hudRanks.sort((a, b) => b.score - a.score);
          const p1RankHud = Math.max(1, hudRanks.findIndex((e) => e.id === 'p1') + 1);
          const p2RankHud = Math.max(1, hudRanks.findIndex((e) => e.id === 'p2') + 1);
          setKartRaceHud((prev) => ({
            ...prev,
            active: true,
            phase: krNow.phase === 'countdown' ? 'countdown' : 'racing',
            countdown: Math.ceil(krNow.countdown),
            p1Lap: Math.min(3, krNow.p1.lap),
            p2Lap: Math.min(3, krNow.p2.lap),
            p1Apples: krNow.p1.applesLeft,
            p2Apples: krNow.p2.applesLeft,
            p1GiantPurple: krNow.p1.hasGiantPurple,
            p2GiantPurple: krNow.p2.hasGiantPurple,
            p1Shields: krNow.p1.shieldsLeft,
            p2Shields: krNow.p2.shieldsLeft,
            p1ShieldActive: krNow.p1.shieldTimer > 0,
            p2ShieldActive: krNow.p2.shieldTimer > 0,
            p1HasRotten: krNow.p1.hasRottenTomato,
            p2HasRotten: krNow.p2.hasRottenTomato,
            p1HasMissile: krNow.p1.hasMissileTomato,
            p2HasMissile: krNow.p2.hasMissileTomato,
            p1MissileActive: krNow.p1.missileTimer > 0,
            p2MissileActive: krNow.p2.missileTimer > 0,
            p1Rank: p1RankHud,
            p2Rank: p2RankHud,
            p1TurboCd: Number(krNow.p1.turboCd.toFixed(1)),
            p2TurboCd: Number(krNow.p2.turboCd.toFixed(1)),
            p1TurboActive: krNow.p1.turboTimer > 0,
            p2TurboActive: krNow.p2.turboTimer > 0,
            p1Spinning: krNow.p1.spinTimer > 0,
            p2Spinning: krNow.p2.spinTimer > 0,
            trackTheme: krNow.trackTheme,
            trackChoice: krNow.trackChoice,
            seriesIndex: krNow.seriesIndex,
            totalTracks: krNow.totalTracks,
            p1Wins: p1WinsNow,
            p2Wins: p2WinsNow,
          }));
          if (krNow.phase === 'countdown') {
            setKartTrackBreakModal((prev) =>
              prev ? { ...prev, countdown: Math.ceil(krNow.countdown) } : null
            );
          }
        }

        if (findRabbitRef.current.active) {
          const bPos = world.findRabbit.getActiveSpotPos();
          const nearP1 = Math.hypot(bPos.x - player.x, bPos.z - player.z) <= 3.0;
          const nearP2 =
            isLocalSplit &&
            Math.hypot(bPos.x - player2.x, bPos.z - player2.z) <= 3.0;
          setFindRabbitHud((prev) => ({
            ...prev,
            active: true,
            p1Score: findRabbitRef.current.p1Score,
            p2Score: findRabbitRef.current.p2Score,
            nearP1,
            nearP2,
          }));
        }

        if (floorLavaRef.current.active) {
          const flNow = floorLavaRef.current;
          setFloorLavaHud((prev) => ({
            ...prev,
            active: true,
            phase: flNow.phase === 'idle' ? 'countdown' : flNow.phase,
            countdown: Math.ceil(flNow.countdown),
            round: flNow.round,
            targetColor: flNow.targetColor,
            timeLeft: Number(flNow.phaseTimer.toFixed(1)),
            rouletteIdx: flNow.rouletteIdx,
          }));
        }

        if (miniScreamRef.current.active) {
          const msNow = miniScreamRef.current;
          let isNearSparkle = false;
          if (!msNow.playerIsScream) {
            for (let si = 0; si < screamSparkles.length; si++) {
              const sp = screamSparkles[si];
              if (sp.respawnTimer <= 0 && Math.hypot(player.x - sp.x, player.z - sp.z) <= 3.6) {
                isNearSparkle = true;
                break;
              }
            }
          }
          setMiniScreamHud((prev) => ({
            ...prev,
            active: true,
            phase: msNow.phase === 'countdown' ? 'countdown' : 'playing',
            countdown: Math.ceil(msNow.countdown),
            footTier: msNow.footTier,
            nextGrowSec: Math.max(1, Math.ceil(10 - msNow.growTimer)),
            p1Stomps: msNow.p1Stomps,
            p2Stomps: msNow.p2Stomps,
            playerIsScream: msNow.playerIsScream,
            survivorHp: Math.round(msNow.survivorHp),
            timeLeft: Math.ceil(msNow.timeLeft),
            pisotonCd: Number(msNow.pisotonCd.toFixed(1)),
            pisotonPhase: msNow.pisotonPhase,
            pisotonBanner: msNow.pisotonPhase === 'windup',
            mimicActive: msNow.mimicActive,
            leapCd: Number(msNow.leapCd.toFixed(1)),
            stunCharges: msNow.stunCharges,
            giantTomatoes: msNow.giantTomatoes,
            screamStunned: msNow.stunTimer > 0,
            nearSparkle: isNearSparkle,
          }));
        }

        if (tagRef.current.active) {
          const trNow = tagRef.current;
          setTagHud({
            active: true,
            timeLeft: Math.ceil(trNow.timeLeft),
            p1IsIt: trNow.p1IsIt,
            itName: trNow.itName,
            p1DashCd: Number(trNow.p1DashCd.toFixed(1)),
            p1DashActive: trNow.p1DashTimer > 0,
            p1HandCd: Number(trNow.p1HandCd.toFixed(1)),
            p2DashCd: Number(trNow.p2DashCd.toFixed(1)),
            p2DashActive: trNow.p2DashTimer > 0,
            p2HandCd: Number(trNow.p2HandCd.toFixed(1)),
            p1Slowed: trNow.p1SlowTimer > 0,
            p2Slowed: trNow.p2SlowTimer > 0,
            opponentName: trNow.opponentName,
          });
        }

        if (tomatoSoccerRef.current.active) {
          const srNow = tomatoSoccerRef.current;
          setTomatoSoccerHud((prev) => ({
            ...prev,
            active: true,
            scoreA: srNow.scoreA,
            scoreB: srNow.scoreB,
            ultimateA: srNow.scoreA >= 6,
            ultimateB: srNow.scoreB >= 6,
            p1SprintCd: Number(srNow.p1SprintCd.toFixed(1)),
            p1SprintActive: srNow.p1SprintTimer > 0,
            p2SprintCd: Number(srNow.p2SprintCd.toFixed(1)),
            p2SprintActive: srNow.p2SprintTimer > 0,
            p1SlideCd: Number(srNow.p1SlideCd.toFixed(1)),
            p1SlideActive: srNow.p1SlideTimer > 0,
            p2SlideCd: Number(srNow.p2SlideCd.toFixed(1)),
            p2SlideActive: srNow.p2SlideTimer > 0,
            p1StealCd: Number(srNow.p1StealCd.toFixed(1)),
            p2StealCd: Number(srNow.p2StealCd.toFixed(1)),
          }));
        }

        // Detect nearby multiplayer player to talk & challenge to any minigame
        const anyMatchActive =
          duelRef.current.active ||
          manzanotasRef.current.active ||
          jumpRopeRef.current.active ||
          kartRaceRef.current.active ||
          findRabbitRef.current.active ||
          floorLavaRef.current.active ||
          miniScreamRef.current.active ||
          tagRef.current.active ||
          tomatoSoccerRef.current.active;
        if (!anyMatchActive) {
          if (isLocalSplit) {
            const d2 = Math.hypot(player2.x - player.x, player2.z - player.z);
            setNearbyDuelTarget((prev) => {
              if (d2 <= 3.6) {
                if (prev?.id === 'local-p2') return prev;
                return { id: 'local-p2', name: sessionConfig.p2Name, isLocal: true };
              }
              return prev ? null : prev;
            });
          } else if (isOnline) {
            let nearRp: RemotePlayerRuntime | null = null;
            let bestDist = 3.6;
            remotePlayers.forEach((rp) => {
              const d = Math.hypot(rp.renderX - player.x, rp.renderZ - player.z);
              if (d <= bestDist) {
                bestDist = d;
                nearRp = rp;
              }
            });
            setNearbyDuelTarget((prev) => {
              if (nearRp) {
                const chosen = nearRp as RemotePlayerRuntime;
                if (prev?.id === chosen.state.id) return prev;
                return {
                  id: chosen.state.id,
                  name: chosen.state.name,
                  isLocal: false,
                };
              }
              return prev ? null : prev;
            });
          }
        } else {
          setNearbyDuelTarget((prev) => (prev ? null : prev));
        }
      }

      // Position single shared Reflector only while inspecting a house mirror
      const activeMirror = player.mirrorTarget || (isLocalSplit ? player2.mirrorTarget : null);
      if (mirrorReflector) {
        if (activeMirror?.mirrorSurfacePos && activeMirror?.mirrorNormal) {
          mirrorReflector.visible = true;
          mirrorReflector.position.copy(activeMirror.mirrorSurfacePos);
          mirrorReflector.lookAt(
            activeMirror.mirrorSurfacePos.x + activeMirror.mirrorNormal.x,
            activeMirror.mirrorSurfacePos.y + activeMirror.mirrorNormal.y,
            activeMirror.mirrorSurfacePos.z + activeMirror.mirrorNormal.z
          );
          const sc = activeMirror.id.includes('bath-mirror') ? 0.62 : 1.0;
          mirrorReflector.scale.setScalar(sc);
        } else {
          mirrorReflector.visible = false;
        }
      }

      // Render Single or Split-Screen Dual Viewports (throttle shadows to every 6th frame to save battery)
      shadowFrameIdx = (shadowFrameIdx + 1) % 6;
      if (shadowFrameIdx === 0) {
        renderer.shadowMap.needsUpdate = true;
      }
      const renderW = mountEl.clientWidth || w;
      const renderH = mountEl.clientHeight || h;
      if (isLocalSplit && camera2) {
        const halfW = Math.floor(renderW / 2);
        renderer.setScissorTest(true);

        renderer.setViewport(0, 0, halfW, renderH);
        renderer.setScissor(0, 0, halfW, renderH);
        applyFadeOccludersFor(camera, player.x, player.y + 1.32, player.z);
        renderer.render(scene, camera);

        renderer.setViewport(halfW, 0, renderW - halfW, renderH);
        renderer.setScissor(halfW, 0, renderW - halfW, renderH);
        applyFadeOccludersFor(camera2, player2.x, player2.y + 1.32, player2.z);
        renderer.render(scene, camera2);

        renderer.setScissorTest(false);
      } else {
        renderer.setViewport(0, 0, renderW, renderH);
        applyFadeOccludersFor(camera, player.x, player.y + 1.32, player.z);
        renderer.render(scene, camera);
      }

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
      window.removeEventListener('orientationchange', onOrientationResize);
      window.clearTimeout(orientationTimerId);
      resizeObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      onlineClient?.close();
      onlineClientRef.current = null;
      nubelleRigRef.current = null;
      p1Tag?.dispose();
      p1SleepZzz.dispose();
      p1EmoteBubble.dispose();
      p2Tag?.dispose();
      p2SleepZzz?.dispose();
      p2EmoteBubble?.dispose();
      if (mirrorReflector) {
        mirrorReflector.dispose();
      }
      mirrorReflectorGeo.dispose();
      p2Rig?.dispose();
      parkBots.forEach((b) => {
        b.tag.dispose();
        b.rig.dispose();
      });
      remotePlayers.forEach((rp) => {
        rp.tag.dispose();
        rp.sleepZzz.dispose();
        rp.emoteBubble.dispose();
        rp.rig.dispose();
      });
      remotePlayers.clear();
      shardGeo.dispose();
      Object.values(shardMats).forEach((m) => m.dispose());
      appleBodyGeo.dispose();
      appleStemGeo.dispose();
      appleLeafGeo.dispose();
      appleBodyMat.dispose();
      appleStemMat.dispose();
      appleLeafMat.dispose();
      tomatoBodyGeo.dispose();
      tomatoTipGeo.dispose();
      tomatoBodyMat.dispose();
      tomatoPurpleMat.dispose();
      tomatoTipRedMat.dispose();
      weatherGeo.dispose();
      weatherMat.dispose();
      petRigs.fluffyDog.dispose();
      petRigs.sphynxCat.dispose();
      tagArmGeo.dispose();
      tagPalmGeo.dispose();
      tagFingerGeo.dispose();
      tagCuffGeo.dispose();
      tagSkinMat.dispose();
      tagArmMat.dispose();
      tagCuffMat.dispose();
      rainbowTrailGeo.dispose();
      rainbowTrailMats.forEach((m) => m.dispose());
      slashArcGeo.dispose();
      slashArcOuterGeo.dispose();
      slashArcMat.dispose();
      slashArcRimMat.dispose();
      clearAllRottenHazards();
      p1KartRig.dispose?.();
      p2KartRig.dispose?.();
      p3KartRig.dispose?.();
      p4KartRig.dispose?.();
      screamGiant.dispose();
      tomatoPuddleGeo.dispose();
      tomatoPuddleMat.dispose();
      soccerTomatoGeo.dispose();
      soccerTomatoMat.dispose();
      soccerCalyxGeo.dispose();
      soccerCalyxMat.dispose();
      soccerStemGeo.dispose();
      soccerAuraGeo.dispose();
      soccerAuraMat.dispose();
      cloudMountPuffGeo.dispose();
      cloudMountMat.dispose();
      soccerBots.forEach((sb) => {
        sb.tag.dispose();
        sb.rig.dispose();
      });
      world.dispose();
      nubelle.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    };
  }, [sessionConfig]);

  // Touch Virtual Joystick Handlers (P1)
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

  // Touch Virtual Joystick Handlers (P2 in Local Split-Screen)
  const handleJoy2Down = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joy2OriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      pointerId: e.pointerId,
    };
    updateJoy2FromClient(e.clientX, e.clientY);
  };

  const updateJoy2FromClient = (clientX: number, clientY: number) => {
    if (!joy2OriginRef.current) return;
    const maxR = 32;
    const dx = clientX - joy2OriginRef.current.x;
    const dy = clientY - joy2OriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setJoy2Knob({ x: kx, y: ky, active: true });
    joy2VecRef.current = { x: kx / maxR, y: ky / maxR };
  };

  const handleJoy2Move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joy2OriginRef.current || e.pointerId !== joy2OriginRef.current.pointerId)
      return;
    updateJoy2FromClient(e.clientX, e.clientY);
  };

  const handleJoy2Up = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joy2OriginRef.current || e.pointerId !== joy2OriginRef.current.pointerId)
      return;
    joy2OriginRef.current = null;
    setJoy2Knob({ x: 0, y: 0, active: false });
    joy2VecRef.current = { x: 0, y: 0 };
  };

  // Shop Trade Actions
  const handleBuyItem = (item: ShopCatalogItem) => {
    if (item.durationSec && (item.id === 'highJump' || item.id === 'superSpeed' || item.id === 'tinyMode')) {
      if (economy.coins < item.price) {
        retroAudio.playBack(sfxEnabled, volume);
        showToast(`Te faltan ${item.price - economy.coins} monedas corazón`);
        return;
      }
      retroAudio.playPowerup(sfxEnabled, volume);
      triggerAndroidHaptic(hapticsEnabled, 22);
      setEconomy((prev) => ({
        ...prev,
        coins: prev.coins - item.price,
      }));
      powerUpsRef.current[item.id] = item.durationSec;
      questStartQueueRef.current = item.id;
      setPowerUpHud({
        highJump: Math.ceil(powerUpsRef.current.highJump),
        superSpeed: Math.ceil(powerUpsRef.current.superSpeed),
        tinyMode: Math.ceil(powerUpsRef.current.tinyMode),
        cloudFloat: Math.ceil(powerUpsRef.current.cloudFloat),
      });
      setShopOpen(false);
      showToast(
        `¡${item.name} activado (${item.durationSec}s)! Sigue las flechas por 20 monedas`
      );
      return;
    }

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

  // OXXO Food, Pets, Backpack & 3-min Parkour Cloud Handlers
  const handleBuyFood = (food: FoodCatalogItem) => {
    if (economy.coins < food.price) {
      retroAudio.playBack(sfxEnabled, volume);
      showToast(`Te faltan ${food.price - economy.coins} monedas corazón`);
      return;
    }
    retroAudio.playTrade(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 16);
    setEconomy((prev) => ({
      ...prev,
      coins: prev.coins - food.price,
      foodInventory: {
        ...prev.foodInventory,
        [food.id]: (prev.foodInventory[food.id] || 0) + 1,
      },
    }));
    showToast(`¡Compraste ${food.emoji} ${food.name}! Guardado en tu mochila`);
  };

  const handleUseFood = (food: FoodCatalogItem, target: 'player' | 'pet') => {
    const qty = economy.foodInventory[food.id] || 0;
    if (qty <= 0) return;
    if (target === 'pet' && !economy.activePet) {
      showToast('Aún no tienes una mascota activa');
      return;
    }
    retroAudio.playAppleEat(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 20);
    if (target === 'player') {
      const nextHp = Math.min(100, Math.round(playerHealthRef.current + food.healHp));
      playerHealthRef.current = nextHp;
      setEconomy((prev) => ({
        ...prev,
        playerHealth: nextHp,
        foodInventory: { ...prev.foodInventory, [food.id]: Math.max(0, qty - 1) },
      }));
      showToast(`😋 Comiste ${food.emoji} ${food.name} (+${food.healHp} salud)`);
    } else {
      const nextHp = Math.min(100, Math.round(petHealthRef.current + food.healHp));
      petHealthRef.current = nextHp;
      setEconomy((prev) => ({
        ...prev,
        petHealth: nextHp,
        foodInventory: { ...prev.foodInventory, [food.id]: Math.max(0, qty - 1) },
      }));
      petActionQueueRef.current.push('pet');
      showToast(`🐾 Alimentaste a tu mascota con ${food.emoji} ${food.name} (+${food.healHp} salud)`);
    }
  };

  const handleEatRewardCookie = () => {
    const qty = economy.rewardCookies || 0;
    if (qty <= 0) return;
    cookieRegenPoolRef.current = Math.min(60, cookieRegenPoolRef.current + 30);
    setEconomy((prev) => ({
      ...prev,
      rewardCookies: Math.max(0, (prev.rewardCookies || 0) - 1),
    }));
    retroAudio.playSillyCookieMunch(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 24);
    showToast('🍪 ¡Ñam ñam! Galleta de Premio: +30% de salud poco a poco');
  };

  const handleBuyOrSelectPet = (pet: PetCatalogItem) => {
    if (economy.ownedPets.includes(pet.id)) {
      retroAudio.playClick(sfxEnabled, volume);
      setEconomy((prev) => ({
        ...prev,
        activePet: pet.id,
        petHiddenInBackpack: false,
      }));
      showToast(`${pet.emoji} ¡${pet.name} ahora te sigue!`);
      return;
    }
    if (economy.coins < pet.price) {
      retroAudio.playBack(sfxEnabled, volume);
      showToast(`Te faltan ${pet.price - economy.coins} monedas corazón`);
      return;
    }
    retroAudio.playSuccess(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 32);
    petHealthRef.current = 100;
    setEconomy((prev) => ({
      ...prev,
      coins: prev.coins - pet.price,
      ownedPets: [...prev.ownedPets, pet.id],
      activePet: pet.id,
      petHiddenInBackpack: false,
      petHealth: 100,
    }));
    showToast(`🎉 ¡Adoptaste a ${pet.emoji} ${pet.name}! Ahora te sigue a todos lados`);
  };

  const handleToggleHidePet = () => {
    if (!economy.activePet) {
      showToast('Primero adopta una mascota en el OXXO');
      return;
    }
    if (!economy.petHiddenInBackpack && !economy.owned.includes('tomatoRainbowBackpack')) {
      showToast('🎒 Compra la Mochila Arcoíris Tomate en el OXXO para guardar tu mascota');
      return;
    }
    retroAudio.playClick(sfxEnabled, volume);
    setEconomy((prev) => ({
      ...prev,
      petHiddenInBackpack: !prev.petHiddenInBackpack,
      equipped: !prev.petHiddenInBackpack
        ? { ...prev.equipped, tomatoRainbowBackpack: true }
        : prev.equipped,
    }));
    showToast(
      economy.petHiddenInBackpack
        ? '🐾 ¡Sacaste a tu mascota de la mochila!'
        : '🎒 ¡Mascota guardada cómodamente en la Mochila Tomate!'
    );
  };

  const handleBuyShopCloud = () => {
    if (economy.coins < SHOP_CLOUD_PRICE) {
      retroAudio.playBack(sfxEnabled, volume);
      showToast(`Te faltan ${SHOP_CLOUD_PRICE - economy.coins} monedas corazón`);
      return;
    }
    retroAudio.playPowerup(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 28);
    const nextFuel = cloudFuelSecRef.current + SHOP_CLOUD_DURATION_SEC;
    cloudFuelSecRef.current = nextFuel;
    setEconomy((prev) => ({
      ...prev,
      coins: prev.coins - SHOP_CLOUD_PRICE,
      cloudFuelSec: Math.round(nextFuel),
    }));
    showToast('☁️ ¡Compraste la Nube Voladora (+3:00 min)! Solo se gasta al usarla');
  };

  const handleToggleShopCloud = () => {
    if (cloudFuelSecRef.current <= 0) {
      showToast('Compra la Nube Voladora en el OXXO (500 monedas)');
      return;
    }
    const nextActive = !cloudActiveRef.current;
    cloudActiveRef.current = nextActive;
    retroAudio.playClick(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 16);
    setEconomy((prev) => ({
      ...prev,
      cloudActive: nextActive,
      cloudFuelSec: Math.round(cloudFuelSecRef.current),
    }));
    showToast(
      nextActive
        ? '☁️ ¡Montaste la Nube! El tiempo solo corre mientras la usas'
        : '☁️ Guardaste tu Nube (tiempo pausado)'
    );
  };

  const launchSoloMinigame = (
    id:
      | 'kart_race'
      | 'tomato_soccer'
      | 'manzanotas'
      | 'window_duel'
      | 'jump_rope'
      | 'find_rabbit'
      | 'floor_lava'
      | 'mini_scream'
      | 'tag'
      | 'parkour'
      | 'equilibrion',
    screamRoleOverride?: 'survivor' | 'scream'
  ) => {
    if (lockedClassRoom) {
      showToast('Aprueba la clase primero para salir del salón');
      return;
    }
    if (detentionHud.active && detentionHud.secondsLeft > 0) {
      showToast('No puedes entrar a un minijuego en detención');
      return;
    }
    retroAudio.playStart(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 20);
    setMinigamesOpen(false);
    soloAiActiveRef.current = parkBotCountRef.current > 0;
    const oppName = isLocalSplit
      ? sessionConfig.p2Name
      : parkBotCountRef.current >= 2
        ? '🤖 Robotina y Alfa-5'
        : parkBotCountRef.current === 1
          ? '🤖 Robotina (Bot)'
          : 'Solo';

    if (id === 'parkour') {
      teleportQueueRef.current = {
        x: RAINBOW_PARKOUR_ARENA.startX,
        z: RAINBOW_PARKOUR_ARENA.startZ,
      };
      showToast('☁️ ¡Llegaste al Parkour Arcoíris 50!');
    } else if (id === 'equilibrion') {
      if (sessionConfig.mode === 'online' && onlineClientRef.current) {
        const snap = onlineClientRef.current.getSnapshotForGame();
        const firstRemote = snap.players.find((p) => p.id !== snap.selfId);
        if (firstRemote) {
          onlineClientRef.current.sendEquilibrionInvite(firstRemote.id);
          showToast(`🌋 Reto de Equilibrion enviado a ${firstRemote.name}...`);
          return;
        }
      }
      equilibrionStartQueueRef.current = { opponentName: oppName, isLocal: true };
    } else if (id === 'tomato_soccer') {
      soccerStartQueueRef.current = {
        isLocal: isLocalSplit,
        isSolo: !isLocalSplit,
        opponentName: isLocalSplit ? sessionConfig.p2Name : 'Equipo IA',
      };
    } else if (id === 'kart_race') {
      raceStartQueueRef.current = {
        opponentName: oppName,
        isLocal: true,
        challengerSlot: true,
        trackTheme: selectedRaceTheme,
      };
    } else if (id === 'manzanotas') {
      manzanotasStartQueueRef.current = { opponentName: oppName };
    } else if (id === 'window_duel') {
      localDuelStartQueueRef.current = { opponentName: oppName };
    } else if (id === 'jump_rope') {
      ropeStartQueueRef.current = { opponentName: oppName };
    } else if (id === 'find_rabbit') {
      rabbitStartQueueRef.current = { opponentName: oppName, isLocal: true };
    } else if (id === 'floor_lava') {
      lavaStartQueueRef.current = { opponentName: oppName, isLocal: true };
    } else if (id === 'mini_scream') {
      const role = screamRoleOverride ?? miniScreamRoleChoice;
      miniStartQueueRef.current = {
        opponentName: oppName,
        isLocal: true,
        playerIsScream: role === 'scream',
      };
    } else if (id === 'tag') {
      tagStartQueueRef.current = {
        opponentName: oppName,
        isLocal: true,
        challengerIsIt: true,
      };
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    onlineClientRef.current?.sendChat(text);
    setChatInput('');
  };

  const handleEatGiantApple = (isP1: boolean) => {
    const key = isP1 ? 'p1' : 'p2';
    if (giantApples[key] <= 0) return;
    setGiantApples((prev) => ({ ...prev, [key]: Math.max(0, prev[key] - 1) }));
    appleEatBurstQueueRef.current.push({ isP1 });
    retroAudio.playAppleEat(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 26);
    if (isP1) {
      setEconomy((prev) => ({ ...prev, coins: prev.coins + 15 }));
      showToast('🍎 ¡Ñam! Manzana Gigante deliciosa (+15 monedas corazón)');
    } else {
      showToast(`🍎 ¡${sessionConfig.p2Name} se comió la Manzana Gigante!`);
    }
  };

  const handleThrowGiantApple = (isP1: boolean) => {
    const key = isP1 ? 'p1' : 'p2';
    if (giantApples[key] <= 0) return;
    setGiantApples((prev) => ({ ...prev, [key]: Math.max(0, prev[key] - 1) }));
    appleThrowQueueRef.current.push({ isP1 });
    triggerAndroidHaptic(hapticsEnabled, 20);
  };

  const handleChallengeWindowDuel = () => {
    if (!talkModalTarget) return;
    retroAudio.playClick(sfxEnabled, volume);
    if (talkModalTarget.isLocal) {
      localDuelStartQueueRef.current = { opponentName: talkModalTarget.name };
      setTalkModalTarget(null);
    } else {
      onlineClientRef.current?.sendDuelInvite(talkModalTarget.id);
      setTalkModalTarget(null);
      showToast(`Reto de ventanas enviado a ${talkModalTarget.name}...`);
    }
  };

  const handleChallengeManzanotas = () => {
    if (!talkModalTarget) return;
    retroAudio.playClick(sfxEnabled, volume);
    if (talkModalTarget.isLocal) {
      manzanotasStartQueueRef.current = { opponentName: talkModalTarget.name };
      setTalkModalTarget(null);
    } else {
      onlineClientRef.current?.sendManzanotasInvite(talkModalTarget.id);
      setTalkModalTarget(null);
      showToast(`🍎 Invitación de Manzanotas enviada a ${talkModalTarget.name}...`);
    }
  };

  const handleStopManzanotas = () => {
    retroAudio.playBack(sfxEnabled, volume);
    manzanotasRef.current.active = false;
    manzanotasRef.current.p1ShieldActive = false;
    manzanotasRef.current.p1AimFps = false;
    manzanotasRef.current.p1SprintTimer = 0;
    setManzanotasHud((prev) => ({ ...prev, active: false, shieldActive: false, aimFps: false, sprintLeft: 0 }));
    if (sessionConfig.mode === 'online') {
      onlineClientRef.current?.sendManzanotasStop();
    }
    showToast('Saliste de Lanzamiento de Manzanotas');
  };

  const handleChallengeJumpRope = () => {
    if (!talkModalTarget) return;
    retroAudio.playClick(sfxEnabled, volume);
    if (talkModalTarget.isLocal) {
      ropeStartQueueRef.current = { opponentName: talkModalTarget.name };
      setTalkModalTarget(null);
    } else {
      onlineClientRef.current?.sendRopeInvite(talkModalTarget.id);
      setTalkModalTarget(null);
      showToast(`🌲 Invitación de Salta la Cuerda enviada a ${talkModalTarget.name}...`);
    }
  };

  const handleStopJumpRope = () => {
    retroAudio.playBack(sfxEnabled, volume);
    jumpRopeRef.current.active = false;
    jumpRopeRef.current.phase = 'idle';
    setJumpRopeHud((prev) => ({ ...prev, active: false }));
    if (sessionConfig.mode === 'online') {
      onlineClientRef.current?.sendRopeStop();
    }
    showToast('Saliste de Salta la Cuerda');
  };

  const handleChallengeKartRace = () => {
    if (!talkModalTarget) return;
    retroAudio.playClick(sfxEnabled, volume);
    if (talkModalTarget.isLocal) {
      raceStartQueueRef.current = {
        opponentName: talkModalTarget.name,
        isLocal: true,
        challengerSlot: true,
        trackTheme: selectedRaceTheme,
      };
      setTalkModalTarget(null);
    } else {
      onlineClientRef.current?.sendRaceInvite(talkModalTarget.id, selectedRaceTheme);
      setTalkModalTarget(null);
      showToast(`🏎️ Invitación de Carrera Bocas enviada a ${talkModalTarget.name}...`);
    }
  };

  const handleChallengeEquilibrion = () => {
    if (!talkModalTarget) return;
    retroAudio.playClick(sfxEnabled, volume);
    if (talkModalTarget.isLocal) {
      equilibrionStartQueueRef.current = {
        opponentName: talkModalTarget.name,
        isLocal: true,
      };
      setTalkModalTarget(null);
    } else {
      onlineClientRef.current?.sendEquilibrionInvite(talkModalTarget.id);
      setTalkModalTarget(null);
      showToast(`🌋 Invitación de Equilibrion enviada a ${talkModalTarget.name}...`);
    }
  };

  const handleStopKartRace = () => {
    retroAudio.playBack(sfxEnabled, volume);
    kartRaceRef.current.active = false;
    kartRaceRef.current.phase = 'idle';
    setKartTrackBreakModal(null);
    setKartRaceHud((prev) => ({ ...prev, active: false }));
    if (sessionConfig.mode === 'online') {
      onlineClientRef.current?.sendRaceStop();
    }
    showToast('Saliste de Carrera de Bocas');
  };

  const handleChallengeFindRabbit = () => {
    if (!talkModalTarget) return;
    retroAudio.playClick(sfxEnabled, volume);
    if (talkModalTarget.isLocal) {
      rabbitStartQueueRef.current = {
        opponentName: talkModalTarget.name,
        isLocal: true,
      };
      setTalkModalTarget(null);
    } else {
      onlineClientRef.current?.sendRabbitInvite(talkModalTarget.id);
      setTalkModalTarget(null);
      showToast(`🐰 Invitación de Encontrar al Conejo enviada a ${talkModalTarget.name}...`);
    }
  };

  const handleStopFindRabbit = () => {
    retroAudio.playBack(sfxEnabled, volume);
    findRabbitRef.current.active = false;
    setFindRabbitHud((prev) => ({ ...prev, active: false }));
    if (sessionConfig.mode === 'online') {
      onlineClientRef.current?.sendRabbitStop();
    }
    showToast('Saliste de Encontrar el Conejo');
  };

  const handleChallengeFloorLava = () => {
    if (!talkModalTarget) return;
    retroAudio.playClick(sfxEnabled, volume);
    if (talkModalTarget.isLocal) {
      lavaStartQueueRef.current = {
        opponentName: talkModalTarget.name,
        isLocal: true,
      };
      setTalkModalTarget(null);
    } else {
      onlineClientRef.current?.sendLavaInvite(talkModalTarget.id);
      setTalkModalTarget(null);
      showToast(`🌋 Invitación de El Piso es Lava enviada a ${talkModalTarget.name}...`);
    }
  };

  const handleStopFloorLava = () => {
    retroAudio.playBack(sfxEnabled, volume);
    floorLavaRef.current.active = false;
    floorLavaRef.current.phase = 'idle';
    setFloorLavaHud((prev) => ({ ...prev, active: false }));
    if (sessionConfig.mode === 'online') {
      onlineClientRef.current?.sendLavaStop();
    }
    showToast('Saliste de El Piso es Lava');
  };

  const handleChallengeMiniScream = () => {
    if (!talkModalTarget) return;
    retroAudio.playClick(sfxEnabled, volume);
    if (talkModalTarget.isLocal) {
      miniStartQueueRef.current = {
        opponentName: talkModalTarget.name,
        isLocal: true,
      };
      setTalkModalTarget(null);
    } else {
      onlineClientRef.current?.sendMiniInvite(talkModalTarget.id);
      setTalkModalTarget(null);
      showToast(`👻 Invitación de Míniminijuego enviada a ${talkModalTarget.name}...`);
    }
  };

  const handleStopMiniScream = () => {
    retroAudio.playBack(sfxEnabled, volume);
    miniScreamRef.current.active = false;
    miniScreamRef.current.phase = 'idle';
    miniScreamRef.current.playerIsScream = false;
    miniScreamRef.current.pisotonPhase = 'none';
    miniScreamRef.current.mimicActive = false;
    miniScreamRef.current.craters = [];
    if (nubelleRigRef.current) {
      nubelleRigRef.current.root.visible = true;
    }
    setMiniScreamHud((prev) => ({
      ...prev,
      active: false,
      playerIsScream: false,
      mimicActive: false,
      pisotonPhase: 'none',
    }));
    if (sessionConfig.mode === 'online') {
      onlineClientRef.current?.sendMiniStop();
    }
    showToast('Saliste de Míniminijuego');
  };

  const handleChallengeTag = () => {
    if (!talkModalTarget) return;
    retroAudio.playClick(sfxEnabled, volume);
    if (talkModalTarget.isLocal) {
      tagStartQueueRef.current = {
        opponentName: talkModalTarget.name,
        isLocal: true,
        challengerIsIt: true,
      };
      setTalkModalTarget(null);
    } else {
      onlineClientRef.current?.sendTagInvite(talkModalTarget.id);
      setTalkModalTarget(null);
      showToast(`🌈 Invitación de Las Traes enviada a ${talkModalTarget.name}...`);
    }
  };

  const handleStopTag = () => {
    retroAudio.playBack(sfxEnabled, volume);
    tagRef.current.active = false;
    nubelleRigRef.current?.setRainbowHue?.(0, 0);
    setTagHud((prev) => ({ ...prev, active: false }));
    if (sessionConfig.mode === 'online') {
      onlineClientRef.current?.sendTagStop();
    }
    showToast('Saliste de Las Traes');
  };

  const handleChallengeTomatoSoccer = () => {
    if (!talkModalTarget) return;
    retroAudio.playClick(sfxEnabled, volume);
    if (talkModalTarget.isLocal) {
      soccerStartQueueRef.current = {
        isLocal: true,
        isSolo: false,
        opponentName: talkModalTarget.name,
      };
      setTalkModalTarget(null);
    } else {
      onlineClientRef.current?.sendSoccerInvite(talkModalTarget.id);
      setTalkModalTarget(null);
      showToast(`🍅 Invitación de Fútbol Tomate 2v2 enviada a ${talkModalTarget.name}...`);
    }
  };

  const handleStopTomatoSoccer = () => {
    retroAudio.playBack(sfxEnabled, volume);
    tomatoSoccerRef.current.active = false;
    nubelleRigRef.current?.setRainbowHue?.(0, 0);
    setTomatoSoccerHud((prev) => ({ ...prev, active: false }));
    if (sessionConfig.mode === 'online') {
      onlineClientRef.current?.sendSoccerStop();
    }
    showToast('Saliste de Fútbol Tomate 2v2');
  };

  const isLocalSplit = sessionConfig.mode === 'local';
  const isOnline = sessionConfig.mode === 'online';

  return (
    <div className="relative w-full h-full bg-[#dff2ff] overflow-hidden select-none">
      {/* Isolated WebGL Canvas */}
      <div ref={mountRef} className="w-full h-full touch-none" />

      {/* Split-Screen Center Divider Line & Player Labels */}
      {isLocalSplit && (
        <>
          <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] bg-white/90 shadow-[0_0_6px_rgba(36,25,46,0.45)] z-10" />
          <div className="pointer-events-none absolute top-16 left-3 z-20 px-2 py-0.5 bg-[#fff7fb]/90 border border-[#d94884] font-pixel text-[10px] text-[#b4366b]">
            J1: {sessionConfig.p1Name}
          </div>
          <div className="pointer-events-none absolute top-16 right-3 z-20 px-2 py-0.5 bg-[#effff5]/90 border border-[#2d9957] font-pixel text-[10px] text-[#175e34]">
            J2: {sessionConfig.p2Name}
          </div>
        </>
      )}

      {/* Top HUD (Compact <= 15%, solid/alpha RGBA, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={() => {
            retroAudio.playBack(sfxEnabled, volume);
            triggerAndroidHaptic(hapticsEnabled, 12);
            onBackHome();
          }}
          className="pointer-events-auto min-h-[42px] px-2.5 bg-[#fff9fc]/95 hover:bg-white border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] flex items-center gap-1 font-pixel text-xs text-[#d96c98] active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden xs:inline">Inicio</span>
        </button>

        <div className="pointer-events-auto px-2.5 py-2 bg-[#fff9fc]/95 border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] truncate max-w-[140px]">
          <span className="font-pixel text-xs text-[#d96c98] whitespace-nowrap">
            {isOnline
              ? `Sala ${activeRoomCode} (${onlinePlayerCount})`
              : zoneName}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1">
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
            className="min-h-[42px] px-2 bg-[#fff9fc]/95 hover:bg-white border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] flex items-center gap-1 active:scale-95 transition-transform"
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

          {/* Christmas Music Toggle */}
          <button
            type="button"
            onClick={() => {
              retroAudio.playClick(sfxEnabled, volume);
              onToggleMusic();
            }}
            aria-label="Música navideña"
            title={musicEnabled ? 'Silenciar música' : 'Activar música navideña'}
            className={`min-h-[42px] min-w-[40px] px-1.5 border-2 shadow-[3px_3px_0_rgba(227,131,173,0.45)] flex items-center justify-center active:scale-95 transition-transform ${
              musicEnabled
                ? 'bg-[#e7ffef] border-[#42b36b] text-[#176e37]'
                : 'bg-[#fff9fc]/95 border-[#e68cb0] text-[#b8869c]'
            }`}
          >
            {musicEnabled ? (
              <Music className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              retroAudio.playClick(sfxEnabled, volume);
              setMinigamesOpen(true);
            }}
            aria-label="Menú de minijuegos"
            title="Jugar cualquier minijuego solo contra IA"
            className="min-h-[42px] min-w-[40px] px-1.5 bg-[#ffe9f4] hover:bg-white border-2 border-[#d94884] shadow-[3px_3px_0_rgba(227,131,173,0.45)] flex items-center justify-center text-[#b83068] active:scale-95 transition-transform"
          >
            <Gamepad2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              retroAudio.playClick(sfxEnabled, volume);
              setBackpackOpen(true);
            }}
            aria-label="Abrir mochila y mascotas"
            title="Mochila, Mascota y Comida"
            className="min-h-[42px] min-w-[40px] px-1.5 bg-[#fff2dc] hover:bg-white border-2 border-[#e08b36] shadow-[3px_3px_0_rgba(224,139,54,0.4)] flex items-center justify-center text-[#a35107] active:scale-95 transition-transform"
          >
            <Backpack className="w-4 h-4" />
          </button>

          {healthHud.cloudFuel > 0 && (
            <button
              type="button"
              onClick={handleToggleShopCloud}
              aria-label="Activar o pausar nube voladora"
              title="Nube Voladora (solo gasta tiempo al usarla)"
              className={`min-h-[42px] px-1.5 border-2 shadow-[3px_3px_0_rgba(56,182,255,0.4)] flex items-center gap-1 font-pixel text-[10px] active:scale-95 transition-transform ${
                healthHud.cloudActive
                  ? 'bg-[#38b6ff] border-white text-white'
                  : 'bg-[#edf8ff]/95 border-[#38b6ff] text-[#0c4a73]'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>
                {Math.floor(healthHud.cloudFuel / 60)}:
                {String(healthHud.cloudFuel % 60).padStart(2, '0')}
              </span>
            </button>
          )}

          {/* Multiplayer & Character Picker Button */}
          <button
            type="button"
            onClick={() => {
              retroAudio.playClick(sfxEnabled, volume);
              setMpModalOpen(true);
            }}
            aria-label="Multijugador y personaje"
            title="Multijugador Local / En Línea y Personaje"
            className={`min-h-[42px] min-w-[40px] px-1.5 border-2 shadow-[3px_3px_0_rgba(227,131,173,0.45)] flex items-center justify-center active:scale-95 transition-transform ${
              sessionConfig.mode !== 'solo'
                ? 'bg-[#dff2ff] border-[#3d8fd1] text-[#1b568a]'
                : 'bg-[#fff9fc]/95 border-[#e68cb0] text-[#d96c98]'
            }`}
          >
            <Users className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              retroAudio.playClick(sfxEnabled, volume);
              setMapOpen(true);
            }}
            aria-label="Abrir mapa de la escuela"
            className="min-h-[42px] min-w-[40px] px-1.5 bg-[#fff9fc]/95 hover:bg-white border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] flex items-center justify-center text-[#d96c98] active:scale-95 transition-transform"
          >
            <MapIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.playClick(sfxEnabled, volume);
              setOptionsOpen(true);
            }}
            aria-label="Opciones del juego"
            title="Opciones (Ciclo del día, Clima, Resolución y Música)"
            className="min-h-[42px] min-w-[40px] px-1.5 bg-[#fff9fc]/95 hover:bg-white border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] flex items-center justify-center text-[#d96c98] active:scale-95 transition-transform"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.playClick(sfxEnabled, volume);
              onOpenModelViewer();
            }}
            aria-label="Ver modelo 3D"
            className="hidden sm:flex min-h-[42px] min-w-[40px] px-1.5 bg-[#fff9fc]/95 hover:bg-white border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] items-center justify-center text-[#d96c98] active:scale-95 transition-transform"
          >
            <User className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Online Status Pill & Quick Chat */}
      {isOnline && (
        <div className="pointer-events-none absolute top-15 left-3 z-20 flex items-center gap-1.5">
          <div className="pointer-events-auto px-2 py-0.5 bg-[#fff9fc]/95 border border-[#8bc5f5] font-pixel text-[10px] text-[#1f5585] flex items-center gap-1">
            <span
              className={`w-2 h-2 rounded-full ${
                onlineStatus === 'connected'
                  ? 'bg-[#38c96b]'
                  : onlineStatus === 'connecting'
                    ? 'bg-[#ffb833]'
                    : 'bg-[#f0516c]'
              }`}
            />
            <span>
              {onlineStatus === 'connected'
                ? `Sala ${activeRoomCode}${p2pCount > 0 ? ' · P2P' : ' · Nube'}`
                : onlineStatus === 'connecting'
                  ? 'Conectando...'
                  : onlineStatus === 'error'
                    ? 'Error de sala'
                    : 'Reconectando...'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setVoicePanelOpen(false);
              setChatOpen((v) => !v);
            }}
            className="pointer-events-auto px-2 py-0.5 bg-[#fff9fc]/95 border border-[#8bc5f5] font-pixel text-[10px] text-[#1f5585] flex items-center gap-1"
          >
            <MessageCircle className="w-3 h-3" />
            <span>Chat</span>
          </button>

          {!voiceState.enabled ? (
            <button
              type="button"
              disabled={voiceState.connecting}
              onClick={async () => {
                retroAudio.playClick(sfxEnabled, volume);
                triggerAndroidHaptic(hapticsEnabled, 14);
                const ok = await onlineClientRef.current?.enableVoiceChat();
                if (ok) {
                  showToast('🎙️ Chat de voz activado');
                }
              }}
              aria-label="Activar chat de voz"
              className="pointer-events-auto px-2 py-0.5 bg-[#fff9fc]/95 hover:bg-white border border-[#e68cb0] font-pixel text-[10px] text-[#b84479] flex items-center gap-1 disabled:opacity-60"
            >
              <Mic className="w-3 h-3" />
              <span>{voiceState.connecting ? 'Abriendo...' : 'Voz'}</span>
            </button>
          ) : (
            <div className="pointer-events-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playClick(sfxEnabled, volume);
                  triggerAndroidHaptic(hapticsEnabled, 12);
                  onlineClientRef.current?.setVoiceMuted(!voiceState.muted);
                }}
                aria-label={voiceState.muted ? 'Activar micrófono' : 'Silenciar micrófono'}
                className={`px-2 py-0.5 border font-pixel text-[10px] flex items-center gap-1 ${
                  voiceState.muted
                    ? 'bg-[#ffe8ee]/95 border-[#e05270] text-[#a3223e]'
                    : voiceState.speakingPeers.includes(
                          onlineClientRef.current?.selfId || ''
                        )
                      ? 'bg-[#dcfce7]/95 border-[#16a34a] text-[#14532d]'
                      : 'bg-[#ecfdf5]/95 border-[#22c55e] text-[#15803d]'
                }`}
              >
                {voiceState.muted ? (
                  <MicOff className="w-3 h-3" />
                ) : (
                  <Mic className="w-3 h-3" />
                )}
                <span>
                  {voiceState.muted
                    ? 'Mute'
                    : voiceState.connectedPeers > 0
                      ? `Voz·${voiceState.connectedPeers}`
                      : 'Vivo'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  retroAudio.playClick(sfxEnabled, volume);
                  setChatOpen(false);
                  setVoicePanelOpen((v) => !v);
                }}
                aria-label="Opciones de chat de voz"
                className={`px-1.5 py-0.5 border font-pixel text-[10px] flex items-center gap-0.5 ${
                  voiceState.deafened
                    ? 'bg-[#fff4e6]/95 border-[#e59838] text-[#8a4d09]'
                    : 'bg-[#fff9fc]/95 border-[#8bc5f5] text-[#1f5585]'
                }`}
              >
                {voiceState.deafened ? (
                  <VolumeX className="w-3 h-3" />
                ) : (
                  <Volume2 className="w-3 h-3" />
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Online Voice Error Banner */}
      {isOnline && voiceState.error && (
        <div className="absolute top-22 left-3 z-25 w-64 bg-[#fff2f6] border-2 border-[#e05270] shadow-md p-2 flex items-center justify-between gap-2">
          <p className="font-body text-[11px] text-[#9e1c3a] leading-tight">
            {voiceState.error}
          </p>
          <button
            type="button"
            onClick={() => onlineClientRef.current?.clearVoiceError()}
            className="px-1.5 py-0.5 bg-[#ffe0e8] border border-[#e05270] font-pixel text-[10px] text-[#9e1c3a]"
          >
            OK
          </button>
        </div>
      )}

      {/* Online Voice Chat Control Drawer */}
      {isOnline && voicePanelOpen && voiceState.enabled && !voiceState.error && (
        <div className="absolute top-22 left-3 z-25 w-60 bg-[#fff9fc]/95 border-2 border-[#8bc5f5] shadow-md p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-pixel text-[11px] text-[#1f5585]">
              🎙️ Chat de Voz
            </span>
            <span className="font-body text-[11px] text-[#3f6791]">
              {voiceState.connectedPeers > 0
                ? `${voiceState.connectedPeers} en audio`
                : 'Esperando voz'}
            </span>
          </div>
          {voiceState.speakingPeers.length > 0 && (
            <p className="font-body text-[11px] text-[#15803d]">
              🔊 Hablando ahora:{' '}
              {voiceState.speakingPeers.includes(
                onlineClientRef.current?.selfId || ''
              )
                ? voiceState.speakingPeers.length > 1
                  ? 'Tú y tus amigos'
                  : 'Tú'
                : `${voiceState.speakingPeers.length} amigo(s)`}
            </p>
          )}
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                retroAudio.playClick(sfxEnabled, volume);
                onlineClientRef.current?.setVoiceMuted(!voiceState.muted);
              }}
              className={`w-full min-h-[34px] px-2 border font-pixel text-[10px] flex items-center justify-center gap-1.5 ${
                voiceState.muted
                  ? 'bg-[#ffe8ee] border-[#e05270] text-[#a3223e]'
                  : 'bg-[#ecfdf5] border-[#22c55e] text-[#15803d]'
              }`}
            >
              {voiceState.muted ? (
                <MicOff className="w-3.5 h-3.5" />
              ) : (
                <Mic className="w-3.5 h-3.5" />
              )}
              <span>
                {voiceState.muted ? 'Activar Micrófono' : 'Silenciar Micrófono'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.playClick(sfxEnabled, volume);
                onlineClientRef.current?.setVoiceDeafened(!voiceState.deafened);
              }}
              className={`w-full min-h-[34px] px-2 border font-pixel text-[10px] flex items-center justify-center gap-1.5 ${
                voiceState.deafened
                  ? 'bg-[#fff4e6] border-[#e59838] text-[#8a4d09]'
                  : 'bg-[#eef8ff] border-[#6cb0e8] text-[#1c5182]'
              }`}
            >
              {voiceState.deafened ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
              <span>
                {voiceState.deafened ? 'Escuchar Amigos' : 'Silenciar Amigos'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                retroAudio.playBack(sfxEnabled, volume);
                onlineClientRef.current?.disableVoiceChat();
                setVoicePanelOpen(false);
                showToast('Chat de voz desconectado');
              }}
              className="w-full min-h-[34px] px-2 bg-[#ffe8ee] hover:bg-[#ffd5df] border border-[#e05270] font-pixel text-[10px] text-[#a3223e] flex items-center justify-center gap-1.5"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span>Apagar Voz</span>
            </button>
          </div>
        </div>
      )}

      {/* Online Chat Drawer */}
      {isOnline && chatOpen && (
        <div className="absolute top-22 left-3 z-25 w-64 bg-[#fff9fc]/95 border-2 border-[#8bc5f5] shadow-md p-2 space-y-1.5">
          <div className="max-h-28 overflow-y-auto space-y-1 text-[11px] font-body text-[#2e4866]">
            {chatMessages.length === 0 ? (
              <p className="text-[#6e87a3]">Sin mensajes aún...</p>
            ) : (
              chatMessages.map((m, i) => (
                <p key={`${m.id}-${i}`} className="leading-tight">
                  <strong className="text-[#1b568a]">{m.name}:</strong> {m.text}
                </p>
              ))
            )}
          </div>
          <form onSubmit={handleSendChat} className="flex gap-1">
            <input
              type="text"
              maxLength={60}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Escribe algo..."
              className="flex-1 min-w-0 px-2 py-1 border border-[#8bc5f5] bg-white text-xs text-[#223c59]"
            />
            <button
              type="submit"
              className="px-2 py-1 bg-[#8bc5f5] text-[#12385c] border border-[#2e7ec2]"
              aria-label="Enviar mensaje"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Class Score Badge, Resolution, Cycle & Weather Selector */}
      <div
        className={`pointer-events-none absolute left-3 z-20 flex flex-wrap items-center gap-1.5 max-w-[92%] ${
          isLocalSplit ? 'top-23' : isOnline ? 'top-22' : 'top-15'
        }`}
      >
        <div className="px-2.5 py-1 bg-[#fff9fc]/95 border-2 border-[#e68cb0] shadow-[2px_2px_0_rgba(227,131,173,0.4)] font-pixel text-[11px] text-[#7a2c53] flex items-center gap-2">
          <span title="Materias aprobadas">✅ {economy.classesPassed}</span>
          <span className="text-[#d6a3bc]">|</span>
          <span title="Materias reprobadas">❌ {economy.classesFailed}</span>
          <span className="text-[#d6a3bc]">|</span>
          <span title="Copas Corazón Arcoíris ganadas">
            🏆💖 {economy.rainbowHeartCups || 0}
          </span>
        </div>
        <div className="px-2 py-1 bg-[#fff9fc]/95 border-2 border-[#e05270] shadow-[2px_2px_0_rgba(224,82,112,0.3)] flex items-center gap-2 font-pixel text-[10px] text-[#9e1c3a]">
          <span className="flex items-center gap-1" title="Tu salud (pausada durante minijuegos)">
            <Heart className={`w-3 h-3 fill-[#ff3864] text-[#ff3864] ${healthHud.regenActive ? 'animate-pulse' : ''}`} />
            <span>{healthHud.player}%{healthHud.regenActive ? '▲' : ''}</span>
          </span>
          {economy.activePet && (
            <>
              <span className="text-[#f2a8b8]">|</span>
              <span className="flex items-center gap-1" title="Salud de tu mascota">
                <span>{economy.activePet === 'fluffyDog' ? '🐶' : '🐱'}</span>
                <span>{healthHud.pet}%</span>
              </span>
            </>
          )}
          {(economy.rewardCookies || 0) > 0 && (
            <>
              <span className="text-[#f2a8b8]">|</span>
              <button
                type="button"
                onClick={handleEatRewardCookie}
                className="pointer-events-auto px-1.5 py-0.5 bg-[#ffe9b5] hover:bg-[#ffd67a] border border-[#b87b00] font-pixel text-[9px] text-[#613c00] active:scale-95 transition-transform"
                title="Comer Galleta de Premio (+30% salud gradual)"
              >
                🍪×{economy.rewardCookies}
              </button>
            </>
          )}
        </div>
        {sessionConfig.p1Character === 'turnoman' && (
          <button
            type="button"
            onClick={() => {
              retroAudio.playClick(sfxEnabled, volume);
              triggerAndroidHaptic(hapticsEnabled, 12);
              const idx = TURNO_COLOR_PALETTES.findIndex((p) => p.id === p1TurnoColorRef.current);
              const nextPal = TURNO_COLOR_PALETTES[(idx + 1) % TURNO_COLOR_PALETTES.length];
              setP1TurnoColor(nextPal.id);
              p1TurnoColorRef.current = nextPal.id;
              nubelleRigRef.current?.setColorMode?.(nextPal.id);
              showToast(`🎨 Turno Man: ${nextPal.emoji} ${nextPal.label}`);
            }}
            title="Cambiar color de Turno Man"
            className="pointer-events-auto px-2 py-1 bg-[#1b0b10]/95 hover:bg-[#30101a] border-2 border-[#ff162c] shadow-[2px_2px_0_rgba(255,22,44,0.45)] font-pixel text-[10px] text-[#ffe8ec] flex items-center gap-1 active:scale-95 transition-transform"
          >
            <span>{getTurnoPalette(p1TurnoColor).emoji}</span>
            <span>Color</span>
          </button>
        )}
      </div>

      {/* Active Power-Up Countdown Badges + Bonus Route + Detention / Locked Class Status */}
      {(powerUpHud.highJump > 0 ||
        powerUpHud.superSpeed > 0 ||
        powerUpHud.tinyMode > 0 ||
        powerUpHud.cloudFloat > 0 ||
        questHud.active ||
        detentionHud.active ||
        (lockedClassRoom && !classModalOpen)) && (
        <div
          className={`pointer-events-none absolute right-3 z-20 flex flex-col items-end gap-1.5 ${
            isLocalSplit ? 'top-23' : 'top-15'
          }`}
        >
          {questHud.active && (
            <div className="px-2.5 py-1 bg-[#fff9d6]/95 border-2 border-[#d49e1c] font-pixel text-[11px] text-[#664602] shadow-sm">
              🌟 Ruta 20♡: {questHud.collected}/{questHud.total} · {questHud.distMeters}m
            </div>
          )}
          {powerUpHud.highJump > 0 && (
            <div className="px-2.5 py-1 bg-[#e8fff0]/95 border-2 border-[#38a162] font-pixel text-[11px] text-[#114a28] shadow-sm">
              🦘 Brinco 4x: {powerUpHud.highJump}s
            </div>
          )}
          {powerUpHud.superSpeed > 0 && (
            <div className="px-2.5 py-1 bg-[#eef6ff]/95 border-2 border-[#3d8fd1] font-pixel text-[11px] text-[#174875] shadow-sm">
              💨 Carrera 3x: {powerUpHud.superSpeed}s
            </div>
          )}
          {powerUpHud.tinyMode > 0 && (
            <div className="px-2.5 py-1 bg-[#fff4e6]/95 border-2 border-[#d98a26] font-pixel text-[11px] text-[#6e4106] shadow-sm">
              🔍 Enano 10x: {powerUpHud.tinyMode}s
            </div>
          )}
          {powerUpHud.cloudFloat > 0 && (
            <div className="px-2.5 py-1 bg-[#edf8ff]/95 border-2 border-[#38b6ff] font-pixel text-[11px] text-[#0c4a73] shadow-sm">
              ☁️ Nube: {Math.floor(powerUpHud.cloudFloat / 60)}:
              {String(powerUpHud.cloudFloat % 60).padStart(2, '0')}
            </div>
          )}
          {detentionHud.active && (
            <div className="px-2.5 py-1 bg-[#ffe8ee]/95 border-2 border-[#d64560] font-pixel text-[11px] text-[#7a1628] shadow-sm">
              {detentionHud.secondsLeft > 0
                ? `🚨 Detención: ${detentionHud.secondsLeft}s`
                : '🚨 Sal del salón (-30 monedas)'}
            </div>
          )}
          {lockedClassRoom && !classModalOpen && (
            <button
              type="button"
              onClick={() => {
                retroAudio.playClick(sfxEnabled, volume);
                setClassModalOpen(true);
              }}
              className="pointer-events-auto px-3 py-1.5 bg-[#ffe678] hover:bg-[#ffdf52] border-2 border-[#d49e1c] shadow-sm font-pixel text-[11px] text-[#5e4104] active:scale-95 transition-transform"
            >
              📝 Completar Clase
            </button>
          )}
        </div>
      )}

      {/* Active Rompeventanas Scoreboard, Police Siren Vignette & Giant Countdown */}
      {duelHud.active && (
        <>
          {(duelHud.policePhase === 'warning' || duelHud.policePhase === 'patrol') && (
            <div
              className={`pointer-events-none fixed inset-0 z-20 border-[6px] ${
                duelHud.policePhase === 'patrol'
                  ? 'border-[#ff1f40] bg-[#1e40af]/10 animate-pulse'
                  : 'border-[#fbbf24] bg-[#fbbf24]/5 animate-pulse'
              }`}
            />
          )}

          <div className="absolute top-15 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 bg-[#fff8e6]/95 border-2 border-[#d48b1c] shadow-[3px_3px_0_rgba(140,75,5,0.45)] flex items-center gap-2 max-w-[96%]">
            <div className="text-center space-y-1">
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                {duelHud.scores.map((sc) => (
                  <span
                    key={sc.id}
                    className={`px-1.5 py-0.5 border font-pixel text-[10px] whitespace-nowrap ${
                      sc.arrested
                        ? 'bg-[#fee2e2] border-[#dc2626] text-[#991b1b] line-through'
                        : sc.isSelf
                          ? 'bg-[#fef08a] border-[#ca8a04] text-[#573402]'
                          : 'bg-white border-[#d97706] text-[#5c3605]'
                    }`}
                  >
                    {WINDOW_DUEL_WEAPONS.find((w) => w.id === sc.weapon)?.emoji}{' '}
                    {sc.name}: {sc.score}
                    {sc.arrested ? ' 🚔' : ''}
                  </span>
                ))}
                <span className="px-1.5 py-0.5 bg-[#3b2004] text-[#fde68a] font-pixel text-[10px] whitespace-nowrap">
                  ⏱ {duelHud.timeLeft}s
                </span>
              </div>

              <div className="flex items-center justify-center gap-2">
                <div className="w-28 h-2 bg-[#4a2b07]/20 border border-[#92400e] overflow-hidden">
                  <div
                    style={{ width: `${duelHud.neighborAlert}%` }}
                    className={`h-full transition-all ${
                      duelHud.policePhase === 'patrol'
                        ? 'bg-[#dc2626]'
                        : duelHud.policePhase === 'warning'
                          ? 'bg-[#f59e0b]'
                          : 'bg-[#ea580c]'
                    }`}
                  />
                </div>
                <span className="font-pixel text-[9px] text-[#78350f] whitespace-nowrap">
                  {duelHud.policePhase === 'patrol'
                    ? `🚓 ¡POLICÍA AQUÍ (${duelHud.policeSecLeft}s)! ¡NO ROMPAS!`
                    : duelHud.policePhase === 'warning'
                      ? `🚨 ¡VIENE PATRULLA EN ${duelHud.policeSecLeft}s!`
                      : `🐶 Alerta Vecinos ${duelHud.neighborAlert}%`}
                </span>
                {duelHud.p1Slowed && (
                  <span className="px-1 py-0.5 bg-[#65a30d] text-white font-pixel text-[9px]">
                    🤢 -50% VEL
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                retroAudio.playBack(sfxEnabled, volume);
                duelStopQueueRef.current = true;
              }}
              aria-label="Salir de Rompeventanas"
              className="w-6 h-6 bg-[#fde68a] hover:bg-[#fcd34d] border border-[#b45309] text-[#78350f] flex items-center justify-center shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {duelHud.phase === 'countdown' && (
            <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
              <div className="px-9 py-5 bg-[#4a1830]/95 border-4 border-[#ffd166] shadow-[6px_6px_0_rgba(0,0,0,0.65)] text-center animate-bounce">
                <p className="font-pixel text-xs text-[#ffd6e7] mb-1">
                  🎀 Muñequita dice:
                </p>
                <p className="font-pixel text-5xl sm:text-6xl text-[#fff8e1] drop-shadow">
                  {duelHud.countdown}
                </p>
              </div>
            </div>
          )}

          {duelHud.ahoraBanner && (
            <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
              <div className="px-10 py-5 bg-[#e11d48]/95 border-4 border-[#fde047] shadow-[8px_8px_0_rgba(0,0,0,0.7)] text-center animate-pulse">
                <p className="font-pixel text-4xl sm:text-6xl text-[#fff7cc] tracking-widest">
                  ¡AHORA!
                </p>
              </div>
            </div>
          )}
        </>
      )}

      {/* Active Lanzamiento de Manzanotas Scoreboard & FPS Aim Crosshair */}
      {manzanotasHud.active && (
        <>
          <div className="absolute top-15 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 bg-[#fff2f8]/95 border-2 border-[#d94884] shadow-[3px_3px_0_rgba(217,108,152,0.45)] flex items-center gap-2 max-w-[94%]">
            <p className="font-pixel text-[11px] text-[#8f2957] whitespace-nowrap">
              🍎 {sessionConfig.p1Name} ({manzanotasHud.p1Hp ?? 100}%): {manzanotasHud.p1Score} vs {manzanotasHud.p2Score}: {manzanotasHud.opponentName} ({manzanotasHud.p2Hp ?? 100}%) · Meta: {manzanotasHud.targetScore}
            </p>
            <button
              type="button"
              onClick={handleStopManzanotas}
              aria-label="Terminar Manzanotas"
              className="w-5 h-5 bg-[#ffe0ed] hover:bg-[#ffc7de] border border-[#d94884] text-[#8f2957] flex items-center justify-center"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          {manzanotasHud.aimFps && (
            <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
              <div className="relative w-11 h-11 rounded-full border-2 border-[#ff2b4a] shadow-[0_0_10px_rgba(255,43,74,0.8)]">
                <div className="absolute left-1/2 top-0 -translate-x-1/2 w-[2px] h-2.5 bg-[#ff2b4a]" />
                <div className="absolute left-1/2 bottom-0 -translate-x-1/2 w-[2px] h-2.5 bg-[#ff2b4a]" />
                <div className="absolute top-1/2 left-0 -translate-y-1/2 h-[2px] w-2.5 bg-[#ff2b4a]" />
                <div className="absolute top-1/2 right-0 -translate-y-1/2 h-[2px] w-2.5 bg-[#ff2b4a]" />
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-white border border-[#ff2b4a]" />
              </div>
            </div>
          )}
        </>
      )}

      {/* Active Salta la Cuerda (Bosque Oscuro · Mejor de 3) Scoreboard */}
      {jumpRopeHud.active && (
        <div className="absolute top-15 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 bg-[#121626]/95 border-2 border-[#ff385c] shadow-[3px_3px_0_rgba(0,0,0,0.55)] flex items-center gap-2 max-w-[94%]">
          <p className="font-pixel text-[11px] text-[#ffe8ee] whitespace-nowrap">
            {jumpRopeHud.phase === 'countdown'
              ? `🔥 R${jumpRopeHud.round}/3 (${jumpRopeHud.p1Wins}-${jumpRopeHud.p2Wins}) · Empieza en ${jumpRopeHud.countdown}...`
              : `🔥 R${jumpRopeHud.round}/3 (${'●'.repeat(jumpRopeHud.p1Wins)}${'○'.repeat(Math.max(0, 2 - jumpRopeHud.p1Wins))} vs ${'●'.repeat(jumpRopeHud.p2Wins)}${'○'.repeat(Math.max(0, 2 - jumpRopeHud.p2Wins))}) · Nv${jumpRopeHud.level} · ⏱ ${jumpRopeHud.survivedSec}s`}
          </p>
          <button
            type="button"
            onClick={handleStopJumpRope}
            aria-label="Terminar Salta la Cuerda"
            className="w-5 h-5 bg-[#3a1828] hover:bg-[#5e233e] border border-[#ff4d6d] text-[#ffdce5] flex items-center justify-center"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Active Carrera de Bocas · Translucent Bottom-Left Info Icons & Effect Announcements */}
      {kartRaceHud.active && (() => {
        const raceMeta =
          KART_TRACK_THEMES.find((m) => m.id === kartRaceHud.trackTheme) ||
          KART_TRACK_THEMES[0];
        const cycleIcon =
          dayCycleHud.cycle === 'night'
            ? '🌙'
            : dayCycleHud.cycle === 'afternoon'
              ? '🌇'
              : '🌅';
        const cycleLabel =
          dayCycleHud.cycle === 'night'
            ? 'Noche'
            : dayCycleHud.cycle === 'afternoon'
              ? 'Tarde'
              : 'Mañana';
        const cd = kartRaceHud.countdown;
        const redOn = cd >= 2;
        const yellowOn = cd === 2;
        const greenOn = cd <= 1;
        return (
          <>
            {/* Minimal exit trigger tucked out of sight at top-right */}
            <button
              type="button"
              onClick={handleStopKartRace}
              aria-label="Terminar Carrera"
              className="absolute top-15 right-3 z-20 w-7 h-7 bg-[#0b101d]/45 backdrop-blur-sm hover:bg-[#0b101d]/70 border border-white/25 text-white/90 flex items-center justify-center rounded-md"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            {/* Translucent Bottom-Left Panel: Effect Announcements + Compact Info Icons */}
            <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex flex-col items-start gap-1.5 max-w-[min(92vw,340px)]">
              {toastMsg && (
                <div className="px-2.5 py-1.5 rounded-md bg-[#0b101d]/45 backdrop-blur-sm border border-white/25 shadow-sm">
                  <p className="font-pixel text-[10px] text-white/95 leading-snug drop-shadow">
                    {toastMsg}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1 px-2 py-1.5 rounded-md bg-[#0b101d]/42 backdrop-blur-sm border border-white/20 text-white/95 font-pixel text-[10px]">
                <span className="px-1.5 py-0.5 rounded bg-white/10">
                  {raceMeta.emoji} {raceMeta.shortLabel}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-white/10">
                  {cycleIcon} {cycleLabel}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#ffd54f]/25 border border-[#ffd54f]/40 text-[#fff3b0]">
                  #{kartRaceHud.p1Rank}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-white/10">
                  V{kartRaceHud.p1Lap}/{kartRaceHud.targetLaps}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-white/10">
                  🏆 {kartRaceHud.p1Wins}-{kartRaceHud.p2Wins}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-white/10">
                  P{kartRaceHud.seriesIndex + 1}/{kartRaceHud.totalTracks}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-white/10">
                  {kartRaceHud.p1MissileActive
                    ? '🚀ON'
                    : kartRaceHud.p1GiantPurple
                      ? '🟣GIG'
                      : `🍅${kartRaceHud.p1Apples}/3`}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-white/10">
                  🛡️{kartRaceHud.p1ShieldActive ? 'ON' : kartRaceHud.p1Shields}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-white/10">
                  ⚡{kartRaceHud.p1TurboActive ? 'ON' : kartRaceHud.p1TurboCd > 0 ? `${kartRaceHud.p1TurboCd}s` : 'LISTO'}
                </span>
                {kartRaceHud.p1HasRotten && (
                  <span className="px-1.5 py-0.5 rounded bg-lime-500/25 border border-lime-300/40">
                    🤢
                  </span>
                )}
                {kartRaceHud.p1HasMissile && !kartRaceHud.p1MissileActive && (
                  <span className="px-1.5 py-0.5 rounded bg-orange-500/25 border border-orange-300/40">
                    🚀
                  </span>
                )}
              </div>
            </div>
            {kartRaceHud.phase === 'countdown' && (
              <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center">
                <div className="h-[52vh] min-h-[260px] max-h-[460px] aspect-[1/2.1] bg-[#141923]/95 border-4 border-[#ffd54f] shadow-[0_12px_32px_rgba(0,0,0,0.65),inset_0_0_18px_rgba(0,0,0,0.85)] rounded-3xl px-5 py-4 flex flex-col items-center justify-between gap-3">
                  <div
                    className={`w-[72%] aspect-square rounded-full border-4 border-[#2b3444] transition-all duration-150 ${
                      redOn
                        ? 'bg-[#ff2b3a] shadow-[0_0_32px_10px_rgba(255,43,58,0.85),inset_0_-6px_12px_rgba(120,0,10,0.65)]'
                        : 'bg-[#3b151a]'
                    }`}
                  />
                  <div
                    className={`w-[72%] aspect-square rounded-full border-4 border-[#2b3444] transition-all duration-150 ${
                      yellowOn
                        ? 'bg-[#ffd92b] shadow-[0_0_32px_10px_rgba(255,217,43,0.85),inset_0_-6px_12px_rgba(140,95,0,0.55)]'
                        : 'bg-[#3a3214]'
                    }`}
                  />
                  <div
                    className={`w-[72%] aspect-square rounded-full border-4 border-[#2b3444] transition-all duration-150 ${
                      greenOn
                        ? 'bg-[#29f068] shadow-[0_0_36px_12px_rgba(41,240,104,0.9),inset_0_-6px_12px_rgba(0,110,35,0.55)]'
                        : 'bg-[#12381e]'
                    }`}
                  />
                </div>
                <div className="mt-4 px-6 py-2 bg-[#141923]/95 border-4 border-[#ffd54f] shadow-[4px_4px_0_rgba(0,0,0,0.6)]">
                  <p className="font-pixel text-2xl sm:text-3xl tracking-wider text-center text-[#fff8e1]">
                    {cd <= 0 ? '¡YA!' : `${raceMeta.emoji} ${cd}`}
                  </p>
                </div>
              </div>
            )}
          </>
        );
      })()}

      {/* Active Encontrar el Conejo Scoreboard */}
      {findRabbitHud.active && (
        <div className="absolute top-15 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 bg-[#fff7ee]/95 border-2 border-[#d98a26] shadow-[3px_3px_0_rgba(160,95,15,0.4)] flex items-center gap-2 max-w-[94%]">
          <p className="font-pixel text-[11px] text-[#6e4106] whitespace-nowrap">
            🐰 {sessionConfig.p1Name}: {findRabbitHud.p1Score} vs {findRabbitHud.p2Score} :{findRabbitHud.opponentName} · Meta: {findRabbitHud.targetScore}
          </p>
          <button
            type="button"
            onClick={handleStopFindRabbit}
            aria-label="Terminar Encontrar el Conejo"
            className="w-5 h-5 bg-[#ffe7c7] hover:bg-[#ffd6a3] border border-[#d98a26] text-[#6e4106] flex items-center justify-center"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Active El Piso es Lava Scoreboard & Spinning Color Roulette */}
      {floorLavaHud.active && (
        <>
          <div className="absolute top-15 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 bg-[#2a121c]/95 border-2 border-[#ff6b35] shadow-[3px_3px_0_rgba(0,0,0,0.5)] flex items-center gap-2 max-w-[95%]">
            <p className="font-pixel text-[11px] text-[#ffe9db] whitespace-nowrap">
              {floorLavaHud.phase === 'countdown'
                ? `🌋 Tablero Blanco · Inicia en ${floorLavaHud.countdown}...`
                : floorLavaHud.phase === 'white'
                  ? `🎡 Ronda ${floorLavaHud.round} · Ruleta girando... (${floorLavaHud.timeLeft}s)`
                  : floorLavaHud.phase === 'seek'
                    ? `🏃 ¡Corre al ${LAVA_COLORS[floorLavaHud.targetColor]?.name || 'Color'}! · ${floorLavaHud.timeLeft}s`
                    : `🔥 ¡EL PISO ES LAVA! · ${floorLavaHud.timeLeft}s`}
            </p>
            <button
              type="button"
              onClick={handleStopFloorLava}
              aria-label="Terminar El Piso es Lava"
              className="w-5 h-5 bg-[#4d1b29] hover:bg-[#73263c] border border-[#ff6b35] text-[#ffd6c2] flex items-center justify-center"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {floorLavaHud.phase !== 'countdown' && (() => {
            const shownIdx =
              floorLavaHud.phase === 'white'
                ? floorLavaHud.rouletteIdx
                : floorLavaHud.targetColor;
            const activeSpec = LAVA_COLORS[shownIdx] ?? LAVA_COLORS[0];
            const wheelDeg = -(shownIdx * 60 + 30);
            return (
              <div className="pointer-events-none absolute top-25 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3 py-1.5 bg-[#1b1124]/95 border-2 border-white shadow-[3px_3px_0_rgba(0,0,0,0.45)]">
                <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                  <div
                    className="w-11 h-11 rounded-full border-2 border-white transition-transform duration-100"
                    style={{
                      transform: `rotate(${wheelDeg}deg)`,
                      background:
                        'conic-gradient(#ff4769 0deg 60deg, #ff9636 60deg 120deg, #ffe142 120deg 180deg, #44d97b 180deg 240deg, #38b6ff 240deg 300deg, #b06bff 300deg 360deg)',
                    }}
                  />
                  <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-t-[8px] border-l-transparent border-r-transparent border-t-white" />
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="w-7 h-7 border-2 border-white shadow-sm shrink-0"
                    style={{ backgroundColor: activeSpec.hex }}
                  />
                  <div>
                    <p className="font-pixel text-[10px] text-[#e6d7f5]">
                      {floorLavaHud.phase === 'white' ? 'Ruleta:' : 'Color Seguro:'}
                    </p>
                    <p className="font-pixel text-xs text-white leading-tight">
                      {activeSpec.name}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}
        </>
      )}

      {/* Active Míniminijuego Scoreboard + PISOOOOOOOTON! Warning Banner */}
      {miniScreamHud.active && (
        <>
          {miniScreamHud.pisotonBanner && (
            <div className="pointer-events-none absolute top-28 left-1/2 -translate-x-1/2 z-30 px-5 py-2 bg-[#b50922] border-4 border-[#ffe866] shadow-[4px_4px_0_rgba(0,0,0,0.65)] animate-pulse">
              <p className="font-pixel text-lg text-[#fff7cc] tracking-wider">
                🦶 ¡PISOOOOOOOTON!
              </p>
            </div>
          )}
          <div className="absolute top-15 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 bg-[#140e1a]/95 border-2 border-[#e0243c] shadow-[3px_3px_0_rgba(0,0,0,0.55)] flex items-center gap-2 max-w-[95%]">
            {miniScreamHud.playerIsScream ? (
              <div className="flex items-center gap-2">
                <p className="font-pixel text-[10px] text-[#ffe8ec] whitespace-nowrap">
                  {miniScreamHud.phase === 'countdown'
                    ? `👻 ¡Eres Scream! Inicia en ${miniScreamHud.countdown}...`
                    : `👻 ${miniScreamHud.timeLeft}s · ${miniScreamHud.mimicActive ? 'MÍMICA +15%' : 'NORMAL -10%'}`}
                </p>
                <div className="w-20 h-3 bg-[#36141d] border border-[#ff4d6d] overflow-hidden">
                  <div
                    style={{ width: `${miniScreamHud.survivorHp}%` }}
                    className="h-full bg-[#ff4d6d] transition-all"
                  />
                </div>
                <span className="font-pixel text-[10px] text-[#ffccd5]">
                  {miniScreamHud.survivorHp}%
                </span>
              </div>
            ) : (
              <p className="font-pixel text-[10px] text-[#ffe8ec] whitespace-nowrap">
                {miniScreamHud.phase === 'countdown'
                  ? `👻 ¡Enanismo! Scream ataca en ${miniScreamHud.countdown}...`
                  : `👻 Pies Nv.${miniScreamHud.footTier + 1} (+${miniScreamHud.nextGrowSec}s) · 🍅 ${sessionConfig.p1Name}: ${miniScreamHud.p1Stomps}/3 vs ${miniScreamHud.p2Stomps}/3 :${miniScreamHud.opponentName}`}
              </p>
            )}
            <button
              type="button"
              onClick={handleStopMiniScream}
              aria-label="Terminar Míniminijuego"
              className="w-5 h-5 bg-[#40121a] hover:bg-[#691c2a] border border-[#e0243c] text-[#ffd6dc] flex items-center justify-center"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </>
      )}

      {/* Active Equilibrion Scoreboard */}
      {equilibrionHud.active && (
        <div
          className={`absolute top-15 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 border-2 shadow-[3px_3px_0_rgba(0,0,0,0.65)] flex flex-col items-center gap-1 max-w-[95%] ${
            equilibrionHud.retro2dSec > 0
              ? 'bg-[#12062b]/95 border-[#38f9ff]'
              : 'bg-[#290f0c]/95 border-[#ff9a2e]'
          }`}
        >
          <div className="flex items-center gap-2">
            <p
              className={`font-pixel text-[10px] whitespace-nowrap ${
                equilibrionHud.retro2dSec > 0 ? 'text-[#70f8ff]' : 'text-[#ffe8b5]'
              }`}
            >
              {equilibrionHud.phase === 'countdown'
                ? `🌋⛓️ ¡Equilibrion! Inicia en ${equilibrionHud.countdown}...`
                : `⛓️ ${equilibrionHud.progressPct}% · ${
                    equilibrionHud.retro2dSec > 0
                      ? `🕹️ 8-BIT 2D: ${equilibrionHud.retro2dSec}s →→`
                      : equilibrionHud.zone === 'sway'
                        ? '⚠️ ¡CADENA TIEMBLA!'
                        : equilibrionHud.zone === 'skull'
                          ? '💀 ¡CALAVERAS!'
                          : '🔥 Volcán'
                  } · Caídas: ${equilibrionHud.falls}`}
            </p>
            <button
              type="button"
              onClick={() => {
                retroAudio.playBack(sfxEnabled, volume);
                const wasOnline = !equilibrionRef.current.isLocal;
                equilibrionRef.current.active = false;
                equilibrionRef.current.phase = 'idle';
                equilibrionRef.current.retro2dTimer = 0;
                equilibrionRef.current.bots = [];
                setEquilibrionHud((prev) => ({ ...prev, active: false, retro2dSec: 0 }));
                if (wasOnline && sessionConfig.mode === 'online') {
                  onlineClientRef.current?.sendEquilibrionStop();
                }
                showToast('Saliste de Equilibrion');
              }}
              aria-label="Salir de Equilibrion"
              className={`w-5 h-5 border flex items-center justify-center ${
                equilibrionHud.retro2dSec > 0
                  ? 'bg-[#240b4f] hover:bg-[#3a127d] border-[#38f9ff] text-[#ffef5a]'
                  : 'bg-[#4d1e12] hover:bg-[#702c1a] border-[#ff9a2e] text-[#ffd8b0]'
              }`}
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          {equilibrionHud.standings.length > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[9px] font-pixel text-[#ffe6c4]">
              {equilibrionHud.standings.slice(0, 4).map((row, ri) => (
                <span key={row.id} className={ri === 0 ? 'text-[#ffd84d]' : ''}>
                  {ri + 1}. {row.name.slice(0, 10)} {row.progressPct}%
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Active Las Traes Scoreboard */}
      {tagHud.active && (
        <div className="absolute top-15 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 bg-[#fff9fc]/95 border-2 border-[#d94884] shadow-[3px_3px_0_rgba(217,108,152,0.45)] flex items-center gap-2 max-w-[95%]">
          <p className="font-pixel text-[10px] text-[#8f2656] whitespace-nowrap">
            🌈 {tagHud.timeLeft}s ·{' '}
            {tagHud.p1IsIt
              ? `🖐️ ¡TÚ LAS TRAES! Toca a ${tagHud.opponentName}`
              : `🏃 ¡Huye! Las trae ${tagHud.itName}`}
          </p>
          <button
            type="button"
            onClick={handleStopTag}
            aria-label="Terminar Las Traes"
            className="w-5 h-5 bg-[#ffe4f0] hover:bg-[#ffcce3] border border-[#d94884] text-[#8f2656] flex items-center justify-center"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Active Fútbol Tomate 2v2 Scoreboard */}
      {tomatoSoccerHud.active && (
        <div className="absolute top-15 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 bg-[#2e1624]/95 border-2 border-[#ff9a52] shadow-[3px_3px_0_rgba(0,0,0,0.45)] flex items-center gap-2 max-w-[96%]">
          <div className="text-center">
            <p className="font-pixel text-[10px] text-[#fff4e6] whitespace-nowrap">
              🍅 Eq.A {tomatoSoccerHud.scoreA} - {tomatoSoccerHud.scoreB} Eq.B · Meta: {tomatoSoccerHud.targetGoals}
              {(tomatoSoccerHud.ultimateA || tomatoSoccerHud.ultimateB) && (
                <span className="ml-1.5 px-1.5 py-0.5 bg-[#ff4fb8] text-white border border-white">
                  🌈 ULT x2
                </span>
              )}
            </p>
            <p className="font-body text-[9px] text-[#ffd7b3] whitespace-nowrap truncate max-w-[260px]">
              A: {tomatoSoccerHud.teamANames} vs B: {tomatoSoccerHud.teamBNames}
            </p>
          </div>
          <button
            type="button"
            onClick={handleStopTomatoSoccer}
            aria-label="Terminar Fútbol Tomate"
            className="w-5 h-5 bg-[#4d1e2b] hover:bg-[#70293d] border border-[#ff9a52] text-[#ffdcc4] flex items-center justify-center shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Burn Pain Flash Overlay (El Piso es Lava) */}
      {lavaPainFlash && (
        <div className="pointer-events-none fixed inset-0 z-30 bg-[#ff3b1f]/45 border-[6px] border-[#ffe142] flex items-center justify-center">
          <div className="px-4 py-2 bg-[#4a0900]/95 border-2 border-[#ffe142] shadow-lg">
            <p className="font-pixel text-sm text-[#fff3b0]">
              🤕 ¡AAAY! ¡ME QUEMÉ EN LA LAVA!
            </p>
          </div>
        </div>
      )}

      {/* Tomato Juice Splatter Flash Overlay (Míniminijuego) */}
      {tomatoSplashFlash && (
        <div className="pointer-events-none fixed inset-0 z-30 bg-[#d91224]/45 border-[6px] border-[#ff707e] flex items-center justify-center">
          <div className="px-4 py-2 bg-[#52050d]/95 border-2 border-[#ff9aa4] shadow-lg">
            <p className="font-pixel text-sm text-[#ffe3e6]">
              🍅 ¡APLASTADO! ¡JUGO DE TOMATE!
            </p>
          </div>
        </div>
      )}

      {/* Incoming Online Duel Invite */}
      {incomingDuelInvite && !duelHud.active && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-[330px] bg-[#fff9fc] border-2 border-[#d94884] shadow-[4px_4px_0_rgba(217,108,152,0.45)] p-3 space-y-2">
          <p className="font-pixel text-xs text-[#a83b6d] text-center">
            ⚔️ ¡{incomingDuelInvite.fromName} te reta a un Duelo de Ventanas (45s)!
          </p>
          <p className="font-body text-[11px] text-[#6d456b] text-center">
            Rompe más ventanas sin que te vean los Prefectos. Premio: 🍎 Manzana Gigante
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendDuelResponse(
                  incomingDuelInvite.fromId,
                  true
                );
                setIncomingDuelInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
            >
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendDuelResponse(
                  incomingDuelInvite.fromId,
                  false
                );
                setIncomingDuelInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#ffe8f2] hover:bg-[#ffd6e8] border-2 border-[#e68cb0] font-pixel text-xs text-[#b84479]"
            >
              Rechazar
            </button>
          </div>
        </div>
      )}

      {/* Incoming Online Lanzamiento de Manzanotas Invite */}
      {incomingManzanotasInvite && !manzanotasHud.active && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-[340px] bg-[#fff9fc] border-2 border-[#3d8fd1] shadow-[4px_4px_0_rgba(40,100,160,0.4)] p-3 space-y-2">
          <p className="font-pixel text-xs text-[#174875] text-center">
            🍎 ¡{incomingManzanotasInvite.fromName} te reta a Lanzamiento de Manzanotas!
          </p>
          <p className="font-body text-[11px] text-[#2e4866] text-center">
            Lanza manzanotas arcoíris (primero en 10 impactos gana). Activa ⚡ Slash y 💨 Salto Lateral.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendManzanotasResponse(
                  incomingManzanotasInvite.fromId,
                  true
                );
                setIncomingManzanotasInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
            >
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendManzanotasResponse(
                  incomingManzanotasInvite.fromId,
                  false
                );
                setIncomingManzanotasInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#ffe8f2] hover:bg-[#ffd6e8] border-2 border-[#e68cb0] font-pixel text-xs text-[#b84479]"
            >
              Rechazar
            </button>
          </div>
        </div>
      )}

      {/* Incoming Online Salta la Cuerda Invite */}
      {incomingRopeInvite && !jumpRopeHud.active && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-[340px] bg-[#161929] border-2 border-[#ff385c] shadow-[4px_4px_0_rgba(0,0,0,0.6)] p-3 space-y-2">
          <p className="font-pixel text-xs text-[#ff8aa1] text-center">
            🌲 ¡{incomingRopeInvite.fromName} te reta a Salta la Cuerda!
          </p>
          <p className="font-body text-[11px] text-[#dce2f5] text-center">
            El perrito siniestro gira la cuerda en el bosque oscuro y acelera cada 5s. ¡Quien la toque pierde!
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendRopeResponse(
                  incomingRopeInvite.fromId,
                  true
                );
                setIncomingRopeInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
            >
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendRopeResponse(
                  incomingRopeInvite.fromId,
                  false
                );
                setIncomingRopeInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#381d2b] hover:bg-[#4e273b] border-2 border-[#ff5274] font-pixel text-xs text-[#ffc9d4]"
            >
              Rechazar
            </button>
          </div>
        </div>
      )}

      {/* Incoming Online Carrera de Bocas Invite */}
      {incomingRaceInvite && !kartRaceHud.active && (() => {
        const inviteMeta =
          KART_TRACK_CHOICES.find((m) => m.id === incomingRaceInvite.trackTheme) ??
          KART_TRACK_CHOICES[0];
        return (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-[340px] bg-[#fff5f6] border-2 border-[#c81f37] shadow-[4px_4px_0_rgba(140,18,35,0.45)] p-3 space-y-2">
            <p className="font-pixel text-xs text-[#9e1429] text-center">
              🏎️ ¡{incomingRaceInvite.fromName} te reta a Carrera de Bocas!
            </p>
            <p className="font-pixel text-[11px] text-[#7a1020] text-center bg-[#ffe3e8] border border-[#f29aa8] py-1 px-2">
              {inviteMeta.emoji} Pista: {inviteMeta.label}
            </p>
            <p className="font-body text-[11px] text-[#5e2932] text-center">
              Pista larga con acelerones, escudos de 2s, tomate morado gigante que sigue al 1° lugar y tomates en pista (máx 3). ¡3 vueltas!
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onlineClientRef.current?.sendRaceResponse(
                    incomingRaceInvite.fromId,
                    true,
                    incomingRaceInvite.trackTheme
                  );
                  setIncomingRaceInvite(null);
                }}
                className="flex-1 min-h-[38px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
              >
                Aceptar
              </button>
              <button
                type="button"
                onClick={() => {
                  onlineClientRef.current?.sendRaceResponse(
                    incomingRaceInvite.fromId,
                    false,
                    incomingRaceInvite.trackTheme
                  );
                  setIncomingRaceInvite(null);
                }}
                className="flex-1 min-h-[38px] bg-[#ffe8f2] hover:bg-[#ffd6e8] border-2 border-[#e68cb0] font-pixel text-xs text-[#b84479]"
              >
                Rechazar
              </button>
            </div>
          </div>
        );
      })()}

      {/* Incoming Online Equilibrion Invite */}
      {incomingEquilibrionInvite && !equilibrionHud.active && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-[340px] bg-[#2e140e] border-2 border-[#ff9a2e] shadow-[4px_4px_0_rgba(0,0,0,0.55)] p-3 space-y-2">
          <p className="font-pixel text-xs text-[#ffd87a] text-center">
            🌋⛓️ ¡{incomingEquilibrionInvite.fromName} te reta a Equilibrion!
          </p>
          <p className="font-body text-[11px] text-[#ffe8cc] text-center">
            Cruza la cadena del volcán primero hasta la corona. ¡Cuidado con la lava, calaveras y el modo 8-bit 2D!
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendEquilibrionResponse(
                  incomingEquilibrionInvite.fromId,
                  true
                );
                setIncomingEquilibrionInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
            >
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendEquilibrionResponse(
                  incomingEquilibrionInvite.fromId,
                  false
                );
                setIncomingEquilibrionInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#4d1e12] hover:bg-[#702c1a] border-2 border-[#ff9a2e] font-pixel text-xs text-[#ffe0bd]"
            >
              Rechazar
            </button>
          </div>
        </div>
      )}

      {/* Incoming Online Encontrar el Conejo Invite */}
      {incomingRabbitInvite && !findRabbitHud.active && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-[340px] bg-[#fffaf2] border-2 border-[#d98a26] shadow-[4px_4px_0_rgba(160,95,15,0.4)] p-3 space-y-2">
          <p className="font-pixel text-xs text-[#7a4808] text-center">
            🐰 ¡{incomingRabbitInvite.fromName} te reta a Encontrar el Conejo!
          </p>
          <p className="font-body text-[11px] text-[#6b4d27] text-center">
            Busca el peluche escondido en libreros, sillas, pizarrones y lockers. ¡Primero en 3 gana!
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendRabbitResponse(
                  incomingRabbitInvite.fromId,
                  true
                );
                setIncomingRabbitInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
            >
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendRabbitResponse(
                  incomingRabbitInvite.fromId,
                  false
                );
                setIncomingRabbitInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#ffe8f2] hover:bg-[#ffd6e8] border-2 border-[#e68cb0] font-pixel text-xs text-[#b84479]"
            >
              Rechazar
            </button>
          </div>
        </div>
      )}

      {/* Incoming Online El Piso es Lava Invite */}
      {incomingLavaInvite && !floorLavaHud.active && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-[340px] bg-[#2a121c] border-2 border-[#ff6b35] shadow-[4px_4px_0_rgba(0,0,0,0.55)] p-3 space-y-2">
          <p className="font-pixel text-xs text-[#ffb08f] text-center">
            🌋 ¡{incomingLavaInvite.fromName} te reta a El Piso es Lava!
          </p>
          <p className="font-body text-[11px] text-[#ffe5db] text-center">
            Mira la ruleta de colores y corre al color seguro antes de que el tablero se vuelva lava.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendLavaResponse(
                  incomingLavaInvite.fromId,
                  true
                );
                setIncomingLavaInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
            >
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendLavaResponse(
                  incomingLavaInvite.fromId,
                  false
                );
                setIncomingLavaInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#4d1b29] hover:bg-[#73263c] border-2 border-[#ff6b35] font-pixel text-xs text-[#ffd6c2]"
            >
              Rechazar
            </button>
          </div>
        </div>
      )}

      {/* Incoming Online Míniminijuego Invite */}
      {incomingMiniInvite && !miniScreamHud.active && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-[340px] bg-[#140e1a] border-2 border-[#e0243c] shadow-[4px_4px_0_rgba(0,0,0,0.6)] p-3 space-y-2">
          <p className="font-pixel text-xs text-[#ff8a99] text-center">
            👻 ¡{incomingMiniInvite.fromName} te reta a Míniminijuego!
          </p>
          <p className="font-body text-[11px] text-[#f5dce0] text-center">
            Encógete con enanismo y esquiva al Scream gigante. ¡Sus pies crecen cada 10s! 3 pisadas y pierdes.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendMiniResponse(
                  incomingMiniInvite.fromId,
                  true
                );
                setIncomingMiniInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
            >
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendMiniResponse(
                  incomingMiniInvite.fromId,
                  false
                );
                setIncomingMiniInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#40121a] hover:bg-[#691c2a] border-2 border-[#e0243c] font-pixel text-xs text-[#ffd6dc]"
            >
              Rechazar
            </button>
          </div>
        </div>
      )}

      {/* Incoming Online Las Traes Invite */}
      {incomingTagInvite && !tagHud.active && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-[340px] bg-[#fff9fc] border-2 border-[#d94884] shadow-[4px_4px_0_rgba(217,108,152,0.45)] p-3 space-y-2">
          <p className="font-pixel text-xs text-[#a83b6d] text-center">
            🌈 ¡{incomingTagInvite.fromName} te reta a Las Traes (60s)!
          </p>
          <p className="font-body text-[11px] text-[#6d456b] text-center">
            Toca al rival para pintarlo arcoíris, acelera 2s al huir o usa la 🖐️ Manota para jalarlo y frenarlo 1s si las traes.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendTagResponse(
                  incomingTagInvite.fromId,
                  true
                );
                setIncomingTagInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
            >
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendTagResponse(
                  incomingTagInvite.fromId,
                  false
                );
                setIncomingTagInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#ffe8f2] hover:bg-[#ffd6e8] border-2 border-[#e68cb0] font-pixel text-xs text-[#b84479]"
            >
              Rechazar
            </button>
          </div>
        </div>
      )}

      {/* Incoming Online Fútbol Tomate 2v2 Invite */}
      {incomingSoccerInvite && !tomatoSoccerHud.active && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-[340px] bg-[#2e1624] border-2 border-[#ff9a52] shadow-[4px_4px_0_rgba(0,0,0,0.55)] p-3 space-y-2">
          <p className="font-pixel text-xs text-[#ffd1a8] text-center">
            🍅 ¡{incomingSoccerInvite.fromName} te invita a Fútbol Tomate 2v2!
          </p>
          <p className="font-body text-[11px] text-[#ffeae0] text-center">
            Al atardecer, meta 10 goles con tomate. IA media apoya con pases y a los 6 goles ¡Ultimate Arcoíris x2!
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendSoccerResponse(
                  incomingSoccerInvite.fromId,
                  true
                );
                setIncomingSoccerInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
            >
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => {
                onlineClientRef.current?.sendSoccerResponse(
                  incomingSoccerInvite.fromId,
                  false
                );
                setIncomingSoccerInvite(null);
              }}
              className="flex-1 min-h-[38px] bg-[#4d1e2b] hover:bg-[#70293d] border-2 border-[#ff9a52] font-pixel text-xs text-[#ffdcc4]"
            >
              Rechazar
            </button>
          </div>
        </div>
      )}

      {/* Interaction Feedback Toast (hidden during Kart Race where it renders translucent bottom-left) */}
      {toastMsg && !kartRaceHud.active && (
        <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 z-20 px-4 py-2 bg-[#fff9fc]/95 border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] max-w-[88%]">
          <p className="font-pixel text-xs text-[#c85e8c] text-center whitespace-nowrap truncate">
            {toastMsg}
          </p>
        </div>
      )}

      {/* Emotes Button & Picker Menu (accessible in Solo, Online & Split-Screen) */}
      {!kartRaceHud.active && (
        <div
          className={`pointer-events-none absolute z-25 flex flex-col items-start gap-1.5 ${
            isLocalSplit ? 'bottom-[94px] left-2' : 'bottom-[120px] left-4'
          }`}
        >
          {emotesOpen && (
            <div className="pointer-events-auto w-[214px] bg-[#fff9fc]/95 border-2 border-[#e68cb0] shadow-[4px_4px_0_rgba(217,108,152,0.45)] p-2 space-y-1.5">
              <div className="flex items-center justify-between border-b border-[#f3c6d8] pb-1">
                <span className="font-pixel text-[11px] text-[#c84d82]">
                  ✨ Emotes
                </span>
                <div className="flex items-center gap-1">
                  {isLocalSplit && (
                    <button
                      type="button"
                      onClick={() => setEmoteTargetIsP2((v) => !v)}
                      className={`px-1.5 py-0.5 border font-pixel text-[10px] ${
                        emoteTargetIsP2
                          ? 'bg-[#e9fff1] border-[#2e9e5b] text-[#176b39]'
                          : 'bg-[#fff0f7] border-[#d94884] text-[#9e2558]'
                      }`}
                    >
                      {emoteTargetIsP2 ? 'J2' : 'J1'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEmotesOpen(false)}
                    aria-label="Cerrar emotes"
                    className="w-6 h-6 flex items-center justify-center bg-[#fdebf2] border border-[#e68cb0] text-[#d96c98]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {EMOTES_LIST.map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => {
                      retroAudio.playHeart(sfxEnabled, volume);
                      triggerAndroidHaptic(hapticsEnabled, 14);
                      const targetIsP1 = isLocalSplit ? !emoteTargetIsP2 : true;
                      emoteQueueRef.current.push({ emote: em.id, isP1: targetIsP1 });
                      setEmotesOpen(false);
                    }}
                    className="min-h-[34px] px-2 py-1 bg-[#fdf2f7] hover:bg-white border border-[#e68cb0] font-pixel text-[11px] text-[#7a2c53] flex items-center gap-1.5 active:scale-95 transition-transform text-left"
                  >
                    <span>{em.emoji}</span>
                    <span className="truncate">{em.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              retroAudio.playClick(sfxEnabled, volume);
              triggerAndroidHaptic(hapticsEnabled, 10);
              setEmotesOpen((v) => !v);
            }}
            aria-expanded={emotesOpen}
            aria-label="Abrir menú de emotes"
            className={`pointer-events-auto flex items-center gap-1.5 border-2 shadow-[3px_3px_0_rgba(217,108,152,0.45)] font-pixel active:scale-95 transition-transform ${
              isLocalSplit ? 'min-h-[34px] px-2.5 text-[10px]' : 'min-h-[40px] px-3 text-xs'
            } ${
              emotesOpen
                ? 'bg-[#f6b3ce] border-white text-white'
                : 'bg-[#fff9fc]/95 hover:bg-white border-[#e68cb0] text-[#c84d82]'
            }`}
          >
            <Smile className={isLocalSplit ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            <span>Emotes</span>
          </button>
        </div>
      )}

      {/* Bottom Touch Controls: Single Player vs Split-Screen Dual Player */}
      {!isLocalSplit ? (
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

          {/* Right Action Buttons: Talk/Duel + Giant Apple + Interact + Golpear + Jump */}
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            {giantApples.p1 > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleEatGiantApple(true)}
                  className="min-h-[40px] px-2.5 bg-[#ffe0e5] hover:bg-[#ffccd4] border-2 border-[#d6364d] shadow-[2px_2px_0_rgba(180,30,50,0.3)] font-pixel text-[11px] text-[#7a1120] active:scale-95 transition-transform"
                >
                  🍎 Comer ({giantApples.p1})
                </button>
                <button
                  type="button"
                  onClick={() => handleThrowGiantApple(true)}
                  className="min-h-[40px] px-2.5 bg-[#fff0c7] hover:bg-[#ffe399] border-2 border-[#d48b1c] shadow-[2px_2px_0_rgba(180,110,10,0.3)] font-pixel text-[11px] text-[#694204] active:scale-95 transition-transform"
                >
                  ☄️ Lanzar
                </button>
              </div>
            )}

            {nearbyDuelTarget &&
              !duelHud.active &&
              !manzanotasHud.active &&
              !jumpRopeHud.active &&
              !kartRaceHud.active &&
              !findRabbitHud.active &&
              !floorLavaHud.active &&
              !miniScreamHud.active &&
              !tagHud.active &&
              !tomatoSoccerHud.active && (
              <button
                type="button"
                onClick={() => {
                  retroAudio.playClick(sfxEnabled, volume);
                  setTalkModalTarget(nearbyDuelTarget);
                }}
                className="min-h-[42px] px-3 bg-[#dff2ff] hover:bg-[#cce8ff] border-2 border-[#3d8fd1] shadow-[3px_3px_0_rgba(40,100,160,0.3)] font-pixel text-xs text-[#174875] active:scale-95 transition-transform whitespace-nowrap"
              >
                💬 Hablar con {nearbyDuelTarget.name}
              </button>
            )}

            {findRabbitHud.active && findRabbitHud.nearP1 && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  rabbitClaimQueueRef.current.push({ isP1: true });
                }}
                className="min-h-[48px] px-4 bg-[#ffd76a] hover:bg-[#ffca3d] border-2 border-white shadow-[3px_3px_0_rgba(180,110,10,0.45)] font-pixel text-xs text-[#573402] active:scale-95 transition-transform whitespace-nowrap"
              >
                🐰 ¡Atrapar Conejo!
              </button>
            )}

            {(isLying || inMirror) && !kartRaceHud.active && (
              <div className="flex items-center gap-1.5">
                {isLying && (
                  <button
                    type="button"
                    onClick={() => {
                      sleepToggleQueuedRef.current = true;
                    }}
                    className="min-h-[44px] px-3.5 bg-[#e6dbff] hover:bg-[#d8c4ff] border-2 border-[#7b3fd9] shadow-[3px_3px_0_rgba(100,50,180,0.3)] font-pixel text-xs text-[#3b1578] active:scale-95 transition-transform whitespace-nowrap"
                  >
                    {isSleeping ? '☀️ Despertar' : '💤 Dormir'}
                  </button>
                )}
                {inMirror && (
                  <button
                    type="button"
                    onClick={() => {
                      mirrorPoseQueuedRef.current = true;
                    }}
                    className="min-h-[44px] px-3.5 bg-[#dff6ff] hover:bg-[#c5edff] border-2 border-[#2a9fd6] shadow-[3px_3px_0_rgba(40,140,200,0.3)] font-pixel text-xs text-[#0b4c6e] active:scale-95 transition-transform whitespace-nowrap"
                  >
                    ✨ Posar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    standUpP1QueuedRef.current = true;
                  }}
                  className="min-h-[44px] px-3.5 bg-[#ffe678] hover:bg-[#ffdf52] border-2 border-[#d49e1c] shadow-[3px_3px_0_rgba(180,120,10,0.3)] font-pixel text-xs text-[#694a06] active:scale-95 transition-transform whitespace-nowrap"
                >
                  {inMirror ? 'Salir del Espejo' : 'Levantarse'}
                </button>
              </div>
            )}

            {(nearbyInteractive || isSitting) && !isLying && !inMirror && !kartRaceHud.active && (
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

            {/* Exclusive Kart Race Controls (ONLY active during Kart Race) */}
            {kartRaceHud.active ? (
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {(kartRaceHud.p1HasRotten || kartRaceHud.p1Rank === 1) && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      raceRottenQueueRef.current.push({ isP1: true });
                    }}
                    disabled={!kartRaceHud.p1HasRotten || kartRaceHud.p1Spinning}
                    className={`min-h-[52px] px-3 border-2 border-white shadow-[3px_3px_0_rgba(52,92,20,0.45)] font-pixel text-xs active:scale-95 transition-transform ${
                      kartRaceHud.p1HasRotten
                        ? 'bg-[#65a30d] hover:bg-[#4d7c0f] text-white'
                        : 'bg-[#dbe4cb] text-[#708059]'
                    }`}
                    title="Tirar Tomate Podrido atrás (1° lugar · Tecla V)"
                  >
                    🤢 Podrido
                  </button>
                )}
                {(kartRaceHud.p1HasMissile || kartRaceHud.p1MissileActive) && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      raceMissileQueueRef.current.push({ isP1: true });
                    }}
                    disabled={!kartRaceHud.p1HasMissile || kartRaceHud.p1MissileActive}
                    className={`min-h-[52px] px-3 border-2 border-white shadow-[3px_3px_0_rgba(180,60,10,0.45)] font-pixel text-xs active:scale-95 transition-transform ${
                      kartRaceHud.p1MissileActive
                        ? 'bg-[#ff9f1c] text-[#471c00]'
                        : 'bg-[#f97316] hover:bg-[#ea580c] text-white'
                    }`}
                    title="Activar Tomate Misil 10s (Tecla C)"
                  >
                    🚀 {kartRaceHud.p1MissileActive ? 'Auto!' : 'Misil'}
                  </button>
                )}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    raceShieldQueueRef.current.push({ isP1: true });
                  }}
                  disabled={kartRaceHud.p1Shields <= 0 || kartRaceHud.p1ShieldActive}
                  className={`min-h-[52px] px-3 border-2 border-white shadow-[3px_3px_0_rgba(15,120,165,0.45)] font-pixel text-xs active:scale-95 transition-transform ${
                    kartRaceHud.p1ShieldActive
                      ? 'bg-[#6ff2ff] text-[#053e4a]'
                      : kartRaceHud.p1Shields <= 0
                        ? 'bg-[#d5e4ea] text-[#6d8791]'
                        : 'bg-[#22b8cf] hover:bg-[#15aabf] text-white'
                  }`}
                  title="Activar Escudo inmune 2s (Tecla Q / E)"
                >
                  🛡️ {kartRaceHud.p1ShieldActive ? 'Inmune' : `(${kartRaceHud.p1Shields})`}
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    raceAppleQueueRef.current.push({ isP1: true });
                  }}
                  disabled={(!kartRaceHud.p1GiantPurple && kartRaceHud.p1Apples <= 0) || kartRaceHud.p1Spinning}
                  className={`min-h-[52px] px-3.5 border-2 border-white shadow-[3px_3px_0_rgba(196,42,72,0.45)] font-pixel text-xs active:scale-95 transition-transform ${
                    kartRaceHud.p1GiantPurple
                      ? 'bg-[#9b30ff] hover:bg-[#7b1fa2] text-white'
                      : kartRaceHud.p1Apples <= 0
                        ? 'bg-[#e8cfd4] text-[#8a6d73]'
                        : 'bg-[#ef3040] hover:bg-[#d91e2e] text-white'
                  }`}
                  title="Lanzar Tomate (Tecla F / R)"
                >
                  {kartRaceHud.p1GiantPurple ? '🟣 Gigante' : `🍅 (${kartRaceHud.p1Apples}/3)`}
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    raceTurboQueueRef.current.push({ isP1: true });
                  }}
                  disabled={kartRaceHud.p1TurboCd > 0 || kartRaceHud.p1Spinning}
                  className={`min-h-[52px] min-w-[84px] px-3.5 border-2 border-white shadow-[3px_3px_0_rgba(25,105,175,0.45)] font-pixel text-sm active:scale-95 transition-transform ${
                    kartRaceHud.p1TurboActive
                      ? 'bg-[#ffe666] text-[#593d00]'
                      : kartRaceHud.p1TurboCd > 0
                        ? 'bg-[#cfe3f2] text-[#638099]'
                        : 'bg-[#38c6ff] hover:bg-[#1ab8fa] text-[#05334d]'
                  }`}
                  title="Activar Turbo (Espacio / Shift)"
                >
                  ⚡ {kartRaceHud.p1TurboCd > 0 ? `${kartRaceHud.p1TurboCd}s` : 'Turbo'}
                </button>
              </div>
            ) : manzanotasHud.active ? (
              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      manzanotasAimToggleRef.current = true;
                    }}
                    className={`min-h-[46px] px-3 border-2 border-white shadow-[3px_3px_0_rgba(160,30,50,0.45)] font-pixel text-[11px] active:scale-95 transition-transform ${
                      manzanotasHud.aimFps
                        ? 'bg-[#ff2b4a] text-white'
                        : 'bg-[#ffe4e8] hover:bg-[#ffcfd6] text-[#7a0e1d]'
                    }`}
                    title="Mira en primera persona"
                  >
                    🎯 {manzanotasHud.aimFps ? 'Mira ON' : 'Mira'}
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      manzanotasSprintQueueRef.current = true;
                    }}
                    className={`min-h-[46px] px-3 border-2 border-white shadow-[3px_3px_0_rgba(30,120,180,0.45)] font-pixel text-[11px] active:scale-95 transition-transform ${
                      (manzanotasHud.sprintLeft || 0) > 0
                        ? 'bg-[#ffe666] text-[#593d00]'
                        : 'bg-[#7bd5ff] hover:bg-[#5ec8fa] text-[#093e5c]'
                    }`}
                    title="Correr rápido por 10 segundos"
                  >
                    🏃 {(manzanotasHud.sprintLeft || 0) > 0 ? `${manzanotasHud.sprintLeft}s` : 'Correr'}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      manzanotasShieldToggleRef.current = true;
                    }}
                    className={`min-h-[52px] px-3.5 border-2 border-white shadow-[3px_3px_0_rgba(130,80,15,0.45)] font-pixel text-xs active:scale-95 transition-transform ${
                      manzanotasHud.shieldActive
                        ? 'bg-[#e6b43c] text-[#3b2100]'
                        : 'bg-[#d9a441] hover:bg-[#c8912e] text-white'
                    }`}
                    title="Escudo Espartano anti-manzanas"
                  >
                    🛡️ {manzanotasHud.shieldActive ? 'Escudo ON' : 'Escudo'}
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      manzanotasThrowQueueRef.current.push({ isP1: true });
                    }}
                    disabled={manzanotasHud.throwCd > 0}
                    className={`min-h-[52px] px-3.5 border-2 border-white shadow-[3px_3px_0_rgba(196,42,72,0.45)] font-pixel text-xs active:scale-95 transition-transform ${
                      manzanotasHud.throwCd > 0
                        ? 'bg-[#f7d4dc] text-[#9c6371]'
                        : 'bg-[#ff4d6d] hover:bg-[#e63354] text-white'
                    }`}
                    title="Lanzar Manzanota explosiva"
                  >
                    🍎 {manzanotasHud.throwCd > 0 ? `${manzanotasHud.throwCd}s` : 'Manzanota'}
                  </button>
                </div>
              </div>
            ) : duelHud.active ? (
              <div className="flex flex-col items-end gap-1.5">
                {duelHud.spectating && (
                  <div className="px-2.5 py-1 bg-[#1e293b]/95 border-2 border-[#f87171] text-[#fecaca] font-pixel text-[10px] shadow-sm">
                    🚔 Espectador en Azotea · ¡Acaricia al perro!
                  </div>
                )}
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {duelHud.nearRoofDog && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        duelPetDogQueueRef.current = true;
                      }}
                      className="min-h-[50px] px-3.5 bg-[#fde047] hover:bg-[#facc15] border-2 border-white shadow-[3px_3px_0_rgba(161,98,7,0.5)] font-pixel text-xs text-[#451a03] active:scale-95 transition-transform"
                      title="Acariciar perrito en la azotea (Tecla E)"
                    >
                      🐾 Acariciar Perro
                    </button>
                  )}
                  {!duelHud.p1Arrested && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        duelStinkyQueueRef.current.push({ isP1: true });
                      }}
                      disabled={duelHud.p1StinkyAmmo <= 0}
                      className={`min-h-[50px] px-3 border-2 border-white shadow-[3px_3px_0_rgba(63,98,18,0.45)] font-pixel text-xs active:scale-95 transition-transform ${
                        duelHud.p1StinkyAmmo > 0
                          ? 'bg-[#84cc16] hover:bg-[#65a30d] text-[#1a2e05]'
                          : 'bg-[#e4e9dc] text-[#7a8270]'
                      }`}
                      title="Lanzar Tomate Apestoso para ralentizar 2s (Tecla Q)"
                    >
                      🤢 Apestoso ({duelHud.p1StinkyAmmo})
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {!duelHud.p1Arrested && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        punchQueuedRef.current = true;
                      }}
                      className="min-h-[52px] px-4 bg-[#f59e0b] hover:bg-[#d97706] border-2 border-white shadow-[3px_3px_0_rgba(146,64,14,0.5)] font-pixel text-xs text-white active:scale-95 transition-transform"
                      title="Romper Ventana con tu arma (Tecla F)"
                    >
                      {WINDOW_DUEL_WEAPONS.find((w) => w.id === duelHud.weapon)?.emoji || '🔨'} Romper
                    </button>
                  )}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      jumpQueuedRef.current = true;
                    }}
                    className="min-h-[52px] min-w-[78px] px-4 bg-[#f6b3ce] hover:bg-[#f29ec1] border-2 border-white shadow-[3px_3px_0_rgba(217,108,152,0.45)] font-pixel text-sm text-white active:scale-95 transition-transform"
                  >
                    Saltar
                  </button>
                </div>
              </div>
            ) : tagHud.active ? (
              <div className="flex items-center gap-2">
                {tagHud.p1IsIt ? (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      tagHandQueueRef.current.push({ isP1: true });
                    }}
                    disabled={tagHud.p1HandCd > 0}
                    className={`min-h-[52px] px-3.5 border-2 border-white shadow-[3px_3px_0_rgba(180,25,115,0.45)] font-pixel text-xs active:scale-95 transition-transform ${
                      tagHud.p1HandCd > 0
                        ? 'bg-[#f5d5e6] text-[#9c5a7a]'
                        : 'bg-[#ff4fa0] hover:bg-[#e63386] text-white'
                    }`}
                    title="Estirar Manota que jala y frena 1s (Tecla Q / F / Shift)"
                  >
                    🖐️ {tagHud.p1HandCd > 0 ? `${tagHud.p1HandCd}s` : 'Manota'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      tagDashQueueRef.current.push({ isP1: true });
                    }}
                    disabled={tagHud.p1DashCd > 0}
                    className={`min-h-[52px] px-3.5 border-2 border-white shadow-[3px_3px_0_rgba(25,105,175,0.45)] font-pixel text-xs active:scale-95 transition-transform ${
                      tagHud.p1DashActive
                        ? 'bg-[#ffe666] text-[#593d00]'
                        : tagHud.p1DashCd > 0
                          ? 'bg-[#cfe3f2] text-[#638099]'
                          : 'bg-[#38c6ff] hover:bg-[#1ab8fa] text-[#05334d]'
                    }`}
                    title="Acelerar 2s cada 15s (Tecla Q / Shift)"
                  >
                    ⚡ {tagHud.p1DashActive ? '¡Turbo!' : tagHud.p1DashCd > 0 ? `${tagHud.p1DashCd}s` : 'Acelerar'}
                  </button>
                )}

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    jumpQueuedRef.current = true;
                    if (powerUpHud.cloudFloat > 0 || (healthHud.cloudActive && healthHud.cloudFuel > 0)) cloudHoldRef.current = true;
                  }}
                  onPointerUp={() => {
                    cloudHoldRef.current = false;
                  }}
                  onPointerCancel={() => {
                    cloudHoldRef.current = false;
                  }}
                  onPointerLeave={() => {
                    cloudHoldRef.current = false;
                  }}
                  className="min-h-[52px] min-w-[78px] px-4 bg-[#f6b3ce] hover:bg-[#f29ec1] border-2 border-white shadow-[3px_3px_0_rgba(217,108,152,0.45)] font-pixel text-sm text-white active:scale-95 transition-transform"
                >
                  {powerUpHud.cloudFloat > 0 || (healthHud.cloudActive && healthHud.cloudFuel > 0) ? '☁️ Flotar' : 'Saltar'}
                </button>
              </div>
            ) : tomatoSoccerHud.active ? (
              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      soccerStealQueueRef.current.push({ isP1: true });
                    }}
                    disabled={tomatoSoccerHud.p1StealCd > 0}
                    className={`min-h-[42px] px-2.5 border-2 border-white shadow-[3px_3px_0_rgba(145,80,10,0.45)] font-pixel text-[10px] active:scale-95 transition-transform ${
                      tomatoSoccerHud.p1StealCd > 0
                        ? 'bg-[#e6decb] text-[#7a7160]'
                        : 'bg-[#ffbe3b] hover:bg-[#f0ad26] text-[#4a2b00]'
                    }`}
                    title="Quitar el balón al rival (Tecla E)"
                  >
                    🦶 {tomatoSoccerHud.p1StealCd > 0 ? `${tomatoSoccerHud.p1StealCd}s` : 'Quitar'}
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      soccerSlideQueueRef.current.push({ isP1: true });
                    }}
                    disabled={tomatoSoccerHud.p1SlideCd > 0}
                    className={`min-h-[42px] px-2.5 border-2 border-white shadow-[3px_3px_0_rgba(120,40,145,0.45)] font-pixel text-[10px] active:scale-95 transition-transform ${
                      tomatoSoccerHud.p1SlideActive
                        ? 'bg-[#ffe666] text-[#593d00]'
                        : tomatoSoccerHud.p1SlideCd > 0
                          ? 'bg-[#e2d4eb] text-[#756480]'
                          : 'bg-[#b35cff] hover:bg-[#9c3df0] text-white'
                    }`}
                    title="Hacer barrida (Tecla R)"
                  >
                    💥 {tomatoSoccerHud.p1SlideActive ? '¡Barrida!' : tomatoSoccerHud.p1SlideCd > 0 ? `${tomatoSoccerHud.p1SlideCd}s` : 'Barrida'}
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      soccerSprintQueueRef.current.push({ isP1: true });
                    }}
                    disabled={tomatoSoccerHud.p1SprintCd > 0}
                    className={`min-h-[46px] px-3 border-2 border-white shadow-[3px_3px_0_rgba(25,105,175,0.45)] font-pixel text-[11px] active:scale-95 transition-transform ${
                      tomatoSoccerHud.p1SprintActive
                        ? 'bg-[#ffe666] text-[#593d00]'
                        : tomatoSoccerHud.p1SprintCd > 0
                          ? 'bg-[#cfe3f2] text-[#638099]'
                          : 'bg-[#38c6ff] hover:bg-[#1ab8fa] text-[#05334d]'
                    }`}
                    title="Correr más rápido (Shift)"
                  >
                    ⚡ {tomatoSoccerHud.p1SprintActive ? '¡Corriendo!' : tomatoSoccerHud.p1SprintCd > 0 ? `${tomatoSoccerHud.p1SprintCd}s` : 'Correr'}
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      soccerPassQueueRef.current.push({ isP1: true });
                    }}
                    className="min-h-[46px] px-3 bg-[#72e695] hover:bg-[#52d97b] border-2 border-white shadow-[3px_3px_0_rgba(28,125,58,0.45)] font-pixel text-[11px] text-[#0c471e] active:scale-95 transition-transform"
                    title="Pase Cruzado al compañero (Tecla Q)"
                  >
                    🎯 Pase Cruzado
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      soccerShootQueueRef.current.push({ isP1: true });
                    }}
                    className={`min-h-[52px] px-3.5 border-2 border-white shadow-[3px_3px_0_rgba(180,25,38,0.45)] font-pixel text-xs active:scale-95 transition-transform ${
                      (tomatoSoccerHud.p1Team === 'A' ? tomatoSoccerHud.ultimateA : tomatoSoccerHud.ultimateB)
                        ? 'bg-[#ff4fb8] hover:bg-[#e635a0] text-white'
                        : 'bg-[#ef3040] hover:bg-[#d91e2e] text-white'
                    }`}
                    title="Tiro Directo a portería (Tecla F)"
                  >
                    🍅 {(tomatoSoccerHud.p1Team === 'A' ? tomatoSoccerHud.ultimateA : tomatoSoccerHud.ultimateB) ? 'Tiro x2 🌈' : 'Tiro Directo'}
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      jumpQueuedRef.current = true;
                    }}
                    className="min-h-[52px] min-w-[78px] px-4 bg-[#f6b3ce] hover:bg-[#f29ec1] border-2 border-white shadow-[3px_3px_0_rgba(217,108,152,0.45)] font-pixel text-sm text-white active:scale-95 transition-transform"
                  >
                    Saltar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {economy.equipped.starWand && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      wandSheepSpellQueuedRef.current = true;
                    }}
                    className={`min-h-[52px] px-3 border-2 border-white shadow-[3px_3px_0_rgba(120,60,180,0.45)] font-pixel text-xs flex items-center gap-1 active:scale-95 transition-transform ${
                      wandSheepCdHud > 0
                        ? 'bg-[#d8cce8] text-[#534266]'
                        : 'bg-[#fff2a6] hover:bg-[#ffe86b] text-[#5b3b00]'
                    }`}
                    title="Varita Mágica: convierte en borrego lindo y peludo (recarga 10 min)"
                    aria-label="Convertir en borrego"
                  >
                    <span>🐑</span>
                    <span>
                      {wandSheepCdHud > 0
                        ? `${Math.floor(wandSheepCdHud / 60)}:${String(wandSheepCdHud % 60).padStart(2, '0')}`
                        : 'Borrego'}
                    </span>
                  </button>
                )}
                {miniScreamHud.active && miniScreamHud.playerIsScream && (
                  <>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        screamPisotonQueueRef.current = true;
                      }}
                      className={`min-h-[52px] px-3 border-2 border-white shadow-[3px_3px_0_rgba(120,0,20,0.55)] font-pixel text-xs active:scale-95 transition-transform ${
                        miniScreamHud.pisotonPhase === 'stuck'
                          ? 'bg-[#6b5a5e] text-[#ffd6dc]'
                          : miniScreamHud.pisotonCd > 0 || miniScreamHud.mimicActive
                            ? 'bg-[#543b42] text-[#e0c8cc]'
                            : 'bg-[#d9142f] hover:bg-[#b50e25] text-white'
                      }`}
                    >
                      {miniScreamHud.pisotonPhase === 'stuck'
                        ? 'Atorado'
                        : miniScreamHud.pisotonCd > 0
                          ? `Pisotón ${miniScreamHud.pisotonCd}s`
                          : '🦶 Pisotón'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        screamMimicQueueRef.current = true;
                      }}
                      className={`min-h-[52px] px-3 border-2 border-white shadow-[3px_3px_0_rgba(80,20,120,0.55)] font-pixel text-xs active:scale-95 transition-transform ${
                        miniScreamHud.mimicActive
                          ? 'bg-[#8f3bff] text-white'
                          : 'bg-[#36204f] hover:bg-[#4c2e70] text-[#eedcff]'
                      }`}
                    >
                      {miniScreamHud.mimicActive ? '🪞 Gigante' : '🪞 Mímica'}
                    </button>
                    {miniScreamHud.mimicActive && (
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          screamLeapQueueRef.current = true;
                        }}
                        className="min-h-[52px] px-3 bg-[#ff9f1c] hover:bg-[#e88a0c] border-2 border-white shadow-[3px_3px_0_rgba(150,70,0,0.5)] font-pixel text-xs text-[#3b1c00] active:scale-95 transition-transform"
                      >
                        {miniScreamHud.leapCd > 0 ? `Salto ${miniScreamHud.leapCd}s` : '🎭 Salto'}
                      </button>
                    )}
                  </>
                )}
                {miniScreamHud.active && !miniScreamHud.playerIsScream && (
                  <>
                    {miniScreamHud.stunCharges > 0 && (
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          screamUseStunQueueRef.current = true;
                        }}
                        className="min-h-[52px] px-3 bg-[#0ea5e9] hover:bg-[#0284c7] border-2 border-white shadow-[3px_3px_0_rgba(14,116,144,0.55)] font-pixel text-xs text-white active:scale-95 transition-transform"
                      >
                        ⚡ Paralizar ({miniScreamHud.stunCharges})
                      </button>
                    )}
                    {miniScreamHud.nearSparkle && (
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          screamSparkleDigQueueRef.current = true;
                        }}
                        className="min-h-[52px] px-3 bg-[#fde047] hover:bg-[#facc15] border-2 border-white shadow-[3px_3px_0_rgba(161,98,7,0.55)] font-pixel text-xs text-[#422006] active:scale-95 transition-transform"
                      >
                        ✨ Sacar Tomate
                      </button>
                    )}
                    {miniScreamHud.giantTomatoes > 0 && (
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          screamThrowTomatoQueueRef.current = true;
                        }}
                        className="min-h-[52px] px-3 bg-[#ef233c] hover:bg-[#d90429] border-2 border-white shadow-[3px_3px_0_rgba(140,0,20,0.55)] font-pixel text-xs text-white active:scale-95 transition-transform"
                      >
                        🍅 Tomate ({miniScreamHud.giantTomatoes})
                      </button>
                    )}
                  </>
                )}
                {inParkourHud && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      slapQueuedRef.current = true;
                    }}
                    disabled={slapCdHud > 0}
                    className={`min-h-[52px] px-3 border-2 border-white shadow-[3px_3px_0_rgba(180,35,95,0.45)] font-pixel text-xs active:scale-95 transition-transform ${
                      slapCdHud > 0
                        ? 'bg-[#f4d4e2] text-[#8d526b]'
                        : 'bg-[#ff5ca8] hover:bg-[#e84290] text-white'
                    }`}
                    title="Bofetada gigante (Tecla B)"
                  >
                    👋 {slapCdHud > 0 ? `${slapCdHud}s` : 'Bofetada'}
                  </button>
                )}
                {!(miniScreamHud.active && miniScreamHud.playerIsScream) && (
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
                )}

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    jumpQueuedRef.current = true;
                    if (powerUpHud.cloudFloat > 0 || (healthHud.cloudActive && healthHud.cloudFuel > 0)) cloudHoldRef.current = true;
                  }}
                  onPointerUp={() => {
                    cloudHoldRef.current = false;
                  }}
                  onPointerCancel={() => {
                    cloudHoldRef.current = false;
                  }}
                  onPointerLeave={() => {
                    cloudHoldRef.current = false;
                  }}
                  className={`min-h-[52px] min-w-[78px] px-4 border-2 border-white shadow-[3px_3px_0_rgba(217,108,152,0.45)] font-pixel text-sm active:scale-95 transition-transform ${
                    powerUpHud.cloudFloat > 0 || (healthHud.cloudActive && healthHud.cloudFuel > 0)
                      ? 'bg-[#6ecbff] hover:bg-[#4cbfff] text-[#05334d]'
                      : 'bg-[#f6b3ce] hover:bg-[#f29ec1] text-white'
                  }`}
                >
                  {powerUpHud.cloudFloat > 0 || (healthHud.cloudActive && healthHud.cloudFuel > 0) ? '☁️ Flotar' : ridingSeesaw ? 'Impulso' : 'Saltar'}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Split-Screen Controls (Left Half: J1 | Right Half: J2) */
        <div className="pointer-events-none absolute bottom-3 left-2 right-2 z-20 flex items-end justify-between gap-2">
          {/* J1 Side */}
          <div className="flex items-end gap-1.5 w-[48%]">
            <div
              onPointerDown={handleJoyDown}
              onPointerMove={handleJoyMove}
              onPointerUp={handleJoyUp}
              onPointerCancel={handleJoyUp}
              className="pointer-events-auto relative w-[74px] h-[74px] shrink-0 rounded-full bg-white/60 border-2 border-[#d94884] flex items-center justify-center touch-none"
              aria-label="Joystick Jugador 1"
            >
              <div
                style={{
                  transform: `translate(${joyKnob.x * 0.78}px, ${joyKnob.y * 0.78}px)`,
                }}
                className="w-8 h-8 rounded-full bg-[#f6b3ce] border-2 border-white"
              />
            </div>

            <div className="pointer-events-auto flex flex-col gap-1">
              {giantApples.p1 > 0 && (
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => handleEatGiantApple(true)}
                    className="min-h-[30px] px-1.5 bg-[#ffe0e5] border border-[#d6364d] font-pixel text-[9px] text-[#7a1120]"
                  >
                    🍎 Comer ({giantApples.p1})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleThrowGiantApple(true)}
                    className="min-h-[30px] px-1.5 bg-[#fff0c7] border border-[#d48b1c] font-pixel text-[9px] text-[#694204]"
                  >
                    ☄️ Lanzar
                  </button>
                </div>
              )}
              {nearbyDuelTarget &&
                !duelHud.active &&
                !manzanotasHud.active &&
                !jumpRopeHud.active &&
                !kartRaceHud.active &&
                !findRabbitHud.active &&
                !floorLavaHud.active &&
                !miniScreamHud.active &&
                !tagHud.active &&
                !tomatoSoccerHud.active && (
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.playClick(sfxEnabled, volume);
                    setTalkModalTarget(nearbyDuelTarget);
                  }}
                  className="min-h-[32px] px-2 bg-[#dff2ff] border-2 border-[#3d8fd1] font-pixel text-[9px] text-[#174875] whitespace-nowrap"
                >
                  💬 Hablar / Juegos
                </button>
              )}
              {findRabbitHud.active && findRabbitHud.nearP1 && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    rabbitClaimQueueRef.current.push({ isP1: true });
                  }}
                  className="min-h-[36px] px-2 bg-[#ffd76a] border-2 border-white font-pixel text-[10px] text-[#573402] whitespace-nowrap"
                >
                  🐰 ¡Atrapar Conejo!
                </button>
              )}
              {(isLying || inMirror) && !kartRaceHud.active && (
                <div className="flex gap-1">
                  {isLying && (
                    <button
                      type="button"
                      onClick={() => {
                        sleepToggleQueuedRef.current = true;
                      }}
                      className="min-h-[34px] px-2 bg-[#e6dbff] border-2 border-[#7b3fd9] font-pixel text-[10px] text-[#3b1578] whitespace-nowrap"
                    >
                      {isSleeping ? '☀️ Despertar' : '💤 Dormir'}
                    </button>
                  )}
                  {inMirror && (
                    <button
                      type="button"
                      onClick={() => {
                        mirrorPoseQueuedRef.current = true;
                      }}
                      className="min-h-[34px] px-2 bg-[#dff6ff] border-2 border-[#2a9fd6] font-pixel text-[10px] text-[#0b4c6e] whitespace-nowrap"
                    >
                      ✨ Posar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      standUpP1QueuedRef.current = true;
                    }}
                    className="min-h-[34px] px-2 bg-[#ffe678] border-2 border-[#d49e1c] font-pixel text-[10px] text-[#5e4104] whitespace-nowrap"
                  >
                    {inMirror ? 'Salir' : 'Pararse'}
                  </button>
                </div>
              )}
              {(nearbyInteractive || isSitting) && !isLying && !inMirror && !kartRaceHud.active && (
                <button
                  type="button"
                  onClick={() => {
                    interactRequestedRef.current = nearbyInteractive
                      ? nearbyInteractive.id
                      : 'NEAREST';
                  }}
                  className="min-h-[34px] px-2 bg-[#ffe678] border-2 border-[#d49e1c] font-pixel text-[10px] text-[#5e4104] whitespace-nowrap"
                >
                  {isSitting && !nearbyInteractive
                    ? 'Pararse'
                    : nearbyInteractive?.actionLabel}
                </button>
              )}
              {kartRaceHud.active ? (
                <div className="flex gap-1 flex-wrap">
                  {kartRaceHud.p1HasRotten && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        raceRottenQueueRef.current.push({ isP1: true });
                      }}
                      className="min-h-[38px] px-1.5 bg-[#65a30d] border-2 border-white font-pixel text-[10px] text-white"
                    >
                      🤢
                    </button>
                  )}
                  {(kartRaceHud.p1HasMissile || kartRaceHud.p1MissileActive) && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        raceMissileQueueRef.current.push({ isP1: true });
                      }}
                      disabled={!kartRaceHud.p1HasMissile || kartRaceHud.p1MissileActive}
                      className="min-h-[38px] px-1.5 bg-[#f97316] border-2 border-white font-pixel text-[10px] text-white"
                    >
                      🚀
                    </button>
                  )}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      raceShieldQueueRef.current.push({ isP1: true });
                    }}
                    disabled={kartRaceHud.p1Shields <= 0 || kartRaceHud.p1ShieldActive}
                    className={`min-h-[38px] px-1.5 border-2 border-white font-pixel text-[10px] ${
                      kartRaceHud.p1ShieldActive
                        ? 'bg-[#6ff2ff] text-[#053e4a]'
                        : kartRaceHud.p1Shields <= 0
                          ? 'bg-[#d5e4ea] text-[#6d8791]'
                          : 'bg-[#22b8cf] text-white'
                    }`}
                  >
                    🛡️ {kartRaceHud.p1ShieldActive ? 'ON' : kartRaceHud.p1Shields}
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      raceAppleQueueRef.current.push({ isP1: true });
                    }}
                    disabled={(!kartRaceHud.p1GiantPurple && kartRaceHud.p1Apples <= 0) || kartRaceHud.p1Spinning}
                    className={`min-h-[38px] px-2 border-2 border-white font-pixel text-[10px] ${
                      kartRaceHud.p1GiantPurple
                        ? 'bg-[#9b30ff] text-white'
                        : kartRaceHud.p1Apples <= 0
                          ? 'bg-[#e8cfd4] text-[#8a6d73]'
                          : 'bg-[#ef3040] text-white'
                    }`}
                  >
                    {kartRaceHud.p1GiantPurple ? '🟣 GIG' : `🍅 ${kartRaceHud.p1Apples}/3`}
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      raceTurboQueueRef.current.push({ isP1: true });
                    }}
                    disabled={kartRaceHud.p1TurboCd > 0 || kartRaceHud.p1Spinning}
                    className="min-h-[38px] px-2 bg-[#38c6ff] border-2 border-white font-pixel text-[10px] text-[#05334d]"
                  >
                    ⚡ {kartRaceHud.p1TurboCd > 0 ? `${kartRaceHud.p1TurboCd}s` : 'Turbo'}
                  </button>
                </div>
              ) : manzanotasHud.active ? (
                <div className="flex flex-col gap-1">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        manzanotasAimToggleRef.current = true;
                      }}
                      className={`min-h-[34px] px-2 border-2 border-white font-pixel text-[10px] ${
                        manzanotasHud.aimFps ? 'bg-[#ff2b4a] text-white' : 'bg-[#ffe4e8] text-[#7a0e1d]'
                      }`}
                    >
                      🎯 Mira
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        manzanotasSprintQueueRef.current = true;
                      }}
                      className={`min-h-[34px] px-2 border-2 border-white font-pixel text-[10px] ${
                        (manzanotasHud.sprintLeft || 0) > 0 ? 'bg-[#ffe666] text-[#593d00]' : 'bg-[#7bd5ff] text-[#093e5c]'
                      }`}
                    >
                      🏃 {(manzanotasHud.sprintLeft || 0) > 0 ? `${manzanotasHud.sprintLeft}s` : 'Correr'}
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        manzanotasShieldToggleRef.current = true;
                      }}
                      className={`min-h-[38px] px-2 border-2 border-white font-pixel text-[10px] ${
                        manzanotasHud.shieldActive ? 'bg-[#e6b43c] text-[#3b2100]' : 'bg-[#d9a441] text-white'
                      }`}
                    >
                      🛡️
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        manzanotasThrowQueueRef.current.push({ isP1: true });
                      }}
                      disabled={manzanotasHud.throwCd > 0}
                      className="min-h-[38px] px-2.5 bg-[#ff4d6d] border-2 border-white font-pixel text-[10px] text-white"
                    >
                      🍎
                    </button>
                  </div>
                </div>
              ) : tagHud.active ? (
                <div className="flex gap-1">
                  {tagHud.p1IsIt ? (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        tagHandQueueRef.current.push({ isP1: true });
                      }}
                      disabled={tagHud.p1HandCd > 0}
                      className={`min-h-[38px] px-2 border-2 border-white font-pixel text-[10px] ${
                        tagHud.p1HandCd > 0
                          ? 'bg-[#f5d5e6] text-[#9c5a7a]'
                          : 'bg-[#ff4fa0] text-white'
                      }`}
                    >
                      🖐️ {tagHud.p1HandCd > 0 ? `${tagHud.p1HandCd}s` : 'Manota'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        tagDashQueueRef.current.push({ isP1: true });
                      }}
                      disabled={tagHud.p1DashCd > 0}
                      className={`min-h-[38px] px-2 border-2 border-white font-pixel text-[10px] ${
                        tagHud.p1DashActive
                          ? 'bg-[#ffe666] text-[#593d00]'
                          : tagHud.p1DashCd > 0
                            ? 'bg-[#cfe3f2] text-[#638099]'
                            : 'bg-[#38c6ff] text-[#05334d]'
                      }`}
                    >
                      ⚡ {tagHud.p1DashActive ? 'Turbo' : tagHud.p1DashCd > 0 ? `${tagHud.p1DashCd}s` : 'Acelerar'}
                    </button>
                  )}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      jumpQueuedRef.current = true;
                    }}
                    className="min-h-[38px] px-2.5 bg-[#f6b3ce] border-2 border-white font-pixel text-[10px] text-white"
                  >
                    Saltar
                  </button>
                </div>
              ) : tomatoSoccerHud.active ? (
                <div className="flex flex-col gap-1">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        soccerStealQueueRef.current.push({ isP1: true });
                      }}
                      disabled={tomatoSoccerHud.p1StealCd > 0}
                      className={`min-h-[32px] px-2 border-2 border-white font-pixel text-[9px] ${
                        tomatoSoccerHud.p1StealCd > 0
                          ? 'bg-[#e6decb] text-[#7a7160]'
                          : 'bg-[#ffbe3b] text-[#4a2b00]'
                      }`}
                    >
                      🦶 {tomatoSoccerHud.p1StealCd > 0 ? `${tomatoSoccerHud.p1StealCd}s` : 'Quitar'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        soccerSlideQueueRef.current.push({ isP1: true });
                      }}
                      disabled={tomatoSoccerHud.p1SlideCd > 0}
                      className={`min-h-[32px] px-2 border-2 border-white font-pixel text-[9px] ${
                        tomatoSoccerHud.p1SlideActive
                          ? 'bg-[#ffe666] text-[#593d00]'
                          : tomatoSoccerHud.p1SlideCd > 0
                            ? 'bg-[#e2d4eb] text-[#756480]'
                            : 'bg-[#b35cff] text-white'
                      }`}
                    >
                      💥 {tomatoSoccerHud.p1SlideCd > 0 ? `${tomatoSoccerHud.p1SlideCd}s` : 'Barrida'}
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        soccerSprintQueueRef.current.push({ isP1: true });
                      }}
                      disabled={tomatoSoccerHud.p1SprintCd > 0}
                      className={`min-h-[34px] px-2 border-2 border-white font-pixel text-[10px] ${
                        tomatoSoccerHud.p1SprintActive
                          ? 'bg-[#ffe666] text-[#593d00]'
                          : tomatoSoccerHud.p1SprintCd > 0
                            ? 'bg-[#cfe3f2] text-[#638099]'
                            : 'bg-[#38c6ff] text-[#05334d]'
                      }`}
                    >
                      ⚡ {tomatoSoccerHud.p1SprintCd > 0 ? `${tomatoSoccerHud.p1SprintCd}s` : 'Correr'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        soccerPassQueueRef.current.push({ isP1: true });
                      }}
                      className="min-h-[34px] px-2 bg-[#72e695] border-2 border-white font-pixel text-[10px] text-[#0c471e]"
                    >
                      🎯 Pase
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        soccerShootQueueRef.current.push({ isP1: true });
                      }}
                      className={`min-h-[38px] px-2 border-2 border-white font-pixel text-[10px] ${
                        tomatoSoccerHud.ultimateA
                          ? 'bg-[#ff4fb8] text-white'
                          : 'bg-[#ef3040] text-white'
                      }`}
                    >
                      🍅 {tomatoSoccerHud.ultimateA ? 'x2 🌈' : 'Tiro'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        jumpQueuedRef.current = true;
                      }}
                      className="min-h-[38px] px-2.5 bg-[#f6b3ce] border-2 border-white font-pixel text-[10px] text-white"
                    >
                      Saltar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-1">
                  {inParkourHud && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        slapQueuedRef.current = true;
                      }}
                      disabled={slapCdHud > 0}
                      className={`min-h-[38px] px-2 border-2 border-white font-pixel text-[10px] ${
                        slapCdHud > 0
                          ? 'bg-[#f4d4e2] text-[#8d526b]'
                          : 'bg-[#ff5ca8] text-white'
                      }`}
                    >
                      👋 {slapCdHud > 0 ? `${slapCdHud}s` : 'Bofetada'}
                    </button>
                  )}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      punchQueuedRef.current = true;
                    }}
                    className="min-h-[38px] px-2 bg-[#ffb499] border-2 border-white font-pixel text-[10px] text-[#5e210e]"
                  >
                    <Hammer className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      jumpQueuedRef.current = true;
                      if (powerUpHud.cloudFloat > 0 || (healthHud.cloudActive && healthHud.cloudFuel > 0)) cloudHoldRef.current = true;
                    }}
                    onPointerUp={() => {
                      cloudHoldRef.current = false;
                    }}
                    onPointerCancel={() => {
                      cloudHoldRef.current = false;
                    }}
                    onPointerLeave={() => {
                      cloudHoldRef.current = false;
                    }}
                    className={`min-h-[38px] px-2.5 border-2 border-white font-pixel text-[10px] ${
                      powerUpHud.cloudFloat > 0 || (healthHud.cloudActive && healthHud.cloudFuel > 0)
                        ? 'bg-[#6ecbff] text-[#05334d]'
                        : 'bg-[#f6b3ce] text-white'
                    }`}
                  >
                    {powerUpHud.cloudFloat > 0 || (healthHud.cloudActive && healthHud.cloudFuel > 0) ? '☁️ Flotar' : ridingSeesaw ? 'Impulso' : 'Saltar'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* J2 Side */}
          <div className="flex items-end justify-end gap-1.5 w-[48%]">
            <div className="pointer-events-auto flex flex-col items-end gap-1">
              {giantApples.p2 > 0 && (
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => handleEatGiantApple(false)}
                    className="min-h-[30px] px-1.5 bg-[#ffe0e5] border border-[#d6364d] font-pixel text-[9px] text-[#7a1120]"
                  >
                    🍎 Comer ({giantApples.p2})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleThrowGiantApple(false)}
                    className="min-h-[30px] px-1.5 bg-[#fff0c7] border border-[#d48b1c] font-pixel text-[9px] text-[#694204]"
                  >
                    ☄️ Lanzar
                  </button>
                </div>
              )}
              {findRabbitHud.active && findRabbitHud.nearP2 && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    rabbitClaimQueueRef.current.push({ isP1: false });
                  }}
                  className="min-h-[36px] px-2 bg-[#ffd76a] border-2 border-white font-pixel text-[10px] text-[#573402] whitespace-nowrap"
                >
                  🐰 ¡Atrapar Conejo!
                </button>
              )}
              {(isLyingP2 || inMirrorP2) && !kartRaceHud.active && (
                <div className="flex gap-1">
                  {isLyingP2 && (
                    <button
                      type="button"
                      onClick={() => {
                        sleepToggle2QueuedRef.current = true;
                      }}
                      className="min-h-[34px] px-2 bg-[#e6dbff] border-2 border-[#7b3fd9] font-pixel text-[10px] text-[#3b1578] whitespace-nowrap"
                    >
                      {isSleepingP2 ? '☀️ Despertar' : '💤 Dormir'}
                    </button>
                  )}
                  {inMirrorP2 && (
                    <button
                      type="button"
                      onClick={() => {
                        mirrorPose2QueuedRef.current = true;
                      }}
                      className="min-h-[34px] px-2 bg-[#dff6ff] border-2 border-[#2a9fd6] font-pixel text-[10px] text-[#0b4c6e] whitespace-nowrap"
                    >
                      ✨ Posar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (nearbyInteractiveP2) {
                        interact2RequestedRef.current = nearbyInteractiveP2.id;
                      } else {
                        interact2RequestedRef.current = 'NEAREST';
                      }
                    }}
                    className="min-h-[34px] px-2 bg-[#ffe678] border-2 border-[#d49e1c] font-pixel text-[10px] text-[#5e4104] whitespace-nowrap"
                  >
                    {inMirrorP2 ? 'Salir' : 'Pararse'}
                  </button>
                </div>
              )}
              {(nearbyInteractiveP2 || isSittingP2) && !isLyingP2 && !inMirrorP2 && !kartRaceHud.active && (
                <button
                  type="button"
                  onClick={() => {
                    interact2RequestedRef.current = nearbyInteractiveP2
                      ? nearbyInteractiveP2.id
                      : 'NEAREST';
                  }}
                  className="min-h-[34px] px-2 bg-[#ffe678] border-2 border-[#d49e1c] font-pixel text-[10px] text-[#5e4104] whitespace-nowrap"
                >
                  {isSittingP2 && !nearbyInteractiveP2
                    ? 'Pararse'
                    : nearbyInteractiveP2?.actionLabel}
                </button>
              )}
              {kartRaceHud.active ? (
                <div className="flex gap-1 flex-wrap justify-end">
                  {kartRaceHud.p2HasRotten && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        raceRottenQueueRef.current.push({ isP1: false });
                      }}
                      className="min-h-[38px] px-1.5 bg-[#65a30d] border-2 border-white font-pixel text-[10px] text-white"
                    >
                      🤢
                    </button>
                  )}
                  {(kartRaceHud.p2HasMissile || kartRaceHud.p2MissileActive) && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        raceMissileQueueRef.current.push({ isP1: false });
                      }}
                      disabled={!kartRaceHud.p2HasMissile || kartRaceHud.p2MissileActive}
                      className="min-h-[38px] px-1.5 bg-[#f97316] border-2 border-white font-pixel text-[10px] text-white"
                    >
                      🚀
                    </button>
                  )}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      raceShieldQueueRef.current.push({ isP1: false });
                    }}
                    disabled={kartRaceHud.p2Shields <= 0 || kartRaceHud.p2ShieldActive}
                    className={`min-h-[38px] px-1.5 border-2 border-white font-pixel text-[10px] ${
                      kartRaceHud.p2ShieldActive
                        ? 'bg-[#6ff2ff] text-[#053e4a]'
                        : kartRaceHud.p2Shields <= 0
                          ? 'bg-[#d5e4ea] text-[#6d8791]'
                          : 'bg-[#22b8cf] text-white'
                    }`}
                  >
                    🛡️ {kartRaceHud.p2ShieldActive ? 'ON' : kartRaceHud.p2Shields}
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      raceAppleQueueRef.current.push({ isP1: false });
                    }}
                    disabled={(!kartRaceHud.p2GiantPurple && kartRaceHud.p2Apples <= 0) || kartRaceHud.p2Spinning}
                    className={`min-h-[38px] px-2 border-2 border-white font-pixel text-[10px] ${
                      kartRaceHud.p2GiantPurple
                        ? 'bg-[#9b30ff] text-white'
                        : kartRaceHud.p2Apples <= 0
                          ? 'bg-[#e8cfd4] text-[#8a6d73]'
                          : 'bg-[#ef3040] text-white'
                    }`}
                  >
                    {kartRaceHud.p2GiantPurple ? '🟣 GIG' : `🍅 ${kartRaceHud.p2Apples}/3`}
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      raceTurboQueueRef.current.push({ isP1: false });
                    }}
                    disabled={kartRaceHud.p2TurboCd > 0 || kartRaceHud.p2Spinning}
                    className="min-h-[38px] px-2 bg-[#38c6ff] border-2 border-white font-pixel text-[10px] text-[#05334d]"
                  >
                    ⚡ {kartRaceHud.p2TurboCd > 0 ? `${kartRaceHud.p2TurboCd}s` : 'Turbo'}
                  </button>
                </div>
              ) : manzanotasHud.active ? (
                <div className="flex flex-col items-end gap-1">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        manzanotasAimToggleRef.current = true;
                      }}
                      className="min-h-[34px] px-2 bg-[#ffe4e8] border-2 border-white font-pixel text-[10px] text-[#7a0e1d]"
                    >
                      🎯 Mira
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        manzanotasSprintQueueRef.current = true;
                      }}
                      className="min-h-[34px] px-2 bg-[#7bd5ff] border-2 border-white font-pixel text-[10px] text-[#093e5c]"
                    >
                      🏃 Correr
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        manzanotasShieldToggleRef.current = true;
                      }}
                      className="min-h-[38px] px-2 bg-[#d9a441] border-2 border-white font-pixel text-[10px] text-white"
                    >
                      🛡️
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        manzanotasThrowQueueRef.current.push({ isP1: false });
                      }}
                      disabled={manzanotasHud.p2ThrowCd > 0}
                      className="min-h-[38px] px-2.5 bg-[#ff4d6d] border-2 border-white font-pixel text-[10px] text-white"
                    >
                      🍎
                    </button>
                  </div>
                </div>
              ) : tagHud.active ? (
                <div className="flex gap-1">
                  {!tagHud.p1IsIt ? (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        tagHandQueueRef.current.push({ isP1: false });
                      }}
                      disabled={tagHud.p2HandCd > 0}
                      className={`min-h-[38px] px-2 border-2 border-white font-pixel text-[10px] ${
                        tagHud.p2HandCd > 0
                          ? 'bg-[#f5d5e6] text-[#9c5a7a]'
                          : 'bg-[#ff4fa0] text-white'
                      }`}
                    >
                      🖐️ {tagHud.p2HandCd > 0 ? `${tagHud.p2HandCd}s` : 'Manota'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        tagDashQueueRef.current.push({ isP1: false });
                      }}
                      disabled={tagHud.p2DashCd > 0}
                      className={`min-h-[38px] px-2 border-2 border-white font-pixel text-[10px] ${
                        tagHud.p2DashActive
                          ? 'bg-[#ffe666] text-[#593d00]'
                          : tagHud.p2DashCd > 0
                            ? 'bg-[#cfe3f2] text-[#638099]'
                            : 'bg-[#38c6ff] text-[#05334d]'
                      }`}
                    >
                      ⚡ {tagHud.p2DashActive ? 'Turbo' : tagHud.p2DashCd > 0 ? `${tagHud.p2DashCd}s` : 'Acelerar'}
                    </button>
                  )}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      jump2QueuedRef.current = true;
                    }}
                    className="min-h-[38px] px-2.5 bg-[#66c78d] border-2 border-white font-pixel text-[10px] text-white"
                  >
                    Saltar
                  </button>
                </div>
              ) : tomatoSoccerHud.active ? (
                <div className="flex flex-col items-end gap-1">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        soccerStealQueueRef.current.push({ isP1: false });
                      }}
                      disabled={tomatoSoccerHud.p2StealCd > 0}
                      className={`min-h-[32px] px-2 border-2 border-white font-pixel text-[9px] ${
                        tomatoSoccerHud.p2StealCd > 0
                          ? 'bg-[#e6decb] text-[#7a7160]'
                          : 'bg-[#ffbe3b] text-[#4a2b00]'
                      }`}
                    >
                      🦶 {tomatoSoccerHud.p2StealCd > 0 ? `${tomatoSoccerHud.p2StealCd}s` : 'Quitar'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        soccerSlideQueueRef.current.push({ isP1: false });
                      }}
                      disabled={tomatoSoccerHud.p2SlideCd > 0}
                      className={`min-h-[32px] px-2 border-2 border-white font-pixel text-[9px] ${
                        tomatoSoccerHud.p2SlideActive
                          ? 'bg-[#ffe666] text-[#593d00]'
                          : tomatoSoccerHud.p2SlideCd > 0
                            ? 'bg-[#e2d4eb] text-[#756480]'
                            : 'bg-[#b35cff] text-white'
                      }`}
                    >
                      💥 {tomatoSoccerHud.p2SlideCd > 0 ? `${tomatoSoccerHud.p2SlideCd}s` : 'Barrida'}
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        soccerSprintQueueRef.current.push({ isP1: false });
                      }}
                      disabled={tomatoSoccerHud.p2SprintCd > 0}
                      className={`min-h-[34px] px-2 border-2 border-white font-pixel text-[10px] ${
                        tomatoSoccerHud.p2SprintActive
                          ? 'bg-[#ffe666] text-[#593d00]'
                          : tomatoSoccerHud.p2SprintCd > 0
                            ? 'bg-[#cfe3f2] text-[#638099]'
                            : 'bg-[#38c6ff] text-[#05334d]'
                      }`}
                    >
                      ⚡ {tomatoSoccerHud.p2SprintCd > 0 ? `${tomatoSoccerHud.p2SprintCd}s` : 'Correr'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        soccerPassQueueRef.current.push({ isP1: false });
                      }}
                      className="min-h-[34px] px-2 bg-[#72e695] border-2 border-white font-pixel text-[10px] text-[#0c471e]"
                    >
                      🎯 Pase
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        soccerShootQueueRef.current.push({ isP1: false });
                      }}
                      className={`min-h-[38px] px-2 border-2 border-white font-pixel text-[10px] ${
                        tomatoSoccerHud.ultimateB
                          ? 'bg-[#ff4fb8] text-white'
                          : 'bg-[#ef3040] text-white'
                      }`}
                    >
                      🍅 {tomatoSoccerHud.ultimateB ? 'x2 🌈' : 'Tiro'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        jump2QueuedRef.current = true;
                      }}
                      className="min-h-[38px] px-2.5 bg-[#66c78d] border-2 border-white font-pixel text-[10px] text-white"
                    >
                      Saltar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-1">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      punch2QueuedRef.current = true;
                    }}
                    className="min-h-[38px] px-2 bg-[#ffb499] border-2 border-white font-pixel text-[10px] text-[#5e210e]"
                  >
                    <Hammer className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      jump2QueuedRef.current = true;
                      if (powerUpHud.cloudFloat > 0) cloudHoldP2Ref.current = true;
                    }}
                    onPointerUp={() => {
                      cloudHoldP2Ref.current = false;
                    }}
                    onPointerCancel={() => {
                      cloudHoldP2Ref.current = false;
                    }}
                    onPointerLeave={() => {
                      cloudHoldP2Ref.current = false;
                    }}
                    className={`min-h-[38px] px-2.5 border-2 border-white font-pixel text-[10px] ${
                      powerUpHud.cloudFloat > 0
                        ? 'bg-[#6ecbff] text-[#05334d]'
                        : 'bg-[#66c78d] text-white'
                    }`}
                  >
                    {powerUpHud.cloudFloat > 0 ? '☁️ Flotar' : ridingSeesawP2 ? 'Impulso' : 'Saltar'}
                  </button>
                </div>
              )}
            </div>

            <div
              onPointerDown={handleJoy2Down}
              onPointerMove={handleJoy2Move}
              onPointerUp={handleJoy2Up}
              onPointerCancel={handleJoy2Up}
              className="pointer-events-auto relative w-[74px] h-[74px] shrink-0 rounded-full bg-white/60 border-2 border-[#2d9957] flex items-center justify-center touch-none"
              aria-label="Joystick Jugador 2"
            >
              <div
                style={{
                  transform: `translate(${joy2Knob.x * 0.78}px, ${joy2Knob.y * 0.78}px)`,
                }}
                className="w-8 h-8 rounded-full bg-[#8ee8ad] border-2 border-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* Interactive Campus Map Overlay */}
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

            <div className="relative w-full aspect-[4/3] bg-[#0e1a2e] border border-[#2c4a7a] overflow-hidden">
              <span className="absolute top-1 left-1/2 -translate-x-1/2 font-body text-[10px] text-[#ff8787] font-semibold">
                Av. del Sol
              </span>
              <span className="absolute left-1 top-1/2 -translate-y-1/2 -rotate-90 font-body text-[10px] text-[#9ec4f5]">
                Vía Láctea
              </span>
              <span className="absolute bottom-1 left-1/2 -translate-x-1/2 font-body text-[10px] text-[#9ec4f5]">
                Diamante
              </span>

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
                      if (lockedClassRoom) {
                        showToast('Aprueba la clase primero para salir del salón');
                        return;
                      }
                      if (detentionHud.active && detentionHud.secondsLeft > 0) {
                        showToast('No puedes teletransportarte en detención');
                        return;
                      }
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
                    className={`absolute border text-[9px] text-white font-body leading-tight flex items-center justify-center p-0.5 text-center transition-colors ${
                      b.kind === 'detention'
                        ? 'bg-[#6b263c] hover:bg-[#87324d] border-[#f08aa6]'
                        : 'bg-[#223d6b] hover:bg-[#355a96] border-[#6ea2e8]'
                    }`}
                  >
                    {b.name}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  if (lockedClassRoom) {
                    showToast('Aprueba la clase primero para salir del salón');
                    return;
                  }
                  if (detentionHud.active && detentionHud.secondsLeft > 0) {
                    showToast('No puedes teletransportarte en detención');
                    return;
                  }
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

              <button
                type="button"
                onClick={() => {
                  if (lockedClassRoom) {
                    showToast('Aprueba la clase primero para salir del salón');
                    return;
                  }
                  if (detentionHud.active && detentionHud.secondsLeft > 0) {
                    showToast('No puedes teletransportarte en detención');
                    return;
                  }
                  teleportQueueRef.current = {
                    x: SHOP_POSITION.x,
                    z: SHOP_POSITION.z + 10.5,
                  };
                  setMapOpen(false);
                  showToast('🏪 ¡Llegaste al OXXO fuera de la escuela!');
                }}
                style={{
                  left: '86%',
                  top: `${Math.max(12, Math.min(82, ((SHOP_POSITION.z + 84) / 168) * 100))}%`,
                  width: '12%',
                  height: '12%',
                }}
                className="absolute bg-[#d92128] hover:bg-[#ef333b] border-2 border-[#ffde00] text-[8px] font-bold text-[#ffde00] font-pixel leading-tight flex items-center justify-center p-0.5 text-center transition-colors shadow"
              >
                OXXO
              </button>

              <div
                style={{
                  left: `${Math.max(2, Math.min(98, ((playerMapPos.x + 108) / 216) * 100))}%`,
                  top: `${Math.max(2, Math.min(98, ((playerMapPos.z + 84) / 168) * 100))}%`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#ff7db8] border-2 border-white shadow"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (lockedClassRoom) {
                    showToast('Aprueba la clase primero para salir del salón');
                    return;
                  }
                  if (detentionHud.active && detentionHud.secondsLeft > 0) {
                    showToast('No puedes teletransportarte en detención');
                    return;
                  }
                  retroAudio.playStart(sfxEnabled, volume);
                  teleportQueueRef.current = {
                    x: RAINBOW_PARKOUR_ARENA.startX,
                    z: RAINBOW_PARKOUR_ARENA.startZ,
                  };
                  setMapOpen(false);
                  showToast('☁️ ¡Llegaste al Parkour Arcoíris!');
                }}
                className="min-h-[40px] px-2 bg-[#2b3f78] hover:bg-[#3a559e] border-2 border-[#7ad7ff] font-pixel text-[10px] text-white flex items-center justify-center gap-1"
              >
                ☁️ Parkour Arcoíris
              </button>
              <button
                type="button"
                onClick={() => {
                  if (lockedClassRoom) {
                    showToast('Aprueba la clase primero para salir del salón');
                    return;
                  }
                  if (detentionHud.active && detentionHud.secondsLeft > 0) {
                    showToast('No puedes teletransportarte en detención');
                    return;
                  }
                  retroAudio.playStart(sfxEnabled, volume);
                  setMapOpen(false);
                  if (isOnline && onlineClientRef.current) {
                    const snap = onlineClientRef.current.getSnapshotForGame();
                    const peers = snap.players.filter((p) => p.id !== snap.selfId);
                    if (peers.length > 0) {
                      onlineClientRef.current.sendSoccerInvite(peers[0].id);
                      showToast(`🍅 Invitación 2v2 enviada a ${peers[0].name}...`);
                    } else {
                      soccerStartQueueRef.current = {
                        isLocal: false,
                        isSolo: true,
                        opponentName: 'Equipo IA',
                      };
                    }
                  } else {
                    soccerStartQueueRef.current = {
                      isLocal: isLocalSplit,
                      isSolo: !isLocalSplit,
                      opponentName: isLocalSplit ? sessionConfig.p2Name : 'Equipo IA',
                    };
                  }
                }}
                className="min-h-[40px] px-2 bg-[#702a38] hover:bg-[#8f3648] border-2 border-[#ff9a52] font-pixel text-[10px] text-[#fff1e6] flex items-center justify-center gap-1"
              >
                🍅 Fútbol 2v2
              </button>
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

      {/* OXXO Convenience Store Modal (Food, Pets, Cloud, Backpack & Accessories) */}
      {shopOpen && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b2944]/75 p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Tienda OXXO"
        >
          <div className="w-full max-w-[410px] max-h-[88vh] flex flex-col bg-[#fffaf5] border-[3px] border-[#d92128] shadow-[6px_6px_0_rgba(160,20,25,0.45)] overflow-hidden">
            <div className="h-2.5 w-full flex">
              <div className="flex-1 bg-[#d92128]" />
              <div className="flex-1 bg-[#ffde00]" />
              <div className="flex-1 bg-[#d92128]" />
              <div className="flex-1 bg-[#ffde00]" />
            </div>

            <div className="flex items-center justify-between px-3.5 py-2.5 border-b-2 border-[#f2c9ca] bg-[#d92128]">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#ffde00]" />
                <span className="font-pixel text-sm text-[#ffde00] tracking-wide">
                  OXXO · Caja 1
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-white border-2 border-[#ffde00] font-pixel text-xs text-[#b8161d]">
                  ♡ {economy.coins}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.playBack(sfxEnabled, volume);
                    setShopOpen(false);
                  }}
                  className="min-h-[34px] min-w-[34px] bg-[#ffde00] text-[#8a0d12] border border-white flex items-center justify-center"
                  aria-label="Cerrar OXXO"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-3.5 py-2 bg-[#fff2cc] border-b border-[#ebd07f] flex items-center justify-between gap-2">
              <p className="font-body text-xs text-[#593300]">
                <strong className="text-[#c7161d]">Don Beto (OXXO):</strong> ¡Buenas! Pase a Caja 1, <span className="underline font-bold">Caja 2 está CERRADA</span>.
              </p>
            </div>

            <div className="flex gap-1 px-2.5 py-2 bg-[#ffe9e9] border-b border-[#f0c0c2] overflow-x-auto">
              {(
                [
                  { id: 'food', label: '🍔 Comida' },
                  { id: 'pets', label: '🐾 Mascotas' },
                  { id: 'cloud', label: '☁️ Nube' },
                  { id: 'accessories', label: '🎒 Mochila' },
                  { id: 'powerups', label: '⚡ Poderes' },
                ] as Array<{ id: ShopTabId; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    retroAudio.playClick(sfxEnabled, volume);
                    setShopTab(tab.id);
                  }}
                  className={`px-2 py-1.5 border-2 font-pixel text-[10px] whitespace-nowrap shrink-0 transition-colors ${
                    shopTab === tab.id
                      ? 'bg-[#d92128] border-[#7a0e12] text-[#ffde00]'
                      : 'bg-white border-[#e09ca0] text-[#802327]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {shopTab === 'food' &&
                OXXO_FOOD_CATALOG.map((food) => {
                  const canAfford = economy.coins >= food.price;
                  const ownedQty = economy.foodInventory[food.id] || 0;
                  return (
                    <div
                      key={food.id}
                      className="p-2.5 bg-white border-2 border-[#f2c4c6] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-base leading-none">{food.emoji}</span>
                          <span className="font-pixel text-xs text-[#9c1c21] truncate">
                            {food.name}
                          </span>
                          {ownedQty > 0 && (
                            <span className="px-1.5 py-0.5 bg-[#ffe9a8] font-pixel text-[9px] text-[#6b4800]">
                              x{ownedQty}
                            </span>
                          )}
                        </div>
                        <p className="font-body text-[11px] text-[#6b4c4d] mt-0.5 leading-snug">
                          {food.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBuyFood(food)}
                        disabled={!canAfford}
                        className={`min-h-[36px] px-2.5 border-2 font-pixel text-[11px] shrink-0 active:scale-95 transition-transform ${
                          canAfford
                            ? 'bg-[#ffde00] hover:bg-[#ffd000] border-[#b87b00] text-[#593400]'
                            : 'bg-[#f1edf4] border-[#d2c8db] text-[#9b8ea8] cursor-not-allowed'
                        }`}
                      >
                        ♡ {food.price}
                      </button>
                    </div>
                  );
                })}

              {shopTab === 'pets' &&
                PET_CATALOG.map((pet) => {
                  const isOwned = economy.ownedPets.includes(pet.id);
                  const isActive = economy.activePet === pet.id;
                  const canAfford = economy.coins >= pet.price;
                  return (
                    <div
                      key={pet.id}
                      className="p-3 bg-white border-2 border-[#f2c4c6] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xl leading-none">{pet.emoji}</span>
                            <span className="font-pixel text-xs text-[#9c1c21]">
                              {pet.name}
                            </span>
                          </div>
                          <p className="font-body text-[11px] text-[#6b4c4d] mt-1 leading-snug">
                            {pet.desc}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleBuyOrSelectPet(pet)}
                          disabled={!isOwned && !canAfford}
                          className={`min-h-[38px] px-3 border-2 font-pixel text-[11px] shrink-0 active:scale-95 transition-transform ${
                            isOwned
                              ? isActive
                                ? 'bg-[#8ee8ad] border-[#38a162] text-[#114a28]'
                                : 'bg-[#eef6ff] border-[#3d8fd1] text-[#174875]'
                              : canAfford
                                ? 'bg-[#ffde00] hover:bg-[#ffd000] border-[#b87b00] text-[#593400]'
                                : 'bg-[#f1edf4] border-[#d2c8db] text-[#9b8ea8] cursor-not-allowed'
                          }`}
                        >
                          {isOwned ? (isActive ? 'Activa ✓' : 'Elegir') : `♡ ${pet.price}`}
                        </button>
                      </div>
                    </div>
                  );
                })}

              {shopTab === 'cloud' && (
                <div className="p-3.5 bg-[#edf8ff] border-2 border-[#38b6ff] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-pixel text-xs text-[#0c4a73]">
                        ☁️ Nube Voladora (3 Minutos)
                      </p>
                      <p className="font-body text-[11px] text-[#22587d] mt-1 leading-snug">
                        ¡La misma nube del Parkour! Vuela y flota por todo el mapa. Su cuenta regresiva de 3 minutos <strong>solo corre mientras la estás usando</strong>.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-[11px] text-[#0c4a73]">
                      Tiempo guardado: {Math.floor(healthHud.cloudFuel / 60)}:
                      {String(healthHud.cloudFuel % 60).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={handleBuyShopCloud}
                      disabled={economy.coins < SHOP_CLOUD_PRICE}
                      className={`min-h-[38px] px-3 border-2 font-pixel text-[11px] shrink-0 active:scale-95 transition-transform ${
                        economy.coins >= SHOP_CLOUD_PRICE
                          ? 'bg-[#38b6ff] hover:bg-[#1aa8fc] border-[#0a5b8c] text-white'
                          : 'bg-[#f1edf4] border-[#d2c8db] text-[#9b8ea8] cursor-not-allowed'
                      }`}
                    >
                      Comprar ♡ {SHOP_CLOUD_PRICE}
                    </button>
                  </div>
                </div>
              )}

              {(shopTab === 'accessories' || shopTab === 'powerups') &&
                SHOP_CATALOG.filter((it) =>
                  shopTab === 'powerups' ? Boolean(it.durationSec) : !it.durationSec
                )
                  .sort((a, b) => (a.id === 'tomatoRainbowBackpack' ? -1 : b.id === 'tomatoRainbowBackpack' ? 1 : 0))
                  .map((item) => {
                    const isPowerUp = Boolean(item.durationSec);
                    const isOwned = !isPowerUp && economy.owned.includes(item.id);
                    const isEquipped = !isPowerUp && Boolean(economy.equipped[item.id]);
                    const canAfford = economy.coins >= item.price;
                    return (
                      <div
                        key={item.id}
                        className={`p-2.5 bg-white border-2 flex items-center justify-between gap-2 ${
                          item.id === 'tomatoRainbowBackpack'
                            ? 'border-[#ff6b35] bg-[#fff9f2]'
                            : 'border-[#f2c4da]'
                        }`}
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
                          {isPowerUp ? (
                            <button
                              type="button"
                              onClick={() => handleBuyItem(item)}
                              disabled={!canAfford}
                              className={`min-h-[36px] px-2.5 border-2 font-pixel text-[11px] active:scale-95 transition-transform ${
                                canAfford
                                  ? 'bg-[#b5f2ff] hover:bg-[#97e8fa] border-[#2e8eb8] text-[#0c4461]'
                                  : 'bg-[#f1edf4] border-[#d2c8db] text-[#9b8ea8] cursor-not-allowed'
                              }`}
                            >
                              Activar ♡{item.price}
                            </button>
                          ) : !isOwned ? (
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

            <div className="px-3.5 py-2.5 border-t-2 border-[#f2c9ca] bg-white flex items-center justify-between gap-2">
              <span className="font-body text-[11px] text-[#6b4c4d]">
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

      {/* Classroom Minigames Modal (Math, Drawing, English) */}
      <ClassroomMinigamesModal
        isOpen={classModalOpen && Boolean(lockedClassRoom)}
        subject={lockedClassRoom?.subject ?? null}
        roomName={lockedClassRoom?.roomName ?? 'Salón'}
        sfxEnabled={sfxEnabled}
        hapticsEnabled={hapticsEnabled}
        volume={volume}
        onMinimize={() => setClassModalOpen(false)}
        onFail={() => {
          setEconomy((prev) => ({
            ...prev,
            classesFailed: prev.classesFailed + 1,
          }));
        }}
        onPass={() => {
          if (lockedClassRoom) {
            justPassedRoomRef.current = lockedClassRoom.roomId;
          }
          lockedClassRef.current = null;
          setLockedClassRoom(null);
          setClassModalOpen(false);
          standUpP1QueuedRef.current = true;
          retroAudio.playCoin(sfxEnabled, volume);
          triggerAndroidHaptic(hapticsEnabled, 24);
          setEconomy((prev) => ({
            ...prev,
            coins: prev.coins + 10,
            classesPassed: prev.classesPassed + 1,
          }));
          showToast('¡Aprobaste la clase! +10 monedas corazón');
        }}
      />

      {/* Talk & Window-Breaking Duel Modal */}
      {talkModalTarget && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b2944]/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Hablar con jugador"
        >
          <div className="w-full max-w-[340px] max-h-[84vh] overflow-y-auto bg-[#fff9fc] border-[3px] border-[#3d8fd1] shadow-[6px_6px_0_rgba(30,90,150,0.4)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-sm text-[#174875]">
                💬 {talkModalTarget.name}
              </span>
              <button
                type="button"
                onClick={() => setTalkModalTarget(null)}
                className="min-h-[32px] min-w-[32px] bg-[#eef6ff] border border-[#8bc5f5] text-[#174875] flex items-center justify-center"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-body text-xs text-[#2e4866] leading-relaxed">
              &ldquo;¡Hola {sessionConfig.p1Name}! ¿Listo para explorar la escuela o hacer un reto divertido?&rdquo;
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playHeart(sfxEnabled, volume);
                  if (!talkModalTarget.isLocal) {
                    onlineClientRef.current?.sendChat('¡Hola! 👋');
                  }
                  showToast(`Saludaste a ${talkModalTarget.name} 💖`);
                  setTalkModalTarget(null);
                }}
                className="w-full min-h-[40px] px-3 bg-[#ffe8f2] hover:bg-[#ffd6e8] border-2 border-[#e68cb0] font-pixel text-xs text-[#a83b6d]"
              >
                👋 Saludar amigablemente
              </button>
              <button
                type="button"
                onClick={handleChallengeWindowDuel}
                className="w-full min-h-[48px] px-3 py-2 bg-[#ffe678] hover:bg-[#ffdf52] border-2 border-[#d48b1c] font-pixel text-xs text-[#5e3a04] leading-snug"
              >
                ⚔️ Duelo: Romper Ventanas (45s)
                <span className="block font-body text-[10px] font-semibold text-[#7a4f0a] mt-0.5">
                  ¡Sin que te vean los Prefectos! Premio: 🍎 Manzana Gigante
                </span>
              </button>
              <button
                type="button"
                onClick={handleChallengeManzanotas}
                className="w-full min-h-[48px] px-3 py-2 bg-[#ffdcf0] hover:bg-[#ffc6e6] border-2 border-[#d94884] font-pixel text-xs text-[#8f2957] leading-snug"
              >
                🍎 Lanzamiento de Manzanotas (10 pts)
                <span className="block font-body text-[10px] font-semibold text-[#943962] mt-0.5">
                  Estela arcoíris + Slash + Salto Lateral. ¡Primero en 10 golpes gana!
                </span>
              </button>
              <button
                type="button"
                onClick={handleChallengeJumpRope}
                className="w-full min-h-[48px] px-3 py-2 bg-[#1c2135] hover:bg-[#272f4a] border-2 border-[#ff385c] font-pixel text-xs text-[#ffdce5] leading-snug"
              >
                🌲 Salta la Cuerda · Bosque Oscuro
                <span className="block font-body text-[10px] font-semibold text-[#d2d9f2] mt-0.5">
                  Perrito siniestro acelera cada 5s. ¡Quien toque la cuerda pierde!
                </span>
              </button>
              <div className="p-2 bg-[#fff5f6] border-2 border-[#c81f37] space-y-1.5">
                <div className="grid grid-cols-3 gap-1">
                  {KART_TRACK_CHOICES.map((tOpt) => {
                    const active = selectedRaceTheme === tOpt.id;
                    return (
                      <button
                        key={tOpt.id}
                        type="button"
                        onClick={() => updateSelectedRaceTheme(tOpt.id)}
                        className={`px-1.5 py-1 border font-pixel text-[9px] leading-tight transition-all ${
                          active
                            ? 'bg-[#c81f37] border-[#780d1d] text-white'
                            : 'bg-white border-[#e69ca7] text-[#7a1e2b]'
                        }`}
                      >
                        {tOpt.emoji} {tOpt.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleChallengeKartRace}
                  className="w-full min-h-[44px] px-3 py-1.5 bg-[#ffe3e7] hover:bg-[#ffc9d1] border-2 border-[#c81f37] font-pixel text-xs text-[#8a1123] leading-snug"
                >
                  🏆💖 Carrera Bocas · Copa Corazón Arcoíris (3 Pistas)
                  <span className="block font-body text-[10px] font-semibold text-[#912838] mt-0.5">
                    3 pistas seguidas por copa. Quien más pistas gane se lleva la Copa Corazón Arcoíris.
                  </span>
                </button>
              </div>
              <button
                type="button"
                onClick={handleChallengeFindRabbit}
                className="w-full min-h-[48px] px-3 py-2 bg-[#fff0d4] hover:bg-[#ffe1ab] border-2 border-[#d98a26] font-pixel text-xs text-[#6e4106] leading-snug"
              >
                🐰 Encontrar el Conejo (3 pts)
                <span className="block font-body text-[10px] font-semibold text-[#855210] mt-0.5">
                  Busca el peluche en lockers, libreros, sillas y pizarrones.
                </span>
              </button>
              <button
                type="button"
                onClick={handleChallengeFloorLava}
                className="w-full min-h-[48px] px-3 py-2 bg-[#ffe7db] hover:bg-[#ffd2bd] border-2 border-[#ff6b35] font-pixel text-xs text-[#8f2908] leading-snug"
              >
                🌋 El Piso es Lava · Ruleta de Colores
                <span className="block font-body text-[10px] font-semibold text-[#9c3f20] mt-0.5">
                  Corre al color que indique la ruleta o te quemarás con la lava.
                </span>
              </button>
              <button
                type="button"
                onClick={handleChallengeMiniScream}
                className="w-full min-h-[48px] px-3 py-2 bg-[#1c1324] hover:bg-[#2d1e3b] border-2 border-[#e0243c] font-pixel text-xs text-[#ffd6dc] leading-snug"
              >
                👻 Míniminijuego · Scream Gigante
                <span className="block font-body text-[10px] font-semibold text-[#f2c4cb] mt-0.5">
                  ¡Enanismo vs pies gigantes que crecen cada 10s! 3 pisadas y pierdes.
                </span>
              </button>
              <button
                type="button"
                onClick={handleChallengeTag}
                className="w-full min-h-[48px] px-3 py-2 bg-[#ffeaf4] hover:bg-[#ffd6ea] border-2 border-[#d94884] font-pixel text-xs text-[#9c2a5d] leading-snug"
              >
                🌈 Las Traes (60s)
                <span className="block font-body text-[10px] font-semibold text-[#7a2f56] mt-0.5">
                  Toca al rival en arcoíris, acelera 2s o usa Manota para jalarlo y frenarlo 1s.
                </span>
              </button>
              <button
                type="button"
                onClick={handleChallengeTomatoSoccer}
                className="w-full min-h-[48px] px-3 py-2 bg-[#2e1624] hover:bg-[#421f33] border-2 border-[#ff9a52] font-pixel text-xs text-[#ffe3c7] leading-snug"
              >
                🍅 Fútbol Tomate 2v2 (10 Goles)
                <span className="block font-body text-[10px] font-semibold text-[#ffc89c] mt-0.5">
                  Atardecer, porteros IA si falta gente y Ultimate Arcoíris x2 a los 6 goles.
                </span>
              </button>
              <button
                type="button"
                onClick={handleChallengeEquilibrion}
                className="w-full min-h-[48px] px-3 py-2 bg-[#2e140e] hover:bg-[#4a2016] border-2 border-[#ff9a2e] font-pixel text-xs text-[#ffe0a8] leading-snug"
              >
                🌋⛓️ Equilibrion Multijugador (Volcán 3D / 8-Bit 2D)
                <span className="block font-body text-[10px] font-semibold text-[#ffc89c] mt-0.5">
                  Carrera sobre cadenas en movimiento, géiseres de lava y hasta 4 jugadores o bots.
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (lockedClassRoom) {
                    showToast('Aprueba la clase primero para salir del salón');
                    return;
                  }
                  if (detentionHud.active && detentionHud.secondsLeft > 0) {
                    showToast('No puedes teletransportarte en detención');
                    return;
                  }
                  retroAudio.playStart(sfxEnabled, volume);
                  teleportQueueRef.current = {
                    x: RAINBOW_PARKOUR_ARENA.startX,
                    z: RAINBOW_PARKOUR_ARENA.startZ,
                  };
                  setTalkModalTarget(null);
                  showToast('☁️ ¡Llegaste al Parkour Arcoíris 50!');
                }}
                className="w-full min-h-[48px] px-3 py-2 bg-[#213366] hover:bg-[#2f4991] border-2 border-[#7ad7ff] font-pixel text-xs text-white leading-snug"
              >
                ☁️ Ir al Parkour Arcoíris 50 (Figuras y Giros)
                <span className="block font-body text-[10px] font-semibold text-[#c5ecff] mt-0.5">
                  50 plataformas giratorias con formas, checkpoints y nube voladora por 1m30s.
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rompeventanas Weapon Selection Modal */}
      {duelHud.active && duelHud.phase === 'weapon_select' && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center bg-[#1f1308]/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Elegir arma de Rompeventanas"
        >
          <div className="w-full max-w-[400px] bg-[#fffbeb] border-[4px] border-[#d97706] shadow-[8px_8px_0_rgba(120,53,15,0.55)] p-4 space-y-3 text-center">
            <h3 className="font-pixel text-sm text-[#78350f]">
              🔨 Rompeventanas · Calle Mexicana
            </h3>
            <p className="font-body text-xs text-[#573402]">
              Elige tu arma destructiva. Rompe ventanas y evita a la policía cuando suene la sirena.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {WINDOW_DUEL_WEAPONS.map((wp) => {
                const selected = duelWeaponChoice === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => {
                      retroAudio.playClick(sfxEnabled, volume);
                      setDuelWeaponChoice(wp.id);
                    }}
                    className={`p-2.5 border-2 text-left transition-transform active:scale-95 ${
                      selected
                        ? 'bg-[#fef08a] border-[#b45309] shadow-[3px_3px_0_rgba(180,83,9,0.45)]'
                        : 'bg-white border-[#e5e7eb] hover:bg-[#fff7ed]'
                    }`}
                  >
                    <div className="font-pixel text-xs text-[#451a03] flex items-center gap-1.5">
                      <span className="text-base">{wp.emoji}</span>
                      <span>{wp.name}</span>
                    </div>
                    <p className="font-body text-[10px] text-[#78350f] mt-1 leading-tight">
                      {wp.desc}
                    </p>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                duelWeaponPickQueueRef.current = duelWeaponChoice;
              }}
              className="w-full min-h-[44px] bg-[#16a34a] hover:bg-[#15803d] border-2 border-[#052e16] font-pixel text-xs text-white shadow-[3px_3px_0_rgba(5,46,22,0.4)] active:scale-95 transition-transform"
            >
              ¡A Romper Ventanas!
            </button>
          </div>
        </div>
      )}

      {/* Rompeventanas Final Standings Modal */}
      {duelWinner && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center bg-[#1c1005]/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Resultado de Rompeventanas"
        >
          <div className="w-full max-w-[360px] bg-[#fffbeb] border-[4px] border-[#d97706] shadow-[8px_8px_0_rgba(120,53,15,0.55)] p-4 space-y-3 text-center">
            <h3 className="font-pixel text-sm text-[#92400e]">
              🏆 ¡{duelWinner.winnerName} ganó!
            </h3>
            <p className="font-body text-xs text-[#78350f]">{duelWinner.reason}</p>
            <div className="space-y-1.5 text-left">
              {duelWinner.standings.map((row, idx) => (
                <div
                  key={row.id}
                  className={`flex items-center justify-between px-2.5 py-1.5 border text-xs ${
                    row.arrested
                      ? 'bg-[#fee2e2] border-[#dc2626] text-[#991b1b]'
                      : idx === 0
                        ? 'bg-[#fef08a] border-[#ca8a04] text-[#451a03] font-semibold'
                        : 'bg-white border-[#fed7aa] text-[#573402]'
                  }`}
                >
                  <span className="font-pixel text-[10px]">
                    #{idx + 1} {WINDOW_DUEL_WEAPONS.find((w) => w.id === row.weapon)?.emoji} {row.name}
                  </span>
                  <span className="font-pixel text-[10px]">
                    {row.arrested ? `🚔 Detenido (${row.score})` : `${row.score} pts`}
                  </span>
                </div>
              ))}
            </div>
            {duelWinner.iWon && (
              <p className="font-body text-xs font-semibold text-[#166534] bg-[#dcfce7] border border-[#16a34a] py-1 px-2">
                +85 monedas corazón y 🍎 Manzana Gigante
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playClick(sfxEnabled, volume);
                  if (duelWinner.isLocal) {
                    localDuelStartQueueRef.current = {
                      opponentName: duelWinner.opponentName,
                    };
                  } else if (duelWinner.opponentId) {
                    onlineClientRef.current?.sendDuelInvite(duelWinner.opponentId);
                    showToast(`🔨 Revancha enviada a ${duelWinner.opponentName}`);
                  }
                  setDuelWinner(null);
                }}
                className="flex-1 min-h-[40px] bg-[#22c55e] hover:bg-[#16a34a] border-2 border-[#14532d] font-pixel text-xs text-white"
              >
                Revancha
              </button>
              <button
                type="button"
                onClick={() => setDuelWinner(null)}
                className="flex-1 min-h-[40px] bg-[#fef3c7] hover:bg-[#fde68a] border-2 border-[#d97706] font-pixel text-xs text-[#78350f]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lanzamiento de Manzanotas Winner Modal */}
      {manzanotasWinner && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b2944]/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Resultado de Manzanotas"
        >
          <div className="w-full max-w-[330px] bg-[#fff9fc] border-[3px] border-[#d94884] shadow-[6px_6px_0_rgba(217,108,152,0.45)] p-4 space-y-3 text-center">
            <h3 className="font-pixel text-sm text-[#a83b6d]">
              🏆 ¡{manzanotasWinner.winnerName} ganó!
            </h3>
            <p className="font-pixel text-base text-[#2d1a38]">
              {sessionConfig.p1Name} {manzanotasWinner.p1Score} - {manzanotasWinner.p2Score} {manzanotasWinner.opponentName}
            </p>
            {manzanotasWinner.iWon && (
              <p className="font-body text-xs font-semibold text-[#1c6b3a] bg-[#e8fff0] border border-[#38a162] py-1 px-2">
                +100 monedas corazón de premio
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playClick(sfxEnabled, volume);
                  if (manzanotasWinner.isLocal) {
                    manzanotasStartQueueRef.current = {
                      opponentName: manzanotasWinner.opponentName,
                    };
                  } else if (manzanotasWinner.opponentId) {
                    onlineClientRef.current?.sendManzanotasInvite(
                      manzanotasWinner.opponentId
                    );
                    showToast(
                      `🍎 Revancha enviada a ${manzanotasWinner.opponentName}`
                    );
                  }
                  setManzanotasWinner(null);
                }}
                className="flex-1 min-h-[40px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
              >
                Revancha
              </button>
              <button
                type="button"
                onClick={() => setManzanotasWinner(null)}
                className="flex-1 min-h-[40px] bg-[#ffe8f2] hover:bg-[#ffd6e8] border-2 border-[#e68cb0] font-pixel text-xs text-[#b84479]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Salta la Cuerda Winner Modal */}
      {jumpRopeWinner && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#090d1a]/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Resultado de Salta la Cuerda"
        >
          <div className="w-full max-w-[390px] bg-[#1a0b12] border-[4px] border-[#ff385c] shadow-[8px_8px_0_rgba(0,0,0,0.65)] p-5 space-y-3 text-center">
            <p className="font-pixel text-[11px] uppercase tracking-widest text-[#ffb3c1]">
              🔥😈 Mejor de 3 · Resultado Oficial
            </p>
            <h3 className="font-pixel text-2xl sm:text-3xl leading-tight text-[#ffe066] drop-shadow-[0_3px_0_rgba(160,0,32,0.9)]">
              ¡GANÓ {jumpRopeWinner.winnerName.toUpperCase()}!
            </h3>
            <p className="font-pixel text-xs text-[#ffd0d8]">
              Marcador final: {jumpRopeWinner.p1Wins} - {jumpRopeWinner.p2Wins} ({jumpRopeWinner.totalRounds} {jumpRopeWinner.totalRounds === 1 ? 'ronda' : 'rondas'})
            </p>
            <p className="font-body text-sm text-[#e8ecf7]">
              Perdedor oficial: <strong>{jumpRopeWinner.loserName}</strong> (2 derrotas) · Última ronda: {jumpRopeWinner.survivedSec}s (Nv {jumpRopeWinner.level})
            </p>
            {jumpRopeWinner.iWon && (
              <p className="font-body text-xs font-semibold text-[#1c6b3a] bg-[#e8fff0] border border-[#38a162] py-1 px-2">
                +100 monedas corazón de premio
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playClick(sfxEnabled, volume);
                  if (jumpRopeWinner.isLocal) {
                    ropeStartQueueRef.current = {
                      opponentName: jumpRopeWinner.opponentName,
                    };
                  } else if (jumpRopeWinner.opponentId) {
                    onlineClientRef.current?.sendRopeInvite(jumpRopeWinner.opponentId);
                    showToast(`🌲 Revancha enviada a ${jumpRopeWinner.opponentName}`);
                  }
                  setJumpRopeWinner(null);
                }}
                className="flex-1 min-h-[40px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
              >
                Revancha
              </button>
              <button
                type="button"
                onClick={() => setJumpRopeWinner(null)}
                className="flex-1 min-h-[40px] bg-[#381d2b] hover:bg-[#4e273b] border-2 border-[#ff5274] font-pixel text-xs text-[#ffc9d4]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Between-Track Grand Prix Summary Banner (docked high so semáforo shines in center!) */}
      {kartTrackBreakModal && (() => {
        const finMeta =
          KART_TRACK_THEMES.find((m) => m.id === kartTrackBreakModal.finishedTrack) ||
          KART_TRACK_THEMES[0];
        const nextMeta =
          KART_TRACK_THEMES.find((m) => m.id === kartTrackBreakModal.nextTrackTheme) ||
          KART_TRACK_THEMES[0];
        return (
          <div
            className="pointer-events-auto absolute top-24 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-[330px] bg-[#fff5fa]/95 border-[3px] border-[#e0569a] shadow-[4px_4px_0_rgba(120,25,75,0.45)] p-2.5 space-y-1.5 text-center"
            role="dialog"
            aria-label="Resumen entre pistas de la Copa Corazón Arcoíris"
          >
            <p className="font-pixel text-[9px] text-[#b83276] uppercase tracking-wide">
              🏆💖 Pista {kartTrackBreakModal.seriesIndex}/{kartTrackBreakModal.totalTracks} · {finMeta.emoji} ¡{kartTrackBreakModal.trackWinnerName} ganó!
            </p>
            <div className="bg-white border border-[#f2b3d1] px-2 py-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5">
              {Object.entries(kartTrackBreakModal.seriesWins)
                .sort(([, a], [, b]) => b - a)
                .map(([pid, wins]) => (
                  <span
                    key={pid}
                    className="font-pixel text-[9px] text-[#5e1d40]"
                  >
                    {kartTrackBreakModal.participantNames[pid] || pid}: {wins}
                  </span>
                ))}
            </div>
            <p className="font-pixel text-[9px] text-[#274c77]">
              Sigue: {nextMeta.emoji} {nextMeta.label} ({kartTrackBreakModal.seriesIndex + 1}/{kartTrackBreakModal.totalTracks})
            </p>
            {kartTrackBreakModal.isLocal && (
              <button
                type="button"
                onClick={() => {
                  kartRaceRef.current.countdown = 3.05;
                  kartRaceRef.current.phase = 'countdown';
                  setKartTrackBreakModal(null);
                  setKartRaceHud((prev) => ({
                    ...prev,
                    phase: 'countdown',
                    countdown: 3,
                  }));
                  retroAudio.playBellTrumpetCountdown(3, sfxEnabled, volume);
                }}
                className="w-full min-h-[30px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-[9px] text-[#114a28]"
              >
                Ver Semáforo ¡Ya!
              </button>
            )}
          </div>
        );
      })()}

      {/* Copa Corazón Arcoíris Winner Modal */}
      {kartRaceWinner && (() => {
        const winEntries = Object.entries(kartRaceWinner.seriesWins || {}).sort(
          ([, a], [, b]) => b - a
        );
        const history = kartRaceWinner.seriesHistory || [];
        const namesMap = kartRaceWinner.participantNames || {};
        return (
          <div
            className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b2944]/78 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Campeón de la Copa Corazón Arcoíris"
          >
            <div className="w-full max-w-[350px] bg-[#fff7fc] border-[3px] border-[#e04894] shadow-[6px_6px_0_rgba(128,20,76,0.48)] p-4 space-y-2.5 text-center max-h-[90vh] overflow-y-auto">
              {/* Custom Rainbow Heart Cup SVG Trophy */}
              <div className="flex justify-center">
                <svg
                  width="92"
                  height="92"
                  viewBox="0 0 120 120"
                  aria-label="Copa Corazón Arcoíris"
                  className="drop-shadow-[0_4px_10px_rgba(230,72,148,0.45)]"
                >
                  <defs>
                    <linearGradient id="rainbowCupGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ff4d6d" />
                      <stop offset="22%" stopColor="#ff9f1c" />
                      <stop offset="44%" stopColor="#ffe66d" />
                      <stop offset="65%" stopColor="#4ade80" />
                      <stop offset="82%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#c084fc" />
                    </linearGradient>
                    <linearGradient id="goldBaseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#fff3b0" />
                      <stop offset="50%" stopColor="#f5c542" />
                      <stop offset="100%" stopColor="#c98a1c" />
                    </linearGradient>
                  </defs>
                  {/* Trophy Handles */}
                  <path
                    d="M32 32 C12 32 12 62 34 62"
                    fill="none"
                    stroke="url(#goldBaseGrad)"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <path
                    d="M88 32 C108 32 108 62 86 62"
                    fill="none"
                    stroke="url(#goldBaseGrad)"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  {/* Rainbow Heart Cup Bowl */}
                  <path
                    d="M60 88 C60 88 22 66 22 40 C22 25 34 16 46 16 C53 16 58 21 60 27 C62 21 67 16 74 16 C86 16 98 25 98 40 C98 66 60 88 60 88 Z"
                    fill="url(#rainbowCupGrad)"
                    stroke="#ffffff"
                    strokeWidth="3.5"
                  />
                  {/* Inner Gloss */}
                  <path
                    d="M35 37 C35 28 42 24 47 25"
                    fill="none"
                    stroke="rgba(255,255,255,0.75)"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  {/* Star Sparkle */}
                  <path
                    d="M60 40 L63 48 L71 51 L63 54 L60 62 L57 54 L49 51 L57 48 Z"
                    fill="#ffffff"
                  />
                  {/* Stem & Pedestal */}
                  <rect x="52" y="84" width="16" height="14" rx="2" fill="url(#goldBaseGrad)" stroke="#9a6710" strokeWidth="2" />
                  <rect x="34" y="97" width="52" height="11" rx="3" fill="url(#goldBaseGrad)" stroke="#9a6710" strokeWidth="2" />
                  <rect x="28" y="106" width="64" height="7" rx="2" fill="#8d5a10" />
                </svg>
              </div>
              <p className="font-pixel text-[10px] text-[#c2307a] uppercase tracking-wide">
                🏆💖 Copa Corazón Arcoíris ({kartRaceWinner.totalTracks || 3} Pistas)
              </p>
              <h3 className="font-pixel text-sm text-[#6b1443]">
                ¡{kartRaceWinner.winnerName} es Campeón!
              </h3>
              {winEntries.length > 0 ? (
                <div className="bg-white border-2 border-[#f2b3d1] p-2 space-y-1">
                  {winEntries.map(([pid, wins], idx) => (
                    <div
                      key={pid}
                      className="flex items-center justify-between font-pixel text-[11px] text-[#5e1d40]"
                    >
                      <span>
                        {idx === 0 ? '👑 ' : `${idx + 1}. `}
                        {namesMap[pid] || pid}
                      </span>
                      <span>
                        {wins} {wins === 1 ? 'pista' : 'pistas'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-pixel text-xs text-[#5e2932]">
                  {sessionConfig.p1Name}: {kartRaceWinner.p1Wins ?? 0} vs{' '}
                  {kartRaceWinner.opponentName}: {kartRaceWinner.p2Wins ?? 0}
                </p>
              )}
              {history.length > 0 && (
                <div className="bg-[#fef2f8] border border-[#eab6d0] p-2 space-y-1 text-left">
                  {history.map((entry, idx) => {
                    const meta =
                      KART_TRACK_THEMES.find((m) => m.id === entry.track) ||
                      KART_TRACK_THEMES[0];
                    return (
                      <div
                        key={`${entry.track}-${idx}`}
                        className="flex items-center justify-between font-body text-[11px] text-[#5e1d40]"
                      >
                        <span className="font-semibold">
                          Pista {idx + 1}: {meta.emoji} {meta.label}
                        </span>
                        <span>🏅 {entry.winnerName}</span>
                      </div>
                    );
                  })}
                </div>
              )}
              {kartRaceWinner.iWon && (
                <p className="font-body text-xs font-semibold text-[#1c6b3a] bg-[#e8fff0] border border-[#38a162] py-1.5 px-2">
                  +1 Copa Corazón Arcoíris · +100 monedas corazón
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.playClick(sfxEnabled, volume);
                    if (kartRaceWinner.isLocal) {
                      raceStartQueueRef.current = {
                        opponentName: kartRaceWinner.opponentName,
                        isLocal: true,
                        challengerSlot: true,
                        trackTheme: kartRaceWinner.trackTheme,
                      };
                    } else if (kartRaceWinner.opponentId) {
                      onlineClientRef.current?.sendRaceInvite(
                        kartRaceWinner.opponentId,
                        kartRaceWinner.trackTheme
                      );
                      showToast(
                        `🏆 Revancha de Copa (3 Pistas) enviada a ${kartRaceWinner.opponentName}`
                      );
                    }
                    setKartRaceWinner(null);
                  }}
                  className="flex-1 min-h-[40px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-[10px] text-[#114a28]"
                >
                  ¡Nueva Copa (3 Pistas)!
                </button>
                <button
                  type="button"
                  onClick={() => setKartRaceWinner(null)}
                  className="flex-1 min-h-[40px] bg-[#ffe8f2] hover:bg-[#ffd6e8] border-2 border-[#e68cb0] font-pixel text-xs text-[#b84479]"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Encontrar el Conejo Winner Modal */}
      {findRabbitWinner && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b2944]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Resultado de Encontrar el Conejo"
        >
          <div className="w-full max-w-[330px] bg-[#fffaf2] border-[3px] border-[#d98a26] shadow-[6px_6px_0_rgba(160,95,15,0.4)] p-4 space-y-3 text-center">
            <h3 className="font-pixel text-sm text-[#7a4808]">
              🐰 ¡{findRabbitWinner.winnerName} ganó!
            </h3>
            <p className="font-pixel text-base text-[#2d1a38]">
              {sessionConfig.p1Name} {findRabbitWinner.p1Score} - {findRabbitWinner.p2Score} {findRabbitWinner.opponentName}
            </p>
            {findRabbitWinner.iWon && (
              <p className="font-body text-xs font-semibold text-[#1c6b3a] bg-[#e8fff0] border border-[#38a162] py-1 px-2">
                +100 monedas corazón de premio
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playClick(sfxEnabled, volume);
                  if (findRabbitWinner.isLocal) {
                    rabbitStartQueueRef.current = {
                      opponentName: findRabbitWinner.opponentName,
                      isLocal: true,
                    };
                  } else if (findRabbitWinner.opponentId) {
                    onlineClientRef.current?.sendRabbitInvite(findRabbitWinner.opponentId);
                    showToast(`🐰 Revancha enviada a ${findRabbitWinner.opponentName}`);
                  }
                  setFindRabbitWinner(null);
                }}
                className="flex-1 min-h-[40px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
              >
                Revancha
              </button>
              <button
                type="button"
                onClick={() => setFindRabbitWinner(null)}
                className="flex-1 min-h-[40px] bg-[#ffe8f2] hover:bg-[#ffd6e8] border-2 border-[#e68cb0] font-pixel text-xs text-[#b84479]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* El Piso es Lava Winner Modal */}
      {floorLavaWinner && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b0c12]/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Resultado de El Piso es Lava"
        >
          <div className="w-full max-w-[330px] bg-[#2a121c] border-[3px] border-[#ff6b35] shadow-[6px_6px_0_rgba(0,0,0,0.55)] p-4 space-y-3 text-center">
            <h3 className="font-pixel text-sm text-[#ffb08f]">
              🌋 ¡{floorLavaWinner.winnerName} sobrevivió!
            </h3>
            <p className="font-body text-xs text-[#ffe5db]">
              Llegaron hasta la <strong>Ronda {floorLavaWinner.round}</strong>
            </p>
            {floorLavaWinner.iWon && (
              <p className="font-body text-xs font-semibold text-[#1c6b3a] bg-[#e8fff0] border border-[#38a162] py-1 px-2">
                +100 monedas corazón de premio
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playClick(sfxEnabled, volume);
                  if (floorLavaWinner.isLocal) {
                    lavaStartQueueRef.current = {
                      opponentName: floorLavaWinner.opponentName,
                      isLocal: true,
                    };
                  } else if (floorLavaWinner.opponentId) {
                    onlineClientRef.current?.sendLavaInvite(floorLavaWinner.opponentId);
                    showToast(`🌋 Revancha enviada a ${floorLavaWinner.opponentName}`);
                  }
                  setFloorLavaWinner(null);
                }}
                className="flex-1 min-h-[40px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
              >
                Revancha
              </button>
              <button
                type="button"
                onClick={() => setFloorLavaWinner(null)}
                className="flex-1 min-h-[40px] bg-[#4d1b29] hover:bg-[#73263c] border-2 border-[#ff6b35] font-pixel text-xs text-[#ffd6c2]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Míniminijuego Winner Modal */}
      {miniScreamWinner && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#0c0712]/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Resultado de Míniminijuego"
        >
          <div className="w-full max-w-[330px] bg-[#140e1a] border-[3px] border-[#e0243c] shadow-[6px_6px_0_rgba(0,0,0,0.6)] p-4 space-y-3 text-center">
            <h3 className="font-pixel text-sm text-[#ff8a99]">
              👻 ¡{miniScreamWinner.winnerName} ganó Míniminijuego!
            </h3>
            <p className="font-pixel text-xs text-[#f5dce0]">
              {miniScreamWinner.reasonText ||
                `🍅 ${sessionConfig.p1Name}: ${miniScreamWinner.p1Stomps}/3 vs ${miniScreamWinner.p2Stomps}/3 :${miniScreamWinner.opponentName}`}
            </p>
            {miniScreamWinner.iWon && (
              <p className="font-body text-xs font-semibold text-[#1c6b3a] bg-[#e8fff0] border border-[#38a162] py-1 px-2">
                +100 monedas corazón y +1 galleta de premio
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playClick(sfxEnabled, volume);
                  if (miniScreamWinner.isLocal) {
                    miniStartQueueRef.current = {
                      opponentName: miniScreamWinner.opponentName,
                      isLocal: true,
                      playerIsScream: miniScreamRoleChoice === 'scream',
                    };
                  } else if (miniScreamWinner.opponentId) {
                    onlineClientRef.current?.sendMiniInvite(miniScreamWinner.opponentId);
                    showToast(`👻 Revancha enviada a ${miniScreamWinner.opponentName}`);
                  }
                  setMiniScreamWinner(null);
                }}
                className="flex-1 min-h-[40px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
              >
                Revancha
              </button>
              <button
                type="button"
                onClick={() => setMiniScreamWinner(null)}
                className="flex-1 min-h-[40px] bg-[#40121a] hover:bg-[#691c2a] border-2 border-[#e0243c] font-pixel text-xs text-[#ffd6dc]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Equilibrion Winner Modal */}
      {equilibrionWinner && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1c0b09]/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Resultado de Equilibrion"
        >
          <div className="w-full max-w-[330px] bg-[#2e140e] border-[3px] border-[#ff9a2e] shadow-[6px_6px_0_rgba(0,0,0,0.55)] p-4 space-y-3 text-center">
            <h3 className="font-pixel text-sm text-[#ffd87a]">
              🌋 ¡{equilibrionWinner.winnerName} ganó Equilibrion!
            </h3>
            <p className="font-body text-xs text-[#ffe8cc]">
              Tus caídas en la lava: <strong>{equilibrionWinner.falls}</strong>
            </p>
            {equilibrionWinner.standings.length > 0 && (
              <div className="bg-[#1f0d09] border border-[#ff9a2e]/50 p-2 space-y-1 text-left">
                {equilibrionWinner.standings.slice(0, 4).map((row, ri) => (
                  <div
                    key={row.id}
                    className={`flex items-center justify-between font-pixel text-[10px] ${
                      ri === 0 ? 'text-[#ffd84d]' : 'text-[#ffe8cc]'
                    }`}
                  >
                    <span>
                      {ri + 1}. {row.name.slice(0, 14)}
                    </span>
                    <span>
                      {row.progressPct}% · {row.falls}💥
                    </span>
                  </div>
                ))}
              </div>
            )}
            {equilibrionWinner.iWon && (
              <p className="font-body text-xs font-semibold text-[#1c6b3a] bg-[#e8fff0] border border-[#38a162] py-1 px-2">
                +100 monedas corazón y +1 galleta de premio
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playClick(sfxEnabled, volume);
                  if (!equilibrionWinner.isLocal && equilibrionWinner.opponentId && onlineClientRef.current) {
                    onlineClientRef.current.sendEquilibrionInvite(equilibrionWinner.opponentId);
                    showToast(`🌋 Revancha enviada a ${equilibrionWinner.opponentName}...`);
                  } else {
                    equilibrionStartQueueRef.current = {
                      opponentName: equilibrionWinner.opponentName,
                      isLocal: true,
                    };
                  }
                  setEquilibrionWinner(null);
                }}
                className="flex-1 min-h-[40px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
              >
                Revancha
              </button>
              <button
                type="button"
                onClick={() => setEquilibrionWinner(null)}
                className="flex-1 min-h-[40px] bg-[#4d1e12] hover:bg-[#702c1a] border-2 border-[#ff9a2e] font-pixel text-xs text-[#ffe0bd]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Las Traes Winner Modal */}
      {tagWinner && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b2944]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Resultado de Las Traes"
        >
          <div className="w-full max-w-[330px] bg-[#fff9fc] border-[3px] border-[#d94884] shadow-[6px_6px_0_rgba(217,108,152,0.45)] p-4 space-y-3 text-center">
            <h3 className="font-pixel text-sm text-[#a83b6d]">
              🌈 ¡{tagWinner.winnerName} ganó Las Traes!
            </h3>
            <p className="font-body text-xs text-[#5e3858]">
              Terminó la ronda de 60 segundos sin traerla al final.
            </p>
            {tagWinner.iWon && (
              <p className="font-body text-xs font-semibold text-[#1c6b3a] bg-[#e8fff0] border border-[#38a162] py-1 px-2">
                +100 monedas corazón de premio
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playClick(sfxEnabled, volume);
                  if (tagWinner.isLocal) {
                    tagStartQueueRef.current = {
                      opponentName: tagWinner.opponentName,
                      isLocal: true,
                      challengerIsIt: true,
                    };
                  } else if (tagWinner.opponentId) {
                    onlineClientRef.current?.sendTagInvite(tagWinner.opponentId);
                    showToast(`🌈 Revancha enviada a ${tagWinner.opponentName}`);
                  }
                  setTagWinner(null);
                }}
                className="flex-1 min-h-[40px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
              >
                Revancha
              </button>
              <button
                type="button"
                onClick={() => setTagWinner(null)}
                className="flex-1 min-h-[40px] bg-[#ffe8f2] hover:bg-[#ffd6e8] border-2 border-[#e68cb0] font-pixel text-xs text-[#b84479]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fútbol Tomate 2v2 Winner Modal */}
      {tomatoSoccerWinner && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b2944]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Resultado de Fútbol Tomate 2v2"
        >
          <div className="w-full max-w-[330px] bg-[#2e1624] border-[3px] border-[#ff9a52] shadow-[6px_6px_0_rgba(0,0,0,0.55)] p-4 space-y-3 text-center">
            <h3 className="font-pixel text-sm text-[#ffd1a8]">
              🍅 ¡Ganó el Equipo {tomatoSoccerWinner.winnerTeam}!
            </h3>
            <p className="font-pixel text-base text-white">
              Equipo A {tomatoSoccerWinner.scoreA} - {tomatoSoccerWinner.scoreB} Equipo B
            </p>
            {tomatoSoccerWinner.iWon && (
              <p className="font-body text-xs font-semibold text-[#1c6b3a] bg-[#e8fff0] border border-[#38a162] py-1 px-2">
                +100 monedas corazón de premio
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  retroAudio.playClick(sfxEnabled, volume);
                  if (tomatoSoccerWinner.isLocal) {
                    soccerStartQueueRef.current = {
                      isLocal: true,
                      isSolo: false,
                      opponentName: tomatoSoccerWinner.opponentName,
                    };
                  } else if (tomatoSoccerWinner.opponentId) {
                    onlineClientRef.current?.sendSoccerInvite(tomatoSoccerWinner.opponentId);
                    showToast(`🍅 Revancha enviada a ${tomatoSoccerWinner.opponentName}`);
                  } else {
                    soccerStartQueueRef.current = {
                      isLocal: false,
                      isSolo: true,
                      opponentName: 'Equipo IA',
                    };
                  }
                  setTomatoSoccerWinner(null);
                }}
                className="flex-1 min-h-[40px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-xs text-[#114a28]"
              >
                Revancha
              </button>
              <button
                type="button"
                onClick={() => setTomatoSoccerWinner(null)}
                className="flex-1 min-h-[40px] bg-[#4d1e2b] hover:bg-[#70293d] border-2 border-[#ff9a52] font-pixel text-xs text-[#ffdcc4]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Options Modal (Day Cycle, Weather, Resolution & Music) */}
      {optionsOpen && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b2944]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Opciones del juego"
        >
          <div className="w-full max-w-[350px] bg-[#fff9fc] border-[3px] border-[#e68cb0] shadow-[6px_6px_0_rgba(217,108,152,0.45)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-sm text-[#c84d82] flex items-center gap-1.5">
                <Settings className="w-4 h-4" /> Opciones
              </span>
              <button
                type="button"
                onClick={() => {
                  retroAudio.playBack(sfxEnabled, volume);
                  setOptionsOpen(false);
                }}
                className="min-h-[32px] min-w-[32px] bg-[#ffe8f2] border border-[#e68cb0] text-[#c84d82] flex items-center justify-center"
                aria-label="Cerrar opciones"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <p className="font-pixel text-[11px] text-[#7a2c53]">Ciclo del día</p>
              <div className="grid grid-cols-2 gap-1.5">
                {DAY_CYCLE_ORDER.map((cId) => {
                  const active = dayCycleHud.cycle === cId;
                  return (
                    <button
                      key={cId}
                      type="button"
                      onClick={() => {
                        retroAudio.playClick(sfxEnabled, volume);
                        dayCycleRef.current.cycle = cId;
                        dayCycleRef.current.cycleTimer = 0;
                        setDayCycleHud((prev) => ({ ...prev, cycle: cId }));
                        showToast(`${DAY_CYCLE_META[cId].emoji} ${DAY_CYCLE_META[cId].label}`);
                      }}
                      className={`min-h-[38px] px-2 border-2 font-pixel text-[10px] transition-colors ${
                        active
                          ? 'bg-[#ffe678] border-[#c78600] text-[#5c3b00]'
                          : 'bg-white border-[#e6b3c8] text-[#7a4b61]'
                      }`}
                    >
                      {DAY_CYCLE_META[cId].emoji} {DAY_CYCLE_META[cId].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="font-pixel text-[11px] text-[#7a2c53]">Clima</p>
              <div className="grid grid-cols-2 gap-1.5">
                {WEATHER_ORDER.map((wId) => {
                  const active = dayCycleHud.weather === wId;
                  return (
                    <button
                      key={wId}
                      type="button"
                      onClick={() => {
                        retroAudio.playClick(sfxEnabled, volume);
                        dayCycleRef.current.weather = wId;
                        dayCycleRef.current.weatherTimer = 0;
                        setDayCycleHud((prev) => ({ ...prev, weather: wId }));
                        showToast(`Clima: ${WEATHER_META[wId].emoji} ${WEATHER_META[wId].label}`);
                      }}
                      className={`min-h-[38px] px-2 border-2 font-pixel text-[10px] transition-colors ${
                        active
                          ? 'bg-[#b5e4ff] border-[#2884ba] text-[#093c5c]'
                          : 'bg-white border-[#c3ddf0] text-[#355a75]'
                      }`}
                    >
                      {WEATHER_META[wId].emoji} {WEATHER_META[wId].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {onChangeResolution && (
              <div className="space-y-1.5">
                <p className="font-pixel text-[11px] text-[#7a2c53]">Resolución 3D</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {RESOLUTION_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        retroAudio.playClick(sfxEnabled, volume);
                        onChangeResolution(opt.value);
                        showToast(`Resolución 3D: ${opt.value}p`);
                      }}
                      className={`min-h-[36px] border-2 font-pixel text-[10px] flex items-center justify-center gap-1 ${
                        resolution === opt.value
                          ? 'bg-[#d96c98] border-[#7a2c53] text-white'
                          : 'bg-white border-[#e6b3c8] text-[#7a4b61]'
                      }`}
                    >
                      <Monitor className="w-3 h-3" /> {opt.value}p
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                retroAudio.playClick(sfxEnabled, volume);
                onToggleMusic();
              }}
              className={`w-full min-h-[40px] border-2 font-pixel text-xs flex items-center justify-center gap-2 ${
                musicEnabled
                  ? 'bg-[#e7ffef] border-[#42b36b] text-[#176e37]'
                  : 'bg-[#f4eff7] border-[#c4b4cf] text-[#5d4f66]'
              }`}
            >
              {musicEnabled ? <Music className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{musicEnabled ? 'Música: Encendida' : 'Música: Apagada'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Backpack Modal (Rainbow Tomato Backpack · Pets & Food) */}
      {backpackOpen && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b2944]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Mochila Arcoíris Tomate"
        >
          <div className="w-full max-w-[390px] max-h-[86vh] flex flex-col bg-[#fffaf5] border-[3px] border-[#ff5d3a] shadow-[6px_6px_0_rgba(200,60,30,0.4)] overflow-hidden">
            <div className="h-2.5 w-full flex">
              <div className="flex-1 bg-[#ff477e]" />
              <div className="flex-1 bg-[#ff9f1c]" />
              <div className="flex-1 bg-[#ffea00]" />
              <div className="flex-1 bg-[#52e07c]" />
              <div className="flex-1 bg-[#38b6ff]" />
              <div className="flex-1 bg-[#a855f7]" />
            </div>

            <div className="flex items-center justify-between px-3.5 py-2.5 bg-white border-b-2 border-[#f5c7b8]">
              <span className="font-pixel text-sm text-[#c4341d] flex items-center gap-1.5">
                <Backpack className="w-4 h-4" /> Mochila Tomate
              </span>
              <button
                type="button"
                onClick={() => {
                  retroAudio.playBack(sfxEnabled, volume);
                  setBackpackOpen(false);
                }}
                className="min-h-[32px] min-w-[32px] bg-[#ffeae5] border border-[#ff7c61] text-[#c4341d] flex items-center justify-center"
                aria-label="Cerrar mochila"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {/* Health Summary */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 bg-white border-2 border-[#ff8fa3]">
                  <p className="font-pixel text-[10px] text-[#9e1c3a]">❤️ Tu Salud</p>
                  <div className="w-full h-2.5 bg-[#ffe0e8] mt-1">
                    <div
                      className="h-full bg-[#ff3864] transition-all"
                      style={{ width: `${healthHud.player}%` }}
                    />
                  </div>
                  <p className="font-pixel text-[10px] text-[#9e1c3a] mt-0.5">{healthHud.player}/100</p>
                </div>
                <div className="p-2 bg-white border-2 border-[#ffb366]">
                  <p className="font-pixel text-[10px] text-[#8f4400]">
                    {economy.activePet === 'sphynxCat' ? '🐱 Salud Gato' : '🐶 Salud Mascota'}
                  </p>
                  <div className="w-full h-2.5 bg-[#ffebd6] mt-1">
                    <div
                      className="h-full bg-[#ff8800] transition-all"
                      style={{ width: `${economy.activePet ? healthHud.pet : 0}%` }}
                    />
                  </div>
                  <p className="font-pixel text-[10px] text-[#8f4400] mt-0.5">
                    {economy.activePet ? `${healthHud.pet}/100` : 'Sin mascota'}
                  </p>
                </div>
              </div>

              {/* Pet Control Card */}
              <div className="p-3 bg-[#fff4e8] border-2 border-[#f09b46] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-xs text-[#8f4400]">
                    {economy.activePet === 'fluffyDog'
                      ? '🐶 Perro Peludo'
                      : economy.activePet === 'sphynxCat'
                        ? '🐱 Gato Sin Pelo'
                        : '🐾 Sin mascota activa'}
                  </span>
                  {!economy.owned.includes('tomatoRainbowBackpack') && (
                    <span className="font-body text-[10px] font-semibold text-[#c4341d]">
                      Compra mochila en OXXO
                    </span>
                  )}
                </div>
                {economy.activePet ? (
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (economy.petHiddenInBackpack) {
                          showToast('Saca a tu mascota de la mochila para acariciarla');
                          return;
                        }
                        petActionQueueRef.current.push('pet');
                      }}
                      className="min-h-[38px] bg-[#ffe3ec] hover:bg-[#ffcce0] border-2 border-[#e05288] font-pixel text-[10px] text-[#8f1f4a]"
                    >
                      💖 Acariciar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (economy.petHiddenInBackpack) {
                          showToast('Saca a tu mascota de la mochila para jugar');
                          return;
                        }
                        petActionQueueRef.current.push('play');
                      }}
                      className="min-h-[38px] bg-[#e3f7ff] hover:bg-[#c7efff] border-2 border-[#3198d4] font-pixel text-[10px] text-[#0c4a73]"
                    >
                      🎾 Jugar
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleHidePet}
                      className="min-h-[38px] bg-[#fff0a8] hover:bg-[#ffe475] border-2 border-[#d18f0a] font-pixel text-[10px] text-[#664400]"
                    >
                      {economy.petHiddenInBackpack ? '🐾 Sacar' : '🎒 Ocultar'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setBackpackOpen(false);
                      setShopTab('pets');
                      setShopOpen(true);
                    }}
                    className="w-full min-h-[36px] bg-[#d92128] border-2 border-[#ffde00] font-pixel text-[10px] text-[#ffde00]"
                  >
                    Ir al OXXO por Mascota (1000♡)
                  </button>
                )}
              </div>

              {/* Food Inventory & Prize Cookies */}
              <div className="space-y-1.5">
                <p className="font-pixel text-[11px] text-[#7a2c53]">🍪 Galletas de premio y comida</p>
                {(economy.rewardCookies || 0) > 0 && (
                  <div className="p-2 bg-[#fff4d4] border-2 border-[#d98a26] flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-pixel text-[11px] text-[#754400] truncate">
                        🍪 Galleta de Premio ×{economy.rewardCookies}
                      </p>
                      <p className="font-body text-[10px] text-[#6b4c24]">
                        Recupera hasta +30% salud poco a poco
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleEatRewardCookie}
                      className="min-h-[34px] px-2.5 bg-[#ffde00] border border-[#b87b00] font-pixel text-[9px] text-[#593400] shrink-0"
                    >
                      Comer
                    </button>
                  </div>
                )}
                {OXXO_FOOD_CATALOG.every((f) => (economy.foodInventory[f.id] || 0) <= 0) && (economy.rewardCookies || 0) <= 0 ? (
                  <div className="p-3 bg-white border-2 border-dashed border-[#e6b3c8] text-center space-y-2">
                    <p className="font-body text-xs text-[#7a5b78]">
                      Tu mochila no tiene comida todavía.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setBackpackOpen(false);
                        setShopTab('food');
                        setShopOpen(true);
                      }}
                      className="min-h-[34px] px-3 bg-[#ffde00] border-2 border-[#b87b00] font-pixel text-[10px] text-[#593400]"
                    >
                      Comprar en el OXXO
                    </button>
                  </div>
                ) : (
                  OXXO_FOOD_CATALOG.map((food) => {
                    const qty = economy.foodInventory[food.id] || 0;
                    if (qty <= 0) return null;
                    return (
                      <div
                        key={food.id}
                        className="p-2 bg-white border-2 border-[#f2c4c6] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-pixel text-[11px] text-[#9c1c21] truncate">
                            {food.emoji} {food.name} ×{qty}
                          </p>
                          <p className="font-body text-[10px] text-[#6b4c4d]">
                            Recupera +{food.healHp} salud
                          </p>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleUseFood(food, 'player')}
                            className="min-h-[34px] px-2 bg-[#ffe3ec] border border-[#e05270] font-pixel text-[9px] text-[#9e1c3a]"
                          >
                            Comer
                          </button>
                          {economy.activePet && (
                            <button
                              type="button"
                              onClick={() => handleUseFood(food, 'pet')}
                              className="min-h-[34px] px-2 bg-[#fff0d4] border border-[#d98a26] font-pixel text-[9px] text-[#754400]"
                            >
                              Mascota
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* All-Minigames Solo vs AI Menu Modal */}
      {minigamesOpen && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b2944]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Menú de minijuegos"
        >
          <div className="w-full max-w-[390px] max-h-[86vh] flex flex-col bg-[#fff9fc] border-[3px] border-[#d94884] shadow-[6px_6px_0_rgba(217,72,132,0.45)] overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#ffe9f4] border-b-2 border-[#f2c4da]">
              <span className="font-pixel text-sm text-[#a83065] flex items-center gap-1.5">
                <Gamepad2 className="w-4 h-4" /> Minijuegos (Solo vs IA)
              </span>
              <button
                type="button"
                onClick={() => {
                  retroAudio.playBack(sfxEnabled, volume);
                  setMinigamesOpen(false);
                }}
                className="min-h-[32px] min-w-[32px] bg-white border border-[#e68cb0] text-[#c84d82] flex items-center justify-center"
                aria-label="Cerrar menú de minijuegos"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {/* Choose 0 / 1 / 2 Smart Robot Bots (Robotina & Alfa-5 ONLY) for ALL minigames */}
              <div className="p-2 bg-[#f1f5f9] border-2 border-[#64748b] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-pixel text-[10px] text-[#1e293b]">
                    🤖 Bots Robot (grises)
                  </p>
                  <p className="font-body text-[9px] text-[#475569] truncate">
                    {parkBotCount === 0
                      ? 'Sin bots (solo tú / jugadores reales)'
                      : parkBotCount === 1
                        ? 'Robotina'
                        : 'Robotina + Alfa-5'}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  {[0, 1, 2].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => {
                        retroAudio.playClick(sfxEnabled, volume);
                        if (count > 0) retroAudio.playRobotBeep(sfxEnabled, volume);
                        setParkBotCount(count);
                        parkBotCountRef.current = count;
                        parkLobbyStateRef.current.botCount = count;
                      }}
                      className={`px-2 py-1 border-2 font-pixel text-[10px] ${
                        parkBotCount === count
                          ? 'bg-[#475569] border-[#0f172a] text-white'
                          : 'bg-white border-[#94a3b8] text-[#334155]'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-2 bg-[#fff5f6] border-2 border-[#c81f37] space-y-1.5">
                <div className="grid grid-cols-3 gap-1">
                  {KART_TRACK_CHOICES.map((tOpt) => (
                    <button
                      key={tOpt.id}
                      type="button"
                      onClick={() => updateSelectedRaceTheme(tOpt.id)}
                      className={`px-1 py-1 border font-pixel text-[9px] ${
                        selectedRaceTheme === tOpt.id
                          ? 'bg-[#c81f37] border-[#780d1d] text-white'
                          : 'bg-white border-[#e69ca7] text-[#7a1e2b]'
                      }`}
                    >
                      {tOpt.emoji} {tOpt.shortLabel}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => launchSoloMinigame('kart_race')}
                  className="w-full min-h-[42px] px-3 bg-[#ffe3e7] hover:bg-[#ffc9d1] border-2 border-[#c81f37] font-pixel text-xs text-[#8a1123]"
                >
                  🏆💖 Carrera Bocas (3 Pistas vs IA)
                </button>
              </div>
              <button
                type="button"
                onClick={() => launchSoloMinigame('tomato_soccer')}
                className="w-full min-h-[42px] px-3 bg-[#2e1624] hover:bg-[#421f33] border-2 border-[#ff9a52] font-pixel text-xs text-[#ffe3c7]"
              >
                🍅 Fútbol Tomate 2v2 (vs IA)
              </button>
              <button
                type="button"
                onClick={() => launchSoloMinigame('parkour')}
                className="w-full min-h-[42px] px-3 bg-[#213366] hover:bg-[#2f4991] border-2 border-[#7ad7ff] font-pixel text-xs text-white"
              >
                ☁️ Parkour Arcoíris 50 (Figuras y Giros)
              </button>
              <button
                type="button"
                onClick={() => launchSoloMinigame('manzanotas')}
                className="w-full min-h-[42px] px-3 bg-[#ffdcf0] hover:bg-[#ffc6e6] border-2 border-[#d94884] font-pixel text-xs text-[#8f2957]"
              >
                🍎 Lanzamiento de Manzanotas (vs IA)
              </button>
              <button
                type="button"
                onClick={() => launchSoloMinigame('window_duel')}
                className="w-full min-h-[42px] px-3 bg-[#ffe678] hover:bg-[#ffdf52] border-2 border-[#d48b1c] font-pixel text-xs text-[#5e3a04]"
              >
                🔨 Rompeventanas · Calle México (Hasta 4J)
              </button>
              <button
                type="button"
                onClick={() => launchSoloMinigame('jump_rope')}
                className="w-full min-h-[42px] px-3 bg-[#1c2135] hover:bg-[#272f4a] border-2 border-[#ff385c] font-pixel text-xs text-[#ffdce5]"
              >
                🌲 Salta la Cuerda · Bosque (vs IA)
              </button>
              <button
                type="button"
                onClick={() => launchSoloMinigame('find_rabbit')}
                className="w-full min-h-[42px] px-3 bg-[#fff0d4] hover:bg-[#ffe1ab] border-2 border-[#d98a26] font-pixel text-xs text-[#6e4106]"
              >
                🐰 Encontrar el Conejo (vs IA)
              </button>
              <button
                type="button"
                onClick={() => launchSoloMinigame('floor_lava')}
                className="w-full min-h-[42px] px-3 bg-[#ffe7db] hover:bg-[#ffd2bd] border-2 border-[#ff6b35] font-pixel text-xs text-[#8f2908]"
              >
                🌋 El Piso es Lava (vs IA)
              </button>
              <button
                type="button"
                onClick={() => launchSoloMinigame('equilibrion')}
                className="w-full min-h-[42px] px-3 bg-[#3b150e] hover:bg-[#571f14] border-2 border-[#ff9a2e] font-pixel text-xs text-[#ffe4b5]"
              >
                🌋⛓️ Equilibrion · Volcán y Cadena (vs IA)
              </button>
              <div className="p-2 bg-[#1c1324] border-2 border-[#e0243c] space-y-1.5">
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setMiniScreamRoleChoice('survivor')}
                    className={`py-1 border font-pixel text-[9px] ${
                      miniScreamRoleChoice === 'survivor'
                        ? 'bg-[#e0243c] border-white text-white'
                        : 'bg-[#2d1e3b] border-[#7a3846] text-[#ffd6dc]'
                    }`}
                  >
                    🏃 Superviviente
                  </button>
                  <button
                    type="button"
                    onClick={() => setMiniScreamRoleChoice('scream')}
                    className={`py-1 border font-pixel text-[9px] ${
                      miniScreamRoleChoice === 'scream'
                        ? 'bg-[#e0243c] border-white text-white'
                        : 'bg-[#2d1e3b] border-[#7a3846] text-[#ffd6dc]'
                    }`}
                  >
                    👻 Ser El Scream
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => launchSoloMinigame('mini_scream', miniScreamRoleChoice)}
                  className="w-full min-h-[42px] px-3 bg-[#40121a] hover:bg-[#5c1a25] border-2 border-[#ff6b81] font-pixel text-xs text-[#ffe5e9]"
                >
                  {miniScreamRoleChoice === 'scream'
                    ? '👻 Jugar como El Scream (Pisotón y Mímica)'
                    : '👻 El Scream · Esquivar (vs IA)'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => launchSoloMinigame('tag')}
                className="w-full min-h-[42px] px-3 bg-[#ffeaf4] hover:bg-[#ffd6ea] border-2 border-[#d94884] font-pixel text-xs text-[#9c2a5d]"
              >
                🌈 Las Traes (60s vs IA)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BIG Announcement Banner when a new real player joins the room */}
      {newPlayerJoinBanner && (
        <div
          className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-3"
          role="status"
          aria-live="assertive"
        >
          <div className="w-full max-w-[680px] px-5 py-4 bg-[#fff4b8] border-[4px] border-[#d94884] shadow-[0_8px_0_rgba(140,25,75,0.55)] text-center">
            <p className="font-pixel text-[11px] sm:text-xs text-[#9c2a5d] uppercase tracking-wider">
              🎉 ¡AVISO DE SALA!
            </p>
            <p className="font-pixel text-base sm:text-2xl text-[#5e1033] leading-tight mt-1">
              ¡SE ACABA DE UNIR UN JUGADOR NUEVO: {newPlayerJoinBanner.name}!
            </p>
          </div>
        </div>
      )}

      {/* OXXO Park In-Game Multiplayer Lobby Panel (4 Seats + up to 2 Robot Bots) */}
      {parkLobbyOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#1e1229]/65 p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Lobby del Parque frente al OXXO"
        >
          <div className="w-full max-w-[440px] max-h-[90dvh] flex flex-col bg-[#fff7fb] border-[3px] border-[#e68cb0] shadow-[6px_6px_0_rgba(217,108,152,0.45)] overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2.5 bg-white border-b-2 border-[#f4cde0] shrink-0">
              <div>
                <h2 className="font-pixel text-sm text-[#c84d82]">
                  ⛱️ Lobby del Parque OXXO
                </h2>
                <p className="font-body text-[10px] text-[#7c5875]">
                  4 sillas reales + hasta 2 Bots Robot grises
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setParkLobbyOpen(false);
                  setParkStartPromptOpen(false);
                }}
                className="min-h-[34px] min-w-[34px] bg-[#ffe8f2] text-[#c84d82] border border-[#e68cb0] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {/* 4 Chair Seats */}
              <div className="grid grid-cols-2 gap-2">
                {OXXO_PARK_SEATS.map((s) => {
                  const isSelf = parkSeatIndex === s.index;
                  const remote = Object.values(parkRemoteSeats).find(
                    (r) => r.seatIndex === s.index
                  );
                  const occupied = isSelf || Boolean(remote);
                  const seatName = isSelf
                    ? `${sessionConfig.p1Name} (Tú)`
                    : remote
                      ? remote.name
                      : 'Silla libre';
                  const seatReady = isSelf ? parkReady : Boolean(remote?.ready);
                  return (
                    <div
                      key={s.index}
                      className={`p-2 border-2 text-left ${
                        occupied
                          ? seatReady
                            ? 'bg-[#e6ffef] border-[#2d9957]'
                            : 'bg-[#fff2f8] border-[#d94884]'
                          : 'bg-white border-dashed border-[#d8b4c8]'
                      }`}
                    >
                      <p className="font-pixel text-[10px] text-[#5e2a45]">
                        🪑 Silla {s.index + 1}
                      </p>
                      <p className="font-body text-xs font-bold text-[#2f1d2e] truncate">
                        {seatName}
                      </p>
                      <p className="font-pixel text-[9px] mt-0.5 text-[#1f7a44]">
                        {occupied ? (seatReady ? '✓ ¡Listo!' : '⏳ Esperando...') : 'Vacía'}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Optional 0 / 1 / 2 Smart Robot Bots */}
              <div className="p-2.5 bg-[#f2f4f8] border-2 border-[#7c8798] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[10px] text-[#2f3642]">
                    🤖 Bots Inteligentes (grises):
                  </span>
                  <div className="flex gap-1">
                    {[0, 1, 2].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => {
                          retroAudio.playClick(sfxEnabled, volume);
                          if (count > 0) retroAudio.playRobotBeep(sfxEnabled, volume);
                          setParkBotCount(count);
                          parkBotCountRef.current = count;
                          parkLobbyStateRef.current.botCount = count;
                          onlineClientRef.current?.sendParkLobbyState({
                            seatIndex: parkSeatIndex,
                            ready: parkReady,
                            selectedGame: parkSelectedGame,
                            botCount: count,
                            character: sessionConfig.p1Character,
                          });
                        }}
                        className={`px-2 py-1 border font-pixel text-[10px] ${
                          parkBotCount === count
                            ? 'bg-[#5c6470] text-white border-[#2a303a]'
                            : 'bg-white text-[#4b5360] border-[#a8b0bd]'
                        }`}
                      >
                        {count}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="font-body text-[10px] text-[#4e5663]">
                  {parkBotCount === 0
                    ? 'Sin bots (solo jugadores reales).'
                    : parkBotCount === 1
                      ? 'Se une Robotina (gris, hace ruiditos de robot).'
                      : 'Se unen Robotina y Alfa-5 (grises, hacen ruiditos de robot).'}
                </p>
              </div>

              {/* Game Picker */}
              <div className="space-y-1.5">
                <span className="block font-pixel text-[10px] text-[#7a5408]">
                  🎮 Elige el minijuego multijugador:
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['jump_rope', '🌲 Salta la Cuerda'],
                      ['kart_race', '🏎️ Carreras Bocas'],
                      ['parkour', '☁️ Parkour 50'],
                      ['equilibrion', '🌋 Equilibrion'],
                      ['mini_scream', '👻 El Scream'],
                      ['manzanotas', '🍎 Manzanotas'],
                      ['find_rabbit', '🐰 Conejo'],
                      ['tag', '🌈 Las Traes'],
                      ['floor_lava', '🔥 Piso es Lava'],
                      ['tomato_soccer', '🍅 Fútbol Tomate'],
                    ] as Array<[MultiplayerGameId, string]>
                  ).map(([gid, label]) => (
                    <button
                      key={gid}
                      type="button"
                      onClick={() => {
                        retroAudio.playClick(sfxEnabled, volume);
                        setParkSelectedGame(gid);
                        parkLobbyStateRef.current.selectedGame = gid;
                        onlineClientRef.current?.sendParkLobbyState({
                          seatIndex: parkSeatIndex,
                          ready: parkReady,
                          selectedGame: gid,
                          botCount: parkBotCount,
                          character: sessionConfig.p1Character,
                        });
                      }}
                      className={`px-2 py-1.5 border-2 font-pixel text-[10px] text-left truncate ${
                        parkSelectedGame === gid
                          ? 'bg-[#ffe678] border-[#c48312] text-[#5e3a04]'
                          : 'bg-white border-[#ebd899] text-[#6b5020]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Auto Prompt when fewer than 4 real players */}
              {parkStartPromptOpen && (
                <div className="p-2.5 bg-[#fff4cf] border-2 border-[#d49e1c] space-y-2">
                  <p className="font-pixel text-[11px] text-[#5e3a04]">
                    Hay {1 + Object.keys(parkRemoteSeats).length} jugador(es) real(es) en la mesa (menos de 4). ¿Cómo empezamos?
                  </p>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.playRobotBeep(sfxEnabled, volume);
                        setParkBotCount(2);
                        parkBotCountRef.current = 2;
                        parkLobbyStateRef.current.botCount = 2;
                        const participants = [
                          onlineClientRef.current?.selfId || 'self',
                          ...Object.keys(parkRemoteSeats),
                        ];
                        onlineClientRef.current?.sendParkLaunch({
                          selectedGame: parkSelectedGame,
                          botCount: 2,
                          participants,
                        });
                        setParkLobbyOpen(false);
                        setParkStartPromptOpen(false);
                        if (parkSelectedGame !== 'free') {
                          launchSoloMinigame(parkSelectedGame);
                        }
                      }}
                      className="w-full py-2 bg-[#5c6470] hover:bg-[#49505a] border-2 border-[#2a303a] font-pixel text-[11px] text-white"
                    >
                      🤖 Sí, agregar 2 Bots y empezar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        retroAudio.playStart(sfxEnabled, volume);
                        const participants = [
                          onlineClientRef.current?.selfId || 'self',
                          ...Object.keys(parkRemoteSeats),
                        ];
                        onlineClientRef.current?.sendParkLaunch({
                          selectedGame: parkSelectedGame,
                          botCount: 0,
                          participants,
                        });
                        setParkBotCount(0);
                        parkBotCountRef.current = 0;
                        setParkLobbyOpen(false);
                        setParkStartPromptOpen(false);
                        if (parkSelectedGame !== 'free') {
                          launchSoloMinigame(parkSelectedGame);
                        }
                      }}
                      className="w-full py-2 bg-[#38a162] hover:bg-[#2f8c54] border-2 border-[#1b5e36] font-pixel text-[11px] text-white"
                    >
                      👥 Solo jugadores reales
                    </button>
                    <button
                      type="button"
                      onClick={() => setParkStartPromptOpen(false)}
                      className="w-full py-1.5 bg-white border border-[#c48312] font-pixel text-[10px] text-[#7a5408]"
                    >
                      ⏳ Esperar más jugadores
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Ready + Start */}
            <div className="p-3 bg-white border-t-2 border-[#f4cde0] flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const nextReady = !parkReady;
                  retroAudio.playClick(sfxEnabled, volume);
                  setParkReady(nextReady);
                  parkLobbyStateRef.current.ready = nextReady;
                  onlineClientRef.current?.sendParkLobbyState({
                    seatIndex: parkSeatIndex,
                    ready: nextReady,
                    selectedGame: parkSelectedGame,
                    botCount: parkBotCount,
                    character: sessionConfig.p1Character,
                  });
                }}
                className={`flex-1 min-h-[42px] border-2 font-pixel text-xs ${
                  parkReady
                    ? 'bg-[#7ee69b] border-[#2d9957] text-[#0e4724]'
                    : 'bg-[#ffe8f2] border-[#d94884] text-[#9c2a5d]'
                }`}
              >
                {parkReady ? '✓ ¡Estoy Listo!' : 'Marcar ¡Listo!'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const seatedReal = 1 + Object.keys(parkRemoteSeats).length;
                  if (seatedReal < 4 && !parkStartPromptOpen) {
                    setParkStartPromptOpen(true);
                    return;
                  }
                  const participants = [
                    onlineClientRef.current?.selfId || 'self',
                    ...Object.keys(parkRemoteSeats),
                  ];
                  onlineClientRef.current?.sendParkLaunch({
                    selectedGame: parkSelectedGame,
                    botCount: parkBotCount,
                    participants,
                  });
                  setParkLobbyOpen(false);
                  setParkStartPromptOpen(false);
                  if (parkSelectedGame !== 'free') {
                    launchSoloMinigame(parkSelectedGame);
                  }
                }}
                className="flex-1 min-h-[42px] bg-[#ffe678] hover:bg-[#ffdf52] border-2 border-[#c48312] font-pixel text-xs text-[#5e3a04]"
              >
                ▶ ¡Iniciar!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Multiplayer Mode & Character Switcher Modal */}
      <MultiplayerModal
        isOpen={mpModalOpen}
        initialConfig={sessionConfig}
        sfxEnabled={sfxEnabled}
        hapticsEnabled={hapticsEnabled}
        volume={volume}
        onConfirm={(nextCfg) => {
          setMpModalOpen(false);
          onUpdateSession(nextCfg);
        }}
        onClose={() => setMpModalOpen(false)}
      />
    </div>
  );
};
