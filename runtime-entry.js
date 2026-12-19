import { parse } from 'acorn';
import { generate } from 'astring';

const guardStatement = () => ({type:'ExpressionStatement',expression:{type:'CallExpression',callee:{type:'Identifier',name:'__devexamBudget'},arguments:[],optional:false}});
function instrument(source) {
  if (source.length > 100000) throw new Error('Код превышает допустимый размер 100 КБ.');
  let tree;
  try { tree = parse(source, { ecmaVersion:'latest', sourceType:'script', locations:true }); }
  catch (error) { throw new Error(`Синтаксическая ошибка, строка ${error.loc?.line || '?'}: ${error.message}`); }
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (['ImportExpression','AwaitExpression'].includes(node.type) || node.async || node.generator) throw new Error('В этом экзамене используется синхронный JavaScript без import, async и генераторов.');
    if (node.type === 'Identifier' && node.name.startsWith('__devexam')) throw new Error('Имена с префиксом __devexam зарезервированы средой выполнения.');
    for (const [key, value] of Object.entries(node)) {
      if (key === 'loc') continue;
      if (Array.isArray(value)) value.forEach(visit); else if (value && typeof value === 'object') visit(value);
    }
    // Keep an observation-only reference to the required model even if it is
    // declared inside DOMContentLoaded/load or reassigned by filter().
    const statements = ['Program','BlockStatement'].includes(node.type) ? 'body' : node.type === 'SwitchCase' ? 'consequent' : null;
    if(statements)node[statements]=node[statements].flatMap(statement=>{
      const capture=statement.type==='VariableDeclaration'&&statement.declarations.some(declaration=>declaration.id.type==='Identifier'&&declaration.id.name==='records');
      return capture?[statement,{type:'ExpressionStatement',expression:{type:'CallExpression',callee:{type:'Identifier',name:'__devexamCaptureRecords'},arguments:[{type:'ArrowFunctionExpression',params:[],body:{type:'Identifier',name:'records'},expression:true,async:false,generator:false}],optional:false}}]:[statement];
    });
    if (['ForStatement','ForInStatement','ForOfStatement','WhileStatement','DoWhileStatement'].includes(node.type)) {
      if (node.body.type !== 'BlockStatement') node.body = {type:'BlockStatement',body:[node.body]};
      node.body.body.unshift(guardStatement());
    }
    if (['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(node.type)) {
      if (node.body.type !== 'BlockStatement') { node.body = {type:'BlockStatement',body:[{type:'ReturnStatement',argument:node.body}]}; node.expression=false; }
      node.body.body.unshift(guardStatement());
    }
  }
  visit(tree);
  return generate(tree);
}

// Runs inside an opaque sandbox, never in the application window.
function bootstrap(config) {
  'use strict';
  const send = (kind, data) => parent.postMessage({devexam:config.token,kind,data}, '*');
  let lines=0;
  const format = value => {
    try { return typeof value === 'string' ? value : JSON.stringify(value); } catch { return String(value); }
  };
  const log = (level, values) => { if (lines++ < 100) send('console',{level,text:values.map(format).join(' ').slice(0,2000)}); };
  for (const level of ['log','warn','error']) console[level] = (...values) => log(level,values);
  addEventListener('error', event => send('error',`${event.error?.name || 'Ошибка'}: ${event.message} (строка ${event.lineno})`));
  addEventListener('unhandledrejection', () => send('error','Необработанная ошибка. Асинхронный код не входит в задания.'));
  // CSP is the primary resource boundary. Disable additional browser networking UI.
  for (const name of ['fetch','XMLHttpRequest','WebSocket','EventSource','RTCPeerConnection','webkitRTCPeerConnection','open','showOpenFilePicker','showSaveFilePicker']) {
    try { Object.defineProperty(globalThis,name,{value:()=>{throw new Error('Внешние обращения отключены');},writable:false,configurable:false}); } catch {}
  }
  document.addEventListener('click', event => { if (event.target.closest('a')) event.preventDefault(); },true);
  document.addEventListener('submit', event => { if(!config.grading)event.preventDefault(); });
  document.addEventListener('contextmenu', event => { event.preventDefault(); send('guard','context_menu'); },true);
  document.addEventListener('keydown', event => {
    const key=(event.code.startsWith('Key')?event.code.slice(3):event.key).toLowerCase();
    if(key==='f12'||(event.ctrlKey&&event.shiftKey&&['i','j','c','k'].includes(key))||((event.ctrlKey||event.metaKey)&&key==='u')) {event.preventDefault();send('guard','devtools_shortcut');}
  },true);
  if (config.workerSource) {
    const worker = new Worker(URL.createObjectURL(new Blob([config.workerSource],{type:'text/javascript'})));
    const timeout=setTimeout(()=>{worker.terminate();send('error','Превышено время выполнения (1500 мс).');send('done',null);},1500);
    worker.onmessage = event => {
      if(event.data.kind==='console') log(event.data.level,event.data.values);
      else {clearTimeout(timeout);worker.terminate();send(event.data.kind,event.data.data);send('done',null);}
    };
    worker.onerror = event => { clearTimeout(timeout);worker.terminate();send('error',event.message);send('done',null); };
  } else {
    Object.defineProperty(globalThis,'Worker',{value:()=>{throw new Error('Создание дополнительных Worker отключено');},writable:false,configurable:false});
    const script=document.createElement('script');
    script.nonce=config.nonce;
    script.textContent=config.program;
    document.body.append(script);
  }
}

const sessions = new Set();
function create({host,code,html='',css='',harness='',compute=false,onConsole=()=>{},onError=()=>{},onGuard=()=>{}}) {
  const transformed = instrument(code);
  const token=crypto.randomUUID(); const nonce=crypto.randomUUID().replaceAll('-','');
  const iframe=document.createElement('iframe');
  iframe.className='js-sandbox'; iframe.title='Изолированный результат JavaScript';
  // allow-forms enables the submit event; CSP form-action 'none' blocks navigation.
  iframe.setAttribute('sandbox','allow-scripts allow-forms');
  iframe.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; fullscreen 'none'");
  const budget=`const __devexamNow = performance.now.bind(performance); let __devexamDeadline=__devexamNow()+700, __devexamSteps=0; const __devexamBudget=()=>{if(++__devexamSteps>500000||__devexamNow()>__devexamDeadline)throw new Error('Превышено время выполнения: цикл или рекурсия');};let __devexamRecordsGetter;const __devexamCaptureRecords=getter=>{if(!__devexamRecordsGetter)__devexamRecordsGetter=getter;};const __devexamReadRecords=()=>__devexamRecordsGetter?__devexamRecordsGetter():globalThis.records;`;
  const trailer=harness || 'null';
  const common=`${budget}\n${transformed}\n;const __devexamResult=(()=>{${trailer}})();`;
  let program, workerSource;
  if(compute) {
    workerSource=`'use strict';for(const name of ['fetch','XMLHttpRequest','WebSocket','Worker','importScripts'])Object.defineProperty(self,name,{value:()=>{throw new Error('Внешние обращения отключены');},writable:false,configurable:false});let lines=0;for(const level of ['log','warn','error'])console[level]=(...values)=>{if(lines++<100)self.postMessage({kind:'console',level,values:values.map(x=>String(x).slice(0,2000)).slice(0,20)});};try{${common}\nself.postMessage({kind:'result',data:__devexamResult});}catch(error){self.postMessage({kind:'error',data:error.name+': '+error.message});}`;
  } else {
    const execute=`()=>{try{__devexamDeadline=__devexamNow()+700;__devexamSteps=0;const __devexamResult=(()=>{${trailer}})();__devexamSend('result',__devexamResult);}catch(error){__devexamSend('error',error.name+': '+error.message);}__devexamSend('done',null);}`;
    program=`(()=>{'use strict';try{${budget}\nconst __devexamPost=parent.postMessage.bind(parent);const __devexamSend=(kind,data)=>__devexamPost({devexam:${JSON.stringify(token)},kind,data},'*');const __devexamListen=window.addEventListener.bind(window),__devexamSchedule=window.setTimeout.bind(window);\nfor(const type of ['click','submit','change','input'])document.addEventListener(type,event=>{if(event.isTrusted){__devexamDeadline=__devexamNow()+700;__devexamSteps=0;}},true);\n${transformed}\n;const __devexamExecute=${execute};const __devexamAfterLoad=()=>__devexamSchedule(__devexamExecute,0);if(document.readyState==='complete')__devexamAfterLoad();else __devexamListen('load',__devexamAfterLoad,{once:true});}catch(error){parent.postMessage({devexam:${JSON.stringify(token)},kind:'error',data:error.name+': '+error.message},'*');parent.postMessage({devexam:${JSON.stringify(token)},kind:'done'},'*');}})();`;
  }
  // Only trusted exam templates enter srcdoc. Student HTML/CSS are not executable tabs.
  const policy=`default-src 'none'; script-src 'nonce-${nonce}' blob:; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; worker-src blob:; child-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'`;
  const config={token,nonce,program,workerSource,grading:Boolean(harness)};
  let resolveResult;
  let timeout;
  const promise=new Promise(resolve=>{resolveResult=resolve;});
  const result={iframe,promise,dispose(){clearTimeout(timeout);window.removeEventListener('message',receive);iframe.remove();sessions.delete(result);resolveResult({error:'Выполнение остановлено'});}};
  function receive(event) {
    if(event.source!==iframe.contentWindow||event.origin!=='null'||event.data?.devexam!==token) return;
    const {kind,data}=event.data;
    if(kind==='console')onConsole(data);
    if(kind==='guard')onGuard(data);
    if(kind==='error'){onError(String(data));resolveResult({error:String(data)});}
    if(kind==='result')resolveResult({value:data});
    if(kind==='done')clearTimeout(timeout);
  }
  window.addEventListener('message',receive);
  timeout=setTimeout(()=>{onError('Среда не ответила за 2500 мс. Выполнение остановлено.');result.dispose();},2500);
  const serializedConfig=JSON.stringify(config).replaceAll('<',String.fromCharCode(92)+'u003c');
  iframe.srcdoc=`<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><style>${css}</style></head><body>${html}<script nonce="${nonce}">(${bootstrap.toString()})(${serializedConfig});</script></body></html>`;
  host.append(iframe); sessions.add(result);return result;
}
window.ExamRuntime={instrument,create,stopAll(){for(const session of [...sessions])session.dispose();}};
