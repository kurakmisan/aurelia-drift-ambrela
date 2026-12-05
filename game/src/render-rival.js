// AURELIA DRIFT — drawing the rival: the Magpie's skiff in the flight view
// with her name and current state over her, her claim beam, her marker on the
// sector charts and the crossed-out mark of a signal she has claimed.
import { RIVAL_NAME, RIVAL_STATES, rivalHere } from './rival.js';
import { FONT, RED } from './render-kit.js';
import { labelHalfWidth, placeLabel } from './render-labels.js';
import { drawSkiff } from './render-skiff.js';

const MAGENTA = '#ff5ac8';

/** The Magpie in the flight view. `toScreen` maps world to screen. */
export function drawRival(ctx, game, time, toScreen, scene) {
  if (!rivalHere(game)) return;
  const rival = game.rival;
  const p = toScreen(rival.x, rival.y);
  if (rival.state === 'claim') {
    const t = toScreen(rival.target.x, rival.target.y);
    ctx.strokeStyle = MAGENTA;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -time * 40;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(t.x, t.y, 30 + Math.sin(time * 6) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(rival.angle);
  // Same hull as the player's skiff, shifted to the Magpie's magenta.
  ctx.filter = 'hue-rotate(125deg) saturate(1.4)';
  drawSkiff(ctx, { thrusting: rival.state !== 'claim' && rival.state !== 'jammed' && rival.state !== 'docked', onReserve: false, burnFlash: 0 }, [], time, 1.4);
  ctx.restore();
  const name = `RIVAL · THE ${RIVAL_NAME.toUpperCase()}`;
  const nameFont = `700 13px ${FONT}`;
  const stateFont = `600 11px ${FONT}`;
  // The label keeps clear of the HUD panels and the frame edge (render-labels.js).
  const at = scene ? placeLabel(scene, p.x, p.y, labelHalfWidth(ctx, [[nameFont, name], [stateFont, RIVAL_STATES[rival.state]]]), -62, 52) : { x: p.x, y: p.y - 62 };
  ctx.textAlign = 'center';
  ctx.font = nameFont;
  ctx.fillStyle = MAGENTA;
  ctx.fillText(name, at.x, at.y);
  ctx.font = stateFont;
  ctx.fillStyle = rival.state === 'jammed' ? '#7dff9a' : '#ffd0f0';
  ctx.fillText(RIVAL_STATES[rival.state], at.x, at.y + 15);
}

/** The Magpie's skiff at the origin of the current transform (title, summary). */
export function drawMagpieIcon(ctx, time, scale, thrusting = true) {
  ctx.save();
  ctx.filter = 'hue-rotate(125deg) saturate(1.4)';
  drawSkiff(ctx, { thrusting, onReserve: false, burnFlash: 0 }, [], time, scale);
  ctx.restore();
}

/** The Magpie and her claims on one sector chart. */
export function drawRivalOnChart(ctx, game, sector, toMap) {
  ctx.strokeStyle = RED;
  ctx.lineWidth = 1.5;
  for (const anomaly of sector.anomalies) {
    if (!anomaly.claimed) continue;
    const p = toMap(anomaly.x, anomaly.y);
    ctx.beginPath();
    ctx.moveTo(p.x - 3, p.y - 3);
    ctx.lineTo(p.x + 3, p.y + 3);
    ctx.moveTo(p.x + 3, p.y - 3);
    ctx.lineTo(p.x - 3, p.y + 3);
    ctx.stroke();
  }
  const rival = game.rival;
  if (rival.state === 'gone' || game.sectors[rival.sector] !== sector) return;
  const p = toMap(rival.x, rival.y);
  ctx.fillStyle = MAGENTA;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 6);
  ctx.lineTo(p.x + 5, p.y + 4);
  ctx.lineTo(p.x - 5, p.y + 4);
  ctx.closePath();
  ctx.fill();
}

// Short forms of the Magpie's states: the NAV row is 214 px wide.
const RIVAL_SHORT = { seek: 'seeking', claim: 'CLAIMING', haul: 'hauling', docked: 'docked', jump: 'to a gate', flee: 'fleeing storm', jammed: 'JAMMED' };

/** One HUD line about the Magpie: where she is and what she is doing. */
export function rivalLine(game) {
  const rival = game.rival;
  if (rival.state === 'gone') return `left the drift · ${rival.claims} claimed`;
  const where = rivalHere(game) ? 'HERE' : game.sectors[rival.sector].name;
  return `${where} · ${RIVAL_SHORT[rival.state]} · ${rival.claims} claimed`;
}
