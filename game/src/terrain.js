// Medan planet: tinggi permukaan prosedural + dekor (batu, kawah, kristal).
// Satu-satunya sumber kebenaran tinggi tanah adalah heightAt(x); rover,
// fosil, dan lander semuanya berdiri di atasnya.
import { makeRng } from './rng.js';

export class Terrain {
  constructor(seed, width) {
    this.width = width;
    const rng = makeRng(seed ^ 0x9e3779b9);
    this.s1 = rng.range(0, Math.PI * 2);
    this.s2 = rng.range(0, Math.PI * 2);
    this.s3 = rng.range(0, Math.PI * 2);
    this.rocks = [];
    this.craters = [];
    this.crystals = [];
    for (let i = 0; i < 90; i += 1) {
      const x = rng.range(80, width - 80);
      const kind = rng.next();
      if (kind < 0.55) this.rocks.push({ x, r: rng.range(6, 22), squash: rng.range(0.5, 0.8) });
      else if (kind < 0.85) this.craters.push({ x, r: rng.range(18, 46) });
      else this.crystals.push({ x, h: rng.range(14, 34), hue: rng.pick(['#7ee0ff', '#b78cff', '#ffd166']) });
    }
  }

  heightAt(x) {
    const cx = Math.max(0, Math.min(this.width, x));
    return (
      600 +
      55 * Math.sin(cx * 0.0016 + this.s1) +
      26 * Math.sin(cx * 0.0043 + this.s2) +
      11 * Math.sin(cx * 0.011 + this.s3)
    );
  }

  slopeAt(x) {
    return (this.heightAt(x + 12) - this.heightAt(x - 12)) / 24;
  }

  draw(ctx, camX, viewW, viewH) {
    // Tanah: isi dari garis permukaan sampai bawah layar.
    ctx.beginPath();
    ctx.moveTo(-4, viewH + 4);
    for (let sx = -4; sx <= viewW + 16; sx += 16) {
      ctx.lineTo(sx, this.heightAt(sx + camX));
    }
    ctx.lineTo(viewW + 4, viewH + 4);
    ctx.closePath();
    const ground = ctx.createLinearGradient(0, 480, 0, viewH);
    ground.addColorStop(0, '#8a5a3b');
    ground.addColorStop(0.35, '#6b4530');
    ground.addColorStop(1, '#3a241c');
    ctx.fillStyle = ground;
    ctx.fill();
    // Garis permukaan terang.
    ctx.beginPath();
    for (let sx = -4; sx <= viewW + 16; sx += 16) {
      const y = this.heightAt(sx + camX);
      if (sx === -4) ctx.moveTo(sx, y);
      else ctx.lineTo(sx, y);
    }
    ctx.strokeStyle = '#c98d5f';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Dekor yang terlihat di layar.
    for (const c of this.craters) {
      const sx = c.x - camX;
      if (sx < -60 || sx > viewW + 60) continue;
      const y = this.heightAt(c.x);
      ctx.beginPath();
      ctx.ellipse(sx, y + 2, c.r, c.r * 0.28, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(sx, y + 1, c.r * 0.8, c.r * 0.2, 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,200,150,0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    for (const r of this.rocks) {
      const sx = r.x - camX;
      if (sx < -40 || sx > viewW + 40) continue;
      const y = this.heightAt(r.x);
      ctx.beginPath();
      ctx.ellipse(sx, y - r.r * r.squash * 0.5, r.r, r.r * r.squash, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#5d3a28';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(sx - r.r * 0.25, y - r.r * r.squash * 0.7, r.r * 0.55, r.r * r.squash * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,190,140,0.18)';
      ctx.fill();
    }
    for (const k of this.crystals) {
      const sx = k.x - camX;
      if (sx < -30 || sx > viewW + 30) continue;
      const y = this.heightAt(k.x);
      ctx.beginPath();
      ctx.moveTo(sx - 5, y);
      ctx.lineTo(sx, y - k.h);
      ctx.lineTo(sx + 5, y);
      ctx.closePath();
      ctx.fillStyle = k.hue;
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}
