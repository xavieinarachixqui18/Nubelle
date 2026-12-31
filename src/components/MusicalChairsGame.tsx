import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Volume2, VolumeX, X, RotateCcw, Users } from 'lucide-react';
import { NubelleAccessoryId } from '../three/buildNubelleModel';
import { CharacterId, createCharacterRig } from '../three/buildBlackDogModel';
import {
  createAdaptiveRenderer,
  createFrameLimiter,
  detectSoftwareGpu,
  FpsCapOption,
  isLikelyMobileDevice,
  RenderBackendPref,
} from '../three/createAdaptiveRenderer';
import { retroAudio } from '../utils/retroAudio';

export interface ChairsRemotePeer {
  id: string;
  name: string;
  character: CharacterId;
  equipped?: Record<string, boolean>;
  x: number;
  y: number;
  z: number;
  yaw: number;
  seatedChairIdx: number;
  updatedAt: number;
}

export interface ChairsHostSnapshot {
  matchId: string;
  phase: ChairsPhase;
  round: number;
  chairsLeft: number;
  orbitDir: 1 | -1;
  orbitRadius: number;
  phaseTimer: number;
  bannerText: string;
  winnerName: string;
  winnerId: string;
  eliminatedIds: string[];
  chairClaims: Record<string, string>;
  botStates?: Array<{
    id: string;
    name: string;
    character: CharacterId;
    x: number;
    y: number;
    z: number;
    yaw: number;
    seatedChairIdx: number;
    eliminated: boolean;
  }>;
  updatedAt: number;
}

export interface ChairsClaimEvent {
  matchId: string;
  playerId: string;
  chairIdx: number;
  ts: number;
}

export interface MusicalChairsGameProps {
  playerName: string;
  p1Character: CharacterId;
  p1Equipped?: Partial<Record<NubelleAccessoryId, boolean>>;
  botCount?: number;
  sfxEnabled: boolean;
  volume: number;
  fpsCap?: FpsCapOption;
  renderBackend?: RenderBackendPref;
  // Online multiplayer props
  isOnline?: boolean;
  selfId?: string;
  isHost?: boolean;
  matchId?: string;
  remotePeersRef?: React.MutableRefObject<Record<string, ChairsRemotePeer>>;
  hostSnapshotRef?: React.MutableRefObject<ChairsHostSnapshot | null>;
  claimQueueRef?: React.MutableRefObject<ChairsClaimEvent[]>;
  onSendState?: (state: Record<string, unknown>) => void;
  onSendClaim?: (matchId: string, chairIdx: number) => void;
  onSendInvite?: () => void;
  onSendRestart?: (payload: {
    matchId: string;
    botCount: number;
    orbitDir: 1 | -1;
    musicDurationSec: number;
  }) => void;
  onWinReward?: (won: boolean, place: number) => void;
  onClose: () => void;
}

export type ChairsPhase = 'countdown' | 'music' | 'scramble' | 'round_result' | 'finished';

interface ContestantState {
  id: string;
  name: string;
  isPlayer: boolean;
  isRemote: boolean;
  isBot: boolean;
  character: CharacterId;
  equippedKey: string;
  eliminated: boolean;
  seatedChairIdx: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  orbitAngle: number;
  speedMul: number;
  reactionLeft: number;
  targetChairIdx: number;
  dashCooldown: number;
  dashActive: number;
  rig: ReturnType<typeof createCharacterRig>;
  tag: { sprite: THREE.Sprite; dispose: () => void };
}

interface ChairObj {
  index: number;
  group: THREE.Group;
  seatMat: THREE.MeshStandardMaterial;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  arrowMesh: THREE.Mesh;
  arrowMat: THREE.MeshBasicMaterial;
  active: boolean;
  claimedById: string | null;
  x: number;
  z: number;
  yaw: number;
  bounce: number;
}

interface ConfettiPiece {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
}

const STAGE_RADIUS = 13.2;
const OUTER_ORBIT_RADIUS = 10.6; // Right along the outer edge of the map, far from the chairs!
const MAX_PLAYABLE_RADIUS = 11.9;
const CHAIR_COLORS = [0xff6b9d, 0x4cc9f0, 0xffd166, 0x80ed99];
const SEAT_CLAIMED_COLOR = 0xffca3a;
const CONFETTI_COLORS = [0xff5d8f, 0xffd166, 0x4cc9f0, 0x80ed99, 0xb388ff, 0xff9f1c];

const BOT_PRESETS: Array<{ id: string; name: string; character: CharacterId; speedBase: number }> = [
  { id: 'bot-robotina', name: 'Robotina', character: 'robotina', speedBase: 1.0 },
  { id: 'bot-alfa5', name: 'Alfa-5', character: 'alfa5', speedBase: 0.94 },
  { id: 'bot-turbo9', name: 'Turbo-9', character: 'robotina', speedBase: 1.05 },
];

function createNameTag(text: string, bg: string, border: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  const x = 10;
  const y = 10;
  const w = 236;
  const h = 44;
  const r = 12;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#241524';
  ctx.font = 'bold 23px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 14), 128, 33);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.25, 0.56, 1);
  sprite.renderOrder = 12;
  return {
    sprite,
    dispose: () => {
      texture.dispose();
      material.dispose();
    },
  };
}

function createPartyFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const tiles = 8;
  const s = 512 / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#fff6e8' : '#ffd8e8';
      ctx.fillRect(c * s, r * s, s, s);
    }
  }
  ctx.strokeStyle = 'rgba(217, 72, 132, 0.18)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 508);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function buildChairMesh(
  colorHex: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const group = new THREE.Group();
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c6238, roughness: 0.65 }));
  const seatMat = trackMat(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 }));

  const legGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.92, 8));
  const legCoords: Array<[number, number]> = [
    [-0.42, -0.4],
    [0.42, -0.4],
    [-0.42, 0.4],
    [0.42, 0.4],
  ];
  legCoords.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, 0.46, lz);
    leg.castShadow = true;
    leg.receiveShadow = true;
    group.add(leg);
  });

  const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.16, 1.02)), seatMat);
  seat.position.set(0, 0.98, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  group.add(seat);

  const postGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1.15, 8));
  [-0.42, 0.42].forEach((px) => {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, 1.56, -0.42);
    post.castShadow = true;
    group.add(post);
  });
  const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 0.72, 0.14)), seatMat);
  back.position.set(0, 1.84, -0.42);
  back.castShadow = true;
  group.add(back);

  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x16f275,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
    })
  );
  const ringMesh = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.92, 1.32, 28)), ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.04;
  group.add(ringMesh);

  const arrowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x16f275,
      transparent: true,
      opacity: 0.0,
    })
  );
  const arrowMesh = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.34, 0.68, 4)), arrowMat);
  arrowMesh.rotation.x = Math.PI;
  arrowMesh.position.set(0, 3.6, 0);
  group.add(arrowMesh);

  return { group, seatMat, ringMesh, ringMat, arrowMesh, arrowMat };
}

class PartyMusicEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private step = 0;
  private playing = false;

  private ensureCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(freq: number, dur: number, type: OscillatorType, gainPeak: number) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  start(bpm: number, volume: number, muted: boolean) {
    this.stop();
    if (muted || volume <= 0.01) return;
    this.ensureCtx();
    this.playing = true;
    this.step = 0;
    const intervalMs = Math.max(110, Math.round(60000 / bpm / 2));
    const melody = [
      523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99, 659.25, 523.25, 698.46,
      659.25, 587.33, 783.99, 987.77, 783.99,
    ];
    const bass = [
      130.81, 0, 196.0, 0, 146.83, 0, 196.0, 0, 174.61, 0, 196.0, 0, 130.81, 0, 196.0, 0,
    ];

    this.timer = window.setInterval(() => {
      if (!this.playing) return;
      const idx = this.step % melody.length;
      const vol = Math.min(0.16, 0.08 * volume);
      this.playTone(melody[idx], 0.14, 'triangle', vol);
      if (bass[idx] > 0) this.playTone(bass[idx], 0.18, 'square', vol * 0.4);
      if (this.step % 2 === 1) this.playTone(2100, 0.03, 'sawtooth', vol * 0.14);
      this.step++;
    }, intervalMs);
  }

  stop() {
    this.playing = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  playMusicStopWhistle(volume: number, muted: boolean) {
    this.stop();
    if (muted || volume <= 0.01) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, t0);
    osc.frequency.exponentialRampToValueAtTime(1420, t0 + 0.09);
    osc.frequency.exponentialRampToValueAtTime(520, t0 + 0.24);
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(0.11 * volume, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.28);
  }

  dispose() {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const MusicalChairsGame: React.FC<MusicalChairsGameProps> = ({
  playerName,
  p1Character,
  p1Equipped,
  botCount = 3,
  sfxEnabled,
  volume,
  fpsCap = 45,
  renderBackend = 'auto',
  isOnline = false,
  selfId = 'player',
  isHost = true,
  matchId = 'local',
  remotePeersRef,
  hostSnapshotRef,
  claimQueueRef,
  onSendState,
  onSendClaim,
  onSendInvite,
  onSendRestart,
  onWinReward,
  onClose,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const joystickBaseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);

  const [phase, setPhase] = useState<ChairsPhase>('countdown');
  const [round, setRound] = useState(1);
  const [chairsLeft, setChairsLeft] = useState(3);
  const [aliveCount, setAliveCount] = useState(4);
  const [realPlayersCount, setRealPlayersCount] = useState(1);
  const [bannerText, setBannerText] = useState('¡Prepárate!');
  const [countdownNum, setCountdownNum] = useState(3);
  const [winnerName, setWinnerName] = useState('');
  const [playerWon, setPlayerWon] = useState(false);
  const [playerEliminated, setPlayerEliminated] = useState(false);
  const [canSitNow, setCanSitNow] = useState(false);
  const [muted, setMuted] = useState(!sfxEnabled);
  const [restartTick, setRestartTick] = useState(0);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const rewardClaimedRef = useRef(false);
  const joyPointerIdRef = useRef<number | null>(null);

  // Unified analog input state (virtual joystick + keyboard)
  const inputRef = useRef({
    joyX: 0,
    joyY: 0,
    left: false,
    right: false,
    up: false,
    down: false,
    sitRequested: false,
    dashRequested: false,
  });

  // Virtual Joystick handlers (supports touch, stylus, and mouse with pointer capture)
  const updateJoystickFromEvent = (clientX: number, clientY: number) => {
    const base = joystickBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    const nx = dx / maxRadius;
    const ny = dy / maxRadius;
    const mag = Math.hypot(nx, ny);
    const dead = 0.12;
    if (mag < dead) {
      inputRef.current.joyX = 0;
      inputRef.current.joyY = 0;
    } else {
      inputRef.current.joyX = nx;
      inputRef.current.joyY = ny;
    }
    setKnobOffset({ x: dx, y: dy });
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    inputRef.current.joyX = 0;
    inputRef.current.joyY = 0;
    setKnobOffset({ x: 0, y: 0 });
    setJoyActive(false);
  };

  const onJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    joyPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setJoyActive(true);
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const onJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const onJoyPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    resetJoystick();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') inputRef.current.left = true;
      if (k === 'arrowright' || k === 'd') inputRef.current.right = true;
      if (k === 'arrowup' || k === 'w') inputRef.current.up = true;
      if (k === 'arrowdown' || k === 's') inputRef.current.down = true;
      if (k === ' ' || k === 'e' || k === 'enter') {
        e.preventDefault();
        inputRef.current.sitRequested = true;
      }
      if (k === 'shift') {
        inputRef.current.dashRequested = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') inputRef.current.left = false;
      if (k === 'arrowright' || k === 'd') inputRef.current.right = false;
      if (k === 'arrowup' || k === 'w') inputRef.current.up = false;
      if (k === 'arrowdown' || k === 's') inputRef.current.down = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    rewardClaimedRef.current = false;

    const music = new PartyMusicEngine();
    const isMobile = isLikelyMobileDevice();
    const isSoftwareGl = detectSoftwareGpu();
    const limiter = createFrameLimiter(fpsCap);

    const width = Math.max(320, mount.clientWidth || window.innerWidth);
    const height = Math.max(240, mount.clientHeight || window.innerHeight);

    const renderer = createAdaptiveRenderer({
      preferredBackend: renderBackend,
      isSoftwareGl,
      isMobile,
      width,
      height,
      pixelRatio: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2),
      toneMappingExposure: 1.08,
      enableShadows: !isSoftwareGl,
    });
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const maxAniso = renderer.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2d1e4a);
    scene.fog = new THREE.Fog(0x2d1e4a, 34, 72);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 110);
    camera.position.set(0, isMobile ? 16.6 : 14.8, isMobile ? 25.6 : 22.8);
    camera.lookAt(0, 1.0, 0);

    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const texs: THREE.Texture[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      mats.push(m);
      return m;
    };

    // Lighting
    const hemi = new THREE.HemisphereLight(0xfff4ff, 0x4b2f69, 1.08);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff3dd, 1.25);
    sun.position.set(10, 18, 12);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 48;
      sun.shadow.camera.left = -16;
      sun.shadow.camera.right = 16;
      sun.shadow.camera.top = 16;
      sun.shadow.camera.bottom = -16;
    }
    scene.add(sun);

    const partySpotA = new THREE.PointLight(0xff5fa8, 14, 34);
    partySpotA.position.set(8, 8, 8);
    const partySpotB = new THREE.PointLight(0x55d8ff, 14, 34);
    partySpotB.position.set(-8, 8, -8);
    scene.add(partySpotA, partySpotB);

    // Wide party arena stage
    const floorTex = createPartyFloorTexture();
    texs.push(floorTex);
    const stageMat = trackMat(
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.04 })
    );
    const stage = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(STAGE_RADIUS, STAGE_RADIUS + 0.7, 0.65, 56)),
      stageMat
    );
    stage.position.y = -0.325;
    stage.receiveShadow = true;
    scene.add(stage);

    const outerFloor = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(46, 56)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2a5e, roughness: 0.95 }))
    );
    outerFloor.rotation.x = -Math.PI / 2;
    outerFloor.position.y = -0.66;
    scene.add(outerFloor);

    // Outer running circle right along the edge of the map (far away from the central chairs!)
    const trackRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(OUTER_ORBIT_RADIUS - 0.42, OUTER_ORBIT_RADIUS + 0.42, 64)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide }))
    );
    trackRing.rotation.x = -Math.PI / 2;
    trackRing.position.y = 0.025;
    scene.add(trackRing);

    // Subtle center danger-zone marker ring around the chairs
    const centerRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(3.25, 3.55, 48)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xff6b9d,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.45,
        })
      )
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.02;
    scene.add(centerRing);

    // Outer border fence bulbs right along stage edge
    const bulbColors = [0xff6b9d, 0xffd166, 0x4cc9f0, 0x80ed99, 0xffffff];
    const bulbGeo = trackGeo(new THREE.SphereGeometry(0.22, 8, 8));
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const bulbMat = trackMat(
        new THREE.MeshBasicMaterial({ color: bulbColors[i % bulbColors.length] })
      );
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(
        Math.cos(ang) * (STAGE_RADIUS - 0.5),
        6.8 + Math.sin(ang * 4) * 0.25,
        Math.sin(ang) * (STAGE_RADIUS - 0.5)
      );
      scene.add(bulb);
    }

    // Playful speakers moved outside the expanded track
    const spkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x201a30, roughness: 0.6 }));
    const coneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff5fa8, roughness: 0.35 }));
    const speakers: THREE.Mesh[] = [];
    [-10.2, 10.2].forEach((sx) => {
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 3.1, 1.6)), spkMat);
      box.position.set(sx, 1.55, -10.8);
      box.rotation.y = sx < 0 ? 0.42 : -0.42;
      box.castShadow = true;
      const woofer = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.6, 0.6, 0.14, 16)),
        coneMat
      );
      woofer.rotation.x = Math.PI / 2;
      woofer.position.set(0, -0.4, 0.8);
      box.add(woofer);
      const tweeter = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.14, 16)),
        coneMat
      );
      tweeter.rotation.x = Math.PI / 2;
      tweeter.position.set(0, 0.72, 0.8);
      box.add(tweeter);
      scene.add(box);
      speakers.push(box);
    });

    // Dynamic contestant roster (local player + remote real players + filler smart robot bots)
    const contestantMap = new Map<string, ContestantState>();
    const makeContestant = (opts: {
      id: string;
      name: string;
      isPlayer: boolean;
      isRemote: boolean;
      isBot: boolean;
      character: CharacterId;
      equipped?: Partial<Record<NubelleAccessoryId, boolean>>;
      speedBase: number;
      angle: number;
    }): ContestantState => {
      const rig = createCharacterRig(opts.character, maxAniso, opts.isBot);
      rig.root.scale.setScalar(0.84);
      if (opts.equipped) rig.setAccessories(opts.equipped);
      const tag = createNameTag(
        opts.name,
        opts.isPlayer ? '#fff1f7' : opts.isRemote ? '#e6f5ff' : '#edf2f7',
        opts.isPlayer ? '#d94884' : opts.isRemote ? '#2b6cb0' : '#4a5568'
      );
      tag.sprite.position.set(0, opts.character === 'inara' ? 4.17 : 2.9, 0);
      rig.root.add(tag.sprite);
      scene.add(rig.root);

      const sx = Math.cos(opts.angle) * OUTER_ORBIT_RADIUS;
      const sz = Math.sin(opts.angle) * OUTER_ORBIT_RADIUS;
      const c: ContestantState = {
        id: opts.id,
        name: opts.name,
        isPlayer: opts.isPlayer,
        isRemote: opts.isRemote,
        isBot: opts.isBot,
        character: opts.character,
        equippedKey: JSON.stringify(opts.equipped || {}),
        eliminated: false,
        seatedChairIdx: -1,
        x: sx,
        y: 0,
        z: sz,
        yaw: opts.angle + Math.PI,
        targetX: sx,
        targetY: 0,
        targetZ: sz,
        targetYaw: opts.angle + Math.PI,
        orbitAngle: opts.angle,
        speedMul: opts.speedBase,
        reactionLeft: 0,
        targetChairIdx: -1,
        dashCooldown: 0,
        dashActive: 0,
        rig,
        tag,
      };
      contestantMap.set(opts.id, c);
      return c;
    };

    const localId = isOnline ? selfId : 'player';
    const localPlayer = makeContestant({
      id: localId,
      name: playerName || 'Tú',
      isPlayer: true,
      isRemote: false,
      isBot: false,
      character: p1Character,
      equipped: p1Equipped,
      speedBase: 1.0,
      angle: Math.PI / 2,
    });

    // Helper to sync remote real players & filler bots up to 4 contestants total
    const effectiveAuthoritative = !isOnline || isHost;
    const syncRoster = () => {
      const remotes =
        isOnline && remotePeersRef
          ? Object.values(remotePeersRef.current).filter(
              (p) => p.id !== localId && Date.now() - p.updatedAt < 12000
            )
          : [];

      // Add/update remote real players (up to 3 remotes + local = 4 real players!)
      const activeRemoteIds = new Set<string>();
      remotes.slice(0, 3).forEach((rp, idx) => {
        activeRemoteIds.add(rp.id);
        let entry = contestantMap.get(rp.id);
        if (!entry) {
          entry = makeContestant({
            id: rp.id,
            name: rp.name || 'Jugador',
            isPlayer: false,
            isRemote: true,
            isBot: false,
            character: rp.character || 'nubelle',
            equipped: rp.equipped as Partial<Record<NubelleAccessoryId, boolean>> | undefined,
            speedBase: 1.0,
            angle: (idx + 1) * (Math.PI / 2),
          });
        } else {
          entry.targetX = rp.x;
          entry.targetY = rp.y;
          entry.targetZ = rp.z;
          entry.targetYaw = rp.yaw;
          const nextEq = JSON.stringify(rp.equipped || {});
          if (rp.equipped && nextEq !== entry.equippedKey) {
            entry.equippedKey = nextEq;
            entry.rig.setAccessories(rp.equipped as Partial<Record<NubelleAccessoryId, boolean>>);
          }
        }
      });

      // Remove disconnected remote players
      contestantMap.forEach((c, id) => {
        if (c.isRemote && !activeRemoteIds.has(id)) {
          scene.remove(c.rig.root);
          c.tag.dispose();
          c.rig.dispose();
          contestantMap.delete(id);
        }
      });

      const realCount = 1 + activeRemoteIds.size;
      setRealPlayersCount(realCount);

      // Desired filler bots: keep at least 2 total players, cap at 4 total
      const desiredBots = isOnline
        ? Math.min(Math.max(0, 4 - realCount), Math.max(realCount < 2 ? 1 : 0, botCount))
        : Math.max(1, Math.min(3, botCount || 3));

      const activeBotIds = new Set<string>();
      for (let i = 0; i < desiredBots; i++) {
        const bp = BOT_PRESETS[i];
        activeBotIds.add(bp.id);
        if (!contestantMap.has(bp.id)) {
          makeContestant({
            id: bp.id,
            name: bp.name,
            isPlayer: false,
            isRemote: false,
            isBot: true,
            character: bp.character,
            speedBase: bp.speedBase,
            angle: ((realCount + i) / (realCount + desiredBots)) * Math.PI * 2 + Math.PI / 2,
          });
        }
      }
      contestantMap.forEach((c, id) => {
        if (c.isBot && !activeBotIds.has(id)) {
          scene.remove(c.rig.root);
          c.tag.dispose();
          c.rig.dispose();
          contestantMap.delete(id);
        }
      });
    };

    syncRoster();

    // Build max 3 chairs centered on the stage
    const chairs: ChairObj[] = [];
    for (let i = 0; i < 3; i++) {
      const parts = buildChairMesh(CHAIR_COLORS[i % CHAIR_COLORS.length], trackGeo, trackMat);
      scene.add(parts.group);
      chairs.push({
        index: i,
        ...parts,
        active: true,
        claimedById: null,
        x: 0,
        z: 0,
        yaw: 0,
        bounce: 0,
      });
    }

    // Confetti pool
    const confettiGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.05, 0.22));
    const confetti: ConfettiPiece[] = [];
    const spawnConfetti = (cx: number, cy: number, cz: number, count = 24) => {
      for (let i = 0; i < count; i++) {
        const cm = trackMat(
          new THREE.MeshBasicMaterial({ color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] })
        );
        const mesh = new THREE.Mesh(confettiGeo, cm);
        mesh.position.set(cx, cy, cz);
        scene.add(mesh);
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.0 + Math.random() * 4.8;
        confetti.push({
          mesh,
          vx: Math.cos(ang) * spd,
          vy: 3.8 + Math.random() * 4.8,
          vz: Math.sin(ang) * spd,
          rx: (Math.random() - 0.5) * 9,
          ry: (Math.random() - 0.5) * 9,
          life: 1.5 + Math.random() * 1.1,
        });
      }
    };

    // Match state machine
    let curPhase: ChairsPhase = 'countdown';
    let curRound = 1;
    let phaseTimer = 2.6;
    let activeChairsCount = Math.max(1, contestantMap.size - 1);
    let orbitDir: 1 | -1 = 1;
    let lastCountdownShown = 4;
    let lastCanSit = false;
    let elapsedSec = 0;
    let netSyncAccum = 0;
    let disposed = false;
    let lastAppliedPhase: ChairsPhase = 'countdown';
    let lastAppliedRound = 1;

    const layoutChairsForRound = (count: number, resetPositions: boolean) => {
      activeChairsCount = Math.max(1, Math.min(3, count));
      const ringR = activeChairsCount === 1 ? 0 : activeChairsCount === 2 ? 1.75 : 2.25;
      chairs.forEach((ch, idx) => {
        if (idx < activeChairsCount) {
          ch.active = true;
          ch.claimedById = null;
          ch.group.visible = true;
          ch.seatMat.color.setHex(CHAIR_COLORS[idx % CHAIR_COLORS.length]);
          const ang =
            activeChairsCount === 1 ? 0 : (idx / activeChairsCount) * Math.PI * 2 - Math.PI / 2;
          ch.x = Math.cos(ang) * ringR;
          ch.z = Math.sin(ang) * ringR;
          ch.yaw = activeChairsCount === 1 ? 0 : Math.atan2(ch.x, ch.z);
          ch.group.position.set(ch.x, 0, ch.z);
          ch.group.rotation.y = ch.yaw;
          ch.ringMat.opacity = 0;
          ch.arrowMat.opacity = 0;
          ch.bounce = 0.25;
        } else {
          ch.active = false;
          ch.claimedById = null;
          ch.group.visible = false;
        }
      });

      if (resetPositions) {
        const alive = Array.from(contestantMap.values()).filter((c) => !c.eliminated);
        alive.forEach((c, i) => {
          c.seatedChairIdx = -1;
          c.targetChairIdx = -1;
          c.reactionLeft = 0;
          c.orbitAngle = (i / Math.max(1, alive.length)) * Math.PI * 2 + Math.PI / 4;
          c.x = Math.cos(c.orbitAngle) * OUTER_ORBIT_RADIUS;
          c.z = Math.sin(c.orbitAngle) * OUTER_ORBIT_RADIUS;
          c.y = 0;
          c.yaw = Math.atan2(
            -Math.sin(c.orbitAngle) * orbitDir,
            Math.cos(c.orbitAngle) * orbitDir
          );
          c.targetX = c.x;
          c.targetY = c.y;
          c.targetZ = c.z;
          c.targetYaw = c.yaw;
        });
      }
    };

    layoutChairsForRound(activeChairsCount, true);
    setRound(1);
    setChairsLeft(activeChairsCount);
    setAliveCount(contestantMap.size);
    setPhase('countdown');
    setBannerText('¡Prepárate!');
    setPlayerEliminated(false);
    setWinnerName('');
    setPlayerWon(false);

    const claimChair = (c: ContestantState, ch: ChairObj) => {
      if (ch.claimedById !== null || c.seatedChairIdx !== -1 || !ch.active) return false;
      ch.claimedById = c.id;
      c.seatedChairIdx = ch.index;
      c.x = ch.x;
      c.z = ch.z;
      c.y = 0.85;
      c.yaw = ch.yaw;
      ch.seatMat.color.setHex(SEAT_CLAIMED_COLOR);
      ch.bounce = 0.35;
      spawnConfetti(ch.x, 1.8, ch.z, 12);
      if (c.isPlayer) {
        retroAudio.playSuccess(!mutedRef.current, volume);
      } else {
        retroAudio.playRobotBeep(!mutedRef.current, volume * 0.65);
      }
      return true;
    };

    const broadcastHostSnapshot = (overrideBanner?: string, winner?: ContestantState | null) => {
      if (!isOnline || !isHost || !onSendState) return;
      const claims: Record<string, string> = {};
      chairs.forEach((ch) => {
        if (ch.claimedById) claims[String(ch.index)] = ch.claimedById;
      });
      const eliminatedIds = Array.from(contestantMap.values())
        .filter((c) => c.eliminated)
        .map((c) => c.id);
      const botStates = Array.from(contestantMap.values())
        .filter((c) => c.isBot)
        .map((b) => ({
          id: b.id,
          name: b.name,
          character: b.character,
          x: Number(b.x.toFixed(2)),
          y: Number(b.y.toFixed(2)),
          z: Number(b.z.toFixed(2)),
          yaw: Number(b.yaw.toFixed(2)),
          seatedChairIdx: b.seatedChairIdx,
          eliminated: b.eliminated,
        }));
      onSendState({
        matchId,
        character: localPlayer.character,
        equipped: p1Equipped || {},
        x: Number(localPlayer.x.toFixed(2)),
        y: Number(localPlayer.y.toFixed(2)),
        z: Number(localPlayer.z.toFixed(2)),
        yaw: Number(localPlayer.yaw.toFixed(2)),
        seatedChairIdx: localPlayer.seatedChairIdx,
        isHostSnapshot: true,
        phase: curPhase,
        round: curRound,
        chairsLeft: activeChairsCount,
        orbitDir,
        orbitRadius: OUTER_ORBIT_RADIUS,
        phaseTimer: Number(phaseTimer.toFixed(2)),
        bannerText: overrideBanner ?? '',
        winnerName: winner?.name || '',
        winnerId: winner?.id || '',
        eliminatedIds,
        chairClaims: claims,
        botStates,
      });
    };

    const finishRound = () => {
      music.stop();
      const alive = Array.from(contestantMap.values()).filter((c) => !c.eliminated);
      const unseated = alive.filter((c) => c.seatedChairIdx === -1);
      let victim: ContestantState | null = null;
      if (unseated.length > 0) {
        victim = unseated[Math.floor(Math.random() * unseated.length)];
      }
      if (victim) {
        victim.eliminated = true;
        const specSlot = Math.max(0, Array.from(contestantMap.values()).indexOf(victim));
        victim.x = -9.6 + specSlot * 1.5;
        victim.z = -9.8;
        victim.y = 0;
        victim.yaw = 0.25;
        if (victim.isPlayer) {
          setPlayerEliminated(true);
          retroAudio.playBack(!mutedRef.current, volume);
        } else {
          retroAudio.playClick(!mutedRef.current, volume);
        }
      }

      const remaining = Array.from(contestantMap.values()).filter((c) => !c.eliminated);
      setAliveCount(remaining.length);

      if (remaining.length <= 1) {
        const champ = remaining[0] || localPlayer;
        curPhase = 'finished';
        setPhase('finished');
        setWinnerName(champ.name);
        const didWin = champ.id === localId;
        setPlayerWon(didWin);
        const msg = didWin ? '🏆 ¡GANASTE LAS SILLAS!' : `🏆 ¡${champ.name} ganó!`;
        setBannerText(msg);
        champ.x = 0;
        champ.z = 0;
        champ.y = 0;
        champ.yaw = 0;
        spawnConfetti(0, 3.6, 0, 56);
        if (didWin) retroAudio.playSuccess(!mutedRef.current, volume);
        if (!rewardClaimedRef.current) {
          rewardClaimedRef.current = true;
          onWinReward?.(didWin, didWin ? 1 : remaining.length + 1);
        }
        broadcastHostSnapshot(msg, champ);
        return;
      }

      curPhase = 'round_result';
      phaseTimer = 2.4;
      setPhase('round_result');
      const msg = victim
        ? `❌ ${victim.name} quedó fuera · ¡Quedan ${remaining.length}!`
        : `¡Quedan ${remaining.length}!`;
      setBannerText(msg);
      broadcastHostSnapshot(msg);
    };

    const startNextMusicRound = () => {
      const remaining = Array.from(contestantMap.values()).filter((c) => !c.eliminated);
      curRound++;
      const nextChairs = Math.max(1, remaining.length - 1);
      orbitDir = Math.random() < 0.5 ? 1 : -1;
      layoutChairsForRound(nextChairs, true);
      curPhase = 'music';
      phaseTimer = 5.4 + Math.random() * 5.8;
      setRound(curRound);
      setChairsLeft(nextChairs);
      setPhase('music');
      const msg =
        nextChairs === 1
          ? '🎶 ¡GRAN FINAL · 1 SILLA!'
          : `🎶 Ronda ${curRound} · ${nextChairs} sillas`;
      setBannerText(msg);
      music.start(122 + curRound * 10, volume, mutedRef.current);
      broadcastHostSnapshot(msg);
    };

    const handleResize = () => {
      if (!mount || disposed) return;
      const w = Math.max(320, mount.clientWidth || window.innerWidth);
      const h = Math.max(240, mount.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let lastMs = performance.now();

    const animate = (nowMs: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      if (!limiter.shouldRender(nowMs)) return;

      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      elapsedSec += dt;

      if (isOnline) {
        syncRoster();
      }

      // Compute combined analog input (joystick + keyboard)
      const kbx = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0);
      const kby = (inputRef.current.down ? 1 : 0) - (inputRef.current.up ? 1 : 0);
      const rawInX = Math.abs(inputRef.current.joyX) > 0.05 ? inputRef.current.joyX : kbx;
      const rawInY = Math.abs(inputRef.current.joyY) > 0.05 ? inputRef.current.joyY : kby;
      const inMag = Math.hypot(rawInX, rawInY);
      const inX = inMag > 1 ? rawInX / inMag : rawInX;
      const inY = inMag > 1 ? rawInY / inMag : rawInY;

      // Animate party lights & speakers
      if (curPhase === 'music') {
        partySpotA.position.set(
          Math.cos(elapsedSec * 2.4) * 8.5,
          8,
          Math.sin(elapsedSec * 2.4) * 8.5
        );
        partySpotB.position.set(
          Math.cos(elapsedSec * 2.4 + Math.PI) * 8.5,
          8,
          Math.sin(elapsedSec * 2.4 + Math.PI) * 8.5
        );
        const beat = 1 + Math.abs(Math.sin(elapsedSec * 7.8)) * 0.08;
        speakers.forEach((s) => s.scale.set(beat, beat, beat));
      } else {
        speakers.forEach((s) => s.scale.set(1, 1, 1));
      }

      // Non-host online client consumes authoritative host snapshots
      if (isOnline && !isHost && hostSnapshotRef?.current) {
        const snap = hostSnapshotRef.current;
        if (snap.matchId === matchId) {
          if (snap.round !== lastAppliedRound || snap.chairsLeft !== activeChairsCount) {
            lastAppliedRound = snap.round;
            curRound = snap.round;
            orbitDir = snap.orbitDir;
            setRound(curRound);
            setChairsLeft(snap.chairsLeft);
            layoutChairsForRound(snap.chairsLeft, false);
          }
          if (snap.phase !== lastAppliedPhase) {
            lastAppliedPhase = snap.phase;
            curPhase = snap.phase;
            setPhase(curPhase);
            if (curPhase === 'music') {
              music.start(122 + curRound * 10, volume, mutedRef.current);
            } else if (curPhase === 'scramble') {
              music.playMusicStopWhistle(volume, mutedRef.current);
            } else if (curPhase === 'round_result' || curPhase === 'finished') {
              music.stop();
            }
            if (curPhase === 'finished') {
              setWinnerName(snap.winnerName);
              const didWin = snap.winnerId === localId;
              setPlayerWon(didWin);
              if (didWin) retroAudio.playSuccess(!mutedRef.current, volume);
              spawnConfetti(0, 3.6, 0, 52);
              if (!rewardClaimedRef.current) {
                rewardClaimedRef.current = true;
                onWinReward?.(didWin, didWin ? 1 : 2);
              }
            }
          }
          if (snap.bannerText) setBannerText(snap.bannerText);
          // Apply authoritative chair claims
          chairs.forEach((ch) => {
            const owner = snap.chairClaims[String(ch.index)] || null;
            ch.claimedById = owner;
            if (owner) {
              ch.seatMat.color.setHex(SEAT_CLAIMED_COLOR);
            } else {
              ch.seatMat.color.setHex(CHAIR_COLORS[ch.index % CHAIR_COLORS.length]);
            }
          });
          // Apply eliminations
          const elimSet = new Set(snap.eliminatedIds || []);
          contestantMap.forEach((c) => {
            const wasElim = c.eliminated;
            c.eliminated = elimSet.has(c.id);
            if (c.isPlayer && c.eliminated && !wasElim) {
              setPlayerEliminated(true);
              retroAudio.playBack(!mutedRef.current, volume);
            }
            if (c.isPlayer) {
              const myChair = chairs.find((ch) => ch.claimedById === c.id);
              c.seatedChairIdx = myChair ? myChair.index : -1;
              if (myChair) {
                c.x = myChair.x;
                c.z = myChair.z;
                c.y = 0.85;
                c.yaw = myChair.yaw;
              }
            }
          });
          // Sync bots from host
          if (snap.botStates) {
            snap.botStates.forEach((bs) => {
              const b = contestantMap.get(bs.id);
              if (b) {
                b.targetX = bs.x;
                b.targetY = bs.y;
                b.targetZ = bs.z;
                b.targetYaw = bs.yaw;
                b.seatedChairIdx = bs.seatedChairIdx;
                b.eliminated = bs.eliminated;
              }
            });
          }
          const alive = Array.from(contestantMap.values()).filter((c) => !c.eliminated).length;
          setAliveCount(alive);
        }
      }

      // Host processes incoming remote chair claims authoritatively
      if (effectiveAuthoritative && claimQueueRef && claimQueueRef.current.length > 0) {
        const queued = claimQueueRef.current.splice(0, claimQueueRef.current.length);
        queued.sort((a, b) => a.ts - b.ts);
        queued.forEach((ev) => {
          if (ev.matchId !== matchId || curPhase !== 'scramble') return;
          const claimant = contestantMap.get(ev.playerId);
          const ch = chairs[ev.chairIdx];
          if (claimant && ch && !claimant.eliminated) {
            if (claimChair(claimant, ch)) {
              broadcastHostSnapshot();
            }
          }
        });
      }

      // Chairs open glow & bobbing arrows
      chairs.forEach((ch) => {
        if (!ch.active) return;
        ch.bounce = Math.max(0, ch.bounce - dt * 2.4);
        ch.group.position.y = Math.sin(ch.bounce * Math.PI) * 0.25;
        const isOpen = curPhase === 'scramble' && ch.claimedById === null;
        if (isOpen) {
          const pulse = 0.58 + Math.sin(elapsedSec * 9.5) * 0.32;
          ch.ringMat.opacity = pulse;
          ch.ringMesh.scale.setScalar(0.95 + Math.sin(elapsedSec * 8) * 0.08);
          ch.arrowMat.opacity = 0.94;
          ch.arrowMesh.position.y = 3.55 + Math.sin(elapsedSec * 7.5) * 0.3;
        } else {
          ch.ringMat.opacity = 0;
          ch.arrowMat.opacity = 0;
        }
      });

      // Phase progression & local player movement
      let showSitButton = false;

      if (curPhase === 'countdown') {
        phaseTimer -= dt;
        const num = Math.max(1, Math.ceil(phaseTimer));
        if (num !== lastCountdownShown) {
          lastCountdownShown = num;
          setCountdownNum(num);
          retroAudio.playClick(!mutedRef.current, volume);
        }
        if (effectiveAuthoritative && phaseTimer <= 0) {
          curPhase = 'music';
          phaseTimer = 5.4 + Math.random() * 5.2;
          setPhase('music');
          const msg =
            activeChairsCount === 1
              ? '🎶 ¡GRAN FINAL · 1 SILLA!'
              : `🎶 Ronda 1 · ${activeChairsCount} sillas`;
          setBannerText(msg);
          music.start(126, volume, mutedRef.current);
          broadcastHostSnapshot(msg);
        }
      } else if (curPhase === 'music') {
        if (effectiveAuthoritative) phaseTimer -= dt;
        const baseOmega = (1.15 + curRound * 0.1) * orbitDir;

        contestantMap.forEach((c) => {
          if (c.eliminated) return;
          if (c.isPlayer) {
            c.dashCooldown = Math.max(0, c.dashCooldown - dt);
            c.dashActive = Math.max(0, c.dashActive - dt);
            if (inputRef.current.dashRequested && c.dashCooldown <= 0) {
              c.dashActive = 0.38;
              c.dashCooldown = 1.5;
              inputRef.current.dashRequested = false;
            }
            let omega = baseOmega + inX * 0.6;
            if (c.dashActive > 0) omega *= 1.55;
            c.orbitAngle += omega * dt;
            c.x = Math.cos(c.orbitAngle) * OUTER_ORBIT_RADIUS;
            c.z = Math.sin(c.orbitAngle) * OUTER_ORBIT_RADIUS;
            c.y = 0;
            const vx = -Math.sin(c.orbitAngle) * (omega >= 0 ? 1 : -1);
            const vz = Math.cos(c.orbitAngle) * (omega >= 0 ? 1 : -1);
            c.yaw = Math.atan2(vx, vz);
            c.rig.updatePhysics?.(dt, elapsedSec, Math.abs(omega) * 0.7);
          } else if (c.isBot && effectiveAuthoritative) {
            const omega = baseOmega * (0.96 + 0.08 * Math.sin(elapsedSec * 1.4 + c.orbitAngle));
            c.orbitAngle += omega * dt;
            c.x = Math.cos(c.orbitAngle) * OUTER_ORBIT_RADIUS;
            c.z = Math.sin(c.orbitAngle) * OUTER_ORBIT_RADIUS;
            c.y = 0;
            const vx = -Math.sin(c.orbitAngle) * (omega >= 0 ? 1 : -1);
            const vz = Math.cos(c.orbitAngle) * (omega >= 0 ? 1 : -1);
            c.yaw = Math.atan2(vx, vz);
            c.rig.updatePhysics?.(dt, elapsedSec, Math.abs(omega) * 0.7);
          } else {
            // Interpolate remote player or non-host bot smoothly
            c.x = THREE.MathUtils.lerp(c.x, c.targetX, Math.min(1, dt * 12));
            c.y = THREE.MathUtils.lerp(c.y, c.targetY, Math.min(1, dt * 12));
            c.z = THREE.MathUtils.lerp(c.z, c.targetZ, Math.min(1, dt * 12));
            c.yaw = c.targetYaw;
            const distSpd = Math.hypot(c.targetX - c.x, c.targetZ - c.z);
            c.rig.updatePhysics?.(dt, elapsedSec, Math.min(1, distSpd * 1.8 + 0.4));
          }
        });

        inputRef.current.sitRequested = false;

        if (effectiveAuthoritative && phaseTimer <= 0) {
          music.playMusicStopWhistle(volume, mutedRef.current);
          curPhase = 'scramble';
          phaseTimer = 8.5;
          setPhase('scramble');
          setBannerText('🪑 ¡SIÉNTATE AHORA!');
          contestantMap.forEach((c) => {
            if (c.isBot && !c.eliminated) {
              c.reactionLeft = 0.22 + Math.random() * 0.38;
              c.targetChairIdx = -1;
            }
          });
          broadcastHostSnapshot('🪑 ¡SIÉNTATE AHORA!');
        }
      } else if (curPhase === 'scramble') {
        if (effectiveAuthoritative) phaseTimer -= dt;
        const openChairs = chairs.filter((ch) => ch.active && ch.claimedById === null);

        contestantMap.forEach((c) => {
          if (c.eliminated) return;
          if (c.seatedChairIdx !== -1) {
            c.rig.updatePhysics?.(dt, elapsedSec, 0);
            return;
          }

          if (c.isPlayer) {
            const moveSpd = 9.8;
            if (inMag > 0.02) {
              c.x += inX * moveSpd * dt;
              c.z += inY * moveSpd * dt;
              c.yaw = Math.atan2(inX, inY);
            }
            const distFromCenter = Math.hypot(c.x, c.z);
            if (distFromCenter > MAX_PLAYABLE_RADIUS) {
              c.x = (c.x / distFromCenter) * MAX_PLAYABLE_RADIUS;
              c.z = (c.z / distFromCenter) * MAX_PLAYABLE_RADIUS;
            }

            let nearest: ChairObj | null = null;
            let bestDist = Infinity;
            for (const ch of openChairs) {
              const d = Math.hypot(ch.x - c.x, ch.z - c.z);
              if (d < bestDist) {
                bestDist = d;
                nearest = ch;
              }
            }

            if (nearest && bestDist <= 3.0) {
              showSitButton = true;
            }
            const wantClaim =
              nearest &&
              ((inputRef.current.sitRequested && bestDist <= 3.2) || bestDist <= 1.38);
            if (wantClaim && nearest) {
              if (effectiveAuthoritative) {
                claimChair(c, nearest);
                broadcastHostSnapshot();
              } else {
                onSendClaim?.(matchId, nearest.index);
              }
            }
            inputRef.current.sitRequested = false;
            c.rig.updatePhysics?.(dt, elapsedSec, inMag > 0.05 ? 0.95 : 0);
          } else if (c.isBot && effectiveAuthoritative) {
            if (c.reactionLeft > 0) {
              c.reactionLeft -= dt;
              c.rig.updatePhysics?.(dt, elapsedSec, 0);
              return;
            }
            let target: ChairObj | null =
              c.targetChairIdx >= 0 ? chairs[c.targetChairIdx] : null;
            if (!target || !target.active || target.claimedById !== null) {
              let bestD = Infinity;
              let nextTarget: ChairObj | null = null;
              for (const ch of openChairs) {
                const d = Math.hypot(ch.x - c.x, ch.z - c.z);
                if (d < bestD) {
                  bestD = d;
                  nextTarget = ch;
                }
              }
              target = nextTarget;
              c.targetChairIdx = target ? target.index : -1;
            }
            if (target) {
              const dx = target.x - c.x;
              const dz = target.z - c.z;
              const d = Math.hypot(dx, dz);
              const spd = (6.1 + curRound * 0.4) * c.speedMul;
              if (d > 0.14) {
                c.x += (dx / d) * spd * dt;
                c.z += (dz / d) * spd * dt;
                c.yaw = Math.atan2(dx, dz);
              }
              if (d <= 0.95) {
                claimChair(c, target);
              }
              c.rig.updatePhysics?.(dt, elapsedSec, d > 0.14 ? 0.9 : 0);
            }
          } else {
            // Interpolate remote player or non-host bot
            c.x = THREE.MathUtils.lerp(c.x, c.targetX, Math.min(1, dt * 12));
            c.y = THREE.MathUtils.lerp(c.y, c.targetY, Math.min(1, dt * 12));
            c.z = THREE.MathUtils.lerp(c.z, c.targetZ, Math.min(1, dt * 12));
            c.yaw = c.targetYaw;
            const moveD = Math.hypot(c.targetX - c.x, c.targetZ - c.z);
            c.rig.updatePhysics?.(dt, elapsedSec, moveD > 0.08 ? 0.85 : 0);
          }
        });

        if (effectiveAuthoritative) {
          const stillOpen = chairs.some((ch) => ch.active && ch.claimedById === null);
          if (!stillOpen || phaseTimer <= 0) {
            finishRound();
          }
        }
      } else if (curPhase === 'round_result') {
        if (effectiveAuthoritative) {
          phaseTimer -= dt;
          if (phaseTimer <= 0) {
            startNextMusicRound();
          }
        }
        contestantMap.forEach((c) => {
          c.rig.updatePhysics?.(dt, elapsedSec, c.eliminated ? 0 : 0.15);
        });
      } else if (curPhase === 'finished') {
        const champ = Array.from(contestantMap.values()).find((c) => !c.eliminated);
        contestantMap.forEach((c) => {
          if (champ && c.id === champ.id) {
            c.y = Math.abs(Math.sin(elapsedSec * 6.5)) * 0.85;
            c.yaw = Math.sin(elapsedSec * 2.2) * 0.35;
            c.rig.updatePhysics?.(dt, elapsedSec, 0.4);
          } else {
            c.rig.updatePhysics?.(dt, elapsedSec, 0);
          }
        });
        if (Math.random() < dt * 2.2) {
          spawnConfetti((Math.random() - 0.5) * 4, 4.4, (Math.random() - 0.5) * 2, 6);
        }
      }

      if (showSitButton !== lastCanSit) {
        lastCanSit = showSitButton;
        setCanSitNow(showSitButton);
      }

      // Periodically sync state over online multiplayer relay (~11 Hz)
      if (isOnline && onSendState) {
        netSyncAccum += dt;
        if (netSyncAccum >= 0.09) {
          netSyncAccum = 0;
          if (isHost) {
            broadcastHostSnapshot();
          } else {
            onSendState({
              matchId,
              character: localPlayer.character,
              equipped: p1Equipped || {},
              x: Number(localPlayer.x.toFixed(2)),
              y: Number(localPlayer.y.toFixed(2)),
              z: Number(localPlayer.z.toFixed(2)),
              yaw: Number(localPlayer.yaw.toFixed(2)),
              seatedChairIdx: localPlayer.seatedChairIdx,
              isHostSnapshot: false,
            });
          }
        }
      }

      // Apply 3D root positions
      contestantMap.forEach((c) => {
        c.rig.root.position.set(c.x, c.y, c.z);
        c.rig.root.rotation.y = c.yaw;
      });

      // Update confetti particles
      for (let i = confetti.length - 1; i >= 0; i--) {
        const p = confetti[i];
        p.life -= dt;
        p.vy -= 9.5 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.y += p.ry * dt;
        if (p.mesh.position.y < 0.05) {
          p.mesh.position.y = 0.05;
          p.vy *= -0.35;
        }
        if (p.life <= 0) {
          scene.remove(p.mesh);
          confetti.splice(i, 1);
        }
      }

      // Wide framing showing full outer ring & central chairs during play
      const camTargetX = curPhase === 'finished' ? Math.sin(elapsedSec * 0.65) * 5.2 : 0;
      const camTargetZ = curPhase === 'finished' ? 9.8 : isMobile ? 25.8 : 22.8;
      const camTargetY = curPhase === 'finished' ? 6.4 : isMobile ? 16.6 : 14.8;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, camTargetX, dt * 3);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, camTargetY, dt * 3);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, camTargetZ, dt * 3);
      camera.lookAt(0, 1.0, 0);

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      music.dispose();
      contestantMap.forEach((c) => {
        c.tag.dispose();
        c.rig.dispose();
      });
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [
    playerName,
    p1Character,
    botCount,
    volume,
    fpsCap,
    renderBackend,
    restartTick,
    isOnline,
    isHost,
    matchId,
    selfId,
  ]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#2d1e4a] select-none overflow-hidden touch-none"
      role="dialog"
      aria-modal="true"
      aria-label="Minijuego de las Sillas"
    >
      {/* 3D Stage */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Top HUD */}
      <div className="relative z-10 flex items-center justify-between gap-2 p-2.5 sm:p-3 pointer-events-none">
        <div className="flex flex-col gap-1 pointer-events-auto">
          <div className="px-3 py-1 bg-[#fff7fb]/95 border-2 border-[#d94884] shadow-[3px_3px_0_rgba(140,25,75,0.45)]">
            <p className="font-pixel text-[11px] sm:text-xs text-[#9c2a5d] leading-tight">
              🪑 Juego de las Sillas · Ronda {round}
            </p>
            <p className="font-body text-[10px] sm:text-[11px] font-bold text-[#4a2342]">
              {aliveCount} jugadores · {chairsLeft} {chairsLeft === 1 ? 'silla' : 'sillas'}
              {isOnline ? ` · 🌐 ${realPlayersCount} reales` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {isOnline && onSendInvite && (
            <button
              type="button"
              onClick={() => {
                retroAudio.playClick(sfxEnabled, volume);
                onSendInvite();
              }}
              className="min-h-[40px] px-2.5 bg-[#e6f5ff]/95 border-2 border-[#2b6cb0] text-[#1a4971] flex items-center gap-1 font-pixel text-[10px] shadow-[2px_2px_0_rgba(26,73,113,0.3)]"
              aria-label="Invitar sala"
            >
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Invitar</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="min-h-[40px] min-w-[40px] bg-white/95 border-2 border-[#d94884] text-[#a83065] flex items-center justify-center shadow-[2px_2px_0_rgba(140,25,75,0.35)]"
            aria-label={muted ? 'Activar música' : 'Silenciar música'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              retroAudio.playBack(sfxEnabled, volume);
              onClose();
            }}
            className="min-h-[40px] min-w-[40px] bg-[#ffe3ee] border-2 border-[#c84d82] text-[#9c2a5d] flex items-center justify-center shadow-[2px_2px_0_rgba(140,25,75,0.35)]"
            aria-label="Cerrar Juego de las Sillas"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Center Action Banner */}
      <div className="relative z-10 flex justify-center px-3 mt-1 pointer-events-none">
        {phase === 'countdown' ? (
          <div className="px-6 py-2.5 bg-[#ffe678] border-[3px] border-[#b86b00] shadow-[4px_4px_0_rgba(0,0,0,0.35)]">
            <p className="font-pixel text-2xl sm:text-3xl text-[#5e3a04]">{countdownNum}</p>
          </div>
        ) : (
          <div
            className={`px-4 py-1.5 border-[3px] shadow-[4px_4px_0_rgba(0,0,0,0.35)] text-center ${
              phase === 'scramble'
                ? 'bg-[#16f275] border-[#065e2b] text-[#053b1c] animate-bounce'
                : phase === 'round_result'
                  ? 'bg-[#ffe4e6] border-[#c81f37] text-[#780d1d]'
                  : phase === 'finished'
                    ? 'bg-[#ffd166] border-[#8c5400] text-[#4f2e00]'
                    : 'bg-[#fff9fc]/95 border-[#d94884] text-[#8f2957]'
            }`}
          >
            <p className="font-pixel text-xs sm:text-sm leading-tight">{bannerText}</p>
          </div>
        )}
      </div>

      {/* Winner Modal Overlay */}
      {phase === 'finished' && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#1b102e]/55 p-4">
          <div className="w-full max-w-[330px] bg-[#fff9fc] border-[3px] border-[#d94884] shadow-[6px_6px_0_rgba(217,72,132,0.5)] p-5 text-center space-y-3">
            <p className="text-4xl">{playerWon ? '🏆' : '🎉'}</p>
            <h2 className="font-pixel text-base text-[#8f2957]">
              {playerWon ? '¡Eres la Campeona!' : `¡Ganó ${winnerName}!`}
            </h2>
            <p className="font-body text-xs text-[#5e3a52]">
              {playerWon
                ? 'Ganaste +150 monedas y +1 galleta de premio.'
                : '¡Estuvo muy cerca! Intenta atrapar la última silla.'}
            </p>
            <div className="flex gap-2 pt-1">
              {(!isOnline || isHost) && (
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.playStart(sfxEnabled, volume);
                    if (isOnline && onSendRestart) {
                      onSendRestart({
                        matchId: `chairs-${Date.now()}`,
                        botCount,
                        orbitDir: Math.random() < 0.5 ? 1 : -1,
                        musicDurationSec: 6.5 + Math.random() * 4,
                      });
                    } else {
                      setRestartTick((t) => t + 1);
                    }
                  }}
                  className="flex-1 min-h-[42px] bg-[#ffe678] hover:bg-[#ffdc4a] border-2 border-[#b86b00] font-pixel text-xs text-[#5e3a04] flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" /> Otra vez
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[42px] bg-[#ffe3ee] hover:bg-[#ffcce0] border-2 border-[#d94884] font-pixel text-xs text-[#8f2957]"
              >
                Salir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Eliminated spectator notice */}
      {playerEliminated && phase !== 'finished' && (
        <div className="relative z-10 flex justify-center mt-2 pointer-events-none">
          <div className="px-3 py-1 bg-[#24112e]/85 border-2 border-[#ff8fa3] text-[#ffe5ec] font-body text-[11px] font-bold">
            Estás mirando la final desde la orilla…
          </div>
        </div>
      )}

      {/* Bottom Virtual Analog Joystick & Primary Action Button */}
      {phase !== 'finished' && (
        <div className="mt-auto relative z-10 flex items-end justify-between p-4 sm:p-5 pointer-events-none">
          {/* Virtual Joystick */}
          <div
            ref={joystickBaseRef}
            onPointerDown={onJoyPointerDown}
            onPointerMove={onJoyPointerMove}
            onPointerUp={onJoyPointerUp}
            onPointerCancel={onJoyPointerUp}
            className={`relative w-[122px] h-[122px] rounded-full border-[3px] pointer-events-auto touch-none flex items-center justify-center shadow-[0_6px_16px_rgba(0,0,0,0.35)] transition-colors ${
              joyActive
                ? 'bg-[#ffe3ee]/45 border-[#ff85b3]'
                : 'bg-white/25 border-white/75'
            }`}
            aria-label="Palanca de movimiento"
          >
            <div className="w-[84px] h-[84px] rounded-full border border-dashed border-white/40 pointer-events-none" />
            <div
              className="w-[52px] h-[52px] rounded-full bg-[#fff5fa] border-[3px] border-[#d94884] shadow-[0_4px_10px_rgba(140,25,75,0.45)] pointer-events-none absolute"
              style={{
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
            />
          </div>

          {/* Primary Action Button */}
          <div className="flex flex-col items-end gap-1.5 pointer-events-auto">
            {phase === 'music' ? (
              <button
                type="button"
                onPointerDown={() => {
                  inputRef.current.dashRequested = true;
                }}
                className="min-h-[58px] px-5 rounded-full bg-[#ffd166] active:bg-[#ffba26] border-[3px] border-[#8c5400] shadow-[3px_3px_0_rgba(0,0,0,0.3)] font-pixel text-xs text-[#4f2e00]"
              >
                ⚡ Acelerar
              </button>
            ) : (
              <button
                type="button"
                onPointerDown={() => {
                  inputRef.current.sitRequested = true;
                }}
                className={`min-h-[64px] px-5 rounded-full border-[3px] shadow-[4px_4px_0_rgba(0,0,0,0.3)] font-pixel text-xs sm:text-sm ${
                  canSitNow && phase === 'scramble'
                    ? 'bg-[#16f275] border-[#055226] text-[#053618] animate-pulse'
                    : 'bg-[#ffe3ee] border-[#c84d82] text-[#8f2957]'
                }`}
              >
                🪑 ¡SENTARSE!
              </button>
            )}
            <p className="hidden sm:block px-2 py-0.5 bg-[#1b102e]/70 text-white font-body text-[10px]">
              Palanca / WASD · Espacio para sentarte
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
