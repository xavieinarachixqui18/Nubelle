import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowLeft, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { buildNubelleModel, createStarGeometry, NubelleRig } from '../three/buildNubelleModel';
import { retroAudio, triggerAndroidHaptic } from '../utils/retroAudio';
import type { ResolutionTarget } from './RetroModals';

type PoseMode = 'idle' | 'wave' | 'jump' | 'spin';
type CameraPreset = 'front' | 'profile' | 'head';

interface Nubelle3DViewerProps {
  onBack: () => void;
  sfxEnabled: boolean;
  hapticsEnabled: boolean;
  volume: number;
  language: 'video' | 'es';
  resolution?: ResolutionTarget;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  front: { pos: [0, 1.55, 4.35], target: [0, 1.38, 0] },
  profile: { pos: [3.2, 1.65, 2.75], target: [0.1, 1.38, 0] },
  head: { pos: [0, 2.08, 2.45], target: [0, 1.98, 0.05] },
};

const STAR_RAINBOW_COLORS = [
  0xff5c8a,
  0xffa347,
  0xffe65c,
  0x7ce866,
  0x52c2ff,
  0xb275ff,
];

// Reusable math objects outside animation loop (zero GC)
const _dummy = new THREE.Object3D();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export const Nubelle3DViewer: React.FC<Nubelle3DViewerProps> = ({
  onBack,
  sfxEnabled,
  hapticsEnabled,
  volume,
  language,
  resolution = 720,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [pose, setPose] = useState<PoseMode>('idle');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('front');
  const [rainbowAura, setRainbowAura] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const poseRef = useRef<PoseMode>(pose);
  const auraRef = useRef<boolean>(rainbowAura);
  const resolutionRef = useRef<ResolutionTarget>(resolution);
  const applyResolutionRef = useRef<(() => void) | null>(null);
  const cameraTransitionRef = useRef<{
    active: boolean;
    pos: [number, number, number];
    target: [number, number, number];
  }>({
    active: false,
    pos: CAMERA_PRESETS.front.pos,
    target: CAMERA_PRESETS.front.target,
  });

  useEffect(() => {
    poseRef.current = pose;
  }, [pose]);

  useEffect(() => {
    auraRef.current = rainbowAura;
  }, [rainbowAura]);

  useEffect(() => {
    resolutionRef.current = resolution;
    applyResolutionRef.current?.();
  }, [resolution]);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareWebGL();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffe9f5);
    scene.fog = new THREE.FogExp2(0xffe9f5, 0.042);

    const width = mountEl.clientWidth || 390;
    const height = mountEl.clientHeight || 740;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 45);
    camera.position.set(...CAMERA_PRESETS.front.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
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
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mountEl.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      handleContextRestored
    );

    // Mandatory studio environment map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-point warm/cool studio lighting
    const hemiLight = new THREE.HemisphereLight(0xdff0ff, 0xffd5e8, 0.95);
    hemiLight.position.set(0, 8, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff8ee, 1.45);
    keyLight.position.set(3.4, 5.8, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    const d = 2.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffb8e2, 0.8);
    rimLight.position.set(-3.5, 3.2, -3.5);
    scene.add(rimLight);

    // Studio floor + soft contact shadow + cute pastel pedestal disc
    const pedestalGeo = new THREE.CylinderGeometry(1.18, 1.28, 0.08, 40);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.04,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.set(0, -0.04, 0);
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const pedestalRimGeo = new THREE.TorusGeometry(1.2, 0.032, 12, 48);
    const pedestalRimMat = new THREE.MeshStandardMaterial({
      color: 0xf6b3ce,
      roughness: 0.35,
      metalness: 0.08,
    });
    const pedestalRim = new THREE.Mesh(pedestalRimGeo, pedestalRimMat);
    pedestalRim.rotation.x = Math.PI / 2;
    pedestalRim.position.set(0, 0.002, 0);
    scene.add(pedestalRim);

    // Radial contact shadow plane directly beneath Nubelle's boots
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d')!;
    const sGrad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    sGrad.addColorStop(0, 'rgba(176, 92, 134, 0.42)');
    sGrad.addColorStop(1, 'rgba(176, 92, 134, 0)');
    sctx.fillStyle = sGrad;
    sctx.fillRect(0, 0, 128, 128);
    const contactTex = new THREE.CanvasTexture(shadowCanvas);
    contactTex.colorSpace = THREE.SRGBColorSpace;
    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 1.65),
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        depthWrite: false,
      })
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.set(0, 0.006, 0);
    scene.add(contactPlane);

    // Build Nubelle 3D model
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const nubelle: NubelleRig = buildNubelleModel(maxAniso);
    scene.add(nubelle.root);

    // Floating 3D rainbow pixel-stars instanced mesh (18 orbiting stars)
    const starCount = 18;
    const starGeo = createStarGeometry(0.11, 0.052, 0.035, 0.01);
    const starInstMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.08,
    });
    const starInstMesh = new THREE.InstancedMesh(starGeo, starInstMat, starCount);
    starInstMesh.frustumCulled = false;

    const starOrbitMeta = Array.from({ length: starCount }, (_, i) => {
      const col = new THREE.Color(
        STAR_RAINBOW_COLORS[i % STAR_RAINBOW_COLORS.length]
      );
      starInstMesh.setColorAt(i, col);
      return {
        angle: (i / starCount) * Math.PI * 2,
        radius: 1.45 + (i % 3) * 0.36,
        yBase: 0.55 + (i % 5) * 0.46,
        speed: 0.35 + (i % 4) * 0.11,
        phase: i * 0.8,
      };
    });
    if (starInstMesh.instanceColor) starInstMesh.instanceColor.needsUpdate = true;
    starInstMesh.computeBoundingSphere();
    scene.add(starInstMesh);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.front.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 1.9;
    controls.maxDistance = 7.2;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2 + 0.06;

    const cancelCameraTransition = () => {
      cameraTransitionRef.current.active = false;
    };
    controls.addEventListener('start', cancelCameraTransition);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!mountEl) return;
      const w = mountEl.clientWidth || window.innerWidth || 390;
      const h = mountEl.clientHeight || window.innerHeight || 740;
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
    if (resizeObserver && mountEl) {
      resizeObserver.observe(mountEl);
    }
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', onOrientationResize);

    // Animation loop (paced with afterDraw on software WebGL)
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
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
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const currentPose = poseRef.current;

      // 1. Camera preset damping
      if (cameraTransitionRef.current.active) {
        _targetCamPos.set(...cameraTransitionRef.current.pos);
        _targetLookAt.set(...cameraTransitionRef.current.target);
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          _targetCamPos.x,
          6,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          _targetCamPos.y,
          6,
          delta
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          _targetCamPos.z,
          6,
          delta
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          _targetLookAt.x,
          6,
          delta
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          _targetLookAt.y,
          6,
          delta
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          _targetLookAt.z,
          6,
          delta
        );
        if (
          camera.position.distanceTo(_targetCamPos) < 0.02 &&
          controls.target.distanceTo(_targetLookAt) < 0.02
        ) {
          cameraTransitionRef.current.active = false;
        }
      }

      controls.update();

      // 2. Character Kinematics (Roblox Chibi Poses)
      // Base gentle breathing & floating hand
      nubelle.floatingHandGroup.position.y = 0.86 + Math.sin(t * 2.6) * 0.06;
      nubelle.floatingHandGroup.rotation.z = Math.sin(t * 2.0) * 0.1;
      nubelle.tailGroup.rotation.y = Math.sin(t * 2.8) * 0.14;
      nubelle.tailGroup.rotation.z = Math.cos(t * 2.2) * 0.05;
      nubelle.starAccessory.rotation.z = Math.sin(t * 1.9) * 0.06;
      nubelle.cloudAccessory.position.y = 0.14 + Math.cos(t * 2.1) * 0.025;

      if (currentPose === 'idle') {
        nubelle.bodyGroup.position.y = THREE.MathUtils.damp(
          nubelle.bodyGroup.position.y,
          Math.sin(t * 2.1) * 0.02,
          8,
          delta
        );
        nubelle.root.rotation.y = THREE.MathUtils.damp(
          nubelle.root.rotation.y,
          Math.sin(t * 0.9) * 0.12,
          5,
          delta
        );
        nubelle.headGroup.rotation.z = Math.sin(t * 1.6) * 0.045;
        nubelle.rightArmGroup.rotation.z = 0.28 + Math.sin(t * 2.1) * 0.04;
        nubelle.leftArmGroup.rotation.z = Math.sin(t * 2.1) * 0.05;
        nubelle.leftLegGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.leftLegGroup.rotation.x,
          0,
          8,
          delta
        );
        nubelle.rightLegGroup.rotation.x = THREE.MathUtils.damp(
          nubelle.rightLegGroup.rotation.x,
          0,
          8,
          delta
        );
      } else if (currentPose === 'wave') {
        nubelle.bodyGroup.position.y = Math.abs(Math.sin(t * 3.2)) * 0.04;
        nubelle.root.rotation.y = THREE.MathUtils.damp(
          nubelle.root.rotation.y,
          0.18,
          6,
          delta
        );
        nubelle.headGroup.rotation.z = Math.sin(t * 4.5) * 0.08;
        nubelle.floatingHandGroup.position.y = 1.25 + Math.sin(t * 7.5) * 0.14;
        nubelle.rightArmGroup.rotation.z = 0.45 + Math.sin(t * 7.5) * 0.28;
        nubelle.leftArmGroup.rotation.z = 0.2 + Math.cos(t * 7.5) * 0.15;
      } else if (currentPose === 'jump') {
        const hop = Math.abs(Math.sin(t * 5.0));
        nubelle.bodyGroup.position.y = hop * 0.34;
        nubelle.leftLegGroup.rotation.x = -hop * 0.32;
        nubelle.rightLegGroup.rotation.x = hop * 0.28;
        nubelle.rightArmGroup.rotation.z = 0.45 + hop * 0.45;
        nubelle.headGroup.rotation.z = Math.sin(t * 5.0) * 0.08;
        nubelle.tailGroup.rotation.y = Math.sin(t * 8.0) * 0.28;
      } else if (currentPose === 'spin') {
        nubelle.root.rotation.y += delta * 1.4;
        nubelle.bodyGroup.position.y = Math.sin(t * 2.5) * 0.03;
      }

      // 3. Rainbow Star Aura visibility & orbital sparkle
      starInstMesh.visible = auraRef.current;
      if (auraRef.current) {
        nubelle.starEmissiveMat.emissiveIntensity = 0.28 + Math.sin(t * 3.5) * 0.14;
        for (let i = 0; i < starCount; i++) {
          const m = starOrbitMeta[i];
          const ang = m.angle + t * m.speed;
          const pulse = Math.max(0, Math.sin(t * 2.3 + m.phase));
          _dummy.position.set(
            Math.cos(ang) * m.radius,
            m.yBase + Math.sin(t * 1.8 + m.phase) * 0.18,
            Math.sin(ang) * m.radius
          );
          _dummy.rotation.set(0, -ang, t * 1.6 + m.phase);
          _dummy.scale.setScalar(0.35 + pulse * 0.9);
          _dummy.updateMatrix();
          starInstMesh.setMatrixAt(i, _dummy.matrix);
        }
        starInstMesh.instanceMatrix.needsUpdate = true;
      } else {
        nubelle.starEmissiveMat.emissiveIntensity = 0.15;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', onOrientationResize);
      window.clearTimeout(orientationTimerId);
      resizeObserver?.disconnect();
      controls.removeEventListener('start', cancelCameraTransition);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        handleContextRestored
      );
      nubelle.dispose();
      starGeo.dispose();
      starInstMat.dispose();
      pedestalGeo.dispose();
      pedestalMat.dispose();
      pedestalRimGeo.dispose();
      pedestalRimMat.dispose();
      contactPlane.geometry.dispose();
      (contactPlane.material as THREE.Material).dispose();
      contactTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    };
  }, []);

  const selectCameraPreset = (preset: CameraPreset) => {
    retroAudio.playClick(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 12);
    setCameraPreset(preset);
    cameraTransitionRef.current = {
      active: true,
      pos: CAMERA_PRESETS[preset].pos,
      target: CAMERA_PRESETS[preset].target,
    };
  };

  const selectPose = (nextPose: PoseMode) => {
    retroAudio.playClick(sfxEnabled, volume);
    triggerAndroidHaptic(hapticsEnabled, 14);
    setPose(nextPose);
  };

  const isEs = language === 'es';

  return (
    <div className="relative w-full h-full bg-[#ffe9f5] overflow-hidden select-none">
      {/* Isolated WebGL canvas mount */}
      <div
        ref={canvasMountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#ffe9f5] p-6 text-center">
          <p className="font-pixel text-lg text-[#d96c98]">
            {isEs ? 'Recargando vista 3D...' : 'Restoring 3D view...'}
          </p>
        </div>
      )}

      {/* Minimal Top Bar: Back + Nubelle Nameplate (solid/translucent RGBA, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            retroAudio.playBack(sfxEnabled, volume);
            triggerAndroidHaptic(hapticsEnabled, 12);
            onBack();
          }}
          className="pointer-events-auto min-h-[44px] px-3.5 bg-[#fff9fc]/95 hover:bg-white border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)] flex items-center gap-1.5 font-pixel text-sm text-[#d96c98] active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#d96c98]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isEs ? 'Inicio' : 'Home'}</span>
        </button>

        <div className="pointer-events-auto px-3.5 py-2 bg-[#fff9fc]/95 border-2 border-[#e68cb0] shadow-[3px_3px_0_rgba(227,131,173,0.45)]">
          <span className="font-pixel text-base text-[#d96c98] tracking-wide">
            Nubelle
          </span>
        </div>
      </div>

      {/* Collapsible Bottom Control Dock (Zero Center Viewport Occlusion) */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-col items-center">
        <button
          type="button"
          onClick={() => {
            retroAudio.playClick(sfxEnabled, volume);
            setDockCollapsed((prev) => !prev);
          }}
          aria-expanded={!dockCollapsed}
          className="pointer-events-auto min-h-[34px] px-3 bg-[#fff9fc]/95 border-2 border-b-0 border-[#e68cb0] font-pixel text-xs text-[#d96c98] flex items-center gap-1 hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-[#d96c98]"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>{isEs ? 'Controles' : 'Controls'}</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>{isEs ? 'Ocultar' : 'Hide'}</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-full bg-[#fff9fc]/95 border-2 border-[#e68cb0] shadow-[4px_4px_0_rgba(227,131,173,0.4)] p-2.5 space-y-2">
            {/* Row 1: Roblox Animations */}
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'idle', label: 'Idle' },
                  { id: 'wave', label: isEs ? 'Saludo' : 'Wave' },
                  { id: 'jump', label: isEs ? 'Salto' : 'Jump' },
                  { id: 'spin', label: isEs ? 'Girar' : 'Spin' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectPose(item.id)}
                  className={`min-h-[40px] px-2 font-pixel text-xs border-2 transition-colors whitespace-nowrap ${
                    pose === item.id
                      ? 'bg-[#f6b3ce] border-[#df78a3] text-white'
                      : 'bg-[#fdebf2] border-[#eab8cd] text-[#c85e8c] hover:bg-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Row 2: Camera Presets + Rainbow Stars Aura */}
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'front', label: isEs ? 'Frente' : 'Front' },
                  { id: 'profile', label: isEs ? 'Perfil' : 'Angle' },
                  { id: 'head', label: isEs ? 'Rostro' : 'Face' },
                ] as const
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => selectCameraPreset(cam.id)}
                  className={`min-h-[40px] px-2 font-pixel text-xs border-2 transition-colors whitespace-nowrap ${
                    cameraPreset === cam.id
                      ? 'bg-[#b3dbff] border-[#78b8f0] text-white'
                      : 'bg-[#f2f8ff] border-[#cbe4fb] text-[#5e96c7] hover:bg-white'
                  }`}
                >
                  {cam.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  retroAudio.playHeart(sfxEnabled, volume);
                  triggerAndroidHaptic(hapticsEnabled, 14);
                  setRainbowAura((prev) => !prev);
                }}
                aria-pressed={rainbowAura}
                className={`min-h-[40px] px-2 font-pixel text-xs border-2 flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                  rainbowAura
                    ? 'bg-[#ffe678] border-[#e6be3a] text-[#9b6c0c]'
                    : 'bg-[#fdf8e3] border-[#eedda2] text-[#a38b4e]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>3D ★</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
