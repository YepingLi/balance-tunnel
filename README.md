# Balance Tunnel

A mobile-first 3D tilt game built with TypeScript, Vite, Three.js, and the Web Audio API.

Hold a phone in landscape and choose a level. A centered phone follows the safe white `+1` chain. Move away from center to collect cyan `+5` and gold `+10` balls. Touching a glowing red cross ends the run. Reach the gold finish ring to clear the level.

## Levels

- **Level 0+ — winding balance:** the same timer, 100-point starting score, drift penalties, music fade, and static as Level 0. Tilt left/right to follow the gold center line through smooth horizontal bends. The gold ring marks the target at the player's position; upcoming bends are visible ahead. No collectibles or obstacles.

- **Level 0 — timed balance:** choose 10–1800 seconds (default 60). Start with 100 points. Keep the ball within the central 10% of the movement radius to preserve points and clear music. Outside it, points fall continuously (up to 5 per second), music fades to 15%, and static increases with displacement. No collectibles or obstacles. Pausing freezes the timer and silences playback; time expiry completes the session. Music/effects sliders and mute still apply.

- **Level 1 — 500m:** tilt left/right to move along a horizontal line. Rewards and obstacles appear on that same line; forward/backward tilt has no effect.
- **Level 2 — 800m:** the original two-axis controls, with rewards and obstacles throughout the tunnel cross-section.

Both tunnels have a fixed length. The HUD shows distance and progress to the finish; the run stops at the endpoint and displays a Level Complete result. After Level 1, choose **Play Level 2** to continue. Replay the current level or use **Choose level** from pause/results to switch. Both levels are also available from the start screen.

Lengths and movement modes are configured in `src/app/Levels.ts`.

## Game Link

Play the game here: [Balance Tunnel](https://yepingli.github.io/balance-tunnel/)

## Requirements

- Node.js 24 LTS or another Vite-compatible current Node release
- A recent Android phone with Chrome or iPhone with Safari for gameplay
- HTTPS for production motion permission and PWA installation

## Development

```sh
npm install
npm run dev
```

Open the local URL on desktop for visual preview. For phone testing on the same Wi-Fi, open the Network URL printed by Vite. Some mobile sensor APIs require HTTPS, so final permission testing should use an HTTPS deployment.

## Checks

```sh
npm test
npm run build
```

## Production preview

```sh
npm run build
npm run preview
```

The production files are generated in `dist/` and can be deployed to any static HTTPS host such as GitHub Pages, Vercel, or Netlify.

## Controls

- **Start** requests motion permission, captures the current phone pose as neutral, and begins a short countdown.
- Choose **Level 1** for left/right movement or **Level 2** for left/right and forward/backward movement.
- **Pause/Resume** freezes or continues the run without recalibration.
- **Restart** starts a new run and recalibrates.
- **Choose level** returns to the level selector; starting a level resets its score, time, distance, and neutral pose.
- **Audio** opens separate 0–100% sliders for background music and sound effects. Opening it during play pauses the game; close it and tap Resume to continue.
- **Mute all** silences both channels without changing their saved levels. These controls affect only this game's audio, independently of the phone's system volume.

## Background music

The game loops **Swim With Me at LoveQuay (National Anthem of LoveQuay Republic)** by [hydraulist](https://www.youtube.com/channel/UCp4iPXrWZ1ct2_wVBqZo2fw), used with the creator's permission. [Original video](https://www.youtube.com/watch?v=FMgtmZwrV4s).

The approximately one-minute track is bundled as `public/audio/swim-with-me-at-lovequay.mp3` and cached for offline play. Music starts after the countdown, pauses and resumes with the game, and restarts from the beginning for each new run. Score and collision effects are generated with the Web Audio API.

## Data

Only the high score, mute preference, and separate music/effects volume levels are saved in browser local storage. The game has no backend, account, analytics, or personal-data collection.

## Project structure

```text
src/app       app lifecycle, state, and configuration
src/audio     background music playback and generated game effects
src/game      Three.js tunnel, player, scoring balls, obstacles, spawning
src/input     motion permission, calibration, filtering, axis mapping
src/logic     tested pure game, tilt, and spawn rules
src/pwa       service-worker registration
src/storage   local high score and preferences
src/ui        screens, HUD, messages, and feedback
tests         unit and PWA checks
```

## Device test checklist

- Rotate to landscape.
- Grant motion permission after tapping Start.
- Confirm a balanced phone collects the white center chain.
- In Level 1, confirm only left/right tilt moves the player and all balls/crosses lie on the horizontal route.
- In Level 2, confirm two-axis tilt reaches cyan and gold balls.
- Confirm red crosses end the run.
- Reach 500m in Level 1 and 800m in Level 2; confirm Level Complete stops the run at exactly that distance.
- Test Play Level 2 after clearing Level 1, replaying a level, and switching levels from pause/results.
- Test Pause, Resume, Restart, Sound, background auto-pause, and home-screen installation.

The game was implemented from the local `Balance-Tunnel-Implementation-Spec.md` product and technical plan.
