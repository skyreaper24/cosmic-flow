/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars, Trail } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useGameStore, THEMES } from '../store/useGameStore';
import { Particles } from './Particles';
import { ForceFields } from './ForceFields';

/* ─── Scene Input Handler ─── */
function SceneInteraction({
  mousePosRef,
  shiftRef,
}: {
  mousePosRef: React.MutableRefObject<THREE.Vector3 | null>;
  shiftRef: React.MutableRefObject<boolean>;
}) {
  const addForce = useGameStore((state) => state.addForce);
  const { camera, gl } = useThree();

  useEffect(() => {
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const updateMousePos = (clientX: number, clientY: number) => {
      const rect = gl.domElement.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const target = new THREE.Vector3();
      raycaster.ray.intersectPlane(plane, target);
      mousePosRef.current = target;
      return target;
    };

    const handlePointerMove = (e: PointerEvent) => {
      updateMousePos(e.clientX, e.clientY);
    };

    const handlePointerDown = (e: PointerEvent) => {
      window.focus();
      const pos = updateMousePos(e.clientX, e.clientY);
      if (e.button === 0) {
        addForce({ x: pos.x, y: pos.y, z: pos.z }, 'attractor');
      } else if (e.button === 2) {
        // Right-click: permanent gravity well
        addForce({ x: pos.x, y: pos.y, z: pos.z }, 'attractor', true);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (mousePosRef.current) {
          addForce(
            {
              x: mousePosRef.current.x,
              y: mousePosRef.current.y,
              z: mousePosRef.current.z,
            },
            'repulsor'
          );
        }
      }
      if (e.code === 'KeyP') {
        useGameStore.getState().requestScreenshot();
      }
      if (e.key === 'Shift') {
        shiftRef.current = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        shiftRef.current = false;
      }
    };

    const handleContextMenu = (e: Event) => e.preventDefault();

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('contextmenu', handleContextMenu);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [camera, gl, addForce, mousePosRef, shiftRef]);

  return null;
}

/* ─── Screenshot Handler ─── */
function ScreenshotHandler() {
  const { gl, scene, camera } = useThree();
  const screenshotRequested = useGameStore((s) => s.screenshotRequested);
  const clearRequest = useGameStore((s) => s.clearScreenshotRequest);

  useEffect(() => {
    if (screenshotRequested) {
      // Render one clean frame then capture
      gl.render(scene, camera);
      const dataUrl = gl.domElement.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `cosmic-flow-${Date.now()}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      clearRequest();
    }
  }, [screenshotRequested, gl, scene, camera, clearRequest]);

  return null;
}

/* ─── Camera Shake on Force Placement ─── */
function CameraShaker() {
  const forceFields = useGameStore((s) => s.forceFields);
  const shakeIntensity = useRef(0);
  const prevCount = useRef(0);
  const basePos = useRef(new THREE.Vector3(0, 0, 20));
  const { camera } = useThree();

  useFrame(() => {
    const count = Object.keys(forceFields).length;
    if (count > prevCount.current) {
      shakeIntensity.current = 0.25;
    }
    prevCount.current = count;

    if (shakeIntensity.current > 0.005) {
      camera.position.x =
        basePos.current.x + (Math.random() - 0.5) * shakeIntensity.current;
      camera.position.y =
        basePos.current.y + (Math.random() - 0.5) * shakeIntensity.current;
      shakeIntensity.current *= 0.88;
    } else {
      camera.position.x = basePos.current.x;
      camera.position.y = basePos.current.y;
      shakeIntensity.current = 0;
    }
  });

  return null;
}

/* ─── Local Cursor with Trail ─── */
function LocalCursor({
  mousePosRef,
}: {
  mousePosRef: React.MutableRefObject<THREE.Vector3 | null>;
}) {
  const myColor = useGameStore((state) => state.myColor);
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current && mousePosRef.current) {
      meshRef.current.position.lerp(mousePosRef.current, 0.5);
      const scale = 1 + Math.sin(state.clock.elapsedTime * 8) * 0.2;
      meshRef.current.scale.set(scale, scale, scale);
    }
  });

  return (
    <Trail
      width={0.5}
      length={20}
      color={new THREE.Color(myColor)}
      attenuation={(t) => t * t}
    >
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.2, 32, 32]} />
        <meshBasicMaterial color={myColor} transparent opacity={0.8} />
        {/* Outer glow */}
        <mesh>
          <sphereGeometry args={[0.6, 32, 32]} />
          <meshBasicMaterial
            color={myColor}
            transparent
            opacity={0.15}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </mesh>
    </Trail>
  );
}

/* ─── Rotating Starfield ─── */
function RotatingStars() {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.015;
      groupRef.current.rotation.x += delta * 0.008;
    }
  });

  return (
    <group ref={groupRef}>
      <Stars
        radius={100}
        depth={50}
        count={6000}
        factor={4}
        saturation={0.1}
        fade
        speed={0.8}
      />
    </group>
  );
}

/* ─── Main Canvas ─── */
export function CosmicCanvas() {
  const mousePosRef = useRef<THREE.Vector3 | null>(null);
  const shiftRef = useRef(false);
  const theme = useGameStore((s) => s.theme);
  const bg = THEMES[theme].background;

  return (
    <div className="w-full h-full absolute inset-0 bg-black">
      <Canvas
        camera={{ position: [0, 0, 20], fov: 60 }}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
      >
        <color attach="background" args={[bg]} />

        <ambientLight intensity={0.15} />
        <pointLight position={[10, 10, 10]} intensity={0.3} color="#8866ff" />

        <RotatingStars />

        <Particles mousePosRef={mousePosRef} shiftRef={shiftRef} />
        <ForceFields />
        <LocalCursor mousePosRef={mousePosRef} />

        <SceneInteraction mousePosRef={mousePosRef} shiftRef={shiftRef} />
        <ScreenshotHandler />
        <CameraShaker />

        <EffectComposer>
          <Bloom
            luminanceThreshold={0.15}
            mipmapBlur
            intensity={2.0}
            radius={0.85}
          />
          <Vignette offset={0.3} darkness={0.65} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
