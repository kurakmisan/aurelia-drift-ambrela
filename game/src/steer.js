// AURELIA DRIFT — obstacle steering for the opponents. The Magpie and the
// Lamprey drones do not fly straight lines through rock: each step they ask
// for a heading toward their target and get one bent round whatever is in the
// way — the star, planets, asteroids and (for the Magpie) radiation belts.
// Pure geometry, no randomness: the same position always gives the same heading.

/** The circles a flyer keeps out of in `sector`: body radius plus `pad`; belts only with `belts`. */
export function sectorObstacles(sector, pad, belts) {
  const list = [{ x: sector.star.x, y: sector.star.y, r: sector.star.radius + pad + 40 }];
  for (const planet of sector.planets) list.push({ x: planet.x, y: planet.y, r: planet.radius + pad });
  for (const rock of sector.asteroids) list.push({ x: rock.x, y: rock.y, r: rock.radius + pad });
  if (belts) for (const belt of sector.belts) list.push({ x: belt.x, y: belt.y, r: belt.radius + pad });
  return list;
}

/**
 * Unit heading from (x, y) toward (tx, ty), bent round the first obstacle on
 * the way. An obstacle that holds the target itself is ignored: the flyer has
 * business inside it. Returns { x, y, blocked }.
 */
export function steerAround(x, y, tx, ty, obstacles) {
  const dx = tx - x;
  const dy = ty - y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  let hit = null;
  let hitAlong = Infinity;
  for (const o of obstacles) {
    if (Math.hypot(tx - o.x, ty - o.y) < o.r) continue;
    const rx = o.x - x;
    const ry = o.y - y;
    const away = Math.hypot(rx, ry);
    const along = rx * ux + ry * uy;
    const inside = away < o.r;
    if (!inside && (along <= 0 || along - o.r >= dist)) continue;
    if (!inside && Math.abs(rx * uy - ry * ux) >= o.r) continue;
    const order = inside ? -1 : along;
    if (order < hitAlong) {
      hit = { o, rx, ry, away };
      hitAlong = order;
    }
  }
  if (!hit) return { x: ux, y: uy, blocked: false };
  const { o, rx, ry, away } = hit;
  // Which side of the obstacle's centre the straight line passes: go round that side.
  const side = ux * ry - uy * rx > 0 ? -1 : 1;
  const base = Math.atan2(ry, rx);
  if (away <= o.r) {
    // Inside the keep-out ring: slide out along the tangent.
    const nx = -rx / (away || 1);
    const ny = -ry / (away || 1);
    const sx = nx * 0.7 + -ny * side * -0.7;
    const sy = ny * 0.7 + nx * side * -0.7;
    const len = Math.hypot(sx, sy) || 1;
    return { x: sx / len, y: sy / len, blocked: true };
  }
  const angle = base + side * (Math.asin(Math.min(1, o.r / away)) + 0.06);
  return { x: Math.cos(angle), y: Math.sin(angle), blocked: true };
}
