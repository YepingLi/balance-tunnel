export enum GameState {
  Boot = 'BOOT',
  Start = 'START',
  RequestingPermission = 'REQUESTING_PERMISSION',
  Countdown = 'COUNTDOWN',
  Playing = 'PLAYING',
  Paused = 'PAUSED',
  GameOver = 'GAME_OVER',
  LevelComplete = 'LEVEL_COMPLETE',
  Unsupported = 'UNSUPPORTED',
}
