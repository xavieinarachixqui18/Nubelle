import * as THREE from 'three';

export interface ScreamGiantRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftFootGroup: THREE.Group;
  rightFootGroup: THREE.Group;
  leftArmGroup: THREE.Group;
  rightArmGroup: THREE.Group;
  setFootScale: (scale: number) => void;
  setMaskVisible: (visible: boolean) => void;
  update: (elapsed: number, isMoving: boolean, footTier: number) => void;
  dispose: () => void;
}

function createScreamMaskTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Pale bone-white Ghostface mask shading
  const grad = ctx.createRadialGradient(128, 114, 16, 128, 128, 134);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.7, '#f1eff5');
  grad.addColorStop(1, '#cfd0dc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle cheekbone & temple hollows
  ctx.fillStyle = 'rgba(130, 132, 152, 0.25)';
  ctx.beginPath();
  ctx.ellipse(54, 150, 20, 42, 0.22, 0, Math.PI * 2);
  ctx.ellipse(202, 150, 20, 42, -0.22, 0, Math.PI * 2);
  ctx.fill();

  // Iconic weeping downward-slanted hollow black eyes
  const drawEye = (cx: number, dir: number) => {
    ctx.save();
    ctx.translate(cx, 92);
    ctx.rotate(dir * 0.24);
    ctx.fillStyle = '#09090d';
    ctx.beginPath();
    ctx.moveTo(-26, -12);
    ctx.quadraticCurveTo(0, -24, 24, -4);
    ctx.quadraticCurveTo(28, 18, 6, 30);
    ctx.quadraticCurveTo(-20, 26, -26, -12);
    ctx.closePath();
    ctx.fill();

    // Faint menacing inner pinpoint gleam
    ctx.fillStyle = 'rgba(255, 58, 72, 0.85)';
    ctx.beginPath();
    ctx.arc(0, 2, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawEye(84, -1);
  drawEye(172, 1);

  // Twin vertical narrow nostrils
  ctx.fillStyle = '#111118';
  ctx.beginPath();
  ctx.ellipse(119, 134, 4.5, 11, 0.16, 0, Math.PI * 2);
  ctx.ellipse(137, 134, 4.5, 11, -0.16, 0, Math.PI * 2);
  ctx.fill();

  // Iconic elongated vertical gaping scream mouth
  ctx.fillStyle = '#07070b';
  ctx.beginPath();
  ctx.moveTo(128, 152);
  ctx.bezierCurveTo(156, 154, 158, 198, 146, 224);
  ctx.bezierCurveTo(138, 244, 118, 244, 110, 224);
  ctx.bezierCurveTo(98, 198, 100, 154, 128, 152);
  ctx.closePath();
  ctx.fill();

  // Rim shadow around scream mouth
  ctx.strokeStyle = 'rgba(40, 42, 58, 0.45)';
  ctx.lineWidth = 4;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export function createScreamGiantRig(maxAnisotropy = 4): ScreamGiantRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const cloakMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x13131b,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const cloakHemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1f1e2c,
      roughness: 0.78,
      metalness: 0.08,
    })
  );
  const bootMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x252430,
      roughness: 0.36,
      metalness: 0.28,
    })
  );
  const bootSoleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8f1122,
      emissive: 0x45050d,
      emissiveIntensity: 0.35,
      roughness: 0.48,
      metalness: 0.14,
    })
  );
  const maskTex = trackTex(createScreamMaskTexture(maxAnisotropy));
  const maskMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: maskTex,
      roughness: 0.3,
      metalness: 0.04,
    })
  );
  const maskBackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x09090e,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const gloveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1a22,
      roughness: 0.55,
      metalness: 0.12,
    })
  );
  const outlineMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x050508, side: THREE.BackSide })
  );

  const addOutline = (mesh: THREE.Mesh, s = 1.06) => {
    const hull = new THREE.Mesh(mesh.geometry, outlineMat);
    hull.scale.setScalar(s);
    mesh.add(hull);
  };

  const root = new THREE.Group();
  root.name = 'ScreamGiant';

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // 1. Oversized Boots pivoted at ground bottom-center (y = 0) so foot growth never clips underground
  const buildGiantFoot = (xOffset: number): THREE.Group => {
    const footPivot = new THREE.Group();
    footPivot.position.set(xOffset, 0, 0);

    // Thick crimson horror tread sole (height 0.12, bottom at y = 0)
    const sole = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.46, 0.12, 0.72)),
      bootSoleMat
    );
    sole.position.set(0, 0.06, 0.12);
    sole.castShadow = true;
    addOutline(sole, 1.05);

    // Heavy rounded toe & boot upper
    const bootUpper = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.28, 0.64)),
      bootMat
    );
    bootUpper.position.set(0, 0.24, 0.1);
    bootUpper.castShadow = true;
    addOutline(bootUpper, 1.05);

    const toeCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.22, 12, 10)),
      bootMat
    );
    toeCap.scale.set(1, 0.75, 1.15);
    toeCap.position.set(0, 0.2, 0.38);
    toeCap.castShadow = true;

    const ankleCuff = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.21, 0.34, 12)),
      cloakHemMat
    );
    ankleCuff.position.set(0, 0.5, 0);
    ankleCuff.castShadow = true;

    footPivot.add(sole, bootUpper, toeCap, ankleCuff);
    return footPivot;
  };

  const leftFootGroup = buildGiantFoot(-0.3);
  const rightFootGroup = buildGiantFoot(0.3);
  root.add(leftFootGroup, rightFootGroup);

  // 2. Flowing Jagged Black Ghostface Robe / Cloak (upper torso + draped robe skirt)
  const robeLower = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.42, 0.72, 1.25, 12)),
    cloakMat
  );
  robeLower.position.set(0, 1.04, 0);
  robeLower.castShadow = true;
  addOutline(robeLower, 1.04);

  const robeChest = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.54, 0.44, 0.72, 12)),
    cloakMat
  );
  robeChest.position.set(0, 1.72, 0);
  robeChest.castShadow = true;
  addOutline(robeChest, 1.04);

  // Draped shoulder mantle & eerie crimson collar trim
  const shoulderMantle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.64, 0.56, 0.22, 14)),
    cloakHemMat
  );
  shoulderMantle.position.set(0, 2.02, -0.02);
  shoulderMantle.castShadow = true;

  const capeBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.92, 1.38, 0.14)),
    cloakHemMat
  );
  capeBack.position.set(0, 1.34, -0.36);
  capeBack.rotation.x = 0.1;
  capeBack.castShadow = true;

  bodyGroup.add(robeLower, robeChest, shoulderMantle, capeBack);

  // 3. Long Draped Sleeves & Clawed Arms reaching forward while chasing
  const buildArm = (side: number): THREE.Group => {
    const armG = new THREE.Group();
    armG.position.set(side * 0.58, 1.94, 0.04);

    const upperSleeve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 0.72, 10)),
      cloakMat
    );
    upperSleeve.position.set(0, -0.32, 0.12);
    upperSleeve.rotation.x = -0.52;
    upperSleeve.castShadow = true;
    addOutline(upperSleeve, 1.06);

    const cuffRibbon = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.24, 0.34, 4)),
      cloakHemMat
    );
    cuffRibbon.position.set(0, -0.56, 0.26);
    cuffRibbon.rotation.x = Math.PI - 0.52;

    const hand = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.13, 10, 10)),
      gloveMat
    );
    hand.position.set(0, -0.66, 0.34);
    hand.castShadow = true;

    armG.add(upperSleeve, cuffRibbon, hand);
    return armG;
  };
  const leftArmGroup = buildArm(-1);
  const rightArmGroup = buildArm(1);
  bodyGroup.add(leftArmGroup, rightArmGroup);

  // 4. Hooded Head + Iconic Elongated Scream Mask
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.38, 0.04);
  bodyGroup.add(headGroup);

  // Deep black shroud cowl framing the white face
  const hoodBack = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.56, 16, 14)),
    cloakMat
  );
  hoodBack.scale.set(1.02, 1.18, 1.06);
  hoodBack.position.set(0, 0.08, -0.06);
  hoodBack.castShadow = true;
  addOutline(hoodBack, 1.05);

  const hoodPeak = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.46, 0.44, 8)),
    cloakMat
  );
  hoodPeak.position.set(0, 0.62, -0.14);
  hoodPeak.rotation.x = -0.32;
  hoodPeak.castShadow = true;

  // Sculpted elongated white Scream mask front
  const maskBase = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.44, 18, 16)),
    maskBackMat
  );
  maskBase.scale.set(0.86, 1.24, 0.72);
  maskBase.position.set(0, 0.02, 0.24);

  const maskFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.76, 1.02)),
    maskMat
  );
  maskFace.position.set(0, 0.0, 0.56);

  // Slight curved chin extension under the screaming jaw
  const maskChin = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.24, 0.32, 10)),
    maskMat
  );
  maskChin.rotation.x = Math.PI;
  maskChin.scale.set(1.1, 1, 0.55);
  maskChin.position.set(0, -0.44, 0.42);

  headGroup.add(hoodBack, hoodPeak, maskBase, maskFace, maskChin);

  let footScale = 1;
  const setFootScale = (scale: number) => {
    footScale = Math.max(1, scale);
    leftFootGroup.scale.setScalar(footScale);
    rightFootGroup.scale.setScalar(footScale);
    // Widen stance slightly as feet expand so boots never overlap each other
    const stanceHalf = 0.28 + (footScale - 1) * 0.14;
    leftFootGroup.position.x = -stanceHalf;
    rightFootGroup.position.x = stanceHalf;
  };

  const update = (elapsed: number, isMoving: boolean, footTier: number) => {
    const strideFreq = 6.2 + Math.min(4, footTier * 0.6);
    const stepAmp = isMoving ? 0.34 : 0.06;
    const leftSwing = Math.sin(elapsed * strideFreq);
    const rightSwing = -leftSwing;

    leftFootGroup.position.z = leftSwing * stepAmp;
    leftFootGroup.position.y = Math.max(0, leftSwing) * (isMoving ? 0.16 : 0.02);

    rightFootGroup.position.z = rightSwing * stepAmp;
    rightFootGroup.position.y = Math.max(0, rightSwing) * (isMoving ? 0.16 : 0.02);

    bodyGroup.position.y = isMoving ? Math.abs(Math.cos(elapsed * strideFreq)) * 0.12 : Math.sin(elapsed * 2.2) * 0.04;
    bodyGroup.rotation.z = isMoving ? Math.sin(elapsed * strideFreq) * 0.055 : 0;

    leftArmGroup.rotation.x = isMoving ? -0.35 + rightSwing * 0.42 : -0.25 + Math.sin(elapsed * 2.4) * 0.08;
    rightArmGroup.rotation.x = isMoving ? -0.35 + leftSwing * 0.42 : -0.25 - Math.sin(elapsed * 2.4) * 0.08;
    headGroup.rotation.z = Math.sin(elapsed * 3.1) * 0.06;
    headGroup.rotation.y = Math.sin(elapsed * 1.9) * 0.07;
  };

  const setMaskVisible = (visible: boolean) => {
    maskBase.visible = visible;
    maskFace.visible = visible;
    maskChin.visible = visible;
  };

  return {
    root,
    bodyGroup,
    headGroup,
    leftFootGroup,
    rightFootGroup,
    leftArmGroup,
    rightArmGroup,
    setFootScale,
    setMaskVisible,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
