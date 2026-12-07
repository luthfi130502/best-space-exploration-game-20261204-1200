// The screens of Starlight Charter: title, play, paused and over. Each screen
// is a panel spec — a title, lines and a prompt — that the renderer draws.
// The over screen's lines tell the expedition's outcome.

import { PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function fmtTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/** The panel to draw over the game for `screen`, from the mission's state. */
export function panelSpec(screen, mission, best) {
  if (screen === SCREEN_TITLE) {
    return {
      title: 'STARLIGHT CHARTER',
      color: PALETTE.text,
      lines: [
        'Survey ship SS Meridian · the Verdan Reach · eight worlds to chart',
        'Thrust with WASD or arrows — drift is real, fuel is not free.',
        'Click a planet to autopilot there. Hold E to scan, then harvest.',
        'Dock at Meridian Gate to refuel and sell cargo.',
        'Beware the asteroid belt and Pulsar Vey. Survey 8/8, then dock.',
        `Best expedition: ${best} credits`,
      ],
      prompt: 'Press Space or click to launch',
    };
  }
  if (screen === SCREEN_PAUSED) {
    return {
      title: 'Paused',
      color: PALETTE.text,
      lines: ['The Reach waits. Your fuel does not burn while paused.'],
      prompt: 'Press P to resume',
    };
  }
  if (screen === SCREEN_OVER) {
    if (mission.phase === 'won') {
      return {
        title: 'CHARTER COMPLETE',
        color: PALETTE.good,
        lines: [
          `All eight worlds surveyed in ${fmtTime(mission.elapsed)} — ${fmtTime(mission.timer)} to spare.`,
          `Expedition earnings: ${mission.credits} credits.`,
          `Best expedition: ${best} credits.`,
          'The Reach is charted. Meridian Gate salutes you, Captain.',
        ],
        prompt: 'Press Space or click to fly again',
      };
    }
    return {
      title: 'EXPEDITION LOST',
      color: PALETTE.bad,
      lines: [
        mission.loseReason,
        `Worlds surveyed: ${mission.surveyed}/8 · Credits earned: ${mission.credits}.`,
        `Best expedition: ${best} credits.`,
        'The charter can be flown again — the Reach is patient.',
      ],
      prompt: 'Press Space or click to try again',
    };
  }
  return { title: '', color: PALETTE.text, lines: [], prompt: '' };
}
