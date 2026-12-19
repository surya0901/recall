// All state changes go through this reducer. It is a pure function of
// (state, action), so the same tests that cover the scheduler can cover
// adding, editing, deleting and reviewing without a browser.
import { newCard, review } from './scheduler.js';

export const STORAGE_KEY = 'recall.v1';

export function reducer(state, action) {
  switch (action.type) {
    case 'add': {
      const front = action.front.trim();
      const back = action.back.trim();
      if (!front || !back) return state;
      return { ...state, cards: [...state.cards, newCard(action.id, front, back, action.today)] };
    }
    case 'edit':
      return {
        ...state,
        cards: state.cards.map((c) => (c.id === action.id ? { ...c, front: action.front.trim() || c.front, back: action.back.trim() || c.back } : c)),
      };
    case 'remove':
      return { ...state, cards: state.cards.filter((c) => c.id !== action.id) };
    case 'review':
      return {
        ...state,
        cards: state.cards.map((c) => (c.id === action.id ? review(c, action.grade, action.today) : c)),
        // One entry per day reviewed, for the streak. A Set would be the
        // natural type but it does not survive JSON.
        days: state.days.includes(action.today) ? state.days : [...state.days, action.today],
      };
    case 'replace':
      return action.state;
    default:
      return state;
  }
}

/** Days in a row with at least one review, ending today or yesterday. */
export function streak(days, today) {
  const seen = new Set(days);
  let day = seen.has(today) ? today : today - 1; // today not done yet does not break a streak
  let count = 0;
  while (seen.has(day)) {
    count += 1;
    day -= 1;
  }
  return count;
}

const isCard = (c) =>
  c && typeof c.id === 'string' && typeof c.front === 'string' && typeof c.back === 'string' &&
  [c.interval, c.ease, c.reps, c.lapses, c.due].every(Number.isFinite);

/** Turns saved or imported JSON back into state. Returns null if it is not a deck. */
export function parse(text) {
  try {
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.cards) || !data.cards.every(isCard)) return null;
    const days = Array.isArray(data.days) ? data.days.filter(Number.isInteger) : [];
    return { cards: data.cards, days };
  } catch {
    return null;
  }
}
