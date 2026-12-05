// AURELIA DRIFT — particles: engine exhaust and the bursts that mark a find,
// a mined load, a collision, a docking, a jump, a paid contract, a jammed
// rival and a stunned Lamprey. Visual only: they live in the renderer and
// never in the simulation state, so they cannot change a run.
import { AMBER, CYAN, GREEN, RED } from './render-kit.js';

const MAX_PARTICLES = 420;
const MAGENTA = '#ff5ac8';

export function createParticles() {
  let particles = [];

  function spawn(x, y, vx, vy, life, color, size) {
    if (particles.length > MAX_PARTICLES) particles.shift();
    particles.push({ x, y, vx, vy, life, maxLife: life, color, size });
  }

  /** A ring of `count` particles thrown outward from (x, y). */
  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + 0.3;
      const s = speed * (0.4 + ((i * 37) % 10) / 14);
      spawn(x, y, Math.cos(a) * s, Math.sin(a) * s, 0.7 + ((i * 13) % 10) / 25, color, 1.5 + ((i * 7) % 3));
    }
  }

  /** Turn one step's game events into bursts, and trail exhaust behind a thrusting skiff. */
  function spawnEffects(events, game) {
    const ship = game.ship;
    for (const event of events) {
      if (event.startsWith('discovered:')) {
        const name = event.slice('discovered:'.length);
        const anomaly = game.sector.anomalies.find((a) => a.name === name);
        if (anomaly) burst(anomaly.x, anomaly.y, AMBER, 34, 160);
      } else if (event === 'mined') {
        burst(ship.x, ship.y, '#c9a86a', 10, 90);
      } else if (event.startsWith('collision:') || event === 'hazard:lamprey') {
        burst(ship.x, ship.y, RED, 18, 140);
      } else if (event === 'docked') {
        burst(ship.x, ship.y, CYAN, 16, 80);
      } else if (event === 'jump') {
        burst(ship.x, ship.y, GREEN, 40, 220);
      } else if (event.startsWith('contract-done:') || event === 'upgrade') {
        burst(ship.x, ship.y, AMBER, 22, 120);
      } else if (event === 'rival-jammed') {
        burst(game.rival.x, game.rival.y, MAGENTA, 26, 150);
      } else if (event === 'lamprey-stunned') {
        for (const drone of game.sector.lampreys) if (drone.state === 'stunned') burst(drone.x, drone.y, GREEN, 12, 90);
      }
    }
    if (ship.thrusting && !game.docked) {
      const backX = ship.x - Math.cos(ship.angle) * 16;
      const backY = ship.y - Math.sin(ship.angle) * 16;
      spawn(backX, backY, -Math.cos(ship.angle) * 120 + ship.vx * 0.2, -Math.sin(ship.angle) * 120 + ship.vy * 0.2, 0.35, '#ff9a3c', 2.2);
      spawn(backX, backY, -Math.cos(ship.angle) * 90, -Math.sin(ship.angle) * 90, 0.3, '#ffd27a', 1.6);
    }
  }

  function update(dt) {
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
    }
    particles = particles.filter((p) => p.life > 0);
  }

  function draw(scene) {
    const { ctx } = scene;
    for (const p of particles) {
      const at = scene.toScreen(p.x, p.y);
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(at.x, at.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return { spawnEffects, update, draw };
}
