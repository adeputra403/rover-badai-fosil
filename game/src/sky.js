// Langit planet: gradien senja, bintang dua lapis parallax, planet
// bercincin, dan siluet pegunungan jauh. Digambar sebelum medan.
import { makeRng } from './rng.js';

export class Sky {
  constructor(seed) {
    const rng = makeRng(seed ^ 0x51ab3f2d);
    this.starsFar = [];
    this.starsNear = [];
    for (let i = 0; i < 140; i += 1) {
      this.starsFar.push({ x: rng.range(0, 2560), y: rng.range(0, 420), r: rng.range(0.6, 1.4), tw: rng.range(0, Math.PI * 2) });
    }
    for (let i = 0; i < 70; i += 1) {
      this.starsNear.push({ x: rng.range(0, 2560), y: rng.range(0, 460), r: rng.range(1.2, 2.2), tw: rng.range(0, Math.PI * 2) });
    }
    this.mountainSeed = rng.range(0, Math.PI * 2);
  }

  draw(ctx, camX, viewW, viewH, t) {
    // Langit senja ungu-oranye.
    const sky = ctx.createLinearGradient(0, 0, 0, viewH);
    sky.addColorStop(0, '#0b1026');
    sky.addColorStop(0.45, '#2a1a4a');
    sky.addColorStop(0.75, '#7a3b4d');
    sky.addColorStop(1, '#c96a3f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, viewH);

    // Bintang (parallax lambat, berkelip halus).
    for (const layer of [this.starsFar, this.starsNear]) {
      const par = layer === this.starsFar ? 0.12 : 0.25;
      for (const s of layer) {
        let sx = (s.x - camX * par) % 2560;
        if (sx < 0) sx += 2560;
        if (sx > viewW) continue;
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t * 1.5 + s.tw);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Planet bercincin di langit (parallax sangat lambat).
    const px = 980 - camX * 0.05;
    const py = 150;
    if (px > -160 && px < viewW + 160) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.35);
      ctx.beginPath();
      ctx.ellipse(0, 0, 150, 34, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,214,150,0.55)';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 118, 24, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,214,150,0.3)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
      const planet = ctx.createRadialGradient(px - 18, py - 18, 8, px, py, 62);
      planet.addColorStop(0, '#ffe9b0');
      planet.addColorStop(0.6, '#e8a34c');
      planet.addColorStop(1, '#8a4a2a');
      ctx.fillStyle = planet;
      ctx.beginPath();
      ctx.arc(px, py, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(120,60,30,0.35)';
      ctx.beginPath();
      ctx.ellipse(px - 12, py + 14, 34, 9, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pegunungan jauh (parallax sedang).
    ctx.beginPath();
    ctx.moveTo(0, 560);
    for (let sx = 0; sx <= viewW + 40; sx += 40) {
      const wx = sx + camX * 0.45;
      const y = 520 + 46 * Math.sin(wx * 0.004 + this.mountainSeed) + 18 * Math.sin(wx * 0.013 + 1.7);
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(viewW, 560);
    ctx.closePath();
    ctx.fillStyle = '#241533';
    ctx.fill();
  }
}
