import React, { useEffect, useState } from 'react';
import { Globe, Play, Plus, RefreshCw, User, Users, X } from 'lucide-react';
import {
  CharacterId,
  PERRITO_FACE_IMAGE_URL,
} from '../three/buildBlackDogModel';
import {
  GameSessionConfig,
  getApiBaseUrl,
  getDefaultWsUrl,
  MultiplayerGameId,
  MultiplayerMode,
} from '../utils/multiplayerClient';
import { retroAudio, triggerAndroidHaptic } from '../utils/retroAudio';

interface MultiplayerModalProps {
  isOpen: boolean;
  initialConfig: GameSessionConfig;
  sfxEnabled: boolean;
  hapticsEnabled: boolean;
  volume: number;
  onConfirm: (config: GameSessionConfig) => void;
  onClose: () => void;
}

interface CharacterCardProps {
  label: string;
  selected: CharacterId;
  onSelect: (id: CharacterId) => void;
  onSound: () => void;
}

const CharacterSelector: React.FC<CharacterCardProps> = ({
  label,
  selected,
  onSelect,
  onSound,
}) => (
  <div className="space-y-1.5">
    <span className="block font-pixel text-[11px] text-[#9b446e]">{label}</span>
    <div className="grid grid-cols-2 gap-2">
      {/* Option 1: Nubelle */}
      <button
        type="button"
        onClick={() => {
          onSound();
          onSelect('nubelle');
        }}
        className={`p-2 border-2 flex items-center gap-2 text-left transition-all active:scale-[0.98] ${
          selected === 'nubelle'
            ? 'bg-[#ffe4f2] border-[#d94884] shadow-[2px_2px_0_#d94884]'
            : 'bg-white border-[#e6b3ca] hover:bg-[#fff5fa]'
        }`}
      >
        <div className="w-10 h-10 shrink-0 rounded bg-gradient-to-br from-[#ffd6ea] via-[#fff2b8] to-[#b8e2ff] border-2 border-[#24192e] flex flex-col items-center justify-center">
          <div className="w-5 h-3.5 rounded-sm bg-[#fff4f8] border border-[#24192e] flex items-center justify-around px-0.5">
            <span className="w-1 h-1 rounded-full bg-[#24192e]" />
            <span className="w-1 h-1 rounded-full bg-[#24192e]" />
          </div>
          <span className="text-[9px] leading-none mt-0.5">★</span>
        </div>
        <div className="min-w-0">
          <p className="font-pixel text-xs text-[#9e3366] truncate">Nubelle</p>
          <p className="font-body text-[10px] text-[#7c5875] leading-tight">
            Clásica arcoíris
          </p>
        </div>
      </button>

      {/* Option 2: Perrito Negro Roblox */}
      <button
        type="button"
        onClick={() => {
          onSound();
          onSelect('perrito');
        }}
        className={`p-2 border-2 flex items-center gap-2 text-left transition-all active:scale-[0.98] ${
          selected === 'perrito'
            ? 'bg-[#efe8ff] border-[#1f2029] shadow-[2px_2px_0_#1f2029]'
            : 'bg-white border-[#e6b3ca] hover:bg-[#f8f5ff]'
        }`}
      >
        {/* Black Roblox-style silhouette preview with the Chihuahua photo face */}
        <div className="w-10 h-10 shrink-0 rounded bg-[#14151c] border-2 border-[#3f4456] flex flex-col items-center justify-center overflow-hidden p-0.5">
          <img
            src={PERRITO_FACE_IMAGE_URL}
            alt="Perrito Negro"
            className="w-7 h-6 object-cover object-[50%_22%] rounded-sm border border-[#4b5166]"
          />
          <div className="w-6 h-2 bg-[#0c0d12] border-t border-[#3a3e4d] mt-0.5" />
        </div>
        <div className="min-w-0">
          <p className="font-pixel text-xs text-[#1f2029] truncate">Perrito</p>
          <p className="font-body text-[10px] text-[#55576b] leading-tight">
            Roblox negro
          </p>
        </div>
      </button>
    </div>
  </div>
);

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  isOpen,
  initialConfig,
  sfxEnabled,
  hapticsEnabled,
  volume,
  onConfirm,
  onClose,
}) => {
  const [mode, setMode] = useState<MultiplayerMode>(initialConfig.mode);
  const [gameMode, setGameMode] = useState<MultiplayerGameId>(
    initialConfig.gameMode || 'free'
  );
  const [p1Name, setP1Name] = useState(initialConfig.p1Name || 'Nubelle');
  const [p1Character, setP1Character] = useState<CharacterId>(
    initialConfig.p1Character || 'nubelle'
  );
  const [p2Name, setP2Name] = useState(initialConfig.p2Name || 'Perrito');
  const [p2Character, setP2Character] = useState<CharacterId>(
    initialConfig.p2Character || 'perrito'
  );
  const [roomCode, setRoomCode] = useState(initialConfig.roomCode || 'SOL1');
  const [serverUrl, setServerUrl] = useState(
    initialConfig.serverUrl || getDefaultWsUrl()
  );
  const [localIpInput, setLocalIpInput] = useState('');
  const [showAdvancedUrl, setShowAdvancedUrl] = useState(false);
  const [activeRooms, setActiveRooms] = useState<
    Array<{ code: string; players: number }>
  >([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialConfig.mode);
    setGameMode(initialConfig.gameMode || 'free');
    setP1Name(initialConfig.p1Name || 'Nubelle');
    setP1Character(initialConfig.p1Character || 'nubelle');
    setP2Name(initialConfig.p2Name || 'Perrito');
    setP2Character(initialConfig.p2Character || 'perrito');
    setRoomCode(initialConfig.roomCode || 'SOL1');
    setServerUrl(initialConfig.serverUrl || getDefaultWsUrl());
  }, [isOpen, initialConfig]);

  const fetchRooms = async () => {
    const base = getApiBaseUrl(serverUrl);
    if (!base) return;
    setLoadingRooms(true);
    try {
      const res = await fetch(`${base}/api/rooms`);
      if (res.ok) {
        const data = (await res.json()) as {
          rooms?: Array<{ code: string; players: number }>;
        };
        setActiveRooms(Array.isArray(data.rooms) ? data.rooms : []);
      }
    } catch {
      // Ignore fetch errors when offline
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    if (isOpen && mode === 'online') {
      fetchRooms();
    }
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const tapFeedback = () => {
    retroAudio.playClick(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 12);
  };

  const launchSession = (createNewRoom = false) => {
    retroAudio.playStart(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 20);
    onConfirm({
      mode,
      gameMode: mode === 'solo' ? 'free' : gameMode,
      p1Name: p1Name.trim() || (p1Character === 'perrito' ? 'Perrito' : 'Nubelle'),
      p1Character,
      p2Name: p2Name.trim() || (p2Character === 'perrito' ? 'Perrito' : 'Nubelle'),
      p2Character,
      roomCode: roomCode.trim().toUpperCase() || 'SOL1',
      createNewRoom,
      serverUrl: serverUrl.trim() || getDefaultWsUrl(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#23142e]/65 p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Modo de Juego y Personajes"
    >
      <div className="w-full max-w-[400px] max-h-[90dvh] flex flex-col bg-[#fff7fb] border-[3px] border-[#e68cb0] shadow-[6px_6px_0_rgba(217,108,152,0.45)] overflow-hidden">
        {/* Top Rainbow Strip */}
        <div className="h-2 w-full flex shrink-0">
          <div className="flex-1 bg-[#ff7fa8]" />
          <div className="flex-1 bg-[#ffb35c]" />
          <div className="flex-1 bg-[#ffe266]" />
          <div className="flex-1 bg-[#7ee69b]" />
          <div className="flex-1 bg-[#6cc8ff]" />
          <div className="flex-1 bg-[#c599ff]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-white border-b-2 border-[#f4cde0] shrink-0">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#d94884]" />
            <h2 className="font-pixel text-sm text-[#c84d82]">
              Multijugador y Personajes
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              retroAudio.playBack(sfxEnabled, volume);
              onClose();
            }}
            aria-label="Cerrar menú multijugador"
            className="min-h-[36px] min-w-[36px] bg-[#ffe8f2] text-[#c84d82] border border-[#e68cb0] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                tapFeedback();
                setMode('solo');
              }}
              className={`min-h-[42px] px-2 border-2 font-pixel text-[11px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                mode === 'solo'
                  ? 'bg-[#ffe678] border-[#d49e1c] text-[#5e4104]'
                  : 'bg-white border-[#e6b3ca] text-[#9e4c73]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Solo 1J</span>
            </button>

            <button
              type="button"
              onClick={() => {
                tapFeedback();
                setMode('local');
              }}
              className={`min-h-[42px] px-2 border-2 font-pixel text-[11px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                mode === 'local'
                  ? 'bg-[#9bf0b8] border-[#2d9957] text-[#0e4724]'
                  : 'bg-white border-[#e6b3ca] text-[#9e4c73]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Local 2J</span>
            </button>

            <button
              type="button"
              onClick={() => {
                tapFeedback();
                setMode('online');
              }}
              className={`min-h-[42px] px-2 border-2 font-pixel text-[11px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                mode === 'online'
                  ? 'bg-[#9cd8ff] border-[#2e7ec2] text-[#0f385e]'
                  : 'bg-white border-[#e6b3ca] text-[#9e4c73]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>En Línea</span>
            </button>
          </div>

          {/* Player 1 Name & Character */}
          <div className="p-2.5 bg-white border-2 border-[#f2c4da] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="mp-p1-name"
                className="font-pixel text-[11px] text-[#9b446e] shrink-0"
              >
                {mode === 'local' ? 'Nombre J1:' : 'Tu Nombre:'}
              </label>
              <input
                id="mp-p1-name"
                type="text"
                maxLength={14}
                value={p1Name}
                onChange={(e) => setP1Name(e.target.value)}
                className="w-40 px-2 py-1 border-2 border-[#e6b3ca] bg-[#fffafd] font-body text-xs text-[#4f2f4d] focus:outline-none focus:border-[#d94884]"
              />
            </div>

            <CharacterSelector
              label={mode === 'local' ? 'Personaje Jugador 1:' : 'Elige tu Personaje:'}
              selected={p1Character}
              onSelect={setP1Character}
              onSound={tapFeedback}
            />
          </div>

          {/* Player 2 Selector (only in Local Split-Screen mode) */}
          {mode === 'local' && (
            <div className="p-2.5 bg-[#f2fff7] border-2 border-[#7ad49b] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="mp-p2-name"
                  className="font-pixel text-[11px] text-[#175e34] shrink-0"
                >
                  Nombre J2:
                </label>
                <input
                  id="mp-p2-name"
                  type="text"
                  maxLength={14}
                  value={p2Name}
                  onChange={(e) => setP2Name(e.target.value)}
                  className="w-40 px-2 py-1 border-2 border-[#7ad49b] bg-white font-body text-xs text-[#194a2d] focus:outline-none focus:border-[#2d9957]"
                />
              </div>

              <CharacterSelector
                label="Personaje Jugador 2:"
                selected={p2Character}
                onSelect={setP2Character}
                onSound={tapFeedback}
              />

              <p className="font-body text-[11px] text-[#1e6139] leading-snug">
                Pantalla dividida: J1 usa WASD + Espacio + F/E · J2 usa Flechas + Enter + K/L (o controles táctiles a cada lado).
              </p>
            </div>
          )}

          {/* Multiplayer Games List (Local 2J & Online) */}
          {mode !== 'solo' && (
            <div className="p-2.5 bg-[#fffdf2] border-2 border-[#e6c465] space-y-2">
              <span className="block font-pixel text-[11px] text-[#7a5408]">
                🎮 Lista de Juegos Multijugador:
              </span>
              <div className="space-y-1.5">
                {[
                  {
                    id: 'free' as MultiplayerGameId,
                    title: '🏫 Exploración Libre',
                    desc: 'Recorran la escuela, tomen clases y reten hablando.',
                  },
                  {
                    id: 'window_duel' as MultiplayerGameId,
                    title: '🪟 Duelo de Ventanas (45s)',
                    desc: 'Rompe más ventanas sin que te vean los Prefectos.',
                  },
                  {
                    id: 'manzanotas' as MultiplayerGameId,
                    title: '🍎 Lanzamiento de Manzanotas (10 pts)',
                    desc: 'Estela arcoíris al lanzar + Slash y Salto Lateral exclusivos. ¡Primero a 10 impactos!',
                  },
                  {
                    id: 'floor_lava' as MultiplayerGameId,
                    title: '🌋 El Piso es Lava (Cancha)',
                    desc: 'Teletransporte a la cancha de fútbol, conteo de 3, cuadros de colores y ruleta. ¡El primero quemado pierde!',
                  },
                  {
                    id: 'jump_rope' as MultiplayerGameId,
                    title: '🌲 Salta la Cuerda (Bosque Oscuro)',
                    desc: 'Cuerda atada a un árbol y perrito siniestro riéndose. Sube la velocidad cada 5s. ¡Quien la toque pierde!',
                  },
                  {
                    id: 'kart_race' as MultiplayerGameId,
                    title: '🏎️ Carrera Bocas (3 Vueltas)',
                    desc: 'Pista roja con curvas, maestros regañando niños, karts de boca con Turbo y 3 manzanas para hacer girar al rival.',
                  },
                  {
                    id: 'find_rabbit' as MultiplayerGameId,
                    title: '🐰 Encontrar el Conejo (3 pts)',
                    desc: 'Salón con sillas, libreros, pizarrones y lockers. ¡El primero en hallar 3 conejos de peluche gana!',
                  },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      tapFeedback();
                      setGameMode(g.id);
                    }}
                    className={`w-full p-2 border-2 text-left transition-all ${
                      gameMode === g.id
                        ? 'bg-[#ffe678] border-[#c48312] shadow-[2px_2px_0_#c48312]'
                        : 'bg-white border-[#ebd899] hover:bg-[#fff9db]'
                    }`}
                  >
                    <p className="font-pixel text-[11px] text-[#5e3a04]">
                      {g.title}
                    </p>
                    <p className="font-body text-[10px] text-[#755823] leading-snug mt-0.5">
                      {g.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Online Room Config */}
          {mode === 'online' && (
            <div className="p-2.5 bg-[#f2f9ff] border-2 border-[#8bc5f5] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="mp-room-code"
                  className="font-pixel text-[11px] text-[#1c5182]"
                >
                  Código de Sala:
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="mp-room-code"
                    type="text"
                    maxLength={6}
                    value={roomCode}
                    onChange={(e) =>
                      setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                    }
                    placeholder="SOL1"
                    className="w-24 px-2 py-1 border-2 border-[#8bc5f5] bg-white font-pixel text-xs text-[#164169] uppercase tracking-wider text-center focus:outline-none focus:border-[#2e7ec2]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      tapFeedback();
                      fetchRooms();
                    }}
                    title="Actualizar salas activas"
                    className="min-h-[30px] min-w-[30px] bg-white border border-[#8bc5f5] flex items-center justify-center text-[#2e7ec2]"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`}
                    />
                  </button>
                </div>
              </div>

              {activeRooms.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-body text-[11px] text-[#285a8c]">Activas:</span>
                  {activeRooms.map((r) => (
                    <button
                      key={r.code}
                      type="button"
                      onClick={() => {
                        tapFeedback();
                        setRoomCode(r.code);
                      }}
                      className="px-2 py-0.5 bg-white border border-[#6cb0e8] font-pixel text-[10px] text-[#1c5182] hover:bg-[#e3f2ff]"
                    >
                      {r.code} ({r.players})
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-1">
                <span className="block font-pixel text-[10px] text-[#1c5182]">
                  1. El Anfitrión crea la sala, el Invitado se une:
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => launchSession(true)}
                    className="min-h-[44px] px-2 bg-[#ffe678] hover:bg-[#ffdf52] border-2 border-[#d49e1c] font-pixel text-[11px] text-[#5e4104] flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform"
                  >
                    <span className="flex items-center gap-1 font-bold">
                      <Plus className="w-3 h-3" /> Crear Sala
                    </span>
                    <span className="text-[9px] text-[#7a5408]">Soy Anfitrión (Host)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => launchSession(false)}
                    className="min-h-[44px] px-2 bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-[11px] text-[#114a28] flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform"
                  >
                    <span className="flex items-center gap-1 font-bold">
                      <Play className="w-3 h-3" /> Unirse
                    </span>
                    <span className="text-[9px] text-[#114a28]">Soy Invitado ({roomCode || 'SOL1'})</span>
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    tapFeedback();
                    const code = roomCode.trim().toUpperCase() || 'SOL1';
                    const link = `${window.location.origin}${window.location.pathname}?sala=${code}`;
                    navigator.clipboard.writeText(link).catch(() => {});
                    alert(`¡Link de sala copiado!\n${link}\nCompártelo con otro jugador.`);
                  }}
                  className="w-full min-h-[36px] bg-[#e3f2ff] hover:bg-[#cce5ff] border-2 border-[#6cb0e8] font-pixel text-[11px] text-[#1c5182] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                >
                  <span>🔗 Copiar Link de Sala ({roomCode || 'SOL1'})</span>
                </button>
              </div>

              <div className="pt-2 border-t border-[#b3d9ff] space-y-1.5">
                <span className="block font-pixel text-[10px] text-[#1c5182]">
                  📶 Red Local (Misma Red Wi-Fi / IP):
                </span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Ej. 192.168.1.50"
                    value={localIpInput}
                    onChange={(e) => setLocalIpInput(e.target.value)}
                    className="flex-1 px-2 py-1 border border-[#8bc5f5] bg-white font-body text-xs text-[#164169]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      tapFeedback();
                      const ip = localIpInput.trim();
                      if (ip) {
                        const customWs = `ws://${ip}:3000/ws`;
                        setServerUrl(customWs);
                        alert(`¡IP local aplicada!\nServidor: ${customWs}`);
                      }
                    }}
                    className="px-2.5 py-1 bg-[#8ee8ad] border border-[#38a162] font-pixel text-[10px] text-[#114a28]"
                  >
                    Usar IP
                  </button>
                </div>
                <p className="font-body text-[9px] text-[#3a6c9e] leading-tight">
                  Introduce la IP local de la computadora anfitriona en tu red Wi-Fi.
                </p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowAdvancedUrl((v) => !v)}
                  className="font-body text-[10px] text-[#3a6c9e] underline"
                >
                  {showAdvancedUrl ? 'Ocultar servidor' : 'Servidor WebSocket'}
                </button>
                {showAdvancedUrl && (
                  <input
                    type="text"
                    value={serverUrl}
                    onChange={(e) => setServerUrl(e.target.value)}
                    className="mt-1 w-full px-2 py-1 border border-[#8bc5f5] bg-white font-body text-[10px] text-[#1d4269]"
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Confirm Button */}
        {mode !== 'online' && (
          <div className="p-3 bg-white border-t-2 border-[#f4cde0] shrink-0">
            <button
              type="button"
              onClick={() => launchSession(false)}
              className="w-full min-h-[44px] bg-[#f6b3ce] hover:bg-[#f29ec1] border-2 border-[#d96c98] shadow-[3px_3px_0_rgba(217,108,152,0.45)] font-pixel text-sm text-white flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>
                {mode === 'local'
                  ? '¡Iniciar Pantalla Dividida!'
                  : '¡Entrar a la Academia!'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
