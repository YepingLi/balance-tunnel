import { CONFIG } from '../app/Config';

// A fixed world-space path: distant bends arrive at the player as travel advances.
export function centerOffset(distance: number): number {
  return 2.4 * Math.sin(distance / 36) + 0.65 * Math.sin(distance / 17);
}

export function balanceDeviation(x: number, y: number, center: number): number {
  const radius = Math.hypot(x - center, y) / CONFIG.player.maxRadius;
  return Math.max(0, Math.min(1, (radius - 0.1) / 0.9));
}
