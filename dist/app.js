const courses=[['Профессия вайб-кодер 2.0','935833140','#8d79e9'],['Промпт-инжиниринг 3.0','934805566','#ed8c92'],['Q&A сессии и Практикумы','929018461','#eba955'],['ChatGPT и Codex: с нуля до профи','935941520','#6aace5'],['VIBE-CODING и автономные агенты','934661002','#50b8ad'],['Нейроклуб','768651605','#d18bca'],['Нейроускорение (индивидуальный)','935979764','#d4a65e']].map(([name,id,color])=>({name,id,color,url:'https://university.zerocoder.ru/teach/control/stream/view/id/'+id}));
const key='my-study-space-v1';let db;try{db=JSON.parse(localStorage.getItem(key))||{}}catch{db={}};db.lessons??=[{id:'vpa05',course:'935833140',module:'Модуль 1. Введение в профессию',title:'VPa05. Создаём напоминалку и генератор паролей',url:'https://university.zerocoder.ru/pl/teach/control/lesson/view?id=349871418',homework:true,description:'',checklist:[],viewed:false,submitted:false},{id:'vpa06',course:'935833140',module:'Модуль 1. Введение в профессию',title:'VPa06. Кейс: PDF-чек-мейкер',url:'https://university.zerocoder.ru/pl/teach/control/lesson/view?id=349871419',homework:true,description:'',checklist:[]}];db.events??=[];db.projects??=[];let page='calendar',view='week',date=new Date(),selected=localDate(date),courseId='',lessonId='';const $=s=>document.querySelector(s);
function save(lesson, field) {
  localStorage.setItem(key,JSON.stringify(db));
  const id = lesson && sourceLessonId(lesson.url);
  if (id) window.dispatchEvent(new CustomEvent('zerocoder-homework-save', {
    detail: JSON.stringify({id, value: sharedHomework(lesson), field})
  }));
}
function localDate(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}function esc(x=''){return String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}function course(id){return courses.find(c=>c.id===id)}function done(l){return l.homework?!!l.submitted:!!l.viewed}function courseLessons(id) {
  return db.lessons.filter(lesson => lesson.course === id && !lesson.captureOnly)
    .map((lesson, index) => ({lesson, order: lesson.order || index + 1}))
    .sort((a, b) => a.order - b.order)
    .map(entry => entry.lesson);
}
function next(id){return courseLessons(id).find(l=>!done(l))}function fmt(d,opts){return new Intl.DateTimeFormat('ru-RU',opts).format(d)}function dateObj(s){return new Date(s+'T12:00:00')}function optsCourse(){return courses.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}function head(title,subtitle,action=''){return `<div class="top"><div><div class="eyebrow">Твоё пространство для учёбы</div><h1>${title}</h1><div class="muted">${subtitle}</div></div>${action}</div>`}function nav(){let items=[['calendar','◫','Календарь'],['courses','▤','Курсы'],['knowledge','✧','База знаний'],['projects','▧','Проекты'],['perfect','💡','Дань перфекционисту'],['backup','☁','Копия данных']];$('#nav').innerHTML=items.map(([id,ico,name])=>`<button class="${page===id?'active':''}" onclick="go('${id}')">${ico} &nbsp; ${name}</button>`).join('')}function go(p){page=p;render()}function openCourse(id) {
  if (!course(id)) return go('courses');
  courseId=id; page='course'; render();
}
function openLesson(id) {
  const lesson = db.lessons.find(item => item.id === id);
  if (!lesson) return go('courses');
  const first = next(lesson.course);
  homeworkVisible = true;
  homeworkSection = 'assignment';
  lessonId = !done(lesson) && first ? first.id : lesson.id;
  page='lesson'; render();
}
function openRecords(id) {
  const lesson = db.lessons.find(item => item.id === id);
  if (!lesson) return go('knowledge');
  lessonId=id; page='records'; render();
}
function safeUrl(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}function render(){nav();if(page==='calendar')calendar();if(page==='courses')courseList();if(page==='course')coursePage();if(page==='lesson'||page==='records')lessonPage();if(page==='knowledge')knowledge();if(page==='projects')projects();if(page==='perfect')perfection();if(page==='backup')backupPage()}
function calendar(){let first=new Date(date);if(view==='week'){first.setDate(date.getDate()-(date.getDay()+6)%7)}else{first=new Date(date.getFullYear(),date.getMonth(),1);first.setDate(first.getDate()-(first.getDay()+6)%7)}let days=Array.from({length:view==='week'?7:42},(_,i)=>{let d=new Date(first);d.setDate(first.getDate()+i);return d});let ev=db.events.filter(e=>e.date===selected);let title=view==='week'?fmt(first,{day:'numeric',month:'long'})+' — '+fmt(days[6],{day:'numeric',month:'long',year:'numeric'}):fmt(date,{month:'long',year:'numeric'});$('#app').innerHTML=head('Календарь','Всё твоё обучение — в одном месте',`<button class="primary" onclick="eventForm()">＋ Добавить событие</button>`)+`<div class="layout"><div><div class="card"><div class="bar"><h2>${esc(title)}</h2><div class="row"><button class="secondary" onclick="shift(-1)">‹</button><button class="secondary" onclick="today()">Сегодня</button><button class="secondary" onclick="shift(1)">›</button><div class="seg"><button class="${view==='week'?'active':''}" onclick="setView('week')">Неделя</button><button class="${view==='month'?'active':''}" onclick="setView('month')">Месяц</button></div></div></div><div class="days ${view==='month'?'month':''}">${days.map(d=>{let s=localDate(d),events=db.events.filter(e=>e.date===s);return `<button class="day ${s===selected?'selected':view==='month'&&d.getMonth()!==date.getMonth()?'outside':''}" onclick="selectDay('${s}')">${fmt(d,{weekday:'short'})}<strong>${d.getDate()}</strong>${events.slice(0,4).map(()=>'<span class="dot"></span>').join('')}</button>`}).join('')}</div></div><div class="section-title"><h2>${fmt(dateObj(selected),{day:'numeric',month:'long',weekday:'long'})}</h2><span class="tag">${ev.length} событий</span></div>${ev.length?ev.map(e=>{let c=course(e.course),l=db.lessons.find(x=>x.id===e.lesson),n=next(e.course);return `<div class="card event" style="--color:${c?.color||'#8a77ec'}"><div class="row"><span class="pill">${esc(e.type)}</span><span class="tag">${esc(c?.name||'Личный план')}</span></div><h3>${esc(l?.title || e.title||'Событие')}</h3>${n?`<button class="linkbutton" onclick="openLesson('${n.id}')">Продолжить обучение</button><div class="small muted" style="margin-top:5px">${esc(n.title)}</div>`:''}<div style="margin-top:10px"><button class="linkbutton small" onclick="deleteEvent('${e.id}')">Удалить событие</button></div></div>`}).join(''):'<div class="card empty">На этот день пока ничего не запланировано.<br>Добавь занятие, дедлайн или личный план.</div>'}</div><div><div class="card"><div class="eyebrow">Твой следующий шаг</div><h2 style="margin:12px 0">Продолжить обучение</h2><p class="muted small">Перейди к первому незавершённому уроку.</p>${courses.map(c=>{let n=next(c.id);return n?`<div class="check"><span style="color:${c.color}">●</span><div><b class="small">${esc(c.name)}</b><br><button class="linkbutton small" onclick="openLesson('${n.id}')">${esc(n.title)}</button><br><button class="linkbutton small" onclick="planLesson('${n.id}')">Запланировать</button></div></div>`:''}).join('')}<br><button class="secondary" onclick="go('courses')">Все курсы</button></div><div class="note" style="margin-top:18px">✦ Расписание не синхронизируется автоматически. Добавляй проверенные даты в календарь.</div></div></div>`}function shift(n){if(view==='week')date.setDate(date.getDate()+7*n);else{let day=date.getDate();date.setDate(1);date.setMonth(date.getMonth()+n);let last=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();date.setDate(Math.min(day,last))}selected=localDate(date);render()}function today(){date=new Date();selected=localDate(date);render()}function setView(v){view=v;render()}function selectDay(s){selected=s;date=dateObj(s);render()}function eventForm(){dialog(`<h2>Добавить в календарь</h2><form class="form" onsubmit="addEvent(event)"><label>Название<input name="title" required placeholder="Например, дедлайн по домашке"></label><label>Дата<input type="date" name="date" value="${selected}" required></label><label>Тип<select name="type"><option>Мой план</option><option>Выход урока</option><option>Дедлайн</option><option>Сессия</option></select></label><label>Курс<select name="course" onchange="eventLessons(this.form)"><option value="">Личное</option>${optsCourse()}</select></label><label>Урок<select name="lesson"><option value="">Без привязки</option></select></label><button class="primary">Сохранить</button></form>`)}function eventLessons(form) {
  form.elements.lesson.replaceChildren(new Option('Без привязки', ''));
  for (const lesson of db.lessons.filter(item => item.course === form.elements.course.value)) {
    form.elements.lesson.add(new Option(lesson.title, lesson.id));
  }
}
function addEvent(e){e.preventDefault();let f=new FormData(e.target);db.events.push({id:crypto.randomUUID(),...Object.fromEntries(f)});save();$('#modal').close();render()}function deleteEvent(id){if(!confirm('Удалить событие из календаря?'))return;db.events=db.events.filter(e=>e.id!==id);save();render()}
function courseList(){$('#app').innerHTML=head('Мои курсы','Семь программ, один удобный маршрут')+`<div class="coursegrid">${courses.map(c=>{let ls=db.lessons.filter(l=>l.course===c.id),n=next(c.id);return `<div class="card course"><div class="course-line" style="--color:${c.color}"></div><span class="tag">ЗЕРОКОДЕР</span><h3>${esc(c.name)}</h3><div class="muted small">${ls.length?'Добавлено уроков: '+ls.length:'Программа ещё не добавлена'}</div><p class="small" style="color:#6959cc">${n?esc(n.title):''}</p><button class="linkbutton" onclick="openCourse('${c.id}')">Открыть курс</button></div>`}).join('')}</div>`}function coursePage(){let c=course(courseId),ls=courseLessons(courseId),n=next(courseId);$('#app').innerHTML=`<button class="linkbutton" onclick="go('courses')">‹ Все курсы</button><br><br>`+head(esc(c.name),'Программа, уроки и твой прогресс',`<button class="primary" onclick="lessonForm()">＋ Добавить урок</button>`)+`<div class="layout"><div><div class="card"><div class="bar"><h2>Уроки курса</h2><span class="tag">${ls.filter(done).length} из ${ls.length} завершено</span></div><div class="progress"><i style="width:${ls.length?100*ls.filter(done).length/ls.length:0}%"></i></div>${ls.length?ls.map(l=>`<div class="event" style="--color:${c.color}"><span class="tag">${esc(l.module||'Без модуля')} · ${done(l)?'Завершён':'В процессе'}</span><h3>${esc(l.title)}</h3><button class="linkbutton" ${done(l)||n?.id===l.id ? `onclick="openLesson('${l.id}')">Открыть урок` : 'disabled>По порядку после предыдущих уроков'}</button></div>`).join(''):'<div class="empty">Здесь появится программа курса.<br>Добавь первый урок или открой курс на Зерокодере.</div>'}</div></div><div><div class="card"><h2>Продолжить обучение</h2><p class="muted small">${n?esc(n.title):'Нет добавленных незавершённых уроков'}</p>${n?`<button class="primary" onclick="openLesson('${n.id}')">Продолжить</button>`:''}<hr><a href="${c.url}" target="_blank" rel="noopener">Открыть курс на Зерокодере ↗</a></div></div></div>`}function lessonForm(){dialog(`<h2>Новый урок</h2><form class="form" onsubmit="addLesson(event)"><label>Название<input required name="title"></label><label>Модуль<input name="module"></label><label>Позиция в курсе<input name="order" type="number" min="1" value="${courseLessons(courseId).length+1}" required></label><label>Ссылка на урок<input type="url" name="url" placeholder="https://..."></label><label><input type="checkbox" name="homework" style="width:auto" checked> Есть домашнее задание</label><button class="primary">Добавить урок</button></form>`)}function addLesson(e){e.preventDefault();let f=new FormData(e.target);
  const position=Number(f.get('order'));
  courseLessons(courseId).forEach((lesson,index)=>{lesson.order=index+1+(index+1>=position?1:0)});
  const sourceId=sourceLessonId(f.get('url'));
  const captured=sourceId&&db.lessons.find(item=>item.captureOnly&&sourceLessonId(item.url)===sourceId);
  const details={course:courseId,order:position,title:f.get('title'),module:f.get('module'),url:f.get('url'),homework:f.has('homework')};
  if (captured) Object.assign(captured,details,{captureOnly:false});
  else db.lessons.push({id:crypto.randomUUID(),...details,checklist:[]});save();$('#modal').close();render()}
let homeworkVisible = true;
let homeworkSection = 'assignment';
function lessonPage() {
  const lesson = db.lessons.find(item => item.id === lessonId);
  if (!lesson) return go('courses');
  const courseInfo = course(lesson.course);
  const external = safeUrl(lesson.url);
  const companion = document.body.classList.contains('companion');
  const records = page === 'records';
  const heading = companion ? `<h1>${esc(lesson.title)}</h1>` :
    `<button class="linkbutton" onclick="${records ? "go('knowledge')" : "openCourse('" + courseInfo.id + "')"}">${records ? 'База знаний' : esc(courseInfo.name)}</button>` +
    head(esc(lesson.title), esc(lesson.module || 'Рабочее пространство урока'));
  const material = `<div class="card"><h2>Урок на Зерокодере</h2>
  <div class="row">${external ? `<a class="button" href="${esc(external)}">Открыть урок</a>` : `<a href="${courseInfo.url}">Открыть курс</a>`}
  <button class="secondary" onclick="toggleHomework(true)">Показать домашку</button>
  <button class="secondary" onclick="planLesson()">Запланировать урок</button></div>
  ${lesson.id === 'vpa05' ? '<p class="muted small">Панель прямо на странице видео доступна с расширением браузера. <a href="study-homework-extension.zip" download>Скачать расширение для Safari, Chrome или Edge</a></p>' : ''}
  <div class="form"><label>Ссылка на урок<input type="url" value="${esc(lesson.url||'')}" onchange="setLesson('url', this.value); render()"></label></div></div>`;
  $('#app').innerHTML = heading + `<div class="lesson-shell">${companion ? '' : material}${homeworkPanel(lesson, companion)}</div>`;
}
function homeworkPanel(lesson, companion) {
  return `<section class="card lessonbox homework-panel" id="homework-panel" ${homeworkVisible ? '' : 'hidden'}>
  <header class="homework-header"><div class="row"><h2>Рабочий лист</h2>
  ${companion ? '<button class="linkbutton" onclick="window.close()">Закрыть окно</button>' :
  '<button class="linkbutton" onclick="toggleHomework(false)">Свернуть</button>'}</div></header>
  <div class="homework-inner">
  <div class="study-tabs" aria-label="Разделы рабочего листа">
  ${[['assignment','Сдача'],['notes','Конспект'],['ideas','На потом']].map(([id,label])=>
    `<button type="button" aria-pressed="${homeworkSection===id}" onclick="setHomeworkSection('${id}')">${label}</button>`).join('')}
  </div>
  ${homeworkSection==='notes' ? `<h3>Автоконспект</h3><p class="muted small">Собран из текста страницы урока.</p>
    <div class="auto-notes">${esc(lesson.autoNotes || 'Открой урок в Зерокодере с подключённой панелью. Конспект появится, когда будет доступен текст урока.')}</div>
    <div class="form"><label>Мой конспект<textarea oninput="setLesson('notes',this.value)">${esc(lesson.notes||'')}</textarea></label>
    <label>Полезные материалы<textarea oninput="setLesson('resources',this.value)">${esc(lesson.resources||'')}</textarea></label></div>` :
    homeworkSection==='ideas' ? `<div class="form"><label>Отложенные заметки<textarea oninput="setLesson('ideas',this.value)">${esc(lesson.ideas||'')}</textarea></label></div>
    ${(lesson.checklist||[]).filter(step=>step.idea).map(step=>`<div class="event"><b>${esc(step.text)}</b><p>${esc(step.idea)}</p></div>`).join('')}` :
    `<div class="assignment-count">${(lesson.checklist||[]).filter(step=>step.done).length} из ${(lesson.checklist||[]).length} выполнено</div>
  <p class="assignment">${esc(lesson.description || 'Добавь формулировку задания и требования к сдаче.')}</p>
  <details><summary>Редактировать задание</summary><div class="form"><label>Условие задания<textarea oninput="setLesson('description',this.value)" onchange="render()">${esc(lesson.description||'')}</textarea></label></div></details>
  <fieldset><legend>Чек-лист для сдачи</legend>
  ${(lesson.checklist||[]).map((step,index)=>`<div class="check">
    <input type="checkbox" aria-label="${esc(step.text)}" ${step.done?'checked':''} onchange="toggleCheck(${index},this.checked)">
    <div style="flex:1;min-width:0"><span>${esc(step.text)}</span>
    <details ${step.comment?'open':''}><summary>Комментарий к пункту</summary>
      <textarea aria-label="Комментарий к пункту ${index+1}" oninput="setComment(${index},this.value)">${esc(step.comment||'')}</textarea>
    </details>
    <details ${step.idea?'open':''}><summary>Отложенная заметка к пункту</summary>
      <textarea aria-label="Отложенная заметка к пункту ${index+1}" oninput="setIdea(${index},this.value)">${esc(step.idea||'')}</textarea>
    </details></div>
    <button class="linkbutton" onclick="removeCheck(${index})" aria-label="Удалить пункт">×</button></div>`).join('')}
  </fieldset>
  <form onsubmit="addCheck(event)" class="form"><label>Новый пункт<input name="text" required></label><button class="secondary">Добавить пункт</button></form>
  ${(lesson.optional?.length || lesson.id==='vpa05') ? `<details><summary>Дополнительная практика</summary><ul>${(lesson.optional?.length ? lesson.optional : VPA05_HOMEWORK.optional).map(text=>`<li>${esc(text)}</li>`).join('')}</ul></details>` : ''}
  <hr>
  <label><input type="checkbox" ${lesson.viewed?'checked':''} onchange="setLesson('viewed',this.checked)"> Урок просмотрен</label>
  ${lesson.homework?`<label><input type="checkbox" ${lesson.submitted?'checked':''} onchange="setLesson('submitted',this.checked)"> Домашка сдана</label>`:''}
  `}</div></section>`;
}
function setHomeworkSection(section) {
  homeworkSection=section;
  render();
}
function toggleHomework(visible) {
  homeworkVisible = visible;
  $('#homework-panel').hidden = !visible;
}
function setComment(index, value) {
  const lesson=db.lessons.find(item => item.id === lessonId);
  lesson.checklist[index].comment = value;
  save(lesson, 'checklist');
}
function setLesson(k,v){let l=db.lessons.find(x=>x.id===lessonId);l[k]=v;save(l,k)}function addCheck(e){e.preventDefault();let l=db.lessons.find(x=>x.id===lessonId);l.checklist??=[];l.checklist.push({text:new FormData(e.target).get('text'),done:false});save(l,'checklist');render()}function toggleCheck(i,v){
  const lesson=db.lessons.find(x=>x.id===lessonId);
  lesson.checklist[i].done=v;
  const count=$('.assignment-count');
  if (count) count.textContent=lesson.checklist.filter(step=>step.done).length+' из '+lesson.checklist.length+' выполнено';
  save(lesson,'checklist');
}function removeCheck(i){let x=db.lessons.find(x=>x.id===lessonId).checklist[i];if((x.idea||x.comment)&&!confirm('Удалить пункт вместе с его записями?'))return;const lesson=db.lessons.find(x=>x.id===lessonId);lesson.checklist.splice(i,1);save(lesson,'checklist');render()}function planLesson(id=lessonId){let l=db.lessons.find(x=>x.id===id);if(!l)return;dialog(`<h2>Запланировать урок</h2><p>${esc(l.title)}</p><form class="form" onsubmit="savePlan(event,'${l.id}')"><label>Выбери день<input name="date" type="date" value="${selected}" required></label><button class="primary">Добавить в календарь</button></form>`)}function savePlan(e,id){e.preventDefault();let l=db.lessons.find(x=>x.id===id);let plannedDate=new FormData(e.target).get('date');db.events.push({id:crypto.randomUUID(),date:plannedDate,type:'Мой план',title:l.title,course:l.course,lesson:l.id});save();$('#modal').close();selected=plannedDate;date=dateObj(selected);go('calendar')}
function knowledge(){$('#app').innerHTML=head('База знаний','Все конспекты, чек-листы, материалы и идеи по урокам')+`<div class="card" style="margin-top:24px"><input class="search" aria-label="Поиск по базе знаний" placeholder="Поиск по теме, курсу или уроку" oninput="filterKnowledge(this.value)"><div id="results"></div></div>`;filterKnowledge('')}function filterKnowledge(q){q=q.toLowerCase();let ls=db.lessons.filter(l=>[l.title,course(l.course)?.name,l.autoNotes,l.notes,l.resources,l.ideas,l.description,...(l.checklist||[]).flatMap(x=>[x.text,x.idea,x.comment])].join(' ').toLowerCase().includes(q));$('#results').innerHTML=ls.length?ls.map(l=>`<div class="event"><span class="tag">${esc(course(l.course)?.name)}</span><h3>${esc(l.title)}</h3><p class="muted small">${esc((l.notes||l.autoNotes||l.description||l.ideas||'Записи к уроку появятся здесь').slice(0,180))}</p><button class="linkbutton" onclick="openRecords('${l.id}')">Открыть записи</button></div>`).join(''):'<div class="empty">Ничего не найдено</div>'}function projects(){$('#app').innerHTML=head('Мои проекты','Учебные работы и ссылки на готовые результаты',`<button class="primary" onclick="projectForm()">＋ Добавить проект</button>`)+`<div class="coursegrid">${db.projects.length?db.projects.map(p=>`<div class="card"><div class="course-line" style="--color:#9a8aea"></div><h3>${esc(p.title)}</h3><p class="muted small">${esc(course(p.course)?.name||'Учебный проект')}</p>${safeUrl(p.url)?`<a href="${esc(safeUrl(p.url))}" target="_blank" rel="noopener">Открыть проект ↗</a><br><br>`:''}${p.lesson?`<button class="linkbutton" onclick="openRecords('${esc(p.lesson)}')">Исходный урок</button>`:''}<br><br><button class="linkbutton small" onclick="deleteProject('${p.id}')">Удалить</button></div>`).join(''):'<div class="card empty">Здесь будут твои готовые работы.<br>Добавь первый проект и ссылку на него.</div>'}</div>`}function projectForm(){dialog(`<h2>Добавить проект</h2><form class="form" onsubmit="addProject(event)"><label>Название<input name="title" required></label><label>Ссылка на демо или файлы<input name="url" type="url"></label><label>Курс<select name="course">${optsCourse()}</select></label><label>Урок<select name="lesson"><option value="">Не указан</option>${db.lessons.map(l=>`<option value="${l.id}">${esc(l.title)}</option>`).join('')}</select></label><button class="primary">Сохранить проект</button></form>`)}function addProject(e){e.preventDefault();db.projects.push({id:crypto.randomUUID(),...Object.fromEntries(new FormData(e.target))});save();$('#modal').close();render()}function deleteProject(id){if(!confirm('Удалить проект?'))return;db.projects=db.projects.filter(p=>p.id!==id);save();render()}function dialog(html){$('#modal').innerHTML=html+'<button class="secondary" style="margin-top:12px" onclick="document.querySelector(\'#modal\').close()">Закрыть</button>';$('#modal').showModal()}
function addSteps(e){e.preventDefault();let l=db.lessons.find(x=>x.id===lessonId);let items=new FormData(e.target).get('steps').split(/\n+/).map(x=>x.trim().replace(/^(?:[-•*]|\d+[.)])\s*/,'' )).filter(Boolean);l.checklist??=[];items.forEach(text=>l.checklist.push({text,done:false}));save();render()}
function setIdea(i,v){const lesson=db.lessons.find(x=>x.id===lessonId);const step=lesson.checklist[i];step.idea=v;if(!v.trim())step.ideaDone=false;save(lesson,'checklist')}
function toggleIdea(lesson,index,checked){let l=db.lessons.find(x=>x.id===lesson);if(!l||!l.checklist?.[index])return;l.checklist[index].ideaDone=checked;save(l,'checklist');render()}
function perfection(){let entries=db.lessons.flatMap(l=>(l.checklist||[]).map((x,i)=>({l,x,i})).filter(a=>a.x.idea?.trim()));$('#app').innerHTML=head('Дань перфекционисту','Идеи для доработки, которые могут подождать')+`<div style="margin-top:24px">${entries.length?entries.map(({l,x,i})=>`<div class="card event"><label><input type="checkbox" ${x.ideaDone?'checked':''} onchange="toggleIdea('${esc(l.id)}',${i},this.checked)"> ${esc(x.idea)}</label><div class="small muted">${esc(course(l.course)?.name||'Курс')} · ${esc(l.title)}</div><p class="small">Шаг: ${esc(x.text)}</p><button class="linkbutton" onclick="openLesson('${esc(l.id)}')">Вернуться к уроку</button></div>`).join(''):'<div class="card empty">Пока идей нет. Добавь идею к любому пункту чек-листа.</div>'}</div>`}
function backupPage(){$('#app').innerHTML=head('Копия данных','Перенос и резервное сохранение')+`<div class="card" style="margin-top:24px"><h2>Сохранить копию</h2><p>Скачай файл и загрузи его на Яндекс Диск. На другом устройстве скачай этот файл и выбери его здесь. Автоматической синхронизации пока нет.</p><button class="primary" onclick="exportBackup()">Скачать копию</button><hr><h2>Загрузить копию</h2><p>Данные из файла заменят текущие записи этого браузера. Сначала сохрани отдельную копию текущих данных, если они нужны.</p><input type="file" accept="application/json,.json" onchange="importBackup(this)"></div>`}
function exportBackup(){let blob=new Blob([JSON.stringify({format:'study-space-backup',version:1,data:db},null,2)],{type:'application/json'});let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='study-space-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function validBackup(data) {
  const validId = id => typeof id === 'string' && /^[a-z0-9_-]+$/i.test(id);
  const optionalText = value => value == null || typeof value === 'string';
  const dateIsValid = value => typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) && localDate(dateObj(value)) === value;
  return !!data &&
    ['lessons','events','projects'].every(key => Array.isArray(data[key]) &&
      data[key].every(item => item && validId(item.id)) &&
      new Set(data[key].map(item => item.id)).size === data[key].length) &&
    data.lessons.every(l => course(l.course) && typeof l.title === 'string' &&
      ['url','module','notes','description','resources','ideas'].every(key => optionalText(l[key])) &&
      (l.checklist == null || Array.isArray(l.checklist) &&
        l.checklist.every(step => step && typeof step.text === 'string' && optionalText(step.idea) && optionalText(step.comment)))) &&
    data.events.every(e => dateIsValid(e.date) && (!e.lesson || validId(e.lesson))) &&
    data.projects.every(p => (!p.lesson || validId(p.lesson)) && optionalText(p.url));
}
async function importBackup(input){let f=input.files[0];if(!f)return;try{let b=JSON.parse(await f.text());if(b.format!=='study-space-backup'||b.version!==1||!validBackup(b.data))throw new Error('Формат файла не подходит');if(!confirm('Заменить текущие данные данными из копии? Это нельзя отменить.')){input.value='';return}localStorage.setItem(key,JSON.stringify(b.data));db=b.data;alert('Копия загружена');render()}catch(e){alert('Не удалось загрузить копию: '+e.message);input.value=''}}
function syncCompanionRoute() {
  if (!location.hash.startsWith('#panel/')) return;
  let id;
  try { id = decodeURIComponent(location.hash.slice(7)); } catch { return; }
  if (!db.lessons.some(lesson => lesson.id === id)) return;
  document.body.classList.add('companion');
  openRecords(id);
}
window.addEventListener('hashchange', syncCompanionRoute);
window.addEventListener('storage', event => {
  if (event.key !== key || !event.newValue) return;
  db = JSON.parse(event.newValue);
  if (!document.activeElement?.matches('textarea,input,select')) render();
});
const legacyVpa06=db.lessons.find(lesson=>lesson.id==='vpa06'&&!lesson.url);
if (legacyVpa06) legacyVpa06.url=LESSON_ORIGIN+LESSON_PATH+'?id=349871419';
db.lessons.forEach(populateHomework);
save();
window.addEventListener('zerocoder-homework-sync', event => {
  let payload;
  try { payload = JSON.parse(event.detail); } catch { return; }
  if (!payload || typeof payload !== 'object') return;
  const {id=FIRST_VPA_ID, value=payload} = payload;
  if (!/^\d+$/.test(id)) return;
  let lesson = db.lessons.find(item => sourceLessonId(item.url) === id);
  const source=value.source;
  if (!lesson && source && sourceLessonId(source.url) === id && Array.isArray(source.courses)) {
    const courseInfo=source.courses.find(item=>course(item.id));
    if (!courseInfo) return;
    lesson = {id:'captured-'+id, course:courseInfo.id, module:source.courses.at(-1)?.text,
      title:source.title,url:source.url,homework:source.hasMission,captureOnly:true};
    db.lessons.push(lesson);
  }
  if (!lesson) return;
  for (const field of SHARED_HOMEWORK_FIELDS) {
    if (Object.hasOwn(value, field)) lesson[field] = value[field];
  }
  localStorage.setItem(key, JSON.stringify(db));
  if (!document.activeElement?.matches('textarea,input,select')) render();
});
render();
syncCompanionRoute();
