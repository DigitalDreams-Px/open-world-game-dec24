// Saltwind Courier — world data: the isle of Vessalia, its landmarks, delivery
// tasks, palette and tuning. Everything the other modules need to agree on.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3600, height: 2400 };
export const STEP = 1 / 60;

export const PLAYER = {
  walkSpeed: 215,
  sprintSpeed: 315,
  trikeSpeed: 455,
  trikeBoostSpeed: 585,
  radius: 16,
  interactRadius: 92,
};

export const DAY_LENGTH = 300; // seconds for a full dawn-to-dawn cycle

export const PALETTE = {
  ink: '#20303a',
  parchment: '#f6ead2',
  parchmentDark: '#e8d5ae',
  brass: '#c9973f',
  brassBright: '#f2c94c',
  teal: '#1f7a72',
  tealDark: '#14524d',
  rust: '#c65b39',
  cream: '#fff8ea',
  panel: 'rgba(24, 38, 46, 0.88)',
  panelEdge: 'rgba(246, 234, 210, 0.55)',
  muted: '#b9c6c4',
  good: '#7fd08a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const TITLE_FONT = 'Georgia, "Times New Roman", serif';

// The ten named places of Vessalia. `kind` picks the drawn building and map icon.
export const LANDMARKS = [
  { id: 'harbour', name: 'Brinehaven Harbour', kind: 'harbour', x: 500, y: 1540, blurb: 'Fishing boats, gulls and the Saltwind depot' },
  { id: 'lighthouse', name: 'Brinewatch Lighthouse', kind: 'lighthouse', x: 360, y: 560, blurb: 'Its lamp guides ships past Gullrock shoals' },
  { id: 'pinefall', name: 'Pinefall Village', kind: 'village', x: 1320, y: 520, blurb: 'Woodcutters and resin tappers under tall pines' },
  { id: 'windmill', name: 'Windmill Hill', kind: 'windmill', x: 980, y: 1960, blurb: 'Old Marta grinds the south farms’ grain' },
  { id: 'ferry', name: 'Lake Mirren Ferry', kind: 'ferry', x: 1760, y: 1310, blurb: 'A flat boat crosses the still lake at dawn' },
  { id: 'market', name: 'Embermarket Town', kind: 'market', x: 2180, y: 1160, blurb: 'Spice stalls, awnings and the east road gate' },
  { id: 'ruin', name: 'Old Tharn Ruin', kind: 'ruin', x: 2560, y: 500, blurb: 'Broken towers of the first harbour kings' },
  { id: 'oasis', name: 'Duneveil Oasis', kind: 'oasis', x: 3060, y: 1420, blurb: 'Palms and sweet water in the red desert' },
  { id: 'observatory', name: 'Sunspire Observatory', kind: 'observatory', x: 3220, y: 600, blurb: 'Star charts are inked above the dunes' },
  { id: 'cove', name: 'Gullrock Cove', kind: 'cove', x: 560, y: 2140, blurb: 'Tide pools and a wrecked salt barge' },
];

export function landmarkById(id) {
  return LANDMARKS.find((place) => place.id === id);
}

// Six sequential courier jobs. Each one is picked up from a named person and
// carried across the island to another, so the route teaches the whole map.
export const TASKS = [
  {
    title: 'Lamp oil for the watch',
    item: 'a crate of lamp oil',
    from: 'harbour', to: 'lighthouse',
    giver: 'Postmaster Wren', receiver: 'Keeper Odile',
    ask: 'The lamp must not go dark tonight, courier.',
    thanks: 'You climbed the coast road! The light is saved.',
    reward: 40,
  },
  {
    title: 'Letters for Pinefall',
    item: 'a bundle of harbour letters',
    from: 'lighthouse', to: 'pinefall',
    giver: 'Keeper Odile', receiver: 'Elder Bram',
    ask: 'Take these east through the pines, please.',
    thanks: 'News from the coast at last. Thank you!',
    reward: 55,
  },
  {
    title: 'Resin for the mill sails',
    item: 'a pot of pine resin',
    from: 'pinefall', to: 'windmill',
    giver: 'Elder Bram', receiver: 'Miller Marta',
    ask: 'South past the lake road, mind the sheep.',
    thanks: 'That resin will keep my sails turning.',
    reward: 70,
  },
  {
    title: 'Flour for the market bakers',
    item: 'two sacks of fresh flour',
    from: 'windmill', to: 'market',
    giver: 'Miller Marta', receiver: 'Baker Sef',
    ask: 'Embermarket, before the ovens cool. Take the trike!',
    thanks: 'Still warm from the stones. Splendid work.',
    reward: 85,
  },
  {
    title: 'Spices across the dunes',
    item: 'a sealed spice crate',
    from: 'market', to: 'oasis',
    giver: 'Baker Sef', receiver: 'Caravaner Yasmin',
    ask: 'East into the red desert. Follow the road stones.',
    thanks: 'You crossed the Duneveil! Sit, drink, rest.',
    reward: 110,
  },
  {
    title: 'Star charts for Sunspire',
    item: 'a tube of star charts',
    from: 'oasis', to: 'observatory',
    giver: 'Caravaner Yasmin', receiver: 'Astronomer Pell',
    ask: 'North to the spire before the stars come out.',
    thanks: 'Perfect timing — the first stars are rising.',
    reward: 150,
  },
];

// Roads as waypoint chains between landmarks; drawn on the ground and the map,
// and used to sketch the suggested route line.
export const ROADS = [
  ['harbour', 'lighthouse'],
  ['harbour', 'cove'],
  ['harbour', 'windmill'],
  ['lighthouse', 'pinefall'],
  ['pinefall', 'ferry'],
  ['windmill', 'ferry'],
  ['ferry', 'market'],
  ['pinefall', 'ruin'],
  ['market', 'ruin'],
  ['market', 'oasis'],
  ['oasis', 'observatory'],
  ['ruin', 'observatory'],
];

// Bent midpoints so roads curve around hills and water instead of ruling lines.
export const ROAD_BENDS = {
  'harbour>lighthouse': [[430, 1080], [400, 820]],
  'harbour>cove': [[470, 1860]],
  'harbour>windmill': [[760, 1780]],
  'lighthouse>pinefall': [[760, 430], [1080, 470]],
  'pinefall>ferry': [[1560, 760], [1680, 1040]],
  'windmill>ferry': [[1330, 1760], [1580, 1560]],
  'ferry>market': [[1980, 1220]],
  'pinefall>ruin': [[1960, 420]],
  'market>ruin': [[2400, 820]],
  'market>oasis': [[2580, 1280], [2840, 1360]],
  'oasis>observatory': [[3180, 1020]],
  'ruin>observatory': [[2920, 500]],
};

export function roadPoints(fromId, toId) {
  const a = landmarkById(fromId);
  const b = landmarkById(toId);
  const bends = ROAD_BENDS[`${fromId}>${toId}`] || (ROAD_BENDS[`${toId}>${fromId}`] || []).slice().reverse();
  return [{ x: a.x, y: a.y }, ...bends.map(([x, y]) => ({ x, y })), { x: b.x, y: b.y }];
}

// Shortest road route between two landmarks (Dijkstra over the road graph),
// returned as world points for the dashed route line on map and minimap.
export function routeBetween(fromId, toId) {
  if (fromId === toId) {
    const p = landmarkById(fromId);
    return [{ x: p.x, y: p.y }];
  }
  const dist = new Map([[fromId, 0]]);
  const prev = new Map();
  const queue = [fromId];
  while (queue.length > 0) {
    queue.sort((a, b) => (dist.get(a) ?? Infinity) - (dist.get(b) ?? Infinity));
    const node = queue.shift();
    if (node === toId) break;
    for (const [a, b] of ROADS) {
      const next = a === node ? b : b === node ? a : null;
      if (!next) continue;
      const pa = landmarkById(node);
      const pb = landmarkById(next);
      const cost = (dist.get(node) ?? 0) + Math.hypot(pb.x - pa.x, pb.y - pa.y);
      if (cost < (dist.get(next) ?? Infinity)) {
        dist.set(next, cost);
        prev.set(next, node);
        queue.push(next);
      }
    }
  }
  const chain = [toId];
  let cursor = toId;
  while (cursor !== fromId && prev.has(cursor)) {
    cursor = prev.get(cursor);
    chain.unshift(cursor);
  }
  const points = [];
  for (let i = 0; i + 1 < chain.length; i += 1) {
    const leg = roadPoints(chain[i], chain[i + 1]);
    points.push(...(i === 0 ? leg : leg.slice(1)));
  }
  return points;
}

export function nearestLandmark(x, y) {
  let best = LANDMARKS[0];
  let bestDist = Infinity;
  for (const place of LANDMARKS) {
    const d = Math.hypot(place.x - x, place.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = place;
    }
  }
  return { place: best, distance: bestDist };
}
