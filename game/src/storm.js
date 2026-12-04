// Storm: one expedition's countdown. Three phases — calm, approaching,
// arrived — setting dust haze, rover speed, and the expedition's end.
export class Storm {
  constructor(totalSeconds = 180) {
    this.total = totalSeconds;
    this.left = totalSeconds;
  }

  update(dt) {
    this.left = Math.max(0, this.left - dt);
  }

  get phase() {
    if (this.left <= 0) return 'hit';
    if (this.left <= 10) return 'tiba';
    if (this.left <= 30) return 'dekat';
    return 'tenang';
  }

  /** 0..1: how thick the dust haze is on screen. */
  get dust() {
    if (this.left <= 0) return 0.8;
    if (this.left <= 10) return 0.55;
    if (this.left <= 30) return 0.3;
    return 0.08;
  }

  /** Rover speed multiplier. */
  get speedFactor() {
    if (this.left <= 10) return 0.6;
    if (this.left <= 30) return 0.8;
    return 1;
  }

  get mmss() {
    const s = Math.ceil(this.left);
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  get label() {
    if (this.left <= 0) return 'STORM HITS';
    if (this.left <= 10) return 'STORM OVERHEAD';
    if (this.left <= 30) return 'STORM APPROACHING';
    return 'STORM IN';
  }
}
