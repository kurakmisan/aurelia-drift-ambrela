// AURELIA DRIFT — the flight HUD. Top left: the skiff's sector, fuel, hull,
// credits and ore hold. Top centre: the storm clock. Top right: the sector
// minimap and the signed contracts with their progress. Bottom left: the
// Captain's Log. Bottom right: the SCAN and action buttons. Over the scene: the
// toast, the context hint and the banner a discovery raises.
import { formatLogTime } from './captain-log.js';
import { CONTRACTS, contractProgress, findContract } from './contracts.js';
import { TOTAL_ANOMALIES } from './sector-charts.js';
import { rivalLine } from './render-rival.js';
import { lampreyThreat } from './lampreys.js';
import { lampreyLine } from './render-lamprey.js';
import { nearestGate } from './jump-gates.js';
import { nearestMineable, nearestStation } from './mining.js';
import { drawSectorChart } from './render-chart.js';
import { dockLayout } from './render-dock.js';
import { AMBER, CYAN, FONT, GREEN, INK, MUTED, RED, bar, button, panel, wrapText } from './render-kit.js';
import { actionContext } from './simulation.js';
import { insideStorm, stormEntersIn, stormFrontX } from './storm-front.js';

const FIND_BANNER_SECONDS = 4;
// Below this width the log moves above the buttons and the key hint is dropped.
const NARROW_WIDTH = 1000;

/** Where the Captain's Log sits for a view. */
function logRect(view) {
  if (view.w >= NARROW_WIDTH) return { x: 16, y: view.h - 194, w: Math.min(480, view.w - 2 * 86 - 322 - 32), h: 178, lines: 7 };
  return { x: 16, y: view.h - 124 - 108, w: view.w - 32, h: 100, lines: 3 };
}

/** HUD panels a click must not fall through: a tap on one is not a scan. */
export function hudPanelRects(view) {
  const wide = view.w >= 900;
  return [
    { x: 16, y: 14, w: 302, h: 274 },
    wide ? { x: view.w - 252, y: 14, w: 236, h: 320 } : { x: view.w - 166, y: 14, w: 150, h: 122 },
    logRect(view),
  ];
}

/** The two flight buttons, bottom right. */
export function hudButtonRects(view) {
  // CHART and PAUSE sit left of SCAN, or on a row above it when the window is narrow.
  const beside = view.w >= NARROW_WIDTH;
  const smallY = beside ? view.h - 62 : view.h - 116;
  const smallX = beside ? view.w - 322 - 2 * 86 : view.w - 322;
  return {
    chart: { x: smallX, y: smallY, w: 78, h: 46 },
    pause: { x: smallX + 86, y: smallY, w: 78, h: 46 },
    scan: { x: view.w - 322, y: view.h - 62, w: 150, h: 46 },
    action: { x: view.w - 164, y: view.h - 62, w: 148, h: 46 },
  };
}

export function logColor(kind) {
  if (kind === 'discovery') return AMBER;
  if (kind === 'warning') return RED;
  if (kind === 'trade') return GREEN;
  return INK;
}

/**
 * The newest log entries that fit `maxLines` wrapped lines, oldest first. No
 * entry is ever cut mid-word: one that does not fit whole waits for the
 * summary, which lays its log out with this same function.
 */
export function layoutLog(ctx, log, textWidth, maxLines) {
  const rows = [];
  let used = 0;
  for (let i = log.length - 1; i >= 0; i -= 1) {
    const lines = wrapText(ctx, log[i].text, textWidth);
    if (used + lines.length > maxLines) break;
    used += lines.length;
    rows.unshift({ entry: log[i], lines });
  }
  return rows;
}

export function drawLogRows(ctx, rows, x, y, lineHeight) {
  let ry = y;
  ctx.textAlign = 'left';
  for (const row of rows) {
    ctx.fillStyle = MUTED;
    ctx.fillText(formatLogTime(row.entry.t), x, ry);
    ctx.fillStyle = logColor(row.entry.kind);
    for (const line of row.lines) {
      ctx.fillText(line, x + 48, ry);
      ry += lineHeight;
    }
  }
  return ry;
}

function drawShipPanel(ctx, game) {
  const ship = game.ship;
  const fuelFrac = ship.fuel / ship.stats.fuelMax;
  const hullFrac = ship.hull / ship.stats.hullMax;
  panel(ctx, 16, 14, 302, 138);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('SKIFF AURELIA', 28, 35);
  ctx.textAlign = 'right';
  ctx.fillStyle = game.sector.tint;
  ctx.fillText(game.sector.name.toUpperCase(), 306, 35);
  ctx.textAlign = 'left';
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = fuelFrac < 0.2 ? RED : MUTED;
  ctx.fillText('FUEL', 28, 59);
  bar(ctx, 70, 49, 186, 11, fuelFrac, fuelFrac < 0.2 ? RED : '#ff9a3c');
  ctx.fillStyle = fuelFrac <= 0 ? RED : INK;
  ctx.fillText(fuelFrac <= 0 ? 'RSV' : `${Math.round(ship.fuel)}`, 264, 59);
  ctx.fillStyle = hullFrac < 0.3 ? RED : MUTED;
  ctx.fillText('HULL', 28, 81);
  bar(ctx, 70, 71, 186, 11, hullFrac, hullFrac < 0.3 ? RED : GREEN);
  ctx.fillStyle = INK;
  ctx.fillText(`${Math.round(ship.hull)}`, 264, 81);
  ctx.fillStyle = MUTED;
  ctx.fillText('CREDITS', 28, 106);
  ctx.fillStyle = AMBER;
  ctx.font = `600 17px ${FONT}`;
  ctx.fillText(`${game.credits.toLocaleString('en-US')} cr`, 86, 107);
  ctx.fillStyle = MUTED;
  ctx.font = `11px ${FONT}`;
  ctx.fillText(`ORE ${ship.ore}/${ship.stats.cargoMax}`, 28, 131);
  const pip = Math.min(8, 196 / ship.stats.cargoMax);
  for (let i = 0; i < ship.stats.cargoMax; i += 1) {
    ctx.fillStyle = i < ship.ore ? AMBER : 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(100 + i * pip, 122, pip - 2, 10);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = game.upgrades.length > 0 ? CYAN : MUTED;
  ctx.fillText(`UPGRADES ${game.upgrades.length}/16`, 306, 106);
}

/** Under the ship panel: speed, the way to the nearest station and gate, and what space is doing to the hull. */
/** Where the storm front is, relative to the skiff. */
function stormLine(game) {
  const frontX = stormFrontX(game);
  if (!Number.isFinite(frontX)) return 'none this run';
  if (insideStorm(game)) return 'INSIDE THE FRONT — FLY WEST';
  if (frontX >= game.sector.width) return `wall enters in ${formatLogTime(stormEntersIn(game))}`;
  return `wall ${Math.round((frontX - game.ship.x) / 100)} km E, closing`;
}

function drawNavPanel(ctx, game) {
  const ship = game.ship;
  const nearest = (list) => list
    .map((body) => ({ body, dist: Math.hypot(body.x - ship.x, body.y - ship.y) }))
    .sort((a, b) => a.dist - b.dist)[0];
  const compass = (body) => ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][Math.round(Math.atan2(body.y - ship.y, body.x - ship.x) / (Math.PI / 4) + 8) % 8];
  const station = nearest(game.sector.stations);
  const gate = nearest(game.sector.gates);
  const zone = game.hazardZone;
  const drone = lampreyThreat(game);
  const hazard = zone ? (zone.startsWith('squall') ? 'ION SQUALL — FUEL DRAIN' : 'RADIATION — HULL BURN') : lampreyLine(drone) ?? (ship.onReserve ? 'RESERVE THRUSTERS ONLY' : 'clear');
  panel(ctx, 16, 160, 302, 128, zone || drone || insideStorm(game) ? 'rgba(255, 90, 90, 0.6)' : undefined);
  ctx.textAlign = 'left';
  ctx.font = `600 10px ${FONT}`;
  ctx.fillStyle = CYAN;
  ctx.fillText('NAV', 28, 178);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.fillText(`SPEED ${Math.round(Math.hypot(ship.vx, ship.vy))}`, 306, 178);
  ctx.font = `11px ${FONT}`;
  const rows = [
    ['STATION', `${station.body.name} · ${Math.round(station.dist / 100)} km ${compass(station.body)}`, CYAN],
    ['GATE', `to ${game.sectors.find((s) => s.id === gate.body.to).name} · ${Math.round(gate.dist / 100)} km ${compass(gate.body)}`, GREEN],
    ['RIVAL', rivalLine(game), '#ff5ac8'],
    ['STORM', stormLine(game), insideStorm(game) ? RED : AMBER],
    ['HAZARD', hazard, hazard === 'clear' ? MUTED : RED],
  ];
  rows.forEach(([label, value, color], i) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = MUTED;
    ctx.fillText(label, 28, 198 + i * 18);
    ctx.fillStyle = color;
    ctx.fillText(value, 92, 198 + i * 18, 214);
  });
}

function drawStormClock(ctx, view, game) {
  const endless = !Number.isFinite(game.timeLeft);
  const shown = endless ? game.elapsed : Math.max(0, game.timeLeft);
  const urgent = !endless && shown <= 60;
  const fitsBeside = view.w >= 800;
  // Docked on a wide screen the dock panel owns the right side: the clock stops short of it.
  const limit = game.docked && view.w >= 900 ? dockedGap(view).right - 230 : Infinity;
  const x = fitsBeside ? Math.min(limit, Math.max(view.w / 2 - 115, 326)) : 16;
  const y = fitsBeside ? 14 : 296;
  panel(ctx, x, y, 230, 54, urgent ? 'rgba(255, 90, 90, 0.6)' : undefined);
  ctx.textAlign = 'center';
  ctx.fillStyle = urgent ? RED : MUTED;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText(endless ? 'FREE DRIFT · TIME OUT' : 'SOLAR STORM ETA', x + 115, y + 19);
  ctx.fillStyle = urgent ? RED : INK;
  ctx.font = `600 21px ${FONT}`;
  ctx.fillText(formatLogTime(shown), x + 115, y + 43);
}

function drawContracts(ctx, view, game, top, box) {
  const w = box?.w ?? 236;
  const x = box?.x ?? view.w - w - 16;
  // In a box of fixed height only as many signed jobs as fit are listed.
  const active = box ? game.contracts.active.slice(0, Math.max(1, Math.floor((box.maxH - 30) / 34))) : game.contracts.active;
  const h = box ? box.maxH : 30 + Math.max(1, active.length) * 34;
  panel(ctx, x, top, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = CYAN;
  ctx.font = `600 10px ${FONT}`;
  ctx.fillText(`CONTRACTS ${game.contracts.done.length}/${CONTRACTS.length} DONE`, x + 10, top + 17);
  ctx.font = `11px ${FONT}`;
  if (active.length === 0) {
    ctx.fillStyle = MUTED;
    ctx.fillText('None signed. Dock to pick up work.', x + 10, top + 42);
    return;
  }
  active.forEach((entry, i) => {
    const contract = findContract(entry.id);
    const progress = contractProgress(game, entry);
    const y = top + 38 + i * 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.fillText(contract.title, x + 10, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = AMBER;
    ctx.fillText(`${progress.have}/${progress.need} · ${contract.reward} cr`, x + w - 10, y);
    bar(ctx, x + 10, y + 6, w - 20, 5, progress.have / progress.need, GREEN);
  });
}

/** True when the Magpie or an awake Lamprey drone is flying behind the log panel. */
function actorBehindLog(view, game, viewBox) {
  if (!viewBox) return false;
  const rect = logRect(view);
  const actors = game.sector.lampreys.filter((drone) => drone.state !== 'nest');
  if (game.rival.state !== 'gone' && game.sectors[game.rival.sector] === game.sector) actors.push(game.rival);
  return actors.some((actor) => {
    const sx = ((actor.x - viewBox.x) / viewBox.w) * view.w;
    const sy = ((actor.y - viewBox.y) / viewBox.h) * view.h;
    return sx > rect.x - 30 && sx < rect.x + rect.w + 30 && sy > rect.y - 30 && sy < rect.y + rect.h + 30;
  });
}

function drawLogPanel(ctx, view, game, faded) {
  const { x, y, w, h, lines } = logRect(view);
  // The log steps back when a ship is behind it: nothing that hunts you hides under a panel.
  ctx.globalAlpha = faded ? 0.16 : 1;
  panel(ctx, x, y, w, h);
  ctx.globalAlpha = faded ? 0.5 : 1;
  ctx.textAlign = 'left';
  ctx.fillStyle = CYAN;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText("CAPTAIN'S LOG", x + 12, y + 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = game.discoveries > 0 ? AMBER : MUTED;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText(`${game.discoveries}/${TOTAL_ANOMALIES} DISCOVERIES`, x + w - 12, y + 24);
  ctx.textAlign = 'left';
  ctx.font = `12px ${FONT}`;
  drawLogRows(ctx, layoutLog(ctx, game.log, w - 72, lines), x + 12, y + 48, 18);
  ctx.globalAlpha = 1;
}

function contextHint(game) {
  const station = nearestStation(game);
  if (station) return `E — Dock at ${station.body.name}`;
  const gate = nearestGate(game);
  if (gate) return `E — Jump to ${game.sectors.find((s) => s.id === gate.to).name} (${game.ship.stats.jumpFuel}% fuel)`;
  const mineable = nearestMineable(game);
  if (mineable) return `E — Mine ${mineable.body.name ?? 'asteroid'} (${mineable.body.ore} ore left)`;
  return '';
}

function drawFindBanner(ctx, view, game) {
  const find = game.lastFind;
  if (!find || game.elapsed - find.at > FIND_BANNER_SECONDS) return;
  const fade = Math.min(1, (FIND_BANNER_SECONDS - (game.elapsed - find.at)) / 0.6);
  const w = view.w >= NARROW_WIDTH ? Math.min(430, view.w - 590) : Math.min(560, view.w - 32);
  const x = view.w / 2 - w / 2;
  // Centre-top, under the storm clock and the toast line: clear of NAV and the minimap.
  const y = view.w >= NARROW_WIDTH ? 116 : 392;
  ctx.globalAlpha = fade;
  panel(ctx, x, y, w, 64, AMBER, 'rgba(30, 20, 4, 0.9)');
  ctx.textAlign = 'center';
  ctx.fillStyle = AMBER;
  ctx.font = `700 17px ${FONT}`;
  ctx.fillText(`DISCOVERY — ${find.name.toUpperCase()}`, view.w / 2, y + 27, w - 20);
  ctx.fillStyle = INK;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText(`+${find.reward} cr${find.boon ? `   ·   ${find.boon}` : ''}`, view.w / 2, y + 49);
  ctx.globalAlpha = 1;
}

/** The strip between the ship panel and the dock panel while docked on a wide screen. */
function dockedGap(view) {
  return { left: 326, right: view.w - Math.min(430, view.w - 32) - 16 - 10 };
}

function drawToast(ctx, view, game) {
  if (!game.toast) return;
  ctx.font = `600 13px ${FONT}`;
  // Docked, the toast lives in the strip between the ship panel and the dock panel, on up to
  // three lines: it never lies across either.
  const gap = game.docked && view.w >= 900 ? dockedGap(view) : null;
  const room = gap ? gap.right - gap.left : Math.min(680, view.w - 60) + 28;
  const lines = wrapText(ctx, game.toast.text, room - 28).slice(0, gap ? 3 : 1);
  const w = Math.max(...lines.map((line) => ctx.measureText(line).width)) + 28;
  const mid = gap ? (gap.left + gap.right) / 2 : view.w / 2;
  const top = view.w >= NARROW_WIDTH ? 78 : 356;
  panel(ctx, mid - w / 2, top, w, 14 + lines.length * 18, 'rgba(255, 195, 87, 0.55)');
  ctx.fillStyle = AMBER;
  ctx.textAlign = 'center';
  lines.forEach((line, i) => ctx.fillText(line, mid, top + 21 + i * 18));
}

/**
 * Docked on a wide screen, the corner under the dock panel keeps the sector
 * minimap and the signed contracts in view, when the open tab leaves room.
 */
function drawDockedCorner(ctx, view, game, ui, viewBox) {
  if (view.w < 900) return;
  const dock = dockLayout(view, game, ui.dockTab).panel;
  const top = dock.y + dock.h + 10;
  const room = view.h - 16 - top;
  if (room < 150) return;
  const mapW = 190;
  const h = Math.min(178, room);
  const y = view.h - 16 - h;
  // Solid ground under both: the world behind must not read through them beside the dock panel.
  ctx.fillStyle = 'rgba(5, 10, 22, 0.94)';
  ctx.fillRect(dock.x, y, dock.w - mapW - 8, h);
  ctx.fillRect(dock.x + dock.w - mapW, y, mapW, h);
  drawSectorChart(ctx, { x: dock.x + dock.w - mapW, y, w: mapW, h }, game, game.sectors.indexOf(game.sector), { title: true, viewBox });
  drawContracts(ctx, view, game, y, { x: dock.x, w: dock.w - mapW - 8, maxH: h });
}

/** The whole flight HUD. `viewBox` is the camera's world rectangle, for the minimap. */
export function drawHud(ctx, view, game, ui, viewBox) {
  drawShipPanel(ctx, game);
  drawStormClock(ctx, view, game);
  const wide = view.w >= 900;
  const map = wide ? { x: view.w - 252, y: 14, w: 236, h: 178 } : { x: view.w - 166, y: 14, w: 150, h: 122 };
  // Docked, the dock panel takes the right side: the minimap and contracts step aside.
  if (!game.docked || !wide) drawSectorChart(ctx, map, game, game.sectors.indexOf(game.sector), { title: true, viewBox });
  // Docked on a roomy screen, the refit board takes the NAV panel's place.
  if (!game.docked || view.w < 1000 || view.h < 620) drawNavPanel(ctx, game);
  drawToast(ctx, view, game);
  if (game.docked) {
    drawDockedCorner(ctx, view, game, ui, viewBox);
    return;
  }
  if (wide) drawContracts(ctx, view, game, map.y + map.h + 8);
  drawLogPanel(ctx, view, game, actorBehindLog(view, game, viewBox));
  const rects = hudButtonRects(view);
  const scanReady = game.scan.cooldown <= 0 && !game.scan.ping;
  button(ctx, rects.scan, scanReady ? 'SCAN' : `SCAN ${game.scan.cooldown.toFixed(0)}s`, 'SPACE', scanReady);
  const action = actionContext(game);
  button(ctx, rects.action, action.label, 'E', action.kind !== 'none');
  button(ctx, rects.chart, 'CHART', 'C', true);
  button(ctx, rects.pause, 'PAUSE', 'P', true);
  if (view.w >= NARROW_WIDTH) {
    ctx.textAlign = 'right';
    ctx.fillStyle = MUTED;
    ctx.font = `11px ${FONT}`;
    ctx.fillText('WASD thrust · SPACE scan · E dock/mine/jump · C chart · P pause', view.w - 16, view.h - 74);
  }
  if (!ui.chart) drawFindBanner(ctx, view, game);
  const hint = contextHint(game);
  if (hint) {
    // A plate under the skiff, clear of her hull and exhaust, readable over anything flying by.
    ctx.font = `600 14px ${FONT}`;
    const w = ctx.measureText(hint).width + 28;
    const y = view.h / 2 + 96;
    panel(ctx, view.w / 2 - w / 2, y, w, 30, 'rgba(87, 230, 255, 0.5)', 'rgba(5, 10, 22, 0.82)');
    ctx.fillStyle = CYAN;
    ctx.textAlign = 'center';
    ctx.fillText(hint, view.w / 2, y + 20);
  }
}
