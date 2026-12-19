const {test,expect}=require('@playwright/test');
const alternatives=require('./fixtures/alternative-solutions.cjs');
const originals=require('./fixtures/javascript-solutions.cjs');
async function begin(page,exam='javascript',variant=1) {
  await page.goto('/');await page.locator('[data-exam="'+exam+'"]').click();
  await page.locator('#student-fio').fill('Проверка вариантов');await page.locator('#student-group').fill('ТЕСТ');
  if(!(await page.locator('#assigned-variant-label').textContent()).includes(String(variant))){
    await page.locator('#btn-change-variant').click();await page.locator('#auth-modal-input').fill('1234');await page.locator('#auth-modal-confirm').click();
  }
  await page.locator('#btn-start-exam').click();
}
for(const exam of ['html-css','javascript'])test(exam+': line numbers fit completely, including 123 at 125% zoom',async({page})=>{
  test.setTimeout(60000);
  await begin(page,exam);await page.locator('.tab-btn[data-task="2"]').click();
  const id=exam==='javascript'?'code-js-task2-js':'code-task2-html';
  await page.locator('#'+id).evaluate(el=>{el.value=Array.from({length:123},(_,i)=>'// Строка '+(i+1)).join('\n');el.dispatchEvent(new Event('input'));});
  const editor=page.locator('#'+id).locator('..').locator('.monaco-editor');
  for(const zoom of [1,1.25]) {
    await page.evaluate(zoom=>{document.body.style.zoom=String(zoom);window.ExamEditor.layout();},zoom);
    await editor.click();await page.keyboard.press('Control+End');
    const number=editor.locator('.margin-view-overlays .line-numbers').filter({hasText:/^123$/});
    await expect(number).toBeVisible();
    const box=await number.evaluate(el=>{const range=document.createRange();range.selectNodeContents(el);const text=range.getBoundingClientRect(),line=el.getBoundingClientRect();return {text:{top:text.top,bottom:text.bottom,left:text.left,right:text.right},line:{top:line.top,bottom:line.bottom,left:line.left,right:line.right}};});
    expect(box.text.top).toBeGreaterThanOrEqual(box.line.top-1);
    expect(box.text.bottom).toBeLessThanOrEqual(box.line.bottom+1);
    expect(box.text.left).toBeGreaterThanOrEqual(box.line.left-1);
    expect(box.text.right).toBeLessThanOrEqual(box.line.right+1);
  }
  await editor.screenshot({path:'test-results/numbers-'+exam+'.png'});
});

test('formatted locked HTML/CSS templates, paragraphs and editable JavaScript',async({page})=>{
  await begin(page);
  for(const n of [2,3,4,5]) {
    await page.locator('.tab-btn[data-task="'+n+'"]').click();
    expect(await page.locator('#js-view-task'+n+' .js-description p').count()).toBeGreaterThanOrEqual(2);
    if(n<4)continue;
    for(const file of ['html','css']) {
      await page.locator('#js-view-task'+n+' [data-file="'+file+'"].js-file-tab').click();
      const field=page.locator('#code-js-task'+n+'-'+file),before=await field.inputValue();
      expect(before.split('\n').length).toBeGreaterThan(10);
      expect(await field.evaluate(el=>el.readOnly)).toBe(true);
      await expect(page.locator('#js-view-task'+n+' .js-format')).toBeDisabled();
      await expect(page.locator('#js-view-task'+n+' .js-template-note')).toBeVisible();
      await field.locator('..').locator('.monaco-editor').click();await page.keyboard.press('Control+a');await page.keyboard.insertText('Нельзя изменить');
      await expect(field).toHaveValue(before);
    }
    await page.locator('#js-view-task'+n+' [data-file="js"].js-file-tab').click();
    await expect(page.locator('#js-view-task'+n+' .js-format')).toBeEnabled();
    expect(await page.locator('#code-js-task'+n+'-js').evaluate(el=>el.readOnly)).toBe(false);
  }
  await page.locator('#js-view-task5 [data-file="css"].js-file-tab').click();
  await page.locator('#js-view-task5 .editor-wrapper').screenshot({path:'test-results/formatted-template.png'});
});

for(const variant of [1,2])test('variant '+variant+': alternate algorithms, scoped model, onsubmit, DOMContentLoaded and load earn full credit',async({page})=>{
  await begin(page,'javascript',variant);const tasks=await page.evaluate(v=>window.JS_EXAM_DATA.variants[v],variant);
  const cases=[
    [2,alternatives.task2Formula(tasks.task2)],[2,alternatives.task2Methods(tasks.task2)],[3,alternatives.task3(tasks.task3)],
    [4,alternatives.task4(tasks.task4,'DOMContentLoaded')],[4,alternatives.task4(tasks.task4,'load')],
    [5,alternatives.task5(tasks.task5,'DOMContentLoaded')],[5,alternatives.task5(tasks.task5,'load')]
  ];
  for(const [n,source]of cases) {
    const result=await page.evaluate(async({n,source,variant})=>window.JavaScriptExam.grade(n,source,variant),{n,source,variant});
    expect(result.checks.filter(c=>!c.ok),JSON.stringify({n,result})).toEqual([]);
    expect(result.score).toBe(20);expect(result.max).toBe(20);
  }
  const noCancel=originals.task4(tasks.task4).replace('event.preventDefault();','');
  const result=await page.evaluate(async({code,variant})=>window.JavaScriptExam.grade(4,code,variant),{code:noCancel,variant});
  expect(result.checks.find(c=>c.id==='submit').ok).toBe(false);
  expect(result.score).toBe(15);
});
