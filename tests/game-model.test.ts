import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/app/Config';
import { GameState } from '../src/app/GameState';
import { GameModel, speedAtTime } from '../src/logic/GameModel';

describe('GameModel', () => {
  it('tracks score, active time and integrated distance only while playing', () => {
    const model = new GameModel();
    model.beginCountdown();
    model.update(1);
    expect(model.time).toBe(0);
    model.beginPlaying();
    model.update(0.1);
    model.addScore(5);
    expect(model.score).toBe(5);
    expect(model.time).toBeCloseTo(0.1);
    expect(model.distance).toBeGreaterThan(0);
    const frozen = model.distance;
    model.pause();
    model.update(1);
    model.addScore(10);
    expect(model.distance).toBe(frozen);
    expect(model.score).toBe(5);
  });

  it('caps frame deltas and speed at the configured maximum', () => {
    const model = new GameModel();
    model.beginPlaying();
    model.update(5);
    expect(model.time).toBeCloseTo(0.1);
    expect(speedAtTime(1_000)).toBe(CONFIG.speed.max);
    expect(speedAtTime(-10)).toBe(CONFIG.speed.start);
  });

  it('updates high score once and ends safely on repeat calls', () => {
    const model = new GameModel(4);
    model.beginPlaying();
    model.addScore(5);
    expect(model.endRun()).toBe(true);
    expect(model.highScore).toBe(5);
    expect(model.state).toBe(GameState.GameOver);
    expect(model.endRun()).toBe(false);
  });

  it('resets a run without erasing the high score', () => {
    const model = new GameModel(25);
    model.beginPlaying();
    model.addScore(10);
    model.beginCountdown();
    expect(model.score).toBe(0);
    expect(model.distance).toBe(0);
    expect(model.highScore).toBe(25);
  });

  it('starts with the 500m horizontal level and switches to the 800m free-movement level', () => {
    const model = new GameModel();
    expect(model.level.id).toBe(1);
    expect(model.level.movement).toBe('horizontal');
    expect(model.level.length).toBe(500);
    expect(model.distanceRemaining).toBe(500);
    expect(model.reachedFinish).toBe(false);

    model.selectLevel(2);
    expect(model.level.id).toBe(2);
    expect(model.level.movement).toBe('free');
    expect(model.level.length).toBe(800);
    expect(model.distanceRemaining).toBe(800);
  });

  it('clears the previous run when selecting a level and preserves the high score', () => {
    const model = new GameModel(25);
    model.beginPlaying();
    model.update(0.1);
    model.addScore(10);
    model.endRun();

    model.selectLevel(2);

    expect(model.state).toBe(GameState.Start);
    expect(model.score).toBe(0);
    expect(model.time).toBe(0);
    expect(model.distance).toBe(0);
    expect(model.speed).toBe(CONFIG.speed.start);
    expect(model.distanceRemaining).toBe(800);
    expect(model.highScore).toBe(25);
  });

  it('returns only the time needed for the final movement step and freezes at the finish', () => {
    const model = new GameModel();
    model.beginPlaying();
    model.time = 10;
    model.distance = model.level.length - 0.4;

    const activeDelta = model.update(0.1);

    expect(activeDelta).toBeGreaterThan(0);
    expect(activeDelta).toBeLessThan(0.1);
    expect(activeDelta * model.speed).toBeCloseTo(0.4);
    expect(model.time).toBeCloseTo(10 + activeDelta);
    expect(model.distance).toBe(model.level.length);
    expect(model.distanceRemaining).toBe(0);
    expect(model.reachedFinish).toBe(true);

    const timeAtFinish = model.time;
    const speedAtFinish = model.speed;
    expect(model.update(0.1)).toBe(0);
    expect(model.update(1)).toBe(0);
    expect(model.time).toBe(timeAtFinish);
    expect(model.speed).toBe(speedAtFinish);
    expect(model.distance).toBe(model.level.length);
  });

  it.each([1, 2] as const)('reaches the finite endpoint of Level %i during ordinary play', (levelId) => {
    const model = new GameModel();
    model.selectLevel(levelId);
    model.beginPlaying();
    let frame = 0;
    while (!model.reachedFinish && frame++ < 2_000) model.update(0.1);

    expect(model.reachedFinish).toBe(true);
    expect(model.distance).toBe(levelId === 1 ? 500 : 800);
    expect(model.time).toBeGreaterThan(0);
    expect(model.time).toBeLessThan(100);
    model.completeRun();
    expect(model.state).toBe(GameState.LevelComplete);
  });

  it('requires a playing run at the endpoint to complete and saves a new best only once', () => {
    const model = new GameModel(4);
    model.beginPlaying();
    model.addScore(5);
    expect(model.completeRun()).toBe(false);
    expect(model.state).toBe(GameState.Playing);
    expect(model.highScore).toBe(4);

    model.distance = model.level.length;
    model.pause();
    expect(model.completeRun()).toBe(false);
    expect(model.state).toBe(GameState.Paused);
    expect(model.highScore).toBe(4);
    model.resume();

    expect(model.completeRun()).toBe(true);
    expect(model.state).toBe(GameState.LevelComplete);
    expect(model.highScore).toBe(5);
    expect(model.completeRun()).toBe(false);
    expect(model.endRun()).toBe(false);
    model.addScore(10);
    expect(model.score).toBe(5);
    expect(model.highScore).toBe(5);
    expect(model.update(0.1)).toBe(0);
    expect(model.state).toBe(GameState.LevelComplete);
  });

  it('does not move or finish during the countdown', () => {
    const model = new GameModel(25);
    model.beginCountdown();
    model.distance = model.level.length;

    expect(model.update(0.1)).toBe(0);
    expect(model.completeRun()).toBe(false);
    expect(model.state).toBe(GameState.Countdown);
    expect(model.time).toBe(0);
    expect(model.highScore).toBe(25);
  });

  it('completes without a new best and replays the selected level from the beginning', () => {
    const model = new GameModel(25);
    model.selectLevel(2);
    model.beginPlaying();
    model.addScore(10);
    model.update(0.1);
    model.distance = model.level.length;

    expect(model.completeRun()).toBe(false);
    expect(model.state).toBe(GameState.LevelComplete);
    expect(model.highScore).toBe(25);

    model.beginCountdown();
    expect(model.state).toBe(GameState.Countdown);
    expect(model.level.id).toBe(2);
    expect(model.level.movement).toBe('free');
    expect(model.distanceRemaining).toBe(800);
    expect(model.reachedFinish).toBe(false);
    expect(model.score).toBe(0);
    expect(model.time).toBe(0);
    expect(model.highScore).toBe(25);
    model.beginPlaying();
    expect(model.update(0.1)).toBeCloseTo(0.1);
    expect(model.distance).toBeGreaterThan(0);
  });
});
