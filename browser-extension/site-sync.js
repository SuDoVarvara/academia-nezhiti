(async () => {
  const extension = globalThis.browser ?? globalThis.chrome;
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
