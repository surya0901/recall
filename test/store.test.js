import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, reducer, streak } from '../src/store.js';

const empty = { cards: [], days: [] };
const add = (state, id, today = 100) => reducer(state, { type: 'add', id, front: ` ${id}? `, back: ` ${id}! `, today });

test('adding trims the text and makes the card due today', () => {
  const { cards } = add(empty, 'a');
  assert.equal(cards[0].front, 'a?');
  assert.equal(cards[0].back, 'a!');
  assert.equal(cards[0].due, 100);
});

test('a card with a blank side is not added', () => {
  assert.equal(reducer(empty, { type: 'add', id: 'x', front: '   ', back: 'y', today: 1 }), empty);
});

test('reviewing changes only that card and records the day once', () => {
  let state = add(add(empty, 'a'), 'b');
  state = reducer(state, { type: 'review', id: 'a', grade: 'good', today: 100 });
  state = reducer(state, { type: 'review', id: 'b', grade: 'again', today: 100 });
  assert.equal(state.cards[0].due, 101);
  assert.equal(state.cards[1].due, 100);
  assert.deepEqual(state.days, [100]);
});

test('editing keeps the schedule, and a blanked field keeps its old text', () => {
  let state = reducer(add(empty, 'a'), { type: 'review', id: 'a', grade: 'good', today: 100 });
  state = reducer(state, { type: 'edit', id: 'a', front: 'new question', back: '  ' });
  assert.equal(state.cards[0].front, 'new question');
  assert.equal(state.cards[0].back, 'a!');
  assert.equal(state.cards[0].due, 101);
});

test('removing a card leaves the others', () => {
  const state = reducer(add(add(empty, 'a'), 'b'), { type: 'remove', id: 'a' });
  assert.deepEqual(state.cards.map((c) => c.id), ['b']);
});

test('the reducer never changes the state it was given', () => {
  const before = Object.freeze({ cards: Object.freeze([Object.freeze(add(empty, 'a').cards[0])]), days: Object.freeze([]) });
  reducer(before, { type: 'review', id: 'a', grade: 'easy', today: 100 });
  reducer(before, { type: 'edit', id: 'a', front: 'x', back: 'y' });
  reducer(before, { type: 'remove', id: 'a' });
});

test('streak counts back from today, and today not done yet does not break it', () => {
  assert.equal(streak([97, 98, 99, 100], 100), 4);
  assert.equal(streak([97, 98, 99], 100), 3);
  assert.equal(streak([97, 98], 100), 0);
  assert.equal(streak([95, 99, 100], 100), 2);
  assert.equal(streak([], 100), 0);
});

test('a saved deck survives a round trip through JSON', () => {
  const state = reducer(add(empty, 'a'), { type: 'review', id: 'a', grade: 'good', today: 100 });
  assert.deepEqual(parse(JSON.stringify(state)), state);
});

test('files that are not decks are turned away', () => {
  for (const bad of ['', 'not json', 'null', '[]', '{"cards":"none"}', '{"cards":[{"id":"a","front":"q"}]}', '{"cards":[{"id":"a","front":"q","back":"a","interval":"soon","ease":2.5,"reps":0,"lapses":0,"due":1}]}']) {
    assert.equal(parse(bad), null, bad);
  }
});
