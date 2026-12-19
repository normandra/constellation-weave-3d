import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ============================================================================
// Procedural Soft Glow Sprite & Nebula Veil Textures
// ============================================================================

function createRadialTexture(stops, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, color] of stops) grad.addColorStop(offset, color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// Deep-Field Twinkling Starfield (3,600 Stars)
// ============================================================================

function buildStarfield(scene, count = 3600) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const palette = [
    new THREE.Color(0xfff6e8),
    new THREE.Color(0xffdfa6),
    new THREE.Color(0xbbe2ff),
    new THREE.Color(0xffffff),
    new THREE.Color(0x8ec9ff),
  ];

  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const radius = 14 + Math.random() * 72;

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

    const col = palette[Math.floor(Math.random() * palette.length)];
    const brightness = 0.55 + Math.random() * 0.45;
    colors[i * 3] = col.r * brightness;
    colors[i * 3 + 1] = col.g * brightness;
    colors[i * 3 + 2] = col.b * brightness;

    sizes[i] = 1.1 + Math.pow(Math.random(), 3) * 4.0;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      varying vec3 vColor;
      varying float vTwinkle;
      uniform float uTime;
      uniform float uPixelRatio;
      void main() {
        vColor = color;
        vTwinkle = 0.62 + 0.38 * sin(uTime * 1.45 + aPhase * 6.2831);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (18.0 / max(10.0, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = pow(1.0 - d * 2.0, 2.2);
        gl_FragColor = vec4(vColor * vTwinkle, core);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);
  return { points, mat };
}

// ============================================================================
// Spiraling Stardust Particles Around the Embrace (1,200 Particles)
// ============================================================================

function buildStardustStream(scene, count = 1200) {
  const data = [];
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  const solarCol = new THREE.Color(0xffd27a);
  const lunarCol = new THREE.Color(0x7fd6ff);

  for (let i = 0; i < count; i++) {
    const isSolar = i < count / 2;
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.42 + Math.pow(Math.random(), 0.75) * 1.75;
    const yBase = 0.12 + Math.random() * 1.95;
    const speed = (0.08 + Math.random() * 0.22) * (isSolar ? 1 : -1);
    const driftY = 0.03 + Math.random() * 0.09;
    const wobble = Math.random() * Math.PI * 2;

    data.push({ isSolar, angle, radius, yBase, speed, driftY, wobble });

    const c = (isSolar ? solarCol : lunarCol).clone().multiplyScalar(0.65 + Math.random() * 0.55);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
    sizes[i] = 1.6 + Math.pow(Math.random(), 2.2) * 4.5;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const tex = createRadialTexture([
    [0.0, 'rgba(255,255,255,1)'],
    [0.25, 'rgba(255,245,220,0.75)'],
    [0.65, 'rgba(255,220,180,0.16)'],
    [1.0, 'rgba(255,220,180,0)'],
  ], 64);

  const mat = new THREE.PointsMaterial({
    size: 0.042,
    map: tex,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);

  return function updateStardust(time) {
    const posArr = geo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      const p = data[i];
      const a = p.angle + time * p.speed;
      const r = p.radius + Math.sin(time * 0.4 + p.wobble) * 0.08;
      posArr[i * 3] = Math.cos(a) * r;
      posArr[i * 3 + 1] = p.yBase + Math.sin(time * p.driftY * 6.0 + p.wobble) * 0.14;
      posArr[i * 3 + 2] = Math.sin(a) * r * 0.68;
    }
    geo.attributes.position.needsUpdate = true;
  };
}

// ============================================================================
// Distant Subtle Nebula Veils
// ============================================================================

function buildNebulaVeils(scene) {
  const configs = [
    { pos: [-7.5, 2.2, -16], scale: 22, inner: 'rgba(255, 192, 92, 0.085)', outer: 'rgba(255, 192, 92, 0)' },
    { pos: [8.0, 1.8, -15], scale: 24, inner: 'rgba(84, 178, 255, 0.095)', outer: 'rgba(84, 178, 255, 0)' },
    { pos: [0.0, -2.5, -20], scale: 30, inner: 'rgba(54, 72, 138, 0.11)', outer: 'rgba(20, 28, 60, 0)' },
    { pos: [-12, -1.5, 12], scale: 26, inner: 'rgba(72, 128, 200, 0.065)', outer: 'rgba(20, 40, 80, 0)' },
    { pos: [11, 3.0, 14], scale: 24, inner: 'rgba(240, 168, 86, 0.06)', outer: 'rgba(80, 50, 20, 0)' },
    { pos: [0.0, 1.1, -6.5], scale: 11, inner: 'rgba(120, 150, 220, 0.07)', outer: 'rgba(30, 40, 80, 0)' },
  ];

  const group = new THREE.Group();
  for (const cfg of configs) {
    const tex = createRadialTexture([
      [0.0, cfg.inner],
      [0.52, cfg.inner.replace(/[\d.]+\)$/, '0.025)')],
      [1.0, cfg.outer],
    ], 256);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    sprite.scale.set(cfg.scale, cfg.scale * 0.72, 1);
    group.add(sprite);
  }
  scene.add(group);
  return group;
}

// ============================================================================
// Main Cinema Scene
// ============================================================================

function initScene() {
  const container = document.getElementById('scene-container');
  const loadingEl = document.getElementById('loading-overlay');
  const errorEl = document.getElementById('error-overlay');
  const errorText = document.getElementById('error-text');
  const hudEl = document.getElementById('hud');

  if (!container) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    if (loadingEl) loadingEl.classList.add('is-hidden');
    if (errorEl) errorEl.hidden = false;
    return;
  }

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.domElement.className = 'scene-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030408);
  scene.fog = new THREE.FogExp2(0x030408, 0.018);

  // Subtle cosmic environment reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.36;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 140);

  // Camera presets
  const PRESETS = {
    cinema: { pos: new THREE.Vector3(0.0, 1.24, 4.15), target: new THREE.Vector3(0.0, 1.12, 0.0) },
    wide:   { pos: new THREE.Vector3(-0.35, 1.18, 4.45), target: new THREE.Vector3(0.0, 1.08, 0.0) },
    hearts: { pos: new THREE.Vector3(0.0, 1.44, 1.88), target: new THREE.Vector3(0.0, 1.40, 0.0) },
    back:   { pos: new THREE.Vector3(0.28, 1.24, -4.05), target: new THREE.Vector3(0.0, 1.12, 0.0) },
  };
  camera.position.copy(PRESETS.cinema.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(PRESETS.cinema.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.minDistance = 1.25;
  controls.maxDistance = 9.5;
  controls.update();

  // Post-processing UnrealBloomPass for radiant star filaments & twin hearts
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.85,  // cinema strength
    0.55,  // radius
    0.36   // threshold
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // Dual-polarity celestial lighting
  const solarLight = new THREE.PointLight(0xffb44c, 5.2, 7.5, 1.8);
  solarLight.position.set(-0.22, 1.32, 0.35);
  scene.add(solarLight);

  const lunarLight = new THREE.PointLight(0x6ac8ff, 5.2, 7.5, 1.8);
  lunarLight.position.set(0.22, 1.26, 0.35);
  scene.add(lunarLight);

  const rimWarm = new THREE.DirectionalLight(0xffd28a, 1.35);
  rimWarm.position.set(-3.2, 2.5, -2.5);
  scene.add(rimWarm);

  const rimCool = new THREE.DirectionalLight(0x88d4ff, 1.35);
  rimCool.position.set(3.2, 2.2, -2.5);
  scene.add(rimCool);

  // Cosmic void environment layers
  const starfield = buildStarfield(scene, 3600);
  const updateStardust = buildStardustStream(scene, 1200);
  buildNebulaVeils(scene);

  // Ambient soft heart glow sprites behind chests for extra cinema aura
  const solarHaloSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: createRadialTexture([
      [0.0, 'rgba(255, 224, 150, 0.72)'],
      [0.35, 'rgba(255, 174, 72, 0.28)'],
      [1.0, 'rgba(255, 140, 40, 0)'],
    ], 128),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  solarHaloSprite.position.set(-0.21, 1.31, 0.01);
  solarHaloSprite.scale.set(0.55, 0.55, 1);
  scene.add(solarHaloSprite);

  const lunarHaloSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: createRadialTexture([
      [0.0, 'rgba(200, 240, 255, 0.72)'],
      [0.35, 'rgba(100, 196, 255, 0.28)'],
      [1.0, 'rgba(60, 140, 255, 0)'],
    ], 128),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  lunarHaloSprite.position.set(0.20, 1.24, 0.01);
  lunarHaloSprite.scale.set(0.52, 0.52, 1);
  scene.add(lunarHaloSprite);

  // Scene state
  const state = {
    preset: 'cinema',
    playing: true,
    bloomCinema: true,
    userDragging: false,
    lerping: false,
    lerpPos: PRESETS.cinema.pos.clone(),
    lerpTarget: PRESETS.cinema.target.clone(),
    elapsed: 0,
    mixer: null,
    driftAction: null,
    stillAction: null,
    pulsingMaterials: [],
  };

  controls.addEventListener('start', () => {
    state.userDragging = true;
    state.lerping = false;
    if (state.preset === 'cinema') {
      state.preset = 'free';
      updatePresetButtons();
    }
  });
  controls.addEventListener('end', () => {
    state.userDragging = false;
  });

  // Wire UI
  const presetButtons = document.querySelectorAll('[data-preset]');
  const playBtn = document.getElementById('toggle-play');
  const bloomBtn = document.getElementById('toggle-bloom');
  const openConceptBtn = document.getElementById('open-concept');
  const closeConceptBtn = document.getElementById('close-concept');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const conceptModal = document.getElementById('concept-modal');

  function updatePresetButtons() {
    presetButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.preset === state.preset);
    });
  }

  presetButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.preset;
      const p = PRESETS[name];
      if (!p) return;
      state.preset = name;
      state.lerpPos.copy(p.pos);
      state.lerpTarget.copy(p.target);
      state.lerping = true;
      updatePresetButtons();
    });
  });

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      state.playing = !state.playing;
      playBtn.textContent = state.playing ? 'Pause' : 'Play';
      playBtn.setAttribute('aria-pressed', String(!state.playing));
      playBtn.classList.toggle('is-active', !state.playing);
      if (state.driftAction && state.stillAction) {
        if (state.playing) {
          state.stillAction.crossFadeTo(state.driftAction.reset().play(), 0.4, false);
        } else {
          state.driftAction.crossFadeTo(state.stillAction.reset().play(), 0.4, false);
        }
      }
    });
  }

  if (bloomBtn) {
    bloomBtn.addEventListener('click', () => {
      state.bloomCinema = !state.bloomCinema;
      bloomPass.strength = state.bloomCinema ? 0.85 : 0.36;
      bloomPass.threshold = state.bloomCinema ? 0.36 : 0.56;
      bloomBtn.textContent = state.bloomCinema ? 'Bloom: Cinema' : 'Bloom: Subtle';
      bloomBtn.setAttribute('aria-pressed', String(state.bloomCinema));
      bloomBtn.classList.toggle('is-active', state.bloomCinema);
    });
  }

  function closeModal() {
    if (conceptModal) conceptModal.hidden = true;
  }
  if (openConceptBtn && conceptModal) {
    openConceptBtn.addEventListener('click', () => {
      conceptModal.hidden = false;
      closeConceptBtn?.focus();
    });
  }
  closeConceptBtn?.addEventListener('click', closeModal);
  modalBackdrop?.addEventListener('click', closeModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
    } else if (e.key === 'h' || e.key === 'H') {
      hudEl?.classList.toggle('is-hidden');
    }
  });

  // Load Blender-built Constellation Weave GLB
  const loader = new GLTFLoader();
  loader.load(
    'assets/constellation-weave.glb?v=1',
    (gltf) => {
      const model = gltf.scene;
      model.traverse((child) => {
        if (!child.isMesh) return;
        child.frustumCulled = false;

        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of mats) {
          if (!mat) continue;
          const mname = (mat.name || '').toLowerCase();

          // Translucent astral body shells so the glowing ringed heart-planets shine visibly inside!
          if (mname.includes('astralmat')) {
            mat.transparent = true;
            mat.opacity = 0.78;
            mat.depthWrite = false;
            mat.side = THREE.DoubleSide;
            mat.emissiveIntensity = 1.65;
            if (mat.aoMap) {
              mat.aoMapIntensity = 0.75;
              if (child.geometry && !child.geometry.attributes.uv1 && mat.aoMap.channel === 1) {
                mat.aoMap.channel = 0;
              }
            }
            if (mat.normalMap) {
              mat.normalScale.set(1.1, 1.1);
            }
            state.pulsingMaterials.push({ mat, base: 1.65, amp: 0.22, speed: 1.3 });
          } else if (mname.includes('heartcore')) {
            mat.emissiveIntensity = 3.2;
            state.pulsingMaterials.push({ mat, base: 3.2, amp: 0.55, speed: 1.8 });
          } else if (mname.includes('heartring')) {
            mat.emissiveIntensity = 2.4;
            mat.side = THREE.DoubleSide;
          } else if (mname.includes('constellation') || mname.includes('halo') || mname.includes('ribbon')) {
            mat.emissiveIntensity = 2.2;
            state.pulsingMaterials.push({ mat, base: 2.2, amp: 0.28, speed: 1.1 });
          }
        }
      });

      scene.add(model);

      if (gltf.animations && gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(model);
        state.mixer = mixer;
        for (const clip of gltf.animations) {
          const lower = clip.name.toLowerCase();
          if (lower.includes('drift')) state.driftAction = mixer.clipAction(clip);
          else if (lower.includes('still')) state.stillAction = mixer.clipAction(clip);
        }
        if (!state.driftAction) state.driftAction = mixer.clipAction(gltf.animations[0]);
        state.driftAction.play();
        mixer.update(0.35);
      }

      if (loadingEl) loadingEl.classList.add('is-hidden');
    },
    undefined,
    (err) => {
      console.error('Failed to load assets/constellation-weave.glb:', err);
      if (loadingEl) loadingEl.classList.add('is-hidden');
      if (errorText) errorText.textContent = 'FAILED TO LOAD 3D SCENE';
      if (errorEl) errorEl.hidden = false;
    }
  );

  // Resize handling (rAF-debounced)
  let resizeQueued = false;
  function handleResize() {
    resizeQueued = false;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
    starfield.mat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
  }
  const resizeObserver = new ResizeObserver(() => {
    if (!resizeQueued) {
      resizeQueued = true;
      requestAnimationFrame(handleResize);
    }
  });
  resizeObserver.observe(container);

  // Render loop
  let lastTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    state.elapsed += dt;
    const t = state.elapsed;

    if (state.mixer) state.mixer.update(dt);
    starfield.mat.uniforms.uTime.value = t;
    if (state.playing) updateStardust(t);

    // Subtle heartbeat glow pulse
    for (const item of state.pulsingMaterials) {
      item.mat.emissiveIntensity = item.base + Math.sin(t * item.speed) * item.amp;
    }
    const heartPulse = 0.92 + Math.sin(t * 1.8) * 0.14;
    solarLight.intensity = 5.2 * heartPulse;
    lunarLight.intensity = 5.2 * (0.92 + Math.cos(t * 1.8) * 0.14);
    solarHaloSprite.scale.setScalar(0.55 * heartPulse);
    lunarHaloSprite.scale.setScalar(0.52 * (0.92 + Math.cos(t * 1.8) * 0.14));

    // Cinematic camera choreography or smooth preset transition
    if (state.lerping) {
      const k = 1 - Math.exp(-3.8 * dt);
      camera.position.lerp(state.lerpPos, k);
      controls.target.lerp(state.lerpTarget, k);
      if (camera.position.distanceTo(state.lerpPos) < 0.015) {
        state.lerping = false;
      }
    } else if (state.preset === 'cinema' && !state.userDragging && state.playing) {
      const orbitA = Math.sin(t * 0.14) * 0.62;
      const dist = 4.15 + Math.sin(t * 0.22) * 0.25;
      const desiredX = Math.sin(orbitA) * dist;
      const desiredZ = Math.cos(orbitA) * dist;
      const desiredY = 1.22 + Math.sin(t * 0.19) * 0.18;
      camera.position.x += (desiredX - camera.position.x) * (1 - Math.exp(-1.8 * dt));
      camera.position.y += (desiredY - camera.position.y) * (1 - Math.exp(-1.8 * dt));
      camera.position.z += (desiredZ - camera.position.z) * (1 - Math.exp(-1.8 * dt));
      controls.target.lerp(PRESETS.cinema.target, 1 - Math.exp(-1.8 * dt));
    }

    controls.update();
    composer.render();
  }

  requestAnimationFrame(animate);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initScene);
} else {
  initScene();
}
