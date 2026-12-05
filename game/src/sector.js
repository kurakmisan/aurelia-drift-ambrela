// AURELIA DRIFT — sector builder. One seeded build turns a chart (see
// sector-charts.js) into a live sector: its star, planets with craters, bands
// and moons, stations, hidden anomalies, asteroid clusters, radiation belts,
// ion squalls, jump gates, Lamprey drones, starfield and nebulae. Body positions are chart
// anchors with a small seeded jitter, so the same seed always builds the same map.
import { WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { SECTOR_CHARTS } from './sector-charts.js';
import { createLampreys } from './lampreys.js';

function jitter(random, amount) {
  return random.range(-amount, amount);
}

function makePlanet(random, def) {
  const craters = [];
  const craterCount = random.int(5, 9);
  for (let i = 0; i < craterCount; i += 1) {
    craters.push({
      dx: random.range(-0.55, 0.55),
      dy: random.range(-0.55, 0.55),
      r: random.range(0.05, 0.16),
    });
  }
  const bands = [];
  if (def.banded) {
    const bandCount = random.int(3, 5);
    for (let i = 0; i < bandCount; i += 1) {
      bands.push({ y: random.range(-0.7, 0.7), h: random.range(0.05, 0.14), alpha: random.range(0.12, 0.3) });
    }
  }
  const moons = [];
  for (const moon of def.moons ?? []) {
    moons.push({
      name: moon.name,
      orbitRadius: moon.orbitRadius,
      radius: moon.radius,
      angle: random.range(0, Math.PI * 2),
      speed: moon.speed,
      color: moon.color,
    });
  }
  return {
    id: def.id,
    name: def.name,
    kind: 'planet',
    x: def.x + jitter(random, 90),
    y: def.y + jitter(random, 90),
    radius: def.radius,
    gravity: def.gravity,
    color: def.color,
    color2: def.color2,
    ore: def.ore,
    oreMax: def.ore,
    ringed: Boolean(def.ringed),
    description: def.description,
    craters,
    bands,
    moons,
  };
}

function makeAsteroid(random, id, cx, cy) {
  const vertices = [];
  const points = random.int(7, 10);
  for (let i = 0; i < points; i += 1) {
    vertices.push({ a: (i / points) * Math.PI * 2, r: random.range(0.72, 1.08) });
  }
  return {
    id,
    kind: 'asteroid',
    x: cx + jitter(random, 170),
    y: cy + jitter(random, 130),
    radius: random.range(20, 34),
    gravity: 0,
    ore: 2,
    oreMax: 2,
    rotation: random.range(0, Math.PI * 2),
    spin: random.range(-0.25, 0.25),
    vertices,
  };
}

function makeStation(random, def) {
  return { ...def, kind: 'station', gravity: 0, armAngle: random.range(0, Math.PI * 2) };
}

function makeAnomaly(random, def) {
  return {
    ...def,
    x: def.x + jitter(random, 140),
    y: def.y + jitter(random, 140),
    radius: 26,
    discovered: false,
    hinted: false,
  };
}

function makeStarfield(random) {
  const stars = [];
  for (let i = 0; i < 5200; i += 1) {
    stars.push({
      x: random.range(0, WORLD_WIDTH * 2.4),
      y: random.range(0, WORLD_HEIGHT * 2.4),
      r: random.range(0.5, 1.7),
      layer: random.int(1, 3),
      phase: random.range(0, Math.PI * 2),
    });
  }
  return stars;
}

function makeNebulae(random, colors) {
  const nebulae = [];
  for (let i = 0; i < 16; i += 1) {
    nebulae.push({
      x: random.range(0, WORLD_WIDTH),
      y: random.range(0, WORLD_HEIGHT),
      r: random.range(520, 980),
      color: colors[i % colors.length],
    });
  }
  return nebulae;
}

/** Build one live sector from its chart. */
export function createSector(random, chart) {
  const asteroids = [];
  chart.clusters.forEach(([cx, cy], c) => {
    for (let i = 0; i < 5; i += 1) asteroids.push(makeAsteroid(random, `${chart.id}-rock-${c}-${i}`, cx, cy));
  });
  return {
    id: chart.id,
    name: chart.name,
    tint: chart.tint,
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    spawn: { ...chart.spawn },
    star: { ...chart.star, kind: 'star' },
    planets: chart.planets.map((def) => makePlanet(random, def)),
    stations: chart.stations.map((def) => makeStation(random, def)),
    anomalies: chart.anomalies.map((def) => makeAnomaly(random, def)),
    asteroids,
    belts: chart.belts.map((belt) => ({ ...belt, kind: 'belt' })),
    squalls: chart.squalls.map((squall) => ({ ...squall, kind: 'squall' })),
    gates: chart.gates.map((gate) => ({ ...gate, radius: 60 })),
    lampreys: createLampreys(chart),
    starfield: makeStarfield(random),
    nebulae: makeNebulae(random, chart.nebulae),
    visited: false,
  };
}

/** All five sectors, built in chart order from one seeded stream. */
export function createSectors(random) {
  return SECTOR_CHARTS.map((chart) => createSector(random, chart));
}
