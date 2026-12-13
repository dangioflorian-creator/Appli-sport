import { useEffect, useRef, useState } from 'preact/hooks';
import { exportAll, importAll, markBackedUp, parseBackup } from '../../db/backup';
import { getMeta } from '../../db/repo';
import { boot } from '../state';
import { shareBackup } from '../share';

const fmtDate = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

type Step = null | 'confirm' | 'copyFailed';

export function Settings() {
  const [last, setLast] = useState<number | null | undefined>(undefined);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [step, setStep] = useState<Step>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const refresh = async () => setLast((await getMeta<number>('lastBackupAt')) ?? null);
  useEffect(() => { void refresh(); }, []);

  /** Exporte et partage ; ne compte comme sauvegarde que si le fichier est parti. */
  const exportAndShare = async (): Promise<boolean> => {
    const now = Date.now();
    const result = await shareBackup(await exportAll(now));
    if (result === 'cancelled') return false;
    await markBackedUp(now);
    await refresh();
    return true;
  };

  const replace = async () => {
    if (!pending) return;
    try {
      await importAll(pending, Date.now());
      await boot();
      await refresh();
      setMsg('Sauvegarde importée.');
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setPending(null);
      setStep(null);
    }
  };

  const confirmImport = async () => {
    if (await exportAndShare()) await replace();
    else setStep('copyFailed');
  };

  const cancel = () => { setPending(null); setStep(null); };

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
        <button class="primary" onClick={() => void exportAndShare()}>Exporter une sauvegarde</button>
        <button onClick={() => fileInput.current?.click()}>Importer une sauvegarde</button>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden
          onChange={async (e) => {
            const f = e.currentTarget.files?.[0];
            e.currentTarget.value = '';
            if (!f) return;
            const text = await f.text();
            try { parseBackup(text); } catch (err) { setMsg((err as Error).message); return; }
            setMsg(null);
            setPending(text);
            setStep('confirm');
          }} />
        {msg && <p class="small">{msg}</p>}
      </div>
      {pending && step && (
        <div class="dialog-backdrop">
          <div class="dialog stack">
            {step === 'confirm' ? (<>
              <p>Tes données actuelles seront remplacées. Une copie va d’abord être exportée.</p>
              <button class="danger" onClick={confirmImport}>Remplacer mes données</button>
            </>) : (<>
              <p>La copie de tes données actuelles n’a pas été enregistrée. Remplacer quand même ?</p>
              <button onClick={confirmImport}>Réessayer la copie</button>
              <button class="danger" onClick={replace}>Remplacer sans copie</button>
            </>)}
            <button class="ghost" onClick={cancel}>Annuler</button>
          </div>
        </div>
      )}
    </section>
  );
}
