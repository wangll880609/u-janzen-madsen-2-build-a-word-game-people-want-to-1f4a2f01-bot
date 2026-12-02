// LETTERBANK economy: letters are money, words are deposits.
// A letter's shop price follows its Scrabble point value: common letters are cheap,
// rare letters cost more. A word's value is the sum of its letters' points.
// Banking a word pays word value x the streak multiplier; a wrong guess costs 10 coins
// and raises one alarm; three alarms end the game.
export const START_COINS = 100;
export const TOTAL_ROUNDS = 8;
export const WRONG_GUESS_FINE = 10;
export const MAX_ALARMS = 3;
export const HINT_FIRST_LETTER_COST = 8;
export const HINT_PART_OF_SPEECH_COST = 5;
/** Coins the bank pays at the start of each round after the first, so a careful
 * player can always afford the next word's letters. */
export const ROUND_ALLOWANCE = 20;

// Scrabble point value of each letter, the one number the whole economy hangs on.
export const LETTER_POINTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** Shop price of one letter: 2 coins per point, so E costs 2 and Q costs 20. */
export function letterPrice(letter) {
  return (LETTER_POINTS[letter] ?? 1) * 2;
}

/** Sell-back price: half the shop price, rounded down, never below 1. */
export function letterSellPrice(letter) {
  return Math.max(1, Math.floor(letterPrice(letter) / 2));
}

/** Point value of a whole word, the sum of its letters' points. */
export function wordValue(word) {
  let total = 0;
  for (const letter of word) total += LETTER_POINTS[letter] ?? 1;
  return total;
}

/** Streak multiplier: x1 until 2 in a row, then x2 at 3, x3 at 5, x4 at 7. */
export function streakMultiplier(streak) {
  if (streak >= 7) return 4;
  if (streak >= 5) return 3;
  if (streak >= 3) return 2;
  return 1;
}

/** Coins banked for a correct guess: word value times the multiplier of the new streak. */
export function bankedAmount(word, streakAfterGuess) {
  return wordValue(word) * streakMultiplier(streakAfterGuess);
}

/** Next multiplier a player is playing towards, for the HUD hint line. */
export function nextMultiplierAt(streak) {
  if (streak >= 7) return null;
  if (streak >= 5) return { at: 7, times: 4 };
  if (streak >= 3) return { at: 5, times: 3 };
  return { at: 3, times: 2 };
}
