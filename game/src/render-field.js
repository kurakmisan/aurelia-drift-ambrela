// AURELIA DRIFT — what drifts between the worlds: radiation belts, ion
// squalls, jump gates, tumbling asteroids, the six kinds of anomaly a scan can
// uncover, and the scan ring itself.
// Every function takes the frame `scene` = { ctx, w, h, camera, toScreen }.
import { AMBER, FONT, GREEN, VIOLET } from './render-kit.js';

function offScreen(scene, p, pad) {
  return p.x < -pad || p.x > scene.w + pad || p.y < -pad || p.y > scene.h + pad;
}

/** Radiation belts: a red haze inside a crawling dashed ring. */
export function drawBelts(scene, sector, time) {
  const { ctx } = scene;
  for (const belt of sector.belts) {
    const p = scene.toScreen(belt.x, belt.y);
    if (offScreen(scene, p, belt.radius)) continue;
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

/** Ion squalls: a violet cloud with five turning arcs. */
export function drawSqualls(scene, sector, time) {
  const { ctx } = scene;
  for (const squall of sector.squalls) {
    const p = scene.toScreen(squall.x, squall.y);
    if (offScreen(scene, p, squall.radius)) continue;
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
      ctx.beginPath();
      ctx.arc(p.x, p.y, squall.radius * (0.25 + 0.13 * i), a, a + 0.9);
      ctx.stroke();
    }
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = VIOLET;
    ctx.fillText('ION SQUALL · FUEL DRAIN', p.x, p.y - squall.radius - 6);
  }
}

/** A jump gate: a green ring of six turning clamps round a well tinted like the sector it leads to. */
export function drawGate(scene, sectors, gate, time) {
  const { ctx } = scene;
  const p = scene.toScreen(gate.x, gate.y);
  if (offScreen(scene, p, 120)) return;
  const target = sectors.find((sector) => sector.id === gate.to);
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

/** Tumbling asteroids, each its own seeded outline, with the ore still in it. */
export function drawAsteroids(scene, sector, time) {
  const { ctx } = scene;
  for (const rock of sector.asteroids) {
    const p = scene.toScreen(rock.x, rock.y);
    if (offScreen(scene, p, 60)) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(rock.rotation + time * rock.spin);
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
    if (rock.ore <= 0) continue;
    ctx.fillStyle = 'rgba(255, 195, 87, 0.9)';
    ctx.font = `10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`ORE ${rock.ore}`, p.x, p.y + rock.radius + 14);
  }
}

// One small drawing per anomaly kind, centred on the origin, so a find reads
// as a place: a broken hull, a signal mast, a comet, a probe, a crystal, a rift.
const GLYPHS = {
  wreck(ctx) {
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
  beacon(ctx) {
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
  comet(ctx) {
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
  probe(ctx) {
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
  crystal(ctx) {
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
  void(ctx) {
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

/** Discovered anomalies: a pulsing amber ring, the kind's glyph and the name. */
export function drawAnomalies(scene, sector, time) {
  const { ctx } = scene;
  for (const anomaly of sector.anomalies) {
    if (!anomaly.discovered) continue;
    const p = scene.toScreen(anomaly.x, anomaly.y);
    if (offScreen(scene, p, 80)) continue;
    const pulse = 1 + 0.12 * Math.sin(time * 3);
    ctx.strokeStyle = 'rgba(255, 195, 87, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, (anomaly.radius + 8) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.translate(p.x, p.y);
    (GLYPHS[anomaly.glyph] ?? GLYPHS.void)(ctx);
    ctx.restore();
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = AMBER;
    ctx.fillText(anomaly.name.toUpperCase(), p.x, p.y - anomaly.radius - 18);
  }
}

/** The expanding scan ring, fading as it nears the array's range. */
export function drawScanPing(scene, ping, scanRadius) {
  if (!ping) return;
  const { ctx } = scene;
  const p = scene.toScreen(ping.x, ping.y);
  const frac = ping.r / scanRadius;
  ctx.strokeStyle = `rgba(87, 230, 255, ${0.9 * (1 - frac * 0.6)})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, ping.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(87, 230, 255, ${0.35 * (1 - frac)})`;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(p.x, p.y, Math.max(0, ping.r - 26), 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(87, 230, 255, 0.9)';
  ctx.fillText('SCAN SWEEP', p.x, p.y - ping.r - 12);
}
