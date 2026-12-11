(async () => {
  const extension = globalThis.browser ?? globalThis.chrome;
  if (new URL(location.href).searchParams.get('id') !== '349871418') return;

  const key = 'vpa05Homework';
  const record = await extension.storage.local.get([key, 'vpa05PanelOpen']);
  let lesson = {id: 'vpa05', ...record[key]};
  populateHomework(lesson);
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
    main{padding:10px 19px 24px}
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
  launcher.textContent = 'Домашка VPa05';
  const panel = document.createElement('aside');
  panel.setAttribute('aria-label', 'Домашнее задание VPa05');
  root.append(launcher, panel);

  function save() {
    return extension.storage.local.set({[key]: sharedHomework(lesson)});
  }
  function show(visible) {
    panel.hidden = !visible;
    launcher.hidden = visible;
    document.body.classList.toggle('zerocoder-study-panel-open', visible);
    extension.storage.local.set({vpa05PanelOpen: visible});
  }
  function escape(value = '') {
    return String(value).replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }
  function render() {
    panel.innerHTML = `<header><h2>Домашнее задание</h2><button type="button" class="close">Свернуть</button></header>
      <main><p>${escape(lesson.description)}</p><h3>Чек-лист для сдачи</h3>
      ${lesson.checklist.map((step,index) => `<div class="step" data-step="${index}">
      <label><input type="checkbox" ${step.done ? 'checked' : ''}>${escape(step.text)}</label>
      <details ${step.comment ? 'open' : ''}><summary>Комментарий к пункту</summary>
      <textarea aria-label="Комментарий к пункту ${index+1}" data-field="comment">${escape(step.comment)}</textarea></details>
      <details ${step.idea ? 'open' : ''}><summary>Отложенная заметка к пункту</summary>
      <textarea aria-label="Отложенная заметка к пункту ${index+1}" data-field="idea">${escape(step.idea)}</textarea></details>
      </div>`).join('')}
      <form><label>Новый пункт<input name="step" required></label><button>Добавить пункт</button></form>
      <details><summary>Дополнительная практика</summary><ul>${VPA05_HOMEWORK.optional.map(text=>`<li>${escape(text)}</li>`).join('')}</ul></details>
      <h3>Записи к уроку</h3>
      <label>Конспект<textarea data-field="notes">${escape(lesson.notes)}</textarea></label>
      <label>Отложенные заметки<textarea data-field="ideas">${escape(lesson.ideas)}</textarea></label>
      <label>Полезные материалы<textarea data-field="resources">${escape(lesson.resources)}</textarea></label></main>`;
  }
  launcher.addEventListener('click', () => show(true));
  panel.addEventListener('click', event => {
    if (event.target.matches('.close')) show(false);
  });
  panel.addEventListener('input', event => {
    const target = event.target;
    const step = target.closest('[data-step]');
    if (target.matches('input[type=checkbox]') && step) {
      lesson.checklist[Number(step.dataset.step)].done = target.checked;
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
    lesson = {id:'vpa05', ...updated};
    populateHomework(lesson);
    if (!root.activeElement?.matches('textarea,input')) render();
  });
  render();
  show(record.vpa05PanelOpen ?? true);
  if (!record[key]) await save();
})();
