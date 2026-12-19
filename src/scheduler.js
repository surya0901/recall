// Spaced repetition scheduling. No React and no clock in here: every function
// takes the current day as an argument, so tests can run years of reviews in
// a millisecond.
//
// The rules are SM-2, the algorithm from SuperMemo that Anki also started
// from, with Anki's four answer buttons instead of SM-2's 0 to 5 scale.
//
// A card carries three numbers:
//   interval  days between the last review and the next one
//   ease      how fast the interval grows. 2.5 means "two and a half times
//             longer each time". Hard answers lower it, easy ones raise it.
//   reps      correct answers in a row. Only used to pick the first two
//             intervals, which are fixed.

export const GRADES = ['again', 'hard', 'good', 'easy'];

export const START_EASE = 2.5;
export const MIN_EASE = 1.3; // SM-2's floor. Below this, cards come back so often they feel like punishment.
export const MAX_INTERVAL = 365;

const EASE_CHANGE = { again: -0.2, hard: -0.15, good: 0, easy: 0.15 };

/** Whole days since 1 Jan 1970 in the user's own time zone. */
export function dayNumber(date = new Date()) {
  // Subtracting the offset first makes the day roll over at local midnight,
  // not at midnight UTC (which is 7 pm in New York).
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);
}

export function newCard(id, front, back, today) {
  return { id, front, back, interval: 0, ease: START_EASE, reps: 0, lapses: 0, due: today };
}

/** The interval a grade would give, without changing the card. */
export function nextInterval(card, grade) {
  if (grade === 'again') return 0; // see it again in this session
  if (card.reps === 0) return grade === 'easy' ? 4 : 1;
  if (card.reps === 1) return grade === 'easy' ? 8 : grade === 'hard' ? 3 : 6;

  const factor = grade === 'hard' ? 1.2 : grade === 'good' ? card.ease : card.ease * 1.3;
  // At least one day longer than before, so a low ease can never leave a
  // card stuck on the same interval after rounding.
  const days = Math.max(card.interval + 1, Math.round(card.interval * factor));
  return Math.min(days, MAX_INTERVAL);
}

/** Returns the card after a review. The card passed in is not changed. */
export function review(card, grade, today) {
  if (!GRADES.includes(grade)) throw new Error(`unknown grade: ${grade}`);
  const interval = nextInterval(card, grade);
  const failed = grade === 'again';
  return {
    ...card,
    interval,
    ease: Math.max(MIN_EASE, Math.round((card.ease + EASE_CHANGE[grade]) * 100) / 100),
    reps: failed ? 0 : card.reps + 1,
    lapses: card.lapses + (failed && card.reps > 0 ? 1 : 0),
    due: today + interval,
  };
}

export const isDue = (card, today) => card.due <= today;

/** Cards to study today: most overdue first, then by id so the order is stable. */
export function dueCards(cards, today) {
  return cards.filter((c) => isDue(c, today)).sort((a, b) => a.due - b.due || a.id.localeCompare(b.id));
}

/** How many cards fall due on each of the next `days` days. Overdue cards count as today. */
export function forecast(cards, today, days = 7) {
  const counts = new Array(days).fill(0);
  for (const card of cards) {
    const offset = Math.max(0, card.due - today);
    if (offset < days) counts[offset] += 1;
  }
  return counts;
}

/** "today", "1 day", "6 days", "3 weeks", "4 months" */
export function describeInterval(days) {
  if (days <= 0) return 'today';
  if (days === 1) return '1 day';
  if (days < 21) return `${days} days`;
  if (days < 60) return `${Math.round(days / 7)} weeks`;
  return `${Math.round(days / 30)} months`;
}

/**
 * The study queue after answering its first card. "Again" sends the card to
 * the back so the others come round first; any other answer removes it.
 */
export function advance(queue, grade) {
  const [first, ...rest] = queue;
  if (first === undefined) return queue;
  return grade === 'again' ? [...rest, first] : rest;
}
