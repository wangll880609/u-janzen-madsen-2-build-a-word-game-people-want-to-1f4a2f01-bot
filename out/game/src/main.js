// Boot and the one loop: the game is DOM-driven, so there is no animation frame —
// every action (a click, a key, a shot staged) repaints the screen at once.
// The game moves between three screens: how-to, play and end.
//
// ?seed=N fixes the round order. ?shot=start|play|end (with &seed=N) stages that scene
// instead of the how-to screen and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createGame, SCREEN_END, SCREEN_HOWTO, SCREEN_PLAY } from './state.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(createRandom(seed));
const renderer = createRenderer(game);
const input = createInput();
const status = document.getElementById('status');

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best total then lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

let best = readBest();

/** Repaint, then save the best bank total when a game ends. */
function repaint() {
  renderer.draw();
  if (game.state.screen === SCREEN_END && game.state.bank > best) {
    best = game.state.bank;
    saveBest(best);
  }
}

function startGame() {
  game.startGame();
  announce(`Playing. Round 1 of 8. You have ${game.state.coins} coins.`);
  repaint();
}

function bankTheWord() {
  const result = game.guess();
  if (result === 'banked') announce(game.state.feedback);
  else if (result === 'wrong') announce(game.state.feedback);
  else if (result === 'over') announce(`Game over. Banked ${game.state.bank} coins.`);
  else announce(game.state.feedback);
  repaint();
}

function sellLastLetter() {
  const filled = [];
  game.state.slots.forEach((letter, index) => { if (letter) filled.push(index); });
  if (filled.length === 0) return;
  game.sellSlot(filled[filled.length - 1]);
  repaint();
}

// On-screen buttons.
document.getElementById('btn-start').addEventListener('click', startGame);
document.getElementById('btn-again').addEventListener('click', startGame);
renderer.guessBtn.addEventListener('click', bankTheWord);
renderer.clearBtn.addEventListener('click', () => { game.clearSlots(); repaint(); });
renderer.hintFirstBtn.addEventListener('click', () => { game.buyHint('first'); repaint(); });
renderer.hintPosBtn.addEventListener('click', () => { game.buyHint('pos'); repaint(); });
// Clicking a shop tile or a word slot repaints through a MutationObserver-free hook:
// the state changes, then this listener (registered after the tile's own) repaints.
document.getElementById('shop').addEventListener('click', () => repaint());
document.getElementById('slots').addEventListener('click', () => repaint());

// Keyboard: letters buy, Enter banks (or starts / restarts), Backspace sells back.
function pollInput() {
  const letter = input.takeLetter();
  if (letter === '\b') sellLastLetter();
  else if (letter) {
    if (game.state.screen === SCREEN_PLAY && game.buyLetter(letter)) repaint();
  }
  const actions = input.takeActions();
  if (actions & ACTION_CONFIRM) {
    if (game.state.screen === SCREEN_HOWTO || game.state.screen === SCREEN_END) startGame();
    else if (game.state.screen === SCREEN_PLAY) bankTheWord();
  }
}
window.addEventListener('keydown', pollInput);

if (shot) {
  // Screenshot mode: stage the scene, paint it, and signal readiness.
  stageShot(shot, game);
  repaint();
  announce(game.state.feedback);
  requestAnimationFrame(() => { window.__shotReady = true; });
} else {
  game.state.screen = SCREEN_HOWTO;
  repaint();
}
