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
