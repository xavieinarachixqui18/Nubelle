import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import {
  buildThemedHeadAccessories,
  NubelleAccessoryId,
  NubelleRig,
} from './buildNubelleModel';

export const INARA_MODEL_URL = '/assets/models/inara.glb';
const INARA_TARGET_HEIGHT = 2.48; // Matches Nubelle/Perrito scale (x0.84 in world => ~2.08u)

interface CachedInaraTemplate {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
  scale: number;
  centerX: number;
  centerZ: number;
  minY: number;
}

let cachedTemplatePromise: Promise<CachedInaraTemplate> | null = null;

function createSoftSkinWeights(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const cloned = geo.clone();
  const pos = cloned.attributes.position as THREE.BufferAttribute;
  const count = pos.count;

  const skinIndices = new Uint16Array(count * 4);
  const skinWeights = new Float32Array(count * 4);

  // Bone indices:
  // 0 = hips (root waist/lower torso)
  // 1 = spine (upper torso / chest)
  // 2 = head (head / hair / bow)
  // 3 = leftFoot (lower-left skirt & foot)
  // 4 = rightFoot (lower-right skirt & foot)
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // Normalized inara.glb runs 0.0 (feet) .. 1.0 (top of head)

    // Soft continuous weights across the whole figure (zero triangle tearing!)
    const footFactor = 1.0 - smoothstep(0.06, 0.34, y);
    const leftSide = smoothstep(-0.08, 0.08, -x);
    const rightSide = 1.0 - leftSide;

    const headFactor = smoothstep(0.56, 0.74, y);
    const spineFactor = smoothstep(0.32, 0.56, y) * (1.0 - headFactor);

    let wL = footFactor * leftSide;
    let wR = footFactor * rightSide;
    let wHead = headFactor;
    let wSpine = spineFactor;
    let wHips = Math.max(0, 1.0 - (wL + wR + wHead + wSpine));

    const sum = wHips + wSpine + wHead + wL + wR || 1;
    wHips /= sum;
    wSpine /= sum;
    wHead /= sum;
    wL /= sum;
    wR /= sum;

    // Pick top 4 weights (guarantees strictly normalized 4-bone influence)
    const pairs: Array<[number, number]> = [
      [0, wHips],
      [1, wSpine],
      [2, wHead],
      [3, wL],
      [4, wR],
    ].sort((a, b) => b[1] - a[1]) as Array<[number, number]>;

    const topSum = pairs[0][1] + pairs[1][1] + pairs[2][1] + pairs[3][1] || 1;
    const base = i * 4;
    skinIndices[base] = pairs[0][0];
    skinIndices[base + 1] = pairs[1][0];
    skinIndices[base + 2] = pairs[2][0];
    skinIndices[base + 3] = pairs[3][0];

    skinWeights[base] = pairs[0][1] / topSum;
    skinWeights[base + 1] = pairs[1][1] / topSum;
    skinWeights[base + 2] = pairs[2][1] / topSum;
    skinWeights[base + 3] = pairs[3][1] / topSum;
  }

  cloned.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  cloned.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  return cloned;
}

function loadInaraTemplate(maxAnisotropy: number): Promise<CachedInaraTemplate> {
  if (cachedTemplatePromise) return cachedTemplatePromise;

  cachedTemplatePromise = new Promise<CachedInaraTemplate>((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      INARA_MODEL_URL,
      (gltf: GLTF) => {
        let foundMesh: THREE.Mesh | null = null;
        gltf.scene.traverse((obj) => {
          if (!foundMesh && (obj as THREE.Mesh).isMesh) {
            foundMesh = obj as THREE.Mesh;
          }
        });
        if (!foundMesh) {
          reject(new Error('No mesh found inside inara.glb'));
          return;
        }
        const srcMesh = foundMesh as THREE.Mesh;
        const rawGeo = srcMesh.geometry;
        rawGeo.computeBoundingBox();
        const bb = rawGeo.boundingBox!;
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        bb.getSize(size);
        bb.getCenter(center);
        const scale = size.y > 0.001 ? INARA_TARGET_HEIGHT / size.y : 2.48;

        const skinnedGeo = createSoftSkinWeights(rawGeo);
        rawGeo.dispose();

        const srcMat = (
          Array.isArray(srcMesh.material) ? srcMesh.material[0] : srcMesh.material
        ) as THREE.MeshStandardMaterial;

        const mat = srcMat.clone();
        mat.roughness = 0.78;
        mat.metalness = 0.0;
        const aniso = Math.max(1, Math.min(4, maxAnisotropy));
        if (mat.map) {
          mat.map.colorSpace = THREE.SRGBColorSpace;
          mat.map.anisotropy = aniso;
          mat.map.needsUpdate = true;
        }
        if (mat.normalMap) {
          mat.normalMap.anisotropy = aniso;
        }
        mat.needsUpdate = true;

        resolve({
          geometry: skinnedGeo,
          material: mat,
          scale,
          centerX: center.x,
          centerZ: center.z,
          minY: bb.min.y,
        });
      },
      undefined,
      (err) => {
        cachedTemplatePromise = null;
        reject(err);
      }
    );
  });

  return cachedTemplatePromise;
}

/**
 * Builds the playable "Inara" character rig using the user's optimized GitHub `.glb`
 * model with a smooth 5-bone procedural skeleton delivering expressive idle, walk,
 * run, and jump animations (with landing squash-and-stretch) on WebGPU/Vulkan & WebGL 2.
 */
export function buildInaraModel(maxAnisotropy = 4): NubelleRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  const leftArmGroup = new THREE.Group();
  const rightArmGroup = new THREE.Group();
  const floatingHandGroup = new THREE.Group();
  const leftLegGroup = new THREE.Group();
  const rightLegGroup = new THREE.Group();
  const tailGroup = new THREE.Group();
  const starAccessory = new THREE.Group();
  const cloudAccessory = new THREE.Group();

  // Invisible anchor groups kept compatible with NubelleRig & accessories
  headGroup.position.set(0, 1.98, 0);
  bodyGroup.add(headGroup, leftArmGroup, rightArmGroup, floatingHandGroup, tailGroup, cloudAccessory);
  root.add(bodyGroup, leftLegGroup, rightLegGroup, starAccessory);

  const starEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xffa630,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
  });

  const localGeos: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [starEmissiveMat, cloudMat];
  const localTexs: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    localGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    localTexs.push(t);
    return t;
  };

  // Lightweight temporary placeholder silhouette while the cached .glb finishes decoding
  const placeholderMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc98249,
      roughness: 0.8,
    })
  );
  const placeholderGeo = trackGeo(new THREE.CapsuleGeometry(0.42, 1.25, 6, 12));
  const placeholder = new THREE.Mesh(placeholderGeo, placeholderMat);
  placeholder.position.y = 1.05;
  placeholder.castShadow = true;
  bodyGroup.add(placeholder);

  // Accessory slots on head (full Record<NubelleAccessoryId, THREE.Group>)
  const themedHeadAccessories = buildThemedHeadAccessories({
    headGroup,
    headTopY: 0.36,
    maxAnisotropy,
    trackGeo,
    trackMat,
    trackTex,
  });
  const makeHiddenSlot = () => {
    const g = new THREE.Group();
    g.visible = false;
    return g;
  };
  const accessories: Record<NubelleAccessoryId, THREE.Group> = {
    starWand: makeHiddenSlot(),
    heartGlasses: makeHiddenSlot(),
    cloudBackpack: makeHiddenSlot(),
    tomatoRainbowBackpack: makeHiddenSlot(),
    rainbowWings: makeHiddenSlot(),
    starCrown: makeHiddenSlot(),
    ...themedHeadAccessories,
  };
  const setAccessories = (equipped: Partial<Record<NubelleAccessoryId, boolean>>) => {
    (Object.keys(accessories) as NubelleAccessoryId[]).forEach((k) => {
      if (accessories[k]) {
        accessories[k].visible = Boolean(equipped[k]);
      }
    });
  };
  setAccessories({});

  // Procedural skeleton pivot group (active once inara.glb loads)
  const animRoot = new THREE.Group();
  bodyGroup.add(animRoot);

  let disposed = false;
  let hipsBone: THREE.Bone | null = null;
  let spineBone: THREE.Bone | null = null;
  let headBone: THREE.Bone | null = null;
  let leftFootBone: THREE.Bone | null = null;
  let rightFootBone: THREE.Bone | null = null;
  let inaraMat: THREE.MeshStandardMaterial | null = null;
  let skinnedMesh: THREE.SkinnedMesh | null = null;
  let skeleton: THREE.Skeleton | null = null;
  let baseModelScale = 1;
  const baseColor = new THREE.Color(0xffffff);
  const baseEmissive = new THREE.Color(0x000000);
  const tmpRainbowColor = new THREE.Color();
  const tmpRainbowEmissive = new THREE.Color();

  void loadInaraTemplate(maxAnisotropy)
    .then((tpl) => {
      if (disposed) return;

      // Create 5-bone humanoid/chibi rig matching normalized 0..1 geometry space
      const hips = new THREE.Bone();
      hips.name = 'inara_hips';
      hips.position.set(0, 0.30, 0);

      const spine = new THREE.Bone();
      spine.name = 'inara_spine';
      spine.position.set(0, 0.22, 0); // World Y = 0.52

      const head = new THREE.Bone();
      head.name = 'inara_head';
      head.position.set(0, 0.16, 0); // World Y = 0.68

      const leftFoot = new THREE.Bone();
      leftFoot.name = 'inara_left_foot';
      leftFoot.position.set(-0.08, -0.18, 0); // World Y = 0.12

      const rightFoot = new THREE.Bone();
      rightFoot.name = 'inara_right_foot';
      rightFoot.position.set(0.08, -0.18, 0); // World Y = 0.12

      hips.add(spine);
      spine.add(head);
      hips.add(leftFoot);
      hips.add(rightFoot);

      const skel = new THREE.Skeleton([hips, spine, head, leftFoot, rightFoot]);
      const mat = tpl.material.clone();
      baseColor.copy(mat.color);
      baseEmissive.copy(mat.emissive);
      localMats.push(mat);

      const geo = tpl.geometry.clone();
      localGeos.push(geo);

      const mesh = new THREE.SkinnedMesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      // Align mesh center to X=0, Z=0, feet flush at Y=0 inside normalized bone space
      mesh.position.set(-tpl.centerX, -tpl.minY, -tpl.centerZ);
      mesh.add(hips);
      animRoot.add(mesh);
      baseModelScale = tpl.scale;
      animRoot.scale.setScalar(baseModelScale);
      animRoot.updateMatrixWorld(true);
      mesh.bind(skel);

      placeholder.visible = false;

      hipsBone = hips;
      spineBone = spine;
      headBone = head;
      leftFootBone = leftFoot;
      rightFootBone = rightFoot;
      inaraMat = mat;
      skinnedMesh = mesh;
      skeleton = skel;
    })
    .catch(() => {
      // Keep warm gingerbread fallback silhouette visible if .glb fails to load
    });

  // Real-time locomotion tracking for crisp Idle / Walk / Run / Jump transitions
  let hasPrevPos = false;
  let prevX = 0;
  let prevY = 0;
  let prevZ = 0;
  let smoothSpeed = 0;
  let walkPhase = 0;
  let wasAirborne = false;
  let landSquash = 0;
  let landSquashVel = 0;
  let scaleX = 1;
  let scaleY = 1;
  let scaleZ = 1;

  const updatePhysics = (dtRaw: number, elapsedSec: number, speedHint = 0) => {
    const dt = Math.min(Math.max(dtRaw, 0.001), 0.06);

    // Measure actual displacement so animations adapt accurately to walk vs run vs jump
    let horizSpeed = 0;
    let vertVel = 0;
    const rx = root.position.x;
    const ry = root.position.y;
    const rz = root.position.z;

    if (hasPrevPos) {
      const dx = rx - prevX;
      const dy = ry - prevY;
      const dz = rz - prevZ;
      const dist = Math.hypot(dx, dz);
      // Ignore teleports/respawns
      if (dist < 4.5 && Math.abs(dy) < 5.0) {
        horizSpeed = dist / dt;
        vertVel = dy / dt;
      }
    }
    prevX = rx;
    prevY = ry;
    prevZ = rz;
    hasPrevPos = true;

    const hintSpeed = speedHint > 0.7 ? 7.8 : speedHint > 0.08 ? 3.2 : 0;
    const targetSpeed = Math.max(horizSpeed, hintSpeed);
    smoothSpeed = THREE.MathUtils.damp(smoothSpeed, targetSpeed, 10, dt);

    const isAirborne = ry > 0.11 || Math.abs(vertVel) > 1.35;
    if (wasAirborne && !isAirborne) {
      // Trigger lively landing cushion squash!
      landSquash = -0.18;
      landSquashVel = 0;
    }
    wasAirborne = isAirborne;

    // Spring-damper recovery for landing squash
    const springF = -140 * landSquash - 16 * landSquashVel;
    landSquashVel += springF * dt;
    landSquash += landSquashVel * dt;

    // Blend factors: 0 = idle, 1 = full walk, runBlend = 0..1 above walk speed
    const walkBlend = Math.min(1, smoothSpeed / 2.2);
    const runBlend = Math.max(0, Math.min(1, (smoothSpeed - 3.6) / 3.8));

    // Advance stride phase faster when running
    const strideFreq = THREE.MathUtils.lerp(7.5, 13.8, runBlend);
    if (walkBlend > 0.05 && !isAirborne) {
      walkPhase += dt * strideFreq * (0.45 + 0.55 * walkBlend);
    }

    const s = Math.sin(walkPhase);
    const c = Math.cos(walkPhase);
    const absS = Math.abs(s);

    // Target body squash/stretch & pose angles
    let targetScaleY = 1 + landSquash;
    let targetScaleXZ = 1 - landSquash * 0.62;
    let animY = 0;
    let hipsPitch = 0;
    let hipsRoll = 0;
    let hipsYaw = 0;
    let spinePitch = 0;
    let spineYaw = 0;
    let headPitch = 0;
    let headRoll = 0;
    let headYaw = 0;
    let lFootY = 0;
    let lFootZ = 0;
    let lFootPitch = 0;
    let rFootY = 0;
    let rFootZ = 0;
    let rFootPitch = 0;

    if (isAirborne) {
      // Joyful Jump animation (stretch on takeoff, tuck mid-air, lean forward landing)
      const upRatio = Math.max(-1, Math.min(1, vertVel / 8.5));
      targetScaleY = (upRatio > 0 ? 1.13 : 0.96) + landSquash;
      targetScaleXZ = (upRatio > 0 ? 0.92 : 1.03) - landSquash * 0.6;
      hipsPitch = upRatio > 0 ? -0.14 * upRatio : 0.22 * -upRatio;
      hipsRoll = Math.sin(elapsedSec * 9.0) * 0.06;
      spinePitch = -0.06 * upRatio;
      headPitch = upRatio > 0 ? -0.18 : 0.14;
      // Tuck & flutter feet gently in mid-air
      lFootY = 0.065 + Math.sin(elapsedSec * 14) * 0.02;
      rFootY = 0.045 - Math.sin(elapsedSec * 14) * 0.02;
      lFootZ = 0.055;
      rFootZ = -0.045;
      lFootPitch = -0.35;
      rFootPitch = 0.28;
    } else if (walkBlend > 0.05) {
      // Walk & Run locomotion cycle
      const bounceAmp = THREE.MathUtils.lerp(0.032, 0.078, runBlend) * walkBlend;
      animY = absS * bounceAmp;

      // Subtle step squash on ground contact
      const stepSquash = (1 - absS) * (0.04 + 0.06 * runBlend) * walkBlend;
      targetScaleY -= stepSquash;
      targetScaleXZ += stepSquash * 0.55;

      // Forward lean (gentle walk lean vs sporty sprint lean)
      hipsPitch = THREE.MathUtils.lerp(0.09, 0.22, runBlend) * walkBlend;
      // Cheerful side-to-side waddle roll & hip twist
      hipsRoll = s * THREE.MathUtils.lerp(0.085, 0.145, runBlend) * walkBlend;
      hipsYaw = c * THREE.MathUtils.lerp(0.07, 0.15, runBlend) * walkBlend;

      // Spine counter-twist + energetic forward pump
      spinePitch = THREE.MathUtils.lerp(0.04, 0.11, runBlend) * walkBlend + absS * 0.03;
      spineYaw = -hipsYaw * 1.15;

      // Head bobs joyfully & stays looking ahead
      headPitch = -hipsPitch * 0.45 + Math.sin(walkPhase * 2) * 0.045 * walkBlend;
      headRoll = -hipsRoll * 0.55;
      headYaw = -c * 0.05 * walkBlend;

      // Alternating stride swing on feet / lower dress (smoothly weighted, zero tearing)
      const strideZ = THREE.MathUtils.lerp(0.065, 0.125, runBlend) * walkBlend;
      const strideLift = THREE.MathUtils.lerp(0.045, 0.095, runBlend) * walkBlend;
      const footSwing = THREE.MathUtils.lerp(0.32, 0.62, runBlend) * walkBlend;

      lFootZ = s * strideZ;
      lFootY = Math.max(0, s) * strideLift;
      lFootPitch = -s * footSwing;

      rFootZ = -s * strideZ;
      rFootY = Math.max(0, -s) * strideLift;
      rFootPitch = s * footSwing;
    } else {
      // Cozy breathing Idle animation
      const breath = Math.sin(elapsedSec * 2.4);
      targetScaleY += breath * 0.018;
      targetScaleXZ -= breath * 0.011;
      hipsRoll = Math.sin(elapsedSec * 1.35) * 0.025;
      headRoll = Math.sin(elapsedSec * 1.7 + 0.6) * 0.055;
      headPitch = Math.sin(elapsedSec * 1.1) * 0.03;
      headYaw = Math.sin(elapsedSec * 0.9) * 0.08;
    }

    scaleY = THREE.MathUtils.damp(scaleY, targetScaleY, 16, dt);
    const sxz = THREE.MathUtils.damp(scaleX, targetScaleXZ, 16, dt);
    scaleX = sxz;
    scaleZ = sxz;

    animRoot.position.y = animY * baseModelScale;
    animRoot.scale.set(
      baseModelScale * scaleX,
      baseModelScale * scaleY,
      baseModelScale * scaleZ
    );

    if (hipsBone && spineBone && headBone && leftFootBone && rightFootBone) {
      hipsBone.rotation.set(hipsPitch, hipsYaw, hipsRoll);
      spineBone.rotation.set(spinePitch, spineYaw, 0);
      headBone.rotation.set(headPitch, headYaw, headRoll);

      leftFootBone.position.set(-0.08, -0.18 + lFootY, lFootZ);
      leftFootBone.rotation.set(lFootPitch, 0, 0);

      rightFootBone.position.set(0.08, -0.18 + rFootY, rFootZ);
      rightFootBone.rotation.set(rFootPitch, 0, 0);
    } else {
      // Fallback placeholder motion while decoding
      placeholder.position.y = 1.05 + animY;
      placeholder.scale.set(scaleX, scaleY, scaleZ);
      placeholder.rotation.set(hipsPitch, hipsYaw, hipsRoll);
    }
  };

  const setRainbowHue = (intensity: number, phase: number) => {
    if (!inaraMat) return;
    const strength = THREE.MathUtils.clamp(intensity, 0, 1);
    if (strength <= 0.01) {
      inaraMat.color.copy(baseColor);
      inaraMat.emissive.copy(baseEmissive);
      inaraMat.emissiveIntensity = 0;
      return;
    }
    const hue = ((phase * 0.35) % 1 + 1) % 1;
    tmpRainbowColor.setHSL(hue, 0.9, 0.65);
    tmpRainbowEmissive.setHSL((hue + 0.1) % 1, 0.92, 0.45);
    inaraMat.color.copy(baseColor).lerp(tmpRainbowColor, strength * 0.65);
    inaraMat.emissive.copy(baseEmissive).lerp(tmpRainbowEmissive, strength * 0.6);
    inaraMat.emissiveIntensity = 0.4 * strength;
  };

  return {
    root,
    bodyGroup,
    headGroup,
    leftArmGroup,
    rightArmGroup,
    floatingHandGroup,
    leftLegGroup,
    rightLegGroup,
    tailGroup,
    starAccessory,
    cloudAccessory,
    starEmissiveMat,
    cloudMat,
    accessories,
    setAccessories,
    setRainbowHue,
    updatePhysics,
    dispose: () => {
      disposed = true;
      skeleton?.dispose();
      if (skinnedMesh) {
        animRoot.remove(skinnedMesh);
      }
      localGeos.forEach((g) => g.dispose());
      localMats.forEach((m) => m.dispose());
      localTexs.forEach((t) => t.dispose());
    },
  };
}
