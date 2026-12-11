from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
ext = root / 'browser-extension'
scripts = root / 'userscripts'
shared = ['homework.js', 'lesson-source.js']
metadata = '''// ==UserScript==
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
'''

parts = [metadata, *((dist / name).read_text() for name in shared),
         (scripts / 'storage-adapter.js').read_text()]
for host, name in [('university.zerocoder.ru', 'lesson-panel.js'),
                   ('ucheba-prostranstvo-2026.softcrane512.chatgpt.site', 'site-sync.js')]:
    parts.extend([f"if (location.hostname === '{host}') {{\n",
                  (ext / name).read_text().replace('globalThis.browser ?? globalThis.chrome', 'userscriptStorage'),
                  '}\n'])
parts.append('})();\n')
(scripts / 'VPa05.user.js').write_text(''.join(parts))
with ZipFile(dist / 'study-homework-extension.zip', 'w', ZIP_DEFLATED) as archive:
    for source in sorted(ext.iterdir()):
        archive.write(source, source.name)
    for name in shared:
        archive.write(dist / name, name)
