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
