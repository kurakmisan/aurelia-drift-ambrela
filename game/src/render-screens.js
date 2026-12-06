// AURELIA DRIFT — the title screen with its three flight modes, the pause card
// and the C-key drift chart. The mission summary has its own file.
import { CONTRACTS } from './contracts.js';
import { MEDALS } from './medals.js';
import { MODES, findMode } from './modes.js';
import { drawSkiff } from './render-skiff.js';
import { drawMagpieIcon } from './render-rival.js';
import { drawLampreyIcon } from './render-lamprey.js';
import { drawChartLegend, drawDriftChart } from './render-chart.js';
import { AMBER, CYAN, FONT, INK, MUTED, REDUCED_MOTION, VERMILION, panel } from './render-kit.js';
import { chartTotals } from './sector-charts.js';
import { UPGRADES } from './upgrades.js';

/** The line of counts the title and README quote, built from the game's own data. */
export function depthLine() {
  const t = chartTotals();
  return `${t.sectors} sectors · ${t.planets} planets · ${t.moons} moons · ${t.stations} stations · ${t.anomalies} anomalies · ${t.gates} jump gates · ${CONTRACTS.length} contracts · ${UPGRADES.length} upgrades · ${MEDALS.length} medals · ${MODES.length} modes`;
}

/** The three mode buttons of the title screen, keyed 'mode:<id>'. */
export function titleButtons(view) {
  const w = Math.min(250, (view.w - 32 - 24) / 3);
  const x0 = view.w / 2 - (w * 3 + 24) / 2;
  const y = Math.min(402, view.h - 190);
  const buttons = {};
  MODES.forEach((mode, i) => {
    buttons[`mode:${mode.id}`] = { x: x0 + i * (w + 12), y, w, h: 62 };
  });
  return buttons;
}

export function drawTitle(ctx, view, game, ui, drawPlanet) {
  const time = ui.time;
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, view.w, view.h);
  // Every fourth star only: the title has text to read.
  for (let i = 0; i < game.sector.starfield.length; i += 4) {
    const star = game.sector.starfield[i];
    const sx = (star.x * 0.24 + time * 6) % (view.w + 40) - 20;
    const sy = (star.y * 0.24) % view.h;
    ctx.globalAlpha = 0.4 + 0.4 * Math.sin(time * 1.7 + star.phase);
    ctx.fillStyle = '#bcd2ff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const kestrel = game.sector.planets.find((p) => p.id === 'kestrel');
  if (kestrel && view.w >= 900) drawPlanet(kestrel, view.w - 30, 20);
  // The cast flies past in a line: a Lamprey drone after the Magpie, the Magpie after you.
  const leadX = ((time * 46 + 640) % (view.w + 760)) - 130;
  const cast = [
    { dx: 0, label: 'YOU · SURVEY SKIFF', color: CYAN, draw: () => drawSkiff(ctx, { thrusting: true, onReserve: false, burnFlash: 0 }, ['tanks', 'array'], time, 1.1) },
    { dx: -250, label: 'RIVAL · THE MAGPIE', color: '#ff5ac8', draw: () => drawMagpieIcon(ctx, time, 1.05) },
    { dx: -470, label: 'LAMPREY DRONE', color: '#ff7a7a', draw: () => drawLampreyIcon(ctx, time, 1.5) },
  ];
  // On a tall window they cross the clear band under the launch prompt.
  const castY = view.h >= 600 ? view.h - 88 : 352;
  cast.forEach((actor, i) => {
    const ay = castY + (REDUCED_MOTION ? 0 : Math.sin(time * 0.8 + i * 1.3) * 5);
    ctx.save();
    ctx.translate(leadX + actor.dx, ay);
    ctx.rotate(0.06);
    actor.draw();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.font = `700 11px ${FONT}`;
    ctx.fillStyle = actor.color;
    ctx.fillText(actor.label, leadX + actor.dx, castY + 40);
  });

  const mid = view.w / 2;
  // A dark plate keeps the counts and controls readable over the planet's rings.
  ctx.fillStyle = 'rgba(3, 6, 14, 0.78)';
  ctx.fillRect(Math.max(0, mid - 470), 240, Math.min(view.w, 940), 96);
  ctx.textAlign = 'center';
  ctx.fillStyle = VERMILION;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('A   S A L V A G E   R U N   A C R O S S   F I V E   S E C T O R S', mid, 112);
  ctx.fillStyle = INK;
  ctx.font = `700 ${view.w >= 700 ? 62 : 38}px ${FONT}`;
  ctx.fillText('AURELIA DRIFT', mid, 180);
  ctx.fillStyle = CYAN;
  ctx.fillRect(mid - 130, 198, 260, 2);
  ctx.fillStyle = MUTED;
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Out-survey the rival Magpie, shake off the Lamprey drones — and stay west of the storm front.', mid, 232, view.w - 24);
  ctx.fillStyle = AMBER;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText(depthLine(), mid, 258);
  ctx.fillStyle = INK;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('WASD / ARROWS thrust  ·  SPACE scan  ·  E dock, mine, jump  ·  C chart  ·  P pause  ·  M mute', mid, 306);
  ctx.fillText('Docked: TAB switches TRADE / CONTRACTS / YARD / LAB, number keys pick a row. Mouse: hold to steer.', mid, 330);
  ctx.fillStyle = MUTED;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('CHOOSE A FLIGHT — keys 1 / 2 / 3 or click', mid, titleButtons(view)['mode:storm'].y - 12);
  const buttons = titleButtons(view);
  MODES.forEach((mode, i) => {
    const rect = buttons[`mode:${mode.id}`];
    const chosen = ui.mode === mode.id;
    panel(ctx, rect.x, rect.y, rect.w, rect.h, chosen ? AMBER : 'rgba(138, 160, 184, 0.35)', chosen ? 'rgba(255, 195, 87, 0.14)' : undefined);
    ctx.fillStyle = chosen ? AMBER : INK;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText(`${i + 1}  ${mode.name}`, rect.x + rect.w / 2, rect.y + 25);
    ctx.fillStyle = MUTED;
    ctx.font = `11px ${FONT}`;
    ctx.fillText(mode.text, rect.x + rect.w / 2, rect.y + 46, rect.w - 12);
  });
  const below = buttons['mode:storm'].y + 62;
  const blink = REDUCED_MOTION || Math.sin(time * 3.2) > -0.2;
  ctx.fillStyle = blink ? AMBER : 'rgba(255, 195, 87, 0.7)';
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText('PRESS SPACE OR ENTER TO LAUNCH', mid, below + 42);
  ctx.fillStyle = MUTED;
  ctx.font = `13px ${FONT}`;
  ctx.fillText(`Best ${findMode(ui.mode).name} ${ui.best.toLocaleString('en-US')} cr   ·   Medals ${ui.medals.length}/${MEDALS.length}`, mid, below + 68);
  const chartTop = below + 104;
  if (view.h - chartTop >= 150 && view.w >= 700) {
    const cw = Math.min(900, view.w - 64);
    ctx.fillStyle = CYAN;
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText('THE DRIFT — FIVE SECTORS LINKED BY TWELVE JUMP GATES', mid, chartTop - 8);
    drawDriftChart(ctx, { x: mid - cw / 2, y: chartTop, w: cw, h: Math.min(180, view.h - chartTop - 40) }, game, { hideShip: true, reveal: true, hideStorm: true });
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(138, 160, 184, 0.7)';
  ctx.font = `11px ${FONT}`;
  ctx.fillText('An original game: its own art, names, sounds and score. No network, no libraries.', mid, view.h - 20);
}

export function drawPaused(ctx, view) {
  ctx.fillStyle = 'rgba(2, 5, 12, 0.65)';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText('PAUSED', view.w / 2, view.h / 2 - 10);
  ctx.fillStyle = MUTED;
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Press P or click to keep flying  ·  R restarts the run', view.w / 2, view.h / 2 + 28);
}

/** The C-key drift chart: all five sectors with the route flown so far. Flight holds while it is open. */
export function drawChartScreen(ctx, view, game) {
  ctx.fillStyle = 'rgba(2, 5, 12, 0.8)';
  ctx.fillRect(0, 0, view.w, view.h);
  const w = Math.min(1100, view.w - 32);
  const h = Math.min(430, view.h - 120);
  const x = view.w / 2 - w / 2;
  const y = view.h / 2 - h / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = CYAN;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(`DRIFT CHART — ${chartTotals().sectors} SECTORS, ${chartTotals().gates} JUMP GATES`, view.w / 2, y - 22);
  drawDriftChart(ctx, { x, y, w, h }, game, {});
  drawChartLegend(ctx, x, y + h + 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('C or click closes the chart', x + w, y + h + 24);
}
