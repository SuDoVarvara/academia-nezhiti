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
