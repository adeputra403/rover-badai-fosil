// Fosil: 12 temuan tersembunyi di bawah permukaan. Tidak terlihat sampai
// dipindai; setelah terungkap, rover mengumpulkannya dengan melintas di atasnya.
import { makeRng } from './rng.js';

export const FOSSIL_TYPES = [
  { name: 'Cakar Kriel', value: 80, color: '#ffd166' },
  { name: 'Tulang Sayap Vex', value: 150, color: '#7ee0ff' },
  { name: 'Tengkorak Purba', value: 300, color: '#ff8fa3' },
];

export class FossilField {
  constructor(seed, terrain, count = 12) {
    this.terrain = terrain;
    const rng = makeRng(seed ^ 0x77aa11cc);
    this.fossils = [];
    let x = 700;
    while (this.fossils.length < count) {
      x += rng.range(200, 340);
      if (x > terrain.width - 220) break;
      const type = rng.pick(FOSSIL_TYPES);
      this.fossils.push({
        x,
        depth: rng.range(34, 78),
        type,
        revealed: false,
        collected: false,
      });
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

  /** Fosil yang belum terungkap dalam radius dari (x, y). */
  unrevealedWithin(x, y, radius) {
    return this.fossils.filter((f) => {
      if (f.revealed || f.collected) return false;
      const fy = this.terrain.heightAt(f.x) + f.depth;
      return Math.hypot(f.x - x, fy - y) <= radius;
    });
  }

  /** Fosil terungkap yang bisa dikumpulkan rover di posisi x. */
  collectibleAt(x) {
    return this.fossils.find((f) => f.revealed && !f.collected && Math.abs(f.x - x) <= 46) ?? null;
  }

  draw(ctx, camX, viewW, t) {
    for (const f of this.fossils) {
      if (!f.revealed || f.collected) continue;
      const sx = f.x - camX;
      if (sx < -80 || sx > viewW + 80) continue;
      const surfaceY = this.terrain.heightAt(f.x);
      const sy = surfaceY + f.depth;
      const glow = 0.65 + 0.35 * Math.sin(t * 3 + f.x);
      // Suar cahaya ke langit: fosil terungkap terlihat dari jauh.
      const beamUp = ctx.createLinearGradient(0, surfaceY - 130, 0, surfaceY);
      beamUp.addColorStop(0, 'rgba(255,255,255,0)');
      beamUp.addColorStop(1, f.type.color);
      ctx.globalAlpha = glow * 0.55;
      ctx.fillStyle = beamUp;
      ctx.fillRect(sx - 9, surfaceY - 130, 18, 130);
      // Cincin denyut di permukaan.
      ctx.globalAlpha = glow * 0.9;
      ctx.strokeStyle = f.type.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(sx, surfaceY + 2, 26 + 6 * Math.sin(t * 3 + f.x), 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Penanda melayang di atas permukaan.
      const bob = Math.sin(t * 2.5 + f.x) * 4;
      ctx.save();
      ctx.translate(sx, surfaceY - 52 + bob);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = f.type.color;
      ctx.shadowColor = f.type.color;
      ctx.shadowBlur = 14;
      ctx.fillRect(-8, -8, 16, 16);
      ctx.restore();
      ctx.shadowBlur = 0;
      // Sinar ke permukaan dari bawah tanah.
      const beam = ctx.createLinearGradient(0, sy - f.depth - 6, 0, sy + 10);
      beam.addColorStop(0, 'rgba(255,255,255,0)');
      beam.addColorStop(1, f.type.color);
      ctx.globalAlpha = glow * 0.75;
      ctx.fillStyle = beam;
      ctx.fillRect(sx - 8, sy - f.depth - 6, 16, f.depth + 16);
      // Bentuk tulang: garis + tiga ruas, inti putih.
      ctx.globalAlpha = 1;
      ctx.shadowColor = f.type.color;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = f.type.color;
      ctx.fillStyle = f.type.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy);
      ctx.lineTo(sx + 18, sy - 4);
      ctx.stroke();
      for (const [ox, oy, r] of [[-16, 0, 6], [0, -2, 7], [16, -4, 6]]) {
        ctx.beginPath();
        ctx.arc(sx + ox, sy + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      for (const [ox, oy] of [[-16, 0], [0, -2], [16, -4]]) {
        ctx.beginPath();
        ctx.arc(sx + ox, sy + oy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
}
