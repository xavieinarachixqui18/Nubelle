import * as THREE from 'three';
import { AABB, JUMP_ROPE_ARENA } from './schoolMapData';

export interface JumpRopeForestDeps {
  group: THREE.Group;
  colliders: AABB[];
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  addDarkEdges: (mesh: THREE.Mesh, thresholdAngle?: number) => void;
  woodMat: THREE.Material;
  maxAnisotropy: number;
}

export interface JumpRopeForestSystem {
  update: (
    elapsed: number,
    ropeAngle: number,
    laughIntensity: number,
    level?: number,
    darkness?: number
  ) => void;
  checkRopeHit: (
    px: number,
    py: number,
    pz: number,
    ropeAngle: number
  ) => boolean;
  getStartPositions: () => {
    p1: { x: number; z: number; yaw: number };
    p2: { x: number; z: number; yaw: number };
  };
}

function createForestGroundTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 128);
  grad.addColorStop(0, '#2a3629');
  grad.addColorStop(0.55, '#1d2921');
  grad.addColorStop(1, '#111914');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle forest moss & pebble speckles
  for (let i = 0; i < 140; i++) {
    const x = (i * 49 + 11) % 256;
    const y = (i * 79 + 23) % 256;
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(65, 92, 62, 0.25)' : 'rgba(18, 24, 20, 0.38)';
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint moonlight jump line
  ctx.strokeStyle = 'rgba(180, 210, 255, 0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(58, 128);
  ctx.lineTo(198, 128);
  ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createSinisterDogFaceTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#14131a';
  ctx.fillRect(0, 0, 256, 256);

  // Fur cheek tufts
  ctx.fillStyle = '#1f1d28';
  ctx.fillRect(18, 32, 220, 194);

  // Slanted sinister furrowed eyebrows
  ctx.strokeStyle = '#ff3655';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(36, 56);
  ctx.lineTo(108, 86);
  ctx.moveTo(220, 56);
  ctx.lineTo(148, 86);
  ctx.stroke();

  // Glowing crimson eye sockets
  ctx.fillStyle = '#ff1f40';
  ctx.beginPath();
  ctx.ellipse(76, 98, 26, 20, -0.18, 0, Math.PI * 2);
  ctx.ellipse(180, 98, 26, 20, 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Pinpoint bright yellow pupils
  ctx.fillStyle = '#fff59d';
  ctx.beginPath();
  ctx.arc(78, 98, 7, 0, Math.PI * 2);
  ctx.arc(178, 98, 7, 0, Math.PI * 2);
  ctx.fill();

  // Snout nose
  ctx.fillStyle = '#09090d';
  ctx.beginPath();
  ctx.ellipse(128, 138, 22, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wide sinister toothy grin
  ctx.fillStyle = '#4f0716';
  ctx.beginPath();
  ctx.moveTo(42, 166);
  ctx.quadraticCurveTo(128, 242, 214, 166);
  ctx.quadraticCurveTo(128, 192, 42, 166);
  ctx.fill();

  // Sharp white zig-zag teeth
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i++) {
    const tx = 56 + i * 28;
    ctx.beginPath();
    ctx.moveTo(tx, 174);
    ctx.lineTo(tx + 10, 198);
    ctx.lineTo(tx + 20, 174);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createFireRockRopeTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  // Dark volcanic basalt rock base
  ctx.fillStyle = '#241110';
  ctx.fillRect(0, 0, 256, 128);
  // Rough dark charred rock chunks
  for (let i = 0; i < 42; i++) {
    const x = (i * 53) % 256;
    const y = (i * 37) % 128;
    const r = 8 + (i % 4) * 5;
    ctx.fillStyle = i % 2 === 0 ? '#180a09' : '#3d1914';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.72, (i * 0.6) % Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Glowing molten fire veins cracking between volcanic rocks
  ctx.lineWidth = 4;
  for (let i = 0; i < 14; i++) {
    const gx = (i * 39 + 8) % 256;
    ctx.strokeStyle = i % 3 === 0 ? '#ffe04d' : '#ff5100';
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx + ((i % 2 === 0 ? 1 : -1) * 14), 44);
    ctx.lineTo(gx + ((i % 3 === 0 ? -1 : 1) * 18), 88);
    ctx.lineTo(gx + 6, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export function buildJumpRopeForest({
  group,
  colliders,
  trackGeo,
  trackMat,
  trackTex,
  addDarkEdges,
  woodMat,
  maxAnisotropy,
}: JumpRopeForestDeps): JumpRopeForestSystem {
  const { cx, cz, radius, ropeHalfSpan, ropeAnchorY, ropeSagRadius } =
    JUMP_ROPE_ARENA;

  const forestGroup = new THREE.Group();
  group.add(forestGroup);

  // 1. Dark Forest Clearing Ground
  const groundTex = trackTex(createForestGroundTexture(maxAnisotropy));
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.94 })
  );
  const clearingDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(radius + 6, 48)),
    groundMat
  );
  clearingDisc.rotation.x = -Math.PI / 2;
  clearingDisc.position.set(cx, 0.018, cz);
  clearingDisc.receiveShadow = true;
  forestGroup.add(clearingDisc);

  // Subtle moonlight rim around jump zone
  const centerCircleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7da6ff,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    })
  );
  const centerRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(4.2, 4.45, 36)),
    centerCircleMat
  );
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.set(cx, 0.032, cz);
  forestGroup.add(centerRing);

  // 2. Spooky Dense Forest Ring (Outer + Inner Backdrop Trees)
  const darkTrunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2b1e1a, roughness: 0.92 })
  );
  const darkPineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x162b20, roughness: 0.86 })
  );
  const deepPineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x101f19, roughness: 0.9 })
  );

  const buildSpookyTree = (tx: number, tz: number, scale: number, darkShade: boolean) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);

    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32 * scale, 0.56 * scale, 4.4 * scale, 8)),
      darkTrunkMat
    );
    trunk.position.y = 2.2 * scale;
    trunk.castShadow = true;
    tGroup.add(trunk);

    const foliageMat = darkShade ? deepPineMat : darkPineMat;
    for (let layer = 0; layer < 3; layer++) {
      const cone = new THREE.Mesh(
        trackGeo(
          new THREE.ConeGeometry(
            (2.6 - layer * 0.55) * scale,
            (3.4 - layer * 0.45) * scale,
            8
          )
        ),
        foliageMat
      );
      cone.position.y = (3.8 + layer * 1.9) * scale;
      cone.castShadow = true;
      tGroup.add(cone);
    }

    forestGroup.add(tGroup);
  };

  // Perimeter trees with natural collider ring keeping players inside the clearing
  const treeCount = 24;
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2;
    const dist = radius - 3.2 + (i % 2) * 1.6;
    const tx = cx + Math.cos(a) * dist;
    const tz = cz + Math.sin(a) * dist;
    buildSpookyTree(tx, tz, 1.05 + (i % 3) * 0.22, i % 2 === 0);
    colliders.push({
      id: `rope-forest-tree-${i}`,
      minX: tx - 1.7,
      maxX: tx + 1.7,
      minZ: tz - 1.7,
      maxZ: tz + 1.7,
    });
  }
  // Outer deep forest silhouette layer
  for (let i = 0; i < 20; i++) {
    const a = ((i + 0.5) / 20) * Math.PI * 2;
    const dist = radius + 3.8 + (i % 3) * 2.4;
    buildSpookyTree(
      cx + Math.cos(a) * dist,
      cz + Math.sin(a) * dist,
      1.35 + (i % 2) * 0.3,
      true
    );
  }

  // 3. Left Anchor Tree (Rope tied here at X = cx - ropeHalfSpan)
  const leftX = cx - ropeHalfSpan;
  const anchorTree = new THREE.Group();
  anchorTree.position.set(leftX - 0.65, 0, cz);
  const anchorTrunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.54, 0.85, 5.2, 10)),
    darkTrunkMat
  );
  anchorTrunk.position.y = 2.6;
  anchorTrunk.castShadow = true;
  addDarkEdges(anchorTrunk);
  anchorTree.add(anchorTrunk);

  // Branch nub reaching toward rope anchor
  const branch = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 1.3, 8)),
    woodMat
  );
  branch.rotation.z = -Math.PI / 2.4;
  branch.position.set(0.45, ropeAnchorY + 0.14, 0);
  anchorTree.add(branch);

  // Rope knot coiled around trunk
  const knotMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe3c07d, roughness: 0.72 })
  );
  const knotRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.58, 0.1, 8, 18)),
    knotMat
  );
  knotRing.rotation.x = Math.PI / 2;
  knotRing.position.set(0, ropeAnchorY, 0);
  anchorTree.add(knotRing);

  for (let l = 0; l < 3; l++) {
    const canopy = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(2.8 - l * 0.5, 3.2 - l * 0.4, 8)),
      darkPineMat
    );
    canopy.position.y = 4.6 + l * 1.7;
    anchorTree.add(canopy);
  }
  forestGroup.add(anchorTree);
  colliders.push({
    id: 'rope-anchor-tree',
    minX: leftX - 1.5,
    maxX: leftX + 0.2,
    minZ: cz - 1.0,
    maxZ: cz + 1.0,
  });

  // 4. Right Side: Sinister Laughing Puppy ("Perrito con cara siniestra")
  const rightX = cx + ropeHalfSpan;
  const sinisterDog = new THREE.Group();
  sinisterDog.position.set(rightX + 0.85, 0, cz);
  sinisterDog.rotation.y = -Math.PI / 2; // Facing -X toward players & tree

  const blackFurMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15151d, roughness: 0.55 })
  );
  const darkCollarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa81636, roughness: 0.4 })
  );
  const eyeGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2244,
      emissive: 0xff1438,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  const toothMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 })
  );
  const faceTex = trackTex(createSinisterDogFaceTexture(maxAnisotropy));
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.5 })
  );

  // Legs
  const legGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.88, 0.42));
  const leftLeg = new THREE.Mesh(legGeo, blackFurMat);
  leftLeg.position.set(-0.34, 0.44, 0);
  addDarkEdges(leftLeg);
  sinisterDog.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, blackFurMat);
  rightLeg.position.set(0.34, 0.44, 0);
  addDarkEdges(rightLeg);
  sinisterDog.add(rightLeg);

  const dogBodyPivot = new THREE.Group();
  dogBodyPivot.position.set(0, 0.9, 0);
  sinisterDog.add(dogBodyPivot);

  // Torso
  const torso = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.18, 1.15, 0.72)),
    blackFurMat
  );
  torso.position.y = 0.58;
  torso.castShadow = true;
  addDarkEdges(torso);
  dogBodyPivot.add(torso);

  // Spiked crimson collar
  const collar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.24, 0.16, 0.78)),
    darkCollarMat
  );
  collar.position.y = 1.14;
  dogBodyPivot.add(collar);

  // Wagging sinister tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.28, -0.36);
  const tailMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.75, 6)),
    blackFurMat
  );
  tailMesh.rotation.x = -Math.PI / 3;
  tailMesh.position.set(0, 0.24, -0.22);
  tailPivot.add(tailMesh);
  dogBodyPivot.add(tailPivot);

  // Head + Laughing Jaw
  const dogHeadPivot = new THREE.Group();
  dogHeadPivot.position.set(0, 1.56, 0.04);
  dogBodyPivot.add(dogHeadPivot);

  const headCube = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.06, 0.94, 0.96)),
    [blackFurMat, blackFurMat, blackFurMat, blackFurMat, faceMat, blackFurMat]
  );
  headCube.castShadow = true;
  dogHeadPivot.add(headCube);

  // Pointed Chihuahua/hound ears
  const earGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.62, 5));
  const earL = new THREE.Mesh(earGeo, blackFurMat);
  earL.position.set(-0.4, 0.68, 0);
  earL.rotation.z = 0.22;
  dogHeadPivot.add(earL);
  const earR = new THREE.Mesh(earGeo, blackFurMat);
  earR.position.set(0.4, 0.68, 0);
  earR.rotation.z = -0.22;
  dogHeadPivot.add(earR);

  // 3D Glowing Crimson Eyes protruding subtly
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 8));
  const eyeL = new THREE.Mesh(eyeGeo, eyeGlowMat);
  eyeL.position.set(-0.22, 0.12, 0.46);
  dogHeadPivot.add(eyeL);
  const eyeR = new THREE.Mesh(eyeGeo, eyeGlowMat);
  eyeR.position.set(0.22, 0.12, 0.46);
  dogHeadPivot.add(eyeR);

  // Moving laughing lower jaw with teeth!
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.24, 0.35);
  const jawBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.16, 0.34)),
    blackFurMat
  );
  jawBase.position.set(0, -0.06, 0.12);
  jawPivot.add(jawBase);
  for (let t = -1; t <= 1; t++) {
    const fang = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.055, 0.14, 4)),
      toothMat
    );
    fang.position.set(t * 0.2, 0.07, 0.22);
    jawPivot.add(fang);
  }
  dogHeadPivot.add(jawPivot);

  // Crank Arm spinning the rope
  const crankArmPivot = new THREE.Group();
  crankArmPivot.position.set(-0.68, 0.62, 0.2);
  const armMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.85)),
    blackFurMat
  );
  armMesh.position.set(0, 0, 0.42);
  addDarkEdges(armMesh);
  crankArmPivot.add(armMesh);

  const handleGrip = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 8)),
    darkCollarMat
  );
  handleGrip.rotation.z = Math.PI / 2;
  handleGrip.position.set(0, 0, 0.85);
  crankArmPivot.add(handleGrip);
  dogBodyPivot.add(crankArmPivot);

  // Idle left arm
  const idleArm = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.78, 0.32)),
    blackFurMat
  );
  idleArm.position.set(0.75, 0.64, 0);
  idleArm.rotation.z = -0.18;
  addDarkEdges(idleArm);
  dogBodyPivot.add(idleArm);

  forestGroup.add(sinisterDog);
  colliders.push({
    id: 'rope-sinister-dog',
    minX: rightX + 0.1,
    maxX: rightX + 1.6,
    minZ: cz - 1.0,
    maxZ: cz + 1.0,
  });

  // 5. Eerie Forest Lights & Fireflies
  const spookyMoonLight = new THREE.PointLight(0x8c7cff, 2.8, 38, 1.4);
  spookyMoonLight.position.set(cx, 7.5, cz);
  forestGroup.add(spookyMoonLight);

  const dogEyeLight = new THREE.PointLight(0xff2952, 1.9, 14, 1.6);
  dogEyeLight.position.set(rightX - 0.2, 2.5, cz);
  forestGroup.add(dogEyeLight);

  const fireflies: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }> = [];
  const fireflyGeo = trackGeo(new THREE.SphereGeometry(0.09, 6, 6));
  const fireflyMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff9b38 })
  );
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const dist = 8 + (i % 4) * 4.5;
    const fx = cx + Math.cos(ang) * dist;
    const fz = cz + Math.sin(ang) * dist;
    const m = new THREE.Mesh(fireflyGeo, fireflyMat);
    m.position.set(fx, 1.4 + (i % 3) * 0.7, fz);
    forestGroup.add(m);
    fireflies.push({ mesh: m, baseX: fx, baseZ: fz, phase: i * 1.1 });
  }

  // 5b. Demonic Nubelle ("Nubelle versión demoníaca") towering behind the rope arena!
  const demonNubelle = new THREE.Group();
  demonNubelle.position.set(cx, 0, cz - 8.2);
  demonNubelle.rotation.y = 0; // Facing +Z toward the players!

  const demonWoolMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x160b14,
      emissive: 0x3b0416,
      emissiveIntensity: 0.42,
      roughness: 0.72,
    })
  );
  const demonSkinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x260912,
      roughness: 0.55,
    })
  );
  const demonHornMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a0308,
      emissive: 0x9e0b1c,
      emissiveIntensity: 0.52,
      roughness: 0.28,
      metalness: 0.35,
    })
  );
  const demonRedEyeMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff1426 })
  );
  const demonCrimsonGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff1a3c,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
    })
  );

  // Dark fiery summoning circle beneath Demonic Nubelle
  const demonRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.4, 2.85, 28)),
    demonCrimsonGlowMat
  );
  demonRing.rotation.x = -Math.PI / 2;
  demonRing.position.y = 0.06;
  demonNubelle.add(demonRing);

  const demonBodyPivot = new THREE.Group();
  demonBodyPivot.position.y = 2.0;
  demonNubelle.add(demonBodyPivot);

  // Fluffy dark cloud sheep body (layered obsidian spheres)
  const coreWool = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.42, 12, 10)),
    demonWoolMat
  );
  coreWool.scale.set(1.22, 0.96, 1.05);
  demonBodyPivot.add(coreWool);
  for (let wi = 0; wi < 6; wi++) {
    const wa = (wi / 6) * Math.PI * 2;
    const puff = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.68, 8, 8)),
      demonWoolMat
    );
    puff.position.set(Math.cos(wa) * 1.1, Math.sin(wa) * 0.22, Math.sin(wa) * 0.85);
    demonBodyPivot.add(puff);
  }

  // Dark demonic legs
  const demonLegGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.14, 1.4, 7));
  [
    [-0.65, -1.25, 0.55],
    [0.65, -1.25, 0.55],
    [-0.65, -1.25, -0.55],
    [0.65, -1.25, -0.55],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(demonLegGeo, demonSkinMat);
    leg.position.set(lx, ly, lz);
    demonBodyPivot.add(leg);
  });

  // Demonic Head
  const demonHeadPivot = new THREE.Group();
  demonHeadPivot.position.set(0, 0.95, 1.32);
  demonBodyPivot.add(demonHeadPivot);

  const dHead = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.92, 12, 10)),
    demonSkinMat
  );
  dHead.scale.set(1.06, 0.98, 1.14);
  demonHeadPivot.add(dHead);

  // Dark wool crest on forehead
  const dCrest = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.55, 8, 8)),
    demonWoolMat
  );
  dCrest.position.set(0, 0.72, -0.05);
  dCrest.scale.set(1.3, 0.7, 1.0);
  demonHeadPivot.add(dCrest);

  // Piercing glowing RED eyes + angry brows
  const dEyeGeo = trackGeo(new THREE.SphereGeometry(0.19, 10, 8));
  const dEyeL = new THREE.Mesh(dEyeGeo, demonRedEyeMat);
  dEyeL.position.set(-0.34, 0.08, 0.88);
  const dEyeR = new THREE.Mesh(dEyeGeo, demonRedEyeMat);
  dEyeR.position.set(0.34, 0.08, 0.88);
  demonHeadPivot.add(dEyeL, dEyeR);

  const browGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.1, 0.14));
  const browL = new THREE.Mesh(browGeo, demonHornMat);
  browL.position.set(-0.34, 0.34, 0.92);
  browL.rotation.z = -0.38;
  const browR = new THREE.Mesh(browGeo, demonHornMat);
  browR.position.set(0.34, 0.34, 0.92);
  browR.rotation.z = 0.38;
  demonHeadPivot.add(browL, browR);

  // Sinister mocking grin
  const grinMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.76, 0.2, 0.16)),
    demonRedEyeMat
  );
  grinMesh.position.set(0, -0.34, 0.92);
  demonHeadPivot.add(grinMesh);

  // SUPER-LONG CURVED DEVIL HORNS ("cuernos de diablo super largos"!)
  const buildLongHorn = (side: -1 | 1) => {
    const hGroup = new THREE.Group();
    hGroup.position.set(side * 0.48, 0.65, 0.05);
    hGroup.rotation.z = -side * 0.34;
    hGroup.rotation.x = -0.18;

    const seg1 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.28, 1.35, 8)),
      demonHornMat
    );
    seg1.position.y = 0.65;
    hGroup.add(seg1);

    const seg2 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.09, 0.16, 1.45, 8)),
      demonHornMat
    );
    seg2.position.set(side * 0.28, 1.85, 0.2);
    seg2.rotation.z = -side * 0.28;
    seg2.rotation.x = 0.32;
    hGroup.add(seg2);

    const tip = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.11, 1.15, 8)),
      demonHornMat
    );
    tip.position.set(side * 0.36, 2.95, 0.62);
    tip.rotation.z = side * 0.18;
    tip.rotation.x = 0.56;
    hGroup.add(tip);

    return hGroup;
  };
  demonHeadPivot.add(buildLongHorn(-1), buildLongHorn(1));

  // Wagging Demonic Tail with pointed arrow/spade tip ("una cola que mueve de lado a lado")
  const demonTailPivot = new THREE.Group();
  demonTailPivot.position.set(0, 0.05, -1.45);
  const tailShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 2.65, 8)),
    demonHornMat
  );
  tailShaft.rotation.x = -Math.PI * 0.42;
  tailShaft.position.set(0, 0.42, -1.2);
  const tailSpade = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.32, 0.72, 4)),
    demonRedEyeMat
  );
  tailSpade.rotation.x = -Math.PI * 0.42;
  tailSpade.position.set(0, 0.76, -2.55);
  demonTailPivot.add(tailShaft, tailSpade);
  demonBodyPivot.add(demonTailPivot);

  // Floating mocking speech bubble above Demonic Nubelle's long devil horns
  const TAUNT_PHRASES = [
    '¡SALTAAAAAR!',
    '¡JE-JE-JE!',
    '¡JAJAJA!',
    '¡NO LLEGAS!',
    '¡MÁS RÁPIDO!',
    '¡TORPE!',
    '¡CAES YA!',
    '¡BUUU!',
    '¡QUÉ LENTO!',
  ];
  const tauntCanvas = document.createElement('canvas');
  tauntCanvas.width = 256;
  tauntCanvas.height = 96;
  const tauntCtx = tauntCanvas.getContext('2d');
  const tauntTex = trackTex(new THREE.CanvasTexture(tauntCanvas));
  tauntTex.colorSpace = THREE.SRGBColorSpace;
  const drawTaunt = (text: string) => {
    if (!tauntCtx) return;
    tauntCtx.clearRect(0, 0, 256, 96);
    // Comic bubble body
    tauntCtx.fillStyle = '#1d050c';
    tauntCtx.strokeStyle = '#ff2947';
    tauntCtx.lineWidth = 6;
    const rx = 12;
    const ry = 10;
    const rw = 232;
    const rh = 64;
    const rad = 20;
    tauntCtx.beginPath();
    tauntCtx.moveTo(rx + rad, ry);
    tauntCtx.lineTo(rx + rw - rad, ry);
    tauntCtx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rad);
    tauntCtx.lineTo(rx + rw, ry + rh - rad);
    tauntCtx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rad, ry + rh);
    tauntCtx.lineTo(148, ry + rh);
    tauntCtx.lineTo(128, ry + rh + 18);
    tauntCtx.lineTo(108, ry + rh);
    tauntCtx.lineTo(rx + rad, ry + rh);
    tauntCtx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rad);
    tauntCtx.lineTo(rx, ry + rad);
    tauntCtx.quadraticCurveTo(rx, ry, rx + rad, ry);
    tauntCtx.closePath();
    tauntCtx.fill();
    tauntCtx.stroke();
    // Bold glowing taunt text
    tauntCtx.font = '900 32px sans-serif';
    tauntCtx.textAlign = 'center';
    tauntCtx.textBaseline = 'middle';
    tauntCtx.fillStyle = '#ffe588';
    tauntCtx.fillText(text, 128, ry + rh * 0.5 + 1);
    tauntTex.needsUpdate = true;
  };
  drawTaunt(TAUNT_PHRASES[0]);
  const demonTauntMat = trackMat(
    new THREE.SpriteMaterial({
      map: tauntTex,
      transparent: true,
      depthTest: false,
      opacity: 0.96,
    })
  );
  const demonTauntSprite = new THREE.Sprite(demonTauntMat);
  demonTauntSprite.position.set(0, 7.25, 0.35);
  demonTauntSprite.scale.set(4.8, 1.8, 1);
  demonNubelle.add(demonTauntSprite);

  // Purple-crimson demonic aura halo behind Demonic Nubelle
  const demonAuraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x9b1cff,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const demonAuraHalo = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.6, 4.1, 32)),
    demonAuraMat
  );
  demonAuraHalo.position.set(0, 2.7, -0.9);
  demonNubelle.add(demonAuraHalo);

  // Bright eye-glint light right in front of Demonic Nubelle's crimson eyes
  const demonEyeLight = new THREE.PointLight(0xff1428, 3.2, 16, 1.35);
  demonEyeLight.position.set(0, 3.15, 2.85);
  demonNubelle.add(demonEyeLight);

  // Eerie crimson-purple light highlighting Demonic Nubelle
  const demonLight = new THREE.PointLight(0xff1e3c, 3.8, 26, 1.35);
  demonLight.position.set(cx, 5.2, cz - 5.2);
  forestGroup.add(demonLight);
  forestGroup.add(demonNubelle);

  // 5c. Lurking Spectator Demons drawn by the show as rope speed (level) climbs!
  // Positioned behind/flanking Demonic Nubelle so they frame the arena with red eyes & purple auras
  const spectatorBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x100518,
      emissive: 0x26053d,
      emissiveIntensity: 0.55,
      roughness: 0.72,
    })
  );
  const spectatorHornMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x18040e,
      emissive: 0x6b0b28,
      emissiveIntensity: 0.65,
      roughness: 0.35,
    })
  );
  const spectatorEyeMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff1026 })
  );
  const spectatorEyeGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff1a3c,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const spectatorBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.68, 1.45, 5, 8));
  const spectatorHeadGeo = trackGeo(new THREE.SphereGeometry(0.62, 10, 8));
  const spectatorHornGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.95, 6));
  const spectatorEyeGeo = trackGeo(new THREE.SphereGeometry(0.125, 8, 6));
  const spectatorEyeGlowGeo = trackGeo(new THREE.SphereGeometry(0.24, 8, 6));
  const spectatorAuraShellGeo = trackGeo(new THREE.SphereGeometry(1.55, 10, 8));
  const spectatorAuraRingGeo = trackGeo(new THREE.RingGeometry(1.05, 1.85, 22));

  const SPECTATOR_COUNT = 10;
  const spectatorDemons: Array<{
    group: THREE.Group;
    auraMat: THREE.MeshBasicMaterial;
    ringMat: THREE.MeshBasicMaterial;
    auraShell: THREE.Mesh;
    ring: THREE.Mesh;
    baseX: number;
    baseZ: number;
    phase: number;
    scale: number;
    minLevel: number;
    appear: number;
  }> = [];

  for (let i = 0; i < SPECTATOR_COUNT; i++) {
    const tFrac = i / (SPECTATOR_COUNT - 1); // 0..1 across semicircle behind the rope
    const ang = Math.PI * (1.06 + tFrac * 0.88);
    // Slightly alternate depth & avoid overlapping directly behind Demonic Nubelle
    const rad = i % 2 === 0 ? 13.8 : 16.4;
    const dx = cx + Math.cos(ang) * rad;
    const dz = cz + Math.sin(ang) * rad - (Math.abs(tFrac - 0.5) < 0.12 ? 2.4 : 0);

    const g = new THREE.Group();
    g.position.set(dx, -4.5, dz);
    g.lookAt(cx, 0, cz);
    const s = 0.92 + (i % 3) * 0.22;
    g.scale.setScalar(s);

    const auraMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x9b1fff : 0x7b00ff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xb638ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );

    const body = new THREE.Mesh(spectatorBodyGeo, spectatorBodyMat);
    body.position.y = 1.45;
    g.add(body);

    const head = new THREE.Mesh(spectatorHeadGeo, spectatorBodyMat);
    head.position.set(0, 2.75, 0.08);
    g.add(head);

    const hornL = new THREE.Mesh(spectatorHornGeo, spectatorHornMat);
    hornL.position.set(-0.36, 3.38, 0);
    hornL.rotation.z = 0.34;
    const hornR = new THREE.Mesh(spectatorHornGeo, spectatorHornMat);
    hornR.position.set(0.36, 3.38, 0);
    hornR.rotation.z = -0.34;
    g.add(hornL, hornR);

    // Piercing glowing crimson eyes + soft red flare halos
    const eL = new THREE.Mesh(spectatorEyeGeo, spectatorEyeMat);
    eL.position.set(-0.22, 2.8, 0.58);
    const eR = new THREE.Mesh(spectatorEyeGeo, spectatorEyeMat);
    eR.position.set(0.22, 2.8, 0.58);
    const egL = new THREE.Mesh(spectatorEyeGlowGeo, spectatorEyeGlowMat);
    egL.position.copy(eL.position);
    const egR = new THREE.Mesh(spectatorEyeGlowGeo, spectatorEyeGlowMat);
    egR.position.copy(eR.position);
    g.add(eL, eR, egL, egR);

    // Purple demonic aura shell & ground ring
    const auraShell = new THREE.Mesh(spectatorAuraShellGeo, auraMat);
    auraShell.position.y = 1.8;
    auraShell.scale.set(0.95, 1.35, 0.95);
    g.add(auraShell);

    const ring = new THREE.Mesh(spectatorAuraRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    g.visible = false;
    forestGroup.add(g);

    // Spread emergence across levels 1 -> 5+ so the crowd visibly grows with rope speed!
    const minLevel = i === 0 || i === SPECTATOR_COUNT - 1 ? 1 : Math.min(5, 1 + Math.ceil(i * 0.45));
    spectatorDemons.push({
      group: g,
      auraMat,
      ringMat,
      auraShell,
      ring,
      baseX: dx,
      baseZ: dz,
      phase: i * 0.95,
      scale: s,
      minLevel,
      appear: 0,
    });
  }

  // Three purple demonic aura cluster PointLights bathing the arena perimeter as the crowd gathers
  const purpleCrowdLights = [
    new THREE.PointLight(0x9b22ff, 0, 26, 1.35),
    new THREE.PointLight(0x7c14ff, 0, 28, 1.3),
    new THREE.PointLight(0xa92cff, 0, 26, 1.35),
  ];
  purpleCrowdLights[0].position.set(cx - 12.5, 4.2, cz - 7.5);
  purpleCrowdLights[1].position.set(cx, 5.8, cz - 14.2);
  purpleCrowdLights[2].position.set(cx + 12.5, 4.2, cz - 7.5);
  forestGroup.add(purpleCrowdLights[0], purpleCrowdLights[1], purpleCrowdLights[2]);

  // 6. Dynamic 3x-Longer Fiery Volcanic Rock Jump Rope + Spinning Smoke Trail!
  const SEGMENT_COUNT = 38;
  const fireRockTex = trackTex(createFireRockRopeTexture(maxAnisotropy));
  const ropeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: fireRockTex,
      color: 0xffd2a6,
      emissive: 0xff4d00,
      emissiveIntensity: 1.15,
      roughness: 0.56,
    })
  );
  const emberChunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1410,
      emissive: 0xff6200,
      emissiveIntensity: 1.2,
      roughness: 0.5,
    })
  );
  const ropeSegGeo = trackGeo(
    new THREE.CylinderGeometry(0.115, 0.115, 1, 8)
  );
  const emberChunkGeo = trackGeo(new THREE.DodecahedronGeometry(0.24, 0));
  const ropeSegs: THREE.Mesh[] = [];
  const emberNodes: Array<{ mesh: THREE.Mesh; segIdx: number }> = [];
  for (let i = 0; i < SEGMENT_COUNT; i++) {
    const seg = new THREE.Mesh(ropeSegGeo, ropeMat);
    seg.castShadow = true;
    forestGroup.add(seg);
    ropeSegs.push(seg);
    if (i % 3 === 1) {
      const rock = new THREE.Mesh(emberChunkGeo, emberChunkMat);
      forestGroup.add(rock);
      emberNodes.push({ mesh: rock, segIdx: i });
    }
  }

  // Attached flickering little flames ("llamitas") riding directly along the fiery rope!
  const outerFlameGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.62, 6));
  outerFlameGeo.translate(0, 0.28, 0);
  const innerFlameGeo = trackGeo(new THREE.ConeGeometry(0.095, 0.38, 5));
  innerFlameGeo.translate(0, 0.18, 0);
  const outerFlameMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff5900,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  const innerFlameMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe46b,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    })
  );
  const ropeFlames: Array<{
    group: THREE.Group;
    outer: THREE.Mesh;
    inner: THREE.Mesh;
    ptIdx: number;
    phase: number;
    baseScale: number;
  }> = [];
  for (let i = 2; i <= SEGMENT_COUNT - 2; i += 2) {
    const fg = new THREE.Group();
    const outer = new THREE.Mesh(outerFlameGeo, outerFlameMat);
    const inner = new THREE.Mesh(innerFlameGeo, innerFlameMat);
    fg.add(outer, inner);
    forestGroup.add(fg);
    const u = i / SEGMENT_COUNT;
    const centerBias = 0.85 + Math.sin(u * Math.PI) * 0.45;
    ropeFlames.push({
      group: fg,
      outer,
      inner,
      ptIdx: i,
      phase: i * 1.37,
      baseScale: centerBias,
    });
  }

  // Two dynamic flickering PointLights following the swinging fiery rope arc
  const ropeLightA = new THREE.PointLight(0xff6214, 5.6, 26, 1.3);
  const ropeLightB = new THREE.PointLight(0xff8c1a, 5.0, 24, 1.3);
  const whipFlashLight = new THREE.PointLight(0xff9224, 0, 28, 1.25);
  whipFlashLight.position.set(cx, 0.75, cz);
  forestGroup.add(ropeLightA, ropeLightB, whipFlashLight);

  // Pre-allocated smoke puff & whip-crack spark pool trailing off the fiery rock rope
  const SMOKE_COUNT = 34;
  const ropeSmokeGeo = trackGeo(new THREE.SphereGeometry(0.38, 7, 6));
  const ropeSmokePool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    age: number;
    life: number;
    vx: number;
    vy: number;
    vz: number;
    active: boolean;
  }> = [];
  let smokeSpawnIdx = 0;
  let smokeSpawnTimer = 0;
  for (let i = 0; i < SMOKE_COUNT; i++) {
    const smMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xff6b24 : 0x33292d,
        transparent: true,
        opacity: 0,
      })
    );
    const smMesh = new THREE.Mesh(ropeSmokeGeo, smMat);
    smMesh.visible = false;
    forestGroup.add(smMesh);
    ropeSmokePool.push({
      mesh: smMesh,
      mat: smMat,
      age: 0,
      life: 0.9,
      vx: 0,
      vy: 1.8,
      vz: 0,
      active: false,
    });
  }

  // Whip-crack ("chicotazo") fiery ground-impact shockwave strip & bright core streak
  const whipFlashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff7a1a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const whipFlash = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ropeHalfSpan * 1.92, 1.55)),
    whipFlashMat
  );
  whipFlash.rotation.x = -Math.PI / 2;
  whipFlash.position.set(cx, 0.09, cz);
  whipFlash.visible = false;
  forestGroup.add(whipFlash);

  const whipCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff099,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const whipCore = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ropeHalfSpan * 1.88, 0.42)),
    whipCoreMat
  );
  whipCore.rotation.x = -Math.PI / 2;
  whipCore.position.set(cx, 0.11, cz);
  whipCore.visible = false;
  forestGroup.add(whipCore);

  // Pre-allocated scratch vectors for rope segment transforms
  const _pts: THREE.Vector3[] = [];
  for (let i = 0; i <= SEGMENT_COUNT; i++) {
    _pts.push(new THREE.Vector3());
  }
  const _mid = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _quat = new THREE.Quaternion();

  let curDarkBoost = 0;
  const updateRopeSegments = (ropeAngle: number, elapsed: number) => {
    const sinA = Math.sin(ropeAngle);
    const cosA = Math.cos(ropeAngle);
    const startX = cx - ropeHalfSpan;
    const endX = cx + ropeHalfSpan;

    for (let i = 0; i <= SEGMENT_COUNT; i++) {
      const u = i / SEGMENT_COUNT;
      const sag = Math.sin(u * Math.PI);
      const px = startX + (endX - startX) * u;
      const py = ropeAnchorY + sinA * ropeSagRadius * sag;
      const pz = cz + cosA * ropeSagRadius * sag;
      _pts[i].set(px, py, pz);
    }

    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const a = _pts[i];
      const b = _pts[i + 1];
      _mid.addVectors(a, b).multiplyScalar(0.5);
      _dir.subVectors(b, a);
      const len = Math.max(0.001, _dir.length());
      _dir.multiplyScalar(1 / len);
      _quat.setFromUnitVectors(_up, _dir);

      const seg = ropeSegs[i];
      seg.position.copy(_mid);
      seg.quaternion.copy(_quat);
      seg.scale.set(1, len + 0.04, 1);
    }
    for (let i = 0; i < emberNodes.length; i++) {
      const en = emberNodes[i];
      const p = _pts[en.segIdx];
      en.mesh.position.copy(p);
      en.mesh.rotation.set(elapsed * 4 + i, elapsed * 3, 0);
    }

    // Move & flicker little flames anchored right along the fiery rope
    for (let i = 0; i < ropeFlames.length; i++) {
      const rf = ropeFlames[i];
      const p = _pts[rf.ptIdx];
      rf.group.position.copy(p);
      const flickA = 0.82 + Math.sin(elapsed * 18 + rf.phase) * 0.28;
      const flickB = 0.78 + Math.cos(elapsed * 23 + rf.phase * 1.4) * 0.26;
      const s = rf.baseScale * (1 + curDarkBoost * 0.2);
      rf.outer.scale.set(s * (0.9 + flickB * 0.16), s * flickA, s * (0.9 + flickB * 0.16));
      rf.inner.scale.set(s * 0.95, s * flickB * 1.05, s * 0.95);
      rf.group.rotation.z = Math.sin(elapsed * 12 + rf.phase) * 0.22;
      rf.group.rotation.x = Math.cos(elapsed * 10 + rf.phase * 0.7) * 0.16;
    }

    // Move dynamic firelights along the fiery rope arc — dramatically brighter as world darkens!
    const pLeft = _pts[Math.floor(SEGMENT_COUNT * 0.34)];
    const pRight = _pts[Math.floor(SEGMENT_COUNT * 0.66)];
    ropeLightA.position.set(pLeft.x, pLeft.y + 0.45, pLeft.z);
    ropeLightB.position.set(pRight.x, pRight.y + 0.45, pRight.z);
    const darkLift = 1 + curDarkBoost * 0.62;
    ropeLightA.intensity = (5.4 + Math.sin(elapsed * 19) * 1.25) * darkLift;
    ropeLightB.intensity = (4.8 + Math.cos(elapsed * 22 + 1.1) * 1.1) * darkLift;
    ropeMat.emissiveIntensity = (1.1 + Math.sin(elapsed * 15) * 0.24) * (1 + curDarkBoost * 0.45);
    emberChunkMat.emissiveIntensity = (1.2 + Math.cos(elapsed * 17) * 0.26) * (1 + curDarkBoost * 0.45);
  };

  updateRopeSegments(0, 0);

  let prevElapsed = 0;
  let prevSinAngle = Math.sin(0);
  let whipFlashTimer = 0;
  const WHIP_FLASH_DUR = 0.34;
  let tauntIdx = 0;
  let tauntTimer = 0;
  let wasLaughing = false;

  return {
    update: (
      elapsed: number,
      ropeAngle: number,
      laughIntensity: number,
      level = 1,
      darkness = 0
    ) => {
      const dt = Math.min(0.08, Math.max(0.001, elapsed - prevElapsed));
      prevElapsed = elapsed;
      const clampedDark = Math.max(0, Math.min(1, darkness));
      curDarkBoost = clampedDark;

      // Dim ambient moonlight down to pitch darkness so only fire, red eyes & purple auras shine!
      spookyMoonLight.intensity = 2.8 * (1 - clampedDark * 0.96);
      dogEyeLight.intensity = 1.9 + clampedDark * 2.1 + Math.sin(elapsed * 9) * 0.25;

      fireRockTex.offset.x = (elapsed * 0.14) % 1;
      updateRopeSegments(ropeAngle, elapsed);

      // Trigger fiery ground-impact whip-crack ("chicotazo") when the rope slams the floor
      const curSinAngle = Math.sin(ropeAngle);
      if (prevSinAngle >= -0.94 && curSinAngle < -0.94) {
        whipFlashTimer = WHIP_FLASH_DUR;
        whipFlash.visible = true;
        whipCore.visible = true;
        // Kick 5 bright fiery sparks/smoke puffs outward along the slam line
        for (let k = 0; k < 5; k++) {
          const sp = ropeSmokePool[smokeSpawnIdx % SMOKE_COUNT];
          smokeSpawnIdx += 1;
          const u = 0.15 + (k + Math.random() * 0.6) * 0.14;
          const sx = cx - ropeHalfSpan + ropeHalfSpan * 2 * u;
          sp.active = true;
          sp.age = 0;
          sp.life = 0.38 + Math.random() * 0.24;
          sp.vx = (Math.random() - 0.5) * 4.2;
          sp.vy = 2.4 + Math.random() * 2.2;
          sp.vz = (Math.random() < 0.5 ? -1 : 1) * (2.6 + Math.random() * 2.4);
          sp.mesh.position.set(sx, 0.18, cz);
          sp.mesh.scale.setScalar(0.5);
          sp.mesh.visible = true;
        }
      }
      prevSinAngle = curSinAngle;

      if (whipFlashTimer > 0) {
        whipFlashTimer = Math.max(0, whipFlashTimer - dt);
        const t = 1 - whipFlashTimer / WHIP_FLASH_DUR; // 0 -> 1
        const fade = Math.pow(1 - t, 1.7);
        whipFlash.scale.set(1, 1 + t * 2.35, 1);
        whipFlashMat.opacity = fade * 0.92;
        whipCore.scale.set(1, 1 + t * 0.9, 1);
        whipCoreMat.opacity = fade * 0.98;
        whipFlashLight.intensity = fade * (8.5 + clampedDark * 4.5);
        if (whipFlashTimer <= 0) {
          whipFlash.visible = false;
          whipCore.visible = false;
          whipFlashLight.intensity = 0;
        }
      }

      // Spawn curling dark smoke & ember puffs behind the spinning fiery rock rope
      smokeSpawnTimer += dt;
      if (smokeSpawnTimer >= 0.045) {
        smokeSpawnTimer = 0;
        const pIdx = smokeSpawnIdx % SMOKE_COUNT;
        smokeSpawnIdx += 1;
        const sp = ropeSmokePool[pIdx];
        const ptIdx = 2 + Math.floor(Math.random() * (SEGMENT_COUNT - 4));
        const origin = _pts[ptIdx];
        sp.active = true;
        sp.age = 0;
        sp.life = 0.72 + Math.random() * 0.4;
        sp.vx = (Math.random() - 0.5) * 0.8;
        sp.vy = 1.6 + Math.random() * 1.4;
        sp.vz = (Math.random() - 0.5) * 0.8;
        sp.mesh.position.copy(origin);
        sp.mesh.scale.setScalar(0.55);
        sp.mesh.visible = true;
      }
      for (let i = 0; i < SMOKE_COUNT; i++) {
        const sp = ropeSmokePool[i];
        if (!sp.active) continue;
        sp.age += dt;
        if (sp.age >= sp.life) {
          sp.active = false;
          sp.mesh.visible = false;
          continue;
        }
        const p = sp.age / sp.life;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.mesh.scale.setScalar(0.55 + p * 2.1);
        sp.mat.opacity = Math.sin(p * Math.PI) * 0.52;
      }

      // Demonic Nubelle continuously mocking, swaying, pulsing & wagging tail!
      const isLaughing = laughIntensity > 0.05;
      tauntTimer += dt;
      if ((isLaughing && !wasLaughing) || tauntTimer >= 2.6) {
        tauntTimer = 0;
        tauntIdx = (tauntIdx + 1) % TAUNT_PHRASES.length;
        drawTaunt(TAUNT_PHRASES[tauntIdx]);
      }
      wasLaughing = isLaughing;

      const mockBounce = Math.abs(Math.sin(elapsed * (isLaughing ? 18 : 6.2))) * (isLaughing ? 0.34 : 0.16);
      demonBodyPivot.position.y = 2.0 + Math.sin(elapsed * 2.4) * 0.16 + mockBounce;
      demonBodyPivot.position.x = Math.sin(elapsed * (isLaughing ? 5.2 : 2.8)) * 0.36;
      demonBodyPivot.rotation.z = Math.sin(elapsed * (isLaughing ? 8.0 : 3.4)) * (isLaughing ? 0.14 : 0.07);
      demonHeadPivot.rotation.x = isLaughing
        ? -0.18 - Math.sin(elapsed * 19) * 0.18
        : -0.05 + Math.sin(elapsed * 3.8) * 0.1;
      demonHeadPivot.rotation.z = Math.sin(elapsed * (isLaughing ? 9.5 : 4.2)) * (isLaughing ? 0.18 : 0.1);
      grinMesh.scale.y = isLaughing ? 1.2 + Math.abs(Math.sin(elapsed * 19)) * 0.85 : 0.95 + Math.abs(Math.sin(elapsed * 6)) * 0.3;
      demonHornMat.emissiveIntensity = (isLaughing ? 1.05 + Math.sin(elapsed * 16) * 0.35 : 0.58 + Math.sin(elapsed * 5) * 0.18) * (1 + clampedDark * 0.65);
      demonLight.intensity = (isLaughing ? 5.6 + Math.sin(elapsed * 18) * 1.2 : 4.2 + Math.sin(elapsed * 4.5) * 0.7) * (1 + clampedDark * 0.55);
      demonEyeLight.intensity = (isLaughing ? 5.2 : 3.2) + clampedDark * 3.8 + Math.sin(elapsed * 15) * 0.6;
      demonAuraMat.opacity = 0.18 + clampedDark * 0.28 + Math.sin(elapsed * 6.5) * 0.06;
      demonAuraHalo.rotation.z = -elapsed * 0.65;
      const auraS = 1 + Math.sin(elapsed * 4.2) * 0.08 + (isLaughing ? 0.14 : 0);
      demonAuraHalo.scale.set(auraS, auraS, 1);
      demonCrimsonGlowMat.opacity = isLaughing ? 0.72 + Math.sin(elapsed * 14) * 0.16 : 0.5 + Math.sin(elapsed * 3.5) * 0.1;
      demonTailPivot.rotation.y = Math.sin(elapsed * (isLaughing ? 13.5 : 9.2)) * 0.78;
      demonTailPivot.rotation.x = Math.sin(elapsed * 4.6) * 0.16;
      demonRing.rotation.z = elapsed * (isLaughing ? 1.6 : 0.9);

      const tauntScalePulse = isLaughing ? 1.18 + Math.sin(elapsed * 18) * 0.09 : 1.0 + Math.sin(elapsed * 4.5) * 0.05;
      demonTauntSprite.scale.set(4.8 * tauntScalePulse, 1.8 * tauntScalePulse, 1);
      demonTauntSprite.position.y = 7.25 + Math.sin(elapsed * 4.2) * 0.22 + (isLaughing ? 0.2 : 0);

      // Update Spectator Demons rising from the shadows as the fiery rope accelerates!
      let activeCount = 0;
      for (let i = 0; i < spectatorDemons.length; i++) {
        const sd = spectatorDemons[i];
        const wantsShow = clampedDark > 0.12 && level >= sd.minLevel;
        const targetAppear = wantsShow ? 1 : 0;
        sd.appear += (targetAppear - sd.appear) * Math.min(1, dt * 2.2);
        if (sd.appear <= 0.02) {
          sd.group.visible = false;
          continue;
        }
        sd.group.visible = true;
        activeCount += sd.appear;
        const riseY = -4.2 * (1 - sd.appear) + Math.abs(Math.sin(elapsed * (3.8 + level * 0.9) + sd.phase)) * 0.28 * sd.appear;
        sd.group.position.set(sd.baseX, riseY, sd.baseZ);
        sd.group.rotation.z = Math.sin(elapsed * (2.6 + level * 0.45) + sd.phase) * 0.06;
        const pulse = 0.88 + Math.sin(elapsed * 7 + sd.phase) * 0.14;
        sd.auraMat.opacity = sd.appear * (0.2 + clampedDark * 0.16) * pulse;
        sd.ringMat.opacity = sd.appear * (0.48 + clampedDark * 0.34) * pulse;
        sd.auraShell.scale.set(0.92 * pulse, 1.32 * pulse, 0.92 * pulse);
        sd.ring.rotation.z = elapsed * (i % 2 === 0 ? 1.1 : -1.1);
      }
      const crowdRatio = Math.min(1, activeCount / 6.5);
      purpleCrowdLights[0].intensity = crowdRatio * (4.6 + clampedDark * 2.8) + Math.sin(elapsed * 5.1) * 0.45 * crowdRatio;
      purpleCrowdLights[1].intensity = crowdRatio * (5.4 + clampedDark * 3.2) + Math.cos(elapsed * 4.4) * 0.55 * crowdRatio;
      purpleCrowdLights[2].intensity = crowdRatio * (4.6 + clampedDark * 2.8) + Math.sin(elapsed * 5.8 + 1.3) * 0.45 * crowdRatio;

      // Sinister Dog Crank + Evil Laugh Animation
      crankArmPivot.rotation.x = ropeAngle;
      const laughSpeed = laughIntensity > 0.2 ? 22 : 12;
      const laughWave = Math.abs(Math.sin(elapsed * laughSpeed));
      jawPivot.rotation.x = 0.08 + laughWave * (0.28 + laughIntensity * 0.22);
      dogHeadPivot.rotation.x = -0.06 - laughWave * 0.12;
      dogHeadPivot.rotation.z = Math.sin(elapsed * 5.2) * 0.07;
      dogBodyPivot.position.y = 0.9 + Math.abs(Math.sin(elapsed * 7.5)) * 0.07;
      tailPivot.rotation.y = Math.sin(elapsed * 10) * 0.55;

      // Fiery forest embers floating gently
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i];
        f.mesh.position.x = f.baseX + Math.sin(elapsed * 1.1 + f.phase) * 0.85;
        f.mesh.position.y = 1.4 + Math.sin(elapsed * 1.8 + f.phase * 1.7) * 0.45;
        f.mesh.position.z = f.baseZ + Math.cos(elapsed * 0.9 + f.phase) * 0.85;
      }
    },

    checkRopeHit: (
      px: number,
      py: number,
      pz: number,
      ropeAngle: number
    ): boolean => {
      const startX = cx - ropeHalfSpan;
      const endX = cx + ropeHalfSpan;
      if (px <= startX + 0.6 || px >= endX - 0.6) return false;
      const u = (px - startX) / (endX - startX);
      const sag = Math.sin(u * Math.PI);
      const ropeY = ropeAnchorY + Math.sin(ropeAngle) * ropeSagRadius * sag;
      const ropeZ = cz + Math.cos(ropeAngle) * ropeSagRadius * sag;

      // Rope is dangerous when sweeping through the lower half near the player's body/feet
      if (ropeY > 0.78) return false;
      const dz = Math.abs(pz - ropeZ);
      if (dz > 0.46) return false;
      // If player jumped cleanly above the rope height + clearance, they are safe!
      return py < ropeY + 0.2;
    },

    getStartPositions: () => ({
      p1: { x: cx - 1.9, z: cz, yaw: Math.PI / 2 },
      p2: { x: cx + 1.9, z: cz, yaw: -Math.PI / 2 },
    }),
  };
}
