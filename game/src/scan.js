// The expedition itself: scanning worlds, harvesting cargo, docking at the
// Meridian Gate, the pulsar and the belt as hazards, and the win and lose
// conditions. Pure rules — no drawing, no browser.

import { DOCK, HARVEST, MISSION_TIME, PULSAR, SCAN, SHIP } from './config.js';
import { distance } from './galaxy.js';
import { shipSpeed } from './ship.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_WON = 'won';
export const PHASE_LOST = 'lost';

export function createMission(galaxy, ship) {
  return {
    galaxy,
    ship,
    phase: PHASE_TITLE,
    timer: MISSION_TIME,
    elapsed: 0,
    credits: 0,
    cargo: 0,
    surveyed: 0,
    scanTarget: null,
    scanKind: '',
    scanProgress: 0,
    docked: false,
    loseReason: '',
    log: [],
    events: 0,
  };
}

export const EVENT_SURVEY = 1;
export const EVENT_HARVEST = 2;
export const EVENT_HIT = 4;
export const EVENT_DOCK = 8;
export const EVENT_OVER = 16;

function addLog(mission, text) {
  mission.log.push(text);
  if (mission.log.length > 6) mission.log.shift();
}

function nearestPlanet(mission) {
  const ship = mission.ship;
  let best = null;
  let bestGap = Infinity;
  for (const planet of mission.galaxy.planets) {
    const gap = distance(ship, planet) - planet.size;
    if (gap < bestGap) {
      bestGap = gap;
      best = planet;
    }
  }
  return bestGap <= SCAN.range ? { planet: best, gap: bestGap } : null;
}

/**
 * One fixed step of the mission. `control` is { tx, ty, use } — thrust, and
 * whether the use key (E) is held. Returns event flags for the caller.
 */
export function stepMission(mission, control, dt) {
  const { galaxy, ship } = mission;
  let events = 0;
  if (mission.phase !== PHASE_PLAY) return events;
  mission.elapsed += dt;
  mission.timer -= dt;
  if (mission.timer <= 0) {
    mission.timer = 0;
    mission.phase = PHASE_LOST;
    mission.loseReason = 'Mission clock expired — the charter window closed.';
    addLog(mission, 'Clock expired. The Reach keeps its secrets.');
    return EVENT_OVER;
  }

  // --- Docking: slow and close to the Gate docks the ship. ---
  const nearStation = distance(ship, galaxy.station) <= DOCK.range;
  const slow = shipSpeed(ship) <= DOCK.maxSpeed;
  const wasDocked = mission.docked;
  mission.docked = nearStation && slow;
  if (mission.docked && !wasDocked) {
    events |= EVENT_DOCK;
    addLog(mission, 'Docked at Meridian Gate.');
    if (mission.surveyed >= galaxy.planets.length) {
      mission.phase = PHASE_WON;
      addLog(mission, 'Charter complete — all eight worlds surveyed.');
      return EVENT_OVER;
    }
  }
  if (mission.docked) {
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + DOCK.refuelRate * dt);
    if (mission.cargo > 0) {
      const sale = mission.cargo * HARVEST.price;
      mission.credits += sale;
      addLog(mission, `Sold ${mission.cargo} cargo for ${sale} credits.`);
      mission.cargo = 0;
    }
  }

  // --- Scanning and harvesting: hold E near a world or the derelict. ---
  const near = nearestPlanet(mission);
  const derelictGap = distance(ship, galaxy.derelict) - galaxy.derelict.radius;
  let target = null;
  let kind = '';
  if (near && !near.planet.surveyed) {
    target = near.planet;
    kind = 'scan';
  } else if (near && !near.planet.depleted && mission.cargo < HARVEST.cargoMax) {
    target = near.planet;
    kind = 'harvest';
  } else if (derelictGap <= SCAN.range && !galaxy.derelict.scanned) {
    target = galaxy.derelict;
    kind = 'derelict';
  }
  if (target !== mission.scanTarget || kind !== mission.scanKind) {
    mission.scanTarget = target;
    mission.scanKind = kind;
    mission.scanProgress = 0;
  }
  if (target && control.use) {
    if (kind === 'scan' || kind === 'derelict') {
      mission.scanProgress += dt / SCAN.time;
      if (mission.scanProgress >= 1) {
        mission.scanProgress = 0;
        if (kind === 'scan') {
          target.surveyed = true;
          mission.surveyed += 1;
          mission.credits += SCAN.surveyCredits;
          addLog(mission, `Surveyed ${target.name} — ${target.resource} found. +${SCAN.surveyCredits} cr.`);
          events |= EVENT_SURVEY;
        } else {
          galaxy.derelict.scanned = true;
          mission.credits += galaxy.derelict.bonus;
          addLog(mission, `Derelict SS Vagabond logged — old charts recovered. +${galaxy.derelict.bonus} cr.`);
          events |= EVENT_SURVEY;
        }
        mission.scanTarget = null;
        mission.scanKind = '';
      }
    } else if (kind === 'harvest') {
      mission.scanProgress += (dt * HARVEST.rate) / target.yield;
      const units = Math.floor(mission.scanProgress * target.yield);
      if (units > 0) {
        const room = HARVEST.cargoMax - mission.cargo;
        const take = Math.min(units, room, target.yield - target.harvested);
        mission.cargo += take;
        target.harvested += take;
        mission.scanProgress -= take / target.yield;
        events |= EVENT_HARVEST;
        if (target.harvested >= target.yield) {
          target.depleted = true;
          mission.scanTarget = null;
          mission.scanKind = '';
          mission.scanProgress = 0;
          addLog(mission, `${target.name} depleted — hold full of ${target.resource}.`);
        }
      }
    }
  } else if (mission.scanProgress > 0) {
    mission.scanProgress = Math.max(0, mission.scanProgress - dt * 0.8);
  }

  // --- Hazards: the belt and the pulsar's shockwave rings. ---
  if (ship.invulnerable <= 0) {
    for (const rock of galaxy.asteroids) {
      if (distance(ship, rock) < rock.size + SHIP.radius) {
        ship.hull -= 16;
        ship.invulnerable = SHIP.invulnerable;
        const d = Math.max(1, distance(ship, rock));
        ship.vx += ((ship.x - rock.x) / d) * 190;
        ship.vy += ((ship.y - rock.y) / d) * 190;
        addLog(mission, 'Hull struck an asteroid! −16 hull.');
        events |= EVENT_HIT;
        break;
      }
    }
  }
  if (ship.invulnerable <= 0) {
    const pulsarDist = distance(ship, galaxy.pulsar);
    if (pulsarDist < PULSAR.radius + SHIP.radius + 4) {
      ship.hull -= PULSAR.damage;
      ship.invulnerable = SHIP.invulnerable;
      addLog(mission, `Pulsar Vey's core seared the hull! −${PULSAR.damage} hull.`);
      events |= EVENT_HIT;
    } else {
      for (const ring of galaxy.pulsar.rings) {
        if (!ring.hitShip && Math.abs(pulsarDist - ring.r) < 20) {
          ring.hitShip = true;
          ship.hull -= PULSAR.damage;
          ship.invulnerable = SHIP.invulnerable;
          addLog(mission, `Pulsar Vey shockwave hit! −${PULSAR.damage} hull.`);
          events |= EVENT_HIT;
          break;
        }
      }
    }
  }
  if (ship.hull <= 0) {
    ship.hull = 0;
    mission.phase = PHASE_LOST;
    mission.loseReason = 'Hull breached — SS Meridian is lost to the Reach.';
    addLog(mission, 'Hull breached. Mayday from SS Meridian.');
    return EVENT_OVER;
  }
  if (ship.fuel <= 0 && ship.adrift > 4 && !mission.docked) {
    mission.phase = PHASE_LOST;
    mission.loseReason = 'Out of fuel — adrift, far from any gate.';
    addLog(mission, 'Fuel empty. The ship drifts, silent.');
    return EVENT_OVER;
  }
  return events;
}

/** Start a fresh expedition from the title screen. */
export function resetMission(mission) {
  mission.phase = PHASE_PLAY;
  mission.timer = MISSION_TIME;
  mission.elapsed = 0;
  mission.credits = 0;
  mission.cargo = 0;
  mission.surveyed = 0;
  mission.scanTarget = null;
  mission.scanKind = '';
  mission.scanProgress = 0;
  mission.docked = false;
  mission.loseReason = '';
  mission.log = ['Charter accepted: survey all eight worlds, then dock.'];
  mission.ship.x = 0;
  mission.ship.y = -1010;
  mission.ship.vx = 0;
  mission.ship.vy = 0;
  mission.ship.angle = -Math.PI / 2;
  mission.ship.fuel = SHIP.fuelMax;
  mission.ship.hull = SHIP.hullMax;
  mission.ship.invulnerable = 0;
  mission.ship.adrift = 0;
  for (const planet of mission.galaxy.planets) {
    planet.surveyed = false;
    planet.harvested = 0;
    planet.depleted = false;
  }
  mission.galaxy.derelict.scanned = false;
}
