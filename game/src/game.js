// Fossil Storm Rover — orchestration: state (title/play/end), loop,
// camera, lander, particles, storm wall, and screenshot presets.
import { Terrain } from './terrain.js';
import { Sky } from './sky.js';
import { FossilField } from './fossils.js';
import { Scanner, SCAN_COST, SCAN_RADIUS, SCAN_MAX_ENERGY } from './scan.js';
import { Storm } from './storm.js';
import { Rover } from './rover.js';
import { Hud } from './hud.js';
import { makeRng } from './rng.js';

export const WORLD_WIDTH = 4200;
export const TARGET_SCORE = 900;
export const LANDER_X = 300;
const VIEW_W = 1280;
const VIEW_H = 800;

export class Game {
  constructor(canvas, seed) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.seed = seed;
    this.input = { left: false, right: false };
    this.hud = new Hud();
    this.buildWorld(seed);
    this.state = 'title'; // title | play | end
    this.camX = 0;
    this.t = 0;
    this.particles = [];
    this.bankedValue = 0;
    this.bankedCount = 0;
    this.carried = [];
    this.endReason = '';
    this.frame = 0;
  }

  buildWorld(seed) {
    this.sky = new Sky(seed);
    this.terrain = new Terrain(seed, WORLD_WIDTH);
    this.field = new FossilField(seed, this.terrain, 12);
    this.scanner = new Scanner();
    this.storm = new Storm(180);
    this.rover = new Rover(LANDER_X + 120, this.terrain.heightAt(LANDER_X + 120) - 16);
    this.rng = makeRng(seed ^ 0x1234abcd);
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
  }

  restart() {
    this.seed += 1;
    this.start();
  }

  scan() {
    if (this.state !== 'play') return;
    if (!this.scanner.fire(this.rover.x, this.rover.y - 30)) return;
    this.hud.log('Scan fired — probing underground…', 'info');
  }

  update(dt) {
    this.t += dt;
    if (this.state !== 'play') return;
    const nearLander = Math.abs(this.rover.x - LANDER_X) <= 200;
    this.scanner.update(dt, nearLander);
    // The pulse reveals fossils as its ring passes over them.
    if (this.scanner.pulse) {
      const p = this.scanner.pulse;
      const r = this.scanner.radius;
      for (const f of this.field.unrevealedWithin(p.x, p.y, r)) {
        f.revealed = true;
        this.hud.log(`Fossil signal detected in sector ${Math.round(f.x / 100) * 100}!`, 'find');
      }
    }
    this.rover.update(dt, this.input, this.terrain, this.storm.speedFactor, WORLD_WIDTH - 60);
    // Dust from the wheels while moving.
    if (Math.abs(this.rover.vx) > 40) {
      this.rover.dustTimer -= dt;
      if (this.rover.dustTimer <= 0) {
        this.rover.dustTimer = 0.09;
        this.spawnDust(this.rover.x - this.rover.dir * 24, this.rover.y + 2);
      }
    }
    // Collect revealed fossils that are driven over.
    const found = this.field.collectibleAt(this.rover.x);
    if (found) {
      found.collected = true;
      this.carried.push(found);
      this.hud.log(`Fossil ${found.type.name} found! (+${found.type.value} pts, carry it to the lander)`, 'find');
      this.burst(found.x, this.terrain.heightAt(found.x) + found.depth, found.type.color);
    }
    // Bank at the lander.
    if (this.carried.length > 0 && Math.abs(this.rover.x - LANDER_X) <= 110) {
      const value = this.carried.reduce((s, f) => s + f.type.value, 0);
      this.bankedValue += value;
      this.bankedCount += this.carried.length;
      this.hud.log(`Fossils banked at the lander: +${value} pts (${this.carried.length} fossil${this.carried.length > 1 ? 's' : ''}).`, 'bank');
      this.carried = [];
    }
    this.storm.update(dt);
    // Camera follows the rover.
    const targetCam = Math.max(0, Math.min(WORLD_WIDTH - VIEW_W, this.rover.x - 430));
    this.camX += (targetCam - this.camX) * Math.min(1, dt * 6);
    // Particles.
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 30 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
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

  spawnDust(x, y) {
    this.particles.push({
      x, y, vx: -this.rover.dir * this.rng.range(10, 50), vy: -this.rng.range(8, 30),
      life: this.rng.range(0.4, 0.9), size: this.rng.range(2, 5), color: '#c98d5f',
    });
  }

  burst(x, y, color) {
    for (let i = 0; i < 14; i += 1) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(40, 160);
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: this.rng.range(0.4, 0.8), size: this.rng.range(2, 4), color,
      });
    }
  }

  drawLander(ctx, camX) {
    const sx = LANDER_X - camX;
    if (sx < -160 || sx > VIEW_W + 160) return;
    const gy = this.terrain.heightAt(LANDER_X);
    ctx.save();
    ctx.translate(sx, gy);
    // Legs.
    ctx.strokeStyle = '#9a938a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-34, -6);
    ctx.lineTo(-48, 0);
    ctx.moveTo(34, -6);
    ctx.lineTo(48, 0);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#e8e2d2';
    ctx.beginPath();
    ctx.roundRect(-40, -58, 80, 54, 8);
    ctx.fill();
    ctx.fillStyle = '#c94f3d';
    ctx.fillRect(-40, -58, 80, 10);
    ctx.fillStyle = '#2b3a55';
    ctx.beginPath();
    ctx.roundRect(-24, -46, 48, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#7ee0ff';
    ctx.beginPath();
    ctx.roundRect(-20, -43, 40, 14, 4);
    ctx.fill();
    // Dish antenna.
    ctx.strokeStyle = '#9a938a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.lineTo(0, -84);
    ctx.stroke();
    ctx.fillStyle = '#d8d3c8';
    ctx.beginPath();
    ctx.arc(0, -88, 12, Math.PI, 0);
    ctx.fill();
    // Beacon light.
    ctx.fillStyle = Math.sin(this.t * 4) > 0 ? '#ffd166' : '#8a6a20';
    ctx.beginPath();
    ctx.arc(0, -96, 4, 0, Math.PI * 2);
    ctx.fill();
    // Label.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LANDER', 0, -104);
    ctx.restore();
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
    const camX = this.state === 'title' ? 0 : this.camX;
    this.sky.draw(ctx, camX, VIEW_W, VIEW_H, this.t);
    this.terrain.draw(ctx, camX, VIEW_W, VIEW_H);
    this.drawLander(ctx, camX);
    this.field.draw(ctx, camX, VIEW_W, this.t);
    this.scanner.draw(ctx, camX);
    this.rover.draw(ctx, camX, this.t, true);
    // Particles.
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - camX, p.y, p.size, 0, Math.PI * 2);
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

  /** Deterministic presets for screenshots (?shot=...). */
  applyShot(name) {
    if (name === 'start') {
      this.state = 'title';
      return;
    }
    this.start();
    if (name === 'play') {
      this.rover.x = 1750;
      this.rover.y = this.terrain.heightAt(1750) - 16;
      this.storm.left = 132;
      this.scanner.energy = 70;
      this.carried = [this.field.fossils[0]];
      this.field.fossils[0].collected = true;
      let revealed = 0;
      for (const f of this.field.fossils) {
        if (Math.abs(f.x - this.rover.x) < 480 && revealed < 3) {
          f.revealed = true;
          revealed += 1;
        }
      }
      this.hud.log('Vex Wing Bone fossil found! (+150 pts, carry it to the lander)', 'find');
      this.hud.log('Fossil signal detected in sector 1700!', 'find');
      this.camX = Math.max(0, Math.min(WORLD_WIDTH - VIEW_W, this.rover.x - 430));
      this.hud.setTimer(this.storm.mmss, false);
      this.hud.setFossils(0, 1, TARGET_SCORE);
      this.hud.setEnergy(70, SCAN_MAX_ENERGY);
      this.hud.setScore(0);
      this.hud.setScanReady(true);
    } else if (name === 'scan') {
      this.rover.x = 2350;
      this.rover.y = this.terrain.heightAt(2350) - 16;
      this.storm.left = 118;
      this.scanner.energy = 80;
      this.scanner.fire(this.rover.x, this.rover.y - 30);
      this.scanner.pulse.age = 0.35;
      this.scanner.energy = 55;
      let revealed = 0;
      for (const f of this.field.fossils) {
        if (Math.abs(f.x - this.rover.x) < 260 && revealed < 4) {
          f.revealed = true;
          revealed += 1;
        }
      }
      this.hud.log('Fossil signal detected in sector 2400!', 'find');
      this.hud.log('Scan fired — probing underground…', 'info');
      this.camX = Math.max(0, Math.min(WORLD_WIDTH - VIEW_W, this.rover.x - 430));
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
