// AURELIA DRIFT — where a world label goes. Ships, drones and stations carry
// their names in the flight view, and the HUD panels sit over that view: a
// label that falls under a panel or off the bottom of the frame is cut. This
// module picks, for one two-line label, the nearest spot that is whole: above
// or below its owner, slid sideways if a panel is in the way.

/** Screen rectangles the HUD owns in the flight view (none of them while docked: the dock hides labels). */
function keepOut(view) {
  const wide = view.w >= 900;
  const roomy = view.w >= 1000;
  return [
    { x: 0, y: 0, w: 326, h: 296 },
    wide ? { x: view.w - 260, y: 0, w: 260, h: 346 } : { x: view.w - 174, y: 0, w: 174, h: 144 },
    roomy ? { x: 0, y: view.h - 202, w: Math.min(480, view.w - 526) + 24, h: 202 } : { x: 0, y: view.h - 240, w: view.w, h: 240 },
    { x: view.w - 506, y: view.h - 86, w: 506, h: 86 },
    // The storm clock, top centre.
    { x: Math.max(view.w / 2 - 115, 326) - 6, y: 0, w: 242, h: 74 },
  ];
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Place a two-line label for something drawn at (x, y) in the zoomed world
 * frame. `halfW` is half the label's width, `above` and `below` the offsets of
 * its first baseline over and under the owner (either may be null), all in
 * world-frame pixels. Returns { x, y } for the first baseline.
 */
export function placeLabel(scene, x, y, halfW, above, below) {
  const { w, h, zoom } = scene;
  const view = { w, h };
  const rects = keepOut(view);
  const toScreenX = (wx) => w / 2 + (wx - w / 2) * zoom;
  const toScreenY = (wy) => h / 2 + (wy - h / 2) * zoom;
  const fromScreenX = (sx) => w / 2 + (sx - w / 2) / zoom;
  const box = (lx, ly) => ({ x: toScreenX(lx - halfW), y: toScreenY(ly - 13), w: halfW * 2 * zoom, h: 30 * zoom });
  const whole = (lx, ly) => {
    const b = box(lx, ly);
    return b.x >= 2 && b.x + b.w <= w - 2 && b.y >= 2 && b.y + b.h <= h - 2 && !rects.some((r) => overlaps(b, r));
  };
  const offsets = [above, below].filter((offset) => offset !== null && offset !== undefined);
  for (const offset of offsets) if (whole(x, y + offset)) return { x, y: y + offset };
  // Slide sideways, a step at a time, as far as one label width.
  for (const offset of offsets) {
    for (let step = 12; step <= halfW * 2 + 60; step += 12) {
      for (const dir of [1, -1]) {
        const lx = x + dir * step;
        if (whole(lx, y + offset)) return { x: lx, y: y + offset };
      }
    }
  }
  // Nowhere whole (the owner itself is under a panel): keep it on the frame at least.
  const lx = fromScreenX(Math.min(w - 4 - halfW * zoom, Math.max(4 + halfW * zoom, toScreenX(x))));
  return { x: lx, y: y + offsets[0] };
}

/** Half the width of the wider of two label lines, each measured in its own font. */
export function labelHalfWidth(ctx, lines) {
  let width = 0;
  for (const [font, text] of lines) {
    ctx.font = font;
    width = Math.max(width, ctx.measureText(text).width);
  }
  return width / 2 + 4;
}
