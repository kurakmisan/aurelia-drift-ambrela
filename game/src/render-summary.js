// AURELIA DRIFT — the mission summary. One screen that answers "how did the run
// go and why": the banked numbers, the twelve medals, a credits-over-time graph
// drawn from the flight recorder, the debrief from run-analysis.js, the route
// replayed across the five sector charts, and the Captain's Log.
import { formatLogTime } from './captain-log.js';
import { CONTRACTS } from './contracts.js';
import { MEDALS } from './medals.js';
import { TOTAL_ANOMALIES } from './sector-charts.js';
import { findMode } from './modes.js';
import { drawDriftChart } from './render-chart.js';
import { drawLogRows, layoutLog } from './render-hud.js';
import { drawLampreyIcon } from './render-lamprey.js';
import { drawMagpieIcon } from './render-rival.js';
import { drawSkiff } from './render-skiff.js';
import { AMBER, CYAN, FONT, GREEN, INK, MUTED, RED, REDUCED_MOTION, panel, wrapText } from './render-kit.js';
import { analyseRun } from './run-analysis.js';
import { UPGRADES } from './upgrades.js';

const REPLAY_SECONDS = 7;
const TONE_COLORS = { good: GREEN, info: INK, warn: AMBER, bad: RED };
const END_TITLES = {
  storm: ['STORM FRONT — RUN OVER', AMBER, 'The storm caught the skiff out. An unfiled log banks only half the purse.'],
  filed: ['LOG FILED — HOME BEFORE THE STORM', GREEN, 'You docked at Port Aurelia and banked the run.'],
  lost: ['SKIFF LOST', RED, 'Hull integrity zero. The wreck is salvaged for half the purse.'],
};

/** How the purse became the banked figure: the mode bonus on a filed log, or the half an unfiled run keeps. */
function purseNote(game) {
  const bonus = findMode(game.mode).filedBonus;
  if (game.endReason !== 'filed') return `${game.credits} cr, half kept`;
  return bonus > 0 ? `${game.credits} cr +${Math.round(bonus * 100)}% filed` : `${game.credits} cr, filed whole`;
}

function summaryStats(game, ui) {
  return [
    ['CREDITS BANKED', `${game.banked.toLocaleString('en-US')} cr`],
    ['PURSE AT THE END', purseNote(game)],
    ['DISCOVERIES', `${game.discoveries} / ${TOTAL_ANOMALIES}  ·  Magpie ${game.rival.claims}`],
    ['CONTRACTS DONE', `${game.contracts.done.length} / ${CONTRACTS.length}`],
    ['UPGRADES FITTED', `${game.upgrades.length} / ${UPGRADES.length}`],
    ['ORE SOLD', `${game.oreSold} units`],
    ['SECTORS SEEN · JUMPS', `${game.sectors.filter((s) => s.visited).length} / ${game.sectors.length} · ${game.jumps}`],
    ['DISTANCE · TIME', `${Math.round(game.distanceFlown / 100)} km · ${formatLogTime(game.elapsed)}`],
    [`BEST ${findMode(game.mode).name}`, findMode(game.mode).scored ? `${ui.best.toLocaleString('en-US')} cr` : 'not scored'],
  ];
}

function heading(ctx, text, x, y) {
  ctx.textAlign = 'left';
  ctx.fillStyle = CYAN;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText(text, x, y);
}

function drawStats(ctx, x, y, w, stats) {
  ctx.font = `600 13px ${FONT}`;
  stats.forEach(([label, value], i) => {
    const sy = y + i * 21;
    ctx.textAlign = 'left';
    ctx.fillStyle = MUTED;
    ctx.fillText(label, x, sy);
    ctx.textAlign = 'right';
    ctx.fillStyle = i === 0 ? AMBER : INK;
    ctx.fillText(value, x + w, sy);
  });
  return stats.length * 21;
}

function drawMedals(ctx, x, y, w, earned) {
  const cols = w >= 360 ? 2 : 1;
  const chipW = (w - (cols - 1) * 8) / cols;
  MEDALS.forEach((medal, i) => {
    const cx = x + (i % cols) * (chipW + 8);
    const cy = y + Math.floor(i / cols) * 27;
    const has = earned.includes(medal.id);
    panel(ctx, cx, cy, chipW, 23, has ? AMBER : 'rgba(138, 160, 184, 0.25)', has ? 'rgba(255, 195, 87, 0.16)' : undefined);
    ctx.textAlign = 'left';
    ctx.fillStyle = has ? AMBER : MUTED;
    ctx.font = `600 11px ${FONT}`;
    const label = `${has ? '★' : '☆'} ${medal.name}`;
    ctx.fillText(label, cx + 8, cy + 16);
    const nameWidth = ctx.measureText(label).width;
    ctx.textAlign = 'right';
    ctx.font = `10px ${FONT}`;
    // The full rule where the chip has room for it, the short form where it has not: never squeezed.
    const room = chipW - nameWidth - 26;
    const text = ctx.measureText(medal.text).width <= room ? medal.text : medal.short;
    ctx.fillText(text, cx + chipW - 8, cy + 16);
  });
  return Math.ceil(MEDALS.length / cols) * 27;
}

/** Credits against time, from the recorder's samples, with a dot on each find. */
function drawCreditGraph(ctx, rect, game, upTo) {
  panel(ctx, rect.x, rect.y, rect.w, rect.h);
  const samples = game.recorder.samples;
  const peak = Math.max(100, ...samples.map((s) => s.c));
  const span = Math.max(1, samples.length - 1);
  const px = (i) => rect.x + 34 + (i / span) * (rect.w - 44);
  const py = (c) => rect.y + rect.h - 18 - (c / peak) * (rect.h - 30);
  ctx.font = `10px ${FONT}`;
  ctx.fillStyle = MUTED;
  ctx.textAlign = 'right';
  ctx.fillText(`${peak}`, rect.x + 30, rect.y + 16);
  ctx.fillText('0', rect.x + 30, rect.y + rect.h - 16);
  ctx.textAlign = 'left';
  ctx.fillText('00:00', rect.x + 34, rect.y + rect.h - 5);
  ctx.textAlign = 'right';
  ctx.fillText(formatLogTime(game.elapsed), rect.x + rect.w - 8, rect.y + rect.h - 5);
  ctx.strokeStyle = 'rgba(138, 160, 184, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rect.x + 34, py(0));
  ctx.lineTo(rect.x + rect.w - 10, py(0));
  ctx.stroke();
  const limit = Math.min(upTo, samples.length);
  if (limit < 2) return;
  ctx.beginPath();
  ctx.moveTo(px(0), py(0));
  for (let i = 0; i < limit; i += 1) ctx.lineTo(px(i), py(samples[i].c));
  ctx.lineTo(px(limit - 1), py(0));
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 195, 87, 0.16)';
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < limit; i += 1) {
    if (i === 0) ctx.moveTo(px(i), py(samples[i].c));
    else ctx.lineTo(px(i), py(samples[i].c));
  }
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const mark of game.recorder.marks) {
    if (mark.at >= limit || mark.at >= samples.length) continue;
    ctx.fillStyle = mark.kind === 'find' ? AMBER : mark.kind === 'dock' ? CYAN : GREEN;
    ctx.beginPath();
    ctx.arc(px(mark.at), py(samples[mark.at].c), 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The debrief lines, wrapped, as many as fit `maxLines`. */
function drawAnalysis(ctx, x, y, w, game, maxLines) {
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  let used = 0;
  for (const line of analyseRun(game)) {
    const wrapped = wrapText(ctx, line.text, w - 14);
    if (used + wrapped.length > maxLines) break;
    ctx.fillStyle = TONE_COLORS[line.tone];
    ctx.fillText('▸', x, y + used * 16);
    for (const part of wrapped) {
      ctx.fillText(part, x + 14, y + used * 16);
      used += 1;
    }
  }
}

/** The head-to-head beside the title: your skiff and finds on the left, both opponents on the right. */
function drawVersus(ctx, x, y, w, game, time) {
  ctx.save();
  ctx.translate(x + 34, y + 36);
  drawSkiff(ctx, { thrusting: false, onReserve: false, burnFlash: 0 }, game.upgrades, time, 0.95);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = CYAN;
  ctx.fillText('YOU', x + 66, y + 32);
  ctx.fillStyle = INK;
  ctx.fillText(`${game.discoveries} ${game.discoveries === 1 ? 'find' : 'finds'} · Lampreys stunned ${game.counters.stun ?? 0}×`, x + 66, y + 48);
  ctx.save();
  ctx.translate(x + w - 34, y + 36);
  ctx.scale(-1, 1);
  drawMagpieIcon(ctx, time, 0.95, false);
  ctx.restore();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff5ac8';
  ctx.fillText('THE MAGPIE', x + w - 66, y + 32);
  ctx.fillStyle = INK;
  const claims = game.rival.claims;
  ctx.fillText(`${claims} ${claims === 1 ? 'claim' : 'claims'} · jammed ${game.rival.jams}×`, x + w - 66, y + 48);
}

export function drawSummary(ctx, view, game, ui) {
  ctx.fillStyle = 'rgba(2, 5, 12, 0.84)';
  ctx.fillRect(0, 0, view.w, view.h);
  const w = Math.min(1180, view.w - 24);
  const h = Math.min(780, view.h - 16);
  const x = view.w / 2 - w / 2;
  const y = view.h / 2 - h / 2;
  const pad = w >= 560 ? 28 : 12;
  const inner = w - pad * 2;
  const wide = inner >= 760;
  const [title, color, line] = END_TITLES[game.endReason] ?? END_TITLES.storm;
  panel(ctx, x, y, w, h, 'rgba(255, 195, 87, 0.55)', 'rgba(5, 10, 22, 0.96)');
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = `700 ${w >= 560 ? 26 : 17}px ${FONT}`;
  ctx.fillText(title, view.w / 2, y + 36);
  ctx.fillStyle = MUTED;
  ctx.font = `13px ${FONT}`;
  ctx.fillText(line, view.w / 2, y + 56, inner);
  if (w >= 940) drawVersus(ctx, x + 12, y + 4, w - 24, game, ui.time);

  const replay = Math.min(1, (ui.time - ui.summaryAt) / REPLAY_SECONDS);
  const upTo = Math.ceil(game.recorder.samples.length * replay);
  const leftW = wide ? Math.floor(inner * 0.47) : inner;
  const top = y + 82;
  let ry = top + drawStats(ctx, x + pad, top, leftW, summaryStats(game, ui));
  heading(ctx, `MEDALS — ${ui.runMedals.length} OF ${MEDALS.length} EARNED THIS RUN`, x + pad, ry + 8);
  ry += 16 + drawMedals(ctx, x + pad, ry + 16, leftW, ui.runMedals);

  if (wide) {
    const rx = x + pad + leftW + 28;
    const rw = inner - leftW - 28;
    // On a short window the route replay moves into this column, under the graph.
    const replayBeside = y + h - 30 - ry - 110 < 90;
    const graphH = replayBeside ? 100 : 128;
    heading(ctx, 'CREDITS OVER TIME — dots: finds, docks, jumps', rx, top - 4);
    drawCreditGraph(ctx, { x: rx, y: top + 4, w: rw, h: graphH }, game, upTo);
    let dy = top + graphH + 24;
    if (replayBeside) {
      heading(ctx, 'FLIGHT RECORDER — ROUTE REPLAY ACROSS 5 SECTORS', rx, dy);
      drawDriftChart(ctx, { x: rx, y: dy + 8, w: rw, h: 124 }, game, { upTo, hideShip: true, hideStorm: true });
      dy += 154;
    }
    heading(ctx, 'DEBRIEF — WHY IT ENDED THIS WAY, WHAT WAS LEFT', rx, dy);
    drawAnalysis(ctx, rx, dy + 20, rw, game, Math.floor((ry - dy - 20) / 16) + 1);
  } else {
    heading(ctx, 'DEBRIEF', x + pad, ry + 12);
    drawAnalysis(ctx, x + pad, ry + 30, inner, game, 4);
    ry += 30 + 4 * 16;
  }

  const footer = y + h - 30;
  const chartH = wide ? Math.min(170, footer - ry - 110) : Math.max(120, Math.min(270, footer - ry - 30));
  if (chartH >= 90) {
    heading(ctx, 'FLIGHT RECORDER — ROUTE REPLAY ACROSS THE DRIFT', x + pad, ry + 14);
    drawDriftChart(ctx, { x: x + pad, y: ry + 22, w: inner, h: chartH }, game, { upTo, hideShip: true, hideStorm: true });
    ry += 22 + chartH;
  }

  const logTop = ry + 34;
  const maxLines = Math.floor((footer - logTop) / 16) + 1;
  if (maxLines >= 3) {
    ctx.font = `12px ${FONT}`;
    const rows = layoutLog(ctx, game.log, inner - 52, maxLines);
    const shown = rows.length === game.log.length ? 'EVERY ENTRY' : `LAST ${rows.length} OF ${game.log.length} ENTRIES`;
    heading(ctx, `CAPTAIN'S LOG — ${shown}`, x + pad, ry + 16);
    ctx.font = `12px ${FONT}`;
    drawLogRows(ctx, rows, x + pad, logTop, 16);
  }

  const blink = REDUCED_MOTION || Math.sin(ui.time * 3.2) > -0.2;
  ctx.textAlign = 'center';
  ctx.fillStyle = blink ? AMBER : 'rgba(255, 195, 87, 0.7)';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', view.w / 2, y + h - 10);
}
