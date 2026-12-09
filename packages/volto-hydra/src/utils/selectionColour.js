/**
 * The colour of the line Inka draws over the site: round the selected block,
 * the drop line, the add button, the resize handles. The site's own colours
 * can clash with Inka's teal, so each editor picks theirs in Preferences.
 *
 * It is kept per browser (localStorage) and applied as --inka-selection on
 * the admin's root (with --inka-selection-ink, the colour drawn on it); the
 * preview frame gets it in INITIAL_DATA and in SELECTION_COLOUR messages.
 * No colour stored means Inka's accent (tokens.css).
 */

export const SELECTION_KEY = 'inka.selectionColour';
export const SELECTION_EVENT = 'inka-selection-colour';
export const DEFAULT_SELECTION = '#2F7F73';

export const SELECTION_SWATCHES = [
  { name: 'Teal', hex: '#2F7F73' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Orange', hex: '#EA580C' },
  { name: 'Magenta', hex: '#C026D3' },
  { name: 'Black', hex: '#1B1F22' },
  { name: 'White', hex: '#FFFFFF' },
];

/** '#abc' or '#aabbcc', with or without the '#'; returns '#AABBCC' or null. */
export const normalizeHex = (value) => {
  if (typeof value !== 'string') return null;
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;
  let hex = match[1];
  if (hex.length === 3) hex = hex.replace(/./g, (c) => c + c);
  return `#${hex.toUpperCase()}`;
};

/** Dark or light, whichever reads on the colour (for the add button's +). */
export const inkOn = (hex) => {
  const value = normalizeHex(hex);
  if (!value) return '#FFFFFF';
  const channel = (i) => {
    const c = parseInt(value.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance =
    0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  return luminance > 0.45 ? '#1B1F22' : '#FFFFFF';
};

/** The colour this browser chose, or null for Inka's own. */
export const readSelectionColour = () => {
  if (typeof window === 'undefined') return null;
  try {
    return normalizeHex(window.localStorage.getItem(SELECTION_KEY));
  } catch (e) {
    return null;
  }
};

/** Draw the admin's chrome over the site in this colour (null: the accent). */
export const applySelectionColour = (hex) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const value = normalizeHex(hex);
  if (value) {
    root.style.setProperty('--inka-selection', value);
    root.style.setProperty('--inka-selection-ink', inkOn(value));
  } else {
    root.style.removeProperty('--inka-selection');
    root.style.removeProperty('--inka-selection-ink');
  }
};

/**
 * Keep and apply a colour at once, and tell the preview frame. Returns the
 * colour kept, or null when the value is not a colour (nothing changes).
 */
export const setSelectionColour = (hex) => {
  const value = normalizeHex(hex);
  if (!value) return null;
  try {
    if (value === DEFAULT_SELECTION) {
      window.localStorage.removeItem(SELECTION_KEY);
    } else {
      window.localStorage.setItem(SELECTION_KEY, value);
    }
  } catch (e) {
    // Storage refused (private mode): the colour still holds for this page.
  }
  applySelectionColour(value === DEFAULT_SELECTION ? null : value);
  window.dispatchEvent(new CustomEvent(SELECTION_EVENT, { detail: value }));
  return value;
};

/** Apply the stored colour, and follow a change made in another tab. */
export const startSelectionColour = () => {
  if (typeof window === 'undefined') return;
  applySelectionColour(readSelectionColour());
  if (window.__inkaSelectionColourStarted) return;
  window.__inkaSelectionColourStarted = true;
  window.addEventListener('storage', (event) => {
    if (event.key !== SELECTION_KEY) return;
    const value = readSelectionColour();
    applySelectionColour(value);
    window.dispatchEvent(
      new CustomEvent(SELECTION_EVENT, { detail: value || DEFAULT_SELECTION }),
    );
  });
};
