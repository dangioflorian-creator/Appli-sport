import { useState } from 'preact/hooks';

type Tab = 'home' | 'templates' | 'settings';
const TABS: { id: Tab; label: string }[] = [
  { id: 'home', label: 'Démarrer' },
  { id: 'templates', label: 'Séances' },
  { id: 'settings', label: 'Réglages' },
];

export function App() {
  const [tab, setTab] = useState<Tab>('home');
  return (
    <div class="app">
      <main class="screen">{null}</main>
      <nav class="tabs">
        {TABS.map((t) => (
          <button key={t.id} class={t.id === tab ? 'tab active' : 'tab'} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
