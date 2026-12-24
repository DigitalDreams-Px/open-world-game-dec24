// Screenshot scenes behind ?shot=title|route|map|win. Each one puts the real
// game into a genuine mid-story state — parcels carried, places discovered,
// the trike mid-journey — then steps the simulation so townsfolk, birds,
// water and weather are all alive in the frame.
import { TASKS, landmarkById } from './config.js';

function discover(state, ids) {
  for (const id of ids) state.discovered.add(id);
}

function placePlayer(state, x, y, angle, riding) {
  state.player.x = x;
  state.player.y = y;
  state.player.angle = angle;
  state.player.dirX = Math.cos(angle);
  state.player.dirY = Math.sin(angle);
  state.player.riding = riding;
  state.player.moving = riding;
  state.camera.x = x;
  state.camera.y = y;
  if (!riding) {
    state.trike.x = x + 64;
    state.trike.y = y + 30;
    state.trike.angle = angle;
  }
}

/**
 * Stage a named scene. `step` is main's fixed-step simulation, run here with
 * scripted steering so the frame is a moment of real play, not a mock-up.
 */
export function stageShot(name, state, step) {
  if (name === 'route') {
    // Mid-delivery on the trike: spice crate aboard, crossing into the red
    // desert with Duneveil Oasis and its beacon ahead on the road.
    state.screen = 'play';
    state.taskIndex = 4;
    state.phase = 'deliver';
    state.carrying = true;
    state.coins = 14;
    state.herbs = 5;
    state.gold = 270;
    state.elapsed = 812;
    state.dayTime = 0.38;
    state.weather = 'clear';
    discover(state, ['harbour', 'lighthouse', 'pinefall', 'windmill', 'ferry', 'market', 'ruin']);
    placePlayer(state, 2476, 1264, 0.18, true);
    state.camera.zoom = 1;
    for (let i = 0; i < 30; i += 1) step({ x: 0.98, y: 0.18, sprint: false });
    state.toast = '“East into the red desert. Follow the road stones.” — Baker Sef';
    state.toastT = 4;
    return;
  }
  if (name === 'map') {
    // The parchment map halfway through the ledger, route drawn to the oasis.
    state.screen = 'play';
    state.mapOpen = true;
    state.taskIndex = 4;
    state.phase = 'deliver';
    state.carrying = true;
    state.coins = 14;
    state.herbs = 6;
    state.gold = 270;
    state.elapsed = 845;
    state.dayTime = 0.46;
    discover(state, ['harbour', 'lighthouse', 'pinefall', 'windmill', 'ferry', 'market', 'ruin']);
    placePlayer(state, 2320, 1252, 0.1, true);
    for (let i = 0; i < 36; i += 1) step({ x: 1, y: 0.1, sprint: false });
    return;
  }
  if (name === 'win') {
    // Sunset at Sunspire, ledger complete.
    state.screen = 'win';
    state.taskIndex = TASKS.length;
    state.phase = 'done';
    state.carrying = false;
    state.coins = 21;
    state.herbs = 11;
    state.gold = 510;
    state.elapsed = 1234;
    state.dayTime = 0.8;
    state.weather = 'clear';
    discover(state, ['harbour', 'lighthouse', 'pinefall', 'windmill', 'ferry', 'market', 'ruin', 'oasis', 'observatory', 'cove']);
    const spire = landmarkById('observatory');
    placePlayer(state, spire.x + 96, spire.y + 176, -2.2, false);
    state.trike.x = spire.x + 168;
    state.trike.y = spire.y + 206;
    state.trike.angle = -0.5;
    state.camera.zoom = 1;
    for (let i = 0; i < 240; i += 1) step({ x: 0, y: 0, sprint: false });
    // Frame the observatory and courier beside the completion panel.
    state.camera.x = spire.x - 428;
    state.camera.y = spire.y + 92;
    return;
  }
  // Title: morning at Brinehaven, trike waiting by the depot, gulls overhead.
  state.screen = 'title';
  state.dayTime = 0.2;
  state.weather = 'clear';
  discover(state, ['harbour']);
  const harbour = landmarkById('harbour');
  placePlayer(state, harbour.x + 110, harbour.y + 168, -2.6, false);
  state.trike.x = harbour.x + 198;
  state.trike.y = harbour.y + 150;
  state.trike.angle = -0.4;
  state.camera.x = harbour.x - 72;
  state.camera.y = harbour.y - 42;
  state.camera.zoom = 0.92;
  for (let i = 0; i < 200; i += 1) step({ x: 0, y: 0, sprint: false });
  state.camera.x = harbour.x - 72;
  state.camera.y = harbour.y - 42;
  state.camera.zoom = 0.92;
}
