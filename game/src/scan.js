// Scanner: energy + scan pulse. A scan costs 25 energy; energy
// recharges slowly, faster near the lander. The pulse expands as an
// ellipse on the ground plane and reveals fossils as its ring passes.
import { project, groundRadii } from './iso.js';

export const SCAN_COST = 25;
export const SCAN_RADIUS = 300;
export const SCAN_MAX_ENERGY = 100;

export class Scanner {
  constructor() {
    this.energy = SCAN_MAX_ENERGY;
    this.pulse = null; // { x, z, age } — age in seconds since fired
  }

  get ready() {
    return this.energy >= SCAN_COST && this.pulse === null;
  }

  fire(x, z) {
    if (!this.ready) return false;
    this.energy -= SCAN_COST;
    this.pulse = { x, z, age: 0 };
    return true;
  }

  update(dt, nearLander) {
    const regen = nearLander ? 14 : 5;
    this.energy = Math.min(SCAN_MAX_ENERGY, this.energy + regen * dt);
    if (this.pulse) {
      this.pulse.age += dt;
      if (this.pulse.age >= 0.85) this.pulse = null;
    }
  }

  /** Current ring radius (0 when there is no pulse). */
  get radius() {
    if (!this.pulse) return 0;
    return Math.min(1, this.pulse.age / 0.85) * SCAN_RADIUS;
  }

  /** The pulse ellipse, drawn in the depth-sorted object pass. */
  drawPulse(ctx, cam, terrain) {
    if (!this.pulse) return;
    const r = this.radius;
    const [rx, ry] = groundRadii(r);
    const [sx, sy] = project(this.pulse.x, this.pulse.z, terrain.heightAt(this.pulse.x, this.pulse.z), cam);
    const fade = 1 - this.pulse.age / 0.85;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(126,224,255,${0.10 * fade})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(126,224,255,${0.9 * fade})`;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(126,224,255,${0.45 * fade})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
