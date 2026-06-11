/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Shared mutable stats object.
 * Updated from the Three.js render loop (useFrame), read by the
 * StatsOverlay UI component on a 500ms setInterval.
 * This avoids React re-renders every frame.
 */
export const gameStats = {
  fps: 60,
  activeParticles: 0,
  forceFieldCount: 0,
  sessionStart: Date.now(),
};
