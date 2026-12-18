(() => {
  'use strict';
  const views=new Map();
  let context;
  const exam = () => window.EXAM_REGISTRY[context.state().examId];
  const esc = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function showConsole(view,level,text) {
    const row=document.createElement('div');row.className=`console-${level}`;row.textContent=text;view.console.append(row);
    while(view.console.children.length>100)view.console.firstChild.remove();
  }
  function stop(n) {const v=views.get(n);v?.session?.dispose();if(v)v.session=null;}
  function run(n) {
    const view=views.get(n), state=context.state(), task=exam().data.variants[state.variant][`task${n}`];
    stop(n);view.console.replaceChildren();
    try {view.session=window.ExamRuntime.create({host:view.preview,code:state.code[`task${n}Js`]||'',html:task.html,css:task.css,compute:n<4,
      onConsole:line=>showConsole(view,line.level,line.text),onError:error=>showConsole(view,'error',error),onGuard:type=>window.ExamGuard?.notify(type)});
      if(n<4)view.session.promise.then(result=>{if(!result.error)showConsole(view,'log','Код выполнен. Нажмите «Проверить», чтобы проверить функцию на входных данных.');});
    }catch(error){showConsole(view,'error',error.message);}
  }
  function renderChecks(n,result) {
    const panel=views.get(n).checks;
    panel.hidden=false;
    panel.innerHTML=`<div class="check-summary"><span>Критерии проверки</span><strong>${result.score} / ${result.max} б.</strong></div><ul class="check-list">${result.checks.map(c=>`<li class="check-item ${c.ok?'ok':'fail'}"><span>${c.ok?'✔':'✖'}</span><span>${esc(c.label)} (${c.ok?c.pts:0}/${c.pts})${!c.ok?`<br><small>${esc(c.reason||'Результат не соответствует условию критерия.')}</small>`:''}</span></li>`).join('')}</ul>`;
  }
  function init(options) {
    context=options;
    for(const n of [2,3,4,5]) {
      const section=document.createElement('section');section.id=`js-view-task${n}`;section.className='task-view';
      section.innerHTML=`<div class="split-workspace"><div class="pane-left"><div class="task-spec-card"><h2 class="js-title"></h2><p class="js-description"></p><ul class="js-requirements req-list"></ul><details class="js-rubric"><summary>Критерии и баллы</summary><ul></ul></details></div><div class="editor-wrapper"><div class="editor-tabs-bar"><button class="js-file-tab active" data-file="js" type="button">script.js</button>${n>=4?'<button class="js-file-tab" data-file="html" type="button">index.html</button><button class="js-file-tab" data-file="css" type="button">style.css</button>':''}<button class="js-format btn btn-outline btn-sm" type="button">Форматировать</button></div><div class="js-editors"></div></div></div><div class="pane-right"><div class="preview-bar"><span>${n<4?'Выполнение функции':'Интерактивный предпросмотр'}</span><div class="preview-actions"><button class="js-run btn btn-primary btn-sm" type="button">Запустить код</button><button class="js-restart btn btn-outline btn-sm" type="button">Перезапустить</button><button class="js-check btn btn-check btn-sm" type="button">Проверить</button></div></div><div class="js-preview"></div><div class="js-console" aria-label="Консоль JavaScript" role="log"></div><div class="check-panel js-checks" hidden></div></div></div>`;
      document.querySelector('.exam-workspace').append(section);
      const view={section,console:section.querySelector('.js-console'),preview:section.querySelector('.js-preview'),checks:section.querySelector('.js-checks'),fields:{}};views.set(n,view);
      if(n<4)view.preview.classList.add('compute-preview');
      for(const file of n>=4?['js','html','css']:['js']) {
        const box=document.createElement('div');box.className=`code-editor-box js-editor-pane${file==='js'?' active':''}`;box.dataset.file=file;
        box.innerHTML=`<div class="line-numbers" aria-hidden="true">1</div><textarea class="code-textarea" id="code-js-task${n}-${file}" spellcheck="false" aria-label="${file}"></textarea>`;
        section.querySelector('.js-editors').append(box);const ta=box.querySelector('textarea');view.fields[file]=ta;
        if(file!=='js'){ta.readOnly=true;ta.dataset.locked='true';}
        const changed=()=>{if(context.review()||file!=='js'||exam().mode!=='javascript')return;context.state().code[`task${n}Js`]=ta.value;context.save();};
        ta.addEventListener('input',()=>{window.ExamEditor?.sync(ta.id);changed();});
        window.ExamEditor?.create(ta,file==='js'?'javascript':file,changed);
      }
      section.querySelectorAll('.js-file-tab').forEach(button=>button.addEventListener('click',()=>{
        section.querySelectorAll('.js-file-tab').forEach(b=>b.classList.toggle('active',b===button));
        section.querySelectorAll('.js-editor-pane').forEach(p=>p.classList.toggle('active',p.dataset.file===button.dataset.file));window.ExamEditor?.layout();
      }));
      section.querySelector('.js-format').addEventListener('click',()=>{if(!context.review())window.ExamEditor?.format(view.fields.js.id);});
      section.querySelector('.js-run').addEventListener('click',()=>run(n));section.querySelector('.js-restart').addEventListener('click',()=>run(n));
      section.querySelector('.js-check').addEventListener('click',async()=>{
        if(context.review())return;
        const button=section.querySelector('.js-check');button.disabled=true;
        try {renderChecks(n,await grade(n,context.state().code[`task${n}Js`]||'',context.state().variant));}finally{button.disabled=false;}
      });
    }
  }
  function render() {
    const state=context.state(),v=exam().data.variants[state.variant];
    for(const [n,view] of views) {
      stop(n);view.preview.replaceChildren();view.console.replaceChildren();const task=v[`task${n}`];
      view.section.querySelector('.js-title').textContent=`Задание ${n}. ${task.title} · ${exam().points[n-1]} баллов`;
      view.section.querySelector('.js-description').textContent=task.description;
      view.section.querySelector('.js-requirements').innerHTML=(task.requirements||[]).map(x=>`<li>${esc(x)}</li>`).join('');
      view.section.querySelector('.js-rubric ul').innerHTML=task.rubric.map(c=>`<li>${esc(c.label)} — ${c.pts} б.</li>`).join('');
      for(const [file,ta] of Object.entries(view.fields)) {
        ta.value=file==='js'?(state.code[`task${n}Js`]||''):task[file];ta.readOnly=context.review()||file!=='js';window.ExamEditor?.sync(ta.id);
      }
      view.checks.hidden=true;
      view.section.querySelector('.js-check').hidden=context.review();view.section.querySelector('.js-format').disabled=context.review();
      if(context.review()) {
        const result=state.results?.tasks?.[`task${n}`];
        if(result)renderChecks(n,result);else showConsole(view,'warn','В этом старом отчёте подробные критерии не сохранены. Повторная проверка не выполняется.');
      }
    }
  }
  function computational(task,n,id) {
    const f=task.fn;const requireFn=`if(typeof ${f}!=='function')throw new Error('Функция ${f} не найдена');const f=${f};const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));`;
    if(n===2) {
      const d=task.divisor;
      const ranges={normal:[[1,20],[5,30]],negative:[[-20,-1],[-8,8]],boundary:[[d,d],[1,1]],reverse:[[9,2],[0,-1]]}[id];
      return requireFn+ranges.map(([a,b])=>{let sum=0;for(let x=a;x<=b;x++)if(x%d===0)sum+=x;return `if(f(${a},${b})!==${sum})throw new Error('Неверный результат для диапазона ${a}…${b}');`;}).join('')+'return true;';
    }
    const cases=[{items:task.items,min:800,id:task.items[0].id},{items:[],min:0,id:99},{items:[{id:7,name:'A',amount:20,active:true},{id:8,name:'B',amount:20,active:false},{id:9,name:'C',amount:35,active:true}],min:20,id:100}];
    return requireFn+cases.map(c=>{
      const filtered=c.items.filter(x=>x.active&&x.amount>=c.min),expected={filter:filtered,names:filtered.map(x=>x.name),total:filtered.reduce((s,x)=>s+x.amount,0),find:c.items.find(x=>x.id===c.id)||null}[id],key={filter:'filtered',names:'names',total:'total',find:'found'}[id];
      return `{const items=${JSON.stringify(c.items)},before=JSON.stringify(items);const r=f(items,${c.min},${c.id});if(!r||!same(r.${key},${JSON.stringify(expected)})${id==='find'?'||JSON.stringify(items)!==before':''})throw new Error('Неверная операция ${key}, в том числе на граничных данных');}`;
    }).join('')+'return true;';
  }
  const helpers=`const $=s=>document.querySelector(s);const set=(s,v,type='input')=>{const el=$(s);el.value=String(v);el.dispatchEvent(new Event(type,{bubbles:true}));};const submit=s=>$(s).dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));const assert=(ok,message)=>{if(!ok)throw new Error(message);};`;
  function dom(task,n,id) {
    if(n===4) {
      const calc=()=>`set('#quantity',3);set('#priority',2,'change');submit('#calc-form');assert(Number($('#result').textContent)===${6*task.multiplier},'Неверный расчёт по значениям формы');`;
      return helpers+{
        submit:`set('#quantity',2);submit('#calc-form');assert(Number($('#result').textContent)===${2*task.multiplier},'Ожидался расчёт количества 2');assert(!$('#error').textContent.trim(),'Ошибка не очищена');`,
        priority:calc(),
        validation:`for(const value of ['',0,11,1.5]){set('#quantity',value);submit('#calc-form');assert($('#error').textContent.trim()&&$('#error').classList.contains('error'),'Нет сообщения или класса error для '+value);assert(!$('#result').textContent.trim(),'Результат не очищен при неверном вводе');}`,
        events:calc()+`set('#quantity',4);assert(!$('#result').textContent.trim(),'Input не очищает результат');submit('#calc-form');set('#priority',1,'change');assert(!$('#result').textContent.trim(),'Change не очищает результат');`,
        reset:calc()+`$('#reset').click();assert($('#quantity').value==='1'&&$('#priority').value==='1'&&!$('#result').textContent.trim()&&!$('#error').textContent.trim(),'Сброс не вернул исходное состояние');`
      }[id]+'return true;';
    }
    const records=task.records;
    const basics=`const rows=()=>[...document.querySelectorAll('#list > li')];const row=id=>rows().find(el=>el.dataset.id===String(id));const add=(title='Новая запись',amount=123)=>{set('#title',title);set('#amount',amount);submit('#record-form');};const stats=()=>{const text=$('#stats').textContent;const expected='Всего: '+records.length+'; Завершено: '+records.filter(x=>x.status==='done').length+'; Сумма: '+records.reduce((s,x)=>s+x.amount,0);assert(text.trim()===expected,'Статистика не соответствует ВСЕМ объектам массива');};`;
    const tests={
      initial:`assert(rows().length===records.length,'Не показан исходный массив');for(const r of records){const el=row(r.id);assert(el&&el.querySelector('.title')?.textContent===r.title&&Number(el.querySelector('.amount')?.textContent)===r.amount&&el.querySelector('.status')?.textContent===r.status&&el.querySelector('.toggle-status')&&el.querySelector('.delete'),'Неверные данные или структура строки');}`,
      add:`const before=records.length;add('  Новая запись  ',123);add('Вторая запись',234);assert(records.length===before+2&&rows().length===records.length,'Повторное добавление не работает');const a=records.at(-2),b=records.at(-1);assert(a.title==='Новая запись'&&a.amount===123&&a.status==='new'&&typeof a.id==='number'&&new Set(records.map(x=>x.id)).size===records.length&&b.amount===234,'Поля или id новых объектов неверны');assert(!$('#title').value&&!$('#amount').value&&!$('#error').textContent.trim(),'Форма и ошибка не очищены');`,
      validation:`const before=records.length;for(const [title,amount] of [['',1],['ab',1],['   ',2],['Корректно',''],['Корректно',0],['Корректно',-2]]){add(title,amount);assert(records.length===before&&rows().length===before&&$('#error').textContent.trim(),'Ошибочный ввод добавлен или не показана ошибка');}add('Корректно',25);assert(records.length===before+1&&!$('#error').textContent.trim(),'После исправления данных ошибка не очищена');`,
      status:`const id=records[0].id;row(id).querySelector('.toggle-status').click();assert(records[0].status==='done'&&row(id).querySelector('.status').textContent==='done','Статус не обновлён');row(id).querySelector('.toggle-status').click();assert(records[0].status==='new'&&row(id).querySelector('.status').textContent==='new','Обратное переключение не работает');`,
      filter:`for(const value of ['new','done','all']){set('#filter',value,'change');const expected=records.filter(x=>value==='all'||x.status===value);assert(rows().length===expected.length&&expected.every(r=>row(r.id)),'Фильтр '+value+' неверен');}set('#filter','done','change');const before=rows().length;add();assert($('#filter').value==='done'&&rows().length===before,'Добавление сбросило фильтр');row(records.find(x=>x.status==='done').id).querySelector('.toggle-status').click();assert($('#filter').value==='done'&&rows().length===0,'Изменение статуса сбросило фильтр');set('#filter','new','change');const count=rows().length;row(records[0].id).querySelector('.delete').click();assert($('#filter').value==='new'&&rows().length===count-1,'Удаление сбросило фильтр');`,
      delete:`const id=records[0].id,before=records.length;row(id).querySelector('.delete').click();assert(records.length===before-1&&!records.some(x=>x.id===id)&&!row(id),'Удалён неверный объект или массив не обновлён');`,
      stats:`stats();add();stats();row(records[0].id).querySelector('.toggle-status').click();stats();row(records[1].id).querySelector('.delete').click();stats();set('#filter','done','change');stats();`,
      text:`const title='<img src=x onerror=alert(1)>';add(title,50);const el=rows().find(el=>el.querySelector('.title')?.textContent===title);assert(el&&!el.querySelector('.title img'),'Пользовательская строка интерпретируется как HTML');`
    };
    return helpers+basics+tests[id]+'return true;';
  }
  async function grade(n,code,variant) {
    const task=exam().data.variants[variant][`task${n}`],checks=[];
    for(const criterion of task.rubric) {
      let session;
      try {
        session=window.ExamRuntime.create({host:document.getElementById('js-check-host'),code,html:task.html,css:task.css,compute:n<4,harness:n<4?computational(task,n,criterion.id):dom(task,n,criterion.id)});
        const result=await session.promise;
        checks.push({...criterion,ok:result.value===true,reason:result.error|| (result.value===true?'':'Результат не соответствует критерию.')});
      }catch(error){checks.push({...criterion,ok:false,reason:error.message});}finally{session?.dispose();}
    }
    return {score:checks.reduce((s,c)=>s+(c.ok?c.pts:0),0),max:task.rubric.reduce((s,c)=>s+c.pts,0),checks};
  }
  window.JavaScriptExam={init,render,run,grade,stopAll(){for(const n of views.keys())stop(n);}};
})();
