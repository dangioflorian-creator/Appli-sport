import { test, expect } from '@playwright/test';

const SHOTS = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.E2E_SHOTS; // dossier hors dépôt, facultatif
const nav = (page: import('@playwright/test').Page, name: string) => page.getByRole('navigation').getByText(name, { exact: true });

test('parcours complet sur iPhone', async ({ page, context }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Semaine' })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Complétion de la semaine' })).toHaveAttribute('aria-valuenow', '0');

  // Créer le modèle « Haut A »
  await page.getByText('Créer une séance').click();
  await page.getByLabel('Nom de la séance').fill('Haut A');
  await page.getByRole('button', { name: 'Haut du corps' }).click();
  await page.getByText('+ Ajouter un exercice').click();
  await page.getByPlaceholder('Rechercher un exercice').fill('developpe couche');
  await page.getByText('Développé couché', { exact: true }).click();

  // Choix par catégorie : « Dos », puis fiche ⓘ
  await page.getByText('+ Ajouter un exercice').click();
  await page.getByRole('tab', { name: 'Dos', exact: true }).click();
  await page.getByLabel('Fiche Tractions assistées (machine)').click();
  await expect(page.getByText('Exécution')).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/fiche.png` });
  await page.getByRole('dialog').getByText('Fermer').click();
  await page.getByText('Tractions assistées (machine)', { exact: true }).click();
  await expect(page.getByRole('progressbar', { name: 'Complétion de la séance' })).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/modele.png`, fullPage: true });
  await page.getByText('Enregistrer').click();

  // Démarrer et valider une série
  await nav(page, 'Semaine').click();
  await page.getByRole('button', { name: 'Démarrer Haut A' }).click();
  await page.getByLabel('Poids série 1', { exact: true }).first().fill('60');
  await page.getByLabel('Répétitions série 1', { exact: true }).first().fill('8');
  await page.getByText('Valider').first().click();
  await expect(page.getByTestId('rest-remaining')).toHaveText(/^(2:00|1:5\d)$/);

  // Recharger : la séance survit
  await page.reload();
  await expect(page.getByTestId('set-0-0')).toHaveClass(/done/);
  await expect(page.getByLabel('Poids série 1', { exact: true }).first()).toHaveValue('60');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/seance.png` });

  // Terminer (séance différente du modèle → garder le modèle)
  await page.getByText('Terminer').click();
  await page.getByText('Garder le modèle tel quel').click();
  await expect(page.getByRole('heading', { name: 'Semaine' })).toBeVisible();
  await expect(page.getByText('Séance en cours')).toHaveCount(0);
  await expect(page.getByRole('progressbar', { name: 'Complétion de la semaine' })).not.toHaveAttribute('aria-valuenow', '0');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/semaine.png`, fullPage: true });

  // Historique et Progrès
  await nav(page, 'Historique').click();
  await expect(page.getByText('Haut A', { exact: true })).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/historique.png` });
  await nav(page, 'Progrès').click();
  await page.getByText('Développé couché', { exact: true }).click();
  await expect(page.getByTestId('point')).toHaveCount(1);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/progres.png`, fullPage: true });

  // Redémarrer : pré-rempli
  await nav(page, 'Semaine').click();
  await page.getByText('Haut A', { exact: true }).click();
  await expect(page.getByLabel('Poids série 1', { exact: true }).first()).toHaveValue('60');
  await expect(page.getByLabel('Répétitions série 1', { exact: true }).first()).toHaveValue('8');
  await expect(page.getByText('dernière : 60 kg × 8')).toBeVisible();

  // Hors ligne
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Terminer')).toBeVisible();
});
