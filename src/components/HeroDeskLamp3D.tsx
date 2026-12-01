import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  FileText,
  MapPin,
  RotateCcw,
  User,
  Volume2,
} from 'lucide-react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  PortfolioSectionId,
  PROOF_METRICS,
  SECTION_THEMES,
  STUDENT_PROFILE,
} from '../data/portfolioData';
import { PixelPortrait } from './PixelPortrait';
import {
  playRobotFootstep,
  playRobotVoice,
  prefetchRobotVoice,
  stopRobotVoice,
  unlockRobotAudio,
} from '../utils/robotVoice';

export type HeroStage = 'idle' | 'laptop-open' | 'full-about';

interface HeroDeskLamp3DProps {
  stage?: HeroStage;
  onStageChange?: (stage: HeroStage) => void;
  onEnterPortfolio: () => void;
  onQuickJump: () => void;
  onNavigateSection?: (section: PortfolioSectionId) => void;
  onOpenResume?: () => void;
}

const _pointer = new THREE.Vector2();
const _mouseTargetNDC = new THREE.Vector2(0, 0);
const _mouseSmoothNDC = new THREE.Vector2(0, 0);
const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 0.85, 0);

function createNormalAndRoughnessFromHeight(
  heightCanvas: HTMLCanvasElement,
  maxAniso: number,
  normalStrength = 1.4,
  roughMin = 0.45,
  roughMax = 0.88,
  repeatX = 1,
  repeatY = 1,
): { normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d');

  const normCanvas = document.createElement('canvas');
  normCanvas.width = w;
  normCanvas.height = h;
  const normCtx = normCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const roughCtx = roughCanvas.getContext('2d');

  if (srcCtx && normCtx && roughCtx) {
    const src = srcCtx.getImageData(0, 0, w, h).data;
    const normImg = normCtx.createImageData(w, h);
    const roughImg = roughCtx.createImageData(w, h);
    const nd = normImg.data;
    const rd = roughImg.data;

    const sample = (x: number, y: number) => {
      const wx = ((x % w) + w) % w;
      const wy = ((y % h) + h) % h;
      return src[(wy * w + wx) * 4] / 255;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const hVal = src[idx] / 255;
        const hL = sample(x - 1, y);
        const hR = sample(x + 1, y);
        const hU = sample(x, y - 1);
        const hD = sample(x, y + 1);

        const dx = (hL - hR) * normalStrength;
        const dy = (hU - hD) * normalStrength;
        const dz = 1.0;
        const invLen = 1 / Math.hypot(dx, dy, dz);

        nd[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
        nd[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
        nd[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
        nd[idx + 3] = 255;

        const rVal = Math.round(THREE.MathUtils.lerp(roughMax, roughMin, hVal) * 255);
        rd[idx] = rVal;
        rd[idx + 1] = rVal;
        rd[idx + 2] = rVal;
        rd[idx + 3] = 255;
      }
    }

    normCtx.putImageData(normImg, 0, 0);
    roughCtx.putImageData(roughImg, 0, 0);
  }

  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.anisotropy = maxAniso;
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = maxAniso;

  if (repeatX !== 1 || repeatY !== 1) {
    normalMap.wrapS = THREE.RepeatWrapping;
    normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.repeat.set(repeatX, repeatY);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(repeatX, repeatY);
  }

  return { normalMap, roughnessMap };
}

// Clean architectural pale-stone / light white-oak studio floor (keeps page bright white while giving real tactile floor depth)
function createStudioFloorSuite(maxAniso: number) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hctx = hCanvas.getContext('2d');

  if (ctx && hctx) {
    ctx.fillStyle = '#F7F8FA';
    ctx.fillRect(0, 0, size, size);
    hctx.fillStyle = '#B8B8B8';
    hctx.fillRect(0, 0, size, size);

    // Subtle wide architectural plank / travertine slabs
    const rows = 6;
    const rowH = size / rows;
    const tones = ['#F9FAFB', '#F3F5F8', '#F6F8FA', '#F2F4F7'];
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      ctx.fillStyle = tones[r % tones.length];
      ctx.fillRect(0, y, size, rowH - 1.5);

      // Fine subtle surface mineral / micro-grain
      for (let i = 0; i < 180; i++) {
        const gx = (i * 73 + r * 41) % size;
        const gy = y + ((i * 29 + r * 17) % (rowH - 4)) + 2;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(203, 213, 225, 0.22)' : 'rgba(255, 255, 255, 0.5)';
        ctx.fillRect(gx, gy, 8 + (i % 14), 1.2);
        const hv = i % 2 === 0 ? 168 : 196;
        hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hctx.fillRect(gx, gy, 8 + (i % 14), 1.2);
      }

      // Crisp clean grout / plank bevel line
      ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.fillRect(0, y + rowH - 1.5, size, 1.5);
      hctx.fillStyle = '#484848';
      hctx.fillRect(0, y + rowH - 2, size, 2);

      const seamX = ((r % 2) * 240 + 128) % size;
      ctx.fillRect(seamX, y, 1.5, rowH);
      hctx.fillRect(seamX, y, 2, rowH);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 4);
  map.anisotropy = maxAniso;

  const { normalMap, roughnessMap } = createNormalAndRoughnessFromHeight(
    hCanvas,
    maxAniso,
    0.85,
    0.72,
    0.92,
    6,
    4,
  );
  return { map, normalMap, roughnessMap };
}

// Saffron-amber painted metal chassis texture matching the uploaded robot illustration
function createRobotArmorSuite(maxAniso: number) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hctx = hCanvas.getContext('2d');

  if (ctx && hctx) {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0.0, '#FFC44D');
    grad.addColorStop(0.5, '#F5A623');
    grad.addColorStop(1.0, '#E07D18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    hctx.fillStyle = '#A8A8A8';
    hctx.fillRect(0, 0, size, size);

    // Subtle weathered patina flecks & brush marks like the character reference
    for (let i = 0; i < 650; i++) {
      const x = (i * 89) % size;
      const y = (i * 149 + Math.floor(i / 6) * 23) % size;
      const r = 1.2 + (i % 3);
      ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(120, 53, 15, 0.22)'
          : i % 3 === 0
            ? 'rgba(254, 243, 199, 0.28)'
            : 'rgba(180, 83, 9, 0.14)';
      ctx.fillRect(x, y, r, r);

      const hv = i % 4 === 0 ? 120 : 185;
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect(x, y, r, r);
    }

    // Fine painted panel seam lines
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.26)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, size - 36, size - 36);
    hctx.strokeStyle = '#505050';
    hctx.lineWidth = 2.5;
    hctx.strokeRect(18, 18, size - 36, size - 36);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const { normalMap, roughnessMap } = createNormalAndRoughnessFromHeight(
    hCanvas,
    maxAniso,
    0.75,
    0.34,
    0.58,
  );
  return { map, normalMap, roughnessMap };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(15, 23, 42, 0.34)');
    grad.addColorStop(0.5, 'rgba(15, 23, 42, 0.14)');
    grad.addColorStop(1.0, 'rgba(15, 23, 42, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const HeroDeskLamp3D: React.FC<HeroDeskLamp3DProps> = ({
  stage,
  onStageChange,
  onQuickJump,
  onNavigateSection,
  onOpenResume,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [internalStage, setInternalStage] = useState<HeroStage>('idle');
  const heroStage = stage ?? internalStage;
  const setHeroStage = (next: HeroStage) => {
    heroStageRef.current = next;
    if (onStageChange) {
      onStageChange(next);
    } else {
      setInternalStage(next);
    }
  };

  const heroStageRef = useRef<HeroStage>(heroStage);
  heroStageRef.current = heroStage;

  const [robotArrived, setRobotArrived] = useState(false);
  const [robotHovered, setRobotHovered] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const isSpeakingRef = useRef(false);
  const replayTriggerRef = useRef(0);
  const waveTriggerRef = useRef(0);
  const pendingArrivalGreetingRef = useRef(false);

  useEffect(() => {
    void prefetchRobotVoice();
    const handleFirstGesture = () => {
      void unlockRobotAudio().then((unlocked) => {
        if (unlocked && pendingArrivalGreetingRef.current && heroStageRef.current !== 'full-about') {
          pendingArrivalGreetingRef.current = false;
          waveTriggerRef.current += 1;
          void playRobotVoice({
            onStart: () => {
              isSpeakingRef.current = true;
              setIsSpeaking(true);
            },
            onEnd: () => {
              isSpeakingRef.current = false;
              setIsSpeaking(false);
            },
          });
        }
      });
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      stopRobotVoice();
    };
  }, []);

  const triggerRobotSpeak = () => {
    pendingArrivalGreetingRef.current = false;
    waveTriggerRef.current += 1;
    void playRobotVoice({
      onStart: () => {
        isSpeakingRef.current = true;
        setIsSpeaking(true);
      },
      onEnd: () => {
        isSpeakingRef.current = false;
        setIsSpeaking(false);
      },
    });
  };

  const handleReplayWalk = () => {
    stopRobotVoice();
    isSpeakingRef.current = false;
    setIsSpeaking(false);
    setRobotArrived(false);
    replayTriggerRef.current += 1;
    if (heroStageRef.current !== 'idle') {
      setHeroStage('idle');
    }
  };

  const handleOpenAbout = () => {
    setHeroStage('full-about');
    setRobotHovered(false);
  };

  const handleResetHome = () => {
    handleReplayWalk();
  };

  // Reduced-motion fallback timer so name appears cleanly without Three.js
  useEffect(() => {
    if (!webglFailed) return;
    const t = window.setTimeout(() => {
      setRobotArrived(true);
    }, 450);
    return () => window.clearTimeout(t);
  }, [webglFailed]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setWebglFailed(true);
      return;
    }

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const handleContextRestored = () => {
      setWebglFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);
    scene.fog = new THREE.Fog(0xffffff, 7.2, 18.5);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0.0, 1.38, 4.95);
    _currentLook.set(0.0, 0.88, 0.0);
    camera.lookAt(_currentLook);

    // ------------------------------------------------------------------
    // Clean All-White Studio Lighting Rig
    // ------------------------------------------------------------------
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.45);
    keyLight.position.set(-2.8, 5.2, 3.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 4.0;
    keyLight.shadow.camera.bottom = -3.0;
    keyLight.shadow.radius = 4;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf0f9ff, 0.85);
    rimLight.position.set(3.4, 3.0, -3.2);
    scene.add(rimLight);

    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];
    const texturesToDispose: THREE.Texture[] = [];

    const floorSuite = createStudioFloorSuite(maxAniso);
    const robotArmorSuite = createRobotArmorSuite(maxAniso);
    const shadowTex = createContactShadowTexture();

    texturesToDispose.push(
      floorSuite.map,
      floorSuite.normalMap,
      floorSuite.roughnessMap,
      robotArmorSuite.map,
      robotArmorSuite.normalMap,
      robotArmorSuite.roughnessMap,
      shadowTex,
    );

    // ------------------------------------------------------------------
    // All-White Studio Textured Floor (Grounded at y = 0)
    // ------------------------------------------------------------------
    const floorGeo = new THREE.PlaneGeometry(32, 22);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorSuite.map,
      normalMap: floorSuite.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: floorSuite.roughnessMap,
      roughness: 0.9,
      metalness: 0.02,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.set(0, 0, 0);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const contactShadowGeo = new THREE.PlaneGeometry(1.18, 0.92);
    contactShadowGeo.rotateX(-Math.PI / 2);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.position.set(-3.8, 0.004, 0);
    scene.add(contactShadow);

    geometriesToDispose.push(floorGeo, contactShadowGeo);
    materialsToDispose.push(floorMat, contactShadowMat);

    // ------------------------------------------------------------------
    // Articulated Saffron-Amber Studio Robot (Modeled After Reference)
    // ------------------------------------------------------------------
    const robotGroup = new THREE.Group();
    robotGroup.position.set(-3.85, 0, 0);
    scene.add(robotGroup);

    const armorMat = new THREE.MeshPhysicalMaterial({
      map: robotArmorSuite.map,
      normalMap: robotArmorSuite.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: robotArmorSuite.roughnessMap,
      roughness: 0.56,
      metalness: 0.24,
      clearcoat: 0.32,
      clearcoatRoughness: 0.34,
    });
    const gunmetalMat = new THREE.MeshStandardMaterial({
      color: 0x262b34,
      roughness: 0.48,
      metalness: 0.64,
    });
    const darkRubberMat = new THREE.MeshStandardMaterial({
      color: 0x161920,
      roughness: 0.85,
      metalness: 0.08,
    });
    const lensRingMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      roughness: 0.18,
      metalness: 0.8,
      clearcoat: 0.75,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.95,
      roughness: 0.14,
      metalness: 0.1,
    });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x05080f });
    const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    materialsToDispose.push(
      armorMat,
      gunmetalMat,
      darkRubberMat,
      lensRingMat,
      cyanGlowMat,
      pupilMat,
      catchlightMat,
    );

    // Hip root at y = 0.42 (so standing boot soles sit flush at y = 0.0)
    const hipRoot = new THREE.Group();
    hipRoot.position.y = 0.42;
    robotGroup.add(hipRoot);

    // Helper for rounded beveled box shapes (Normalized 0..1 UVs for armor texture)
    const createRoundedChassisGeo = (
      halfW: number,
      halfH: number,
      depth: number,
      cornerR: number,
      bevel = 0.025,
      topFlare = 1.0,
    ) => {
      const shape = new THREE.Shape();
      const topW = halfW * topFlare;
      shape.moveTo(-halfW + cornerR, -halfH);
      shape.lineTo(halfW - cornerR, -halfH);
      shape.quadraticCurveTo(halfW, -halfH, halfW, -halfH + cornerR);
      shape.lineTo(topW, halfH - cornerR);
      shape.quadraticCurveTo(topW, halfH, topW - cornerR, halfH);
      shape.lineTo(-topW + cornerR, halfH);
      shape.quadraticCurveTo(-topW, halfH, -topW, halfH - cornerR);
      shape.lineTo(-halfW, -halfH + cornerR);
      shape.quadraticCurveTo(-halfW, -halfH, -halfW + cornerR, -halfH);

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 4,
      });
      geo.center();
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const u = (pos.getX(i) + topW) / (topW * 2);
        const v = (pos.getY(i) + halfH) / (halfH * 2);
        uv.setXY(i, THREE.MathUtils.clamp(u, 0, 1), THREE.MathUtils.clamp(v, 0, 1));
      }
      return geo;
    };

    // --- 1. Legs & Trapezoidal Boots (Grounded at local y = -0.42) ---
    const hipJointGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.09, 20);
    hipJointGeo.rotateZ(Math.PI / 2);
    const legStrutGeo = new THREE.CylinderGeometry(0.042, 0.046, 0.16, 16);
    const kneeJointGeo = new THREE.SphereGeometry(0.056, 18, 16);
    const bootUpperGeo = new THREE.CylinderGeometry(0.092, 0.155, 0.145, 4);
    bootUpperGeo.rotateY(Math.PI / 4);
    bootUpperGeo.scale(1.05, 1.0, 1.38);
    const bootSoleGeo = new THREE.CylinderGeometry(0.155, 0.162, 0.042, 4);
    bootSoleGeo.rotateY(Math.PI / 4);
    bootSoleGeo.scale(1.08, 1.0, 1.42);

    const buildLeg = (side: -1 | 1) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.148, 0, 0);

      const hipDrum = new THREE.Mesh(hipJointGeo, gunmetalMat);
      hipDrum.castShadow = true;

      const strut = new THREE.Mesh(legStrutGeo, gunmetalMat);
      strut.position.set(side * 0.015, -0.1, 0);
      strut.rotation.z = side * 0.08;
      strut.castShadow = true;

      const knee = new THREE.Mesh(kneeJointGeo, gunmetalMat);
      knee.position.set(side * 0.025, -0.18, 0.01);
      knee.castShadow = true;

      const anklePivot = new THREE.Group();
      anklePivot.position.set(side * 0.03, -0.25, 0.02);

      const bootBody = new THREE.Mesh(bootUpperGeo, armorMat);
      bootBody.position.set(0, -0.068, 0.015);
      bootBody.castShadow = true;
      bootBody.receiveShadow = true;

      const bootSole = new THREE.Mesh(bootSoleGeo, darkRubberMat);
      bootSole.position.set(0, -0.149, 0.015); // bottom at -0.149 - 0.021 = -0.17 -> total -0.42 from hipRoot
      bootSole.castShadow = true;

      anklePivot.add(bootBody, bootSole);
      legPivot.add(hipDrum, strut, knee, anklePivot);
      return { legPivot, anklePivot };
    };

    const leftLeg = buildLeg(-1);
    const rightLeg = buildLeg(1);
    hipRoot.add(leftLeg.legPivot, rightLeg.legPivot);

    // --- 2. Compact Beveled Torso & Cyan Chest Core ---
    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.02, 0);
    hipRoot.add(torsoPivot);

    const waistGeo = new THREE.CylinderGeometry(0.15, 0.135, 0.08, 24);
    const waistMesh = new THREE.Mesh(waistGeo, gunmetalMat);
    waistMesh.position.y = 0.02;
    waistMesh.castShadow = true;

    const torsoGeo = createRoundedChassisGeo(0.21, 0.165, 0.27, 0.055, 0.026, 1.08);
    const torsoMesh = new THREE.Mesh(torsoGeo, armorMat);
    torsoMesh.position.set(0, 0.22, 0);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;

    // Offset cyan chest power core matching reference image
    const chestRingGeo = new THREE.TorusGeometry(0.056, 0.013, 12, 28);
    const chestRing = new THREE.Mesh(chestRingGeo, lensRingMat);
    chestRing.position.set(0.092, 0.225, 0.165);

    const chestCoreGeo = new THREE.CircleGeometry(0.048, 24);
    const chestCore = new THREE.Mesh(chestCoreGeo, cyanGlowMat);
    chestCore.position.set(0.092, 0.225, 0.166);

    const neckGeo = new THREE.CylinderGeometry(0.115, 0.135, 0.09, 24);
    const neckMesh = new THREE.Mesh(neckGeo, gunmetalMat);
    neckMesh.position.y = 0.42;
    neckMesh.castShadow = true;

    torsoPivot.add(waistMesh, torsoMesh, chestRing, chestCore, neckMesh);

    // --- 3. Articulated Arms & Mechanical Pincer Hands ---
    const shoulderDrumGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.06, 20);
    shoulderDrumGeo.rotateZ(Math.PI / 2);
    const forearmGeo = createRoundedChassisGeo(0.045, 0.115, 0.065, 0.018, 0.014, 0.85);
    const wristGeo = new THREE.SphereGeometry(0.036, 14, 14);
    const clawGeo = new THREE.TorusGeometry(0.038, 0.014, 10, 16, Math.PI * 1.28);

    const buildArm = (side: -1 | 1) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.265, 0.305, 0);

      const shoulder = new THREE.Mesh(shoulderDrumGeo, gunmetalMat);
      shoulder.castShadow = true;

      const forearm = new THREE.Mesh(forearmGeo, armorMat);
      forearm.position.set(side * 0.038, -0.115, 0);
      forearm.rotation.z = side * 0.18;
      forearm.castShadow = true;

      const wrist = new THREE.Mesh(wristGeo, gunmetalMat);
      wrist.position.set(side * 0.058, -0.235, 0);

      const claw = new THREE.Mesh(clawGeo, gunmetalMat);
      claw.position.set(side * 0.058, -0.275, 0.005);
      claw.rotation.y = Math.PI / 2;
      claw.rotation.z = Math.PI * 0.88;
      claw.castShadow = true;

      armPivot.add(shoulder, forearm, wrist, claw);
      return armPivot;
    };

    const leftArmPivot = buildArm(-1);
    const rightArmPivot = buildArm(1);
    torsoPivot.add(leftArmPivot, rightArmPivot);

    // --- 4. Oversized Boxy Rounded Head, Camera Eyes, Smile & Antenna ---
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.47, 0.02);
    torsoPivot.add(headPivot);

    const headGeo = createRoundedChassisGeo(0.39, 0.275, 0.44, 0.075, 0.035, 1.07);
    const headMesh = new THREE.Mesh(headGeo, armorMat);
    headMesh.position.y = 0.29;
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headPivot.add(headMesh);

    // Side speaker/ear pods
    const earPodGeo = createRoundedChassisGeo(0.08, 0.125, 0.055, 0.024, 0.012, 0.94);
    earPodGeo.rotateY(Math.PI / 2);
    [-1, 1].forEach((side) => {
      const pod = new THREE.Mesh(earPodGeo, gunmetalMat);
      pod.position.set(side * 0.435, 0.285, -0.02);
      pod.castShadow = true;
      headPivot.add(pod);
    });

    // Top-left dark antenna with metallic sphere tip
    const antennaGroup = new THREE.Group();
    antennaGroup.position.set(-0.29, 0.59, -0.05);
    antennaGroup.rotation.z = 0.18;
    const antennaStemGeo = new THREE.CylinderGeometry(0.009, 0.014, 0.18, 12);
    const antennaTipGeo = new THREE.SphereGeometry(0.022, 14, 14);
    const antennaStem = new THREE.Mesh(antennaStemGeo, gunmetalMat);
    antennaStem.position.y = 0.085;
    antennaStem.castShadow = true;
    const antennaTip = new THREE.Mesh(antennaTipGeo, gunmetalMat);
    antennaTip.position.y = 0.18;
    antennaGroup.add(antennaStem, antennaTip);
    headPivot.add(antennaGroup);

    // 4 subtle corner rivets on face plate
    const rivetGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.012, 12);
    rivetGeo.rotateX(Math.PI / 2);
    [
      [-0.31, 0.51],
      [0.31, 0.51],
      [-0.29, 0.08],
      [0.29, 0.08],
    ].forEach(([rx, ry]) => {
      const rivet = new THREE.Mesh(rivetGeo, gunmetalMat);
      rivet.position.set(rx, ry, 0.258);
      headPivot.add(rivet);
    });

    // Dual large circular camera-lens eyes (with blinkable inner groups)
    const eyeOuterBezelGeo = new THREE.TorusGeometry(0.132, 0.018, 14, 34);
    const eyeHousingGeo = new THREE.CylinderGeometry(0.128, 0.132, 0.036, 32);
    eyeHousingGeo.rotateX(Math.PI / 2);
    const eyeIrisGeo = new THREE.CircleGeometry(0.095, 30);
    const eyePupilGeo = new THREE.CircleGeometry(0.048, 24);
    const eyeGlintMainGeo = new THREE.CircleGeometry(0.022, 16);
    const eyeGlintSubGeo = new THREE.CircleGeometry(0.01, 12);

    const eyeGroups: THREE.Group[] = [];
    [-0.195, 0.195].forEach((ex) => {
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(ex, 0.32, 0.256);

      const bezel = new THREE.Mesh(eyeOuterBezelGeo, lensRingMat);
      const housing = new THREE.Mesh(eyeHousingGeo, darkRubberMat);
      housing.position.z = -0.008;

      const blinkGroup = new THREE.Group();
      blinkGroup.position.z = 0.014;

      const iris = new THREE.Mesh(eyeIrisGeo, cyanGlowMat);
      const pupil = new THREE.Mesh(eyePupilGeo, pupilMat);
      pupil.position.z = 0.002;
      const glint1 = new THREE.Mesh(eyeGlintMainGeo, catchlightMat);
      glint1.position.set(-0.032, 0.036, 0.004);
      const glint2 = new THREE.Mesh(eyeGlintSubGeo, catchlightMat);
      glint2.position.set(0.032, -0.032, 0.004);

      blinkGroup.add(iris, pupil, glint1, glint2);
      eyeGroups.push(blinkGroup);

      eyeSocket.add(housing, bezel, blinkGroup);
      headPivot.add(eyeSocket);
    });

    // Cute dark smile curve centered beneath eyes
    const smileGeo = new THREE.TorusGeometry(0.068, 0.012, 10, 24, Math.PI * 0.72);
    const smileMesh = new THREE.Mesh(smileGeo, darkRubberMat);
    smileMesh.position.set(0, 0.165, 0.262);
    smileMesh.rotation.z = Math.PI + (Math.PI - Math.PI * 0.72) / 2;
    headPivot.add(smileMesh);

    // Raycast Layer 1 proxy for interactive click/hover on the robot
    const robotHitGeo = new THREE.BoxGeometry(0.95, 1.48, 0.78);
    const robotHitMat = new THREE.MeshBasicMaterial({ visible: false });
    const robotHitProxy = new THREE.Mesh(robotHitGeo, robotHitMat);
    robotHitProxy.position.set(0, 0.74, 0);
    robotGroup.add(robotHitProxy);

    robotGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.layers.enable(1);
      }
    });

    geometriesToDispose.push(
      hipJointGeo,
      legStrutGeo,
      kneeJointGeo,
      bootUpperGeo,
      bootSoleGeo,
      waistGeo,
      torsoGeo,
      chestRingGeo,
      chestCoreGeo,
      neckGeo,
      shoulderDrumGeo,
      forearmGeo,
      wristGeo,
      clawGeo,
      headGeo,
      earPodGeo,
      antennaStemGeo,
      antennaTipGeo,
      rivetGeo,
      eyeOuterBezelGeo,
      eyeHousingGeo,
      eyeIrisGeo,
      eyePupilGeo,
      eyeGlintMainGeo,
      eyeGlintSubGeo,
      smileGeo,
      robotHitGeo,
    );
    materialsToDispose.push(robotHitMat);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // ------------------------------------------------------------------
    // Pointer Raycasting & Hover Tracking on Robot (Layer 1)
    // ------------------------------------------------------------------
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    let lastMove = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e);
      _mouseTargetNDC.copy(_pointer);

      const now = performance.now();
      if (now - lastMove < 40) return;
      lastMove = now;

      if (heroStageRef.current === 'full-about') {
        renderer.domElement.style.cursor = 'default';
        setRobotHovered(false);
        return;
      }

      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObject(robotGroup, true);
      const hovered = hits.length > 0;
      renderer.domElement.style.cursor = hovered ? 'pointer' : 'default';
      setRobotHovered(hovered);
    };

    const onPointerLeave = () => {
      _mouseTargetNDC.set(0, 0);
      setRobotHovered(false);
      renderer.domElement.style.cursor = 'default';
    };

    const onPointerDown = (e: PointerEvent) => {
      if (heroStageRef.current === 'full-about') return;
      updatePointer(e);
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObject(robotGroup, true);
      if (hits.length > 0) {
        triggerRobotSpeak();
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', onResize);

    // ------------------------------------------------------------------
    // Animation Loop: Walk Left -> Center -> Name Display & Robot Voice
    // ------------------------------------------------------------------
    const clock = new THREE.Clock();
    let frameId = 0;
    let walkTime = 0;
    const WALK_DURATION = 2.45;
    let arrivedNotified = false;
    let lastReplaySeen = replayTriggerRef.current;
    let lastWaveSeen = waveTriggerRef.current;
    let waveTimer = 0;
    let stepSign = 1;
    let aboutMix = 0;
    let blinkTimer = 2.4;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateScene(delta: number, elapsed: number) {
      if (replayTriggerRef.current !== lastReplaySeen) {
        lastReplaySeen = replayTriggerRef.current;
        walkTime = 0;
        arrivedNotified = false;
        waveTimer = 0;
        stepSign = 1;
      }

      if (waveTriggerRef.current !== lastWaveSeen) {
        lastWaveSeen = waveTriggerRef.current;
        waveTimer = 1.35;
      }

      const stage = heroStageRef.current;
      const isFullAbout = stage === 'full-about';
      aboutMix = THREE.MathUtils.damp(aboutMix, isFullAbout ? 1 : 0, 4.5, delta);

      walkTime = Math.min(WALK_DURATION, walkTime + delta);
      const tRaw = walkTime / WALK_DURATION;
      // Smooth cubic ease-out arrival
      const tEase = 1 - Math.pow(1 - tRaw, 2.2);
      const isWalking = tRaw < 0.999;

      if (!isWalking && !arrivedNotified) {
        arrivedNotified = true;
        waveTimer = 1.35;
        setRobotArrived(true);
        // Play cheerful robot voice arrival greeting (if browser permits, else queues cleanly for first click or button)
        if (!isFullAbout) {
          void playRobotVoice({
            requireUnlocked: true,
            onStart: () => {
              isSpeakingRef.current = true;
              setIsSpeaking(true);
            },
            onEnd: () => {
              isSpeakingRef.current = false;
              setIsSpeaking(false);
            },
          }).then((started) => {
            if (!started) {
              pendingArrivalGreetingRef.current = true;
            }
          });
        }
      }

      const isDesktop = camera.aspect >= 0.9;
      const walkX = THREE.MathUtils.lerp(-3.75, 0.0, tEase);
      const aboutOffsetX = isDesktop ? 2.15 : 0.0;
      const targetX = THREE.MathUtils.lerp(walkX, aboutOffsetX, aboutMix);

      robotGroup.visible = !(isFullAbout && !isDesktop);
      robotGroup.position.x = targetX;
      contactShadow.position.x = targetX;
      contactShadow.visible = robotGroup.visible;

      if (isWalking) {
        const stride = walkTime * 9.2;
        const swing = Math.sin(stride);
        const lift = Math.abs(Math.sin(stride));

        // Footstep tick sound synced to stride peaks
        if (swing * stepSign < 0) {
          stepSign *= -1;
          playRobotFootstep(stepSign > 0 ? 1.0 : 0.92);
        }

        // Face forward-right while marching from left toward center, smoothly rotating forward on final steps
        const turnBlend = THREE.MathUtils.smoothstep(tRaw, 0.72, 1.0);
        robotGroup.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.42, 0.06, turnBlend);

        hipRoot.position.y = 0.42 + lift * 0.042;
        leftLeg.legPivot.rotation.x = swing * 0.48;
        rightLeg.legPivot.rotation.x = -swing * 0.48;
        leftLeg.anklePivot.rotation.x = Math.max(0, -swing) * 0.25;
        rightLeg.anklePivot.rotation.x = Math.max(0, swing) * 0.25;

        leftArmPivot.rotation.x = -swing * 0.42;
        rightArmPivot.rotation.x = swing * 0.42;
        leftArmPivot.rotation.z = -0.08;
        rightArmPivot.rotation.z = 0.08;

        torsoPivot.rotation.y = swing * 0.08;
        torsoPivot.rotation.z = swing * 0.03;
        headPivot.rotation.z = -swing * 0.04;
        headPivot.rotation.y = THREE.MathUtils.lerp(-0.18, 0.0, turnBlend);
        antennaGroup.rotation.z = 0.18 + Math.sin(stride * 2) * 0.08;
      } else {
        // Arrived center idle + pointer look + optional wave & speaking animation
        _mouseSmoothNDC.x = THREE.MathUtils.damp(_mouseSmoothNDC.x, _mouseTargetNDC.x, 6.0, delta);
        _mouseSmoothNDC.y = THREE.MathUtils.damp(_mouseSmoothNDC.y, _mouseTargetNDC.y, 6.0, delta);

        const targetFacing = isFullAbout ? -0.35 : 0.05 + _mouseSmoothNDC.x * 0.16;
        robotGroup.rotation.y = THREE.MathUtils.damp(robotGroup.rotation.y, targetFacing, 6.5, delta);

        const breath = Math.sin(elapsed * 2.1);
        const speakPulse = isSpeakingRef.current ? Math.abs(Math.sin(elapsed * 16.0)) : 0;

        hipRoot.position.y = THREE.MathUtils.damp(hipRoot.position.y, 0.42 + breath * 0.008, 8.0, delta);
        leftLeg.legPivot.rotation.x = THREE.MathUtils.damp(leftLeg.legPivot.rotation.x, 0, 8.0, delta);
        rightLeg.legPivot.rotation.x = THREE.MathUtils.damp(rightLeg.legPivot.rotation.x, 0, 8.0, delta);
        leftLeg.anklePivot.rotation.x = THREE.MathUtils.damp(leftLeg.anklePivot.rotation.x, 0, 8.0, delta);
        rightLeg.anklePivot.rotation.x = THREE.MathUtils.damp(rightLeg.anklePivot.rotation.x, 0, 8.0, delta);

        torsoPivot.rotation.y = THREE.MathUtils.damp(torsoPivot.rotation.y, 0, 7.0, delta);
        torsoPivot.rotation.z = THREE.MathUtils.damp(torsoPivot.rotation.z, 0, 7.0, delta);

        leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, breath * 0.04, 7.0, delta);
        leftArmPivot.rotation.z = THREE.MathUtils.damp(leftArmPivot.rotation.z, -0.06, 7.0, delta);

        if (waveTimer > 0) {
          waveTimer = Math.max(0, waveTimer - delta);
          const waveSwing = Math.sin(elapsed * 11.5) * 0.34;
          rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, 2.25 + waveSwing, 12.0, delta);
          rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -0.22, 10.0, delta);
        } else {
          rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -breath * 0.04, 7.0, delta);
          rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, 0.06, 7.0, delta);
        }

        // Friendly head tilt matching reference portrait + interactive pointer gaze
        const targetHeadZ = -0.065 + (isSpeakingRef.current ? Math.sin(elapsed * 5.2) * 0.03 : 0);
        const targetHeadY = _mouseSmoothNDC.x * 0.24;
        const targetHeadX = -_mouseSmoothNDC.y * 0.14 + speakPulse * 0.035;
        headPivot.rotation.z = THREE.MathUtils.damp(headPivot.rotation.z, targetHeadZ, 6.0, delta);
        headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, targetHeadY, 7.0, delta);
        headPivot.rotation.x = THREE.MathUtils.damp(headPivot.rotation.x, targetHeadX, 7.0, delta);
        antennaGroup.rotation.z = 0.18 + Math.sin(elapsed * 3.4) * 0.04;
      }

      // Natural eye blinking + cyan chest/eye voice reactivity
      blinkTimer -= delta;
      let eyeScaleY = 1.0;
      if (blinkTimer < 0) {
        if (blinkTimer > -0.14) {
          eyeScaleY = 0.1;
        } else {
          blinkTimer = 2.6 + Math.random() * 2.4;
        }
      }
      eyeGroups.forEach((eg) => {
        eg.scale.y = THREE.MathUtils.damp(eg.scale.y, eyeScaleY, 22.0, delta);
      });

      const voiceEnergy = isSpeakingRef.current ? 0.5 + 0.5 * Math.sin(elapsed * 18.0) : 0;
      cyanGlowMat.emissiveIntensity = 0.95 + voiceEnergy * 1.35;
      smileMesh.scale.y = THREE.MathUtils.damp(
        smileMesh.scale.y,
        isSpeakingRef.current ? 1.0 + voiceEnergy * 0.45 : 1.0,
        18.0,
        delta,
      );

      // Gentle camera framing (keeps center crisp for robot + upper space for portfolio name)
      const camZ = isDesktop ? 5.05 : 5.85;
      _camPosTarget.set(0.0, 1.4, camZ);
      _camLookTarget.set(0.0, 1.04, 0.0);

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPosTarget.x, 4.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPosTarget.y, 4.5, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPosTarget.z, 4.5, delta);

      _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _camLookTarget.x, 5.0, delta);
      _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _camLookTarget.y, 5.0, delta);
      _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _camLookTarget.z, 5.0, delta);
      camera.lookAt(_currentLook);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      updateScene(delta, elapsed);
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      envRT.dispose();
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      className="relative min-h-screen w-full overflow-hidden bg-white flex flex-col justify-between"
      aria-label="All-White Studio Floor and Walking Robot Portfolio Intro"
    >
      {/* Dedicated WebGL Canvas Layer */}
      <div ref={mountRef} className="absolute inset-0 z-0 h-full w-full" />

      {/* Graceful Static Fallback if WebGL Unavailable or Reduced Motion */}
      {webglFailed && heroStage !== 'full-about' && (
        <div className="absolute inset-0 z-0 flex items-center justify-center bg-white px-6">
          <div className="max-w-md text-center space-y-4">
            <img
              src="/assets/aistudio/image_28881c36.png"
              alt="Studio Robot Mascot"
              referrerPolicy="no-referrer"
              className="mx-auto h-52 w-52 object-contain"
            />
          </div>
        </div>
      )}

      {/* Portfolio Name Reveal After Robot Walks from Left to Center */}
      <AnimatePresence>
        {heroStage !== 'full-about' && robotArrived && (
          <motion.div
            key="portfolio-name-reveal"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none relative z-20 mx-auto w-full max-w-[1200px] px-6 pt-20 sm:pt-24 text-center"
          >
            <p className="font-mono-tabular text-xs font-semibold text-[#B45309]">
              {STUDENT_PROFILE.degree} · {STUDENT_PROFILE.graduation}
            </p>
            <h1 className="mt-1.5 font-display text-4xl sm:text-6xl font-semibold tracking-tight text-slate-950 leading-[1.04]">
              {STUDENT_PROFILE.name}
            </h1>
            <p className="mt-2 mx-auto max-w-lg text-sm sm:text-base text-slate-600">
              {robotHovered
                ? 'Click the robot to hear its studio greeting.'
                : 'Java Full-Stack & 3D Web Developer · Click the robot or use Robot Voice below.'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Solid Matte About Section (Displayed When About Is Selected) */}
      <AnimatePresence>
        {heroStage === 'full-about' && (
          <motion.div
            key="matte-about-stage"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.42, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none relative z-20 mx-auto my-auto w-full max-w-[1200px] px-6 pt-16 pb-2"
          >
            <div className="pointer-events-auto mx-auto w-full max-w-[780px] rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-[0_24px_64px_-15px_rgba(15,23,42,0.12)]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Matte Portrait Column */}
                <div className="lg:col-span-5">
                  <div className="relative h-full min-h-[200px] lg:min-h-[280px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    <PixelPortrait
                      src="/assets/aistudio/myphoto_5410e7b6.jpg"
                      alt={`${STUDENT_PROFILE.name} studio portrait`}
                      accentHex={SECTION_THEMES.about.accentHex}
                      className="h-full w-full min-h-[200px] lg:min-h-[280px]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-slate-950/85 via-slate-900/35 to-transparent"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-4">
                      <p className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] font-medium text-[#FCD34D]">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span>{STUDENT_PROFILE.location}</span>
                      </p>
                      <div className="mt-0.5 font-display text-base font-semibold text-white">
                        {STUDENT_PROFILE.name}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Matte About Narrative & Metrics Column */}
                <div className="lg:col-span-7 flex flex-col justify-between">
                  <div>
                    <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[#B45309]">
                      01 · About &amp; Engineering Focus
                    </p>
                    <h2 className="mt-1.5 font-display text-xl sm:text-[26px] font-semibold leading-[1.15] tracking-tight text-slate-950">
                      Building <span className="text-[#D97706]">scalable</span> Java backends &amp; interactive 3D web experiences.
                    </h2>

                    <div className="mt-3 space-y-2.5 text-[13px] sm:text-sm leading-relaxed text-slate-600">
                      {STUDENT_PROFILE.bio.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                    </div>
                  </div>

                  {/* Matte Proof Metrics Row */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {PROOF_METRICS.map((metric) => (
                      <div
                        key={metric.label}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                      >
                        <p className="font-mono-tabular text-lg font-semibold tracking-tight text-[#D97706]">
                          {metric.value}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-slate-900">
                          {metric.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {metric.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card Action Bar: View Resume CV · Back to Robot */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-200 pt-4">
                {onOpenResume && (
                  <button
                    type="button"
                    onClick={onOpenResume}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#B45309] whitespace-nowrap shrink-0"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>View Resume CV</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetHome}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-950 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Replay Robot Walk</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Compact Control Dock (Zero Obstruction Over Walking Robot) */}
      <div className="pointer-events-none relative z-20 mx-auto w-full max-w-[1200px] px-6 pb-4 sm:pb-6 mt-auto">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2.5">
            {heroStage !== 'full-about' && (
              <>
                <button
                  type="button"
                  onClick={handleOpenAbout}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-xs sm:text-sm font-semibold text-white transition-all duration-200 hover:bg-slate-800 active:scale-[0.98] shadow-[0_12px_28px_-6px_rgba(15,23,42,0.28)] whitespace-nowrap shrink-0"
                >
                  <User className="h-4 w-4 text-[#FBBF24]" />
                  <span>About Me</span>
                </button>

                <button
                  type="button"
                  onClick={triggerRobotSpeak}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm font-semibold text-slate-800 transition-colors hover:border-amber-300 hover:bg-amber-50/50 whitespace-nowrap shrink-0"
                >
                  <Volume2 className={`h-4 w-4 ${isSpeaking ? 'text-[#0EA5E9]' : 'text-[#D97706]'}`} />
                  <span>{isSpeaking ? 'Speaking...' : 'Robot Voice'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReplayWalk}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-950 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Replay Walk</span>
                </button>
              </>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-5">
            <span className="hidden sm:inline text-xs font-medium text-slate-500">
              {heroStage === 'full-about'
                ? '01 · About Section · Scroll down for Skills'
                : robotArrived
                  ? 'Studio Bot Ready · Click Robot or Voice to Greet'
                  : 'Robot walking to center...'}
            </span>
            <button
              type="button"
              onClick={() =>
                heroStage === 'full-about' && onNavigateSection
                  ? onNavigateSection('skills')
                  : onQuickJump()
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 hover:text-[#B45309] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{heroStage === 'full-about' ? 'Next: Skills' : 'Explore Portfolio'}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#D97706]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
