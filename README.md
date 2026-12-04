# Rover Badai Fosil

Ekspedisi di planet Kriel: kemudikan rover di permukaan planet asing, pindai
bawah tanah untuk mengungkap fosil, kumpulkan, lalu simpan di lander sebelum
badai debu tiba dalam 3 menit. Target: simpan fosil senilai 900 poin.

- **Mengemudi:** A/D atau ←/→ (tombol ◀ ▶ di layar juga bisa)
- **Scan:** Spasi atau tombol SCAN — 25 energi, terisi pelan (lebih cepat di dekat lander)
- **Kumpulkan:** lintasi fosil terungkap untuk mengambilnya
- **Simpan:** kembali ke lander — fosil yang belum disimpan hilang saat badai tiba

Game browser 2D canvas, Bahasa Indonesia, semua aset digambar prosedural di
canvas (tanpa file gambar, tanpa jaringan, tanpa build step).

## Mainkan

```sh
node serve.ts
# buka http://localhost:8080
```

Screenshot deterministik: `shots.json` (`?shot=start|play|scan|end&seed=1`).

## Entri make.fun

Entri untuk bounty [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
($175, 50 tempat). `main.ts` menyerahkan `game/` + `screenshots/` dan
menulis `dossier.json` dengan library make.fun yang divendor.
