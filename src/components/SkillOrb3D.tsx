import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface SkillOrb3DProps {
  accentHex: string;
  activeDomainIndex: number;
  heightClass?: string;
}

const _targetColor = new THREE.Color();

export const SkillOrb3D: React.FC<SkillOrb3DProps> = ({
  accentHex,
  activeDomainIndex,
  heightClass = 'h-64',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const propsRef = useRef({ accentHex, activeDomainIndex });
  useEffect(() => {
    propsRef.current = { accentHex, activeDomainIndex };
  }, [accentHex, activeDomainIndex]);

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
        alpha: true,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 320, container.clientHeight || 280);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const w = container.clientWidth || 320;
    const h = container.clientHeight || 280;
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 30);
    camera.position.set(0, 0.35, 3.35);
    camera.lookAt(0, 0, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.35);
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(2.5, 3.5, 3.2);
    const rim = new THREE.PointLight(propsRef.current.accentHex, 4.0, 8);
    rim.position.set(-2.0, 1.2, -1.6);
    scene.add(hemi, key, rim);

    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const alloyMat = new THREE.MeshPhysicalMaterial({
      color: 0x334155,
      metalness: 0.72,
      roughness: 0.24,
      clearcoat: 0.6,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: propsRef.current.accentHex,
      emissive: propsRef.current.accentHex,
      emissiveIntensity: 0.45,
      metalness: 0.3,
      roughness: 0.25,
    });
    const wireMat = new THREE.MeshBasicMaterial({
      color: propsRef.current.accentHex,
      wireframe: true,
      transparent: true,
      opacity: 0.48,
    });

    const coreGeo = new THREE.IcosahedronGeometry(0.54, 0);
    const coreMesh = new THREE.Mesh(coreGeo, alloyMat);
    const shellGeo = new THREE.IcosahedronGeometry(0.76, 1);
    const shellMesh = new THREE.Mesh(shellGeo, wireMat);
    const ring1Geo = new THREE.TorusGeometry(0.95, 0.022, 12, 48);
    const ring1 = new THREE.Mesh(ring1Geo, accentMat);
    ring1.rotation.x = Math.PI * 0.36;
    const ring2Geo = new THREE.TorusGeometry(0.82, 0.016, 12, 48);
    const ring2 = new THREE.Mesh(ring2Geo, alloyMat);
    ring2.rotation.y = Math.PI * 0.42;

    const satGeo = new THREE.OctahedronGeometry(0.085, 0);
    const sats: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(satGeo, accentMat);
      coreGroup.add(s);
      sats.push(s);
    }

    coreGroup.add(coreMesh, shellMesh, ring1, ring2);

    const onResize = () => {
      if (!container) return;
      const cw = container.clientWidth || 320;
      const ch = container.clientHeight || 280;
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastDomain = propsRef.current.activeDomainIndex;
    let impulse = 0;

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

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (propsRef.current.activeDomainIndex !== lastDomain) {
        lastDomain = propsRef.current.activeDomainIndex;
        impulse = 1.0;
      }
      impulse = THREE.MathUtils.damp(impulse, 0, 4.5, delta);

      _targetColor.set(propsRef.current.accentHex);
      accentMat.color.lerp(_targetColor, Math.min(1, delta * 8));
      accentMat.emissive.lerp(_targetColor, Math.min(1, delta * 8));
      wireMat.color.lerp(_targetColor, Math.min(1, delta * 8));
      rim.color.lerp(_targetColor, Math.min(1, delta * 8));

      const speed = 0.55 + impulse * 2.4;
      coreMesh.rotation.y += delta * speed;
      coreMesh.rotation.x += delta * speed * 0.45;
      shellMesh.rotation.y -= delta * speed * 0.6;
      ring1.rotation.z += delta * speed * 0.9;
      ring2.rotation.x += delta * speed * 0.7;
      coreGroup.position.y = Math.sin(elapsed * 1.8) * 0.05;

      for (let i = 0; i < sats.length; i++) {
        const a = elapsed * 1.1 + (i / sats.length) * Math.PI * 2;
        sats[i].position.set(
          Math.cos(a) * 1.05,
          Math.sin(a * 1.5) * 0.28,
          Math.sin(a) * 1.05,
        );
        sats[i].rotation.y += delta * 1.6;
      }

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
      envRT.dispose();
      coreGeo.dispose();
      shellGeo.dispose();
      ring1Geo.dispose();
      ring2Geo.dispose();
      satGeo.dispose();
      alloyMat.dispose();
      accentMat.dispose();
      wireMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className={`flex ${heightClass} w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-100`}>
        <div
          className="h-24 w-24 rounded-2xl border-2 rotate-45 bg-white"
          style={{ borderColor: accentHex, boxShadow: `0 10px 30px ${accentHex}28` }}
        />
      </div>
    );
  }

  return <div ref={mountRef} className={`${heightClass} w-full`} aria-hidden="true" />;
};
