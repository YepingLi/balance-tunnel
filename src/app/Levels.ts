export type LevelId = 1 | 2;
export type MovementMode = 'horizontal' | 'free';

export interface LevelConfig {
  readonly id: LevelId;
  readonly name: string;
  readonly movement: MovementMode;
  readonly length: number;
  readonly description: string;
}

export const LEVELS: Readonly<Record<LevelId, LevelConfig>> = Object.freeze({
  1: Object.freeze({
    id: 1,
    name: 'Level 1',
    movement: 'horizontal',
    length: 500,
    description: 'Tilt left and right. Reach the end of the 500m tunnel.',
  }),
  2: Object.freeze({
    id: 2,
    name: 'Level 2',
    movement: 'free',
    length: 800,
    description: 'Tilt in all directions. Reach the end of the 800m tunnel.',
  }),
});
