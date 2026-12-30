import React, { useState } from 'react';
import { Volume2, VolumeX, Smartphone, Sparkles, Globe, X, Download, RefreshCw, Monitor } from 'lucide-react';
import { MiniPixelHeart } from './PixelArtwork';
import { APP_VERSION, PERMANENT_APK_URL, UpdateCheckResult } from '../config/appVersion';
import {
  FPS_CAP_OPTIONS,
  FpsCapOption,
  RENDER_BACKEND_OPTIONS,
  RenderBackendPref,
} from '../three/createAdaptiveRenderer';

export type ResolutionTarget = 480 | 540 | 600 | 720;

export const RESOLUTION_OPTIONS: { value: ResolutionTarget; label: string }[] = [
  { value: 480, label: '480p' },
  { value: 540, label: '540p' },
  { value: 600, label: '600p' },
  { value: 720, label: '720p' },
];

export interface GameSettings {
  music: boolean;
  sfx: boolean;
  haptics: boolean;
  volume: number;
  language: 'video' | 'es';
  resolution: ResolutionTarget;
  fpsCap: FpsCapOption;
  renderBackend: RenderBackendPref;
}

interface SettingsModalProps {
  isOpen: boolean;
  settings: GameSettings;
  onUpdate: (next: Partial<GameSettings>) => void;
  onCheckUpdate: () => Promise<UpdateCheckResult | null>;
  onOpenUpdateModal: (info: UpdateCheckResult) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onUpdate,
  onCheckUpdate,
  onOpenUpdateModal,
  onClose,
}) => {
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [checkMsg, setCheckMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleManualUpdateCheck = async () => {
    setCheckingUpdate(true);
    setCheckMsg(null);
    const result = await onCheckUpdate();
    setCheckingUpdate(false);
    if (!result) {
      setCheckMsg('Sin conexión o sin versiones aún');
    } else if (result.hasUpdate) {
      onClose();
      onOpenUpdateModal(result);
    } else {
      setCheckMsg(`¡Ya tienes la última! (v${APP_VERSION})`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#ff9ec9]/40 backdrop-blur-[2px] p-3 sm:p-5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-[340px] max-h-[90dvh] flex flex-col bg-[#fff9fc] border-[3px] border-[#e68cb0] shadow-[6px_6px_0px_rgba(227,131,173,0.45)] overflow-hidden">
        {/* Retro pixel window header (always visible while scrolling) */}
        <div className="flex items-center justify-between bg-[#f6b3ce] px-2.5 py-1.5 border-b-2 border-[#e68cb0] shrink-0">
          <div className="flex items-center gap-1.5">
            <MiniPixelHeart color="#7ec8ff" size={14} />
            <MiniPixelHeart color="#d4b3ff" size={14} />
            <MiniPixelHeart color="#fff5b8" size={14} />
            <span
              id="settings-modal-title"
              className="font-pixel text-white text-sm tracking-wide ml-1 drop-shadow-[1px_1px_0_rgba(214,108,153,0.6)]"
            >
              settings
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center bg-[#fdebf2] border border-[#e68cb0] text-[#d96c98] hover:bg-white active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#d96c98]"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Scrollable settings body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4 font-body text-[#7b435c]">
          {/* Music toggle */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {settings.music ? (
                <Volume2 className="w-5 h-5 text-[#e26b9b]" />
              ) : (
                <VolumeX className="w-5 h-5 text-[#c795aa]" />
              )}
              <span className="font-pixel text-base tracking-wide text-[#c85e8c]">
                Música
              </span>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ music: !settings.music })}
              aria-pressed={settings.music}
              className={`min-h-[44px] min-w-[76px] px-3 font-pixel text-sm uppercase border-2 transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-[#d96c98] ${
                settings.music
                  ? 'bg-[#f6b3ce] border-[#e07da7] text-white'
                  : 'bg-[#fdf2f7] border-[#eab8cd] text-[#b8849a]'
              }`}
            >
              {settings.music ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* SFX toggle */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-[#e26b9b]" />
              <span className="font-pixel text-base tracking-wide text-[#c85e8c]">
                Efectos SFX
              </span>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ sfx: !settings.sfx })}
              aria-pressed={settings.sfx}
              className={`min-h-[44px] min-w-[76px] px-3 font-pixel text-sm uppercase border-2 transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-[#d96c98] ${
                settings.sfx
                  ? 'bg-[#f6b3ce] border-[#e07da7] text-white'
                  : 'bg-[#fdf2f7] border-[#eab8cd] text-[#b8849a]'
              }`}
            >
              {settings.sfx ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Volume slider */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between">
              <label
                htmlFor="retro-volume-slider"
                className="font-pixel text-sm text-[#c85e8c]"
              >
                Volumen
              </label>
              <span className="font-pixel text-sm tabular-nums text-[#e26b9b]">
                {Math.round(settings.volume * 100)}%
              </span>
            </div>
            <input
              id="retro-volume-slider"
              type="range"
              min={0.1}
              max={1}
              step={0.1}
              value={settings.volume}
              onChange={(e) => onUpdate({ volume: parseFloat(e.target.value) })}
              className="w-full h-3 accent-[#ef7fae] cursor-pointer"
            />
          </div>

          {/* Android Vibration toggle */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-5 h-5 text-[#e26b9b]" />
              <span className="font-pixel text-base tracking-wide text-[#c85e8c]">
                Vibración
              </span>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ haptics: !settings.haptics })}
              aria-pressed={settings.haptics}
              className={`min-h-[44px] min-w-[76px] px-3 font-pixel text-sm uppercase border-2 transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-[#d96c98] ${
                settings.haptics
                  ? 'bg-[#f6b3ce] border-[#e07da7] text-white'
                  : 'bg-[#fdf2f7] border-[#eab8cd] text-[#b8849a]'
              }`}
            >
              {settings.haptics ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Label style (Video exact EN vs ES) */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Globe className="w-5 h-5 text-[#e26b9b]" />
              <span className="font-pixel text-base tracking-wide text-[#c85e8c]">
                Texto Home
              </span>
            </div>
            <div className="flex border-2 border-[#e68cb0] bg-[#fdf2f7]">
              <button
                type="button"
                onClick={() => onUpdate({ language: 'video' })}
                className={`min-h-[40px] px-2.5 font-pixel text-xs transition-colors ${
                  settings.language === 'video'
                    ? 'bg-[#f6b3ce] text-white'
                    : 'text-[#b8849a] hover:text-[#c85e8c]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ language: 'es' })}
                className={`min-h-[40px] px-2.5 font-pixel text-xs transition-colors ${
                  settings.language === 'es'
                    ? 'bg-[#f6b3ce] text-white'
                    : 'text-[#b8849a] hover:text-[#c85e8c]'
                }`}
              >
                ES
              </button>
            </div>
          </div>

          {/* Resolution selector for slow devices (480p - 720p) */}
          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Monitor className="w-5 h-5 text-[#e26b9b]" />
                <span className="font-pixel text-base tracking-wide text-[#c85e8c]">
                  Resolución 3D
                </span>
              </div>
              <span className="font-pixel text-xs text-[#e26b9b]">
                {settings.resolution ?? 720}p
              </span>
            </div>
            <div className="grid grid-cols-4 border-2 border-[#e68cb0] bg-[#fdf2f7]">
              {RESOLUTION_OPTIONS.map((opt) => {
                const active = (settings.resolution ?? 720) === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ resolution: opt.value })}
                    aria-pressed={active}
                    className={`min-h-[38px] font-pixel text-xs transition-colors ${
                      active
                        ? 'bg-[#f6b3ce] text-white'
                        : 'text-[#b8849a] hover:text-[#c85e8c]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="font-body text-[11px] text-[#a66d85]">
              480p recomendado para celulares lentos · 720p máx. calidad
            </p>
          </div>

          {/* FPS Cap (prevents 90/120Hz Snapdragon overheating) */}
          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-pixel text-base tracking-wide text-[#c85e8c]">
                Límite FPS
              </span>
              <span className="font-pixel text-xs text-[#e26b9b]">
                {settings.fpsCap ?? 45} FPS
              </span>
            </div>
            <div className="grid grid-cols-3 border-2 border-[#e68cb0] bg-[#fdf2f7]">
              {FPS_CAP_OPTIONS.map((opt) => {
                const active = (settings.fpsCap ?? 45) === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ fpsCap: opt.value })}
                    aria-pressed={active}
                    className={`min-h-[38px] font-pixel text-xs transition-colors ${
                      active
                        ? 'bg-[#f6b3ce] text-white'
                        : 'text-[#b8849a] hover:text-[#c85e8c]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="font-body text-[11px] text-[#a66d85]">
              30 FPS mantiene tu celular frío y ahorra batería en pantallas 120 Hz
            </p>
          </div>

          {/* 3D Render Backend (WebGPU/Vulkan with WebGL 2 fallback) */}
          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-pixel text-base tracking-wide text-[#c85e8c]">
                Motor 3D
              </span>
              <span className="font-pixel text-xs text-[#e26b9b]">
                {RENDER_BACKEND_OPTIONS.find((o) => o.value === (settings.renderBackend ?? 'auto'))?.label ?? 'Auto'}
              </span>
            </div>
            <div className="grid grid-cols-3 border-2 border-[#e68cb0] bg-[#fdf2f7]">
              {RENDER_BACKEND_OPTIONS.map((opt) => {
                const active = (settings.renderBackend ?? 'auto') === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ renderBackend: opt.value })}
                    aria-pressed={active}
                    className={`min-h-[38px] font-pixel text-xs transition-colors ${
                      active
                        ? 'bg-[#f6b3ce] text-white'
                        : 'text-[#b8849a] hover:text-[#c85e8c]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="font-body text-[11px] text-[#a66d85]">
              Auto usa WebGPU (Vulkan) en Android moderno y cae a WebGL 2 si hace falta
            </p>
          </div>

          {/* App Version & Manual Update Check */}
          <div className="pt-1 border-t border-[#f3c6d8] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-pixel text-xs text-[#b8849a]">
                Versión v{APP_VERSION}
              </span>
              <button
                type="button"
                disabled={checkingUpdate}
                onClick={handleManualUpdateCheck}
                className="min-h-[38px] px-3 bg-[#fdf2f7] hover:bg-white border-2 border-[#e68cb0] text-[#c85e8c] font-pixel text-xs flex items-center gap-1.5 active:scale-95 transition-transform disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                <span>{checkingUpdate ? 'Buscando...' : 'Buscar actualización'}</span>
              </button>
            </div>
            {checkMsg && (
              <p className="font-body text-xs text-center text-[#d96c98]">{checkMsg}</p>
            )}
          </div>

          {/* Confirm OK button */}
          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] w-full bg-[#f6b3ce] hover:bg-[#f29ec1] border-2 border-[#df78a3] text-white font-pixel text-base tracking-wider shadow-[3px_3px_0px_#e8a0bf] active:translate-y-0.5 active:shadow-none transition-all focus-visible:outline-2 focus-visible:outline-[#d96c98]"
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ExitModalProps {
  isOpen: boolean;
  language: 'video' | 'es';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ExitConfirmModal: React.FC<ExitModalProps> = ({
  isOpen,
  language,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  const isEs = language === 'es';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#ff9ec9]/40 backdrop-blur-[2px] p-3 sm:p-5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-modal-title"
    >
      <div className="w-full max-w-[300px] max-h-[90dvh] flex flex-col bg-[#fff9fc] border-[3px] border-[#e68cb0] shadow-[6px_6px_0px_rgba(227,131,173,0.45)] overflow-hidden">
        <div className="flex items-center justify-between bg-[#f6b3ce] px-2.5 py-1.5 border-b-2 border-[#e68cb0] shrink-0">
          <div className="flex items-center gap-1.5">
            <MiniPixelHeart color="#7ec8ff" size={14} />
            <MiniPixelHeart color="#d4b3ff" size={14} />
            <MiniPixelHeart color="#fff5b8" size={14} />
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center bg-[#fdebf2] border border-[#e68cb0] text-[#d96c98] hover:bg-white active:scale-95 transition-transform"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-6 text-center space-y-5">
          <p
            id="exit-modal-title"
            className="font-pixel text-2xl text-[#e27ca6] tracking-wide"
          >
            {isEs ? '¿salir del juego?' : 'exit game?'}
          </p>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] flex-1 bg-[#fdebf2] hover:bg-white border-2 border-[#e68cb0] text-[#d96c98] font-pixel text-base tracking-wide active:scale-95 transition-transform"
            >
              {isEs ? 'NO' : 'NO'}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="min-h-[44px] flex-1 bg-[#f6b3ce] hover:bg-[#f29ec1] border-2 border-[#df78a3] text-white font-pixel text-base tracking-wide active:scale-95 transition-transform"
            >
              {isEs ? 'SÍ' : 'YES'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface UpdateAvailableModalProps {
  updateInfo: UpdateCheckResult | null;
  onDismiss: () => void;
}

export const UpdateAvailableModal: React.FC<UpdateAvailableModalProps> = ({
  updateInfo,
  onDismiss,
}) => {
  if (!updateInfo || !updateInfo.hasUpdate) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#ff9ec9]/45 p-3 sm:p-5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
    >
      <div className="w-full max-w-[320px] max-h-[90dvh] flex flex-col bg-[#fff9fc] border-[3px] border-[#e68cb0] shadow-[6px_6px_0px_rgba(227,131,173,0.45)] overflow-hidden">
        <div className="flex items-center justify-between bg-[#f6b3ce] px-2.5 py-1.5 border-b-2 border-[#e68cb0] shrink-0">
          <div className="flex items-center gap-1.5">
            <MiniPixelHeart color="#7ec8ff" size={14} />
            <MiniPixelHeart color="#d4b3ff" size={14} />
            <MiniPixelHeart color="#fff5b8" size={14} />
            <span
              id="update-modal-title"
              className="font-pixel text-white text-sm tracking-wide ml-1 drop-shadow-[1px_1px_0_rgba(214,108,153,0.6)]"
            >
              actualización
            </span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Cerrar aviso de actualización"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center bg-[#fdebf2] border border-[#e68cb0] text-[#d96c98] hover:bg-white active:scale-95 transition-transform"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-5 text-center space-y-4">
          <div className="space-y-1.5">
            <p className="font-pixel text-xl text-[#e27ca6] tracking-wide">
              ¡Nueva versión lista!
            </p>
            <p className="font-body text-xs text-[#8f526d]">
              Tienes la <strong className="font-semibold">v{APP_VERSION}</strong> y ya está disponible la{' '}
              <strong className="font-semibold text-[#d96c98]">v{updateInfo.latestVersion}</strong>.
            </p>
          </div>

          <div className="space-y-2.5">
            <a
              href={updateInfo.downloadUrl || PERMANENT_APK_URL}
              target="_blank"
              rel="noopener noreferrer"
              download="Pixel-Heart.apk"
              onClick={onDismiss}
              className="min-h-[46px] w-full px-4 bg-[#8fd9a8] hover:bg-[#7dcf98] border-2 border-[#4ea86d] text-[#174c2a] font-pixel text-sm tracking-wide shadow-[3px_3px_0px_rgba(78,168,109,0.3)] flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>Descargar APK</span>
            </a>

            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[42px] w-full bg-[#fdebf2] hover:bg-white border-2 border-[#e68cb0] text-[#d96c98] font-pixel text-xs tracking-wide active:scale-95 transition-transform"
            >
              Más tarde
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
