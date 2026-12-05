// Fossil Storm Rover — orchestration (isometric): state (title/play/end),
// loop, camera, lander, particles, storm wall, and screenshot presets.
import { Terrain } from './terrain.js';
import { Sky } from './sky.js';
import { FossilField } from './fossils.js';
import { Scanner, SCAN_COST, SCAN_RADIUS, SCAN_MAX_ENERGY } from './scan.js';
import { Storm } from './storm.js';
import { Rover } from './rover.js';
import { Hud } from './hud.js';
import { makeRng } from './rng.js';
import { project, poly, ISO_COS, ISO_SIN, CENTER_X, CENTER_Y, ZOOM } from './iso.js';

export const WORLD_W = 2600;
export const WORLD_D = 2600;
export const TARGET_SCORE = 900;
export const LANDER_X = 320;
export const LANDER_Z = 320;
const VIEW_W = 1280;
const VIEW_H = 800;

export class Game {
  constructor(canvas, seed) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.seed = seed;
    this.input = { up: false, down: false, left: false, right: false };
    this.hud = new Hud();
    this.buildWorld(seed);
    this.state = 'title'; // title | play | end
    this.t = 0;
    this.particles = [];
    this.bankedValue = 0;
    this.bankedCount = 0;
    this.carried = [];
    this.endReason = '';
    this.frame = 0;
    this.cam = { px: 0, py: 0 };
    this.titleCamera();
  }

  buildWorld(seed) {
    this.sky = new Sky(seed);
    this.terrain = new Terrain(seed, WORLD_W, WORLD_D);
    this.field = new FossilField(seed, this.terrain, 12);
    this.scanner = new Scanner();
    this.storm = new Storm(180);
    this.rover = new Rover(LANDER_X + 120, LANDER_Z + 120, 0);
    this.rover.y = this.terrain.heightAt(this.rover.x, this.rover.z) - 14;
    this.rng = makeRng(seed ^ 0x1234abcd);
  }

  /** Projected camera target for the rover's current position.
   *  The camera stores RAW projected coordinates (no ZOOM, no screen
   *  centre): project() applies both itself. */
  roverScreen() {
    const px = (this.rover.x - this.rover.z) * ISO_COS;
    const py = (this.rover.x + this.rover.z) * ISO_SIN - this.rover.y;
    return [px, py];
  }

  /** Frame the title screen: the world's top corner sits ~150px from the
   *  top so the sky and ringed planet show above the terrain, with the
   *  lander and rover in the lower half. */
  titleCamera() {
    this.cam.px = 0;
    this.cam.py = 280;
  }

  snapCamera() {
    const [px, py] = this.roverScreen();
    this.cam.px = px;
    this.cam.py = py;
  }

  /** Start an expedition from the title screen. */
  start() {
    this.buildWorld(this.seed);
    this.bankedValue = 0;
    this.bankedCount = 0;
    this.carried = [];
    this.particles = [];
    this.state = 'play';
    this.hud.clearLog();
    this.hud.log('Expedition started — find fossils before the storm hits.', 'info');
    this.hud.log('Press SPACE to scan. Bank fossils at the lander.', 'info');
    document.getElementById('layar-judul').hidden = true;
    document.getElementById('layar-akhir').hidden = true;
    this.snapCamera();
  }

  restart() {
    this.seed += 1;
    this.start();
  }

  scan() {
    if (this.state !== 'play') return;
    if (!this.scanner.fire(this.rover.x, this.rover.z)) return;
    this.hud.log('Scan fired — probing underground…', 'info');
  }

  update(dt) {
    this.t += dt;
    if (this.state !== 'play') return;
    const nearLander = Math.hypot(this.rover.x - LANDER_X, this.rover.z - LANDER_Z) <= 200;
    this.scanner.update(dt, nearLander);
    // The pulse reveals fossils as its ring passes over them.
    if (this.scanner.pulse) {
      const p = this.scanner.pulse;
      const r = this.scanner.radius;
      for (const f of this.field.unrevealedWithin(p.x, p.z, r)) {
        f.revealed = true;
        this.hud.log(`Fossil signal detected in sector ${Math.round(f.x / 100) * 100}!`, 'find');
      }
    }
    this.rover.update(dt, this.input, this.terrain, this.storm.speedFactor, WORLD_W - 60, WORLD_D - 60);
    // Dust from the wheels while moving.
    if (Math.hypot(this.rover.vx, this.rover.vz) > 40) {
      this.rover.dustTimer -= dt;
      if (this.rover.dustTimer <= 0) {
        this.rover.dustTimer = 0.09;
        this.spawnDust(this.rover.x - this.rover.dir[0] * 24, this.rover.z - this.rover.dir[1] * 24);
      }
    }
    // Collect revealed fossils that are driven over.
    const found = this.field.collectibleAt(this.rover.x, this.rover.z);
    if (found) {
      found.collected = true;
      this.carried.push(found);
      this.hud.log(`Fossil ${found.type.name} found! (+${found.type.value} pts, carry it to the lander)`, 'find');
      this.burst(found.x, found.z, found.type.color);
    }
    // Bank at the lander.
    if (this.carried.length > 0 && Math.hypot(this.rover.x - LANDER_X, this.rover.z - LANDER_Z) <= 110) {
      const value = this.carried.reduce((s, f) => s + f.type.value, 0);
      this.bankedValue += value;
      this.bankedCount += this.carried.length;
      this.hud.log(`Fossils banked at the lander: +${value} pts (${this.carried.length} fossil${this.carried.length > 1 ? 's' : ''}).`, 'bank');
      this.carried = [];
    }
    this.storm.update(dt);
    // Camera follows the rover — except for staged screenshots, whose
    // framing is fixed by applyShot.
    if (!this._shotCam) {
      const [tpx, tpy] = this.roverScreen();
      const k = Math.min(1, dt * 6);
      this.cam.px += (tpx - this.cam.px) * k;
      this.cam.py += (tpy - this.cam.py) * k;
    }
    // Particles.
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0 && p.y < p.ground + 4);
    // HUD.
    this.hud.setTimer(this.storm.mmss, this.storm.left <= 30);
    this.hud.setFossils(this.bankedCount, this.carried.length, TARGET_SCORE);
    this.hud.setEnergy(this.scanner.energy, SCAN_MAX_ENERGY);
    this.hud.setScore(this.bankedValue);
    this.hud.setScanReady(this.scanner.ready);
    if (this.storm.left <= 0) this.end('storm');
  }

  end(reason) {
    this.state = 'end';
    this.endReason = reason;
    const ok = this.bankedValue >= TARGET_SCORE;
    const rank =
      this.bankedValue >= 1200 ? 'Planet Legend'
      : this.bankedValue >= 800 ? 'Master Explorer'
      : this.bankedValue >= 400 ? 'Junior Researcher'
      : 'Field Intern';
    document.getElementById('akhir-judul').textContent = ok ? 'EXPEDITION SUCCESSFUL' : 'THE STORM SWALLOWED THE ROVER';
    document.getElementById('akhir-sub').textContent = ok
      ? `Fossils worth ${this.bankedValue} pts banked before the storm hit.`
      : `The storm arrived before the ${TARGET_SCORE} pts target was reached. Unbanked fossils were lost to the dust.`;
    document.getElementById('akhir-rincian').innerHTML =
      `<div><span>Fossils banked</span><b>${this.bankedCount} fossil${this.bankedCount === 1 ? '' : 's'}</b></div>` +
      `<div><span>Fossil value</span><b>${this.bankedValue} pts</b></div>` +
      `<div><span>Expedition target</span><b>${TARGET_SCORE} pts</b></div>` +
      `<div><span>Rank</span><b>${rank}</b></div>`;
    document.getElementById('akhir-log').innerHTML =
      this.bankedCount > 0
        ? `<div class="log-line bank">🧬 ${this.bankedCount} fossil${this.bankedCount === 1 ? '' : 's'} brought home to the station.</div>`
        : '<div class="log-line">No fossils were banked in time.</div>';
    document.getElementById('layar-akhir').hidden = false;
  }

  spawnDust(x, z) {
    const ground = this.terrain.heightAt(x, z);
    this.particles.push({
      x, z, y: ground + 2,
      vx: -this.rover.dir[0] * this.rng.range(10, 50),
      vz: -this.rover.dir[1] * this.rng.range(10, 50),
      vy: -this.rng.range(8, 30),
      life: this.rng.range(0.4, 0.9), size: this.rng.range(2, 5), color: '#c98d5f', ground,
    });
  }

  burst(x, z, color) {
    const ground = this.terrain.heightAt(x, z);
    for (let i = 0; i < 14; i += 1) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(40, 160);
      this.particles.push({
        x, z, y: ground + 10,
        vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: -this.rng.range(40, 120),
        life: this.rng.range(0.4, 0.8), size: this.rng.range(2, 4), color, ground,
      });
    }
  }

  drawLander(ctx, cam) {
    const h = this.terrain.heightAt(LANDER_X, LANDER_Z);
    const [sx, sy] = project(LANDER_X, LANDER_Z, h, cam);
    // Pad.
    ctx.beginPath();
    ctx.ellipse(sx, sy, 78 * ZOOM, 30 * ZOOM, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#3a3f4a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Iso box body.
    const ux = [ISO_COS * 40 * ZOOM, ISO_SIN * 40 * ZOOM];
    const vx = [-ISO_COS * 30 * ZOOM, ISO_SIN * 30 * ZOOM];
    const c = [sx, sy - 81 * ZOOM];
    const T1 = [c[0] + ux[0] + vx[0], c[1] + ux[1] + vx[1]];
    const T2 = [c[0] + ux[0] - vx[0], c[1] + ux[1] - vx[1]];
    const T3 = [c[0] - ux[0] - vx[0], c[1] - ux[1] - vx[1]];
    const T4 = [c[0] - ux[0] + vx[0], c[1] - ux[1] + vx[1]];
    const H = 34 * ZOOM;
    // Legs (from the body's bottom corners to the ground).
    ctx.strokeStyle = '#9a938a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (const [wx, wy] of [[T1[0], T1[1] + H], [T2[0], T2[1] + H], [T4[0], T4[1] + H]]) {
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + (wx < sx ? -8 * ZOOM : 8 * ZOOM), sy + 4 * ZOOM);
    }
    ctx.stroke();
    // Side faces (the two facing the viewer).
    poly(ctx, [T1[0], T1[1], T2[0], T2[1], T2[0], T2[1] + H, T1[0], T1[1] + H], '#c9c2b2');
    poly(ctx, [T4[0], T4[1], T1[0], T1[1], T1[0], T1[1] + H, T4[0], T4[1] + H], '#8a8578');
    // Red stripe + window on the front-right face.
    const mx = (T1[0] + T2[0]) / 2;
    const my = (T1[1] + T2[1]) / 2;
    const dx = (T2[0] - T1[0]) / 2;
    const dy = (T2[1] - T1[1]) / 2;
    poly(ctx, [mx - dx * 0.7, my - dy * 0.7 + 4 * ZOOM, mx + dx * 0.7, my + dy * 0.7 + 4 * ZOOM, mx + dx * 0.7, my + dy * 0.7 + 12 * ZOOM, mx - dx * 0.7, my - dy * 0.7 + 12 * ZOOM], '#c94f3d');
    poly(ctx, [mx - 14 * ZOOM, my - 9.2 * ZOOM, mx + 14 * ZOOM, my - 6.8 * ZOOM, mx + 14 * ZOOM, my + 7.2 * ZOOM, mx - 14 * ZOOM, my + 4.8 * ZOOM], '#7ee0ff');
    // Top face.
    poly(ctx, [T1[0], T1[1], T2[0], T2[1], T3[0], T3[1], T4[0], T4[1]], '#e8e2d2');
    // Dish antenna + beacon.
    ctx.strokeStyle = '#9a938a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, c[1]);
    ctx.lineTo(sx, c[1] - 26 * ZOOM);
    ctx.stroke();
    ctx.fillStyle = '#d8d3c8';
    ctx.beginPath();
    ctx.arc(sx, c[1] - 30 * ZOOM, 12 * ZOOM, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = Math.sin(this.t * 4) > 0 ? '#ffd166' : '#8a6a20';
    ctx.beginPath();
    ctx.arc(sx, c[1] - 38 * ZOOM, 4 * ZOOM, 0, Math.PI * 2);
    ctx.fill();
    // Label.
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(13 * ZOOM)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('LANDER', sx, c[1] - 48 * ZOOM);
  }

  drawStormWall(ctx) {
    let wallX = -1;
    let alpha = 0;
    if (this.state === 'title') {
      wallX = 1150;
      alpha = 0.5;
    } else if (this.storm.phase === 'dekat') {
      wallX = 1280 - ((30 - this.storm.left) / 30) * 200;
      alpha = 0.55;
    } else if (this.storm.phase === 'tiba' || this.storm.phase === 'hit') {
      wallX = 1280 - 200 - ((10 - Math.max(0, this.storm.left)) / 10) * 260;
      alpha = 0.85;
    }
    if (wallX < 0) return;
    const grad = ctx.createLinearGradient(wallX, 0, VIEW_W, 0);
    grad.addColorStop(0, 'rgba(60,30,20,0)');
    grad.addColorStop(1, `rgba(40,18,12,${alpha})`);
    ctx.fillStyle = grad;
    ctx.fillRect(wallX, 0, VIEW_W - wallX, VIEW_H);
    // Occasional lightning as the storm arrives.
    if ((this.storm.phase === 'tiba' || this.storm.phase === 'hit') && Math.random() < 0.03) {
      ctx.strokeStyle = 'rgba(255,240,180,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      let lx = wallX + 40;
      let ly = 0;
      ctx.moveTo(lx, ly);
      while (ly < 420) {
        lx += (Math.random() - 0.5) * 60;
        ly += 40 + Math.random() * 50;
        ctx.lineTo(lx, ly);
      }
      ctx.stroke();
    }
  }

  render() {
    const ctx = this.ctx;
    const cam = this.cam;
    this.sky.draw(ctx, cam.px, VIEW_W, VIEW_H, this.t);
    this.terrain.drawGround(ctx, cam, VIEW_W, VIEW_H);
    // Depth-sorted objects: decor, fossils, lander, pulse, rover.
    const objs = [];
    const add = (x, z, d, kind, ref) => {
      const h = this.terrain.heightAt(x, z);
      const [sx, sy] = project(x, z, h, cam);
      if (sx < -140 || sx > VIEW_W + 140 || sy < -160 || sy > VIEW_H + 160) return;
      objs.push({ d, kind, ref });
    };
    for (const cr of this.terrain.craters) add(cr.x, cr.z, cr.x + cr.z, 'crater', cr);
    for (const r of this.terrain.rocks) add(r.x, r.z, r.x + r.z, 'rock', r);
    for (const k of this.terrain.crystals) add(k.x, k.z, k.x + k.z, 'crystal', k);
    for (const f of this.field.fossils) {
      if (!f.revealed || f.collected) continue;
      add(f.x, f.z, f.x + f.z, 'fossil', f);
    }
    add(LANDER_X, LANDER_Z, LANDER_X + LANDER_Z, 'lander', null);
    if (this.scanner.pulse) add(this.scanner.pulse.x, this.scanner.pulse.z, this.scanner.pulse.x + this.scanner.pulse.z - 1, 'pulse', null);
    add(this.rover.x, this.rover.z, this.rover.x + this.rover.z, 'rover', null);
    objs.sort((a, b) => a.d - b.d);
    for (const o of objs) {
      if (o.kind === 'crater' || o.kind === 'rock' || o.kind === 'crystal') this.terrain.drawDecor(ctx, cam, o.kind, o.ref);
      else if (o.kind === 'fossil') this.field.drawFossil(ctx, cam, o.ref, this.t);
      else if (o.kind === 'lander') this.drawLander(ctx, cam);
      else if (o.kind === 'pulse') this.scanner.drawPulse(ctx, cam, this.terrain);
      else if (o.kind === 'rover') this.rover.draw(ctx, cam, this.t, true);
    }
    // Particles.
    for (const p of this.particles) {
      const [sx, sy] = project(p.x, p.z, p.y, cam);
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.drawStormWall(ctx);
    // Global dust haze.
    const dust = this.state === 'play' ? this.storm.dust : 0.06;
    if (dust > 0.01) {
      ctx.fillStyle = `rgba(190,140,90,${dust * 0.5})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    // Vignette.
    const vig = ctx.createRadialGradient(640, 400, 320, 640, 400, 760);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  /** Screen position of a fossil with a given camera. */
  fossilScreen(f, cam) {
    const h = this.terrain.heightAt(f.x, f.z);
    return project(f.x, f.z, h, cam);
  }

  /** Screen spot where a fossil beacon is fully visible: below the HUD
   *  pills (its ~175px beam must clear them) and clear of the log box
   *  (bottom-left) and the D-pad / SCAN button (bottom-right). */
  inShotSafeZone(sx, sy) {
    if (sx < 80 || sx > 1200 || sy < 260 || sy > 540) return false;
    if (sx < 500 && sy > 500) return false; // log box
    return true;
  }

  /** Deterministic presets for screenshots (?shot=...). */
  applyShot(name) {
    // Staged shots use a fixed camera: the per-frame camera lerp in
    // update() is disabled for them (see update()), so the framing
    // applyShot computes is exactly what the screenshot captures.
    this._shotCam = true;
    if (name === 'start') {
      this.state = 'title';
      this.titleCamera();
      return;
    }
    this.start();
    if (name === 'play') {
      this.storm.left = 132;
      this.scanner.energy = 70;
      // Stage one revealed fossil at a fixed safe screen spot (880, 300):
      // below the HUD pills (its beam clears them) and clear of the log
      // box and the D-pad. A second fossil is revealed only if it also
      // lands in the safe zone; the carried fossil is a third one, so it
      // stays invisible either way.
      const byDist = (ax, az) => [...this.field.fossils].sort((a, b) =>
        Math.hypot(a.x - ax, a.z - az) - Math.hypot(b.x - ax, b.z - az));
      const [fA, fB, fC] = byDist(1500, 1200);
      fA.revealed = true;
      fB.collected = true;
      this.carried = [fB];
      this.hud.log(`Fossil ${fB.type.name} found! (+${fB.type.value} pts, carry it to the lander)`, 'find');
      this.hud.log(`Fossil signal detected in sector ${Math.round(fB.x / 100) * 100}!`, 'find');
      // Place the rover so fA projects to (880, 300). Two correction
      // passes: the height term makes the closed form slightly off.
      const target = [880, 300];
      for (let i = 0; i < 2; i += 1) {
        const hA = this.terrain.heightAt(fA.x, fA.z);
        const hR = this.terrain.heightAt(this.rover.x, this.rover.z);
        const dx = fA.x - this.rover.x;
        const dz = fA.z - this.rover.z;
        const cur = [
          (dx - dz) * ISO_COS * ZOOM + CENTER_X,
          (dx + dz) * ISO_SIN * ZOOM - (hA - (hR - 14)) * ZOOM + CENTER_Y,
        ];
        const ex = (target[0] - cur[0]) / (ISO_COS * ZOOM);
        const ey = (target[1] - cur[1]) / (ISO_SIN * ZOOM);
        this.rover.x -= (ex + ey) / 2;
        this.rover.z -= (ey - ex) / 2;
        this.rover.x = Math.max(60, Math.min(WORLD_W - 60, this.rover.x));
        this.rover.z = Math.max(60, Math.min(WORLD_D - 60, this.rover.z));
        this.rover.y = this.terrain.heightAt(this.rover.x, this.rover.z) - 14;
      }
      this.snapCamera();
      const [cx, cy] = this.fossilScreen(fC, this.cam);
      if (this.inShotSafeZone(cx, cy)) fC.revealed = true;
      this.hud.setTimer(this.storm.mmss, false);
      this.hud.setFossils(0, 1, TARGET_SCORE);
      this.hud.setEnergy(70, SCAN_MAX_ENERGY);
      this.hud.setScore(0);
      this.hud.setScanReady(true);
    } else if (name === 'scan') {
      this.rover.x = 1500;
      this.rover.z = 1350;
      this.rover.y = this.terrain.heightAt(1500, 1350) - 14;
      this.storm.left = 118;
      this.scanner.energy = 80;
      this.scanner.fire(this.rover.x, this.rover.z);
      this.scanner.pulse.age = 0.35;
      this.scanner.energy = 55;
      this.snapCamera();
      // Reveal ONE fossil: the nearest one. Two cannot share the frame —
      // the fossil grid puts the two nearest ~430px apart vertically on
      // screen while the safe zone is only ~280px tall, so any pair
      // needs opposite camera shifts and one beacon always ends up
      // behind the HUD. The pulse is the star of this shot; one beacon
      // next to it reads clearly.
      const sorted = [...this.field.fossils].sort((a, b) =>
        Math.hypot(a.x - this.rover.x, a.z - this.rover.z) - Math.hypot(b.x - this.rover.x, b.z - this.rover.z));
      const [f1] = sorted;
      f1.revealed = true;
      // Nudge the camera so the beacon sits in the safe zone (exact:
      // the staged-shot camera does not lerp, see _shotCam).
      const [sx, sy] = this.fossilScreen(f1, this.cam);
      if (sy < 260) this.cam.py -= (260 - sy) / ZOOM;
      if (sy > 530) this.cam.py += (sy - 530) / ZOOM;
      if (sx < 80) this.cam.px -= (80 - sx) / ZOOM;
      if (sx > 1200) this.cam.px += (sx - 1200) / ZOOM;
      this.hud.log('Fossil signal detected in sector 1500!', 'find');
      this.hud.log('Scan fired — probing underground…', 'info');
      this.hud.setTimer(this.storm.mmss, false);
      this.hud.setFossils(0, 0, TARGET_SCORE);
      this.hud.setEnergy(55, SCAN_MAX_ENERGY);
      this.hud.setScore(0);
      this.hud.setScanReady(false);
    } else if (name === 'end') {
      this.bankedValue = 950;
      this.bankedCount = 8;
      this.storm.left = 0;
      this.end('storm');
      this.hud.setTimer('00:00', true);
      this.hud.setFossils(8, 0, TARGET_SCORE);
      this.hud.setEnergy(40, SCAN_MAX_ENERGY);
      this.hud.setScore(950);
    }
  }

  frame_loop(now) {
    const dt = Math.min(0.05, (now - (this._last ?? now)) / 1000 || 0.016);
    this._last = now;
    this.update(dt);
    this.render();
    this.frame += 1;
    if (this._shotReadyAt === undefined && this.frame >= 2) {
      this._shotReadyAt = this.frame;
      window.__shotReady = true;
    }
    requestAnimationFrame((n) => this.frame_loop(n));
  }

  boot(shot) {
    if (shot) this.applyShot(shot);
    else {
      this.hud.setTimer(this.storm.mmss, false);
      this.hud.setFossils(0, 0, TARGET_SCORE);
      this.hud.setEnergy(100, SCAN_MAX_ENERGY);
      this.hud.setScore(0);
      this.hud.setScanReady(true);
    }
    requestAnimationFrame((n) => this.frame_loop(n));
  }
}
