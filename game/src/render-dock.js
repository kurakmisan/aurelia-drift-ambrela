// AURELIA DRIFT — the dock panel. Drawn beside the scene while the skiff is
// docked: the station's name and pitch, the ship's ore, credits, fuel and hull,
// four tabs (TRADE / CONTRACTS / YARD / LAB) and the open tab's rows, each a button
// with its number key. dockLayout() is the single source of every rectangle,
// so what is drawn and what is clickable can never disagree.
import { DOCK_TABS, dockRows } from './dock-menu.js';
import { AMBER, CYAN, FONT, GREEN, INK, MUTED, button, clamp, panel, wrapText } from './render-kit.js';

const HEAD = 138;
const FOOT = 58;

/** Rectangles of the dock panel for a view { w, h }: panel, tabs, rows, undock. */
export function dockLayout(view, game, tab) {
  const rows = dockRows(game, tab);
  const w = Math.min(430, view.w - 32);
  const rowH = clamp(Math.floor((view.h - 16 - HEAD - FOOT) / Math.max(rows.length, 4)), 26, 42);
  const h = HEAD + Math.max(rows.length, 4) * rowH + FOOT;
  const x = view.w >= 900 ? view.w - w - 16 : view.w / 2 - w / 2;
  const y = clamp(14, 8, Math.max(8, view.h - h - 8));
  const tabGap = 6;
  const tabW = (w - 32 - tabGap * (DOCK_TABS.length - 1)) / DOCK_TABS.length;
  return {
    panel: { x, y, w, h },
    rowH,
    tabs: DOCK_TABS.map((t, i) => ({ id: t.id, name: t.name, rect: { x: x + 16 + i * (tabW + tabGap), y: y + 96, w: tabW, h: 30 } })),
    rows: rows.map((row, i) => ({ row, rect: { x: x + 16, y: y + HEAD + i * rowH, w: w - 32, h: rowH - 4 } })),
    undock: { x: x + 16, y: y + h - FOOT + 10, w: w - 32, h: 38 },
  };
}

/** The dock panel's clickable rectangles, keyed 'tab:<id>', 'row:<n>' and 'undock'. */
export function dockButtons(view, game, tab) {
  const layout = dockLayout(view, game, tab);
  const buttons = { undock: layout.undock };
  for (const t of layout.tabs) buttons[`tab:${t.id}`] = t.rect;
  layout.rows.forEach((entry, i) => {
    if (entry.row.action) buttons[`row:${i}`] = entry.rect;
  });
  return buttons;
}

function drawRow(ctx, entry, index, rowH) {
  const { row, rect } = entry;
  const border = row.signed ? 'rgba(125, 255, 154, 0.45)' : row.enabled ? 'rgba(87, 230, 255, 0.55)' : 'rgba(138, 160, 184, 0.25)';
  panel(ctx, rect.x, rect.y, rect.w, rect.h, border);
  const twoLines = Boolean(row.note) && rowH >= 34;
  const baseline = rect.y + (twoLines ? 15 : rect.h / 2 + 5);
  ctx.textAlign = 'left';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = row.signed ? GREEN : row.enabled ? INK : MUTED;
  // A fitted upgrade is ticked; a signed contract is still open work until it pays.
  const key = row.action ? `[${index + 1}] ` : row.pending ? 'SIGNED · ' : row.signed ? '✓ ' : '';
  ctx.fillText(`${key}${row.label}`, rect.x + 10, baseline);
  ctx.textAlign = 'right';
  ctx.fillStyle = row.signed ? GREEN : AMBER;
  ctx.fillText(row.detail, rect.x + rect.w - 10, baseline);
  if (twoLines) {
    ctx.textAlign = 'left';
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = MUTED;
    ctx.fillText(wrapText(ctx, row.note, rect.w - 20)[0], rect.x + 10, rect.y + 30);
  }
}

export function drawDock(ctx, view, game, tab) {
  const layout = dockLayout(view, game, tab);
  const { x, y, w, h } = layout.panel;
  const ship = game.ship;
  const station = game.docked;
  const mid = x + w / 2;
  panel(ctx, x, y, w, h, 'rgba(87, 230, 255, 0.6)', 'rgba(5, 10, 22, 0.94)');
  ctx.textAlign = 'center';
  ctx.fillStyle = CYAN;
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText(`DOCKED — ${station.name.toUpperCase()}`, mid, y + 28);
  ctx.fillStyle = MUTED;
  ctx.font = `12px ${FONT}`;
  wrapText(ctx, station.description, w - 40).slice(0, 2).forEach((line, i) => ctx.fillText(line, mid, y + 48 + i * 15));
  ctx.fillStyle = INK;
  ctx.font = `600 12px ${FONT}`;
  const fuel = Math.round((ship.fuel / ship.stats.fuelMax) * 100);
  const hull = Math.round((ship.hull / ship.stats.hullMax) * 100);
  ctx.fillText(`ORE ${ship.ore}/${ship.stats.cargoMax} @ ${station.orePrice} cr  ·  ${game.credits} cr  ·  FUEL ${fuel}%  ·  HULL ${hull}%`, mid, y + 84, w - 28);
  for (const t of layout.tabs) {
    const open = t.id === tab;
    panel(ctx, t.rect.x, t.rect.y, t.rect.w, t.rect.h, open ? CYAN : 'rgba(138, 160, 184, 0.3)', open ? 'rgba(87, 230, 255, 0.16)' : undefined);
    ctx.textAlign = 'center';
    ctx.fillStyle = open ? CYAN : MUTED;
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(t.name, t.rect.x + t.rect.w / 2, t.rect.y + 20);
  }
  layout.rows.forEach((entry, i) => drawRow(ctx, entry, i, layout.rowH));
  if (layout.rows.length === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = MUTED;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('Nothing posted here right now.', mid, y + HEAD + 24);
  }
  button(ctx, layout.undock, 'UNDOCK', 'E   ·   TAB switches tab', true);
}
