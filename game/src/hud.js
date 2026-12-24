// Everything drawn over the world: the task card, minimap with the suggested
// route, compass, collectible counters, prompts and toasts, plus the title
// screen, the full parchment map and the completion screen.
import { FONT, LANDMARKS, PALETTE, TASKS, TITLE_FONT, VIEW, WORLD, landmarkById, nearestLandmark, routeBetween } from './config.js';
import { dayPhaseName, roundRect } from './render.js';

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

const SHORT_NAMES = {
  harbour: 'Harbour', lighthouse: 'Lighthouse', pinefall: 'Pinefall',
  windmill: 'Windmill', ferry: 'Lake Ferry', market: 'Embermarket',
  ruin: 'Old Tharn', oasis: 'Oasis', observatory: 'Sunspire', cove: 'Gullrock',
};

function shortName(id) {
  return SHORT_NAMES[id] || landmarkById(id).name;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cursorY = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      line = word;
      cursorY += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, x, cursorY);
  return cursorY;
}

export function currentTask(state) {
  return TASKS[state.taskIndex] || null;
}

export function objectivePlace(state) {
  const task = currentTask(state);
  if (!task) return null;
  return landmarkById(state.phase === 'pickup' ? task.from : task.to);
}

export function drawHud(ctx, state) {
  drawTaskCard(ctx, state);
  drawMinimap(ctx, state);
  drawStatsBar(ctx, state);
  drawCompass(ctx, state);
  drawObjectiveArrow(ctx, state);
  if (state.prompt) drawPrompt(ctx, state.prompt);
  if (state.toast && state.toastT > 0) drawToast(ctx, state);
  if (state.banner && state.bannerT > 0) drawBanner(ctx, state);
}

function drawTaskCard(ctx, state) {
  const task = currentTask(state);
  panel(ctx, 18, 16, 430, task ? 118 : 92);
  ctx.textAlign = 'left';
  if (!task) {
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `bold 21px ${FONT}`;
    ctx.fillText('All deliveries complete!', 38, 52);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('Free-roam Vessalia, or press R to ride again.', 38, 80);
    return;
  }
  const target = objectivePlace(state);
  const distance = Math.round(Math.hypot(target.x - state.player.x, target.y - state.player.y) / 10);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText(`DELIVERY ${state.taskIndex + 1} OF ${TASKS.length}  ·  ${state.phase === 'pickup' ? 'PICK UP' : 'DELIVER'}`, 38, 42);
  // Progress pips for the six jobs.
  for (let i = 0; i < TASKS.length; i += 1) {
    ctx.fillStyle = i < state.taskIndex ? PALETTE.good : i === state.taskIndex ? PALETTE.brassBright : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(372 + i * 13, 37, 4.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(task.title, 38, 70);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  const who = state.phase === 'pickup' ? task.giver : task.receiver;
  ctx.fillText(`${state.phase === 'pickup' ? 'Collect' : 'Carry'} ${task.item}`, 38, 94);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(`→ ${who} · ${target.name} · ${distance} m`, 38, 118);
}

function mapTransform(x, y, w, h) {
  return {
    sx: (wx) => x + (wx / WORLD.width) * w,
    sy: (wy) => y + (wy / WORLD.height) * h,
  };
}

function drawMapBase(ctx, state, x, y, w, h) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.clip();
  ctx.drawImage(state.terrain, x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
}

function drawRouteLine(ctx, state, x, y, w, h, width) {
  const task = currentTask(state);
  if (!task) return;
  const { sx, sy } = mapTransform(x, y, w, h);
  const from = nearestLandmark(state.player.x, state.player.y).place;
  const target = objectivePlace(state);
  const points = routeBetween(from.id, target.id);
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = width;
  ctx.setLineDash([7, 6]);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(sx(state.player.x), sy(state.player.y));
  for (const point of points) ctx.lineTo(sx(point.x), sy(point.y));
  ctx.lineTo(sx(target.x), sy(target.y));
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawMinimap(ctx, state) {
  const x = VIEW.width - 268;
  const y = 16;
  const w = 250;
  const h = 172;
  panel(ctx, x - 8, y - 8, w + 16, h + 40);
  drawMapBase(ctx, state, x, y, w, h);
  const { sx, sy } = mapTransform(x, y, w, h);
  drawRouteLine(ctx, state, x, y, w, h, 2.6);
  for (const place of LANDMARKS) {
    const known = state.discovered.has(place.id);
    ctx.fillStyle = known ? PALETTE.cream : 'rgba(255,248,234,0.45)';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(sx(place.x), sy(place.y), known ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  const target = objectivePlace(state);
  if (target) {
    const pulse = 7 + Math.sin(state.time * 5) * 2;
    ctx.fillStyle = PALETTE.brassBright;
    ctx.strokeStyle = '#7a5a20';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? pulse * 0.45 : pulse;
      const px = sx(target.x) + Math.cos(angle) * r;
      const py = sy(target.y) + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Player arrow.
  ctx.save();
  ctx.translate(sx(state.player.x), sy(state.player.y));
  ctx.rotate(state.player.angle + Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 7);
  ctx.lineTo(0, 3);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('VESSALIA', x + 2, y + h + 22);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('M — full map', x + w - 2, y + h + 22);
  ctx.textAlign = 'left';
}

function drawStatsBar(ctx, state) {
  panel(ctx, 18, VIEW.height - 104, 452, 88);
  ctx.textAlign = 'left';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillStyle = PALETTE.brassBright;
  ctx.fillText(`◉ ${state.coins} sun-coins`, 38, VIEW.height - 70);
  ctx.fillStyle = '#cdbcf2';
  ctx.fillText(`✿ ${state.herbs} moonherbs`, 196, VIEW.height - 70);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(`${state.gold} gold`, 356, VIEW.height - 70);
  ctx.font = `14.5px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  const mode = state.player.riding ? 'Riding the Brasshopper trike' : 'On foot';
  ctx.fillText(`${mode} · ${dayPhaseName(state)} · ${state.weather}${state.muted ? ' · muted' : ''}`, 38, VIEW.height - 44);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 14.5px ${FONT}`;
  ctx.fillText('WASD move · Shift sprint · E interact · M map · N sound', 38, VIEW.height - 22);
}

function drawCompass(ctx, state) {
  const cx = VIEW.width - 52;
  const cy = VIEW.height - 62;
  panel(ctx, cx - 42, cy - 42, 84, 84, 42);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - 24);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('S', cx, cy + 34);
  ctx.fillText('W', cx - 29, cy + 4);
  ctx.fillText('E', cx + 29, cy + 4);
  const target = objectivePlace(state);
  if (target) {
    const angle = Math.atan2(target.y - state.player.y, target.x - state.player.x);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(8, -6);
    ctx.lineTo(12, 0);
    ctx.lineTo(8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'left';
}

/** Edge arrow pointing at the objective when it is off-screen. */
function drawObjectiveArrow(ctx, state) {
  const target = objectivePlace(state);
  if (!target) return;
  const zoom = state.camera.zoom;
  const sx = VIEW.width / 2 + (target.x - state.camera.x) * zoom;
  const sy = VIEW.height / 2 + (target.y - state.camera.y) * zoom;
  if (sx > 60 && sx < VIEW.width - 60 && sy > 60 && sy < VIEW.height - 60) return;
  const angle = Math.atan2(sy - VIEW.height / 2, sx - VIEW.width / 2);
  const ex = Math.max(56, Math.min(VIEW.width - 56, sx));
  const ey = Math.max(150, Math.min(VIEW.height - 140, sy));
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.strokeStyle = '#7a5a20';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.lineTo(-12, -17);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-12, 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  const distance = Math.round(Math.hypot(target.x - state.player.x, target.y - state.player.y) / 10);
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24,38,46,0.8)';
  const label = `${target.name} · ${distance} m`;
  const w = ctx.measureText(label).width + 22;
  roundRect(ctx, ex - w / 2, ey + 24, w, 26, 13);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(label, ex, ey + 42);
  ctx.textAlign = 'left';
}

function drawPrompt(ctx, text) {
  ctx.font = `bold 19px ${FONT}`;
  const w = ctx.measureText(text).width + 44;
  const x = VIEW.width / 2 - w / 2;
  const y = VIEW.height - 148;
  ctx.fillStyle = 'rgba(246,234,210,0.95)';
  roundRect(ctx, x, y, w, 42, 21);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, y + 28);
  ctx.textAlign = 'left';
}

function drawToast(ctx, state) {
  const alpha = Math.min(1, state.toastT / 0.6);
  ctx.globalAlpha = alpha;
  ctx.font = `bold 18px ${FONT}`;
  const w = Math.min(760, ctx.measureText(state.toast).width + 48);
  const x = VIEW.width / 2 - w / 2;
  panel(ctx, x, 150, w, 46, 23);
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'center';
  ctx.fillText(state.toast, VIEW.width / 2, 179);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, state) {
  const alpha = Math.min(1, state.bannerT / 0.8, (4 - state.bannerT) / 0.5 + 0.2);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24,38,46,0.48)';
  roundRect(ctx, VIEW.width / 2 - 290, 216, 580, 104, 18);
  ctx.fill();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(state.bannerKicker || 'DISCOVERED', VIEW.width / 2, 248);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 40px ${TITLE_FONT}`;
  ctx.fillText(state.banner, VIEW.width / 2, 294);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

/** The full parchment map: every landmark labelled, route and job list. */
export function drawFullMap(ctx, state) {
  ctx.fillStyle = 'rgba(14,26,34,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 56;
  const y = 44;
  const w = 820;
  const h = 590;
  ctx.fillStyle = PALETTE.parchment;
  roundRect(ctx, x - 18, y - 18, w + 36, h + 74, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.stroke();
  drawMapBase(ctx, state, x, y, w, h);
  const { sx, sy } = mapTransform(x, y, w, h);
  drawRouteLine(ctx, state, x, y, w, h, 4);
  ctx.textAlign = 'left';
  for (const place of LANDMARKS) {
    const known = state.discovered.has(place.id);
    const px = sx(place.x);
    const py = sy(place.y);
    ctx.fillStyle = known ? PALETTE.rust : '#8a7a5c';
    ctx.strokeStyle = '#fff8ea';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = `bold 16px ${FONT}`;
    const labelW = ctx.measureText(place.name).width;
    const labelX = Math.max(x + 6, Math.min(px - labelW / 2, x + w - labelW - 6));
    ctx.fillStyle = 'rgba(246,234,210,0.88)';
    roundRect(ctx, labelX - 6, py - 32, labelW + 12, 23, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(place.name, labelX, py - 15);
  }
  const target = objectivePlace(state);
  if (target) {
    ctx.fillStyle = PALETTE.brassBright;
    ctx.strokeStyle = '#7a5a20';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 8 : 17;
      const px = sx(target.x) + Math.cos(angle) * r;
      const py = sy(target.y) + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(sx(state.player.x), sy(state.player.y));
  ctx.rotate(state.player.angle + Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(10, 12);
  ctx.lineTo(0, 5);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 26px ${TITLE_FONT}`;
  ctx.fillText('The Isle of Vessalia', x + 4, y + h + 42);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = '#6b5a3e';
  ctx.fillText('Dashed brass line: suggested road route to your delivery star', x + 300, y + h + 42);

  // Job list on the right.
  const lx = 922;
  panel(ctx, lx, 44, 322, 646, 16);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('COURIER LEDGER', lx + 24, 82);
  let cy = 118;
  TASKS.forEach((task, i) => {
    const done = i < state.taskIndex;
    const active = i === state.taskIndex;
    ctx.fillStyle = done ? PALETTE.good : active ? PALETTE.brassBright : PALETTE.muted;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(done ? '✓' : active ? '➤' : '·', lx + 24, cy);
    ctx.fillStyle = done ? PALETTE.muted : PALETTE.cream;
    ctx.font = `${active ? 'bold ' : ''}17px ${FONT}`;
    cy = wrapText(ctx, task.title, lx + 56, cy, 240, 21) + 4;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13.5px ${FONT}`;
    ctx.fillText(`${shortName(task.from)} → ${shortName(task.to)}`, lx + 56, cy + 14);
    cy += 52;
  });
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `15px ${FONT}`;
  ctx.fillText(`◉ ${state.coins} sun-coins   ✿ ${state.herbs} moonherbs`, lx + 24, cy + 6);
  ctx.fillText(`${state.gold} gold earned · ${state.discovered.size}/${LANDMARKS.length} places found`, lx + 24, cy + 32);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press M or Esc to close the map', lx + 24, 662);
}

/** Title screen over the living harbour, with story, controls and job preview. */
export function drawTitle(ctx, state) {
  const shade = ctx.createLinearGradient(0, 0, VIEW.width, 0);
  shade.addColorStop(0, 'rgba(14,30,40,0.88)');
  shade.addColorStop(0.58, 'rgba(14,30,40,0.62)');
  shade.addColorStop(1, 'rgba(14,30,40,0.08)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('AN OPEN-WORLD COURIER ADVENTURE', 64, 92);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 84px ${TITLE_FONT}`;
  ctx.fillText('Saltwind', 60, 172);
  ctx.fillText('Courier', 60, 254);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 278);
  ctx.lineTo(430, 278);
  ctx.stroke();
  ctx.font = `19px ${FONT}`;
  ctx.fillStyle = '#e6ddc8';
  wrapText(ctx, 'Ride the Brasshopper trike across the isle of Vessalia — harbour, pine forest, lake, market town and red desert — carrying six parcels to the people waiting for them.', 64, 314, 560, 27);

  const features = ['6 deliveries', '10 landmarks', 'Trike + on foot', 'Day, weather & wildlife'];
  let fx = 64;
  ctx.font = `bold 14.5px ${FONT}`;
  for (const feature of features) {
    const w = ctx.measureText(feature).width + 26;
    ctx.fillStyle = 'rgba(246,234,210,0.14)';
    roundRect(ctx, fx, 412, w, 32, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(feature, fx + 13, 433);
    fx += w + 10;
  }

  panel(ctx, 64, 470, 560, 150, 14);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText('HOW TO PLAY', 88, 500);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `16.5px ${FONT}`;
  const lines = [
    'WASD / arrows — walk or ride      Shift — sprint / boost',
    'E — pick up, deliver, mount the trike',
    'M — full map      Mouse — hold to steer, wheel zooms',
    'Follow the brass dots, the minimap route and the star.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 88, 530 + i * 26));

  const pulse = 0.72 + Math.sin(state.time * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.brassBright;
  roundRect(ctx, 64, 642, 340, 52, 26);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 21px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('▶  Click or press Enter to ride', 234, 676);
  ctx.textAlign = 'left';
}

/** Completion screen once the star charts reach Sunspire. */
export function drawWin(ctx, state) {
  ctx.fillStyle = 'rgba(14,26,34,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = VIEW.width / 2 - 330;
  const y = 92;
  ctx.fillStyle = PALETTE.parchment;
  roundRect(ctx, x, y, 660, 520, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.rust;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('★  ALL SIX DELIVERIES COMPLETE  ★', VIEW.width / 2, y + 58);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 54px ${TITLE_FONT}`;
  ctx.fillText('Courier of Vessalia', VIEW.width / 2, y + 118);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = '#5a4c34';
  ctx.textAlign = 'left';
  wrapText(ctx, 'Lamp lit, letters read, sails turning, ovens warm, caravan supplied and the stars charted — the whole island knows your scarf now.', VIEW.width / 2 - 260, y + 156, 520, 26);
  ctx.textAlign = 'center';

  const minutes = Math.floor(state.elapsed / 60);
  const seconds = Math.floor(state.elapsed % 60);
  const stats = [
    ['Time on the road', `${minutes}:${String(seconds).padStart(2, '0')}`],
    ['Gold earned', `${state.gold}`],
    ['Sun-coins found', `${state.coins}`],
    ['Moonherbs gathered', `${state.herbs}`],
    ['Places discovered', `${state.discovered.size} / ${LANDMARKS.length}`],
  ];
  let sy = y + 248;
  ctx.font = `19px ${FONT}`;
  for (const [label, value] of stats) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5a4c34';
    ctx.fillText(label, x + 110, sy);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 21px ${FONT}`;
    ctx.fillText(value, x + 550, sy);
    ctx.font = `19px ${FONT}`;
    ctx.strokeStyle = 'rgba(160,130,80,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 110, sy + 12);
    ctx.lineTo(x + 550, sy + 12);
    ctx.stroke();
    sy += 46;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.teal;
  roundRect(ctx, VIEW.width / 2 - 250, y + 492 - 34, 500, 50, 25);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 19px ${FONT}`;
  ctx.fillText('Enter — free-roam   ·   R — ride the route again', VIEW.width / 2, y + 490);
  ctx.textAlign = 'left';
}
