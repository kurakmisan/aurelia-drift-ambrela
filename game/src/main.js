// AURELIA DRIFT — boot and the one loop. Input is read every frame, the pure
// simulation advances in fixed 1/60 s steps, and the renderer paints what is
// there. The game moves between four screens: title, play, paused and the
// mission summary. ?seed=N fixes the sector; ?storm=N shortens the mission
// (a testing option — the storm still ends the run when it arrives).
import { TOTAL_ANOMALIES } from './sector-charts.js';
import { BEST_KEY, DEFAULT_SEED, MEDALS_KEY, STEP, TOAST_SECONDS } from './config.js';
import { createGame, stepGame } from './simulation.js';
import { createDebugHandle } from './debug-handle.js';
import { ACTION_CHART, ACTION_CONFIRM, ACTION_INTERACT, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, ACTION_SCAN, ACTION_TAB, createInput } from './input.js';
import { dockRows, nextDockTab } from './dock-menu.js';
import { earnedMedals } from './medals.js';
import { MODES, findMode } from './modes.js';
import { createAudio } from './audio.js';
import { SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE, createRenderer } from './render.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : DEFAULT_SEED;
const stormParam = Number.parseFloat(params.get('storm') ?? '');
// undefined leaves the clock to the chosen mode; ?storm=N is the testing override.
const stormSeconds = Number.isFinite(stormParam) && stormParam > 5 && stormParam <= 3600 ? stormParam : undefined;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();
let screen = SCREEN_TITLE;
let best = 0;
// What the screens need beyond the game itself: the chosen mode, the open dock
// tab, whether the drift chart is up, and the medals earned so far.
const ui = { time: 0, best, mode: findMode(params.get('mode')).id, dockTab: 'trade', chart: false, medals: readMedals(), runMedals: [], summaryAt: 0, restartArmedAt: -10 };
best = readBest();
ui.best = best;
let game = createGame(seed, stormSeconds, ui.mode);
// Edge actions (scan, interact, dock trade) wait here for the next fixed step,
// so one key press is exactly one game action however fast the frames run.
let pending = { scan: false, interact: false, dockAction: null };
let accumulator = 0;
let last = performance.now();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(`${BEST_KEY}-${ui.mode}`) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(`${BEST_KEY}-${ui.mode}`, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function readMedals() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(MEDALS_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function saveMedals(list) {
  try {
    window.localStorage.setItem(MEDALS_KEY, JSON.stringify(list));
  } catch {
    // Storage off: medals then last this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

// Events worth reading aloud: the screen-reader line gets the same news the
// Captain's Log does — finds, trades, docking, hull strikes and storm warnings.
const SPOKEN_EVENTS = ['discovered:', 'sold', 'refuel', 'repair', 'docked', 'undock', 'relay-hint', 'collision:', 'storm-warning', 'fuel-empty', 'jump', 'upgrade', 'contract-signed', 'contract-done:', 'hazard:', 'rival-claim', 'rival-jammed'];

function announceEvent(event) {
  if (!SPOKEN_EVENTS.some((prefix) => event.startsWith(prefix))) return;
  const latest = game.log[game.log.length - 1];
  if (latest) announce(`${latest.text} Credits ${game.credits}, fuel ${Math.round(game.ship.fuel)} percent.`);
}

function clearPending() {
  pending = { scan: false, interact: false, dockAction: null };
}

function startGame() {
  game = createGame(seed, stormSeconds, ui.mode);
  screen = SCREEN_PLAY;
  ui.dockTab = 'trade';
  ui.chart = false;
  clearPending();
  audio.ensure();
  announce(`${findMode(ui.mode).name}. Scan, mine, trade, sign contracts and jump between five sectors, ahead of the Magpie.`);
}

function endGame() {
  screen = SCREEN_SUMMARY;
  audio.setThrust(false);
  // Records are kept per mode, from the banked figure; Free Drift is not scored.
  best = readBest();
  if (findMode(game.mode).scored && game.banked > best) {
    best = game.banked;
    saveBest(best);
  }
  ui.best = best;
  ui.runMedals = earnedMedals(game);
  ui.summaryAt = performance.now() / 1000;
  ui.chart = false;
  const fresh = ui.runMedals.filter((id) => !ui.medals.includes(id));
  if (fresh.length > 0) {
    ui.medals = [...ui.medals, ...fresh];
    saveMedals(ui.medals);
  }
  announce(`Run over. ${game.banked} credits banked, ${game.discoveries} of ${TOTAL_ANOMALIES} discoveries, ${game.contracts.done.length} contracts, ${ui.runMedals.length} medals. Best ${best}.`);
}

function hitButton(x, y) {
  if (ui.chart) return 'chart';
  const buttons = renderer.hudButtons(game, screen, ui);
  if (buttons) {
    for (const [name, rect] of Object.entries(buttons)) {
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) return name;
    }
  }
  if (screen === SCREEN_TITLE || screen === SCREEN_SUMMARY) return 'confirm';
  if (screen === SCREEN_PAUSED) return 'pause';
  if (renderer.onPanel(game, screen, x, y)) return 'panel';
  return null;
}

const input = createInput(canvas, hitButton);

function readThrust() {
  const thrust = input.thrust(renderer.camera(), renderer.view().w, renderer.view().h);
  if (thrust.pointer) {
    const dx = thrust.x - game.ship.x;
    const dy = thrust.y - game.ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 30) return { x: 0, y: 0 };
    const mag = Math.min(1, dist / 240);
    return { x: (dx / dist) * mag, y: (dy / dist) * mag };
  }
  return { x: thrust.x, y: thrust.y };
}

function pause() {
  screen = SCREEN_PAUSED;
  clearPending();
  audio.setThrust(false);
  announce('Paused.');
}

/** Title screen: 1/2/3 or a click picks the flight mode. */
function chooseMode(digit, panelButton) {
  const picked = panelButton?.startsWith('mode:') ? findMode(panelButton.slice(5)) : MODES[digit - 1];
  if (!picked || picked.id === ui.mode) return;
  ui.mode = picked.id;
  best = readBest();
  ui.best = best;
  game = createGame(seed, stormSeconds, ui.mode);
  audio.click();
  announce(`${picked.name}. ${picked.text}`);
}

/** Docked: Tab or a tab click switches the panel; a digit or a row click acts. */
function handleDock(actions, digit, panelButton) {
  const tabClicked = panelButton?.startsWith('tab:');
  if (actions & ACTION_TAB) ui.dockTab = nextDockTab(ui.dockTab);
  if (tabClicked) ui.dockTab = panelButton.slice(4);
  if (actions & ACTION_TAB || tabClicked) {
    audio.click();
    announce(`${ui.dockTab} tab.`);
    return;
  }
  const index = panelButton?.startsWith('row:') ? Number(panelButton.slice(4)) : digit - 1;
  const row = dockRows(game, ui.dockTab)[index];
  if (!row) return;
  if (row.enabled && row.action) pending.dockAction = row.action;
  else {
    // A refused order says why on screen as well as to the status line.
    const why = row.signed ? `${row.label} is already yours.` : `${row.label}: not available — ${row.detail}.`;
    audio.error();
    game.toast = { text: why, until: game.elapsed + TOAST_SECONDS };
    announce(why);
  }
}

function handleActions() {
  const actions = input.takeActions();
  const digit = input.takeDigit();
  const panelButton = input.takePanelButton();
  if (actions & ACTION_MUTE) {
    audio.setMuted(!audio.isMuted());
    announce(audio.isMuted() ? 'Sound off.' : 'Sound on.');
  }
  if (actions & ACTION_RESTART) {
    // Mid-flight, R must be pressed twice within two seconds: it sits beside E.
    const armed = ui.time - ui.restartArmedAt < 2;
    if (screen === SCREEN_PLAY && !armed) {
      ui.restartArmedAt = ui.time;
      game.toast = { text: 'Press R again to abandon this run.', until: game.elapsed + 2 };
      announce('Press R again to abandon this run.');
    } else if (screen !== SCREEN_TITLE) {
      ui.restartArmedAt = -10;
      startGame();
    }
    return;
  }
  if (screen === SCREEN_TITLE) {
    chooseMode(digit, panelButton);
    if (actions & ACTION_CONFIRM) startGame();
    return;
  }
  if (screen === SCREEN_SUMMARY) {
    if (actions & ACTION_CONFIRM) startGame();
    return;
  }
  if (actions & ACTION_PAUSE) {
    if (screen === SCREEN_PLAY) pause();
    else {
      screen = SCREEN_PLAY;
      announce('Flying.');
    }
    return;
  }
  if (screen !== SCREEN_PLAY) return;
  if (actions & ACTION_CHART) {
    ui.chart = !ui.chart;
    clearPending();
    announce(ui.chart ? 'Drift chart open. Flight holds.' : 'Chart closed.');
    return;
  }
  if (ui.chart) return;
  if (game.docked) handleDock(actions, digit, panelButton);
  if (actions & ACTION_SCAN) pending.scan = true;
  if (actions & ACTION_INTERACT) pending.interact = true;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, MAX_FRAME);
  last = now;
  accumulator += dt;
  handleActions();
  if (screen === SCREEN_PLAY && !ui.chart) {
    let firstStep = true;
    while (accumulator >= STEP && screen === SCREEN_PLAY) {
      const thrust = readThrust();
      const stepInput = firstStep
        ? { thrustX: thrust.x, thrustY: thrust.y, scan: pending.scan, interact: pending.interact, dockAction: pending.dockAction }
        : { thrustX: thrust.x, thrustY: thrust.y, scan: false, interact: false, dockAction: null };
      firstStep = false;
      clearPending();
      stepGame(game, stepInput, STEP);
      accumulator -= STEP;
      if (game.over) {
        endGame();
        break;
      }
    }
    if (screen === SCREEN_PLAY) {
      audio.setThrust(game.ship.thrusting && !game.docked);
      const events = game.events.splice(0);
      renderer.spawnEffects(events, game);
      for (const event of events) {
        if (event === 'scan') audio.ping();
        else if (event.startsWith('discovered:')) audio.chime();
        else if (event === 'mined') audio.clank();
        else if (event === 'docked') audio.dock();
        else if (event === 'sold' || event === 'refuel' || event === 'repair') audio.coin();
        else if (event.startsWith('collision:')) audio.error();
        else if (event === 'storm-warning' || event.startsWith('hazard:')) audio.alarm();
        else if (event === 'jump') audio.jump();
        else if (event === 'upgrade' || event === 'contract-signed') audio.coin();
        else if (event.startsWith('contract-done:')) audio.chime();
        announceEvent(event);
      }
      renderer.updateParticles(STEP);
    }
  } else {
    accumulator = 0;
    audio.setThrust(false);
  }
  ui.time = now / 1000;
  renderer.draw(game, screen, ui);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === SCREEN_PLAY) pause();
});

announce('Aurelia Drift. Press Space or click to launch.');
requestAnimationFrame(frame);

// The maker's test handle, off unless the page is opened with ?debug=1. It lets
// the play-test and screenshot drivers read live state and steer with real
// keys; an ordinary visit never gets it, so hidden anomalies stay hidden.
if (params.get('debug') === '1') {
  window.__aurelia = createDebugHandle({
    game: () => game,
    screen: () => screen,
    seed,
    buttons: () => renderer.hudButtons(game, screen, ui),
    ui: () => ({ mode: ui.mode, dockTab: ui.dockTab, chart: ui.chart, runMedals: ui.runMedals, best: ui.best }),
  });
}
