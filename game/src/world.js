// Building Vessalia: seeded terrain painting, scattered props (trees, rocks,
// houses, cacti), collectibles, and the collision rules that keep the courier
// out of the sea, the lake and other people's walls.
import { LANDMARKS, WORLD, roadPoints, ROADS } from './config.js';

/** Small deterministic random generator so every visit grows the same island. */
export function makeRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** X of the shoreline at a given y: the west coast curves in and out. */
export function coastX(y) {
  return 300 + Math.sin(y / 430) * 95 + Math.sin(y / 173) * 34;
}

export const LAKE = { x: 1760, y: 1520, rx: 300, ry: 195 };

export function inLake(x, y, pad = 0) {
  const dx = (x - LAKE.x) / (LAKE.rx + pad);
  const dy = (y - LAKE.y) / (LAKE.ry + pad);
  return dx * dx + dy * dy < 1;
}

export function biomeAt(x, y) {
  if (x < coastX(y)) return 'sea';
  if (inLake(x, y)) return 'lake';
  if (x > 2620 + Math.sin(y / 300) * 120) return 'desert';
  if (y < 760 && x > 820 && x < 2350) return 'pineforest';
  if (y < 640 && x >= 2350) return 'hills';
  if (x < coastX(y) + 90) return 'beach';
  return 'meadow';
}

function blob(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Paint the whole island once onto an offscreen canvas the camera then crops. */
export function paintTerrain() {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.width;
  canvas.height = WORLD.height;
  const ctx = canvas.getContext('2d');
  const rand = makeRandom(20261224);

  // Sea first, with a deep-to-shallow gradient running into the coast.
  const sea = ctx.createLinearGradient(0, 0, 620, 0);
  sea.addColorStop(0, '#155e75');
  sea.addColorStop(0.55, '#1d7f96');
  sea.addColorStop(1, '#57b8b2');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  for (let i = 0; i < 260; i += 1) {
    const y = rand() * WORLD.height;
    const x = rand() * (coastX(y) - 30);
    ctx.strokeStyle = `rgba(255,255,255,${0.10 + rand() * 0.16})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 12 + rand() * 26, Math.PI * 0.15, Math.PI * 0.75);
    ctx.stroke();
  }

  // Land mass: a meadow base east of the shoreline.
  ctx.beginPath();
  ctx.moveTo(coastX(0), 0);
  for (let y = 0; y <= WORLD.height; y += 40) ctx.lineTo(coastX(y), y);
  ctx.lineTo(WORLD.width, WORLD.height);
  ctx.lineTo(WORLD.width, 0);
  ctx.closePath();
  const land = ctx.createLinearGradient(300, 0, WORLD.width, WORLD.height);
  land.addColorStop(0, '#8fbf6a');
  land.addColorStop(0.45, '#7ab45e');
  land.addColorStop(1, '#a8b45e');
  ctx.fillStyle = land;
  ctx.fill();
  ctx.save();
  ctx.clip();

  // Meadow mottling: hundreds of soft patches in shifting greens and golds.
  const meadowTones = ['rgba(126,184,92,0.28)', 'rgba(164,201,102,0.24)', 'rgba(105,166,84,0.26)', 'rgba(196,205,110,0.18)'];
  for (let i = 0; i < 900; i += 1) {
    blob(ctx, 300 + rand() * 2400, rand() * WORLD.height, 40 + rand() * 130, 26 + rand() * 80, meadowTones[i % meadowTones.length]);
  }
  // Pine forest floor in the north.
  for (let i = 0; i < 380; i += 1) {
    blob(ctx, 820 + rand() * 1550, rand() * 800, 50 + rand() * 120, 34 + rand() * 70, i % 2 ? 'rgba(62,122,74,0.4)' : 'rgba(80,142,84,0.36)');
  }
  // Rocky hills in the north-east.
  for (let i = 0; i < 300; i += 1) {
    blob(ctx, 2320 + rand() * 620, rand() * 700, 46 + rand() * 110, 30 + rand() * 66, i % 2 ? 'rgba(150,142,112,0.55)' : 'rgba(126,128,96,0.5)');
  }
  // Red desert in the east, with dune ridges.
  const desert = ctx.createLinearGradient(2550, 0, WORLD.width, 0);
  desert.addColorStop(0, 'rgba(226,164,92,0)');
  desert.addColorStop(0.25, 'rgba(226,164,92,0.9)');
  desert.addColorStop(1, '#d98e4e');
  ctx.fillStyle = desert;
  ctx.fillRect(2500, 0, WORLD.width - 2500, WORLD.height);
  for (let i = 0; i < 85; i += 1) {
    const x = 2680 + rand() * 880;
    const y = rand() * WORLD.height;
    ctx.strokeStyle = i % 2 ? 'rgba(246,205,140,0.45)' : 'rgba(190,110,58,0.34)';
    ctx.lineWidth = 4 + rand() * 5;
    ctx.beginPath();
    ctx.arc(x, y, 60 + rand() * 130, Math.PI * 1.05, Math.PI * 1.75);
    ctx.stroke();
  }
  // Southern farm fields: striped rectangles of crop colours.
  const cropTones = ['#c9b458', '#9db95c', '#b7a24e', '#86ad5a', '#d3be6a'];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      if (rand() < 0.18) continue;
      ctx.fillStyle = cropTones[(row * 6 + col) % cropTones.length];
      ctx.globalAlpha = 0.75;
      ctx.fillRect(620 + col * 215, 2050 + row * 92, 198, 78);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(90,110,52,0.35)';
      ctx.lineWidth = 2;
      for (let stripe = 1; stripe < 6; stripe += 1) {
        ctx.beginPath();
        ctx.moveTo(620 + col * 215, 2050 + row * 92 + stripe * 13);
        ctx.lineTo(818 + col * 215, 2050 + row * 92 + stripe * 13);
        ctx.stroke();
      }
    }
  }
  // Beach sand hugging the shoreline.
  ctx.beginPath();
  for (let y = 0; y <= WORLD.height; y += 40) {
    const x = coastX(y);
    if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  for (let y = WORLD.height; y >= 0; y -= 40) ctx.lineTo(coastX(y) + 78, y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(240,220,170,0.95)';
  ctx.fill();
  // Lake Mirren with a sandy rim and reed shallows.
  blob(ctx, LAKE.x, LAKE.y, LAKE.rx + 26, LAKE.ry + 22, '#ecd9a8');
  const lakeGrad = ctx.createRadialGradient(LAKE.x - 80, LAKE.y - 60, 60, LAKE.x, LAKE.y, LAKE.rx);
  lakeGrad.addColorStop(0, '#6fc3c9');
  lakeGrad.addColorStop(1, '#2e8aa8');
  ctx.fillStyle = lakeGrad;
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // River running from the lake down to Gullrock Cove.
  ctx.strokeStyle = '#3d97b4';
  ctx.lineCap = 'round';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.moveTo(LAKE.x - 210, LAKE.y + 120);
  ctx.bezierCurveTo(1280, 1820, 980, 1980, 640, 2110);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(LAKE.x - 210, LAKE.y + 112);
  ctx.bezierCurveTo(1280, 1812, 980, 1972, 650, 2102);
  ctx.stroke();

  drawRoads(ctx);
  paintTownGrounds(ctx, rand);
  ctx.restore();

  // Foam line where sea meets sand.
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let y = 0; y <= WORLD.height; y += 30) {
    const x = coastX(y) - 4;
    if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  return canvas;
}

function drawRoads(ctx) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [
    { width: 46, style: 'rgba(146,116,74,0.9)' },
    { width: 36, style: '#c8a76e' },
    { width: 28, style: '#d9bc84' },
  ]) {
    ctx.strokeStyle = pass.style;
    ctx.lineWidth = pass.width;
    for (const [a, b] of ROADS) {
      const points = roadPoints(a, b);
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i + 1 < points.length; i += 1) {
        const midX = (points[i].x + points[i + 1].x) / 2;
        const midY = (points[i].y + points[i + 1].y) / 2;
        ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
      }
      const last = points[points.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  }
  // Cart-wheel ruts down the middle of every road.
  ctx.strokeStyle = 'rgba(120,92,54,0.45)';
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 22]);
  for (const [a, b] of ROADS) {
    const points = roadPoints(a, b);
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function paintTownGrounds(ctx, rand) {
  for (const place of LANDMARKS) {
    if (place.kind === 'harbour' || place.kind === 'market') {
      blob(ctx, place.x, place.y, 240, 175, 'rgba(214,192,148,0.85)');
      blob(ctx, place.x, place.y, 175, 128, 'rgba(228,208,166,0.9)');
      for (let i = 0; i < 90; i += 1) {
        blob(ctx, place.x + (rand() - 0.5) * 380, place.y + (rand() - 0.5) * 270, 9 + rand() * 16, 6 + rand() * 10, 'rgba(190,168,128,0.6)');
      }
    } else if (place.kind === 'oasis') {
      blob(ctx, place.x, place.y, 210, 150, 'rgba(120,180,96,0.85)');
      blob(ctx, place.x - 30, place.y + 46, 118, 66, '#4aa8b8');
      blob(ctx, place.x - 44, place.y + 34, 74, 38, '#6fc3c9');
    } else if (place.kind === 'village' || place.kind === 'windmill' || place.kind === 'ferry') {
      blob(ctx, place.x, place.y, 185, 135, 'rgba(206,186,140,0.55)');
    } else if (place.kind === 'ruin' || place.kind === 'observatory') {
      blob(ctx, place.x, place.y, 190, 140, 'rgba(168,152,120,0.6)');
    }
  }
  // Harbour pier reaching into the sea.
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(238, 1506, 240, 30);
  ctx.fillRect(238, 1606, 200, 24);
  ctx.fillStyle = '#75582f';
  for (let x = 248; x < 470; x += 34) {
    ctx.fillRect(x, 1498, 8, 46);
    ctx.fillRect(x, 1598, 8, 40);
  }
}

/** Distance from a point to the nearest road centreline (for prop placement). */
export function distanceToRoad(x, y) {
  let best = Infinity;
  for (const [a, b] of ROADS) {
    const points = roadPoints(a, b);
    for (let i = 0; i + 1 < points.length; i += 1) {
      const p = points[i];
      const q = points[i + 1];
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(x - (p.x + dx * t), y - (p.y + dy * t)));
    }
  }
  return best;
}

const HOUSE_SPOTS = {
  harbour: [[-150, -110], [-60, -140], [80, -120], [160, -70], [-170, 30], [150, 60], [40, 130], [-90, 120]],
  market: [[-160, -100], [-70, -135], [70, -125], [165, -60], [-175, 45], [160, 70], [30, 135], [-95, 115]],
  village: [[-120, -80], [0, -115], [120, -70], [-130, 55], [125, 60], [10, 110]],
  windmill: [[-140, 60], [130, 90]],
  ferry: [[-130, -40], [140, -30]],
  oasis: [[-150, -80], [140, -95], [160, 40]],
  cove: [[70, -70], [130, 30]],
};
const ROOFS = ['#b5522f', '#8f4a63', '#2f6f76', '#c07a35', '#74553a', '#a03d2d'];

/**
 * Every solid or decorative thing standing on the island. Props carry a
 * `radius` when they block movement; draw order is by y in the renderer.
 */
export function scatterProps() {
  const rand = makeRandom(987654);
  const props = [];
  const clearOfPlaces = (x, y, pad) => LANDMARKS.every((p) => Math.hypot(p.x - x, p.y - y) > pad);

  for (const place of LANDMARKS) {
    for (const [dx, dy] of HOUSE_SPOTS[place.kind] || []) {
      props.push({
        kind: 'house', x: place.x + dx, y: place.y + dy,
        w: 74 + rand() * 30, h: 58 + rand() * 22,
        roof: ROOFS[Math.floor(rand() * ROOFS.length)],
        wall: ['#f3e5c8', '#ecd9b8', '#e8dcc4', '#f6ecd6'][Math.floor(rand() * 4)],
        radius: 40, seed: rand(),
      });
    }
  }
  // Market stalls with striped awnings around Embermarket's square.
  const market = LANDMARKS.find((p) => p.kind === 'market');
  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2;
    props.push({
      kind: 'stall', x: market.x + Math.cos(angle) * 118, y: market.y + Math.sin(angle) * 84,
      awning: ROOFS[i % ROOFS.length], radius: 30, seed: rand(),
    });
  }
  // Pine forest: dense conifers, thinner at the edges.
  for (let i = 0; i < 620; i += 1) {
    const x = 800 + rand() * 1650;
    const y = 60 + rand() * 760;
    if (distanceToRoad(x, y) < 52 || !clearOfPlaces(x, y, 150)) continue;
    props.push({ kind: 'pine', x, y, size: 0.62 + rand() * 0.55, radius: 11, seed: rand() });
  }
  // Round meadow trees, in loose copses.
  for (let copse = 0; copse < 46; copse += 1) {
    const cx = 520 + rand() * 2100;
    const cy = 700 + rand() * 1600;
    const trees = 3 + Math.floor(rand() * 6);
    for (let i = 0; i < trees; i += 1) {
      const x = cx + (rand() - 0.5) * 210;
      const y = cy + (rand() - 0.5) * 160;
      if (biomeAt(x, y) !== 'meadow' || distanceToRoad(x, y) < 56 || !clearOfPlaces(x, y, 195)) continue;
      props.push({ kind: 'tree', x, y, size: 0.58 + rand() * 0.45, radius: 12, seed: rand() });
    }
  }
  // Palms at the oasis and along the southern beach.
  const oasis = LANDMARKS.find((p) => p.kind === 'oasis');
  for (let i = 0; i < 16; i += 1) {
    const angle = rand() * Math.PI * 2;
    props.push({ kind: 'palm', x: oasis.x + Math.cos(angle) * (90 + rand() * 110), y: oasis.y + Math.sin(angle) * (70 + rand() * 80), size: 0.72 + rand() * 0.38, radius: 10, seed: rand() });
  }
  for (let i = 0; i < 26; i += 1) {
    const y = 300 + rand() * 2000;
    props.push({ kind: 'palm', x: coastX(y) + 52 + rand() * 40, y, size: 0.62 + rand() * 0.36, radius: 10, seed: rand() });
  }
  // Desert cacti and red rocks; hill boulders in the north-east.
  for (let i = 0; i < 150; i += 1) {
    const x = 2720 + rand() * 820;
    const y = 80 + rand() * 2240;
    if (distanceToRoad(x, y) < 48 || !clearOfPlaces(x, y, 150)) continue;
    props.push({ kind: rand() < 0.55 ? 'cactus' : 'rock', x, y, size: 0.55 + rand() * 0.55, radius: 12, seed: rand() });
  }
  for (let i = 0; i < 130; i += 1) {
    const x = 2300 + rand() * 700;
    const y = 60 + rand() * 700;
    if (distanceToRoad(x, y) < 48 || !clearOfPlaces(x, y, 150)) continue;
    props.push({ kind: rand() < 0.6 || x > 2720 ? 'rock' : 'pine', x, y, size: 0.55 + rand() * 0.6, radius: 14, seed: rand() });
  }
  // Meadow rocks, bushes, flowers and grass tufts everywhere green.
  for (let i = 0; i < 240; i += 1) {
    const x = 460 + rand() * 2250;
    const y = 120 + rand() * 2160;
    const biome = biomeAt(x, y);
    if (biome !== 'meadow' && biome !== 'pineforest') continue;
    if (distanceToRoad(x, y) < 40) continue;
    const roll = rand();
    props.push({
      kind: roll < 0.3 ? 'bush' : roll < 0.55 ? 'flowers' : roll < 0.8 ? 'grass' : 'rock',
      x, y, size: 0.8 + rand() * 0.8, radius: roll >= 0.8 ? 13 : 0, seed: rand(),
    });
  }
  // Reeds around Lake Mirren and signposts at road junctions.
  for (let i = 0; i < 38; i += 1) {
    const angle = (i / 38) * Math.PI * 2 + rand() * 0.1;
    props.push({ kind: 'reeds', x: LAKE.x + Math.cos(angle) * (LAKE.rx + 12), y: LAKE.y + Math.sin(angle) * (LAKE.ry + 10), size: 0.8 + rand() * 0.6, radius: 0, seed: rand() });
  }
  for (const place of LANDMARKS) {
    props.push({ kind: 'signpost', x: place.x + 56, y: place.y + 66, size: 1, radius: 8, seed: rand(), label: place.name });
  }
  // Invisible blockers so landmark buildings are solid like houses are.
  const blockers = {
    harbour: [[0, -10, 66]], lighthouse: [[0, -6, 36]], windmill: [[0, -20, 42]],
    observatory: [[0, -16, 54]], ruin: [[0, -30, 76]], market: [[0, 0, 42]],
    village: [[0, 0, 32]], oasis: [[-118, 66, 38], [118, 78, 38], [86, -118, 38]],
  };
  for (const place of LANDMARKS) {
    for (const [dx, dy, radius] of blockers[place.kind] || []) {
      props.push({ kind: 'blocker', x: place.x + dx, y: place.y + dy, size: 1, radius, seed: 0 });
    }
  }
  // Lamp posts in the two towns.
  for (const place of LANDMARKS) {
    if (place.kind !== 'harbour' && place.kind !== 'market') continue;
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2 + 0.4;
      props.push({ kind: 'lamp', x: place.x + Math.cos(angle) * 150, y: place.y + Math.sin(angle) * 108, size: 1, radius: 7, seed: rand() });
    }
  }
  props.sort((a, b) => a.y - b.y);
  return props;
}

/** Sun-coins along the roads and moonherbs in wild places, waiting to be found. */
export function scatterCollectibles() {
  const rand = makeRandom(13579);
  const items = [];
  for (const [a, b] of ROADS) {
    const points = roadPoints(a, b);
    for (let i = 0; i + 1 < points.length; i += 1) {
      const p = points[i];
      const q = points[i + 1];
      const length = Math.hypot(q.x - p.x, q.y - p.y);
      const count = Math.floor(length / 235);
      for (let s = 1; s <= count; s += 1) {
        const t = s / (count + 1);
        items.push({
          kind: 'coin',
          x: p.x + (q.x - p.x) * t + (rand() - 0.5) * 70,
          y: p.y + (q.y - p.y) * t + (rand() - 0.5) * 70,
          taken: false, seed: rand(),
        });
      }
    }
  }
  for (let i = 0; i < 14; i += 1) {
    const inForest = i < 8;
    items.push({
      kind: 'herb',
      x: inForest ? 900 + rand() * 1400 : 2750 + rand() * 700,
      y: inForest ? 140 + rand() * 560 : 300 + rand() * 1800,
      taken: false, seed: rand(),
    });
  }
  return items;
}

/**
 * Can the courier stand at (x, y)? Sea, lake and solids say no. On the trike
 * small props (trees, rocks, lamps) are brushed past; buildings still block.
 */
export function isWalkable(x, y, props, riding = false) {
  if (x < coastX(y) + 26 || x > WORLD.width - 36 || y < 40 || y > WORLD.height - 36) return false;
  if (inLake(x, y, 6)) return false;
  for (const prop of props) {
    if (!prop.radius) continue;
    if (riding && prop.radius <= 14) continue;
    const dx = prop.x - x;
    if (dx > 90 || dx < -90) continue;
    const dy = prop.y - y;
    if (dy > 90 || dy < -90) continue;
    if (dx * dx + dy * dy < prop.radius * prop.radius) return false;
  }
  return true;
}
