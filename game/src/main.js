// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play,
// paused and game over. Clicking a planet sets an autopilot waypoint.
//
// ?seed=N fixes the star system. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGalaxy } from './galaxy.js';
import { avoidAsteroids, createShip, steerTo, stepShip } from './ship.js';
import { EVENT_DOCK, EVENT_HIT, EVENT_OVER, EVENT_SURVEY, createMission, resetMission, stepMission } from './scan.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './screens.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const galaxy = createGalaxy(createRandom(seed));
const ship = createShip();
const mission = createMission(galaxy, ship);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, mission);
  let painted = 0;
  function paint() {
    renderer.draw(mission, scene.screen, scene.best, scene.waypoint, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let waypoint = null;
  const input = createInput(canvas, (sx, sy) => {
    const ratio = window.devicePixelRatio || 1;
    waypoint = renderer.screenToWorld(sx * ratio, sy * ratio);
  });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    resetMission(mission);
    waypoint = null;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Survey all eight worlds, then dock at Meridian Gate.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (mission.phase === 'won') {
      audio.win();
      announce(`Charter complete. ${mission.credits} credits.`);
    } else {
      audio.lose();
      announce(`Expedition lost. ${mission.loseReason}`);
    }
    if (mission.credits > best) {
      best = mission.credits;
      saveBest(best);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function controlForFrame() {
    if (input.hasThrust()) {
      waypoint = null;
      const t = input.thrust();
      return { tx: t.tx, ty: t.ty, use: input.useHeld() };
    }
    if (waypoint) {
      const steer = steerTo(ship, waypoint);
      const dodge = avoidAsteroids(ship, galaxy.asteroids);
      let tx = steer.tx;
      let ty = steer.ty;
      if (dodge) {
        tx += dodge.tx * 0.9;
        ty += dodge.ty * 0.9;
        const mag = Math.sqrt(tx * tx + ty * ty);
        if (mag > 1) {
          tx /= mag;
          ty /= mag;
        }
      }
      if (Math.abs(ship.x - waypoint.x) < 24 && Math.abs(ship.y - waypoint.y) < 24) waypoint = null;
      return { tx, ty, use: input.useHeld() };
    }
    return { tx: 0, ty: 0, use: input.useHeld() };
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      galaxy.update(STEP);
      return;
    }
    const control = controlForFrame();
    galaxy.update(STEP);
    stepShip(ship, control.tx, control.ty, STEP);
    const events = stepMission(mission, control, STEP);
    if (events & EVENT_SURVEY) audio.surveyed();
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_DOCK) audio.dock();
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) announce(`Hull hit. ${Math.ceil(ship.hull)} hull left.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(mission, screen, best, waypoint, now);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Starlight Charter. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
