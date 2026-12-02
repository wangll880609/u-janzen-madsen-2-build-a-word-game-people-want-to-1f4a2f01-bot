// Drawing only: the game state in, DOM updates out. It builds the letter shop once
// and repaints the HUD, the clue, the word slots, the hints and the feedback on every
// state change, so the screen always shows the wallet, the prices and the rules.
import { LETTER_POINTS, letterPrice, nextMultiplierAt, streakMultiplier, wordValue } from './bank.js';
import { MAX_ALARMS, TOTAL_ROUNDS } from './bank.js';
import { SCREEN_END, SCREEN_HOWTO, SCREEN_PLAY } from './state.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function createRenderer(game) {
  const $ = (id) => document.getElementById(id);
  const walletEl = $('wallet');
  const bankEl = $('bank');
  const streakEl = $('streak');
  const streakNoteEl = $('streak-note');
  const alarmsEl = $('alarms');
  const roundLabelEl = $('round-label');
  const clueEl = $('clue');
  const hintlineEl = $('hintline');
  const slotsEl = $('slots');
  const feedbackEl = $('feedback');
  const wordValueEl = $('wordvalue');
  const shopEl = $('shop');
  const guessBtn = $('btn-guess');
  const clearBtn = $('btn-clear');
  const hintFirstBtn = $('btn-hint-first');
  const hintPosBtn = $('btn-hint-pos');
  const howtoOverlay = $('overlay-howto');
  const endOverlay = $('overlay-end');

  // Build the 26 shop tiles once: letter, price and point value on each.
  const tiles = {};
  for (const letter of ALPHABET) {
    const tile = document.createElement('button');
    tile.className = 'tile';
    tile.dataset.letter = letter;
    tile.innerHTML = `<span class="letter">${letter}</span><span class="price">${letterPrice(letter)} coins</span><span class="pts">${LETTER_POINTS[letter]} pt${LETTER_POINTS[letter] > 1 ? 's' : ''}</span>`;
    tile.addEventListener('click', () => game.buyLetter(letter));
    shopEl.appendChild(tile);
    tiles[letter] = tile;
  }

  /** Paint the whole screen from the current state. */
  function draw() {
    const s = game.state;
    walletEl.textContent = s.coins;
    bankEl.textContent = s.bank;
    streakEl.textContent = streakMultiplier(s.streak);
    const next = nextMultiplierAt(s.streak);
    streakNoteEl.textContent = s.streak > 0
      ? `(${s.streak} in a row${next ? `, ${next.at - s.streak} more for x${next.times}` : ', maxed!'})`
      : '';
    alarmsEl.textContent = '\u25CF'.repeat(s.alarms) + '\u25CB'.repeat(MAX_ALARMS - s.alarms);

    howtoOverlay.hidden = s.screen !== SCREEN_HOWTO;
    endOverlay.hidden = s.screen !== SCREEN_END;
    const playing = s.screen === SCREEN_PLAY;

    if (playing) {
      const entry = game.target();
      roundLabelEl.textContent = `Round ${s.roundIndex + 1} of ${TOTAL_ROUNDS} — ${entry.word.length} letters`;
      clueEl.innerHTML = `${entry.clue} <span class="len">(${entry.word.length} letters)</span>`;
      hintlineEl.textContent = s.hints.firstLetter
        ? `First letter: ${entry.word[0]}`
        : s.hints.partOfSpeech ? `It is a ${entry.pos}.` : '';
      hintFirstBtn.disabled = s.hints.firstLetter;
      hintPosBtn.disabled = s.hints.partOfSpeech;
    }

    // Word slots: filled letters, the hinted first letter in green, empty slots blank.
    slotsEl.innerHTML = '';
    if (playing) {
      const entry = game.target();
      s.slots.forEach((letter, index) => {
        const slot = document.createElement('div');
        slot.className = 'slot' + (letter ? ' filled' : '');
        if (letter) slot.textContent = letter;
        else if (index === 0 && s.hints.firstLetter) {
          slot.textContent = entry.word[0];
          slot.classList.add('hint');
        }
        slot.title = letter ? `Click to sell ${letter} back` : 'Empty slot';
        slot.addEventListener('click', () => game.sellSlot(index));
        slotsEl.appendChild(slot);
      });
      const filled = s.slots.filter(Boolean).join('');
      wordValueEl.textContent = filled
        ? `Letters in slots: ${filled} — worth ${wordValue(filled)} points so far.`
        : '';
    } else {
      wordValueEl.textContent = '';
    }

    // Shop tiles are affordable only while playing and while a slot is free.
    const slotFree = playing && s.slots.includes('');
    for (const letter of ALPHABET) {
      tiles[letter].disabled = !slotFree || s.coins < letterPrice(letter);
    }
    guessBtn.disabled = !playing || s.slots.includes('');
    clearBtn.disabled = !playing || s.bought.length === 0;

    feedbackEl.textContent = s.feedback;
    feedbackEl.className = 'feedback' + (s.feedbackKind ? ` ${s.feedbackKind}` : '');

    if (s.screen === SCREEN_END) {
      $('end-title').textContent = s.alarms >= MAX_ALARMS ? 'VAULT SEALED!' : 'BANK CLOSED';
      $('end-reason').textContent = s.overReason;
      $('end-bank').textContent = `${s.bank} coins banked`;
      $('end-list').innerHTML = s.bankedWords.length
        ? 'Words banked: ' + s.bankedWords.map((w) => `<b>${w.word}</b> +${w.amount}`).join(' &middot; ')
        : 'No words banked this time.';
      $('end-best').innerHTML = s.bestWord
        ? `Best word: <b>${s.bestWord.word}</b> — +${s.bestWord.amount} coins`
        : 'Best word: none yet — play again and bank one!';
    }
  }

  return { draw, guessBtn, clearBtn, hintFirstBtn, hintPosBtn };
}
