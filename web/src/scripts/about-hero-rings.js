import * as THREE from 'three';

/**
 * Mounts an interactive 3D positive-impact ripple hero scene inside `containerElement`.
 * @param {HTMLElement} containerElement
 * @returns {{ dispose: () => void }}
 */
export function mount(containerElement) {
  if (!containerElement) {
    throw new Error('mount(containerElement) requires a valid DOM element.');
  }

  // --- Resource Tracking for Clean Teardown ---
  const geometries = [];
  const materials = [];

  const trackGeo = (geo) => {
    geometries.push(geo);
    return geo;
  };

  const trackMat = (mat) => {
    materials.push(mat);
    return mat;
  };

  // --- Scene & Camera ---
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.35, 9.5);
  camera.lookAt(0, 0, 0);

  // --- Renderer ---
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.pointerEvents = 'none';
  containerElement.appendChild(renderer.domElement);

  // --- Lighting ---
  const ambientLight = new THREE.AmbientLight(0xf6f8fc, 1.35);
  scene.add(ambientLight);

  // Soft key light from top-left
  const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.9);
  keyLight.position.set(-4.5, 6.2, 5.4);
  scene.add(keyLight);

  // Cool fill light from bottom-right
  const fillLight = new THREE.DirectionalLight(0xcfe0ff, 0.95);
  fillLight.position.set(4.8, -3.6, 4.2);
  scene.add(fillLight);

  // --- Hierarchy Groups ---
  // Outer group handles cursor-driven tilt (up to 6 degrees)
  const pointerTiltGroup = new THREE.Group();
  // Slight perspective presentation pitch so the concentric ripples read with depth
  pointerTiltGroup.rotation.set(0.32, 0, 0);
  scene.add(pointerTiltGroup);

  // Inner group handles continuous vertical-axis rotation (~30s per turn)
  const spinGroup = new THREE.Group();
  pointerTiltGroup.add(spinGroup);

  // --- Core Sphere (#1B45BE) ---
  const CORE_RADIUS = 0.32;
  const coreGeo = trackGeo(new THREE.SphereGeometry(CORE_RADIUS, 36, 28));
  const coreMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1b45be,
      roughness: 0.76,
      metalness: 0.0,
      clearcoat: 0.06,
      clearcoatRoughness: 0.78,
      reflectivity: 0.25,
    })
  );
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  spinGroup.add(coreMesh);

  // --- Six Expanding Torus Rings (Alternating #1B45BE & #050506) ---
  const RING_COUNT = 6;
  const RING_CYCLE_SECONDS = 6.0;
  const START_SCALE = 1.0; // Starts right at the core radius
  const END_SCALE = 7.4; // Expands smoothly outward (~2.37 world radius)
  const START_OPACITY = 0.9;

  // Shared thin torus geometry; tube radius stays subtle so expanded rings remain sleek
  const sharedRingGeo = trackGeo(new THREE.TorusGeometry(CORE_RADIUS, 0.0085, 16, 96));
  // Orient torus into the horizontal XZ plane so Y is the vertical axis of rotation
  sharedRingGeo.rotateX(Math.PI / 2);

  const rings = [];
  for (let i = 0; i < RING_COUNT; i++) {
    const isBlue = i % 2 === 0;
    const mat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: isBlue ? 0x1b45be : 0x050506,
        roughness: isBlue ? 0.76 : 0.79,
        metalness: 0.0,
        clearcoat: 0.05,
        clearcoatRoughness: 0.8,
        reflectivity: 0.22,
        transparent: true,
        opacity: START_OPACITY,
        depthWrite: false,
      })
    );

    const mesh = new THREE.Mesh(sharedRingGeo, mat);
    spinGroup.add(mesh);

    rings.push({
      mesh,
      mat,
      phaseOffset: i / RING_COUNT,
    });
  }

  // --- Motion & Interaction Parameters ---
  const BREATH_CYCLE_SECONDS = 4.0;
  const BREATH_OMEGA = (Math.PI * 2) / BREATH_CYCLE_SECONDS;
  const SPIN_SECONDS_PER_TURN = 30.0;
  const SPIN_OMEGA = (Math.PI * 2) / SPIN_SECONDS_PER_TURN;

  const BASE_PITCH_X = 0.32;
  const MAX_TILT_RAD = THREE.MathUtils.degToRad(6);
  const DAMPING = 0.065;

  let targetTiltX = 0;
  let targetTiltY = 0;
  let currentTiltX = 0;
  let currentTiltY = 0;

  let elapsed = 0;
  let lastTimestamp = null;
  let isVisible = true;
  let isDisposed = false;
  let rafId = null;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Helper: Apply Ring State for a Given Normalized Progress [0, 1) ---
  function updateRingVisuals(ring, progress) {
    const t = ((progress % 1) + 1) % 1;
    // Gentle ease-out expansion so ripples decelerate naturally as they travel outward
    const eased = 1 - Math.pow(1 - t, 1.35);
    const scale = THREE.MathUtils.lerp(START_SCALE, END_SCALE, eased);

    ring.mesh.scale.set(scale, 1, scale);
    // Smooth fade from 0.9 down to 0
    ring.mat.opacity = START_OPACITY * Math.pow(1 - t, 1.15);
  }

  // --- Pointer Interaction (Up to 6 Degrees with 0.065 Damping) ---
  const onPointerMove = (event) => {
    if (prefersReducedMotion || isDisposed) return;
    const rect = containerElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;

    const clampedX = Math.max(-1, Math.min(1, nx));
    const clampedY = Math.max(-1, Math.min(1, ny));

    targetTiltY = clampedX * MAX_TILT_RAD;
    targetTiltX = clampedY * MAX_TILT_RAD;
  };

  const onPointerLeave = () => {
    targetTiltX = 0;
    targetTiltY = 0;
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  containerElement.addEventListener('pointerleave', onPointerLeave, { passive: true });

  // --- Responsive Framing via ResizeObserver ---
  // Max outer diameter of largest ring is 2 * CORE_RADIUS * END_SCALE (~4.74 units)
    const MAX_RIPPLE_DIAMETER = CORE_RADIUS * END_SCALE * 2.15;

  const updateSize = () => {
    if (isDisposed) return;
    const width = Math.max(1, containerElement.clientWidth);
    const height = Math.max(1, containerElement.clientHeight);
    const aspect = width / height;

    camera.aspect = aspect;

    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    const tanHalfFov = Math.tan(vFovRad * 0.5);

    // Ensure the full ripple diameter always fits comfortably within container width & height
    const distForWidth = MAX_RIPPLE_DIAMETER / (2 * tanHalfFov * aspect);
    const distForHeight = MAX_RIPPLE_DIAMETER / (2 * tanHalfFov);
    camera.position.z = Math.max(7.2, distForWidth, distForHeight);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);

    if (prefersReducedMotion || !isVisible) {
      renderer.render(scene, camera);
    }
  };

  const resizeObserver = new ResizeObserver(() => {
    updateSize();
  });
  resizeObserver.observe(containerElement);

  // --- Animation Loop ---
  const animate = (timestamp) => {
    if (isDisposed || !isVisible) {
      rafId = null;
      return;
    }

    if (lastTimestamp === null) {
      lastTimestamp = timestamp;
    }
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
    lastTimestamp = timestamp;
    elapsed += dt;

    // 1. Core gentle breathing pulse (scale between 0.94 and 1.0 over 4 seconds)
    const breathWave = 0.5 + 0.5 * Math.cos(elapsed * BREATH_OMEGA); // 1 -> 0 -> 1 over 4s
    const coreScale = THREE.MathUtils.lerp(0.94, 1.0, breathWave);
    coreMesh.scale.setScalar(coreScale);

    // 2. Six staggered rings expanding & fading continuously over 6 seconds
    const baseCycleProgress = elapsed / RING_CYCLE_SECONDS;
    for (let i = 0; i < RING_COUNT; i++) {
      const ring = rings[i];
      updateRingVisuals(ring, baseCycleProgress + ring.phaseOffset);
    }

    // 3. Slow continuous rotation of the whole group around the vertical axis (~30s/turn)
    spinGroup.rotation.y = (elapsed * SPIN_OMEGA) % (Math.PI * 2);

    // 4. Smoothly damped pointer tilt (up to 6 degrees)
    currentTiltX += (targetTiltX - currentTiltX) * DAMPING;
    currentTiltY += (targetTiltY - currentTiltY) * DAMPING;
    pointerTiltGroup.rotation.x = BASE_PITCH_X + currentTiltX;
    pointerTiltGroup.rotation.y = currentTiltY;

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  };

  const startLoop = () => {
    if (prefersReducedMotion || isDisposed || rafId !== null) return;
    lastTimestamp = null;
    rafId = requestAnimationFrame(animate);
  };

  const stopLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  // --- IntersectionObserver (Pause Rendering When Off-Screen) ---
  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      isVisible = Boolean(entry && entry.isIntersecting);
      if (isVisible) {
        if (prefersReducedMotion) {
          renderer.render(scene, camera);
        } else {
          startLoop();
        }
      } else {
        stopLoop();
      }
    },
    { threshold: 0.01 }
  );
  intersectionObserver.observe(containerElement);

  // Initialize sizing and render first frame
  updateSize();

  if (prefersReducedMotion) {
    // Render a single static frame with rings evenly distributed at fixed positions
    coreMesh.scale.setScalar(0.98);
    for (let i = 0; i < RING_COUNT; i++) {
      updateRingVisuals(rings[i], rings[i].phaseOffset + 0.06);
    }
    renderer.render(scene, camera);
  } else {
    for (let i = 0; i < RING_COUNT; i++) {
      updateRingVisuals(rings[i], rings[i].phaseOffset);
    }
    startLoop();
  }

  // --- Clean Disposal ---
  function dispose() {
    if (isDisposed) return;
    isDisposed = true;

    stopLoop();
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
    containerElement.removeEventListener('pointerleave', onPointerLeave);

    geometries.forEach((geo) => geo.dispose());
    materials.forEach((mat) => mat.dispose());

    renderer.dispose();
    if (renderer.domElement && renderer.domElement.parentNode === containerElement) {
      containerElement.removeChild(renderer.domElement);
    }
  }

  return { dispose };
}