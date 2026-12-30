import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import type { AdaptiveRendererHandle } from './createAdaptiveRenderer';

/**
 * Pipeline recomendado para optimizar modelos de Meshy.ai (.glb) en Snapdragon 865 (Adreno 650):
 *   1. En Blender (gratis): Decimate -> 4,000–9,000 tris (personajes) / 500–2,000 tris (props).
 *      Texturas máximo 1024x1024 (512x512 para objetos chicos). Origen en el suelo (Y=0).
 *   2. En consola (gratis con Node.js):
 *      npx @gltf-transform/cli optimize entrada.glb salida.glb \
 *        --compress draco --texture-compress etc1s --texture-size 1024
 *      (o --texture-compress uastc para personajes/caras con mejor nitidez).
 *   3. Guarda salida.glb en public/assets/models/ y cárgala con loadMeshyModel().
 */

export interface LoadedMeshyAsset {
  root: THREE.Group;
  model: THREE.Group;
  animations: THREE.AnimationClip[];
  mixer: THREE.AnimationMixer | null;
  dispose: () => void;
}

export interface LoadMeshyOptions {
  /** Final desired height in world units (automatically rescales the model). */
  targetHeight?: number;
  /** Align bounding-box bottom-center to (0, 0, 0) so the model sits flush on the floor. */
  groundToFloor?: boolean;
  /** Optional Y rotation offset (in radians) to orient Meshy forward axis with the game. */
  rotationY?: number;
  /** Cast shadows (keep false on small props for lower Adreno thermal load). */
  castShadow?: boolean;
  /** Receive shadows on mesh surfaces. */
  receiveShadow?: boolean;
  /** Override decoder paths for fully offline Capacitor APK bundles. */
  dracoDecoderPath?: string;
  ktx2TranscoderPath?: string;
  onProgress?: (percent: number) => void;
}

const DEFAULT_DRACO_PATH = 'https://www.gstatic.com/draco/versioned/decoders/1.5.6/';
const DEFAULT_KTX2_PATH = 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/basis/';

let sharedDraco: DRACOLoader | null = null;
let sharedKtx2: KTX2Loader | null = null;
let sharedKtx2ConfiguredFor: object | null = null;

function getOrCreateGltfLoader(
  rendererHandle: AdaptiveRendererHandle,
  dracoPath = DEFAULT_DRACO_PATH,
  ktx2Path = DEFAULT_KTX2_PATH
): GLTFLoader {
  const loader = new GLTFLoader();

  if (!sharedDraco) {
    sharedDraco = new DRACOLoader();
    sharedDraco.setDecoderPath(dracoPath);
  }
  loader.setDRACOLoader(sharedDraco);

  if (!sharedKtx2) {
    sharedKtx2 = new KTX2Loader();
    sharedKtx2.setTranscoderPath(ktx2Path);
  }
  if (rendererHandle.isReady() && sharedKtx2ConfiguredFor !== rendererHandle.rawRenderer) {
    try {
      sharedKtx2.detectSupport(rendererHandle.rawRenderer);
      sharedKtx2ConfiguredFor = rendererHandle.rawRenderer;
    } catch {
      // KTX2 detection falls back gracefully if WebGPU/WebGL extensions aren't ready yet
    }
  }
  loader.setKTX2Loader(sharedKtx2);

  return loader;
}

/**
 * Loads an optimized Meshy.ai `.glb` model with Draco mesh decoding and KTX2 (ASTC/ETC2)
 * GPU-compressed textures. Automatically grounds the pivot at y = 0 and exposes a safe dispose().
 */
export async function loadMeshyModel(
  url: string,
  rendererHandle: AdaptiveRendererHandle,
  options: LoadMeshyOptions = {}
): Promise<LoadedMeshyAsset> {
  const loader = getOrCreateGltfLoader(
    rendererHandle,
    options.dracoDecoderPath,
    options.ktx2TranscoderPath
  );

  const gltf: GLTF = await new Promise((resolve, reject) => {
    loader.load(
      url,
      (data) => resolve(data),
      (evt) => {
        if (options.onProgress && evt.total > 0) {
          options.onProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
        }
      },
      (err) => reject(err)
    );
  });

  const root = new THREE.Group();
  const model = gltf.scene;
  const maxAniso = rendererHandle.getMaxAnisotropy();

  model.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = Boolean(options.castShadow);
    mesh.receiveShadow = Boolean(options.receiveShadow ?? true);

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i] as THREE.MeshStandardMaterial;
      if (m.map) {
        m.map.colorSpace = THREE.SRGBColorSpace;
        m.map.anisotropy = Math.max(1, maxAniso);
      }
      if (m.normalMap) m.normalMap.anisotropy = Math.max(1, maxAniso);
      if (m.roughnessMap) m.roughnessMap.anisotropy = Math.max(1, maxAniso);
      if (m.metalnessMap) m.metalnessMap.anisotropy = Math.max(1, maxAniso);
    }
  });

  if (options.rotationY) {
    model.rotation.y = options.rotationY;
  }

  // Normalize height & ground bottom-center pivot cleanly at y = 0
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  if (options.targetHeight && size.y > 0.001) {
    const scale = options.targetHeight / size.y;
    model.scale.multiplyScalar(scale);
    box.setFromObject(model);
    box.getCenter(center);
  }

  if (options.groundToFloor !== false) {
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= box.min.y;
  }

  root.add(model);

  const mixer =
    gltf.animations && gltf.animations.length > 0
      ? new THREE.AnimationMixer(model)
      : null;

  const dispose = () => {
    if (mixer) mixer.stopAllAction();
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (let i = 0; i < mats.length; i++) {
        const mat = mats[i] as THREE.MeshStandardMaterial;
        mat.map?.dispose();
        mat.normalMap?.dispose();
        mat.roughnessMap?.dispose();
        mat.metalnessMap?.dispose();
        mat.emissiveMap?.dispose();
        mat.aoMap?.dispose();
        mat.dispose();
      }
    });
  };

  return {
    root,
    model,
    animations: gltf.animations || [],
    mixer,
    dispose,
  };
}
