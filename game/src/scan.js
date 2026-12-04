// Pemindai: energi + pulsa scan. Scan menghabiskan 25 energi; energi
// terisi pelan, lebih cepat di dekat lander. Pulsa mengembang dan
// mengungkap fosil selagi cincinnya melewati mereka.
export const SCAN_COST = 25;
export const SCAN_RADIUS = 300;
export const SCAN_MAX_ENERGY = 100;

export class Scanner {
  constructor() {
    this.energy = SCAN_MAX_ENERGY;
    this.pulse = null; // { x, y, age } — age detik sejak ditembakkan
  }

  get ready() {
    return this.energy >= SCAN_COST && this.pulse === null;
  }

  fire(x, y) {
    if (!this.ready) return false;
    this.energy -= SCAN_COST;
    this.pulse = { x, y, age: 0 };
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

  /** Jari-jari cincin saat ini (0 bila tidak ada pulsa). */
  get radius() {
    if (!this.pulse) return 0;
    return Math.min(1, this.pulse.age / 0.85) * SCAN_RADIUS;
  }

  draw(ctx, camX) {
    if (!this.pulse) return;
    const sx = this.pulse.x - camX;
    const r = this.radius;
    const fade = 1 - this.pulse.age / 0.85;
    ctx.beginPath();
    ctx.arc(sx, this.pulse.y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(126,224,255,${0.10 * fade})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(126,224,255,${0.9 * fade})`;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, this.pulse.y, r * 0.55, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(126,224,255,${0.45 * fade})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
