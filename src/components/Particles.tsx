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

const MAX_PARTICLES = 25000;
const PARTICLE_LIFETIME = 3.5;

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

  // Soft radial gradient texture
  const particleTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.2, 'rgba(255,255,255,0.8)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,0.2)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }, []);

  // Initialize instance colors once
  React.useEffect(() => {
    if (meshRef.current) {
      const color = new THREE.Color(0, 0, 0);
      for (let i = 0; i < MAX_PARTICLES; i++) {
        meshRef.current.setColorAt(i, color);
      }
      if (meshRef.current.instanceColor) {
        meshRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, []);

  // Read store values
  const myColor = useGameStore((s) => s.myColor);
  const forceFields = useGameStore((s) => s.forceFields);
  const particleDensity = useGameStore((s) => s.particleDensity);
  const forceStrength = useGameStore((s) => s.forceStrength);
  const theme = useGameStore((s) => s.theme);

  // Particle pool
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

  // Reusable vectors to avoid GC pressure
  const _fPos = useMemo(() => new THREE.Vector3(), []);
  const _dir = useMemo(() => new THREE.Vector3(), []);
  const _up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const _quat = useMemo(() => new THREE.Quaternion(), []);

  const spawnParticle = (pos: THREE.Vector3, colorHex: string, spread: number) => {
    const p = particles[spawnIndex.current];
    p.active = true;
    p.position.set(
      pos.x + (Math.random() - 0.5) * spread,
      pos.y + (Math.random() - 0.5) * spread,
      pos.z + (Math.random() - 0.5) * spread
    );
    const velScale = spread > 2 ? 3.5 : 2.0;
    p.velocity.set(
      (Math.random() - 0.5) * velScale,
      (Math.random() - 0.5) * velScale,
      (Math.random() - 0.5) * velScale
    );
    p.color.set(colorHex);
    p.baseColor.set(colorHex);
    p.life = PARTICLE_LIFETIME * (0.7 + Math.random() * 0.6);

    spawnIndex.current = (spawnIndex.current + 1) % MAX_PARTICLES;
  };

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    // Clamp delta to prevent huge jumps on tab switch
    const dt = Math.min(delta, 0.05);

    // FPS tracking
    fpsFrames.current++;
    const now = performance.now();
    if (now - fpsTime.current >= 500) {
      gameStats.fps = Math.round(fpsFrames.current / ((now - fpsTime.current) / 1000));
      fpsFrames.current = 0;
      fpsTime.current = now;
    }

    // Spawn at cursor
    const themeConfig = THEMES[theme];
    if (mousePosRef.current) {
      const isBurst = shiftRef.current;
      const count = isBurst ? Math.min(particleDensity * 3, 200) : particleDensity;
      const spread = isBurst ? 3.5 : 1.2;

      for (let i = 0; i < count; i++) {
        const useVariety = Math.random() < 0.25;
        const col = useVariety
          ? themeConfig.colors[Math.floor(Math.random() * themeConfig.colors.length)]
          : myColor;
        spawnParticle(mousePosRef.current, col, spread);
      }
    }

    // Physics
    const forces = Object.values(forceFields);
    const emberColor = new THREE.Color(themeConfig.emberColor);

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
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i, dummy.matrix);
        continue;
      }

      // Curl noise
      const t = state.clock.elapsedTime * 0.08;
      const curl = computeCurl(
        p.position.x * 0.3 + t,
        p.position.y * 0.3,
        p.position.z * 0.3
      );
      p.velocity.x += curl.x * dt * 5.0;
      p.velocity.y += curl.y * dt * 5.0;
      p.velocity.z += curl.z * dt * 5.0;

      // Force fields
      for (let f = 0; f < forces.length; f++) {
        const force = forces[f];
        _fPos.set(force.position.x, force.position.y, force.position.z);
        _dir.subVectors(_fPos, p.position);
        const distSq = _dir.lengthSq();

        if (distSq > 0.1 && distSq < 400) {
          _dir.normalize();
          const baseStr = (force.permanent ? 150.0 : 100.0) * forceStrength;
          const strength = baseStr / distSq;
          if (force.type === 'attractor') {
            p.velocity.x += _dir.x * strength * dt;
            p.velocity.y += _dir.y * strength * dt;
            p.velocity.z += _dir.z * strength * dt;
          } else {
            p.velocity.x -= _dir.x * strength * dt;
            p.velocity.y -= _dir.y * strength * dt;
            p.velocity.z -= _dir.z * strength * dt;
          }
        }
      }

      // Damping & integration
      p.velocity.multiplyScalar(0.96);
      p.position.x += p.velocity.x * dt;
      p.position.y += p.velocity.y * dt;
      p.position.z += p.velocity.z * dt;

      // Color fade
      const lifeRatio = p.life / PARTICLE_LIFETIME;
      p.color.copy(p.baseColor);
      p.color.lerp(emberColor, Math.pow(1 - lifeRatio, 2.5));

      // Transform
      dummy.position.copy(p.position);
      const speed = p.velocity.length();
      const scale = lifeRatio * 0.08;
      const stretch = Math.min(3, Math.max(1, speed * 0.08));
      dummy.scale.set(scale, scale, scale * stretch);

      if (speed > 0.01) {
        _dir.copy(p.velocity).normalize();
        _quat.setFromUnitVectors(_up, _dir);
        dummy.quaternion.copy(_quat);
      }

      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
      meshRef.current.setColorAt(i, p.color);
    }

    gameStats.activeParticles = activeCount;
    gameStats.forceFieldCount = forces.length;

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_PARTICLES]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial
        map={particleTexture}
        transparent
        opacity={0.8}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </instancedMesh>
  );
}
