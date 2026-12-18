const { test, expect } = require('@playwright/test');
const solutions=require('./fixtures/javascript-solutions.cjs');
const state=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('devexam_state_v2_javascript')));
async function begin(page,variant) {
  await page.goto('/');await page.locator('[data-exam="javascript"]').click();
  await page.locator('#student-fio').fill('Студент JavaScript');await page.locator('#student-group').fill('ИС-22');
  const assigned=await page.locator('#assigned-variant-label').textContent();
  if(variant&&!assigned.includes(String(variant))){await page.locator('#btn-change-variant').click();await page.locator('#auth-modal-input').fill('1234');await page.locator('#auth-modal-confirm').click();}
  await page.locator('#btn-start-exam').click();return (await state(page)).variant;
}
async function code(page,n,value) { await page.locator(`#code-js-task${n}-js`).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'));},value); }
async function task(page,n) {await page.locator(`.tab-btn[data-task="${n}"]`).click();}

for(const variant of [1,2]) test(`JavaScript variant ${variant}: all behavioral criteria and partial credit`,async({page})=>{
  await begin(page,variant);expect((await state(page)).remainingSeconds).toBeGreaterThan(5300);
  await expect(page.locator('.quiz-card')).toHaveCount(20);
  const tasks=await page.evaluate(v=>window.JS_EXAM_DATA.variants[v],variant);
  for(const n of [2,3,4,5]) {
    const source=solutions[`task${n}`](tasks[`task${n}`]);
    const result=await page.evaluate(async({n,source,variant})=>window.JavaScriptExam.grade(n,source,variant),{n,source,variant});
    expect(result.checks.filter(c=>!c.ok),JSON.stringify(result)).toEqual([]);
    expect(result.score).toBe([0,0,10,15,15,40][n]);
  }
  const partial=`function ${tasks.task3.fn}(items,minAmount,targetId){const filtered=items.filter(x=>x.active&&x.amount>=minAmount);return {filtered,names:filtered.map(x=>x.name),total:-1,found:null};}`;
  const result=await page.evaluate(async({partial,variant})=>window.JavaScriptExam.grade(3,partial,variant),{partial,variant});
  expect(result.score).toBe(8);
});

test('JavaScript interactive preview, errors, timeout, isolation and offline editor',async({page})=>{
  const external=[];await page.route('**/*',route=>{if(!route.request().url().startsWith(`http://127.0.0.1:${process.env.PORT||8080}/`)){external.push(route.request().url());return route.abort();}return route.continue();});
  const variant=await begin(page);const tasks=await page.evaluate(v=>window.JS_EXAM_DATA.variants[v],variant);
  await task(page,4);await code(page,4,solutions.task4(tasks.task4)+'\nconsole.log("Готово");');
  await page.locator('#js-view-task4 .js-run').click();
  const frame=page.frameLocator('#js-view-task4 .js-sandbox');
  await frame.locator('#quantity').fill('3');await frame.locator('button[type="submit"]').click();
  await expect(frame.locator('#result')).toHaveText(String(3*tasks.task4.multiplier));
  await expect(page.locator('#js-view-task4 .js-console')).toContainText('Готово');
  await page.screenshot({path:'test-results/javascript-workspace.png',fullPage:true});
  await code(page,4,'let = ;');await page.locator('#js-view-task4 .js-run').click();await expect(page.locator('#js-view-task4 .js-console')).toContainText('Синтаксическая ошибка');
  await code(page,4,'console.warn("Внимание");console.error("Проверка консоли");throw new Error("Ошибка студента");');await page.locator('#js-view-task4 .js-run').click();await expect(page.locator('#js-view-task4 .console-warn')).toContainText('Внимание');await expect(page.locator('#js-view-task4 .js-console')).toContainText('Ошибка студента');
  await code(page,4,'function repeat(){return repeat();}repeat();');await page.locator('#js-view-task4 .js-run').click();await expect(page.locator('#js-view-task4 .js-console')).toContainText(/время|stack/i);
  await code(page,4,'while(true) {}');await page.locator('#js-view-task4 .js-run').click();await expect(page.locator('#js-view-task4 .js-console')).toContainText('Превышено время');
  await code(page,4,'document.querySelector("#reset").addEventListener("click",()=>{while(true){}});');await page.locator('#js-view-task4 .js-run').click();await frame.locator('#reset').click();await expect(page.locator('#js-view-task4 .js-console')).toContainText('Превышено время');
  await code(page,4,'for(const f of [()=>parent.localStorage,()=>localStorage.length,()=>fetch("https://example.com"),()=>new XMLHttpRequest()]){try{f();console.error("BREACH");}catch(e){console.log("blocked");}}');
  await page.locator('#js-view-task4 .js-run').click();await expect(page.locator('#js-view-task4 .js-console')).toContainText('blocked');await expect(page.locator('#js-view-task4 .js-console')).not.toContainText('BREACH');
  await code(page,4,'location.href="https://example.com/escape";const image=document.createElement("img");image.src="https://example.com/image.png";document.body.appendChild(image);console.log("navigation checked");');await page.locator('#js-view-task4 .js-run').click();await expect(page.locator('#js-view-task4 .js-console')).toContainText('navigation checked');
  // A blocked frame navigation may replace srcdoc with the browser's CSP error page.
  await expect(frame.locator('h2')).toHaveCount(0);
  expect(external).toEqual([]);
  const nativeTimeout=await page.evaluate(async()=>{const session=window.ExamRuntime.create({host:document.getElementById('js-check-host'),compute:true,code:'/(a+)+b/.test("a".repeat(36));',harness:'return true;'});const result=await session.promise;session.dispose();return result;});expect(nativeTimeout.error).toContain('1500');
  const workerIsolation=await page.evaluate(async()=>{const session=window.ExamRuntime.create({host:document.getElementById('js-check-host'),compute:true,code:'',harness:'for(const call of [()=>fetch("https://example.com"),()=>new Worker("x"),()=>indexedDB.open("exam")]){let blocked=false;try{call();}catch{blocked=true;}if(!blocked)return false;}return true;'});const result=await session.promise;session.dispose();return result;});expect(workerIsolation.value).toBe(true);
  const timeout=await page.evaluate(async({fn,variant})=>window.JavaScriptExam.grade(2,`function ${fn}(){while(true){}}`,variant),{fn:tasks.task2.fn,variant});expect(timeout.score).toBe(0);expect(timeout.checks[0].reason).toContain('время');
  await task(page,2);const editor=page.locator('#code-js-task2-js').locator('..').locator('.monaco-editor');await editor.click();await page.keyboard.press('Control+a');await page.keyboard.type('const values = [];\nvalues.ma');await expect(editor.locator('.suggest-widget')).toBeVisible();await expect(editor.locator('.suggest-widget')).toContainText('map');
  await page.keyboard.press('Escape');await code(page,2,'const x = ;');await expect(editor.locator('.squiggly-error').first()).toBeVisible({timeout:10000});await code(page,2,'const x={a:1,b:2};');await page.locator('#js-view-task2 .js-format').click();await expect(page.locator('#code-js-task2-js')).toHaveValue(/a: 1/);
});

test('JavaScript submission snapshots, no-PIN read-only answers, reload, independent attempts',async({page})=>{
  const variant=await begin(page,1);const tasks=await page.evaluate(v=>window.JS_EXAM_DATA.variants[v],variant);
  for(const n of [2,3,4,5])await code(page,n,solutions[`task${n}`](tasks[`task${n}`]));
  const first=(await state(page)).quizOrder[0].origIdx;const wrong=(tasks.quiz[first].correctIndex+1)%4;await page.locator('.quiz-card').nth(0).locator(`input[value="${wrong}"]`).check();
  await page.locator('#btn-finish-exam').click();await page.locator('#confirm-modal-ok').click();await expect(page.locator('#results-screen')).toHaveClass(/active/,{timeout:20000});
  const saved=await state(page);expect(saved.results.totalScore).toBeGreaterThanOrEqual(80);expect(saved.signedReport.reportFormatVersion).toBe(4);expect(saved.signedReport.gradingResults.task5.score).toBe(40);
  const archiveBefore=await page.evaluate(()=>localStorage.getItem('html_css_exam_archive_v1'));
  await page.locator('#btn-review-from-results').click();await expect(page.locator('#auth-modal')).toBeHidden();await expect(page.locator('.quiz-review-unanswered')).toHaveCount(19);await expect(page.locator('.opt-correct')).toHaveCount(20);
  await expect(page.locator('.opt-wrong')).toHaveCount(1);await expect(page.locator('.quiz-review-fail')).toContainText('Неверно');
  await task(page,5);const original=await page.locator('#code-js-task5-js').inputValue();await page.locator('#code-js-task5-js').locator('..').locator('.monaco-editor').click();await page.keyboard.insertText('corrupt');await expect(page.locator('#code-js-task5-js')).toHaveValue(original);await expect(page.locator('#js-view-task5 .js-check')).toBeHidden();
  await page.keyboard.press('F12');await page.locator('#btn-back-to-results').click();expect((await state(page)).signedReport).toEqual(saved.signedReport);expect(await page.evaluate(()=>localStorage.getItem('html_css_exam_archive_v1'))).toBe(archiveBefore);
  await page.reload();await expect(page.locator('#results-screen')).toHaveClass(/active/);await page.locator('#results-screen [data-exam-selection]').click();await page.locator('[data-exam="html-css"]').click();await page.locator('#student-fio').fill('Тот же студент');await page.locator('#student-group').fill('ИС-22');await page.locator('#btn-start-exam').click();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('html_css_exam_state_v1')).totalDuration)).toBe(3600);expect((await state(page)).signedReport).toEqual(saved.signedReport);
  await page.reload();await expect(page.locator('#exam-screen')).toHaveClass(/active/);await expect(page.locator('#view-task1')).toHaveClass(/active/);
});
