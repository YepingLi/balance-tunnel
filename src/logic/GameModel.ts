import { CONFIG } from '../app/Config';
import { GameState } from '../app/GameState';
import { isBalanceLevel, LEVELS, type LevelConfig, type LevelId } from '../app/Levels';
import { clamp01 } from './math';

export class GameModel {
  duration = 60;
  state = GameState.Start;
  score = 0;
  time = 0;
  distance = 0;
  speed = CONFIG.speed.start;
  highScore = 0;
  level: LevelConfig = LEVELS[1];

  constructor(highScore = 0) {
    this.highScore = Math.max(0, Math.floor(highScore));
  }

  get distanceRemaining(): number { return Math.max(0, this.level.length - this.distance); }

  get reachedFinish(): boolean { return isBalanceLevel(this.level.id) ? this.time >= this.duration : this.distanceRemaining === 0; }

  selectLevel(id: LevelId): void {
    this.level = LEVELS[id];
    this.reset();
    this.state = GameState.Start;
  }

  reset(): void {
    this.score = isBalanceLevel(this.level.id) ? 100 : 0;
    this.time = 0;
    this.distance = 0;
    this.speed = CONFIG.speed.start;
  }

  beginCountdown(): void {
    this.reset();
    this.state = GameState.Countdown;
  }

  beginPlaying(): void {
    this.state = GameState.Playing;
  }

  pause(): void {
    if (this.state === GameState.Playing) this.state = GameState.Paused;
  }

  resume(): void {
    if (this.state === GameState.Paused) this.state = GameState.Playing;
  }

  update(deltaSeconds: number): number {
    if (this.state !== GameState.Playing || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0 || this.reachedFinish) return 0;
    const dt = Math.min(deltaSeconds, 0.1, isBalanceLevel(this.level.id) ? this.duration - this.time : Infinity);
    this.speed = speedAtTime(this.time + dt);
    const travel = Math.min(this.speed * dt, this.distanceRemaining);
    const activeDelta = travel / this.speed;
    this.time += activeDelta;
    this.distance = Math.min(this.level.length, this.distance + travel);
    return activeDelta;
  }

  setDuration(seconds: number): void {
    if (Number.isFinite(seconds)) this.duration = Math.round(Math.max(10, Math.min(1800, seconds)));
  }

  applyDeviation(delta: number, deviation: number): void {
    if (isBalanceLevel(this.level.id) && this.state === GameState.Playing)
      this.score = Math.max(0, this.score - Math.max(0, Math.min(1, deviation)) * delta * 5);
  }

  addScore(value: 1 | 5 | 10): void {
    if (this.state === GameState.Playing) this.score += value;
  }

  endRun(): boolean {
    if (this.state !== GameState.Playing) return false;
    this.state = GameState.GameOver;
    return this.updateHighScore();
  }

  completeRun(): boolean {
    if (this.state !== GameState.Playing || !this.reachedFinish) return false;
    this.state = GameState.LevelComplete;
    return this.updateHighScore();
  }

  private updateHighScore(): boolean {
    const isNewBest = this.score > this.highScore;
    if (isNewBest) this.highScore = this.score;
    return isNewBest;
  }
}

export function speedAtTime(seconds: number): number {
  const progress = clamp01(seconds / CONFIG.speed.rampSeconds);
  const eased = progress * progress * (3 - 2 * progress);
  return CONFIG.speed.start + (CONFIG.speed.max - CONFIG.speed.start) * eased;
}
