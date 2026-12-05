import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/app/Config';
import { bonusPoint, isCenterSafe, obstacleInterval, obstaclePoint, separated } from '../src/logic/SpawnRules';

describe('spawn rules', () => {
  it('keeps every obstacle outside the guaranteed center route', () => {
    for (let i = 0; i <= 100; i++) {
      const point = obstaclePoint(() => i / 100);
      expect(isCenterSafe(point)).toBe(true);
    }
  });

  it('places ten-point balls farther out than five-point balls', () => {
    const five = bonusPoint(5, () => 0);
    const ten = bonusPoint(10, () => 0);
    expect(Math.hypot(ten.x, ten.y)).toBeGreaterThan(Math.hypot(five.x, five.y));
  });

  it('makes horizontal bonuses and obstacles reachable on either side of the center', () => {
    for (let i = 0; i <= 100; i++) {
      const random = () => i / 100;
      const five = bonusPoint(5, random, 'horizontal');
      const ten = bonusPoint(10, random, 'horizontal');
      const obstacle = obstaclePoint(random, 'horizontal');
      expect(five.y).toBe(0);
      expect(ten.y).toBe(0);
      expect(obstacle.y).toBe(0);
      expect(Math.abs(five.x)).toBeGreaterThanOrEqual(2.15);
      expect(Math.abs(five.x)).toBeLessThanOrEqual(3.35);
      expect(Math.abs(ten.x)).toBeGreaterThanOrEqual(3.55);
      expect(Math.abs(ten.x)).toBeLessThanOrEqual(CONFIG.player.maxRadius);
      expect(Math.abs(obstacle.x)).toBeLessThanOrEqual(CONFIG.player.maxRadius);
      expect(isCenterSafe(obstacle)).toBe(true);
    }
    expect(bonusPoint(5, () => 0, 'horizontal').x).toBeLessThan(0);
    expect(bonusPoint(5, () => 1, 'horizontal').x).toBeGreaterThan(0);
  });

  it('preserves bonus and obstacle positions away from the horizontal line in free mode', () => {
    expect(bonusPoint(5, () => 0.25, 'free').y).toBeGreaterThan(0);
    expect(obstaclePoint(() => 0.25, 'free').y).toBeGreaterThan(0);
  });

  it('detects separation and caps obstacle density', () => {
    expect(separated({ x: 0, y: 0 }, { x: 2, y: 0 })).toBe(true);
    expect(separated({ x: 0, y: 0 }, { x: 0.2, y: 0.1 })).toBe(false);
    expect(obstacleInterval(0)).toBe(CONFIG.spawn.obstacleStartInterval);
    expect(obstacleInterval(10_000)).toBe(CONFIG.spawn.obstacleMinInterval);
  });
});
