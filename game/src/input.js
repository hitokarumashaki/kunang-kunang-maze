// Keyboard and mouse together: WASD/arrows to walk, Shift to sprint,
// H for the hint thread, B to break a wall, R restart, M mute, and
// click any corridor to pathfind there (hover previews the route).

const KEY_DIRECTIONS = {
  ArrowUp: "north", KeyW: "north",
  ArrowRight: "east", KeyD: "east",
  ArrowDown: "south", KeyS: "south",
  ArrowLeft: "west", KeyA: "west",
};

export function bindKeyboardAndMouse(handlers) {
  const held = new Set();

  function refreshHeldDirection() {
    const last = [...held].pop();
    handlers.onHeldDirection(last || null);
  }

  window.addEventListener("keydown", (event) => {
    const direction = KEY_DIRECTIONS[event.code];
    if (direction) {
      event.preventDefault();
      held.delete(direction);
      held.add(direction);
      refreshHeldDirection();
      handlers.onAnyInput();
      return;
    }
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") handlers.onSprint(true);
    if (event.code === "KeyH") handlers.onHint();
    if (event.code === "KeyB") handlers.onBreakWall();
    if (event.code === "KeyR") handlers.onRestart();
    if (event.code === "KeyM") handlers.onMute();
    if (event.code === "Space" || event.code === "Enter") {
      if (handlers.onConfirm()) event.preventDefault();
    }
    handlers.onAnyInput();
  });

  window.addEventListener("keyup", (event) => {
    const direction = KEY_DIRECTIONS[event.code];
    if (direction) {
      held.delete(direction);
      refreshHeldDirection();
    }
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") handlers.onSprint(false);
  });

  const canvas = handlers.canvas;
  canvas.addEventListener("pointermove", (event) => {
    const cell = handlers.canvasEventToCell(event);
    handlers.onHoverCell(cell);
  });
  canvas.addEventListener("pointerleave", () => handlers.onHoverCell(null));
  canvas.addEventListener("pointerdown", (event) => {
    handlers.onAnyInput();
    const cell = handlers.canvasEventToCell(event);
    if (cell) handlers.onClickCell(cell);
  });
}
