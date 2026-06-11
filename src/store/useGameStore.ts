/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { create } from 'zustand';

export type Vector3 = { x: number; y: number; z: number };
export type ThemeName = 'nebula' | 'aurora' | 'solar' | 'ocean';

export interface ForceField {
  id: string;
  position: Vector3;
  type: 'attractor' | 'repulsor';
  createdAt: number;
  color: string;
  permanent?: boolean;
}

export interface ThemeConfig {
  name: string;
  colors: string[];
  background: string;
  accent: string;
  emberColor: string;
}

export const THEMES: Record<ThemeName, ThemeConfig> = {
  nebula: {
    name: 'Nebula',
    colors: ['#FF3366', '#33CCFF', '#CC33FF', '#FF9933', '#FF6699', '#66CCFF'],
    background: '#050510',
    accent: '#CC33FF',
    emberColor: '#ff3300',
  },
  aurora: {
    name: 'Aurora',
    colors: ['#00FF88', '#00CCFF', '#0088FF', '#33FF99', '#66FFBB', '#00FFCC'],
    background: '#020A10',
    accent: '#00FF88',
    emberColor: '#00aa44',
  },
  solar: {
    name: 'Solar Flare',
    colors: ['#FF6600', '#FFCC00', '#FF3300', '#FFE066', '#FF9933', '#FFAA00'],
    background: '#0A0500',
    accent: '#FF6600',
    emberColor: '#ff2200',
  },
  ocean: {
    name: 'Deep Ocean',
    colors: ['#0066FF', '#00CCCC', '#3366FF', '#66FFCC', '#0099FF', '#33CCFF'],
    background: '#000510',
    accent: '#00CCCC',
    emberColor: '#003366',
  },
};

interface GameState {
  myColor: string;
  particleDensity: number;
  forceStrength: number;
  theme: ThemeName;
  forceFields: Record<string, ForceField>;
  showControls: boolean;
  screenshotRequested: boolean;

  setColor: (color: string) => void;
  setParticleDensity: (density: number) => void;
  setForceStrength: (strength: number) => void;
  setTheme: (theme: ThemeName) => void;
  addForce: (position: Vector3, type: 'attractor' | 'repulsor', permanent?: boolean) => void;
  clearForces: () => void;
  toggleControls: () => void;
  requestScreenshot: () => void;
  clearScreenshotRequest: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  myColor: '#FF3366',
  particleDensity: 60,
  forceStrength: 1.0,
  theme: 'nebula',
  forceFields: {},
  showControls: true,
  screenshotRequested: false,

  setColor: (color) => set({ myColor: color }),

  setParticleDensity: (density) =>
    set({ particleDensity: Math.max(10, Math.min(120, density)) }),

  setForceStrength: (strength) =>
    set({ forceStrength: Math.max(0.2, Math.min(3.0, strength)) }),

  setTheme: (theme) => {
    const config = THEMES[theme];
    set({ theme, myColor: config.colors[0] });
  },

  addForce: (position, type, permanent = false) => {
    const id = crypto.randomUUID();
    const { myColor } = get();
    const force: ForceField = {
      id,
      position,
      type,
      createdAt: Date.now(),
      color: myColor,
      permanent,
    };

    set((state) => ({
      forceFields: { ...state.forceFields, [id]: force },
    }));

    // Auto-remove non-permanent forces after 10 seconds
    if (!permanent) {
      setTimeout(() => {
        set((state) => {
          const newForces = { ...state.forceFields };
          delete newForces[id];
          return { forceFields: newForces };
        });
      }, 10000);
    }
  },

  clearForces: () => set({ forceFields: {} }),

  toggleControls: () =>
    set((state) => ({ showControls: !state.showControls })),

  requestScreenshot: () => set({ screenshotRequested: true }),

  clearScreenshotRequest: () => set({ screenshotRequested: false }),
}));
