// AURELIA DRIFT — the world the skiff flies through, and the frame that puts it
// together. Canvas 2D: a parallax starfield over seeded nebulae, each sector's
// star (one of them dark), planets lit from the star's side with craters, bands
// and rings, rotating stations, jump gates, tumbling asteroids, radiation belts,
// ion squalls, six kinds of anomaly, the skiff with its engine flame and the
// scan ring. The HUD, the dock panel, the charts and the full screens each live
// in their own render-*.js file; draw() here calls them in order.
// Particles are visual only and live here, never in the simulation state.
import { WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { AMBER, CYAN, FONT, GREEN, RED, VIOLET, clamp } from './render-kit.js';
import { drawHud, hudButtonRects, hudPanelRects } from './render-hud.js';
import { dockButtons, dockLayout, drawDock } from './render-dock.js';
import { drawRefitBoard } from './render-refit.js';
import { drawChartScreen, drawPaused, drawTitle, titleButtons } from './render-screens.js';
import { drawSkiff } from './render-skiff.js';
import { drawStormWall } from './render-storm.js';
import { drawRival } from './render-rival.js';
import { drawSummary } from './render-summary.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let viewW = 1280;
  let viewH = 800;
  let dpr = 1;
  let particles = [];
  const camera = { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 };

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  /** The flight view is drawn larger than life on roomy screens, so the skiff and worlds read at a glance. */
  function zoom() {
    return viewW >= 900 && viewH >= 600 ? 1.3 : 1;
  }

  function computeCamera(game) {
    const ship = game.ship;
    const halfW = viewW / 2 / zoom();
    const halfH = viewH / 2 / zoom();
    camera.x = clamp(ship.x, halfW - 160, WORLD_WIDTH - halfW + 160);
    camera.y = clamp(ship.y, halfH - 160, WORLD_HEIGHT - halfH + 160);
  }

  function spawnParticle(x, y, vx, vy, life, color, size) {
    if (particles.length > 420) particles.shift();
    particles.push({ x, y, vx, vy, life, maxLife: life, color, size });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + 0.3;
      const s = speed * (0.4 + ((i * 37) % 10) / 14);
      spawnParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, 0.7 + ((i * 13) % 10) / 25, color, 1.5 + ((i * 7) % 3));
    }
  }

  function spawnEffects(events, game) {
    const ship = game.ship;
    for (const event of events) {
      if (event.startsWith('discovered:')) {
        const name = event.slice('discovered:'.length);
        const anomaly = game.sector.anomalies.find((a) => a.name === name);
        if (anomaly) burst(anomaly.x, anomaly.y, AMBER, 34, 160);
      } else if (event === 'mined') {
        burst(ship.x, ship.y, '#c9a86a', 10, 90);
      } else if (event.startsWith('collision:')) {
        burst(ship.x, ship.y, RED, 18, 140);
      } else if (event === 'docked') {
        burst(ship.x, ship.y, CYAN, 16, 80);
      } else if (event === 'jump') {
        burst(ship.x, ship.y, GREEN, 40, 220);
      } else if (event.startsWith('contract-done:') || event === 'upgrade') {
        burst(ship.x, ship.y, AMBER, 22, 120);
      }
    }
    if (ship.thrusting && !game.docked) {
      const backX = ship.x - Math.cos(ship.angle) * 16;
      const backY = ship.y - Math.sin(ship.angle) * 16;
      spawnParticle(backX, backY, -Math.cos(ship.angle) * 120 + ship.vx * 0.2, -Math.sin(ship.angle) * 120 + ship.vy * 0.2, 0.35, '#ff9a3c', 2.2);
      spawnParticle(backX, backY, -Math.cos(ship.angle) * 90, -Math.sin(ship.angle) * 90, 0.3, '#ffd27a', 1.6);
    }
  }

  function updateParticles(dt) {
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
    }
    particles = particles.filter((p) => p.life > 0);
  }

  /** Deep space behind everything: a dark wash tinted by the sector, never flat black. */
  function drawStarfield(game) {
    ctx.fillStyle = '#04060f';
    ctx.fillRect(0, 0, viewW, viewH);
    const wash = ctx.createLinearGradient(0, 0, viewW, viewH);
    wash.addColorStop(0, `${game.sector.tint}26`);
    wash.addColorStop(0.5, '#0a122600');
    wash.addColorStop(1, `${game.sector.nebulae[0].color}59`);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  function drawNebulae(game) {
    for (const neb of game.sector.nebulae) {
      const sx = neb.x - camera.x + viewW / 2;
      const sy = neb.y - camera.y + viewH / 2;
      if (sx < -neb.r || sx > viewW + neb.r || sy < -neb.r || sy > viewH + neb.r) continue;
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, neb.r);
      grad.addColorStop(0, neb.color + 'b4');
      grad.addColorStop(0.55, neb.color + '4a');
      grad.addColorStop(1, neb.color + '00');
      ctx.fillStyle = grad;
      ctx.fillRect(sx - neb.r, sy - neb.r, neb.r * 2, neb.r * 2);
    }
  }

  function drawStars(game, time) {
    for (const star of game.sector.starfield) {
      const par = 0.25 + star.layer * 0.25;
      const sx = star.x * par - camera.x * par + viewW / 2;
      const sy = star.y * par - camera.y * par + viewH / 2;
      if (sx < -4 || sx > viewW + 4 || sy < -4 || sy > viewH + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + star.phase);
      ctx.globalAlpha = tw * (0.5 + star.layer * 0.16);
      ctx.fillStyle = star.layer === 3 ? '#ffffff' : '#bcd2ff';
      ctx.beginPath();
      ctx.arc(sx, sy, star.r * (0.8 + star.layer * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawStarName(star, p) {
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = star.dark ? VIOLET : 'rgba(255, 210, 122, 0.95)';
    ctx.fillText(star.name.toUpperCase(), p.x, p.y + star.radius + 34);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = 'rgba(255, 120, 120, 0.9)';
    ctx.fillText(star.dark ? 'DEAD STAR · CRUSHING GRAVITY' : 'STAR · KEEP CLEAR, HULL BURNS', p.x, p.y + star.radius + 50);
  }

  /** A burning star: glow, hot core and four slow rays. */
  function drawBrightStar(star, p, time) {
    const flicker = 1 + 0.03 * Math.sin(time * 2.3);
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, star.radius * 2.1);
    glow.addColorStop(0, `${star.color2}8c`);
    glow.addColorStop(0.35, `${star.color}38`);
    glow.addColorStop(1, `${star.color}00`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, star.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();
    const core = ctx.createRadialGradient(p.x - star.radius * 0.2, p.y - star.radius * 0.2, 0, p.x, p.y, star.radius * flicker);
    core.addColorStop(0, star.core);
    core.addColorStop(0.55, star.color2);
    core.addColorStop(1, star.color);
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(p.x, p.y, star.radius * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `${star.color2}1a`;
    for (let i = 0; i < 4; i += 1) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(time * 0.15 + (i * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(star.radius * 1.5, -2);
      ctx.lineTo(star.radius * 1.5, 2);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  /** The Umbra: a black disc inside a tilted, turning accretion ring. */
  function drawDarkStar(star, p, time) {
    const halo = ctx.createRadialGradient(p.x, p.y, star.radius * 0.8, p.x, p.y, star.radius * 2.4);
    halo.addColorStop(0, 'rgba(176, 140, 255, 0.45)');
    halo.addColorStop(1, 'rgba(176, 140, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, star.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.3);
    ctx.scale(1, 0.34);
    for (let i = 0; i < 4; i += 1) {
      ctx.strokeStyle = `rgba(${200 + i * 14}, ${150 + i * 20}, 255, ${0.75 - i * 0.14})`;
      ctx.lineWidth = 10 - i * 2;
      ctx.beginPath();
      ctx.arc(0, 0, star.radius * (1.35 + i * 0.22), time * 0.5 + i, time * 0.5 + i + Math.PI * 1.7);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = star.core;
    ctx.beginPath();
    ctx.arc(p.x, p.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 208, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawStar(game, time) {
    const star = game.sector.star;
    const p = toScreen(star.x, star.y);
    if (p.x < -star.radius * 3 || p.x > viewW + star.radius * 3 || p.y < -star.radius * 3 || p.y > viewH + star.radius * 3) return;
    if (star.dark) drawDarkStar(star, p, time);
    else drawBrightStar(star, p, time);
    drawStarName(star, p);
  }

  function drawPlanetBody(game, planet, time, label) {
    const sx = planet.x - camera.x + viewW / 2;
    const sy = planet.y - camera.y + viewH / 2;
    if (sx < -planet.radius * 2 || sx > viewW + planet.radius * 2 || sy < -planet.radius * 2 || sy > viewH + planet.radius * 2) return;
    const lightX = game.sector.star.x - planet.x;
    const lightY = game.sector.star.y - planet.y;
    const lightLen = Math.hypot(lightX, lightY) || 1;
    const lx = lightX / lightLen;
    const ly = lightY / lightLen;
    if (planet.ringed) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.38);
      ctx.scale(1, 0.3);
      ctx.strokeStyle = 'rgba(217, 160, 90, 0.5)';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.arc(0, 0, planet.radius * 1.65, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 220, 160, 0.35)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, planet.radius * 1.85, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const grad = ctx.createRadialGradient(
      sx + lx * planet.radius * 0.45, sy + ly * planet.radius * 0.45, planet.radius * 0.1,
      sx, sy, planet.radius,
    );
    grad.addColorStop(0, planet.color);
    grad.addColorStop(1, planet.color2);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, planet.radius, 0, Math.PI * 2);
    ctx.clip();
    for (const band of planet.bands) {
      ctx.fillStyle = `rgba(255, 255, 255, ${band.alpha})`;
      ctx.fillRect(sx - planet.radius, sy + band.y * planet.radius - (band.h * planet.radius) / 2, planet.radius * 2, band.h * planet.radius);
    }
    for (const crater of planet.craters) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.beginPath();
      ctx.arc(sx + crater.dx * planet.radius, sy + crater.dy * planet.radius, crater.r * planet.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    const shade = ctx.createRadialGradient(
      sx - lx * planet.radius * 0.9, sy - ly * planet.radius * 0.9, planet.radius * 0.2,
      sx - lx * planet.radius * 0.4, sy - ly * planet.radius * 0.4, planet.radius * 1.15,
    );
    shade.addColorStop(0, 'rgba(2, 4, 12, 0.55)');
    shade.addColorStop(1, 'rgba(2, 4, 12, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(sx - planet.radius, sy - planet.radius, planet.radius * 2, planet.radius * 2);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, planet.radius, 0, Math.PI * 2);
    ctx.stroke();
    if (planet.ringed) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.38);
      ctx.scale(1, 0.3);
      ctx.strokeStyle = 'rgba(217, 160, 90, 0.65)';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.arc(0, 0, planet.radius * 1.65, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 220, 160, 0.45)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, planet.radius * 1.85, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }
    for (const moon of planet.moons) {
      const a = moon.angle + time * moon.speed;
      const mx = sx + Math.cos(a) * moon.orbitRadius;
      const my = sy + Math.sin(a) * moon.orbitRadius;
      ctx.fillStyle = moon.color;
      ctx.beginPath();
      ctx.arc(mx, my, moon.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(mx, my, moon.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (label) {
      ctx.font = `600 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(223, 233, 245, 0.85)';
      ctx.fillText(planet.name.toUpperCase(), sx, sy + planet.radius + 20);
      if (planet.ore > 0) {
        ctx.fillStyle = 'rgba(255, 195, 87, 0.9)';
        ctx.font = `11px ${FONT}`;
        ctx.fillText(`ORE ${planet.ore}`, sx, sy + planet.radius + 36);
      }
    }
  }

  /** A ring station: a turning habitat wheel on four spokes, solar wings, a lit hub and docking lights. */
  function drawStation(game, station, time) {
    const p = toScreen(station.x, station.y);
    if (p.x < -160 || p.x > viewW + 160 || p.y < -160 || p.y > viewH + 160) return;
    const wheel = station.radius * 1.5;
    const turn = station.armAngle + time * 0.25;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = station.relay ? '#3f7fd6' : '#2c5f8a';
    ctx.strokeStyle = 'rgba(87, 230, 255, 0.7)';
    ctx.lineWidth = 1;
    for (const side of [-1, 1]) {
      ctx.fillRect(side * (wheel + 10) - (side < 0 ? 44 : 0), -11, 44, 22);
      ctx.strokeRect(side * (wheel + 10) - (side < 0 ? 44 : 0), -11, 44, 22);
    }
    ctx.rotate(turn);
    ctx.strokeStyle = '#9fb4cc';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, 0, wheel, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, wheel + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#6f86a3';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(station.radius * 0.5, 0);
      ctx.lineTo(wheel - 4, 0);
      ctx.stroke();
      ctx.fillStyle = Math.sin(time * 4 + i) > 0 ? AMBER : 'rgba(255, 195, 87, 0.3)';
      ctx.fillRect(wheel - 5, -4, 10, 8);
    }
    const hub = ctx.createRadialGradient(0, 0, 2, 0, 0, station.radius * 0.6);
    hub.addColorStop(0, '#bff4ff');
    hub.addColorStop(1, '#0d3a57');
    ctx.fillStyle = hub;
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, station.radius * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(223, 233, 245, 0.95)';
    ctx.fillText(station.name.toUpperCase(), p.x, p.y + wheel + 28);
    ctx.fillStyle = CYAN;
    ctx.font = `11px ${FONT}`;
    ctx.fillText(`${station.relay ? 'RELAY · ' : ''}DOCK · ORE ${station.orePrice} cr`, p.x, p.y + wheel + 44);
  }

  /** World point to screen point for the current camera. */
  function toScreen(x, y) {
    return { x: x - camera.x + viewW / 2, y: y - camera.y + viewH / 2 };
  }

  function drawBelts(game, time) {
    for (const belt of game.sector.belts) {
      const p = toScreen(belt.x, belt.y);
      if (p.x < -belt.radius || p.x > viewW + belt.radius || p.y < -belt.radius || p.y > viewH + belt.radius) continue;
      const haze = ctx.createRadialGradient(p.x, p.y, belt.radius * 0.35, p.x, p.y, belt.radius);
      haze.addColorStop(0, 'rgba(255, 90, 90, 0.16)');
      haze.addColorStop(1, 'rgba(255, 90, 90, 0.03)');
      ctx.fillStyle = haze;
      ctx.beginPath();
      ctx.arc(p.x, p.y, belt.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 90, 90, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -time * 12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, belt.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `600 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 120, 120, 0.9)';
      ctx.fillText(`☢ ${belt.name.toUpperCase()} · HULL BURN`, p.x, p.y - belt.radius - 8);
    }
  }

  function drawSqualls(game, time) {
    for (const squall of game.sector.squalls) {
      const p = toScreen(squall.x, squall.y);
      if (p.x < -squall.radius || p.x > viewW + squall.radius || p.y < -squall.radius || p.y > viewH + squall.radius) continue;
      const cloud = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, squall.radius);
      cloud.addColorStop(0, 'rgba(176, 140, 255, 0.30)');
      cloud.addColorStop(0.7, 'rgba(120, 90, 220, 0.14)');
      cloud.addColorStop(1, 'rgba(120, 90, 220, 0)');
      ctx.fillStyle = cloud;
      ctx.beginPath();
      ctx.arc(p.x, p.y, squall.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(210, 190, 255, 0.7)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 5; i += 1) {
        const a = time * 1.3 + i * 1.257;
        const r = squall.radius * (0.25 + 0.13 * i);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, a, a + 0.9);
        ctx.stroke();
      }
      ctx.font = `600 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = VIOLET;
      ctx.fillText('ION SQUALL · FUEL DRAIN', p.x, p.y - squall.radius - 6);
    }
  }

  function drawGate(game, gate, time) {
    const p = toScreen(gate.x, gate.y);
    if (p.x < -120 || p.x > viewW + 120 || p.y < -120 || p.y > viewH + 120) return;
    const target = game.sectors.find((sector) => sector.id === gate.to);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, gate.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(time * 0.6);
    ctx.strokeStyle = 'rgba(125, 255, 154, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.arc(0, 0, gate.radius - 12, 0, 0.6);
      ctx.stroke();
      ctx.fillStyle = GREEN;
      ctx.fillRect(gate.radius - 3, -4, 12, 8);
    }
    const well = ctx.createRadialGradient(0, 0, 0, 0, 0, gate.radius - 14);
    well.addColorStop(0, `${target.tint}cc`);
    well.addColorStop(1, `${target.tint}00`);
    ctx.fillStyle = well;
    ctx.beginPath();
    ctx.arc(0, 0, gate.radius - 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = GREEN;
    ctx.fillText(`JUMP GATE → ${target.name.toUpperCase()}`, p.x, p.y + gate.radius + 22);
  }

  function drawAsteroids(game, time) {
    for (const rock of game.sector.asteroids) {
      const sx = rock.x - camera.x + viewW / 2;
      const sy = rock.y - camera.y + viewH / 2;
      if (sx < -60 || sx > viewW + 60 || sy < -60 || sy > viewH + 60) continue;
      const rot = rock.rotation + time * rock.spin;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      const grad = ctx.createRadialGradient(-rock.radius * 0.3, -rock.radius * 0.3, 2, 0, 0, rock.radius * 1.2);
      grad.addColorStop(0, '#8a7a6a');
      grad.addColorStop(1, '#4a3f36');
      ctx.fillStyle = grad;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      rock.vertices.forEach((v, i) => {
        const px = Math.cos(v.a) * v.r * rock.radius;
        const py = Math.sin(v.a) * v.r * rock.radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      if (rock.ore > 0) {
        ctx.fillStyle = 'rgba(255, 195, 87, 0.9)';
        ctx.font = `10px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(`ORE ${rock.ore}`, sx, sy + rock.radius + 14);
      }
    }
  }

  // One small drawing per anomaly kind, centred on the origin, so a find reads
  // as a place: a broken hull, a signal mast, a comet, a probe, a crystal, a rift.
  const GLYPHS = {
    wreck() {
      ctx.fillStyle = '#9aa7b8';
      ctx.fillRect(-16, -5, 13, 10);
      ctx.fillRect(2, -4, 14, 9);
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-3, -6);
      ctx.lineTo(1, 0);
      ctx.lineTo(-2, 6);
      ctx.stroke();
    },
    beacon() {
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(0, -6);
      ctx.stroke();
      ctx.fillStyle = AMBER;
      ctx.beginPath();
      ctx.arc(0, -8, 4, 0, Math.PI * 2);
      ctx.fill();
      for (const r of [10, 16]) {
        ctx.beginPath();
        ctx.arc(0, -8, r, -2.2, -0.9);
        ctx.stroke();
      }
    },
    comet() {
      const tail = ctx.createLinearGradient(0, 0, -30, 12);
      tail.addColorStop(0, 'rgba(190, 230, 255, 0.9)');
      tail.addColorStop(1, 'rgba(190, 230, 255, 0)');
      ctx.fillStyle = tail;
      ctx.beginPath();
      ctx.moveTo(4, -6);
      ctx.lineTo(-30, 12);
      ctx.lineTo(2, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8f6ff';
      ctx.beginPath();
      ctx.arc(4, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    },
    probe() {
      ctx.fillStyle = '#c7d3e2';
      ctx.fillRect(-5, -5, 10, 10);
      ctx.fillStyle = '#3f7fd6';
      ctx.fillRect(-19, -3, 12, 6);
      ctx.fillRect(7, -3, 12, 6);
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(0, -13);
      ctx.stroke();
    },
    crystal() {
      ctx.fillStyle = '#9af0ff';
      ctx.strokeStyle = '#e8fbff';
      ctx.lineWidth = 1;
      for (const [x, h] of [[-9, 12], [0, 18], [9, 10]]) {
        ctx.beginPath();
        ctx.moveTo(x, -h);
        ctx.lineTo(x + 5, 0);
        ctx.lineTo(x, 8);
        ctx.lineTo(x - 5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    },
    void() {
      ctx.strokeStyle = VIOLET;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(0, 0, 5 + i * 5, i * 2.1, i * 2.1 + 4.2);
        ctx.stroke();
      }
      ctx.fillStyle = '#05020a';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    },
  };

  function drawAnomalies(game, time) {
    for (const anomaly of game.sector.anomalies) {
      if (!anomaly.discovered) continue;
      const p = toScreen(anomaly.x, anomaly.y);
      if (p.x < -80 || p.x > viewW + 80 || p.y < -80 || p.y > viewH + 80) continue;
      const pulse = 1 + 0.12 * Math.sin(time * 3);
      ctx.strokeStyle = 'rgba(255, 195, 87, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (anomaly.radius + 8) * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.translate(p.x, p.y);
      (GLYPHS[anomaly.glyph] ?? GLYPHS.void)();
      ctx.restore();
      ctx.font = `600 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = AMBER;
      ctx.fillText(anomaly.name.toUpperCase(), p.x, p.y - anomaly.radius - 18);
    }
  }

  function drawScanPing(game) {
    const ping = game.scan.ping;
    if (!ping) return;
    const sx = ping.x - camera.x + viewW / 2;
    const sy = ping.y - camera.y + viewH / 2;
    const frac = ping.r / game.ship.stats.scanRadius;
    ctx.strokeStyle = `rgba(87, 230, 255, ${0.9 * (1 - frac * 0.6)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, ping.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(87, 230, 255, ${0.35 * (1 - frac)})`;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(0, ping.r - 26), 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(87, 230, 255, 0.9)';
    ctx.fillText('SCAN SWEEP', sx, sy - ping.r - 12);
  }

  function drawShip(game, time) {
    const ship = game.ship;
    const sx = ship.x - camera.x + viewW / 2;
    const sy = ship.y - camera.y + viewH / 2;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ship.angle);
    drawSkiff(ctx, ship, game.upgrades, time, 1.5);
    ctx.restore();
    if (game.mining) {
      const body = [...game.sector.planets, ...game.sector.asteroids].find((b) => b.id === game.mining.bodyId);
      if (body) {
        const bx = body.x - camera.x + viewW / 2;
        const by = body.y - camera.y + viewH / 2;
        ctx.strokeStyle = 'rgba(255, 195, 87, 0.85)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.setLineDash([]);
        const frac = game.mining.progress;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(sx, sy, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = AMBER;
        ctx.beginPath();
        ctx.arc(sx, sy, 26, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.stroke();
        ctx.font = `600 10px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = AMBER;
        ctx.fillText('MINING', sx, sy - 32);
      }
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const sx = p.x - camera.x + viewW / 2;
      const sy = p.y - camera.y + viewH / 2;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawVignette() {
    const grad = ctx.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.42, viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.75);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  /** Clickable rectangles of the current screen, keyed by button name. */
  function hudButtons(game, screen, ui) {
    const view = { w: viewW, h: viewH };
    if (screen === SCREEN_TITLE) return titleButtons(view);
    if (screen !== SCREEN_PLAY || ui.chart) return null;
    if (game.docked) return dockButtons(view, game, ui.dockTab);
    return hudButtonRects(view);
  }

  /** True when a flight-screen click lands on a HUD panel rather than open space. */
  function onPanel(game, screen, x, y) {
    if (screen !== SCREEN_PLAY || game.docked) return false;
    return hudPanelRects({ w: viewW, h: viewH }).some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  }

  function drawWorld(game, time) {
    computeCamera(game);
    drawStarfield(game);
    ctx.save();
    ctx.translate(viewW / 2, viewH / 2);
    ctx.scale(zoom(), zoom());
    ctx.translate(-viewW / 2, -viewH / 2);
    drawNebulae(game);
    drawStars(game, time);
    drawBelts(game, time);
    drawStar(game, time);
    for (const planet of game.sector.planets) drawPlanetBody(game, planet, time, true);
    for (const gate of game.sector.gates) drawGate(game, gate, time);
    for (const station of game.sector.stations) drawStation(game, station, time);
    drawAsteroids(game, time);
    drawAnomalies(game, time);
    drawSqualls(game, time);
    drawRival(ctx, game, time, toScreen);
    drawStormWall(ctx, { w: viewW, h: viewH }, game, time, toScreen);
    drawScanPing(game);
    drawShip(game, time);
    drawParticles();
    ctx.restore();
    drawVignette();
  }

  function draw(game, screen, ui) {
    const time = ui.time;
    const view = { w: viewW, h: viewH };
    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, view, game, ui, (planet, sx, sy) => {
        const saved = { x: camera.x, y: camera.y };
        camera.x = planet.x - sx + viewW / 2;
        camera.y = planet.y - sy + viewH / 2;
        drawPlanetBody(game, planet, time, false);
        camera.x = saved.x;
        camera.y = saved.y;
      });
      return;
    }
    drawWorld(game, time);
    if (screen === SCREEN_SUMMARY) {
      drawSummary(ctx, view, game, ui);
      return;
    }
    const viewBox = { x: camera.x - viewW / 2 / zoom(), y: camera.y - viewH / 2 / zoom(), w: viewW / zoom(), h: viewH / zoom() };
    drawHud(ctx, view, game, ui, viewBox);
    if (game.docked) {
      drawDock(ctx, view, game, ui.dockTab);
      drawRefitBoard(ctx, view, game, time, dockLayout(view, game, ui.dockTab).panel.x);
    }
    if (ui.chart) drawChartScreen(ctx, view, game);
    if (screen === SCREEN_PAUSED) drawPaused(ctx, view);
  }

  return {
    draw,
    hudButtons,
    onPanel,
    spawnEffects,
    updateParticles,
    resize,
    view() {
      return { w: viewW, h: viewH };
    },
    camera() {
      return { x: camera.x, y: camera.y, zoom: zoom() };
    },
  };
}
