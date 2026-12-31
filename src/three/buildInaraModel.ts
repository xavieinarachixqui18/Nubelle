import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import {
  buildThemedHeadAccessories,
  createStarGeometry,
  NubelleAccessoryId,
  NubelleRig,
} from './buildNubelleModel';

export const INARA_MODEL_URL = '/assets/models/inara.glb';
// +20% larger than 3.10 => 3.72 units (world height x0.84 ≈ 3.12u)
const INARA_TARGET_HEIGHT = 3.72;
// Normalized shoe sole thickness lifted beneath mesh feet so soles sit flush at y = 0.000
const SHOE_SOLE_LIFT = 0.048;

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
  // 0 = hips (waist/skirt center)
  // 1 = spine (upper torso / chest)
  // 2 = head (head / dark hair / bow)
  // 3 = leftFoot (lower-left ankle & shoe)
  // 4 = rightFoot (lower-right ankle & shoe)
  // 5 = leftArm (left sleeve / hand swinging outward)
  // 6 = rightArm (right sleeve / hand swinging outward)
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // Normalized inara.glb runs 0.0 (ankles) .. 1.0 (hair crown)

    // Smooth lower foot / leg weights (no triangle tearing)
    const footFactor = 1.0 - smoothstep(0.05, 0.24, y);
    const leftSide = smoothstep(-0.07, 0.07, -x);
    const rightSide = 1.0 - leftSide;

    // Smooth arm / hand weights along left & right outer sides of upper body
    const armBandY =
      smoothstep(0.28, 0.40, y) * (1.0 - smoothstep(0.56, 0.68, y));
    const wLArm = armBandY * smoothstep(0.14, 0.23, -x);
    const wRArm = armBandY * smoothstep(0.14, 0.23, x);

    const headFactor = smoothstep(0.58, 0.72, y);
    const spineFactor =
      smoothstep(0.32, 0.54, y) * (1.0 - headFactor) * (1.0 - Math.max(wLArm, wRArm));

    let wL = footFactor * leftSide;
    let wR = footFactor * rightSide;
    let wHead = headFactor;
    let wSpine = spineFactor;
    let wHips = Math.max(0, 1.0 - (wL + wR + wHead + wSpine + wLArm + wRArm));

    const pairs: Array<[number, number]> = [
      [0, wHips],
      [1, wSpine],
      [2, wHead],
      [3, wL],
      [4, wR],
      [5, wLArm],
      [6, wRArm],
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

        // Include added shoe sole height in total target height
        const effectiveHeight = size.y + SHOE_SOLE_LIFT;
        const scale =
          effectiveHeight > 0.001 ? INARA_TARGET_HEIGHT / effectiveHeight : INARA_TARGET_HEIGHT;

        const skinnedGeo = createSoftSkinWeights(rawGeo);
        rawGeo.dispose();

        const srcMat = (
          Array.isArray(srcMesh.material) ? srcMesh.material[0] : srcMesh.material
        ) as THREE.MeshStandardMaterial;

        const mat = srcMat.clone();
        mat.roughness = 0.72;
        mat.metalness = 0.0;
        const aniso = Math.max(2, Math.min(8, maxAnisotropy));
        if (mat.map) {
          mat.map.colorSpace = THREE.SRGBColorSpace;
          mat.map.anisotropy = aniso;
          mat.map.magFilter = THREE.LinearFilter;
          mat.map.minFilter = THREE.LinearMipmapLinearFilter;
          mat.map.generateMipmaps = true;
          mat.map.needsUpdate = true;
        }
        if (mat.normalMap) {
          mat.normalMap.anisotropy = aniso;
          mat.normalScale.set(0.65, 0.65);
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
 * Creates a sculpted cute Mary-Jane shoe + white ankle sock matching Inara's dress.
 * Local bottom of the sole sits EXACTLY at y = 0.000 so her feet collide flush with the ground.
 */
function buildInaraShoeFoot(
  sideSign: -1 | 1,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const g = new THREE.Group();

  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe3b38c, roughness: 0.68 }));
  const sockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8f2, roughness: 0.75 }));
  const shoeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7d3a1f, roughness: 0.42, metalness: 0.06 }));
  const strapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe63950, roughness: 0.45 }));
  const soleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff1e2, roughness: 0.8 }));

  // Flat grounded rubber sole (bottom at exact y = 0.000)
  const sole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.018, 0.118)), soleMat);
  sole.position.set(0, 0.009, 0.018);
  sole.castShadow = true;
  sole.receiveShadow = true;
  g.add(sole);

  // Rounded shoe upper (chestnut brown leather matching gingerbread dress)
  const upper = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.032, 0.048, 6, 12)), shoeMat);
  upper.rotation.x = Math.PI / 2;
  upper.scale.set(1.02, 1.0, 0.82);
  upper.position.set(0, 0.032, 0.022);
  upper.castShadow = true;
  g.add(upper);

  // Festive red-and-white Mary-Jane strap + tiny bow knot
  const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.012, 0.02)), strapMat);
  strap.position.set(0, 0.049, 0.018);
  g.add(strap);

  const buckle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.01, 8, 8)), sockMat);
  buckle.position.set(sideSign * 0.016, 0.056, 0.022);
  g.add(buckle);

  // Ruffled white ankle sock cuff connecting smoothly into the model's lower ankles
  const sock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.034, 0.031, 0.06, 12)), sockMat);
  sock.position.set(0, 0.068, -0.004);
  sock.castShadow = true;
  g.add(sock);

  const cuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.035, 0.009, 8, 14)), sockMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, 0.094, -0.004);
  g.add(cuff);

  // Tiny ankle segment rising smoothly inside the lower hem so there's never a gap
  const ankle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 10)), skinMat);
  ankle.position.set(0, 0.118, -0.004);
  g.add(ankle);

  return g;
}

/**
 * Builds the playable "Inara" character rig using the HD optimized GitHub `.glb`
 * model (+25% scale), grounded sculpted Mary-Jane feet/shoes colliding flush at y=0,
 * a smooth 7-bone procedural skeleton (real swinging arms/hands, walk/run stride,
 * jump stretch & landing squash), and accurately fitted head accessories.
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

  // Keep headGroup high enough for nameplates & status icons on +20% larger Inara
  headGroup.position.set(0, 3.3, 0);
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
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd24c,
    roughness: 0.28,
    metalness: 0.65,
  });
  const pinkMat = new THREE.MeshStandardMaterial({
    color: 0xff709e,
    roughness: 0.4,
  });

  const localGeos: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [starEmissiveMat, cloudMat, goldMat, pinkMat];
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

  // Lightweight temporary placeholder silhouette while the HD .glb finishes decoding
  const placeholderMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc98249, roughness: 0.8 })
  );
  const placeholderGeo = trackGeo(new THREE.CapsuleGeometry(0.58, 2.22, 6, 12));
  const placeholder = new THREE.Mesh(placeholderGeo, placeholderMat);
  placeholder.position.y = 1.74;
  placeholder.castShadow = true;
  bodyGroup.add(placeholder);

  // Accessories container mounted inside headBone once loaded so hats/glasses stay locked on her real head!
  const accessoryHeadMount = new THREE.Group();
  const makeHiddenSlot = () => {
    const g = new THREE.Group();
    g.visible = false;
    return g;
  };

  const themedHeadAccessories = buildThemedHeadAccessories({
    headGroup: accessoryHeadMount,
    headTopY: 0.36,
    maxAnisotropy,
    trackGeo,
    trackMat,
    trackTex,
  });

  // Fitted heart glasses right across Inara's real eyes (measured face front z ≈ +0.138)
  const heartGlasses = new THREE.Group();
  heartGlasses.position.set(0, -0.05, 0.49);
  heartGlasses.visible = false;
  const lensGeo = trackGeo(new THREE.TorusGeometry(0.115, 0.022, 8, 16));
  const lLens = new THREE.Mesh(lensGeo, pinkMat);
  lLens.position.x = -0.15;
  const rLens = new THREE.Mesh(lensGeo, pinkMat);
  rLens.position.x = 0.15;
  const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.022, 0.022)), goldMat);
  heartGlasses.add(lLens, rLens, bridge);
  accessoryHeadMount.add(heartGlasses);

  // Fitted golden star crown right on top of her hair crown (mesh y ≈ 0.98)
  const starCrown = new THREE.Group();
  starCrown.position.set(0, 0.80, 0.08);
  starCrown.visible = false;
  const crownStar = new THREE.Mesh(
    trackGeo(createStarGeometry(0.19, 0.085, 0.06, 0.016)),
    goldMat
  );
  starCrown.add(crownStar);
  accessoryHeadMount.add(starCrown);

  // Cute star wand held in right hand when equipped
  const starWand = new THREE.Group();
  starWand.visible = false;
  const wandStick = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8)),
    goldMat
  );
  wandStick.position.y = 0.32;
  const wandTip = new THREE.Mesh(
    trackGeo(createStarGeometry(0.16, 0.075, 0.06, 0.014)),
    starEmissiveMat
  );
  wandTip.position.y = 0.72;
  starWand.add(wandStick, wandTip);

  const accessories: Record<NubelleAccessoryId, THREE.Group> = {
    starWand,
    heartGlasses,
    cloudBackpack: makeHiddenSlot(),
    tomatoRainbowBackpack: makeHiddenSlot(),
    rainbowWings: makeHiddenSlot(),
    starCrown,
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

  // Fallback temporary attachment before .glb finishes loading
  headGroup.add(accessoryHeadMount);

  // Procedural skeleton pivot group (grounded cleanly at y = 0.000)
  const animRoot = new THREE.Group();
  bodyGroup.add(animRoot);

  let disposed = false;
  let hipsBone: THREE.Bone | null = null;
  let spineBone: THREE.Bone | null = null;
  let headBone: THREE.Bone | null = null;
  let leftFootBone: THREE.Bone | null = null;
  let rightFootBone: THREE.Bone | null = null;
  let leftArmBone: THREE.Bone | null = null;
  let rightArmBone: THREE.Bone | null = null;
  let inaraMat: THREE.MeshStandardMaterial | null = null;
  let skinnedMesh: THREE.SkinnedMesh | null = null;
  let skeleton: THREE.Skeleton | null = null;
  let baseModelScale = 1;
  const baseColor = new THREE.Color(0xffffff);
  const baseEmissive = new THREE.Color(0x000000);
  const tmpRainbowColor = new THREE.Color();
  const tmpRainbowEmissive = new THREE.Color();

  // Exact rest offsets in normalized mesh/bone space measured from inara.glb vertices.
  // Proof of exact ground contact:
  //   mesh.y (+SHOE_SOLE_LIFT) + hips.y (+0.30) + FOOT_REST_Y (-0.30) + shoe.y (-SHOE_SOLE_LIFT) = 0.000
  const LEFT_FOOT_REST_X = -0.079;
  const LEFT_FOOT_REST_Z = 0.042;
  const RIGHT_FOOT_REST_X = 0.038;
  const RIGHT_FOOT_REST_Z = 0.046;
  const FOOT_REST_Y = -0.30;

  void loadInaraTemplate(maxAnisotropy)
    .then((tpl) => {
      if (disposed) return;

      // 7-bone humanoid rig matching normalized geometry space (y = 0.000 is exact ground plane!)
      const hips = new THREE.Bone();
      hips.name = 'inara_hips';
      hips.position.set(0, 0.30, 0);

      const spine = new THREE.Bone();
      spine.name = 'inara_spine';
      spine.position.set(0, 0.22, 0); // Y = 0.52

      const head = new THREE.Bone();
      head.name = 'inara_head';
      head.position.set(0, 0.16, 0); // Y = 0.68

      // Left & right foot bones aligned to exact measured ankles (shoe soles sit at EXACT Y = 0.000)
      const leftFoot = new THREE.Bone();
      leftFoot.name = 'inara_left_foot';
      leftFoot.position.set(LEFT_FOOT_REST_X, FOOT_REST_Y, LEFT_FOOT_REST_Z);

      const rightFoot = new THREE.Bone();
      rightFoot.name = 'inara_right_foot';
      rightFoot.position.set(RIGHT_FOOT_REST_X, FOOT_REST_Y, RIGHT_FOOT_REST_Z);

      // Left & right arm/shoulder bones for real swinging hands when walking/running!
      const leftArm = new THREE.Bone();
      leftArm.name = 'inara_left_arm';
      leftArm.position.set(-0.18, 0.0, 0.0); // Y = 0.52

      const rightArm = new THREE.Bone();
      rightArm.name = 'inara_right_arm';
      rightArm.position.set(0.18, 0.0, 0.04); // Y = 0.52

      hips.add(spine);
      spine.add(head, leftArm, rightArm);
      hips.add(leftFoot, rightFoot);

      const skel = new THREE.Skeleton([hips, spine, head, leftFoot, rightFoot, leftArm, rightArm]);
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

      // Lift mesh upward by SHOE_SOLE_LIFT so sculpted shoes sit beneath the ankles flush on y = 0
      mesh.position.set(-tpl.centerX, -tpl.minY + SHOE_SOLE_LIFT, -tpl.centerZ);
      mesh.add(hips);
      animRoot.add(mesh);

      baseModelScale = tpl.scale;
      animRoot.scale.setScalar(baseModelScale);
      animRoot.updateMatrixWorld(true);
      mesh.bind(skel);

      // Attach sculpted cute Mary-Jane shoes directly to foot bones (bottom sole y = 0.000!)
      const leftShoe = buildInaraShoeFoot(-1, trackGeo, trackMat);
      leftShoe.position.set(0, -SHOE_SOLE_LIFT, 0);
      leftFoot.add(leftShoe);

      const rightShoe = buildInaraShoeFoot(1, trackGeo, trackMat);
      rightShoe.position.set(0, -SHOE_SOLE_LIFT, 0);
      rightFoot.add(rightShoe);

      // Reparent head accessories onto Inara's REAL head bone scaled +20% to match her larger head (width ≈ 1.14u)
      headGroup.remove(accessoryHeadMount);
      accessoryHeadMount.scale.setScalar(1.02 / baseModelScale);
      accessoryHeadMount.position.set(-0.002, 0.065, -0.002); // Exact head center (mesh y ≈ 0.745)
      head.add(accessoryHeadMount);

      // Attach starWand scaled +20% cleanly to rightArm hand area
      starWand.scale.setScalar(1.08 / baseModelScale);
      starWand.position.set(0.08, -0.06, 0.05);
      starWand.rotation.x = 0.5;
      rightArm.add(starWand);

      placeholder.visible = false;

      hipsBone = hips;
      spineBone = spine;
      headBone = head;
      leftFootBone = leftFoot;
      rightFootBone = rightFoot;
      leftArmBone = leftArm;
      rightArmBone = rightArm;
      inaraMat = mat;
      skinnedMesh = mesh;
      skeleton = skel;
    })
    .catch(() => {
      // Keep placeholder silhouette visible if .glb fails to load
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
      landSquash = -0.14;
      landSquashVel = 0;
    }
    wasAirborne = isAirborne;

    // Spring-damper recovery for landing squash
    const springF = -140 * landSquash - 16 * landSquashVel;
    landSquashVel += springF * dt;
    landSquash += landSquashVel * dt;

    const walkBlend = Math.min(1, smoothSpeed / 2.2);
    const runBlend = Math.max(0, Math.min(1, (smoothSpeed - 3.6) / 3.8));

    const strideFreq = THREE.MathUtils.lerp(7.5, 13.8, runBlend);
    if (walkBlend > 0.05 && !isAirborne) {
      walkPhase += dt * strideFreq * (0.45 + 0.55 * walkBlend);
    }

    const s = Math.sin(walkPhase);
    const c = Math.cos(walkPhase);
    const absS = Math.abs(s);

    let targetScaleY = 1 + landSquash;
    let targetScaleXZ = 1 - landSquash * 0.55;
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
    let lArmPitch = 0;
    let lArmRoll = 0;
    let rArmPitch = 0;
    let rArmRoll = 0;

    if (isAirborne) {
      const upRatio = Math.max(-1, Math.min(1, vertVel / 8.5));
      targetScaleY = (upRatio > 0 ? 1.1 : 0.96) + landSquash;
      targetScaleXZ = (upRatio > 0 ? 0.94 : 1.03) - landSquash * 0.55;
      hipsPitch = upRatio > 0 ? -0.1 : 0.18 * -upRatio;
      hipsRoll = Math.sin(elapsedSec * 9.0) * 0.05;
      spinePitch = -0.05 * upRatio;
      headPitch = upRatio > 0 ? -0.14 : 0.12;
      // Tuck feet cheerfully in mid-air
      lFootY = 0.055 + Math.sin(elapsedSec * 14) * 0.015;
      rFootY = 0.038 - Math.sin(elapsedSec * 14) * 0.015;
      lFootZ = 0.045;
      rFootZ = -0.04;
      lFootPitch = -0.32;
      rFootPitch = 0.24;
      // Cheerful arms raised up during jump!
      lArmPitch = -0.85 * Math.max(0.35, upRatio + 0.35);
      rArmPitch = -0.85 * Math.max(0.35, upRatio + 0.35);
      lArmRoll = -0.36;
      rArmRoll = 0.36;
    } else if (walkBlend > 0.05) {
      const bounceAmp = THREE.MathUtils.lerp(0.024, 0.064, runBlend) * walkBlend;
      animY = absS * bounceAmp;

      const stepSquash = (1 - absS) * (0.025 + 0.04 * runBlend) * walkBlend;
      targetScaleY -= stepSquash;
      targetScaleXZ += stepSquash * 0.5;

      hipsPitch = THREE.MathUtils.lerp(0.07, 0.18, runBlend) * walkBlend;
      hipsRoll = s * THREE.MathUtils.lerp(0.065, 0.115, runBlend) * walkBlend;
      hipsYaw = c * THREE.MathUtils.lerp(0.06, 0.13, runBlend) * walkBlend;

      spinePitch = THREE.MathUtils.lerp(0.035, 0.09, runBlend) * walkBlend + absS * 0.025;
      spineYaw = -hipsYaw * 1.15;

      headPitch = -hipsPitch * 0.45 + Math.sin(walkPhase * 2) * 0.04 * walkBlend;
      headRoll = -hipsRoll * 0.55;
      headYaw = -c * 0.045 * walkBlend;

      // Ground-colliding foot stride (clamped >= 0 so soles never sink below the floor!)
      const strideZ = THREE.MathUtils.lerp(0.055, 0.11, runBlend) * walkBlend;
      const strideLift = THREE.MathUtils.lerp(0.04, 0.085, runBlend) * walkBlend;
      const footSwing = THREE.MathUtils.lerp(0.26, 0.52, runBlend) * walkBlend;

      lFootZ = s * strideZ;
      lFootY = Math.max(0, s) * strideLift;
      lFootPitch = -Math.max(0, s) * footSwing;

      rFootZ = -s * strideZ;
      rFootY = Math.max(0, -s) * strideLift;
      rFootPitch = -Math.max(0, -s) * footSwing;

      // Real swinging hands/arms moving opposite her legs while walking & running!
      const armSwing = THREE.MathUtils.lerp(0.45, 0.88, runBlend) * walkBlend;
      lArmPitch = -s * armSwing;
      rArmPitch = s * armSwing;
      lArmRoll = -0.08 - absS * 0.06 * runBlend;
      rArmRoll = 0.08 + absS * 0.06 * runBlend;
    } else {
      const breath = Math.sin(elapsedSec * 2.4);
      targetScaleY += breath * 0.015;
      targetScaleXZ -= breath * 0.009;
      hipsRoll = Math.sin(elapsedSec * 1.35) * 0.02;
      headRoll = Math.sin(elapsedSec * 1.7 + 0.6) * 0.045;
      headPitch = Math.sin(elapsedSec * 1.1) * 0.025;
      headYaw = Math.sin(elapsedSec * 0.9) * 0.065;
      // Gentle natural idle arm sway
      lArmPitch = Math.sin(elapsedSec * 1.8) * 0.05;
      rArmPitch = -Math.sin(elapsedSec * 1.8) * 0.05;
      lArmRoll = -0.06 - Math.sin(elapsedSec * 1.6) * 0.03;
      rArmRoll = 0.06 + Math.sin(elapsedSec * 1.6) * 0.03;
    }

    scaleY = THREE.MathUtils.damp(scaleY, targetScaleY, 16, dt);
    const sxz = THREE.MathUtils.damp(scaleX, targetScaleXZ, 16, dt);
    scaleX = sxz;
    scaleZ = sxz;

    // Never allow feet/body to dip below ground plane y = 0
    animRoot.position.y = Math.max(0, animY * baseModelScale);
    animRoot.scale.set(
      baseModelScale * scaleX,
      baseModelScale * scaleY,
      baseModelScale * scaleZ
    );

    if (
      hipsBone &&
      spineBone &&
      headBone &&
      leftFootBone &&
      rightFootBone &&
      leftArmBone &&
      rightArmBone
    ) {
      hipsBone.rotation.set(hipsPitch, hipsYaw, hipsRoll);
      spineBone.rotation.set(spinePitch, spineYaw, 0);
      headBone.rotation.set(headPitch, headYaw, headRoll);

      // Feet always collide cleanly against y >= 0 in animRoot space, even when hips pitch/roll
      const sinP = Math.sin(hipsPitch);
      const sinR = Math.sin(hipsRoll);
      const cosPR = Math.cos(hipsPitch) * Math.cos(hipsRoll);
      const minLocalLift = (fx: number, fz: number) =>
        Math.max(0, (FOOT_REST_Y - (FOOT_REST_Y * cosPR + fx * sinR - fz * sinP)));

      const lZFinal = LEFT_FOOT_REST_Z + lFootZ;
      const rZFinal = RIGHT_FOOT_REST_Z + rFootZ;
      const lTargetY = FOOT_REST_Y + Math.max(lFootY, minLocalLift(LEFT_FOOT_REST_X, lZFinal));
      const rTargetY = FOOT_REST_Y + Math.max(rFootY, minLocalLift(RIGHT_FOOT_REST_X, rZFinal));

      leftFootBone.position.set(LEFT_FOOT_REST_X, lTargetY, lZFinal);
      leftFootBone.rotation.set(lFootPitch - hipsPitch, -hipsYaw, -hipsRoll);

      rightFootBone.position.set(RIGHT_FOOT_REST_X, rTargetY, rZFinal);
      rightFootBone.rotation.set(rFootPitch - hipsPitch, -hipsYaw, -hipsRoll);

      leftArmBone.rotation.set(lArmPitch, 0, lArmRoll);
      rightArmBone.rotation.set(rArmPitch, 0, rArmRoll);
    } else {
      placeholder.position.y = 1.74 + animY * baseModelScale;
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
