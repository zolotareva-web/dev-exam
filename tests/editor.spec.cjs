const { test, expect } = require('@playwright/test');

async function start(page) {
  await page.goto('/');
  await page.locator('[data-exam="html-css"]').click();
  await page.locator('#student-fio').fill('Тестовый Студент');
  await page.locator('#student-group').fill('ТЕСТ');
  await page.locator('#btn-start-exam').click();
  await expect(page.locator('#view-task2 .monaco-host')).toHaveCount(1);
}
async function task(page, number) {
  await page.locator(`.tab-btn[data-task="${number}"]`).click();
}
async function setCode(page, id, code) {
  // Exercise the same textarea/model synchronization used during restoration.
  await page.locator(`#${id}`).evaluate((el, value) => {
    el.value = value;
    el.dispatchEvent(new Event('input'));
  }, code);
}
function editor(page, id) { return page.locator(`#${id}`).locator('..').locator('.monaco-editor'); }

test('offline HTML/CSS completion, typing, formatting, search, undo and restoration', async ({ page }) => {
  const errors = [];
  const requests = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    if (!route.request().url().startsWith(`http://127.0.0.1:${process.env.PORT || 8080}/`)) {
      requests.push(route.request().url()); return route.abort();
    }
    return route.continue();
  });
  await start(page);
  await task(page, 2);
  const html = editor(page, 'code-task2-html');
  await expect(page.locator('.editor-hint')).toHaveCount(0);
  await html.click();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('p');
  await expect(html.locator('.suggest-widget')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('#code-task2-html')).toHaveValue('<p></p>');
  await page.keyboard.insertText('Текст параграфа');
  await expect(page.frameLocator('#preview-task2').locator('p')).toHaveText('Текст параграфа');
  await setCode(page, 'code-task2-html', '');
  await html.click();
  await page.keyboard.type('di');
  await expect(html.locator('.suggest-widget')).toBeVisible();
  await html.locator('.suggest-widget .monaco-list-row').filter({ hasText: 'div' }).first().click();
  await expect(page.locator('#code-task2-html')).toHaveValue('<div></div>');
  await page.keyboard.press('Control+a');
  await page.keyboard.type('<di');
  await expect(html.locator('.suggest-widget')).toBeVisible();
  await expect(html.locator('.suggest-widget')).toContainText('div');
  await page.keyboard.press('Escape');
  await setCode(page, 'code-task2-html', '');
  await html.click();
  await page.keyboard.type('<section>', { delay: 50 });
  await expect(page.locator('#code-task2-html')).toHaveValue('<section></section>');
  await setCode(page, 'code-task2-html', '');
  await html.click();
  await page.keyboard.type('<br>', { delay: 50 });
  await expect(page.locator('#code-task2-html')).toHaveValue('<br>');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+a');
  await page.keyboard.insertText('<h1>Живой результат</h1>');
  await expect(page.frameLocator('#preview-task2').locator('h1')).toHaveText('Живой результат');
  await page.keyboard.press('Control+z');
  await expect(page.locator('#code-task2-html')).not.toHaveValue('<h1>Живой результат</h1>');
  await setCode(page, 'code-task2-html', '<div><p>Сохранение</p></div>');
  await page.locator('[data-format-editor="code-task2-html"]').click();
  await expect(page.locator('#code-task2-html')).toHaveValue(/\n/);
  await page.keyboard.press('Control+f');
  await expect(html.locator('.find-widget')).toBeVisible();
  await page.keyboard.press('Escape');
  await task(page, 3);
  const css = editor(page, 'code-task3-css');
  await css.click();
  await page.keyboard.insertText('body {\n  col');
  await page.keyboard.press('Control+Space');
  await expect(css.locator('.suggest-widget')).toBeVisible();
  await expect(css.locator('.suggest-widget')).toContainText('color');
  await page.keyboard.press('Escape');
  await setCode(page, 'code-task3-css', 'body { background-color: rgb(12, 34, 56); }');
  await expect.poll(() => page.frameLocator('#preview-task3').locator('body').evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(12, 34, 56)');
  await page.reload();
  await expect(page.locator('#code-task3-css')).toHaveValue('body { background-color: rgb(12, 34, 56); }');
  await task(page, 2);
  await expect(page.frameLocator('#preview-task2').locator('p')).toHaveText('Сохранение');
  expect(errors).toEqual([]);
  expect(requests).toEqual([]);
});

test('HTML/CSS file tabs combine in preview; grading and read-only review still work', async ({ page }) => {
  await start(page);
  await task(page, 5);
  await setCode(page, 'code-task5-html', '<!doctype html><html><head><link rel="stylesheet" href="style.css"></head><body><h1>Сайт</h1></body></html>');
  await page.locator('[data-editor-tab="css"]').click();
  await expect(editor(page, 'code-task5-css')).toBeVisible();
  await expect(page.locator('[data-format-editor="code-task5-css"]')).toBeVisible();
  await setCode(page, 'code-task5-css', 'h1 { color: rgb(150, 20, 40); }');
  await expect.poll(() => page.frameLocator('#preview-task5').locator('h1').evaluate(el => getComputedStyle(el).color)).toBe('rgb(150, 20, 40)');
  await page.screenshot({ path: 'test-results/editor-preview.png', fullPage: true });
  for (const number of [2, 3, 4, 5]) {
    await task(page, number);
    await page.locator(`[data-check="${number}"]`).click();
    await expect(page.locator(`#check-result-${number}`)).toBeVisible();
  }
  await page.locator('#btn-finish-exam').click();
  await page.locator('#confirm-modal-ok').click();
  await expect(page.locator('#results-screen')).toHaveClass(/active/);
  await page.locator('#btn-review-from-results').click();
  await task(page, 5);
  await page.locator('[data-editor-tab="html"]').click();
  const original = await page.locator('#code-task5-html').inputValue();
  await editor(page, 'code-task5-html').click();
  await page.keyboard.insertText('ИЗМЕНЕНИЕ');
  await expect(page.locator('#code-task5-html')).toHaveValue(original);
  await expect(page.locator('[data-format-editor="code-task5-html"]')).toBeDisabled();
});

test('preview blocks student JavaScript and external resource loading', async ({ page }) => {
  await start(page);
  await task(page, 2);
  const external = [];
  await page.route('https://example.com/**', route => {
    external.push(route.request().url());
    return route.abort();
  });
  await setCode(page, 'code-task2-html', '<h1>Безопасный HTML</h1><script>parent.document.body.dataset.compromised="yes"</script><img src="https://example.com/image.png" onerror="parent.document.body.dataset.compromised=\'yes\'">');
  await expect(page.frameLocator('#preview-task2').locator('h1')).toHaveText('Безопасный HTML');
  await page.locator('[data-check="2"]').click();
  expect(await page.locator('body').getAttribute('data-compromised')).toBeNull();
  expect(external).toEqual([]);
});
