// ==UserScript==
// @name VPa05 — домашка рядом с видео
// @description Рабочий лист уроков Зерокодера и запись в учебное приложение
// @version 1.1.0
// @match https://university.zerocoder.ru/pl/teach/control/lesson/view*
// @match https://ucheba-prostranstvo-2026.softcrane512.chatgpt.site/*
// @inject-into content
// @run-at document-idle
// @noframes
// @grant GM.getValue
// @grant GM.setValue
// ==/UserScript==
(() => {
const VPA05_HOMEWORK = {
  description: 'Запусти напоминалку и CLI-хранилище паролей. Проверь оба кейса, сделай скриншоты и отправь их через площадку или куратору.',
  steps: [
    'Запустить напоминалку и CLI-хранилище паролей',
    'Добавить одно одноразовое и одно повторяющееся напоминание',
    'Создать две демонстрационные записи в менеджере паролей',
    'Сделать скриншоты обоих приложений и отправить на проверку'
  ],
  optional: [
    'Добавить собственный параметр в генератор паролей',
    'Добавить кнопку быстрого действия в напоминалку',
    'Записать короткое демо доработок обоих кейсов'
  ]
};

function populateHomework(lesson) {
  if (lesson.id !== 'vpa05' || lesson.homeworkSeeded) return;
  if (!lesson.description) lesson.description = VPA05_HOMEWORK.description;
  lesson.checklist ??= [];
  for (const text of VPA05_HOMEWORK.steps) {
    if (!lesson.checklist.some(step => step.text === text)) {
      lesson.checklist.push({text, done: false});
    }
  }
  lesson.homeworkSeeded = true;
}

const SHARED_HOMEWORK_FIELDS = ['description', 'checklist', 'notes', 'resources', 'ideas', 'homeworkSeeded', 'optional', 'source', 'autoNotes'];
function sharedHomework(lesson) {
  return Object.fromEntries(SHARED_HOMEWORK_FIELDS.map(field => [
    field, lesson[field] ?? (['checklist', 'optional'].includes(field) ? [] : field === 'homeworkSeeded' ? false : '')
  ]));
}
const LESSON_ORIGIN = 'https://university.zerocoder.ru';
const LESSON_PATH = '/pl/teach/control/lesson/view';
const FIRST_VPA_ID = '349871418';

function sourceLessonId(value) {
  try {
    const url = new URL(value);
    const id = url.searchParams.get('id');
    return url.origin === LESSON_ORIGIN && url.pathname === LESSON_PATH && /^\d+$/.test(id || '') ? id : null;
  } catch { return null; }
}

function homeworkStorageKey(id) {
  return id === FIRST_VPA_ID ? 'vpa05Homework' : 'homework:' + id;
}

function readCourseLesson(doc, url) {
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
  const id = sourceLessonId(url);
  const titleNode = doc.querySelector('.lesson-title-value');
  if (!id || !titleNode) return null;
  const title = clean(titleNode.textContent);
  const mission = doc.querySelector('.lesson-mission-text');
  const required = new Set();
  const optional = new Set();
  let destination = required;
  if (mission) {
    for (const block of mission.querySelectorAll('h1,h2,h3,h4,p,li')) {
      const text = clean(block.textContent);
      if (!text || text.length > 700) continue;
      if (/^\d*\.?\s*(продвинут|дополнительн|по желанию)/i.test(text)) {
        destination = optional;
      } else if (/^\d*\.?\s*(базов|обязательн)/i.test(text)) {
        destination = required;
      } else if (block.matches('li') || (block.matches('p') && !block.closest('li') && text.length > 12)) {
        destination.add(text);
      }
    }
  }
  const courseLinks = [...doc.querySelectorAll('a[href*="/teach/control/stream/view/id/"]')]
    .map(link => ({id: link.getAttribute('href')?.match(/\/id\/(\d+)/)?.[1], text: clean(link.textContent)}))
    .filter(link => link.id && link.text);
  const headings = [...doc.querySelectorAll('h2,h3')]
    .filter(node => node !== titleNode && !node.closest('.lesson-mission-text'))
    .filter(node => !mission || !(mission.compareDocumentPosition(node) & 4))
    .map(node => clean(node.textContent))
    .filter(text => text.length > 3 && text.length < 150 &&
      !/^(?:задание|базовое|продвинутое|домашнее задание|дополнительные материалы|на следующем занятии)/i.test(text));
  const takeaways = [...doc.querySelectorAll('p')]
    .filter(node => mission && !(mission.compareDocumentPosition(node) & 4))
    .map(node => clean(node.textContent))
    .filter(text => text.length >= 35 && text.length <= 280 &&
      !/скачать|минут|конфиденциальност|обратной связи|^http/i.test(text))
    .slice(0, 7);
  const outline = [
    ...(headings.length ? ['Темы урока', ...[...new Set(headings)].slice(0, 12).map(text => '• ' + text)] : []),
    ...(takeaways.length ? ['', 'Из текста урока', ...[...new Set(takeaways)].map(text => '• ' + text)] : [])
  ].join('\n').trim();
  return {
    id, title, url: LESSON_ORIGIN + LESSON_PATH + '?id=' + id,
    courses: courseLinks, required: [...required], optional: [...optional],
    hasMission: !!mission || !!doc.querySelector('#lessonAnswerForm'),
    outline
  };
}

function mergeCourseLesson(lesson, source) {
  lesson.checklist ??= [];
  const seedVpa05 = source.id === FIRST_VPA_ID && lesson.homeworkSeeded &&
    source.required.length === VPA05_HOMEWORK.steps.length;
  if (seedVpa05) {
    for (let index = 0; index < source.required.length; index++) {
      const legacy = lesson.checklist.find(step => step.text === VPA05_HOMEWORK.steps[index]);
      if (legacy && !lesson.checklist.some(step => step.text === source.required[index])) {
        legacy.text = source.required[index];
        legacy.imported = true;
      }
    }
  }
  for (const text of source.required) {
    if (!lesson.checklist.some(step => step.text === text)) {
      lesson.checklist.push({text, done: false, imported: true});
    }
  }
  lesson.optional = source.optional;
  lesson.source = {id: source.id, title: source.title, url: source.url, courses: source.courses, hasMission: source.hasMission};
  if (source.outline) lesson.autoNotes = source.outline;
  return lesson;
}
const userscriptStorage = (() => {
  const snapshot = new Map();
  const listeners = new Set();
  let queue = Promise.resolve();

  function get(keys) {
    const names = Array.isArray(keys) ? keys : [keys];
    return queue.then(async () => Object.fromEntries(await Promise.all(names.map(async name => {
      const value = await GM.getValue(name);
      snapshot.set(name, value);
      return [name, value];
    }))));
  }

  function set(values) {
    queue = queue.catch(error => console.error('Хранилище учебных записей', error)).then(async () => {
      for (const [name, value] of Object.entries(values)) {
        await GM.setValue(name, value);
        snapshot.set(name, value);
      }
    });
    return queue;
  }

  function refresh() {
    queue = queue.catch(error => console.error('Хранилище учебных записей', error)).then(async () => {
      const index = await GM.getValue('studyLessonIndex', {});
      const keys = new Set(['vpa05Homework', ...Object.keys(index).map(homeworkStorageKey)]);
      const changes = {};
      for (const key of keys) {
        const previous = snapshot.get(key);
        const value = await GM.getValue(key);
        if (JSON.stringify(value) === JSON.stringify(previous)) continue;
        snapshot.set(key, value);
        changes[key] = {oldValue: previous, newValue: value};
      }
      if (Object.keys(changes).length) {
        for (const listener of listeners) listener(changes, 'local');
      }
    });
  }

  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  return {storage: {local:{get,set}, onChanged:{addListener: listener => listeners.add(listener)}}};
})();
if (location.hostname === 'university.zerocoder.ru') {
(async () => {
  const extension = userscriptStorage;
  const source = readCourseLesson(document, location.href);
  if (!source || document.getElementById('zerocoder-study-companion')) return;

  const key = homeworkStorageKey(source.id);
  const panelKey = 'studyPanelOpen';
  const record = await extension.storage.local.get([key, panelKey, 'vpa05PanelOpen', 'studyLessonIndex']);
  let lesson = {id: source.id === FIRST_VPA_ID ? 'vpa05' : source.id, ...record[key]};
  mergeCourseLesson(lesson, source);
  const index = record.studyLessonIndex || {};
  index[source.id] = true;
  const host = document.createElement('div');
  host.id = 'zerocoder-study-companion';
  document.body.append(host);
  const root = host.attachShadow({mode: 'open'});
  const documentStyle = document.createElement('style');
  documentStyle.textContent = '@media(min-width:1000px){body.zerocoder-study-panel-open{margin-right:400px!important;width:auto!important}}';
  document.head.append(documentStyle);
  const panelStyle = document.createElement('style');
  panelStyle.textContent = `
    :host {font:15px/1.5 system-ui,sans-serif;color:#352347}
    button,textarea,input{font:inherit}
    button{cursor:pointer;color:#492d6d;border:1px solid #d5c3e3;border-radius:8px;background:#fff;padding:6px 10px}
    .launcher{position:fixed;z-index:2147483646;right:14px;bottom:15px;background:#624390;color:#fff;padding:10px 15px}
    aside{position:fixed;z-index:2147483646;inset:0 0 0 auto;width:min(400px,100vw);box-sizing:border-box;overflow:auto;background:#fffdf9;border-left:1px solid #d5c3e3;box-shadow:-6px 0 22px #29143c22}
    [hidden]{display:none!important}
    header{position:sticky;top:0;background:#f3e8fa;border-bottom:1px solid #e8dfeb;padding:15px 19px;display:flex;align-items:center;justify-content:space-between;gap:12px}
    h2{font:700 23px/1.2 Georgia,serif;margin:0}
    h3{margin:18px 0 4px;font-size:16px}
    main{padding:0 18px 24px}
    .cover{margin:0 -18px 16px;padding:15px 19px 18px;background:#ffe5a7;border-bottom:3px solid #352347}
    .cover p{font-size:13px;font-weight:700;margin:3px 0 0}
    .cover h2{text-shadow:2px 2px #fff5d5}
    header{background:#292039;color:#fff}
    header h2{color:#fff;font:750 16px/1.2 system-ui}
    .tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
    .tabs button[aria-pressed=true]{background:#352347;color:#fff;border-color:#352347}
    .extract{white-space:pre-wrap;padding:10px 12px;border-left:4px solid #459676;background:#ecf7ef;border-radius:4px}
    .counter{font-size:13px;color:#604c73}

    label,summary{display:block;color:#533875;font-weight:650}
    label textarea,label input:not([type=checkbox]){width:100%;box-sizing:border-box}
    textarea,input:not([type=checkbox]){border:1px solid #d5c3e3;border-radius:8px;background:white;padding:8px 9px;margin:6px 0;color:#352347}
    textarea{min-height:77px;resize:vertical}
    summary{cursor:pointer;margin:8px 0}
    .step{padding:11px 0;border-bottom:1px solid #e9e0ed}
    .step > label{display:flex;gap:8px;font-weight:550;color:#352347}
    .step input{accent-color:#624390;align-self:start;margin-top:5px}
    .step textarea{width:100%;box-sizing:border-box}
  `;
  root.append(panelStyle);
  const launcher = document.createElement('button');
  launcher.className = 'launcher';
  launcher.textContent = 'Рабочий лист';
  const panel = document.createElement('aside');
  panel.setAttribute('aria-label', 'Рабочий лист: ' + source.title);
  root.append(launcher, panel);

  function save() {
    return extension.storage.local.set({[key]: sharedHomework(lesson)});
  }
  function show(visible) {
    panel.hidden = !visible;
    launcher.hidden = visible;
    document.body.classList.toggle('zerocoder-study-panel-open', visible);
    extension.storage.local.set({[panelKey]: visible});
  }
  function escape(value = '') {
    return String(value).replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }
  let section = 'assignment';
  function render() {
    const count = lesson.checklist.filter(step => step.done).length;
    panel.innerHTML = `<header><h2>Рабочий лист</h2><button type="button" class="close">Свернуть</button></header>
      <main>
        <div class="cover"><h2>${escape(source.title)}</h2><p>${escape(source.courses.at(-1)?.text || '')}</p></div>
        <div class="tabs" aria-label="Разделы рабочего листа">
          ${[['assignment','Сдача'],['notes','Конспект'],['ideas','На потом']].map(([id,label])=>
            `<button type="button" data-section="${id}" aria-pressed="${section===id}">${label}</button>`).join('')}
        </div>
        ${section === 'assignment' ? assignment(count) : section === 'notes' ?
          `<h3>Автоконспект</h3><p class="counter">Собран из текста страницы урока.</p>
          <div class="extract">${escape(lesson.autoNotes || 'В этом уроке пока нет доступного текста для конспекта.')}</div>
          <label>Мой конспект<textarea data-field="notes">${escape(lesson.notes)}</textarea></label>
          <label>Полезные материалы<textarea data-field="resources">${escape(lesson.resources)}</textarea></label>` :
          `<h3>Отложенные заметки</h3><label>Идеи к уроку<textarea data-field="ideas">${escape(lesson.ideas)}</textarea></label>
          ${lesson.checklist.map((step,index)=>step.idea ? `<div class="step" data-step="${index}"><b>${escape(step.text)}</b><textarea aria-label="Отложенная заметка к пункту ${index+1}" data-field="idea">${escape(step.idea)}</textarea></div>` : '').join('')}`}
      </main>`;
  }
  function assignment(count) {
    return `<h3>Чек-лист для сдачи</h3><p class="counter">${count} из ${lesson.checklist.length} выполнено</p>
      <p>${escape(lesson.description || (source.hasMission ?
      'Пункты собраны из задания Зерокодера.' : 'На странице урока не найдено задание для сдачи.'))}</p>
      ${lesson.checklist.map((step,index) => `<div class="step" data-step="${index}">
      <label><input type="checkbox" ${step.done ? 'checked' : ''}>${escape(step.text)}</label>
      <details ${step.comment ? 'open' : ''}><summary>Комментарий к пункту</summary>
      <textarea aria-label="Комментарий к пункту ${index+1}" data-field="comment">${escape(step.comment)}</textarea></details>
      <details ${step.idea ? 'open' : ''}><summary>Отложенная заметка к пункту</summary>
      <textarea aria-label="Отложенная заметка к пункту ${index+1}" data-field="idea">${escape(step.idea)}</textarea></details>
      </div>`).join('')}
      <form><label>Новый пункт<input name="step" required></label><button>Добавить пункт</button></form>
      ${lesson.optional.length ? `<details><summary>Дополнительная практика</summary><ul>${lesson.optional.map(text=>`<li>${escape(text)}</li>`).join('')}</ul></details>` : ''}`;
  }
  launcher.addEventListener('click', () => show(true));
  panel.addEventListener('click', event => {
    if (event.target.matches('.close')) show(false);
    if (event.target.matches('[data-section]')) {
      section = event.target.dataset.section;
      render();
    }
  });
  panel.addEventListener('input', event => {
    const target = event.target;
    const step = target.closest('[data-step]');
    if (target.matches('input[type=checkbox]') && step) {
      lesson.checklist[Number(step.dataset.step)].done = target.checked;
      const count = lesson.checklist.filter(item => item.done).length;
      panel.querySelector('.counter').textContent = count + ' из ' + lesson.checklist.length + ' выполнено';
    } else if (target.matches('textarea[data-field]')) {
      const field = target.dataset.field;
      if (step) lesson.checklist[Number(step.dataset.step)][field] = target.value;
      else lesson[field] = target.value;
    } else return;
    save();
  });
  panel.addEventListener('submit', event => {
    event.preventDefault();
    const text = event.target.elements.step.value.trim();
    if (!text) return;
    lesson.checklist.push({text,done:false});
    save();
    render();
  });
  extension.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[key]?.newValue) return;
    const updated = changes[key].newValue;
    if (JSON.stringify(updated) === JSON.stringify(sharedHomework(lesson))) return;
    lesson = {id:lesson.id, ...updated};
    mergeCourseLesson(lesson, source);
    if (!root.activeElement?.matches('textarea,input')) render();
  });
  render();
  show(record[panelKey] ?? record.vpa05PanelOpen ?? true);
  await extension.storage.local.set({[key]: sharedHomework(lesson), studyLessonIndex:index});
})();
}
if (location.hostname === 'ucheba-prostranstvo-2026.softcrane512.chatgpt.site') {
(async () => {
  const extension = userscriptStorage;
  const store = extension.storage.local;

  function publishToSite(id, value) {
    if (value) window.dispatchEvent(new CustomEvent('zerocoder-homework-sync', {
      detail: JSON.stringify({id, value})
    }));
  }
  let pending = Promise.resolve();
  window.addEventListener('zerocoder-homework-save', event => {
    let payload;
    try { payload = JSON.parse(event.detail); } catch { return; }
    const {id, value, field} = payload || {};
    if (!/^\d+$/.test(id || '') || !value) return;
    const key = homeworkStorageKey(id);
    pending = pending.catch(error => console.error('Хранилище учебных записей', error)).then(async () => {
      const previous = (await store.get(key))[key];
      const changed = field && SHARED_HOMEWORK_FIELDS.includes(field) && previous ?
        {...previous, [field]: value[field]} : value;
      await store.set({[key]: changed});
    });
  });
  extension.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const [key, change] of Object.entries(changes)) {
      const id = key === 'vpa05Homework' ? FIRST_VPA_ID : key.match(/^homework:(\d+)$/)?.[1];
      if (id) publishToSite(id, change.newValue);
    }
  });
  let localLessons;
  try { localLessons = JSON.parse(localStorage.getItem('my-study-space-v1') || '{}').lessons || []; }
  catch { localLessons = []; }
  const first = await store.get(['studyLessonIndex', 'vpa05Homework']);
  const tracked = {...first.studyLessonIndex, [FIRST_VPA_ID]:true};
  const sourceIds = new Set([...Object.keys(tracked), ...localLessons.map(item => sourceLessonId(item.url)).filter(Boolean)]);
  const keys = [...sourceIds].map(homeworkStorageKey);
  const existing = await store.get(keys);
  for (const id of sourceIds) {
    const key = homeworkStorageKey(id);
    if (existing[key]) publishToSite(id, existing[key]);
    else {
      const lesson = localLessons.find(item => sourceLessonId(item.url) === id);
      if (lesson) await store.set({[key]: sharedHomework(lesson)});
    }
  }
})();
}
})();
