import * as THREE from 'three';

/**
 * Mounts the interactive 3D hero UI card cluster into a container element.
 * @param {HTMLElement} containerElement
 * @returns {{ dispose: () => void }}
 */
export function mount(containerElement) {
  if (!containerElement) {
    throw new Error('mount(containerElement) requires a valid DOM element.');
  }

  // Track resources for clean teardown
  const geometries = [];
  const materials = [];
  const textures = [];

  const trackGeo = (geo) => {
    geometries.push(geo);
    return geo;
  };

  const trackMat = (mat) => {
    materials.push(mat);
    return mat;
  };

  const trackTex = (tex) => {
    textures.push(tex);
    return tex;
  };

  // --- Scene & Camera ---
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.35, 9.2);
  camera.lookAt(0, -0.05, 0);

  // --- Renderer ---
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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

  // Soft top-left key light casting contact shadow
  const keyLight = new THREE.DirectionalLight(0xfffcf7, 1.85);
  keyLight.position.set(-4.2, 6.4, 5.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(512, 512);
  keyLight.shadow.camera.near = 1.0;
  keyLight.shadow.camera.far = 18.0;
  keyLight.shadow.camera.left = -4.2;
  keyLight.shadow.camera.right = 4.2;
  keyLight.shadow.camera.top = 4.2;
  keyLight.shadow.camera.bottom = -4.2;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);

  // Cool fill light from bottom-right
  const fillLight = new THREE.DirectionalLight(0xcfe0ff, 0.85);
  fillLight.position.set(4.8, -3.5, 4.2);
  scene.add(fillLight);

  // Transparent shadow catcher ground plane
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(14, 14));
  const shadowMat = trackMat(
    new THREE.ShadowMaterial({
      color: 0x0b1736,
      opacity: 0.14,
    })
  );
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.78;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  // --- Shared Soft-Touch Materials ---
  const createMatteMaterial = (hexColor, roughness = 0.76, extra = {}) =>
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: hexColor,
        roughness,
        metalness: 0.0,
        clearcoat: 0.06,
        clearcoatRoughness: 0.75,
        reflectivity: 0.25,
        ...extra,
      })
    );

  const matCardWhite = createMatteMaterial(0xffffff, 0.76);
  const matOutlineGray = createMatteMaterial(0xdde2ec, 0.78);
  const matDeepBlue = createMatteMaterial(0x1b45be, 0.74);
  const matMatteBlack = createMatteMaterial(0x050506, 0.8);
  const matLightGray = createMatteMaterial(0xf5f6fa, 0.78);
  const matMidGray = createMatteMaterial(0x777777, 0.78);
  const matSoftSurface = createMatteMaterial(0xeef1f7, 0.78);
  const matMutedPill = createMatteMaterial(0xcfd6e4, 0.78);

  // --- Geometry Helpers ---
  function createRoundedRectShape(width, height, radius) {
    const shape = new THREE.Shape();
    const x = -width / 2;
    const y = -height / 2;
    const r = Math.min(radius, width / 2, height / 2);

    shape.moveTo(x + r, y);
    shape.lineTo(x + width - r, y);
    shape.quadraticCurveTo(x + width, y, x + width, y + r);
    shape.lineTo(x + width, y + height - r);
    shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    shape.lineTo(x + r, y + height);
    shape.quadraticCurveTo(x, y + height, x, y + height - r);
    shape.lineTo(x, y + r);
    shape.quadraticCurveTo(x, y, x + r, y);

    return shape;
  }

  function createBeveledCardGeo(width, height, radius, depth = 0.065, bevel = 0.016) {
    const shape = createRoundedRectShape(width, height, radius);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: 0,
      bevelSegments: 3,
      curveSegments: 16,
    });
    geo.center();
    return trackGeo(geo);
  }

  function createPillGeo(width, height, radius, depth = 0.014) {
    const shape = createRoundedRectShape(width, height, radius);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 10,
    });
    geo.center();
    return trackGeo(geo);
  }

  // --- Procedural Canvas Textures (<= 512px) ---
  function createPaletteLabelsTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, 512, 128);

    const labels = [
      { title: 'PRIMARY', hex: '#1B45BE', accent: '#1B45BE' },
      { title: 'INK', hex: '#050506', accent: '#050506' },
      { title: 'SURFACE', hex: '#F5F6FA', accent: '#C8D0DF' },
      { title: 'MUTED', hex: '#777777', accent: '#777777' },
    ];

    const colW = 112;
    const gap = 14;
    const startX = (512 - (colW * 4 + gap * 3)) / 2;

    labels.forEach((item, i) => {
      const x = startX + i * (colW + gap);

      // Soft label bar background
      ctx.fillStyle = '#F2F4F9';
      roundRectCanvas(ctx, x, 14, colW, 96, 14);
      ctx.fill();

      // Tiny color indicator dot
      ctx.fillStyle = item.accent;
      ctx.beginPath();
      ctx.arc(x + 18, 44, 6, 0, Math.PI * 2);
      ctx.fill();

      // Title bar text
      ctx.fillStyle = '#222834';
      ctx.font = '700 14px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.title, x + 30, 45);

      // Hex code text
      ctx.fillStyle = '#6E7787';
      ctx.font = '600 13px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(item.hex, x + 14, 78);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return trackTex(tex);
  }

  function createChecklistContentTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, 512, 512);

    // Header bar
    ctx.fillStyle = '#1B45BE';
    roundRectCanvas(ctx, 44, 42, 92, 16, 8);
    ctx.fill();

    ctx.fillStyle = '#DCE2EE';
    roundRectCanvas(ctx, 44, 70, 180, 12, 6);
    ctx.fill();

    const rows = [
      { checked: true, w1: 195, w2: 120 },
      { checked: true, w1: 220, w2: 145 },
      { checked: true, w1: 175, w2: 110 },
      { checked: false, w1: 210, w2: 135 },
      { checked: false, w1: 165, w2: 95 },
    ];

    rows.forEach((row, idx) => {
      const y = 114 + idx * 54;

      // Subtle row pill
      ctx.fillStyle = row.checked ? '#F4F7FE' : '#F7F8FB';
      roundRectCanvas(ctx, 40, y, 432, 42, 12);
      ctx.fill();

      // Checkbox
      const bx = 56;
      const by = y + 9;
      const bSize = 24;

      if (row.checked) {
        ctx.fillStyle = '#1B45BE';
        roundRectCanvas(ctx, bx, by, bSize, bSize, 7);
        ctx.fill();

        // Crisp white checkmark
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(bx + 6.5, by + 12.5);
        ctx.lineTo(bx + 10.5, by + 16.5);
        ctx.lineTo(bx + 18, by + 8);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF';
        roundRectCanvas(ctx, bx, by, bSize, bSize, 7);
        ctx.fill();
        ctx.strokeStyle = '#CBD3E1';
        ctx.lineWidth = 2.5;
        roundRectCanvas(ctx, bx, by, bSize, bSize, 7);
        ctx.stroke();
      }

      // Wireframe label lines
      ctx.fillStyle = row.checked ? '#243047' : '#8A94A6';
      roundRectCanvas(ctx, 96, y + 12, row.w1, 9, 4.5);
      ctx.fill();

      ctx.fillStyle = '#CBD3E1';
      roundRectCanvas(ctx, 96, y + 26, row.w2, 6, 3);
      ctx.fill();
    });

    // Bottom progress section
    const progY = 408;
    ctx.fillStyle = '#5F6B7E';
    roundRectCanvas(ctx, 44, progY, 88, 10, 5);
    ctx.fill();

    ctx.fillStyle = '#1B45BE';
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('70%', 468, progY + 5);
    ctx.textAlign = 'left';

    // Progress bar track
    const trackX = 44;
    const trackY = 430;
    const trackW = 424;
    const trackH = 22;
    ctx.fillStyle = '#E6EBF4';
    roundRectCanvas(ctx, trackX, trackY, trackW, trackH, 11);
    ctx.fill();

    // Progress bar fill (~70%)
    ctx.fillStyle = '#1B45BE';
    roundRectCanvas(ctx, trackX, trackY, Math.round(trackW * 0.7), trackH, 11);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return trackTex(tex);
  }

  function roundRectCanvas(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  // --- Root Interactive Group ---
  const heroGroup = new THREE.Group();
  scene.add(heroGroup);

  // =========================================================================
  // 1. FRONT CARD (Largest, Centered): Browser Window Mockup
  // =========================================================================
  const frontCardGroup = new THREE.Group();
  frontCardGroup.position.set(0, -0.04, 0.42);
  heroGroup.add(frontCardGroup);

  const frontW = 2.75;
  const frontH = 1.92;
  const frontRadius = frontW * 0.12; // ~12% of card width

  // Light gray outer rim / outline backing
  const frontOutlineMesh = new THREE.Mesh(
    createBeveledCardGeo(frontW + 0.045, frontH + 0.045, frontRadius + 0.02, 0.056, 0.016),
    matOutlineGray
  );
  frontOutlineMesh.position.z = -0.008;
  frontOutlineMesh.castShadow = true;
  frontOutlineMesh.receiveShadow = true;
  frontCardGroup.add(frontOutlineMesh);

  // Main white browser body
  const frontBodyMesh = new THREE.Mesh(
    createBeveledCardGeo(frontW, frontH, frontRadius, 0.064, 0.016),
    matCardWhite
  );
  frontBodyMesh.castShadow = true;
  frontBodyMesh.receiveShadow = true;
  frontCardGroup.add(frontBodyMesh);

  const fZ = 0.048; // Front face Z offset

  // Top browser bar: three dots
  const dotGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 16));
  dotGeo.rotateX(Math.PI / 2);

  const dotConfigs = [
    { x: -1.04, mat: matDeepBlue },
    { x: -0.94, mat: matMutedPill },
    { x: -0.84, mat: matMutedPill },
  ];
  dotConfigs.forEach((d) => {
    const dot = new THREE.Mesh(dotGeo, d.mat);
    dot.position.set(d.x, 0.72, fZ);
    frontCardGroup.add(dot);
  });

  // Top browser bar: rounded address pill
  const addressPill = new THREE.Mesh(
    createPillGeo(1.58, 0.125, 0.062, 0.012),
    matSoftSurface
  );
  addressPill.position.set(0.14, 0.72, fZ);
  frontCardGroup.add(addressPill);

  // Address bar inner accent indicator
  const addressAccent = new THREE.Mesh(
    createPillGeo(0.38, 0.046, 0.023, 0.014),
    matMutedPill
  );
  addressAccent.position.set(-0.34, 0.72, fZ + 0.005);
  frontCardGroup.add(addressAccent);

  // Wireframe header bar inside page
  const headerBar = new THREE.Mesh(
    createPillGeo(2.26, 0.14, 0.045, 0.012),
    matSoftSurface
  );
  headerBar.position.set(0, 0.48, fZ);
  frontCardGroup.add(headerBar);

  // Deep blue logo pill on header bar
  const headerLogoBlock = new THREE.Mesh(
    createPillGeo(0.36, 0.072, 0.036, 0.015),
    matDeepBlue
  );
  headerLogoBlock.position.set(-0.84, 0.48, fZ + 0.006);
  frontCardGroup.add(headerLogoBlock);

  // Large hero wireframe rectangle
  const heroRect = new THREE.Mesh(
    createPillGeo(2.26, 0.62, 0.08, 0.014),
    matSoftSurface
  );
  heroRect.position.set(0, 0.02, fZ);
  frontCardGroup.add(heroRect);

  // Deep blue hero accent headline & CTA pill inside hero rectangle
  const heroBlueBlock = new THREE.Mesh(
    createPillGeo(0.86, 0.24, 0.055, 0.016),
    matDeepBlue
  );
  heroBlueBlock.position.set(-0.56, 0.06, fZ + 0.007);
  frontCardGroup.add(heroBlueBlock);

  const heroSubLine1 = new THREE.Mesh(
    createPillGeo(0.92, 0.055, 0.027, 0.015),
    matMutedPill
  );
  heroSubLine1.position.set(0.48, 0.12, fZ + 0.006);
  frontCardGroup.add(heroSubLine1);

  const heroSubLine2 = new THREE.Mesh(
    createPillGeo(0.68, 0.055, 0.027, 0.015),
    matMutedPill
  );
  heroSubLine2.position.set(0.36, 0.01, fZ + 0.006);
  frontCardGroup.add(heroSubLine2);

  const heroCtaPill = new THREE.Mesh(
    createPillGeo(0.46, 0.075, 0.037, 0.016),
    matDeepBlue
  );
  heroCtaPill.position.set(-0.76, -0.15, fZ + 0.007);
  frontCardGroup.add(heroCtaPill);

  // Three small wireframe cards in a row at bottom
  const smallCardGeo = createPillGeo(0.69, 0.36, 0.065, 0.013);
  const smallAccentGeo = createPillGeo(0.44, 0.055, 0.027, 0.015);
  const smallSubGeo = createPillGeo(0.32, 0.04, 0.02, 0.015);

  [-0.785, 0, 0.785].forEach((xPos, idx) => {
    const miniCard = new THREE.Mesh(smallCardGeo, matSoftSurface);
    miniCard.position.set(xPos, -0.56, fZ);
    frontCardGroup.add(miniCard);

    const miniTop = new THREE.Mesh(
      smallAccentGeo,
      idx === 0 ? matDeepBlue : matMutedPill
    );
    miniTop.position.set(xPos - 0.06, -0.49, fZ + 0.006);
    frontCardGroup.add(miniTop);

    const miniBottom = new THREE.Mesh(smallSubGeo, matOutlineGray);
    miniBottom.position.set(xPos - 0.12, -0.60, fZ + 0.006);
    frontCardGroup.add(miniBottom);
  });

  // =========================================================================
  // 2. BACK-LEFT CARD: Color Palette Card
  // =========================================================================
  const leftCardGroup = new THREE.Group();
  leftCardGroup.position.set(-1.55, 0.24, -0.28);
  leftCardGroup.rotation.set(0.03, 0.22, 0.065);
  heroGroup.add(leftCardGroup);

  const leftW = 1.98;
  const leftH = 1.48;
  const leftRadius = leftW * 0.12;

  const leftOutlineMesh = new THREE.Mesh(
    createBeveledCardGeo(leftW + 0.04, leftH + 0.04, leftRadius + 0.018, 0.05, 0.014),
    matOutlineGray
  );
  leftOutlineMesh.position.z = -0.007;
  leftOutlineMesh.castShadow = true;
  leftOutlineMesh.receiveShadow = true;
  leftCardGroup.add(leftOutlineMesh);

  const leftBodyMesh = new THREE.Mesh(
    createBeveledCardGeo(leftW, leftH, leftRadius, 0.058, 0.014),
    matCardWhite
  );
  leftBodyMesh.castShadow = true;
  leftBodyMesh.receiveShadow = true;
  leftCardGroup.add(leftBodyMesh);

  // Four square swatches (#1B45BE, #050506, #F5F6FA, #777777)
  const swatchGeo = createPillGeo(0.36, 0.56, 0.065, 0.018);
  const swatchMats = [matDeepBlue, matMatteBlack, matLightGray, matMidGray];
  const swatchStartX = -0.645;
  const swatchStepX = 0.43;

  swatchMats.forEach((sMat, i) => {
    const swatch = new THREE.Mesh(swatchGeo, sMat);
    swatch.position.set(swatchStartX + i * swatchStepX, 0.16, 0.044);
    swatch.castShadow = true;
    swatch.receiveShadow = true;
    leftCardGroup.add(swatch);
  });

  // Row of label bars below via crisp procedural canvas texture
  const paletteLabelTex = createPaletteLabelsTexture();
  const paletteLabelMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: paletteLabelTex,
      transparent: true,
      depthWrite: false,
    })
  );
  const paletteLabelPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.74, 0.435)),
    paletteLabelMat
  );
  paletteLabelPlane.position.set(0, -0.37, 0.044);
  leftCardGroup.add(paletteLabelPlane);

  // =========================================================================
  // 3. BACK-RIGHT CARD: Checklist & 70% Progress Card
  // =========================================================================
  const rightCardGroup = new THREE.Group();
  rightCardGroup.position.set(1.52, 0.14, -0.32);
  rightCardGroup.rotation.set(0.02, -0.24, -0.06);
  heroGroup.add(rightCardGroup);

  const rightW = 1.82;
  const rightH = 1.82;
  const rightRadius = rightW * 0.12;

  const rightOutlineMesh = new THREE.Mesh(
    createBeveledCardGeo(rightW + 0.04, rightH + 0.04, rightRadius + 0.018, 0.05, 0.014),
    matOutlineGray
  );
  rightOutlineMesh.position.z = -0.007;
  rightOutlineMesh.castShadow = true;
  rightOutlineMesh.receiveShadow = true;
  rightCardGroup.add(rightOutlineMesh);

  const rightBodyMesh = new THREE.Mesh(
    createBeveledCardGeo(rightW, rightH, rightRadius, 0.058, 0.014),
    matCardWhite
  );
  rightBodyMesh.castShadow = true;
  rightBodyMesh.receiveShadow = true;
  rightCardGroup.add(rightBodyMesh);

  // Checklist rows (3 checked in blue, 2 unchecked) + 70% progress bar via procedural texture
  const checklistTex = createChecklistContentTexture();
  const checklistMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: checklistTex,
      transparent: true,
      depthWrite: false,
    })
  );
  const checklistPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.66, 1.66)),
    checklistMat
  );
  checklistPlane.position.set(0, 0, 0.044);
  rightCardGroup.add(checklistPlane);

  // --- Interaction, Motion & Observers ---
  const MAX_TILT_RAD = THREE.MathUtils.degToRad(8);
  const DAMPING = 0.065;
  const CYCLE_SECONDS = 6.0;
  const FLOAT_AMPLITUDE = 0.08;
  const OMEGA = (Math.PI * 2) / CYCLE_SECONDS;

  const basePositions = {
    groupY: 0,
    frontY: frontCardGroup.position.y,
    leftY: leftCardGroup.position.y,
    rightY: rightCardGroup.position.y,
  };

  let targetRotX = 0;
  let targetRotY = 0;
  let currentRotX = 0;
  let currentRotY = 0;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let isVisible = true;
  let isDisposed = false;
  let rafId = null;
  let elapsed = 0;
  let lastTimestamp = null;

  // Pointer tracking
  const onPointerMove = (event) => {
    if (prefersReducedMotion || isDisposed) return;
    const rect = containerElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;

    const clampedX = Math.max(-1, Math.min(1, nx));
    const clampedY = Math.max(-1, Math.min(1, ny));

    targetRotY = clampedX * MAX_TILT_RAD;
    targetRotX = clampedY * MAX_TILT_RAD;
  };

  const onPointerLeave = () => {
    targetRotX = 0;
    targetRotY = 0;
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  containerElement.addEventListener('pointerleave', onPointerLeave, { passive: true });

  // ResizeObserver sizing to container
  const updateSize = () => {
    if (isDisposed) return;
    const width = Math.max(1, containerElement.clientWidth);
    const height = Math.max(1, containerElement.clientHeight);

    camera.aspect = width / height;
    // Pull the camera back so the widest cards always fit the container width
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
    const requiredHalfWidth = 2.9;
    const zForWidth = requiredHalfWidth / (Math.tan(halfFov) * camera.aspect);
    const zForHeight = 9.2;
    camera.position.z = Math.max(zForWidth, zForHeight);
    camera.lookAt(0, -0.05, 0);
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
  updateSize();

  // Render Loop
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

    // Group float (6s cycle, 0.08 amplitude) + phase-shifted individual card float
    heroGroup.position.y = basePositions.groupY + Math.sin(elapsed * OMEGA) * FLOAT_AMPLITUDE;
    frontCardGroup.position.y =
      basePositions.frontY + Math.sin(elapsed * OMEGA + 0.0) * (FLOAT_AMPLITUDE * 0.45);
    leftCardGroup.position.y =
      basePositions.leftY + Math.sin(elapsed * OMEGA + 2.1) * (FLOAT_AMPLITUDE * 0.55);
    rightCardGroup.position.y =
      basePositions.rightY + Math.sin(elapsed * OMEGA + 4.2) * (FLOAT_AMPLITUDE * 0.55);

    // Smooth pointer tilt damping (factor 0.065)
    currentRotX += (targetRotX - currentRotX) * DAMPING;
    currentRotY += (targetRotY - currentRotY) * DAMPING;
    heroGroup.rotation.x = currentRotX;
    heroGroup.rotation.y = currentRotY;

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

  // IntersectionObserver to pause off-screen rendering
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

  if (prefersReducedMotion) {
    renderer.render(scene, camera);
  } else {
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
    textures.forEach((tex) => tex.dispose());
    materials.forEach((mat) => mat.dispose());

    renderer.dispose();
    if (renderer.domElement && renderer.domElement.parentNode === containerElement) {
      containerElement.removeChild(renderer.domElement);
    }
  }

  return { dispose };
}