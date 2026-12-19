const {test,expect}=require('@playwright/test');
const rgb=a=>`rgb(${a.join(',')})`;
function solutions(v) {
 const s=v.task2.spec,c=v.task3.spec,f=v.task4.spec,p=v.task5.spec;
 return {
 task2Html:`<h1>${s.heading1}</h1><p>${s.paragraph}</p><h2>${s.heading2}</h2><${s.listTag}>${s.listItems.map(x=>`<li>${x}</li>`).join('')}</${s.listTag}><a href="${s.linkHref}">${s.linkText}</a>`,
 task3Css:`.card{width:${c.width}px;background:${rgb(c.background)};color:${rgb(c.color)};border:${c.borderWidth}px solid ${rgb(c.borderColor)};padding:${c.padding}px;margin:${c.margin}px;box-sizing:border-box;}`,
 task4Css:`.container{width:${f.container.width}px;height:${f.container.height}px;background:${rgb(f.container.background)};display:flex;flex-direction:${f.container.flexDirection};justify-content:${f.container.justifyContent};align-items:${f.container.alignItems}}.block{color:white;display:flex;justify-content:center;align-items:center}${f.blocks.map(b=>`${b.selector}{width:${b.width}px;height:${b.height}px;background:${rgb(b.background)}}`).join('')}`,
 task5Html:`<header><strong>${p.headerTitle}</strong><nav>${p.navLinks.map(l=>`<a href="${l.href}">${l.text}</a>`).join('')}</nav></header><main><section><h2>${p.sectionTitle}</h2><div class="cards">${p.cards.map(c=>`<article><div class="image"></div><h3>${c.title}</h3><p>${c.desc}</p><div class="bottom"><span>${c.price}</span><a href="${c.btnHref}">${c.btnText}</a></div></article>`).join('')}</div></section></main><footer><span>${p.footerText}</span><a href="${p.footerLink.href}">${p.footerLink.text}</a></footer>`,
 task5Css:`*{box-sizing:border-box}body{margin:0;background:${rgb(p.pageBg)}}header,footer{background:${rgb(p.brandBg)};padding:20px;display:flex;justify-content:space-between;align-items:center}nav{display:flex;gap:20px}main{padding:30px}.cards{display:flex;justify-content:center;gap:20px}article{width:250px;background:white;border:1px solid ${rgb(p.cardBorderColor)};padding:15px}.image{width:100%;height:120px}${p.cards.map((c,i)=>`article:nth-child(${i+1}) .image{background:${rgb(c.blockColor)}}`).join('')}.bottom{display:flex;justify-content:space-between;align-items:center}.bottom a{background:${rgb(p.brandBg)};color:white;padding:8px 12px;text-decoration:none}`
 };
}
for(const variant of [1,2])test(`HTML/CSS variant ${variant}: unchanged full-score criteria and saved review`,async({page})=>{
 await page.goto('/');await page.locator('[data-exam="html-css"]').click();await page.locator('#student-fio').fill('Контроль вёрстки');await page.locator('#student-group').fill('ИС-21');
 if(!(await page.locator('#assigned-variant-label').textContent()).includes(String(variant))){await page.locator('#btn-change-variant').click();await page.locator('#auth-modal-input').fill('1234');await page.locator('#auth-modal-confirm').click();}
 await page.locator('#btn-start-exam').click();const v=await page.evaluate(v=>EXAM_DATA.variants[v],variant);const code=solutions(v);
 const ids={task2Html:'code-task2-html',task3Css:'code-task3-css',task4Css:'code-task4-css',task5Html:'code-task5-html',task5Css:'code-task5-css'};
 for(const [key,value]of Object.entries(code))await page.locator('#'+ids[key]).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'));},value);
 for(let i=0;i<v.quiz.length;i++)await page.locator(`input[name="quiz_q_${i}"][value="${v.quiz[i].correctIndex}"]`).check();
 await page.locator('#btn-finish-exam').click();await page.locator('#confirm-modal-ok').click();await expect(page.locator('#res-total-score')).toHaveText('100');
 const before=await page.evaluate(()=>localStorage.getItem('html_css_exam_state_v1'));const report=JSON.parse(before).signedReport;expect(report.taskMaxScores).toEqual([20,20,20,20,20]);expect(Object.values(report.scores)).toEqual([20,20,20,20,20]);for(const n of [2,3,4,5])expect(report.gradingResults['task'+n].checks.reduce((sum,c)=>sum+c.pts,0)).toBe(20);await page.locator('#btn-review-from-results').click();await expect(page.locator('.quiz-review-ok')).toHaveCount(10);await page.locator('.tab-btn[data-task="5"]').click();await expect(page.locator('#check-result-5')).toContainText('20 / 20');await page.locator('#btn-back-to-results').click();expect(await page.evaluate(()=>localStorage.getItem('html_css_exam_state_v1'))).toBe(before);
});
