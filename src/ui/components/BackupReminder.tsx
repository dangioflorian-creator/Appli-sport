import { useEffect, useState } from 'preact/hooks';
import { backupReminderDue } from '../../db/backup';
import { finished } from '../state';

export function BackupReminder({ onOpen }: { onOpen: () => void }) {
  const [due, setDue] = useState(false);
  useEffect(() => { void backupReminderDue(Date.now()).then(setDue); }, [finished.value.length]);
  if (!due) return null;
  return (
    <button class="reminder" onClick={onOpen}>Pense à sauvegarder tes données ›</button>
  );
}
