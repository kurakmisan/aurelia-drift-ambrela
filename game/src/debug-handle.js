// AURELIA DRIFT — the maker's debug handle. main.js installs it only when the
// page is opened with ?debug=1. It is read-only: a play-test or screenshot
// driver reads live state through it and then steers with real key presses and
// clicks, so nothing here can set a score, move the ship or reveal a find.
import { stormFrontX } from './storm-front.js';
import { dockRows } from './dock-menu.js';
import { gameSnapshot } from './simulation.js';

function shipState(game) {
  const ship = game.ship;
  return {
    x: ship.x,
    y: ship.y,
    vx: ship.vx,
    vy: ship.vy,
    fuel: ship.fuel,
    hull: ship.hull,
    ore: ship.ore,
    onReserve: ship.onReserve,
  };
}

function sectorState(sector) {
  return {
    planets: sector.planets.map((p) => ({ id: p.id, name: p.name, x: p.x, y: p.y, radius: p.radius, ore: p.ore })),
    asteroids: sector.asteroids.map((a) => ({ id: a.id, x: a.x, y: a.y, radius: a.radius, ore: a.ore })),
    sector: sector.id,
    star: { x: sector.star.x, y: sector.star.y, radius: sector.star.radius },
    gates: sector.gates.map((g) => ({ id: g.id, to: g.to, x: g.x, y: g.y, radius: g.radius })),
    belts: sector.belts.map((b) => ({ x: b.x, y: b.y, radius: b.radius })),
    squalls: sector.squalls.map((q) => ({ x: q.x, y: q.y, radius: q.radius })),
    stations: sector.stations.map((s) => ({ id: s.id, name: s.name, x: s.x, y: s.y, radius: s.radius })),
    anomalies: sector.anomalies.map((a) => ({ id: a.id, name: a.name, x: a.x, y: a.y, discovered: a.discovered, hinted: a.hinted })),
  };
}

/** `source` gives live getters ({ game, screen, buttons, ui }) and the seed. */
export function createDebugHandle(source) {
  return {
    getState() {
      const game = source.game();
      return {
        screen: source.screen(),
        seed: source.seed,
        ...shipState(game),
        credits: game.credits,
        oreSold: game.oreSold,
        discoveries: game.discoveries,
        timeLeft: game.timeLeft,
        banked: game.banked,
        rival: { ...game.rival, target: null, sectorId: game.sectors[game.rival.sector].id },
        stormFrontX: stormFrontX(game),
        elapsed: game.elapsed,
        docked: game.docked ? game.docked.name : null,
        mining: game.mining ? { ...game.mining } : null,
        ping: game.scan.ping ? { ...game.scan.ping } : null,
        scanCooldown: game.scan.cooldown,
        toast: game.toast ? game.toast.text : null,
        log: game.log.map((entry) => entry.text),
        contracts: { active: game.contracts.active.map((c) => c.id), done: [...game.contracts.done] },
        upgrades: [...game.upgrades],
        stats: { ...game.ship.stats },
        jumps: game.jumps,
        visited: game.sectors.filter((s) => s.visited).map((s) => s.id),
        lampreys: game.sector.lampreys.map((d) => ({ id: d.id, x: d.x, y: d.y, nestX: d.nestX, nestY: d.nestY, state: d.state })),
        hazardZone: game.hazardZone,
        mode: game.mode,
        recorderSamples: game.recorder.samples.length,
        ui: source.ui(),
        dockRows: dockRows(game, source.ui().dockTab).map((row) => ({ label: row.label, detail: row.detail, action: row.action, enabled: row.enabled })),
        lastFind: game.lastFind ? { ...game.lastFind } : null,
        over: game.over,
        endReason: game.endReason,
        ...sectorState(game.sector),
      };
    },
    buttons() {
      return source.buttons();
    },
    snapshot() {
      return gameSnapshot(source.game());
    },
  };
}
