// AURELIA DRIFT — the pure simulation core. No DOM, no audio, no canvas: the
// same createGame/stepGame drives the browser loop, the screenshot poses and the
// headless determinism test, so a state the tests prove is a state the player gets.
import { FLYBY_RANGE, TOAST_SECONDS, UNFILED_SHARE } from './config.js';
import { stepStormFront } from './storm-front.js';
import { createRival, stepRival } from './rival.js';
import { stepLampreys } from './lampreys.js';
import { createRandom } from './rng.js';
import { createSectors } from './sector.js';
import { createShip, stepShip } from './ship.js';
import { createScan, stepScan, tryScan } from './scan.js';
import { addLog, formatLogTime } from './captain-log.js';
import { nearestMineable, nearestStation, stepMining, tryDockAction, tryInteract } from './mining.js';
import { acceptContract, bump, settleContracts } from './contracts.js';
import { buyUpgrade } from './upgrades.js';
import { stepHazards } from './hazards.js';
import { nearestGate, tryJump } from './jump-gates.js';
import { createRecorder, markFlight, recordFlight } from './flight-recorder.js';
import { findMode } from './modes.js';

/** A new run. `stormSeconds` overrides the mode's clock (the ?storm= test option). */
export function createGame(seed, stormSeconds, modeId) {
  const random = createRandom(seed);
  const sectors = createSectors(random);
  const mode = findMode(modeId);
  const game = {
    seed,
    mode: mode.id,
    extraContracts: mode.extraContracts,
    stormSeconds: stormSeconds ?? mode.seconds,
    banked: 0,
    inStorm: false,
    sectors,
    sector: sectors[0],
    ship: createShip(sectors[0].spawn),
    scan: createScan(),
    mining: null,
    docked: null,
    log: [],
    events: [],
    elapsed: 0,
    timeLeft: stormSeconds ?? mode.seconds,
    credits: 0,
    oreSold: 0,
    distanceFlown: 0,
    discoveries: 0,
    jumps: 0,
    counters: {},
    contracts: { active: [], done: [] },
    upgrades: [],
    recorder: createRecorder(),
    rival: createRival(sectors),
    hazardZone: null,
    losses: { strikes: 0, belts: 0, squalls: 0, storm: 0, lampreys: 0 },
    lastFind: null,
    over: false,
    endReason: null,
    toast: null,
    stormWarned: { 60: false, 30: false, 10: false },
    approached: {},
    near: {},
  };
  sectors[0].visited = true;
  const clock = Number.isFinite(game.timeLeft) ? `Storm ETA ${formatLogTime(game.timeLeft)}.` : 'No storm on the charts.';
  addLog(game.log, 0, `Launched from Port Aurelia. ${clock}`, 'info');
  return game;
}

export function sectorIndex(game) {
  return game.sectors.indexOf(game.sector);
}

function setToast(game, text) {
  game.toast = { text, until: game.elapsed + TOAST_SECONDS };
}

/** Log each body the first time the skiff nears it; count every fresh fly-by of a planet. */
function checkApproach(game) {
  const ship = game.ship;
  const bodies = [...game.sector.planets, ...game.sector.stations];
  for (const body of bodies) {
    const isNear = Math.hypot(ship.x - body.x, ship.y - body.y) < body.radius + FLYBY_RANGE;
    if (isNear && !game.near[body.id] && body.kind === 'planet') bump(game, `flyby:${body.id}`);
    game.near[body.id] = isNear;
    if (isNear && !game.approached[body.id]) {
      game.approached[body.id] = true;
      addLog(game.log, game.elapsed, `Approaching ${body.name}. ${body.description}`, 'info');
    }
  }
}

function checkStormWarnings(game) {
  for (const mark of [60, 30, 10]) {
    if (!game.stormWarned[mark] && game.timeLeft <= mark && game.timeLeft > 0) {
      game.stormWarned[mark] = true;
      addLog(game.log, game.elapsed, `Warning: solar storm ${mark} seconds out. Wrap up the run.`, 'warning');
      game.events.push('storm-warning');
    }
  }
}

function endRun(game, reason, text) {
  game.over = true;
  game.endReason = reason;
  // Only a filed log banks the whole purse; the storm and a lost skiff keep half.
  const share = reason === 'filed' ? 1 + findMode(game.mode).filedBonus : UNFILED_SHARE;
  game.banked = Math.round(game.credits * share);
  game.events.push('mission-end');
  addLog(game.log, game.elapsed, text, reason === 'filed' ? 'trade' : 'warning');
}

/** A dock-panel order: a trade, signing a contract, fitting an upgrade or filing the log. */
function runDockAction(game, action) {
  if (action.startsWith('accept:')) return acceptContract(game, action.slice('accept:'.length));
  if (action.startsWith('buy:')) return buyUpgrade(game, action.slice('buy:'.length));
  if (action === 'file') {
    if (!game.docked || game.docked.id !== 'port-aurelia') return { ok: false, error: 'The log is filed at Port Aurelia, the home port.' };
    endRun(game, 'filed', 'Log filed at Port Aurelia. Home before the storm.');
    return { ok: true, text: 'Log filed.' };
  }
  return tryDockAction(game, action);
}

/** E in open space: a gate in range jumps, otherwise dock, undock or mine. */
function runInteract(game) {
  if (!game.docked && !nearestStation(game)) {
    const gate = nearestGate(game);
    if (gate) return tryJump(game, gate);
  }
  return tryInteract(game);
}

function flyShip(game, input, dt) {
  const before = { x: game.ship.x, y: game.ship.y, hull: game.ship.hull, fuel: game.ship.fuel };
  const events = stepShip(game.ship, game.sector, { x: input.thrustX, y: input.thrustY }, dt, game.elapsed);
  for (const event of events) {
    game.events.push(event);
    if (event === 'fuel-empty') {
      addLog(game.log, game.elapsed, 'Fuel dry — reserve thrusters only. Limp to a station and refuel.', 'warning');
      setToast(game, 'Fuel empty — reserve thrusters only. Limp to a station.');
    } else if (event === 'star-burn') {
      setToast(game, `Too close to ${game.sector.star.name} — hull burning!`);
    } else if (event.startsWith('collision:')) {
      const name = event.slice('collision:'.length);
      addLog(game.log, game.elapsed, `Hull strike on ${name} — integrity ${Math.round(game.ship.hull)}%.`, 'warning');
    }
  }
  game.distanceFlown += Math.hypot(game.ship.x - before.x, game.ship.y - before.y);
  // What the run lost and to what: the summary's analysis reads these.
  game.losses.strikes += before.hull - game.ship.hull;
  const hullMid = game.ship.hull;
  const fuelMid = game.ship.fuel;
  stepHazards(game, dt);
  game.losses.belts += hullMid - game.ship.hull;
  game.losses.squalls += fuelMid - game.ship.fuel;
  stepStormFront(game, dt);
  checkApproach(game);
  stepMining(game, dt);
}

/** Pin this step's finds, docks and jumps to the flight recorder's route. */
function markEvents(game, firstEvent) {
  const index = sectorIndex(game);
  for (let i = firstEvent; i < game.events.length; i += 1) {
    const event = game.events[i];
    if (event.startsWith('discovered:')) markFlight(game.recorder, 'find', index, game.ship);
    else if (event === 'docked') markFlight(game.recorder, 'dock', index, game.ship);
    else if (event === 'jump') markFlight(game.recorder, 'jump', index, game.ship);
  }
}

/**
 * One fixed step. `input` is { thrustX, thrustY, scan, interact, dockAction } —
 * scan/interact are edge flags (true only on the step the key was pressed).
 */
export function stepGame(game, input, dt) {
  if (game.over) return;
  const firstEvent = game.events.length;
  game.elapsed += dt;
  game.timeLeft -= dt;
  checkStormWarnings(game);
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    endRun(game, 'storm', 'Solar storm arrived — mission over. The drift keeps the rest of its secrets.');
    return;
  }
  if (game.toast && game.elapsed > game.toast.until) game.toast = null;

  // A toast reports the latest action only: a success wipes the complaint an
  // earlier miss left on screen, so the HUD never contradicts what the ship does.
  if (input.scan) {
    const result = tryScan(game);
    if (result.ok) game.toast = null;
    else setToast(game, result.error);
  }
  if (input.interact) {
    const result = runInteract(game);
    if (result.ok) game.toast = null;
    else setToast(game, result.error);
  }
  if (input.dockAction) {
    const result = runDockAction(game, input.dockAction);
    setToast(game, result.ok ? result.text : result.error);
  }

  // The Magpie keeps working whether the skiff is flying or docked.
  stepRival(game, dt);
  stepLampreys(game, dt);
  if (game.docked) {
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.thrusting = false;
  } else {
    flyShip(game, input, dt);
  }
  stepScan(game, dt);
  settleContracts(game);
  recordFlight(game.recorder, game.elapsed, sectorIndex(game), game.ship, game.credits);
  markEvents(game, firstEvent);

  if (game.ship.hull <= 0 && !game.over) {
    endRun(game, 'lost', 'Hull integrity zero — the skiff is lost. The log survives.');
  }
}

/** The context the HUD reads to label its action button. */
export function actionContext(game) {
  if (game.docked) return { label: 'UNDOCK', kind: 'undock' };
  if (nearestStation(game)) return { label: 'DOCK', kind: 'dock' };
  if (nearestGate(game)) return { label: 'JUMP', kind: 'jump' };
  if (nearestMineable(game)) return { label: 'MINE', kind: 'mine' };
  return { label: 'DOCK / MINE', kind: 'none' };
}

/** A small deterministic snapshot for the headless determinism test. */
export function gameSnapshot(game) {
  const round2 = (v) => Math.round(v * 100) / 100;
  return JSON.stringify({
    sector: game.sector.id,
    ship: [round2(game.ship.x), round2(game.ship.y), round2(game.ship.vx), round2(game.ship.vy), round2(game.ship.fuel), round2(game.ship.hull), game.ship.ore],
    credits: game.credits,
    oreSold: game.oreSold,
    discoveries: game.discoveries,
    jumps: game.jumps,
    timeLeft: Math.round(game.timeLeft * 1000) / 1000,
    distance: Math.round(game.distanceFlown),
    logLen: game.log.length,
    rival: [game.rival.sector, Math.round(game.rival.x), Math.round(game.rival.y), game.rival.state, game.rival.claims],
    counters: game.counters,
    lampreys: game.sectors.map((s) => s.lampreys.map((d) => [Math.round(d.x), Math.round(d.y), d.state])),
    contracts: [game.contracts.active.map((a) => a.id), game.contracts.done],
    upgrades: game.upgrades,
    anomalies: game.sectors.map((s) => s.anomalies.map((a) => (a.discovered ? 1 : 0)).join('')),
    planetOre: game.sectors.map((s) => s.planets.map((p) => p.ore).join(',')),
    squalls: game.sectors.map((s) => s.squalls.map((q) => [round2(q.x), round2(q.y)])),
    over: game.over,
  });
}
