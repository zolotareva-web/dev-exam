(() => {
  'use strict';
  let context;
  let departure = null;
  let departureTimer;
  let contextNoticeTimer;
  let fullScreenWasActive = false;
  const recent = new Map();
  const labels = {
    devtools_shortcut: 'Попытка открыть инструменты разработчика',
    context_menu: 'Попытка открыть контекстное меню',
    page_hidden: 'Страница экзамена была скрыта',
    window_blur: 'Окно экзамена потеряло фокус',
    fullscreen_exit: 'Выход из полноэкранного режима',
    fullscreen_unavailable: 'Браузер не включил полноэкранный режим',
    page_reloaded: 'Попытка восстановлена после перезагрузки страницы'
  };
  const active = () => context && context.active();
  const state = () => context.state();
  function record(type, details = '') {
    if (!active()) return null;
    const now = Date.now();
    if (type === 'devtools_shortcut' && now - (recent.get(type) || 0) < 1000) return null;
    recent.set(type, now);
    const event = { type, label: labels[type] || type, time: new Date(now).toISOString(), details };
    (state().securityEvents ||= []).push(event);
    context.save();
    const count = document.getElementById('guard-count');
    count.textContent = String(state().securityEvents.length);
    return event;
  }
  function warn(type, details) {
    if (!active()) return;
    document.getElementById('context-menu-notice').hidden = true;
    record(type, details);
    document.body.classList.add('exam-security-alert');
    document.getElementById('guard-message').textContent = labels[type] || type;
    document.getElementById('exam-guard-alert').hidden = false;
  }
  function returned() {
    clearTimeout(departureTimer);
    if (!active() || document.hidden || !departure) return;
    departure.returnedAt = new Date().toISOString();
    departure.durationSeconds = Math.max(0, Math.round((Date.now() - Date.parse(departure.time)) / 1000));
    departure = null;
    state().guardDeparture = null;
    context.save();
  }
  function away(type) {
    if (!active()) return;
    if (!departure) {
      warn(type);
      departure = state().securityEvents[state().securityEvents.length - 1];
      state().guardDeparture = departure;
      state().tabSwitches += 1;
    } else if (type === 'page_hidden' && departure.type === 'window_blur') {
      departure.type = type;
      departure.label = labels[type];
      document.getElementById('guard-message').textContent = labels[type];
    }
    context.save();
  }
  function keydown(event) {
    if (!active()) return;
    // Match physical keys as well: in a Russian layout KeyI produces «Ш».
    const key = /^Key[A-Z]$/.test(event.code)
      ? event.code.slice(3).toLowerCase()
      : event.key.toLowerCase();
    const tools = key === 'f12' ||
      (event.ctrlKey && event.shiftKey && ['i', 'j', 'c', 'k'].includes(key)) ||
      (event.metaKey && event.altKey && ['i', 'j', 'c'].includes(key)) ||
      ((event.ctrlKey || event.metaKey) && key === 'u');
    if (tools) {
      event.preventDefault();
      event.stopImmediatePropagation();
      warn('devtools_shortcut', event.key);
    }
  }
  function bindDocument(doc) {
    doc.addEventListener('keydown', keydown, true);
    doc.addEventListener('contextmenu', event => {
      if (!active()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      // A blocked right click is only a reminder, never a recorded incident.
      if (!document.getElementById('exam-guard-alert').hidden) return;
      const notice = document.getElementById('context-menu-notice');
      notice.hidden = false;
      clearTimeout(contextNoticeTimer);
      contextNoticeTimer = setTimeout(() => { notice.hidden = true; }, 5000);
    }, true);
  }
  function contextReminder() {
    if (!active() || !document.getElementById('exam-guard-alert').hidden) return;
    const notice=document.getElementById('context-menu-notice');notice.hidden=false;
    clearTimeout(contextNoticeTimer);contextNoticeTimer=setTimeout(()=>{notice.hidden=true;},5000);
  }
  async function enterFullscreen() {
    if (!active()) return;
    try {
      if (!document.fullscreenElement) {
        if (!document.documentElement.requestFullscreen) throw new Error('API не поддерживается');
        await document.documentElement.requestFullscreen();
      }
      fullScreenWasActive = true;
      document.getElementById('exam-guard-alert').hidden = true;
      document.body.classList.remove('exam-security-alert');
      returned();
    } catch (error) {
      warn('fullscreen_unavailable', error.name || error.message);
    }
  }
  window.ExamGuard = {
    notify(type) { if(type==='context_menu')contextReminder();else if(type==='devtools_shortcut')warn(type); },
    init(options) {
      context = options;
      bindDocument(document);
      document.getElementById('context-menu-dismiss').addEventListener('click', () => {
        document.getElementById('context-menu-notice').hidden = true;
      });
      document.getElementById('guard-return').addEventListener('click', enterFullscreen);
      document.getElementById('guard-dismiss').addEventListener('click', () => {
        document.getElementById('exam-guard-alert').hidden = true;
        if (document.fullscreenElement) document.body.classList.remove('exam-security-alert');
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) away('page_hidden'); else returned();
      });
      window.addEventListener('blur', () => {
        clearTimeout(departureTimer);
        departureTimer = setTimeout(() => {
          // Clicking the student's preview changes focus to an iframe, not another app.
          if (active() && !document.hasFocus() && document.activeElement?.tagName !== 'IFRAME') away('window_blur');
        }, 200);
      });
      window.addEventListener('focus', returned);
      document.addEventListener('fullscreenchange', () => {
        if (!active()) return;
        if (document.fullscreenElement) fullScreenWasActive = true;
        else if (fullScreenWasActive) { fullScreenWasActive = false; warn('fullscreen_exit'); }
      });
    },
    bindDocument,
    start() {
      document.getElementById('context-menu-notice').hidden = true;
      departure = null;
      recent.clear();
      document.getElementById('guard-count').textContent = '0';
      return enterFullscreen();
    },
    restore() {
      const savedDeparture = state().guardDeparture;
      departure = savedDeparture
        ? (state().securityEvents || []).find(event => event.time === savedDeparture.time && event.type === savedDeparture.type) || savedDeparture
        : null;
      returned();
      document.getElementById('guard-count').textContent = String((state().securityEvents || []).length);
      warn('page_reloaded');
    },
    finish() {
      if(departure) {
        departure.endedAt=context.state().endTime||new Date().toISOString();
        departure.durationSeconds=Math.max(0,Math.round((Date.parse(departure.endedAt)-Date.parse(departure.time))/1000));
        departure=null;context.state().guardDeparture=null;context.save();
      }
      clearTimeout(contextNoticeTimer);
      document.getElementById('context-menu-notice').hidden = true;
      returned();
      clearTimeout(departureTimer);
      document.getElementById('exam-guard-alert').hidden = true;
      document.body.classList.remove('exam-security-alert');
      fullScreenWasActive = false;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    },
    renderLog(container, events = []) {
      container.replaceChildren();
      const title = document.createElement('summary');
      title.textContent = `Журнал действий: ${events.length}`;
      container.append(title);
      const list = document.createElement('ol');
      for (const event of events) {
        const row = document.createElement('li');
        row.textContent = `${new Date(event.time).toLocaleTimeString('ru-RU')} — ${event.label || event.type}${event.durationSeconds != null ? ` (${event.durationSeconds} сек.)` : ''}`;
        list.append(row);
      }
      container.append(list);
    }
  };
})();
