// AURELIA DRIFT — the sky behind the flight view: the sector's colour wash,
// its seeded nebulae, the three-layer parallax starfield, and the sector's
// star — a burning one with rays, or the Umbra, a dead star in an accretion
// ring. Every function takes the frame `scene` = { ctx, w, h, camera, toScreen }.
import { FONT, VIOLET } from './render-kit.js';

/** The dark backdrop with the sector's tint washed across it. */
export function drawBackdrop(scene, sector) {
  const { ctx, w, h } = scene;
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, w, h);
  const wash = ctx.createLinearGradient(0, 0, w, h);
  wash.addColorStop(0, `${sector.tint}26`);
  wash.addColorStop(0.5, '#0a122600');
  wash.addColorStop(1, `${sector.nebulae[0].color}59`);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);
}

export function drawNebulae(scene, sector) {
  const { ctx, w, h, camera } = scene;
  for (const neb of sector.nebulae) {
    const sx = neb.x - camera.x + w / 2;
    const sy = neb.y - camera.y + h / 2;
    if (sx < -neb.r || sx > w + neb.r || sy < -neb.r || sy > h + neb.r) continue;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, neb.r);
    grad.addColorStop(0, neb.color + 'b4');
    grad.addColorStop(0.55, neb.color + '4a');
    grad.addColorStop(1, neb.color + '00');
    ctx.fillStyle = grad;
    ctx.fillRect(sx - neb.r, sy - neb.r, neb.r * 2, neb.r * 2);
  }
}

/** The parallax starfield: far layers slide slower than near ones, each star twinkles. */
export function drawStarfield(scene, sector, time) {
  const { ctx, w, h, camera } = scene;
  for (const star of sector.starfield) {
    const par = 0.25 + star.layer * 0.25;
    const sx = star.x * par - camera.x * par + w / 2;
    const sy = star.y * par - camera.y * par + h / 2;
    if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + star.phase);
    ctx.globalAlpha = tw * (0.5 + star.layer * 0.16);
    ctx.fillStyle = star.layer === 3 ? '#ffffff' : '#bcd2ff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r * (0.8 + star.layer * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSunName(ctx, star, p) {
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = star.dark ? VIOLET : 'rgba(255, 210, 122, 0.95)';
  ctx.fillText(star.name.toUpperCase(), p.x, p.y + star.radius + 34);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = 'rgba(255, 120, 120, 0.9)';
  ctx.fillText(star.dark ? 'DEAD STAR · CRUSHING GRAVITY' : 'STAR · KEEP CLEAR, HULL BURNS', p.x, p.y + star.radius + 50);
}

/** A burning star: glow, hot core and four slow rays. */
function drawBrightSun(ctx, star, p, time) {
  const flicker = 1 + 0.03 * Math.sin(time * 2.3);
  const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, star.radius * 2.1);
  glow.addColorStop(0, `${star.color2}8c`);
  glow.addColorStop(0.35, `${star.color}38`);
  glow.addColorStop(1, `${star.color}00`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, star.radius * 2.1, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(p.x - star.radius * 0.2, p.y - star.radius * 0.2, 0, p.x, p.y, star.radius * flicker);
  core.addColorStop(0, star.core);
  core.addColorStop(0.55, star.color2);
  core.addColorStop(1, star.color);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(p.x, p.y, star.radius * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `${star.color2}1a`;
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(time * 0.15 + (i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(star.radius * 1.5, -2);
    ctx.lineTo(star.radius * 1.5, 2);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** The Umbra: a black disc inside a tilted, turning accretion ring. */
function drawDarkSun(ctx, star, p, time) {
  const halo = ctx.createRadialGradient(p.x, p.y, star.radius * 0.8, p.x, p.y, star.radius * 2.4);
  halo.addColorStop(0, 'rgba(176, 140, 255, 0.45)');
  halo.addColorStop(1, 'rgba(176, 140, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(p.x, p.y, star.radius * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-0.3);
  ctx.scale(1, 0.34);
  for (let i = 0; i < 4; i += 1) {
    ctx.strokeStyle = `rgba(${200 + i * 14}, ${150 + i * 20}, 255, ${0.75 - i * 0.14})`;
    ctx.lineWidth = 10 - i * 2;
    ctx.beginPath();
    ctx.arc(0, 0, star.radius * (1.35 + i * 0.22), time * 0.5 + i, time * 0.5 + i + Math.PI * 1.7);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = star.core;
  ctx.beginPath();
  ctx.arc(p.x, p.y, star.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 208, 255, 0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** The sector's star with its name and warning, when it is anywhere near the frame. */
export function drawSun(scene, sector, time) {
  const { ctx, w, h } = scene;
  const star = sector.star;
  const p = scene.toScreen(star.x, star.y);
  if (p.x < -star.radius * 3 || p.x > w + star.radius * 3 || p.y < -star.radius * 3 || p.y > h + star.radius * 3) return;
  if (star.dark) drawDarkSun(ctx, star, p, time);
  else drawBrightSun(ctx, star, p, time);
  drawSunName(ctx, star, p);
}
