// Every tuning number and colour in one place. The play area is a fixed 1280x720
// logical layout; the page scales it to the window, so no rule below depends on
// the screen size.
export const FIELD = { width: 1280, height: 720 };

export const PALETTE = {
  backdrop: '#141821',
  panel: '#1e2433',
  panelEdge: '#2e3748',
  gold: '#f2c94c',
  goldDark: '#b98a1d',
  green: '#4ade80',
  red: '#e5534b',
  text: '#eef1f5',
  muted: '#9aa3b2',
  slot: '#2a3040',
  slotFilled: '#3a4a63',
  shopTile: '#232a3a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best bank total is kept between visits (this browser only). */
export const BEST_KEY = 'letterbank.best';
