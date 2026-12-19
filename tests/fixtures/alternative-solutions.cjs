exports.task2Formula = task => 'function '+task.fn+'(a,b){const first=Math.ceil(a/'+task.divisor+')*'+task.divisor+',last=Math.floor(b/'+task.divisor+')*'+task.divisor+';return first>last?0:(last-first+'+task.divisor+')/'+task.divisor+'*(first+last)/2;}';
exports.task2Methods = task => 'const '+task.fn+'=(a,b)=>Array.from({length:Math.max(0,b-a+1)},(_,i)=>a+i).filter(n=>n%'+task.divisor+'===0).reduce((total,n)=>total+n,0);';
exports.task3 = task => 'const '+task.fn+'=(items,minAmount,targetId)=>{const selected=items.filter(item=>item.amount>=minAmount&&item.active);const item=items.find(item=>item.id===targetId);return {total:selected.reduce((sum,item)=>sum+item.amount,0),found:item?{active:item.active,amount:item.amount,name:item.name,id:item.id}:null,names:selected.map(item=>item.name),filtered:selected.map(item=>({active:item.active,amount:item.amount,name:item.name,id:item.id}))};};';

function calculator() {
  const form=document.querySelector('#calc-form'),qty=document.querySelector('#quantity'),priority=document.querySelector('#priority'),result=document.querySelector('#result'),problem=document.querySelector('#error');
  const clear=()=>{result.textContent='';problem.textContent='';problem.className='';};
  form.oninput=clear;
  form.onchange=clear;
  form.onsubmit=function(event){
    if(!(event instanceof SubmitEvent)||!event.submitter)throw new Error('Ожидалось настоящее событие формы');
    clear();const count=qty.valueAsNumber;
    if(!(Number.isInteger(count)&&count>=1&&count<=10)){problem.textContent='Проверьте количество';problem.className='error';}
    else result.innerHTML='<strong>'+Number(priority.value)*count*UNIT_PRICE+'</strong>';
    return false;
  };
  document.querySelector('#reset').onclick=()=>{form.reset();clear();};
}

function application() {
  let records=INITIAL_RECORDS;
  const form=document.querySelector('#record-form'),list=document.querySelector('#list'),filter=document.querySelector('#filter'),title=document.querySelector('#title'),amount=document.querySelector('#amount'),problem=document.querySelector('#error'),summary=document.querySelector('#stats');
  const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const show=()=>{
    list.innerHTML=records.filter(r=>filter.value==='all'||r.status===filter.value).map(r=>'<li data-id="'+r.id+'"><span class="title">\n<strong>'+escape(r.title)+'</strong>\n</span><span class="amount">'+r.amount.toLocaleString('ru-RU')+' ₽</span><span class="status"> '+r.status+' </span><button class="toggle-status"><span>Изменить</span></button><button class="delete"><span>Удалить</span></button></li>').join('');
    summary.textContent='Всего: '+records.length+';\n Завершено: '+records.filter(r=>r.status==='done').length+';\n Сумма: '+records.reduce((sum,r)=>sum+r.amount,0);
  };
  form.onsubmit=function(){
    const text=title.value.trim(),price=+amount.value;
    if(text.length<3||!amount.value.trim()||!(price>0)||!Number.isFinite(price)){problem.textContent='Ошибка ввода';return false;}
    const id=records.reduce((max,r)=>Math.max(max,r.id),0)+1;
    records=records.concat({status:'new',amount:price,title:text,id});
    problem.textContent='';form.reset();show();return false;
  };
  filter.onchange=show;
  list.onclick=event=>{
    const button=event.target.closest('button');if(!button)return;const id=Number(button.closest('li').dataset.id);
    if(button.matches('.delete'))records=records.filter(r=>r.id!==id);
    if(button.matches('.toggle-status'))records=records.map(r=>r.id===id?{...r,status:r.status==='new'?'done':'new'}:r);
    show();
  };
  show();
}

const initialize=(fn,hook)=> (hook==='load'?'window':'document')+'.addEventListener("'+hook+'",'+fn+');';
exports.task4=(task,hook='DOMContentLoaded')=>initialize(calculator.toString().replace('UNIT_PRICE',String(task.multiplier)),hook);
exports.task5=(task,hook='DOMContentLoaded')=>initialize(application.toString().replace('INITIAL_RECORDS',JSON.stringify(task.records)),hook);
