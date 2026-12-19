/* Exam content is public on static hosting. Do not display answer keys in the active UI. */
(() => {
  const q = (question, options) => ({ question, options, correctIndex: 0 });
  const quizzes = [
    [
      q('Чему равно typeof (2 + "3")?', ['"string"', '"number"', '"boolean"', '"undefined"']),
      q('Что выведет let x = 5; x += 2; console.log(x * 2)?', ['14', '12', '10', '7']),
      q('Чему равно 0 === false?', ['false', 'true', '0', 'Ошибка']),
      q('Для x = 7 какое условие проверяет интервал от 5 до 10 включительно?', ['x >= 5 && x <= 10', 'x >= 5 || x <= 10', '5 <= x <= 10', 'x > 5 && x > 10']),
      q('Каков результат let s = 0; for (let i=1;i<=3;i++) s+=i;?', ['s = 6', 's = 3', 's = 4', 's = 5']),
      q('Почему while (i < 5) { console.log(i); } при i = 0 не завершается?', ['В теле не меняется i', 'Нужен оператор return', 'while допускает только строки', 'console.log увеличивает i']),
      q('Что вернёт function f(x) { if (x > 0) return x; } при f(-1)?', ['undefined', '-1', '0', 'false']),
      q('Как объявить стрелочную функцию, возвращающую квадрат n?', ['const square = n => n * n;', 'const square = n => { n * n };', 'const square => n * n;', 'square(n) => return n * n;']),
      q('В вызове [1,2].map(n => n + 1) что является callback?', ['n => n + 1', '[1,2]', 'map', 'n + 1 без функции']),
      q('Что станет с a после const a=[1,2]; const x=a.pop();?', ['a = [1], x = 2', 'a = [2], x = 1', 'a = [1,2], x = 2', 'a = [], x = undefined']),
      q('Как добавить 0 в начало массива a?', ['a.unshift(0)', 'a.push(0)', 'a.shift(0)', 'a.pop(0)']),
      q('Результат [2,4,6].slice(1)?', ['[4,6], исходный массив сохранён', '[2], исходный изменён', '[2,4]', '6']),
      q('Как удалить один элемент с индексом 2 из a?', ['a.splice(2,1)', 'a.slice(2,1)', 'a.pop(2)', 'a.shift(2)']),
      q('Что вернёт [1,2,3].filter(n => n > 1).map(n => n * 2)?', ['[4,6]', '[2,3]', '[2,4,6]', '10']),
      q('Что вернёт [{id:1},{id:2}].find(x => x.id === 3)?', ['undefined', '-1', 'null', '[]']),
      q('Результат [2,3,4].reduce((s,n) => s+n, 0)?', ['9', '24', '[2,3,4]', 'undefined']),
      q('Чем querySelectorAll(".item") отличается от querySelector(".item")?', ['Возвращает набор всех подходящих элементов', 'Возвращает только последний', 'Создаёт элементы', 'Всегда возвращает массив строк']),
      q('Как безопасно показать введённый пользователем текст в div?', ['div.textContent = input.value', 'div.innerHTML = input.value', 'div.value = input.textContent', 'div = input.value']),
      q('Что нужно в обработчике submit для предотвращения перезагрузки формы?', ['event.preventDefault()', 'event.stop()', 'form.reset()', 'return true']),
      q('Какое событие подходит для обновления счётчика при каждом изменении текста?', ['input', 'submit', 'load', 'click'])
    ],
    [
      q('Каков результат typeof ("8" - 3)?', ['"number"', '"string"', '"boolean"', '"undefined"']),
      q('Что выведет let x=4; x*=3; console.log(x-2)?', ['10', '12', '6', '2']),
      q('Чему равно "5" !== 5?', ['true', 'false', '5', 'Ошибка']),
      q('Для age = 18 какое условие означает возраст меньше 14 или больше 17?', ['age < 14 || age > 17', 'age < 14 && age > 17', '14 < age < 17', 'age === 14 && age === 17']),
      q('Чему равно s после let s=0; for(let i=2;i<=4;i++) s+=i;?', ['9', '6', '12', '4']),
      q('Почему for(let i=0;i<3;i--) не завершится обычным образом?', ['Счётчик уменьшается и условие остаётся истинным', 'Нужно заменить let на const', 'Цикл не умеет считать с нуля', 'Условие проверяется только один раз']),
      q('Что вернёт function f(a,b) { return a+b; console.log("!"); } при f(2,3)?', ['5, console.log не выполнится', '5 и !', 'undefined', 'Ошибка из-за кода после return']),
      q('Как правильно вернуть объект из короткой стрелочной функции?', ['const f = n => ({value: n});', 'const f = n => {value: n};', 'const f = n => return {value:n};', 'const f(n) = {value:n};']),
      q('Что делает function apply(x, callback) { return callback(x); }?', ['Вызывает переданную функцию с аргументом x', 'Объявляет класс', 'Вызывает x как функцию', 'Всегда возвращает undefined']),
      q('Что станет с a после const a=[3,4]; const x=a.shift();?', ['a = [4], x = 3', 'a = [3], x = 4', 'a = [3,4], x = 3', 'a = [], x = 4']),
      q('Как добавить 5 в конец массива a?', ['a.push(5)', 'a.unshift(5)', 'a.pop(5)', 'a.shift(5)']),
      q('Результат [1,3,5,7].slice(1,3)?', ['[3,5], исходный массив сохранён', '[3,5,7]', '[1,3,5]', '[5]']),
      q('Что сделает a.splice(1,0,"x")?', ['Вставит x перед элементом с индексом 1', 'Удалит первый элемент', 'Вернёт копию без x', 'Заменит весь массив строкой']),
      q('Результат [1,2,3,4].filter(n => n % 2 === 0).map(n => n + 1)?', ['[3,5]', '[2,4]', '[2,3,4,5]', '8']),
      q('Что вернёт [{id:4},{id:8}].findIndex(x => x.id === 9)?', ['-1', 'undefined', 'null', '0']),
      q('Результат [{n:2},{n:5}].reduce((s,x) => s+x.n, 0)?', ['7', '25', '[2,5]', 'NaN']),
      q('Что вернут a.includes(4) и a.indexOf(4) для a = [1,4,7]?', ['true и 1', '1 и true', 'true и 4', 'false и -1']),
      q('Чему равен результат const r = [1,2].forEach(n => n * 2)?', ['undefined', '[2,4]', '4', '3']),
      q('Как добавить созданный элемент li в список list?', ['list.appendChild(li)', 'list.createElement(li)', 'li.querySelector(list)', 'list.value = li']),
      q('Как переключить класс active у элемента button по клику?', ['button.classList.toggle("active")', 'button.className.toggle("active")', 'button.toggle("active")', 'button.textContent = "active"'])
    ]
  ];
  const css = `body {
  font: 15px system-ui;
  margin: 0;
  padding: 20px;
  background: #f8fafc;
  color: #17233b;
}

form,
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

input,
select,
button {
  font: inherit;
  padding: 9px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
}

button {
  cursor: pointer;
  background: #e8eefc;
}

li {
  margin: 8px 0;
  padding: 12px;
  background: white;
  border: 1px solid #d5deeb;
  border-radius: 6px;
}

.error {
  color: #b91c1c;
}

.success {
  color: #15803d;
}

#stats {
  font-weight: bold;
  margin: 12px 0;
}
`;
  const criterion = (id, label, pts) => ({ id, label, pts });
  const variants = {};
  for (const variant of [1, 2]) {
    const service = variant === 1;
    const divisor = service ? 3 : 5;
    const fn = service ? 'sumRepairCodes' : 'sumOrderCodes';
    const analyze = service ? 'summarizeRepairs' : 'summarizeOrders';
    const items = service
      ? [{id:1,name:'Диагностика',amount:500,active:true},{id:2,name:'Настройка',amount:900,active:false},{id:3,name:'Ремонт',amount:1500,active:true}]
      : [{id:11,name:'Клавиатура',amount:1200,active:true},{id:12,name:'Кабель',amount:300,active:false},{id:13,name:'Мышь',amount:800,active:true}];
    const records = service
      ? [{id:1,title:'Ремонт ноутбука',amount:2500,status:'new'},{id:2,title:'Замена экрана',amount:4000,status:'done'}]
      : [{id:11,title:'Заказ монитора',amount:8000,status:'new'},{id:12,title:'Заказ наушников',amount:2000,status:'done'}];
    variants[variant] = {
      name: `Вариант ${variant}`, quiz: quizzes[variant - 1].map((x,i) => ({...x,id:`js${variant}_${i}`})),
      task2: {
        title:'Функции, условия и циклы', fn, divisor,
        description:`Напишите функцию ${fn}(start, end), возвращающую сумму всех целых чисел от start до end включительно, кратных ${divisor}. Аргументы — целые числа от −10000 до 10000. Если start > end, верните 0. Не выводите ответ вместо return. Можно использовать обычную или стрелочную функцию. Ориентир: 8 минут.`,
        paragraphs:[`Напишите функцию ${fn}(start, end). Она должна вернуть сумму целых чисел от start до end включительно, кратных ${divisor}.`,'Аргументы — целые числа от −10000 до 10000. Если start > end, верните 0. Учтите отрицательные числа и диапазон из одного числа.','Ответ нужно вернуть через return. Можно использовать обычную или стрелочную функцию и любой подходящий алгоритм. Ориентир: 8 минут.'],
        starterJs:`function ${fn}(start, end) {\n  // Напишите решение\n}\n`,
        rubric:[criterion('normal','Верная сумма на обычных диапазонах',6),criterion('negative','Отрицательные числа и диапазон через ноль',6),criterion('boundary','Одна точка и отсутствие кратных чисел',4),criterion('reverse','Обратный диапазон возвращает 0',4)]
      },
      task3: {
        title:'Массивы объектов', fn:analyze, items,
        description:`Реализуйте ${analyze}(items, minAmount, targetId). Каждый объект содержит id, name, amount, active. Верните объект { filtered, names, total, found }: filtered — активные элементы с amount >= minAmount в исходном порядке; names — их названия; total — сумма их amount; found — первый объект исходного массива с id === targetId либо null. Исходный массив не изменять. Проверка использует разные массивы, в том числе пустой. Ориентир: 12 минут.`,
        paragraphs:[`Реализуйте функцию ${analyze}(items, minAmount, targetId). Каждый объект массива items содержит id, name, amount, active.`,'Верните объект с четырьмя свойствами: filtered — активные элементы с amount >= minAmount в исходном порядке; names — их названия; total — сумма их amount; found — первый объект исходного массива с id === targetId либо null.','Исходный массив не изменяйте. Проверка использует разные данные, в том числе пустой массив. Способ решения и порядок свойств возвращаемого объекта не важны. Ориентир: 12 минут.'],
        starterJs:`// Пример данных (функция должна работать с любыми входными items):\nconst sampleItems = ${JSON.stringify(items,null,2)};\n\nfunction ${analyze}(items, minAmount, targetId) {\n  // Верните { filtered, names, total, found }\n}\n`,
        rubric:[criterion('filter','Фильтрация по active и порогу, включая равенство',5),criterion('names','Названия отфильтрованных элементов в исходном порядке',5),criterion('total','Сумма и пустой массив (total = 0)',5),criterion('find','Поиск по id / null и отсутствие изменения исходных данных',5)]
      },
      task4: {
        title: service ? 'Калькулятор стоимости ремонта' : 'Калькулятор стоимости заказа', multiplier:service?600:450,
        description:`Сделайте калькулятор: #quantity — количество (целое 1–10), #priority — обычный (1) / срочный (2). Цена единицы — ${service?600:450} ₽. При submit формы #calc-form отмените переход, проверьте количество и покажите в #result только число quantity × цена × priority. При ошибке очистите результат, заполните #error и добавьте ему класс error. При корректном вводе ошибка очищается. На input количества и change приоритета очищайте устаревшие результат и ошибку. Кнопка #reset по click очищает результат и ошибку, возвращает количество и приоритет к 1. Ориентир: 15 минут.`,
        paragraphs:[`Сделайте калькулятор. В #quantity вводится целое количество от 1 до 10. В #priority выбирается обычный (1) или срочный (2) приоритет. Цена единицы — ${service?600:450} ₽.`,'При отправке формы #calc-form отмените переход страницы, проверьте количество и покажите в #result только число: quantity × цена × priority.','При некорректном вводе очистите результат, покажите сообщение в #error и добавьте ему класс error. При корректном вводе очистите ошибку.','После изменения количества или приоритета очищайте устаревший результат и ошибку. Кнопка #reset должна очистить их и вернуть количество и приоритет к 1.','HTML/CSS уже подготовлены и доступны только для чтения. Напишите JavaScript. Можно использовать свойства onsubmit/onclick, addEventListener или делегирование событий. Ориентир: 15 минут.'],
        html:`<h2>Калькулятор</h2>

<form id="calc-form" novalidate>
  <label>
    Количество
    <input id="quantity" type="number" value="1">
  </label>

  <label>
    Приоритет
    <select id="priority">
      <option value="1">Обычный</option>
      <option value="2">Срочный</option>
    </select>
  </label>

  <button type="submit">Рассчитать</button>
</form>
<button type="button" id="reset">Сбросить</button>

<p id="error" role="alert"></p>
<output id="result"></output>
`, css,
        starterJs:'// HTML и CSS уже подготовлены. Напишите обработчики событий.\n',
        rubric:[criterion('submit','Submit: расчёт по форме и отсутствие перехода',5),criterion('priority','Изменённый приоритет учитывается в расчёте',4),criterion('validation','Отклоняются пустое, 0, 11 и дробное количество; показана ошибка',5),criterion('events','Input и change очищают устаревший результат',3),criterion('reset','Click по сбросу возвращает исходное состояние',3)]
      },
      task5: {
        title:service?'Заявки сервисного центра':'Учёт заказов', records,
        description:`Разработайте ${service?'систему заявок сервисного центра':'систему учёта заказов'}. Данные records уже объявлены в script.js. Сохраняйте изменения в этом массиве объектов. HTML/CSS можно изучать во вкладках, но изменять не требуется. Ориентир: 35 минут. Оставшиеся 10 минут — теория и проверка работы.`,
        paragraphs:[`Разработайте ${service?'систему заявок сервисного центра':'систему учёта заказов'}. Данные records уже объявлены в script.js. Приложение должно показывать список, принимать новые записи через форму и обновлять интерфейс после действий пользователя.`,'Сохраняйте изменения в массиве records. Организовать код можно функциями, обработчиками-свойствами, addEventListener или делегированием. Инициализация сразу, через DOMContentLoaded или load допустима.','HTML/CSS доступны во вкладках только для чтения. Ниже перечислены требования к элементам интерфейса и поведению. Ориентир: 35 минут. Оставшиеся 10 минут — теория и проверка работы.'],
        html:`<h2>${service?'Заявки сервисного центра':'Учёт заказов'}</h2>

<form id="record-form" novalidate>
  <input id="title" placeholder="${service?'Описание заявки':'Название заказа'}">
  <input id="amount" type="number" placeholder="Стоимость">
  <button type="submit">Добавить</button>
</form>

<p id="error" role="alert"></p>

<label>
  Статус
  <select id="filter">
    <option value="all">Все</option>
    <option value="new">Новые</option>
    <option value="done">Завершённые</option>
  </select>
</label>

<p id="stats"></p>
<ul id="list"></ul>
`, css,
        starterJs:`const records = ${JSON.stringify(records,null,2)};\n\n// Напишите отображение, обработчики формы, фильтра и кнопок.\n`,
        requirements:[
          'Для каждого объекта отобразите в #list один li с data-id, дочерние элементы .title, .amount, .status (текст new или done), кнопки .toggle-status и .delete. Не вставляйте пользовательские строки как HTML.',
          'Показывайте исходный массив сразу после запуска. Действия должны менять records и затем обновлять интерфейс.',
          'Submit #record-form: title после trim не короче 3 символов; amount — непустое положительное конечное число. При ошибке покажите текст в #error, не добавляйте объект. При успехе очистите ошибку и поля.',
          'Новый объект: уникальный числовой id, title, числовой amount, status: new. Добавление работает повторно.',
          'Click .toggle-status переключает new ↔ done; click .delete удаляет нужный объект. Можно использовать делегирование событий.',
          'Change #filter показывает все / new / done; фильтр сохраняется после добавления, удаления и смены статуса.',
          '#stats всегда содержит общее число объектов, число done и сумму amount ВСЕХ объектов в формате «Всего: N; Завершено: D; Сумма: S». Статистика обновляется после каждого изменения, независимо от фильтра.',
          'Не используйте хранилища браузера, запросы, асинхронный код или сторонние библиотеки. Допустимы любые синхронные решения изученными средствами при соблюдении DOM-контракта.'
        ],
        rubric:[criterion('initial','Исходный массив показан с правильными данными и кнопками',2),criterion('add','Повторное добавление, уникальные id и числовая стоимость в records',4),criterion('validation','Некорректные данные отклоняются с сообщением',3),criterion('status','Переключение статуса в обе стороны с обновлением массива',3),criterion('filter','Фильтрация all / new / done и сохранение выбранного фильтра',2),criterion('delete','Удаление выбранного объекта из массива и DOM',2),criterion('stats','Корректная статистика после добавления, удаления и смены статуса',3),criterion('text','Введённый текст отображается как текст, не исполняется как HTML',1)]
      }
    };
  }
  window.JS_EXAM_DATA = { variants };
})();
