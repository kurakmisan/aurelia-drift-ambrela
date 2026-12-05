// AURELIA DRIFT — the drawing kit every screen shares: the palette, the HUD
// font, and the few primitives the panels are made of (a framed panel, a
// gauge bar, a labelled button, word wrap). Nothing here knows about the game.
export const FONT = 'ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace';
export const INK = '#dfe9f5';
export const MUTED = '#8aa0b8';
export const CYAN = '#57e6ff';
export const VERMILION = '#ff5a3c';
export const AMBER = '#ffc357';
export const GREEN = '#7dff9a';
export const RED = '#ff5a5a';
export const VIOLET = '#b08cff';

// Players who ask their system for less motion get a steadier picture: prompts
// hold instead of blinking, the title's fly-past and the storm wall stop rippling.
export const REDUCED_MOTION = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function panel(ctx, x, y, w, h, border, fill) {
  ctx.fillStyle = fill ?? 'rgba(7, 13, 27, 0.82)';
  ctx.strokeStyle = border ?? 'rgba(87, 230, 255, 0.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
}

export function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg ?? 'rgba(255, 255, 255, 0.10)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w * clamp(frac, 0, 1)), h, 3);
  ctx.fill();
}

/** A two-line button: the label, and under it the key that does the same thing. */
export function button(ctx, rect, label, key, enabled) {
  panel(ctx, rect.x, rect.y, rect.w, rect.h, enabled ? 'rgba(87, 230, 255, 0.55)' : 'rgba(138, 160, 184, 0.3)');
  ctx.textAlign = 'center';
  ctx.fillStyle = enabled ? INK : MUTED;
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + (key ? -1 : 5));
  if (key) {
    ctx.fillStyle = MUTED;
    ctx.font = `10px ${FONT}`;
    ctx.fillText(key, rect.x + rect.w / 2, rect.y + rect.h / 2 + 13);
  }
}
