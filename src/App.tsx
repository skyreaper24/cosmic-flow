/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { CosmicCanvas } from './components/CosmicCanvas';
import { ControlPanel } from './components/ControlPanel';
import { StatsOverlay } from './components/StatsOverlay';
import { useGameStore, THEMES } from './store/useGameStore';
import { Settings, X } from 'lucide-react';

export default function App() {
  const showControls = useGameStore((state) => state.showControls);
  const toggleControls = useGameStore((state) => state.toggleControls);
  const theme = useGameStore((state) => state.theme);
  const myColor = useGameStore((state) => state.myColor);
  const [showTutorial, setShowTutorial] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowTutorial(false), 8000);
    return () => clearTimeout(timer);
  }, []);

  const accent = THEMES[theme].accent;

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-black text-white"
      style={{ fontFamily: "'Outfit', sans-serif" }}
    >
      <CosmicCanvas />

      {/* ─── Title ─── */}
      <div className="absolute top-0 left-0 p-6 pointer-events-none z-10">
        <h1
          className="text-4xl font-bold tracking-tight"
          style={{
            background: `linear-gradient(135deg, ${accent}, ${myColor})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 0 24px rgba(255,255,255,0.08))',
          }}
        >
          Cosmic Flow
        </h1>
        <p className="text-[0.65rem] mt-1 text-white/25 tracking-[0.2em] uppercase font-light">
          Interactive Particle Art
        </p>
      </div>

      {/* ─── Stats Overlay ─── */}
      <StatsOverlay />

      {/* ─── Tutorial Toast ─── */}
      {showTutorial && (
        <div
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 glass-panel px-5 py-3"
          style={{
            animation:
              'fade-in-up 0.5s cubic-bezier(0.16,1,0.3,1), fade-out 1s ease-out 6s forwards',
          }}
        >
          <div className="flex items-center gap-4 text-[0.7rem] text-white/50 flex-wrap justify-center">
            <span>
              <span className="text-white/80 font-medium">Move</span> to spawn
            </span>
            <span className="w-px h-3 bg-white/15 hidden sm:block" />
            <span>
              <span className="text-white/80 font-medium">Click</span>{' '}
              attractor
            </span>
            <span className="w-px h-3 bg-white/15 hidden sm:block" />
            <span>
              <span className="text-white/80 font-medium">Space</span>{' '}
              repulsor
            </span>
            <span className="w-px h-3 bg-white/15 hidden sm:block" />
            <span>
              <span className="text-white/80 font-medium">Right-click</span>{' '}
              gravity well
            </span>
            <span className="w-px h-3 bg-white/15 hidden sm:block" />
            <span>
              <span className="text-white/80 font-medium">Shift</span> burst
            </span>
          </div>
        </div>
      )}

      {/* ─── Control Panel Toggle ─── */}
      <button
        onClick={toggleControls}
        className="absolute bottom-6 left-6 z-20 glass-panel p-3 cursor-pointer transition-all duration-200 hover:bg-white/8"
        style={{ borderRadius: '14px' }}
        id="toggle-controls-btn"
      >
        {showControls ? (
          <X size={16} className="text-white/50" />
        ) : (
          <Settings size={16} className="text-white/50" />
        )}
      </button>

      {/* ─── Control Panel ─── */}
      {showControls && <ControlPanel />}
    </div>
  );
}
