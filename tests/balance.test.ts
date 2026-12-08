import { expect, it } from 'vitest';
import { GameModel } from '../src/logic/GameModel';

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

it('finishes at the configured duration and excludes paused time', () => {
  const model = new GameModel();
  model.selectLevel(0);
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
