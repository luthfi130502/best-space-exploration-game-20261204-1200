// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh expedition for a fixed stretch, steered by a
// simple autopilot, so the frame is what a real game looks like and the same
// seed always gives the same frame. The play pilot flies well: it surveys
// worlds, harvests, and refuels before the tank runs dry. The end pilot flies
// recklessly at the pulsar, never scans and never refuels, so it is lost — as
// a hurried player is.

import { STEP } from './config.js';
import { distance } from './galaxy.js';
import { avoidAsteroids, steerTo, stepShip } from './ship.js';
import { EVENT_OVER, resetMission, stepMission } from './scan.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './screens.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 46;
const END_LIMIT_SECONDS = 240;
const REFUEL_BELOW = 42;

function nearestUnsurveyed(mission) {
  const ship = mission.ship;
  let best = null;
  let bestDist = Infinity;
  for (const planet of mission.galaxy.planets) {
    if (planet.surveyed) continue;
    const d = distance(ship, planet);
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return best;
}

/** The competent pilot: pick a goal, steer at it, dodge the belt, use E in range. */
function competentControl(mission) {
  const { galaxy, ship } = mission;
  let goal = null;
  if (ship.fuel < REFUEL_BELOW && !mission.docked) goal = galaxy.station;
  else if (mission.surveyed >= galaxy.planets.length) goal = galaxy.station;
  else goal = nearestUnsurveyed(mission);
  if (!goal && !galaxy.derelict.scanned) goal = galaxy.derelict;
  if (!goal) goal = galaxy.station;
  const steer = steerTo(ship, goal);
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
  const use = mission.scanTarget !== null;
  return { control: { tx, ty, use }, goal };
}

/** The reckless pilot: full thrust at the pulsar, never scans, never refuels. */
function recklessControl(mission) {
  const steer = steerTo(mission.ship, mission.galaxy.pulsar);
  return { control: { tx: steer.tx, ty: steer.ty, use: false }, goal: mission.galaxy.pulsar };
}

function simulate(mission, controlFn, seconds, stopWhen) {
  const steps = Math.floor(seconds / STEP);
  let goal = null;
  for (let i = 0; i < steps; i += 1) {
    const { control, goal: g } = controlFn(mission);
    goal = g;
    mission.galaxy.update(STEP);
    stepShip(mission.ship, control.tx, control.ty, STEP);
    if (stepMission(mission, control, STEP) & EVENT_OVER) break;
    if (stopWhen && stopWhen(mission)) break;
  }
  return goal;
}

/**
 * Set `mission` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it, the best credits to show and
 * the waypoint marker to draw.
 */
export function stageShot(name, mission) {
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) mission.galaxy.update(STEP);
    return { screen: SCREEN_TITLE, best: 0, waypoint: null };
  }
  resetMission(mission);
  if (name === 'play') {
    // Stop mid-expedition, once a few worlds are charted: the frame should
    // show a game in progress, not the win screen.
    const goal = simulate(mission, competentControl, PLAY_SECONDS, (m) => m.surveyed >= 3);
    const over = mission.phase === 'won' || mission.phase === 'lost';
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: mission.credits, waypoint: goal };
  }
  simulate(mission, recklessControl, END_LIMIT_SECONDS);
  return { screen: SCREEN_OVER, best: mission.credits, waypoint: null };
}
