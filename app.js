(() => {
  "use strict";

  let STORAGE_KEY = "html_css_exam_state_v1";
  let selectedExamId = 'html-css';
  const activeExam = () => window.EXAM_REGISTRY[selectedExamId];
  const isJavaScript = () => activeExam().mode === 'javascript';
  const examForReport = report => window.EXAM_REGISTRY[report.examId || 'html-css'] || window.EXAM_REGISTRY['html-css'];
  const legacyPoints={'html-css':[20,15,15,20,30],javascript:[20,10,15,15,40]};
  function reportTaskPoints(report) {
    if(Array.isArray(report.taskMaxScores)&&report.taskMaxScores.length===5&&report.taskMaxScores.every(n=>Number.isFinite(n)&&n>0))return report.taskMaxScores;
    return (legacyPoints[report.examId||'html-css']||legacyPoints['html-css']).map((max,i)=>Number(report.gradingResults?.[`task${i+1}`]?.max)||max);
  }
  const taskMax = n => isReviewMode&&state.signedReport?reportTaskPoints(state.signedReport)[n-1]:activeExam().points[n-1];
  let reviewReturnState = null;
  let finishing = false;
  let finishPromise = null;
  const ARCHIVE_KEY = "html_css_exam_archive_v1";
  const TEACHER_PIN = "1234";
  const TEACHER_PASSWORD = "admin2026";
  const SECRET_SALT = "EXAM_SECRET_2026";

  // ==========================
  // 1. Чистый JS SHA-256 (работает офлайн на file://)
  // ==========================
  function utf8ToBytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(str);
    }
    const encoded = unescape(encodeURIComponent(str));
    const bytes = new Uint8Array(encoded.length);
    for (let i = 0; i < encoded.length; i++) {
      bytes[i] = encoded.charCodeAt(i);
    }
    return bytes;
  }

  function sha256(message) {
    const K = new Uint32Array([
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ]);

    const bytes = utf8ToBytes(message);
    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(bytes);
    padded[bytes.length] = 0x80;

    const view = new DataView(padded.buffer);
    const highBits = Math.floor(bitLen / 0x100000000);
    const lowBits = bitLen >>> 0;
    view.setUint32(paddedLen - 8, highBits, false);
    view.setUint32(paddedLen - 4, lowBits, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;

    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));

    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i++) {
        w[i] = view.getUint32(offset + i * 4, false);
      }
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;

      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;

        h = g;
        g = f;
        f = e;
        e = (d + temp1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0;
      h1 = (h1 + b) >>> 0;
      h2 = (h2 + c) >>> 0;
      h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0;
      h5 = (h5 + f) >>> 0;
      h6 = (h6 + g) >>> 0;
      h7 = (h7 + h) >>> 0;
    }

    return [h0, h1, h2, h3, h4, h5, h6, h7]
      .map((val) => val.toString(16).padStart(8, "0"))
      .join("");
  }

  function canonicalScoresString(scores) {
    const s = scores || {};
    return JSON.stringify({
      task1: Number(s.task1 ?? 0),
      task2: Number(s.task2 ?? 0),
      task3: Number(s.task3 ?? 0),
      task4: Number(s.task4 ?? 0),
      task5: Number(s.task5 ?? 0)
    });
  }

  function canonicalCodeString(code) {
    const c = code || {};
    return JSON.stringify({
      task2Html: String(c.task2Html || ""),
      task3Css: String(c.task3Css || ""),
      task4Css: String(c.task4Css || ""),
      task5Html: String(c.task5Html || ""),
      task5Css: String(c.task5Css || "")
    });
  }

  function computeReportSignature(report) {
    if (report.signatureVersion >= 3) return sha256(JSON.stringify({...report,signature:undefined}) + '|' + SECRET_SALT);
    const payload = [
      String(report.fio || ""),
      String(report.group || ""),
      String(report.variant || ""),
      String(report.totalScore ?? ""),
      canonicalScoresString(report.scores),
      canonicalCodeString(report.code),
      String(report.timeSpentSeconds ?? 0),
      ...(report.signatureVersion >= 2 ? [String(report.tabSwitches ?? 0), JSON.stringify(report.securityEvents || [])] : []),
      SECRET_SALT
    ].join("|");
    return sha256(payload);
  }

  // ==========================
  // 2. Состояние и утилиты
  // ==========================
  function createDefaultState() {
    return {
      status: "idle",
      examId: selectedExamId,
      fio: "",
      group: "",
      variant: 1,
      manualVariant: false,
      sessionId: "",
      startTime: null,
      endTime: null,
      finishReason: "",
      totalDuration: activeExam().duration,
      remainingSeconds: activeExam().duration,
      tabSwitches: 0,
      securityEvents: [],
      guardDeparture: null,
      activeTask: 1,
      quizOrder: [],
      quizAnswers: {},
      code: {
        task2Html: "",
        task3Css: "",
        task4Css: "",
        task5Html: "",
        task5Css: ""
      },
      results: null,
      signedReport: null
    };
  }

  let state = createDefaultState();
  let timerInterval = null;
  const previewDebounces = new Map();
  let teacherReports = [];
  let lockedReportSnapshot = null;
  let tamperObserver = null;
  let tamperInterval = null;
  let isRestoringCertificate = false;
  let tamperAlertTriggered = false;
  let isReviewMode = false;

  function saveState() {
    if (isReviewMode) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Игнорируем переполнение хранилища
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Object.assign(createDefaultState(), parsed);
    } catch (e) {
      return null;
    }
  }

  function loadLocalArchive() {
    try {
      const raw = localStorage.getItem(ARCHIVE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveToLocalArchive(report) {
    try {
      const archive = loadLocalArchive();
      const exists = archive.some(
        (r) => r.sessionId === report.sessionId && r.signature === report.signature
      );
      if (!exists) {
        archive.push(report);
        localStorage.setItem(ARCHIVE_KEY, JSON.stringify(archive));
      }
    } catch (e) {
      // Игнорируем переполнение хранилища
    }
  }

  function hashFioToVariant(fio) {
    const clean = fio.trim().toLowerCase();
    if (!clean) return 1;
    let hash = 2166136261;
    for (let i = 0; i < clean.length; i++) {
      hash ^= clean.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (Math.abs(hash) % 2) + 1;
  }

  function generateSessionId() {
    const rnd = () => Math.floor((1 + Math.random()) * 0x10000).toString(16).substring(1);
    return `${rnd()}${rnd()}-${rnd()}-${Date.now().toString(36)}`;
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatTimer(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function formatDurationVerbose(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm} мин ${ss} сек`;
  }

  function formatFinishDateTime(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg, type = "info") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast ${type === "warn" ? "toast-warn" : type === "err" ? "toast-err" : ""}`;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3600);
  }

  function switchScreen(screenId) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    document.getElementById(screenId).classList.add("active");
    window.ExamEditor?.layout();
  }

  // ==========================
  // 3. Модальное окно авторизации (PIN / пароль)
  // ==========================
  function openAuthModal({ title, desc, expectedCode, placeholder, onSuccess }) {
    const modal = document.getElementById("auth-modal");
    const titleEl = document.getElementById("auth-modal-title");
    const descEl = document.getElementById("auth-modal-desc");
    const input = document.getElementById("auth-modal-input");
    const errorEl = document.getElementById("auth-modal-error");
    const btnOk = document.getElementById("auth-modal-confirm");
    const btnCancel = document.getElementById("auth-modal-cancel");

    titleEl.textContent = title;
    descEl.textContent = desc;
    input.value = "";
    input.placeholder = placeholder || "Введите код";
    errorEl.classList.add("hidden");
    modal.classList.remove("hidden");
    setTimeout(() => input.focus(), 20);

    const cleanup = () => {
      modal.classList.add("hidden");
      btnOk.onclick = null;
      btnCancel.onclick = null;
      input.onkeydown = null;
    };

    const submit = () => {
      if (input.value.trim() === expectedCode) {
        cleanup();
        onSuccess();
      } else {
        errorEl.classList.remove("hidden");
        input.select();
      }
    };

    btnOk.onclick = submit;
    btnCancel.onclick = cleanup;
    input.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        submit();
      } else if (e.key === "Escape") {
        cleanup();
      }
    };
  }

  // ==========================
  // 4. Редакторы кода (нумерация строк и поддержка Tab)
  // ==========================
  function updateLineNumbers(textarea) {
    window.ExamEditor?.sync(textarea.id);
    const box = textarea.closest(".code-editor-box");
    if (!box) return;
    const gutter = box.querySelector(".line-numbers");
    if (!gutter) return;
    const lineCount = Math.max(1, textarea.value.split("\n").length);
    const nums = [];
    for (let i = 1; i <= lineCount; i++) {
      nums.push(i);
    }
    gutter.textContent = nums.join("\n");
    gutter.scrollTop = textarea.scrollTop;
  }

  function setupCodeEditors() {
    document.querySelectorAll('.iframe-wrap').forEach((wrap) => {
      const label = document.createElement('div');
      label.className = 'preview-live-label';
      label.textContent = 'Результат вашего кода · обновляется автоматически';
      wrap.before(label);
    });
    const mappings = [
      { id: "code-task2-html", key: "task2Html", previewTask: 2 },
      { id: "code-task3-css", key: "task3Css", previewTask: 3 },
      { id: "code-task4-css", key: "task4Css", previewTask: 4 },
      { id: "code-task5-html", key: "task5Html", previewTask: 5 },
      { id: "code-task5-css", key: "task5Css", previewTask: 5 }
    ];

    mappings.forEach(({ id, key, previewTask }) => {
      const ta = document.getElementById(id);
      if (!ta) return;

      const onCodeChange = () => {
        if (isReviewMode) return;
        state.code[key] = ta.value;
        updateLineNumbers(ta);
        saveState();
        clearTimeout(previewDebounces.get(previewTask));
        previewDebounces.set(previewTask, setTimeout(() => updatePreview(previewTask), 250));
      };
      ta.addEventListener("input", onCodeChange);
      if (window.ExamEditor && location.protocol !== "file:") {
        window.ExamEditor.create(ta, key.endsWith("Html") ? "html" : "css", onCodeChange);
        const toolbar = ta.closest(".editor-wrapper").querySelector(".editor-bar") ||
          document.querySelector(".editor-tabs-bar");
        const format = document.createElement("button");
        format.type = "button";
        format.className = "btn btn-outline btn-sm editor-format";
        format.textContent = "Форматировать";
        format.dataset.formatEditor = id;
        format.addEventListener("click", () => window.ExamEditor.format(id));
        toolbar.append(format);
      }

      ta.addEventListener("scroll", () => {
        const gutter = ta.closest(".code-editor-box").querySelector(".line-numbers");
        if (gutter) gutter.scrollTop = ta.scrollTop;
      });

      ta.addEventListener("keydown", (e) => {
        if (isReviewMode) return;
        if (e.key === "Tab") {
          e.preventDefault();
          const start = ta.selectionStart;
          const end = ta.selectionEnd;
          ta.value = ta.value.substring(0, start) + "  " + ta.value.substring(end);
          ta.selectionStart = ta.selectionEnd = start + 2;
          ta.dispatchEvent(new Event("input"));
        }
      });
    });

    document.querySelectorAll(".editor-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.editorTab;
        document.querySelectorAll(".editor-tab-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById("t5-editor-html-wrap").classList.toggle("active", tab === "html");
        document.getElementById("t5-editor-css-wrap").classList.toggle("active", tab === "css");
        const activeTa = document.getElementById(tab === "html" ? "code-task5-html" : "code-task5-css");
        updateLineNumbers(activeTa);
        document.querySelectorAll(".editor-tabs-bar .editor-format").forEach((button) => {
          button.hidden = button.dataset.formatEditor !== activeTa.id;
        });
        window.ExamEditor?.layout();
      });
    });
    document.querySelector('[data-format-editor="code-task5-css"]')?.setAttribute("hidden", "");
    document.getElementById('btn-toggle-mockup-5').textContent = 'Скрыть образец макета';
    if (location.protocol === "file:" || !window.ExamEditor) {
      const notice = document.createElement("div");
      notice.className = "editor-launch-notice";
      notice.textContent = "Для редактора с подсказками запустите Start-Exam.cmd и откройте http://127.0.0.1:8080. Сейчас доступен простой текстовый редактор.";
      document.body.prepend(notice);
    }
  }

  // ==========================
  // 5. Рендеринг заданий и предпросмотр
  // ==========================
  function renderVariantContent() {
    const v = activeExam().data.variants[state.variant];

    document.getElementById("hdr-student-name").textContent = state.fio;
    document.getElementById("hdr-student-group").textContent = state.group;
    document.getElementById("hdr-student-variant").textContent = v.name;

    renderQuiz();
    if (isJavaScript()) { window.JavaScriptExam.render(); return; }

    document.getElementById("t2-desc").textContent = v.task2.description;
    document.getElementById("t2-reqs").innerHTML = v.task2.requirements.map((r) => `<li>${escapeHtml(r)}</li>`).join("");
    document.querySelector('#view-task2 .pts-tag').textContent=`${taskMax(2)} баллов`;

    document.getElementById("t3-title").innerHTML = `${escapeHtml(v.task3.title)} <span class="pts-tag">${taskMax(3)} баллов</span>`;
    document.getElementById("t3-desc").textContent = v.task3.description;
    document.getElementById("t3-reqs").innerHTML = v.task3.requirements.map((r) => `<li>${escapeHtml(r)}</li>`).join("");
    document.getElementById("t3-readonly-html").textContent = v.task3.readonlyHtml;

    document.getElementById("t4-title").innerHTML = `${escapeHtml(v.task4.title)} <span class="pts-tag">${taskMax(4)} баллов</span>`;
    document.getElementById("t4-desc").textContent = v.task4.description;
    document.getElementById("t4-reqs").innerHTML = v.task4.requirements.map((r) => `<li>${escapeHtml(r)}</li>`).join("");
    document.getElementById("t4-readonly-html").textContent = v.task4.readonlyHtml;
    renderTask4Mockup(v.task4.spec);

    document.getElementById("t5-title").innerHTML = `${escapeHtml(v.task5.title)} <span class="pts-tag">${taskMax(5)} баллов</span>`;
    document.getElementById("t5-desc").textContent = v.task5.description;
    document.getElementById("t5-reqs").innerHTML = v.task5.requirements.map((r) => `<li>${escapeHtml(r)}</li>`).join("");
    renderTask5Mockup(v.task5.spec);

    const fieldMap = [
      ["code-task2-html", "task2Html"],
      ["code-task3-css", "task3Css"],
      ["code-task4-css", "task4Css"],
      ["code-task5-html", "task5Html"],
      ["code-task5-css", "task5Css"]
    ];
    fieldMap.forEach(([id, key]) => {
      const ta = document.getElementById(id);
      ta.value = state.code[key] || "";
      updateLineNumbers(ta);
    });

    [2, 3, 4, 5].forEach((n) => {
      document.getElementById(`check-result-${n}`).classList.add("hidden");
      updatePreview(n);
    });
  }

  function renderTask4Mockup(spec) {
    const c = spec.container;
    const bgCss = `rgb(${c.background.join(",")})`;
    const blocksHtml = spec.blocks
      .map((b, i) => {
        const bBg = `rgb(${b.background.join(",")})`;
        return `<div style="width:${b.width}px;height:${b.height}px;background:${bBg};color:#ffffff;display:flex;justify-content:center;align-items:center;font-weight:700;font-family:sans-serif;">${i + 1}</div>`;
      })
      .join("");

    document.getElementById("mockup-render-4").innerHTML = `
      <div style="width:${c.width}px;height:${c.height}px;background:${bgCss};display:flex;flex-direction:${c.flexDirection};justify-content:${c.justifyContent};align-items:${c.alignItems};margin:0 auto;border:1px solid #cbd5e1;">
        ${blocksHtml}
      </div>
    `;
  }

  function renderTask5Mockup(spec) {
    const pageBg = `rgb(${spec.pageBg.join(",")})`;
    const brandBg = `rgb(${spec.brandBg.join(",")})`;
    const borderCol = `rgb(${spec.cardBorderColor.join(",")})`;

    const navHtml = spec.navLinks.map((l) => `<span>${escapeHtml(l.text)}</span>`).join("");

    const cardsHtml = spec.cards
      .map((c) => {
        const blockCol = `rgb(${c.blockColor.join(",")})`;
        return `
          <div class="ref5-card" style="border-color:${borderCol};">
            <div class="ref5-img" style="background:${blockCol};"></div>
            <div class="ref5-card-title">${escapeHtml(c.title)}</div>
            <div class="ref5-card-desc">${escapeHtml(c.desc)}</div>
            <div class="ref5-card-bottom">
              <span class="ref5-price">${escapeHtml(c.price)}</span>
              <span class="ref5-btn" style="background:${brandBg};">${escapeHtml(c.btnText)}</span>
            </div>
          </div>
        `;
      })
      .join("");

    document.getElementById("mockup-render-5").innerHTML = `
      <div class="ref5-page" style="background:${pageBg};">
        <div class="ref5-header" style="background:${brandBg};">
          <div class="ref5-logo">${escapeHtml(spec.headerTitle)}</div>
          <div class="ref5-nav">${navHtml}</div>
        </div>
        <div class="ref5-main">
          <div class="ref5-sec-title">${escapeHtml(spec.sectionTitle)}</div>
          <div class="ref5-cards">${cardsHtml}</div>
        </div>
        <div class="ref5-footer" style="background:${brandBg};">
          <span>${escapeHtml(spec.footerText)}</span>
          <span>${escapeHtml(spec.footerLink.text)}</span>
        </div>
      </div>
    `;
  }

  function renderQuiz() {
    const quiz = isReviewMode && state.signedReport?.quizSnapshot ? state.signedReport.quizSnapshot : activeExam().data.variants[state.variant].quiz;
    const container = document.getElementById("quiz-questions-list");
    container.innerHTML = "";

    const quizOrder = state.quizOrder.length ? state.quizOrder : quiz.map((q,i)=>({origIdx:i,optionOrder:q.options.map((_,j)=>j)}));
    quizOrder.forEach((entry, displayIndex) => {
      const q = quiz[entry.origIdx];
      const card = document.createElement("div");
      card.className = "quiz-card";

      const chosen = state.quizAnswers[entry.origIdx];
      const isCorrect = chosen === q.correctIndex;

      if (isReviewMode) {
        const head = document.createElement("div");
        head.className = "quiz-card-head";

        const title = document.createElement("div");
        title.className = "quiz-question-title";
        title.textContent = `${displayIndex + 1}. ${q.question}`;

        const badge = document.createElement("span");
        badge.className = `quiz-review-badge ${isCorrect ? "quiz-review-ok" : chosen === undefined ? "quiz-review-unanswered" : "quiz-review-fail"}`;
        badge.textContent = isCorrect
          ? `✔ Верно (+${20/quiz.length} б.)`
          : chosen === undefined
          ? `Без ответа (0/${20/quiz.length} б.)`
          : `✖ Неверно (0/${20/quiz.length} б.)`;

        head.appendChild(title);
        head.appendChild(badge);
        card.appendChild(head);
      } else {
        const title = document.createElement("div");
        title.className = "quiz-question-title";
        title.textContent = `${displayIndex + 1}. ${q.question}`;
        card.appendChild(title);
      }

      const optsWrap = document.createElement("div");
      optsWrap.className = "quiz-options";

      entry.optionOrder.forEach((origOptIdx) => {
        const label = document.createElement("label");
        let cls = "quiz-option-label" + (chosen === origOptIdx ? " selected" : "");
        if (isReviewMode) {
          if (origOptIdx === q.correctIndex) {
            cls += " opt-correct";
          } else if (chosen === origOptIdx) {
            cls += " opt-wrong";
          }
        }
        label.className = cls;

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = `quiz_q_${entry.origIdx}`;
        radio.value = String(origOptIdx);
        radio.checked = chosen === origOptIdx;
        radio.disabled = isReviewMode;

        radio.addEventListener("change", () => {
          if (isReviewMode) return;
          state.quizAnswers[entry.origIdx] = origOptIdx;
          optsWrap.querySelectorAll(".quiz-option-label").forEach((l) => l.classList.remove("selected"));
          label.classList.add("selected");
          updateQuizProgress();
          saveState();
        });

        const textSpan = document.createElement("span");
        textSpan.textContent = q.options[origOptIdx];
        if (isReviewMode && origOptIdx === q.correctIndex) {
          textSpan.textContent += "  [Правильный ответ]";
        }

        label.appendChild(radio);
        label.appendChild(textSpan);
        optsWrap.appendChild(label);
      });

      card.appendChild(optsWrap);
      container.appendChild(card);
    });

    updateQuizProgress();
  }

  function updateQuizProgress() {
    const answered = Object.keys(state.quizAnswers).length;
    document.getElementById("quiz-progress-badge").textContent = `Отвечено: ${answered} / ${activeExam().data.variants[state.variant].quiz.length}`;
  }

  function buildTaskDocument(taskNum) {
    const v = activeExam().data.variants[state.variant];
    if (taskNum === 2) {
      const html = state.code.task2Html || "";
      if (/<body[\s>]/i.test(html) || /<html[\s>]/i.test(html)) {
        return html;
      }
      return `<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"></head><body>${html}</body></html>`;
    }
    if (taskNum === 3) {
      return `<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><style>${state.code.task3Css || ""}</style></head><body>${v.task3.readonlyHtml}</body></html>`;
    }
    if (taskNum === 4) {
      return `<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><style>${state.code.task4Css || ""}</style></head><body>${v.task4.readonlyHtml}</body></html>`;
    }
    if (taskNum === 5) {
      const html = state.code.task5Html || "";
      const css = state.code.task5Css || "";
      const doc = new DOMParser().parseFromString(html, "text/html");
      const style = doc.createElement("style");
      style.textContent = css;
      doc.head.append(style);
      return `<!DOCTYPE html>${doc.documentElement.outerHTML}`;
    }
    return "";
  }

  function writeToIframe(iframe, htmlContent) {
    // Keep DOM access for grading, but never execute student scripts or forms.
    iframe.setAttribute("sandbox", "allow-same-origin");
    const policy = "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'";
    const doc = iframe.contentDocument || iframe.contentWindow.document;
    doc.open();
    doc.write(`<!DOCTYPE html><head><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="${policy}"></head>${htmlContent}`);
    doc.close();
    window.ExamGuard?.bindDocument(doc);
    doc.addEventListener("click", (event) => {
      if (event.target.closest("a")) event.preventDefault();
    });
    return { doc, win: iframe.contentWindow };
  }

  function updatePreview(taskNum) {
    if (isJavaScript()) return;
    const iframe = document.getElementById(`preview-task${taskNum}`);
    if (!iframe) return;
    writeToIframe(iframe, buildTaskDocument(taskNum));
  }

  // ==========================
  // 6. Автоматическая проверка через DOM и getComputedStyle
  // ==========================
  function parseRgb(colorStr) {
    if (!colorStr) return null;
    const m = colorStr.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (!m) return null;
    if (m[4] !== undefined && parseFloat(m[4]) === 0) return null;
    return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
  }

  function rgbMatch(colorStr, targetRgb) {
    const parsed = parseRgb(colorStr);
    if (!parsed) return false;
    return (
      Math.abs(parsed[0] - targetRgb[0]) <= 1 &&
      Math.abs(parsed[1] - targetRgb[1]) <= 1 &&
      Math.abs(parsed[2] - targetRgb[2]) <= 1
    );
  }

  function pxMatch(valStr, expectedPx, tolerance = 1) {
    const num = parseFloat(valStr);
    return !Number.isNaN(num) && Math.abs(num - expectedPx) <= tolerance;
  }

  function allSidesPxMatch(cs, prop, expectedPx) {
    return (
      pxMatch(cs[`${prop}Top`], expectedPx) &&
      pxMatch(cs[`${prop}Right`], expectedPx) &&
      pxMatch(cs[`${prop}Bottom`], expectedPx) &&
      pxMatch(cs[`${prop}Left`], expectedPx)
    );
  }

  function normText(str) {
    return String(str || "").replace(/\s+/g, " ").trim();
  }

  function renderSandbox(taskNum) {
    const sandbox = document.getElementById("grading-sandbox");
    return writeToIframe(sandbox, buildTaskDocument(taskNum));
  }

  function gradeTask1() {
    const quiz = activeExam().data.variants[state.variant].quiz;
    let score = 0;
    quiz.forEach((q, idx) => {
      if (state.quizAnswers[idx] === q.correctIndex) {
        score += 20 / quiz.length;
      }
    });
    return { score, max: 20, checks: [] };
  }

  function gradeTask2() {
    const spec = activeExam().data.variants[state.variant].task2.spec;
    const rawHtml = state.code.task2Html || "";
    const { doc } = renderSandbox(2);

    const hasInlineOrStyleCss =
      /<style[\s>]/i.test(rawHtml) ||
      /<link[\s>]/i.test(rawHtml) ||
      /\sstyle\s*=/i.test(rawHtml);

    const topEls = Array.from(doc.body.children).filter(
      (el) => el.tagName !== "SCRIPT" && el.tagName !== "STYLE"
    );
    const expectedTags = ["H1", "P", "H2", spec.listTag.toUpperCase(), "A"];
    const actualTags = topEls.map((el) => el.tagName);
    const orderOk =
      actualTags.length === expectedTags.length &&
      expectedTags.every((t, i) => actualTags[i] === t);

    const h1 = doc.body.querySelector("h1");
    const p = doc.body.querySelector("p");
    const h2 = doc.body.querySelector("h2");
    const list = doc.body.querySelector(spec.listTag);
    const listItems = list ? Array.from(list.querySelectorAll(":scope > li")) : [];
    const link = doc.body.querySelector("a");

    const h1Ok = Boolean(h1 && normText(h1.textContent) === spec.heading1);
    const pOk = Boolean(p && normText(p.textContent) === spec.paragraph);
    const h2Ok = Boolean(h2 && normText(h2.textContent) === spec.heading2);
    const listOk =
      Boolean(list) &&
      listItems.length === spec.listItems.length &&
      spec.listItems.every((txt, i) => normText(listItems[i].textContent) === txt);
    const linkOk = Boolean(
      link &&
      normText(link.textContent) === spec.linkText &&
      link.getAttribute("href") === spec.linkHref
    );

    const checks = [
      { label: "Отсутствует CSS (<style>, <link>, атрибут style)", ok: !hasInlineOrStyleCss, pts: 1 },
      { label: `Строгий порядок тегов: h1 → p → h2 → ${spec.listTag} → a`, ok: orderOk, pts: 3 },
      { label: `Заголовок <h1> с текстом «${spec.heading1}»`, ok: h1Ok, pts: 2 },
      { label: `Параграф <p> с текстом «${spec.paragraph}»`, ok: pOk, pts: 2 },
      { label: `Заголовок <h2> с текстом «${spec.heading2}»`, ok: h2Ok, pts: 2 },
      { label: `Список <${spec.listTag}> из 3 точных пунктов <li>`, ok: listOk, pts: 3 },
      { label: `Ссылка <a> с текстом «${spec.linkText}» и href="${spec.linkHref}"`, ok: linkOk, pts: 2 }
    ];

    const score = checks.reduce((sum, c) => sum + (c.ok ? c.pts : 0), 0);
    return { score, max: 15, checks };
  }

  function gradeTask3() {
    const spec = activeExam().data.variants[state.variant].task3.spec;
    const { doc, win } = renderSandbox(3);
    const card = doc.querySelector(".card");

    if (!card) {
      return {
        score: 0,
        max: 15,
        checks: [{ label: "Элемент .card не найден", ok: false, pts: 15 }]
      };
    }

    const cs = win.getComputedStyle(card);
    const rect = card.getBoundingClientRect();

    const widthOk = pxMatch(rect.width, spec.width) && pxMatch(cs.width, spec.width);
    const bgOk = rgbMatch(cs.backgroundColor, spec.background);
    const colorOk = rgbMatch(cs.color, spec.color);
    const borderOk =
      pxMatch(cs.borderTopWidth, spec.borderWidth) &&
      pxMatch(cs.borderRightWidth, spec.borderWidth) &&
      pxMatch(cs.borderBottomWidth, spec.borderWidth) &&
      pxMatch(cs.borderLeftWidth, spec.borderWidth) &&
      cs.borderTopStyle === spec.borderStyle &&
      rgbMatch(cs.borderTopColor, spec.borderColor);
    const paddingOk = allSidesPxMatch(cs, "padding", spec.padding);
    const marginOk = allSidesPxMatch(cs, "margin", spec.margin);
    const boxSizingOk = cs.boxSizing === spec.boxSizing;

    const checks = [
      { label: `Ширина карточки равна ${spec.width}px`, ok: widthOk, pts: 2 },
      { label: "Цвет фона карточки соответствует заданию", ok: bgOk, pts: 2 },
      { label: "Цвет текста карточки соответствует заданию", ok: colorOk, pts: 2 },
      { label: `Граница ${spec.borderWidth}px solid заданного цвета`, ok: borderOk, pts: 3 },
      { label: `Внутренние отступы (padding): ${spec.padding}px`, ok: paddingOk, pts: 2 },
      { label: `Внешние отступы (margin): ${spec.margin}px`, ok: marginOk, pts: 2 },
      { label: "Свойство box-sizing: border-box", ok: boxSizingOk, pts: 2 }
    ];

    const score = checks.reduce((sum, c) => sum + (c.ok ? c.pts : 0), 0);
    return { score, max: 15, checks };
  }

  function gradeTask4() {
    const spec = activeExam().data.variants[state.variant].task4.spec;
    const { doc, win } = renderSandbox(4);
    const container = doc.querySelector(".container");

    if (!container) {
      return {
        score: 0,
        max: 20,
        checks: [{ label: "Элемент .container не найден", ok: false, pts: 20 }]
      };
    }

    const cCs = win.getComputedStyle(container);
    const cRect = container.getBoundingClientRect();

    const sizeOk = pxMatch(cRect.width, spec.container.width) && pxMatch(cRect.height, spec.container.height);
    const cBgOk = rgbMatch(cCs.backgroundColor, spec.container.background);
    const cFlexDirOk = cCs.display === "flex" && cCs.flexDirection === spec.container.flexDirection;
    const cAlignOk =
      cCs.justifyContent === spec.container.justifyContent &&
      cCs.alignItems === spec.container.alignItems;

    const blockEls = spec.blocks.map((b) => doc.querySelector(b.selector));
    const blocksTextCenterOk =
      blockEls.every(Boolean) &&
      blockEls.every((el) => {
        const bCs = win.getComputedStyle(el);
        return (
          rgbMatch(bCs.color, [255, 255, 255]) &&
          bCs.display === "flex" &&
          bCs.justifyContent === "center" &&
          bCs.alignItems === "center"
        );
      });

    const blockCheckResults = spec.blocks.map((b, i) => {
      const el = blockEls[i];
      if (!el) return false;
      const bCs = win.getComputedStyle(el);
      const bRect = el.getBoundingClientRect();
      return (
        pxMatch(bRect.width, b.width) &&
        pxMatch(bRect.height, b.height) &&
        rgbMatch(bCs.backgroundColor, b.background)
      );
    });

    const checks = [
      { label: `.container: размеры ${spec.container.width}×${spec.container.height}px`, ok: sizeOk, pts: 2 },
      { label: ".container: заданный цвет фона", ok: cBgOk, pts: 2 },
      { label: `.container: display: flex и flex-direction: ${spec.container.flexDirection}`, ok: cFlexDirOk, pts: 3 },
      { label: `.container: justify-content: ${spec.container.justifyContent} и align-items: ${spec.container.alignItems}`, ok: cAlignOk, pts: 3 },
      { label: "Все блоки: белый текст и центрирование цифр через Flexbox", ok: blocksTextCenterOk, pts: 4 },
      { label: `Блок 1 (${spec.blocks[0].width}×${spec.blocks[0].height}px и цвет фона)`, ok: blockCheckResults[0], pts: 2 },
      { label: `Блок 2 (${spec.blocks[1].width}×${spec.blocks[1].height}px и цвет фона)`, ok: blockCheckResults[1], pts: 2 },
      { label: `Блок 3 (${spec.blocks[2].width}×${spec.blocks[2].height}px и цвет фона)`, ok: blockCheckResults[2], pts: 2 }
    ];

    const score = checks.reduce((sum, c) => sum + (c.ok ? c.pts : 0), 0);
    return { score, max: 20, checks };
  }

  function gradeTask5() {
    const spec = activeExam().data.variants[state.variant].task5.spec;
    const { doc, win } = renderSandbox(5);

    const header = doc.querySelector("header");
    const nav = doc.querySelector("nav");
    const main = doc.querySelector("main");
    const section = doc.querySelector("section");
    const footer = doc.querySelector("footer");

    const semanticOk = Boolean(header && nav && main && section && footer);

    const bodyCs = win.getComputedStyle(doc.body);
    const htmlCs = win.getComputedStyle(doc.documentElement);
    const bodyMarginOk = allSidesPxMatch(bodyCs, "margin", 0);
    const boxSizingOk =
      bodyCs.boxSizing === "border-box" &&
      (!header || win.getComputedStyle(header).boxSizing === "border-box") &&
      (!main || win.getComputedStyle(main).boxSizing === "border-box");
    const pageBgOk =
      rgbMatch(bodyCs.backgroundColor, spec.pageBg) ||
      rgbMatch(htmlCs.backgroundColor, spec.pageBg);

    let headerOk = false;
    if (header) {
      const hCs = win.getComputedStyle(header);
      headerOk =
        rgbMatch(hCs.backgroundColor, spec.brandBg) &&
        allSidesPxMatch(hCs, "padding", 20) &&
        hCs.display === "flex" &&
        hCs.justifyContent === "space-between" &&
        hCs.alignItems === "center" &&
        normText(header.textContent).includes(spec.headerTitle);
    }

    let navOk = false;
    if (nav) {
      const nCs = win.getComputedStyle(nav);
      const links = Array.from(nav.querySelectorAll("a"));
      const gapOk = pxMatch(nCs.columnGap, 20) || pxMatch(nCs.gap, 20);
      const linksMatch = spec.navLinks.every((expected) =>
        links.some(
          (a) =>
            normText(a.textContent) === expected.text &&
            a.getAttribute("href") === expected.href
        )
      );
      navOk = nCs.display === "flex" && gapOk && linksMatch;
    }

    let mainOk = false;
    if (main && section) {
      const mCs = win.getComputedStyle(main);
      const heading = section.querySelector("h1, h2, h3");
      mainOk =
        allSidesPxMatch(mCs, "padding", 30) &&
        Boolean(heading && normText(heading.textContent).includes(spec.sectionTitle));
    }

    let cardsContainer = null;
    let cardElements = [];
    if (section) {
      const candidates = [section, ...Array.from(section.querySelectorAll("*"))];
      for (const el of candidates) {
        const children = Array.from(el.children);
        if (children.length === 3) {
          const matchesAll = spec.cards.every((c, idx) =>
            normText(children[idx].textContent).includes(c.title)
          );
          if (matchesAll) {
            cardsContainer = el;
            cardElements = children;
            break;
          }
        }
      }
    }

    let cardsRowOk = false;
    if (cardsContainer) {
      const ccCs = win.getComputedStyle(cardsContainer);
      const rowGapOk = pxMatch(ccCs.columnGap, 20) || pxMatch(ccCs.gap, 20);
      cardsRowOk =
        ccCs.display === "flex" &&
        ccCs.justifyContent === "center" &&
        (ccCs.flexDirection === "row" || !ccCs.flexDirection) &&
        rowGapOk;
    }

    let cardStyleOk = false;
    let colorBlocksOk = false;
    let cardContentBottomFlexOk = false;
    let cardButtonsOk = false;

    if (cardElements.length === 3) {
      cardStyleOk = cardElements.every((card) => {
        const cs = win.getComputedStyle(card);
        const rect = card.getBoundingClientRect();
        return (
          pxMatch(rect.width, 250) &&
          rgbMatch(cs.backgroundColor, [255, 255, 255]) &&
          pxMatch(cs.borderTopWidth, 1) &&
          cs.borderTopStyle === "solid" &&
          rgbMatch(cs.borderTopColor, spec.cardBorderColor) &&
          allSidesPxMatch(cs, "padding", 15)
        );
      });

      colorBlocksOk = cardElements.every((card, idx) => {
        const targetColor = spec.cards[idx].blockColor;
        const innerWidth =
          card.clientWidth -
          parseFloat(win.getComputedStyle(card).paddingLeft) -
          parseFloat(win.getComputedStyle(card).paddingRight);
        const allInner = Array.from(card.querySelectorAll("*"));
        return allInner.some((el) => {
          const cs = win.getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          return (
            rgbMatch(cs.backgroundColor, targetColor) &&
            pxMatch(rect.height, 120) &&
            pxMatch(rect.width, innerWidth, 2)
          );
        });
      });

      cardContentBottomFlexOk = cardElements.every((card, idx) => {
        const c = spec.cards[idx];
        const txt = normText(card.textContent);
        const hasTexts = txt.includes(c.title) && txt.includes(c.desc) && txt.includes(c.price);
        if (!hasTexts) return false;

        const btn = Array.from(card.querySelectorAll("a")).find(
          (a) => normText(a.textContent) === c.btnText
        );
        if (!btn || !btn.parentElement) return false;
        const rowCs = win.getComputedStyle(btn.parentElement);
        return (
          rowCs.display === "flex" &&
          rowCs.justifyContent === "space-between" &&
          rowCs.alignItems === "center" &&
          normText(btn.parentElement.textContent).includes(c.price)
        );
      });

      cardButtonsOk = cardElements.every((card, idx) => {
        const c = spec.cards[idx];
        const btn = Array.from(card.querySelectorAll("a")).find(
          (a) => normText(a.textContent) === c.btnText && a.getAttribute("href") === c.btnHref
        );
        if (!btn) return false;
        const bCs = win.getComputedStyle(btn);
        const noUnderline =
          bCs.textDecorationLine === "none" || (bCs.textDecoration || "").startsWith("none");
        return (
          rgbMatch(bCs.backgroundColor, spec.brandBg) &&
          rgbMatch(bCs.color, [255, 255, 255]) &&
          pxMatch(bCs.paddingTop, 8) &&
          pxMatch(bCs.paddingBottom, 8) &&
          pxMatch(bCs.paddingLeft, 12) &&
          pxMatch(bCs.paddingRight, 12) &&
          noUnderline
        );
      });
    }

    let footerOk = false;
    if (footer) {
      const fCs = win.getComputedStyle(footer);
      const fLink = Array.from(footer.querySelectorAll("a")).find(
        (a) =>
          normText(a.textContent) === spec.footerLink.text &&
          a.getAttribute("href") === spec.footerLink.href
      );
      footerOk =
        rgbMatch(fCs.backgroundColor, spec.brandBg) &&
        allSidesPxMatch(fCs, "padding", 20) &&
        fCs.display === "flex" &&
        fCs.justifyContent === "space-between" &&
        fCs.alignItems === "center" &&
        normText(footer.textContent).includes(spec.footerText) &&
        Boolean(fLink);
    }

    const checks = [
      { label: "Использованы семантические теги: header, nav, main, section, footer", ok: semanticOk, pts: 3 },
      { label: "Глобально: body { margin: 0 }, box-sizing: border-box и заданный фон страницы", ok: bodyMarginOk && boxSizingOk && pageBgOk, pts: 3 },
      { label: `Шапка <header>: фон, padding: 20px, Flexbox (space-between, center) и «${spec.headerTitle}»`, ok: headerOk, pts: 3 },
      { label: "Навигация <nav>: Flexbox, gap: 20px, заданные ссылки и href", ok: navOk, pts: 3 },
      { label: `Основная часть <main>: padding: 30px и заголовок «${spec.sectionTitle}» в <section>`, ok: mainOk, pts: 2 },
      { label: "Контейнер карточек: 3 карточки в строку (display: flex, justify-content: center, gap: 20px)", ok: cardsRowOk, pts: 3 },
      { label: "Карточки: width: 250px, белый фон, граница 1px solid, padding: 15px", ok: cardStyleOk, pts: 3 },
      { label: "Цветные блоки в карточках: ширина 100%, высота 120px, точные цвета", ok: colorBlocksOk, pts: 3 },
      { label: "Тексты карточек и нижняя строка с ценой/ссылкой на вложенном Flexbox (space-between, center)", ok: cardContentBottomFlexOk, pts: 3 },
      { label: "Кнопки-ссылки карточек: фон, белый текст, padding: 8px 12px, без подчёркивания и нужный href", ok: cardButtonsOk, pts: 2 },
      { label: `Подвал <footer>: фон, padding: 20px, Flexbox (space-between, center), «${spec.footerText}» и «${spec.footerLink.text}»`, ok: footerOk, pts: 2 }
    ];

    const score = checks.reduce((sum, c) => sum + (c.ok ? c.pts : 0), 0);
    return { score, max: 30, checks };
  }

  function runTaskCheck(taskNum) {
    if (isReviewMode) {
      const saved = state.results?.tasks?.[`task${taskNum}`];
      displayTaskCheck(taskNum, saved || {score:state.results?.scores?.[`task${taskNum}`]||0,max:taskMax(taskNum),checks:[{label:'В старом отчёте критерии не сохранены. Повторная проверка не выполняется.',ok:false,pts:0}]});
      return;
    }
    let result;
    if (taskNum === 2) result = gradeTask2();
    else if (taskNum === 3) result = gradeTask3();
    else if (taskNum === 4) result = gradeTask4();
    else if (taskNum === 5) result = gradeTask5();
    else return;

    result=balanceHtmlCheck(result,taskNum);
    displayTaskCheck(taskNum,result);
    return result;
  }

  function balanceHtmlCheck(result,taskNum) {
    // Keep the original HTML/CSS predicates; only rebalance criterion weights.
    const weights={2:[1,4,3,3,2,4,3],3:[3,3,3,3,3,2,3],4:[2,2,3,3,4,2,2,2],5:[2,2,2,2,1,2,2,2,2,1,2]}[taskNum];
    const checks=result.checks.map((check,i)=>({...check,pts:result.checks.length===weights.length?weights[i]:i===0?20:0}));
    return {max:20,score:checks.reduce((total,c)=>total+(c.ok?c.pts:0),0),checks};
  }

  function displayTaskCheck(taskNum,result) {
    const panel = document.getElementById(`check-result-${taskNum}`);
    panel.classList.remove("hidden");
    panel.innerHTML = `
      <div class="check-summary">
        <span>Результат автопроверки критериев</span>
        <span>${result.score} / ${result.max} б.</span>
      </div>
      <ul class="check-list">
        ${result.checks
          .map(
            (c) => `
          <li class="check-item ${c.ok ? "ok" : "fail"}">
            <span class="check-icon">${c.ok ? "✔" : "✖"}</span>
            <span>${escapeHtml(c.label)} (${c.ok ? c.pts : 0}/${c.pts} б.)${!c.ok?'<br><small>'+escapeHtml(c.reason || 'Критерий не выполнен: результат не соответствует указанному условию.')+'</small>':''}</span>
          </li>
        `
          )
          .join("")}
      </ul>
    `;
  }

  // ==========================
  // 7. Таймер, старт и завершение экзамена + защита сертификата
  // ==========================
  function updateTimerDisplay() {
    const el = document.getElementById("timer-display");
    const box = document.getElementById("timer-box");
    el.textContent = formatTimer(state.remainingSeconds);
    box.classList.remove("timer-warning", "timer-danger");
    if (state.remainingSeconds <= 300) {
      box.classList.add("timer-danger");
    } else if (state.remainingSeconds <= 600) {
      box.classList.add("timer-warning");
    }
  }

  function startTimer() {
    stopTimer();
    updateTimerDisplay();
    timerInterval = setInterval(() => {
      if (state.status !== "running") {
        stopTimer();
        return;
      }
      state.remainingSeconds = Math.max(0, state.totalDuration - Math.floor((Date.now() - Date.parse(state.startTime)) / 1000));
      if (state.remainingSeconds <= 0) {
        state.remainingSeconds = 0;
        updateTimerDisplay();
        saveState();
        finishExam(`Время экзамена (${formatTimer(state.totalDuration)}) истекло — работа завершена автоматически.`);
        return;
      }
      updateTimerDisplay();
      saveState();
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function calculateGrade(total) {
    if (total >= 85) return "5 (Отлично)";
    if (total >= 70) return "4 (Хорошо)";
    if (total >= 50) return "3 (Удовлетворительно)";
    return "2 (Неудовлетворительно)";
  }

  function getTaskStatusMeta(val, max) {
    if (val === max) return { text: "Решено верно", cls: "task-status-ok" };
    if (val > 0) return { text: "Частично", cls: "task-status-partial" };
    return { text: "Не решено", cls: "task-status-fail" };
  }

  function buildSignedReportFromState() {
    const timeSpentSeconds = state.totalDuration - state.remainingSeconds;
    const report = {
      platformVersion: "4.0",
      reportFormatVersion: 5,
      taskMaxScores: [...activeExam().points],
      signatureVersion: 3,
      examId: selectedExamId,
      examName: activeExam().name,
      quizAnswers: JSON.parse(JSON.stringify(state.quizAnswers)),
      quizOrder: JSON.parse(JSON.stringify(state.quizOrder)),
      quizSnapshot: JSON.parse(JSON.stringify(activeExam().data.variants[state.variant].quiz)),
      gradingResults: JSON.parse(JSON.stringify(state.results.tasks)),
      fio: state.fio,
      group: state.group,
      variant: state.variant,
      totalScore: state.results.totalScore,
      grade: state.results.grade,
      scores: state.results.scores,
      timeSpentSeconds,
      startTime: state.startTime,
      endTime: state.endTime,
      sessionId: state.sessionId,
      tabSwitches: state.tabSwitches,
      securityEvents: JSON.parse(JSON.stringify(state.securityEvents || [])),
      code: JSON.parse(JSON.stringify(state.code))
    };
    report.signature = computeReportSignature(report);
    return report;
  }

  function finishExam(reasonText) {
    if (state.status !== 'running' || isReviewMode) return Promise.resolve();
    if (finishing) return finishPromise;
    finishPromise = finishExamInternal(reasonText);
    return finishPromise;
  }

  async function finishExamInternal(reasonText) {
    finishing = true;
    state.endTime=state.submissionPending || new Date().toISOString();
    state.submissionPending=state.endTime;
    state.finishReason=reasonText || 'Экзамен завершён студентом досрочно.';
    state.remainingSeconds=Math.max(0,state.totalDuration-Math.floor((Date.parse(state.endTime)-Date.parse(state.startTime))/1000));
    saveState();
    document.getElementById('btn-finish-exam').disabled = true;
    // Freeze input before asynchronous grading; keep the saved state running until committed.
    document.querySelectorAll('.code-textarea').forEach(ta=>{ta.readOnly=true;window.ExamEditor?.sync(ta.id);});
    document.querySelectorAll('#quiz-questions-list input').forEach(input=>{input.disabled=true;});
    window.ExamGuard?.finish();
    window.JavaScriptExam.stopAll();
    window.ExamRuntime.stopAll();
    stopTimer();
    const t1 = gradeTask1();
    const t2 = isJavaScript() ? await window.JavaScriptExam.grade(2,state.code.task2Js||'',state.variant) : balanceHtmlCheck(gradeTask2(),2);
    const t3 = isJavaScript() ? await window.JavaScriptExam.grade(3,state.code.task3Js||'',state.variant) : balanceHtmlCheck(gradeTask3(),3);
    const t4 = isJavaScript() ? await window.JavaScriptExam.grade(4,state.code.task4Js||'',state.variant) : balanceHtmlCheck(gradeTask4(),4);
    const t5 = isJavaScript() ? await window.JavaScriptExam.grade(5,state.code.task5Js||'',state.variant) : balanceHtmlCheck(gradeTask5(),5);

    const totalScore = t1.score + t2.score + t3.score + t4.score + t5.score;
    const grade = calculateGrade(totalScore);

    state.status = "finished";
    delete state.submissionPending;
    state.results = {
      totalScore,
      grade,
      tasks:{task1:t1,task2:t2,task3:t3,task4:t4,task5:t5},
      scores: {
        task1: t1.score,
        task2: t2.score,
        task3: t3.score,
        task4: t4.score,
        task5: t5.score
      }
    };

    const signedReport = buildSignedReportFromState();
    state.signedReport = signedReport;
    tamperAlertTriggered = false;

    saveState();
    saveToLocalArchive(signedReport);
    renderResultsScreen();
    switchScreen("results-screen");
    startTamperGuard();
    finishing=false;
    document.getElementById('btn-finish-exam').disabled=false;
  }

  function getCertificateRowsData(report) {
    const sc = report.scores || {};
    const exam=examForReport(report);
    return reportTaskPoints(report).map((max,i)=>({name:`Задание ${i+1}. ${exam.titles[i]}`,max,val:Number(sc[`task${i+1}`]??0)}));
  }

  function renderResultsScreen() {
    // MutationObserver callbacks run after this function returns. Disconnect while
    // rebuilding the certificate so our own changes cannot trigger a render loop.
    tamperObserver?.disconnect();
    const report = state.signedReport || buildSignedReportFromState();
    lockedReportSnapshot = JSON.parse(JSON.stringify(report));

    isRestoringCertificate = true;
    try {
      const signatureValid =
        Boolean(report.signature) && computeReportSignature(report) === report.signature;
      if (!signatureValid) {
        tamperAlertTriggered = true;
      }

      const alertEl = document.getElementById("tamper-alert");
      alertEl.classList.toggle("hidden", !tamperAlertTriggered);

      document.getElementById("res-finish-reason").textContent = state.finishReason;
      document.getElementById("res-fio").textContent = report.fio;
      document.getElementById('res-exam-name').textContent=report.examName || examForReport(report).name;
      document.getElementById('res-start-time').textContent=formatFinishDateTime(report.startTime) || 'Не сохранено в старом отчёте';
      document.getElementById('res-end-time').textContent=formatFinishDateTime(report.endTime);
      document.getElementById("res-group").textContent = report.group;
      document.getElementById("res-variant").textContent = `Вариант ${report.variant}`;
      document.getElementById("res-time-spent").textContent = formatDurationVerbose(report.timeSpentSeconds);
      document.getElementById("res-tab-switches").textContent = String(report.tabSwitches ?? 0);
      window.ExamGuard?.renderLog(document.getElementById('res-security-log'), report.securityEvents || []);
      document.getElementById("res-session-id").textContent = report.sessionId;
      document.getElementById("res-total-score").textContent = String(report.totalScore);
      document.getElementById("res-grade").textContent = report.grade;
      document.getElementById("res-signature").textContent = report.signature;

      const rows = getCertificateRowsData(report);
      document.getElementById("res-breakdown-body").innerHTML = rows
        .map((row) => {
          const meta = getTaskStatusMeta(row.val, row.max);
          return `
            <tr>
              <td>${row.name}</td>
              <td><strong>${row.val}/${row.max}</strong> баллов</td>
              <td><span class="task-status-badge ${meta.cls}">${meta.text}</span></td>
            </tr>
          `;
        })
        .join("");

      const wmText = `${report.fio} • ${formatFinishDateTime(report.endTime)} • В${report.variant}`;
      const wmContainer = document.getElementById("res-watermark");
      wmContainer.innerHTML = Array.from({ length: 18 })
        .map(() => `<span>${escapeHtml(wmText)}</span>`)
        .join("");
    } finally {
      isRestoringCertificate = false;
      observeCertificateChanges();
    }
  }

  function checkCertificateIntegrity() {
    if (state.status !== "finished" || !lockedReportSnapshot) return;
    if (!document.getElementById("results-screen").classList.contains("active")) return;

    const r = lockedReportSnapshot;
    const sigOk = computeReportSignature(r) === r.signature;

    // Проверка возможной правки localStorage
    let storageOk = true;
    try {
      const stored = loadState();
      if (
        !stored ||
        !stored.signedReport ||
        stored.signedReport.signature !== r.signature ||
        computeReportSignature(stored.signedReport) !== r.signature
      ) {
        storageOk = false;
      }
    } catch (e) {
      storageOk = false;
    }

    // Проверка DOM-значений на попытку правки через DevTools (F12)
    const alertEl = document.getElementById("tamper-alert");
    const alertOk = tamperAlertTriggered
      ? Boolean(alertEl && !alertEl.classList.contains("hidden") && alertEl.textContent.trim() === "ОБНАРУЖЕНА ПОПЫТКА ПОДДЕЛКИ ДАННЫХ")
      : Boolean(alertEl);

    const domMatches =
      alertOk &&
      document.getElementById("res-fio")?.textContent === r.fio &&
      document.getElementById("res-group")?.textContent === r.group &&
      document.getElementById("res-variant")?.textContent === `Вариант ${r.variant}` &&
      document.getElementById("res-total-score")?.textContent === String(r.totalScore) &&
      document.getElementById("res-grade")?.textContent === r.grade &&
      document.getElementById("res-time-spent")?.textContent === formatDurationVerbose(r.timeSpentSeconds) &&
      document.getElementById("res-signature")?.textContent === r.signature &&
      document.getElementById("res-watermark")?.children.length === 18 &&
      document.getElementById("res-breakdown-body")?.querySelectorAll("tr").length === 5;

    if (!sigOk || !storageOk || !domMatches) {
      tamperAlertTriggered = true;
      renderResultsScreen();
    }
  }

  function startTamperGuard() {
    stopTamperGuard();
    const certEl = document.getElementById("results-certificate");
    if (!certEl) return;

    tamperObserver = new MutationObserver(() => {
      if (isRestoringCertificate) return;
      // Opening details or focusing buttons is not a change to the result data.
      checkCertificateIntegrity();
    });
    observeCertificateChanges();
    tamperInterval = setInterval(checkCertificateIntegrity, 500);
  }

  function observeCertificateChanges() {
    const certEl = document.getElementById('results-certificate');
    if (!tamperObserver || !certEl) return;
    tamperObserver.observe(certEl, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true
    });

  }

  function stopTamperGuard() {
    if (tamperObserver) {
      tamperObserver.disconnect();
      tamperObserver = null;
    }
    if (tamperInterval) {
      clearInterval(tamperInterval);
      tamperInterval = null;
    }
  }

  function triggerDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function sanitizeFilename(str) {
    return str.trim().replace(/[^\wа-яА-ЯёЁ-]+/g, "_");
  }

  function downloadJsonReport() {
    const report = lockedReportSnapshot || state.signedReport || buildSignedReportFromState();
    const surname = (report.fio.trim().split(/\s+/)[0] || "Студент");
    const fname = `${sanitizeFilename(surname)}_${sanitizeFilename(report.group)}_${report.totalScore}.json`;
    triggerDownload(fname, JSON.stringify(report, null, 2), "application/json;charset=utf-8");
  }

  function setExamReviewUiState(active) {
    document.getElementById("review-mode-badge").classList.toggle("hidden", !active);
    document.getElementById("btn-back-to-results").classList.toggle("hidden", !active);
    document.getElementById("btn-reset-exam").classList.toggle("hidden", active);
    document.getElementById("btn-finish-exam").classList.toggle("hidden", active);
    document.querySelectorAll(".code-textarea").forEach((ta) => {
      ta.readOnly = active || ta.dataset.locked === 'true';
      window.ExamEditor?.sync(ta.id);
    });
    document.querySelectorAll(".editor-format").forEach((button) => { button.disabled = active; });
    document.querySelectorAll('[data-check]').forEach(button=>{button.hidden=active;});
    document.getElementById('review-data-notice').hidden=!(active&&!state.signedReport?.gradingResults);
  }

  function enterTeacherReviewMode() {
    if (state.status !== "finished") return;
    stopTamperGuard();
    isReviewMode = true;
    configureExamUi();
    setExamReviewUiState(true);
    renderVariantContent();
    updateTimerDisplay();
    if(!isJavaScript())[2, 3, 4, 5].forEach((n) => runTaskCheck(n));
    activateTaskTab(1);
    switchScreen("exam-screen");
    showToast("Открыт режим просмотра ответов (только чтение).");
  }

  function exitTeacherReviewMode() {
    window.JavaScriptExam.stopAll();
    if(reviewReturnState) {
      const previous=reviewReturnState;reviewReturnState=null;isReviewMode=false;
      selectedExamId=previous.examId;STORAGE_KEY=previous.storageKey;state=previous.state;
      setExamReviewUiState(false);configureExamUi();switchScreen('teacher-screen');return;
    }
    isReviewMode = false;
    setExamReviewUiState(false);
    renderResultsScreen();
    switchScreen("results-screen");
    startTamperGuard();
  }

  function requestResetWithPin() {
    openAuthModal({
      title: "Сброс прогресса экзамена",
      desc: "Для сброса текущего результата и начала заново введите пин-код преподавателя:",
      expectedCode: TEACHER_PIN,
      placeholder: "Пин-код",
      onSuccess: () => {
        stopTimer();
        stopTamperGuard();
        lockedReportSnapshot = null;
        tamperAlertTriggered = false;
        localStorage.removeItem(STORAGE_KEY);
        state = createDefaultState();
        isReviewMode=false;setExamReviewUiState(false);window.JavaScriptExam.stopAll();
        document.getElementById("student-fio").value = "";
        document.getElementById("student-group").value = "";
        document.getElementById("assigned-variant-label").textContent = "Вариант 1";
        switchScreen("start-screen");
        showToast("Прогресс сброшен.");
      }
    });
  }

  // ==========================
  // 8. Режим преподавателя (локальный архив ПК + .json + антиплагиат + CSV)
  // ==========================
  function normalizeCodeForPlagiarism(codeObj, variant) {
    const v = EXAM_DATA.variants[variant];
    const strip = (s) =>
      String(s || "")
        .replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, "")
        .replace(/\s+/g, "")
        .toLowerCase();

    const parts = [
      [codeObj.task2Html, v ? v.task2.starterHtml : ""],
      [codeObj.task3Css, v ? v.task3.starterCss : ""],
      [codeObj.task4Css, v ? v.task4.starterCss : ""],
      [codeObj.task5Html, v ? v.task5.starterHtml : ""],
      [codeObj.task5Css, v ? v.task5.starterCss : ""]
    ];

    return parts
      .map(([actual, starter]) => {
        const normActual = strip(actual);
        const normStarter = strip(starter);
        return normActual === normStarter ? "" : normActual;
      })
      .join("");
  }

  function diceSimilarity(strA, strB) {
    if (!strA || !strB) return 0;
    if (strA === strB) return 1;
    if (strA.length < 2 || strB.length < 2) return 0;

    const bigramsA = new Map();
    for (let i = 0; i < strA.length - 1; i++) {
      const bg = strA.slice(i, i + 2);
      bigramsA.set(bg, (bigramsA.get(bg) || 0) + 1);
    }

    let matches = 0;
    for (let i = 0; i < strB.length - 1; i++) {
      const bg = strB.slice(i, i + 2);
      const count = bigramsA.get(bg) || 0;
      if (count > 0) {
        matches++;
        bigramsA.set(bg, count - 1);
      }
    }
    return (2 * matches) / (strA.length - 1 + (strB.length - 1));
  }

  function createTeacherEntry(data, sourceLabel, filename) {
    if(data.examId && !window.EXAM_REGISTRY[data.examId])throw new Error('Неизвестный экзамен');
    if(data.securityEvents&&!Array.isArray(data.securityEvents))throw new Error('Некорректный журнал');
    if(data.quizOrder&&!Array.isArray(data.quizOrder))throw new Error('Некорректные ответы');
    const expectedSig = computeReportSignature(data);
    const signatureValid = Boolean(data.signature && data.signature === expectedSig);
    return {
      source: sourceLabel,
      filename: filename || "",
      data,
      signatureValid,
      normCode: examForReport(data).mode==='javascript'?normalizeJavaScriptCode(data):normalizeCodeForPlagiarism(data.code || {}, data.variant),
      plagiarismWarnings: [],
      duplicateSession: false
    };
  }

  function normalizeJavaScriptCode(report) {
    const bank=examForReport(report).data.variants[report.variant];
    const strip=text=>String(text||'').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,'').replace(/\s+/g,'');
    return [2,3,4,5].map(n=>{
      const source=String(report.code?.[`task${n}Js`]||''),starter=bank?.[`task${n}`].starterJs||'';
      if(strip(source)===strip(starter))return '';
      const prefix=starter.split('//')[0];return strip(prefix&&source.startsWith(prefix)?source.slice(prefix.length):source);
    }).join('');
  }

  function loadLocalArchiveIntoTeacher(silent = false) {
    const archive = loadLocalArchive();
    let added = 0;
    archive.forEach((rep) => {
      if (!rep || !rep.fio) return;
      const alreadyLoaded = teacherReports.some(
        (item) =>
          item.data.sessionId === rep.sessionId &&
          item.data.fio === rep.fio &&
          item.data.signature === rep.signature
      );
      if (!alreadyLoaded) {
        teacherReports.push(createTeacherEntry(rep, "Этот ПК", ""));
        added++;
      }
    });
    renderTeacherTable();
    if (!silent) {
      showToast(
        added > 0
          ? `Загружено работ с этого ПК: ${added}`
          : "Новых сохранённых работ на этом ПК не найдено."
      );
    }
  }

  function parseUploadedReportText(text, filename) {
    try {
      const data = JSON.parse(text);
      if (!data || typeof data !== "object" || !data.fio) return null;
      return createTeacherEntry(data, "Файл .json", filename);
    } catch (e) {
      return null;
    }
  }

  function analyzeTeacherReports() {
    const sessionCounts = new Map();
    teacherReports.forEach((item) => {
      item.plagiarismWarnings = [];
      item.duplicateSession = false;
      const sid = item.data.sessionId;
      if (sid) {
        sessionCounts.set(sid, (sessionCounts.get(sid) || 0) + 1);
      }
    });

    teacherReports.forEach((item) => {
      if (item.data.sessionId && sessionCounts.get(item.data.sessionId) > 1) {
        item.duplicateSession = true;
      }
    });

    for (let i = 0; i < teacherReports.length; i++) {
      for (let j = i + 1; j < teacherReports.length; j++) {
        const a = teacherReports[i];
        const b = teacherReports[j];
        if (a.data.variant !== b.data.variant || (a.data.examId||'html-css')!==(b.data.examId||'html-css')) continue;
        if (a.normCode.length < 40 || b.normCode.length < 40) continue;

        const sim = diceSimilarity(a.normCode, b.normCode);
        if (sim > 0.85) {
          const pct = Math.round(sim * 100);
          a.plagiarismWarnings.push(`Плагиат ${pct}% с ${b.data.fio}`);
          b.plagiarismWarnings.push(`Плагиат ${pct}% с ${a.data.fio}`);
        }
      }
    }
  }

  function formatSolvedTasksSummary(scores,examId='html-css',report={examId}) {
    const sc = scores || {};
    const maxMap=reportTaskPoints(report).map((max,i)=>[String(i+1),Number(sc[`task${i+1}`]??0),max]);
    const solvedFully = maxMap.filter(([, v, m]) => v === m).length;
    const detail = maxMap.map(([n, v, m]) => `${n}:${v}/${m}`).join(" ");
    return { solvedFully, detail };
  }

  function renderTeacherTable() {
    const tbody = document.getElementById("teacher-table-body");
    const stats = document.getElementById("teacher-stats");
    const exportBtn = document.getElementById("btn-teacher-export-csv");

    if (teacherReports.length === 0) {
      stats.classList.add("hidden");
      exportBtn.disabled = true;
      tbody.innerHTML = '<tr><td colspan="10" class="empty-cell">Результаты ещё не загружены.</td></tr>';
      return;
    }

    analyzeTeacherReports();

    const validCount = teacherReports.filter((r) => r.signatureValid).length;
    const invalidCount = teacherReports.length - validCount;
    const plagCount = teacherReports.filter(
      (r) => r.plagiarismWarnings.length > 0 || r.duplicateSession
    ).length;

    document.getElementById("stat-total").textContent = String(teacherReports.length);
    document.getElementById("stat-valid").textContent = String(validCount);
    document.getElementById("stat-invalid").textContent = String(invalidCount);
    document.getElementById("stat-plagiarism").textContent = String(plagCount);
    stats.classList.remove("hidden");
    exportBtn.disabled = false;

    const filtered=filteredTeacherReports();
    exportBtn.disabled=filtered.length===0;
    tbody.innerHTML = filtered
      .map((item, idx) => {
        const d = item.data;
        const tasksInfo = formatSolvedTasksSummary(d.scores,d.examId||'html-css',d);
        const sigHtml = item.signatureValid
          ? '<span class="status-badge status-valid">Контрольная сумма совпадает</span>'
          : '<span class="status-badge status-tampered">ОШИБКА: подпись не совпадает!</span>';

        const alerts = [];
        if (item.duplicateSession) {
          alerts.push('<span class="status-badge status-tampered">Дубликат Session ID!</span>');
        }
        item.plagiarismWarnings.forEach((w) => {
          alerts.push(`<span class="status-badge status-plag">${escapeHtml(w)}</span>`);
        });

        return `
          <tr>
            <td>${idx + 1}</td>
            <td>
              <strong>${escapeHtml(d.fio)}</strong><br>
              <span class="source-tag">${escapeHtml(item.source)}</span>
            </td>
            <td>${escapeHtml(d.examName||examForReport(d).name)}<br><button class="btn btn-outline btn-sm" type="button" data-teacher-review="${teacherReports.indexOf(item)}">Ответы и код</button></td>
            <td>${escapeHtml(d.group)}</td>
            <td>В${escapeHtml(d.variant)}</td>
            <td>
              <div>Решено полностью: <strong>${tasksInfo.solvedFully} из 5</strong></div>
              <div class="mono-sm" style="color:#526277;">${tasksInfo.detail}</div>
            </td>
            <td style="white-space:nowrap;">${formatDurationVerbose(d.timeSpentSeconds ?? 0)}</td>
            <td><strong>${Number(d.totalScore)||0}</strong></td>
            <td>${escapeHtml(d.grade || calculateGrade(d.totalScore))}</td>
            <td>${Number(d.tabSwitches)||0}<details class="teacher-security-log"><summary>Журнал: ${(d.securityEvents || []).length}</summary><ol>${(d.securityEvents || []).map(event => `<li>${escapeHtml(formatFinishDateTime(event.time))} — ${escapeHtml(event.label || event.type)}${event.durationSeconds != null ? ` (${Number(event.durationSeconds)} сек.)` : ''}</li>`).join('')}</ol></details></td>
            <td>
              <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-start;">
                ${sigHtml}
                ${alerts.join("")}
                <span class="mono-sm" style="color:#64748b;">ID: ${escapeHtml(d.sessionId || "—")}</span>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function filteredTeacherReports() {
    const exam=document.getElementById('teacher-exam-filter').value;
    const group=document.getElementById('teacher-group-filter').value.trim().toLowerCase();
    const name=document.getElementById('teacher-search').value.trim().toLowerCase();
    return teacherReports.filter(({data})=>(!exam||(data.examId||'html-css')===exam)&&String(data.group||'').toLowerCase().includes(group)&&String(data.fio||'').toLowerCase().includes(name));
  }

  function reviewTeacherReport(index) {
    const report=teacherReports[index]?.data;if(!report)return;
    reviewReturnState={state,examId:selectedExamId,storageKey:STORAGE_KEY};
    selectedExamId=report.examId||'html-css';
    state={...createDefaultState(),status:'finished',examId:selectedExamId,fio:report.fio,group:report.group,variant:report.variant||1,code:JSON.parse(JSON.stringify(report.code||{})),quizAnswers:JSON.parse(JSON.stringify(report.quizAnswers||{})),quizOrder:report.quizOrder||activeExam().data.variants[report.variant||1].quiz.map((q,i)=>({origIdx:i,optionOrder:q.options.map((_,j)=>j)})),results:{scores:report.scores,totalScore:report.totalScore,grade:report.grade,tasks:report.gradingResults},signedReport:report};
    configureExamUi();enterTeacherReviewMode();
  }

  function handleTeacherFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    let loaded = 0;
    let failed = 0;
    let pending = files.length;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = parseUploadedReportText(String(reader.result || ""), file.name);
        if (parsed) {
          const sameFileAlready = teacherReports.some(
            (r) =>
              r.source === "Файл .json" &&
              r.filename === file.name &&
              r.data.signature === parsed.data.signature
          );
          if (!sameFileAlready) {
            teacherReports.push(parsed);
            loaded++;
          }
        } else {
          failed++;
        }
        pending--;
        if (pending === 0) {
          renderTeacherTable();
          if (loaded > 0) showToast(`Загружено файлов: ${loaded}`);
          if (failed > 0) showToast(`Не удалось прочитать файлов: ${failed}`, "err");
        }
      };
      reader.onerror = () => {
        failed++;
        pending--;
        if (pending === 0) renderTeacherTable();
      };
      reader.readAsText(file, "UTF-8");
    });
  }

  function exportTeacherCsv() {
    if (teacherReports.length === 0) return;
    const csvCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const headers = [
      "№",
      "Экзамен",
      "ФИО",
      "Группа",
      "Вариант",
      "Максимумы заданий",
      "Решённые задачи",
      "Задание 1",
      "Задание 2",
      "Задание 3",
      "Задание 4",
      "Задание 5",
      "Затраченное время",
      "Итого баллов",
      "Оценка",
      "Сворачивания окна",
      "Журнал действий",
      "Статус подписи",
      "Антиплагиат",
      "Session ID"
    ];

    const lines = [headers.map(csvCell).join(";")];

    filteredTeacherReports().forEach((item, idx) => {
      const d = item.data;
      const sc = d.scores || {};
      const tasksInfo = formatSolvedTasksSummary(sc,d.examId||'html-css',d);
      const sigStatus = item.signatureValid ? "Контрольная сумма совпадает" : "ОШИБКА: контрольная сумма не совпадает!";
      const plagFlags = [];
      if (item.duplicateSession) plagFlags.push("Дубликат Session ID");
      item.plagiarismWarnings.forEach((w) => plagFlags.push(w));

      const row = [
        idx + 1,
        d.examName||examForReport(d).name,
        d.fio,
        d.group,
        d.variant,
        reportTaskPoints(d).join('/'),
        `${tasksInfo.solvedFully}/5 (${tasksInfo.detail})`,
        sc.task1 ?? 0,
        sc.task2 ?? 0,
        sc.task3 ?? 0,
        sc.task4 ?? 0,
        sc.task5 ?? 0,
        formatDurationVerbose(d.timeSpentSeconds ?? 0),
        d.totalScore,
        d.grade || calculateGrade(d.totalScore),
        d.tabSwitches ?? 0,
        JSON.stringify(d.securityEvents || []),
        sigStatus,
        plagFlags.length > 0 ? plagFlags.join(" | ") : "Чисто",
        d.sessionId || ""
      ];
      lines.push(row.map(csvCell).join(";"));
    });

    const csvContent = "\uFEFF" + lines.join("\r\n");
    triggerDownload("Ведомость_DevExam.csv", csvContent, "text/csv;charset=utf-8");
  }

  // ==========================
  // 9. Инициализация и обработчики событий
  // ==========================
  function activateTaskTab(taskNum) {
    if (!isReviewMode) {
      state.activeTask = taskNum;
      saveState();
    }

    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.task) === taskNum);
    });
    document.querySelectorAll(".task-view").forEach((v) => v.classList.remove("active"));
    document.getElementById(`${isJavaScript()&&taskNum>=2?'js-view-task':'view-task'}${taskNum}`).classList.add("active");
    window.ExamEditor?.layout();

    if (taskNum >= 2 && taskNum <= 5) {
      if(isJavaScript()&&isReviewMode)window.JavaScriptExam.run(taskNum);
      updatePreview(taskNum);
      document.querySelectorAll(`#view-task${taskNum} .code-textarea`).forEach(updateLineNumbers);
    }
  }

  function startExamSession() {
    if(state.status!=='idle'||finishing) return;
    const fio = document.getElementById("student-fio").value.trim();
    const group = document.getElementById("student-group").value.trim();
    if (!fio || !group) {
      showToast("Пожалуйста, введите ФИО и учебную группу.", "warn");
      return;
    }

    const v = activeExam().data.variants[state.variant];
    const shuffledQuestions = shuffleArray(v.quiz.map((_, idx) => idx));
    const quizOrder = shuffledQuestions.map((origIdx) => ({
      origIdx,
      optionOrder: shuffleArray([0, 1, 2, 3])
    }));

    state.status = "running";
    state.fio = fio;
    state.group = group;
    state.sessionId = generateSessionId();
    state.startTime = new Date().toISOString();
    state.endTime = null;
    state.totalDuration=activeExam().duration;
    state.remainingSeconds = activeExam().duration;
    state.tabSwitches = 0;
    state.securityEvents = [];
    state.guardDeparture = null;
    state.activeTask = 1;
    state.quizOrder = quizOrder;
    state.quizAnswers = {};
    state.code = {
      task2Html: v.task2.starterHtml,
      task3Css: v.task3.starterCss,
      task4Css: v.task4.starterCss,
      task5Html: v.task5.starterHtml,
      task5Css: v.task5.starterCss
    };
    if(isJavaScript())state.code=Object.fromEntries([2,3,4,5].map(n=>[`task${n}Js`,v[`task${n}`].starterJs]));
    state.results = null;
    state.signedReport = null;
    setExamReviewUiState(false);
    localStorage.setItem('devexam_active_exam_v2',selectedExamId);

    saveState();
    renderVariantContent();
    activateTaskTab(1);
    switchScreen("exam-screen");
    startTimer();
    window.ExamGuard?.start();
  }

  function configureExamUi() {
    const exam=activeExam();
    document.getElementById('registration-title').textContent=`Экзамен: ${exam.name}`;
    document.getElementById('registration-subtitle').textContent=exam.subtitle;
    document.getElementById('registration-duration').textContent=`${exam.duration/60} мин`;
    document.getElementById('registration-rules-time').textContent=`${exam.duration/60}:00`;
    const testHeader=document.querySelector('#view-task1 .task-banner p');
    testHeader.textContent=`${exam.data.variants[state.variant].quiz.length} вопросов. Максимум за тест — 20 баллов.`;
    document.querySelectorAll('.tab-btn').forEach(button=>{
      const n=Number(button.dataset.task);button.innerHTML=`<span class="tab-num">${n}</span> ${escapeHtml(exam.titles[n-1])} <span class="tab-pts">${taskMax(n)}б</span>`;
    });
  }

  function selectExam(id) {
    if(!window.EXAM_REGISTRY[id]||state.status==='running'||finishing)return;
    stopTamperGuard();window.JavaScriptExam.stopAll();
    selectedExamId=id;STORAGE_KEY=id==='html-css'?'html_css_exam_state_v1':`devexam_state_v2_${id}`;
    localStorage.setItem('devexam_active_exam_v2',id);
    state=loadState()||createDefaultState();state.examId=id;
    document.getElementById('student-fio').value=state.fio||'';document.getElementById('student-group').value=state.group||'';
    document.getElementById('assigned-variant-label').textContent=`Вариант ${state.variant}`;
    configureExamUi();
    if(state.status==='finished'&&state.signedReport){renderResultsScreen();switchScreen('results-screen');startTamperGuard();}
    else switchScreen('start-screen');
  }

  function showExamSelection() {
    if(state.status==='running'||finishing)return;
    stopTamperGuard();window.JavaScriptExam.stopAll();switchScreen('selection-screen');
  }

  function init() {
    window.ExamGuard?.init({ state: () => state, active: () => state.status === 'running' && !isReviewMode && !finishing, save: saveState });
    setupCodeEditors();
    window.JavaScriptExam.init({state:()=>state,review:()=>isReviewMode,save:saveState,max:taskMax});
    for(const exam of Object.values(window.EXAM_REGISTRY)) {
      if(!document.querySelector(`[data-exam="${exam.id}"]`)) {
        const card=document.createElement('button');card.type='button';card.className='exam-card';card.dataset.exam=exam.id;
        card.innerHTML=`<strong>${escapeHtml(exam.name)}</strong><span>${escapeHtml(exam.subtitle)}</span><span>${exam.duration/60} минут · ${exam.max} баллов</span><b>Выбрать экзамен →</b>`;
        document.querySelector('.exam-cards').append(card);
      }
      if(![...document.getElementById('teacher-exam-filter').options].some(o=>o.value===exam.id)) {
        const option=document.createElement('option');option.value=exam.id;option.textContent=exam.name;document.getElementById('teacher-exam-filter').append(option);
      }
    }
    document.querySelectorAll('[data-exam]').forEach(button=>button.addEventListener('click',()=>selectExam(button.dataset.exam)));
    document.querySelectorAll('[data-exam-selection]').forEach(button=>button.addEventListener('click',showExamSelection));
    document.getElementById('btn-open-teacher-selection').addEventListener('click',()=>document.getElementById('btn-open-teacher').click());

    const fioInput = document.getElementById("student-fio");
    const variantLabel = document.getElementById("assigned-variant-label");

    fioInput.addEventListener("input", () => {
      if (!state.manualVariant) {
        state.variant = hashFioToVariant(fioInput.value);
        variantLabel.textContent = `Вариант ${state.variant}`;
      }
    });

    document.getElementById("btn-change-variant").addEventListener("click", () => {
      openAuthModal({
        title: "Смена варианта",
        desc: "Ручное переключение варианта доступно только преподавателю. Введите пин-код:",
        expectedCode: TEACHER_PIN,
        placeholder: "Пин-код",
        onSuccess: () => {
          state.variant = state.variant === 1 ? 2 : 1;
          state.manualVariant = true;
          variantLabel.textContent = `Вариант ${state.variant}`;
          showToast(`Установлен Вариант ${state.variant}`);
        }
      });
    });

    document.getElementById("start-form").addEventListener("submit", (e) => {
      e.preventDefault();
      startExamSession();
    });

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activateTaskTab(Number(btn.dataset.task));
      });
    });

    document.querySelectorAll("[data-check]").forEach((btn) => {
      btn.addEventListener("click", () => {
        runTaskCheck(Number(btn.dataset.check));
      });
    });

    document.getElementById("btn-toggle-mockup-4").addEventListener("click", (e) => {
      const box = document.getElementById("mockup-box-4");
      const hidden = box.classList.toggle("hidden");
      e.target.textContent = hidden ? "Показать образец макета" : "Скрыть образец макета";
    });

    document.getElementById("btn-toggle-mockup-5").addEventListener("click", (e) => {
      const box = document.getElementById("mockup-box-5");
      const hidden = box.classList.toggle("hidden");
      e.target.textContent = hidden ? "Показать образец макета" : "Скрыть образец макета";
    });

    document.getElementById("btn-reset-exam").addEventListener("click", requestResetWithPin);
    document.getElementById("btn-restart-from-results").addEventListener("click", requestResetWithPin);
    document.getElementById("btn-review-from-results").addEventListener("click", enterTeacherReviewMode);
    document.getElementById("btn-back-to-results").addEventListener("click", exitTeacherReviewMode);

    const confirmModal = document.getElementById("confirm-modal");
    document.getElementById("btn-finish-exam").addEventListener("click", () => {
      confirmModal.classList.remove("hidden");
    });
    document.getElementById("confirm-modal-cancel").addEventListener("click", () => {
      confirmModal.classList.add("hidden");
    });
    document.getElementById("confirm-modal-ok").addEventListener("click", () => {
      confirmModal.classList.add("hidden");
      finishExam("Экзамен завершён студентом.");
    });

    document.getElementById("btn-download-json").addEventListener("click", downloadJsonReport);

    document.getElementById("btn-open-teacher").addEventListener("click", () => {
      openAuthModal({
        title: "Режим преподавателя",
        desc: "Введите пароль преподавателя для просмотра результатов, проверки подписи и антиплагиата:",
        expectedCode: TEACHER_PASSWORD,
        placeholder: "Пароль",
        onSuccess: () => {
          stopTamperGuard();switchScreen("teacher-screen");
          loadLocalArchiveIntoTeacher(true);
        }
      });
    });

    document.getElementById("btn-teacher-back").addEventListener("click", () => {
      showExamSelection();
    });

    document.getElementById("btn-teacher-load-local").addEventListener("click", () => {
      loadLocalArchiveIntoTeacher(false);
    });

    document.getElementById("btn-teacher-clear").addEventListener("click", () => {
      teacherReports = [];
      document.getElementById("teacher-file-input").value = "";
      renderTeacherTable();
    });

    document.getElementById("btn-teacher-export-csv").addEventListener("click", exportTeacherCsv);

    const fileInput = document.getElementById("teacher-file-input");
    fileInput.addEventListener("change", () => {
      handleTeacherFiles(fileInput.files);
      fileInput.value = "";
    });

    const dropzone = document.getElementById("teacher-dropzone");
    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    });
    dropzone.addEventListener("dragleave", () => {
      dropzone.classList.remove("dragover");
    });
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      handleTeacherFiles(e.dataTransfer.files);
    });

    for(const filter of ['teacher-exam-filter','teacher-group-filter','teacher-search'])document.getElementById(filter).addEventListener('input',renderTeacherTable);
    document.getElementById('teacher-table-body').addEventListener('click',event=>{const button=event.target.closest('[data-teacher-review]');if(button)reviewTeacherReport(Number(button.dataset.teacherReview));});
    // Keep the original HTML/CSS key and archive as a lossless legacy migration.
    let restoredId=localStorage.getItem('devexam_active_exam_v2');
    for(const id of Object.keys(window.EXAM_REGISTRY)) {
      const key=id==='html-css'?'html_css_exam_state_v1':`devexam_state_v2_${id}`;
      try {if(JSON.parse(localStorage.getItem(key))?.status==='running')restoredId=id;}catch{}
    }
    if(!restoredId&&localStorage.getItem('html_css_exam_state_v1'))restoredId='html-css';
    selectedExamId=window.EXAM_REGISTRY[restoredId]?restoredId:'html-css';
    STORAGE_KEY=selectedExamId==='html-css'?'html_css_exam_state_v1':`devexam_state_v2_${selectedExamId}`;
    // Восстановление состояния после F5 (экзамен или заблокированный экран результатов)
    const saved = loadState();
    if(saved)state=saved;
    state.examId=selectedExamId;configureExamUi();
    if (saved && saved.status === "running") {
      state = saved;
      renderVariantContent();
      activateTaskTab(state.activeTask || 1);
      switchScreen("exam-screen");
      if(state.submissionPending)finishExam(state.finishReason);
      else {startTimer();window.ExamGuard?.restore();}
    } else if (saved && saved.status === "finished" && saved.results) {
      state = saved;
      if (!state.signedReport) {
        tamperAlertTriggered = true;
        state.signedReport = {
          fio: state.fio,
          group: state.group,
          variant: state.variant,
          totalScore: state.results.totalScore,
          grade: state.results.grade,
          scores: state.results.scores,
          timeSpentSeconds: state.totalDuration - state.remainingSeconds,
          endTime: state.endTime,
          sessionId: state.sessionId,
          tabSwitches: state.tabSwitches,
          code: state.code,
          signature: "INVALID_MISSING_SIGNATURE"
        };
      }
      renderResultsScreen();
      switchScreen("results-screen");
      startTamperGuard();
    } else {
      switchScreen("selection-screen");
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
