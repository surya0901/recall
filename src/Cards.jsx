import { useRef, useState } from 'react';
import { describeInterval } from './scheduler.js';
import { parse } from './store.js';

function when(card, today) {
  const days = card.due - today;
  if (days <= 0) return 'due now';
  return `in ${describeInterval(days)}`;
}

function Row({ card, today, dispatch }) {
  const [editing, setEditing] = useState(false);
  const [front, setFront] = useState(card.front);
  const [back, setBack] = useState(card.back);

  if (!editing) {
    return (
      <li className="row">
        <div>
          <p className="q">{card.front}</p>
          <p className="a">{card.back}</p>
        </div>
        <div className="meta">
          <span>{when(card, today)}</span>
          <button type="button" className="link" onClick={() => setEditing(true)}>
            Edit
          </button>
        </div>
      </li>
    );
  }

  function save(event) {
    event.preventDefault();
    dispatch({ type: 'edit', id: card.id, front, back });
    setEditing(false);
  }

  return (
    <li className="row editing">
      <form onSubmit={save}>
        <label>
          Question
          <textarea value={front} onChange={(e) => setFront(e.target.value)} rows={2} required />
        </label>
        <label>
          Answer
          <textarea value={back} onChange={(e) => setBack(e.target.value)} rows={3} required />
        </label>
        <div className="actions">
          <button type="submit" className="primary">
            Save
          </button>
          <button type="button" className="link" onClick={() => setEditing(false)}>
            Cancel
          </button>
          <button type="button" className="link danger" onClick={() => dispatch({ type: 'remove', id: card.id })}>
            Delete card
          </button>
        </div>
      </form>
    </li>
  );
}

export default function Cards({ state, today, dispatch }) {
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [pending, setPending] = useState(null); // an imported deck waiting for a yes
  const [note, setNote] = useState('');
  const frontRef = useRef(null);

  function add(event) {
    event.preventDefault();
    if (!front.trim() || !back.trim()) return;
    dispatch({ type: 'add', id: crypto.randomUUID(), front, back, today });
    setFront('');
    setBack('');
    frontRef.current?.focus(); // ready for the next card without reaching for the mouse
  }

  function exportDeck() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'recall-deck.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importDeck(event) {
    const file = event.target.files[0];
    event.target.value = ''; // so picking the same file twice still fires a change
    if (!file) return;
    const deck = parse(await file.text());
    setPending(deck);
    setNote(deck ? '' : 'That file is not a Recall deck.');
  }

  return (
    <section className="cards">
      <form className="add" onSubmit={add}>
        <h2>New card</h2>
        <label>
          Question
          <textarea ref={frontRef} value={front} onChange={(e) => setFront(e.target.value)} rows={2} required />
        </label>
        <label>
          Answer
          <textarea value={back} onChange={(e) => setBack(e.target.value)} rows={3} required />
        </label>
        <button type="submit" className="primary">
          Add card
        </button>
      </form>

      <div className="listhead">
        <h2>
          {state.cards.length} {state.cards.length === 1 ? 'card' : 'cards'}
        </h2>
        <div className="io">
          <button type="button" className="link" onClick={exportDeck}>
            Export
          </button>
          <label className="link filepick">
            Import
            <input type="file" accept="application/json,.json" onChange={importDeck} />
          </label>
        </div>
      </div>

      {pending && (
        <p className="confirm" role="alert">
          Replace your {state.cards.length} cards with the {pending.cards.length} in this file?{' '}
          <button
            type="button"
            className="link danger"
            onClick={() => {
              dispatch({ type: 'replace', state: pending });
              setPending(null);
            }}
          >
            Replace
          </button>{' '}
          <button type="button" className="link" onClick={() => setPending(null)}>
            Keep mine
          </button>
        </p>
      )}
      {note && (
        <p className="confirm" role="alert">
          {note}
        </p>
      )}

      <ul className="list">
        {state.cards.map((card) => (
          <Row key={card.id} card={card} today={today} dispatch={dispatch} />
        ))}
      </ul>
    </section>
  );
}
