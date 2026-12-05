// AURELIA DRIFT — the refit board shown beside the dock panel on roomy
// screens: the skiff drawn large with her fitted parts, all sixteen upgrade
// slots in their two bays, and the numbers she currently flies by.
import { AMBER, CYAN, FONT, GREEN, INK, MUTED, panel } from './render-kit.js';
import { drawSkiff } from './render-skiff.js';
import { UPGRADES, upgradesInBay } from './upgrades.js';
import { contractSlots } from './contracts.js';

const MIN_VIEW_WIDTH = 1000;
const MIN_VIEW_HEIGHT = 620;
// Header 42 + skiff box 150 + gap 26 + bay heading 8 + eight rows of 24 + foot 14.
const BOARD_HEIGHT = 432;
const BAYS = [
  { id: 'yard', name: 'YARD — FLIGHT AND SURVIVAL' },
  { id: 'lab', name: 'LAB — SURVEY AND TRADE' },
];

/** The numbers the fitted upgrades have changed, as label / value pairs. */
function flightNumbers(game) {
  const s = game.ship.stats;
  return [
    ['FUEL TANK', `${Math.round(s.fuelMax)}`],
    ['HULL', `${Math.round(s.hullMax)}`],
    ['THRUST', `${Math.round(s.thrust)}`],
    ['SCAN RANGE', `${Math.round(s.scanRadius / 100)} km`],
    ['SCAN CHARGE', `${s.scanCooldown} s`],
    ['ORE HOLD', `${s.cargoMax}`],
    ['MINE CYCLE', `${s.mineSeconds} s`],
    ['CONTRACTS', `${contractSlots(game)} at once`],
  ];
}

function drawBay(ctx, game, bay, x, y, w) {
  ctx.textAlign = 'left';
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = CYAN;
  ctx.fillText(bay.name, x, y);
  upgradesInBay(bay.id).forEach((upgrade, i) => {
    const fitted = game.upgrades.includes(upgrade.id);
    const top = y + 8 + i * 24;
    panel(ctx, x, top, w, 20, fitted ? 'rgba(125, 255, 154, 0.6)' : 'rgba(138, 160, 184, 0.25)', fitted ? 'rgba(125, 255, 154, 0.12)' : undefined);
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = fitted ? GREEN : MUTED;
    ctx.fillText(`${fitted ? '✓' : '·'} ${upgrade.name}`, x + 8, top + 14, w - 70);
    ctx.textAlign = 'right';
    ctx.fillStyle = fitted ? GREEN : AMBER;
    ctx.fillText(fitted ? 'FITTED' : `${upgrade.cost} cr`, x + w - 8, top + 14);
  });
}

/** Draw the refit board left of a dock panel that starts at `dockX`. */
export function drawRefitBoard(ctx, view, game, time, dockX) {
  if (view.w < MIN_VIEW_WIDTH || view.h < MIN_VIEW_HEIGHT) return;
  const x = 16;
  const w = Math.min(620, dockX - 32);
  // Sized to its content and set on the bottom edge, so the ship panel above stays readable.
  const h = Math.min(BOARD_HEIGHT, view.h - 176);
  const y = view.h - 16 - h;
  panel(ctx, x, y, w, h, 'rgba(87, 230, 255, 0.45)', 'rgb(5, 10, 22)');
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText('SKIFF REFIT', x + 16, y + 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = game.upgrades.length > 0 ? GREEN : MUTED;
  ctx.fillText(`${game.upgrades.length} / ${UPGRADES.length} FITTED`, x + w - 16, y + 28);

  // The skiff, large, with whatever is bolted on.
  const shipBox = { x: x + 16, y: y + 42, w: w * 0.42, h: 150 };
  panel(ctx, shipBox.x, shipBox.y, shipBox.w, shipBox.h, 'rgba(138, 160, 184, 0.25)', 'rgba(10, 18, 36, 0.9)');
  ctx.save();
  ctx.translate(shipBox.x + shipBox.w / 2 + 6, shipBox.y + shipBox.h / 2);
  ctx.rotate(-0.18);
  drawSkiff(ctx, { thrusting: false, onReserve: false, burnFlash: 0 }, game.upgrades, time, 3);
  ctx.restore();

  const numbers = flightNumbers(game);
  const colX = shipBox.x + shipBox.w + 16;
  const colW = x + w - 16 - colX;
  numbers.forEach(([label, value], i) => {
    const rowY = shipBox.y + 14 + i * 18.5;
    ctx.textAlign = 'left';
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = MUTED;
    ctx.fillText(label, colX, rowY);
    ctx.textAlign = 'right';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = INK;
    ctx.fillText(value, colX + colW, rowY);
  });

  const bayW = (w - 48) / 2;
  const bayY = shipBox.y + shipBox.h + 26;
  if (bayY + 8 + 8 * 24 > y + h) return;
  BAYS.forEach((bay, i) => drawBay(ctx, game, bay, x + 16 + i * (bayW + 16), bayY, bayW));
}
