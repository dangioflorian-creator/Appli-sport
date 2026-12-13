import { test, expect } from '@playwright/test';

test('parcours complet sur iPhone', async ({ page, context }) => {
  await page.goto('./');
  await expect(page.getByText('Créer une séance')).toBeVisible();

  // Créer le modèle « Haut A »
  await page.getByText('Créer une séance').click();
  await page.getByPlaceholder('Nom de la séance').fill('Haut A');
  for (const [q, name] of [['developpe couche', 'Développé couché'], ['tractions assist', 'Tractions assistées (machine)']]) {
    await page.getByText('+ Ajouter un exercice').click();
    await page.getByPlaceholder('Rechercher un exercice').fill(q);
    await page.getByText(name, { exact: true }).click();
  }
  await page.getByText('Enregistrer').click();

  // Démarrer et valider une série
  await page.getByRole('navigation').getByText('Démarrer').click();
  await page.getByText('Haut A').click();
  await page.getByLabel('Poids série 1', { exact: true }).first().fill('60');
  await page.getByLabel('Répétitions série 1', { exact: true }).first().fill('8');
  await page.getByText('Valider').first().click();
  await expect(page.getByTestId('rest-remaining')).toHaveText(/^(2:00|1:5\d)$/);

  // Recharger : la séance survit
  await page.reload();
  await expect(page.getByTestId('set-0-0')).toHaveClass(/done/);
  await expect(page.getByLabel('Poids série 1', { exact: true }).first()).toHaveValue('60');

  // Terminer (séance différente du modèle → garder le modèle)
  await page.getByText('Terminer').click();
  await page.getByText('Garder le modèle tel quel').click();
  await expect(page.getByRole('heading', { name: 'Démarrer' })).toBeVisible();
  await expect(page.getByText('Séance en cours')).toHaveCount(0);

  // Redémarrer : pré-rempli
  await page.getByText('Haut A').click();
  await expect(page.getByLabel('Poids série 1', { exact: true }).first()).toHaveValue('60');
  await expect(page.getByLabel('Répétitions série 1', { exact: true }).first()).toHaveValue('8');
  await expect(page.getByText('dernière : 60 kg × 8')).toBeVisible();
  await page.screenshot({ path: '/tmp/claude-0/s/871711985619/scratchpad/seance.png' });

  // Hors ligne
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Terminer')).toBeVisible();
});
