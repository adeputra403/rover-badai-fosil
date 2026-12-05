// Bootstrap: read ?shot= & ?seed=, wire keyboard + on-screen button
// input (4 iso directions), then run the game loop.
// window.__roverGame is the QA hook.
import { Game } from './game.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? '20261205');
const shot = params.get('shot');

const canvas = document.getElementById('game');
const game = new Game(canvas, seed);
window.__roverGame = game;

const hold = (id, key) => {
  const el = document.getElementById(id);
  const on = (e) => {
    e.preventDefault();
    game.input[key] = true;
  };
  const off = (e) => {
    e.preventDefault();
    game.input[key] = false;
  };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointerleave', off);
  el.addEventListener('pointercancel', off);
};
hold('tombol-atas', 'up');
hold('tombol-bawah', 'down');
hold('tombol-kiri', 'left');
hold('tombol-kanan', 'right');
document.getElementById('tombol-scan').addEventListener('click', (e) => {
  e.preventDefault();
  game.scan();
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'KeyW') {
    game.input.up = true;
    e.preventDefault();
  } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    game.input.down = true;
    e.preventDefault();
  } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    game.input.left = true;
    e.preventDefault();
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    game.input.right = true;
    e.preventDefault();
  } else if (e.code === 'Space') {
    if (game.state === 'play') game.scan();
    e.preventDefault();
  } else if (e.code === 'Enter') {
    if (game.state === 'title') game.start();
    else if (game.state === 'end') game.restart();
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'KeyW') game.input.up = false;
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') game.input.down = false;
  else if (e.code === 'ArrowLeft' || e.code === 'KeyA') game.input.left = false;
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') game.input.right = false;
});

document.getElementById('tombol-mulai').addEventListener('click', () => game.start());
document.getElementById('tombol-ulang').addEventListener('click', () => game.restart());

game.boot(shot);
