import * as THREE from '../vendor/three.module.js';
import { PET_CATALOG, createPetModel, createFoodMesh, createToyBall } from './pets.js';
import { petAudio } from './audio.js';

const STORAGE_KEY = 'shakepet_save_v1';

// ---------- DOM Elements ----------
const appShell = document.getElementById('app');
const studioBackdrop = document.getElementById('studio-backdrop');
const cameraVideo = document.getElementById('camera-video');
const canvas = document.getElementById('pet-canvas');
const fxLayer = document.getElementById('fx-layer');

const petEmojiEl = document.getElementById('pet-emoji');
const petNameEl = document.getElementById('pet-name');
const moodChipEl = document.getElementById('mood-chip');
const barHungerEl = document.getElementById('bar-hunger');
const barFunEl = document.getElementById('bar-fun');
const barLoveEl = document.getElementById('bar-love');
const foodEmojiEl = document.getElementById('food-emoji');
const statusToastEl = document.getElementById('status-toast');
const dropPillEl = document.getElementById('drop-pill');
const dropCountEl = document.getElementById('drop-count');
const petPickerEl = document.getElementById('pet-picker');

const btnCamera = document.getElementById('btn-camera');
const btnFlip = document.getElementById('btn-flip');
const btnPhoto = document.getElementById('btn-photo');
const btnSound = document.getElementById('btn-sound');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');

const btnShake = document.getElementById('btn-shake');
const btnFeed = document.getElementById('btn-feed');
const btnPlay = document.getElementById('btn-play');
const btnPet = document.getElementById('btn-pet');
const btnBonk = document.getElementById('btn-bonk');

const startOverlay = document.getElementById('start-overlay');
const btnStartAR = document.getElementById('btn-start-ar');
const btnStartStudio = document.getElementById('btn-start-studio');

const photoModal = document.getElementById('photo-modal');
const photoPreview = document.getElementById('photo-preview');
const photoDownload = document.getElementById('photo-download');
const btnClosePhoto = document.getElementById('btn-close-photo');

// ---------- Persistent State ----------
function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const saved = loadSave();
const state = {
  petId: saved?.petId && PET_CATALOG.some((p) => p.id === saved.petId) ? saved.petId : 'cat',
  stats: saved?.stats || { hunger: 78, fun: 82, love: 80 },
  drops: saved?.drops || 0,
  muted: Boolean(saved?.muted),
  cameraActive: false,
  facingMode: 'environment',
  stream: null,
  motionEnabled: false,
  mood: 'Happy',
  started: false
};

petAudio.setMuted(state.muted);
updateSoundIcon();

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        petId: state.petId,
        stats: state.stats,
        drops: state.drops,
        muted: state.muted
      })
    );
  } catch {
    // Ignore quota / privacy mode errors
  }
}

// ---------- Three.js Scene Setup ----------
const renderer = new THREE.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 40);
camera.position.set(0, 1.55, 5.4);
camera.lookAt(0, 0.95, 0);

// Warm toybox lighting rig
const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0x85a87a, 1.25);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff5de, 1.65);
sunLight.position.set(3.8, 7.2, 5.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 20;
sunLight.shadow.camera.left = -3.2;
sunLight.shadow.camera.right = 3.2;
sunLight.shadow.camera.top = 4;
sunLight.shadow.camera.bottom = -2;
sunLight.shadow.bias = -0.001;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0xaadfff, 0.72);
rimLight.position.set(-4.2, 3.0, -3.6);
scene.add(rimLight);

// Ground shadow catcher so the pet feels grounded on the live camera feed
const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14),
  new THREE.ShadowMaterial({ opacity: 0.28 })
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.position.y = 0;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

// Subtle soft pedestal shadow disc under pet for extra contact clarity
const contactShadowMat = new THREE.MeshBasicMaterial({
  color: 0x241b16,
  transparent: true,
  opacity: 0.16,
  depthWrite: false
});
const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(0.86, 32), contactShadowMat);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = 0.005;
scene.add(contactShadow);

// Stage group for active pet & props
const petStage = new THREE.Group();
scene.add(petStage);

let currentRig = null;
const toyBall = createToyBall();
toyBall.visible = false;
scene.add(toyBall);

let activeFood = null;

// ---------- Physics & Animation State ----------
const phys = {
  y: 0,
  vy: 0,
  x: 0,
  vx: 0,
  rotY: 0,
  rotZ: 0,
  squash: 1,
  squashVel: 0,
  dropping: false,
  action: 'idle', // idle | eating | playing | petting | dizzy | grumpy
  actionTimer: 0,
  dizzyTimer: 0,
  grumpyTimer: 0,
  happyTimer: 0,
  blinkTimer: 2.5,
  lookX: 0,
  lookY: 0,
  foodProgress: 0,
  foodActive: false,
  ballActive: false,
  ballTime: 0,
  ballX: 0,
  ballY: 0,
  ballZ: 0,
  ballVx: 0,
  ballVy: 0,
  ballVz: 0
};

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  // Pull camera back gently on narrow portrait phones so pet always fits comfortably
  if (w / h < 0.72) {
    camera.position.set(0, 1.48, 6.25);
    camera.lookAt(0, 0.85, 0);
  } else {
    camera.position.set(0, 1.52, 5.65);
    camera.lookAt(0, 0.92, 0);
  }
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', resize);
resize();

// ---------- Helpers ----------
let toastTimeout = null;
function showToast(text, duration = 2300) {
  statusToastEl.textContent = text;
  statusToastEl.classList.remove('pop');
  void statusToastEl.offsetWidth;
  statusToastEl.classList.add('pop');
  clearTimeout(toastTimeout);
  if (duration > 0) {
    toastTimeout = setTimeout(() => {
      statusToastEl.classList.remove('pop');
    }, duration);
  }
}

function triggerScreenShake() {
  appShell.classList.remove('screen-shake');
  void appShell.offsetWidth;
  appShell.classList.add('screen-shake');
}

function worldToScreen(vec3) {
  const p = vec3.clone().project(camera);
  return {
    x: (p.x * 0.5 + 0.5) * window.innerWidth,
    y: (-p.y * 0.5 + 0.5) * window.innerHeight
  };
}

function spawnFX(emoji, count = 5, worldOrigin = null, spread = 80) {
  const origin = worldOrigin
    ? worldToScreen(worldOrigin)
    : { x: window.innerWidth * 0.5, y: window.innerHeight * 0.44 };

  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = 'fx-particle';
    el.textContent = Array.isArray(emoji) ? emoji[i % emoji.length] : emoji;
    const dx = (Math.random() - 0.5) * spread * 2;
    const dy = -85 - Math.random() * 110;
    const rot = (Math.random() - 0.5) * 60;
    el.style.left = `${origin.x + (Math.random() - 0.5) * 44}px`;
    el.style.top = `${origin.y + (Math.random() - 0.5) * 32}px`;
    el.style.fontSize = `${22 + Math.random() * 16}px`;
    el.style.setProperty('--dx', `${dx}px`);
    el.style.setProperty('--dy', `${dy}px`);
    el.style.setProperty('--rot', `${rot}deg`);
    el.style.animationDelay = `${Math.random() * 0.08}s`;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }
}

function getPetMeta(id = state.petId) {
  return PET_CATALOG.find((p) => p.id === id) || PET_CATALOG[0];
}

function clampStat(v) {
  return Math.max(0, Math.min(100, v));
}

function updateStatsUI() {
  barHungerEl.style.width = `${Math.round(state.stats.hunger)}%`;
  barFunEl.style.width = `${Math.round(state.stats.fun)}%`;
  barLoveEl.style.width = `${Math.round(state.stats.love)}%`;

  let mood = 'Happy';
  let moodClass = '';
  if (phys.dizzyTimer > 0) {
    mood = 'Dizzy';
    moodClass = 'mood-dizzy';
  } else if (phys.grumpyTimer > 0) {
    mood = 'Grumpy';
    moodClass = 'mood-grumpy';
  } else if (state.stats.hunger < 30) {
    mood = 'Hungry';
    moodClass = 'mood-hungry';
  } else if (phys.happyTimer > 0 || state.stats.love >= 88) {
    mood = 'Loved';
    moodClass = 'mood-love';
  }
  state.mood = mood;
  moodChipEl.textContent = mood;
  moodChipEl.className = `mood-chip ${moodClass}`.trim();

  if (state.drops > 0) {
    dropPillEl.classList.remove('hidden');
    dropCountEl.textContent = `Drops: ${state.drops}`;
  }
}

function updateSoundIcon() {
  iconSoundOn.classList.toggle('hidden', state.muted);
  iconSoundOff.classList.toggle('hidden', !state.muted);
  btnSound.classList.toggle('active', state.muted);
}

// ---------- Build Animal Picker ----------
function renderPicker() {
  petPickerEl.innerHTML = '';
  PET_CATALOG.forEach((pet) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pet-chip${pet.id === state.petId ? ' selected' : ''}`;
    btn.dataset.petId = pet.id;
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', String(pet.id === state.petId));
    btn.innerHTML = `<span class="chip-emoji">${pet.emoji}</span><span>${pet.species}</span>`;
    btn.addEventListener('click', () => {
      petAudio.unlock();
      selectPet(pet.id, true);
    });
    petPickerEl.appendChild(btn);
  });
}

function selectPet(petId, withDrop = true) {
  state.petId = petId;
  const meta = getPetMeta(petId);

  petEmojiEl.textContent = meta.emoji;
  petNameEl.textContent = meta.name;
  foodEmojiEl.textContent = meta.foodEmoji;

  document.querySelectorAll('.pet-chip').forEach((chip) => {
    const active = chip.dataset.petId === petId;
    chip.classList.toggle('selected', active);
    chip.setAttribute('aria-selected', String(active));
  });

  if (currentRig) {
    petStage.remove(currentRig.root);
  }
  currentRig = createPetModel(petId);
  petStage.add(currentRig.root);

  if (activeFood) {
    scene.remove(activeFood);
    activeFood = null;
    phys.foodActive = false;
  }

  phys.dizzyTimer = 0;
  phys.grumpyTimer = 0;
  phys.action = 'idle';
  phys.x = 0;
  phys.vx = 0;
  phys.rotY = 0;
  phys.rotZ = 0;

  if (withDrop) {
    triggerDrop(false);
    showToast(`${meta.name} the ${meta.species} dropped in!`);
  } else {
    phys.y = 0;
    phys.vy = 0;
    phys.squash = 1;
    updateStatsUI();
  }

  saveState();
}

// ---------- Core Shake / Drop Action ----------
function triggerDrop(countDrop = true) {
  if (!currentRig) return;
  petAudio.unlock();

  phys.y = 5.4;
  phys.vy = -1.6;
  phys.x = (Math.random() - 0.5) * 0.5;
  phys.vx = -phys.x * 1.1;
  phys.rotZ = (Math.random() - 0.5) * 0.45;
  phys.rotY = 0;
  phys.squash = 1.24;
  phys.dropping = true;
  phys.dizzyTimer = 0;
  phys.grumpyTimer = 0;

  petAudio.playWhoosh();
  triggerScreenShake();
  if (navigator.vibrate) {
    navigator.vibrate([35, 25, 45]);
  }

  if (countDrop) {
    state.drops += 1;
    const meta = getPetMeta();
    showToast(`Whoosh! ${meta.name} dropped from the sky!`);
    saveState();
  }
  spawnFX(['✨', '💨', '⭐'], 5, new THREE.Vector3(0, 2.5, 0), 90);
  updateStatsUI();
}

// ---------- Interactions ----------
function doFeed() {
  if (!currentRig) return;
  petAudio.unlock();
  const meta = getPetMeta();

  if (activeFood) {
    scene.remove(activeFood);
  }
  activeFood = createFoodMesh(state.petId);
  activeFood.position.set(0, 0.9, 2.8);
  scene.add(activeFood);

  phys.foodActive = true;
  phys.foodProgress = 0;
  phys.action = 'eating';
  phys.actionTimer = 1.15;
  phys.grumpyTimer = Math.max(0, phys.grumpyTimer - 2.0);
  phys.dizzyTimer = Math.max(0, phys.dizzyTimer - 1.5);
  phys.happyTimer = 1.6;
  phys.vy = Math.max(phys.vy, 2.2);

  state.stats.hunger = clampStat(state.stats.hunger + 22);
  state.stats.love = clampStat(state.stats.love + 8);
  petAudio.playChomp();
  spawnFX([meta.foodEmoji, '✨', '😋'], 5, new THREE.Vector3(0, 1.4, 0.3), 70);
  showToast(`Yum! ${meta.name} loves ${meta.foodName}!`);
  updateStatsUI();
  saveState();
}

function doPlay() {
  if (!currentRig) return;
  petAudio.unlock();
  const meta = getPetMeta();

  phys.ballActive = true;
  phys.ballTime = 0;
  phys.ballX = (Math.random() > 0.5 ? 1 : -1) * 1.15;
  phys.ballY = 2.6;
  phys.ballZ = 0.55;
  phys.ballVx = -phys.ballX * 1.35;
  phys.ballVy = 2.4;
  phys.ballVz = -0.35;
  toyBall.visible = true;

  phys.action = 'playing';
  phys.actionTimer = 1.85;
  phys.vy = Math.max(phys.vy, meta.id === 'pegasus' ? 4.8 : meta.id === 'frog' ? 5.2 : 3.9);
  phys.grumpyTimer = 0;
  phys.dizzyTimer = 0;
  phys.happyTimer = 1.8;

  state.stats.fun = clampStat(state.stats.fun + 24);
  state.stats.hunger = clampStat(state.stats.hunger - 5);
  state.stats.love = clampStat(state.stats.love + 6);

  petAudio.playPlay();
  setTimeout(() => petAudio.playVoice(state.petId), 120);
  spawnFX(meta.id === 'pegasus' ? ['🪽', '✨', '🌈'] : ['⚽', '🎉', '✨'], 6, new THREE.Vector3(0, 1.5, 0.2), 95);
  showToast(meta.id === 'pegasus' ? `${meta.name} soared and played!` : `Playtime with ${meta.name}!`);
  updateStatsUI();
  saveState();
}

let lastPetSoundAt = 0;
function doPet(worldPoint = null, silentToast = false) {
  if (!currentRig) return;
  petAudio.unlock();
  const meta = getPetMeta();

  phys.action = 'petting';
  phys.actionTimer = 0.85;
  phys.happyTimer = 2.0;
  phys.grumpyTimer = Math.max(0, phys.grumpyTimer - 1.5);
  phys.squash = 0.88;
  phys.vy = Math.max(phys.vy, 1.1);

  state.stats.love = clampStat(state.stats.love + 14);
  state.stats.fun = clampStat(state.stats.fun + 5);

  const now = performance.now();
  if (now - lastPetSoundAt > 360) {
    petAudio.playPet();
    lastPetSoundAt = now;
  }

  spawnFX(['💖', '💕', '✨'], 4, worldPoint || new THREE.Vector3(0, 1.5, 0.3), 70);
  if (!silentToast) {
    showToast(`${meta.name} feels so loved!`);
  }
  updateStatsUI();
  saveState();
}

function doBonk(worldPoint = null) {
  if (!currentRig) return;
  petAudio.unlock();
  const meta = getPetMeta();

  phys.action = 'dizzy';
  phys.dizzyTimer = 2.6;
  phys.grumpyTimer = 4.2;
  phys.happyTimer = 0;
  phys.squash = 0.62;
  phys.squashVel = 0;
  phys.vy = Math.max(phys.vy, 3.0);
  phys.vx = (Math.random() > 0.5 ? 1 : -1) * 1.45;
  phys.rotZ = (phys.vx > 0 ? -1 : 1) * 0.42;

  state.stats.fun = clampStat(state.stats.fun - 4);
  state.stats.love = clampStat(state.stats.love - 12);

  petAudio.playBonk();
  triggerScreenShake();
  if (navigator.vibrate) {
    navigator.vibrate(40);
  }
  spawnFX(['💥', '⭐', '💫'], 6, worldPoint || new THREE.Vector3(0, 1.55, 0.35), 95);
  showToast(`BONK! ${meta.name} is dizzy — pet to comfort!`);
  updateStatsUI();
  saveState();
}

// ---------- Direct Pointer Interaction (Rub to Pet, Tap to Bonk) ----------
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDown = false;
let pointerStart = { x: 0, y: 0, t: 0 };
let pointerMoved = 0;
let lastRubTime = 0;

function hitTestPet(clientX, clientY) {
  if (!currentRig) return null;
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(currentRig.root, true);
  return hits.length > 0 ? hits[0].point : null;
}

canvas.addEventListener('pointerdown', (e) => {
  petAudio.unlock();
  pointerDown = true;
  pointerStart = { x: e.clientX, y: e.clientY, t: performance.now() };
  pointerMoved = 0;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  // Subtle eye/head gaze follow
  phys.lookX = ((e.clientX / window.innerWidth) - 0.5) * 0.55;
  phys.lookY = ((e.clientY / window.innerHeight) - 0.5) * -0.28;

  if (!pointerDown) return;
  const dist = Math.hypot(e.movementX || 0, e.movementY || 0);
  pointerMoved += dist;
  if (pointerMoved > 20) {
    const now = performance.now();
    if (now - lastRubTime > 180) {
      const hit = hitTestPet(e.clientX, e.clientY);
      if (hit) {
        doPet(hit, true);
        lastRubTime = now;
      }
    }
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (!pointerDown) return;
  pointerDown = false;
  const elapsed = performance.now() - pointerStart.t;
  if (pointerMoved < 16 && elapsed < 360) {
    const hit = hitTestPet(e.clientX, e.clientY);
    if (hit) {
      doBonk(hit);
    }
  }
});

canvas.addEventListener('pointercancel', () => {
  pointerDown = false;
});

// ---------- Camera Control ----------
async function startCamera(facing = state.facingMode) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast('Camera unavailable — playing in Studio Mode!');
    return false;
  }
  stopCamera();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: facing },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });
    state.stream = stream;
    state.facingMode = facing;
    state.cameraActive = true;
    cameraVideo.srcObject = stream;
    cameraVideo.classList.remove('hidden');
    cameraVideo.classList.toggle('mirrored', facing === 'user');
    studioBackdrop.classList.add('hidden');
    btnCamera.classList.add('active');
    btnFlip.classList.remove('hidden');
    await cameraVideo.play().catch(() => {});
    showToast('Camera on! Shake your phone to drop your pet!');
    return true;
  } catch {
    state.cameraActive = false;
    cameraVideo.classList.add('hidden');
    studioBackdrop.classList.remove('hidden');
    btnCamera.classList.remove('active');
    btnFlip.classList.add('hidden');
    showToast('Camera blocked — using Studio backdrop!');
    return false;
  }
}

function stopCamera() {
  if (state.stream) {
    state.stream.getTracks().forEach((t) => t.stop());
    state.stream = null;
  }
  state.cameraActive = false;
  cameraVideo.srcObject = null;
  cameraVideo.classList.add('hidden');
  studioBackdrop.classList.remove('hidden');
  btnCamera.classList.remove('active');
  btnFlip.classList.add('hidden');
}

// ---------- Shake Detection (DeviceMotion API) ----------
let lastShakeAt = 0;
let prevAcc = { x: 0, y: 0, z: 0 };
let hasPrevAcc = false;

function handleDeviceMotion(event) {
  const acc = event.accelerationIncludingGravity || event.acceleration;
  if (!acc || acc.x === null) return;
  if (!hasPrevAcc) {
    prevAcc = { x: acc.x, y: acc.y, z: acc.z };
    hasPrevAcc = true;
    return;
  }
  const dx = acc.x - prevAcc.x;
  const dy = acc.y - prevAcc.y;
  const dz = acc.z - prevAcc.z;
  prevAcc = { x: acc.x, y: acc.y, z: acc.z };

  const delta = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const now = performance.now();
  if (delta > 15 && now - lastShakeAt > 900) {
    lastShakeAt = now;
    triggerDrop(true);
  }
}

async function enableMotionSensor() {
  if (state.motionEnabled) return true;
  try {
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      const perm = await DeviceMotionEvent.requestPermission();
      if (perm !== 'granted') return false;
    }
    if (typeof DeviceMotionEvent !== 'undefined') {
      window.addEventListener('devicemotion', handleDeviceMotion);
      state.motionEnabled = true;
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

// ---------- Snapshot Photo Composer ----------
function takeSnapshot() {
  petAudio.playShutter();
  const w = canvas.width;
  const h = canvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');

  if (state.cameraActive && cameraVideo.readyState >= 2) {
    const vw = cameraVideo.videoWidth;
    const vh = cameraVideo.videoHeight;
    const scale = Math.max(w / vw, h / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;
    ctx.save();
    if (state.facingMode === 'user') {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(cameraVideo, dx, dy, dw, dh);
    ctx.restore();
  } else {
    // Draw sunlit studio sky + grass floor fallback
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#87d7ff');
    sky.addColorStop(0.55, '#fff1dc');
    sky.addColorStop(1, '#f4cfa3');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#7ed062';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.94, w * 0.72, h * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Composite WebGL 3D pet canvas on top
  ctx.drawImage(canvas, 0, 0, w, h);

  // Clean subtle corner stamp
  const meta = getPetMeta();
  const pad = Math.round(w * 0.03);
  const label = `ShakePet · ${meta.name}`;
  ctx.font = `700 ${Math.max(18, Math.round(w * 0.028))}px Fredoka, Nunito, sans-serif`;
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = 'rgba(36, 27, 22, 0.58)';
  ctx.beginPath();
  ctx.roundRect(pad, h - pad - 44, tw + 28, 38, 19);
  ctx.fill();
  ctx.fillStyle = '#fffaf5';
  ctx.fillText(label, pad + 14, h - pad - 18);

  const dataUrl = out.toDataURL('image/png');
  photoPreview.src = dataUrl;
  photoDownload.href = dataUrl;
  photoDownload.download = `shakepet-${state.petId}.png`;
  photoModal.classList.remove('hidden');
}

// ---------- UI Event Bindings ----------
btnShake.addEventListener('click', () => triggerDrop(true));
btnFeed.addEventListener('click', doFeed);
btnPlay.addEventListener('click', doPlay);
btnPet.addEventListener('click', () => doPet(null, false));
btnBonk.addEventListener('click', () => doBonk(null));

btnCamera.addEventListener('click', () => {
  petAudio.unlock();
  if (state.cameraActive) {
    stopCamera();
    showToast('Switched to Studio backdrop');
  } else {
    startCamera(state.facingMode);
  }
});

btnFlip.addEventListener('click', () => {
  const next = state.facingMode === 'environment' ? 'user' : 'environment';
  startCamera(next);
});

btnPhoto.addEventListener('click', takeSnapshot);
btnClosePhoto.addEventListener('click', () => photoModal.classList.add('hidden'));
photoModal.addEventListener('click', (e) => {
  if (e.target === photoModal) photoModal.classList.add('hidden');
});

btnSound.addEventListener('click', () => {
  state.muted = !state.muted;
  petAudio.setMuted(state.muted);
  updateSoundIcon();
  saveState();
});

btnStartAR.addEventListener('click', async () => {
  petAudio.unlock();
  startOverlay.classList.add('hidden');
  state.started = true;
  await enableMotionSensor();
  await startCamera('environment');
  triggerDrop(true);
});

btnStartStudio.addEventListener('click', async () => {
  petAudio.unlock();
  startOverlay.classList.add('hidden');
  state.started = true;
  await enableMotionSensor();
  triggerDrop(true);
});

// Keyboard shortcuts for desktop testing & play
window.addEventListener('keydown', (e) => {
  if (!state.started || !photoModal.classList.contains('hidden')) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); triggerDrop(true); }
  else if (k === 'f') doFeed();
  else if (k === 'p') doPlay();
  else if (k === 'l' || k === 'h') doPet();
  else if (k === 'b') doBonk();
});

// Gentle stat decay loop
setInterval(() => {
  if (!state.started) return;
  state.stats.hunger = clampStat(state.stats.hunger - 0.8);
  state.stats.fun = clampStat(state.stats.fun - 0.6);
  state.stats.love = clampStat(state.stats.love - 0.35);
  updateStatsUI();
  saveState();
}, 12000);

// ---------- Main Animation Loop ----------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  if (currentRig) {
    // 1. Gravity & bouncy floor physics
    phys.vy -= 18.5 * dt;
    phys.y += phys.vy * dt;
    phys.x += phys.vx * dt;
    phys.vx *= Math.pow(0.08, dt);
    phys.x = THREE.MathUtils.clamp(phys.x, -1.15, 1.15);

    if (phys.y <= 0) {
      phys.y = 0;
      if (Math.abs(phys.vy) > 1.8) {
        const impact = Math.min(1, Math.abs(phys.vy) / 11);
        phys.squash = Math.max(0.64, 1 - impact * 0.36);
        phys.vy = -phys.vy * 0.42;
        petAudio.playBounce(impact);
        if (phys.dropping && impact > 0.35) {
          petAudio.playVoice(state.petId);
          phys.dropping = false;
        }
      } else {
        phys.vy = 0;
        phys.dropping = false;
      }
    }

    // Spring squash back to 1
    const sqForce = (1 - phys.squash) * 140;
    phys.squashVel = (phys.squashVel + sqForce * dt) * Math.pow(0.002, dt);
    phys.squash += phys.squashVel * dt;
    phys.squash = THREE.MathUtils.clamp(phys.squash, 0.56, 1.38);

    // Gentle tilt recovery
    phys.rotZ = THREE.MathUtils.lerp(phys.rotZ, 0, Math.min(1, dt * 6));

    // Update timers
    if (phys.actionTimer > 0) phys.actionTimer = Math.max(0, phys.actionTimer - dt);
    if (phys.actionTimer === 0 && phys.dizzyTimer === 0) phys.action = 'idle';
    if (phys.dizzyTimer > 0) phys.dizzyTimer = Math.max(0, phys.dizzyTimer - dt);
    if (phys.grumpyTimer > 0) phys.grumpyTimer = Math.max(0, phys.grumpyTimer - dt);
    if (phys.happyTimer > 0) phys.happyTimer = Math.max(0, phys.happyTimer - dt);

    // Root transform
    currentRig.root.position.set(phys.x, phys.y, 0);
    currentRig.root.rotation.z = phys.rotZ;

    // Breathing + action motion
    const breathe = 1 + Math.sin(t * 2.8) * 0.025;
    const inv = 1 / Math.sqrt(phys.squash);
    currentRig.bodyGroup.scale.set(inv * breathe, phys.squash * (2 - breathe), inv * breathe);

    // Wing flap for Pegasus & Penguin
    if (currentRig.wings.length === 2) {
      const flapSpeed = state.petId === 'pegasus'
        ? (phys.y > 0.2 || phys.action === 'playing' ? 14 : 4.2)
        : (phys.action === 'playing' ? 13 : 3.2);
      const flapAmp = state.petId === 'pegasus'
        ? (phys.y > 0.2 || phys.action === 'playing' ? 0.52 : 0.22)
        : (phys.action === 'playing' ? 0.55 : 0.12);
      const angle = Math.sin(t * flapSpeed) * flapAmp;
      currentRig.wings[0].rotation.z = -angle;
      currentRig.wings[1].rotation.z = angle;
    }

    // Subtle ear wiggle
    currentRig.ears.forEach((ear, i) => {
      const side = i === 0 ? -1 : 1;
      const wiggle = Math.sin(t * 3.6 + i) * 0.04;
      if (state.petId !== 'frog') {
        ear.rotation.x = wiggle;
        ear.rotation.z = ear.rotation.z * 0.9 + (side * (state.petId === 'dog' ? 0.22 : state.petId === 'bunny' ? -0.14 : -0.22)) * 0.1;
      }
    });

    // Tail wag
    if (currentRig.tail) {
      const wagSpeed = phys.happyTimer > 0 || phys.action === 'petting' ? 12 : 3.2;
      currentRig.tail.rotation.y = Math.sin(t * wagSpeed) * (phys.happyTimer > 0 ? 0.48 : 0.2);
    }

    // Arm wiggle
    currentRig.arms.forEach((arm, i) => {
      const side = i === 0 ? -1 : 1;
      arm.rotation.x = (state.petId === 'pegasus' ? 0 : 0.55) + Math.sin(t * 4.5 + i) * (phys.action === 'playing' ? 0.45 : 0.08);
      if (phys.action === 'petting') {
        arm.rotation.x += side * 0.14;
      }
    });

    // Head expression & gaze
    let headTargetX = phys.lookY;
    let headTargetY = phys.lookX;
    let headTargetZ = Math.sin(t * 1.9) * 0.04;

    if (phys.dizzyTimer > 0) {
      headTargetZ = Math.sin(t * 14) * 0.24;
      headTargetY = Math.cos(t * 11) * 0.22;
      currentRig.root.rotation.y = Math.sin(t * 10) * 0.16;
    } else if (phys.action === 'eating') {
      headTargetX = 0.15 + Math.sin(t * 22) * 0.14;
      currentRig.root.rotation.y = THREE.MathUtils.lerp(currentRig.root.rotation.y, 0, dt * 8);
    } else if (phys.action === 'petting') {
      headTargetZ = Math.sin(t * 10) * 0.15;
      currentRig.root.rotation.y = THREE.MathUtils.lerp(currentRig.root.rotation.y, 0, dt * 8);
    } else {
      currentRig.root.rotation.y = THREE.MathUtils.lerp(currentRig.root.rotation.y, Math.sin(t * 0.9) * 0.08, dt * 4);
    }

    currentRig.headGroup.rotation.x = THREE.MathUtils.lerp(currentRig.headGroup.rotation.x, headTargetX, dt * 10);
    currentRig.headGroup.rotation.y = THREE.MathUtils.lerp(currentRig.headGroup.rotation.y, headTargetY, dt * 10);
    currentRig.headGroup.rotation.z = THREE.MathUtils.lerp(currentRig.headGroup.rotation.z, headTargetZ, dt * 10);

    // Face states (normal / happy / dizzy / grumpy / blink)
    phys.blinkTimer -= dt;
    const isBlinking = phys.blinkTimer < 0.11;
    if (phys.blinkTimer < 0) {
      phys.blinkTimer = 2.6 + Math.random() * 2.4;
    }

    if (currentRig.face) {
      const dizzy = phys.dizzyTimer > 0;
      const happy = !dizzy && (phys.happyTimer > 0 || phys.action === 'petting' || phys.action === 'eating');
      const grumpy = !dizzy && !happy && phys.grumpyTimer > 0;

      currentRig.face.dizzyEyes.visible = dizzy;
      currentRig.face.happyEyes.visible = happy;
      currentRig.face.normalEyes.visible = !dizzy && !happy;
      currentRig.face.normalEyes.scale.y = isBlinking && !dizzy && !happy ? 0.12 : 1;
      currentRig.face.angryBrows.visible = grumpy;
    }

    if (currentRig.mouth) {
      const chomping = phys.action === 'eating' && Math.sin(t * 22) > 0;
      const excited = phys.action === 'playing' || chomping;
      const grumpy = phys.grumpyTimer > 0 && phys.dizzyTimer === 0 && !excited;
      if (currentRig.mouth.openMouth) currentRig.mouth.openMouth.visible = excited;
      if (currentRig.mouth.frown) currentRig.mouth.frown.visible = grumpy;
      if (currentRig.mouth.smileL && currentRig.mouth.smileR) {
        currentRig.mouth.smileL.visible = !excited && !grumpy;
        currentRig.mouth.smileR.visible = !excited && !grumpy;
      }
    }

    // Orbiting dizzy stars above head
    if (currentRig.dizzyRing) {
      currentRig.dizzyRing.visible = phys.dizzyTimer > 0;
      if (phys.dizzyTimer > 0) {
        currentRig.dizzyRing.rotation.y += dt * 4.5;
        currentRig.dizzyRing.children.forEach((star) => {
          star.rotation.y += dt * 3.5;
        });
      }
    }

    // Contact shadow tracks pet X and fades with height
    contactShadow.position.x = phys.x;
    const hFade = Math.max(0.25, 1 - phys.y * 0.14);
    contactShadow.scale.setScalar(hFade);
    contactShadowMat.opacity = 0.18 * hFade;
  }

  // 2. Active Food Arc
  if (phys.foodActive && activeFood) {
    phys.foodProgress += dt * 1.45;
    if (phys.foodProgress < 0.65) {
      const p = phys.foodProgress / 0.65;
      activeFood.position.set(
        THREE.MathUtils.lerp(0.1, phys.x, p),
        THREE.MathUtils.lerp(0.85, 1.28, p) + Math.sin(p * Math.PI) * 1.25,
        THREE.MathUtils.lerp(2.7, 0.68, p)
      );
      activeFood.rotation.y += dt * 7;
      activeFood.rotation.z += dt * 4;
    } else if (phys.foodProgress < 1.15) {
      const p = (phys.foodProgress - 0.65) / 0.5;
      const s = Math.max(0.01, 1 - p);
      activeFood.scale.setScalar(s);
      activeFood.rotation.y += dt * 12;
      activeFood.position.set(phys.x, 1.25 + Math.sin(p * Math.PI * 3) * 0.08, 0.64);
    } else {
      scene.remove(activeFood);
      activeFood = null;
      phys.foodActive = false;
    }
  }

  // 3. Bouncing Toy Ball
  if (phys.ballActive) {
    phys.ballTime += dt;
    phys.ballVy -= 13.5 * dt;
    phys.ballX += phys.ballVx * dt;
    phys.ballY += phys.ballVy * dt;
    phys.ballZ += phys.ballVz * dt;

    if (phys.ballY < 0.26) {
      phys.ballY = 0.26;
      phys.ballVy = Math.abs(phys.ballVy) * 0.68;
      if (phys.ballVy > 1.2) petAudio.playBounce(0.45);
    }
    if (Math.abs(phys.ballX) > 1.5) {
      phys.ballVx *= -0.78;
      phys.ballX = THREE.MathUtils.clamp(phys.ballX, -1.5, 1.5);
    }

    toyBall.position.set(phys.ballX, phys.ballY, phys.ballZ);
    toyBall.rotation.x += dt * 6;
    toyBall.rotation.z += dt * 5;

    if (phys.ballTime > 2.4) {
      const fade = Math.max(0, 1 - (phys.ballTime - 2.4) * 3);
      toyBall.scale.setScalar(Math.max(0.01, fade));
      if (fade <= 0) {
        phys.ballActive = false;
        toyBall.visible = false;
        toyBall.scale.setScalar(1);
      }
    }
  }

  renderer.render(scene, camera);
}

// ---------- Boot ----------
renderPicker();
selectPet(state.petId, false);
updateStatsUI();
animate();

// Register offline service worker when supported
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
