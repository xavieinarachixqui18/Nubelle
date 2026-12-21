// Unified screen orientation controller for Web Screen Orientation API & native Android WebView bridge

export type DesiredOrientation = 'portrait' | 'landscape';

declare global {
  interface Window {
    AndroidOrientation?: {
      setOrientation?: (mode: DesiredOrientation) => void;
    };
    Capacitor?: {
      Plugins?: {
        ScreenOrientation?: {
          lock?: (opts: { orientation: string }) => Promise<void>;
        };
      };
    };
  }
}

export async function syncScreenOrientation(mode: DesiredOrientation): Promise<void> {
  if (typeof window === 'undefined') return;

  // 1. Native Android APK bridge (injected in MainActivity.java during APK build)
  try {
    window.AndroidOrientation?.setOrientation?.(mode);
  } catch {
    // Ignore bridge unavailability
  }

  // 2. Capacitor ScreenOrientation plugin if present at runtime
  try {
    const capPlugin = window.Capacitor?.Plugins?.ScreenOrientation;
    if (capPlugin?.lock) {
      await capPlugin.lock({
        orientation: mode === 'portrait' ? 'portrait-primary' : 'landscape-primary',
      });
    }
  } catch {
    // Ignore plugin unavailability
  }

  // 3. Standard Web Screen Orientation API
  try {
    const orientationApi = window.screen?.orientation as
      | (ScreenOrientation & { lock?: (lockType: string) => Promise<void> })
      | undefined;
    if (orientationApi && typeof orientationApi.lock === 'function') {
      const target = mode === 'portrait' ? 'portrait-primary' : 'landscape-primary';
      await orientationApi.lock(target).catch(async () => {
        await orientationApi.lock?.(mode);
      });
    }
  } catch {
    // Desktop browsers / non-fullscreen web views ignore programmatic lock safely
  }
}
