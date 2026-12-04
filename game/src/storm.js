// Badai: hitung mundur satu ekspedisi. Tiga fase — tenang, mendekat,
// tiba — mengatur kabut debu, kecepatan rover, dan akhir ekspedisi.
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

  /** 0..1: seberapa tebal kabut debu di layar. */
  get dust() {
    if (this.left <= 0) return 0.8;
    if (this.left <= 10) return 0.55;
    if (this.left <= 30) return 0.3;
    return 0.08;
  }

  /** Pengali kecepatan rover. */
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
    if (this.left <= 0) return 'BADAI TIBA';
    if (this.left <= 10) return 'BADAI DI ATAS KEPALA';
    if (this.left <= 30) return 'BADAI MENDEKAT';
    return 'BADAI DALAM';
  }
}
