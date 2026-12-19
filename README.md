# Recall

**[Live demo](https://surya0901.github.io/recall/)**

Flashcards that decide for themselves when to come back. Cards you know well move weeks out. Cards you miss return the same day. Built with React and Vite.

![Three screens: a question, its answer with four grading buttons, and the progress view](docs/screens.png)

```
npm install
npm run dev
npm test
```

Space shows the answer, keys 1 to 4 grade it. The deck is saved in the browser and can be exported and imported as a JSON file.

The [Codédex tutorial](https://www.codedex.io/projects/create-a-react-app-with-vite) this started from sets up an empty React app with Vite and stops there. This is something built on that setup.

## How the scheduling works

It is SM-2, the algorithm SuperMemo published in the late 1980s and Anki started from. Each card keeps three numbers:

| | |
|---|---|
| **interval** | days until the next review |
| **ease** | how fast the interval grows, starting at 2.5 |
| **reps** | correct answers in a row |

After each review:

- **Again** sends the card back into today's session and resets it to the start. Ease drops by 0.2.
- **Hard** multiplies the interval by 1.2. Ease drops by 0.15.
- **Good** multiplies the interval by the ease.
- **Easy** multiplies it by the ease and then by 1.3. Ease rises by 0.15.

The first two intervals are fixed at 1 day and 6 days. Answering Good every time gives gaps of 1, 6, 15 and 38 days. There is a test for exactly that sequence.

Three edge cases the plain formula gets wrong, each with a test:

- **Ease has a floor of 1.3.** Without one, a card missed many times comes back so often it never gets a chance to stick.
- **A passed card always moves at least one day further out.** At low ease, `2 days × 1.2` rounds back to 2 and the card would be stuck on the same interval for good.
- **Intervals stop at a year.**

## How the code is laid out

```
src/scheduler.js   the algorithm. Plain functions, no React, no clock.
src/store.js       a reducer for add, edit, delete, review, plus load and save checks
src/App.jsx        owns the state, saves it, picks the screen
src/Study.jsx      one card at a time
src/Cards.jsx      add, edit, delete, import, export
src/Stats.jsx      streak and the week ahead
test/              25 tests, run in Node with no browser
```

Decisions worth knowing about:

**The scheduler never asks what day it is.** Every function takes `today` as an argument. That is why the tests can simulate months of reviews instantly, and why there is no mocking of `Date` anywhere.

**Days are counted in the user's time zone.** A day is a whole number: days since 1970, local time. Counting in UTC would roll the day over at 7 pm in New York, and cards would show up as due before the evening was over.

**State lives in one reducer.** Components send actions like `{ type: 'review', id, grade, today }` and never change cards themselves. The reducer is a pure function, so it is tested the same way as the scheduler. `useReducer` was enough. There is no state library.

**The study queue is fixed when a session starts.** The obvious approach is to recompute "what is due" after every answer. But a card marked Again is still the most overdue card, so it would come straight back as the very next card. Instead the session holds a list of ids, and Again moves the card to the back of it.

**The day can change while the tab is open.** A small hook rechecks the date when the tab becomes visible again, so a phone left overnight shows the new day's cards without a reload.

**Imported files are checked before they replace anything.** Every card must have the right fields with the right types, or the file is turned away. Replacing a deck asks first.

## Limits

- One deck, stored in this browser only. Clearing site data deletes it. Export is the backup.
- SM-2 is simple and decades old. Anki's current default (FSRS) predicts forgetting from your own review history and schedules more accurately.
- "Again" restarts the card from a 1 day interval. Anki softens that with a relearning step.
