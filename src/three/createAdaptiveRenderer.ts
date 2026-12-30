import * as THREE from 'three';
import {
  PMREMGenerator as WebGPUPMREMGenerator,
  WebGPURenderer,
} from 'three/webgpu';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type RenderBackendPref = 'auto' | 'webgpu' | 'webgl';
export type ActiveRenderBackend = 'webgpu' | 'webgl';
export type FpsCapOption = 30 | 45 | 60;

export const RENDER_BACKEND_OPTIONS: {
  value: RenderBackendPref;
  label: string;
  hint: string;
}[] = [
  { value: 'auto', label: 'Auto', hint: 'WebGPU/Vulkan si hay soporte' },
  { value: 'webgpu', label: 'Vulkan', hint: 'WebGPU nativo (más frío)' },
  { value: 'webgl', label: 'WebGL 2', hint: 'Modo clásico compatible' },
];

export const FPS_CAP_OPTIONS: { value: FpsCapOption; label: string }[] = [
  { value: 30, label: '30 FPS' },
  { value: 45, label: '45 FPS' },
  { value: 60, label: '60 FPS' },
];

export function isLikelyMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
    window.innerWidth <= 900
  );
}

/**
 * Checks whether the current browser/WebView runs on a software WebGL rasterizer
 * (SwiftShader, llvmpipe, etc.). Kept strictly for rendering cost guards.
 */
export function detectSoftwareGpu(): boolean {
  if (typeof document === 'undefined') return true;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

/**
 * Checks if WebGPU (which maps directly to Vulkan on Android Adreno/Snapdragon GPUs)
 * can initialize safely on this device.
 */
export function hasNavigatorGpu(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'gpu' in navigator &&
    Boolean((navigator as Navigator & { gpu?: unknown }).gpu)
  );
}

/**
 * Timestamp-based frame limiter that enforces a true FPS cap even on 90 Hz / 120 Hz
 * Snapdragon displays (avoiding the frame-skip-toggle trap that still runs at 60 FPS).
 */
export function createFrameLimiter(initialFps: FpsCapOption = 45) {
  let targetFps: FpsCapOption = initialFps;
  let lastRenderMs = 0;

  return {
    setTargetFps(fps: FpsCapOption) {
      targetFps = fps;
    },
    getTargetFps(): FpsCapOption {
      return targetFps;
    },
    shouldRender(nowMs: number): boolean {
      const minIntervalMs = 1000 / targetFps - 1.5; // slight jitter slack for rAF alignment
      if (lastRenderMs === 0 || nowMs - lastRenderMs >= minIntervalMs) {
        lastRenderMs = nowMs;
        return true;
      }
      return false;
    },
    reset() {
      lastRenderMs = 0;
    },
  };
}

export interface AdaptiveRendererHandle {
  backend: ActiveRenderBackend;
  backendLabel: string;
  domElement: HTMLCanvasElement;
  rawRenderer: THREE.WebGLRenderer | WebGPURenderer;
  isReady: () => boolean;
  onReady: (cb: (info: { backend: ActiveRenderBackend; label: string }) => void) => void;
  setPixelRatio: (dpr: number) => void;
  setSize: (w: number, h: number) => void;
  setViewport: (x: number, y: number, w: number, h: number) => void;
  setScissor: (x: number, y: number, w: number, h: number) => void;
  setScissorTest: (enabled: boolean) => void;
  getMaxAnisotropy: () => number;
  setShadowUpdateHint: (shadowLight?: THREE.DirectionalLight | null) => void;
  setupRoomEnvironment: (scene: THREE.Scene, sigma?: number) => THREE.WebGLRenderTarget | THREE.RenderTarget | null;
  compileScene: (scene: THREE.Scene, camera: THREE.Camera) => void;
  render: (scene: THREE.Scene, camera: THREE.Camera) => void;
  afterDraw: (cb: () => void, schedule: (fn: () => void, ms: number) => number, isDisposed: () => boolean) => void;
  dispose: () => void;
}

export interface CreateAdaptiveRendererOptions {
  preferredBackend: RenderBackendPref;
  isSoftwareGl: boolean;
  isMobile: boolean;
  width: number;
  height: number;
  pixelRatio: number;
  toneMappingExposure?: number;
  enableShadows?: boolean;
  onDeviceLost?: (message: string) => void;
  onBackendResolved?: (backend: ActiveRenderBackend, label: string) => void;
}

function buildWebGLRendererInstance(opts: {
  isSoftwareGl: boolean;
  isMobile: boolean;
  width: number;
  height: number;
  pixelRatio: number;
  toneMappingExposure: number;
  enableShadows: boolean;
}): THREE.WebGLRenderer {
  const glRenderer = new THREE.WebGLRenderer({
    antialias: !opts.isSoftwareGl && !opts.isMobile,
    // Prefer low-power GPU scheduling on mobile to cut Snapdragon thermal throttling
    powerPreference: opts.isMobile ? 'low-power' : 'high-performance',
    stencil: false,
  });
  glRenderer.outputColorSpace = THREE.SRGBColorSpace;
  glRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  glRenderer.toneMappingExposure = opts.toneMappingExposure;
  glRenderer.setPixelRatio(opts.pixelRatio);
  glRenderer.setSize(opts.width, opts.height);
  glRenderer.shadowMap.enabled = opts.enableShadows && !opts.isSoftwareGl;
  glRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
  glRenderer.shadowMap.autoUpdate = false;
  glRenderer.shadowMap.needsUpdate = true;
  return glRenderer;
}

/**
 * Creates a unified renderer that prefers Three.js WebGPURenderer (running natively
 * over Vulkan on Android Chrome/WebView & Snapdragon 865 / Adreno 650) with instant,
 * crash-free fallback to WebGL 2 if WebGPU is unavailable or blocked by a WebView driver.
 */
export function createAdaptiveRenderer(
  opts: CreateAdaptiveRendererOptions
): AdaptiveRendererHandle {
  const exposure = opts.toneMappingExposure ?? 1.06;
  const enableShadows = opts.enableShadows ?? true;
  const wantWebGPU =
    !opts.isSoftwareGl &&
    (opts.preferredBackend === 'auto' || opts.preferredBackend === 'webgpu') &&
    hasNavigatorGpu();

  let currentBackend: ActiveRenderBackend = 'webgl';
  let currentLabel = 'WebGL 2';
  let ready = false;
  let disposed = false;
  let latestW = opts.width;
  let latestH = opts.height;
  let latestDpr = opts.pixelRatio;
  let pendingEnvTarget: THREE.WebGLRenderTarget | THREE.RenderTarget | null = null;
  let pendingSceneForEnv: THREE.Scene | null = null;
  let pendingEnvSigma = 0.04;
  let pendingCompileTarget: { scene: THREE.Scene; camera: THREE.Camera } | null = null;
  const readyCallbacks: Array<(info: { backend: ActiveRenderBackend; label: string }) => void> = [];

  const notifyReady = () => {
    opts.onBackendResolved?.(currentBackend, currentLabel);
    for (let i = 0; i < readyCallbacks.length; i++) {
      readyCallbacks[i]({ backend: currentBackend, label: currentLabel });
    }
    readyCallbacks.length = 0;
  };

  let rawWebGL: THREE.WebGLRenderer | null = null;
  let rawWebGPU: WebGPURenderer | null = null;
  let domCanvas: HTMLCanvasElement;

  const generateEnv = (scene: THREE.Scene, sigma: number) => {
    const roomEnv = new RoomEnvironment();
    let target: THREE.WebGLRenderTarget | THREE.RenderTarget | null = null;
    try {
      if (rawWebGPU && ready && currentBackend === 'webgpu') {
        const pmrem = new WebGPUPMREMGenerator(rawWebGPU);
        target = pmrem.fromScene(roomEnv, sigma);
        scene.environment = target.texture;
        pmrem.dispose();
      } else if (rawWebGL) {
        const pmrem = new THREE.PMREMGenerator(rawWebGL);
        target = pmrem.fromScene(roomEnv, sigma);
        scene.environment = target.texture;
        pmrem.dispose();
      }
    } catch {
      // Fallback cleanly if environment generation fails on an older mobile driver
    } finally {
      roomEnv.dispose();
    }
    pendingEnvTarget = target;
    return target;
  };

  const attachWebGLFallback = () => {
    if (disposed) return;
    if (rawWebGL) return;
    const parent = domCanvas?.parentNode;
    const fallbackRenderer = buildWebGLRendererInstance({
      isSoftwareGl: opts.isSoftwareGl,
      isMobile: opts.isMobile,
      width: latestW,
      height: latestH,
      pixelRatio: latestDpr,
      toneMappingExposure: exposure,
      enableShadows,
    });
    if (parent && domCanvas && domCanvas !== fallbackRenderer.domElement) {
      parent.replaceChild(fallbackRenderer.domElement, domCanvas);
    }
    domCanvas = fallbackRenderer.domElement;
    rawWebGL = fallbackRenderer;
    rawWebGPU = null;
    currentBackend = 'webgl';
    currentLabel = 'WebGL 2';
    ready = true;
    if (pendingSceneForEnv) {
      generateEnv(pendingSceneForEnv, pendingEnvSigma);
    }
    if (pendingCompileTarget) {
      try {
        fallbackRenderer.compile(pendingCompileTarget.scene, pendingCompileTarget.camera);
      } catch {
        // Ignore shader pre-warm failure
      }
      pendingCompileTarget = null;
    }
    notifyReady();
  };

  if (wantWebGPU) {
    try {
      const gpuRenderer = new WebGPURenderer({
        antialias: !opts.isMobile,
        powerPreference: opts.isMobile ? 'low-power' : 'high-performance',
        stencil: false,
      });
      gpuRenderer.outputColorSpace = THREE.SRGBColorSpace;
      gpuRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      gpuRenderer.toneMappingExposure = exposure;
      gpuRenderer.setPixelRatio(opts.pixelRatio);
      gpuRenderer.setSize(opts.width, opts.height);
      gpuRenderer.shadowMap.enabled = enableShadows;
      gpuRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

      rawWebGPU = gpuRenderer;
      domCanvas = gpuRenderer.domElement;
      currentBackend = 'webgpu';
      currentLabel = 'WebGPU (Vulkan)';

      void gpuRenderer
        .init()
        .then(() => {
          if (disposed) {
            void gpuRenderer.dispose();
            return;
          }
          const backendObj = gpuRenderer.backend as {
            isWebGPUBackend?: boolean;
            device?: { lost: Promise<{ reason?: string; message?: string }> };
          };
          if (backendObj?.isWebGPUBackend) {
            currentBackend = 'webgpu';
            currentLabel = 'WebGPU (Vulkan)';
            if (backendObj.device?.lost) {
              backendObj.device.lost.then((info) => {
                if (disposed) return;
                if (info?.reason === 'unknown') {
                  opts.onDeviceLost?.(info.message || 'GPU device lost');
                }
              });
            }
          } else {
            // WebGPURenderer automatically fell back to its internal WebGL2 backend
            currentBackend = 'webgl';
            currentLabel = 'WebGL 2';
          }
          ready = true;
          if (pendingSceneForEnv) {
            generateEnv(pendingSceneForEnv, pendingEnvSigma);
          }
          if (pendingCompileTarget) {
            void gpuRenderer
              .compileAsync(pendingCompileTarget.scene, pendingCompileTarget.camera)
              .catch(() => {});
            pendingCompileTarget = null;
          }
          notifyReady();
        })
        .catch(() => {
          if (disposed) return;
          void gpuRenderer.dispose().catch(() => {});
          attachWebGLFallback();
        });
    } catch {
      rawWebGL = buildWebGLRendererInstance({
        isSoftwareGl: opts.isSoftwareGl,
        isMobile: opts.isMobile,
        width: opts.width,
        height: opts.height,
        pixelRatio: opts.pixelRatio,
        toneMappingExposure: exposure,
        enableShadows,
      });
      domCanvas = rawWebGL.domElement;
      currentBackend = 'webgl';
      currentLabel = 'WebGL 2';
      ready = true;
      opts.onBackendResolved?.(currentBackend, currentLabel);
    }
  } else {
    rawWebGL = buildWebGLRendererInstance({
      isSoftwareGl: opts.isSoftwareGl,
      isMobile: opts.isMobile,
      width: opts.width,
      height: opts.height,
      pixelRatio: opts.pixelRatio,
      toneMappingExposure: exposure,
      enableShadows,
    });
    domCanvas = rawWebGL.domElement;
    currentBackend = 'webgl';
    currentLabel = 'WebGL 2';
    ready = true;
    opts.onBackendResolved?.(currentBackend, currentLabel);
  }

  return {
    get backend() {
      return currentBackend;
    },
    get backendLabel() {
      return currentLabel;
    },
    get domElement() {
      return domCanvas;
    },
    get rawRenderer() {
      return (rawWebGPU ?? rawWebGL)!;
    },
    isReady: () => ready,
    onReady: (cb) => {
      if (ready) {
        cb({ backend: currentBackend, label: currentLabel });
      } else {
        readyCallbacks.push(cb);
      }
    },
    setPixelRatio: (dpr: number) => {
      latestDpr = dpr;
      if (rawWebGPU) rawWebGPU.setPixelRatio(dpr);
      else if (rawWebGL) rawWebGL.setPixelRatio(dpr);
    },
    setSize: (w: number, h: number) => {
      latestW = w;
      latestH = h;
      if (rawWebGPU) rawWebGPU.setSize(w, h);
      else if (rawWebGL) rawWebGL.setSize(w, h);
    },
    setViewport: (x: number, y: number, w: number, h: number) => {
      if (rawWebGPU && ready) rawWebGPU.setViewport(x, y, w, h);
      else if (rawWebGL) rawWebGL.setViewport(x, y, w, h);
    },
    setScissor: (x: number, y: number, w: number, h: number) => {
      if (rawWebGPU && ready) rawWebGPU.setScissor(x, y, w, h);
      else if (rawWebGL) rawWebGL.setScissor(x, y, w, h);
    },
    setScissorTest: (enabled: boolean) => {
      if (rawWebGPU && ready) rawWebGPU.setScissorTest(enabled);
      else if (rawWebGL) rawWebGL.setScissorTest(enabled);
    },
    getMaxAnisotropy: () => {
      const cap = opts.isMobile ? 2 : 4;
      try {
        if (rawWebGPU && ready) return Math.min(cap, rawWebGPU.getMaxAnisotropy() || cap);
        if (rawWebGL) return Math.min(cap, rawWebGL.capabilities.getMaxAnisotropy() || cap);
      } catch {
        // Safe fallback before init
      }
      return cap;
    },
    setShadowUpdateHint: (shadowLight?: THREE.DirectionalLight | null) => {
      if (shadowLight?.shadow) {
        shadowLight.shadow.needsUpdate = true;
      }
      if (rawWebGL) {
        rawWebGL.shadowMap.needsUpdate = true;
      }
    },
    setupRoomEnvironment: (scene: THREE.Scene, sigma = 0.04) => {
      pendingSceneForEnv = scene;
      pendingEnvSigma = sigma;
      if (!ready) return null;
      return generateEnv(scene, sigma);
    },
    compileScene: (scene: THREE.Scene, camera: THREE.Camera) => {
      if (opts.isSoftwareGl) return;
      if (!ready) {
        pendingCompileTarget = { scene, camera };
        return;
      }
      if (rawWebGPU) {
        void rawWebGPU.compileAsync(scene, camera).catch(() => {});
      } else if (rawWebGL) {
        try {
          rawWebGL.compile(scene, camera);
        } catch {
          // Ignore compile warnings
        }
      }
    },
    render: (scene: THREE.Scene, camera: THREE.Camera) => {
      if (disposed || !ready) return;
      if (rawWebGPU) {
        rawWebGPU.render(scene, camera);
      } else if (rawWebGL) {
        rawWebGL.render(scene, camera);
      }
    },
    afterDraw: (cb, schedule, isDisposed) => {
      if (!opts.isSoftwareGl || !rawWebGL) {
        schedule(cb, 16);
        return;
      }
      const gl = rawWebGL.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed()) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          schedule(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          schedule(cb, 80);
        }
      };
      schedule(poll, 5);
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      readyCallbacks.length = 0;
      if (pendingEnvTarget) {
        pendingEnvTarget.dispose();
        pendingEnvTarget = null;
      }
      if (rawWebGPU) {
        void rawWebGPU.dispose().catch(() => {});
        if (domCanvas?.parentNode) domCanvas.parentNode.removeChild(domCanvas);
      }
      if (rawWebGL) {
        rawWebGL.dispose();
        if (domCanvas?.parentNode) domCanvas.parentNode.removeChild(domCanvas);
      }
    },
  };
}
