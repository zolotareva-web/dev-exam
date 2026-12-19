const {test,expect}=require('@playwright/test');
const {createHash}=require('node:crypto');
const fs=require('node:fs/promises');
function legacyReport() {
 const r={fio:'Старый Студент',group:'ИС-21',variant:1,totalScore:0,grade:'2 (Неудовлетворительно)',scores:{task1:0,task2:0,task3:0,task4:0,task5:0},code:{task2Html:'',task3Css:'',task4Css:'',task5Html:'',task5Css:''},timeSpentSeconds:30,endTime:'2026-01-01T10:00:00.000Z',sessionId:'legacy-fixture',tabSwitches:0};
 r.signature=createHash('sha256').update([r.fio,r.group,r.variant,r.totalScore,JSON.stringify(r.scores),JSON.stringify(r.code),r.timeSpentSeconds,'EXAM_SECRET_2026'].join('|')).digest('hex');return r;
}
test('legacy state migration keeps archive; old report review never regrades',async({page})=>{
 const report=legacyReport(),state={status:'finished',fio:report.fio,group:report.group,variant:1,code:report.code,quizAnswers:{},quizOrder:[],results:{totalScore:0,grade:report.grade,scores:report.scores},signedReport:report,totalDuration:3600,remainingSeconds:3570};
 await page.addInitScript(({report,state})=>{if(!localStorage.getItem('html_css_exam_state_v1')){localStorage.setItem('html_css_exam_state_v1',JSON.stringify(state));localStorage.setItem('html_css_exam_archive_v1',JSON.stringify([report]));}},{report,state});
 await page.goto('/');await expect(page.locator('#results-screen')).toHaveClass(/active/);await expect(page.locator('#res-exam-name')).toHaveText('Основы веб-разработки');
 await page.locator('#btn-review-from-results').click();await page.locator('.tab-btn[data-task="2"]').click();await expect(page.locator('#check-result-2')).toContainText('не сохранены');await page.locator('#btn-back-to-results').click();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('html_css_exam_archive_v1')))).toEqual([report]);await expect(page.locator('#tamper-alert')).toBeHidden();
});
test('completed JavaScript format 4 preserves its original 10/15/15/40 maxima',async({page})=>{
 const scores={task1:20,task2:10,task3:15,task4:15,task5:40};
 const tasks=Object.fromEntries(Object.entries(scores).map(([id,max])=>[id,{score:max,max,checks:id==='task1'?[]:[{label:'Сохранённый критерий',ok:true,pts:max}]}]));
 const report={platformVersion:'4.0',reportFormatVersion:4,signatureVersion:3,examId:'javascript',examName:'JavaScript',fio:'Старая шкала',group:'ИС-22',variant:1,totalScore:100,grade:'5 (Отлично)',scores,gradingResults:tasks,code:{task2Js:'// Сохранено',task3Js:'',task4Js:'',task5Js:''},quizAnswers:{},quizOrder:[],timeSpentSeconds:30,startTime:'2026-01-01T10:00:00Z',endTime:'2026-01-01T10:00:30Z',sessionId:'old-js-weights',tabSwitches:0,securityEvents:[]};
 report.signature=createHash('sha256').update(JSON.stringify({...report,signature:undefined})+'|EXAM_SECRET_2026').digest('hex');
 const state={status:'finished',examId:'javascript',fio:report.fio,group:report.group,variant:1,code:report.code,quizAnswers:{},quizOrder:[],results:{totalScore:100,grade:report.grade,scores,tasks},signedReport:report,totalDuration:5400,remainingSeconds:5370};
 await page.addInitScript(({state,report})=>{localStorage.setItem('devexam_active_exam_v2','javascript');localStorage.setItem('devexam_state_v2_javascript',JSON.stringify(state));localStorage.setItem('html_css_exam_archive_v1',JSON.stringify([report]));},{state,report});
 await page.goto('/');await expect(page.locator('#res-breakdown-body')).toContainText('40/40');await expect(page.locator('#res-breakdown-body')).toContainText('10/10');await expect(page.locator('#tamper-alert')).toBeHidden();
 await page.locator('#btn-review-from-results').click();await page.locator('.tab-btn[data-task="5"]').click();await expect(page.locator('#js-view-task5 .js-title')).toContainText('40 баллов');await expect(page.locator('#js-view-task5 .js-checks')).toContainText('40 / 40');await page.locator('#btn-back-to-results').click();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('html_css_exam_archive_v1')))).toEqual([report]);expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('devexam_state_v2_javascript')).signedReport)).toEqual(report);
});
test('teacher imports old/new reports, filters exams/groups/name, exports filtered CSV and reviews snapshots',async({page})=>{
 await page.goto('/');await page.locator('[data-exam="javascript"]').click();await page.locator('#student-fio').fill('Новый Студент');await page.locator('#student-group').fill('ИС-22');await page.locator('#btn-start-exam').click();await page.locator('#btn-finish-exam').click();await page.locator('#confirm-modal-ok').click();await expect(page.locator('#results-screen')).toHaveClass(/active/,{timeout:20000});
 const newer=await page.evaluate(()=>JSON.parse(localStorage.getItem('devexam_state_v2_javascript')).signedReport);
 const saved=await page.evaluate(()=>localStorage.getItem('devexam_state_v2_javascript'));
 await page.locator('#results-screen [data-exam-selection]').click();await page.locator('[data-exam="html-css"]').click();await page.locator('#btn-open-teacher').click();await page.locator('#auth-modal-input').fill('admin2026');await page.locator('#auth-modal-confirm').click();await page.locator('#btn-teacher-clear').click();
 await page.locator('#teacher-file-input').setInputFiles([{name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacyReport()))},{name:'javascript.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(newer))}]);
 await expect(page.locator('#teacher-table-body tr')).toHaveCount(2);await expect(page.locator('#stat-valid')).toHaveText('2');
 await page.locator('#teacher-exam-filter').selectOption('javascript');await expect(page.locator('#teacher-table-body tr')).toHaveCount(1);await expect(page.locator('#teacher-table-body')).toContainText('JavaScript');await page.locator('#teacher-group-filter').fill('ИС-22');await page.locator('#teacher-search').fill('Новый');
 const download=page.waitForEvent('download');await page.locator('#btn-teacher-export-csv').click();const file=await download;const csv=await fs.readFile(await file.path(),'utf8');expect(csv).toContain('JavaScript');expect(csv).toContain('Новый Студент');expect(csv).not.toContain('Старый Студент');
 await page.locator('[data-teacher-review]').click();await expect(page.locator('#exam-screen')).toHaveClass(/active/);await page.locator('.tab-btn[data-task="5"]').click();await expect(page.locator('#js-view-task5 .js-checks')).toContainText('0 / 20');await page.locator('#btn-back-to-results').click();await expect(page.locator('#teacher-screen')).toHaveClass(/active/);expect(await page.evaluate(()=>localStorage.getItem('devexam_state_v2_javascript'))).toBe(saved);
 await page.locator('#teacher-exam-filter').selectOption('html-css');await page.locator('#teacher-group-filter').fill('');await page.locator('#teacher-search').fill('');await expect(page.locator('#teacher-table-body')).toContainText('Старый Студент');await page.locator('[data-teacher-review]').click();await page.locator('.tab-btn[data-task="2"]').click();await expect(page.locator('#check-result-2')).toContainText('не сохранены');
});
