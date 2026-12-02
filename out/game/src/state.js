// LETTERBANK game state: rounds, wallet, word slots, streak, alarms and the bank.
// No drawing and no browser in here: the renderer paints this state, the input layer
// calls these actions, and shots.js drives them for the screenshot scenes.
import {
  HINT_FIRST_LETTER_COST,
  HINT_PART_OF_SPEECH_COST,
  MAX_ALARMS,
  ROUND_ALLOWANCE,
  START_COINS,
  TOTAL_ROUNDS,
  WRONG_GUESS_FINE,
  bankedAmount,
  letterPrice,
  letterSellPrice,
  streakMultiplier,
  wordValue,
} from './bank.js';
import { DEMO_ROUNDS, WORDS, findWord } from './words.js';
import { shuffled } from './random.js';

export const SCREEN_HOWTO = 'howto';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

/**
 * Build a fresh game. `random` orders the rounds; with seed 1 the first eight rounds
 * are the fixed demo words, so screenshots are deterministic.
 */
export function createGame(random) {
  const order = shuffled(WORDS, random);
  const rounds = [];
  for (let i = 0; i < TOTAL_ROUNDS; i += 1) {
    const demo = findWord(DEMO_ROUNDS[i]);
    rounds.push(demo && i < DEMO_ROUNDS.length ? demo : order[i]);
  }
  const state = {
    screen: SCREEN_HOWTO,
    roundIndex: 0,
    rounds,
    coins: START_COINS,
    bank: 0,
    streak: 0,
    alarms: 0,
    slots: [], // one entry per letter of the target word: '' or the bought letter
    bought: [], // letters bought this round, in slot order
    hints: { firstLetter: false, partOfSpeech: false },
    feedback: '',
    feedbackKind: '',
    bankedWords: [], // { word, value, multiplier, amount }
    bestWord: null, // { word, amount }
    overReason: '',
  };

  function target() {
    return state.rounds[state.roundIndex];
  }

  function startRound() {
    const entry = target();
    state.slots = new Array(entry.word.length).fill('');
    state.bought = [];
    state.hints = { firstLetter: false, partOfSpeech: false };
    if (state.roundIndex > 0) state.coins += ROUND_ALLOWANCE;
    state.feedback = `Round ${state.roundIndex + 1} of ${TOTAL_ROUNDS} — buy letters, spell the word, bank it!`;
    state.feedbackKind = '';
  }

  function startGame() {
    state.screen = SCREEN_PLAY;
    state.roundIndex = 0;
    state.coins = START_COINS;
    state.bank = 0;
    state.streak = 0;
    state.alarms = 0;
    state.bankedWords = [];
    state.bestWord = null;
    state.overReason = '';
    startRound();
  }

  /** Buy a letter from the shop into the first empty slot. Returns false when broke or full. */
  function buyLetter(letter) {
    const price = letterPrice(letter);
    const slot = state.slots.indexOf('');
    if (slot === -1 || state.coins < price) return false;
    state.coins -= price;
    state.slots[slot] = letter;
    state.bought.push(letter);
    state.feedback = `Bought ${letter} for ${price} coins.`;
    state.feedbackKind = '';
    return true;
  }

  /** Sell a filled slot's letter back at half price. Returns false when the slot is empty. */
  function sellSlot(index) {
    const letter = state.slots[index];
    if (!letter) return false;
    state.coins += letterSellPrice(letter);
    state.slots[index] = '';
    state.bought.splice(state.bought.indexOf(letter), 1);
    state.feedback = `Sold ${letter} back for ${letterSellPrice(letter)} coins (half price).`;
    state.feedbackKind = '';
    return true;
  }

  /** Buy a hint: 'first' reveals the first letter, 'pos' reveals the part of speech. */
  function buyHint(kind) {
    if (kind === 'first') {
      if (state.hints.firstLetter || state.coins < HINT_FIRST_LETTER_COST) return false;
      state.coins -= HINT_FIRST_LETTER_COST;
      state.hints.firstLetter = true;
      state.feedback = `Hint: the word starts with ${target().word[0]}.`;
      state.feedbackKind = '';
      return true;
    }
    if (state.hints.partOfSpeech || state.coins < HINT_PART_OF_SPEECH_COST) return false;
    state.coins -= HINT_PART_OF_SPEECH_COST;
    state.hints.partOfSpeech = true;
    state.feedback = `Hint: it is a ${target().pos}.`;
    state.feedbackKind = '';
    return true;
  }

  /** Clear the slots and refund every bought letter at half price. */
  function clearSlots() {
    let refund = 0;
    for (const letter of state.bought) refund += letterSellPrice(letter);
    state.coins += refund;
    startRoundKeepFeedback(`Cleared — sold all letters back for ${refund} coins.`);
    return refund;
  }

  function startRoundKeepFeedback(message) {
    const entry = target();
    state.slots = new Array(entry.word.length).fill('');
    state.bought = [];
    state.feedback = message;
    state.feedbackKind = '';
  }

  /** Guess the word in the slots. Returns 'banked', 'wrong', 'over' or 'incomplete'. */
  function guess() {
    if (state.slots.includes('')) {
      state.feedback = 'Fill every slot first — buy the missing letters.';
      state.feedbackKind = 'bad';
      return 'incomplete';
    }
    const guessWord = state.slots.join('');
    const entry = target();
    if (guessWord !== entry.word) {
      state.coins = Math.max(0, state.coins - WRONG_GUESS_FINE);
      state.streak = 0;
      state.alarms += 1;
      state.feedback = `Wrong — alarm ${state.alarms}/${MAX_ALARMS}. The word was not ${guessWord}.`;
      state.feedbackKind = 'bad';
      if (state.alarms >= MAX_ALARMS) {
        state.overReason = 'Three alarms — the bank vault sealed shut.';
        state.screen = SCREEN_END;
        return 'over';
      }
      startRoundKeepFeedback(state.feedback);
      return 'wrong';
    }
    const newStreak = state.streak + 1;
    const amount = bankedAmount(entry.word, newStreak);
    state.streak = newStreak;
    state.bank += amount;
    const record = { word: entry.word, value: wordValue(entry.word), multiplier: streakMultiplier(newStreak), amount };
    state.bankedWords.push(record);
    if (!state.bestWord || amount > state.bestWord.amount) state.bestWord = record;
    const bankedMessage = `+${amount} banked! ${entry.word} was worth ${record.value} x${record.multiplier}.`;
    state.feedback = bankedMessage;
    state.feedbackKind = 'good';
    if (state.roundIndex + 1 >= TOTAL_ROUNDS) {
      state.overReason = 'All 8 rounds played — the bank is closed for the day.';
      state.screen = SCREEN_END;
      return 'over';
    }
    state.roundIndex += 1;
    startRound();
    // Keep the banked message visible into the next round; the new round's own
    // allowance is already in the wallet.
    state.feedback = bankedMessage;
    state.feedbackKind = 'good';
    return 'banked';
  }

  return {
    state,
    target,
    startGame,
    buyLetter,
    sellSlot,
    buyHint,
    clearSlots,
    guess,
  };
}
