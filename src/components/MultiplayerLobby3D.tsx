import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Check,
  Copy,
  Mic,
  MicOff,
  PhoneOff,
  Play,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CharacterId, createCharacterRig } from '../three/buildBlackDogModel';
import { NubelleAccessoryId, NubelleRig } from '../three/buildNubelleModel';
import {
  GameSessionConfig,
  getDefaultWsUrl,
  OnlineRoomClient,
  OnlineStatus,
  RemotePlayerState,
  VoiceChatState,
} from '../utils/multiplayerClient';
import { retroAudio, triggerAndroidHaptic } from '../utils/retroAudio';
import type { ResolutionTarget } from './RetroModals';

interface MultiplayerLobby3DProps {
  sessionConfig: GameSessionConfig;
  onLaunchWorld: (onlineClient: OnlineRoomClient | null) => void;
  onCancel: () => void;
  sfxEnabled: boolean;
  hapticsEnabled: boolean;
  volume: number;
  resolution?: ResolutionTarget;
}

interface LobbyParticipant {
  id: string;
  name: string;
  character: CharacterId;
  turnoColor?: string;
  equipped: Record<string, boolean>;
  isLocal: boolean;
  ready: boolean;
}

interface LobbyRigEntry {
  participant: LobbyParticipant;
  rig: NubelleRig;
  shadowMesh: THREE.Mesh;
  labelSprite: THREE.Sprite;
  labelCanvas: HTMLCanvasElement;
  labelTexture: THREE.CanvasTexture;
  lastLabelKey: string;
  targetX: number;
  currentX: number;
}

const ECONOMY_STORAGE_KEY = 'pixel-heart-economy-v1';

function loadLocalEquippedAccessories(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ECONOMY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { equipped?: Record<string, boolean> };
    return parsed?.equipped && typeof parsed.equipped === 'object'
      ? parsed.equipped
      : {};
  } catch {
    return {};
  }
}

function createSoftContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(130, 115, 145, 0.24)');
  grad.addColorStop(0.55, 'rgba(150, 138, 165, 0.11)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawLobbyNameplate(
  canvas: HTMLCanvasElement,
  name: string,
  ready: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Clean card background with subtle border
  ctx.fillStyle = ready ? '#ecfdf3' : '#fff5fa';
  ctx.strokeStyle = ready ? '#22c55e' : '#e68cb0';
  ctx.lineWidth = 6;
  const r = 22;
  ctx.beginPath();
  ctx.moveTo(r + 4, 4);
  ctx.lineTo(w - r - 4, 4);
  ctx.quadraticCurveTo(w - 4, 4, w - 4, r + 4);
  ctx.lineTo(w - 4, h - r - 4);
  ctx.quadraticCurveTo(w - 4, h - 4, w - r - 4, h - 4);
  ctx.lineTo(r + 4, h - 4);
  ctx.quadraticCurveTo(4, h - 4, 4, h - r - 4);
  ctx.lineTo(4, r + 4);
  ctx.quadraticCurveTo(4, 4, r + 4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#332236';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(name.slice(0, 16), w / 2, h * 0.36);

  ctx.fillStyle = ready ? '#15803d' : '#b84479';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(ready ? '✓ ¡LISTO!' : 'Esperando...', w / 2, h * 0.71);
}

const GAME_MODE_LABELS: Record<string, string> = {
  free: 'Explorar Libre',
  window_duel: 'Duelo de Ventanas',
  manzanotas: 'Manzanotas',
  floor_lava: 'Piso es Lava',
  jump_rope: 'Salta la Cuerda',
  kart_race: 'Carrera de Bocas',
  find_rabbit: 'Encuentra al Conejo',
  mini_scream: 'Míniminijuego',
  tag: 'Las Traes',
  parkour: 'Parkour Arcoíris',
  tomato_soccer: 'Fútbol Tomate 2v2',
  street_fight: 'Lucha 32-Bit',
};

export const MultiplayerLobby3D: React.FC<MultiplayerLobby3DProps> = ({
  sessionConfig,
  onLaunchWorld,
  onCancel,
  sfxEnabled,
  hapticsEnabled,
  volume,
  resolution = 720,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const clientRef = useRef<OnlineRoomClient | null>(null);
  const launchedRef = useRef(false);
  const resolutionRef = useRef<ResolutionTarget>(resolution);
  const applyResolutionRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    resolutionRef.current = resolution;
    applyResolutionRef.current?.();
  }, [resolution]);

  const [selfId, setSelfId] = useState<string>('local-p1');
  const [roomCode, setRoomCode] = useState<string>(
    sessionConfig.createNewRoom && !sessionConfig.roomCode
      ? '...'
      : (sessionConfig.roomCode || 'SOL1').toUpperCase()
  );
  const [onlineStatus, setOnlineStatus] = useState<OnlineStatus>(
    sessionConfig.mode === 'online' ? 'connecting' : 'connected'
  );
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerState[]>([]);
  const [readyMap, setReadyMap] = useState<Record<string, boolean>>({});
  const [myReady, setMyReady] = useState(false);
  const [soloBypassCountdown, setSoloBypassCountdown] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [voiceState, setVoiceState] = useState<VoiceChatState>({
    enabled: false,
    connecting: false,
    muted: false,
    deafened: false,
    connectedPeers: 0,
    speakingPeers: [],
    error: null,
  });

  const callbacksRef = useRef({
    onLaunchWorld,
    onCancel,
    sfxEnabled,
    hapticsEnabled,
    volume,
  });
  callbacksRef.current = {
    onLaunchWorld,
    onCancel,
    sfxEnabled,
    hapticsEnabled,
    volume,
  };

  const localEquipped = useMemo(() => loadLocalEquippedAccessories(), []);

  // Build ordered list of participants shown in the pure-white 3D lobby
  const participants: LobbyParticipant[] = useMemo(() => {
    if (sessionConfig.mode === 'local') {
      return [
        {
          id: 'local-p1',
          name: sessionConfig.p1Name || 'Nubelle',
          character: sessionConfig.p1Character,
          turnoColor: sessionConfig.p1TurnoColor,
          equipped: localEquipped,
          isLocal: true,
          ready: myReady,
        },
        {
          id: 'local-p2',
          name: sessionConfig.p2Name || 'Perrito',
          character: sessionConfig.p2Character,
          turnoColor: sessionConfig.p2TurnoColor,
          equipped: {},
          isLocal: true,
          ready: myReady,
        },
      ];
    }

    const list: LobbyParticipant[] = [
      {
        id: selfId,
        name: sessionConfig.p1Name || 'Nubelle',
        character: sessionConfig.p1Character,
        turnoColor: sessionConfig.p1TurnoColor,
        equipped: localEquipped,
        isLocal: true,
        ready: myReady,
      },
    ];
    const sortedRemotes = [...remotePlayers].sort((a, b) =>
      a.id.localeCompare(b.id)
    );
    for (const rp of sortedRemotes) {
      list.push({
        id: rp.id,
        name: rp.name || 'Jugador',
        character: rp.character || 'nubelle',
        turnoColor: rp.turnoColor,
        equipped: rp.equipped || {},
        isLocal: false,
        ready: Boolean(readyMap[rp.id]),
      });
    }
    return list;
  }, [
    sessionConfig.mode,
    sessionConfig.p1Name,
    sessionConfig.p1Character,
    sessionConfig.p1TurnoColor,
    sessionConfig.p2Name,
    sessionConfig.p2Character,
    sessionConfig.p2TurnoColor,
    localEquipped,
    selfId,
    remotePlayers,
    readyMap,
    myReady,
  ]);

  const participantsRef = useRef<LobbyParticipant[]>(participants);
  participantsRef.current = participants;

  // Online client lifecycle
  useEffect(() => {
    if (sessionConfig.mode !== 'online') {
      setOnlineStatus('connected');
      return;
    }

    launchedRef.current = false;
    setErrorMsg(null);
    setRemotePlayers([]);
    setReadyMap({});
    setMyReady(false);
    setCountdown(null);
    setSoloBypassCountdown(false);

    const client = new OnlineRoomClient(
      sessionConfig.serverUrl || getDefaultWsUrl(),
      {
        createNewRoom: sessionConfig.createNewRoom,
        code: sessionConfig.roomCode,
        gameMode: sessionConfig.gameMode,
        name: sessionConfig.p1Name,
        character: sessionConfig.p1Character,
        turnoColor: sessionConfig.p1TurnoColor,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        equipped: localEquipped,
      },
      {
        onStatusChange: (status) => {
          setOnlineStatus(status);
        },
        onRoomError: (msg) => {
          setErrorMsg(msg);
        },
        onVoiceState: (vs) => {
          setVoiceState(vs);
        },
        onInit: (payload) => {
          setSelfId(payload.selfId);
          setRoomCode(payload.code);
          setRemotePlayers(payload.players);
          setReadyMap(client.getReadyMap());
        },
        onPlayerJoined: (rp) => {
          setRemotePlayers((prev) => {
            const exists = prev.some((p) => p.id === rp.id);
            return exists
              ? prev.map((p) => (p.id === rp.id ? rp : p))
              : [...prev, rp];
          });
          setReadyMap(client.getReadyMap());
        },
        onPlayerState: (rp) => {
          setRemotePlayers((prev) =>
            prev.map((p) => (p.id === rp.id ? rp : p))
          );
        },
        onPlayerLeft: (id) => {
          setRemotePlayers((prev) => prev.filter((p) => p.id !== id));
          setReadyMap((prev) => {
            const next = { ...prev };
            delete next[id];
            return next;
          });
        },
        onLobbyReady: ({ playerId, ready }) => {
          setReadyMap((prev) => ({ ...prev, [playerId]: ready }));
          if (playerId === client.selfId) {
            setMyReady(ready);
          }
        },
        onLobbyCountdown: ({ seconds }) => {
          if (seconds < 0) {
            setCountdown(null);
            return;
          }
          setCountdown((prev) => {
            if (prev !== seconds) {
              retroAudio.playCountdownBeep(
                seconds === 0,
                callbacksRef.current.sfxEnabled,
                callbacksRef.current.volume
              );
              triggerAndroidHaptic(callbacksRef.current.hapticsEnabled, 18);
            }
            return seconds;
          });
          if (seconds === 0 && !launchedRef.current) {
            launchedRef.current = true;
            window.setTimeout(() => {
              callbacksRef.current.onLaunchWorld(client);
            }, 180);
          }
        },
      }
    );

    clientRef.current = client;
    setSelfId(client.selfId);
    setRoomCode(client.roomCode);

    return () => {
      if (!launchedRef.current) {
        client.close();
      }
      if (clientRef.current === client) {
        clientRef.current = null;
      }
    };
  }, [
    sessionConfig.mode,
    sessionConfig.serverUrl,
    sessionConfig.createNewRoom,
    sessionConfig.roomCode,
    sessionConfig.gameMode,
    sessionConfig.p1Name,
    sessionConfig.p1Character,
    sessionConfig.p1TurnoColor,
    localEquipped,
  ]);

  // All participants ready check (online requires >= 1 remote peer; local requires myReady)
  const allOnlineReady =
    sessionConfig.mode === 'online' &&
    myReady &&
    remotePlayers.length >= 1 &&
    remotePlayers.every((p) => Boolean(readyMap[p.id]));

  // Coordinator drives 5-second countdown in Online mode when all players are ready
  const lastCoordinatorTickRef = useRef<number | null>(null);
  useEffect(() => {
    if (sessionConfig.mode !== 'online') return;
    const client = clientRef.current;
    if (!client) return;

    const sortedIds = [selfId, ...remotePlayers.map((p) => p.id)].sort();
    const isCoordinator = sortedIds[0] === selfId;

    if (!allOnlineReady) {
      if (isCoordinator && lastCoordinatorTickRef.current !== null) {
        lastCoordinatorTickRef.current = null;
        client.sendLobbyCountdown(-1);
        setCountdown(null);
      }
      return;
    }

    if (!isCoordinator) return;

    let sec = 5;
    lastCoordinatorTickRef.current = sec;
    setCountdown(sec);
    retroAudio.playCountdownBeep(false, sfxEnabled, volume);
    client.sendLobbyCountdown(sec);

    const timer = window.setInterval(() => {
      sec -= 1;
      lastCoordinatorTickRef.current = sec;
      setCountdown(sec);
      retroAudio.playCountdownBeep(sec === 0, sfxEnabled, volume);
      client.sendLobbyCountdown(sec);
      if (sec <= 0) {
        window.clearInterval(timer);
        if (!launchedRef.current) {
          launchedRef.current = true;
          window.setTimeout(() => {
            callbacksRef.current.onLaunchWorld(client);
          }, 180);
        }
      }
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [allOnlineReady, sessionConfig.mode, selfId, remotePlayers, sfxEnabled, volume]);

  // Local 2J countdown OR Online "Entrar solo ahora" 5s countdown
  useEffect(() => {
    const activeLocalCountdown =
      (sessionConfig.mode === 'local' && myReady) ||
      (sessionConfig.mode === 'online' && soloBypassCountdown);

    if (!activeLocalCountdown) {
      if (sessionConfig.mode === 'local' || soloBypassCountdown) {
        setCountdown(null);
      }
      return;
    }

    let sec = 5;
    setCountdown(sec);
    retroAudio.playCountdownBeep(false, sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 18);

    const timer = window.setInterval(() => {
      sec -= 1;
      setCountdown(sec);
      retroAudio.playCountdownBeep(sec === 0, sfxEnabled, volume);
      triggerAndroidHaptic(hapticsEnabled, sec === 0 ? 32 : 16);
      if (sec <= 0) {
        window.clearInterval(timer);
        if (!launchedRef.current) {
          launchedRef.current = true;
          window.setTimeout(() => {
            callbacksRef.current.onLaunchWorld(
              sessionConfig.mode === 'online' ? clientRef.current : null
            );
          }, 180);
        }
      }
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [
    sessionConfig.mode,
    myReady,
    soloBypassCountdown,
    sfxEnabled,
    hapticsEnabled,
    volume,
  ]);

  // Pure-white 3D Three.js character stage
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const isMobile =
      typeof navigator !== 'undefined' &&
      (navigator.maxTouchPoints > 0 || window.innerWidth <= 900);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && !isMobile,
      powerPreference: isMobile ? 'default' : 'high-performance',
    });
    const width = container.clientWidth || 360;
    const height = container.clientHeight || 480;
    const calcPixelRatioTarget = (vw: number, vh: number) => {
      const shortSide = Math.max(1, Math.min(vw, vh));
      const targetScale = Math.min(720, Math.max(480, resolutionRef.current)) / shortSide;
      return isSoftwareGl
        ? Math.min(1, targetScale)
        : Math.min(window.devicePixelRatio || 1, targetScale);
    };

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(calcPixelRatioTarget(width, height));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 40);
    camera.position.set(0, 1.85, 7.2);
    camera.lookAt(0, 1.48, 0);

    // Warm key + cool/bright studio fill
    const hemi = new THREE.HemisphereLight(0xffffff, 0xf2ecf6, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffaf3, 1.15);
    keyLight.position.set(3.5, 6.5, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.camera.left = -5;
      keyLight.shadow.camera.right = 5;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xeef5ff, 0.55);
    rimLight.position.set(-4, 3.2, -3.5);
    scene.add(rimLight);

    // Invisible shadow-catcher plane keeps the background seamlessly pure white
    const shadowCatcherGeo = new THREE.PlaneGeometry(18, 12);
    const shadowCatcherMat = new THREE.ShadowMaterial({ opacity: 0.1 });
    const shadowCatcher = new THREE.Mesh(shadowCatcherGeo, shadowCatcherMat);
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.receiveShadow = !isSoftwareGl;
    scene.add(shadowCatcher);

    // Shared soft radial contact shadow disc for every character
    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const contactTex = createSoftContactShadowTexture();
    contactTex.anisotropy = Math.max(1, maxAniso);
    const contactGeo = new THREE.CircleGeometry(0.68, 28);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
    });

    const entries = new Map<string, LobbyRigEntry>();

    const syncParticipants = () => {
      const activeList = participantsRef.current;
      const activeIds = new Set(activeList.map((p) => p.id));

      // Remove departed participants
      Array.from(entries.entries()).forEach(([id, entry]) => {
        if (!activeIds.has(id)) {
          scene.remove(entry.rig.root);
          scene.remove(entry.shadowMesh);
          scene.remove(entry.labelSprite);
          entry.rig.dispose();
          entry.labelTexture.dispose();
          (entry.labelSprite.material as THREE.SpriteMaterial).dispose();
          entries.delete(id);
        }
      });

      const count = activeList.length;
      const spacing = count <= 2 ? 2.15 : count === 3 ? 1.85 : 1.55;

      activeList.forEach((p, idx) => {
        const targetX = (idx - (count - 1) / 2) * spacing;
        const existing = entries.get(p.id);
        if (
          existing &&
          existing.participant.character !== p.character
        ) {
          scene.remove(existing.rig.root);
          scene.remove(existing.shadowMesh);
          scene.remove(existing.labelSprite);
          existing.rig.dispose();
          existing.labelTexture.dispose();
          (existing.labelSprite.material as THREE.SpriteMaterial).dispose();
          entries.delete(p.id);
        }

        let entry = entries.get(p.id);
        if (!entry) {
          const rig = createCharacterRig(p.character, maxAniso);
          rig.root.position.set(targetX, 0, 0);
          rig.root.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              obj.castShadow = !isSoftwareGl;
            }
          });
          scene.add(rig.root);

          const shadowMesh = new THREE.Mesh(contactGeo, contactMat);
          shadowMesh.position.set(targetX, 0.004, 0);
          scene.add(shadowMesh);

          const labelCanvas = document.createElement('canvas');
          labelCanvas.width = 512;
          labelCanvas.height = 176;
          drawLobbyNameplate(labelCanvas, p.name, p.ready);
          const labelTexture = new THREE.CanvasTexture(labelCanvas);
          labelTexture.colorSpace = THREE.SRGBColorSpace;
          labelTexture.anisotropy = Math.max(1, maxAniso);
          const labelMat = new THREE.SpriteMaterial({
            map: labelTexture,
            transparent: true,
            depthTest: true,
          });
          const labelSprite = new THREE.Sprite(labelMat);
          labelSprite.scale.set(1.62, 0.56, 1);
          labelSprite.position.set(targetX, 3.42, 0);
          scene.add(labelSprite);

          entry = {
            participant: p,
            rig,
            shadowMesh,
            labelSprite,
            labelCanvas,
            labelTexture,
            lastLabelKey: `${p.name}|${p.ready}`,
            targetX,
            currentX: targetX,
          };
          entries.set(p.id, entry);
        }

        entry.participant = p;
        entry.targetX = targetX;
        entry.rig.setColorMode?.(p.turnoColor || 'red_black');
        entry.rig.setAccessories(
          p.equipped as Partial<Record<NubelleAccessoryId, boolean>>
        );
        const labelKey = `${p.name}|${p.ready}`;
        if (entry.lastLabelKey !== labelKey) {
          entry.lastLabelKey = labelKey;
          drawLobbyNameplate(entry.labelCanvas, p.name, p.ready);
          entry.labelTexture.needsUpdate = true;
        }
      });

      // Adjust camera slightly wider if 3-4 players join or on narrow portrait screens
      const aspect = Math.max(
        0.48,
        (container.clientWidth || 360) / (container.clientHeight || 480)
      );
      const portraitBoost = aspect < 1 ? (1 - aspect) * 3.0 : 0;
      const desiredZ =
        (count >= 3 ? 8.2 + (count - 2) * 0.85 : 7.0) + portraitBoost;
      camera.userData.desiredZ = desiredZ;
    };

    syncParticipants();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth || 360;
      const h = container.clientHeight || window.innerHeight || 480;
      if (w < 16 || h < 16) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(calcPixelRatioTarget(w, h));
      renderer.setSize(w, h);
    };
    applyResolutionRef.current = handleResize;
    let orientationTimerId = 0;
    const onOrientationResize = () => {
      handleResize();
      window.clearTimeout(orientationTimerId);
      orientationTimerId = window.setTimeout(handleResize, 140);
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            handleResize();
          })
        : null;
    if (resizeObserver && container) {
      resizeObserver.observe(container);
    }
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', onOrientationResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let mobileSkip = false;
    let isPageHidden =
      typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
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
      if (disposed || isPageHidden) return;
      if (isMobile && !isSoftwareGl) {
        mobileSkip = !mobileSkip;
        if (mobileSkip) {
          frameId = window.requestAnimationFrame(tick);
          return;
        }
      }
      const dt = Math.min(clock.getDelta(), 0.068);
      const elapsed = clock.elapsedTime;

      syncParticipants();

      const desiredZ =
        typeof camera.userData.desiredZ === 'number'
          ? camera.userData.desiredZ
          : 7.2;
      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        desiredZ,
        5,
        dt
      );
      camera.lookAt(0, 1.48, 0);

      let idx = 0;
      entries.forEach((entry) => {
        entry.currentX = THREE.MathUtils.damp(
          entry.currentX,
          entry.targetX,
          8,
          dt
        );
        const phase = idx * 1.35;
        const readyBoost = entry.participant.ready
          ? Math.abs(Math.sin(elapsed * 5.2 + phase)) * 0.14
          : Math.sin(elapsed * 2.2 + phase) * 0.025;

        entry.rig.root.position.set(entry.currentX, readyBoost, 0);
        entry.rig.root.rotation.y = THREE.MathUtils.damp(
          entry.rig.root.rotation.y,
          entry.currentX < -0.1 ? 0.14 : entry.currentX > 0.1 ? -0.14 : 0,
          6,
          dt
        );
        entry.shadowMesh.position.set(entry.currentX, 0.004, 0);
        const shadowScale = 1 - readyBoost * 0.85;
        entry.shadowMesh.scale.set(shadowScale, 1, shadowScale);

        entry.labelSprite.position.set(
          entry.currentX,
          3.42 + readyBoost * 0.85,
          0
        );

        // Happy wave when ready, gentle idle otherwise
        if (entry.participant.ready) {
          entry.rig.rightArmGroup.rotation.x = THREE.MathUtils.damp(
            entry.rig.rightArmGroup.rotation.x,
            -2.45 + Math.sin(elapsed * 8 + phase) * 0.28,
            10,
            dt
          );
          entry.rig.leftArmGroup.rotation.x = THREE.MathUtils.damp(
            entry.rig.leftArmGroup.rotation.x,
            -0.25 + Math.cos(elapsed * 4 + phase) * 0.1,
            10,
            dt
          );
          entry.rig.headGroup.rotation.z =
            Math.sin(elapsed * 4 + phase) * 0.08;
        } else {
          entry.rig.rightArmGroup.rotation.x = THREE.MathUtils.damp(
            entry.rig.rightArmGroup.rotation.x,
            Math.sin(elapsed * 2 + phase) * 0.08,
            8,
            dt
          );
          entry.rig.leftArmGroup.rotation.x = THREE.MathUtils.damp(
            entry.rig.leftArmGroup.rotation.x,
            -Math.sin(elapsed * 2 + phase) * 0.08,
            8,
            dt
          );
          entry.rig.headGroup.rotation.z =
            Math.sin(elapsed * 1.4 + phase) * 0.03;
        }
        entry.rig.updateColorShift?.(elapsed + idx * 0.4);
        entry.rig.updatePhysics?.(dt, elapsed + idx * 0.4, entry.participant.ready ? 0.55 : 0.12);

        idx += 1;
      });

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      if (disposed) return;
      isPageHidden = document.visibilityState === 'hidden';
      if (isPageHidden) {
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
      } else {
        clock.getDelta();
        tick();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (!isPageHidden) {
      tick();
    }

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', onOrientationResize);
      window.clearTimeout(orientationTimerId);
      resizeObserver?.disconnect();

      entries.forEach((entry) => {
        entry.rig.dispose();
        entry.labelTexture.dispose();
        (entry.labelSprite.material as THREE.SpriteMaterial).dispose();
      });
      entries.clear();

      shadowCatcherGeo.dispose();
      shadowCatcherMat.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      contactTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleToggleReady = () => {
    retroAudio.playClick(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 16);
    const nextReady = !myReady;
    setMyReady(nextReady);
    if (sessionConfig.mode === 'online') {
      clientRef.current?.sendLobbyReady(nextReady);
    }
  };

  const handleCancelLobby = () => {
    retroAudio.playBack(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 14);
    launchedRef.current = false;
    clientRef.current?.close();
    clientRef.current = null;
    onCancel();
  };

  const handleCopyInviteLink = () => {
    retroAudio.playClick(sfxEnabled, volume);
    const url = `${window.location.origin}${window.location.pathname}?sala=${roomCode}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const modeLabel =
    GAME_MODE_LABELS[sessionConfig.gameMode || 'free'] || 'Explorar Libre';
  const readyCount = participants.filter((p) => p.ready).length;

  return (
    <div className="relative w-full h-full bg-white overflow-hidden select-none">
      {/* Isolated Pure-White 3D Canvas */}
      <div
        ref={mountRef}
        className="w-full h-full bg-white"
        aria-label="Lobby blanco 3D de personajes"
      />

      {/* Top Compact Lobby Header */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleCancelLobby}
          className="pointer-events-auto min-h-[44px] px-3.5 bg-white border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(217,108,152,0.3)] font-pixel text-xs text-[#b84479] flex items-center gap-1.5 active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Salir</span>
        </button>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="min-h-[44px] px-3 bg-[#fff7fb] border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(217,108,152,0.25)] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#c84d82]" />
            <span className="font-pixel text-[11px] text-[#4c2850]">
              {sessionConfig.mode === 'online'
                ? `Sala ${roomCode} · ${participants.length}J`
                : 'Local 2J'}
            </span>
            <span className="font-body text-[11px] text-[#8a587e] hidden sm:inline">
              · {modeLabel}
            </span>
          </div>

          {sessionConfig.mode === 'online' && (
            <>
              {!voiceState.enabled ? (
                <button
                  type="button"
                  disabled={voiceState.connecting}
                  onClick={() => {
                    retroAudio.playClick(sfxEnabled, volume);
                    triggerAndroidHaptic(hapticsEnabled, 14);
                    void clientRef.current?.enableVoiceChat();
                  }}
                  aria-label="Activar chat de voz"
                  title="Activar chat de voz"
                  className="min-h-[44px] px-3 bg-[#fff7fb] hover:bg-[#ffeaf4] border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(217,108,152,0.28)] font-pixel text-[11px] text-[#b84479] flex items-center gap-1.5 active:scale-95 transition-transform disabled:opacity-60"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>{voiceState.connecting ? 'Abriendo...' : 'Voz'}</span>
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.playClick(sfxEnabled, volume);
                      triggerAndroidHaptic(hapticsEnabled, 12);
                      clientRef.current?.setVoiceMuted(!voiceState.muted);
                    }}
                    aria-label={voiceState.muted ? 'Activar micrófono' : 'Silenciar micrófono'}
                    title={voiceState.muted ? 'Activar micrófono' : 'Silenciar micrófono'}
                    className={`min-h-[44px] px-2.5 border-2 shadow-[3px_3px_0_rgba(217,108,152,0.28)] font-pixel text-[11px] flex items-center gap-1.5 active:scale-95 transition-transform ${
                      voiceState.muted
                        ? 'bg-[#ffe8ee] border-[#e05270] text-[#a3223e]'
                        : voiceState.speakingPeers.includes(selfId)
                          ? 'bg-[#dcfce7] border-[#16a34a] text-[#15803d]'
                          : 'bg-[#ecfdf5] border-[#22c55e] text-[#15803d]'
                    }`}
                  >
                    {voiceState.muted ? (
                      <MicOff className="w-3.5 h-3.5" />
                    ) : (
                      <Mic className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {voiceState.muted
                        ? 'Mute'
                        : voiceState.connectedPeers > 0
                          ? `Voz (${voiceState.connectedPeers})`
                          : 'Voz'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.playClick(sfxEnabled, volume);
                      clientRef.current?.setVoiceDeafened(!voiceState.deafened);
                    }}
                    aria-label={voiceState.deafened ? 'Escuchar amigos' : 'Silenciar amigos'}
                    title={voiceState.deafened ? 'Escuchar amigos' : 'Silenciar amigos'}
                    className={`min-h-[44px] px-2 border-2 shadow-[3px_3px_0_rgba(217,108,152,0.25)] flex items-center justify-center active:scale-95 transition-transform ${
                      voiceState.deafened
                        ? 'bg-[#fff4e6] border-[#e59838] text-[#8a4d09]'
                        : 'bg-white border-[#6cb0e8] text-[#1c5182]'
                    }`}
                  >
                    {voiceState.deafened ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      retroAudio.playBack(sfxEnabled, volume);
                      clientRef.current?.disableVoiceChat();
                    }}
                    aria-label="Salir del chat de voz"
                    title="Apagar chat de voz"
                    className="min-h-[44px] px-2 bg-[#ffe8ee] hover:bg-[#ffd5df] border-2 border-[#e05270] shadow-[3px_3px_0_rgba(224,82,112,0.25)] text-[#a3223e] flex items-center justify-center active:scale-95 transition-transform"
                  >
                    <PhoneOff className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="min-h-[44px] px-3 bg-[#eef8ff] hover:bg-[#dff1ff] border-2 border-[#6cb0e8] shadow-[3px_3px_0_rgba(108,176,232,0.28)] font-pixel text-[11px] text-[#1c5182] flex items-center gap-1.5 active:scale-95 transition-transform"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedLink ? '¡Copiado!' : 'Copiar Link'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Room Status / Error Banner (static, no pulsing dots) */}
      {(errorMsg ||
        voiceState.error ||
        (sessionConfig.mode === 'online' && onlineStatus !== 'connected')) && (
        <div className="pointer-events-auto absolute top-16 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 bg-[#fff5fa] border-2 border-[#e68cb0] shadow-sm flex items-center gap-2">
          <p className="font-body text-xs text-[#b84479] text-center whitespace-nowrap">
            {errorMsg
              ? errorMsg
              : voiceState.error
                ? voiceState.error
                : onlineStatus === 'connecting'
                  ? `Conectando a la sala ${roomCode}...`
                  : 'Reconectando a la sala...'}
          </p>
          {voiceState.error && !errorMsg && (
            <button
              type="button"
              onClick={() => clientRef.current?.clearVoiceError()}
              className="font-pixel text-[10px] text-[#b84479] px-1 border border-[#e68cb0]"
            >
              OK
            </button>
          )}
        </div>
      )}

      {/* 5-Second Countdown Center Overlay */}
      {countdown !== null && (
        <div className="pointer-events-none absolute inset-x-0 top-20 z-30 flex flex-col items-center justify-center">
          <div className="px-7 py-4 bg-white border-[3px] border-[#22c55e] shadow-[6px_6px_0_rgba(34,197,94,0.25)] text-center">
            <p className="font-pixel text-xs text-[#15803d] tracking-wider mb-1">
              ¡Entrando al mundo en!
            </p>
            <div className="font-pixel text-5xl leading-none text-[#16a34a]">
              {Math.max(1, countdown)}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Ready Dock */}
      <div className="pointer-events-none absolute bottom-4 left-3 right-3 z-20 flex flex-col items-center gap-2">
        <div className="pointer-events-auto w-full max-w-[460px] bg-white border-[2.5px] border-[#e68cb0] shadow-[5px_5px_0_rgba(217,108,152,0.28)] p-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 text-xs font-body text-[#5e385c]">
            <span>
              {sessionConfig.mode === 'local'
                ? 'Presiona Listo para iniciar el conteo de 5 segundos.'
                : remotePlayers.length === 0
                  ? `Comparte el código ${roomCode} o espera a otro jugador.`
                  : `Listos: ${readyCount}/${participants.length} jugadores`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleReady}
              disabled={soloBypassCountdown}
              className={`flex-1 min-h-[48px] px-4 border-2 font-pixel text-sm tracking-wide flex items-center justify-center gap-2 active:scale-[0.98] transition-all ${
                myReady
                  ? 'bg-[#dcfce7] hover:bg-[#bbf7d0] border-[#22c55e] text-[#15803d]'
                  : 'bg-[#f6b4ce] hover:bg-[#f19ec0] border-[#d96c98] text-white'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>
                {myReady
                  ? sessionConfig.mode === 'local'
                    ? 'Cancelar Inicio'
                    : '¡Estoy Listo! (Cancelar)'
                  : '¡Estoy Listo!'}
              </span>
            </button>

            {sessionConfig.mode === 'online' && remotePlayers.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  retroAudio.playStart(sfxEnabled, volume);
                  setSoloBypassCountdown((prev) => {
                    const next = !prev;
                    if (next) {
                      setMyReady(true);
                      clientRef.current?.sendLobbyReady(true);
                    } else {
                      setCountdown(null);
                    }
                    return next;
                  });
                }}
                className="min-h-[48px] px-3.5 bg-[#eef8ff] hover:bg-[#dff1ff] border-2 border-[#6cb0e8] font-pixel text-[11px] text-[#1c5182] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
              >
                <Play className="w-3.5 h-3.5" />
                <span>
                  {soloBypassCountdown ? 'Cancelar 5s' : 'Entrar solo (5s)'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
