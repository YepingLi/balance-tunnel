import { afterEach, describe, expect, it } from 'vitest';
import { CONFIG } from '../src/app/Config';
import { Player } from '../src/game/Player';

describe('player movement modes', () => {
  const players: Player[] = [];
  const createPlayer = (): Player => {
    const player = new Player();
    players.push(player);
    return player;
  };

  afterEach(() => {
    players.forEach((player) => player.dispose());
    players.length = 0;
  });

  it('ignores vertical tilt without reducing horizontal reach in Level 1', () => {
    const flat = createPlayer();
    const tilted = createPlayer();
    flat.reset('horizontal');
    tilted.reset('horizontal');

    for (let frame = 0; frame < 120; frame++) {
      flat.update(1 / 60, { x: 1, y: 0 }, 0, frame / 60);
      tilted.update(1 / 60, { x: 1, y: 1 }, 0, frame / 60);
    }

    expect(tilted.position.x).toBeCloseTo(CONFIG.player.maxRadius, 4);
    expect(tilted.position.x).toBe(flat.position.x);
    expect(tilted.position.y).toBe(0);
    expect(tilted.group.position.y).toBe(0);
    expect(tilted.group.rotation.x).toBe(0);
  });

  it('retains both movement axes and the circular boundary in Level 2', () => {
    const player = createPlayer();
    player.reset('free');
    for (let frame = 0; frame < 120; frame++) player.update(1 / 60, { x: 1, y: 1 }, 0, frame / 60);

    expect(player.position.x).toBeGreaterThan(0);
    expect(player.position.y).toBeGreaterThan(0);
    expect(player.position.length()).toBeCloseTo(CONFIG.player.maxRadius, 4);
  });

  it('clears the previous level position and rotation when switching modes', () => {
    const player = createPlayer();
    player.update(0.1, { x: -0.5, y: 0.8 }, 0, 0);
    expect(player.position.y).toBeGreaterThan(0);

    player.reset('horizontal');
    expect(player.position.toArray()).toEqual([0, 0]);
    expect(player.group.rotation.x).toBe(0);
    expect(player.group.rotation.z).toBe(0);
    player.update(0.1, { x: -0.5, y: -1 }, 0, 0);
    expect(player.position.x).toBeLessThan(0);
    expect(player.position.y).toBe(0);
  });
});
