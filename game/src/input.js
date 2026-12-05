// AURELIA DRIFT — keyboard and mouse. WASD or arrows thrust, Space scans, E
// docks/mines/jumps, C opens the drift chart, R restarts, P or Esc pauses, M
// mutes; Tab switches the dock tab and the number keys pick a row or a mode.
// The mouse steers too: hold the left button to thrust toward the pointer, tap
// it for a scan, and every HUD button is clickable, so the whole game plays
// with the mouse alone. Edge actions (scan, interact, restart) fire once per
// press and are drained by the main loop through takeActions().
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_SCAN = 8;
export const ACTION_INTERACT = 16;
export const ACTION_MUTE = 32;
export const ACTION_TAB = 64;
export const ACTION_CHART = 128;

const KEY_THRUST = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createInput(canvas, hitButton) {
  const keys = new Set();
  let actions = 0;
  // A pressed number key (1-9) and a clicked panel button wait here until the
  // main loop takes them; what they mean depends on the screen and the open tab.
  let digit = 0;
  let panelButton = null;
  const pointer = { x: 0, y: 0, down: false, downAt: 0, downX: 0, downY: 0, moved: false };

  function onKeyDown(event) {
    if (event.repeat) {
      if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
      return;
    }
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM | ACTION_SCAN;
    else if (event.code === 'KeyE') actions |= ACTION_INTERACT;
    else if (event.code === 'KeyR') actions |= ACTION_RESTART;
    else if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
    else if (event.code === 'KeyC') actions |= ACTION_CHART;
    else if (event.code === 'Tab' || event.code === 'KeyT') {
      actions |= ACTION_TAB;
      event.preventDefault();
    } else if (/^Digit[1-9]$/.test(event.code)) digit = Number(event.code.slice(5));
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function onPointerDown(event) {
    const pos = canvasPos(event);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.down = true;
    pointer.downAt = performance.now();
    pointer.downX = pos.x;
    pointer.downY = pos.y;
    pointer.moved = false;
    const button = hitButton ? hitButton(pos.x, pos.y) : null;
    if (button) {
      pointer.down = false;
      if (button === 'confirm') actions |= ACTION_CONFIRM;
      else if (button === 'restart') actions |= ACTION_RESTART;
      else if (button === 'scan') actions |= ACTION_SCAN;
      else if (button === 'interact' || button === 'action' || button === 'undock') actions |= ACTION_INTERACT;
      else if (button.startsWith('tab:') || button.startsWith('row:') || button.startsWith('mode:')) panelButton = button;
      else if (button === 'pause') actions |= ACTION_PAUSE;
      else if (button === 'chart') actions |= ACTION_CHART;
    }
    event.preventDefault();
  }

  function onPointerMove(event) {
    const pos = canvasPos(event);
    if (pointer.down && Math.hypot(pos.x - pointer.downX, pos.y - pointer.downY) > 8) pointer.moved = true;
    pointer.x = pos.x;
    pointer.y = pos.y;
  }

  function onPointerUp(event) {
    if (!pointer.down) return;
    pointer.down = false;
    const held = performance.now() - pointer.downAt;
    if (held < 220 && !pointer.moved) actions |= ACTION_SCAN;
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** Thrust vector from keys, or toward the pointer while the button is held. */
    thrust(camera, viewWidth, viewHeight) {
      let x = 0;
      let y = 0;
      for (const code of keys) {
        const dir = KEY_THRUST[code];
        if (dir) {
          x += dir[0];
          y += dir[1];
        }
      }
      if (x !== 0 || y !== 0) {
        const len = Math.hypot(x, y);
        return { x: x / len, y: y / len };
      }
      if (pointer.down && camera) {
        const zoom = camera.zoom ?? 1;
        const worldX = camera.x + (pointer.x - viewWidth / 2) / zoom;
        const worldY = camera.y + (pointer.y - viewHeight / 2) / zoom;
        return { x: worldX, y: worldY, pointer: true };
      }
      return { x: 0, y: 0 };
    },
    pointerPos() {
      return { x: pointer.x, y: pointer.y, down: pointer.down };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The number key pressed since the last call (1-9), or 0. */
    takeDigit() {
      const taken = digit;
      digit = 0;
      return taken;
    },
    /** The panel button clicked since the last call ('tab:..', 'row:..', 'mode:..'), or null. */
    takePanelButton() {
      const taken = panelButton;
      panelButton = null;
      return taken;
    },
  };
}
