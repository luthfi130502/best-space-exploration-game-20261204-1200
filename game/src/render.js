// Drawing only: the expedition's state and the current screen in, pixels out.
// The camera follows the ship at a fixed zoom; the HUD, the expedition log and
// the minimap are drawn in screen space on top.

import { FIELD, FONT, PALETTE } from './config.js';
import { shipSpeed } from './ship.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, panelSpec } from './screens.js';

const ZOOM = 0.62;
const MINIMAP = { x: 1052, y: 556, w: 204, h: 140, scale: 0.085 };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, camX: 0, camY: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = baseline || 'alphabetic';
    context.fillText(value, x, y);
  }

  function bar(x, y, w, h, frac, fill, label) {
    context.fillStyle = '#0b1220';
    context.fillRect(x, y, w, h);
    context.fillStyle = fill;
    context.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, w, h);
    text(label, x + w / 2, y + h / 2 + 5, 13, PALETTE.text, 'center', 'middle');
  }

  function drawBackground(mission, now) {
    const { galaxy } = mission;
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of galaxy.bgStars) {
      const alpha = 0.35 + 0.3 * Math.sin(now / 700 + star.tw);
      context.fillStyle = `rgba(214, 226, 255, ${alpha.toFixed(3)})`;
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      context.fill();
    }
    // Faint orbit rings so the system reads as a map.
    context.strokeStyle = PALETTE.orbit;
    context.lineWidth = 1;
    for (const planet of galaxy.planets) {
      context.beginPath();
      context.arc(0, 0, planet.orbit, 0, Math.PI * 2);
      context.stroke();
    }
    // Halcyon, the star: glow, then the disc.
    const glow = context.createRadialGradient(0, 0, 8, 0, 0, 150);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(0, 0, 150, 0, Math.PI * 2);
    context.fill();
    const core = context.createRadialGradient(-12, -12, 4, 0, 0, 46);
    core.addColorStop(0, PALETTE.starCore);
    core.addColorStop(1, PALETTE.star);
    context.fillStyle = core;
    context.beginPath();
    context.arc(0, 0, 46, 0, Math.PI * 2);
    context.fill();
    text('HALCYON', 0, 78, 15, PALETTE.warn, 'center');
  }

  function drawPlanet(planet, mission, now) {
    const body = context.createRadialGradient(
      planet.x - planet.size * 0.35, planet.y - planet.size * 0.35, planet.size * 0.15,
      planet.x, planet.y, planet.size,
    );
    body.addColorStop(0, planet.color);
    body.addColorStop(1, '#0a0e1e');
    context.fillStyle = body;
    context.beginPath();
    context.arc(planet.x, planet.y, planet.size, 0, Math.PI * 2);
    context.fill();
    if (planet.ring) {
      context.strokeStyle = 'rgba(238, 241, 245, 0.45)';
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(planet.x, planet.y, planet.size * 1.7, planet.size * 0.55, -0.4, 0, Math.PI * 2);
      context.stroke();
    }
    text(planet.name, planet.x, planet.y - planet.size - 8, 15, PALETTE.text, 'center');
    if (planet.surveyed) {
      text(`✓ ${planet.resource}`, planet.x, planet.y + planet.size + 18, 13, PALETTE.good, 'center');
    } else if (planet.depleted) {
      text('depleted', planet.x, planet.y + planet.size + 18, 13, PALETTE.muted, 'center');
    }
    if (mission.scanTarget === planet && mission.scanKind !== '') {
      context.strokeStyle = PALETTE.shipTrim;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(planet.x, planet.y, planet.size + 12, -Math.PI / 2, -Math.PI / 2 + mission.scanProgress * Math.PI * 2);
      context.stroke();
      const verb = mission.scanKind === 'scan' ? 'SCANNING' : 'HARVESTING';
      text(`${verb}… ${Math.floor(mission.scanProgress * 100)}%`, planet.x, planet.y - planet.size - 26, 14, PALETTE.shipTrim, 'center');
    }
  }

  function drawStation(station) {
    context.save();
    context.translate(station.x, station.y);
    context.strokeStyle = PALETTE.station;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, 0, station.radius + 12, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.station;
    context.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * station.radius;
      const py = Math.sin(a) * station.radius;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
    context.fillStyle = '#0b1220';
    context.beginPath();
    context.arc(0, 0, station.radius * 0.45, 0, Math.PI * 2);
    context.fill();
    context.restore();
    text('MERIDIAN GATE', station.x, station.y - station.radius - 22, 15, PALETTE.station, 'center');
    text('dock · refuel · sell', station.x, station.y + station.radius + 24, 12, PALETTE.muted, 'center');
  }

  function drawPulsar(pulsar, now) {
    context.save();
    context.translate(pulsar.x, pulsar.y);
    context.rotate(pulsar.spin);
    const beam = context.createLinearGradient(0, 0, 0, -190);
    beam.addColorStop(0, 'rgba(224, 122, 239, 0.5)');
    beam.addColorStop(1, 'rgba(224, 122, 239, 0)');
    context.fillStyle = beam;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(-16, -190);
    context.lineTo(16, -190);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(-16, 190);
    context.lineTo(16, 190);
    context.closePath();
    context.fill();
    context.restore();
    for (const ring of pulsar.rings) {
      context.strokeStyle = `rgba(224, 122, 239, ${Math.max(0, 0.7 - ring.r / 700).toFixed(3)})`;
      context.lineWidth = 5;
      context.beginPath();
      context.arc(pulsar.x, pulsar.y, ring.r, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = PALETTE.pulsar;
    context.beginPath();
    context.arc(pulsar.x, pulsar.y, pulsar.radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(pulsar.x, pulsar.y, pulsar.radius * 0.4, 0, Math.PI * 2);
    context.fill();
    text('PULSAR VEY', pulsar.x, pulsar.y - pulsar.radius - 10, 14, PALETTE.pulsar, 'center');
  }

  function drawAsteroids(asteroids) {
    context.fillStyle = PALETTE.asteroid;
    for (const rock of asteroids) {
      context.beginPath();
      for (let i = 0; i < rock.verts.length; i += 1) {
        const a = (i / rock.verts.length) * Math.PI * 2;
        const r = rock.size * rock.verts[i];
        const px = rock.x + Math.cos(a) * r;
        const py = rock.y + Math.sin(a) * r;
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
      context.fill();
    }
  }

  function drawDerelict(derelict, now) {
    context.save();
    context.translate(derelict.x, derelict.y);
    context.rotate(-0.5);
    context.fillStyle = derelict.scanned ? '#5b6673' : PALETTE.derelict;
    context.fillRect(-20, -6, 40, 12);
    context.fillRect(6, -12, 12, 6);
    context.restore();
    const blink = Math.floor(now / 500) % 2 === 0;
    if (blink && !derelict.scanned) {
      context.fillStyle = '#ff5d5d';
      context.beginPath();
      context.arc(derelict.x + 14, derelict.y - 10, 3, 0, Math.PI * 2);
      context.fill();
    }
    text('SS VAGABOND', derelict.x, derelict.y - 26, 13, derelict.scanned ? PALETTE.muted : PALETTE.derelict, 'center');
  }

  function drawShip(ship, now) {
    context.save();
    context.translate(ship.x, ship.y);
    context.rotate(ship.angle);
    if (ship.thrusting) {
      const flick = 14 + Math.sin(now / 40) * 5;
      context.fillStyle = PALETTE.flame;
      context.beginPath();
      context.moveTo(-12, -5);
      context.lineTo(-12 - flick, 0);
      context.lineTo(-12, 5);
      context.closePath();
      context.fill();
    }
    const blink = ship.invulnerable > 0 && Math.floor(ship.invulnerable * 10) % 2 === 0;
    if (!blink) {
      context.fillStyle = PALETTE.ship;
      context.beginPath();
      context.moveTo(18, 0);
      context.lineTo(-12, -10);
      context.lineTo(-6, 0);
      context.lineTo(-12, 10);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.shipTrim;
      context.fillRect(-4, -3, 8, 6);
    }
    context.restore();
  }

  function drawWaypoint(waypoint, ship, now) {
    if (!waypoint) return;
    const pulse = 6 + Math.sin(now / 200) * 2;
    context.strokeStyle = PALETTE.shipTrim;
    context.lineWidth = 2;
    context.setLineDash([6, 6]);
    context.beginPath();
    context.moveTo(ship.x, ship.y);
    context.lineTo(waypoint.x, waypoint.y);
    context.stroke();
    context.setLineDash([]);
    context.beginPath();
    context.moveTo(waypoint.x, waypoint.y - pulse - 6);
    context.lineTo(waypoint.x + pulse + 6, waypoint.y);
    context.lineTo(waypoint.x, waypoint.y + pulse + 6);
    context.lineTo(waypoint.x - pulse - 6, waypoint.y);
    context.closePath();
    context.stroke();
  }

  function drawHud(mission) {
    const { ship } = mission;
    const mins = Math.floor(mission.timer / 60);
    const secs = Math.floor(mission.timer % 60);
    const clock = `${mins}:${String(secs).padStart(2, '0')}`;
    context.fillStyle = 'rgba(5, 7, 15, 0.72)';
    context.fillRect(0, 0, FIELD.width, 64);
    bar(20, 16, 170, 26, ship.fuel / 100, ship.fuel < 25 ? PALETTE.bad : PALETTE.shipTrim, `FUEL ${Math.ceil(ship.fuel)}`);
    bar(204, 16, 170, 26, ship.hull / 100, ship.hull < 30 ? PALETTE.bad : PALETTE.good, `HULL ${Math.ceil(ship.hull)}`);
    text(`◈ ${mission.credits} cr`, 396, 36, 22, PALETTE.credit, 'left', 'middle');
    text(`CARGO ${mission.cargo}/60`, 560, 36, 20, PALETTE.text, 'left', 'middle');
    text(`SURVEYED ${mission.surveyed}/8`, 740, 36, 20, mission.surveyed === 8 ? PALETTE.good : PALETTE.text, 'left', 'middle');
    text(`⏱ ${clock}`, 930, 36, 22, mission.timer < 60 ? PALETTE.bad : PALETTE.text, 'left', 'middle');
    text(`SPEED ${Math.round(shipSpeed(ship))}`, 1090, 36, 20, PALETTE.muted, 'left', 'middle');
  }

  function drawLog(mission) {
    const lines = mission.log.slice(-5);
    context.fillStyle = 'rgba(5, 7, 15, 0.66)';
    context.fillRect(16, FIELD.height - 30 - lines.length * 22, 560, lines.length * 22 + 14);
    text('EXPEDITION LOG', 28, FIELD.height - 18 - lines.length * 22, 13, PALETTE.muted);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], 28, FIELD.height - 18 - (lines.length - 1 - i) * 22, 15, PALETTE.text);
    }
  }

  function drawMinimap(mission) {
    const { galaxy, ship } = mission;
    const m = MINIMAP;
    context.fillStyle = 'rgba(5, 7, 15, 0.72)';
    context.fillRect(m.x, m.y, m.w, m.h);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(m.x + 0.5, m.y + 0.5, m.w, m.h);
    const cx = m.x + m.w / 2;
    const cy = m.y + m.h / 2;
    const px = (wx) => cx + wx * m.scale;
    const py = (wy) => cy + wy * m.scale;
    context.fillStyle = PALETTE.star;
    context.beginPath();
    context.arc(px(0), py(0), 4, 0, Math.PI * 2);
    context.fill();
    for (const planet of galaxy.planets) {
      context.fillStyle = planet.surveyed ? PALETTE.good : planet.color;
      context.beginPath();
      context.arc(px(planet.x), py(planet.y), planet.surveyed ? 4 : 3, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = PALETTE.station;
    context.fillRect(px(galaxy.station.x) - 3, py(galaxy.station.y) - 3, 6, 6);
    context.fillStyle = PALETTE.pulsar;
    context.beginPath();
    context.arc(px(galaxy.pulsar.x), py(galaxy.pulsar.y), 3, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.ship;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(px(ship.x), py(ship.y), 5, 0, Math.PI * 2);
    context.stroke();
    text('VERDAN REACH', m.x + 8, m.y + 16, 12, PALETTE.muted);
  }

  function drawPanel(spec) {
    const lines = spec.lines;
    const width = 640;
    const height = 150 + lines.length * 32 + 64;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(5, 7, 15, 0.6)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x + 1, y + 1, width - 2, height - 2);
    text(spec.title, FIELD.width / 2, y + 64, 44, spec.color || PALETTE.text, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 118 + i * 32, 20, PALETTE.muted, 'center');
    }
    text(spec.prompt, FIELD.width / 2, y + height - 34, 22, PALETTE.credit, 'center');
  }

  /** Paint one frame: the system, then the HUD or a panel for the screen. */
  function draw(mission, screen, best, waypoint, now) {
    const { galaxy, ship } = mission;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    // Camera: follow the ship, eased, so the frame never jumps.
    view.camX += (ship.x - view.camX) * 0.08;
    view.camY += (ship.y - view.camY) * 0.08;
    const scale = view.scale * ZOOM;
    const ox = view.x + FIELD.width * view.scale / 2 - view.camX * scale;
    const oy = view.y + FIELD.height * view.scale / 2 - view.camY * scale;
    context.setTransform(scale, 0, 0, scale, ox, oy);
    drawBackground(mission, now);
    drawAsteroids(galaxy.asteroids);
    drawDerelict(galaxy.derelict, now);
    drawStation(galaxy.station);
    drawPulsar(galaxy.pulsar, now);
    for (const planet of galaxy.planets) drawPlanet(planet, mission, now);
    drawWaypoint(waypoint, ship, now);
    drawShip(ship, now);
    // Screen space again for the interface.
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawPanel(panelSpec(SCREEN_TITLE, mission, best));
      return;
    }
    drawHud(mission);
    drawLog(mission);
    drawMinimap(mission);
    if (screen === SCREEN_PAUSED) drawPanel(panelSpec(SCREEN_PAUSED, mission, best));
    else if (screen === SCREEN_OVER) drawPanel(panelSpec(SCREEN_OVER, mission, best));
  }

  /** Convert a point in canvas device pixels to world coordinates. */
  function screenToWorld(sx, sy) {
    const scale = view.scale * ZOOM;
    const ox = view.x + FIELD.width * view.scale / 2 - view.camX * scale;
    const oy = view.y + FIELD.height * view.scale / 2 - view.camY * scale;
    return { x: (sx - ox) / scale, y: (sy - oy) / scale };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, screenToWorld };
}
