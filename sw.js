/* 한 번 열어 본 화면과 자료는 인터넷이 끊겨도 다시 열린다. 자료를 바꾸면 VERSION 을 올린다. */
const VERSION = 'science-recall-2026-12-03f';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'draw.js', 'favicon.svg', 'manifest.webmanifest', 'fonts/notehand.woff2',
  'data/electric/study.json', 'data/electric/quiz.json', 'data/stars/study.json', 'data/stars/quiz.json',
  'data/animal/study.json', 'data/animal/quiz.json', 'data/force/study.json', 'data/force/quiz.json',
  'data/gas/study.json', 'data/gas/quiz.json', 'data/solar/study.json', 'data/solar/quiz.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isShell = /\.(html|js|css|json|webmanifest)$|\/$/.test(new URL(req.url).pathname);
  if (isShell) {
    // 화면과 자료: 새것을 먼저 받고, 안 되면 저장본
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
  } else {
    // 그림·PDF: 저장본 먼저
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});
