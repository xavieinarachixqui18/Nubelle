import React, { useEffect, useState } from 'react';
import { Check, Globe, Play, Plus, User, Users, X } from 'lucide-react';
import {
  OpenLobbyRoom,
  subscribeMqttOpenRooms,
} from '../utils/mqttWsClient';
import {
  CharacterId,
  getCharacterDefaultName,
  PERRITO_FACE_IMAGE_URL,
} from '../three/buildBlackDogModel';
import {
  normalizeTurnoColorMode,
  TURNO_COLOR_PALETTES,
  TurnoColorModeId,
} from '../three/buildTurnoManModel';
import {
  KART_TRACK_CHOICES,
  KartTrackChoice,
} from '../three/buildKartTrack';
import {
  GameSessionConfig,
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
  onlineLobbyOnly?: boolean;
  soloCharacterOnly?: boolean;
  onGoToHomeLobby?: () => void;
  onConfirm: (config: GameSessionConfig) => void;
  onClose: () => void;
}

interface CharacterCardProps {
  label: string;
  selected: CharacterId;
  turnoColor: TurnoColorModeId;
  onSelect: (id: CharacterId) => void;
  onSelectTurnoColor: (mode: TurnoColorModeId) => void;
  onSound: () => void;
}

const CharacterSelector: React.FC<CharacterCardProps> = ({
  label,
  selected,
  turnoColor,
  onSelect,
  onSelectTurnoColor,
  onSound,
}) => (
  <div className="space-y-1.5">
    <span className="block font-pixel text-[11px] text-[#9b446e]">{label}</span>
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
      {/* Option 0: Inara (Principal 3D GLB) */}
      <button
        type="button"
        onClick={() => {
          onSound();
          onSelect('inara');
        }}
        className={`p-1.5 border-2 flex flex-col items-center gap-1 text-center transition-all active:scale-[0.98] ${
          selected === 'inara'
            ? 'bg-[#fff2e2] border-[#b0622d] shadow-[2px_2px_0_#7d3f18]'
            : 'bg-white border-[#e6b3ca] hover:bg-[#fff8ef]'
        }`}
      >
        <div className="w-9 h-9 shrink-0 rounded bg-gradient-to-br from-[#fff5f0] via-[#ffe6e6] to-[#ffd2d9] border-2 border-[#7d3f18] flex flex-col items-center justify-center relative overflow-hidden">
          <div className="w-4 h-1.5 rounded-full bg-[#e63950] border border-[#7c1927] -mb-0.5 z-10" />
          <div className="w-5 h-4 rounded-t-full bg-[#241614] flex flex-col items-center justify-end pb-0.5">
            <div className="w-3.5 h-2.5 rounded-full bg-[#e8b691] flex flex-col items-center justify-center">
              <div className="flex gap-1">
                <span className="w-0.5 h-0.5 rounded-full bg-[#1b1110]" />
                <span className="w-0.5 h-0.5 rounded-full bg-[#1b1110]" />
              </div>
              <span className="w-1.5 h-0.5 border-b border-[#6e2c26] rounded-b-full" />
            </div>
          </div>
          <div className="w-6 h-2 bg-[#9c5f2b] border-t border-[#fff8f2] rounded-t-sm" />
        </div>
        <div className="min-w-0 w-full">
          <p className="font-pixel text-[10px] text-[#7d3f18] truncate">Inara</p>
          <p className="font-body text-[9px] text-[#9e5d32] leading-tight truncate">
            Principal 3D
          </p>
        </div>
      </button>

      {/* Option 1: Nubelle */}
      <button
        type="button"
        onClick={() => {
          onSound();
          onSelect('nubelle');
        }}
        className={`p-1.5 border-2 flex flex-col items-center gap-1 text-center transition-all active:scale-[0.98] ${
          selected === 'nubelle'
            ? 'bg-[#ffe4f2] border-[#d94884] shadow-[2px_2px_0_#d94884]'
            : 'bg-white border-[#e6b3ca] hover:bg-[#fff5fa]'
        }`}
      >
        <div className="w-9 h-9 shrink-0 rounded bg-gradient-to-br from-[#ffd6ea] via-[#fff2b8] to-[#b8e2ff] border-2 border-[#24192e] flex flex-col items-center justify-center">
          <div className="w-5 h-3.5 rounded-sm bg-[#fff4f8] border border-[#24192e] flex items-center justify-around px-0.5">
            <span className="w-1 h-1 rounded-full bg-[#24192e]" />
            <span className="w-1 h-1 rounded-full bg-[#24192e]" />
          </div>
          <span className="text-[9px] leading-none mt-0.5">★</span>
        </div>
        <div className="min-w-0 w-full">
          <p className="font-pixel text-[10px] text-[#9e3366] truncate">Nubelle</p>
          <p className="font-body text-[9px] text-[#7c5875] leading-tight truncate">
            Arcoíris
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
        className={`p-1.5 border-2 flex flex-col items-center gap-1 text-center transition-all active:scale-[0.98] ${
          selected === 'perrito'
            ? 'bg-[#efe8ff] border-[#1f2029] shadow-[2px_2px_0_#1f2029]'
            : 'bg-white border-[#e6b3ca] hover:bg-[#f8f5ff]'
        }`}
      >
        <div className="w-9 h-9 shrink-0 rounded bg-[#14151c] border-2 border-[#3f4456] flex flex-col items-center justify-center overflow-hidden p-0.5">
          <img
            src={PERRITO_FACE_IMAGE_URL}
            alt="Perrito Negro"
            className="w-6 h-5 object-cover object-[50%_22%] rounded-sm border border-[#4b5166]"
          />
          <div className="w-5 h-1.5 bg-[#0c0d12] border-t border-[#3a3e4d] mt-0.5" />
        </div>
        <div className="min-w-0 w-full">
          <p className="font-pixel text-[10px] text-[#1f2029] truncate">Perrito</p>
          <p className="font-body text-[9px] text-[#55576b] leading-tight truncate">
            Roblox negro
          </p>
        </div>
      </button>

      {/* Option 3: Algodón (White Fluffy Terrier 3D with Fur Physics) */}
      <button
        type="button"
        onClick={() => {
          onSound();
          onSelect('algodon');
        }}
        className={`p-1.5 border-2 flex flex-col items-center gap-1 text-center transition-all active:scale-[0.98] ${
          selected === 'algodon'
            ? 'bg-[#fdf6ec] border-[#b08354] shadow-[2px_2px_0_#8a6238]'
            : 'bg-white border-[#e6b3ca] hover:bg-[#fffaf3]'
        }`}
      >
        <div className="w-9 h-9 shrink-0 rounded bg-[#231d1b] border-2 border-[#b08354] flex flex-col items-center justify-center relative overflow-hidden">
          <div className="flex items-end gap-1.5 -mb-0.5">
            <span className="w-1.5 h-2 rounded-t-full bg-[#e8dfd4] rotate-[-35deg] translate-y-0.5" />
            <span className="w-1.5 h-2.5 rounded-t-full bg-white border-r border-[#f2c8ce]" />
          </div>
          <div className="w-5 h-4 rounded-full bg-white border border-[#d6cdc2] flex flex-col items-center justify-center">
            <div className="flex gap-1.5">
              <span className="w-1 h-1 rounded-full bg-[#120b09]" />
              <span className="w-1 h-1 rounded-full bg-[#120b09]" />
            </div>
            <span className="w-1.5 h-1 rounded-full bg-[#09090d] mt-0.5" />
          </div>
          <div className="w-3.5 h-1.5 bg-[#dfd0bd] border-t border-[#3b2e2a] rounded-b-sm" />
        </div>
        <div className="min-w-0 w-full">
          <p className="font-pixel text-[10px] text-[#6b4826] truncate">Algodón</p>
          <p className="font-body text-[9px] text-[#8f6c47] leading-tight truncate">
            Pelo 3D
          </p>
        </div>
      </button>

      {/* Option 4: Turno Man (Black <-> Red continuous color shift) */}
      <button
        type="button"
        onClick={() => {
          onSound();
          onSelect('turnoman');
        }}
        className={`p-1.5 border-2 flex flex-col items-center gap-1 text-center transition-all active:scale-[0.98] ${
          selected === 'turnoman'
            ? 'bg-[#ffe8ec] border-[#cc1225] shadow-[2px_2px_0_#140d12]'
            : 'bg-white border-[#e6b3ca] hover:bg-[#fff2f4]'
        }`}
      >
        <div className="w-9 h-9 shrink-0 rounded border-2 animate-turno-shift flex flex-col items-center justify-center relative overflow-hidden">
          <div className="w-6 h-2 rounded-sm bg-[#ff2a3c] border border-white/60 flex items-center justify-around px-0.5">
            <span className="w-1.5 h-0.5 bg-white" />
            <span className="w-1.5 h-0.5 bg-white" />
          </div>
          <span className="font-pixel text-[8px] leading-none mt-1 text-white">V</span>
        </div>
        <div className="min-w-0 w-full">
          <p className="font-pixel text-[10px] text-[#8f0d1b] truncate">Turno Man</p>
          <p className="font-body text-[9px] text-[#5e2329] leading-tight truncate">
            Negro/Rojo
          </p>
        </div>
      </button>

      {/* Option 5: Robotina (Gold when real player!) */}
      <button
        type="button"
        onClick={() => {
          onSound();
          onSelect('robotina');
        }}
        className={`p-1.5 border-2 flex flex-col items-center gap-1 text-center transition-all active:scale-[0.98] ${
          selected === 'robotina'
            ? 'bg-[#fff3cc] border-[#c48b00] shadow-[2px_2px_0_#8a6000]'
            : 'bg-white border-[#e6b3ca] hover:bg-[#fffaf0]'
        }`}
      >
        <div className="w-9 h-9 shrink-0 rounded bg-gradient-to-b from-[#ffe47a] to-[#d49400] border-2 border-[#704900] flex flex-col items-center justify-center">
          <div className="w-5 h-3 rounded-sm bg-[#232b36] border border-[#ffdf75] flex items-center justify-around px-0.5">
            <span className="w-1 h-1 rounded-full bg-[#4bf0ff]" />
            <span className="w-1 h-1 rounded-full bg-[#4bf0ff]" />
          </div>
          <div className="w-4 h-2 rounded-t-full bg-white border-t border-[#704900] mt-0.5" />
        </div>
        <div className="min-w-0 w-full">
          <p className="font-pixel text-[10px] text-[#7a5400] truncate">Robotina</p>
          <p className="font-body text-[9px] text-[#966a00] leading-tight truncate">
            Dorada
          </p>
        </div>
      </button>

      {/* Option 6: Alfa-5 (Gold when real player!) */}
      <button
        type="button"
        onClick={() => {
          onSound();
          onSelect('alfa5');
        }}
        className={`p-1.5 border-2 flex flex-col items-center gap-1 text-center transition-all active:scale-[0.98] ${
          selected === 'alfa5'
            ? 'bg-[#fff3cc] border-[#c48b00] shadow-[2px_2px_0_#8a6000]'
            : 'bg-white border-[#e6b3ca] hover:bg-[#fffaf0]'
        }`}
      >
        <div className="w-9 h-9 shrink-0 rounded bg-gradient-to-b from-[#ffd95a] to-[#b87d00] border-2 border-[#6e4800] flex flex-col items-center justify-center">
          <div className="w-7 h-2.5 rounded-full bg-[#ffe585] border border-[#6e4800] flex items-center justify-center">
            <span className="w-4 h-1 rounded-full bg-[#38e8ff]" />
          </div>
          <span className="text-[8px] font-bold text-[#ff2b55] leading-none mt-0.5">◆</span>
        </div>
        <div className="min-w-0 w-full">
          <p className="font-pixel text-[10px] text-[#7a5400] truncate">Alfa-5</p>
          <p className="font-body text-[9px] text-[#966a00] leading-tight truncate">
            Dorado
          </p>
        </div>
      </button>
    </div>

    {selected === 'turnoman' && (
      <div className="p-1.5 bg-[#1a0d12] border-2 border-[#cc1225] space-y-1">
        <span className="block font-pixel text-[9px] text-[#ffccd3]">
          🎨 Color cambiante de Turno Man:
        </span>
        <div className="flex flex-wrap gap-1">
          {TURNO_COLOR_PALETTES.map((pal) => (
            <button
              key={pal.id}
              type="button"
              onClick={() => {
                onSound();
                onSelectTurnoColor(pal.id);
              }}
              className={`px-1.5 py-0.5 border font-pixel text-[9px] flex items-center gap-1 transition-transform active:scale-95 ${
                turnoColor === pal.id
                  ? 'bg-white text-[#1a0d12] border-white'
                  : 'bg-[#2a141c] text-[#ffe5e9] border-[#66202b] hover:border-[#ff4458]'
              }`}
            >
              <span>{pal.emoji}</span>
              <span>{pal.label.replace('Negro / ', '')}</span>
            </button>
          ))}
        </div>
      </div>
    )}
  </div>
);

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  isOpen,
  initialConfig,
  sfxEnabled,
  hapticsEnabled,
  volume,
  onlineLobbyOnly = false,
  soloCharacterOnly = false,
  onGoToHomeLobby,
  onConfirm,
  onClose,
}) => {
  const [mode, setMode] = useState<MultiplayerMode>(
    onlineLobbyOnly
      ? 'online'
      : soloCharacterOnly
        ? 'solo'
        : initialConfig.mode === 'online'
          ? 'online'
          : 'solo'
  );
  const [gameMode, setGameMode] = useState<MultiplayerGameId>(
    initialConfig.gameMode || 'free'
  );
  const [trackTheme, setTrackTheme] = useState<KartTrackChoice>(
    initialConfig.kartTrackTheme || 'volcano'
  );
  const [screamRoleChoice, setScreamRoleChoice] = useState<'choose_self' | 'choose_other' | 'roulette'>(
    initialConfig.screamRoleChoice || 'roulette'
  );
  const [p1Name, setP1Name] = useState(initialConfig.p1Name || 'Inara');
  const [p1Character, setP1Character] = useState<CharacterId>(
    initialConfig.p1Character || 'inara'
  );
  const [p1TurnoColor, setP1TurnoColor] = useState<TurnoColorModeId>(
    normalizeTurnoColorMode(initialConfig.p1TurnoColor)
  );
  const [roomCode, setRoomCode] = useState(initialConfig.roomCode || '');
  const [lobbyConnected, setLobbyConnected] = useState(false);
  const [openRooms, setOpenRooms] = useState<OpenLobbyRoom[]>([]);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setMode(
      onlineLobbyOnly
        ? 'online'
        : soloCharacterOnly
          ? 'solo'
          : initialConfig.mode === 'online'
            ? 'online'
            : 'solo'
    );
    setGameMode(initialConfig.gameMode || 'free');
    setTrackTheme(initialConfig.kartTrackTheme || 'volcano');
    setP1Name(initialConfig.p1Name || 'Inara');
    setP1Character(initialConfig.p1Character || 'inara');
    setP1TurnoColor(normalizeTurnoColorMode(initialConfig.p1TurnoColor));
    setRoomCode(
      initialConfig.roomCode && initialConfig.roomCode !== 'SOL1'
        ? initialConfig.roomCode
        : ''
    );
    setLinkCopied(false);
  }, [isOpen, initialConfig]);

  useEffect(() => {
    if (!isOpen || mode !== 'online') {
      setOpenRooms([]);
      setLobbyConnected(false);
      return;
    }
    const unsub = subscribeMqttOpenRooms(
      (rooms) => setOpenRooms(rooms),
      (connected) => setLobbyConnected(connected)
    );
    return unsub;
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const tapFeedback = () => {
    retroAudio.playClick(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 12);
  };

  const launchSession = (createNewRoom = false, overrideCode?: string) => {
    retroAudio.playStart(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 20);
    const chosenCode = (overrideCode ?? roomCode).trim().toUpperCase();
    onConfirm({
      mode,
      gameMode: mode === 'solo' ? 'free' : gameMode,
      kartTrackTheme: trackTheme,
      p1Name: p1Name.trim() || getCharacterDefaultName(p1Character),
      p1Character,
      p1TurnoColor,
      p2Name: initialConfig.p2Name || 'Perrito',
      p2Character: initialConfig.p2Character || 'perrito',
      p2TurnoColor: initialConfig.p2TurnoColor || 'red_black',
      roomCode: createNewRoom ? chosenCode : chosenCode || 'SOL1',
      createNewRoom,
      screamRoleChoice,
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#23142e]/65 p-2 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={onlineLobbyOnly ? 'Lobby Multijugador en Línea' : soloCharacterOnly ? 'Cambiar Personaje' : 'Modo de Juego y Personajes'}
    >
      <div className="w-full max-w-[420px] max-h-[90dvh] flex flex-col bg-[#fff7fb] border-[3px] border-[#e68cb0] shadow-[6px_6px_0_rgba(217,108,152,0.45)] overflow-hidden">
        {/* Top Rainbow Strip */}
        <div className="h-2 w-full flex shrink-0">
          <div className="flex-1 bg-[#ff7fa8]" />
          <div className="flex-1 bg-[#ffb35c]" />
          <div className="flex-1 bg-[#ffe266]" />
          <div className="flex-1 bg-[#7ee69b]" />
          <div className="flex-1 bg-[#6cc8ff]" />
          <div className="flex-1 bg-[#c599ff]" />
        </div>

        {/* Sticky Header (X always visible on mobile) */}
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-white border-b-2 border-[#f4cde0] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-4 h-4 text-[#d94884] shrink-0" />
            <h2 className="font-pixel text-sm text-[#c84d82] truncate">
              {onlineLobbyOnly
                ? 'Lobby Multijugador en Línea'
                : soloCharacterOnly
                  ? 'Personaje y Nombre'
                  : 'Multijugador y Personajes'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              retroAudio.playBack(sfxEnabled, volume);
              onClose();
            }}
            aria-label="Cerrar menú multijugador"
            className="min-h-[40px] min-w-[40px] bg-[#ffe8f2] text-[#c84d82] border border-[#e68cb0] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-3.5">
          {/* Mode Tabs (hidden when opened straight into unified Home Lobby or in-game Character Picker) */}
          {!onlineLobbyOnly && !soloCharacterOnly && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                tapFeedback();
                setMode('solo');
              }}
              className={`min-h-[46px] px-3 border-2 font-pixel text-xs flex items-center justify-center gap-2 transition-colors ${
                mode === 'solo'
                  ? 'bg-[#ffe678] border-[#d49e1c] text-[#5e4104] shadow-[2px_2px_0_#d49e1c]'
                  : 'bg-white border-[#e6b3ca] text-[#9e4c73]'
              }`}
            >
              <User className="w-4 h-4" />
              <span>1 Jugador</span>
            </button>

            <button
              type="button"
              onClick={() => {
                tapFeedback();
                setMode('online');
              }}
              className={`min-h-[46px] px-3 border-2 font-pixel text-xs flex items-center justify-center gap-2 transition-colors ${
                mode === 'online'
                  ? 'bg-[#9cd8ff] border-[#2e7ec2] text-[#0f385e] shadow-[2px_2px_0_#2e7ec2]'
                  : 'bg-white border-[#e6b3ca] text-[#9e4c73]'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Multijugador</span>
            </button>
          </div>
          )}

          {soloCharacterOnly && onGoToHomeLobby && (
            <button
              type="button"
              onClick={() => {
                tapFeedback();
                onClose();
                onGoToHomeLobby();
              }}
              className="w-full min-h-[44px] px-3 bg-[#e6f5ff] hover:bg-[#d2ecff] border-2 border-[#3d8fd1] font-pixel text-[11px] text-[#14446e] flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <Globe className="w-4 h-4" />
              <span>Ir al Lobby en línea (desde Home)</span>
            </button>
          )}

          {/* Player Name & Character */}
          <div className="p-2.5 bg-white border-2 border-[#f2c4da] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="mp-p1-name"
                className="font-pixel text-[11px] text-[#9b446e] shrink-0"
              >
                Tu Nombre:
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
              label="Elige tu Personaje (Robots dorados = jugador real):"
              selected={p1Character}
              turnoColor={p1TurnoColor}
              onSelect={setP1Character}
              onSelectTurnoColor={setP1TurnoColor}
              onSound={tapFeedback}
            />
          </div>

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
                    desc: 'Tablero blanco, ruleta gira y elige un color, los cuadros se rellenan y el resto se hace lava que quema 🤕.',
                  },
                  {
                    id: 'jump_rope' as MultiplayerGameId,
                    title: '🌲 Salta la Cuerda (Bosque Oscuro)',
                    desc: 'Cuerda atada a un árbol y perrito siniestro riéndose. Sube la velocidad cada 5s. ¡Quien la toque pierde!',
                  },
                  {
                    id: 'kart_race' as MultiplayerGameId,
                    title: '🏆 Carrera Bocas · Copa Corazón Arcoíris (3 Pistas)',
                    desc: '3 pistas seguidas por copa. Gana quien más pistas gane para recibir la Copa Corazón Arcoíris. Con escudos 2s y tomate morado gigante.',
                  },
                  {
                    id: 'find_rabbit' as MultiplayerGameId,
                    title: '🐰 Encontrar el Conejo (3 pts)',
                    desc: 'Salón con sillas, libreros, pizarrones y lockers. ¡El primero en hallar 3 conejos de peluche gana!',
                  },
                  {
                    id: 'mini_scream' as MultiplayerGameId,
                    title: '👻 El Scream (Cementerio 2x + Salud y Ruleta)',
                    desc: 'Escenario gigante de cementerio/set de cine. Elige quién es Scream o gira la ruleta. ¡Con barra de vida, pisotón enfurecido y máscara de lava!',
                  },
                  {
                    id: 'tag' as MultiplayerGameId,
                    title: '🌈 Las Traes (60s)',
                    desc: 'Estira la mano para tocar al rival y volverlo arcoíris. El perseguido acelera 2s y quien las trae lanza una manota que da un jaloncito y frena 1s.',
                  },
                  {
                    id: 'parkour' as MultiplayerGameId,
                    title: '☁️ Parkour Arcoíris 50 (Figuras y Giros)',
                    desc: '50 plataformas con formas geométricas, plataformas giratorias, físicas de salto exactas, checkpoints y nube voladora por 1 min 30 s al final. ¡Hasta 4 jugadores!',
                  },
                  {
                    id: 'equilibrion' as MultiplayerGameId,
                    title: '🌋⛓️ Equilibrion (Volcán y Cadena)',
                    desc: 'Escenario optimizado de volcán con rocas saltarinas, burbujas, humo y lagartos. ¡Cruza la cadena temblorosa evitando las calaveras!',
                  },
                  {
                    id: 'tomato_soccer' as MultiplayerGameId,
                    title: '🍅 Fútbol Tomate 2v2 (Cancha 2x)',
                    desc: 'Cancha el doble de grande al atardecer con balón de tomate y bots porteros. ¡Todos los jugadores conducen el balón y a los 6 goles activan Ultimate!',
                  },
                  {
                    id: 'street_fight' as MultiplayerGameId,
                    title: '🥊 Lucha 32-Bit (Estilo Street Fighter)',
                    desc: 'Combate 2D en escenarios de carreras con combos x3, agarre anime, energía esférica única (tomate, perrito, Zordon, platillo volador) y poder Ultra.',
                  },
                ].map((g) => (
                  <div key={g.id} className="space-y-1.5">
                    <button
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
                    {g.id === 'kart_race' && gameMode === 'kart_race' && (
                      <div className="p-2 bg-[#fff6db] border-2 border-[#e0a82e] space-y-1.5">
                        <span className="block font-pixel text-[10px] text-[#704603]">
                          🗺️ Elige la Pista de Carrera:
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {KART_TRACK_CHOICES.map((tr) => (
                            <button
                              key={tr.id}
                              type="button"
                              onClick={() => {
                                tapFeedback();
                                setTrackTheme(tr.id);
                              }}
                              className={`px-2 py-1.5 border-2 text-left transition-colors ${
                                trackTheme === tr.id
                                  ? 'bg-[#ffd859] border-[#a86900] text-[#452800]'
                                  : 'bg-white border-[#ebd396] text-[#664b1e] hover:bg-[#fffbef]'
                              }`}
                            >
                              <p className="font-pixel text-[10px] truncate">
                                {tr.emoji} {tr.label}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {g.id === 'mini_scream' && gameMode === 'mini_scream' && (
                      <div className="p-2 bg-[#1c101f] border-2 border-[#e0243c] space-y-1.5">
                        <span className="block font-pixel text-[10px] text-[#ffe5ec]">
                          🎭 ¿Quién será El Scream?
                        </span>
                        <div className="grid grid-cols-3 gap-1">
                          {[
                            { id: 'choose_self' as const, label: '👻 Yo soy Scream' },
                            { id: 'choose_other' as const, label: '🏃 Rival es Scream' },
                            { id: 'roulette' as const, label: '🎰 Ruleta' },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                tapFeedback();
                                setScreamRoleChoice(opt.id);
                              }}
                              className={`px-1.5 py-1.5 border-2 font-pixel text-[9px] text-center transition-colors ${
                                screamRoleChoice === opt.id
                                  ? 'bg-[#e0243c] border-[#ffe866] text-white'
                                  : 'bg-[#2a152e] border-[#66263d] text-[#ffd6e0] hover:bg-[#3d1c42]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Online Room Config (1-Click Cloud + WebRTC P2P, Zero Login) */}
          {mode === 'online' && (
            <div className="p-2.5 bg-[#f2f9ff] border-2 border-[#8bc5f5] space-y-2.5">
              {/* Live Cloud Status Bar */}
              <div className="flex items-center justify-between gap-2 px-2 py-1 bg-white border border-[#b3d9ff]">
                <span
                  className={`font-body text-[11px] truncate ${
                    lobbyConnected ? 'text-[#166638]' : 'text-[#8a5d10]'
                  }`}
                >
                  {lobbyConnected
                    ? '✓ Nube + P2P lista (sin cuenta)'
                    : '⏳ Conectando con la nube...'}
                </span>
                <span className="shrink-0 font-pixel text-[9px] text-[#2e7ec2]">
                  Wi-Fi / 4G
                </span>
              </div>

              {/* Step 1: 1-Click Host Create */}
              <button
                type="button"
                onClick={() => launchSession(true)}
                className="w-full min-h-[46px] px-3 bg-[#ffe678] hover:bg-[#ffdf52] border-2 border-[#d49e1c] shadow-[2px_2px_0_#d49e1c] font-pixel text-xs text-[#5e4104] flex items-center justify-center gap-2 active:scale-95 transition-transform"
              >
                <Plus className="w-4 h-4" />
                <span>👑 Crear Sala (1 Clic - Anfitrión)</span>
              </button>

              {/* Step 2: Live Active Rooms (1-Click Guest Join) */}
              <div className="space-y-1.5 pt-1 border-t border-[#c4e2fc]">
                <span className="block font-pixel text-[10px] text-[#1c5182]">
                  ⚡ Salas Abiertas en Tiempo Real (1 Clic para Unirse):
                </span>
                {openRooms.length === 0 ? (
                  <p className="p-2 bg-white border border-dashed border-[#9ccbf5] font-body text-[11px] text-[#4c7aa8] text-center">
                    Esperando sala... Si eres invitado, aquí aparecerá al instante cuando el Anfitrión cree la sala.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {openRooms.map((r) => (
                      <button
                        key={r.code}
                        type="button"
                        onClick={() => launchSession(false, r.code)}
                        className="w-full p-2 bg-[#e8fff0] hover:bg-[#d2fadd] border-2 border-[#38a162] flex items-center justify-between gap-2 text-left active:scale-[0.98] transition-transform"
                      >
                        <div className="min-w-0">
                          <p className="font-pixel text-[11px] text-[#114a28] truncate">
                            🎮 Sala de {r.hostName} ({r.code})
                          </p>
                          <p className="font-body text-[10px] text-[#286e43]">
                            {r.playerCount}/4 jugadores · Clic para entrar directo
                          </p>
                        </div>
                        <span className="shrink-0 px-2 py-1 bg-[#38a162] text-white font-pixel text-[10px]">
                          ¡Unirse!
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Optional Manual Code & Share Link */}
              <div className="pt-1.5 border-t border-[#c4e2fc] space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <input
                    id="mp-room-code"
                    type="text"
                    maxLength={8}
                    value={roomCode}
                    onChange={(e) =>
                      setRoomCode(
                        e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
                      )
                    }
                    placeholder="CÓDIGO (opcional)"
                    className="flex-1 px-2 py-1.5 border-2 border-[#8bc5f5] bg-white font-pixel text-[11px] text-[#164169] uppercase tracking-wider text-center focus:outline-none focus:border-[#2e7ec2]"
                  />
                  <button
                    type="button"
                    onClick={() => launchSession(false)}
                    className="min-h-[34px] px-3 bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#38a162] font-pixel text-[11px] text-[#114a28] flex items-center gap-1 active:scale-95 transition-transform"
                  >
                    <Play className="w-3 h-3" />
                    <span>Unirse</span>
                  </button>
                </div>

                {roomCode.trim().length >= 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      tapFeedback();
                      const code = roomCode.trim().toUpperCase();
                      const link = `${window.location.origin}${window.location.pathname}?sala=${code}`;
                      navigator.clipboard.writeText(link).catch(() => {});
                      setLinkCopied(true);
                      window.setTimeout(() => setLinkCopied(false), 2200);
                    }}
                    className="w-full min-h-[32px] bg-[#e3f2ff] hover:bg-[#cce5ff] border border-[#6cb0e8] font-pixel text-[10px] text-[#1c5182] flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                  >
                    {linkCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#2d9957]" />
                        <span>¡Link de sala {roomCode} copiado!</span>
                      </>
                    ) : (
                      <span>🔗 Copiar Link Directo ({roomCode})</span>
                    )}
                  </button>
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
              <span>{soloCharacterOnly ? 'Guardar Personaje' : '¡Entrar a la Academia!'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
