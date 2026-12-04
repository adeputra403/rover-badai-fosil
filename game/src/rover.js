// Rover: fisika sederhana di atas medan — akselerasi, gesekan, gravitasi
// sepanjang lereng (menanjak melambat, menurun melaju), dan gambar rover
// (badan, roda berputar, kerucut lampu depan, antena).
export class Rover {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.dir = 1;
    this.wheelAngle = 0;
    this.dustTimer = 0;
  }

  update(dt, input, terrain, speedFactor, maxX) {
    const accel = 950;
    const maxSpeed = 265 * speedFactor;
    if (input.left) {
      this.vx -= accel * dt;
      this.dir = -1;
    }
    if (input.right) {
      this.vx += accel * dt;
      this.dir = 1;
    }
    if (!input.left && !input.right) {
      // Gesekan: berhenti dalam ~0,5 detik.
      const stop = 1400 * dt;
      if (Math.abs(this.vx) <= stop) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * stop;
    }
    // Gravitasi sepanjang lereng.
    const slope = terrain.slopeAt(this.x);
    this.vx -= slope * 520 * dt;
    this.vx = Math.max(-maxSpeed, Math.min(maxSpeed, this.vx));
    this.x = Math.max(60, Math.min(maxX, this.x + this.vx * dt));
    this.y = terrain.heightAt(this.x) - 16;
    this.wheelAngle += (this.vx / 11) * dt;
  }

  draw(ctx, camX, t, headlightOn) {
    const sx = this.x - camX;
    const sy = this.y;
    ctx.save();
    ctx.translate(sx, sy);
    // Kerucut lampu depan.
    if (headlightOn) {
      const beam = ctx.createLinearGradient(0, -14, this.dir * 190, -30);
      beam.addColorStop(0, 'rgba(255,240,180,0.34)');
      beam.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(this.dir * 26, -16);
      ctx.lineTo(this.dir * 190, -58);
      ctx.lineTo(this.dir * 190, 4);
      ctx.closePath();
      ctx.fill();
    }
    // Badan.
    ctx.fillStyle = '#d8d3c8';
    ctx.beginPath();
    ctx.roundRect(-30, -34, 60, 22, 7);
    ctx.fill();
    ctx.fillStyle = '#b8b2a4';
    ctx.beginPath();
    ctx.roundRect(-30, -18, 60, 8, 3);
    ctx.fill();
    // Kabin + kaca.
    ctx.fillStyle = '#e8e2d2';
    ctx.beginPath();
    ctx.roundRect(-12, -48, 26, 18, 8);
    ctx.fill();
    ctx.fillStyle = '#7ee0ff';
    ctx.beginPath();
    ctx.roundRect(-8, -45, 18, 12, 5);
    ctx.fill();
    // Antena + lampu berkedip.
    ctx.strokeStyle = '#8a8578';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, -34);
    ctx.lineTo(24, -52);
    ctx.stroke();
    ctx.fillStyle = Math.sin(t * 6) > 0 ? '#ff5a5a' : '#7a2020';
    ctx.beginPath();
    ctx.arc(24, -54, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Roda (3, berputar).
    for (const wx of [-20, 0, 20]) {
      ctx.fillStyle = '#2b2b30';
      ctx.beginPath();
      ctx.arc(wx, -4, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a8578';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 3; k += 1) {
        const a = this.wheelAngle + (k * Math.PI) / 3;
        ctx.moveTo(wx, -4);
        ctx.lineTo(wx + Math.cos(a) * 9, -4 + Math.sin(a) * 9);
      }
      ctx.stroke();
      ctx.fillStyle = '#55555e';
      ctx.beginPath();
      ctx.arc(wx, -4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
