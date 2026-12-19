import { dueCards, forecast } from './scheduler.js';
import { streak } from './store.js';

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Stats({ state, today }) {
  const counts = forecast(state.cards, today, 7);
  const peak = Math.max(1, ...counts);
  const run = streak(state.days, today);
  // "Known well" is Anki's line for a mature card: three weeks or more between reviews.
  const mature = state.cards.filter((c) => c.interval >= 21).length;
  // Day 0 of the epoch was a Thursday, so day n falls on weekday (n + 4) % 7.
  const weekday = (n) => DAY[(((today + n + 4) % 7) + 7) % 7];

  const tiles = [
    [dueCards(state.cards, today).length, 'due today'],
    [run, run === 1 ? 'day in a row' : 'days in a row'],
    [mature, 'known well'],
    [state.cards.length, 'cards in all'],
  ];

  return (
    <section className="stats">
      <dl className="tiles">
        {tiles.map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <h2>Coming up this week</h2>
      <ol className="bars" aria-label="Cards due on each of the next seven days">
        {counts.map((n, i) => (
          <li key={i}>
            <span className="n">{n}</span>
            <span className="bar" style={{ height: `${(n / peak) * 100}%` }} />
            <span className="d">{i === 0 ? 'Today' : weekday(i)}</span>
          </li>
        ))}
      </ol>
      <p className="hint">Cards you find easy move further out each time. Ones you miss come back the same day.</p>
    </section>
  );
}
