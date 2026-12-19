import test from 'node:test';
import assert from 'node:assert/strict';
import { GRADES, MAX_INTERVAL, MIN_EASE, START_EASE, advance, dayNumber, describeInterval, dueCards, forecast, newCard, nextInterval, review } from '../src/scheduler.js';

const DAY0 = 20_000;
const fresh = () => newCard('a', 'front', 'back', DAY0);

test('a new card is due the day it is made', () => {
  assert.deepEqual(dueCards([fresh()], DAY0).map((c) => c.id), ['a']);
});

test('answering "good" every time spaces reviews 1, 6, 15, 38 days apart', () => {
  let card = fresh();
  let day = DAY0;
  const gaps = [];
  for (let i = 0; i < 4; i += 1) {
    card = review(card, 'good', day);
    gaps.push(card.interval);
    day = card.due;
  }
  assert.deepEqual(gaps, [1, 6, 15, 38]); // 6 * 2.5 = 15, 15 * 2.5 = 37.5
  assert.equal(card.ease, START_EASE);
});

test('"again" brings the card back the same day and starts the ladder over', () => {
  let card = fresh();
  card = review(card, 'good', DAY0);
  card = review(card, 'good', DAY0 + 1);
  card = review(card, 'again', DAY0 + 7);
  assert.equal(card.due, DAY0 + 7);
  assert.equal(card.reps, 0);
  assert.equal(card.lapses, 1);
  assert.equal(card.ease, 2.3);
  assert.equal(review(card, 'good', DAY0 + 7).interval, 1);
});

test('missing a brand new card is not counted as a lapse', () => {
  assert.equal(review(fresh(), 'again', DAY0).lapses, 0);
});

test('ease never drops below the floor, however many times a card is missed', () => {
  let card = fresh();
  for (let i = 0; i < 30; i += 1) card = review(card, 'again', DAY0);
  assert.equal(card.ease, MIN_EASE);
});

test('ease stays a clean two decimal number after many changes', () => {
  let card = fresh();
  for (const grade of ['hard', 'easy', 'hard', 'again', 'easy', 'hard', 'hard']) card = review(card, grade, DAY0);
  assert.equal(card.ease, Math.round(card.ease * 100) / 100);
});

test('for the same card, a better answer never gives a shorter wait', () => {
  let card = fresh();
  for (let step = 0; step < 8; step += 1) {
    const waits = GRADES.map((g) => nextInterval(card, g));
    assert.deepEqual(waits, [...waits].sort((a, b) => a - b), `step ${step}: ${waits}`);
    card = review(card, 'good', card.due);
  }
});

test('a passed review always pushes the card further out than last time', () => {
  // With ease at the floor, 1.2 * a small interval can round back to itself.
  const stuck = { ...fresh(), reps: 5, interval: 2, ease: MIN_EASE };
  assert.equal(nextInterval(stuck, 'hard'), 3);
});

test('intervals stop at one year', () => {
  let card = fresh();
  for (let i = 0; i < 20; i += 1) card = review(card, 'easy', card.due);
  assert.equal(card.interval, MAX_INTERVAL);
});

test('review returns a new card and leaves the old one alone', () => {
  const card = Object.freeze(fresh());
  assert.notEqual(review(card, 'good', DAY0), card);
});

test('an unknown grade is an error, not a silent "good"', () => {
  assert.throws(() => review(fresh(), 'perfect', DAY0), /unknown grade/);
});

test('the most overdue card comes first, ties broken by id', () => {
  const cards = [
    { ...newCard('c', '', '', DAY0), due: DAY0 },
    { ...newCard('b', '', '', DAY0), due: DAY0 - 3 },
    { ...newCard('a', '', '', DAY0), due: DAY0 },
    { ...newCard('z', '', '', DAY0), due: DAY0 + 1 },
  ];
  assert.deepEqual(dueCards(cards, DAY0).map((c) => c.id), ['b', 'a', 'c']);
});

test('forecast counts overdue cards as today and ignores ones past the window', () => {
  const at = (due) => ({ ...fresh(), due });
  assert.deepEqual(forecast([at(DAY0 - 5), at(DAY0), at(DAY0 + 2), at(DAY0 + 6), at(DAY0 + 7)], DAY0, 7), [2, 0, 1, 0, 0, 0, 1]);
});

test('"again" sends a card to the back of the queue, anything else removes it', () => {
  assert.deepEqual(advance(['a', 'b', 'c'], 'again'), ['b', 'c', 'a']);
  assert.deepEqual(advance(['a', 'b', 'c'], 'good'), ['b', 'c']);
  assert.deepEqual(advance(['a'], 'again'), ['a']);
  assert.deepEqual(advance([], 'good'), []);
});

test('the day changes at local midnight, not at midnight UTC', () => {
  // Date built from local parts, so this holds in whatever zone the test runs.
  const lateEvening = new Date(2026, 11, 19, 23, 59);
  const justAfterMidnight = new Date(2026, 11, 20, 0, 1);
  assert.equal(dayNumber(justAfterMidnight) - dayNumber(lateEvening), 1);
  assert.equal(dayNumber(new Date(2026, 11, 19, 0, 1)), dayNumber(lateEvening));
});

test('intervals read naturally', () => {
  assert.deepEqual([0, 1, 6, 28, 90].map(describeInterval), ['today', '1 day', '6 days', '4 weeks', '3 months']);
});
