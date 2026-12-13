import { useState } from 'preact/hooks';
import { Home } from './screens/Home';
import { Templates } from './screens/Templates';
import { ActiveSession } from './screens/ActiveSession';
import { active } from './state';
import { Settings } from './screens/Settings';
import { BackupReminder } from './components/BackupReminder';
import { RestAlert } from './components/RestAlert';

type Tab = 'home' | 'templates' | 'settings';
const TABS: { id: Tab; label: string }[] = [
  { id: 'home', label: 'Démarrer' },
  { id: 'templates', label: 'Séances' },
  { id: 'settings', label: 'Réglages' },
];

export function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [createKey, setCreateKey] = useState(0);
  const [sessionOpen, setSessionOpen] = useState(true);

  return (
    <>
      <RestAlert />
      {active.value && sessionOpen ? <ActiveSession onMinimize={() => setSessionOpen(false)} /> : (
    <div class="app">
      <main class="screen">
        {tab === 'home' && <BackupReminder onOpen={() => setTab('settings')} />}
        {tab === 'home' && (
          <Home onCreate={() => { setCreateKey((k) => k + 1); setTab('templates'); }} onOpenSession={() => setSessionOpen(true)} />
        )}
        {tab === 'templates' && <Templates key={createKey} startNew={createKey > 0} />}
        {tab === 'settings' && <Settings />}
      </main>
      <nav class="tabs">
        {TABS.map((t) => (
          <button key={t.id} class={t.id === tab ? 'tab active' : 'tab'} onClick={() => { setCreateKey(0); setTab(t.id); }}>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
      )}
    </>
  );
}
