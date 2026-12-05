// Planet terrain (isometric): a 2D heightfield rendered as faceted iso
// tiles, plus decor (rocks, craters, crystals). The only source of truth
// for ground height is heightAt(x, z); the rover, fossils, and lander
// all stand on it.
import { makeRng } from './rng.js';
import { project, poly, ZOOM } from './iso.js';

export const TILE = 100;

function lerpColor(c1, c2, t) {
  const a = parseInt(c1.slice(1), 16);
  const b = parseInt(c2.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

export class Terrain {
  constructor(seed, width, depth) {
    this.width = width;
    this.depth = depth;
    const rng = makeRng(seed ^ 0x9e3779b9);
    this.s1 = rng.range(0, Math.PI * 2);
    this.s2 = rng.range(0, Math.PI * 2);
    this.s3 = rng.range(0, Math.PI * 2);
    this.s4 = rng.range(0, Math.PI * 2);
    this.rocks = [];
    this.craters = [];
    this.crystals = [];
    // Denser decor than the first iso build (120): the mid-map gameplay
    // frames looked almost empty. ~260 items so the rover is always
    // surrounded by visible terrain features.
    for (let i = 0; i < 260; i += 1) {
      const x = rng.range(80, width - 80);
      const z = rng.range(80, depth - 80);
      const kind = rng.next();
      if (kind < 0.45) this.rocks.push({ x, z, r: rng.range(10, 28) });
      else if (kind < 0.75) this.craters.push({ x, z, r: rng.range(18, 48) });
      else this.crystals.push({ x, z, h: rng.range(16, 42), hue: rng.pick(['#7ee0ff', '#b78cff', '#ffd166']) });
    }
    // Tiles, pre-sorted back to front (depth = x + z).
    this.tiles = [];
    const nx = Math.ceil(width / TILE);
    const nz = Math.ceil(depth / TILE);
    for (let ix = 0; ix < nx; ix += 1) {
      for (let iz = 0; iz < nz; iz += 1) {
        const x0 = ix * TILE;
        const z0 = iz * TILE;
        // ~10% of tiles get a strong accent tint (dark basalt or pale
        // sand) so the ground reads as varied terrain, not flat brown.
        const accentRoll = rng.next();
        const accent = accentRoll < 0.05 ? '#4a2c1e' : accentRoll < 0.10 ? '#c89a6a' : null;
        this.tiles.push({ x0, z0, d: x0 + z0 + TILE, shade: rng.range(-18, 18), accent });
      }
    }
    this.tiles.sort((a, b) => a.d - b.d);
  }

  heightAt(x, z) {
    const cx = Math.max(0, Math.min(this.width, x));
    const cz = Math.max(0, Math.min(this.depth, z));
    return (
      72 * Math.sin(cx * 0.0016 + this.s1) * Math.cos(cz * 0.0011 + this.s4) +
      34 * Math.sin((cx * 0.5 + cz) * 0.004 + this.s2) +
      12 * Math.sin((cx - cz) * 0.008 + this.s3)
    );
  }

  drawGround(ctx, cam, viewW, viewH) {
    // Floating-island slab: the world's diamond, shifted down, drawn first
    // so its dark skirt shows at the edges.
    const corners = [
      project(0, 0, 0, cam),
      project(this.width, 0, 0, cam),
      project(this.width, this.depth, 0, cam),
      project(0, this.depth, 0, cam),
    ];
    const skirt = corners.map(([x, y]) => [x, y + 54]);
    poly(ctx, skirt.flat(), '#1d100a');
    // Tiles, back to front.
    for (const t of this.tiles) {
      const cx = t.x0 + TILE / 2;
      const cz = t.z0 + TILE / 2;
      const [sx, sy] = project(cx, cz, 0, cam);
      if (sx < -260 || sx > viewW + 260 || sy < -220 || sy > viewH + 220) continue;
      const h1 = this.heightAt(t.x0, t.z0);
      const h2 = this.heightAt(t.x0 + TILE, t.z0);
      const h3 = this.heightAt(t.x0 + TILE, t.z0 + TILE);
      const h4 = this.heightAt(t.x0, t.z0 + TILE);
      const avg = (h1 + h2 + h3 + h4) / 4 + t.shade;
      const tt = Math.max(0, Math.min(1, (avg + 118) / 236));
      let fill = lerpColor('#5d3a28', '#b08254', tt);
      if (t.accent) fill = lerpColor(fill, t.accent, 0.55);
      const p1 = project(t.x0, t.z0, h1, cam);
      const p2 = project(t.x0 + TILE, t.z0, h2, cam);
      const p3 = project(t.x0 + TILE, t.z0 + TILE, h3, cam);
      const p4 = project(t.x0, t.z0 + TILE, h4, cam);
      poly(ctx, [p1[0], p1[1], p2[0], p2[1], p3[0], p3[1], p4[0], p4[1]], fill);
      ctx.strokeStyle = 'rgba(0,0,0,0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.lineTo(p4[0], p4[1]);
      ctx.closePath();
      ctx.stroke();
    }
  }

  /** One decor item, drawn in the depth-sorted object pass. */
  drawDecor(ctx, cam, kind, ref) {
    if (kind === 'crater') {
      const [sx, sy] = project(ref.x, ref.z, this.heightAt(ref.x, ref.z), cam);
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2, ref.r * 1.225 * ZOOM, ref.r * 0.707 * ZOOM, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1, ref.r * 0.95 * ZOOM, ref.r * 0.55 * ZOOM, 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,200,150,0.45)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (kind === 'rock') {
      const [sx, sy] = project(ref.x, ref.z, this.heightAt(ref.x, ref.z), cam);
      ctx.beginPath();
      ctx.ellipse(sx, sy - ref.r * 0.35 * ZOOM, ref.r * 1.1 * ZOOM, ref.r * 0.62 * ZOOM, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#412512';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(sx - ref.r * 0.3 * ZOOM, sy - ref.r * 0.55 * ZOOM, ref.r * 0.55 * ZOOM, ref.r * 0.3 * ZOOM, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,190,140,0.35)';
      ctx.fill();
    } else if (kind === 'crystal') {
      // Small glowing shard cluster (decor only — no beam/ring, unlike
      // real fossils, so the two never read the same).
      const [sx, sy] = project(ref.x, ref.z, this.heightAt(ref.x, ref.z), cam);
      ctx.save();
      ctx.shadowColor = ref.hue;
      ctx.shadowBlur = 10;
      ctx.fillStyle = ref.hue;
      ctx.globalAlpha = 0.9;
      for (const [ox, hh, w] of [[-6, ref.h * 0.6, 4], [0, ref.h, 5.5], [6, ref.h * 0.45, 3.5]]) {
        ctx.beginPath();
        ctx.moveTo(sx + ox * ZOOM - w * ZOOM, sy);
        ctx.lineTo(sx + ox * ZOOM, sy - hh * ZOOM);
        ctx.lineTo(sx + ox * ZOOM + w * ZOOM, sy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }
}
