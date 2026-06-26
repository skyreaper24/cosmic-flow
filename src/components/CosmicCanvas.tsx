/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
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
  const planeRef = useRef(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0));
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());

  useEffect(() => {
    const plane = planeRef.current;
    const raycaster = raycasterRef.current;
    const mouse = mouseRef.current;
    const domElement = gl.domElement;

    const updateMousePos = (clientX: number, clientY: number): THREE.Vector3 | null => {
      const rect = domElement.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const target = new THREE.Vector3();
      const hit = raycaster.ray.intersectPlane(plane, target);
      if (hit) {
        mousePosRef.current = target;
        return target;
      }
      return mousePosRef.current;
    };

    const handlePointerMove = (e: PointerEvent) => {
      updateMousePos(e.clientX, e.clientY);
    };

    const handlePointerDown = (e: PointerEvent) => {
      // Only handle clicks on the canvas itself
      if (e.target !== domElement) return;

      const pos = updateMousePos(e.clientX, e.clientY);
      if (!pos) return;

      if (e.button === 0) {
        addForce({ x: pos.x, y: pos.y, z: pos.z }, 'attractor');
      } else if (e.button === 2) {
        addForce({ x: pos.x, y: pos.y, z: pos.z }, 'attractor', true);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (mousePosRef.current) {
          const p = mousePosRef.current;
          addForce({ x: p.x, y: p.y, z: p.z }, 'repulsor');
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

    domElement.addEventListener('pointermove', handlePointerMove);
    domElement.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    domElement.addEventListener('contextmenu', handleContextMenu);

    return () => {
      domElement.removeEventListener('pointermove', handlePointerMove);
      domElement.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      domElement.removeEventListener('contextmenu', handleContextMenu);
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
      try {
        gl.render(scene, camera);
        const dataUrl = gl.domElement.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `cosmic-flow-${Date.now()}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (e) {
        console.warn('Screenshot failed:', e);
      }
      clearRequest();
    }
  }, [screenshotRequested, gl, scene, camera, clearRequest]);

  return null;
}

/* ─── Local Cursor (simple glowing sphere, no Trail to avoid meshline issues) ─── */
function LocalCursor({
  mousePosRef,
}: {
  mousePosRef: React.MutableRefObject<THREE.Vector3 | null>;
}) {
  const myColor = useGameStore((state) => state.myColor);
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current && mousePosRef.current) {
      meshRef.current.position.lerp(mousePosRef.current, 0.4);
      const scale = 1 + Math.sin(state.clock.elapsedTime * 6) * 0.15;
      meshRef.current.scale.set(scale, scale, scale);
    }
  });

  return (
    <group>
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.15, 24, 24]} />
        <meshBasicMaterial color={myColor} transparent opacity={0.9} />
      </mesh>
      {/* Outer glow ring */}
      <mesh ref={(ref) => {
        if (ref && meshRef.current) {
          // Sync position in useFrame instead
        }
      }}>
      </mesh>
    </group>
  );
}

/* We need a wrapper for the glow that follows the cursor */
function CursorGlow({
  mousePosRef,
}: {
  mousePosRef: React.MutableRefObject<THREE.Vector3 | null>;
}) {
  const myColor = useGameStore((state) => state.myColor);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (glowRef.current && mousePosRef.current) {
      glowRef.current.position.lerp(mousePosRef.current, 0.3);
    }
  });

  return (
    <mesh ref={glowRef}>
      <sphereGeometry args={[0.5, 24, 24]} />
      <meshBasicMaterial
        color={myColor}
        transparent
        opacity={0.12}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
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
        count={5000}
        factor={4}
        saturation={0}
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
        onCreated={({ gl }) => {
          gl.setClearColor(new THREE.Color(bg));
        }}
      >
        <color attach="background" args={[bg]} />
        <ambientLight intensity={0.2} />

        <RotatingStars />
        <Particles mousePosRef={mousePosRef} shiftRef={shiftRef} />
        <ForceFields />
        <LocalCursor mousePosRef={mousePosRef} />
        <CursorGlow mousePosRef={mousePosRef} />

        <SceneInteraction mousePosRef={mousePosRef} shiftRef={shiftRef} />
        <ScreenshotHandler />

        <EffectComposer>
          <Bloom
            luminanceThreshold={0.2}
            mipmapBlur
            intensity={1.8}
            radius={0.8}
          />
          <Vignette offset={0.3} darkness={0.6} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
