import { backupBlob, backupFileName, type BackupFile } from '../db/backup';

export async function shareBackup(b: BackupFile): Promise<void> {
  const name = backupFileName(b.exportedAt);
  const blob = backupBlob(b);
  const file = typeof File !== 'undefined' ? new File([blob], name, { type: 'application/json' }) : null;
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (file && nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title: name }); return; } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
