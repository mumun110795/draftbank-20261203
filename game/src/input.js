// Keyboard input: arrows/WASD to drive, SPACE to pull out and burn the bank,
// TAB for the standings board, ENTER to advance menus and the receipt.

export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered, consumed by the game each frame
    addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  get throttle() { return this.keys.has('ArrowUp') || this.keys.has('KeyW') ? 1 : 0; }
  get brake() { return this.keys.has('ArrowDown') || this.keys.has('KeyS') ? 1 : 0; }
  get steer() {
    let s = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) s -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) s += 1;
    return s;
  }
  get burn() { return this.keys.has('Space'); }

  take(code) {
    const had = this.pressed.has(code);
    this.pressed.delete(code);
    return had;
  }
  endFrame() { this.pressed.clear(); }
}
