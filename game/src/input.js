// Keyboard + mouse input: arrows/WASD to drive, Space to drift, mouse for
// the menus (car cards and buttons are clickable, keys work too).

export function makeInput() {
  const keys = new Set();
  const input = {
    up: false, down: false, left: false, right: false,
    handbrake: false,
    mouseX: 0, mouseY: 0, clicked: false, clickX: 0, clickY: 0,
    attach(canvas) {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
        this.refresh();
      });
      window.addEventListener('keyup', (e) => {
        keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
        this.refresh();
      });
      canvas.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        this.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
        this.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
      });
      canvas.addEventListener('click', (e) => {
        const r = canvas.getBoundingClientRect();
        this.clickX = (e.clientX - r.left) * (canvas.width / r.width);
        this.clickY = (e.clientY - r.top) * (canvas.height / r.height);
        this.clicked = true;
      });
    },
    refresh() {
      this.up = keys.has('ArrowUp') || keys.has('w');
      this.down = keys.has('ArrowDown') || keys.has('s');
      this.left = keys.has('ArrowLeft') || keys.has('a');
      this.right = keys.has('ArrowRight') || keys.has('d');
      this.handbrake = keys.has(' ');
    },
    consumeClick() {
      const was = this.clicked;
      this.clicked = false;
      return was;
    },
    pressed(code) {
      return keys.has(code);
    },
    // One-shot key presses (menu navigation, restart, pause).
    takePressed(code) {
      if (keys.has(code)) { keys.delete(code); this.refresh(); return true; }
      return false;
    },
  };
  return input;
}

// Driving input derived from the raw keys, for the physics step.
export function drivingInput(input) {
  return {
    steer: (input.left ? -1 : 0) + (input.right ? 1 : 0),
    throttle: input.up ? 1 : 0,
    brake: input.down ? 1 : 0,
    handbrake: input.handbrake,
  };
}
