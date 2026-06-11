/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore, THEMES } from '../store/useGameStore';
import { computeCurl } from '../utils/curlNoise';
import { gameStats } from '../utils/gameStats';

const MAX_PARTICLES = 30000;
const PARTICLE_LIFETIME = 4.0;

interface Particle {
  active: boolean;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  color: THREE.Color;
  baseColor: THREE.Color;
  life: number;
}

export function Particles({
  mousePosRef,
  shiftRef,
}: {
  mousePosRef: React.MutableRefObject<THREE.Vector3 | null>;
  shiftRef: React.MutableRefObject<boolean>;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  // Soft radial gradient texture for particles
  const particleTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.12, 'rgba(255,255,255,0.9)');
    gradient.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    gradient.addColorStop(0.65, 'rgba(255,255,255,0.08)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }, []);

  // Initialize instance colors
  React.useEffect(() => {
    if (meshRef.current) {
      const color = new THREE.Color();
      for (let i = 0; i < MAX_PARTICLES; i++) {
        meshRef.current.setColorAt(i, color);
      }
      if (meshRef.current.instanceColor) {
        meshRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, []);

  const myColor = useGameStore((state) => state.myColor);
  const forceFields = useGameStore((state) => state.forceFields);
  const particleDensity = useGameStore((state) => state.particleDensity);
  const forceStrength = useGameStore((state) => state.forceStrength);
  const theme = useGameStore((state) => state.theme);
  const themeConfig = THEMES[theme];

  const particles = useMemo(() => {
    const arr: Particle[] = [];
    for (let i = 0; i < MAX_PARTICLES; i++) {
      arr.push({
        active: false,
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        color: new THREE.Color(),
        baseColor: new THREE.Color(),
        life: 0,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const spawnIndex = useRef(0);
  const fpsFrames = useRef(0);
  const fpsTime = useRef(performance.now());

  const spawnParticle = (
    pos: THREE.Vector3,
    colorHex: string,
    spread = 1.5
  ) => {
    const p = particles[spawnIndex.current];
    p.active = true;
    p.position.copy(pos);
    p.position.x += (Math.random() - 0.5) * spread;
    p.position.y += (Math.random() - 0.5) * spread;
    p.position.z += (Math.random() - 0.5) * spread;

    const velSpread = spread > 2 ? 4.0 : 2.0;
    p.velocity.set(
      (Math.random() - 0.5) * velSpread,
      (Math.random() - 0.5) * velSpread,
      (Math.random() - 0.5) * velSpread
    );
    p.color.set(colorHex);
    p.baseColor.set(colorHex);
    p.life = PARTICLE_LIFETIME * (0.7 + Math.random() * 0.6);

    spawnIndex.current = (spawnIndex.current + 1) % MAX_PARTICLES;
  };

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    // ── FPS tracking ──
    fpsFrames.current++;
    const now = performance.now();
    if (now - fpsTime.current >= 500) {
      gameStats.fps = Math.round(
        fpsFrames.current / ((now - fpsTime.current) / 1000)
      );
      fpsFrames.current = 0;
      fpsTime.current = now;
    }

    // ── Spawn particles at cursor ──
    if (mousePosRef.current) {
      const isBurst = shiftRef.current;
      const count = isBurst ? particleDensity * 4 : particleDensity;
      const spread = isBurst ? 4.0 : 1.5;

      for (let i = 0; i < count; i++) {
        // 30% chance to use a random theme color for visual variety
        const useVariety = Math.random() < 0.3;
        const color = useVariety
          ? themeConfig.colors[
              Math.floor(Math.random() * themeConfig.colors.length)
            ]
          : myColor;
        spawnParticle(mousePosRef.current, color, spread);
      }
    }

    // ── Physics simulation ──
    const forces = Object.values(forceFields);
    const up = new THREE.Vector3(0, 1, 0);
    const quaternion = new THREE.Quaternion();
    const emberColor = new THREE.Color(themeConfig.emberColor);
    const whiteColor = new THREE.Color('#ffffff');

    let activeCount = 0;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) {
        dummy.position.set(0, 0, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i, dummy.matrix);
        continue;
      }

      activeCount++;
      p.life -= delta;
      if (p.life <= 0) {
        p.active = false;
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i, dummy.matrix);
        continue;
      }

      // Curl noise with slow time drift
      const t = state.clock.elapsedTime * 0.08;
      const curl = computeCurl(
        p.position.x * 0.3 + t,
        p.position.y * 0.3,
        p.position.z * 0.3
      );
      p.velocity.add(curl.multiplyScalar(delta * 5.0));

      // Force field interaction
      for (const force of forces) {
        const fPos = new THREE.Vector3(
          force.position.x,
          force.position.y,
          force.position.z
        );
        const dir = new THREE.Vector3().subVectors(fPos, p.position);
        const distSq = dir.lengthSq();

        if (distSq > 0.1 && distSq < 500) {
          dir.normalize();
          const baseStr =
            (force.permanent ? 150.0 : 100.0) * forceStrength;
          const strength = baseStr / distSq;
          if (force.type === 'attractor') {
            p.velocity.add(dir.multiplyScalar(strength * delta));
            // Color brightening near attractors
            if (distSq < 12) {
              p.baseColor.lerp(whiteColor, 0.025);
            }
          } else {
            p.velocity.sub(dir.multiplyScalar(strength * delta));
          }
        }
      }

      // Damping
      p.velocity.multiplyScalar(0.96);
      p.position.addScaledVector(p.velocity, delta);

      // Color fade to ember as life decreases
      const lifeRatio = p.life / PARTICLE_LIFETIME;
      p.color.copy(p.baseColor);
      p.color.lerp(emberColor, Math.pow(1 - lifeRatio, 2.5));

      // Transform update
      dummy.position.copy(p.position);

      const speed = p.velocity.length();
      const scale = lifeRatio * 0.08;
      const stretch = Math.min(4, Math.max(1, speed * 0.1));

      dummy.scale.set(scale, scale, scale * stretch);

      // Orient along velocity
      if (speed > 0.01) {
        const velDir = p.velocity.clone().normalize();
        quaternion.setFromUnitVectors(up, velDir);
        dummy.quaternion.copy(quaternion);
      }

      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
      meshRef.current.setColorAt(i, p.color);
    }

    // Update shared stats
    gameStats.activeParticles = activeCount;
    gameStats.forceFieldCount = forces.length;

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_PARTICLES]}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshBasicMaterial
        map={particleTexture}
        transparent
        opacity={0.85}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </instancedMesh>
  );
}
