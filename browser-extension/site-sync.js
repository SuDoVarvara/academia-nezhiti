(() => {
  const storageKey = 'vpa05Homework';
  const fields = ['description', 'checklist', 'notes', 'resources', 'ideas', 'homeworkSeeded'];
  const publishToSite = value => {
    if (value) window.dispatchEvent(new CustomEvent('zerocoder-homework-sync', {detail: value}));
  };
  window.addEventListener('zerocoder-homework-save', async event => {
    if (event.detail && fields.every(field => Object.hasOwn(event.detail, field))) {
      await chrome.storage.local.set({[storageKey]: event.detail});
    }
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[storageKey]) publishToSite(changes[storageKey].newValue);
  });
  chrome.storage.local.get(storageKey).then(async record => {
    if (record[storageKey]) {
      publishToSite(record[storageKey]);
      return;
    }
    const lesson = JSON.parse(localStorage.getItem('my-study-space-v1') || '{}').lessons?.find(item => item.id === 'vpa05');
    if (lesson) await chrome.storage.local.set({
      [storageKey]: Object.fromEntries(fields.map(field => [field, lesson[field] ?? (field === 'checklist' ? [] : field === 'homeworkSeeded' ? false : '')]))
    });
  });
})();
