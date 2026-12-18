const { test, expect } = require('@playwright/test');
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test('mobile results: journal, download, review and reset respond; modified score is restored', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-exam="html-css"]').click();
  await page.locator('#student-fio').fill('Проверка результатов');
  await page.locator('#student-group').fill('ТЕСТ');
  await page.locator('#btn-start-exam').tap();
  await page.locator('#btn-finish-exam').tap();
  await page.locator('#confirm-modal-ok').tap();
  await expect(page.locator('#results-screen')).toHaveClass(/active/);
  await page.locator('#res-security-log summary').tap();
  await expect(page.locator('#res-security-log')).toHaveAttribute('open', '');
  // Both the observer and periodic integrity check must allow normal interaction.
  await page.waitForTimeout(700);
  await expect(page.locator('#res-security-log')).toHaveAttribute('open', '');
  await expect(page.locator('#tamper-alert')).toBeHidden();
  const download = page.waitForEvent('download');
  await page.locator('#btn-download-json').tap();
  expect((await download).suggestedFilename()).toMatch(/\.json$/);
  await page.locator('#btn-review-from-results').tap();
  await expect(page.locator('#exam-screen')).toHaveClass(/active/);
  await page.locator('#btn-back-to-results').tap();
  await page.locator('#btn-restart-from-results').tap();
  await expect(page.locator('#auth-modal')).toBeVisible();
  await page.locator('#auth-modal-cancel').tap();
  const score = await page.locator('#res-total-score').textContent();
  await page.locator('#res-total-score').evaluate(el => { el.textContent = '999'; });
  await expect(page.locator('#res-total-score')).toHaveText(score);
  await expect(page.locator('#tamper-alert')).toBeVisible();
  if (await page.locator('#res-security-log').getAttribute('open') !== null) {
    await page.locator('#res-security-log summary').tap();
  }
  await page.locator('#res-security-log summary').tap();
  await expect(page.locator('#res-security-log')).toHaveAttribute('open', '');
  await page.locator('#btn-review-from-results').tap();
  await expect(page.locator('#exam-screen')).toHaveClass(/active/);
});
