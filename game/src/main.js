// Saltwind Courier — game state, the fixed-step simulation (movement,
// deliveries, discoveries, weather, wildlife) and the render loop.
import { DAY_LENGTH, LANDMARKS, PLAYER, STEP, TASKS, VIEW, WORLD, landmarkById } from './config.js';
import { coastX, isWalkable, makeRandom, paintTerrain, scatterCollectibles, scatterProps } from './world.js';
import { drawWorld } from './render.js';
import { currentTask, drawFullMap, drawHud, drawTitle, drawWin, objectivePlace } from './hud.js';
import { listenForInput, mouse, moveVector, takeClick, takePress } from './input.js';
import { playClick, playCoin, playDeliver, playFanfare, playHerb, playMount, playPickup, setTrikeEngine, toggleMute, wakeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const NPC_LOOKS = [
  { coat: '#8f4a63', hat: '#5d4023', skin: '#c98a5e' },
  { coat: '#2f6f76', hat: '#c9973f', skin: '#e8b48c' },
  { coat: '#74553a', hat: '#3e7d4e', skin: '#a06a42' },
  { coat: '#b5522f', hat: '#fdf6e3', skin: '#e8b48c' },
  { coat: '#4a5d8a', hat: '#8a6a44', skin: '#c98a5e' },
  { coat: '#6b4a8a', hat: '#2f6f76', skin: '#8a5a3a' },
  { coat: '#3e7d4e', hat: '#c65b39', skin: '#e8b48c' },
];

function buildNpcs() {
  const npcs = [];
  const seen = new Set();
  let look = 0;
  // The named givers and receivers, waiting beside their landmark.
  for (const task of TASKS) {
    for (const [name, placeId] of [[task.giver, task.from], [task.receiver, task.to]]) {
      if (seen.has(name)) continue;
      seen.add(name);
      const place = landmarkById(placeId);
      npcs.push({
        name, placeId, showName: true, stationary: true,
        x: place.x + 74, y: place.y + 58,
        homeX: place.x + 74, homeY: place.y + 58,
        moving: false, walkPhase: 0, phase: look * 1.7,
        ...NPC_LOOKS[look % NPC_LOOKS.length],
      });
      look += 1;
    }
  }
  // Wandering townsfolk, woodcutters and caravan hands for ambient life.
  const rand = makeRandom(4242);
  const haunts = ['harbour', 'harbour', 'market', 'market', 'market', 'pinefall', 'village-x', 'oasis', 'windmill', 'ferry'];
  for (const haunt of haunts) {
    const place = landmarkById(haunt === 'village-x' ? 'pinefall' : haunt);
    const x = place.x + (rand() - 0.5) * 260;
    const y = place.y + (rand() - 0.5) * 190;
    npcs.push({
      name: null, showName: false, stationary: false,
      x, y, homeX: place.x, homeY: place.y,
      tx: x, ty: y, wait: rand() * 3,
      moving: false, walkPhase: rand() * 6, phase: rand() * 6,
      ...NPC_LOOKS[Math.floor(rand() * NPC_LOOKS.length)],
    });
  }
  return npcs;
}

function freshState() {
  const harbour = landmarkById('harbour');
  return {
    screen: 'title',
    mapOpen: false,
    time: 0,
    elapsed: 0,
    dayTime: 0.2,
    weather: 'clear',
    weatherT: 75,
    terrain: paintTerrain(),
    props: scatterProps(),
    collectibles: scatterCollectibles(),
    npcs: buildNpcs(),
    sheep: Array.from({ length: 7 }, (_, i) => ({
      x: 820 + (i % 4) * 90, y: 2060 + Math.floor(i / 4) * 110,
      tx: 820, ty: 2060, wait: i, phase: i * 1.3,
    })),
    birds: Array.from({ length: 9 }, (_, i) => ({
      x: (i * 173) % VIEW.width, y: 60 + (i % 4) * 34, phase: i * 0.9, speed: 42 + (i % 3) * 9,
    })),
    boat: { x: 150, y: 900, angle: Math.PI / 2, dir: 1 },
    particles: [],
    player: {
      x: harbour.x + 110, y: harbour.y + 168,
      angle: -Math.PI / 2, dirX: 0, dirY: -1,
      moving: false, walkPhase: 0, riding: false, speed: 0,
    },
    trike: { x: harbour.x + 198, y: harbour.y + 150, angle: -0.4 },
    camera: { x: harbour.x - 72, y: harbour.y - 42, zoom: 0.92 },
    taskIndex: 0,
    phase: 'pickup',
    carrying: false,
    coins: 0,
    herbs: 0,
    gold: 0,
    discovered: new Set(['harbour']),
    prompt: null,
    toast: null,
    toastT: 0,
    banner: null,
    bannerKicker: null,
    bannerT: 0,
    muted: false,
    objective: null,
  };
}

let state = freshState();

function objectiveNpc() {
  const task = currentTask(state);
  if (!task) return null;
  const name = state.phase === 'pickup' ? task.giver : task.receiver;
  return state.npcs.find((npc) => npc.name === name) || null;
}

function refreshObjective() {
  const npc = objectiveNpc();
  const place = objectivePlace(state);
  state.objective = npc && place ? { x: npc.x, y: npc.y, name: place.name } : null;
}

function toast(text, seconds = 4.5) {
  state.toast = text;
  state.toastT = seconds;
}

function banner(kicker, text) {
  state.bannerKicker = kicker;
  state.banner = text;
  state.bannerT = 4;
}

function burst(x, y, colour, count, speed = 130) {
  const rand = makeRandom(Math.floor(x + y + state.time * 1000));
  for (let i = 0; i < count; i += 1) {
    const angle = rand() * Math.PI * 2;
    const v = speed * (0.35 + rand() * 0.85);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 60,
      life: 0.7 + rand() * 0.6, maxLife: 1.2,
      size: 3 + rand() * 4, colour, grow: false, gravity: 190,
    });
  }
}

function confetti() {
  const colours = ['#f2c94c', '#c65b39', '#1f7a72', '#e86a92', '#7fb069'];
  for (let i = 0; i < 130; i += 1) {
    state.particles.push({
      x: state.player.x + (Math.random() - 0.5) * 700,
      y: state.player.y - 320 - Math.random() * 160,
      vx: (Math.random() - 0.5) * 60, vy: 40 + Math.random() * 70,
      life: 2.6 + Math.random(), maxLife: 3.4,
      size: 4 + Math.random() * 4, colour: colours[i % colours.length],
      grow: false, gravity: 55,
    });
  }
}

/** The E key: pick up, deliver, mount or dismount, whichever is in reach. */
export function interact() {
  const p = state.player;
  const npc = objectiveNpc();
  const task = currentTask(state);
  if (task && npc && !p.riding && Math.hypot(npc.x - p.x, npc.y - p.y) < PLAYER.interactRadius) {
    if (state.phase === 'pickup') {
      state.carrying = true;
      state.phase = 'deliver';
      playPickup();
      burst(npc.x, npc.y - 30, '#f2c94c', 16);
      toast(`“${task.ask}” — ${task.giver}`);
      banner('PARCEL ABOARD', task.title);
    } else {
      state.carrying = false;
      state.gold += task.reward;
      playDeliver();
      burst(npc.x, npc.y - 30, '#7fd08a', 26);
      toast(`“${task.thanks}” — ${task.receiver}  (+${task.reward} gold)`, 5.5);
      state.taskIndex += 1;
      state.phase = state.taskIndex >= TASKS.length ? 'done' : 'pickup';
      if (state.phase === 'done') {
        state.screen = 'win';
        playFanfare();
        confetti();
      } else {
        banner('DELIVERED', `Next: ${currentTask(state).title}`);
      }
    }
    refreshObjective();
    return true;
  }
  if (p.riding) {
    p.riding = false;
    state.trike.x = p.x;
    state.trike.y = p.y;
    state.trike.angle = p.angle;
    p.x += Math.cos(p.angle + Math.PI / 2) * 44;
    p.y += Math.sin(p.angle + Math.PI / 2) * 44;
    setTrikeEngine(false, 0);
    playClick();
    toast('You park the Brasshopper trike.', 2.4);
    return true;
  }
  if (Math.hypot(state.trike.x - p.x, state.trike.y - p.y) < PLAYER.interactRadius) {
    p.riding = true;
    p.x = state.trike.x;
    p.y = state.trike.y;
    p.angle = state.trike.angle;
    playMount();
    toast('Brasshopper away! Shift boosts, E dismounts.', 3);
    return true;
  }
  return false;
}

function updatePrompt() {
  const p = state.player;
  const npc = objectiveNpc();
  const task = currentTask(state);
  state.prompt = null;
  if (state.screen !== 'play' || state.mapOpen) return;
  if (task && npc && Math.hypot(npc.x - p.x, npc.y - p.y) < PLAYER.interactRadius) {
    state.prompt = p.riding
      ? `E — dismount to ${state.phase === 'pickup' ? 'collect from' : 'deliver to'} ${npc.name}`
      : state.phase === 'pickup'
        ? `E — collect ${task.item} from ${npc.name}`
        : `E — deliver ${task.item} to ${npc.name}`;
  } else if (p.riding) {
    state.prompt = null;
  } else if (Math.hypot(state.trike.x - p.x, state.trike.y - p.y) < PLAYER.interactRadius) {
    state.prompt = 'E — mount the Brasshopper trike';
  }
}

const WEATHER_CYCLE = [
  ['clear', 80], ['cloudy', 34], ['rain', 24], ['cloudy', 22], ['clear', 90],
];
let weatherIndex = 0;

function stepWorld(input) {
  const dt = STEP;
  state.time += dt;
  if (state.screen === 'play' && !state.mapOpen) state.elapsed += dt;
  state.dayTime = (state.dayTime + dt / DAY_LENGTH) % 1;
  if (state.toastT > 0) state.toastT -= dt;
  if (state.bannerT > 0) state.bannerT -= dt;

  state.weatherT -= dt;
  if (state.weatherT <= 0) {
    weatherIndex = (weatherIndex + 1) % WEATHER_CYCLE.length;
    state.weather = WEATHER_CYCLE[weatherIndex][0];
    state.weatherT = WEATHER_CYCLE[weatherIndex][1];
    if (state.screen === 'play') {
      if (state.weather === 'rain') toast('Rain sweeps in off the sea…', 3);
      if (state.weather === 'clear') toast('The sky clears over Vessalia.', 3);
    }
  }

  // --- player movement with slide-along collision
  const p = state.player;
  const canMove = state.screen === 'play' && !state.mapOpen;
  const moving = canMove && (input.x !== 0 || input.y !== 0);
  p.moving = moving;
  if (moving) {
    p.dirX = input.x;
    p.dirY = input.y;
    const targetAngle = Math.atan2(input.y, input.x);
    let turn = targetAngle - p.angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    p.angle += turn * Math.min(1, dt * (p.riding ? 5.5 : 14));
    const speed = p.riding
      ? (input.sprint ? PLAYER.trikeBoostSpeed : PLAYER.trikeSpeed)
      : (input.sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed);
    p.speed = speed;
    const nextX = p.x + input.x * speed * dt;
    const nextY = p.y + input.y * speed * dt;
    if (isWalkable(nextX, nextY, state.props, p.riding)) {
      p.x = nextX;
      p.y = nextY;
    } else if (isWalkable(nextX, p.y, state.props, p.riding)) {
      p.x = nextX;
    } else if (isWalkable(p.x, nextY, state.props, p.riding)) {
      p.y = nextY;
    }
    p.walkPhase += dt * (input.sprint ? 13 : 10);
    if (p.riding) {
      state.trike.x = p.x;
      state.trike.y = p.y;
      state.trike.angle = p.angle;
      if (Math.random() < 0.55) {
        state.particles.push({
          x: p.x - Math.cos(p.angle) * 44, y: p.y - Math.sin(p.angle) * 44 + 8,
          vx: -Math.cos(p.angle) * 40 + (Math.random() - 0.5) * 30,
          vy: -24 - Math.random() * 26,
          life: 0.8, maxLife: 0.8, size: 5 + Math.random() * 5,
          colour: 'rgba(216,196,160,0.8)', grow: true, gravity: -30,
        });
      }
    }
  } else {
    p.speed = 0;
  }
  setTrikeEngine(p.riding && moving, p.speed / PLAYER.trikeBoostSpeed);

  // --- collectibles
  if (canMove) {
    for (const item of state.collectibles) {
      if (item.taken) continue;
      if (Math.hypot(item.x - p.x, item.y - p.y) < 38) {
        item.taken = true;
        if (item.kind === 'coin') {
          state.coins += 1;
          playCoin();
          burst(item.x, item.y - 8, '#f2c94c', 10, 90);
          toast(`Sun-coin found! (${state.coins} collected)`, 2.2);
        } else {
          state.herbs += 1;
          playHerb();
          burst(item.x, item.y - 10, '#b7a6e8', 10, 80);
          toast(`Moonherb gathered. (${state.herbs} in your satchel)`, 2.2);
        }
      }
    }
    // --- landmark discovery
    for (const place of LANDMARKS) {
      if (!state.discovered.has(place.id) && Math.hypot(place.x - p.x, place.y - p.y) < 270) {
        state.discovered.add(place.id);
        banner('DISCOVERED', place.name);
        toast(place.blurb, 4);
        playPickup();
      }
    }
  }

  // --- ambient life
  for (const npc of state.npcs) {
    if (npc.stationary) {
      npc.moving = false;
      continue;
    }
    npc.wait -= dt;
    const dx = npc.tx - npc.x;
    const dy = npc.ty - npc.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 8) {
      npc.moving = false;
      if (npc.wait <= 0) {
        npc.tx = npc.homeX + (Math.random() - 0.5) * 300;
        npc.ty = npc.homeY + (Math.random() - 0.5) * 220;
        npc.wait = 2 + Math.random() * 4;
      }
    } else {
      npc.moving = true;
      npc.x += (dx / dist) * 52 * dt;
      npc.y += (dy / dist) * 52 * dt;
      npc.walkPhase += dt * 8;
    }
  }
  for (const sheep of state.sheep) {
    sheep.wait -= dt;
    const dx = sheep.tx - sheep.x;
    const dy = sheep.ty - sheep.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 10) {
      sheep.x += (dx / dist) * 26 * dt;
      sheep.y += (dy / dist) * 26 * dt;
    } else if (sheep.wait <= 0) {
      sheep.tx = 760 + Math.random() * 420;
      sheep.ty = 2020 + Math.random() * 220;
      sheep.wait = 3 + Math.random() * 5;
    }
  }
  for (const bird of state.birds) {
    bird.x += bird.speed * dt;
    bird.y += Math.sin(state.time * 1.7 + bird.phase) * 12 * dt;
    if (bird.x > VIEW.width + 40) {
      bird.x = -40;
      bird.y = 50 + Math.random() * 150;
    }
  }
  const boat = state.boat;
  boat.y += boat.dir * 34 * dt;
  if (boat.y > 2050) boat.dir = -1;
  if (boat.y < 420) boat.dir = 1;
  boat.x = coastX(boat.y) - 150;
  boat.angle = boat.dir > 0 ? Math.PI / 2 : -Math.PI / 2;

  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const particle = state.particles[i];
    particle.life -= dt;
    if (particle.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += (particle.gravity || 0) * dt;
  }

  // --- camera follows, clamped so the island edge stays in frame
  const viewW = VIEW.width / state.camera.zoom;
  const viewH = VIEW.height / state.camera.zoom;
  const targetX = state.screen === 'title' ? state.camera.x : p.x;
  const targetY = state.screen === 'title' ? state.camera.y : p.y;
  state.camera.x += (targetX - state.camera.x) * Math.min(1, dt * 5);
  state.camera.y += (targetY - state.camera.y) * Math.min(1, dt * 5);
  state.camera.x = Math.max(viewW / 2 - 260, Math.min(WORLD.width - viewW / 2 + 260, state.camera.x));
  state.camera.y = Math.max(viewH / 2 - 200, Math.min(WORLD.height - viewH / 2 + 200, state.camera.y));

  refreshObjective();
  updatePrompt();
}

function handlePress(code) {
  wakeAudio();
  if (code === 'KeyN') {
    state.muted = toggleMute();
    toast(state.muted ? 'Sound off.' : 'Sound on.', 1.8);
    return;
  }
  if (state.screen === 'title') {
    if (code === 'Enter' || code === 'Space') startGame();
    return;
  }
  if (state.screen === 'win') {
    if (code === 'Enter' || code === 'Space') {
      state.screen = 'play';
      toast('Free-roam Vessalia — the island is yours.', 4);
    }
    if (code === 'KeyR') restart();
    return;
  }
  if (code === 'KeyM' || (code === 'Escape' && state.mapOpen)) {
    state.mapOpen = !state.mapOpen;
    playClick();
    return;
  }
  if (state.mapOpen) return;
  if (code === 'KeyE' || code === 'Space') interact();
  if (code === 'ZoomIn') state.camera.zoom = Math.min(1.5, state.camera.zoom * 1.12);
  if (code === 'ZoomOut') state.camera.zoom = Math.max(0.72, state.camera.zoom / 1.12);
  if (code === 'KeyR' && state.taskIndex >= TASKS.length) restart();
}

function startGame() {
  state.screen = 'play';
  state.camera.zoom = 1;
  playClick();
  const task = currentTask(state);
  banner('DELIVERY 1 OF 6', task.title);
  toast(`Collect ${task.item} from ${task.giver} at the depot.`, 5);
}

function restart() {
  const terrain = state.terrain;
  state = freshState();
  state.terrain = terrain;
  weatherIndex = 0;
  startGame();
}

function frame() {
  let code = takePress();
  while (code) {
    handlePress(code);
    code = takePress();
  }
  if (takeClick()) {
    wakeAudio();
    if (state.screen === 'title') startGame();
    else if (state.screen === 'win') {
      state.screen = 'play';
      toast('Free-roam Vessalia — the island is yours.', 4);
    }
  }
  let input = moveVector();
  if (input.x === 0 && input.y === 0 && mouse.down && state.screen === 'play' && !state.mapOpen) {
    // Hold the mouse to steer toward the cursor.
    const dx = mouse.x - VIEW.width / 2;
    const dy = mouse.y - VIEW.height / 2;
    const length = Math.hypot(dx, dy);
    if (length > 26) input = { x: dx / length, y: dy / length, sprint: length > 300 };
  }
  stepWorld(input);

  drawWorld(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'win') {
    drawHud(ctx, state);
    drawWin(ctx, state);
  } else if (state.mapOpen) {
    drawFullMap(ctx, state);
  } else {
    drawHud(ctx, state);
  }
  const status = document.getElementById('status');
  if (status && state.screen === 'play') {
    const task = currentTask(state);
    status.textContent = task
      ? `${task.title}. ${state.phase === 'pickup' ? 'Collect from' : 'Deliver to'} ${objectivePlace(state).name}.`
      : 'All deliveries complete.';
  }
  requestAnimationFrame(frame);
}

listenForInput(canvas, VIEW);
refreshObjective();

const params = new URLSearchParams(window.location.search);
if (params.has('shot')) {
  stageShot(params.get('shot'), state, (input) => stepWorld(input));
  refreshObjective();
  updatePrompt();
  drawWorld(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'win') {
    drawHud(ctx, state);
    drawWin(ctx, state);
  } else if (state.mapOpen) {
    drawFullMap(ctx, state);
  } else {
    drawHud(ctx, state);
  }
  document.title = `shot:${params.get('shot')} ready`;
} else {
  requestAnimationFrame(frame);
}

// A small handle for automated play-testing in a headless browser.
window.__saltwind = {
  get state() { return state; },
  step: (input) => stepWorld(input),
  interact,
  startGame,
  restart,
};
