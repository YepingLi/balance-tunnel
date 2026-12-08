import { GameState } from '../app/GameState';
import { isBalanceLevel, LEVELS, type LevelConfig, type LevelId } from '../app/Levels';

type Handler = () => void | Promise<void>;

function required<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing required UI element #${id}`);
  return element as T;
}

export class UIController {
  private startScreen = required<HTMLElement>('start-screen');
  private countdownScreen = required<HTMLElement>('countdown-screen');
  private pauseScreen = required<HTMLElement>('pause-screen');
  private gameOverScreen = required<HTMLElement>('game-over-screen');
  private hud = required<HTMLElement>('hud');
  private error = required<HTMLElement>('error-message');
  private deviceMessage = required<HTMLElement>('device-message');
  private impactFlash = required<HTMLElement>('impact-flash');
  private scorePop = required<HTMLElement>('score-pop');
  private audioDialog = required<HTMLDialogElement>('audio-settings');
  private callbacks: Array<() => void> = [];
  private level: LevelConfig = LEVELS[1];

  bind(actions: {
    start: Handler;
    pause: Handler;
    resume: Handler;
    restart: Handler;
    selectLevel: (level: LevelId) => void;
    nextLevel: Handler;
    home: Handler;
    openAudio: Handler;
    toggleSound: Handler;
    setMusicVolume: (volume: number) => void;
    setEffectsVolume: (volume: number) => void;
  }): void {
    this.on('start-button', actions.start);
    this.on('pause-button', actions.pause);
    this.on('resume-button', actions.resume);
    this.on('restart-button', actions.restart);
    this.on('game-over-restart', actions.restart);
    this.on('next-level-button', actions.nextLevel);
    this.on('pause-home', actions.home);
    this.on('game-over-home', actions.home);
    for (const id of [0, '0+', 1, 2] as const) {
      const input = required<HTMLInputElement>(`level-${id}`);
      const listener = (): void => { if (input.checked) actions.selectLevel(id); };
      input.addEventListener('change', listener);
      this.callbacks.push(() => input.removeEventListener('change', listener));
    }
    ['start-sound-button', 'hud-sound-button', 'pause-sound-button', 'game-over-sound'].forEach((id) => this.on(id, actions.openAudio));
    this.on('audio-close', () => this.audioDialog.close());
    this.on('audio-mute-button', actions.toggleSound);
    this.onVolume('music-volume', actions.setMusicVolume);
    this.onVolume('effects-volume', actions.setEffectsVolume);
    const onClose = (): void => {
      if (this.pauseScreen.classList.contains('active')) required('resume-button').focus();
    };
    this.audioDialog.addEventListener('close', onClose);
    this.callbacks.push(() => this.audioDialog.removeEventListener('close', onClose));
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.audioDialog.close();
      }
    };
    this.audioDialog.addEventListener('keydown', onKeyDown);
    this.callbacks.push(() => this.audioDialog.removeEventListener('keydown', onKeyDown));
  }

  showState(state: GameState): void {
    [this.startScreen, this.countdownScreen, this.pauseScreen, this.gameOverScreen].forEach((screen) => screen.classList.remove('active'));
    this.hud.classList.toggle('hidden', ![GameState.Playing, GameState.Paused].includes(state));
    if ([GameState.Start, GameState.Unsupported, GameState.RequestingPermission].includes(state)) this.startScreen.classList.add('active');
    if (state === GameState.Countdown) this.countdownScreen.classList.add('active');
    if (state === GameState.Paused) this.pauseScreen.classList.add('active');
    if (state === GameState.GameOver || state === GameState.LevelComplete) {
      const complete = state === GameState.LevelComplete;
      this.gameOverScreen.classList.add('active');
      this.gameOverScreen.classList.toggle('completed', complete);
      required('result-eyebrow').textContent = `${this.level.name} · ${complete ? 'Finish reached' : 'Signal lost'}`;
      required('result-title').textContent = complete ? 'Level Complete' : 'Game Over';
      required('result-message').textContent = complete
        ? `${this.level.length}m cleared. ${this.level.id === 1 ? 'Ready to move in all directions?' : 'You made it through the final tunnel!'}`
        : `Try again to reach the end of the ${this.level.length}m tunnel.`;
      if (isBalanceLevel(this.level.id)) required('result-message').textContent = 'Balance session complete.';
      required('next-level-button').classList.toggle('hidden', !complete || this.level.id !== 1);
      required('game-over-restart').textContent = complete ? 'Play again' : 'Restart';
      required('game-over-restart').classList.toggle('primary-button', !complete || this.level.id === 2);
      required('game-over-restart').classList.toggle('secondary-button', complete && this.level.id === 1);
    }
  }

  setLevel(level: LevelConfig): void {
    this.level = level;
    required('balance-duration').classList.toggle('hidden', !isBalanceLevel(level.id));
    for (const id of [0, '0+', 1, 2] as const) required<HTMLInputElement>(`level-${id}`).checked = level.id === id;
    required('level-description').textContent = level.description;
    required('hud-level').textContent = `${level.name} · Distance`;
    required('countdown-level').textContent = `${level.name} · Hold steady`;
    const directions = level.movement === 'horizontal' ? 'Tilt left and right' : 'Tilt in all directions';
    required('countdown-guidance').textContent = isBalanceLevel(level.id) ? 'Stay in the center · keep the music clear' : `${directions} · ${level.length}m to the finish`;
    required<HTMLProgressElement>('hud-progress').max = level.length;
  }

  updateMetrics(score: number, time: number, distance: number): void {
    if (isBalanceLevel(this.level.id)) {
      required('hud-score').textContent = String(Math.floor(score));
      required('hud-time').textContent = this.formatTime(time);
      const duration = this.getDuration();
      required('hud-level').textContent = `${this.level.name} · Time remaining`;
      required('hud-distance').textContent = this.formatTime(Math.max(0, duration - time));
      const bar = required<HTMLProgressElement>('hud-progress'); bar.max = duration; bar.value = time;
      return;
    }
    required('hud-score').textContent = String(Math.floor(score));
    required('hud-time').textContent = this.formatTime(time);
    const progress = Math.min(this.level.length, Math.max(0, distance));
    required('hud-distance').textContent = `${Math.floor(progress)} / ${this.level.length}m`;
    required<HTMLProgressElement>('hud-progress').value = progress;
  }

  updateResults(score: number, time: number, distance: number, best: number, isNewBest: boolean): void {
    required('result-score').textContent = String(Math.floor(score));
    required('result-time').textContent = this.formatTime(time);
    required('result-distance').textContent = `${Math.floor(distance)}m`;
    required('result-best').textContent = String(best);
    required('start-best').textContent = String(best);
    required('new-best').classList.toggle('hidden', !isNewBest);
  }

  getDuration(): number { const n = required<HTMLInputElement>('duration-seconds').valueAsNumber; return Number.isFinite(n) ? Math.round(Math.max(10, Math.min(1800, n))) : 60; }

  setCountdown(value: string): void { required('countdown-value').textContent = value; }

  setSound(enabled: boolean): void {
    ['start-sound-button', 'hud-sound-button', 'pause-sound-button', 'game-over-sound'].forEach((id) => {
      required<HTMLButtonElement>(id).textContent = enabled ? 'Audio' : 'Audio (muted)';
    });
    const mute = required<HTMLButtonElement>('audio-mute-button');
    mute.textContent = enabled ? 'Mute all' : 'Unmute all';
    mute.setAttribute('aria-pressed', String(!enabled));
  }

  showAudioSettings(): void {
    if (!this.audioDialog.open) this.audioDialog.showModal();
  }

  setVolumes(music: number, effects: number): void {
    for (const [id, volume] of [['music', music], ['effects', effects]] as const) {
      const percentage = String(Math.round(volume * 100));
      const slider = required<HTMLInputElement>(`${id}-volume`);
      slider.value = percentage;
      slider.setAttribute('aria-valuetext', `${percentage}%`);
      required<HTMLOutputElement>(`${id}-volume-value`).value = `${percentage}%`;
    }
  }

  setBusy(busy: boolean): void {
    required<HTMLInputElement>('duration-seconds').disabled = busy;
    const button = required<HTMLButtonElement>('start-button');
    button.disabled = busy;
    button.textContent = busy ? 'Connecting…' : 'Start';
    for (const id of ['restart-button', 'game-over-restart', 'next-level-button', 'pause-home', 'game-over-home']) {
      required<HTMLButtonElement>(id).disabled = busy;
    }
    for (const id of [0, '0+', 1, 2] as const) required<HTMLInputElement>(`level-${id}`).disabled = busy;
  }

  setError(message = ''): void {
    this.error.textContent = message;
    this.error.classList.toggle('hidden', message.length === 0);
  }

  setDeviceMessage(message: string, warning = false): void {
    this.deviceMessage.textContent = message;
    this.deviceMessage.classList.toggle('warning', warning);
  }

  scoreFeedback(value: 1 | 5 | 10): void {
    this.scorePop.textContent = `+${value}`;
    this.scorePop.className = `score-pop show value-${value}`;
    window.setTimeout(() => this.scorePop.classList.remove('show'), 500);
  }

  crashFeedback(): void {
    this.impactFlash.classList.remove('show');
    void this.impactFlash.offsetWidth;
    this.impactFlash.classList.add('show');
  }

  setPauseLabel(paused: boolean): void { required('pause-button').textContent = paused ? 'Resume' : 'Pause'; }

  dispose(): void { this.callbacks.forEach((remove) => remove()); }

  private on(id: string, handler: Handler): void {
    const element = required<HTMLButtonElement>(id);
    const listener = (): void => { void handler(); };
    element.addEventListener('click', listener);
    this.callbacks.push(() => element.removeEventListener('click', listener));
  }

  private onVolume(id: string, handler: (volume: number) => void): void {
    const slider = required<HTMLInputElement>(id);
    const listener = (): void => handler(slider.valueAsNumber / 100);
    slider.addEventListener('input', listener);
    this.callbacks.push(() => slider.removeEventListener('input', listener));
  }

  private formatTime(seconds: number): string {
    if (seconds < 60) return `${seconds.toFixed(1)}s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
  }
}
