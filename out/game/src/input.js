// Keyboard and pointer input. Letter keys buy from the shop, Enter banks the word,
// Backspace sells the last bought letter back, and the on-screen buttons are wired
// in main.js. One-shot presses are queued as flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_START = 2;

export function createInput() {
  let actions = 0;
  let lastLetter = '';

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Enter' || event.code === 'Space') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'Backspace') {
      lastLetter = '\b';
      event.preventDefault();
    } else if (/^Key[A-Z]$/.test(event.code)) {
      lastLetter = event.code.slice(3);
    }
  });

  return {
    /** The letter key pressed since the last call, '\b' for Backspace, or ''. */
    takeLetter() {
      const letter = lastLetter;
      lastLetter = '';
      return letter;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
