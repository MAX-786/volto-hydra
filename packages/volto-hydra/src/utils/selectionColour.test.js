// @vitest-environment jsdom
/**
 * The selection colour is the editor's, per browser: a bad value never lands,
 * the default is kept as "nothing chosen", and the root carries the colour
 * with a readable ink for what is drawn on it.
 */
import { describe, test, expect, beforeEach } from 'vitest';
import {
  applySelectionColour,
  DEFAULT_SELECTION,
  inkOn,
  normalizeHex,
  readSelectionColour,
  SELECTION_EVENT,
  SELECTION_KEY,
  setSelectionColour,
} from './selectionColour';

const rootVar = (name) =>
  document.documentElement.style.getPropertyValue(name);

// The suite's setup replaces localStorage with a stub; this one keeps values.
const memoryStorage = () => {
  const values = new Map();
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
    clear: () => values.clear(),
  };
};

beforeEach(() => {
  Object.defineProperty(window, 'localStorage', {
    value: memoryStorage(),
    configurable: true,
  });
  applySelectionColour(null);
});

describe('normalizeHex', () => {
  test('takes three or six digits, with or without #', () => {
    expect(normalizeHex('#ea580c')).toBe('#EA580C');
    expect(normalizeHex('ea580c')).toBe('#EA580C');
    expect(normalizeHex('#fff')).toBe('#FFFFFF');
    expect(normalizeHex(' #2563eb ')).toBe('#2563EB');
  });

  test('refuses what is not a colour', () => {
    for (const bad of ['', '#12', '#12345', '#gggggg', 'red', null, 42]) {
      expect(normalizeHex(bad)).toBeNull();
    }
  });
});

test('ink is dark on light colours and light on dark ones', () => {
  expect(inkOn('#FFFFFF')).toBe('#1B1F22');
  expect(inkOn('#1B1F22')).toBe('#FFFFFF');
  expect(inkOn('#2F7F73')).toBe('#FFFFFF');
});

describe('setSelectionColour', () => {
  test('keeps the colour, sets it on the root, and says so', () => {
    const heard = [];
    const listen = (event) => heard.push(event.detail);
    window.addEventListener(SELECTION_EVENT, listen);
    expect(setSelectionColour('#c026d3')).toBe('#C026D3');
    window.removeEventListener(SELECTION_EVENT, listen);

    expect(window.localStorage.getItem(SELECTION_KEY)).toBe('#C026D3');
    expect(readSelectionColour()).toBe('#C026D3');
    expect(rootVar('--inka-selection')).toBe('#C026D3');
    expect(rootVar('--inka-selection-ink')).toBe('#FFFFFF');
    expect(heard).toEqual(['#C026D3']);
  });

  test('the default is nothing chosen: the accent comes back', () => {
    setSelectionColour('#2563EB');
    setSelectionColour(DEFAULT_SELECTION);
    expect(window.localStorage.getItem(SELECTION_KEY)).toBeNull();
    expect(rootVar('--inka-selection')).toBe('');
  });

  test('a value that is not a colour changes nothing', () => {
    setSelectionColour('#EA580C');
    expect(setSelectionColour('#zzz')).toBeNull();
    expect(readSelectionColour()).toBe('#EA580C');
    expect(rootVar('--inka-selection')).toBe('#EA580C');
  });

  test('a stored value that is not a colour reads as nothing chosen', () => {
    window.localStorage.setItem(SELECTION_KEY, 'purple');
    expect(readSelectionColour()).toBeNull();
  });
});
