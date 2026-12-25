import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { X, Volume2, VolumeX } from 'lucide-react';
import type { CharacterId } from '../three/buildBlackDogModel';
import type { CorreMamaRemotePeer } from './CorreDeMama2D';
import {
  NAHUAL_META_3D,
  type NahualForm,
  buildDad3D,
  buildHouseSegment3D,
  buildHugPickup3D,
  buildKid3D,
  buildLivingRoomTV,
  buildNahual3D,
  buildObstacle3D,
  createAnimeSprite,
  createWallTexture,
  createWoodFloorTexture,
} from '../three/buildCorrePapaModels';

export interface CorreDePapa3DProps {
  playerName: string;
  p1Character: CharacterId;
  p2Character: CharacterId;
  p2Name?: string;
  isOnline: boolean;
  sfxEnabled: boolean;
  volume: number;
  remotePeersRef: React.MutableRefObject<Record<string, CorreMamaRemotePeer>>;
  onSendState?: (state: {
    character?: CharacterId;
    progress: number;
    y: number;
    hp: number;
    ducking: boolean;
    boosted: boolean;
  }) => void;
  onSendWin?: () => void;
  onWinReward?: () => void;
  onSwitchToNivel1?: () => void;
  onClose: () => void;
}

// EXACT 1:1 proportions with Level 1 (CorreDeMama2D): 100px = 1.0 3D world unit!
const PHASE_LEN = 70;
const PHASE3_LEN = 140; // 2x longer Phase 3 Nahual
const PHASE2_START = PHASE_LEN;
const PHASE3_START = PHASE_LEN * 2;
const TRACK_LEN = PHASE3_START + PHASE3_LEN; // 280 units
const HUG_X = PHASE3_START + PHASE3_LEN * 0.78; // 249.2 units
const NAHUAL_ORDER: NahualForm[] = ['wolf', 'owl', 'jaguar', 'snake'];

const DAD_SHOUT_PHRASES = [
  'INARAAAAA!!',
  '¡ESTA NIÑAAAA!!',
  '¡¡CRIAAAAA!!',
  '¡¡MI TELEVISIÓN!!',
  '¡VEN ACÁAAAAA!!',
  '¡NO CORRAAAAS!!',
];

interface ObsData3D {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: string;
  label: string;
  high: boolean;
  hit: boolean;
  broken: boolean;
  breakTime: number;
  pickedByDad: boolean;
  mesh?: THREE.Group;
  lightMesh?: THREE.Mesh;
}

interface PowerUp3D {
  id: number;
  x: number;
  y: number;
  kind: 'soda' | 'pizza';
  collected: boolean;
  mesh: THREE.Mesh;
}

interface Thrown3D {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  hit: boolean;
  targetFloor: 1 | 2;
  mesh: THREE.Mesh;
}

interface SorryShot3D {
  x: number;
  y: number;
  vx: number;
  life: number;
  hit: boolean;
  sprite: THREE.Sprite;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
}

function getBossPhase(wx: number): 1 | 2 | 3 {
  if (wx >= PHASE3_START) return 3;
  if (wx >= PHASE2_START) return 2;
  return 1;
}

function makeDadSoundPlayer() {
  let ctx: AudioContext | null = null;
  let lastIdx = -1;
  const ensure = () => {
    if (!ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };
  const tone = (
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    gainVal: number,
    en: boolean,
    vol: number
  ) => {
    if (!en || vol <= 0.01) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(38, endFreq), now + dur);
    g.gain.setValueAtTime(gainVal * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  };
  return {
    jump: (en: boolean, v: number) => tone(260, 560, 0.14, 'triangle', 0.16, en, v),
    hurt: (en: boolean, v: number) => tone(190, 62, 0.24, 'sawtooth', 0.22, en, v),
    slide: (en: boolean, v: number) => {
      if (!en || v <= 0.01) return;
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const len = Math.floor(ac.sampleRate * 0.22);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.3);
      const n = ac.createBufferSource();
      n.buffer = buf;
      const f = ac.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1500, now);
      f.frequency.exponentialRampToValueAtTime(480, now + 0.2);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.14 * v, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      n.connect(f);
      f.connect(g);
      g.connect(ac.destination);
      n.start(now);
    },
    tvCrash: (en: boolean, v: number) => {
      if (!en || v <= 0.01) return;
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      tone(680, 65, 0.36, 'sawtooth', 0.26, en, v);
      const len = Math.floor(ac.sampleRate * 0.48);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.25);
      const n = ac.createBufferSource();
      n.buffer = buf;
      const f = ac.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.setValueAtTime(1100, now);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.28 * v, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      n.connect(f);
      f.connect(g);
      g.connect(ac.destination);
      n.start(now);
      [2800, 3400, 2100].forEach((fr, i) => setTimeout(() => tone(fr, fr * 0.72, 0.1, 'triangle', 0.1, en, v), 45 + i * 48));
    },
    dadShout: (en: boolean, v: number, forced?: number) => {
      if (!en || v <= 0.01) return;
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      let idx = typeof forced === 'number' ? forced % 4 : Math.floor(Math.random() * 4);
      if (typeof forced !== 'number' && idx === lastIdx) idx = (idx + 1) % 4;
      lastIdx = idx;

      // Deep booming fatherly roar layered with expressive shout harmonic!
      const bass = ac.createOscillator();
      const shout = ac.createOscillator();
      const vib = ac.createOscillator();
      const vibG = ac.createGain();
      const filt = ac.createBiquadFilter();
      const g = ac.createGain();
      bass.type = 'sawtooth';
      shout.type = idx % 2 === 0 ? 'sawtooth' : 'square';
      filt.type = 'bandpass';
      filt.Q.value = 2.6;

      if (idx === 0) {
        bass.frequency.setValueAtTime(135, now);
        bass.frequency.exponentialRampToValueAtTime(220, now + 0.16);
        bass.frequency.exponentialRampToValueAtTime(72, now + 0.72);
        shout.frequency.setValueAtTime(420, now);
        shout.frequency.exponentialRampToValueAtTime(980, now + 0.16);
        shout.frequency.exponentialRampToValueAtTime(290, now + 0.72);
        filt.frequency.setValueAtTime(640, now);
        filt.frequency.exponentialRampToValueAtTime(1250, now + 0.25);
      } else if (idx === 1) {
        bass.frequency.setValueAtTime(160, now);
        bass.frequency.exponentialRampToValueAtTime(88, now + 0.34);
        bass.frequency.exponentialRampToValueAtTime(185, now + 0.56);
        shout.frequency.setValueAtTime(580, now);
        shout.frequency.exponentialRampToValueAtTime(1280, now + 0.14);
        shout.frequency.exponentialRampToValueAtTime(460, now + 0.68);
        filt.frequency.setValueAtTime(950, now);
      } else if (idx === 2) {
        bass.frequency.setValueAtTime(195, now);
        bass.frequency.exponentialRampToValueAtTime(110, now + 0.26);
        bass.frequency.exponentialRampToValueAtTime(68, now + 0.64);
        shout.frequency.setValueAtTime(740, now);
        shout.frequency.exponentialRampToValueAtTime(1520, now + 0.12);
        shout.frequency.exponentialRampToValueAtTime(380, now + 0.62);
        filt.frequency.setValueAtTime(1180, now);
      } else {
        bass.frequency.setValueAtTime(115, now);
        bass.frequency.exponentialRampToValueAtTime(260, now + 0.2);
        bass.frequency.exponentialRampToValueAtTime(64, now + 0.74);
        shout.frequency.setValueAtTime(360, now);
        shout.frequency.exponentialRampToValueAtTime(1160, now + 0.22);
        shout.frequency.exponentialRampToValueAtTime(310, now + 0.72);
        filt.frequency.setValueAtTime(820, now);
      }
      vib.frequency.setValueAtTime(24 + idx * 5, now);
      vibG.gain.setValueAtTime(42, now);
      vib.connect(vibG);
      vibG.connect(shout.frequency);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.2 * v, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.76);
      bass.connect(filt);
      shout.connect(filt);
      filt.connect(g);
      g.connect(ac.destination);
      bass.start(now);
      shout.start(now);
      vib.start(now);
      bass.stop(now + 0.78);
      shout.stop(now + 0.78);
      vib.stop(now + 0.78);
    },
    throwProp: (en: boolean, v: number) => tone(380, 150, 0.18, 'square', 0.12, en, v),
    soda: (en: boolean, v: number) => {
      tone(440, 880, 0.18, 'triangle', 0.16, en, v);
      setTimeout(() => tone(660, 1180, 0.16, 'sine', 0.14, en, v), 85);
    },
    pizza: (en: boolean, v: number) => {
      tone(523, 659, 0.14, 'sine', 0.15, en, v);
      setTimeout(() => tone(659, 784, 0.16, 'sine', 0.15, en, v), 90);
    },
    sorryLaunch: (en: boolean, v: number) => {
      tone(587.33, 880, 0.16, 'triangle', 0.15, en, v);
      setTimeout(() => tone(880, 1174.66, 0.14, 'sine', 0.12, en, v), 55);
    },
    sorryHit: (en: boolean, v: number) => {
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => setTimeout(() => tone(n, n * 1.03, 0.24, 'sine', 0.14, en, v), i * 45));
    },
    nahualMorph: (en: boolean, v: number) => {
      tone(130, 520, 0.26, 'sawtooth', 0.18, en, v);
      setTimeout(() => tone(520, 110, 0.26, 'triangle', 0.15, en, v), 140);
    },
    objectBreak: (en: boolean, v: number) => tone(220, 66, 0.2, 'sawtooth', 0.18, en, v),
    hugCalm: (en: boolean, v: number) => {
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((n, i) => setTimeout(() => tone(n, n * 1.01, 0.55, 'sine', 0.14, en, v), i * 130));
    },
  };
}

function buildCourse3D(multiSpacing: boolean): { obstacles: ObsData3D[]; upperObstacles: ObsData3D[]; puSpecs: Array<{ id: number; x: number; y: number; kind: 'soda' | 'pizza' }> } {
  const obstacles: ObsData3D[] = [];
  const upperObstacles: ObsData3D[] = [];
  const puSpecs: Array<{ id: number; x: number; y: number; kind: 'soda' | 'pizza' }> = [];
  const floorItems = [
    { kind: 'chair', label: 'Silla', w: 0.5, h: 0.6 },
    { kind: 'bed', label: 'Cama', w: 0.86, h: 0.48 },
    { kind: 'plant_pot', label: 'Maceta', w: 0.46, h: 0.56 },
    { kind: 'toy', label: 'Juguetes', w: 0.58, h: 0.44 },
  ];
  const highItems = [
    { kind: 'hanging_lamp', label: 'Lámpara', w: 0.58, h: 0.44 },
    { kind: 'hanging_pot', label: 'Maceta colgante', w: 0.52, h: 0.46 },
    { kind: 'christmas_ornament', label: 'Adorno navideño', w: 0.66, h: 0.44 },
  ];
  let oid = 1;
  let uoid = 1;
  let pid = 1;
  const multiFactor = multiSpacing ? 1.3 : 1.0;

  for (let ph = 0; ph < 3; ph++) {
    const baseOff = ph === 2 ? PHASE3_START : ph * PHASE_LEN;
    const phLen = ph === 2 ? PHASE3_LEN : PHASE_LEN;
    const phase3Extra = ph === 2 ? 1.3 : 1.0;
    const step = ((ph === 0 ? 2.7 : ph === 1 ? 2.45 : 2.3) * 1.3 * multiFactor * phase3Extra);
    const startOffset = ph === 0 ? 4.4 : 1.4;
    for (let x = startOffset; x < phLen - 1.6; x += step) {
      const absX = baseOff + x + (((oid * 29) % 36) / 100);
      if (Math.abs(absX - HUG_X) < 2.2) continue;
      const isHigh = oid % 3 === 0 || (ph === 2 && oid % 5 === 2);
      const pick = isHigh ? highItems[(oid + ph) % highItems.length] : floorItems[(oid * 3 + ph) % floorItems.length];
      obstacles.push({
        id: oid++,
        x: absX,
        y: isHigh ? 0.66 : 0,
        w: pick.w,
        h: pick.h,
        kind: pick.kind,
        label: pick.label,
        high: isHigh,
        hit: false,
        broken: false,
        breakTime: 0,
        pickedByDad: false,
      });

      const uHigh = uoid % 4 === 0;
      const uPick = uHigh ? highItems[(uoid + 1 + ph) % highItems.length] : floorItems[(uoid * 2 + 1 + ph) % floorItems.length];
      upperObstacles.push({
        id: uoid++,
        x: absX + 1.2,
        y: uHigh ? 0.66 : 0,
        w: uPick.w,
        h: uPick.h,
        kind: uPick.kind,
        label: uPick.label,
        high: uHigh,
        hit: false,
        broken: false,
        breakTime: 0,
        pickedByDad: false,
      });

      if (oid % (ph === 2 ? 2 : 3) === 0) {
        puSpecs.push({
          id: pid++,
          x: baseOff + x + step * 0.5,
          y: pid % 2 === 0 ? 0.84 : 0.28,
          kind: pid % 2 === 0 ? 'soda' : 'pizza',
        });
      }
    }
  }
  return { obstacles, upperObstacles, puSpecs };
}

// Pre-allocated GC-free scratch vectors
const _vA = new THREE.Vector3();

export const CorreDePapa3D: React.FC<CorreDePapa3DProps> = ({
  playerName,
  p1Character,
  p2Character,
  p2Name = 'Amigo',
  isOnline,
  sfxEnabled,
  volume,
  remotePeersRef,
  onSendState,
  onSendWin,
  onWinReward,
  onSwitchToNivel1,
  onClose,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<'intro' | 'playing' | 'ending' | 'victory' | 'gameover'>('intro');
  const [muted, setMuted] = useState(!sfxEnabled);
  const [layoutMode, setLayoutMode] = useState<2 | 4>(2);
  const [hud, setHud] = useState({
    hp: 100,
    progress: 0,
    boosted: false,
    slowed: false,
    dadDist: 16,
    bossPhase: 1 as 1 | 2 | 3,
    nahualForm: 'wolf' as NahualForm,
    brokenCount: 0,
    sorryCd: 0,
    playerCount: 2,
    introMsg: '🎮 ¡Jugando en la sala...!',
    endingMsg: '',
  });

  const propsRef = useRef({ playerName, p1Character, p2Character, p2Name, isOnline, volume, onSendState, onSendWin, onWinReward });
  useEffect(() => {
    propsRef.current = { playerName, p1Character, p2Character, p2Name, isOnline, volume, onSendState, onSendWin, onWinReward };
  }, [playerName, p1Character, p2Character, p2Name, isOnline, volume, onSendState, onSendWin, onWinReward]);

  const inputRef = useRef({ jump: false, duck: false, dash: false });
  const phaseRef = useRef<'intro' | 'playing' | 'ending' | 'victory' | 'gameover'>('intro');
  const mutedRef = useRef(!sfxEnabled);
  const layoutModeRef = useRef<2 | 4>(2);
  const restartRef = useRef<() => void>(() => {});
  const skipIntroRef = useRef<() => void>(() => {});
  const sorryRef = useRef<() => void>(() => {});

  useEffect(() => { mutedRef.current = muted; }, [muted]);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { layoutModeRef.current = layoutMode; }, [layoutMode]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // Software WebGL detection from GPU renderer string (never UA)
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);
    mount.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161428);
    scene.fog = new THREE.Fog(0x161428, 12, 34);

    // Studio environment map for crisp PBR reflections on Dad's glasses & metal trim
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const aspect = (mount.clientWidth || window.innerWidth) / Math.max(1, mount.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(44, aspect, 0.1, 80);
    camera.position.set(1.8, 1.8, 7.6);
    camera.lookAt(1.8, 1.1, 0);

    // Warm/cool 3-point lighting rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x4b2e1f, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe9c2, 1.85);
    keyLight.position.set(4, 9, 8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);
    scene.add(keyLight.target);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 0.72);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    // Procedural house textures
    const wallTex = createWallTexture(maxAniso);
    const floorTex = createWoodFloorTexture(maxAniso);

    // Seamless recycling house corridor segments (8 x 6 units wide)
    const SEG_W = 6;
    const NUM_SEGS = 9;
    const houseSegs1: THREE.Group[] = [];
    const houseSegs2: THREE.Group[] = [];
    for (let i = 0; i < NUM_SEGS; i++) {
      const s1 = buildHouseSegment3D(wallTex, floorTex, SEG_W, false, i);
      s1.position.x = (i - 2) * SEG_W;
      scene.add(s1);
      houseSegs1.push(s1);

      const s2 = buildHouseSegment3D(wallTex, floorTex, SEG_W, true, i);
      s2.position.x = (i - 2) * SEG_W;
      s2.visible = false;
      scene.add(s2);
      houseSegs2.push(s2);
    }

    // Living room TV setup for the intro!
    const tvRig = buildLivingRoomTV(maxAniso);
    tvRig.group.position.set(3.2, 0, -0.35);
    scene.add(tvRig.group);

    // Floating Hug Pickup right at HUG_X (replaces dog toy!)
    const hugRig = buildHugPickup3D();
    hugRig.group.position.set(HUG_X, 0, 0);
    scene.add(hugRig.group);

    // Hero actors
    const dadRig = buildDad3D(maxAniso);
    scene.add(dadRig.root);

    const nahualGroup = new THREE.Group();
    nahualGroup.visible = false;
    scene.add(nahualGroup);
    const nahualModels: Record<NahualForm, THREE.Group> = {
      wolf: buildNahual3D('wolf'),
      owl: buildNahual3D('owl'),
      jaguar: buildNahual3D('jaguar'),
      snake: buildNahual3D('snake'),
    };
    NAHUAL_ORDER.forEach((f) => {
      nahualModels[f].visible = f === 'wolf';
      nahualGroup.add(nahualModels[f]);
    });

    const p1Rig = buildKid3D(propsRef.current.p1Character, 1.0);
    scene.add(p1Rig.root);
    const buddyRig = buildKid3D(propsRef.current.p2Character, 0.94);
    scene.add(buddyRig.root);
    const upperBotRigs = [buildKid3D('robotina', 0.9), buildKid3D('alfa5', 0.9)];
    upperBotRigs.forEach((r) => {
      r.root.visible = false;
      scene.add(r.root);
    });

    // Dynamic remote peer rigs (up to 3 remotes + self = 4!)
    const remoteRigs = new Map<string, ReturnType<typeof buildKid3D>>();

    // Speed-trail ("estela de velocidad") ribbon planes behind P1 during 3s boost
    const trailGroup = new THREE.Group();
    scene.add(trailGroup);
    const trailMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1.15, 0.08 + (i % 2) * 0.05),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x38bdf8 : 0xfde047,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      m.position.set(-0.6 - i * 0.18, 0.2 + i * 0.13, -0.05 + i * 0.03);
      m.visible = false;
      trailGroup.add(m);
      trailMeshes.push(m);
    }

    // Course containers
    const obsGroup = new THREE.Group();
    scene.add(obsGroup);
    const upperObsGroup = new THREE.Group();
    scene.add(upperObsGroup);
    const puGroup = new THREE.Group();
    scene.add(puGroup);
    const fxGroup = new THREE.Group();
    scene.add(fxGroup);

    // Pre-built shout sprite container beside Dad
    let activeShoutSprite: THREE.Sprite | null = null;
    const setShoutSprite = (text: string, style: 'inara' | 'rage' | 'sorry') => {
      if (activeShoutSprite) {
        scene.remove(activeShoutSprite);
        (activeShoutSprite.material as THREE.SpriteMaterial).map?.dispose();
        activeShoutSprite.material.dispose();
        activeShoutSprite = null;
      }
      const sp = createAnimeSprite(text, {
        fgTop: style === 'sorry' ? '#fbcfe8' : '#fef08a',
        fgMid: style === 'sorry' ? '#f472b6' : '#f97316',
        fgBot: style === 'sorry' ? '#38bdf8' : '#dc2626',
        skew: true,
        speedLines: style !== 'sorry',
      });
      sp.scale.set(2.8, 0.88, 1);
      scene.add(sp);
      activeShoutSprite = sp;
    };

    const sound = makeDadSoundPlayer();

    let course = buildCourse3D(true);
    let currentMulti = true;
    let powerUps: PowerUp3D[] = [];
    let thrownProps: Thrown3D[] = [];
    let sorryShots: SorryShot3D[] = [];
    let particles: Particle3D[] = [];

    const populateCourseMeshes = () => {
      while (obsGroup.children.length) obsGroup.remove(obsGroup.children[0]);
      while (upperObsGroup.children.length) upperObsGroup.remove(upperObsGroup.children[0]);
      while (puGroup.children.length) puGroup.remove(puGroup.children[0]);
      powerUps = [];

      course.obstacles.forEach((ob) => {
        const built = buildObstacle3D(ob.kind);
        built.group.position.set(ob.x + ob.w * 0.5, ob.y, 0);
        built.group.visible = false;
        ob.mesh = built.group;
        ob.lightMesh = built.lightMesh;
        obsGroup.add(built.group);
      });
      course.upperObstacles.forEach((ob) => {
        const built = buildObstacle3D(ob.kind);
        built.group.position.set(ob.x + ob.w * 0.5, 2.85 + ob.y, 0);
        built.group.visible = false;
        ob.mesh = built.group;
        ob.lightMesh = built.lightMesh;
        upperObsGroup.add(built.group);
      });
      course.puSpecs.forEach((pu) => {
        const mat = new THREE.MeshStandardMaterial({
          color: pu.kind === 'soda' ? 0x38bdf8 : 0xfacc15,
          emissive: pu.kind === 'soda' ? 0x0284c7 : 0xd97706,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.3,
        });
        const mesh = new THREE.Mesh(
          pu.kind === 'soda' ? new THREE.CylinderGeometry(0.11, 0.11, 0.28, 10) : new THREE.ConeGeometry(0.16, 0.22, 3),
          mat
        );
        mesh.position.set(pu.x, pu.y + 0.22, 0.1);
        mesh.visible = false;
        puGroup.add(mesh);
        powerUps.push({ ...pu, collected: false, mesh });
      });
    };
    populateCourseMeshes();

    const spawnParticles3D = (x: number, y: number, count: number, color: number, speed = 1.8) => {
      const geo = new THREE.SphereGeometry(0.06, 6, 6);
      for (let i = 0; i < count; i++) {
        if (particles.length > 90) break;
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 }));
        m.position.set(x, y, (Math.random() - 0.5) * 0.4);
        fxGroup.add(m);
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.4 + Math.random() * 0.75);
        particles.push({
          x,
          y,
          z: m.position.z,
          vx: Math.cos(ang) * spd,
          vy: Math.abs(Math.sin(ang)) * spd + 0.6,
          vz: (Math.random() - 0.5) * 1.1,
          life: 0,
          maxLife: 0.5 + Math.random() * 0.35,
          mesh: m,
        });
      }
    };

    // Game simulation state
    let introTimer = 0;
    let tvBroken = false;
    let endingTimer = 0;
    let endSoundPlayed = false;
    let winSent = false;
    let rewardGiven = false;
    let lastBossPhase: 1 | 2 | 3 = 1;
    let nahualForm: NahualForm = 'wolf';
    let nahualFormIdx = 0;
    let nahualPrevForm: NahualForm = 'wolf';
    let nahualMorphBlend = 1.0;
    let nahualMorphTimer = 5.4;
    let brokenCount = 0;
    let shoutTimer = 0;
    let shoutCd = 2.6;
    let shoutStyle: 'inara' | 'rage' | 'sorry' = 'inara';
    let lastPhraseIdx = -1;
    let sorryCd = 0;
    let camLeadLerp = 0.34;
    let camX = 1.8;
    let camZ = 7.4;
    let screenShake = 0;
    let hudAccum = 0;
    let netAccum = 0;
    let wasDucking = false;
    let throwCount = 0;
    let time = 0;

    const p = {
      x: 1.8,
      y: 0,
      vy: 0,
      hp: 100,
      grounded: true,
      ducking: false,
      slideTimer: 0,
      boostTimer: 0,
      slowTimer: 0,
      invuln: 0,
      dashCd: 0,
      runCycle: 0,
      hurtFlash: 0,
    };
    const dad = {
      x: -0.95,
      y: 0,
      throwCd: 4.4,
      throwWarnTimer: 0,
      pendingThrow: null as null | { kind: string; targetFloor: 1 | 2 },
      runCycle: 0,
      stunTimer: 0,
      noSnapAfterSorry: false,
    };
    const buddy = { x: 1.2, y: 0, vy: 0, runCycle: 0.8 };
    const upperBots = [
      { x: 1.65, y: 0, vy: 0, offsetX: -0.12, runCycle: 0.4 },
      { x: 1.02, y: 0, vy: 0, offsetX: -0.82, runCycle: 1.4 },
    ];

    const clearDynamicFx = () => {
      thrownProps.forEach((t) => fxGroup.remove(t.mesh));
      thrownProps = [];
      sorryShots.forEach((s) => {
        fxGroup.remove(s.sprite);
        (s.sprite.material as THREE.SpriteMaterial).map?.dispose();
        s.sprite.material.dispose();
      });
      sorryShots = [];
      particles.forEach((pt) => fxGroup.remove(pt.mesh));
      particles = [];
    };

    const resetGame = () => {
      clearDynamicFx();
      course = buildCourse3D(currentMulti);
      populateCourseMeshes();
      tvRig.group.visible = true;
      (tvRig.screenMesh.material as THREE.MeshBasicMaterial).map = tvRig.screenOkTex;
      tvRig.toyBall.position.set(-1.3, 0.14, 0.32);
      tvBroken = false;
      introTimer = 0;
      endingTimer = 0;
      endSoundPlayed = false;
      winSent = false;
      rewardGiven = false;
      lastBossPhase = 1;
      nahualForm = 'wolf';
      nahualPrevForm = 'wolf';
      nahualMorphBlend = 1.0;
      nahualFormIdx = 0;
      nahualMorphTimer = 5.4;
      brokenCount = 0;
      shoutTimer = 0;
      shoutCd = 2.6;
      lastPhraseIdx = -1;
      sorryCd = 0;
      camLeadLerp = 0.34;
      screenShake = 0;
      wasDucking = false;
      throwCount = 0;
      Object.assign(p, { x: 1.8, y: 0, vy: 0, hp: 100, grounded: true, ducking: false, slideTimer: 0, boostTimer: 0, slowTimer: 0, invuln: 0, dashCd: 0, runCycle: 0, hurtFlash: 0 });
      Object.assign(dad, { x: -0.95, y: 0, throwCd: 4.4, throwWarnTimer: 0, pendingThrow: null, runCycle: 0, stunTimer: 0, noSnapAfterSorry: false });
      buddy.x = 1.2;
      buddy.y = 0;
      buddy.vy = 0;
      dadRig.root.visible = true;
      dadRig.headGroup.scale.setScalar(1);
      dadRig.setFace('calm');
      nahualGroup.visible = false;
      if (activeShoutSprite) activeShoutSprite.visible = false;
      phaseRef.current = 'intro';
      setPhase('intro');
    };
    restartRef.current = resetGame;

    skipIntroRef.current = () => {
      if (phaseRef.current === 'intro') {
        tvRig.group.visible = false;
        dadRig.setFace('angry');
        phaseRef.current = 'playing';
        setPhase('playing');
      }
    };

    sorryRef.current = () => {
      if (phaseRef.current !== 'playing') return;
      if (getBossPhase(p.x) < 2) return;
      if (sorryCd > 0) return;
      sorryCd = 4.5;
      const sp = createAnimeSprite('Lo siento pa', {
        fgTop: '#ffffff',
        fgMid: '#fbcfe8',
        fgBot: '#38bdf8',
        skew: true,
        fontSize: 56,
      });
      sp.scale.set(2.3, 0.72, 1);
      sp.position.set(p.x - 0.18, p.y + 0.58, 0.3);
      fxGroup.add(sp);
      sorryShots.push({ x: p.x - 0.18, y: p.y + 0.58, vx: -2.3, life: 0, hit: false, sprite: sp });
      sound.sorryLaunch(!mutedRef.current, propsRef.current.volume);
      spawnParticles3D(p.x - 0.2, p.y + 0.58, 6, 0xec4899, 1.5);
    };

    const animateKidRig = (rig: ReturnType<typeof buildKid3D>, runCycle: number, y: number, sliding: boolean, hugging = false) => {
      rig.root.position.set(0, y, 0);
      if (hugging) {
        rig.bodyGroup.rotation.z = 0;
        rig.bodyGroup.position.y = 0;
        rig.leftArm.rotation.z = 1.15;
        rig.rightArm.rotation.z = 1.15;
        rig.leftLeg.rotation.z = 0;
        rig.rightLeg.rotation.z = 0;
      } else if (sliding) {
        rig.bodyGroup.rotation.z = 0.72; // Lean back baseball slide!
        rig.bodyGroup.position.y = -0.14;
        rig.leftLeg.rotation.z = -0.85;
        rig.rightLeg.rotation.z = -0.55;
        rig.leftArm.rotation.z = -0.7;
        rig.rightArm.rotation.z = 0.5;
      } else if (y > 0.05) {
        rig.bodyGroup.rotation.z = -0.1;
        rig.bodyGroup.position.y = 0;
        rig.leftLeg.rotation.z = 0.5;
        rig.rightLeg.rotation.z = -0.4;
        rig.leftArm.rotation.z = -0.6;
        rig.rightArm.rotation.z = 0.6;
      } else {
        const s = Math.sin(runCycle * 11);
        rig.bodyGroup.rotation.z = -0.12;
        rig.bodyGroup.position.y = Math.abs(s) * 0.055;
        rig.leftLeg.rotation.z = s * 0.75;
        rig.rightLeg.rotation.z = -s * 0.75;
        rig.leftArm.rotation.z = -s * 0.75;
        rig.rightArm.rotation.z = s * 0.75;
      }
    };

    const pickNextPhrase = () => {
      let i = Math.floor(Math.random() * DAD_SHOUT_PHRASES.length);
      if (i === lastPhraseIdx) i = (i + 1) % DAD_SHOUT_PHRASES.length;
      lastPhraseIdx = i;
      return DAD_SHOUT_PHRASES[i];
    };

    const triggerShout = (text: string, dur: number, style: 'inara' | 'rage' | 'sorry') => {
      shoutTimer = dur;
      shoutStyle = style;
      setShoutSprite(text, style);
    };

    // Main loop with mandatory software-WebGL afterDraw pacing!
    let frameId = 0;
    let disposed = false;
    let lastTs = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const nowTs = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (nowTs - lastTs) / 1000));
      lastTs = nowTs;
      time += dt;

      const cfg = propsRef.current;
      const activeRemotes = Object.values(remotePeersRef.current)
        .filter((rp) => Date.now() - rp.updatedAt < 5500)
        .slice(0, 3);
      const slotCount = cfg.isOnline && activeRemotes.length >= 1 ? Math.min(4, 1 + activeRemotes.length) : layoutModeRef.current;
      const isMulti = slotCount >= 2;
      const isFour = slotCount >= 3;
      if (isMulti !== currentMulti) {
        currentMulti = isMulti;
        course = buildCourse3D(isMulti);
        populateCourseMeshes();
      }

      // Recycle corridor segments seamlessly around camera X
      houseSegs1.forEach((s, i) => {
        const base = Math.floor((camX - 18) / SEG_W) * SEG_W + i * SEG_W;
        s.position.x = base;
        s.visible = !isFour;
      });
      houseSegs2.forEach((s, i) => {
        const base = Math.floor((camX - 18) / SEG_W) * SEG_W + i * SEG_W;
        s.position.x = base;
        s.visible = isFour;
      });

      if (phaseRef.current === 'intro') {
        // Living-room TV-breaking intro cutscene!
        introTimer += dt;
        tvRig.group.visible = true;
        p1Rig.root.position.set(1.2, 0, 0.25);
        buddyRig.root.position.set(0.35, 0, 0.15);
        animateKidRig(p1Rig, time * 1.4, Math.abs(Math.sin(time * 5)) * 0.22, false);
        animateKidRig(buddyRig, time * 1.6, Math.abs(Math.cos(time * 5)) * 0.18, false);

        if (introTimer < 1.2) {
          // Kids playfully kick the soccer ball toward the TV!
          const t = introTimer / 1.2;
          tvRig.toyBall.position.set(-1.7 + t * 1.65, 0.14 + Math.sin(t * Math.PI) * 1.12, 0.35 - t * 0.22);
          dadRig.root.visible = false;
        } else if (!tvBroken) {
          tvBroken = true;
          (tvRig.screenMesh.material as THREE.MeshBasicMaterial).map = tvRig.screenBrokenTex;
          (tvRig.screenMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
          sound.tvCrash(!mutedRef.current, cfg.volume);
          screenShake = 0.22;
          spawnParticles3D(3.2, 1.06, 18, 0xfde047, 2.8);
          spawnParticles3D(3.2, 1.06, 12, 0x38bdf8, 2.4);
          spawnParticles3D(3.2, 1.06, 10, 0x94a3b8, 1.6);
          setHud((h) => ({ ...h, introMsg: '💥📺 ¡¡ROMPIMOS LA TELE DE PAPÁ!!' }));
        } else {
          // Ball bounces off shattered TV & Dad storms in furious!
          const t2 = introTimer - 1.2;
          tvRig.toyBall.position.set(-0.05 - Math.min(2.2, t2 * 1.9), Math.max(0.14, 0.9 - t2 * 1.6), 0.35);
          dadRig.root.visible = true;
          const enterT = Math.min(1, t2 / 0.8);
          dadRig.root.position.set(-2.4 + enterT * 2.1, 0, 0);
          dadRig.headGroup.scale.setScalar(1.0 + enterT * 0.15);
          dadRig.setFace(t2 > 0.7 ? 'scream' : 'angry');
          dadRig.leftLeg.rotation.z = Math.sin(time * 12) * 0.6 * (1 - enterT);
          dadRig.rightLeg.rotation.z = -Math.sin(time * 12) * 0.6 * (1 - enterT);
          if (t2 > 0.7 && shoutTimer <= 0) {
            triggerShout('¡¡MI TELEVISIÓN!!', 1.8, 'rage');
            sound.dadShout(!mutedRef.current, cfg.volume, 3);
            setHud((h) => ({ ...h, introMsg: '😡🏃 ¡CORRE! ¡PAPÁ VIENE POR TI!' }));
          }
          if (introTimer > 3.6) {
            tvRig.group.visible = false;
            dadRig.headGroup.scale.setScalar(1);
            dadRig.setFace('angry');
            phaseRef.current = 'playing';
            setPhase('playing');
          }
        }
        camX = THREE.MathUtils.damp(camX, 1.75, 5, dt);
        camZ = THREE.MathUtils.damp(camZ, 7.1, 5, dt);
      } else if (phaseRef.current === 'playing') {
        tvRig.group.visible = false;
        const bossPhaseNow = getBossPhase(p.x);

        // Slide ("resbalón"): tap triggers 0.55s glide, hold continues — NEVER loses speed!
        if (p.grounded && inputRef.current.duck && !wasDucking) {
          p.slideTimer = 0.55;
          sound.slide(!mutedRef.current, cfg.volume);
          spawnParticles3D(p.x - 0.15, 0.08, 6, 0xfde68a, 1.4);
        }
        wasDucking = inputRef.current.duck;
        p.slideTimer = Math.max(0, p.slideTimer - dt);
        if (inputRef.current.jump && p.grounded) p.slideTimer = 0;
        p.ducking = p.grounded && (inputRef.current.duck || p.slideTimer > 0);

        const baseSpeed = 2.4;
        const targetCamLead = bossPhaseNow >= 2 ? 0.58 : 0.34;
        camLeadLerp = THREE.MathUtils.damp(camLeadLerp, targetCamLead, 2.2, dt);
        const phaseLeadMult = bossPhaseNow >= 2 ? 1.12 : 1.0;

        if (inputRef.current.dash && p.dashCd <= 0) {
          p.boostTimer = Math.max(p.boostTimer, 3.0); // Full 3-second speed-trail!
          p.dashCd = 4.6;
          sound.soda(!mutedRef.current, cfg.volume);
          spawnParticles3D(p.x - 0.15, p.y + 0.35, 10, 0x38bdf8, 2.2);
          spawnParticles3D(p.x - 0.2, p.y + 0.4, 6, 0xfde047, 2.0);
        }
        const speedMult =
          (p.boostTimer > 0 ? 1.58 : 1.0) *
          (p.slowTimer > 0 ? (p.ducking ? 0.85 : 0.56) : 1.0) *
          (p.ducking ? 1.12 : 1.0) *
          phaseLeadMult;

        p.boostTimer = Math.max(0, p.boostTimer - dt);
        p.slowTimer = Math.max(0, p.slowTimer - dt);
        p.invuln = Math.max(0, p.invuln - dt);
        p.hurtFlash = Math.max(0, p.hurtFlash - dt);
        p.dashCd = Math.max(0, p.dashCd - dt);
        sorryCd = Math.max(0, sorryCd - dt);
        p.x += baseSpeed * speedMult * dt;
        p.runCycle += dt * speedMult;

        if (inputRef.current.jump && p.grounded) {
          p.vy = 5.75;
          p.grounded = false;
          p.ducking = false;
          sound.jump(!mutedRef.current, cfg.volume);
          spawnParticles3D(p.x, 0.06, 5, 0xe2e8f0, 1.3);
        }
        p.vy -= 12.8 * dt;
        p.y += p.vy * dt;
        if (p.y <= 0) {
          p.y = 0;
          p.vy = 0;
          p.grounded = true;
        }

        // Slide sparks
        if (p.grounded && p.ducking && Math.random() < 0.45) {
          spawnParticles3D(p.x - 0.18, 0.05, 1, 0xfacc15, 1.2);
        }

        // Position P1, speed trail & buddy
        p1Rig.root.position.set(p.x, p.y, 0.12);
        animateKidRig(p1Rig, p.runCycle, p.y, p.ducking);
        p1Rig.shieldRing.visible = p.invuln > 0;
        if (p.invuln > 0) p1Rig.shieldRing.rotation.z = time * 6;
        p1Rig.root.visible = !(p.invuln > 0 && Math.floor(time * 16) % 2 === 0);

        trailGroup.position.set(p.x, p.y, 0.12);
        trailMeshes.forEach((tm, idx) => {
          tm.visible = p.boostTimer > 0;
          if (tm.visible) tm.scale.x = 0.8 + Math.sin(time * 18 + idx) * 0.35;
        });

        buddy.x += (p.x - 0.78 - buddy.x) * Math.min(1, dt * 4);
        buddy.runCycle += dt * speedMult;
        buddyRig.root.position.set(buddy.x, buddy.y, -0.2);
        buddyRig.root.visible = activeRemotes.length === 0;
        animateKidRig(buddyRig, buddy.runCycle, buddy.y, false);

        upperBotRigs.forEach((ubr, idx) => {
          ubr.root.visible = isFour && activeRemotes.length === 0;
          if (ubr.root.visible) {
            const ub = upperBots[idx];
            ub.x += (p.x + ub.offsetX - ub.x) * Math.min(1, dt * 3.8);
            ub.runCycle += dt * speedMult;
            ubr.root.position.set(ub.x, 2.85 + ub.y, -0.1);
            animateKidRig(ubr, ub.runCycle, 0, false);
          }
        });

        // Boss phase transitions & alternating shouts
        if (bossPhaseNow !== lastBossPhase) {
          lastBossPhase = bossPhaseNow;
          screenShake = 0.25;
          if (bossPhaseNow === 2) {
            triggerShout('INARAAAAA!!', 1.4, 'inara');
            sound.dadShout(!mutedRef.current, cfg.volume, 0);
          } else if (bossPhaseNow === 3) {
            nahualPrevForm = 'wolf';
            nahualMorphBlend = 0;
            triggerShout('¡¡CRIAAAAA!!', 1.45, 'inara');
            sound.nahualMorph(!mutedRef.current, cfg.volume);
            sound.dadShout(!mutedRef.current, cfg.volume, 2);
            spawnParticles3D(dad.x, 1.0, 18, 0xa855f7, 2.6);
          }
        }

        shoutCd -= dt;
        if (shoutCd <= 0 && dad.stunTimer <= 0) {
          shoutCd = bossPhaseNow === 2 ? 2.6 : bossPhaseNow === 3 ? 3.3 : 4.3;
          if (shoutTimer <= 0.1) {
            const phrase = pickNextPhrase();
            triggerShout(phrase, 1.25, 'inara');
            sound.dadShout(!mutedRef.current, cfg.volume);
          }
        }

        // Phase 3 Nahual smooth morph transitions
        nahualMorphBlend = Math.min(1, nahualMorphBlend + dt * 1.45);
        if (bossPhaseNow === 3 && dad.stunTimer <= 0) {
          nahualMorphTimer -= dt;
          if (nahualMorphTimer <= 0) {
            nahualMorphTimer = 5.4;
            nahualPrevForm = nahualForm;
            nahualFormIdx = (nahualFormIdx + 1) % NAHUAL_ORDER.length;
            nahualForm = NAHUAL_ORDER[nahualFormIdx];
            nahualMorphBlend = 0;
            sound.nahualMorph(!mutedRef.current, cfg.volume);
            spawnParticles3D(dad.x, 1.0, 16, NAHUAL_META_3D[nahualForm].color, 2.5);
          }
        }

        // Dad speed & NO teleporting after "Lo siento pa" stun!
        const rageBonus = Math.min(0.54, brokenCount * 0.06);
        const dadSpeed =
          (bossPhaseNow === 1
            ? (1.48 + (p.x / PHASE_LEN) * 0.68) * 1.15
            : bossPhaseNow === 2
              ? 2.12 + ((p.x - PHASE2_START) / PHASE_LEN) * 0.42
              : 2.44 + ((p.x - PHASE3_START) / PHASE3_LEN) * 0.4) + rageBonus;
        const dadDmg = (bossPhaseNow === 1 ? 10 : bossPhaseNow === 2 ? 17 : 24) + Math.min(10, brokenCount);

        if (dad.stunTimer > 0) {
          dad.stunTimer = Math.max(0, dad.stunTimer - dt);
        } else {
          const phaseBaseGap = bossPhaseNow === 3 ? 3.2 * 1.3 : bossPhaseNow === 2 ? 3.3 * 1.3 : 3.9;
          const maxGap = Math.max(bossPhaseNow >= 2 ? 2.6 : 2.0, phaseBaseGap - Math.min(0.7, brokenCount * 0.07));
          const gap = p.x - dad.x;
          if (dad.noSnapAfterSorry) {
            const catchUp = Math.min(1.85, Math.max(0, (gap - maxGap) * 0.42));
            dad.x += (dadSpeed + catchUp) * dt;
            if (p.x - dad.x <= maxGap) dad.noSnapAfterSorry = false;
          } else {
            dad.x += dadSpeed * dt;
            if (p.x - dad.x > maxGap) dad.x = p.x - maxGap;
          }
          dad.runCycle += dt * (0.9 + bossPhaseNow * 0.25 + (dad.noSnapAfterSorry ? 0.35 : 0));

          // Dad throws props (upward at 2nd floor too in 4P!)
          if (dad.throwWarnTimer > 0) {
            dad.throwWarnTimer -= dt;
            if (dad.throwWarnTimer <= 0 && dad.pendingThrow) {
              const pt = dad.pendingThrow;
              dad.pendingThrow = null;
              const shots = bossPhaseNow === 3 ? 2 : 1;
              for (let s = 0; s < shots; s++) {
                const isUp = isFour && (pt.targetFloor === 2 || (shots === 2 && s === 1));
                const projMesh = new THREE.Mesh(
                  new THREE.BoxGeometry(0.24, 0.14, 0.18),
                  new THREE.MeshStandardMaterial({ color: isUp ? 0x38bdf8 : 0xfacc15, roughness: 0.4 })
                );
                projMesh.position.set(dad.x + 0.18, isUp ? 1.1 : 0.65, 0.1);
                fxGroup.add(projMesh);
                thrownProps.push({
                  x: dad.x + 0.18,
                  y: isUp ? 1.1 : 0.65,
                  vx: (isUp ? 3.2 : 3.4) + bossPhaseNow * 0.58 + s * 0.55,
                  vy: isUp ? 5.6 : 2.35 + s * 0.65,
                  life: 0,
                  hit: false,
                  targetFloor: isUp ? 2 : 1,
                  mesh: projMesh,
                });
              }
              sound.throwProp(!mutedRef.current, cfg.volume);
            }
          } else {
            dad.throwCd -= dt;
            if (dad.throwCd <= 0) {
              throwCount += 1;
              dad.pendingThrow = { kind: 'chancla', targetFloor: isFour && throwCount % 2 === 0 ? 2 : 1 };
              dad.throwWarnTimer = bossPhaseNow === 3 ? 0.56 : 0.72;
              dad.throwCd = bossPhaseNow === 3 ? 2.15 : bossPhaseNow === 2 ? 3.05 : 4.25;
              sound.dadShout(!mutedRef.current, cfg.volume);
            }
          }
        }

        // Update Dad visuals (Phase 1 normal | Phase 2 GIANT HEAD | Phase 3 Nahual morphing!)
        if (bossPhaseNow < 3) {
          dadRig.root.visible = true;
          nahualGroup.visible = false;
          dadRig.root.position.set(dad.x, 0, 0);
          const headTargetScale = bossPhaseNow === 2 ? 2.35 + (shoutTimer > 0 ? 0.25 : 0) : 1.0;
          dadRig.headGroup.scale.setScalar(THREE.MathUtils.damp(dadRig.headGroup.scale.x, headTargetScale, 5.5, dt));
          dadRig.setFace(shoutTimer > 0 || dad.throwWarnTimer > 0 ? 'scream' : 'angry');
          const s = Math.sin(dad.runCycle * 11);
          dadRig.leftLeg.rotation.z = dad.stunTimer > 0 ? 0 : s * 0.65;
          dadRig.rightLeg.rotation.z = dad.stunTimer > 0 ? 0 : -s * 0.65;
          dadRig.leftArm.rotation.z = -s * 0.65;
          dadRig.rightArm.rotation.z = s * 0.65;
          dadRig.bodyGroup.rotation.z = dad.stunTimer > 0 ? Math.sin(time * 24) * 0.1 : -0.08;
        } else {
          dadRig.root.visible = false;
          nahualGroup.visible = true;
          nahualGroup.position.set(dad.x, 0, 0);
          nahualGroup.rotation.z = dad.stunTimer > 0 ? Math.sin(time * 24) * 0.08 : 0;
          NAHUAL_ORDER.forEach((f) => {
            const m = nahualModels[f];
            if (f === nahualForm) {
              m.visible = true;
              const s = 0.72 + 0.28 * nahualMorphBlend + Math.sin(nahualMorphBlend * Math.PI) * 0.18;
              m.scale.setScalar(s);
            } else if (nahualMorphBlend < 0.8 && f === nahualPrevForm) {
              m.visible = true;
              m.scale.setScalar(Math.max(0.01, 1 - nahualMorphBlend * 0.55));
            } else {
              m.visible = false;
            }
          });
          // Owl wing flap + serpent wave
          const owl = nahualModels.owl;
          const wl = owl.getObjectByName('wingL');
          const wr = owl.getObjectByName('wingR');
          if (wl && wr) {
            wl.rotation.x = 0.25 + Math.sin(time * 12) * 0.4;
            wr.rotation.x = -0.25 - Math.sin(time * 12) * 0.4;
          }
          for (let si = 0; si < 6; si++) {
            const seg = nahualModels.snake.getObjectByName(`seg${si}`);
            if (seg) seg.position.y = 0.62 + Math.sin(time * 8 - si * 0.8) * 0.24;
          }
        }

        // Contact with Dad
        if (dad.stunTimer <= 0 && dad.x >= p.x - 0.3 && p.invuln <= 0) {
          p.hp = Math.max(0, p.hp - dadDmg);
          p.invuln = 1.25;
          p.slowTimer = 0.85;
          dad.x = p.x - 1.65;
          screenShake = 0.22;
          sound.hurt(!mutedRef.current, cfg.volume);
          spawnParticles3D(p.x, p.y + 0.4, 8, 0xef4444, 2.0);
        }

        // Obstacles visibility + fair hitbox collisions (exact Level 1 math!)
        const pTop = p.y + (p.ducking ? 0.26 : 0.62);
        const visRange = isMulti ? 15 : 11;
        course.obstacles.forEach((ob) => {
          if (!ob.mesh) return;
          const near = Math.abs(ob.x - p.x) < visRange;
          ob.mesh.visible = near && !ob.pickedByDad;
          if (!ob.mesh.visible) return;
          if (ob.broken) {
            ob.breakTime += dt;
            ob.mesh.rotation.z = Math.min(0.85, ob.breakTime * 2.5);
            if (ob.lightMesh) (ob.lightMesh.material as THREE.MeshBasicMaterial).color.setHex(0x334155);
            return;
          }
          const obLeft = ob.x + 0.1;
          const obRight = ob.x + ob.w - 0.1;
          const obBot = ob.high ? ob.y + 0.1 : ob.y;
          const obTop = ob.high ? ob.y + ob.h : ob.y + ob.h - 0.1;
          if (!ob.hit && p.x + 0.11 > obLeft && p.x - 0.11 < obRight && p.y < obTop && pTop > obBot && p.invuln <= 0) {
            ob.hit = true;
            ob.broken = true;
            brokenCount += 1;
            p.hp = Math.max(0, p.hp - Math.round(dadDmg * 0.65));
            p.slowTimer = 1.0;
            p.invuln = 1.0; // Full 1s immunity!
            screenShake = 0.2;
            const bMsg =
              ob.kind === 'hanging_lamp' ? '¡¡MI LÁMPARA!!'
              : ob.kind === 'plant_pot' || ob.kind === 'hanging_pot' ? '¡¡MI MACETA!!'
              : ob.kind === 'chair' ? '¡¡MI SILLA!!'
              : ob.kind === 'bed' ? '¡¡MI CAMA!!'
              : ob.kind === 'christmas_ornament' ? '¡¡MIS ADORNOS!!'
              : '¡¡LOS JUGUETES!!';
            triggerShout(bMsg, 1.55, 'rage');
            sound.objectBreak(!mutedRef.current, cfg.volume);
            sound.dadShout(!mutedRef.current, cfg.volume, 3);
            spawnParticles3D(ob.x + ob.w * 0.5, ob.y + ob.h * 0.5, 10, 0xfde047, 2.3);
          }
        });
        course.upperObstacles.forEach((ob) => {
          if (ob.mesh) ob.mesh.visible = isFour && Math.abs(ob.x - p.x) < visRange;
        });

        // Power-ups
        powerUps.forEach((pu) => {
          pu.mesh.visible = !pu.collected && Math.abs(pu.x - p.x) < visRange;
          if (!pu.mesh.visible) return;
          pu.mesh.rotation.y = time * 2.5;
          pu.mesh.position.y = pu.y + 0.22 + Math.sin(time * 4 + pu.id) * 0.08;
          if (Math.hypot(p.x - pu.x, p.y + 0.32 - pu.y) < 0.48) {
            pu.collected = true;
            pu.mesh.visible = false;
            if (pu.kind === 'soda') {
              p.boostTimer = Math.max(p.boostTimer, 2.6);
              sound.soda(!mutedRef.current, cfg.volume);
              spawnParticles3D(pu.x, pu.y, 8, 0x38bdf8, 1.8);
            } else {
              p.hp = Math.min(100, p.hp + 26);
              sound.pizza(!mutedRef.current, cfg.volume);
              spawnParticles3D(pu.x, pu.y, 8, 0xfacc15, 1.8);
            }
          }
        });

        // Thrown props
        thrownProps = thrownProps.filter((tp) => {
          tp.life += dt;
          tp.x += tp.vx * dt;
          tp.vy -= 5.4 * dt;
          tp.y += tp.vy * dt;
          tp.mesh.position.set(tp.x, tp.y, 0.1);
          tp.mesh.rotation.z += dt * 9;
          if (tp.targetFloor !== 2 && !tp.hit && p.invuln <= 0 && Math.abs(tp.x - p.x) < 0.24 && Math.abs(tp.y - (p.y + 0.32)) < 0.28) {
            tp.hit = true;
            p.hp = Math.max(0, p.hp - Math.round(dadDmg * 0.72));
            p.slowTimer = 1.15;
            p.invuln = 1.0;
            sound.hurt(!mutedRef.current, cfg.volume);
            spawnParticles3D(p.x, p.y + 0.3, 6, 0xfacc15, 1.6);
            fxGroup.remove(tp.mesh);
            return false;
          }
          if (tp.y < -0.2 || tp.life > 4.5) {
            fxGroup.remove(tp.mesh);
            return false;
          }
          return true;
        });

        // "Lo siento pa" shots
        sorryShots = sorryShots.filter((ss) => {
          ss.life += dt;
          ss.x += ss.vx * dt;
          ss.sprite.position.set(ss.x, ss.y + Math.sin(ss.life * 7) * 0.08, 0.35);
          if (!ss.hit && Math.abs(ss.x - dad.x) < 0.72) {
            ss.hit = true;
            dad.stunTimer = 1.0;
            dad.noSnapAfterSorry = true; // Stay right where stopped!
            dad.throwWarnTimer = 0;
            dad.pendingThrow = null;
            triggerShout('¡¡¿EH?! 💔', 1.0, 'sorry');
            sound.sorryHit(!mutedRef.current, cfg.volume);
            spawnParticles3D(dad.x, 1.0, 12, 0xf472b6, 2.0);
            fxGroup.remove(ss.sprite);
            (ss.sprite.material as THREE.SpriteMaterial).map?.dispose();
            ss.sprite.material.dispose();
            return false;
          }
          if (ss.life > 6 || ss.x < dad.x - 2) {
            fxGroup.remove(ss.sprite);
            (ss.sprite.material as THREE.SpriteMaterial).map?.dispose();
            ss.sprite.material.dispose();
            return false;
          }
          return true;
        });

        // Update remote co-op peers if online
        remoteRigs.forEach((rr) => (rr.root.visible = false));
        activeRemotes.forEach((rp, idx) => {
          let rr = remoteRigs.get(rp.id);
          if (!rr) {
            rr = buildKid3D(rp.character || cfg.p2Character, 0.92);
            scene.add(rr.root);
            remoteRigs.set(rp.id, rr);
          }
          rr.root.visible = true;
          const upper = isFour && idx >= 1;
          rr.root.position.set(rp.progress * TRACK_LEN, (upper ? 2.85 : 0) + rp.y / 100, -0.1);
          animateKidRig(rr, time * 1.4, rp.y / 100, rp.ducking);
        });

        // Hug pickup spin & trigger ending!
        hugRig.ringA.rotation.y = time * 1.8;
        hugRig.ringB.rotation.x = time * 2.1;
        hugRig.icon.position.y = 1.52 + Math.sin(time * 3.5) * 0.1;

        if (Math.abs(p.x - HUG_X) < 0.72 || p.x >= TRACK_LEN) {
          phaseRef.current = 'ending';
          setPhase('ending');
          endingTimer = 0;
          endSoundPlayed = false;
          if (cfg.isOnline && !winSent) {
            winSent = true;
            cfg.onSendWin?.();
          }
        } else if (p.hp <= 0) {
          phaseRef.current = 'gameover';
          setPhase('gameover');
        }

        // Smooth camera follow (zoomed out 40% in 2P/4P!)
        const desiredCamX = p.x - (camLeadLerp - 0.38) * 5.2;
        camX = THREE.MathUtils.damp(camX, desiredCamX, 6, dt);
        camZ = THREE.MathUtils.damp(camZ, isMulti ? 10.6 : 7.4, 4, dt);

        netAccum += dt;
        if (cfg.isOnline && cfg.onSendState && netAccum >= 0.125) {
          netAccum = 0;
          cfg.onSendState({
            character: cfg.p1Character,
            progress: Math.min(1, p.x / TRACK_LEN),
            y: p.y * 100,
            hp: p.hp,
            ducking: p.ducking,
            boosted: p.boostTimer > 0,
          });
        }

        hudAccum += dt;
        if (hudAccum >= 0.1) {
          hudAccum = 0;
          setHud((h) => ({
            ...h,
            hp: p.hp,
            progress: Math.min(100, Math.round((p.x / TRACK_LEN) * 100)),
            boosted: p.boostTimer > 0,
            slowed: p.slowTimer > 0,
            dadDist: Math.max(0, Math.round((p.x - dad.x) * 10)),
            bossPhase: bossPhaseNow,
            nahualForm,
            brokenCount,
            sorryCd: Math.max(0, Number(sorryCd.toFixed(1))),
            playerCount: slotCount,
          }));
        }
      } else if (phaseRef.current === 'ending') {
        // Heartwarming 3D Hug Ending: Dad transforms back to calm smiling self & gets a big hug!
        endingTimer += dt;
        if (!endSoundPlayed) {
          endSoundPlayed = true;
          sound.hugCalm(!mutedRef.current, cfg.volume);
        }
        const calmT = Math.min(1, endingTimer / 2.2);
        const hugT = Math.max(0, Math.min(1, (endingTimer - 1.6) / 1.4));

        nahualGroup.visible = calmT < 0.72;
        if (nahualGroup.visible) {
          nahualGroup.position.set(p.x + 1.15, 0, 0);
          nahualGroup.scale.setScalar(Math.max(0.05, 1 - calmT * 1.1));
          nahualGroup.rotation.y += dt * 4;
        }
        dadRig.root.visible = calmT > 0.25;
        dadRig.root.position.set(p.x + 1.15, 0, 0);
        dadRig.bodyGroup.rotation.y = Math.PI - 0.18; // Turn lovingly to face player!
        dadRig.headGroup.scale.setScalar(1);
        dadRig.setFace('smile');
        dadRig.leftArm.rotation.z = -hugT * 1.05;
        dadRig.rightArm.rotation.z = -hugT * 1.05;

        const kidHugX = p.x + 0.1 + hugT * 0.78;
        p1Rig.root.position.set(kidHugX, 0, 0.08);
        animateKidRig(p1Rig, 0, 0, false, hugT > 0.4);
        hugRig.group.visible = false;

        if (Math.random() < 0.42) {
          const cols = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7, 0xec4899];
          spawnParticles3D(p.x + 0.95 + (Math.random() - 0.5) * 1.4, 0.8 + Math.random() * 0.5, 2, cols[Math.floor(Math.random() * cols.length)], 1.6);
        }

        camX = THREE.MathUtils.damp(camX, p.x + 0.75, 4, dt);
        camZ = THREE.MathUtils.damp(camZ, 5.2, 3, dt);

        if (Math.floor(endingTimer * 10) % 4 === 0) {
          setHud((h) => ({
            ...h,
            endingMsg:
              endingTimer < 2.0
                ? '🤗🌈 ¡El abrazo calma a papá y quita la transformación!'
                : '💕 ¡Le diste un gran abrazo a papá y volvió a sonreír!',
          }));
        }

        if (endingTimer >= 4.9) {
          if (!rewardGiven) {
            rewardGiven = true;
            cfg.onWinReward?.();
          }
          phaseRef.current = 'victory';
          setPhase('victory');
        }
      }

      // Shout sprite position tracking Dad
      if (shoutTimer > 0 && activeShoutSprite) {
        shoutTimer = Math.max(0, shoutTimer - dt);
        const dadPos = dadRig.root.visible ? dadRig.root.position : nahualGroup.position;
        activeShoutSprite.visible = true;
        activeShoutSprite.position.set(
          dadPos.x + 1.55 + Math.sin(time * 42) * 0.06,
          (getBossPhase(p.x) === 2 ? 1.55 : 1.38) + Math.cos(time * 38) * 0.05,
          0.45
        );
        const pop = Math.min(1, shoutTimer * 3.5);
        activeShoutSprite.scale.set(2.5 * (0.85 + 0.2 * pop), 0.78 * (0.85 + 0.2 * pop), 1);
      } else if (activeShoutSprite) {
        activeShoutSprite.visible = false;
      }

      // Update particles
      particles = particles.filter((pt) => {
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        pt.vy -= 2.4 * dt;
        pt.mesh.position.set(pt.x, pt.y, pt.z);
        (pt.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - pt.life / pt.maxLife);
        if (pt.life >= pt.maxLife) {
          fxGroup.remove(pt.mesh);
          (pt.mesh.material as THREE.Material).dispose();
          return false;
        }
        return true;
      });

      // Camera placement & subtle screen shake
      const shakeX = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
      const shakeY = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
      screenShake = Math.max(0, screenShake - dt * 1.1);

      _vA.set(camX + shakeX, (isFour ? 2.45 : 1.55) + shakeY, camZ);
      camera.position.copy(_vA);
      camera.lookAt(camX + shakeX * 0.5, isFour ? 2.0 : 1.05, 0);
      keyLight.position.set(camX + 4, 9, 8);
      keyLight.target.position.set(camX, 0, 0);
      keyLight.target.updateMatrixWorld();

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);
    frameId = requestAnimationFrame(tick);

    const onResize = () => {
      const rw = mount.clientWidth || window.innerWidth;
      const rh = Math.max(1, mount.clientHeight || window.innerHeight);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') inputRef.current.jump = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') inputRef.current.duck = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') inputRef.current.dash = true;
      if (e.code === 'KeyP' || e.code === 'KeyF') sorryRef.current();
      if (e.code === 'Enter' && phaseRef.current === 'intro') skipIntroRef.current();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') inputRef.current.jump = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') inputRef.current.duck = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') inputRef.current.dash = false;
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      envTex.dispose();
      wallTex.dispose();
      floorTex.dispose();
      Object.values(dadRig.faceTextures).forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-[92] bg-[#161428] select-none touch-none overflow-hidden">
      {/* Isolated empty WebGL container */}
      <div
        ref={mountRef}
        className="absolute inset-0"
        onPointerDown={() => {
          if (phaseRef.current === 'intro') skipIntroRef.current();
        }}
      />

      {/* Top HUD — zero backdrop-blur over WebGL */}
      <div className="pointer-events-none fixed top-2 left-2 right-2 flex items-start justify-between gap-2 z-10">
        {phase === 'playing' ? (
          <div className="flex flex-col gap-1 bg-[#0b1024]/88 border border-white/25 px-2.5 py-1.5 rounded-lg min-w-[176px]">
            <div className="flex items-center justify-between text-[10px] font-pixel text-white gap-2">
              <span>❤️ {hud.hp}%</span>
              <span className="text-[#7dd3fc]">👥 {hud.playerCount}/4</span>
              <span className="text-[#fde047]">N2 · 3D</span>
            </div>
            <div className="w-full h-2.5 bg-white/15 rounded overflow-hidden">
              <div
                className={`h-full transition-all ${hud.hp > 50 ? 'bg-[#22c55e]' : hud.hp > 25 ? 'bg-[#f59e0b]' : 'bg-[#ef4444]'}`}
                style={{ width: `${hud.hp}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[9px] text-white/90 font-body gap-2">
              <span>🤗 Abrazo: {hud.progress}%</span>
              <span className={`font-pixel text-[8px] px-1.5 py-0.5 rounded ${hud.bossPhase === 3 ? 'bg-[#581c87] text-[#fde047]' : hud.bossPhase === 2 ? 'bg-[#991b1b] text-[#fde047]' : 'bg-white/15 text-white'}`}>
                {hud.bossPhase === 3 ? `${NAHUAL_META_3D[hud.nahualForm].emoji} ${NAHUAL_META_3D[hud.nahualForm].short}` : hud.bossPhase === 2 ? '😡 F2 INARAAA' : 'F1/3'}
              </span>
              <span className="text-[#fca5a5]">👓 {hud.dadDist}m</span>
            </div>
            <div className="relative w-full h-2 bg-white/15 rounded overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#38bdf8] via-[#facc15] to-[#ec4899]" style={{ width: `${hud.progress}%` }} />
              <div className="absolute top-0 bottom-0 left-[25%] w-0.5 bg-white/70" />
              <div className="absolute top-0 bottom-0 left-[50%] w-0.5 bg-white/70" />
            </div>
            {(hud.boosted || hud.slowed || hud.brokenCount > 0) && (
              <div className="flex items-center gap-2 flex-wrap">
                {(hud.boosted || hud.slowed) && (
                  <span className={`text-[9px] font-pixel ${hud.boosted ? 'text-[#7dd3fc]' : 'text-[#fca5a5]'}`}>
                    {hud.boosted ? '💨 ¡ESTELA DE VELOCIDAD!' : '😵 ¡RALENTIZADO!'}
                  </span>
                )}
                {hud.brokenCount > 0 && <span className="text-[9px] font-pixel text-[#fca5a5]">💢 Furia +{hud.brokenCount}</span>}
              </div>
            )}
          </div>
        ) : (
          <div />
        )}

        <div className="pointer-events-auto flex items-center gap-1.5">
          {phase === 'intro' && (
            <button
              type="button"
              onClick={() => skipIntroRef.current()}
              className="px-3 py-1.5 bg-[#f59e0b] hover:bg-[#d97706] border-2 border-white font-pixel text-[10px] text-white rounded-lg"
            >
              Saltar ⏭
            </button>
          )}
          {onSwitchToNivel1 && (
            <button
              type="button"
              onClick={onSwitchToNivel1}
              className="px-2.5 py-2 bg-[#4c1d95] hover:bg-[#5b21b6] border border-[#f472b6]/80 font-pixel text-[10px] text-white rounded-lg"
            >
              ◀ N1 Mamá 2D
            </button>
          )}
          <button
            type="button"
            onClick={() => setLayoutMode((m) => (m === 2 ? 4 : 2))}
            className="px-2.5 py-2 bg-[#1e1b4b] hover:bg-[#312e81] border border-[#7dd3fc]/60 font-pixel text-[10px] text-[#7dd3fc] rounded-lg"
          >
            {layoutMode === 4 ? '👥 4P (2 Pisos)' : '👥 2P'}
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="p-2 bg-[#0b1024]/90 border border-white/30 text-white rounded-lg"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-[#991b1b] border border-white/40 text-white rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Intro & Ending Subtitles */}
      {(phase === 'intro' || phase === 'ending') && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 z-10 px-5 py-2.5 bg-[#0f172a]/92 border-2 border-[#facc15] rounded-xl font-body font-bold text-sm text-[#fde68a] text-center max-w-[92vw]">
          {phase === 'intro' ? hud.introMsg : hud.endingMsg || '🤗 ¡Le diste un gran abrazo a papá!'}
        </div>
      )}

      {/* Right-Side Action Buttons (Exact mirror of Level 1!) */}
      {phase === 'playing' && (
        <div className="pointer-events-auto fixed bottom-4 right-3 flex flex-col items-end gap-2.5 z-10">
          {hud.bossPhase >= 2 && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                sorryRef.current();
              }}
              disabled={hud.sorryCd > 0}
              className={`min-h-[54px] min-w-[198px] px-4 border-[3px] border-white rounded-2xl font-pixel text-xs flex items-center justify-center gap-2 transition-transform active:scale-95 ${
                hud.sorryCd > 0
                  ? 'bg-[#6b21a8]/80 text-white/75 cursor-not-allowed'
                  : 'bg-gradient-to-r from-[#38bdf8] via-[#a855f7] to-[#ec4899] text-white'
              }`}
            >
              <span className="text-lg">🙏</span>
              <span>{hud.sorryCd > 0 ? `PERDÓN (${hud.sorryCd.toFixed(1)}s)` : 'PERDÓN'}</span>
            </button>
          )}
          <div className="flex items-end gap-2.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                inputRef.current.dash = true;
              }}
              onPointerUp={() => { inputRef.current.dash = false; }}
              onPointerCancel={() => { inputRef.current.dash = false; }}
              onPointerLeave={() => { inputRef.current.dash = false; }}
              className="min-h-[70px] min-w-[116px] px-2.5 bg-gradient-to-br from-[#0284c7] to-[#38bdf8] active:scale-95 transition-transform border-[3px] border-white rounded-2xl font-pixel text-[10px] text-white flex flex-col items-center justify-center leading-tight text-center"
            >
              <span className="text-lg">💨</span>
              <span>Córrele</span>
              <span>papasito</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                inputRef.current.duck = true;
              }}
              onPointerUp={() => { inputRef.current.duck = false; }}
              onPointerCancel={() => { inputRef.current.duck = false; }}
              onPointerLeave={() => { inputRef.current.duck = false; }}
              className="min-h-[70px] min-w-[112px] px-3 bg-[#f59e0b] active:scale-95 transition-transform border-[3px] border-white rounded-2xl font-pixel text-xs text-[#1c1002] flex flex-col items-center justify-center leading-tight"
            >
              <span className="text-xl">↘️</span>
              <span>RESBALÓN</span>
            </button>
          </div>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              inputRef.current.jump = true;
            }}
            onPointerUp={() => { inputRef.current.jump = false; }}
            onPointerCancel={() => { inputRef.current.jump = false; }}
            onPointerLeave={() => { inputRef.current.jump = false; }}
            className="min-h-[74px] min-w-[198px] px-4 bg-[#ec4899] active:scale-95 transition-transform border-[3px] border-white rounded-2xl font-pixel text-sm text-white flex items-center justify-center gap-2"
          >
            <span className="text-2xl">⬆️</span>
            <span>SALTAR</span>
          </button>
        </div>
      )}

      {/* Victory / Game Over Modal */}
      {(phase === 'victory' || phase === 'gameover') && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/65 p-4">
          <div className="max-w-sm w-full bg-[#151930] border-2 border-white/70 rounded-2xl p-5 text-center space-y-3 shadow-2xl">
            <p className="font-pixel text-xl text-[#fde047]">
              {phase === 'victory' ? '🤗💕 ¡GANASTE NIVEL 2!' : '📺💥 ¡TE ALCANZÓ PAPÁ!'}
            </p>
            <p className="font-body text-sm text-white/90">
              {phase === 'victory'
                ? 'Le diste un gran abrazo a papá y se calmó por completo. ¡Ganaste +120 monedas!'
                : '¡Papá fue más rápido esta vez! Esquiva los muebles y llega al abrazo.'}
            </p>
            <div className="flex gap-2 justify-center pt-1">
              <button
                type="button"
                onClick={() => restartRef.current()}
                className="flex-1 min-h-[44px] bg-[#22c55e] hover:bg-[#16a34a] border-2 border-white rounded-xl font-pixel text-xs text-white"
              >
                🔄 Reintentar
              </button>
              {onSwitchToNivel1 && (
                <button
                  type="button"
                  onClick={onSwitchToNivel1}
                  className="flex-1 min-h-[44px] bg-[#7c3aed] hover:bg-[#6d28d9] border-2 border-white rounded-xl font-pixel text-xs text-white"
                >
                  Nivel 1 (2D)
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[44px] bg-[#475569] hover:bg-[#334155] border-2 border-white rounded-xl font-pixel text-xs text-white"
              >
                Salir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
