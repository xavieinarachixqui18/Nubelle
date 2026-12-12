import React from 'react';
import { Volume2, VolumeX, Smartphone, Sparkles, Globe, X } from 'lucide-react';
import { MiniPixelHeart } from './PixelArtwork';

export interface GameSettings {
  music: boolean;
  sfx: boolean;
  haptics: boolean;
  volume: number;
  language: 'video' | 'es';
}

interface SettingsModalProps {
  isOpen: boolean;
  settings: GameSettings;
  onUpdate: (next: Partial<GameSettings>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onUpdate,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#ff9ec9]/40 backdrop-blur-[2px] p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-[330px] bg-[#fff9fc] border-[3px] border-[#e68cb0] shadow-[6px_6px_0px_rgba(227,131,173,0.45)]">
        {/* Retro pixel window header */}
        <div className="flex items-center justify-between bg-[#f6b3ce] px-2.5 py-1.5 border-b-2 border-[#e68cb0]">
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
            className="min-w-[32px] min-h-[32px] flex items-center justify-center bg-[#fdebf2] border border-[#e68cb0] text-[#d96c98] hover:bg-white active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#d96c98]"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Settings body */}
        <div className="p-4 space-y-4 font-body text-[#7b435c]">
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

          {/* Confirm OK button */}
          <div className="pt-2 flex justify-center">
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
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#ff9ec9]/40 backdrop-blur-[2px] p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-modal-title"
    >
      <div className="w-full max-w-[290px] bg-[#fff9fc] border-[3px] border-[#e68cb0] shadow-[6px_6px_0px_rgba(227,131,173,0.45)]">
        <div className="flex items-center justify-between bg-[#f6b3ce] px-2.5 py-1.5 border-b-2 border-[#e68cb0]">
          <div className="flex items-center gap-1.5">
            <MiniPixelHeart color="#7ec8ff" size={14} />
            <MiniPixelHeart color="#d4b3ff" size={14} />
            <MiniPixelHeart color="#fff5b8" size={14} />
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar"
            className="min-w-[30px] min-h-[30px] flex items-center justify-center bg-[#fdebf2] border border-[#e68cb0] text-[#d96c98] hover:bg-white active:scale-95 transition-transform"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        <div className="px-5 py-6 text-center space-y-5">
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
