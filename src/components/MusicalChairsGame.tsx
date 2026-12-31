import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Volume2, VolumeX, X, RotateCcw } from 'lucide-react';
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

export interface MusicalChairsGameProps {
  playerName: string;
  p1Character: CharacterId;
  p1Equipped?: Partial<Record<NubelleAccessoryId, boolean>>;
  botCount?: number;
  sfxEnabled: boolean;
  volume: number;
  fpsCap?: FpsCapOption;
  renderBackend?: RenderBackendPref;
  onWinReward?: (won: boolean, place: number) => void;
  onClose: () => void;
}

type ChairsPhase = 'countdown' | 'music' | 'scramble' | 'round_result' | 'finished';

interface ContestantState {
  id: string;
  name: string;
  isPlayer: boolean;
  character: CharacterId;
  eliminated: boolean;
  eliminatedRound: number;
  seatedChairIdx: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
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
  sprite.scale.set(2.15, 0.54, 1);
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
  tex.repeat.set(3, 3);
  return tex;
}

function buildChairMesh(colorHex: number, trackGeo: <T extends THREE.BufferGeometry>(g: T) => T, trackMat: <T extends THREE.Material>(m: T) => T) {
  const group = new THREE.Group();
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c6238, roughness: 0.65 }));
  const seatMat = trackMat(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 }));

  // Four legs seated cleanly at y = 0.000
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

  // Cushioned seat top (y ≈ 0.95..1.08)
  const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.16, 1.02)), seatMat);
  seat.position.set(0, 0.98, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  group.add(seat);

  // Backrest posts + rounded cushion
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

  // Highlight ring on floor when chair is open during scramble
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x16f275,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
    })
  );
  const ringMesh = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.86, 1.18, 28)), ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.04;
  group.add(ringMesh);

  // Floating bobbing target arrow above open chair
  const arrowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x16f275,
      transparent: true,
      opacity: 0.0,
    })
  );
  const arrowMesh = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.56, 4)), arrowMat);
  arrowMesh.rotation.x = Math.PI;
  arrowMesh.position.set(0, 3.3, 0);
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

  private playTone(
    freq: number,
    dur: number,
    type: OscillatorType,
    gainPeak: number,
    when?: number
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t0 = when ?? ctx.currentTime;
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
    const intervalMs = Math.max(110, Math.round((60000 / bpm) / 2));
    // Cheerful school-party melody in C major
    const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99, 659.25, 523.25, 698.46, 659.25, 587.33, 783.99, 987.77, 783.99];
    const bass = [130.81, 0, 196.0, 0, 146.83, 0, 196.0, 0, 174.61, 0, 196.0, 0, 130.81, 0, 196.0, 0];

    this.timer = window.setInterval(() => {
      if (!this.playing) return;
      const idx = this.step % melody.length;
      const vol = Math.min(0.16, 0.08 * volume);
      this.playTone(melody[idx], 0.14, 'triangle', vol);
      if (bass[idx] > 0) {
        this.playTone(bass[idx], 0.18, 'square', vol * 0.4);
      }
      if (this.step % 2 === 1) {
        // Light hi-hat tick
        this.playTone(2100, 0.03, 'sawtooth', vol * 0.14);
      }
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
  onWinReward,
  onClose,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<ChairsPhase>('countdown');
  const [round, setRound] = useState(1);
  const [chairsLeft, setChairsLeft] = useState(3);
  const [aliveCount, setAliveCount] = useState(4);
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

  // Input state shared with animation loop
  const inputRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
    sitRequested: false,
    dashRequested: false,
  });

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
    scene.fog = new THREE.Fog(0x2d1e4a, 24, 58);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.2, 85);
    camera.position.set(0, 10.5, 14.2);
    camera.lookAt(0, 1.3, 0);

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
    const hemi = new THREE.HemisphereLight(0xfff4ff, 0x4b2f69, 1.05);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff3dd, 1.25);
    sun.position.set(7, 15, 9);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 38;
      sun.shadow.camera.left = -12;
      sun.shadow.camera.right = 12;
      sun.shadow.camera.top = 12;
      sun.shadow.camera.bottom = -12;
    }
    scene.add(sun);

    const partySpotA = new THREE.PointLight(0xff5fa8, 12, 26);
    partySpotA.position.set(5, 7, 5);
    const partySpotB = new THREE.PointLight(0x55d8ff, 12, 26);
    partySpotB.position.set(-5, 7, -5);
    scene.add(partySpotA, partySpotB);

    // Stage floor
    const floorTex = createPartyFloorTexture();
    texs.push(floorTex);
    const stageMat = trackMat(
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.04 })
    );
    const stage = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(11.5, 12.2, 0.6, 48)), stageMat);
    stage.position.y = -0.3;
    stage.receiveShadow = true;
    scene.add(stage);

    // Outer grass/courtyard floor
    const outerFloor = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(34, 48)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2a5e, roughness: 0.95 }))
    );
    outerFloor.rotation.x = -Math.PI / 2;
    outerFloor.position.y = -0.62;
    scene.add(outerFloor);

    // Glowing ring around chair dance track
    const trackRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(4.3, 4.65, 48)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide }))
    );
    trackRing.rotation.x = -Math.PI / 2;
    trackRing.position.y = 0.02;
    scene.add(trackRing);

    // Festive string lights ring high above
    const bulbColors = [0xff6b9d, 0xffd166, 0x4cc9f0, 0x80ed99, 0xffffff];
    const bulbGeo = trackGeo(new THREE.SphereGeometry(0.18, 8, 8));
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const bulbMat = trackMat(
        new THREE.MeshBasicMaterial({ color: bulbColors[i % bulbColors.length] })
      );
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(Math.cos(ang) * 9.8, 6.2 + Math.sin(ang * 4) * 0.25, Math.sin(ang) * 9.8);
      scene.add(bulb);
    }

    // Two playful speakers flanking the back of the stage
    const spkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x201a30, roughness: 0.6 }));
    const coneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff5fa8, roughness: 0.35 }));
    const speakers: THREE.Mesh[] = [];
    [-6.6, 6.6].forEach((sx) => {
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 2.8, 1.5)), spkMat);
      box.position.set(sx, 1.4, -7.8);
      box.rotation.y = sx < 0 ? 0.35 : -0.35;
      box.castShadow = true;
      const woofer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 16)), coneMat);
      woofer.rotation.x = Math.PI / 2;
      woofer.position.set(0, -0.35, 0.75);
      box.add(woofer);
      const tweeter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 16)), coneMat);
      tweeter.rotation.x = Math.PI / 2;
      tweeter.position.set(0, 0.65, 0.75);
      box.add(tweeter);
      scene.add(box);
      speakers.push(box);
    });

    // Build contestants: Player + 1..3 smart robot bots (default 3 => 4 players total!)
    const activeBotCount = Math.max(1, Math.min(3, botCount || 3));
    const specs: Array<{ id: string; name: string; isPlayer: boolean; character: CharacterId; speedBase: number }> = [
      { id: 'player', name: playerName || 'Tú', isPlayer: true, character: p1Character, speedBase: 1.0 },
      ...BOT_PRESETS.slice(0, activeBotCount).map((b) => ({ ...b, isPlayer: false })),
    ];

    const contestants: ContestantState[] = specs.map((sp, i) => {
      const rig = createCharacterRig(sp.character, maxAniso, !sp.isPlayer);
      rig.root.scale.setScalar(0.84);
      if (sp.isPlayer && p1Equipped) {
        rig.setAccessories(p1Equipped);
      }
      const tag = createNameTag(
        sp.name,
        sp.isPlayer ? '#fff1f7' : '#edf2f7',
        sp.isPlayer ? '#d94884' : '#4a5568'
      );
      tag.sprite.position.set(0, sp.character === 'inara' ? 4.17 : 2.9, 0);
      rig.root.add(tag.sprite);
      scene.add(rig.root);

      const angle = (i / specs.length) * Math.PI * 2 + Math.PI / 4;
      const startR = 4.55;
      return {
        id: sp.id,
        name: sp.name,
        isPlayer: sp.isPlayer,
        character: sp.character,
        eliminated: false,
        eliminatedRound: 0,
        seatedChairIdx: -1,
        x: Math.cos(angle) * startR,
        y: 0,
        z: Math.sin(angle) * startR,
        yaw: angle + Math.PI,
        orbitAngle: angle,
        speedMul: sp.speedBase,
        reactionLeft: 0,
        targetChairIdx: -1,
        dashCooldown: 0,
        dashActive: 0,
        rig,
        tag,
      };
    });

    // Build max 3 chairs (for 4 contestants: R1 = 3 chairs, R2 = 2 chairs, Final = 1 chair!)
    const maxChairs = Math.max(1, contestants.length - 1);
    const chairs: ChairObj[] = [];
    for (let i = 0; i < maxChairs; i++) {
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
    const confettiGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.04, 0.18));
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
        const spd = 1.6 + Math.random() * 4.2;
        confetti.push({
          mesh,
          vx: Math.cos(ang) * spd,
          vy: 3.5 + Math.random() * 4.5,
          vz: Math.sin(ang) * spd,
          rx: (Math.random() - 0.5) * 9,
          ry: (Math.random() - 0.5) * 9,
          life: 1.5 + Math.random() * 1.1,
        });
      }
    };

    // Mutable match state
    let curPhase: ChairsPhase = 'countdown';
    let curRound = 1;
    let phaseTimer = 2.6;
    let activeChairsCount = Math.max(1, contestants.length - 1);
    let orbitDir = 1;
    let orbitRadius = 4.6;
    let lastCountdownShown = 4;
    let lastCanSit = false;
    let elapsedSec = 0;
    let disposed = false;

    const layoutChairsForRound = (count: number) => {
      activeChairsCount = count;
      const ringR = count === 1 ? 0 : count === 2 ? 1.85 : 2.35;
      orbitRadius = count === 1 ? 4.1 : count === 2 ? 4.55 : 4.9;
      chairs.forEach((ch, idx) => {
        if (idx < count) {
          ch.active = true;
          ch.claimedById = null;
          ch.group.visible = true;
          ch.seatMat.color.setHex(CHAIR_COLORS[idx % CHAIR_COLORS.length]);
          const ang = count === 1 ? 0 : (idx / count) * Math.PI * 2 - Math.PI / 2;
          ch.x = Math.cos(ang) * ringR;
          ch.z = Math.sin(ang) * ringR;
          ch.yaw = count === 1 ? 0 : Math.atan2(ch.x, ch.z);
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

      const alive = contestants.filter((c) => !c.eliminated);
      alive.forEach((c, i) => {
        c.seatedChairIdx = -1;
        c.targetChairIdx = -1;
        c.reactionLeft = 0;
        c.orbitAngle = (i / alive.length) * Math.PI * 2 + Math.PI / 4;
        c.x = Math.cos(c.orbitAngle) * orbitRadius;
        c.z = Math.sin(c.orbitAngle) * orbitRadius;
        c.y = 0;
        c.yaw = Math.atan2(-Math.sin(c.orbitAngle) * orbitDir, Math.cos(c.orbitAngle) * orbitDir);
      });
    };

    layoutChairsForRound(activeChairsCount);
    setRound(1);
    setChairsLeft(activeChairsCount);
    setAliveCount(contestants.length);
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
      c.y = 0.85; // seated neatly atop chair cushion
      c.yaw = ch.yaw;
      ch.seatMat.color.setHex(SEAT_CLAIMED_COLOR);
      ch.bounce = 0.35;
      spawnConfetti(ch.x, 1.8, ch.z, 10);
      if (c.isPlayer) {
        retroAudio.playSuccess(!mutedRef.current, volume);
      } else {
        retroAudio.playRobotBeep(!mutedRef.current, volume * 0.7);
      }
      return true;
    };

    const finishRound = () => {
      music.stop();
      const alive = contestants.filter((c) => !c.eliminated);
      const unseated = alive.filter((c) => c.seatedChairIdx === -1);
      // Eliminate the unseated contestant (if multiple timed out, pick furthest from chair / player last if tied)
      let victim: ContestantState | null = null;
      if (unseated.length > 0) {
        victim = unseated[0];
        if (unseated.length > 1) {
          victim = unseated[Math.floor(Math.random() * unseated.length)];
        }
      }
      if (victim) {
        victim.eliminated = true;
        victim.eliminatedRound = curRound;
        const specSlot = Math.max(0, contestants.indexOf(victim));
        victim.x = -7.8 + specSlot * 1.4;
        victim.z = -5.6;
        victim.y = 0;
        victim.yaw = 0.2;
        if (victim.isPlayer) {
          setPlayerEliminated(true);
          retroAudio.playBack(!mutedRef.current, volume);
        } else {
          retroAudio.playClick(!mutedRef.current, volume);
        }
      }

      const remaining = contestants.filter((c) => !c.eliminated);
      setAliveCount(remaining.length);

      if (remaining.length <= 1) {
        const champ = remaining[0] || contestants[0];
        curPhase = 'finished';
        setPhase('finished');
        setWinnerName(champ.name);
        const didWin = champ.isPlayer;
        setPlayerWon(didWin);
        setBannerText(didWin ? '🏆 ¡GANASTE LAS SILLAS!' : `🏆 ¡${champ.name} ganó!`);
        champ.x = 0;
        champ.z = 0;
        champ.y = 0;
        champ.yaw = 0;
        spawnConfetti(0, 3.2, 0, 52);
        if (didWin) {
          retroAudio.playSuccess(!mutedRef.current, volume);
        }
        if (!rewardClaimedRef.current) {
          rewardClaimedRef.current = true;
          onWinReward?.(didWin, didWin ? 1 : remaining.length + 1);
        }
        return;
      }

      curPhase = 'round_result';
      phaseTimer = 2.4;
      setPhase('round_result');
      setBannerText(
        victim
          ? `❌ ${victim.name} quedó fuera · ¡Quedan ${remaining.length}!`
          : `¡Quedan ${remaining.length}!`
      );
    };

    const startNextMusicRound = () => {
      const remaining = contestants.filter((c) => !c.eliminated);
      curRound++;
      const nextChairs = Math.max(1, remaining.length - 1);
      layoutChairsForRound(nextChairs);
      orbitDir = Math.random() < 0.5 ? 1 : -1;
      curPhase = 'music';
      phaseTimer = 5.2 + Math.random() * 5.8;
      setRound(curRound);
      setChairsLeft(nextChairs);
      setPhase('music');
      setBannerText(
        nextChairs === 1 ? '🎶 ¡GRAN FINAL · 1 SILLA!' : `🎶 Ronda ${curRound} · ${nextChairs} sillas`
      );
      music.start(122 + curRound * 10, volume, mutedRef.current);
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

      // Animate party lights & speakers
      if (curPhase === 'music') {
        partySpotA.position.set(Math.cos(elapsedSec * 2.4) * 6, 7, Math.sin(elapsedSec * 2.4) * 6);
        partySpotB.position.set(Math.cos(elapsedSec * 2.4 + Math.PI) * 6, 7, Math.sin(elapsedSec * 2.4 + Math.PI) * 6);
        const beat = 1 + Math.abs(Math.sin(elapsedSec * 7.8)) * 0.08;
        speakers.forEach((s) => s.scale.set(beat, beat, beat));
      } else {
        speakers.forEach((s) => s.scale.set(1, 1, 1));
      }

      // Chairs open glow & bobbing arrows during scramble
      chairs.forEach((ch) => {
        if (!ch.active) return;
        ch.bounce = Math.max(0, ch.bounce - dt * 2.4);
        ch.group.position.y = Math.sin(ch.bounce * Math.PI) * 0.25;
        const isOpen = curPhase === 'scramble' && ch.claimedById === null;
        if (isOpen) {
          const pulse = 0.55 + Math.sin(elapsedSec * 9.5) * 0.3;
          ch.ringMat.opacity = pulse;
          ch.ringMesh.scale.setScalar(0.95 + Math.sin(elapsedSec * 8) * 0.08);
          ch.arrowMat.opacity = 0.92;
          ch.arrowMesh.position.y = 3.25 + Math.sin(elapsedSec * 7.5) * 0.25;
        } else {
          ch.ringMat.opacity = 0;
          ch.arrowMat.opacity = 0;
        }
      });

      // Phase state machine
      let showSitButton = false;

      if (curPhase === 'countdown') {
        phaseTimer -= dt;
        const num = Math.max(1, Math.ceil(phaseTimer));
        if (num !== lastCountdownShown) {
          lastCountdownShown = num;
          setCountdownNum(num);
          retroAudio.playClick(!mutedRef.current, volume);
        }
        if (phaseTimer <= 0) {
          curPhase = 'music';
          phaseTimer = 5.4 + Math.random() * 5.2;
          setPhase('music');
          setBannerText(
            activeChairsCount === 1
              ? '🎶 ¡GRAN FINAL · 1 SILLA!'
              : `🎶 Ronda 1 · ${activeChairsCount} sillas`
          );
          music.start(126, volume, mutedRef.current);
        }
      } else if (curPhase === 'music') {
        phaseTimer -= dt;
        const baseOmega = (1.55 + curRound * 0.14) * orbitDir;

        contestants.forEach((c) => {
          if (c.eliminated) return;
          c.dashCooldown = Math.max(0, c.dashCooldown - dt);
          c.dashActive = Math.max(0, c.dashActive - dt);

          let omega = baseOmega;
          if (c.isPlayer) {
            if (inputRef.current.dashRequested && c.dashCooldown <= 0) {
              c.dashActive = 0.35;
              c.dashCooldown = 1.6;
              inputRef.current.dashRequested = false;
            }
            const steer = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0);
            omega += steer * 0.65;
            if (c.dashActive > 0) omega *= 1.55;
          } else {
            omega *= 0.96 + 0.08 * Math.sin(elapsedSec * 1.4 + c.orbitAngle);
          }

          c.orbitAngle += omega * dt;
          c.x = Math.cos(c.orbitAngle) * orbitRadius;
          c.z = Math.sin(c.orbitAngle) * orbitRadius;
          c.y = 0;
          const vx = -Math.sin(c.orbitAngle) * (omega >= 0 ? 1 : -1);
          const vz = Math.cos(c.orbitAngle) * (omega >= 0 ? 1 : -1);
          c.yaw = Math.atan2(vx, vz);
          c.rig.updatePhysics?.(dt, elapsedSec, Math.abs(omega) * 0.42);
        });

        inputRef.current.sitRequested = false;

        if (phaseTimer <= 0) {
          music.playMusicStopWhistle(volume, mutedRef.current);
          curPhase = 'scramble';
          phaseTimer = 7.0;
          setPhase('scramble');
          setBannerText('🪑 ¡SIÉNTATE AHORA!');
          // Give bots slightly varied reaction times so every round feels fair & thrilling
          contestants.forEach((c) => {
            if (!c.isPlayer && !c.eliminated) {
              c.reactionLeft = 0.16 + Math.random() * 0.32;
              c.targetChairIdx = -1;
            }
          });
        }
      } else if (curPhase === 'scramble') {
        phaseTimer -= dt;
        const openChairs = chairs.filter((ch) => ch.active && ch.claimedById === null);

        contestants.forEach((c) => {
          if (c.eliminated) return;
          if (c.seatedChairIdx !== -1) {
            c.rig.updatePhysics?.(dt, elapsedSec, 0);
            return;
          }

          if (c.isPlayer) {
            let ix = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0);
            let iz = (inputRef.current.down ? 1 : 0) - (inputRef.current.up ? 1 : 0);
            const mag = Math.hypot(ix, iz);
            const moveSpd = 8.4;
            if (mag > 0.01) {
              ix /= mag;
              iz /= mag;
              c.x += ix * moveSpd * dt;
              c.z += iz * moveSpd * dt;
              c.yaw = Math.atan2(ix, iz);
            }
            const distFromCenter = Math.hypot(c.x, c.z);
            if (distFromCenter > 9.4) {
              c.x = (c.x / distFromCenter) * 9.4;
              c.z = (c.z / distFromCenter) * 9.4;
            }

            // Find closest open chair
            let nearest: ChairObj | null = null;
            let bestDist = Infinity;
            openChairs.forEach((ch) => {
              const d = Math.hypot(ch.x - c.x, ch.z - c.z);
              if (d < bestDist) {
                bestDist = d;
                nearest = ch;
              }
            });

            if (nearest && bestDist <= 2.65) {
              showSitButton = true;
            }
            if (
              nearest &&
              ((inputRef.current.sitRequested && bestDist <= 2.95) || bestDist <= 1.28)
            ) {
              claimChair(c, nearest);
            }
            inputRef.current.sitRequested = false;
            c.rig.updatePhysics?.(dt, elapsedSec, mag > 0.01 ? 0.92 : 0);
          } else {
            // Smart Bot AI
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
              const spd = (5.4 + curRound * 0.35) * c.speedMul;
              if (d > 0.12) {
                c.x += (dx / d) * spd * dt;
                c.z += (dz / d) * spd * dt;
                c.yaw = Math.atan2(dx, dz);
              }
              if (d <= 0.95) {
                claimChair(c, target);
              }
              c.rig.updatePhysics?.(dt, elapsedSec, d > 0.12 ? 0.85 : 0);
            }
          }
        });

        const stillOpen = chairs.some((ch) => ch.active && ch.claimedById === null);
        if (!stillOpen || phaseTimer <= 0) {
          finishRound();
        }
      } else if (curPhase === 'round_result') {
        phaseTimer -= dt;
        contestants.forEach((c) => {
          c.rig.updatePhysics?.(dt, elapsedSec, c.eliminated ? 0 : 0.15);
        });
        if (phaseTimer <= 0) {
          startNextMusicRound();
        }
      } else if (curPhase === 'finished') {
        const champ = contestants.find((c) => !c.eliminated);
        contestants.forEach((c) => {
          if (champ && c.id === champ.id) {
            c.y = Math.abs(Math.sin(elapsedSec * 6.5)) * 0.85;
            c.yaw = Math.sin(elapsedSec * 2.2) * 0.35;
            c.rig.updatePhysics?.(dt, elapsedSec, 0.4);
          } else {
            c.rig.updatePhysics?.(dt, elapsedSec, 0);
          }
        });
        if (Math.random() < dt * 2.2) {
          spawnConfetti((Math.random() - 0.5) * 4, 4.2, (Math.random() - 0.5) * 2, 6);
        }
      }

      if (showSitButton !== lastCanSit) {
        lastCanSit = showSitButton;
        setCanSitNow(showSitButton);
      }

      // Sync 3D character root transforms
      contestants.forEach((c) => {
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

      // Gentle dynamic camera angle
      const camTargetX = curPhase === 'finished' ? Math.sin(elapsedSec * 0.65) * 5.2 : 0;
      const camTargetZ = curPhase === 'finished' ? 9.6 : isMobile ? 16.2 : 14.0;
      const camTargetY = curPhase === 'finished' ? 6.2 : isMobile ? 11.4 : 10.2;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, camTargetX, dt * 3);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, camTargetY, dt * 3);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, camTargetZ, dt * 3);
      camera.lookAt(0, 1.35, 0);

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      music.dispose();
      contestants.forEach((c) => {
        c.tag.dispose();
        c.rig.dispose();
      });
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [playerName, p1Character, botCount, volume, fpsCap, renderBackend, restartTick]);

  const setDir = (dir: 'left' | 'right' | 'up' | 'down', val: boolean) => {
    inputRef.current[dir] = val;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#2d1e4a] select-none overflow-hidden"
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
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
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
              <button
                type="button"
                onClick={() => {
                  retroAudio.playStart(sfxEnabled, volume);
                  setRestartTick((t) => t + 1);
                }}
                className="flex-1 min-h-[42px] bg-[#ffe678] hover:bg-[#ffdc4a] border-2 border-[#b86b00] font-pixel text-xs text-[#5e3a04] flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" /> Otra vez
              </button>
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

      {/* Bottom Touch & Action Controls */}
      {phase !== 'finished' && (
        <div className="mt-auto relative z-10 flex items-end justify-between p-3 sm:p-4 pointer-events-none">
          {/* Touch D-Pad */}
          <div className="grid grid-cols-3 gap-1.5 pointer-events-auto">
            <div />
            <button
              type="button"
              onPointerDown={() => setDir('up', true)}
              onPointerUp={() => setDir('up', false)}
              onPointerLeave={() => setDir('up', false)}
              onPointerCancel={() => setDir('up', false)}
              className="w-12 h-12 sm:w-11 sm:h-11 bg-white/80 active:bg-[#ffe3ee] border-2 border-[#d94884] font-pixel text-base text-[#8f2957] flex items-center justify-center shadow-[2px_2px_0_rgba(0,0,0,0.25)]"
              aria-label="Arriba"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => setDir('left', true)}
              onPointerUp={() => setDir('left', false)}
              onPointerLeave={() => setDir('left', false)}
              onPointerCancel={() => setDir('left', false)}
              className="w-12 h-12 sm:w-11 sm:h-11 bg-white/80 active:bg-[#ffe3ee] border-2 border-[#d94884] font-pixel text-base text-[#8f2957] flex items-center justify-center shadow-[2px_2px_0_rgba(0,0,0,0.25)]"
              aria-label="Izquierda"
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={() => setDir('down', true)}
              onPointerUp={() => setDir('down', false)}
              onPointerLeave={() => setDir('down', false)}
              onPointerCancel={() => setDir('down', false)}
              className="w-12 h-12 sm:w-11 sm:h-11 bg-white/80 active:bg-[#ffe3ee] border-2 border-[#d94884] font-pixel text-base text-[#8f2957] flex items-center justify-center shadow-[2px_2px_0_rgba(0,0,0,0.25)]"
              aria-label="Abajo"
            >
              ▼
            </button>
            <button
              type="button"
              onPointerDown={() => setDir('right', true)}
              onPointerUp={() => setDir('right', false)}
              onPointerLeave={() => setDir('right', false)}
              onPointerCancel={() => setDir('right', false)}
              className="w-12 h-12 sm:w-11 sm:h-11 bg-white/80 active:bg-[#ffe3ee] border-2 border-[#d94884] font-pixel text-base text-[#8f2957] flex items-center justify-center shadow-[2px_2px_0_rgba(0,0,0,0.25)]"
              aria-label="Derecha"
            >
              ▶
            </button>
          </div>

          {/* Primary Action Button */}
          <div className="flex flex-col items-end gap-1.5 pointer-events-auto">
            {phase === 'music' ? (
              <button
                type="button"
                onPointerDown={() => {
                  inputRef.current.dashRequested = true;
                }}
                className="min-h-[54px] px-4 bg-[#ffd166] active:bg-[#ffba26] border-[3px] border-[#8c5400] shadow-[3px_3px_0_rgba(0,0,0,0.3)] font-pixel text-xs text-[#4f2e00]"
              >
                ⚡ Acelerar
              </button>
            ) : (
              <button
                type="button"
                onPointerDown={() => {
                  inputRef.current.sitRequested = true;
                }}
                className={`min-h-[60px] px-5 border-[3px] shadow-[4px_4px_0_rgba(0,0,0,0.3)] font-pixel text-xs sm:text-sm ${
                  canSitNow && phase === 'scramble'
                    ? 'bg-[#16f275] border-[#055226] text-[#053618] animate-pulse'
                    : 'bg-[#ffe3ee] border-[#c84d82] text-[#8f2957]'
                }`}
              >
                🪑 ¡SENTARSE!
              </button>
            )}
            <p className="hidden sm:block px-2 py-0.5 bg-[#1b102e]/70 text-white font-body text-[10px]">
              WASD / Flechas · Espacio para sentarte
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
