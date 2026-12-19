import { useEffect, useState } from 'react';
import { GRADES, advance, describeInterval, dueCards, nextInterval } from './scheduler.js';

const LABEL = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' };

export default function Study({ cards, today, dispatch, onAdd }) {
  // The queue is fixed when a session starts. Working it out again from the
  // cards after every answer would put a card marked "again" straight back
  // on top, since it is still the most overdue one.
  const [queue, setQueue] = useState(() => dueCards(cards, today).map((c) => c.id));
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState(0);

  // A new day, or cards added in the other tab: pick up anything newly due.
  useEffect(() => {
    setQueue((q) => {
      const due = dueCards(cards, today).map((c) => c.id);
      const kept = q.filter((id) => due.includes(id));
      const added = due.filter((id) => !q.includes(id));
      return added.length || kept.length !== q.length ? [...kept, ...added] : q;
    });
  }, [cards, today]);

  const card = cards.find((c) => c.id === queue[0]);

  function answer(grade) {
    if (!card || !shown) return;
    dispatch({ type: 'review', id: card.id, grade, today });
    setQueue((q) => advance(q, grade));
    setShown(false);
    if (grade !== 'again') setDone((n) => n + 1);
  }

  useEffect(() => {
    function onKey(event) {
      if (event.target.closest('input, textarea') || event.metaKey || event.ctrlKey) return;
      if (event.key === ' ' || event.key === 'Enter') {
        if (event.target.closest('button')) return; // let a focused button do its own thing
        event.preventDefault();
        setShown(true);
      }
      const grade = GRADES[Number(event.key) - 1];
      if (grade) answer(grade);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!card) {
    return (
      <section className="empty">
        <h2>{cards.length === 0 ? 'No cards yet' : 'Done for today'}</h2>
        <p>
          {cards.length === 0
            ? 'Add a few cards and they will show up here.'
            : done > 0
              ? `${done} ${done === 1 ? 'card' : 'cards'} reviewed. The next ones come back when you are about to forget them.`
              : 'Nothing is due. Come back tomorrow, or add new cards.'}
        </p>
        <button type="button" className="primary" onClick={onAdd}>
          Add cards
        </button>
      </section>
    );
  }

  return (
    <section className="study">
      <p className="left" aria-live="polite">
        {queue.length} left
      </p>
      <article className="card">
        <p className="front">{card.front}</p>
        {shown && (
          <>
            <hr />
            <p className="back">{card.back}</p>
          </>
        )}
      </article>
      {shown ? (
        <div className="grades" role="group" aria-label="How well did you know it?">
          {GRADES.map((grade, i) => (
            <button key={grade} type="button" className={`grade ${grade}`} onClick={() => answer(grade)}>
              <span>{LABEL[grade]}</span>
              <small>{grade === 'again' ? 'soon' : describeInterval(nextInterval(card, grade))}</small>
              <kbd aria-hidden="true">{i + 1}</kbd>
            </button>
          ))}
        </div>
      ) : (
        <button type="button" className="primary wide" onClick={() => setShown(true)}>
          Show answer
        </button>
      )}
    </section>
  );
}
