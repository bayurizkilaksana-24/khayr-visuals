import * as THREE from 'three';

/**
 * Mounts an interactive 3D portfolio canvas hero visual inside `containerElement`.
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
  const textures = [];

  const trackGeo = (g) => {
    geometries.push(g);
    return g;
  };
  const trackMat = (m) => {
    materials.push(m);
    return m;
  };
  const trackTex = (t) => {
    textures.push(t);
    return t;
  };

  // --- Portfolio Projects ---
  const PROJECTS = [
    { url: '/images/detail-rayendra.avif', title: 'Klinik Dermatologi' },
    { url: '/images/detail-garasi.avif', title: 'Rental Mobil' },
    { url: '/images/kita-aja.png', title: 'KitaAja' },
  ];

  // --- Scene & Camera ---
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.25, 7.6);
  camera.lookAt(0, -0.04, 0);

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
  renderer.toneMappingExposure = 1.02;

  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.pointerEvents = 'none';
  containerElement.appendChild(renderer.domElement);

  // --- Lighting ---
  const ambientLight = new THREE.AmbientLight(0xf6f8fc, 1.35);
  scene.add(ambientLight);

  // Soft top-left key light casting contact shadow
  const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.9);
  keyLight.position.set(-4.0, 5.8, 5.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(512, 512);
  keyLight.shadow.camera.near = 1.0;
  keyLight.shadow.camera.far = 18.0;
  keyLight.shadow.camera.left = -3.8;
  keyLight.shadow.camera.right = 3.8;
  keyLight.shadow.camera.top = 3.8;
  keyLight.shadow.camera.bottom = -3.8;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);

  // Cool fill light from bottom-right
  const fillLight = new THREE.DirectionalLight(0xcfe0ff, 0.9);
  fillLight.position.set(4.6, -3.2, 4.0);
  scene.add(fillLight);

  // Transparent shadow-catching ground plane
  const groundGeo = trackGeo(new THREE.PlaneGeometry(14, 14));
  const groundMat = trackMat(
    new THREE.ShadowMaterial({
      color: 0x0b1429,
      opacity: 0.15,
    })
  );
  const groundPlane = new THREE.Mesh(groundGeo, groundMat);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = -1.66;
  groundPlane.receiveShadow = true;
  scene.add(groundPlane);

  // --- Matte Materials (Roughness 0.75 - 0.8) ---
  const matCanvasBase = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf5f6fa,
      roughness: 0.78,
      metalness: 0.0,
    })
  );

  const matFrameCharcoal = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22262e,
      roughness: 0.78,
      metalness: 0.0,
    })
  );

    const matStrokeBlue = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b45be,
      roughness: 0.76,
      metalness: 0.0,
      transparent: true,
      opacity: 1.0,
    })
  );

  const matBrushHandle = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x050506,
      roughness: 0.8,
      metalness: 0.0,
    })
  );

  const matBrushFerrule = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a303c,
      roughness: 0.76,
      metalness: 0.0,
    })
  );

  const matBrushTipBlue = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b45be,
      roughness: 0.75,
      metalness: 0.0,
    })
  );

  // --- Upright Canvas (Easel Frame) Dimensions ---
  const CANVAS_W = 3.4;
  const CANVAS_H = 2.26;
  const CANVAS_D = 0.075;
  const FRAME_THICKNESS = 0.055;
  const FRAME_DEPTH = 0.105;

  const easelGroup = new THREE.Group();
  // Slight upright perspective tilt
  easelGroup.rotation.set(-0.075, -0.17, 0.015);
  easelGroup.position.set(0, -0.02, 0);
  scene.add(easelGroup);

  // Plain off-white (#F5F6FA) matte panel
  const basePanelMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(CANVAS_W, CANVAS_H, CANVAS_D)),
    matCanvasBase
  );
  basePanelMesh.castShadow = true;
  basePanelMesh.receiveShadow = true;
  easelGroup.add(basePanelMesh);

  // Thin charcoal outer frame (4 bars)
  const frameTopBottomGeo = trackGeo(
    new THREE.BoxGeometry(CANVAS_W + FRAME_THICKNESS * 2, FRAME_THICKNESS, FRAME_DEPTH)
  );
  const frameLeftRightGeo = trackGeo(
    new THREE.BoxGeometry(FRAME_THICKNESS, CANVAS_H, FRAME_DEPTH)
  );

  const frameTop = new THREE.Mesh(frameTopBottomGeo, matFrameCharcoal);
  frameTop.position.set(0, CANVAS_H / 2 + FRAME_THICKNESS / 2, 0.008);
  frameTop.castShadow = true;
  frameTop.receiveShadow = true;

  const frameBottom = new THREE.Mesh(frameTopBottomGeo, matFrameCharcoal);
  frameBottom.position.set(0, -CANVAS_H / 2 - FRAME_THICKNESS / 2, 0.008);
  frameBottom.castShadow = true;
  frameBottom.receiveShadow = true;

  const frameLeft = new THREE.Mesh(frameLeftRightGeo, matFrameCharcoal);
  frameLeft.position.set(-CANVAS_W / 2 - FRAME_THICKNESS / 2, 0, 0.008);
  frameLeft.castShadow = true;
  frameLeft.receiveShadow = true;

  const frameRight = new THREE.Mesh(frameLeftRightGeo, matFrameCharcoal);
  frameRight.position.set(CANVAS_W / 2 + FRAME_THICKNESS / 2, 0, 0.008);
  frameRight.castShadow = true;
  frameRight.receiveShadow = true;

  easelGroup.add(frameTop, frameBottom, frameLeft, frameRight);

  // --- Stroke Geometry & Procedural Alpha Mask (512x512) ---
  // Bold horizontal rounded-cap stroke band across the canvas
  const STROKE_SPAN = 2.76; // total tip-to-tip width of full stroke
  const STROKE_HEIGHT = 1.48; // bold vertical height of the stroke
  const STROKE_RADIUS = STROKE_HEIGHT * 0.5; // full semicircular rounded caps
  const STROKE_EXTRUDE = 0.01; // ~0.01 units subtle relief
  const STROKE_START_X = -STROKE_SPAN * 0.5;
  const STROKE_END_X = STROKE_SPAN * 0.5;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = 512;
  maskCanvas.height = 512;
  const maskCtx = maskCanvas.getContext('2d');

  const maskTexture = trackTex(new THREE.CanvasTexture(maskCanvas));
  maskTexture.minFilter = THREE.LinearFilter;
  maskTexture.magFilter = THREE.LinearFilter;
  maskTexture.generateMipmaps = false;

  /**
   * Draws a crisp rounded-cap capsule (stadium) shape onto the 512x512 alpha mask.
   * White = revealed screenshot, Black = transparent.
   */
  function updateMaskCanvas(progress) {
    const w = maskCanvas.width;
    const h = maskCanvas.height;

    maskCtx.fillStyle = '#000000';
    maskCtx.fillRect(0, 0, w, h);

    if (progress <= 0.0001) {
      maskTexture.needsUpdate = true;
      return;
    }

    // Map world stroke coordinates onto canvas UV coordinates
    const uLeft = (STROKE_START_X + CANVAS_W * 0.5) / CANVAS_W;
    const currentWidthWorld = STROKE_HEIGHT + (STROKE_SPAN - STROKE_HEIGHT) * progress;
    const uWidth = currentWidthWorld / CANVAS_W;
    const vHeight = STROKE_HEIGHT / CANVAS_H;

    const pxX = uLeft * w;
    const pxW = uWidth * w;
    const pxH = vHeight * h;
    const pxY = (h - pxH) * 0.5;
    const rx = pxW * 0.5;
    const ry = pxH * 0.5;

    // Draw stadium / capsule matching the extruded 3D stroke
    const straightPx = Math.max(0, pxW - pxH);
    const capRadiusX = straightPx > 0 ? ry : rx;
    const capRadiusY = ry;

    maskCtx.fillStyle = '#FFFFFF';
    maskCtx.beginPath();
    if (straightPx > 0) {
      const leftCenterX = pxX + capRadiusX;
      const rightCenterX = pxX + pxW - capRadiusX;
      const centerY = h * 0.5;
      maskCtx.arc(leftCenterX, centerY, capRadiusY, Math.PI * 0.5, Math.PI * 1.5, false);
      maskCtx.lineTo(rightCenterX, centerY - capRadiusY);
      maskCtx.arc(rightCenterX, centerY, capRadiusY, -Math.PI * 0.5, Math.PI * 0.5, false);
      maskCtx.closePath();
    } else {
      maskCtx.ellipse(pxX + rx, h * 0.5, rx, capRadiusY, 0, 0, Math.PI * 2);
    }
    maskCtx.fill();

    maskTexture.needsUpdate = true;
  }

  /**
   * Builds a crisp rounded-cap capsule Shape in world units from `STROKE_START_X`
   * up to the current brush sweep `progress` in [0, 1].
   */
  function createCapsuleShape(progress) {
    const totalLen = STROKE_HEIGHT + (STROKE_SPAN - STROKE_HEIGHT) * Math.max(0, Math.min(1, progress));
    const r = STROKE_RADIUS;
    const straight = Math.max(0, totalLen - STROKE_HEIGHT);
    const leftCenterX = STROKE_START_X + r;
    const rightCenterX = leftCenterX + straight;

    const shape = new THREE.Shape();
    if (straight <= 0.0005) {
      const rx = totalLen * 0.5;
      shape.absellipse(STROKE_START_X + rx, 0, rx, r, 0, Math.PI * 2, false, 0);
    } else {
      shape.absarc(leftCenterX, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
      shape.lineTo(rightCenterX, -r);
      shape.absarc(rightCenterX, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
      shape.lineTo(leftCenterX, r);
    }
    return shape;
  }

  // --- Extruded 3D Deep Blue Stroke Mesh (#1B45BE) ---
  const initialStrokeGeo = new THREE.ExtrudeGeometry(createCapsuleShape(0.01), {
    depth: STROKE_EXTRUDE,
    bevelEnabled: false,
    curveSegments: 24,
  });

  const strokeMesh = new THREE.Mesh(initialStrokeGeo, matStrokeBlue);
  strokeMesh.position.set(0, 0, CANVAS_D * 0.5 + STROKE_EXTRUDE + 0.006);
  strokeMesh.castShadow = true;
  strokeMesh.receiveShadow = true;
  strokeMesh.visible = false;
  easelGroup.add(strokeMesh);

  let lastStrokeProgress = -1;
  function updateStrokeGeometry(progress) {
    if (progress <= 0.001) {
      strokeMesh.visible = false;
      return;
    }
    strokeMesh.visible = true;
    if (Math.abs(progress - lastStrokeProgress) < 0.002) return;
    lastStrokeProgress = progress;

    const newGeo = new THREE.ExtrudeGeometry(createCapsuleShape(progress), {
      depth: STROKE_EXTRUDE,
      bevelEnabled: false,
      curveSegments: 24,
    });
    strokeMesh.geometry.dispose();
    strokeMesh.geometry = newGeo;
  }

  // --- Procedural Fallback Textures & TextureLoader (<= 1600px) ---
  function downscaleImageIfNeeded(image) {
    const maxDim = 1600;
    const w = image.naturalWidth || image.videoWidth || image.width;
    const h = image.naturalHeight || image.videoHeight || image.height;
    if (!w || !h || Math.max(w, h) <= maxDim) return image;

    const scale = maxDim / Math.max(w, h);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function createFallbackProjectTexture(project, index) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#F5F6FA';
    ctx.fillRect(0, 0, 1024, 680);

    // Clean editorial header bar
    ctx.fillStyle = '#1B45BE';
    ctx.fillRect(64, 64, 180, 14);

    // Project title
    ctx.fillStyle = '#050506';
    ctx.font = '700 44px system-ui, -apple-system, sans-serif';
    ctx.fillText(project.title, 64, 142);

    // Minimalist wireframe cards
    const cardColors = index === 0 ? ['#1B45BE', '#E4E8F2', '#E4E8F2'] : ['#E4E8F2', '#1B45BE', '#E4E8F2'];
    for (let i = 0; i < 3; i++) {
      const x = 64 + i * 308;
      ctx.fillStyle = cardColors[i];
      ctx.fillRect(x, 210, 280, 360);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  const loader = new THREE.TextureLoader();
  const projectTextures = PROJECTS.map((proj, idx) => {
    const fallbackTex = trackTex(createFallbackProjectTexture(proj, idx));
    let activeTex = fallbackTex;

    loader.load(
      proj.url,
      (loadedTex) => {
        if (isDisposed) {
          loadedTex.dispose();
          return;
        }
        if (loadedTex.image) {
          const bounded = downscaleImageIfNeeded(loadedTex.image);
          if (bounded !== loadedTex.image) {
            loadedTex.image = bounded;
          }
        }
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 4;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);
        projectTextures[idx] = loadedTex;

        if (currentProjectIndex === idx) {
          screenshotMat.map = loadedTex;
          screenshotMat.needsUpdate = true;
          if (prefersReducedMotion || !isVisible) {
            renderer.render(scene, camera);
          }
        }
      },
      undefined,
      () => {
        // Keep clean fallback texture if local asset path is unavailable
      }
    );

    return activeTex;
  });

  // --- Screenshot Reveal Plane (Masked by alphaMap) ---
  const screenshotMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: projectTextures[0],
      alphaMap: maskTexture,
      transparent: true,
      opacity: 1.0,
      roughness: 0.76,
      metalness: 0.0,
      depthWrite: false,
    })
  );

  const screenshotPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(CANVAS_W, CANVAS_H)),
    screenshotMat
  );
  // Placed cleanly in front of the extruded blue stroke so the stroke acts as a window
  screenshotPlane.position.set(0, 0, CANVAS_D * 0.5 + STROKE_EXTRUDE + 0.002);
  screenshotPlane.receiveShadow = true;
  easelGroup.add(screenshotPlane);

  // --- Simple Flat 3D Brush ---
  // Short cylinder handle (#050506) + rounded flat tip (#1B45BE)
  const brushGroup = new THREE.Group();
  easelGroup.add(brushGroup);

  const brushInner = new THREE.Group();
  // Angle brush naturally toward the canvas surface
  brushInner.rotation.set(0.38, 0.16, -0.32);
  brushGroup.add(brushInner);

  // Short matte black cylinder handle
  const handleGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.064, 0.62, 24));
  const handleMesh = new THREE.Mesh(handleGeo, matBrushHandle);
  handleMesh.position.set(0, 0.44, 0);
  handleMesh.castShadow = true;
  brushInner.add(handleMesh);

  // Dark collar connecting handle and tip
  const ferruleGeo = trackGeo(new THREE.CylinderGeometry(0.066, 0.072, 0.08, 24));
  const ferruleMesh = new THREE.Mesh(ferruleGeo, matBrushFerrule);
  ferruleMesh.position.set(0, 0.11, 0);
  ferruleMesh.castShadow = true;
  brushInner.add(ferruleMesh);

  // Flat rounded tip in deep blue (#1B45BE)
  const tipShape = new THREE.Shape();
  const tipW = 0.19;
  const tipH = 0.22;
  const tipR = 0.075;
  tipShape.moveTo(-tipW * 0.5, tipH * 0.5);
  tipShape.lineTo(tipW * 0.5, tipH * 0.5);
  tipShape.lineTo(tipW * 0.5, -tipH * 0.5 + tipR);
  tipShape.quadraticCurveTo(tipW * 0.5, -tipH * 0.5, tipW * 0.5 - tipR, -tipH * 0.5);
  tipShape.lineTo(-tipW * 0.5 + tipR, -tipH * 0.5);
  tipShape.quadraticCurveTo(-tipW * 0.5, -tipH * 0.5, -tipW * 0.5, -tipH * 0.5 + tipR);
  tipShape.closePath();

  const tipGeo = trackGeo(
    new THREE.ExtrudeGeometry(tipShape, {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 16,
    })
  );
  tipGeo.center();

  const tipMesh = new THREE.Mesh(tipGeo, matBrushTipBlue);
  tipMesh.position.set(0, -0.02, 0);
  tipMesh.castShadow = true;
  brushInner.add(tipMesh);

  // Rest position for the brush when lifted & parked at the left edge
  const BRUSH_PARK_X = STROKE_START_X + STROKE_RADIUS;
  const BRUSH_END_X = STROKE_END_X - STROKE_RADIUS;
  const BRUSH_CONTACT_Z = CANVAS_D * 0.5 + 0.13;
  const BRUSH_LIFT_Z = CANVAS_D * 0.5 + 0.52;

  brushGroup.position.set(BRUSH_PARK_X, 0.14, BRUSH_LIFT_Z);

  // --- Animation Sequence Timing (~18.3 seconds for all 3 projects, ~6.1s per project) ---
  // Per project phases:
  // 0: APPROACH (0.45s) — brush lowers from parked position to left stroke start
  // 1: SWEEP    (2.20s) — ease-in-out left-to-right stroke painting & revealing screenshot
  // 2: HOLD     (2.50s) — hold revealed screenshot; brush lifts and glides back to start
  // 3: FADE     (1.20s) — screenshot & stroke fade out cleanly to blank canvas
  const T_APPROACH = 0.45;
  const T_SWEEP = 2.2;
  const T_HOLD = 2.5;
  const T_FADE = 1.2;
  const PROJECT_CYCLE = T_APPROACH + T_SWEEP + T_HOLD + T_FADE; // 6.35s per project (~19.05s total loop)

  let currentProjectIndex = 0;
  let elapsed = 0;
  let lastTimestamp = null;
  let isVisible = true;
  let isDisposed = false;
  let rafId = null;

  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  function applySequenceState(totalTime) {
    const projectIndex = Math.floor(totalTime / PROJECT_CYCLE) % PROJECTS.length;
    const localTime = totalTime % PROJECT_CYCLE;

    if (projectIndex !== currentProjectIndex) {
      currentProjectIndex = projectIndex;
      screenshotMat.map = projectTextures[currentProjectIndex];
      screenshotMat.needsUpdate = true;
    }

    if (localTime < T_APPROACH) {
      // Phase 0: Brush lowers smoothly onto left stroke start
      const u = easeOutCubic(localTime / T_APPROACH);
      updateStrokeGeometry(0);
      updateMaskCanvas(0);
      screenshotMat.opacity = 1.0;
      const fadeHoldU = easeOutCubic(Math.min(1, (localTime - (T_APPROACH + T_SWEEP)) / 0.6));
      matStrokeBlue.opacity = 1 - fadeHoldU;

      brushGroup.position.set(
        BRUSH_PARK_X,
        THREE.MathUtils.lerp(0.14, 0.08, u),
        THREE.MathUtils.lerp(BRUSH_LIFT_Z, BRUSH_CONTACT_Z, u)
      );
      brushInner.rotation.x = THREE.MathUtils.lerp(0.28, 0.42, u);
    } else if (localTime < T_APPROACH + T_SWEEP) {
      // Phase 1: 2.2s ease-in-out brush sweep from left to right
      const u = easeInOutCubic((localTime - T_APPROACH) / T_SWEEP);
      updateStrokeGeometry(u);
      updateMaskCanvas(u);
      screenshotMat.opacity = 1.0;
      strokeMesh.visible = false;

      const brushX = THREE.MathUtils.lerp(BRUSH_PARK_X, BRUSH_END_X, u);
      const subtleVerticalWave = Math.sin(u * Math.PI) * 0.025;
      brushGroup.position.set(brushX, 0.08 + subtleVerticalWave, BRUSH_CONTACT_Z);
      brushInner.rotation.x = 0.42;
      brushInner.rotation.z = -0.32 - Math.sin(u * Math.PI) * 0.06;
    } else if (localTime < T_APPROACH + T_SWEEP + T_HOLD) {
      // Phase 2: Hold revealed project (~2.5s); brush lifts off and returns to left start
      const holdT = localTime - (T_APPROACH + T_SWEEP);
      updateStrokeGeometry(1.0);
      updateMaskCanvas(1.0);
      screenshotMat.opacity = 1.0;
      matStrokeBlue.opacity = 1.0;
      matStrokeBlue.transparent = false;

      if (holdT < 0.45) {
        // Lift off canvas
        const uLift = easeOutCubic(holdT / 0.45);
        brushGroup.position.set(
          BRUSH_END_X,
          THREE.MathUtils.lerp(0.08, 0.22, uLift),
          THREE.MathUtils.lerp(BRUSH_CONTACT_Z, BRUSH_LIFT_Z + 0.14, uLift)
        );
        brushInner.rotation.x = THREE.MathUtils.lerp(0.42, 0.24, uLift);
      } else if (holdT < 1.55) {
        // Glide back to start while lifted
        const uReturn = easeInOutCubic((holdT - 0.45) / 1.1);
        brushGroup.position.set(
          THREE.MathUtils.lerp(BRUSH_END_X, BRUSH_PARK_X, uReturn),
          0.22 + Math.sin(uReturn * Math.PI) * 0.06,
          BRUSH_LIFT_Z + 0.14
        );
        brushInner.rotation.x = 0.24;
      } else {
        // Park gently at start
        const uSettle = easeOutCubic((holdT - 1.55) / (T_HOLD - 1.55));
        brushGroup.position.set(
          BRUSH_PARK_X,
          THREE.MathUtils.lerp(0.22, 0.14, uSettle),
          THREE.MathUtils.lerp(BRUSH_LIFT_Z + 0.14, BRUSH_LIFT_Z, uSettle)
        );
        brushInner.rotation.x = THREE.MathUtils.lerp(0.24, 0.28, uSettle);
      }
    } else {
      // Phase 3: Fade out screenshot & stroke to blank canvas over ~1.2s
      const fadeU = easeInOutCubic((localTime - (T_APPROACH + T_SWEEP + T_HOLD)) / T_FADE);
      const alpha = 1.0 - fadeU;

      updateStrokeGeometry(1.0);
      updateMaskCanvas(1.0);

      screenshotMat.opacity = alpha;
      matStrokeBlue.transparent = true;
      matStrokeBlue.opacity = alpha;

      brushGroup.position.set(BRUSH_PARK_X, 0.14, BRUSH_LIFT_Z);
      brushInner.rotation.x = 0.28;
    }
  }

  // --- Responsive Sizing (ResizeObserver on Container) ---
  // Ensures the upright canvas always fits comfortably within container width & height
  const FIT_WORLD_WIDTH = 4.35;
  const FIT_WORLD_HEIGHT = 3.15;

  const updateSize = () => {
    if (isDisposed) return;
    const width = Math.max(1, containerElement.clientWidth);
    const height = Math.max(1, containerElement.clientHeight);
    const aspect = width / height;

    camera.aspect = aspect;

    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    const tanHalfFov = Math.tan(vFovRad * 0.5);

    const distForHeight = FIT_WORLD_HEIGHT / (2 * tanHalfFov);
    const distForWidth = FIT_WORLD_WIDTH / (2 * tanHalfFov * aspect);
    camera.position.z = Math.max(6.4, distForHeight, distForWidth);
    camera.lookAt(0, -0.04, 0);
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

  // --- Reduced Motion Check ---
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

    applySequenceState(elapsed);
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

  // --- IntersectionObserver (Pause When Off-Screen) ---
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

  // Initialize first frame
  updateSize();

  if (prefersReducedMotion) {
    // Render a single static frame showing the first screenshot fully revealed
    currentProjectIndex = 0;
    screenshotMat.map = projectTextures[0];
    screenshotMat.opacity = 1.0;
    matStrokeBlue.opacity = 1.0;
    matStrokeBlue.transparent = false;
    updateStrokeGeometry(1.0);
    updateMaskCanvas(1.0);
    brushGroup.position.set(BRUSH_PARK_X, 0.14, BRUSH_LIFT_Z);
    renderer.render(scene, camera);
  } else {
    applySequenceState(0);
    startLoop();
  }

  // --- Clean Disposal ---
  function dispose() {
    if (isDisposed) return;
    isDisposed = true;

    stopLoop();
    resizeObserver.disconnect();
    intersectionObserver.disconnect();

    if (strokeMesh.geometry) {
      strokeMesh.geometry.dispose();
    }
    geometries.forEach((g) => g.dispose());
    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());

    renderer.dispose();
    if (renderer.domElement && renderer.domElement.parentNode === containerElement) {
      containerElement.removeChild(renderer.domElement);
    }
  }

  return { dispose };
}