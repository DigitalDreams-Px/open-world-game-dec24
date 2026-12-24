// Drawing Vessalia: terrain, animated water, every prop and building, the
// courier, townsfolk, sheep, boats and birds, plus weather and the day cycle.
// Pseudo-top-down with soft shadows so the island reads at a glance.
import { FONT, LANDMARKS, PALETTE, VIEW, landmarkById } from './config.js';
import { LAKE, coastX } from './world.js';

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(30,45,40,0.25)';
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.35, y + ry * 0.4, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawWorld(ctx, state) {
  const { camera } = state;
  const viewW = VIEW.width / camera.zoom;
  const viewH = VIEW.height / camera.zoom;
  const left = camera.x - viewW / 2;
  const top = camera.y - viewH / 2;

  ctx.save();
  ctx.translate(VIEW.width / 2, VIEW.height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  // Terrain, cropped to the camera.
  ctx.drawImage(state.terrain, left - 4, top - 4, viewW + 8, viewH + 8, left - 4, top - 4, viewW + 8, viewH + 8);
  drawAnimatedWater(ctx, state, left, top, viewW, viewH);
  drawRouteOnGround(ctx, state);
  drawCollectibles(ctx, state, left, top, viewW, viewH);

  // Everything standing up, sorted by y so nearer things overlap farther ones.
  const drawables = [];
  for (const prop of state.props) {
    if (prop.x > left - 140 && prop.x < left + viewW + 140 && prop.y > top - 180 && prop.y < top + viewH + 80) {
      drawables.push({ y: prop.y, draw: () => drawProp(ctx, prop, state) });
    }
  }
  for (const place of LANDMARKS) {
    if (place.x > left - 320 && place.x < left + viewW + 320 && place.y > top - 380 && place.y < top + viewH + 160) {
      drawables.push({ y: place.y + 26, draw: () => drawLandmark(ctx, place, state) });
    }
  }
  for (const npc of state.npcs) {
    drawables.push({ y: npc.y, draw: () => drawPerson(ctx, npc.x, npc.y, npc, state.time) });
  }
  for (const sheep of state.sheep) {
    drawables.push({ y: sheep.y, draw: () => drawSheep(ctx, sheep, state.time) });
  }
  if (!state.player.riding) {
    drawables.push({ y: state.trike.y, draw: () => drawTrike(ctx, state.trike.x, state.trike.y, state.trike.angle, false, state.time) });
  }
  drawables.push({
    y: state.player.y + 2,
    draw: () => (state.player.riding
      ? drawTrike(ctx, state.player.x, state.player.y, state.player.angle, true, state.time)
      : drawCourier(ctx, state)),
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) item.draw();

  drawObjectiveBeacon(ctx, state);
  drawParticles(ctx, state);
  drawCloudShadows(ctx, state, left, top, viewW, viewH);
  ctx.restore();

  drawDayTint(ctx, state);
  if (state.weather === 'rain') drawRain(ctx, state);
  drawBirds(ctx, state);
  // Gentle vignette to seat the scene.
  const vignette = ctx.createRadialGradient(640, 360, 420, 640, 360, 820);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(10,24,30,0.28)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawAnimatedWater(ctx, state, left, top, viewW, viewH) {
  const t = state.time;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2.5;
  // Foam laps along the shoreline.
  for (let y = Math.max(0, top - 40); y < top + viewH + 40; y += 46) {
    const x = coastX(y) - 12 + Math.sin(t * 1.4 + y / 60) * 7;
    if (x < left - 60 || x > left + viewW + 60) continue;
    ctx.beginPath();
    ctx.arc(x, y, 20, Math.PI * 0.6, Math.PI * 1.35);
    ctx.stroke();
  }
  // Sparkles on the lake.
  if (LAKE.x + LAKE.rx > left && LAKE.x - LAKE.rx < left + viewW && LAKE.y + LAKE.ry > top && LAKE.y - LAKE.ry < top + viewH) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 26; i += 1) {
      const angle = i * 2.399;
      const r = ((i * 67) % 100) / 100;
      const x = LAKE.x + Math.cos(angle) * LAKE.rx * 0.85 * r + Math.sin(t + i) * 6;
      const y = LAKE.y + Math.sin(angle) * LAKE.ry * 0.85 * r;
      ctx.beginPath();
      ctx.moveTo(x - 13, y);
      ctx.lineTo(x + 13, y);
      ctx.stroke();
    }
  }
  drawBoat(ctx, state);
}

function drawBoat(ctx, state) {
  const boat = state.boat;
  ctx.save();
  ctx.translate(boat.x, boat.y + Math.sin(state.time * 1.3) * 3);
  ctx.rotate(boat.angle);
  shadow(ctx, 0, 8, 44, 13);
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.moveTo(-46, 0);
  ctx.quadraticCurveTo(-30, 20, 8, 20);
  ctx.quadraticCurveTo(42, 18, 52, -2);
  ctx.quadraticCurveTo(20, -12, -20, -11);
  ctx.quadraticCurveTo(-42, -9, -46, 0);
  ctx.fill();
  ctx.fillStyle = '#96603a';
  ctx.fillRect(-34, -8, 70, 7);
  ctx.strokeStyle = '#5d3a20';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(2, -6);
  ctx.lineTo(2, -62);
  ctx.stroke();
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath();
  ctx.moveTo(5, -60);
  ctx.quadraticCurveTo(38, -34, 6, -12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.rust;
  ctx.beginPath();
  ctx.moveTo(2, -62);
  ctx.lineTo(24, -56);
  ctx.lineTo(2, -50);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A dotted brass trail on the ground toward the current objective. */
function drawRouteOnGround(ctx, state) {
  const target = state.objective;
  if (!target || state.screen !== 'play') return;
  const dx = target.x - state.player.x;
  const dy = target.y - state.player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 120) return;
  ctx.fillStyle = 'rgba(242,201,76,0.85)';
  const dots = Math.min(14, Math.floor(dist / 64));
  for (let i = 1; i <= dots; i += 1) {
    const t = (i * 64 + ((state.time * 90) % 64)) / dist;
    if (t > 0.98) break;
    const x = state.player.x + dx * t;
    const y = state.player.y + dy * t;
    ctx.beginPath();
    ctx.arc(x, y, 5.5 - i * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCollectibles(ctx, state, left, top, viewW, viewH) {
  for (const item of state.collectibles) {
    if (item.taken || item.x < left - 40 || item.x > left + viewW + 40 || item.y < top - 40 || item.y > top + viewH + 40) continue;
    const bob = Math.sin(state.time * 3 + item.seed * 9) * 3;
    if (item.kind === 'coin') {
      shadow(ctx, item.x, item.y + 8, 11, 4);
      const squash = Math.abs(Math.cos(state.time * 2.6 + item.seed * 7));
      ctx.fillStyle = '#f2c94c';
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(item.x, item.y + bob, 4 + squash * 8, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b8860b';
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('S', item.x, item.y + bob + 4);
    } else {
      shadow(ctx, item.x, item.y + 7, 12, 4);
      ctx.strokeStyle = '#3e7d4e';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(item.x, item.y + 8);
        ctx.quadraticCurveTo(item.x + i * 9, item.y - 4, item.x + i * 13, item.y - 12 + bob * 0.4);
        ctx.stroke();
      }
      ctx.fillStyle = '#b7a6e8';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.arc(item.x + i * 13, item.y - 14 + bob * 0.4, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(220,210,255,0.8)';
      ctx.beginPath();
      ctx.arc(item.x, item.y - 20 + bob, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawProp(ctx, prop, state) {
  const s = prop.size || 1;
  switch (prop.kind) {
    case 'house': return drawHouse(ctx, prop);
    case 'stall': return drawStall(ctx, prop);
    case 'pine': return drawPine(ctx, prop);
    case 'tree': return drawTree(ctx, prop);
    case 'palm': return drawPalm(ctx, prop, state.time);
    case 'cactus': return drawCactus(ctx, prop);
    case 'rock': return drawRock(ctx, prop);
    case 'bush': {
      shadow(ctx, prop.x, prop.y + 6, 20 * s, 7 * s);
      ctx.fillStyle = '#4e8a4c';
      for (const [dx, dy, r] of [[-13, 0, 15], [12, -2, 16], [0, -11, 17]]) {
        ctx.beginPath();
        ctx.arc(prop.x + dx * s, prop.y + dy * s, r * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#66a85e';
      ctx.beginPath();
      ctx.arc(prop.x - 4 * s, prop.y - 13 * s, 10 * s, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    case 'flowers': {
      const colours = ['#e86a92', '#f2c94c', '#ffffff', '#b7a6e8'];
      for (let i = 0; i < 9; i += 1) {
        const a = prop.seed * 20 + i * 2.4;
        const r = 6 + ((i * 37) % 20);
        ctx.fillStyle = colours[i % colours.length];
        ctx.beginPath();
        ctx.arc(prop.x + Math.cos(a) * r * s, prop.y + Math.sin(a) * r * 0.6 * s, 3.4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    case 'grass': {
      ctx.strokeStyle = 'rgba(74,130,62,0.85)';
      ctx.lineWidth = 2.4;
      for (let i = -2; i <= 2; i += 1) {
        const sway = Math.sin(state.time * 2 + prop.seed * 12 + i) * 2.5;
        ctx.beginPath();
        ctx.moveTo(prop.x + i * 6 * s, prop.y + 6 * s);
        ctx.quadraticCurveTo(prop.x + i * 7 * s, prop.y - 6 * s, prop.x + (i * 8 + sway) * s, prop.y - 15 * s);
        ctx.stroke();
      }
      return;
    }
    case 'reeds': {
      ctx.strokeStyle = '#5d8a52';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(prop.x + i * 7 * s, prop.y + 8 * s);
        ctx.lineTo(prop.x + i * 9 * s, prop.y - 22 * s);
        ctx.stroke();
        ctx.fillStyle = '#8a6a44';
        ctx.fillRect(prop.x + i * 9 * s - 2.5, prop.y - 30 * s, 5, 11 * s);
      }
      return;
    }
    case 'signpost': {
      shadow(ctx, prop.x, prop.y + 4, 14, 5);
      ctx.fillStyle = '#6e4f2c';
      ctx.fillRect(prop.x - 3, prop.y - 42, 6, 46);
      ctx.fillStyle = '#a97d4a';
      roundRect(ctx, prop.x - 6, prop.y - 58, 62, 17, 4);
      ctx.fill();
      ctx.fillStyle = '#3d2c17';
      ctx.font = `bold 10px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(prop.label.split(' ')[0], prop.x, prop.y - 46);
      return;
    }
    case 'lamp': {
      shadow(ctx, prop.x, prop.y + 3, 10, 4);
      ctx.strokeStyle = '#33424c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(prop.x, prop.y);
      ctx.lineTo(prop.x, prop.y - 52);
      ctx.stroke();
      const lit = isNight(state);
      if (lit) {
        const glow = ctx.createRadialGradient(prop.x, prop.y - 58, 2, prop.x, prop.y - 58, 52);
        glow.addColorStop(0, 'rgba(255,214,120,0.75)');
        glow.addColorStop(1, 'rgba(255,214,120,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(prop.x, prop.y - 58, 52, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = lit ? '#ffd678' : '#cfe3e0';
      ctx.strokeStyle = '#33424c';
      ctx.lineWidth = 2;
      roundRect(ctx, prop.x - 7, prop.y - 66, 14, 17, 4);
      ctx.fill();
      ctx.stroke();
      return;
    }
    default:
  }
}

function drawHouse(ctx, prop) {
  const { x, y, w, h } = prop;
  shadow(ctx, x, y + h * 0.42, w * 0.58, 15);
  ctx.fillStyle = prop.wall;
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.fillStyle = 'rgba(120,90,60,0.25)';
  ctx.fillRect(x - w / 2, y + h / 2 - 9, w, 9);
  // Roof: a fat triangle with a ridge and shading on one slope.
  ctx.fillStyle = prop.roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 9, y - h / 2 + 4);
  ctx.lineTo(x, y - h / 2 - h * 0.62);
  ctx.lineTo(x + w / 2 + 9, y - h / 2 + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.moveTo(x, y - h / 2 - h * 0.62);
  ctx.lineTo(x + w / 2 + 9, y - h / 2 + 4);
  ctx.lineTo(x, y - h / 2 + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e4f2c';
  ctx.fillRect(x + w * 0.24, y - h / 2 - h * 0.52, 11, 22);
  // Door and glowing windows.
  ctx.fillStyle = '#5d4023';
  roundRect(ctx, x - 10, y + h / 2 - 34, 20, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd678';
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 2;
  for (const dx of [-w * 0.32, w * 0.32]) {
    ctx.fillRect(x + dx - 9, y - 6, 18, 18);
    ctx.strokeRect(x + dx - 9, y - 6, 18, 18);
    ctx.beginPath();
    ctx.moveTo(x + dx, y - 6);
    ctx.lineTo(x + dx, y + 12);
    ctx.stroke();
  }
}

function drawStall(ctx, prop) {
  const { x, y } = prop;
  shadow(ctx, x, y + 22, 42, 11);
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(x - 36, y - 2, 72, 26);
  ctx.fillStyle = '#a97d4a';
  ctx.fillRect(x - 36, y - 8, 72, 9);
  // Goods: bright piles of fruit and cloth.
  const goods = ['#e86a4a', '#f2c94c', '#7fb069', '#b5528a', '#4a90c2'];
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = goods[i];
    ctx.beginPath();
    ctx.arc(x - 26 + i * 13, y - 12, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#6e4f2c';
  ctx.lineWidth = 4;
  for (const dx of [-34, 34]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y + 20);
    ctx.lineTo(x + dx, y - 38);
    ctx.stroke();
  }
  // Striped awning.
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 ? '#fdf6e3' : prop.awning;
    ctx.beginPath();
    ctx.moveTo(x - 44 + i * 15, y - 36);
    ctx.lineTo(x - 36 + i * 15, y - 58);
    ctx.lineTo(x - 21 + i * 15, y - 58);
    ctx.lineTo(x - 29 + i * 15, y - 36);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPine(ctx, prop) {
  const s = prop.size;
  shadow(ctx, prop.x, prop.y + 8 * s, 26 * s, 9 * s);
  ctx.fillStyle = '#5d4023';
  ctx.fillRect(prop.x - 4 * s, prop.y - 12 * s, 8 * s, 16 * s);
  const layers = [[34, 6], [27, -22], [19, -48]];
  const tones = ['#2e6b46', '#357a50', '#3f8a5a'];
  layers.forEach(([r, dy], i) => {
    ctx.fillStyle = tones[i];
    ctx.beginPath();
    ctx.moveTo(prop.x - r * s, prop.y + dy * s);
    ctx.lineTo(prop.x, prop.y + (dy - 38) * s);
    ctx.lineTo(prop.x + r * s, prop.y + dy * s);
    ctx.quadraticCurveTo(prop.x, prop.y + (dy + 10) * s, prop.x - r * s, prop.y + dy * s);
    ctx.fill();
  });
}

function drawTree(ctx, prop) {
  const s = prop.size;
  shadow(ctx, prop.x, prop.y + 9 * s, 34 * s, 11 * s);
  ctx.strokeStyle = '#6e4f2c';
  ctx.lineWidth = 8 * s;
  ctx.beginPath();
  ctx.moveTo(prop.x, prop.y + 8 * s);
  ctx.lineTo(prop.x, prop.y - 22 * s);
  ctx.stroke();
  const blobs = [[-24, -30, 26], [24, -32, 27], [0, -52, 32], [-8, -24, 24], [12, -20, 22]];
  const tones = ['#4e8a4c', '#5d9c54', '#6cae5e', '#578f52', '#65a45c'];
  blobs.forEach(([dx, dy, r], i) => {
    ctx.fillStyle = tones[i];
    ctx.beginPath();
    ctx.arc(prop.x + dx * s, prop.y + dy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,240,180,0.5)';
  ctx.beginPath();
  ctx.arc(prop.x - 10 * s, prop.y - 58 * s, 13 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawPalm(ctx, prop, time) {
  const s = prop.size;
  shadow(ctx, prop.x, prop.y + 7 * s, 26 * s, 8 * s);
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.moveTo(prop.x, prop.y + 6 * s);
  ctx.quadraticCurveTo(prop.x + 8 * s, prop.y - 30 * s, prop.x + 20 * s, prop.y - 54 * s);
  ctx.stroke();
  const topX = prop.x + 20 * s;
  const topY = prop.y - 54 * s;
  ctx.strokeStyle = '#3f8a5a';
  ctx.lineWidth = 5 * s;
  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2 + Math.sin(time * 1.6 + prop.seed * 8) * 0.05;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(angle) * 30 * s, topY + Math.sin(angle) * 16 * s - 14 * s,
      topX + Math.cos(angle) * 37 * s, topY + Math.sin(angle) * 20 * s + 10 * s,
    );
    ctx.stroke();
  }
  ctx.fillStyle = '#c9973f';
  ctx.beginPath();
  ctx.arc(topX - 5 * s, topY + 6 * s, 6 * s, 0, Math.PI * 2);
  ctx.arc(topX + 6 * s, topY + 7 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawCactus(ctx, prop) {
  const s = prop.size;
  shadow(ctx, prop.x, prop.y + 6 * s, 18 * s, 6 * s);
  ctx.fillStyle = '#3e7d4e';
  roundRect(ctx, prop.x - 9 * s, prop.y - 52 * s, 18 * s, 56 * s, 9 * s);
  ctx.fill();
  roundRect(ctx, prop.x - 26 * s, prop.y - 38 * s, 12 * s, 26 * s, 6 * s);
  ctx.fill();
  roundRect(ctx, prop.x + 15 * s, prop.y - 30 * s, 12 * s, 20 * s, 6 * s);
  ctx.fill();
  ctx.fillRect(prop.x - 20 * s, prop.y - 20 * s, 14 * s, 9 * s);
  ctx.fillRect(prop.x + 6 * s, prop.y - 18 * s, 14 * s, 9 * s);
  ctx.fillStyle = '#e86a92';
  ctx.beginPath();
  ctx.arc(prop.x, prop.y - 56 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, prop) {
  const s = prop.size;
  shadow(ctx, prop.x, prop.y + 8 * s, 28 * s, 9 * s);
  ctx.fillStyle = '#8d9299';
  ctx.beginPath();
  ctx.moveTo(prop.x - 30 * s, prop.y + 8 * s);
  ctx.lineTo(prop.x - 16 * s, prop.y - 20 * s);
  ctx.lineTo(prop.x + 6 * s, prop.y - 30 * s);
  ctx.lineTo(prop.x + 28 * s, prop.y - 8 * s);
  ctx.lineTo(prop.x + 30 * s, prop.y + 8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a7adb5';
  ctx.beginPath();
  ctx.moveTo(prop.x - 16 * s, prop.y - 20 * s);
  ctx.lineTo(prop.x + 6 * s, prop.y - 30 * s);
  ctx.lineTo(prop.x + 10 * s, prop.y + 6 * s);
  ctx.lineTo(prop.x - 12 * s, prop.y + 6 * s);
  ctx.closePath();
  ctx.fill();
}

/** The named buildings that make each landmark recognisable from afar. */
function drawLandmark(ctx, place, state) {
  const { x, y } = place;
  if (place.kind === 'lighthouse') {
    shadow(ctx, x, y + 16, 40, 13);
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = i % 2 ? '#c6452f' : '#fdf6e3';
      const w = 46 - i * 4;
      ctx.fillRect(x - w / 2, y - i * 34, w, 34);
    }
    ctx.fillStyle = '#33424c';
    ctx.fillRect(x - 17, y - 196, 34, 26);
    ctx.fillStyle = isNight(state) || state.dayTime > 0.72 ? '#ffe9a3' : '#cfe8e4';
    ctx.fillRect(x - 12, y - 191, 24, 16);
    ctx.fillStyle = '#c6452f';
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 196);
    ctx.lineTo(x, y - 224);
    ctx.lineTo(x + 22, y - 196);
    ctx.closePath();
    ctx.fill();
    if (isNight(state) || state.dayTime > 0.7) {
      const sweep = state.time * 0.7;
      const grad = ctx.createRadialGradient(x, y - 183, 4, x, y - 183, 330);
      grad.addColorStop(0, 'rgba(255,233,163,0.5)');
      grad.addColorStop(1, 'rgba(255,233,163,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, y - 183);
      ctx.arc(x, y - 183, 330, sweep - 0.16, sweep + 0.16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#5d4023';
    roundRect(ctx, x - 10, y - 2, 20, 30, 8);
    ctx.fill();
  } else if (place.kind === 'windmill') {
    shadow(ctx, x, y + 18, 52, 15);
    ctx.fillStyle = '#e8dcc4';
    ctx.beginPath();
    ctx.moveTo(x - 38, y + 24);
    ctx.lineTo(x - 22, y - 118);
    ctx.lineTo(x + 22, y - 118);
    ctx.lineTo(x + 38, y + 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8f4a3a';
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 114);
    ctx.lineTo(x, y - 152);
    ctx.lineTo(x + 30, y - 114);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.translate(x, y - 104);
    ctx.rotate(state.time * 0.55);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#fdf6e3';
      ctx.strokeStyle = '#8a6a44';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(13, -34);
      ctx.lineTo(17, -96);
      ctx.lineTo(2, -96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#5d4023';
    ctx.beginPath();
    ctx.arc(x, y - 104, 8, 0, Math.PI * 2);
    ctx.fill();
    roundRect(ctx, x - 11, y - 8, 22, 34, 9);
    ctx.fill();
    ctx.fillStyle = '#ffd678';
    ctx.fillRect(x - 8, y - 74, 16, 16);
  } else if (place.kind === 'observatory') {
    shadow(ctx, x, y + 20, 62, 16);
    ctx.fillStyle = '#d9c9a8';
    ctx.fillRect(x - 46, y - 74, 92, 98);
    ctx.fillStyle = '#b8a37e';
    ctx.fillRect(x - 46, y + 12, 92, 12);
    ctx.fillStyle = '#2f6f76';
    ctx.beginPath();
    ctx.arc(x, y - 74, 48, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x - 16, y - 92, 22, Math.PI, Math.PI * 1.6);
    ctx.lineTo(x - 16, y - 74);
    ctx.fill();
    ctx.save();
    ctx.translate(x + 8, y - 104);
    ctx.rotate(-0.7);
    ctx.fillStyle = '#c9973f';
    roundRect(ctx, -8, -62, 16, 66, 6);
    ctx.fill();
    ctx.fillStyle = '#8a6420';
    ctx.fillRect(-11, -66, 22, 12);
    ctx.restore();
    ctx.fillStyle = '#5d4023';
    roundRect(ctx, x - 12, y - 14, 24, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd678';
    ctx.fillRect(x - 34, y - 44, 16, 20);
    ctx.fillRect(x + 18, y - 44, 16, 20);
  } else if (place.kind === 'ruin') {
    shadow(ctx, x, y + 18, 86, 17);
    ctx.fillStyle = '#a89a80';
    ctx.fillRect(x - 78, y - 96, 44, 120);
    ctx.fillRect(x + 34, y - 128, 48, 152);
    ctx.fillRect(x - 34, y - 52, 68, 76);
    ctx.fillStyle = '#94866c';
    for (const [dx, dy, w] of [[-78, -96, 44], [34, -128, 48], [-34, -52, 68]]) {
      ctx.fillRect(x + dx, y + dy, w, 12);
    }
    ctx.fillStyle = '#5d5648';
    ctx.fillRect(x - 64, y - 70, 16, 26);
    ctx.fillRect(x + 50, y - 96, 16, 26);
    roundRect(ctx, x - 14, y - 30, 28, 54, 13);
    ctx.fill();
    ctx.strokeStyle = '#4e8a4c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 74, y + 20);
    ctx.quadraticCurveTo(x - 58, y - 40, x - 70, y - 88);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 78, y + 20);
    ctx.quadraticCurveTo(x + 62, y - 60, x + 76, y - 118);
    ctx.stroke();
  } else if (place.kind === 'harbour') {
    // The Saltwind depot: a long teal-roofed warehouse with a parcel sign.
    shadow(ctx, x, y + 34, 84, 16);
    ctx.fillStyle = '#f3e5c8';
    ctx.fillRect(x - 72, y - 34, 144, 68);
    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath();
    ctx.moveTo(x - 82, y - 30);
    ctx.lineTo(x, y - 84);
    ctx.lineTo(x + 82, y - 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.moveTo(x, y - 84);
    ctx.lineTo(x + 82, y - 30);
    ctx.lineTo(x, y - 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.parchment;
    roundRect(ctx, x - 62, y - 66, 124, 24, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.tealDark;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('SALTWIND COURIERS', x, y - 49);
    ctx.fillStyle = '#5d4023';
    roundRect(ctx, x - 15, y - 6, 30, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#c9973f';
    ctx.fillRect(x - 58, y + 2, 26, 26);
    ctx.fillRect(x + 34, y + 6, 22, 22);
    ctx.strokeStyle = '#8a6420';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 58, y + 2, 26, 26);
    ctx.beginPath();
    ctx.moveTo(x - 45, y + 2);
    ctx.lineTo(x - 45, y + 28);
    ctx.stroke();
  } else if (place.kind === 'market') {
    // Central fountain with a brass sun.
    shadow(ctx, x, y + 14, 52, 14);
    ctx.fillStyle = '#b8a37e';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 52, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4aa8b8';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 44, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6a44';
    ctx.fillRect(x - 5, y - 44, 10, 44);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath();
    ctx.arc(x, y - 54, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + state.time * 0.2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 18, y - 54 + Math.sin(a) * 18);
      ctx.lineTo(x + Math.cos(a) * 26, y - 54 + Math.sin(a) * 26);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x, y - 40);
      ctx.quadraticCurveTo(x + i * 26, y - 34, x + i * 34, y + 2);
      ctx.stroke();
    }
  } else if (place.kind === 'ferry') {
    ctx.fillStyle = '#8a6a44';
    ctx.fillRect(x - 14, y + 8, 28, 92);
    ctx.fillStyle = '#75582f';
    for (let i = 0; i < 6; i += 1) ctx.fillRect(x - 14, y + 16 + i * 15, 28, 4);
    shadow(ctx, x + 104, y + 126, 58, 14);
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath();
    ctx.moveTo(x + 44, y + 112);
    ctx.quadraticCurveTo(x + 104, y + 140, x + 168, y + 108);
    ctx.quadraticCurveTo(x + 104, y + 92, x + 44, y + 112);
    ctx.fill();
    ctx.fillStyle = '#96603a';
    ctx.beginPath();
    ctx.moveTo(x + 58, y + 110);
    ctx.quadraticCurveTo(x + 104, y + 128, x + 152, y + 108);
    ctx.quadraticCurveTo(x + 104, y + 99, x + 58, y + 110);
    ctx.fill();
    ctx.fillStyle = '#5d4023';
    ctx.fillRect(x + 82, y + 102, 44, 8);
  } else if (place.kind === 'oasis') {
    for (const [dx, dy, colour] of [[-118, 66, '#c65b39'], [118, 78, '#2f6f76'], [86, -118, '#c9973f']]) {
      shadow(ctx, x + dx, y + dy + 12, 44, 11);
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(x + dx - 44, y + dy + 14);
      ctx.lineTo(x + dx, y + dy - 46);
      ctx.lineTo(x + dx + 44, y + dy + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy - 46);
      ctx.lineTo(x + dx + 44, y + dy + 14);
      ctx.lineTo(x + dx, y + dy + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3d2c17';
      ctx.beginPath();
      ctx.moveTo(x + dx - 11, y + dy + 14);
      ctx.lineTo(x + dx, y + dy - 16);
      ctx.lineTo(x + dx + 11, y + dy + 14);
      ctx.closePath();
      ctx.fill();
    }
  } else if (place.kind === 'village') {
    shadow(ctx, x, y + 12, 34, 10);
    ctx.fillStyle = '#9a8a72';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 32, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e6b7a';
    ctx.beginPath();
    ctx.ellipse(x, y, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6e4f2c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 4);
    ctx.lineTo(x - 26, y - 44);
    ctx.moveTo(x + 26, y + 4);
    ctx.lineTo(x + 26, y - 44);
    ctx.stroke();
    ctx.fillStyle = '#8f4a3a';
    ctx.beginPath();
    ctx.moveTo(x - 36, y - 42);
    ctx.lineTo(x, y - 66);
    ctx.lineTo(x + 36, y - 42);
    ctx.closePath();
    ctx.fill();
  } else if (place.kind === 'cove') {
    // The wrecked salt barge, ribs in the sand.
    shadow(ctx, x - 90, y + 30, 78, 15);
    ctx.save();
    ctx.translate(x - 90, y + 6);
    ctx.rotate(-0.16);
    ctx.fillStyle = '#7a5a38';
    ctx.beginPath();
    ctx.moveTo(-84, 18);
    ctx.quadraticCurveTo(-40, 40, 30, 36);
    ctx.quadraticCurveTo(76, 30, 88, 2);
    ctx.lineTo(60, -6);
    ctx.quadraticCurveTo(0, 8, -60, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d4023';
    ctx.lineWidth = 6;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(-52 + i * 28, 8, 26, Math.PI * 1.05, Math.PI * 1.75);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(8, 4);
    ctx.lineTo(20, -74);
    ctx.stroke();
    ctx.restore();
  }
  drawPlaceLabel(ctx, place, state);
}

function drawPlaceLabel(ctx, place, state) {
  const discovered = state.discovered.has(place.id);
  ctx.font = `bold 17px ${FONT}`;
  const width = ctx.measureText(place.name).width + 26;
  const y = place.y - (place.kind === 'lighthouse' ? 252 : place.kind === 'windmill' ? 196 : 128);
  ctx.fillStyle = 'rgba(24,38,46,0.78)';
  roundRect(ctx, place.x - width / 2, y - 17, width, 30, 15);
  ctx.fill();
  ctx.strokeStyle = discovered ? PALETTE.brassBright : 'rgba(246,234,210,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'center';
  ctx.fillText(place.name, place.x, y + 4);
}

/** A person seen from slightly above: coat, head, swinging arms and legs. */
export function drawPerson(ctx, x, y, person, time) {
  const moving = person.moving;
  const swing = moving ? Math.sin(person.walkPhase) * 9 : 0;
  const bob = moving ? Math.abs(Math.sin(person.walkPhase)) * 3 : Math.sin(time * 2 + (person.phase || 0)) * 0.8;
  shadow(ctx, x, y + 16, 17, 6);
  ctx.strokeStyle = '#3a3f4a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 4 - bob);
  ctx.lineTo(x - 6 + swing, y + 17);
  ctx.moveTo(x + 6, y + 4 - bob);
  ctx.lineTo(x + 6 - swing, y + 17);
  ctx.stroke();
  ctx.fillStyle = person.coat;
  roundRect(ctx, x - 13, y - 26 - bob, 26, 34, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  roundRect(ctx, x + 2, y - 26 - bob, 11, 34, 8);
  ctx.fill();
  ctx.strokeStyle = person.coat;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 18 - bob);
  ctx.lineTo(x - 18, y - 2 - bob - swing * 0.7);
  ctx.moveTo(x + 13, y - 18 - bob);
  ctx.lineTo(x + 18, y - 2 - bob + swing * 0.7);
  ctx.stroke();
  ctx.fillStyle = person.skin || '#e8b48c';
  ctx.beginPath();
  ctx.arc(x, y - 36 - bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = person.hat || '#8a6a44';
  ctx.beginPath();
  ctx.arc(x, y - 39 - bob, 11.5, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 14, y - 41 - bob, 28, 4);
  if (person.name && person.showName) {
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    const w = ctx.measureText(person.name).width + 16;
    ctx.fillStyle = 'rgba(24,38,46,0.72)';
    roundRect(ctx, x - w / 2, y - 78 - bob, w, 21, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(person.name, x, y - 63 - bob);
  }
}

/** The courier: teal coat, brass cap, and the parcel pack that shows the job. */
function drawCourier(ctx, state) {
  const p = state.player;
  drawPerson(ctx, p.x, p.y, {
    coat: PALETTE.teal, hat: PALETTE.brass, skin: '#e8b48c',
    moving: p.moving, walkPhase: p.walkPhase, phase: 0,
  }, state.time);
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3 : 0;
  // Parcel pack on the back, fuller while carrying a delivery.
  ctx.fillStyle = state.carrying ? '#c9973f' : '#a97d4a';
  roundRect(ctx, p.x - 15, p.y - 34 - bob, 30, state.carrying ? 30 : 20, 6);
  ctx.fill();
  ctx.strokeStyle = '#7a5a20';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 34 - bob);
  ctx.lineTo(p.x, p.y - 34 - bob + (state.carrying ? 30 : 20));
  ctx.stroke();
  if (state.carrying) {
    ctx.fillStyle = '#fdf6e3';
    ctx.fillRect(p.x - 8, p.y - 28 - bob, 16, 10);
    ctx.fillStyle = PALETTE.rust;
    ctx.beginPath();
    ctx.arc(p.x + 5, p.y - 23 - bob, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Scarf fluttering behind.
  ctx.strokeStyle = PALETTE.rust;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x - p.dirX * 8, p.y - 30 - bob);
  ctx.quadraticCurveTo(
    p.x - p.dirX * 26, p.y - 26 - bob + Math.sin(state.time * 7) * 4,
    p.x - p.dirX * 40, p.y - 18 - bob + Math.sin(state.time * 7 + 1) * 6,
  );
  ctx.stroke();
  // Name plate so the hero is unmistakable in screenshots.
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24,38,46,0.75)';
  roundRect(ctx, p.x - 52, p.y - 96 - bob, 104, 22, 11);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('YOU · COURIER', p.x, p.y - 81 - bob);
}

/** The Brasshopper: a three-wheeled steam trike with a parcel box. */
export function drawTrike(ctx, x, y, angle, ridden, time) {
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 0, 14, 46, 13);
  ctx.rotate(angle);
  // Wheels.
  ctx.fillStyle = '#2c333c';
  for (const [wx, wy] of [[34, 0], [-26, -22], [-26, 22]]) {
    ctx.beginPath();
    ctx.ellipse(wx, wy, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9973f';
    ctx.beginPath();
    ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c333c';
  }
  // Body and boiler.
  ctx.fillStyle = PALETTE.teal;
  roundRect(ctx, -34, -17, 62, 34, 13);
  ctx.fill();
  ctx.fillStyle = PALETTE.tealDark;
  roundRect(ctx, -34, 4, 62, 13, 8);
  ctx.fill();
  ctx.fillStyle = '#c9973f';
  ctx.beginPath();
  ctx.ellipse(16, 0, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6420';
  ctx.fillRect(24, -4, 12, 8);
  // Parcel box at the back.
  ctx.fillStyle = '#a97d4a';
  roundRect(ctx, -52, -19, 30, 38, 5);
  ctx.fill();
  ctx.strokeStyle = '#7a5a20';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fdf6e3';
  ctx.font = `bold 10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('POST', -37, 4);
  // Handlebar and lamp.
  ctx.strokeStyle = '#33424c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(36, -13);
  ctx.moveTo(28, 0);
  ctx.lineTo(36, 13);
  ctx.stroke();
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(40, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (ridden) {
    // Rider sitting tall, scarf streaming.
    drawPerson(ctx, x - Math.cos(angle) * 4, y - 14, {
      coat: PALETTE.teal, hat: PALETTE.brass, skin: '#e8b48c',
      moving: false, walkPhase: 0, phase: 0,
    }, time);
    ctx.strokeStyle = PALETTE.rust;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(angle) * 10, y - 42);
    ctx.quadraticCurveTo(
      x - Math.cos(angle) * 40, y - 40 + Math.sin(time * 9) * 5,
      x - Math.cos(angle) * 66, y - 32 + Math.sin(time * 9 + 1) * 8,
    );
    ctx.stroke();
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24,38,46,0.75)';
    roundRect(ctx, x - 72, y - 108, 144, 22, 11);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText('YOU · BRASSHOPPER TRIKE', x, y - 93);
  }
}

function drawSheep(ctx, sheep, time) {
  const graze = Math.sin(time * 0.9 + sheep.phase) > 0.2;
  shadow(ctx, sheep.x, sheep.y + 10, 24, 7);
  ctx.strokeStyle = '#4a4238';
  ctx.lineWidth = 4;
  for (const dx of [-13, 13]) {
    ctx.beginPath();
    ctx.moveTo(sheep.x + dx, sheep.y + 4);
    ctx.lineTo(sheep.x + dx, sheep.y + 15);
    ctx.stroke();
  }
  ctx.fillStyle = '#f6f1e4';
  for (const [dx, dy, r] of [[-16, -4, 15], [0, -10, 18], [16, -4, 15], [-6, 2, 14], [9, 2, 14]]) {
    ctx.beginPath();
    ctx.arc(sheep.x + dx, sheep.y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4a4238';
  ctx.beginPath();
  ctx.ellipse(sheep.x + 27, sheep.y + (graze ? 8 : -6), 9, 7, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawObjectiveBeacon(ctx, state) {
  const target = state.objective;
  if (!target || state.screen !== 'play') return;
  const pulse = 1 + Math.sin(state.time * 4) * 0.14;
  const grad = ctx.createLinearGradient(target.x, target.y - 210, target.x, target.y);
  grad.addColorStop(0, 'rgba(242,201,76,0)');
  grad.addColorStop(1, 'rgba(242,201,76,0.4)');
  ctx.fillStyle = grad;
  ctx.fillRect(target.x - 26, target.y - 210, 52, 210);
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 10, 54 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242,201,76,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 10, 78 * pulse, 29 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Bouncing parcel marker.
  const bobY = target.y - 128 + Math.sin(state.time * 3.2) * 9;
  ctx.fillStyle = '#c9973f';
  roundRect(ctx, target.x - 17, bobY - 14, 34, 28, 5);
  ctx.fill();
  ctx.strokeStyle = '#7a5a20';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(target.x, bobY - 14);
  ctx.lineTo(target.x, bobY + 14);
  ctx.moveTo(target.x - 17, bobY);
  ctx.lineTo(target.x + 17, bobY);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.moveTo(target.x - 10, bobY + 24);
  ctx.lineTo(target.x + 10, bobY + 24);
  ctx.lineTo(target.x, bobY + 40);
  ctx.closePath();
  ctx.fill();
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    const alpha = Math.max(0, particle.life / particle.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size * (particle.grow ? 2 - alpha : 1), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCloudShadows(ctx, state, left, top, viewW, viewH) {
  ctx.fillStyle = state.weather === 'clear' ? 'rgba(40,70,60,0.10)' : 'rgba(40,60,70,0.18)';
  for (let i = 0; i < 7; i += 1) {
    const speed = 14 + i * 3;
    const x = ((i * 613 + state.time * speed) % (viewW + 700)) + left - 350;
    const y = top + ((i * 271) % Math.max(1, viewH));
    for (const [dx, dy, r] of [[0, 0, 120], [90, 18, 88], [-95, 22, 80]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx, y + dy, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function isNight(state) {
  return state.dayTime > 0.82 || state.dayTime < 0.06;
}

export function dayPhaseName(state) {
  const t = state.dayTime;
  if (t < 0.08) return 'Dawn';
  if (t < 0.42) return 'Morning';
  if (t < 0.58) return 'Midday';
  if (t < 0.76) return 'Afternoon';
  if (t < 0.86) return 'Sunset';
  return 'Night';
}

function drawDayTint(ctx, state) {
  const t = state.dayTime;
  let colour = null;
  if (t > 0.7 && t <= 0.86) colour = `rgba(255,140,60,${(t - 0.7) / 0.16 * 0.13})`;
  else if (t > 0.86 || t < 0.05) colour = 'rgba(18,28,72,0.34)';
  else if (t >= 0.05 && t < 0.12) colour = `rgba(255,180,110,${(0.12 - t) / 0.07 * 0.14})`;
  if (state.weather === 'cloudy') colour = 'rgba(70,90,110,0.14)';
  if (state.weather === 'rain') colour = 'rgba(50,70,95,0.24)';
  if (colour) {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  if (isNight(state)) {
    // Stars in the night sky band at the top of the view.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 173) % VIEW.width;
      const y = (i * 97) % 190;
      ctx.globalAlpha = 0.35 + ((i * 31) % 60) / 100;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

function drawRain(ctx, state) {
  ctx.strokeStyle = 'rgba(190,220,240,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 130; i += 1) {
    const x = (i * 149 + state.time * 260) % (VIEW.width + 80) - 40;
    const y = (i * 211 + state.time * 720) % (VIEW.height + 60) - 30;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 24);
  }
  ctx.stroke();
}

function drawBirds(ctx, state) {
  ctx.strokeStyle = 'rgba(32,48,58,0.8)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (const bird of state.birds) {
    const flap = Math.sin(state.time * 9 + bird.phase) * 6;
    ctx.beginPath();
    ctx.moveTo(bird.x - 13, bird.y + flap);
    ctx.quadraticCurveTo(bird.x - 4, bird.y - 5, bird.x, bird.y);
    ctx.quadraticCurveTo(bird.x + 4, bird.y - 5, bird.x + 13, bird.y + flap);
    ctx.stroke();
  }
}

export { roundRect, shadow, landmarkById };
