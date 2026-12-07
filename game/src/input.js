// Keyboard and pointer input. Held keys give a thrust vector; one-shot presses
// (confirm, pause, use) are queued as bit flags and taken once by the loop, so
// a press between two frames is never lost and never counted twice. A click on
// the canvas sets an autopilot waypoint instead of steering directly.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const THRUST_KEYS = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const USE = new Set(['KeyE']);

export function createInput(canvas, onWaypoint) {
  const held = new Set();
  let useHeld = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (event.code in THRUST_KEYS) held.add(event.code);
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (USE.has(event.code)) {
      useHeld = true;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    if (USE.has(event.code)) useHeld = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.clear();
    useHeld = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    onWaypoint(event.clientX - rect.left, event.clientY - rect.top);
  });

  return {
    /** The held thrust vector, each component in [-1, 1], or { tx: 0, ty: 0 }. */
    thrust() {
      let tx = 0;
      let ty = 0;
      for (const code of held) {
        const [dx, dy] = THRUST_KEYS[code];
        tx += dx;
        ty += dy;
      }
      const mag = Math.sqrt(tx * tx + ty * ty);
      if (mag > 1) {
        tx /= mag;
        ty /= mag;
      }
      return { tx, ty };
    },
    /** Whether any thrust key is held right now. */
    hasThrust() {
      return held.size > 0;
    },
    /** Whether the use key (E) is held right now. */
    useHeld() {
      return useHeld;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
