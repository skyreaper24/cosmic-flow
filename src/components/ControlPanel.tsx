/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useGameStore, THEMES, ThemeName } from '../store/useGameStore';
import { Camera, Trash2 } from 'lucide-react';

export function ControlPanel() {
  const myColor = useGameStore((s) => s.myColor);
  const setColor = useGameStore((s) => s.setColor);
  const particleDensity = useGameStore((s) => s.particleDensity);
  const setParticleDensity = useGameStore((s) => s.setParticleDensity);
  const forceStrength = useGameStore((s) => s.forceStrength);
  const setForceStrength = useGameStore((s) => s.setForceStrength);
  const theme = useGameStore((s) => s.theme);
  const setTheme = useGameStore((s) => s.setTheme);
  const clearForces = useGameStore((s) => s.clearForces);
  const requestScreenshot = useGameStore((s) => s.requestScreenshot);

  const currentTheme = THEMES[theme];

  return (
    <div
      className="absolute bottom-6 left-20 z-20 glass-panel p-5 animate-fade-in-up"
      style={{ width: '280px' }}
      id="control-panel"
    >
      {/* ─── Color Selection ─── */}
      <div className="mb-5">
        <label className="stat-label block mb-2.5">Particle Color</label>
        <div className="flex items-center gap-2 flex-wrap">
          {currentTheme.colors.map((color) => (
            <button
              key={color}
              className={`color-swatch ${myColor === color ? 'active' : ''}`}
              style={{ backgroundColor: color }}
              onClick={() => setColor(color)}
              aria-label={`Select color ${color}`}
            />
          ))}
          {/* Custom color picker */}
          <label className="relative ml-1 cursor-pointer block">
            <input
              type="color"
              value={myColor}
              onChange={(e) => setColor(e.target.value)}
              className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
              id="custom-color-picker"
            />
            <div className="w-7 h-7 rounded-full border-2 border-dashed border-white/20 flex items-center justify-center hover:border-white/40 transition-colors">
              <span className="text-[10px] text-white/30">+</span>
            </div>
          </label>
        </div>
        {/* Current color preview */}
        <div className="flex items-center gap-2 mt-2.5">
          <div
            className="w-3 h-3 rounded-full"
            style={{
              backgroundColor: myColor,
              boxShadow: `0 0 10px ${myColor}66`,
            }}
          />
          <span
            className="text-[0.6rem] text-white/30 uppercase tracking-widest"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {myColor}
          </span>
        </div>
      </div>

      {/* ─── Particle Density ─── */}
      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <label className="stat-label">Density</label>
          <span className="stat-value text-xs">{particleDensity}</span>
        </div>
        <input
          type="range"
          min="10"
          max="120"
          step="5"
          value={particleDensity}
          onChange={(e) => setParticleDensity(Number(e.target.value))}
          id="particle-density-slider"
        />
      </div>

      {/* ─── Force Strength ─── */}
      <div className="mb-5">
        <div className="flex justify-between items-center mb-2">
          <label className="stat-label">Force Power</label>
          <span className="stat-value text-xs">
            {forceStrength.toFixed(1)}×
          </span>
        </div>
        <input
          type="range"
          min="20"
          max="300"
          step="10"
          value={forceStrength * 100}
          onChange={(e) => setForceStrength(Number(e.target.value) / 100)}
          id="force-strength-slider"
        />
      </div>

      {/* ─── Theme Selector ─── */}
      <div className="mb-5">
        <label className="stat-label block mb-2">Theme</label>
        <div className="flex gap-1.5 flex-wrap">
          {(Object.keys(THEMES) as ThemeName[]).map((key) => (
            <button
              key={key}
              className={`theme-btn ${theme === key ? 'active' : ''}`}
              onClick={() => setTheme(key)}
              style={
                theme === key
                  ? { borderColor: THEMES[key].accent + '55', color: THEMES[key].accent }
                  : {}
              }
            >
              {THEMES[key].name}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Divider ─── */}
      <div className="w-full h-px bg-white/8 mb-4" />

      {/* ─── Action Buttons ─── */}
      <div className="flex gap-2">
        <button
          onClick={clearForces}
          className="action-btn flex-1"
          id="clear-forces-btn"
        >
          <Trash2 size={13} />
          <span>Clear</span>
        </button>
        <button
          onClick={requestScreenshot}
          className="action-btn flex-1"
          id="screenshot-btn"
        >
          <Camera size={13} />
          <span>Capture</span>
        </button>
      </div>
    </div>
  );
}
