import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SpawnManager } from '../src/game/SpawnManager';

describe('level spawning', () => {
  let spawns: SpawnManager;

  beforeEach(() => {
    vi.stubGlobal('document', {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({ clearRect() {}, strokeText() {}, fillText() {} }),
      }),
    });
    spawns = new SpawnManager();
  });

  afterEach(() => {
    spawns.dispose();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('places spawned rewards and obstacles on the horizontal route', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.25);
    spawns.reset('horizontal');
    spawns.update(1, 0, 1, 500);
    random.mockReturnValue(0.8);
    spawns.update(2, 0, 3, 500);

    const objects = spawns.group.children.filter((object) => object.visible);
    expect(objects.length).toBeGreaterThanOrEqual(4);
    expect(objects.some((object) => object.position.x < 0)).toBe(true);
    expect(objects.some((object) => object.position.x > 0)).toBe(true);
    expect(objects.every((object) => object.position.y === 0)).toBe(true);
  });

  it('does not place new balls or randomly deeper obstacles beyond the finish', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    spawns.reset();
    spawns.update(2, 0, 2, 95);

    const objects = spawns.group.children.filter((object) => object.visible);
    expect(objects).toHaveLength(2);
    expect(objects.every((object) => object.position.z >= -95)).toBe(true);

    spawns.update(5, 0, 7, 91);
    expect(spawns.group.children.filter((object) => object.visible)).toHaveLength(2);
  });

  it('continues moving existing objects after new spawning stops near the finish', () => {
    spawns.reset('horizontal');
    spawns.update(0, 0, 0, 500);
    const ball = spawns.group.children.find((object) => object.visible)!;
    const previousZ = ball.position.z;

    spawns.update(2, 10, 2, 10);

    expect(ball.position.z).toBe(previousZ + 20);
    expect(spawns.group.children.filter((object) => object.visible)).toHaveLength(1);
    spawns.reset('free');
    expect(spawns.group.children.every((object) => !object.visible)).toBe(true);
  });
});
