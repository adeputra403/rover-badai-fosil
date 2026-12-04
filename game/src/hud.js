// HUD: every number that must read in a screenshot — storm timer,
// fossils, energy, score, and discovery log. DOM elements in index.html.
export class Hud {
  constructor() {
    const $ = (id) => document.getElementById(id);
    this.timer = $('hud-timer');
    this.phase = $('hud-phase');
    this.fossil = $('hud-fossil');
    this.energyFill = $('hud-energy-fill');
    this.energyNum = $('hud-energy-num');
    this.score = $('hud-score');
    this.logBox = $('hud-log');
    this.scanBtn = $('tombol-scan');
    this.logCount = 0;
  }

  setTimer(text, urgent) {
    this.timer.textContent = text;
    this.timer.classList.toggle('urgent', urgent);
    this.phase.textContent = urgent ? 'STORM APPROACHING' : 'STORM IN';
    this.phase.classList.toggle('urgent', urgent);
  }

  setFossils(banked, carried, targetValue) {
    this.fossil.textContent = `🦴 ${banked} banked · ${carried} carried · target ${targetValue}`;
  }

  setEnergy(value, max) {
    const pct = Math.round((value / max) * 100);
    this.energyFill.style.width = `${pct}%`;
    this.energyNum.textContent = `${pct}%`;
    this.energyFill.classList.toggle('low', pct < 25);
  }

  setScore(value) {
    this.score.textContent = `${value} pts`;
  }

  setScanReady(ready) {
    this.scanBtn.classList.toggle('ready', ready);
    this.scanBtn.classList.toggle('cooldown', !ready);
  }

  log(text, kind = '') {
    this.logCount += 1;
    const line = document.createElement('div');
    line.className = `log-line ${kind}`;
    line.textContent = text;
    this.logBox.prepend(line);
    while (this.logBox.children.length > 4) this.logBox.lastChild.remove();
  }

  clearLog() {
    this.logBox.innerHTML = '';
  }
}
