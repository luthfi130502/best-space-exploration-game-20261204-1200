// The survey ship SS Meridian: thrust with inertia and drift, a fuel tank, a
// hull, and the steering helpers the autopilot (click-to-fly and the screenshot
// pilot) uses. No drawing and no browser in here.

import { SHIP } from './config.js';

export function createShip() {
  return {
    x: 0,
    y: -1010,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    invulnerable: 0,
    thrusting: false,
    adrift: 0,
  };
}

/** One fixed step of thrust physics. `tx, ty` is the thrust vector, each in [-1, 1]. */
export function stepShip(ship, tx, ty, dt) {
  const mag = Math.sqrt(tx * tx + ty * ty);
  const nx = mag > 1 ? tx / mag : tx;
  const ny = mag > 1 ? ty / mag : ty;
  const canThrust = ship.fuel > 0;
  ship.thrusting = canThrust && mag > 0.05;
  if (ship.thrusting) {
    ship.vx += nx * SHIP.thrust * dt;
    ship.vy += ny * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * mag * dt);
  }
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (speed > 24) ship.angle = Math.atan2(ship.vy, ship.vx);
  if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);
  if (ship.fuel <= 0) ship.adrift += dt;
  else ship.adrift = 0;
}

export function shipSpeed(ship) {
  return Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
}

/**
 * A thrust vector that flies the ship toward `target`, slowing to a stop as it
 * arrives. Returns { tx, ty } in [-1, 1].
 */
export function steerTo(ship, target) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist < 4) return { tx: 0, ty: 0 };
  const arrive = Math.min(1, dist / 150);
  const want = SHIP.maxSpeed * 0.85 * arrive;
  const wantX = (dx / dist) * want;
  const wantY = (dy / dist) * want;
  let tx = (wantX - ship.vx) / SHIP.thrust;
  let ty = (wantY - ship.vy) / SHIP.thrust;
  const mag = Math.sqrt(tx * tx + ty * ty);
  if (mag > 1) {
    tx /= mag;
    ty /= mag;
  }
  return { tx, ty };
}

/**
 * A push away from any asteroid close ahead, so a pilot flying at a planet does
 * not plough through the belt. Positions are predicted half a second ahead —
 * both the ship's and each rock's, since the rocks drift along their orbits.
 * Returns a thrust vector, or null when clear.
 */
export function avoidAsteroids(ship, asteroids) {
  let ax = 0;
  let ay = 0;
  const px = ship.x + ship.vx * 0.5;
  const py = ship.y + ship.vy * 0.5;
  for (const rock of asteroids) {
    const rl = Math.sqrt(rock.x * rock.x + rock.y * rock.y) || 1;
    const tvx = (-rock.y / rl) * rock.speed * rock.orbit;
    const tvy = (rock.x / rl) * rock.speed * rock.orbit;
    const rx = rock.x + tvx * 0.5;
    const ry = rock.y + tvy * 0.5;
    const dx = px - rx;
    const dy = py - ry;
    const d = Math.sqrt(dx * dx + dy * dy);
    const keepOut = rock.size + SHIP.radius + 70;
    if (d < keepOut && d > 0.01) {
      const push = (keepOut - d) / keepOut;
      ax += (dx / d) * push;
      ay += (dy / d) * push;
    }
  }
  if (ax === 0 && ay === 0) return null;
  const mag = Math.sqrt(ax * ax + ay * ay);
  return { tx: ax / mag, ty: ay / mag };
}
