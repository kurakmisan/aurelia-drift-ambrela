// AURELIA DRIFT — the charts. Pure data for the first three sectors of the drift
// (the two outer ones are in sector-charts-outer.js):
// each one's star, planets and moons, stations, hidden anomalies, asteroid
// clusters, radiation belts, ion squalls and jump gates. sector.js turns one
// chart plus a seed into a live sector; nothing here runs.
import { ORE_PRICE, ORE_PRICE_FAR } from './config.js';
import { PALE_LATTICE, SAFFRON_VERGE } from './sector-charts-outer.js';

const VERMILION_REACH = {
  id: 'vermilion', name: 'Vermilion Reach', tint: '#ff7a3c',
  nebulae: ['#7a2f9a', '#a8322a', '#9a5a14'],
  spawn: { x: 950, y: 1050 },
  star: { name: 'Vermilion Prime', x: 2600, y: 1750, radius: 230, gravity: 9000000, color: '#ff7a3c', color2: '#ffd27a', core: '#fff6d8' },
  planets: [
    { id: 'cinder', name: 'Cinder', x: 1500, y: 800, radius: 85, gravity: 1100000, color: '#c65a3c', color2: '#7a2a18', ore: 3, description: 'Scorched rock, rich in ferric ore.' },
    { id: 'thalassa', name: 'Thalassa', x: 3600, y: 900, radius: 120, gravity: 1900000, color: '#2f7fc9', color2: '#123f66', ore: 3, banded: true, description: 'Ocean world. Ice and salvage under the waves.' },
    {
      id: 'kestrel', name: 'Kestrel Ring', x: 3900, y: 2400, radius: 150, gravity: 2600000, color: '#d9a05a', color2: '#8a5a2a', ore: 4, ringed: true, banded: true,
      description: 'Ringed giant with a shepherd moon.',
      moons: [{ name: 'Talon', orbitRadius: 215, radius: 16, speed: 0.12, color: '#9a8a7a' }],
    },
    { id: 'vesper', name: 'Vesper', x: 1700, y: 2700, radius: 95, gravity: 1300000, color: '#c9a86a', color2: '#7a5a30', ore: 3, description: 'Dune seas and buried ruins.' },
    { id: 'nix', name: 'Nix', x: 800, y: 2900, radius: 70, gravity: 800000, color: '#bcd8e6', color2: '#5a7a8a', ore: 3, description: 'Iceball at the edge of the Reach.' },
  ],
  stations: [
    { id: 'port-aurelia', name: 'Port Aurelia', x: 900, y: 900, radius: 46, orePrice: ORE_PRICE, description: 'Home port. Sell ore, refuel, repair, file the log.' },
    { id: 'relay-k7', name: 'Relay K-7', x: 4400, y: 1500, radius: 40, orePrice: ORE_PRICE_FAR, relay: true, description: 'Listening post. Pays more for ore; docking marks a hidden signal.' },
  ],
  anomalies: [
    { id: 'derelict', glyph: 'wreck', boon: 'fuel', name: 'Derelict Freighter Halcyon', x: 2100, y: 1400, flavor: 'Its tanks were still half full.' },
    { id: 'beacon', glyph: 'beacon', boon: 'signal', name: 'Ancient Beacon', x: 3300, y: 1900, flavor: 'It answers in prime numbers.' },
    { id: 'comet', glyph: 'comet', boon: 'ore', name: 'Comet Shard', x: 1200, y: 1900, flavor: 'Frozen volatiles, rich assay.' },
    { id: 'void', glyph: 'void', boon: 'time', name: 'Void Signal', x: 4700, y: 2600, flavor: 'It repeats your ship\u2019s name.' },
    { id: 'probe', glyph: 'probe', boon: 'signal', name: 'Lost Probe Pioneer-9', x: 2600, y: 3200, flavor: 'Missing 41 years. Its camera still works.' },
    { id: 'crystal', glyph: 'crystal', boon: 'ore', name: 'Crystal Field', x: 4200, y: 800, flavor: 'The crystals hum when the star flares.' },
    { id: 'blackbox', glyph: 'wreck', boon: 'hull', name: 'Black Box of the Marrow', x: 1000, y: 1500, flavor: 'Someone wanted this recorder lost.' },
    { id: 'remnant', glyph: 'void', boon: 'time', name: 'Solar Remnant', x: 2900, y: 1100, flavor: 'Old solar weather, still sparking.' },
  ],
  clusters: [[2200, 600], [3000, 2600], [1500, 2100]],
  belts: [{ id: 'ember-belt', name: 'Ember Belt', x: 3250, y: 2750, radius: 330 }],
  squalls: [{ id: 'squall-v1', x: 2300, y: 2500, vx: 26, vy: -14, radius: 190 }],
  gates: [
    { id: 'gate-v-c', to: 'cobalt', x: 4900, y: 420 },
    { id: 'gate-v-u', to: 'umbral', x: 420, y: 3300 },
  ],
};

const COBALT_SHOALS = {
  id: 'cobalt', name: 'Cobalt Shoals', tint: '#6fb6ff',
  nebulae: ['#1487a0', '#2f4fc0', '#1f78b8'],
  spawn: { x: 700, y: 3000 },
  star: { name: 'Cobalt Wake', x: 2700, y: 1700, radius: 170, gravity: 7000000, color: '#4f8cff', color2: '#bfe0ff', core: '#f2f9ff' },
  planets: [
    { id: 'brine', name: 'Brine', x: 1300, y: 1100, radius: 105, gravity: 1500000, color: '#3fb7b0', color2: '#12524f', ore: 4, banded: true, description: 'Salt seas over a nickel crust.' },
    {
      id: 'halvard', name: 'Halvard', x: 3900, y: 1000, radius: 135, gravity: 2300000, color: '#7a8cff', color2: '#2a2f7a', ore: 4, banded: true,
      description: 'Storm giant with two captured moons.',
      moons: [
        { name: 'Skerry', orbitRadius: 190, radius: 14, speed: 0.16, color: '#b9c4d6' },
        { name: 'Holm', orbitRadius: 250, radius: 11, speed: -0.09, color: '#8fa0b8' },
      ],
    },
    { id: 'lowtide', name: 'Lowtide', x: 4300, y: 2800, radius: 90, gravity: 1200000, color: '#9ad0e6', color2: '#3a6a80', ore: 5, description: 'Frozen shoreline. The richest ice in the drift.' },
    // Pell hangs just south-east of Glasswater Dock: the yard is built in its lee.
    { id: 'pell', name: 'Pell', x: 3155, y: 3155, radius: 75, gravity: 320000, color: '#d6e2ee', color2: '#6a7a8c', ore: 3, ringed: true, description: 'Small ringed world of glass sand.' },
  ],
  stations: [
    { id: 'glasswater', name: 'Glasswater Dock', x: 2900, y: 3050, radius: 44, orePrice: 12, description: 'Shipwrights. The yard that fits upgrades fastest.' },
    { id: 'buoy-12', name: 'Buoy Twelve', x: 4700, y: 1700, radius: 36, orePrice: 16, relay: true, description: 'Lonely fuel buoy. Best ore price in the Shoals; marks a signal.' },
  ],
  anomalies: [
    { id: 'tidewreck', glyph: 'wreck', boon: 'fuel', name: 'Tanker Wreck Meridian', x: 1900, y: 700, flavor: 'Hull split, cells intact.' },
    { id: 'choir', glyph: 'beacon', boon: 'signal', name: 'The Choir Buoys', x: 3300, y: 2300, flavor: 'Nine buoys, one slow song.' },
    { id: 'icefall', glyph: 'comet', boon: 'ore', name: 'Icefall Stream', x: 800, y: 1900, flavor: 'A comet tail that never left.' },
    { id: 'mirror', glyph: 'crystal', boon: 'time', name: 'Mirror Lattice', x: 4600, y: 500, flavor: 'It bends the storm light away.' },
    { id: 'survey', glyph: 'probe', boon: 'signal', name: 'Survey Drone Wren', x: 2300, y: 2000, flavor: 'Still mapping. It shares.' },
    { id: 'saltvault', glyph: 'crystal', boon: 'ore', name: 'Salt Vault', x: 3600, y: 3300, flavor: 'Sealed cargo, perfectly kept.' },
    { id: 'lifeboat', glyph: 'wreck', boon: 'hull', name: 'Lifeboat Nine', x: 1000, y: 500, flavor: 'Empty, with plating to spare.' },
    { id: 'whisper', glyph: 'void', boon: 'time', name: 'Whisper Gap', x: 3200, y: 600, flavor: 'A quiet patch in the solar wind.' },
  ],
  // The second field sits north-east of Glasswater Dock: its Lamprey watches that approach.
  clusters: [[2200, 1200], [3250, 2590], [1300, 2400]],
  belts: [
    { id: 'blue-belt', name: 'Blue Belt', x: 2700, y: 2450, radius: 300 },
    { id: 'halvard-belt', name: 'Halvard Belt', x: 3350, y: 1250, radius: 260 },
  ],
  squalls: [
    { id: 'squall-c1', x: 1700, y: 1700, vx: -20, vy: 22, radius: 200 },
    { id: 'squall-c2', x: 4000, y: 2100, vx: 18, vy: 16, radius: 170 },
  ],
  gates: [
    { id: 'gate-c-v', to: 'vermilion', x: 420, y: 3300 },
    { id: 'gate-c-u', to: 'umbral', x: 4900, y: 3300 },
    { id: 'gate-c-s', to: 'saffron', x: 4900, y: 420 },
  ],
};

const UMBRAL_DEEP = {
  id: 'umbral', name: 'Umbral Deep', tint: '#b08cff',
  nebulae: ['#5a2f8a', '#7a2f9a', '#3a2a8a'],
  spawn: { x: 4500, y: 700 },
  star: { name: 'The Umbra', x: 2500, y: 1850, radius: 150, gravity: 15000000, color: '#2a1040', color2: '#b08cff', core: '#05020a', dark: true },
  planets: [
    { id: 'ashen', name: 'Ashen', x: 3700, y: 1100, radius: 100, gravity: 1500000, color: '#8a7f8f', color2: '#3a3340', ore: 5, description: 'Burnt-out core world. Heavy metals.' },
    {
      id: 'morrow', name: 'Morrow', x: 1200, y: 1000, radius: 140, gravity: 2500000, color: '#a06ad6', color2: '#3f1f6a', ore: 5, ringed: true, banded: true,
      description: 'Violet giant, last light before the Umbra.',
      moons: [{ name: 'Vigil', orbitRadius: 205, radius: 15, speed: 0.1, color: '#c9b6e6' }],
    },
    { id: 'sable', name: 'Sable', x: 1400, y: 2900, radius: 80, gravity: 1000000, color: '#4a4f66', color2: '#1a1c2a', ore: 6, description: 'Dark world. Nobody has mined it and returned rich.' },
    { id: 'wick', name: 'Wick', x: 4100, y: 2800, radius: 65, gravity: 700000, color: '#ffb36a', color2: '#7a3f18', ore: 4, description: 'A lit ember of a moonlet, still warm.' },
  ],
  stations: [
    { id: 'lantern-hold', name: 'Lantern Hold', x: 4400, y: 1900, radius: 42, orePrice: 20, description: 'Deep outpost. Pays the most for ore, charges the most for fuel.' },
  ],
  anomalies: [
    { id: 'lastlight', glyph: 'beacon', boon: 'signal', name: 'Last Light Beacon', x: 3300, y: 500, flavor: 'It warns ships away. It works.' },
    { id: 'convoy', glyph: 'wreck', boon: 'fuel', name: 'The Lost Convoy', x: 2000, y: 700, flavor: 'Six haulers, tanks sealed.' },
    { id: 'lens', glyph: 'void', boon: 'time', name: 'Gravity Lens', x: 2500, y: 2700, flavor: 'Time runs slow at its edge.' },
    { id: 'obelisk', glyph: 'crystal', boon: 'ore', name: 'Black Obelisk', x: 700, y: 1900, flavor: 'Not natural. Dense as lead.' },
    { id: 'cradle', glyph: 'probe', boon: 'signal', name: 'Cradle Probe Ilse', x: 3500, y: 3200, flavor: 'A probe built to wait.' },
    { id: 'garden', glyph: 'crystal', boon: 'hull', name: 'Iron Garden', x: 4700, y: 3100, flavor: 'Metal grown like coral.' },
    { id: 'echo', glyph: 'void', boon: 'time', name: 'Echo of Aurelia', x: 600, y: 3200, flavor: 'Your own ping, forty years old.' },
    { id: 'archive', glyph: 'beacon', boon: 'ore', name: 'Drowned Archive', x: 3100, y: 1700, flavor: 'A vault falling slowly inward.' },
  ],
  clusters: [[1900, 1500], [3300, 2400], [900, 2400]],
  belts: [
    { id: 'event-belt', name: 'Accretion Belt', x: 2500, y: 1850, radius: 520 },
    { id: 'sable-belt', name: 'Sable Belt', x: 1900, y: 3050, radius: 250 },
  ],
  squalls: [
    { id: 'squall-u1', x: 3600, y: 1700, vx: -24, vy: 12, radius: 210 },
    { id: 'squall-u2', x: 1500, y: 2100, vx: 16, vy: -20, radius: 180 },
    { id: 'squall-u3', x: 4300, y: 2400, vx: -14, vy: -18, radius: 160 },
  ],
  gates: [
    { id: 'gate-u-v', to: 'vermilion', x: 4900, y: 420 },
    { id: 'gate-u-c', to: 'cobalt', x: 420, y: 420 },
    { id: 'gate-u-l', to: 'lattice', x: 420, y: 3300 },
  ],
};

export const SECTOR_CHARTS = [VERMILION_REACH, COBALT_SHOALS, UMBRAL_DEEP, SAFFRON_VERGE, PALE_LATTICE];
export const TOTAL_ANOMALIES = SECTOR_CHARTS.reduce((n, chart) => n + chart.anomalies.length, 0);

/** Totals the title screen, the README and the tests quote, counted from the data. */
export function chartTotals() {
  const sum = (pick) => SECTOR_CHARTS.reduce((n, chart) => n + pick(chart), 0);
  return {
    sectors: SECTOR_CHARTS.length,
    planets: sum((c) => c.planets.length),
    moons: sum((c) => c.planets.reduce((n, p) => n + (p.moons?.length ?? 0), 0)),
    stations: sum((c) => c.stations.length),
    anomalies: sum((c) => c.anomalies.length),
    gates: sum((c) => c.gates.length),
    belts: sum((c) => c.belts.length),
    squalls: sum((c) => c.squalls.length),
  };
}
