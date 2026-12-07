// The Verdan Reach itself: Halcyon the star, eight worlds on their orbits, the
// Meridian Gate station, the pulsar, the derelict and the asteroid belt. No
// drawing and no browser in here — just positions, motion and distances.

import { ASTEROIDS, DERELICT, PLANETS, PULSAR, STAR, STATION } from './config.js';
import { range } from './random.js';

/** Distance between two points that carry x and y. */
export function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createGalaxy(random) {
  const planets = PLANETS.map((def, index) => ({
    ...def,
    angle: range(random, 0, Math.PI * 2),
    surveyed: false,
    harvested: 0,
    depleted: false,
    x: 0,
    y: 0,
    index,
  }));
  const station = { ...STATION };
  const pulsar = { ...PULSAR, timer: 2.5, rings: [], ringId: 0, spin: 0 };
  const derelict = { ...DERELICT, scanned: false };
  const asteroids = [];
  for (let i = 0; i < ASTEROIDS.count; i += 1) {
    const orbit = range(random, ASTEROIDS.inner, ASTEROIDS.outer);
    const size = range(random, ASTEROIDS.minSize, ASTEROIDS.maxSize);
    const verts = [];
    const corners = 7;
    for (let c = 0; c < corners; c += 1) verts.push(range(random, 0.72, 1.15));
    asteroids.push({
      orbit,
      angle: range(random, 0, Math.PI * 2),
      speed: range(random, 0.018, 0.034) * (random() < 0.5 ? 1 : -1),
      size,
      verts,
      x: 0,
      y: 0,
    });
  }
  // The far starfield: fixed points in world space, drawn wherever the camera goes.
  const bgStars = [];
  for (let i = 0; i < 260; i += 1) {
    bgStars.push({
      x: range(random, -1500, 1500),
      y: range(random, -1500, 1500),
      r: range(random, 0.6, 2.1),
      tw: range(random, 0, Math.PI * 2),
    });
  }

  const galaxy = { star: STAR, planets, station, pulsar, derelict, asteroids, bgStars };

  function place(body) {
    body.x = STAR.x + Math.cos(body.angle) * body.orbit;
    body.y = STAR.y + Math.sin(body.angle) * body.orbit;
  }

  function update(dt) {
    for (const planet of planets) {
      planet.angle += planet.speed * dt;
      place(planet);
    }
    for (const rock of asteroids) {
      rock.angle += rock.speed * dt;
      place(rock);
    }
    pulsar.spin += dt * 1.4;
    pulsar.timer -= dt;
    if (pulsar.timer <= 0) {
      pulsar.timer += PULSAR.period;
      pulsar.rings.push({ r: 4, id: pulsar.ringId, hitShip: false });
      pulsar.ringId += 1;
    }
    for (let i = pulsar.rings.length - 1; i >= 0; i -= 1) {
      pulsar.rings[i].r += PULSAR.ringSpeed * dt;
      if (pulsar.rings[i].r > PULSAR.ringReach) pulsar.rings.splice(i, 1);
    }
  }

  // Place everything once so the first frame is already a real system.
  update(0);
  return { ...galaxy, update };
}
