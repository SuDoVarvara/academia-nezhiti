(() => {
  const extension = globalThis.browser ?? globalThis.chrome;
  const storageKey = 'vpa05Homework';
  const fields = ['description', 'checklist', 'notes', 'resources', 'ideas', 'homeworkSeeded'];
  const publishToSite = value => {
    if (value) window.dispatchEvent(new CustomEvent('zerocoder-homework-sync', {detail: JSON.stringify(value)}));
  };
  window.addEventListener('zerocoder-homework-save', async event => {
    let value;
    try { value = JSON.parse(event.detail); } catch { return; }
    if (value && fields.every(field => Object.hasOwn(value, field))) {
      await extension.storage.local.set({[storageKey]: value});
    }
  });
  extension.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[storageKey]) publishToSite(changes[storageKey].newValue);
  });
  extension.storage.local.get(storageKey).then(async record => {
    if (record[storageKey]) {
      publishToSite(record[storageKey]);
      return;
    }
    const lesson = JSON.parse(localStorage.getItem('my-study-space-v1') || '{}').lessons?.find(item => item.id === 'vpa05');
    if (lesson) await extension.storage.local.set({
      [storageKey]: Object.fromEntries(fields.map(field => [field, lesson[field] ?? (field === 'checklist' ? [] : field === 'homeworkSeeded' ? false : '')]))
    });
  });
})();
