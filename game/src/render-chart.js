// AURELIA DRIFT — the charts as the pilot sees them. One function draws a
// single sector to scale inside any rectangle (the HUD minimap uses it for the
// sector you are in); another lays all five sectors side by side with the
// flight recorder's route on top (the C-key drift chart and the mission
// summary's route replay).
import { drawStormOnChart } from './render-storm.js';
import { drawRivalOnChart } from './render-rival.js';
import { drawLampreysOnChart } from './render-lamprey.js';
import { routeLegs } from './flight-recorder.js';
import { AMBER, CYAN, FONT, GREEN, INK, MUTED, RED, panel } from './render-kit.js';

function diamond(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size, y);
  ctx.closePath();
  ctx.fill();
}

function drawRoute(ctx, game, index, toMap, upTo) {
  ctx.strokeStyle = 'rgba(125, 255, 154, 0.85)';
  ctx.lineWidth = 1.5;
  for (const leg of routeLegs(game.recorder, index, upTo)) {
    ctx.beginPath();
    leg.forEach((sample, i) => {
      const p = toMap(sample.x, sample.y);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }
  for (const mark of game.recorder.marks) {
    if (mark.s !== index || mark.at > upTo) continue;
    const p = toMap(mark.x, mark.y);
    ctx.fillStyle = mark.kind === 'find' ? AMBER : mark.kind === 'dock' ? CYAN : GREEN;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw sector `index` to scale inside `rect`. opts: { title, route, upTo,
 * viewBox } — viewBox is the camera's world rectangle, outlined when given.
 */
export function drawSectorChart(ctx, rect, game, index, opts) {
  const sector = game.sectors[index];
  const current = sector === game.sector;
  const titleH = opts.title ? 18 : 0;
  const scale = Math.min((rect.w - 12) / sector.width, (rect.h - 12 - titleH) / sector.height);
  const ox = rect.x + (rect.w - sector.width * scale) / 2;
  const oy = rect.y + titleH + (rect.h - titleH - sector.height * scale) / 2;
  const toMap = (wx, wy) => ({ x: ox + wx * scale, y: oy + wy * scale });
  panel(ctx, rect.x, rect.y, rect.w, rect.h, current ? 'rgba(87, 230, 255, 0.6)' : 'rgba(138, 160, 184, 0.3)');
  if (opts.title) {
    const found = sector.anomalies.filter((a) => a.discovered).length;
    ctx.textAlign = 'left';
    ctx.fillStyle = sector.visited || opts.reveal ? sector.tint : MUTED;
    // A narrow card carries the sector's short name and a bare count: nothing is squeezed to fit.
    const narrow = rect.w < 150;
    ctx.font = `600 ${narrow ? 9 : 10}px ${FONT}`;
    ctx.fillText((narrow ? sector.id : sector.name).toUpperCase(), rect.x + (narrow ? 5 : 8), rect.y + 15);
    ctx.textAlign = 'right';
    ctx.fillStyle = found > 0 ? AMBER : MUTED;
    const count = `${found}/${sector.anomalies.length}`;
    ctx.fillText(sector.visited || opts.reveal ? (rect.w >= 200 ? `${count} FOUND` : count) : (narrow ? '?' : 'UNCHARTED'), rect.x + rect.w - (narrow ? 5 : 8), rect.y + 15);
  }
  if (!sector.visited && !opts.reveal) {
    ctx.textAlign = 'center';
    ctx.fillStyle = MUTED;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText('?', rect.x + rect.w / 2, rect.y + rect.h / 2 + 14);
    return;
  }
  for (const belt of sector.belts) {
    const p = toMap(belt.x, belt.y);
    ctx.strokeStyle = 'rgba(255, 90, 90, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, belt.radius * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const squall of sector.squalls) {
    const p = toMap(squall.x, squall.y);
    ctx.fillStyle = 'rgba(176, 140, 255, 0.28)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, squall.radius * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  const star = toMap(sector.star.x, sector.star.y);
  ctx.fillStyle = sector.star.dark ? '#b08cff' : sector.star.color;
  ctx.beginPath();
  ctx.arc(star.x, star.y, Math.max(4, sector.star.radius * scale), 0, Math.PI * 2);
  ctx.fill();
  for (const planet of sector.planets) {
    const p = toMap(planet.x, planet.y);
    ctx.fillStyle = planet.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(3, planet.radius * scale * 1.6), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const station of sector.stations) {
    const p = toMap(station.x, station.y);
    ctx.fillStyle = CYAN;
    ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
  }
  for (const gate of sector.gates) {
    const p = toMap(gate.x, gate.y);
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const anomaly of sector.anomalies) {
    const p = toMap(anomaly.x, anomaly.y);
    if (anomaly.discovered) {
      ctx.fillStyle = AMBER;
      diamond(ctx, p.x, p.y, 4);
    } else if (anomaly.hinted) {
      ctx.fillStyle = AMBER;
      ctx.font = `600 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('?', p.x, p.y + 4);
    }
  }
  drawRivalOnChart(ctx, game, sector, toMap);
  drawLampreysOnChart(ctx, sector, toMap);
  if (!opts.hideStorm) drawStormOnChart(ctx, game, sector, toMap);
  if (opts.route) drawRoute(ctx, game, index, toMap, opts.upTo ?? Infinity);
  if (opts.viewBox) {
    const a = toMap(opts.viewBox.x, opts.viewBox.y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(a.x, a.y, opts.viewBox.w * scale, opts.viewBox.h * scale);
  }
  if (current && !opts.hideShip) {
    const p = toMap(game.ship.x, game.ship.y);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(game.ship.angle);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** All five sectors in a row (stacked when narrow) with the recorded route. */
export function drawDriftChart(ctx, rect, game, opts) {
  const count = game.sectors.length;
  const across = rect.w >= 420;
  const gap = 8;
  const w = across ? (rect.w - gap * (count - 1)) / count : rect.w;
  const h = across ? rect.h : (rect.h - gap * (count - 1)) / count;
  game.sectors.forEach((sector, i) => {
    const cell = { x: rect.x + (across ? i * (w + gap) : 0), y: rect.y + (across ? 0 : i * (h + gap)), w, h };
    drawSectorChart(ctx, cell, game, i, { title: true, route: true, upTo: opts.upTo, hideShip: opts.hideShip, reveal: opts.reveal, hideStorm: opts.hideStorm });
  });
}

/** The key under a drift chart: what each mark on it means. */
export function drawChartLegend(ctx, x, y) {
  const items = [[AMBER, 'find'], [CYAN, 'station'], [GREEN, 'gate / route'], [RED, 'radiation belt'], ['#b08cff', 'ion squall'], ['#ff5ac8', 'the Magpie'], ['#8fae6a', 'Lamprey drone']];
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  let cx = x;
  for (const [color, label] of items) {
    ctx.fillStyle = color;
    ctx.fillRect(cx, y - 8, 8, 8);
    ctx.fillStyle = INK;
    ctx.fillText(label, cx + 12, y);
    cx += ctx.measureText(label).width + 30;
  }
}
