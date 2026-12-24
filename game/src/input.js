// Keyboard and mouse state. Movement keys are polled each step; one-shot
// actions (interact, map, mute, start) queue up for the main loop to consume.

const held = new Set();
const pressedQueue = [];
export const mouse = { x: 640, y: 360, down: false, clicked: false };

const MOVE_KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

export function listenForInput(canvas, view) {
  window.addEventListener('keydown', (event) => {
    if (MOVE_KEYS[event.code] || event.code === 'Space') event.preventDefault();
    if (!event.repeat) pressedQueue.push(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  const toView = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * view.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * view.height;
  };
  canvas.addEventListener('mousemove', toView);
  canvas.addEventListener('mousedown', (event) => {
    toView(event);
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    pressedQueue.push(event.deltaY < 0 ? 'ZoomIn' : 'ZoomOut');
  }, { passive: false });
}

/** Current movement direction from held keys, normalised, plus sprint flag. */
export function moveVector() {
  let x = 0;
  let y = 0;
  for (const code of held) {
    const dir = MOVE_KEYS[code];
    if (dir === 'left') x -= 1;
    if (dir === 'right') x += 1;
    if (dir === 'up') y -= 1;
    if (dir === 'down') y += 1;
  }
  const length = Math.hypot(x, y);
  if (length > 0) {
    x /= length;
    y /= length;
  }
  return { x, y, sprint: held.has('ShiftLeft') || held.has('ShiftRight') };
}

/** Take the next one-shot key press, or null when the queue is empty. */
export function takePress() {
  return pressedQueue.length > 0 ? pressedQueue.shift() : null;
}

export function takeClick() {
  const was = mouse.clicked;
  mouse.clicked = false;
  return was;
}
