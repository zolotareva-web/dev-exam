const { test, expect } = require('@playwright/test');
const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('html_css_exam_state_v1')));
async function start(page) {
  await page.goto('/');
  await page.locator('[data-exam="html-css"]').click();
  await page.locator('#student-fio').fill('Контроль Тест');
  await page.locator('#student-group').fill('ТЕСТ');
  await page.locator('#btn-start-exam').click();
}
test('fullscreen entry, exit warning, keyboard and context-menu capture, report log', async ({ page }) => {
  await start(page);
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await page.evaluate(() => document.exitFullscreen());
  await expect(page.locator('#exam-guard-alert')).toBeVisible();
  await expect(page.locator('#guard-message')).toContainText('Выход из полноэкранного');
  await expect(page.locator('body')).toHaveClass(/exam-security-alert/);
  await page.locator('#guard-return').click();
  await expect(page.locator('#exam-guard-alert')).toBeHidden();
  await page.keyboard.press('F12');
  await expect(page.locator('#guard-message')).toContainText('инструменты разработчика');
  await page.locator('#guard-dismiss').click();
  await page.keyboard.press('Control+Shift+i');
  await expect(page.locator('#exam-guard-alert')).toBeVisible();
  await expect(page.locator('#guard-message')).toContainText('инструменты разработчика');
  await page.locator('#guard-dismiss').click();
  await page.locator('.tab-btn[data-task="2"]').click();
  const editorShortcutPrevented = await page.locator('#code-task2-html').locator('..').locator('.monaco-editor textarea').first().evaluate(el =>
    !el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Ш', code: 'KeyI', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true })));
  expect(editorShortcutPrevented).toBe(true);
  await expect(page.locator('#exam-guard-alert')).toBeVisible();
  await page.locator('#guard-dismiss').click();
  const countBeforeRightClick = (await stored(page)).securityEvents.length;
  await page.locator('#code-task2-html').locator('..').locator('.monaco-editor').click({ button: 'right' });
  await expect(page.locator('#context-menu-notice')).toBeVisible();
  await expect(page.locator('#exam-guard-alert')).toBeHidden();
  await expect(page.locator('body')).not.toHaveClass(/exam-security-alert/);
  expect((await stored(page)).securityEvents.length).toBe(countBeforeRightClick);
  await expect(page.locator('#guard-count')).toHaveText(String(countBeforeRightClick));
  await expect(page.locator('.monaco-menu-container')).toBeHidden();
  await page.locator('#context-menu-dismiss').click();
  await page.locator('#code-task2-html').evaluate(el => {
    el.value = '<h1>Предпросмотр</h1>';
    el.dispatchEvent(new Event('input'));
  });
  await expect(page.frameLocator('#preview-task2').locator('h1')).toHaveText('Предпросмотр');
  await page.frameLocator('#preview-task2').locator('body').click();
  const previewShortcutPrevented = await page.frameLocator('#preview-task2').locator('body').evaluate(el =>
    !el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Ш', code: 'KeyI', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true })));
  expect(previewShortcutPrevented).toBe(true);
  await expect(page.locator('#exam-guard-alert')).toBeVisible();
  await page.locator('#guard-dismiss').click();
  // Focus within the exam iframe must not be classified as leaving the browser.
  await page.waitForTimeout(300);
  expect((await stored(page)).tabSwitches).toBe(0);
  await page.frameLocator('#preview-task2').locator('body').click({ button: 'right' });
  await expect(page.locator('#context-menu-notice')).toBeVisible();
  expect((await stored(page)).securityEvents.length).toBe(countBeforeRightClick);
  const prevented = await page.frameLocator('#preview-task2').locator('body').evaluate(el =>
    !el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
  expect(prevented).toBe(true);
  await page.locator('#context-menu-dismiss').click();
  await page.locator('#btn-finish-exam').click();
  await page.locator('#confirm-modal-ok').click();
  const report = (await stored(page)).signedReport;
  expect(report.securityEvents.map(e => e.type)).toEqual(expect.arrayContaining(['fullscreen_exit', 'devtools_shortcut']));
  expect(report.securityEvents.some(e => e.type === 'context_menu')).toBe(false);
  await expect(page.locator('#res-security-log')).toContainText('Выход из полноэкранного режима');
  await expect(page.locator('#tamper-alert')).toBeHidden();
  const count = report.securityEvents.length;
  await page.keyboard.press('F12');
  expect((await stored(page)).securityEvents.length).toBe(count);
});

test('hidden and blur events are grouped, duration survives reload, timer uses elapsed time', async ({ page }) => {
  await page.clock.install();
  await start(page);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect((await stored(page)).tabSwitches).toBe(1);
  await page.clock.fastForward(120000);
  await expect.poll(async () => (await stored(page)).remainingSeconds).toBeLessThanOrEqual(3480);
  await page.reload();
  await expect(page.locator('#guard-message')).toContainText('перезагрузки');
  await expect.poll(async () => (await stored(page)).remainingSeconds).toBeLessThanOrEqual(3480);
  const events = (await stored(page)).securityEvents;
  expect(events.filter(e => e.type === 'page_hidden')).toHaveLength(1);
  expect(events.find(e => e.type === 'page_hidden').durationSeconds).toBeGreaterThanOrEqual(0);
  await page.locator('#guard-return').click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
});
