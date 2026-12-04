// The Quiet Reach: every named place worth reaching, and what it pays.
// Near sites are modest and safe; the far eastern sites are rich, guarded
// by radiation, shard fields and long fuel legs between depots.

export const WORLD = { width: 3600, height: 2400 };

export const SITES = [
  {
    id: "kite", name: "Kite Station", kind: "station", kindLabel: "Home station",
    x: 520, y: 1250, r: 54, sample: 0,
    colors: ["#8ecae6", "#e0fbfc", "#023047"],
    blurb: "Home. Deliver samples here.",
  },
  {
    id: "verdance", name: "Verdance", kind: "planet", kindLabel: "Jungle world",
    x: 940, y: 960, r: 80, sample: 3,
    colors: ["#14532d", "#4ade80", "#bbf7d0"],
    blurb: "Rain forests under twin moons.",
  },
  {
    id: "cindervale", name: "Cindervale", kind: "planet", kindLabel: "Lava world",
    x: 760, y: 1640, r: 64, sample: 4,
    colors: ["#431407", "#f97316", "#fde68a"],
    blurb: "Basalt seas, ember rain.",
  },
  {
    id: "shepherd", name: "Pale Shepherd", kind: "planet", kindLabel: "Ringed ice world",
    x: 1280, y: 600, r: 58, sample: 4, ring: true,
    colors: ["#164e63", "#a5f3fc", "#ffffff"],
    blurb: "A bright ring herds ice moons.",
  },
  {
    id: "brine", name: "Brine Moon", kind: "planet", kindLabel: "Ocean moon",
    x: 1560, y: 1990, r: 62, sample: 5,
    colors: ["#082f49", "#38bdf8", "#e0f2fe"],
    blurb: "Salt geysers sing at dawn.",
  },
  {
    id: "mothlight", name: "Mothlight Depot", kind: "depot", kindLabel: "Fuel depot",
    x: 1440, y: 1280, r: 44, sample: 0,
    colors: ["#713f12", "#facc15", "#fef9c3"],
    blurb: "Fuel +48. The route east starts here.",
  },
  {
    id: "sable", name: "Sable Wreck", kind: "derelict", kindLabel: "Derelict hulk",
    x: 1720, y: 860, r: 42, sample: 6,
    colors: ["#1f2937", "#9ca3af", "#f9fafb"],
    blurb: "A silent ark, holds intact plating.",
    upgrade: "Aegis Plating", upgradeDetail: "Hull +35 from salvaged ark plating.",
  },
  {
    id: "amber", name: "Amber Giant", kind: "planet", kindLabel: "Gas giant",
    x: 1960, y: 1600, r: 108, sample: 7, gravity: 52000,
    colors: ["#7c2d12", "#fb923c", "#ffedd5"],
    blurb: "Storm bands. Its gravity pulls hard.",
  },
  {
    id: "violet", name: "Violet Vent", kind: "nebula", kindLabel: "Nebula vent",
    x: 2200, y: 540, r: 66, sample: 8,
    colors: ["#4c1d95", "#c084fc", "#fae8ff"],
    blurb: "Charged gas blooms. Radiation nearby.",
  },
  {
    id: "kestrel", name: "Kestrel Shards", kind: "shards", kindLabel: "Shard field",
    x: 2400, y: 1160, r: 58, sample: 8,
    colors: ["#334155", "#94a3b8", "#f1f5f9"],
    blurb: "Crystal shards, rich and sharp.",
  },
  {
    id: "tideglass", name: "Tideglass", kind: "planet", kindLabel: "Glass ocean world",
    x: 2620, y: 1740, r: 84, sample: 9, ring: true,
    colors: ["#134e4a", "#2dd4bf", "#ccfbf1"],
    blurb: "A sea you can see through.",
  },
  {
    id: "ember", name: "Ember Crown", kind: "planet", kindLabel: "Ringed lava world",
    x: 2860, y: 740, r: 72, sample: 11, ring: true,
    colors: ["#450a0a", "#ef4444", "#fecaca"],
    blurb: "A crown of fire over black seas.",
  },
  {
    id: "quietdepot", name: "Quiet Depot", kind: "depot", kindLabel: "Fuel depot",
    x: 2960, y: 1400, r: 44, sample: 0,
    colors: ["#713f12", "#fde047", "#fefce8"],
    blurb: "Fuel +48. Last stop before the deep east.",
  },
  {
    id: "frost", name: "Frost Cathedral", kind: "planet", kindLabel: "Ice cathedral world",
    x: 3160, y: 420, r: 88, sample: 13, gravity: 42000,
    colors: ["#1e3a8a", "#93c5fd", "#eff6ff"],
    blurb: "Ice spires taller than mountains.",
    upgrade: "Ion Sails", upgradeDetail: "Thrust +70. The spires taught the sails.",
  },
  {
    id: "gilded", name: "Gilded Ruin", kind: "derelict", kindLabel: "Ancient ruin",
    x: 3300, y: 1040, r: 50, sample: 15,
    colors: ["#713f12", "#eab308", "#fef08a"],
    blurb: "Gold doors, no builders left.",
    upgrade: "Long Tank", upgradeDetail: "Fuel capacity +35 from ruin tanks.",
  },
  {
    id: "lantern", name: "Last Lantern", kind: "planet", kindLabel: "Lantern world",
    x: 3400, y: 1800, r: 68, sample: 16,
    colors: ["#500724", "#f472b6", "#fce7f3"],
    blurb: "It glows for whoever comes last.",
  },
];

export const HAZARD_ZONES = [
  { x: 2200, y: 540, r: 300, label: "RADIATION VENT", damage: 1.6, oxygenDrain: 0.5 },
  { x: 2400, y: 1160, r: 330, label: "SHARD FIELD", damage: 0.7, oxygenDrain: 0.1 },
  { x: 2860, y: 740, r: 280, label: "EMBER RADIATION", damage: 1.3, oxygenDrain: 0.4 },
];

export function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function seededRandom(seed) {
  let value = seed >>> 0;
  return function nextRandom() {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function createAsteroids(seed) {
  const random = seededRandom(seed);
  const rocks = [];
  for (let i = 0; i < 44; i += 1) {
    // Cluster most rocks around Kestrel Shards so the field reads
    // as a place; scatter the rest, keeping the home lane clear.
    const clustered = i < 26;
    let rockX = clustered ? 2400 + (random() - 0.5) * 760 : random() * WORLD.width;
    let rockY = clustered ? 1160 + (random() - 0.5) * 620 : random() * WORLD.height;
    if (Math.hypot(rockX - 650, rockY - 1250) < 420) {
      rockX += 700;
      rockY -= 500;
    }
    rocks.push({
      x: rockX,
      y: rockY,
      vx: (random() - 0.5) * 34,
      vy: (random() - 0.5) * 34,
      r: 12 + random() * 22,
      angle: random() * Math.PI * 2,
      spin: (random() - 0.5) * 1.4,
      seed: random() * 100,
    });
  }
  return rocks;
}

export function createStarfield(seed, count, spread) {
  const random = seededRandom(seed);
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random() * spread.width,
      y: random() * spread.height,
      size: 0.7 + random() * 2.1,
      twinkle: random() * Math.PI * 2,
    });
  }
  return stars;
}
