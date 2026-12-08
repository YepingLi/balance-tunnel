import { expect, it } from 'vitest';
import { GameModel } from '../src/logic/GameModel';
import { balanceDeviation, centerOffset } from '../src/logic/BalancePath';
import { Tunnel } from '../src/game/Tunnel';

it('preserves centered points and deducts points continuously when displaced', () => {
  const model = new GameModel();
  model.selectLevel(0);
  model.beginCountdown();
  model.beginPlaying();
  model.applyDeviation(1, 0);
  expect(model.score).toBe(100);
  model.applyDeviation(2, 0.5);
  expect(model.score).toBe(95);
  model.applyDeviation(100, 1);
  expect(model.score).toBe(0);
  model.pause();
  model.applyDeviation(1, 1);
  expect(model.score).toBe(0);
});

it.each([0, '0+'] as const)('finishes balance level %s at the configured duration and excludes paused time', (level) => {
  const model = new GameModel();
  model.selectLevel(level);
  model.setDuration(10);
  model.beginPlaying();
  model.pause();
  expect(model.update(1)).toBe(0);
  model.resume();
  for (let i = 0; i < 101; i++) model.update(0.1);
  expect(model.time).toBe(10);
  expect(model.reachedFinish).toBe(true);
  model.completeRun();
  expect(model.update(1)).toBe(0);
});

it('measures deviation from the moving center rather than the screen center', () => {
  const center = centerOffset(40);
  expect(Math.abs(center)).toBeGreaterThan(1);
  expect(balanceDeviation(center, 0, center)).toBe(0);
  expect(balanceDeviation(0, 0, center)).toBeGreaterThan(0);
  for (let distance = 0; distance < 10000; distance++) {
    expect(Math.abs(centerOffset(distance))).toBeLessThanOrEqual(3.05);
    expect(Math.abs(centerOffset(distance + 1) - centerOffset(distance))).toBeLessThan(0.11);
  }
});

it('bends the visible route and restores a straight tunnel on reset', () => {
  const tunnel = new Tunnel();
  tunnel.reset(Infinity, true);
  tunnel.update(0.1, 10, 0, 0.1);
  const ring = tunnel.group.children.find(child => child.type === 'Mesh' && child.position.z > 1)!;
  expect(ring.position.x).toBeCloseTo(centerOffset(1 - ring.position.z));
  tunnel.reset(500);
  expect(ring.position.x).toBe(0);
  tunnel.dispose();
});
