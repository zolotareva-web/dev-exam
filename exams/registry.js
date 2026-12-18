// Register a data bank and adapter here to add another discipline.
window.EXAM_REGISTRY = {
  'html-css': { id:'html-css', name:'Основы веб-разработки', subtitle:'HTML5 и CSS3', duration:3600, max:100, points:[20,15,15,20,30], titles:['Тест','HTML-структура','Оформление карточки','Flexbox','Вёрстка по макету'], data:EXAM_DATA, mode:'html-css' },
  javascript: { id:'javascript', name:'JavaScript', subtitle:'Программирование веб-интерфейсов', duration:5400, max:100, points:[20,10,15,15,40], titles:['Тест','Функции, условия и циклы','Массивы и объекты','DOM и события','Веб-приложение'], data:window.JS_EXAM_DATA, mode:'javascript' }
};
