// Fossils: 12 finds hidden below the surface on a jittered grid.
// Invisible until scanned; once revealed, the rover collects them by
// driving over them. Revealed fossils show as glowing crystal clusters
// with a light beam, a pulsing ground ring, and a floating diamond.
// All drawn sizes are world units scaled by ZOOM (see iso.js).
import { makeRng } from './rng.js';
import { project, ZOOM } from './iso.js';

export const FOSSIL_TYPES = [
  { name: 'Kriel Claw', value: 80, color: '#ffd166' },
  { name: 'Vex Wing Bone', value: 150, color: '#7ee0ff' },
  { name: 'Ancient Skull', value: 300, color: '#ff8fa3' },
];

export class FossilField {
  constructor(seed, terrain, count = 12) {
    this.terrain = terrain;
    const rng = makeRng(seed ^ 0x77aa11cc);
    this.fossils = [];
    const cols = [600, 1200, 1800, 2400];
    const rows = [500, 1350, 2200];
    for (const gx of cols) {
      for (const gz of rows) {
        if (this.fossils.length >= count) break;
        const type = rng.pick(FOSSIL_TYPES);
        this.fossils.push({
          x: gx + rng.range(-120, 120),
          z: gz + rng.range(-120, 120),
          type,
          revealed: false,
          collected: false,
        });
      }
      if (this.fossils.length >= count) break;
    }
  }

  get total() {
    return this.fossils.length;
  }

  get revealedCount() {
    return this.fossils.filter((f) => f.revealed).length;
  }

  get collectedCount() {
    return this.fossils.filter((f) => f.collected).length;
  }

  /** Unrevealed fossils within radius of (x, z) on the ground plane. */
  unrevealedWithin(x, z, radius) {
    return this.fossils.filter((f) => {
      if (f.revealed || f.collected) return false;
      return Math.hypot(f.x - x, f.z - z) <= radius;
    });
  }

  /** Revealed fossils the rover can collect at position (x, z). */
  collectibleAt(x, z) {
    return this.fossils.find((f) => f.revealed && !f.collected && Math.hypot(f.x - x, f.z - z) <= 46) ?? null;
  }

  /** One revealed fossil, drawn in the depth-sorted object pass. */
  drawFossil(ctx, cam, f, t) {
    const h = this.terrain.heightAt(f.x, f.z);
    const [sx, sy] = project(f.x, f.z, h, cam);
    const glow = 0.65 + 0.35 * Math.sin(t * 3 + f.x);
    // Light beacon to the sky: a revealed fossil is visible from far away.
    const beamUp = ctx.createLinearGradient(0, sy - 130 * ZOOM, 0, sy);
    beamUp.addColorStop(0, 'rgba(255,255,255,0)');
    beamUp.addColorStop(1, f.type.color);
    ctx.globalAlpha = glow * 0.55;
    ctx.fillStyle = beamUp;
    ctx.fillRect(sx - 9 * ZOOM, sy - 130 * ZOOM, 18 * ZOOM, 130 * ZOOM);
    // Pulsing ring on the ground.
    ctx.globalAlpha = glow * 0.9;
    ctx.strokeStyle = f.type.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, (32 + 6 * Math.sin(t * 3 + f.x)) * ZOOM, 18 * ZOOM, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Crystal cluster rising from the ground.
    ctx.globalAlpha = 1;
    ctx.shadowColor = f.type.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = f.type.color;
    for (const [ox, hh, w] of [[-12, 20, 7], [0, 30, 9], [12, 16, 6]]) {
      ctx.beginPath();
      ctx.moveTo(sx + ox * ZOOM - w * ZOOM, sy);
      ctx.lineTo(sx + ox * ZOOM, sy - hh * ZOOM);
      ctx.lineTo(sx + ox * ZOOM + w * ZOOM, sy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    // Marker floating above the surface.
    const bob = Math.sin(t * 2.5 + f.x) * 4;
    ctx.save();
    ctx.translate(sx, sy - 52 * ZOOM + bob);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = f.type.color;
    ctx.shadowColor = f.type.color;
    ctx.shadowBlur = 14;
    ctx.fillRect(-8 * ZOOM, -8 * ZOOM, 16 * ZOOM, 16 * ZOOM);
    ctx.restore();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}
