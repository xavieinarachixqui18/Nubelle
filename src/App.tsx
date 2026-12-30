import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MiniPixelHeart,
  PastelGameBackdrop,
  PixelHandCursor,
  RainbowAppearingStars,
  RainbowPixelHeart,
  RainbowPixelStar,
} from './components/PixelArtwork';
import {
  ExitConfirmModal,
  GameSettings,
  SettingsModal,
  UpdateAvailableModal,
} from './components/RetroModals';
import { Nubelle3DViewer } from './components/Nubelle3DViewer';
import { AcademyGame3D } from './components/AcademyGame3D';
import { MultiplayerModal } from './components/MultiplayerModal';
import { MultiplayerLobby3D } from './components/MultiplayerLobby3D';
import { checkForAppUpdate, UpdateCheckResult } from './config/appVersion';
import {
  DEFAULT_GAME_SESSION,
  GameSessionConfig,
  OnlineRoomClient,
} from './utils/multiplayerClient';
import { retroAudio, triggerAndroidHaptic } from './utils/retroAudio';
import {
  DesiredOrientation,
  syncScreenOrientation,
} from './utils/screenOrientation';
import { isLikelyMobileDevice } from './three/createAdaptiveRenderer';

type ScreenPhase = 'HOME' | 'MOSAIC_TRANSITION' | 'MP_LOBBY' | 'ACADEMY_3D' | 'NUBELLE_3D' | 'SLEEP';

const SETTINGS_STORAGE_KEY = 'pixel_heart_apk_settings_v1';

const DEFAULT_SETTINGS: GameSettings = {
  music: true,
  sfx: true,
  haptics: true,
  volume: 0.7,
  language: 'video',
  resolution: isLikelyMobileDevice() ? 540 : 720,
  fpsCap: isLikelyMobileDevice() ? 30 : 60,
  renderBackend: 'auto',
};

const RAINBOW_ARCH_HEARTS = [
  { color: '#ff2f55', offsetY: 16, rotate: -18 },
  { color: '#ff8a1f', offsetY: 7, rotate: -11 },
  { color: '#ffe033', offsetY: 2, rotate: -5 },
  { color: '#78e03d', offsetY: 0, rotate: 0 },
  { color: '#2ac7e8', offsetY: 2, rotate: 5 },
  { color: '#2b7fff', offsetY: 7, rotate: 11 },
  { color: '#a255ff', offsetY: 16, rotate: 18 },
];

const MOSAIC_PALETTE = [
  '#f7b7d7',
  '#f499c6',
  '#fbd3e7',
  '#ee80b7',
  '#ffe5f3',
  '#e89ac2',
  '#f9c4de',
  '#e37bb1',
];

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<GameSettings>;
        const validRes =
          parsed.resolution === 480 ||
          parsed.resolution === 540 ||
          parsed.resolution === 600 ||
          parsed.resolution === 720
            ? parsed.resolution
            : DEFAULT_SETTINGS.resolution;
        const validFps =
          parsed.fpsCap === 30 || parsed.fpsCap === 45 || parsed.fpsCap === 60
            ? parsed.fpsCap
            : DEFAULT_SETTINGS.fpsCap;
        const validBackend =
          parsed.renderBackend === 'auto' ||
          parsed.renderBackend === 'webgpu' ||
          parsed.renderBackend === 'webgl'
            ? parsed.renderBackend
            : DEFAULT_SETTINGS.renderBackend;
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          resolution: validRes,
          fpsCap: validFps,
          renderBackend: validBackend,
        };
      }
    } catch {
      // Ignore storage failures
    }
    return DEFAULT_SETTINGS;
  });

  const [phase, setPhase] = useState<ScreenPhase>('HOME');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [showDialog, setShowDialog] = useState(true);
  const [showMysterySticker, setShowMysterySticker] = useState(false);
  const [showHeartSparks, setShowHeartSparks] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [mpOpen, setMpOpen] = useState(false);
  const [activeMpClient, setActiveMpClient] = useState<OnlineRoomClient | null>(null);
  const [sessionConfig, setSessionConfig] = useState<GameSessionConfig>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const sala = params.get('sala') || params.get('room');
      if (sala) {
        return {
          ...DEFAULT_GAME_SESSION,
          mode: 'online',
          roomCode: sala.toUpperCase(),
        };
      }
    } catch {}
    return DEFAULT_GAME_SESSION;
  });

  // Silently check GitHub Releases for a newer APK version on launch
  useEffect(() => {
    let active = true;
    checkForAppUpdate().then((res) => {
      if (active && res?.hasUpdate) {
        setUpdateInfo(res);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Track viewport geometry + touch capability for responsive orientation guard
  const [vpSize, setVpSize] = useState<{ w: number; h: number; isTouch: boolean }>(() => {
    if (typeof window === 'undefined') {
      return { w: 390, h: 844, isTouch: false };
    }
    const isTouch =
      (navigator.maxTouchPoints ?? 0) > 0 ||
      Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    return {
      w: window.innerWidth || 390,
      h: window.innerHeight || 844,
      isTouch,
    };
  });

  useEffect(() => {
    const updateViewport = () => {
      const isTouch =
        (navigator.maxTouchPoints ?? 0) > 0 ||
        Boolean(window.matchMedia?.('(pointer: coarse)').matches);
      setVpSize({
        w: window.innerWidth || 390,
        h: window.innerHeight || 844,
        isTouch,
      });
    };
    let orientTimer = 0;
    const onOrientationChange = () => {
      updateViewport();
      window.clearTimeout(orientTimer);
      orientTimer = window.setTimeout(updateViewport, 150);
    };
    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', onOrientationChange);
    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', onOrientationChange);
      window.clearTimeout(orientTimer);
    };
  }, []);

  const desiredOrientation: DesiredOrientation =
    phase === 'ACADEMY_3D' || phase === 'MP_LOBBY' || phase === 'MOSAIC_TRANSITION'
      ? 'landscape'
      : 'portrait';

  useEffect(() => {
    void syncScreenOrientation(desiredOrientation);
  }, [desiredOrientation]);

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  // Manage Christmas BGM playback after first user gesture (Home & 3D Academy)
  useEffect(() => {
    if (!hasInteracted) return;
    if (settings.music && (phase === 'HOME' || phase === 'ACADEMY_3D')) {
      retroAudio.startBgm(settings.volume);
    } else {
      retroAudio.stopBgm();
    }
    return () => {
      retroAudio.stopBgm();
    };
  }, [hasInteracted, settings.music, settings.volume, phase]);

  const registerGesture = () => {
    if (!hasInteracted) {
      setHasInteracted(true);
    }
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    registerGesture();
    retroAudio.playClick(settings.sfx, settings.volume);
    triggerAndroidHaptic(settings.haptics, 12);
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleStartGame = () => {
    registerGesture();
    retroAudio.playStart(settings.sfx, settings.volume);
    triggerAndroidHaptic(settings.haptics, 24);
    void syncScreenOrientation('landscape');
    if (sessionConfig.mode === 'online' || sessionConfig.mode === 'local') {
      if (activeMpClient) {
        activeMpClient.close();
        setActiveMpClient(null);
      }
      setPhase('MP_LOBBY');
    } else {
      setPhase('MOSAIC_TRANSITION');
    }
  };

  useEffect(() => {
    if (phase !== 'MOSAIC_TRANSITION') return;
    const timer = window.setTimeout(() => {
      setPhase('ACADEMY_3D');
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const handleOpenSettings = () => {
    registerGesture();
    retroAudio.playClick(settings.sfx, settings.volume);
    triggerAndroidHaptic(settings.haptics, 14);
    setSettingsOpen(true);
  };

  const handleOpenExit = () => {
    registerGesture();
    retroAudio.playClick(settings.sfx, settings.volume);
    triggerAndroidHaptic(settings.haptics, 14);
    setExitOpen(true);
  };

  const handleHeartTap = () => {
    registerGesture();
    retroAudio.playHeart(settings.sfx, settings.volume);
    triggerAndroidHaptic(settings.haptics, 18);
    setShowMysterySticker(true);
    setShowHeartSparks(true);
    window.setTimeout(() => setShowMysterySticker(false), 950);
    window.setTimeout(() => setShowHeartSparks(false), 1200);
  };

  const handleReturnHome = () => {
    registerGesture();
    retroAudio.playBack(settings.sfx, settings.volume);
    triggerAndroidHaptic(settings.haptics, 14);
    if (activeMpClient) {
      activeMpClient.close();
      setActiveMpClient(null);
    }
    void syncScreenOrientation('portrait');
    setShowDialog(true);
    setPhase('HOME');
  };

  const handleForceOrientationSync = async () => {
    registerGesture();
    retroAudio.playClick(settings.sfx, settings.volume);
    triggerAndroidHaptic(settings.haptics, 14);
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // Ignore fullscreen denial on unsupported browsers
    }
    await syncScreenOrientation(desiredOrientation);
  };

  const orientationMismatch =
    vpSize.isTouch &&
    phase !== 'MOSAIC_TRANSITION' &&
    ((desiredOrientation === 'landscape' && vpSize.h > vpSize.w + 40) ||
      (desiredOrientation === 'portrait' && vpSize.w > vpSize.h + 40));

  const isEs = settings.language === 'es';
  const playLabel = isEs ? 'INICIO' : 'PLAY';
  const settingsLabel = isEs ? 'AJUSTES' : 'SETTINGS';
  const exitLabel = isEs ? 'SALIR' : 'EXIT';
  const startPrompt = isEs ? '¿iniciar juego?' : 'start game?';
  const okLabel = 'ok';

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden flex items-center justify-center bg-[#ffd4ea]">
      {/* Ambient full-viewport backdrop on desktop so there is no dead void */}
      <div className="hidden sm:block absolute inset-0 opacity-75 blur-[1px] pointer-events-none">
        <PastelGameBackdrop />
      </div>

      {/* Android Game Viewport (portrait in menus, landscape horizontal in-game) */}
      <section
        aria-label="Pantalla principal del juego"
        className={`relative w-full h-full ${
          phase === 'ACADEMY_3D' || phase === 'MP_LOBBY'
            ? 'sm:w-[min(96vw,1080px)] sm:h-[min(94dvh,680px)]'
            : 'sm:w-[min(92vw,420px)] sm:h-[min(94dvh,800px)]'
        } sm:rounded-[34px] sm:border-[6px] sm:border-white/85 sm:shadow-[0_24px_65px_rgba(222,110,162,0.34)] overflow-hidden flex flex-col transition-all duration-300`}
      >
        {/* HOME SCREEN */}
        {phase === 'HOME' && (
          <div className="relative w-full h-full flex flex-col">
            <PastelGameBackdrop />
            <RainbowAppearingStars />

            {/* Top-Left White Menu Box (matching the exact 00:00–00:11 layout) */}
            <nav
              aria-label="Menú principal"
              className="relative z-20 mt-[11%] w-[45%] min-w-[164px] max-w-[200px] bg-white px-3.5 py-6 shadow-[0_6px_22px_rgba(240,148,191,0.22)] flex flex-col gap-2.5"
            >
              {/* PLAY / INICIO button */}
              <button
                type="button"
                onClick={handleStartGame}
                className="group min-h-[44px] w-full px-3.5 bg-[#f7bfd3] hover:bg-[#f4adc7] active:scale-[0.97] transition-all flex items-center justify-between rounded-[4px] shadow-[0_2px_0_#e69ab6] focus-visible:outline-2 focus-visible:outline-[#d96c98]"
              >
                <span className="font-pixel font-bold text-white text-[15px] tracking-wider whitespace-nowrap">
                  {playLabel}
                </span>
                {/* Pixel play triangle icon */}
                <svg
                  width="12"
                  height="14"
                  viewBox="0 0 6 7"
                  shapeRendering="crispEdges"
                  className="shrink-0 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                >
                  <path
                    fill="#ffffff"
                    d="M0 0h1v7H0V0zm1 1h1v5H1V1zm1 1h1v3H2V2zm1 1h1v1H3V3z"
                  />
                </svg>
              </button>

              {/* SETTINGS / AJUSTES button */}
              <button
                type="button"
                onClick={handleOpenSettings}
                className="group min-h-[44px] w-full px-3.5 bg-[#f7bfd3] hover:bg-[#f4adc7] active:scale-[0.97] transition-all flex items-center justify-between rounded-[4px] shadow-[0_2px_0_#e69ab6] focus-visible:outline-2 focus-visible:outline-[#d96c98]"
              >
                <span className="font-pixel font-bold text-white text-[15px] tracking-wider whitespace-nowrap">
                  {settingsLabel}
                </span>
                {/* Pixel gear icon */}
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 9 9"
                  shapeRendering="crispEdges"
                  className="shrink-0 transition-transform group-hover:rotate-45"
                  aria-hidden="true"
                >
                  <path
                    fill="#ffffff"
                    d="M4 0h1v2H4V0zM4 7h1v2H4V7zM0 4h2v1H0V4zm7 0h2v1H7V4zM1 1h2v2H1V1zm5 0h2v2H6V1zM1 6h2v2H1V6zm5 0h2v2H6V6zM3 2h3v1H3V2zm0 4h3v1H3V6zM2 3h1v3H2V3zm4 0h1v3H6V3z"
                  />
                </svg>
              </button>

              {/* EXIT / SALIR button */}
              <button
                type="button"
                onClick={handleOpenExit}
                className="group min-h-[44px] w-full px-3.5 bg-[#f7bfd3] hover:bg-[#f4adc7] active:scale-[0.97] transition-all flex items-center justify-between rounded-[4px] shadow-[0_2px_0_#e69ab6] focus-visible:outline-2 focus-visible:outline-[#d96c98]"
              >
                <span className="font-pixel font-bold text-white text-[15px] tracking-wider whitespace-nowrap">
                  {exitLabel}
                </span>
                {/* Pixel close X icon */}
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 7 7"
                  shapeRendering="crispEdges"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <path
                    fill="#ffffff"
                    d="M0 0h2v1H0V0zm5 0h2v1H5V0zM1 1h2v1H1V1zm3 0h2v1H4V1zM2 2h3v3H2V2zM1 5h2v1H1V5zm3 0h2v1H4V5zM0 6h2v1H0V6zm5 0h2v1H5V6z"
                  />
                </svg>
              </button>
            </nav>

            {/* Center Stage: Rainbow Heart Arch + "start game?" Window + Rainbow Pixel Heart */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-start pt-5 px-4">
              {/* 7 Rainbow Pixel Hearts Arch */}
              <div
                className="flex items-end justify-center gap-2.5 mb-2"
                aria-hidden="true"
              >
                {RAINBOW_ARCH_HEARTS.map((heart, idx) => (
                  <div
                    key={heart.color}
                    style={{
                      transform: `translateY(${heart.offsetY}px) rotate(${heart.rotate}deg)`,
                      animationDelay: `${idx * 120}ms`,
                    }}
                    className="animate-heart-bob"
                  >
                    <MiniPixelHeart color={heart.color} size={22} />
                  </div>
                ))}
              </div>

              {/* Center Retro Pixel Dialog: "start game?" */}
              {showDialog ? (
                <motion.div
                  initial={{ scale: 0.94, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.22 }}
                  className="relative w-full max-w-[238px] bg-[#fff9fb] border-[2.5px] border-[#e694b5] shadow-[0_6px_18px_rgba(232,140,180,0.22)]"
                >
                  {/* Window Title Bar */}
                  <div className="flex items-center justify-between bg-[#f6b4ce] px-2 py-1 border-b-2 border-[#e694b5]">
                    <div className="flex items-center gap-1" aria-hidden="true">
                      <MiniPixelHeart color="#78c6ff" size={12} />
                      <MiniPixelHeart color="#d7b6ff" size={12} />
                      <MiniPixelHeart color="#fff5b8" size={12} />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        registerGesture();
                        retroAudio.playBack(settings.sfx, settings.volume);
                        triggerAndroidHaptic(settings.haptics, 12);
                        setShowDialog(false);
                      }}
                      aria-label="Minimizar ventana de inicio"
                      className="min-w-[24px] min-h-[24px] flex items-center justify-center text-[#fff9fb] hover:text-[#b44c77] font-pixel text-base leading-none focus-visible:outline-2 focus-visible:outline-white"
                    >
                      ×
                    </button>
                  </div>

                  {/* Window Content */}
                  <div className="px-4 pt-4 pb-5 flex flex-col items-center">
                    <h1 className="font-pixel text-[24px] leading-tight text-[#e37fa6] tracking-wide mb-3.5 text-center">
                      {startPrompt}
                    </h1>

                    {/* OK Button + Animated Pixel Hand Cursor */}
                    <div className="relative inline-flex items-center justify-center">
                      <button
                        type="button"
                        onClick={handleStartGame}
                        className="min-w-[104px] min-h-[44px] px-6 bg-[#f7d8e5] hover:bg-[#f5c4d8] active:scale-95 border-2 border-[#e997b8] shadow-[inset_0_2px_0_#fff5f9,0_2px_0_#e58cae] font-pixel text-[#d96c98] text-lg tracking-wider transition-all focus-visible:outline-2 focus-visible:outline-[#d96c98]"
                      >
                        {okLabel}
                      </button>

                      {/* Pixel Hand Cursor pointing right onto the OK button */}
                      <div className="pointer-events-none absolute -bottom-8 -right-6 animate-cursor-click drop-shadow-[1px_2px_0_rgba(0,0,0,0.18)]">
                        <PixelHandCursor />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    registerGesture();
                    retroAudio.playClick(settings.sfx, settings.volume);
                    setShowDialog(true);
                  }}
                  className="min-h-[44px] px-4 py-2 bg-[#fff9fb]/90 border-2 border-[#e694b5] font-pixel text-sm text-[#e37fa6] shadow-sm hover:bg-white transition-colors"
                >
                  {startPrompt}
                </button>
              )}

              {/* Bottom Rainbow Pixel Heart */}
              <div className="relative mt-9 flex flex-col items-center">
                {/* 4 tiny pixel alert/sparkle dots from video 00:10 */}
                <AnimatePresence>
                  {showHeartSparks && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.8 }}
                      animate={{ opacity: 1, y: -4, scale: 1 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute -top-5 flex items-center gap-2 pointer-events-none"
                      aria-hidden="true"
                    >
                      <span className="w-2.5 h-3.5 bg-[#ff477e] border border-[#1b141a] inline-block rotate-[-18deg]" />
                      <span className="w-2.5 h-3.5 bg-[#ff477e] border border-[#1b141a] inline-block -translate-y-1 rotate-[-6deg]" />
                      <span className="w-2.5 h-3.5 bg-[#ff477e] border border-[#1b141a] inline-block -translate-y-1 rotate-[6deg]" />
                      <span className="w-2.5 h-3.5 bg-[#ff477e] border border-[#1b141a] inline-block rotate-[18deg]" />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Rainbow pixel star burst around center heart on tap */}
                <AnimatePresence>
                  {showHeartSparks && (
                    <div
                      className="pointer-events-none absolute inset-0 flex items-center justify-center"
                      aria-hidden="true"
                    >
                      {[
                        { x: -64, y: -28, offset: 0, size: 22 },
                        { x: 64, y: -26, offset: 1, size: 22 },
                        { x: -72, y: 20, offset: 2, size: 18 },
                        { x: 72, y: 22, offset: 3, size: 18 },
                        { x: -38, y: 54, offset: 4, size: 20 },
                        { x: 40, y: 52, offset: 5, size: 20 },
                      ].map((burst, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, scale: 0.2, x: 0, y: 0 }}
                          animate={{
                            opacity: [0, 1, 0],
                            scale: [0.3, 1.15, 0.4],
                            x: burst.x,
                            y: burst.y,
                          }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.9, ease: 'easeOut' }}
                          className="absolute"
                        >
                          <RainbowPixelStar size={burst.size} colorOffset={burst.offset} />
                        </motion.div>
                      ))}
                    </div>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={handleHeartTap}
                  aria-label="Corazón arcoíris"
                  className="relative p-2 cursor-pointer active:scale-90 transition-transform animate-heart-bob focus-visible:outline-2 focus-visible:outline-[#d96c98] rounded-xl"
                >
                  <RainbowPixelHeart size={108} boosted={showHeartSparks} />
                </button>

                {/* Playful "???" comic sticker from video 00:05 */}
                <AnimatePresence>
                  {showMysterySticker && (
                    <motion.div
                      initial={{ scale: 0.4, opacity: 0, rotate: -18 }}
                      animate={{ scale: 1, opacity: 1, rotate: -12 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="pointer-events-none absolute -top-2 -right-8 font-pixel font-bold text-3xl text-[#1b141a] bg-white px-2.5 py-0.5 border-[3px] border-[#1b141a] shadow-[3px_3px_0_#ff7db8]"
                    >
                      ???
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Quick access buttons for Multiplayer/Character Picker & 3D Nubelle model */}
            <div className="relative z-20 pb-4 px-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  registerGesture();
                  retroAudio.playClick(settings.sfx, settings.volume);
                  triggerAndroidHaptic(settings.haptics, 14);
                  setMpOpen(true);
                }}
                className="min-h-[44px] px-3.5 bg-[#e6f5ff]/95 hover:bg-white border-2 border-[#6cb0e8] shadow-[3px_3px_0_rgba(108,176,232,0.45)] font-pixel text-xs text-[#1c5182] tracking-wide active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#2e7ec2]"
              >
                Multijugador en línea
              </button>

              <button
                type="button"
                onClick={() => {
                  registerGesture();
                  retroAudio.playClick(settings.sfx, settings.volume);
                  triggerAndroidHaptic(settings.haptics, 14);
                  setPhase('NUBELLE_3D');
                }}
                className="min-h-[44px] px-4 bg-[#fff9fb]/95 hover:bg-white border-2 border-[#e694b5] shadow-[3px_3px_0_rgba(227,131,173,0.45)] font-pixel text-xs text-[#d96c98] tracking-wide active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#d96c98]"
              >
                Nubelle 3D ★
              </button>
            </div>

            {/* Settings, Update & Exit Modals */}
            <SettingsModal
              isOpen={settingsOpen}
              settings={settings}
              onUpdate={handleUpdateSettings}
              onCheckUpdate={checkForAppUpdate}
              onOpenUpdateModal={(info) => setUpdateInfo(info)}
              onClose={() => {
                retroAudio.playClick(settings.sfx, settings.volume);
                setSettingsOpen(false);
              }}
            />

            <UpdateAvailableModal
              updateInfo={updateInfo}
              onDismiss={() => {
                retroAudio.playBack(settings.sfx, settings.volume);
                setUpdateInfo(null);
              }}
            />

            <ExitConfirmModal
              isOpen={exitOpen}
              language={settings.language}
              onCancel={() => {
                retroAudio.playBack(settings.sfx, settings.volume);
                setExitOpen(false);
              }}
              onConfirm={() => {
                retroAudio.playBack(settings.sfx, settings.volume);
                setExitOpen(false);
                setPhase('SLEEP');
              }}
            />

            <MultiplayerModal
              isOpen={mpOpen}
              initialConfig={{ ...sessionConfig, mode: 'online' }}
              onlineLobbyOnly={true}
              sfxEnabled={settings.sfx}
              hapticsEnabled={settings.haptics}
              volume={settings.volume}
              onConfirm={(nextCfg) => {
                registerGesture();
                if (activeMpClient) {
                  activeMpClient.close();
                  setActiveMpClient(null);
                }
                setSessionConfig({ ...nextCfg, mode: 'online' });
                setMpOpen(false);
                void syncScreenOrientation('landscape');
                setPhase('MP_LOBBY');
              }}
              onClose={() => setMpOpen(false)}
            />
          </div>
        )}

        {/* PIXEL MOSAIC TRANSITION (matching 00:12 - 00:14 of the video) */}
        {phase === 'MOSAIC_TRANSITION' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="relative w-full h-full grid grid-cols-6 grid-rows-10"
          >
            {Array.from({ length: 60 }).map((_, index) => (
              <div
                key={index}
                style={{
                  backgroundColor:
                    MOSAIC_PALETTE[(index * 7 + (index % 5)) % MOSAIC_PALETTE.length],
                }}
                className="w-full h-full"
              />
            ))}
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-pixel text-white text-xl tracking-widest drop-shadow-[1px_1px_0_rgba(195,85,140,0.65)]">
                ???...
              </span>
            </div>
          </motion.div>
        )}

        {/* PURE-WHITE 3D MULTIPLAYER LOBBY */}
        {phase === 'MP_LOBBY' && (
          <MultiplayerLobby3D
            sessionConfig={sessionConfig}
            onLaunchWorld={(client) => {
              registerGesture();
              setActiveMpClient(client);
              setPhase('ACADEMY_3D');
            }}
            onCancel={() => {
              activeMpClient?.close();
              setActiveMpClient(null);
              void syncScreenOrientation('portrait');
              setPhase('HOME');
            }}
            sfxEnabled={settings.sfx}
            hapticsEnabled={settings.haptics}
            volume={settings.volume}
            resolution={settings.resolution ?? 720}
            fpsCap={settings.fpsCap ?? 45}
            renderBackend={settings.renderBackend ?? 'auto'}
          />
        )}

        {/* PLAYABLE 3D SCHOOL EXPLORATION: ACADEMIA ARCOÍRIS */}
        {phase === 'ACADEMY_3D' && (
          <AcademyGame3D
            onBackHome={handleReturnHome}
            onOpenModelViewer={() => {
              retroAudio.playClick(settings.sfx, settings.volume);
              void syncScreenOrientation('portrait');
              setPhase('NUBELLE_3D');
            }}
            sessionConfig={sessionConfig}
            existingOnlineClient={activeMpClient}
            onUpdateSession={(nextCfg) => {
              registerGesture();
              setSessionConfig(nextCfg);
            }}
            musicEnabled={settings.music}
            onToggleMusic={() =>
              handleUpdateSettings({ music: !settings.music })
            }
            sfxEnabled={settings.sfx}
            hapticsEnabled={settings.haptics}
            volume={settings.volume}
            resolution={settings.resolution ?? 720}
            fpsCap={settings.fpsCap ?? 45}
            renderBackend={settings.renderBackend ?? 'auto'}
            onChangeResolution={(res) =>
              handleUpdateSettings({ resolution: res })
            }
          />
        )}

        {/* 3D ROBLOX-STYLE CHARACTER SHOWCASE: NUBELLE */}
        {phase === 'NUBELLE_3D' && (
          <Nubelle3DViewer
            onBack={handleReturnHome}
            sfxEnabled={settings.sfx}
            hapticsEnabled={settings.haptics}
            volume={settings.volume}
            language={settings.language}
            resolution={settings.resolution ?? 720}
            renderBackend={settings.renderBackend ?? 'auto'}
          />
        )}

        {/* SLEEP / EXITED STATE */}
        {phase === 'SLEEP' && (
          <div className="relative w-full h-full bg-[#36202e] flex flex-col items-center justify-center p-6 text-center">
            <div className="space-y-6">
              <div className="flex justify-center opacity-70">
                <RainbowPixelHeart size={82} />
              </div>
              <p className="font-pixel text-2xl text-[#f7b7d7] tracking-widest">
                zZz...
              </p>
              <button
                type="button"
                onClick={handleReturnHome}
                className="min-h-[44px] px-6 bg-[#f6b3ce] hover:bg-[#f29ec1] border-2 border-[#df78a3] text-white font-pixel text-base tracking-wider active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-white"
              >
                {isEs ? 'DESPERTAR' : 'WAKE UP'}
              </button>
            </div>
          </div>
        )}

        {/* TOUCH ORIENTATION HELPER OVERLAY (only if mobile browser blocks programmatic OS lock) */}
        {orientationMismatch && (
          <div className="absolute inset-0 z-[90] bg-[#361629] flex flex-col items-center justify-center p-6 text-center">
            <div className="w-full max-w-[300px] bg-[#fff5fa] border-[3px] border-[#e678a8] px-5 py-6 shadow-[4px_4px_0_#1b141a]">
              <p className="font-pixel text-base text-[#b83770] mb-2">
                {desiredOrientation === 'landscape'
                  ? 'GIRA TU PANTALLA EN HORIZONTAL'
                  : 'GIRA TU PANTALLA EN VERTICAL'}
              </p>
              <p className="font-pixel text-[11px] text-[#5c3648] leading-relaxed mb-4">
                {desiredOrientation === 'landscape'
                  ? 'El juego usa modo horizontal para evitar distorsión de cámara.'
                  : 'El menú principal usa modo vertical.'}
              </p>
              <button
                type="button"
                onClick={handleForceOrientationSync}
                className="min-h-[44px] w-full px-4 bg-[#f59ec4] hover:bg-[#ef86b4] border-2 border-[#1b141a] shadow-[2px_2px_0_#1b141a] font-pixel text-xs text-white tracking-wide active:scale-95"
              >
                BLOQUEAR ORIENTACIÓN
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
