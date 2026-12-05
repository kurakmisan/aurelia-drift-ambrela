// AURELIA DRIFT — the outer charts. Pure data for the two sectors beyond the
// first three: Saffron Verge (reached from Cobalt Shoals) and Pale Lattice
// (between the Verge and Umbral Deep). Same shape as sector-charts.js.

export const SAFFRON_VERGE = {
  id: 'saffron', name: 'Saffron Verge', tint: '#ffd23c',
  nebulae: ['#a8741a', '#8a3a1a', '#b89a2a'],
  spawn: { x: 700, y: 700 },
  star: { name: 'Saffron Twin', x: 2500, y: 1900, radius: 200, gravity: 8000000, color: '#ffc21a', color2: '#fff0a8', core: '#fffbe6' },
  planets: [
    { id: 'tallow', name: 'Tallow', x: 1300, y: 2600, radius: 110, gravity: 1700000, color: '#e6c36a', color2: '#8a6a1f', ore: 5, banded: true, description: 'Wax-yellow giant, thick with sulphur ore.' },
    {
      id: 'ochre', name: 'Ochre', x: 3800, y: 1000, radius: 125, gravity: 2100000, color: '#d67a2a', color2: '#7a3a10', ore: 5, ringed: true,
      description: 'Dust-ringed desert with one bright moon.',
      moons: [{ name: 'Flint', orbitRadius: 200, radius: 15, speed: 0.14, color: '#e6d6b0' }],
    },
    { id: 'gilt', name: 'Gilt', x: 4200, y: 2900, radius: 80, gravity: 1000000, color: '#ffe08a', color2: '#9a7a2a', ore: 6, description: 'A small world plated in native gold.' },
    { id: 'husk', name: 'Husk', x: 1800, y: 900, radius: 70, gravity: 800000, color: '#a89a7a', color2: '#4a4030', ore: 4, description: 'Hollowed by old mining. Some seams remain.' },
  ],
  stations: [
    { id: 'kiln-yard', name: 'Kiln Yard', x: 3000, y: 3100, radius: 44, orePrice: 18, description: 'Smelters of the Verge. They buy any ore and ask no questions.' },
  ],
  anomalies: [
    { id: 'sunship', glyph: 'wreck', boon: 'fuel', name: 'Sunship Corona', x: 2000, y: 1700, flavor: 'A solar yacht, sails still charged.' },
    { id: 'goldmote', glyph: 'crystal', boon: 'ore', name: 'Gold Mote Cloud', x: 3500, y: 2300, flavor: 'Dust worth sweeping up.' },
    { id: 'lighthouse', glyph: 'beacon', boon: 'signal', name: 'Verge Lighthouse', x: 4600, y: 1900, flavor: 'Still lit. Nobody tends it.' },
    { id: 'flare', glyph: 'void', boon: 'time', name: 'Frozen Flare', x: 2900, y: 900, flavor: 'A flare that never finished.' },
    { id: 'tug', glyph: 'wreck', boon: 'hull', name: 'Salvage Tug Bramble', x: 900, y: 1700, flavor: 'Its spare plating fits.' },
    { id: 'seedpod', glyph: 'probe', boon: 'signal', name: 'Seed Pod Nine', x: 1400, y: 3300, flavor: 'A colony ship\u2019s lost first cargo.' },
    { id: 'amber', glyph: 'comet', boon: 'ore', name: 'Amber Comet', x: 4500, y: 600, flavor: 'Resin-coloured ice, dense with metal.' },
    { id: 'hush', glyph: 'void', boon: 'time', name: 'The Hush', x: 2300, y: 3000, flavor: 'No solar wind here at all.' },
  ],
  clusters: [[1200, 1200], [3300, 1600], [3900, 2100]],
  belts: [{ id: 'twin-belt', name: 'Twin Belt', x: 2500, y: 1900, radius: 420 }],
  squalls: [
    { id: 'squall-s1', x: 1700, y: 2100, vx: 22, vy: 14, radius: 190 },
    { id: 'squall-s2', x: 3900, y: 1700, vx: -18, vy: 20, radius: 170 },
  ],
  gates: [
    { id: 'gate-s-c', to: 'cobalt', x: 420, y: 420 },
    { id: 'gate-s-l', to: 'lattice', x: 4900, y: 3300 },
  ],
};

export const PALE_LATTICE = {
  id: 'lattice', name: 'Pale Lattice', tint: '#7dffd0',
  nebulae: ['#1a8a6a', '#2a6a8a', '#3a9a8a'],
  spawn: { x: 700, y: 700 },
  star: { name: 'Lattice Core', x: 2700, y: 1700, radius: 160, gravity: 6500000, color: '#8affd8', color2: '#e6fff6', core: '#ffffff' },
  planets: [
    { id: 'rime', name: 'Rime', x: 1400, y: 1300, radius: 95, gravity: 1300000, color: '#c9f2ee', color2: '#4a8a86', ore: 6, description: 'Frost over crystal bedrock.' },
    {
      id: 'tessel', name: 'Tessel', x: 3900, y: 2700, radius: 145, gravity: 2600000, color: '#5ad6b0', color2: '#1a5a4a', ore: 6, ringed: true, banded: true,
      description: 'Green giant whose rings are cut like glass.',
      moons: [{ name: 'Shard', orbitRadius: 220, radius: 14, speed: -0.12, color: '#d6fff2' }],
    },
    { id: 'quill', name: 'Quill', x: 1500, y: 2900, radius: 75, gravity: 900000, color: '#e6f0ff', color2: '#6a7a9a', ore: 5, description: 'Needle mountains of pale ore.' },
    { id: 'verd', name: 'Verd', x: 4000, y: 900, radius: 85, gravity: 1100000, color: '#8ad66a', color2: '#2a5a1f', ore: 5, description: 'Copper-green and humming.' },
  ],
  stations: [
    { id: 'quiet-anchor', name: 'Quiet Anchor', x: 2600, y: 3100, radius: 40, orePrice: 22, relay: true, description: 'The last relay. Best ore price in the drift; marks a signal.' },
  ],
  anomalies: [
    { id: 'loom', glyph: 'crystal', boon: 'ore', name: 'The Loom', x: 2000, y: 2100, flavor: 'Crystal threads between two rocks.' },
    { id: 'cartwright', glyph: 'wreck', boon: 'fuel', name: 'Survey Ship Cartwright', x: 3300, y: 1000, flavor: 'She charted this place first.' },
    { id: 'prism', glyph: 'crystal', boon: 'time', name: 'Prism Gate Fragment', x: 4600, y: 1800, flavor: 'A piece of an older gate.' },
    { id: 'metronome', glyph: 'beacon', boon: 'signal', name: 'The Metronome', x: 900, y: 2100, flavor: 'One pulse a minute, for centuries.' },
    { id: 'nest', glyph: 'probe', boon: 'signal', name: 'Drone Nest', x: 3200, y: 2300, flavor: 'Dormant survey drones, still paired.' },
    { id: 'glacier', glyph: 'comet', boon: 'ore', name: 'Wandering Glacier', x: 2200, y: 600, flavor: 'A comet the size of a town.' },
    { id: 'plates', glyph: 'wreck', boon: 'hull', name: 'Armour Cache', x: 4500, y: 3200, flavor: 'Hull plates, crated and labelled.' },
    { id: 'stillpoint', glyph: 'void', boon: 'time', name: 'Still Point', x: 700, y: 3200, flavor: 'Clocks disagree here.' },
  ],
  clusters: [[2100, 1300], [3300, 3000], [1000, 2500]],
  belts: [
    { id: 'core-belt', name: 'Core Belt', x: 2700, y: 1700, radius: 380 },
    { id: 'tessel-belt', name: 'Tessel Belt', x: 3400, y: 2400, radius: 240 },
  ],
  squalls: [{ id: 'squall-l1', x: 1800, y: 1800, vx: 20, vy: -18, radius: 200 }],
  gates: [
    { id: 'gate-l-s', to: 'saffron', x: 420, y: 420 },
    { id: 'gate-l-u', to: 'umbral', x: 4900, y: 420 },
  ],
};
