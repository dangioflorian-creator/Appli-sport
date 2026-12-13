import { useEffect, useRef, useState } from 'preact/hooks';
import { exportAll, importAll } from '../../db/backup';
import { getMeta } from '../../db/repo';
import { boot } from '../state';
import { shareBackup } from '../share';

const fmtDate = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

export function Settings() {
  const [last, setLast] = useState<number | null | undefined>(undefined);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const refresh = async () => setLast((await getMeta<number>('lastBackupAt')) ?? null);
  useEffect(() => { void refresh(); }, []);

  const doExport = async () => {
    const b = await exportAll(Date.now());
    await refresh();
    await shareBackup(b);
  };

  const doImport = async () => {
    if (!pending) return;
    try {
      const previous = await importAll(pending, Date.now());
      await boot();
      await refresh();
      setMsg('Sauvegarde importée.');
      await shareBackup(previous);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setPending(null);
    }
  };

  return (
    <section>
      <h1>Réglages</h1>
      <div class="card stack">
        <h2>Sauvegarde</h2>
        <p class="muted small">
          Tes données restent sur ce téléphone. Si tu supprimes l’appli de l’écran d’accueil, elles disparaissent :
          exporte une sauvegarde de temps en temps.
        </p>
        {last !== undefined && <p class="small">Dernière sauvegarde : {last ? fmtDate(last) : 'jamais'}</p>}
        <button class="primary" onClick={doExport}>Exporter une sauvegarde</button>
        <button onClick={() => fileInput.current?.click()}>Importer une sauvegarde</button>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden
          onChange={async (e) => {
            const f = e.currentTarget.files?.[0];
            e.currentTarget.value = '';
            if (f) setPending(await f.text());
          }} />
        {msg && <p class="small">{msg}</p>}
      </div>
      {pending && (
        <div class="dialog-backdrop">
          <div class="dialog stack">
            <p>Tes données actuelles seront remplacées. Une copie va d’abord être exportée.</p>
            <button class="danger" onClick={doImport}>Remplacer mes données</button>
            <button class="ghost" onClick={() => setPending(null)}>Annuler</button>
          </div>
        </div>
      )}
    </section>
  );
}
