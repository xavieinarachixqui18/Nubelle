import * as THREE from 'three';

export type PetKind = 'fluffyDog' | 'sphynxCat';

export interface PetRig {
  kind: PetKind;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    velX: number,
    velZ: number,
    yawDelta: number,
    hopY: number,
    moodBoost: number,
    isPlaying: boolean
  ) => void;
  triggerPetEffect: () => void;
  triggerPlayEffect: () => void;
  dispose: () => void;
}

function createSphynxIrisTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const cx = 128;
  const cy = 128;

  // Glossy bright sclera base
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(0, 0, 256, 256);

  // Faint realistic capillary shading near far edges
  const scleraGrad = ctx.createRadialGradient(cx, cy, 80, cx, cy, 128);
  scleraGrad.addColorStop(0, 'rgba(255,253,248,0)');
  scleraGrad.addColorStop(1, 'rgba(232,190,185,0.42)');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Dark outer limbal ring for intense bulging-eye contrast
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.fillStyle = '#0e2920';
  ctx.fill();

  // Vivid emerald -> chartreuse -> golden-amber iris gradient
  const irisGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 92);
  irisGrad.addColorStop(0.0, '#ffe866');
  irisGrad.addColorStop(0.32, '#99ef3b');
  irisGrad.addColorStop(0.68, '#1ec46b');
  irisGrad.addColorStop(0.92, '#0a6e4b');
  irisGrad.addColorStop(1.0, '#072a20');
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.fillStyle = irisGrad;
  ctx.fill();

  // Fine radial iris striations (high detail close-up)
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2;
    const len = 32 + (i % 3) * 18;
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(255, 252, 190, 0.42)' : 'rgba(6, 56, 38, 0.36)';
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 24, Math.sin(ang) * 24);
    ctx.lineTo(Math.cos(ang) * (36 + len), Math.sin(ang) * (36 + len));
    ctx.stroke();
  }
  ctx.restore();

  // Crisp glossy feline vertical slit pupil
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#07060b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Bright curved corneal catchlights (double sparkle!)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath();
  ctx.ellipse(cx - 28, cy - 30, 17, 11, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 26, cy + 28, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Subtle rim shine at bottom edge of iris
  ctx.strokeStyle = 'rgba(180, 255, 210, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 80, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createRainbowBackpackTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const bands = [
    '#ff3366',
    '#ff8822',
    '#ffe033',
    '#33dd77',
    '#22bbff',
    '#9955ff',
    '#ff55bb',
  ];
  const bh = 256 / bands.length;
  bands.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, idx * bh, 256, bh + 2);
  });

  // Diagonal glossy shine stripes
  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(-0.45);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(-180, -34, 360, 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(-180, 18, 360, 14);
  ctx.restore();

  // White quilted border stitching
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.setLineDash([]);

  // Dark crisp cartoon trim
  ctx.strokeStyle = '#24142b';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 248);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

/**
 * Super fluffy dog pet with spring-physics swaying fur tufts around its mane,
 * cheeks, back, hips, legs, and tail plume.
 */
export function buildFluffyDogPet(): PetRig {
  const disposables: { dispose: () => void }[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const furCreamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbe8cc, roughness: 0.92, metalness: 0.0 })
  );
  const furGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6be8a, roughness: 0.9, metalness: 0.0 })
  );
  const furWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.95, metalness: 0.0 })
  );
  const noseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a1518, roughness: 0.22, metalness: 0.1 })
  );
  const tongueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff6b8b, roughness: 0.35 })
  );
  const collarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6294b, roughness: 0.42 })
  );
  const bellMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffd740, roughness: 0.18, metalness: 0.85 })
  );
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x141016, roughness: 0.12, metalness: 0.05 })
  );
  const shineMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));

  // Soft contact shadow disk grounded at y = 0.015
  const shadowGeo = trackGeo(new THREE.CircleGeometry(0.46, 18));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x1a1220,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    })
  );
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

  // Core torso (fluffy cloud-like oval)
  const torso = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.28, 14, 12)),
    furCreamMat
  );
  torso.scale.set(0.95, 0.88, 1.38);
  torso.position.set(0, 0.38, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // 4 chunky paws/legs
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.24, 10));
  const pawGeo = trackGeo(new THREE.SphereGeometry(0.09, 10, 8));
  const legs: THREE.Group[] = [];
  [
    [-0.15, 0.22],
    [0.15, 0.22],
    [-0.16, -0.22],
    [0.16, -0.22],
  ].forEach(([lx, lz]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 0.24, lz);
    const leg = new THREE.Mesh(legGeo, furGoldMat);
    leg.position.y = -0.11;
    leg.castShadow = true;
    const paw = new THREE.Mesh(pawGeo, furWhiteMat);
    paw.scale.set(1.05, 0.62, 1.25);
    paw.position.set(0, -0.21, 0.04);
    legPivot.add(leg, paw);
    bodyGroup.add(legPivot);
    legs.push(legPivot);
  });

  // Collar & shiny golden bell
  const collar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.21, 0.036, 8, 18)),
    collarMat
  );
  collar.rotation.x = Math.PI * 0.42;
  collar.position.set(0, 0.5, 0.24);
  const bell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 8)), bellMat);
  bell.position.set(0, 0.41, 0.42);
  bodyGroup.add(collar, bell);

  // Fluffy head group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0.34);
  const head = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.23, 14, 12)),
    furCreamMat
  );
  head.scale.set(1.08, 0.96, 1.0);
  head.castShadow = true;
  headGroup.add(head);

  // Snout + shiny black nose + cute blep tongue
  const snout = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.11, 12, 10)),
    furWhiteMat
  );
  snout.scale.set(1.08, 0.85, 1.15);
  snout.position.set(0, -0.04, 0.2);
  const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.046, 10, 8)), noseMat);
  nose.scale.set(1.25, 0.88, 0.9);
  nose.position.set(0, -0.01, 0.31);
  const tongue = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.058, 0.09, 0.025)),
    tongueMat
  );
  tongue.position.set(0, -0.1, 0.28);
  tongue.rotation.x = -0.35;
  headGroup.add(snout, nose, tongue);

  // Expressive cute eyes with white specular catchlights
  [-0.088, 0.088].forEach((ex) => {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 10, 8)), eyeMat);
    eye.position.set(ex, 0.045, 0.195);
    const sparkle = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.014, 6, 6)),
      shineMat
    );
    sparkle.position.set(ex - 0.012, 0.06, 0.23);
    headGroup.add(eye, sparkle);
  });

  // Floppy fluffy ears (spring pivots)
  const earGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
  const earPivots: THREE.Group[] = [];
  [-1, 1].forEach((side) => {
    const ep = new THREE.Group();
    ep.position.set(side * 0.2, 0.1, 0.0);
    const ear = new THREE.Mesh(earGeo, furGoldMat);
    ear.scale.set(0.65, 1.45, 0.95);
    ear.position.set(side * 0.03, -0.09, -0.02);
    ear.rotation.z = side * -0.22;
    ear.castShadow = true;
    ep.add(ear);
    headGroup.add(ep);
    earPivots.push(ep);
  });
  bodyGroup.add(headGroup);

  // Curled fluffy tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.48, -0.34);
  const tailBase = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.11, 10, 8)),
    furCreamMat
  );
  tailBase.position.set(0, 0.08, -0.06);
  const tailMid = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.13, 10, 8)),
    furWhiteMat
  );
  tailMid.position.set(0, 0.2, -0.08);
  const tailTip = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.105, 10, 8)),
    furGoldMat
  );
  tailTip.position.set(0, 0.3, -0.01);
  tailPivot.add(tailBase, tailMid, tailTip);
  bodyGroup.add(tailPivot);

  // === SPRING-PHYSICS FUR TUFTS (18 fluffy clumps that sway, bounce & lag!) ===
  interface FurTuft {
    pivot: THREE.Group;
    restRx: number;
    restRz: number;
    rx: number;
    rz: number;
    vrx: number;
    vrz: number;
    stiffness: number;
    damping: number;
    weight: number;
    phase: number;
  }
  const furTufts: FurTuft[] = [];
  const tuftGeo = trackGeo(new THREE.ConeGeometry(0.095, 0.21, 7));
  tuftGeo.translate(0, 0.075, 0);

  const addTuft = (
    parent: THREE.Object3D,
    px: number,
    py: number,
    pz: number,
    sx: number,
    sy: number,
    sz: number,
    restRx: number,
    restRz: number,
    mat: THREE.Material,
    weight = 1.0
  ) => {
    const p = new THREE.Group();
    p.position.set(px, py, pz);
    p.rotation.set(restRx, 0, restRz);
    const mesh = new THREE.Mesh(tuftGeo, mat);
    mesh.scale.set(sx, sy, sz);
    p.add(mesh);
    parent.add(p);
    furTufts.push({
      pivot: p,
      restRx,
      restRz,
      rx: restRx,
      rz: restRz,
      vrx: 0,
      vrz: 0,
      stiffness: 42 + Math.random() * 24,
      damping: 5.5 + Math.random() * 2.2,
      weight,
      phase: furTufts.length * 0.67,
    });
  };

  // Fluffy lion-like chest mane & ruff around neck
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI * 0.65 + (i / 5) * Math.PI * 1.3;
    addTuft(
      bodyGroup,
      Math.sin(ang) * 0.22,
      0.46 + (i === 2 || i === 3 ? -0.06 : 0.02),
      0.24 + Math.cos(ang) * 0.14,
      1.15,
      1.1,
      0.95,
      Math.PI * 0.72,
      -Math.sin(ang) * 0.55,
      i % 2 === 0 ? furWhiteMat : furCreamMat,
      1.25
    );
  }
  // Fluffy back crest plumes
  for (let i = 0; i < 5; i++) {
    addTuft(
      bodyGroup,
      (i % 2 === 0 ? -1 : 1) * 0.08,
      0.58 - i * 0.015,
      0.16 - i * 0.13,
      1.25,
      0.95,
      1.0,
      -0.85,
      (i % 2 === 0 ? 1 : -1) * 0.35,
      i % 2 === 0 ? furCreamMat : furGoldMat,
      1.1
    );
  }
  // Side hip & cheek swaying fur tufts
  [-1, 1].forEach((side) => {
    addTuft(bodyGroup, side * 0.26, 0.39, 0.08, 1.05, 1.15, 0.9, -0.35, side * -1.15, furWhiteMat, 1.35);
    addTuft(bodyGroup, side * 0.25, 0.37, -0.18, 1.05, 1.15, 0.9, -0.45, side * -1.1, furCreamMat, 1.35);
    // Cheek ruffs on head
    addTuft(headGroup, side * 0.22, -0.02, 0.08, 0.92, 0.95, 0.85, 0.15, side * -1.25, furWhiteMat, 1.4);
  });
  // Tail tip fluff tuft
  addTuft(tailPivot, 0, 0.31, -0.02, 1.05, 1.1, 0.95, -0.45, 0, furWhiteMat, 1.5);

  let petTimer = 0;
  let playTimer = 0;

  return {
    kind: 'fluffyDog',
    root,
    bodyGroup,
    headGroup,
    triggerPetEffect: () => {
      petTimer = 1.6;
      furTufts.forEach((ft) => {
        ft.vrx += (Math.random() - 0.5) * 9;
        ft.vrz += (Math.random() - 0.5) * 11;
      });
    },
    triggerPlayEffect: () => {
      playTimer = 2.0;
      furTufts.forEach((ft) => {
        ft.vrx += (Math.random() - 0.5) * 14;
        ft.vrz += (Math.random() - 0.5) * 14;
      });
    },
    update: (dt, elapsed, velX, velZ, yawDelta, hopY, _moodBoost, isPlaying) => {
      const safeDt = Math.min(dt, 0.05);
      const speed = Math.hypot(velX, velZ);
      const moving = speed > 0.25;

      if (petTimer > 0) petTimer = Math.max(0, petTimer - safeDt);
      if (playTimer > 0) playTimer = Math.max(0, playTimer - safeDt);

      // Trotting legs & joyful hop
      const stride = moving ? Math.sin(elapsed * 14.5) * Math.min(0.65, speed * 0.09) : 0;
      legs[0].rotation.x = stride;
      legs[1].rotation.x = -stride;
      legs[2].rotation.x = -stride;
      legs[3].rotation.x = stride;

      const bounce =
        playTimer > 0 || isPlaying
          ? Math.abs(Math.sin(elapsed * 12)) * 0.42
          : petTimer > 0
            ? Math.abs(Math.sin(elapsed * 10)) * 0.16
            : moving
              ? Math.abs(Math.sin(elapsed * 14.5)) * 0.075
              : Math.sin(elapsed * 3.0) * 0.015;
      bodyGroup.position.y = Math.max(0, bounce);
      bodyGroup.rotation.y = playTimer > 0 ? elapsed * 9.0 : 0;

      // Tail wag faster when petted or playing
      const wagSpeed = petTimer > 0 || playTimer > 0 ? 18 : moving ? 12 : 6;
      const wagAmp = petTimer > 0 || playTimer > 0 ? 0.65 : 0.34;
      tailPivot.rotation.z = Math.sin(elapsed * wagSpeed) * wagAmp;

      // Head tilt & floppy ear bounce
      headGroup.rotation.z =
        petTimer > 0 ? Math.sin(elapsed * 9) * 0.22 : Math.sin(elapsed * 2.2) * 0.05;
      earPivots[0].rotation.z = Math.abs(Math.sin(elapsed * 8.5)) * 0.12 + Math.min(0.35, speed * 0.04);
      earPivots[1].rotation.z = -(Math.abs(Math.sin(elapsed * 8.5)) * 0.12 + Math.min(0.35, speed * 0.04));

      // Second-order spring physics on every single fur tuft!
      const breezeX = Math.sin(elapsed * 2.9) * 0.12;
      const breezeZ = Math.cos(elapsed * 2.4) * 0.1;
      const dragBack = THREE.MathUtils.clamp(speed * 0.075, 0, 0.72);
      const turnWhip = THREE.MathUtils.clamp(yawDelta * 8.0, -0.95, 0.95);
      const verticalLag = THREE.MathUtils.clamp(hopY * 0.35 + (moving ? Math.cos(elapsed * 14.5) * 0.16 : 0), -0.45, 0.55);

      for (let i = 0; i < furTufts.length; i++) {
        const ft = furTufts[i];
        const flutter = Math.sin(elapsed * 6.5 + ft.phase) * 0.08 * ft.weight;
        const targetRx = ft.restRx - (dragBack + verticalLag) * ft.weight + breezeX + flutter;
        const targetRz = ft.restRz + turnWhip * ft.weight + breezeZ + flutter * 0.7;
        const ax = (targetRx - ft.rx) * ft.stiffness - ft.vrx * ft.damping;
        const az = (targetRz - ft.rz) * ft.stiffness - ft.vrz * ft.damping;
        ft.vrx += ax * safeDt;
        ft.vrz += az * safeDt;
        ft.rx += ft.vrx * safeDt;
        ft.rz += ft.vrz * safeDt;
        ft.pivot.rotation.x = ft.rx;
        ft.pivot.rotation.z = ft.rz;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Hairless Sphynx Cat pet with shiny wrinkled skin and extra-detailed
 * oversized bulging emerald-gold eyes!
 */
export function buildSphynxCatPet(maxAnisotropy: number): PetRig {
  const disposables: { dispose: () => void }[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Shiny warm peach-pink hairless skin (clearcoat gives authentic glossy sheen!)
  const skinMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf2bfa7,
      roughness: 0.24,
      metalness: 0.03,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
    })
  );
  const wrinkleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9927b,
      roughness: 0.34,
      metalness: 0.02,
    })
  );
  const earInnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59aaa,
      roughness: 0.36,
    })
  );
  const noseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6778d,
      roughness: 0.22,
    })
  );
  const collarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7b3fe4,
      roughness: 0.35,
      metalness: 0.15,
    })
  );
  const gemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3ef0d8,
      emissive: 0x17c7b0,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.65,
    })
  );

  // Contact shadow disk
  const shadow = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.4, 18)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x1a1220,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      })
    )
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

  // Sleek slender torso + belly pouch
  const torso = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.155, 0.36, 10, 14)),
    skinMat
  );
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.35, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Characteristic neck/shoulder/back skin wrinkle folds
  const wrinkleRingGeo = trackGeo(new THREE.TorusGeometry(0.155, 0.016, 6, 16));
  [-0.08, 0.0, 0.08, 0.16].forEach((wz, wi) => {
    const fold = new THREE.Mesh(wrinkleRingGeo, wrinkleMat);
    fold.position.set(0, 0.365, wz);
    fold.scale.set(0.95 - wi * 0.02, 0.88, 1);
    bodyGroup.add(fold);
  });

  // Slender shiny legs
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.038, 0.28, 10));
  const pawGeo = trackGeo(new THREE.SphereGeometry(0.05, 8, 8));
  const legs: THREE.Group[] = [];
  [
    [-0.105, 0.19],
    [0.105, 0.19],
    [-0.115, -0.19],
    [0.115, -0.19],
  ].forEach(([lx, lz]) => {
    const lp = new THREE.Group();
    lp.position.set(lx, 0.27, lz);
    const leg = new THREE.Mesh(legGeo, skinMat);
    leg.position.y = -0.13;
    leg.castShadow = true;
    const paw = new THREE.Mesh(pawGeo, skinMat);
    paw.scale.set(1.0, 0.6, 1.25);
    paw.position.set(0, -0.25, 0.025);
    lp.add(leg, paw);
    bodyGroup.add(lp);
    legs.push(lp);
  });

  // Slim neck & jewel collar
  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.088, 0.115, 0.18, 12)),
    skinMat
  );
  neck.position.set(0, 0.48, 0.21);
  neck.rotation.x = 0.22;
  const collar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.11, 0.022, 8, 16)),
    collarMat
  );
  collar.rotation.x = Math.PI * 0.44;
  collar.position.set(0, 0.45, 0.22);
  const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.042, 0)), gemMat);
  gem.position.set(0, 0.42, 0.33);
  bodyGroup.add(neck, collar, gem);

  // Wedge-shaped Sphynx head with wrinkles & HUGE bat-like ears
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.61, 0.28);
  const skull = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.165, 16, 14)),
    skinMat
  );
  skull.scale.set(1.02, 0.94, 1.08);
  skull.castShadow = true;
  headGroup.add(skull);

  // Forehead wrinkle arcs
  for (let w = 0; w < 3; w++) {
    const brow = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.08 - w * 0.014, 0.009, 6, 12, Math.PI * 0.65)),
      wrinkleMat
    );
    brow.rotation.z = Math.PI * 0.18;
    brow.rotation.x = 0.45;
    brow.position.set(0, 0.09 + w * 0.024, 0.145 - w * 0.02);
    headGroup.add(brow);
  }

  // Sculpted cheekbones & delicate triangular pink nose
  const muzzle = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.072, 12, 10)),
    skinMat
  );
  muzzle.scale.set(1.18, 0.72, 1.15);
  muzzle.position.set(0, -0.055, 0.165);
  const nose = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.028, 0.036, 4)),
    noseMat
  );
  nose.rotation.x = Math.PI * 0.55;
  nose.position.set(0, -0.035, 0.245);
  headGroup.add(muzzle, nose);

  // Oversized iconic Sphynx bat ears
  const outerEarGeo = trackGeo(new THREE.ConeGeometry(0.1, 0.26, 4));
  const innerEarGeo = trackGeo(new THREE.ConeGeometry(0.068, 0.2, 4));
  [-1, 1].forEach((side) => {
    const eg = new THREE.Group();
    eg.position.set(side * 0.135, 0.12, -0.01);
    eg.rotation.set(-0.08, side * 0.25, side * -0.44);
    const outer = new THREE.Mesh(outerEarGeo, skinMat);
    outer.position.y = 0.1;
    outer.castShadow = true;
    const inner = new THREE.Mesh(innerEarGeo, earInnerMat);
    inner.position.set(0, 0.09, 0.032);
    eg.add(outer, inner);
    headGroup.add(eg);
  });

  // === EXTRA-DETAILED BULGING EYES (Signature Feature!) ===
  const irisTex = trackTex(createSphynxIrisTexture(maxAnisotropy));
  const irisEyeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: irisTex,
      roughness: 0.08,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      emissive: 0x163826,
      emissiveIntensity: 0.26,
    })
  );
  const corneaGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
      roughness: 0.02,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      depthWrite: false,
    })
  );
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc27a66,
      roughness: 0.42,
    })
  );
  const scleraSphereGeo = trackGeo(new THREE.SphereGeometry(0.095, 20, 16));
  const corneaGeo = trackGeo(new THREE.SphereGeometry(0.101, 18, 14));
  const rimGeo = trackGeo(new THREE.TorusGeometry(0.094, 0.015, 8, 18));

  const eyeGroups: THREE.Group[] = [];
  [-0.086, 0.086].forEach((ex) => {
    const eg = new THREE.Group();
    // Placed proudly forward so they visibly bulge out from the skull!
    eg.position.set(ex, 0.028, 0.145);

    // Sculpted eyelid socket rim
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.z = -0.025;
    eg.add(rim);

    // Detailed bulging eyeball (rotate UV center toward +Z camera front)
    const eyeball = new THREE.Mesh(scleraSphereGeo, irisEyeMat);
    eyeball.rotation.y = -Math.PI / 2;
    eg.add(eyeball);

    // Shiny wet outer corneal dome for glass-like sparkle
    const cornea = new THREE.Mesh(corneaGeo, corneaGlassMat);
    eg.add(cornea);

    headGroup.add(eg);
    eyeGroups.push(eg);
  });

  bodyGroup.add(headGroup);

  // Slender whip-like curved tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.37, -0.25);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.12, -0.14),
    new THREE.Vector3(0.05, 0.34, -0.18),
    new THREE.Vector3(0.1, 0.5, -0.06),
  ]);
  const tailMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(tailCurve, 14, 0.026, 8, false)),
    skinMat
  );
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);
  bodyGroup.add(tailPivot);

  let petTimer = 0;
  let playTimer = 0;

  return {
    kind: 'sphynxCat',
    root,
    bodyGroup,
    headGroup,
    triggerPetEffect: () => {
      petTimer = 1.6;
    },
    triggerPlayEffect: () => {
      playTimer = 2.0;
    },
    update: (dt, elapsed, velX, velZ, yawDelta, _hopY, _moodBoost, isPlaying) => {
      const safeDt = Math.min(dt, 0.05);
      const speed = Math.hypot(velX, velZ);
      const moving = speed > 0.25;

      if (petTimer > 0) petTimer = Math.max(0, petTimer - safeDt);
      if (playTimer > 0) playTimer = Math.max(0, playTimer - safeDt);

      // Graceful stalking cat stride
      const stride = moving ? Math.sin(elapsed * 15) * Math.min(0.62, speed * 0.085) : 0;
      legs[0].rotation.x = stride;
      legs[1].rotation.x = -stride;
      legs[2].rotation.x = -stride;
      legs[3].rotation.x = stride;

      const bounce =
        playTimer > 0 || isPlaying
          ? Math.abs(Math.sin(elapsed * 13)) * 0.45
          : petTimer > 0
            ? Math.sin(elapsed * 12) * 0.06 + 0.06
            : moving
              ? Math.abs(Math.sin(elapsed * 15)) * 0.055
              : Math.sin(elapsed * 2.6) * 0.012;
      bodyGroup.position.y = Math.max(0, bounce);
      bodyGroup.rotation.y = playTimer > 0 ? -elapsed * 10.0 : 0;

      // Sassy tail swish
      tailPivot.rotation.z =
        Math.sin(elapsed * (petTimer > 0 ? 11 : 4.2)) * (petTimer > 0 ? 0.55 : 0.28);

      // Expressive bulging eyes subtly dart & track turning motion!
      const lookX = THREE.MathUtils.clamp(-yawDelta * 2.5, -0.22, 0.22);
      const lookY = Math.sin(elapsed * 1.9) * 0.08;
      eyeGroups.forEach((eg) => {
        eg.rotation.y = lookX;
        eg.rotation.x = lookY;
        const pulse = petTimer > 0 ? 1.12 : 1.0 + Math.sin(elapsed * 3.1) * 0.025;
        eg.scale.setScalar(pulse);
      });

      headGroup.rotation.z =
        petTimer > 0 ? Math.sin(elapsed * 8) * 0.2 : Math.sin(elapsed * 1.7) * 0.06;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Super flashy Rainbow & Tomato Backpack worn visibly on the character's back.
 * Holds your hidden pet + stored OXXO food!
 */
export function buildRainbowTomatoBackpack(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  maxAnisotropy: number
): THREE.Group {
  const g = new THREE.Group();
  const bodyTex = trackTex(createRainbowBackpackTexture(maxAnisotropy));
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: bodyTex,
      roughness: 0.34,
      metalness: 0.08,
    })
  );
  const redTomatoMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xff2633,
      roughness: 0.2,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      emissive: 0x550008,
      emissiveIntensity: 0.18,
    })
  );
  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2fd654, roughness: 0.45 })
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffd740, roughness: 0.2, metalness: 0.85 })
  );
  const strapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff59a8, roughness: 0.48 })
  );
  const arcColors = [0xff3b6b, 0xffd43b, 0x33dd77, 0x33aaff];

  // Main rounded rainbow backpack shell
  const mainBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 0.72, 0.3)),
    bodyMat
  );
  mainBox.castShadow = true;
  g.add(mainBox);

  // Cute curved rainbow arch crest on top
  arcColors.forEach((col, i) => {
    const arc = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.24 - i * 0.04, 0.025, 8, 18, Math.PI)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.25,
          roughness: 0.28,
        })
      )
    );
    arc.position.set(0, 0.34, -0.02);
    g.add(arc);
  });

  // Front glossy zipper pocket
  const frontPocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.32, 0.12)),
    bodyMat
  );
  frontPocket.position.set(0, -0.14, -0.18);
  g.add(frontPocket);

  // Shiny golden zipper bar & star pull
  const zipBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.03, 0.04)),
    goldMat
  );
  zipBar.position.set(0, 0.0, -0.23);
  const zipCharm = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.055, 0)),
    goldMat
  );
  zipCharm.position.set(0.16, -0.04, -0.255);
  g.add(zipBar, zipCharm);

  // Cute 3D shiny RED TOMATOES pinned across front & sides!
  const tomatoGeo = trackGeo(new THREE.SphereGeometry(0.095, 14, 12));
  const stemGeo = trackGeo(new THREE.ConeGeometry(0.045, 0.055, 5));
  const addTomato = (px: number, py: number, pz: number, sc = 1.0) => {
    const tg = new THREE.Group();
    tg.position.set(px, py, pz);
    tg.scale.setScalar(sc);
    const body = new THREE.Mesh(tomatoGeo, redTomatoMat);
    body.scale.set(1.12, 0.88, 0.95);
    const calyx = new THREE.Mesh(stemGeo, leafMat);
    calyx.position.set(0, 0.09, 0);
    calyx.rotation.x = Math.PI;
    tg.add(body, calyx);
    g.add(tg);
  };
  addTomato(0, -0.13, -0.27, 1.05);
  addTomato(-0.18, 0.16, -0.19, 0.78);
  addTomato(0.18, 0.16, -0.19, 0.78);
  addTomato(-0.35, -0.12, 0.0, 0.65);
  addTomato(0.35, -0.12, 0.0, 0.65);

  // Pink shoulder straps curving forward toward chest
  [-0.2, 0.2].forEach((sx) => {
    const strap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.09, 0.56, 0.12)),
      strapMat
    );
    strap.position.set(sx, 0.08, 0.19);
    g.add(strap);
  });

  return g;
}
