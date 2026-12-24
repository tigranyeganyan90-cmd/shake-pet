import * as THREE from '../vendor/three.module.js';

export const PET_CATALOG = [
  { id: 'cat', name: 'Mochi', species: 'Cat', emoji: '🐱', foodEmoji: '🐟', foodName: 'Fish', accent: '#f59e0b' },
  { id: 'dog', name: 'Biscuit', species: 'Dog', emoji: '🐶', foodEmoji: '🦴', foodName: 'Bone', accent: '#d97706' },
  { id: 'panda', name: 'Bao', species: 'Panda', emoji: '🐼', foodEmoji: '🎋', foodName: 'Bamboo', accent: '#10b981' },
  { id: 'bunny', name: 'Clover', species: 'Bunny', emoji: '🐰', foodEmoji: '🥕', foodName: 'Carrot', accent: '#ec4899' },
  { id: 'penguin', name: 'Pebble', species: 'Penguin', emoji: '🐧', foodEmoji: '🐟', foodName: 'Fish', accent: '#0ea5e9' },
  { id: 'frog', name: 'Pip', species: 'Frog', emoji: '🐸', foodEmoji: '🍓', foodName: 'Berry', accent: '#22c55e' },
  { id: 'pegasus', name: 'Aurora', species: 'Pegasus', emoji: '🪽', foodEmoji: '🍎', foodName: 'Golden Apple', accent: '#38bdf8' }
];

function mat(color, roughness = 0.56, metalness = 0.04, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function makeMesh(geo, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function addCuteEyes(parent, {
  x = 0.23,
  y = 0.08,
  z = 0.52,
  radius = 0.095,
  eyeColor = 0x1e1815,
  blushColor = 0xff9eb5,
  blushPos = null
} = {}) {
  const normalEyes = new THREE.Group();
  const happyEyes = new THREE.Group();
  const dizzyEyes = new THREE.Group();
  const angryBrows = new THREE.Group();

  const eyeMat = mat(eyeColor, 0.16, 0.15);
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = mat(blushColor, 0.85, 0, { transparent: true, opacity: 0.72 });

  [-1, 1].forEach((side) => {
    // Normal glossy eye
    const eye = new THREE.Group();
    eye.position.set(side * x, y, z);
    const ball = makeMesh(new THREE.SphereGeometry(radius, 18, 16), eyeMat, [0, 0, 0], [0, 0, 0], [1, 1.08, 0.65]);
    const shine1 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.34, 10, 10), shineMat);
    shine1.position.set(side * radius * 0.22, radius * 0.28, radius * 0.52);
    const shine2 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.16, 8, 8), shineMat);
    shine2.position.set(-side * radius * 0.24, -radius * 0.2, radius * 0.52);
    eye.add(ball, shine1, shine2);
    normalEyes.add(eye);

    // Happy squint arc
    const arc = makeMesh(
      new THREE.TorusGeometry(radius * 0.9, radius * 0.24, 8, 18, Math.PI),
      eyeMat,
      [side * x, y - radius * 0.15, z + 0.02],
      [0, 0, 0]
    );
    happyEyes.add(arc);

    // Dizzy X eye
    const xGroup = new THREE.Group();
    xGroup.position.set(side * x, y, z + 0.03);
    const barGeo = new THREE.CapsuleGeometry(radius * 0.2, radius * 1.15, 4, 8);
    xGroup.add(
      makeMesh(barGeo, eyeMat, [0, 0, 0], [0, 0, Math.PI / 4]),
      makeMesh(barGeo, eyeMat, [0, 0, 0], [0, 0, -Math.PI / 4])
    );
    dizzyEyes.add(xGroup);

    // Grumpy brow
    const brow = makeMesh(
      new THREE.CapsuleGeometry(radius * 0.16, radius * 0.9, 4, 8),
      eyeMat,
      [side * x, y + radius * 1.25, z + 0.03],
      [0, 0, side * 1.25]
    );
    angryBrows.add(brow);

    // Cheek blush
    const bx = blushPos ? side * blushPos[0] : side * (x + radius * 1.18);
    const by = blushPos ? blushPos[1] : y - radius * 1.05;
    const bz = blushPos ? blushPos[2] : z - 0.05;
    const blush = makeMesh(
      new THREE.SphereGeometry(radius * 0.82, 14, 12),
      blushMat,
      [bx, by, bz],
      [0, side * 0.28, 0],
      [1.25, 0.7, 0.42]
    );
    blush.castShadow = false;
    parent.add(blush);
  });

  happyEyes.visible = false;
  dizzyEyes.visible = false;
  angryBrows.visible = false;

  parent.add(normalEyes, happyEyes, dizzyEyes, angryBrows);
  return { normalEyes, happyEyes, dizzyEyes, angryBrows };
}

function addMouth(parent, { y = -0.1, z = 0.56, color = 0x3b2622, tongueColor = 0xff758f, scale = 1 } = {}) {
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, y, z);
  mouthGroup.scale.setScalar(scale);

  const lineMat = mat(color, 0.45);
  const smileL = makeMesh(new THREE.TorusGeometry(0.068, 0.018, 6, 14, Math.PI), lineMat, [-0.062, 0, 0], [0, 0, Math.PI]);
  const smileR = makeMesh(new THREE.TorusGeometry(0.068, 0.018, 6, 14, Math.PI), lineMat, [0.062, 0, 0], [0, 0, Math.PI]);
  const openMouth = makeMesh(
    new THREE.SphereGeometry(0.088, 14, 12),
    mat(0x7f1d1d, 0.4),
    [0, -0.025, -0.01],
    [0, 0, 0],
    [1.1, 0.85, 0.45]
  );
  const tongue = makeMesh(
    new THREE.SphereGeometry(0.052, 12, 10),
    mat(tongueColor, 0.5),
    [0, -0.06, 0.012],
    [0, 0, 0],
    [1.0, 0.72, 0.5]
  );
  openMouth.add(tongue);
  openMouth.visible = false;

  const frown = makeMesh(
    new THREE.TorusGeometry(0.075, 0.018, 6, 14, Math.PI),
    lineMat,
    [0, -0.04, 0],
    [0, 0, 0]
  );
  frown.visible = false;

  mouthGroup.add(smileL, smileR, openMouth, frown);
  parent.add(mouthGroup);

  return { mouthGroup, smileL, smileR, openMouth, frown };
}

function createStarShape(outer = 0.11, inner = 0.05, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();
  return shape;
}

function createDizzyRing(height = 1.95) {
  const ring = new THREE.Group();
  ring.position.set(0, height, 0);
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.11, 0.048, 5), {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2
  });
  starGeo.center();
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.35
  });

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const s = new THREE.Mesh(starGeo, starMat);
    s.position.set(Math.cos(a) * 0.56, Math.sin(a * 2) * 0.06, Math.sin(a) * 0.44);
    ring.add(s);
  }
  ring.visible = false;
  return ring;
}

// ---------- Individual 3D Animal Builders ----------

function buildCat(rig) {
  const fur = mat(0xffc98b, 0.62);
  const cream = mat(0xfff5e6, 0.68);
  const stripe = mat(0xd97d3c, 0.66);
  const pink = mat(0xff9bb3, 0.6);

  // Body
  rig.bodyGroup.add(
    makeMesh(new THREE.SphereGeometry(0.56, 26, 22), fur, [0, 0.62, 0], [0, 0, 0], [1, 1.05, 0.92]),
    makeMesh(new THREE.SphereGeometry(0.37, 20, 18), cream, [0, 0.56, 0.34], [0, 0, 0], [0.9, 0.88, 0.56])
  );

  // Little paws
  [-1, 1].forEach((side) => {
    const arm = makeMesh(new THREE.CapsuleGeometry(0.125, 0.24, 8, 12), cream, [side * 0.4, 0.68, 0.2], [0.55, 0, side * -0.45]);
    const leg = makeMesh(new THREE.SphereGeometry(0.18, 14, 12), cream, [side * 0.27, 0.14, 0.12], [0, 0, 0], [0.92, 0.72, 1.2]);
    rig.arms.push(arm);
    rig.bodyGroup.add(arm, leg);
  });

  // Head
  rig.headGroup.position.set(0, 1.32, 0.04);
  rig.headGroup.add(
    makeMesh(new THREE.SphereGeometry(0.58, 28, 24), fur, [0, 0, 0], [0, 0, 0], [1.12, 0.98, 0.98]),
    makeMesh(new THREE.SphereGeometry(0.24, 18, 14), cream, [0, -0.14, 0.46], [0, 0, 0], [1.22, 0.75, 0.55]),
    makeMesh(new THREE.SphereGeometry(0.068, 12, 10), pink, [0, -0.04, 0.58], [0, 0, 0], [1.2, 0.85, 0.85])
  );

  // Forehead stripes seated flush on skull
  [-0.12, 0, 0.12].forEach((sx, idx) => {
    rig.headGroup.add(
      makeMesh(new THREE.CapsuleGeometry(0.026, idx === 1 ? 0.14 : 0.1, 4, 8), stripe, [sx, 0.39, 0.34], [0.72, 0, sx * 0.65], [1, 1, 0.5])
    );
  });

  // Whiskers
  const whiskMat = mat(0x6e472b, 0.4);
  [-1, 1].forEach((side) => {
    [-0.03, 0.03].forEach((dy, idx) => {
      rig.headGroup.add(
        makeMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 6), whiskMat, [side * 0.48, -0.12 + dy, 0.42], [0, side * -0.25, Math.PI / 2 + side * (idx === 0 ? 0.14 : -0.12)])
      );
    });
  });

  // Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.38, 0.44, -0.02);
    ear.rotation.z = side * -0.24;
    ear.add(
      makeMesh(new THREE.ConeGeometry(0.22, 0.44, 16), fur, [0, 0.14, 0]),
      makeMesh(new THREE.ConeGeometry(0.12, 0.26, 12), pink, [0, 0.1, 0.09])
    );
    rig.ears.push(ear);
    rig.headGroup.add(ear);
  });

  // Curled tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.42, -0.44);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.18, -0.3),
    new THREE.Vector3(0.08, 0.56, -0.44),
    new THREE.Vector3(0.16, 0.78, -0.28)
  ]);
  tailPivot.add(makeMesh(new THREE.TubeGeometry(curve, 18, 0.088, 10, false), fur));
  rig.tail = tailPivot;
  rig.bodyGroup.add(tailPivot);

  // Cute teal collar with bell hanging cleanly in front
  rig.bodyGroup.add(
    makeMesh(new THREE.TorusGeometry(0.36, 0.055, 10, 24), mat(0x0ea5e9, 0.4), [0, 0.94, 0.04], [Math.PI / 2, 0, 0]),
    makeMesh(new THREE.SphereGeometry(0.072, 12, 12), mat(0xfbbf24, 0.25, 0.65), [0, 0.87, 0.45])
  );

  rig.face = addCuteEyes(rig.headGroup, { x: 0.24, y: 0.06, z: 0.5, radius: 0.092 });
  rig.mouth = addMouth(rig.headGroup, { y: -0.14, z: 0.58, scale: 0.92 });
  rig.dizzyRing = createDizzyRing(2.12);
}

function buildDog(rig) {
  const fur = mat(0xd8a165, 0.68);
  const cream = mat(0xfdf0da, 0.72);
  const brown = mat(0x7c4a21, 0.72);
  const noseMat = mat(0x2a1c16, 0.22, 0.15);

  // Body
  rig.bodyGroup.add(
    makeMesh(new THREE.SphereGeometry(0.58, 26, 22), fur, [0, 0.64, 0], [0, 0, 0], [1.02, 1.04, 0.95]),
    makeMesh(new THREE.SphereGeometry(0.38, 20, 18), cream, [0, 0.58, 0.35], [0, 0, 0], [0.92, 0.88, 0.56])
  );

  // Red collar & gold tag
  rig.bodyGroup.add(
    makeMesh(new THREE.TorusGeometry(0.38, 0.062, 10, 24), mat(0xef4444, 0.42), [0, 0.98, 0.02], [Math.PI / 2, 0, 0]),
    makeMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.028, 16), mat(0xfbbf24, 0.2, 0.75), [0, 0.87, 0.4], [Math.PI / 2, 0, 0])
  );

  [-1, 1].forEach((side) => {
    const arm = makeMesh(new THREE.CapsuleGeometry(0.135, 0.24, 8, 12), fur, [side * 0.43, 0.66, 0.2], [0.55, 0, side * -0.42]);
    const leg = makeMesh(new THREE.SphereGeometry(0.19, 14, 12), cream, [side * 0.28, 0.15, 0.14], [0, 0, 0], [0.96, 0.75, 1.25]);
    rig.arms.push(arm);
    rig.bodyGroup.add(arm, leg);
  });

  // Head
  rig.headGroup.position.set(0, 1.34, 0.06);
  rig.headGroup.add(
    makeMesh(new THREE.SphereGeometry(0.57, 28, 24), fur, [0, 0, 0], [0, 0, 0], [1.08, 1.0, 1.02]),
    makeMesh(new THREE.SphereGeometry(0.28, 18, 16), cream, [0, -0.14, 0.43], [0, 0, 0], [1.18, 0.82, 0.78]),
    makeMesh(new THREE.SphereGeometry(0.092, 14, 12), noseMat, [0, -0.02, 0.63], [0, 0, 0], [1.22, 0.88, 0.9])
  );

  // Cute forehead patch
  rig.headGroup.add(makeMesh(new THREE.SphereGeometry(0.22, 14, 12), brown, [0.24, 0.14, 0.36], [0, 0.4, 0], [1.1, 1.15, 0.55]));

  // Floppy ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.52, 0.18, -0.02);
    ear.rotation.z = side * 0.22;
    ear.add(makeMesh(new THREE.CapsuleGeometry(0.15, 0.42, 8, 14), brown, [side * 0.06, -0.22, 0], [0.1, 0, side * 0.1], [0.95, 1.0, 0.52]));
    rig.ears.push(ear);
    rig.headGroup.add(ear);
  });

  // Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.48, -0.48);
  tailPivot.add(makeMesh(new THREE.CapsuleGeometry(0.095, 0.34, 8, 12), fur, [0, 0.2, -0.14], [-0.55, 0, 0]));
  rig.tail = tailPivot;
  rig.bodyGroup.add(tailPivot);

  rig.face = addCuteEyes(rig.headGroup, { x: 0.22, y: 0.1, z: 0.49, radius: 0.095 });
  rig.mouth = addMouth(rig.headGroup, { y: -0.18, z: 0.62, scale: 1.05 });
  rig.dizzyRing = createDizzyRing(2.14);
}

function buildPanda(rig) {
  const white = mat(0xfbfaf7, 0.68);
  const black = mat(0x26262a, 0.64);

  // Chubby body
  rig.bodyGroup.add(
    makeMesh(new THREE.SphereGeometry(0.66, 28, 24), white, [0, 0.64, 0], [0, 0, 0], [1.08, 1.0, 0.96]),
    // Black shoulder vest
    makeMesh(new THREE.SphereGeometry(0.61, 24, 20), black, [0, 0.85, -0.02], [0, 0, 0], [1.08, 0.52, 0.94])
  );

  [-1, 1].forEach((side) => {
    const arm = makeMesh(new THREE.CapsuleGeometry(0.16, 0.28, 8, 12), black, [side * 0.52, 0.72, 0.18], [0.55, 0, side * -0.45]);
    const leg = makeMesh(new THREE.SphereGeometry(0.21, 14, 12), black, [side * 0.32, 0.16, 0.14], [0, 0, 0], [0.96, 0.78, 1.16]);
    rig.arms.push(arm);
    rig.bodyGroup.add(arm, leg);
  });

  // Big round head
  rig.headGroup.position.set(0, 1.38, 0.04);
  rig.headGroup.add(
    makeMesh(new THREE.SphereGeometry(0.61, 28, 24), white, [0, 0, 0], [0, 0, 0], [1.14, 0.96, 0.98]),
    makeMesh(new THREE.SphereGeometry(0.082, 12, 10), black, [0, -0.06, 0.6], [0, 0, 0], [1.28, 0.88, 0.88])
  );

  // Iconic eye patches
  [-1, 1].forEach((side) => {
    rig.headGroup.add(
      makeMesh(new THREE.SphereGeometry(0.185, 16, 14), black, [side * 0.25, 0.08, 0.45], [0, side * 0.22, side * 0.32], [1.0, 1.22, 0.45])
    );
    const ear = new THREE.Group();
    ear.position.set(side * 0.46, 0.46, -0.02);
    ear.add(makeMesh(new THREE.SphereGeometry(0.19, 16, 14), black, [0, 0.02, 0], [0, 0, 0], [1, 1, 0.7]));
    rig.ears.push(ear);
    rig.headGroup.add(ear);
  });

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.36, -0.58);
  tailPivot.add(makeMesh(new THREE.SphereGeometry(0.12, 12, 10), black));
  rig.tail = tailPivot;
  rig.bodyGroup.add(tailPivot);

  rig.face = addCuteEyes(rig.headGroup, { x: 0.24, y: 0.09, z: 0.54, radius: 0.085, eyeColor: 0x0b0b0c, blushColor: 0xff9eb5 });
  // Tiny glossy white rims so dark panda eyes stay readable against patches
  [-1, 1].forEach((side) => {
    rig.headGroup.add(makeMesh(new THREE.TorusGeometry(0.095, 0.015, 6, 16), mat(0xffffff, 0.35), [side * 0.24, 0.09, 0.525]));
  });
  rig.mouth = addMouth(rig.headGroup, { y: -0.17, z: 0.59, scale: 0.96 });
  rig.dizzyRing = createDizzyRing(2.18);
}

function buildBunny(rig) {
  const fur = mat(0xf6eef5, 0.68);
  const innerEar = mat(0xffb3c6, 0.62);
  const noseMat = mat(0xff758f, 0.45);

  rig.bodyGroup.add(
    makeMesh(new THREE.SphereGeometry(0.55, 26, 22), fur, [0, 0.6, 0], [0, 0, 0], [1.0, 1.08, 0.94]),
    makeMesh(new THREE.SphereGeometry(0.35, 18, 16), mat(0xffffff, 0.72), [0, 0.56, 0.33], [0, 0, 0], [0.9, 0.88, 0.55])
  );

  [-1, 1].forEach((side) => {
    const arm = makeMesh(new THREE.CapsuleGeometry(0.115, 0.22, 8, 12), fur, [side * 0.38, 0.66, 0.2], [0.55, 0, side * -0.42]);
    const leg = makeMesh(new THREE.SphereGeometry(0.19, 14, 12), fur, [side * 0.27, 0.13, 0.18], [0, 0, 0], [0.92, 0.65, 1.48]);
    rig.arms.push(arm);
    rig.bodyGroup.add(arm, leg);
  });

  // Head
  rig.headGroup.position.set(0, 1.28, 0.04);
  rig.headGroup.add(
    makeMesh(new THREE.SphereGeometry(0.54, 28, 24), fur, [0, 0, 0], [0, 0, 0], [1.08, 0.98, 0.98]),
    makeMesh(new THREE.SphereGeometry(0.068, 12, 10), noseMat, [0, -0.05, 0.55], [0, 0, 0], [1.22, 0.85, 0.88])
  );

  // Tall expressive bunny ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.26, 0.44, -0.04);
    ear.rotation.z = side * -0.14;
    ear.add(
      makeMesh(new THREE.CapsuleGeometry(0.13, 0.64, 8, 14), fur, [0, 0.34, 0], [0, 0, 0], [1, 1, 0.52]),
      makeMesh(new THREE.CapsuleGeometry(0.072, 0.46, 6, 10), innerEar, [0, 0.32, 0.052], [0, 0, 0], [1, 1, 0.42])
    );
    rig.ears.push(ear);
    rig.headGroup.add(ear);
  });

  // Fluffy cotton tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.4, -0.5);
  tailPivot.add(makeMesh(new THREE.SphereGeometry(0.175, 14, 12), mat(0xffffff, 0.85)));
  rig.tail = tailPivot;
  rig.bodyGroup.add(tailPivot);

  // Cute bow tie
  rig.bodyGroup.add(
    makeMesh(new THREE.ConeGeometry(0.11, 0.16, 10), mat(0xec4899, 0.4), [-0.09, 0.94, 0.4], [0, 0, -Math.PI / 2]),
    makeMesh(new THREE.ConeGeometry(0.11, 0.16, 10), mat(0xec4899, 0.4), [0.09, 0.94, 0.4], [0, 0, Math.PI / 2]),
    makeMesh(new THREE.SphereGeometry(0.055, 10, 10), mat(0xf472b6, 0.4), [0, 0.94, 0.42])
  );

  rig.face = addCuteEyes(rig.headGroup, { x: 0.22, y: 0.06, z: 0.49, radius: 0.095 });
  rig.mouth = addMouth(rig.headGroup, { y: -0.15, z: 0.53, scale: 0.86 });
  rig.dizzyRing = createDizzyRing(2.42);
}

function buildPenguin(rig) {
  const slate = mat(0x283548, 0.54);
  const belly = mat(0xf8fafc, 0.65);
  const orange = mat(0xff8c2b, 0.42);

  // Plump egg body
  rig.bodyGroup.add(
    makeMesh(new THREE.SphereGeometry(0.64, 28, 24), slate, [0, 0.72, 0], [0, 0, 0], [0.98, 1.18, 0.92]),
    makeMesh(new THREE.SphereGeometry(0.48, 24, 20), belly, [0, 0.66, 0.31], [0, 0, 0], [0.88, 1.02, 0.58])
  );

  // Webbed feet
  [-1, 1].forEach((side) => {
    rig.bodyGroup.add(
      makeMesh(new THREE.SphereGeometry(0.19, 14, 12), orange, [side * 0.26, 0.08, 0.18], [0, side * -0.25, 0], [1.0, 0.42, 1.48])
    );
  });

  // Flapping flippers (wings!)
  [-1, 1].forEach((side) => {
    const flipper = new THREE.Group();
    flipper.position.set(side * 0.58, 0.84, 0);
    flipper.add(makeMesh(new THREE.CapsuleGeometry(0.11, 0.42, 8, 12), slate, [side * 0.08, -0.22, 0], [0, 0, side * -0.35], [0.58, 1, 1.05]));
    rig.wings.push(flipper);
    rig.bodyGroup.add(flipper);
  });

  // Head attached smoothly atop egg body
  rig.headGroup.position.set(0, 1.38, 0.06);
  rig.headGroup.add(
    makeMesh(new THREE.SphereGeometry(0.49, 26, 22), slate, [0, 0, 0], [0, 0, 0], [1.04, 0.96, 0.96]),
    makeMesh(new THREE.SphereGeometry(0.35, 20, 18), belly, [0, -0.06, 0.3], [0, 0, 0], [1.0, 0.88, 0.54]),
    // Cute head feather tuft
    makeMesh(new THREE.ConeGeometry(0.09, 0.22, 10), slate, [-0.05, 0.48, 0.02], [0, 0, 0.25]),
    makeMesh(new THREE.ConeGeometry(0.075, 0.18, 10), slate, [0.06, 0.46, 0.02], [0, 0, -0.28])
  );

  // Cute coral scarf
  rig.bodyGroup.add(
    makeMesh(new THREE.TorusGeometry(0.45, 0.068, 10, 24), mat(0xfb7185, 0.55), [0, 1.08, 0.02], [Math.PI / 2, 0, 0]),
    makeMesh(new THREE.CapsuleGeometry(0.055, 0.24, 6, 10), mat(0xfb7185, 0.55), [0.22, 0.92, 0.45], [0.2, 0, -0.25])
  );

  // Beak (acts as mouth!)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.05, 0.54);
  const topBeak = makeMesh(new THREE.ConeGeometry(0.11, 0.22, 14), orange, [0, 0.02, 0.04], [Math.PI / 2, 0, 0], [1.1, 1, 0.65]);
  const openMouth = makeMesh(new THREE.ConeGeometry(0.09, 0.18, 12), orange, [0, -0.08, 0.02], [Math.PI / 2 + 0.55, 0, 0], [0.95, 1, 0.55]);
  openMouth.visible = false;
  mouthGroup.add(topBeak, openMouth);
  rig.headGroup.add(mouthGroup);

  rig.face = addCuteEyes(rig.headGroup, { x: 0.2, y: 0.08, z: 0.45, radius: 0.085 });
  rig.mouth = { mouthGroup, smileL: null, smileR: null, openMouth, frown: null };
  rig.dizzyRing = createDizzyRing(2.14);
}

function buildFrog(rig) {
  const green = mat(0x4ade80, 0.52);
  const belly = mat(0xeffbe0, 0.66);
  const darkGreen = mat(0x16a34a, 0.55);

  // Round squishy frog body
  rig.bodyGroup.add(
    makeMesh(new THREE.SphereGeometry(0.58, 28, 22), green, [0, 0.58, 0], [0, 0, 0], [1.18, 0.9, 1.02]),
    makeMesh(new THREE.SphereGeometry(0.42, 20, 18), belly, [0, 0.52, 0.44], [0, 0, 0], [0.95, 0.7, 0.42])
  );

  // Folded bouncy legs + tiny arms
  [-1, 1].forEach((side) => {
    const arm = makeMesh(new THREE.CapsuleGeometry(0.09, 0.24, 6, 10), green, [side * 0.48, 0.52, 0.3], [0.6, 0, side * -0.5]);
    rig.arms.push(arm);
    rig.bodyGroup.add(
      arm,
      makeMesh(new THREE.SphereGeometry(0.24, 16, 14), darkGreen, [side * 0.52, 0.22, -0.04], [0, side * 0.3, 0], [0.85, 0.85, 1.25]),
      makeMesh(new THREE.SphereGeometry(0.18, 12, 10), green, [side * 0.5, 0.08, 0.26], [0, side * -0.25, 0], [1.08, 0.36, 1.38])
    );
  });

  // Frog head integrated with bulging top-set eyes!
  rig.headGroup.position.set(0, 1.12, 0.06);
  rig.headGroup.add(
    makeMesh(new THREE.SphereGeometry(0.56, 28, 24), green, [0, 0, 0], [0, 0, 0], [1.24, 0.78, 0.96])
  );

  // Eye domes on top of head
  [-1, 1].forEach((side) => {
    const dome = new THREE.Group();
    dome.position.set(side * 0.34, 0.38, 0.14);
    dome.add(makeMesh(new THREE.SphereGeometry(0.22, 18, 16), green));
    rig.ears.push(dome);
    rig.headGroup.add(dome);
  });

  rig.face = addCuteEyes(rig.headGroup, {
    x: 0.34,
    y: 0.38,
    z: 0.32,
    radius: 0.115,
    blushColor: 0xff8fab,
    blushPos: [0.42, -0.03, 0.44]
  });
  rig.mouth = addMouth(rig.headGroup, { y: -0.08, z: 0.52, scale: 1.5 });
  rig.dizzyRing = createDizzyRing(1.94);
}

function buildPegasus(rig) {
  const coat = mat(0xfdfcff, 0.48, 0.06);
  const sky = mat(0x60c5ff, 0.45);
  const gold = mat(0xfbbf24, 0.25, 0.72);
  const wingWhite = mat(0xeef8ff, 0.42, 0.08);
  const wingTip = mat(0x93d8ff, 0.42, 0.08);
  const nosePink = mat(0xffc4d4, 0.6);

  // Graceful rounded body
  rig.bodyGroup.add(
    makeMesh(new THREE.SphereGeometry(0.54, 28, 24), coat, [0, 0.76, -0.06], [0, 0, 0], [0.96, 0.94, 1.24])
  );

  // Four legs with golden hooves
  [[-0.24, 0.36], [0.24, 0.36], [-0.24, -0.36], [0.24, -0.36]].forEach(([lx, lz], i) => {
    const leg = new THREE.Group();
    leg.position.set(lx, 0.46, lz);
    leg.add(
      makeMesh(new THREE.CapsuleGeometry(0.1, 0.32, 8, 12), coat, [0, -0.18, 0]),
      makeMesh(new THREE.CylinderGeometry(0.105, 0.118, 0.1, 14), gold, [0, -0.36, 0])
    );
    if (i < 2) rig.arms.push(leg);
    rig.bodyGroup.add(leg);
  });

  // Neck + proud head
  rig.bodyGroup.add(makeMesh(new THREE.CapsuleGeometry(0.24, 0.36, 8, 14), coat, [0, 1.12, 0.34], [0.42, 0, 0]));

  rig.headGroup.position.set(0, 1.46, 0.5);
  rig.headGroup.add(
    makeMesh(new THREE.SphereGeometry(0.41, 26, 22), coat, [0, 0, 0], [0, 0, 0], [0.96, 0.96, 1.12]),
    // Cute rounded snout
    makeMesh(new THREE.SphereGeometry(0.22, 18, 14), nosePink, [0, -0.11, 0.42], [0, 0, 0], [1.08, 0.78, 0.95]),
    // Nostrils
    makeMesh(new THREE.SphereGeometry(0.025, 8, 8), mat(0x9d5a6d, 0.5), [-0.075, -0.07, 0.62]),
    makeMesh(new THREE.SphereGeometry(0.025, 8, 8), mat(0x9d5a6d, 0.5), [0.075, -0.07, 0.62])
  );

  // Flowing sky-blue & gold mane puffs
  [
    [0, 0.42, 0.08, 0.16, sky],
    [0.06, 0.32, -0.16, 0.15, gold],
    [0, 0.18, -0.34, 0.16, sky],
    [-0.08, 0.02, -0.44, 0.14, gold],
    [0.08, 0.34, 0.24, 0.12, sky]
  ].forEach(([mx, my, mz, r, m]) => {
    rig.headGroup.add(makeMesh(new THREE.SphereGeometry(r, 14, 12), m, [mx, my, mz], [0, 0, 0], [1.15, 0.9, 1.25]));
  });

  // Perky horse ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.24, 0.36, -0.04);
    ear.rotation.z = side * -0.22;
    ear.add(
      makeMesh(new THREE.ConeGeometry(0.11, 0.28, 12), coat, [0, 0.1, 0]),
      makeMesh(new THREE.ConeGeometry(0.055, 0.16, 10), nosePink, [0, 0.08, 0.045])
    );
    rig.ears.push(ear);
    rig.headGroup.add(ear);
  });

  // Magnificent sculpted feathered Pegasus Wings!
  function buildWingShape(scaleX = 1, scaleY = 1) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    // Sweeping upper leading arch
    s.bezierCurveTo(0.18 * scaleX, 0.42 * scaleY, 0.62 * scaleX, 0.86 * scaleY, 1.06 * scaleX, 0.92 * scaleY);
    // Primary feather tip 1
    s.bezierCurveTo(1.16 * scaleX, 0.76 * scaleY, 0.98 * scaleX, 0.58 * scaleY, 0.84 * scaleX, 0.52 * scaleY);
    // Scallop feather tip 2
    s.bezierCurveTo(1.0 * scaleX, 0.42 * scaleY, 0.88 * scaleX, 0.24 * scaleY, 0.68 * scaleX, 0.22 * scaleY);
    // Scallop feather tip 3
    s.bezierCurveTo(0.8 * scaleX, 0.1 * scaleY, 0.66 * scaleX, -0.04 * scaleY, 0.48 * scaleX, 0.0 * scaleY);
    // Smooth curve back to shoulder joint
    s.bezierCurveTo(0.32 * scaleX, -0.06 * scaleY, 0.14 * scaleX, -0.08 * scaleY, 0, 0);
    return s;
  }

  const outerWingGeo = new THREE.ExtrudeGeometry(buildWingShape(1.08, 1.0), {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 4
  });
  const innerWingGeo = new THREE.ExtrudeGeometry(buildWingShape(0.76, 0.72), {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.025,
    bevelSegments: 3
  });

  [-1, 1].forEach((side) => {
    const wing = new THREE.Group();
    // Anchor directly inside upper back/shoulders
    wing.position.set(side * 0.34, 0.94, -0.08);
    wing.rotation.y = side * -0.26;
    const outer = makeMesh(outerWingGeo, wingWhite, [0, 0, -0.03], [0, 0, 0], [side, 1, 1]);
    const inner = makeMesh(innerWingGeo, wingTip, [side * 0.05, 0.02, 0.025], [0, 0, side * 0.08], [side, 1, 1]);
    wing.add(outer, inner);
    rig.wings.push(wing);
    rig.bodyGroup.add(wing);
  });

  // Flowing sky & gold tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.8, -0.68);
  tailPivot.add(
    makeMesh(new THREE.CapsuleGeometry(0.14, 0.48, 8, 12), sky, [0, -0.16, -0.18], [0.55, 0, 0]),
    makeMesh(new THREE.CapsuleGeometry(0.11, 0.42, 8, 12), gold, [0.07, -0.24, -0.3], [0.7, 0.12, 0])
  );
  rig.tail = tailPivot;
  rig.bodyGroup.add(tailPivot);

  rig.face = addCuteEyes(rig.headGroup, { x: 0.2, y: 0.06, z: 0.38, radius: 0.08, eyeColor: 0x1e293b, blushColor: 0xffb3c6 });
  rig.mouth = addMouth(rig.headGroup, { y: -0.18, z: 0.59, scale: 0.78 });
  rig.dizzyRing = createDizzyRing(2.35);
}

// ---------- Main Pet Factory ----------

export function createPetModel(petId) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  bodyGroup.add(headGroup);
  root.add(bodyGroup);

  const rig = {
    id: petId,
    root,
    bodyGroup,
    headGroup,
    ears: [],
    arms: [],
    wings: [],
    tail: null,
    face: null,
    mouth: null,
    dizzyRing: null
  };

  switch (petId) {
    case 'cat': buildCat(rig); break;
    case 'dog': buildDog(rig); break;
    case 'panda': buildPanda(rig); break;
    case 'bunny': buildBunny(rig); break;
    case 'penguin': buildPenguin(rig); break;
    case 'frog': buildFrog(rig); break;
    case 'pegasus': buildPegasus(rig); break;
    default: buildCat(rig); break;
  }

  if (rig.dizzyRing) {
    rig.bodyGroup.add(rig.dizzyRing);
  }

  return rig;
}

// ---------- 3D Food Props ----------

export function createFoodMesh(petId) {
  const group = new THREE.Group();

  if (petId === 'cat' || petId === 'penguin') {
    // Shiny blue fish
    const body = makeMesh(new THREE.SphereGeometry(0.18, 16, 14), mat(0x38bdf8, 0.3, 0.2), [0, 0, 0], [0, 0, 0], [1.45, 0.78, 0.45]);
    const tail = makeMesh(new THREE.ConeGeometry(0.14, 0.22, 10), mat(0x0284c7, 0.35), [-0.28, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.4]);
    const eye = makeMesh(new THREE.SphereGeometry(0.032, 8, 8), mat(0x0f172a, 0.2), [0.16, 0.04, 0.07]);
    group.add(body, tail, eye);
  } else if (petId === 'dog') {
    // Cartoon bone
    const boneMat = mat(0xfffbeb, 0.5);
    group.add(makeMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.38, 12), boneMat, [0, 0, 0], [0, 0, Math.PI / 2]));
    [[-0.2, 0.065], [-0.2, -0.065], [0.2, 0.065], [0.2, -0.065]].forEach(([x, y]) => {
      group.add(makeMesh(new THREE.SphereGeometry(0.082, 12, 10), boneMat, [x, y, 0]));
    });
  } else if (petId === 'panda') {
    // Bamboo shoot
    const bamMat = mat(0x22c55e, 0.45);
    group.add(
      makeMesh(new THREE.CylinderGeometry(0.075, 0.082, 0.5, 12), bamMat, [0, 0, 0], [0, 0, 0.45]),
      makeMesh(new THREE.TorusGeometry(0.085, 0.018, 8, 16), mat(0x86efac, 0.5), [0, 0, 0], [Math.PI / 2, 0.45, 0]),
      makeMesh(new THREE.SphereGeometry(0.11, 10, 8), mat(0x4ade80, 0.45), [0.14, 0.2, 0], [0, 0, 0.6], [1.4, 0.45, 0.3])
    );
  } else if (petId === 'bunny') {
    // Carrot
    group.add(
      makeMesh(new THREE.ConeGeometry(0.12, 0.44, 14), mat(0xf97316, 0.45), [0, -0.04, 0], [0, 0, Math.PI]),
      makeMesh(new THREE.ConeGeometry(0.055, 0.2, 8), mat(0x22c55e, 0.5), [-0.04, 0.25, 0], [0, 0, 0.35]),
      makeMesh(new THREE.ConeGeometry(0.055, 0.22, 8), mat(0x4ade80, 0.5), [0.05, 0.26, 0], [0, 0, -0.3])
    );
  } else if (petId === 'frog') {
    // Juicy strawberry
    group.add(
      makeMesh(new THREE.SphereGeometry(0.18, 16, 14), mat(0xef4444, 0.38), [0, 0, 0], [0, 0, 0], [0.95, 1.15, 0.95]),
      makeMesh(new THREE.ConeGeometry(0.14, 0.1, 8), mat(0x22c55e, 0.5), [0, 0.2, 0], [Math.PI, 0, 0])
    );
  } else {
    // Golden Apple for Pegasus!
    group.add(
      makeMesh(new THREE.SphereGeometry(0.19, 18, 16), mat(0xfbbf24, 0.22, 0.72, { emissive: 0xd97706, emissiveIntensity: 0.2 }), [0, 0, 0], [0, 0, 0], [1.06, 0.96, 1.06]),
      makeMesh(new THREE.CylinderGeometry(0.02, 0.025, 0.12, 8), mat(0x78350f, 0.6), [0, 0.2, 0], [0, 0, 0.2]),
      makeMesh(new THREE.SphereGeometry(0.08, 10, 8), mat(0x4ade80, 0.4), [0.09, 0.22, 0], [0, 0, -0.5], [1.3, 0.45, 0.28])
    );
  }

  return group;
}

// ---------- Play Ball Prop ----------

export function createToyBall() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const stripes = ['#ff6b6b', '#ffd93d', '#4ecdc4', '#fffdf9', '#38bdf8', '#ff9f43'];
  const w = canvas.width / stripes.length;
  stripes.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(i * w, 0, w + 1, canvas.height);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return makeMesh(
    new THREE.SphereGeometry(0.26, 22, 18),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.05 })
  );
}
