// The screenshot scenes behind ?shot=start|play|end. Each one plays the real game
// forward through its own actions (buying letters, guessing words), so the frame is
// what a short game really looks like and the same seed always gives the same frame.
//   start: the how-to screen, rules and controls all on screen.
//   play:  round 3 in progress — two words already banked, VAULT half filled,
//           wallet 98, bank 16, streak 2, the last banked message still showing.
//   end:   all 8 rounds played out — bank total 170, best word PROFIT +44.
import { SCREEN_END, SCREEN_HOWTO, SCREEN_PLAY } from './state.js';

/** Buy every letter of the current word, then guess it. */
function playRoundClean(game) {
  const word = game.target().word;
  for (const letter of word) game.buyLetter(letter);
  game.guess();
}

/**
 * Set the game to the named scene and return the screen to draw over it.
 * Any other name is the how-to screen.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    game.startGame();
    playRoundClean(game); // COIN banked +6
    playRoundClean(game); // BANK banked +10
    game.buyLetter('V');
    game.buyLetter('A');
    game.state.feedback = '+10 banked! BANK was worth 10 x1.';
    game.state.feedbackKind = 'good';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    game.startGame();
    for (let round = 0; round < 8; round += 1) playRoundClean(game);
    return { screen: SCREEN_END };
  }
  game.state.screen = SCREEN_HOWTO;
  return { screen: SCREEN_HOWTO };
}
