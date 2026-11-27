import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import heroIllustration from '../assets/images/arctic_cpp_hero_3d_1795805567281.jpg';

interface ArcticHero3DProps {
  className?: string;
}

function buildBraceShape(direction: 1 | -1): THREE.Shape {
  const s = new THREE.Shape();
  const w = 0.09 * direction;
  const h = 0.42;
  // Clean faceted geometric curly brace silhouette
  s.moveTo(0, h);
  s.lineTo(w * 1.4, h);
  s.lineTo(w * 1.4, h * 0.25);
  s.lineTo(w * 2.3, 0);
  s.lineTo(w * 1.4, -h * 0.25);
  s.lineTo(w * 1.4, -h);
  s.lineTo(0, -h);
  s.lineTo(0, -h * 0.8);
  s.lineTo(w * 0.72, -h * 0.8);
  s.lineTo(w * 0.72, -h * 0.18);
  s.lineTo(w * 1.38, 0);
  s.lineTo(w * 0.72, h * 0.18);
  s.lineTo(w * 0.72, h * 0.8);
  s.lineTo(0, h * 0.8);
  s.closePath();
  return s;
}

function buildPlusMesh(material: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const barH = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.085, 0.085, 3, 0.025), material);
  const barV = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.32, 0.085, 3, 0.025), material);
  group.add(barH, barV);
  return group;
}

export const ArcticHero3D: React.FC<ArcticHero3DProps> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setUseFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;
    let envMap: THREE.Texture | null = null;
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    try {
      const testCanvas = document.createElement('canvas');
      const gl =
        testCanvas.getContext('webgl2', { powerPreference: 'high-performance' }) ||
        testCanvas.getContext('webgl', { powerPreference: 'high-performance' });
      if (!gl) {
        setUseFallback(true);
        return;
      }

      const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererName = debugExt
        ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '')
        : '';
      const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererName);
      if (isSoftwareGl) {
        setUseFallback(true);
        return;
      }

      const width = container.clientWidth || 380;
      const height = container.clientHeight || 220;

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = false;

      const canvas = renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        cancelAnimationFrame(rafId);
        setUseFallback(true);
      };
      canvas.addEventListener('webglcontextlost', handleContextLost, false);

      container.innerHTML = '';
      container.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
      camera.position.set(0, 0.25, 6.2);

      // Studio environment reflections
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envMap = pmrem.fromScene(roomEnv, 0.04).texture;
      scene.environment = envMap;
      roomEnv.dispose();
      pmrem.dispose();

      // Three-point studio lighting calibrated for light Arctic Mint surfaces
      const hemi = new THREE.HemisphereLight(0xffffff, 0xd8f0e6, 0.85);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff7f2, 1.35);
      keyLight.position.set(4, 5, 5);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0x75c9ae, 0.75);
      fillLight.position.set(-5, 2, 4);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xffffff, 0.9);
      rimLight.position.set(0, 3, -5);
      scene.add(rimLight);

      // Shared materials
      const frostedGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0xf4fbf8,
        roughness: 0.18,
        metalness: 0.0,
        transmission: 0.72,
        thickness: 0.9,
        ior: 1.45,
        clearcoat: 0.8,
        clearcoatRoughness: 0.12,
      });
      const mintCeramicMat = new THREE.MeshPhysicalMaterial({
        color: 0x75c9ae,
        roughness: 0.28,
        metalness: 0.05,
        clearcoat: 0.45,
        clearcoatRoughness: 0.2,
      });
      const deepTealMat = new THREE.MeshPhysicalMaterial({
        color: 0x287c70,
        roughness: 0.24,
        metalness: 0.12,
        clearcoat: 0.6,
        clearcoatRoughness: 0.15,
      });
      const peachGlossMat = new THREE.MeshPhysicalMaterial({
        color: 0xe8a78c,
        roughness: 0.22,
        metalness: 0.08,
        clearcoat: 0.75,
        clearcoatRoughness: 0.12,
      });
      const glassCodeMat = new THREE.MeshPhysicalMaterial({
        color: 0xd8f0e6,
        roughness: 0.14,
        metalness: 0.05,
        transmission: 0.55,
        thickness: 0.4,
        ior: 1.48,
        clearcoat: 1.0,
      });
      materials.push(frostedGlassMat, mintCeramicMat, deepTealMat, peachGlossMat, glassCodeMat);

      const rootCluster = new THREE.Group();
      scene.add(rootCluster);

      // 1. Center Hero Mint Rounded Cube
      const mainCubeGeo = new RoundedBoxGeometry(1.05, 1.05, 1.05, 5, 0.14);
      geometries.push(mainCubeGeo);
      const mainCube = new THREE.Mesh(mainCubeGeo, mintCeramicMat);
      mainCube.position.set(0.05, 0.05, 0);
      mainCube.rotation.set(0.38, 0.62, 0.12);
      rootCluster.add(mainCube);

      // 2. Interlocking Deep Teal Cube
      const tealCubeGeo = new RoundedBoxGeometry(0.68, 0.68, 0.68, 4, 0.1);
      geometries.push(tealCubeGeo);
      const tealCube = new THREE.Mesh(tealCubeGeo, deepTealMat);
      tealCube.position.set(0.85, -0.58, -0.25);
      tealCube.rotation.set(0.25, -0.55, 0.3);
      rootCluster.add(tealCube);

      // 3. Smaller Mint Satellite Cube
      const smallCubeGeo = new RoundedBoxGeometry(0.52, 0.52, 0.52, 4, 0.08);
      geometries.push(smallCubeGeo);
      const smallCube = new THREE.Mesh(smallCubeGeo, mintCeramicMat);
      smallCube.position.set(-1.35, -0.18, 0.25);
      smallCube.rotation.set(-0.3, 0.45, 0.2);
      rootCluster.add(smallCube);

      // 4. Floating Translucent Frosted Glass Spheres
      const sphereLargeGeo = new THREE.SphereGeometry(0.44, 32, 32);
      const sphereSmallGeo = new THREE.SphereGeometry(0.26, 28, 28);
      geometries.push(sphereLargeGeo, sphereSmallGeo);

      const glassSphereTop = new THREE.Mesh(sphereLargeGeo, frostedGlassMat);
      glassSphereTop.position.set(-1.05, 0.72, -0.15);
      rootCluster.add(glassSphereTop);

      const glassSphereFront = new THREE.Mesh(sphereSmallGeo, frostedGlassMat);
      glassSphereFront.position.set(1.28, -0.72, 0.55);
      rootCluster.add(glassSphereFront);

      const tealOrb = new THREE.Mesh(sphereSmallGeo, deepTealMat);
      tealOrb.position.set(-0.42, 0.48, -0.55);
      tealOrb.scale.setScalar(0.85);
      rootCluster.add(tealOrb);

      // 5. Warm Peach Torus Ring
      const torusGeo = new THREE.TorusGeometry(0.44, 0.145, 24, 48);
      geometries.push(torusGeo);
      const peachTorus = new THREE.Mesh(torusGeo, peachGlossMat);
      peachTorus.position.set(-0.68, -0.78, 0.35);
      peachTorus.rotation.set(0.75, 0.35, 0.2);
      rootCluster.add(peachTorus);

      // 6. Extruded 3D Glass Code Braces `{ }` & `++`
      const extrudeSettings = {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.018,
        bevelSegments: 3,
      };
      const leftBraceGeo = new THREE.ExtrudeGeometry(buildBraceShape(-1), extrudeSettings);
      const rightBraceGeo = new THREE.ExtrudeGeometry(buildBraceShape(1), extrudeSettings);
      geometries.push(leftBraceGeo, rightBraceGeo);

      const bracesGroup = new THREE.Group();
      const leftBrace = new THREE.Mesh(leftBraceGeo, glassCodeMat);
      leftBrace.position.set(-0.22, 0, 0);
      const rightBrace = new THREE.Mesh(rightBraceGeo, glassCodeMat);
      rightBrace.position.set(0.22, 0, 0);
      bracesGroup.add(leftBrace, rightBrace);
      bracesGroup.position.set(1.18, 0.68, 0.25);
      bracesGroup.rotation.set(0.15, -0.35, -0.08);
      rootCluster.add(bracesGroup);

      const plusOne = buildPlusMesh(glassCodeMat);
      plusOne.position.set(1.42, 0.02, 0.45);
      plusOne.rotation.set(0.15, -0.25, 0);
      const plusTwo = buildPlusMesh(glassCodeMat);
      plusTwo.position.set(1.82, 0.02, 0.45);
      plusTwo.rotation.set(0.15, -0.25, 0);
      plusOne.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) geometries.push((obj as THREE.Mesh).geometry);
      });
      plusTwo.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) geometries.push((obj as THREE.Mesh).geometry);
      });
      rootCluster.add(plusOne, plusTwo);

      // Subtle pointer parallax
      let targetRotX = 0;
      let targetRotY = 0;
      const handlePointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        targetRotY = THREE.MathUtils.clamp(nx * 0.22, -0.25, 0.25);
        targetRotX = THREE.MathUtils.clamp(ny * 0.16, -0.18, 0.18);
      };
      const handlePointerLeave = () => {
        targetRotX = 0;
        targetRotY = 0;
      };
      container.addEventListener('pointermove', handlePointerMove);
      container.addEventListener('pointerleave', handlePointerLeave);

      const resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || !renderer) return;
        const w = Math.max(120, entry.contentRect.width);
        const h = Math.max(120, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      resizeObserver.observe(container);

      const clock = new THREE.Clock();
      let isMounted = true;

      const animate = () => {
        if (!isMounted || !renderer) return;
        rafId = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();

        rootCluster.rotation.y += (targetRotY - rootCluster.rotation.y) * 0.06;
        rootCluster.rotation.x += (targetRotX - rootCluster.rotation.x) * 0.06;

        mainCube.rotation.y = 0.62 + t * 0.18;
        mainCube.position.y = 0.05 + Math.sin(t * 1.1) * 0.08;

        tealCube.rotation.x = 0.25 + Math.sin(t * 0.7) * 0.14;
        tealCube.position.y = -0.58 + Math.cos(t * 1.0) * 0.06;

        smallCube.position.y = -0.18 + Math.sin(t * 1.3 + 1.1) * 0.09;
        smallCube.rotation.z = 0.2 + t * 0.14;

        glassSphereTop.position.y = 0.72 + Math.cos(t * 0.9) * 0.09;
        glassSphereFront.position.y = -0.72 + Math.sin(t * 1.4 + 0.5) * 0.07;

        peachTorus.rotation.x = 0.75 + Math.sin(t * 0.8) * 0.22;
        peachTorus.rotation.y = 0.35 + t * 0.22;
        peachTorus.position.y = -0.78 + Math.sin(t * 1.05 + 2) * 0.06;

        bracesGroup.position.y = 0.68 + Math.sin(t * 1.15 + 1.4) * 0.07;
        plusOne.position.y = 0.02 + Math.cos(t * 1.2) * 0.06;
        plusTwo.position.y = 0.02 + Math.cos(t * 1.2 + 0.4) * 0.06;

        renderer.render(scene, camera);
      };
      animate();

      return () => {
        isMounted = false;
        cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        container.removeEventListener('pointermove', handlePointerMove);
        container.removeEventListener('pointerleave', handlePointerLeave);
        canvas.removeEventListener('webglcontextlost', handleContextLost);
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        if (envMap) envMap.dispose();
        renderer?.dispose();
      };
    } catch {
      setUseFallback(true);
    }
  }, []);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#F1F8F5] dark:bg-[#0D1E1A] ${className}`}
    >
      {useFallback ? (
        <img
          src={heroIllustration}
          alt="3D Arctic Mint C++ geometric code illustration"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        <div
          ref={containerRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          aria-label="Interactive 3D Arctic Mint C++ geometric cluster"
        />
      )}
    </div>
  );
};
