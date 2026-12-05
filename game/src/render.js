// AURELIA DRIFT — the frame. createRenderer() owns the canvas, the camera and
// the zoom, and draw() composes one frame from the modules that each draw one
// thing: render-sky.js (backdrop, nebulae, starfield, the star),
// render-bodies.js (planets, moons, stations), render-field.js (belts,
// squalls, gates, asteroids, anomalies, the scan ring), render-rival.js,
// render-lamprey.js, render-storm.js, render-skiff.js, render-particles.js,
// then the HUD, the dock panel, the refit board, the charts and the full
// screens. Nothing here touches the simulation state.
import { WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { AMBER, FONT, clamp } from './render-kit.js';
import { drawPlanet, drawStation } from './render-bodies.js';
import { dockButtons, dockLayout, drawDock } from './render-dock.js';
import { drawAnomalies, drawAsteroids, drawBelts, drawGate, drawScanPing, drawSqualls } from './render-field.js';
import { drawHud, hudButtonRects, hudPanelRects } from './render-hud.js';
import { drawLampreys } from './render-lamprey.js';
import { createParticles } from './render-particles.js';
import { drawRefitBoard } from './render-refit.js';
import { drawRival } from './render-rival.js';
import { drawChartScreen, drawPaused, drawTitle, titleButtons } from './render-screens.js';
import { drawSkiff } from './render-skiff.js';
import { drawBackdrop, drawNebulae, drawStarfield, drawSun } from './render-sky.js';
import { drawStormWall } from './render-storm.js';
import { drawSummary } from './render-summary.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';

/** The flight view is drawn larger than life on roomy screens, so the skiff and worlds read at a glance. */
function zoomFor(w, h) {
  return w >= 900 && h >= 600 ? 1.3 : 1;
}

/** The skiff in the flight view, with the mining beam and its progress ring while she works a body. */
function drawShip(scene, game, time) {
  const { ctx } = scene;
  const ship = game.ship;
  const at = scene.toScreen(ship.x, ship.y);
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(ship.angle);
  drawSkiff(ctx, ship, game.upgrades, time, 1.5);
  ctx.restore();
  if (!game.mining) return;
  const body = [...game.sector.planets, ...game.sector.asteroids].find((b) => b.id === game.mining.bodyId);
  if (!body) return;
  const to = scene.toScreen(body.x, body.y);
  ctx.strokeStyle = 'rgba(255, 195, 87, 0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(at.x, at.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(at.x, at.y, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = AMBER;
  ctx.beginPath();
  ctx.arc(at.x, at.y, 26, -Math.PI / 2, -Math.PI / 2 + game.mining.progress * Math.PI * 2);
  ctx.stroke();
  ctx.font = `600 10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = AMBER;
  ctx.fillText('MINING', at.x, at.y - 32);
}

/** Darkened corners, so the HUD panels at the edges sit on calmer ground. */
function drawVignette(scene) {
  const { ctx, w, h } = scene;
  const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.75);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

/** The whole flight view, back to front, under the camera's zoom. */
function drawWorld(scene, game, time, particles) {
  const { ctx, w, h } = scene;
  const sector = game.sector;
  drawBackdrop(scene, sector);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(scene.zoom, scene.zoom);
  ctx.translate(-w / 2, -h / 2);
  drawNebulae(scene, sector);
  drawStarfield(scene, sector, time);
  drawBelts(scene, sector, time);
  drawSun(scene, sector, time);
  for (const planet of sector.planets) drawPlanet(scene, sector, planet, time, true);
  for (const gate of sector.gates) drawGate(scene, game.sectors, gate, time);
  for (const station of sector.stations) drawStation(scene, station, time, game.docked === station);
  drawAsteroids(scene, sector, time);
  drawAnomalies(scene, sector, time);
  drawSqualls(scene, sector, time);
  drawStormWall(ctx, { w, h }, game, time, scene.toScreen);
  drawRival(ctx, game, time, scene.toScreen, scene);
  drawLampreys(ctx, game, time, scene.toScreen, scene);
  drawScanPing(scene, game.scan.ping, game.ship.stats.scanRadius);
  drawShip(scene, game, time);
  particles.draw(scene);
  ctx.restore();
  drawVignette(scene);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = createParticles();
  const camera = { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 };
  let viewW = 1280;
  let viewH = 800;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  /** The frame every drawing module works in: canvas, size, camera and the world-to-screen map. */
  function sceneAt(cam) {
    return {
      ctx,
      w: viewW,
      h: viewH,
      camera: cam,
      zoom: zoomFor(viewW, viewH),
      toScreen: (x, y) => ({ x: x - cam.x + viewW / 2, y: y - cam.y + viewH / 2 }),
    };
  }

  /** Follow the skiff, stopping a little past the sector's edges. */
  function followShip(ship) {
    const zoom = zoomFor(viewW, viewH);
    const halfW = viewW / 2 / zoom;
    const halfH = viewH / 2 / zoom;
    camera.x = clamp(ship.x, halfW - 160, WORLD_WIDTH - halfW + 160);
    camera.y = clamp(ship.y, halfH - 160, WORLD_HEIGHT - halfH + 160);
  }

  /** Clickable rectangles of the current screen, keyed by button name. */
  function hudButtons(game, screen, ui) {
    const view = { w: viewW, h: viewH };
    if (screen === SCREEN_TITLE) return titleButtons(view);
    if (screen !== SCREEN_PLAY || ui.chart) return null;
    if (game.docked) return dockButtons(view, game, ui.dockTab);
    return hudButtonRects(view);
  }

  /** True when a flight-screen click lands on a HUD panel rather than open space. */
  function onPanel(game, screen, x, y) {
    if (screen !== SCREEN_PLAY || game.docked) return false;
    return hudPanelRects({ w: viewW, h: viewH }).some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  }

  function draw(game, screen, ui) {
    const time = ui.time;
    const view = { w: viewW, h: viewH };
    if (screen === SCREEN_TITLE) {
      // The title borrows one planet, drawn at a chosen screen point.
      drawTitle(ctx, view, game, ui, (planet, sx, sy) => {
        drawPlanet(sceneAt({ x: planet.x - sx + viewW / 2, y: planet.y - sy + viewH / 2 }), game.sector, planet, time, false);
      });
      return;
    }
    followShip(game.ship);
    const scene = sceneAt(camera);
    drawWorld(scene, game, time, particles);
    if (screen === SCREEN_SUMMARY) {
      drawSummary(ctx, view, game, ui);
      return;
    }
    const viewBox = { x: camera.x - viewW / 2 / scene.zoom, y: camera.y - viewH / 2 / scene.zoom, w: viewW / scene.zoom, h: viewH / scene.zoom };
    drawHud(ctx, view, game, ui, viewBox);
    if (game.docked) {
      drawDock(ctx, view, game, ui.dockTab);
      drawRefitBoard(ctx, view, game, time, dockLayout(view, game, ui.dockTab).panel.x);
    }
    if (ui.chart) drawChartScreen(ctx, view, game);
    if (screen === SCREEN_PAUSED) drawPaused(ctx, view);
  }

  return {
    draw,
    hudButtons,
    onPanel,
    spawnEffects: particles.spawnEffects,
    updateParticles: particles.update,
    resize,
    view() {
      return { w: viewW, h: viewH };
    },
    camera() {
      return { x: camera.x, y: camera.y, zoom: zoomFor(viewW, viewH) };
    },
  };
}
