/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';

/* ─── Attractor ─── */
function Attractor({
  position,
  color,
  permanent,
}: {
  position: THREE.Vector3;
  color: string;
  permanent?: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const mountedAt = useRef(Date.now());

  useFrame((state) => {
    if (!meshRef.current) return;
    const age = (Date.now() - mountedAt.current) / 1000;
    let lifeScale = 1;

    if (permanent) {
      lifeScale = Math.min(1, age / 0.5);
    } else {
      if (age < 0.5) lifeScale = age / 0.5;
      else if (age > 9.5) lifeScale = Math.max(0, (10 - age) / 0.5);
    }

    const pulse = permanent
      ? 1 + Math.sin(state.clock.elapsedTime * 2) * 0.12
      : 1 + Math.sin(state.clock.elapsedTime * 5) * 0.1;
    const scale = pulse * lifeScale;
    meshRef.current.scale.set(scale, scale, scale);
  });

  return (
    <mesh position={position} ref={meshRef}>
      <sphereGeometry args={[permanent ? 1.5 : 1.2, 32, 32]} />
      <meshPhysicalMaterial
        transmission={1}
        ior={1.5}
        thickness={2}
        roughness={0}
        color={color || '#ffffff'}
      />
      {/* Inner core */}
      <mesh>
        <sphereGeometry args={[permanent ? 0.35 : 0.2, 16, 16]} />
        <meshBasicMaterial color={color || '#ffffff'} />
      </mesh>
    </mesh>
  );
}

/* ─── Repulsor ─── */
function Repulsor({
  position,
  color,
}: {
  position: THREE.Vector3;
  color: string;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const mountedAt = useRef(Date.now());

  useFrame((state) => {
    if (!groupRef.current) return;

    const age = (Date.now() - mountedAt.current) / 1000;
    let lifeScale = 1;
    if (age < 0.5) lifeScale = age / 0.5;
    else if (age > 9.5) lifeScale = Math.max(0, (10 - age) / 0.5);

    const time = state.clock.elapsedTime * 0.8;
    const children = groupRef.current.children;

    for (let i = 0; i < children.length; i++) {
      const child = children[i] as THREE.Mesh;
      if (i < 3) {
        // Expanding rings
        const phase = (time + i * 0.33) % 1;
        const scale = (0.2 + phase * 3.3) * lifeScale;
        child.scale.set(scale, scale, scale);
        const mat = child.material;
        if (mat && 'opacity' in mat) {
          (mat as THREE.MeshBasicMaterial).opacity =
            Math.sin(phase * Math.PI) * 0.4 * lifeScale;
        }
      } else {
        // Core spheres
        child.scale.set(lifeScale, lifeScale, lifeScale);
      }
    }
  });

  return (
    <group position={position} ref={groupRef}>
      {[0, 1, 2].map((i) => (
        <mesh key={i}>
          <ringGeometry args={[0.8, 1.0, 32]} />
          <meshBasicMaterial
            color={color || '#ff3333'}
            side={THREE.DoubleSide}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
      {/* Inner core */}
      <mesh>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshBasicMaterial color={color || '#ff3333'} />
      </mesh>
      {/* Outer glow */}
      <mesh>
        <sphereGeometry args={[0.5, 16, 16]} />
        <meshBasicMaterial
          color={color || '#ff3333'}
          transparent
          opacity={0.1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/* ─── ForceFields Container ─── */
export function ForceFields() {
  const forceFields = useGameStore((state) => state.forceFields);

  return (
    <>
      {Object.values(forceFields).map((force) => {
        const pos = new THREE.Vector3(
          force.position.x,
          force.position.y,
          force.position.z
        );
        return force.type === 'attractor' ? (
          <Attractor
            key={force.id}
            position={pos}
            color={force.color}
            permanent={force.permanent}
          />
        ) : (
          <Repulsor key={force.id} position={pos} color={force.color} />
        );
      })}
    </>
  );
}
