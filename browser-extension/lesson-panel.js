(async () => {
  const extension = globalThis.browser ?? globalThis.chrome;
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
