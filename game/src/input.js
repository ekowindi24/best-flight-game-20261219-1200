// Keyboard and mouse controls. Arrows / WASD fly, Shift-Ctrl throttle, mouse steers.
export function makeInput(canvas) {
  const keys = new Set();
  const state = { pitch: 0, roll: 0, rudder: 0, throttle: 0, brake: false, flapsToggle: false, gearToggle: false, mouseX: 0, mouseY: 0, mouseActive: false };
  const pressed = new Set();
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouseX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    state.mouseY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    state.mouseActive = e.buttons > 0;
  });
  canvas.addEventListener('pointerdown', () => { state.mouseActive = true; });
  addEventListener('pointerup', () => { state.mouseActive = false; });

  function poll() {
    const k = (c) => keys.has(c);
    state.pitch = (k('ArrowUp') || k('KeyW') ? 1 : 0) + (k('ArrowDown') || k('KeyS') ? -1 : 0);
    state.roll = (k('ArrowRight') || k('KeyD') ? 1 : 0) + (k('ArrowLeft') || k('KeyA') ? -1 : 0);
    state.rudder = (k('KeyE') ? 1 : 0) + (k('KeyQ') ? -1 : 0);
    state.throttle = (k('ShiftLeft') || k('ShiftRight') ? 1 : 0) + (k('ControlLeft') || k('ControlRight') ? -1 : 0);
    state.brake = k('Space');
    if (state.mouseActive) {
      state.roll = Math.max(-1, Math.min(1, state.mouseX * 1.4));
      state.pitch = Math.max(-1, Math.min(1, -state.mouseY * 1.2));
    }
    state.flapsToggle = pressed.has('KeyF');
    state.gearToggle = pressed.has('KeyG');
    const events = { start: pressed.has('Enter'), pause: pressed.has('KeyP'), reset: pressed.has('KeyR'), camera: pressed.has('KeyC'), airStart: pressed.has('KeyT'), mute: pressed.has('KeyM') };
    pressed.clear();
    return events;
  }
  return { state, poll };
}
