/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { gameStats } from '../utils/gameStats';

export function StatsOverlay() {
  const [stats, setStats] = useState({ fps: 60, particles: 0, forces: 0 });
  const [sessionTime, setSessionTime] = useState('0:00');

  useEffect(() => {
    const interval = setInterval(() => {
      setStats({
        fps: gameStats.fps,
        particles: gameStats.activeParticles,
        forces: gameStats.forceFieldCount,
      });

      const elapsed = Math.floor(
        (Date.now() - gameStats.sessionStart) / 1000
      );
      const mins = Math.floor(elapsed / 60);
      const secs = elapsed % 60;
      setSessionTime(`${mins}:${secs.toString().padStart(2, '0')}`);
    }, 500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="absolute top-6 right-6 z-10 glass-panel px-4 py-3"
      id="stats-overlay"
    >
      <div className="flex items-center gap-4">
        <div className="text-center">
          <div className="stat-value">{stats.fps}</div>
          <div className="stat-label">FPS</div>
        </div>
        <div className="w-px h-7 bg-white/8" />
        <div className="text-center">
          <div className="stat-value">
            {stats.particles > 999
              ? `${(stats.particles / 1000).toFixed(1)}k`
              : stats.particles}
          </div>
          <div className="stat-label">Particles</div>
        </div>
        <div className="w-px h-7 bg-white/8" />
        <div className="text-center">
          <div className="stat-value">{stats.forces}</div>
          <div className="stat-label">Forces</div>
        </div>
        <div className="w-px h-7 bg-white/8" />
        <div className="text-center">
          <div className="stat-value">{sessionTime}</div>
          <div className="stat-label">Time</div>
        </div>
      </div>
    </div>
  );
}
