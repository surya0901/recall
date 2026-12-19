import { useEffect, useReducer, useState } from 'react';
import { dayNumber, dueCards, newCard } from './scheduler.js';
import { STORAGE_KEY, parse, reducer } from './store.js';
import { STARTER } from './starter.js';
import Study from './Study.jsx';
import Cards from './Cards.jsx';
import Stats from './Stats.jsx';

function load() {
  let saved = null;
  try {
    saved = parse(localStorage.getItem(STORAGE_KEY) ?? '');
  } catch {
    // Storage can be blocked (private mode, an embedded frame). Carry on
    // with the starter deck; it just will not be remembered.
  }
  if (saved) return saved;
  const today = dayNumber();
  return { cards: STARTER.map(([front, back], i) => newCard(`starter-${String(i).padStart(2, '0')}`, front, back, today)), days: [] };
}

// The day can change while the tab is open (left overnight, or reopened on a
// phone). Check when the tab becomes visible again and once a minute.
function useToday() {
  const [today, setToday] = useState(dayNumber);
  useEffect(() => {
    const check = () => setToday(dayNumber());
    const timer = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return today;
}

const TABS = [
  ['study', 'Study'],
  ['cards', 'Cards'],
  ['stats', 'Progress'],
];

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const [tab, setTab] = useState('study');
  const today = useToday();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Same as in load(): nothing useful to do if storage is unavailable.
    }
  }, [state]);

  const due = dueCards(state.cards, today).length;

  return (
    <div className="app">
      <header className="top">
        <h1>Recall</h1>
        <nav aria-label="Sections">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" className="tab" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
              {label}
              {id === 'study' && due > 0 && <span className="count">{due}</span>}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {tab === 'study' && <Study cards={state.cards} today={today} dispatch={dispatch} onAdd={() => setTab('cards')} />}
        {tab === 'cards' && <Cards state={state} today={today} dispatch={dispatch} />}
        {tab === 'stats' && <Stats state={state} today={today} />}
      </main>
    </div>
  );
}
