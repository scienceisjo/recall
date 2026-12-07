/* Recall Note 통합판 — 전기와 자기 · 별과 우주 · 동물과 에너지 · 힘의 작용 · 기체의 성질 · 태양계
 * 서버 없음. 학습 기록은 이 브라우저 localStorage 에만 저장한다.
 * 빈칸 기록 키는 예전 단독판(electric-recall · stars-recall)과 같게 두어,
 * 같은 주소(scienceisjo.github.io)에서 쓰던 기록이 그대로 이어지게 한다.
 * order: 단원 화면에 보일 중단원 순서(0 = 한 장 정리) · collections: 그 단원에 있는 정리본 종류
 */
'use strict';
(() => {
  const SUBJECTS = {
    electric: {
      title: '전기와 자기', grade: '중2 과학 Ⅶ',
      key: 'science-is-jo:electric-recall:v1',
      chapters: {1: '전기의 발생', 2: '전기의 이용', 3: '전류의 자기 작용', 0: '찐막 한 장 정리', 9: '더 챙겨 둘 개념'},
      order: [1, 2, 3, 0, 9],
      collections: {notes: '손글씨 단권화', cards: '가로형 카드'},
      levels: {low: '핵심 용어부터', medium: '주요 관계와 공식까지', high: '조건과 설명까지 전체 점검'},
    },
    stars: {
      title: '별과 우주', grade: '중2 과학 Ⅷ · 2015 개정 중3 포함',
      key: 'science-is-jo:stars-recall:v1',
      chapters: {1: '별까지의 거리', 2: '별의 밝기·등급·색', 3: '은하·우주·탐사', 0: '찐막 한 장 정리', 9: '더 챙겨 둘 개념'},
      order: [1, 2, 3, 0, 9],
      collections: {notes: '손글씨 단권화', cards: '가로형 카드'},
      levels: {low: '핵심 단어부터', medium: '핵심 개념과 관계까지', high: '정의와 조건까지 꼼꼼하게'},
    },
    animal: {
      title: '동물과 에너지', grade: '중2 과학 Ⅵ',
      key: 'science-is-jo:animal-recall:v1',
      chapters: {1: '영양소와 소화', 2: '순환', 3: '호흡', 4: '세포호흡과 배설', 9: '더 챙겨 둘 개념'},
      order: [1, 2, 3, 4, 9],
      // 2026-12-07 2열 단권화(two-01~07)를 앞에 더함. 옛 1열 쪽(notes-01~05 · extra-01~03)은 id 그대로 「one」 묶음으로
      collections: {notes: '2열 손글씨 단권화', one: '1열 손글씨 단권화'},
      levels: {low: '핵심 용어부터', medium: '주요 개념과 관계까지', high: '조건과 설명까지 전체 점검'},
    },
    force: {
      title: '힘의 작용', grade: '중1 과학 Ⅴ',
      key: 'science-is-jo:force-recall:v1',
      chapters: {1: '힘의 표현과 평형', 2: '중력과 탄성력', 3: '마찰력과 부력', 4: '알짜힘과 운동 상태', 5: '일상생활 속 힘', 0: '찐막 한 장 정리'},
      order: [1, 2, 3, 4, 5, 0],
      collections: {notes: '손글씨 단권화'},
      levels: {low: '핵심 용어부터', medium: '주요 개념과 관계까지', high: '조건과 설명까지 전체 점검'},
    },
    gas: {
      title: '기체의 성질', grade: '중1 과학 Ⅵ',
      key: 'science-is-jo:gas-recall:v1',
      chapters: {1: '압력', 2: '기체의 압력', 3: '압력과 부피', 4: '온도와 부피', 5: '생활 속 기체의 부피 변화', 0: '한눈에 정리'},
      order: [1, 2, 3, 4, 5, 0],
      collections: {notes: '손글씨 단권화', cards: '가로형 카드'},
      levels: {low: '핵심 용어부터', medium: '주요 개념과 관계까지', high: '조건과 설명까지 전체 점검'},
    },
    solar: {
      title: '태양계', grade: '중1 과학 Ⅶ',
      key: 'science-is-jo:solar-recall:v1',
      chapters: {1: '태양계의 구성', 2: '태양', 3: '지구의 운동', 4: '달의 운동', 0: '핵심 정리', 9: '더 챙겨 둘 개념'},
      order: [1, 2, 3, 4, 0, 9],
      collections: {notes: '손글씨 개념노트'},
      levels: {low: '핵심 용어부터', medium: '주요 개념과 관계까지', high: '조건과 설명까지 전체 점검'},
    },
  };
  const QUIZ_KEY = 'science-is-jo:recall-quiz:v1';
  const UI_KEY = 'science-is-jo:recall-ui:v1';
  const LEVEL_RANK = {low: 0, medium: 1, high: 2};
  const LEVEL_LABEL = {low: '하', medium: '중', high: '상'};
  const SESSION_SIZE = 10;
  const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦'];

  const $view = document.getElementById('view');
  const cache = {};

  /* ---------- 저장 ---------- */
  let storageOk = true;
  function readJSON(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ?? fallback; }
    catch (_) { storageOk = false; return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (_) { if (storageOk) toast('이 브라우저는 기록을 저장할 수 없어요. 지금 화면에서만 기억해요.'); storageOk = false; return false; }
  }
  // marks: 빈칸별 외웠음/다시 보기 · due: 다시 볼 날({lv, d}) · mine: 쪽별 내가 만든 빈칸·지운 그림
  const blankStore = s => {
    const v = readJSON(SUBJECTS[s].key, {});
    const obj = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : {};
    return {version: v.version || '', marks: obj(v.marks), view: v.view || {}, due: obj(v.due), mine: obj(v.mine)};
  };
  function saveBlankStore(s, store) { writeJSON(SUBJECTS[s].key, store); }
  const quizStore = () => { const v = readJSON(QUIZ_KEY, {}); return (v && typeof v === 'object') ? v : {}; };
  function recordQuiz(s, id, correct) {
    const all = quizStore();
    const sub = all[s] || (all[s] = {});
    const r = sub[id] || {n: 0, c: 0};
    r.n += 1; if (correct) r.c += 1; r.last = correct ? 1 : 0; r.t = Date.now();
    sub[id] = r; writeJSON(QUIZ_KEY, all);
  }
  const ui = () => readJSON(UI_KEY, {});
  function setUi(patch) { writeJSON(UI_KEY, {...ui(), ...patch}); }

  /* ---------- 날을 띄워 다시 보기(간격 반복) ----------
   * 외웠음을 누르면 1 → 3 → 7 → 14 → 30일 뒤에 「복습할 내용」으로 돌아온다. 다시 보기를 누르면 처음부터.
   * 내가 만든 빈칸·그림은 만든 다음 날 처음 돌아온다. 날짜는 한국 시간으로 센다. */
  const GAPS = [1, 3, 7, 14, 30];
  const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const daysUntil = d => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse(`${today()}T00:00:00Z`)) / 864e5);
  const isDue = (store, k) => store.marks[k] === 'review' || (!!store.due[k] && store.due[k].d <= today());
  function setDue(store, k, value) {
    if (value === 'known') {
      const lv = Math.min(((store.due[k] && store.due[k].lv) || 0) + 1, GAPS.length);
      store.due[k] = {lv, d: addDays(today(), GAPS[lv - 1])};
    } else store.due[k] = {lv: 0, d: today()};
  }

  /* ---------- 자료 ---------- */
  async function load(s) {
    if (cache[s]) return cache[s];
    const [study, quiz] = await Promise.all([
      fetch(`data/${s}/study.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      // 시험 문제를 내지 않는 단원도 있다(동물과 에너지 · 태양계 — 2026-12-02 선생님 결정)
      fetch(`data/${s}/quiz.json`).then(r => r.ok ? r.json() : {items: []}).catch(() => ({items: []})),
    ]);
    const pages = study.pages;
    const validBlank = new Set();
    for (const p of pages) for (const b of p.blanks || []) validBlank.add(`${p.id}::${b.id}`);
    cache[s] = {study, pages, quiz: quiz.items, validBlank};
    return cache[s];
  }

  /* ---------- 작은 도구 ---------- */
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let toastTimer;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
  }
  function bar(parts) {
    return `<div class="bar" aria-hidden="true">${parts.map(([w, cls]) => `<i class="${cls || ''}" style="width:${Math.max(0, Math.min(100, w))}%"></i>`).join('')}</div>`;
  }
  // 해설 글: **굵게**, [정답] 같은 머리말, 붙어 버린 문장 끝 정리
  function fmtExplain(t) {
    let h = esc(t);
    h = h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    h = h.replace(/ \/ (?=\S)/g, '<br>');
    h = h.replace(/([다요음함임])\.(?=[^\s\d.)\]」”’])/g, '$1.<br>');
    h = h.replace(/\s*(\[(?:모범 답안|인정 표현|부분 점수|불인정[^\]]*|오답 근거|덧붙임|정답)\])/g, '<br>$1');
    h = h.replace(/^(<br>)+/, '');
    return h;
  }

  /* ---------- 집계 ---------- */
  // total·known·review 는 정리본 빈칸만 센다. due(복습할 내용)와 mine(내가 만든 것)은 내가 뚫은 빈칸까지 센다
  function blankStats(s, data, filter = () => true) {
    const store = blankStore(s);
    const {marks} = store;
    let total = 0, known = 0, review = 0, due = 0, mine = 0;
    for (const p of data.pages) {
      if (!filter(p)) continue;
      for (const b of p.blanks || []) {
        total++;
        const k = `${p.id}::${b.id}`;
        const m = marks[k];
        if (m === 'known') known++; else if (m === 'review') review++;
        if (isDue(store, k)) due++;
      }
      for (const b of store.mine[p.id] || []) { mine++; if (isDue(store, `${p.id}::${b.id}`)) due++; }
    }
    return {total, known, review, due, mine};
  }
  function quizStats(s, data, filter = () => true) {
    const rec = quizStore()[s] || {};
    let total = 0, tried = 0, right = 0, wrong = 0;
    for (const q of data.quiz) {
      if (!filter(q)) continue;
      total++;
      const r = rec[q.id];
      if (r) { tried++; if (r.last) right++; else wrong++; }
    }
    return {total, tried, right, wrong};
  }

  /* ---------- 라우터 ---------- */
  function parseHash() {
    const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
    const parts = path.split('/').filter(Boolean);
    const params = new URLSearchParams(query || '');
    return {parts, params};
  }
  let cleanup = null;
  async function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    const {parts, params} = parseHash();
    const s = SUBJECTS[parts[0]] ? parts[0] : null;
    document.body.dataset.subject = s || '';
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('is-on', a.dataset.nav === s));
    try {
      if (!s) { await renderHome(); }
      else {
        $view.innerHTML = '<p class="loading">불러오는 중…</p>';
        const data = await load(s);
        const mode = parts[1] || '';
        if (mode === 'blank') renderBlank(s, data, params);
        else if (mode === 'quiz') renderQuiz(s, data, params);
        else if (mode === 'review') renderReview(s, data);
        else renderSubject(s, data);
      }
    } catch (err) {
      console.error(err);
      $view.innerHTML = `<div class="empty card"><h2>자료를 불러오지 못했어요</h2><p>인터넷 연결을 확인하고 새로고침해 주세요.</p><a class="btn" href="#/">처음으로</a></div>`;
    }
    window.scrollTo(0, 0);
    $view.focus({preventScroll: true});
  }
  window.addEventListener('hashchange', route);

  /* ---------- 처음 화면 ---------- */
  async function renderHome() {
    document.title = 'Recall Note | 과학이조선생';
    const cards = await Promise.all(Object.entries(SUBJECTS).map(async ([s, cfg]) => {
      let stats = '';
      try {
        const data = await load(s);
        const b = blankStats(s, data), q = quizStats(s, data);
        stats = `
          <div class="stat"><span>빈칸 외웠음</span><strong>${b.known} / ${b.total}</strong></div>${bar([[pct(b.known, b.total), 'ok'], [pct(b.review, b.total), 'review']])}
          ${q.total ? `<div class="stat"><span>확인 문제 맞힘</span><strong>${q.right} / ${q.total}</strong></div>${bar([[pct(q.right, q.total), 'ok'], [pct(q.wrong, q.total), 'bad']])}` : ''}
          ${q.wrong ? `<div class="stat"><span>다시 풀 문제</span><strong>${q.wrong}개</strong></div>` : ''}
          ${b.due ? `<div class="stat due"><span>복습할 내용</span><strong>${b.due}개</strong></div>` : ''}
          ${b.mine ? `<div class="stat"><span>내가 만든 빈칸·그림</span><strong>${b.mine}개</strong></div>` : ''}`;
      } catch (_) { stats = '<p class="meta">자료를 불러오지 못했어요.</p>'; }
      return `<article class="card subject-card" data-s="${s}">
        <span class="meta">${esc(cfg.grade)}</span>
        <h2><span>${esc(cfg.title)}</span></h2>
        <span class="note-kind">${Object.values(cfg.collections).map(esc).join(' · ')}</span>
        <div class="stats">${stats}</div>
        <a class="btn primary" href="#/${s}">${esc(cfg.title)} 공부하기</a>
      </article>`;
    }));
    $view.innerHTML = `
      <section class="hero">
        <h1><span>Recall Note</span></h1>
        <p class="lead">승재쌤 손글씨 노트로 복습해요. 빈칸을 떠올려 채우고, 외울 곳은 직접 가리고, 지운 그림은 기억으로 다시 그려요.</p>
      </section>
      <section class="subjects" aria-label="단원 고르기">${cards.join('')}</section>
      <section class="section" aria-labelledby="how-title">
        <h2 id="how-title">이렇게 공부해요</h2>
        <ol class="steps">
          <li class="card"><h3>빈칸 채우기</h3><p>손글씨 정리본의 빈칸을 머릿속으로 먼저 떠올린 뒤 눌러서 확인해요. 외웠으면 「외웠음」, 헷갈리면 「다시 보기」를 눌러요.</p></li>
          <li class="card"><h3>내가 만들기</h3><p>「빈칸 만들기」로 외울 곳을 직접 가리고, 「그림 지우기」로 그림을 지운 뒤 기억으로 다시 그려요. 다 그리면 원본과 겹쳐 보고 빨간 펜으로 고쳐요.</p></li>
          <li class="card"><h3>날을 띄워 다시</h3><p>외웠음으로 표시한 것도 1, 3, 7, 14, 30일 뒤에 「복습할 내용」으로 돌아와요. 내가 만든 빈칸은 다음 날 처음 나와요.</p></li>
          <li class="card"><h3>확인 문제 풀기</h3><p>전기와 자기, 별과 우주는 확인 문제도 10문제씩 풀어요. 틀린 문제는 오답함에 모였다가 다시 맞히면 빠져요.</p></li>
        </ol>
      </section>
      <section class="section">
        <div class="card storage-box">
          <h2>학습 기록</h2>
          <p>기록과 내가 그린 그림은 이 기기의 브라우저에만 저장돼요. 이름이나 학번은 받지 않고, 서버로 보내지 않아요. 브라우저 기록을 지우면 함께 지워지니, 기기를 바꿀 때는 파일로 옮겨 주세요.</p>
          <div class="btn-row">
            <button class="btn small" type="button" id="export-btn">기록 파일로 저장</button>
            <button class="btn small" type="button" id="import-btn">기록 파일 불러오기</button>
            <input type="file" id="import-file" accept="application/json,.json" hidden>
          </div>
        </div>
      </section>`;
    bindBackup();
  }

  function bindBackup() {
    document.getElementById('export-btn').onclick = async () => {
      const payload = {app: 'science-recall', savedAt: new Date().toISOString(), quiz: quizStore()};
      for (const [s, cfg] of Object.entries(SUBJECTS)) payload[s] = blankStore(s);
      try { payload.drawings = await window.RecallDraw.store.entries(); } catch (_) { /* 그림 없이 저장 */ }
      const blob = new Blob([JSON.stringify(payload)], {type: 'application/json'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `RecallNote_기록_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    const file = document.getElementById('import-file');
    document.getElementById('import-btn').onclick = () => file.click();
    file.onchange = async () => {
      const f = file.files[0]; if (!f) return;
      try {
        const p = JSON.parse(await f.text());
        if (p.app !== 'science-recall') throw new Error('형식');
        if (!confirm('지금 기기의 기록을 불러온 파일 기록으로 바꿀까요?')) return;
        for (const s of Object.keys(SUBJECTS)) if (p[s] && typeof p[s].marks === 'object') saveBlankStore(s, p[s]);
        if (p.quiz && typeof p.quiz === 'object') writeJSON(QUIZ_KEY, p.quiz);
        if (Array.isArray(p.drawings)) for (const [k, v] of p.drawings) if (typeof k === 'string' && v && Array.isArray(v.strokes)) await window.RecallDraw.store.set(k, v);
        toast('기록을 불러왔어요.'); route();
      } catch (_) { toast('Recall Note 기록 파일이 아니에요.'); }
      file.value = '';
    };
  }

  /* ---------- 단원 화면 ---------- */
  function renderSubject(s, data) {
    const cfg = SUBJECTS[s];
    document.title = `${cfg.title} | Recall Note`;
    const b = blankStats(s, data), q = quizStats(s, data);
    const store = blankStore(s);
    const lastPage = store.view && data.pages.find(p => p.id === store.view.pageId);
    const reviewCount = q.wrong + b.due;
    const hasQuiz = q.total > 0;
    const firstNotes = Object.values(cfg.collections)[0];
    const rows = cfg.order.filter(ch => data.pages.some(p => p.chapter === ch)).map(ch => {
      const bs = blankStats(s, data, p => p.chapter === ch);
      const qs = quizStats(s, data, x => x.chapter === ch);
      const firstPage = data.pages.find(p => p.chapter === ch && p.collection === 'notes') || data.pages.find(p => p.chapter === ch);
      return `<div class="card chapter">
        <h3><span class="num">${ch === 9 ? '+' : ch || '★'}</span>${esc(cfg.chapters[ch])}</h3>
        <div class="btn-row">
          ${firstPage ? `<a class="btn small" href="#/${s}/blank?page=${firstPage.id}">빈칸</a>` : ''}
          ${qs.total ? `<a class="btn small" href="#/${s}/quiz?ch=${ch}">문제 ${qs.total}</a>` : ''}
        </div>
        <div class="bars">
          <div><div class="stat"><span>빈칸 외웠음</span><strong>${bs.known}/${bs.total}</strong></div>${bar([[pct(bs.known, bs.total), 'ok'], [pct(bs.review, bs.total), 'review']])}</div>
          ${qs.total ? `<div><div class="stat"><span>문제 맞힘</span><strong>${qs.right}/${qs.total}</strong></div>${bar([[pct(qs.right, qs.total), 'ok'], [pct(qs.wrong, qs.total), 'bad']])}</div>` : hasQuiz ? '<div class="stat"><span>여기는 빈칸만 있어요</span></div>' : ''}
        </div>
      </div>`;
    }).join('');
    const dl = (DOWNLOADS[s] || []).map(([file, label, size]) => `<a class="card" href="downloads/${s}/${file}" download><strong>${esc(label)}</strong><span>${size}</span></a>`).join('');
    $view.innerHTML = `
      <a class="crumb" href="#/">← 처음으로</a>
      <div class="subject-head">
        <div><div class="eyebrow">${esc(cfg.grade)}</div><h1>${esc(cfg.title)}</h1>
          <p class="lead">빈칸 ${b.total}개${hasQuiz ? ` · 확인 문제 ${q.total}개` : ''}</p></div>
        <div class="card overall">
          <div class="stat"><span>빈칸 외웠음</span><strong>${pct(b.known, b.total)}%</strong></div>${bar([[pct(b.known, b.total), 'ok'], [pct(b.review, b.total), 'review']])}
          ${hasQuiz ? `<div class="stat"><span>문제 맞힘</span><strong>${pct(q.right, q.total)}%</strong></div>${bar([[pct(q.right, q.total), 'ok'], [pct(q.wrong, q.total), 'bad']])}` : ''}
        </div>
      </div>
      <section class="actions" aria-label="공부 방법 고르기">
        <a class="card action" href="#/${s}/blank${lastPage ? `?page=${lastPage.id}` : ''}">
          <h3>빈칸 채우기</h3>
          <p>${lastPage ? `이어서: ${esc(lastPage.title)}` : `${esc(firstNotes)} 1쪽부터 시작해요.`}</p>
          <span class="go">${lastPage ? '이어서 하기 →' : '시작하기 →'}</span>
        </a>
        ${hasQuiz ? `<a class="card action" href="#/${s}/quiz?ch=all">
          <h3>확인 문제 풀기</h3>
          <p>${q.tried ? `${q.total}문제 중 ${q.tried}문제 풀었어요. 안 푼 문제부터 10개씩.` : '안 푼 문제부터 10문제씩 풀어요.'}</p>
          <span class="go">10문제 풀기 →</span>
        </a>` : ''}
        <a class="card action mine-action" href="#/${s}/blank?${b.mine ? 'mine=1' : 'make=w'}">
          <h3>내가 만들기</h3>
          <p>${b.mine ? `내가 만든 빈칸·그림 ${b.mine}개. 내가 가린 것만 모아 풀어요.` : '외울 곳을 직접 가려 빈칸을 만들고, 그림은 지운 뒤 기억으로 다시 그려요.'}</p>
          <span class="go">${b.mine ? '내가 뚫은 빈칸 풀기 →' : '만들러 가기 →'}</span>
        </a>
        <a class="card action ${reviewCount ? '' : 'is-empty'}" href="#/${s}/review">
          <h3>${hasQuiz ? '틀린 것만 다시' : '복습할 내용'}</h3>
          <p>${reviewCount ? (hasQuiz ? `틀린 문제 ${q.wrong}개 · 복습할 빈칸 ${b.due}개` : `복습할 빈칸·그림 ${b.due}개`) : '오늘은 복습할 내용이 없어요.'}</p>
          <span class="go">오답함 열기 →</span>
        </a>
      </section>
      <section class="section" aria-labelledby="ch-title">
        <h2 id="ch-title">중단원별로 보기</h2>
        <div class="chapters">${rows}</div>
      </section>
      <section class="section" aria-labelledby="dl-title">
        <h2 id="dl-title">종이로도 확인하기</h2>
        <p class="lead" style="margin-bottom:10px">빈칸 난이도별 PDF와 정답 PDF예요. 인쇄해서 써도 돼요.</p>
        <div class="downloads">${dl}</div>
      </section>`;
  }

  const DOWNLOADS = {
    electric: [
      ['notes-blank-medium.pdf', '손글씨 단권화 빈칸(중)', 'PDF'],
      ['notes-blank-high.pdf', '손글씨 단권화 빈칸(상)', 'PDF'],
      ['notes-answer.pdf', '손글씨 단권화 정답', 'PDF'],
      ['cards-all-blank-medium.pdf', '가로형 카드 빈칸(중)', 'PDF'],
      ['cards-answer.pdf', '가로형 카드 정답', 'PDF'],
      ['blank-all-levels-bundle.zip', '빈칸 PDF 전체 묶음', 'ZIP'],
    ],
    stars: [
      ['notes-blank-medium.pdf', '손글씨 단권화 빈칸(중)', 'PDF'],
      ['notes-blank-high.pdf', '손글씨 단권화 빈칸(상)', 'PDF'],
      ['notes-answer.pdf', '손글씨 단권화 정답', 'PDF'],
      ['cards-blank-medium.pdf', '가로형 카드 빈칸(중)', 'PDF'],
      ['cards-answer.pdf', '가로형 카드 정답', 'PDF'],
      ['final-blank-medium.pdf', '찐막 한 장 빈칸(중)', 'PDF'],
    ],
    animal: [
      ['notes2-blank-low.pdf', '2열 손글씨 단권화 빈칸(하)', 'PDF'],
      ['notes2-blank-medium.pdf', '2열 손글씨 단권화 빈칸(중)', 'PDF'],
      ['notes2-blank-high.pdf', '2열 손글씨 단권화 빈칸(상)', 'PDF'],
      ['notes2-answer.pdf', '2열 손글씨 단권화 정답', 'PDF'],
      ['notes-blank-low.pdf', '1열 손글씨 단권화 빈칸(하)', 'PDF'],
      ['notes-blank-medium.pdf', '1열 손글씨 단권화 빈칸(중)', 'PDF'],
      ['notes-blank-high.pdf', '1열 손글씨 단권화 빈칸(상)', 'PDF'],
      ['notes-answer.pdf', '1열 손글씨 단권화 정답', 'PDF'],
    ],
    force: [
      ['notes-blank-low.pdf', '손글씨 단권화 빈칸(하)', 'PDF'],
      ['notes-blank-medium.pdf', '손글씨 단권화 빈칸(중)', 'PDF'],
      ['notes-blank-high.pdf', '손글씨 단권화 빈칸(상)', 'PDF'],
      ['notes-answer.pdf', '손글씨 단권화 정답', 'PDF'],
    ],
    gas: [
      ['notes-blank-low.pdf', '손글씨 단권화 빈칸(하)', 'PDF'],
      ['notes-blank-medium.pdf', '손글씨 단권화 빈칸(중)', 'PDF'],
      ['notes-blank-high.pdf', '손글씨 단권화 빈칸(상)', 'PDF'],
      ['notes-answer.pdf', '손글씨 단권화 정답', 'PDF'],
      ['cards-blank-low.pdf', '가로형 카드 빈칸(하)', 'PDF'],
      ['cards-blank-medium.pdf', '가로형 카드 빈칸(중)', 'PDF'],
      ['cards-blank-high.pdf', '가로형 카드 빈칸(상)', 'PDF'],
      ['cards-answer.pdf', '가로형 카드 정답', 'PDF'],
    ],
    solar: [
      ['notes-blank-low.pdf', '손글씨 개념노트 빈칸(하)', 'PDF'],
      ['notes-blank-medium.pdf', '손글씨 개념노트 빈칸(중)', 'PDF'],
      ['notes-blank-high.pdf', '손글씨 개념노트 빈칸(상)', 'PDF'],
      ['notes-answer.pdf', '손글씨 개념노트 정답', 'PDF'],
    ],
  };

  /* ---------- 빈칸 화면 ---------- */
  const ICON = {
    pen: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 16.5l.9-3.6 9-9a2 2 0 0 1 2.8 2.8l-9 9z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M11.8 5.2l3 3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    erase: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8.5 16.5h8.5M4 12.3l6.8-6.8a2 2 0 0 1 2.8 0l2 2a2 2 0 0 1 0 2.8L9.4 16.5H7.2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  };
  // 내가 만든 것: k = 'w'(빈칸) · 'f'(지운 그림). 정리본 빈칸에는 k 가 없다
  const isMine = b => !!b.k;
  const coarse = () => matchMedia('(pointer: coarse)').matches;

  function renderBlank(s, data, params) {
    const cfg = SUBJECTS[s];
    const store = blankStore(s);
    const v = store.view || {};
    const D = window.RecallDraw;
    const state = {
      collection: v.collection in cfg.collections ? v.collection : 'notes',
      difficulty: LEVEL_RANK[v.difficulty] !== undefined ? v.difficulty : 'medium',
      // 처음 배율: 세로 휴대폰만 150%(글자가 작다), 태블릿·노트북은 쪽 전체가 보이는 100%
      zoom: v.zoom || (innerWidth < 600 ? 150 : 100),
      // 무엇을 풀까: all 전체 · due 복습할 내용 · mine 내가 만든 것만
      filter: params.get('review') === '1' ? 'due' : params.get('mine') === '1' ? 'mine' : 'all',
      pageId: params.get('page') || v.pageId,
    };
    const shown = new Set();
    let selected = null;
    // 만들기 손: w 빈칸 만들기 · f 그림 지우기 · null 이면 풀기
    let make = ['w', 'f'].includes(params.get('make')) ? params.get('make') : null;
    if (make && state.filter === 'due') state.filter = 'all';
    let pick = null; // 만들기 중에 누른 내 빈칸(없앨 때)
    const drawn = {}, thumbs = {}; // 지운 그림의 그림 기록 · 정리본 위에 올린 작은 그림
    // 이 단원에 실제로 있는 정리본 종류만
    const cols = Object.entries(cfg.collections).filter(([k]) => data.pages.some(p => p.collection === k));
    if (!cols.some(([k]) => k === state.collection)) state.collection = cols[0]?.[0] || 'notes';
    let page = data.pages.find(p => p.id === state.pageId);
    if (page) state.collection = page.collection;

    const keyOn = (p, b) => `${p.id}::${b.id}`;
    const key = b => keyOn(page, b);
    const drawKey = b => `${s}/${page.id}/${b.id}`;
    const active = b => LEVEL_RANK[b.minLevel] === undefined || LEVEL_RANK[b.minLevel] <= LEVEL_RANK[state.difficulty];
    // 지운 그림 안에 들어간 정리본 빈칸은 따로 풀지 않고 그림으로 푼다
    const underFig = (p, b) => (store.mine[p.id] || []).some(f => f.k === 'f'
      && b.x >= f.x - .3 && b.y >= f.y - .3 && b.x + b.w <= f.x + f.w + .3 && b.y + b.h <= f.y + f.h + .3);
    const inPlay = (p, b) => {
      const k = keyOn(p, b);
      if (isMine(b)) return state.filter !== 'due' || isDue(store, k);
      if (state.filter === 'mine' || underFig(p, b)) return false;
      return state.filter === 'due' ? isDue(store, k) : active(b);
    };
    const itemsOf = p => (p.blanks || []).concat(store.mine[p.id] || []).filter(b => inPlay(p, b));
    // 만드는 중에는 모든 쪽을 넘겨 볼 수 있게
    const pagesIn = () => data.pages.filter(p => p.collection === state.collection)
      .filter(p => state.filter === 'all' || make || itemsOf(p).length);
    if (!page || !pagesIn().includes(page)) page = pagesIn()[0] || null;

    // 빈칸 차례: 정리본 빈칸은 자료에 적힌 차례(만든 사람이 정한 읽는 차례 — 2열 쪽은 1열 위→아래 다음 2열)를 그대로 쓴다.
    // 쪽 전체를 위→아래로 다시 늘어놓으면 1열·2열을 오간다(2026-12-03 선생님 지적).
    // 내가 뚫은 빈칸은 읽는 차례로 그보다 앞에 오는 마지막 정리본 빈칸 바로 뒤에 끼운다.
    // 2열 쪽(정리본 빈칸이 1열 것을 다 적은 뒤 2열 것을 적은 쪽)은 열 먼저, 아니면 줄 먼저 읽는다.
    const side = b => b.x + b.w / 2 >= 50;
    const twoCol = p => {
      const own = p.blanks || [];
      if (!own.some(side) || own.every(side)) return p.height > p.width; // 한쪽에만 있으면 알 수 없다 → 세로 쪽이면 2열
      return !own.some(b => b.x < 50 && b.x + b.w > 50) && own.every((b, i) => !i || side(b) >= side(own[i - 1]));
    };
    const before = two => (a, b) => { // a 가 b 보다 먼저 읽히면 음수
      if (two && side(a) !== side(b)) return side(a) ? 1 : -1;
      const sameLine = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0;
      return sameLine ? a.x - b.x : a.y - b.y;
    };
    const byRead = p => {
      const own = p.blanks || [], cmp = before(twoCol(p)), at = new Map();
      const slot = b => {
        if (!at.has(b)) {
          const i = own.indexOf(b);
          let k = -1;
          if (i < 0) own.forEach((o, j) => { if (cmp(o, b) < 0) k = j; });
          at.set(b, i >= 0 ? [i, 0] : [k, 1]);
        }
        return at.get(b);
      };
      return (a, b) => {
        const sa = slot(a), sb = slot(b);
        return (sa[0] - sb[0]) || (sa[1] - sb[1]) || (sa[1] ? cmp(a, b) : 0);
      };
    };
    const activeBlanks = () => (page ? itemsOf(page).sort(byRead(page)) : []);
    const persist = () => {
      store.version = data.study.version;
      store.view = {collection: state.collection, chapter: 'all', pageId: page?.id, zoom: state.zoom, difficulty: state.difficulty};
      saveBlankStore(s, store);
    };
    const pressed = (sel, attr, val) => $view.querySelectorAll(sel).forEach(x => x.setAttribute('aria-pressed', x.dataset[attr] === val));

    function shell() {
      document.title = `빈칸 채우기 · ${cfg.title}`;
      $view.innerHTML = `
        <a class="crumb" href="#/${s}">← ${esc(cfg.title)}</a>
        <div class="card toolbar" role="group" aria-label="빈칸 자료 고르기">
          ${cols.length > 1 ? `<div class="seg" role="group" aria-label="정리본 종류">
            ${cols.map(([k, l]) => `<button type="button" data-col="${k}" aria-pressed="${state.collection === k}">${esc(l)}</button>`).join('')}
          </div>` : ''}
          <div class="seg" role="group" aria-label="빈칸 난이도">
            ${Object.keys(LEVEL_RANK).map(k => `<button type="button" data-lv="${k}" aria-pressed="${state.difficulty === k}" title="${esc(cfg.levels[k])}">${LEVEL_LABEL[k]}</button>`).join('')}
          </div>
          <div class="seg" role="group" aria-label="무엇을 풀까">
            ${[['all', '전체'], ['due', '복습할 내용'], ['mine', '내가 뚫은 빈칸']].map(([k, l]) => `<button type="button" data-filter="${k}" aria-pressed="${state.filter === k}">${l}</button>`).join('')}
          </div>
          <span class="grow"></span>
          <div class="make-tools" role="group" aria-label="내가 만들기">
            <button class="tool" type="button" data-make="w" aria-pressed="${make === 'w'}">${ICON.pen}빈칸 만들기</button>
            <button class="tool" type="button" data-make="f" aria-pressed="${make === 'f'}">${ICON.erase}그림 지우기</button>
          </div>
          <div class="seg" role="group" aria-label="확대">
            ${[100, 150, 200].map(z => `<button type="button" data-zoom="${z}" aria-pressed="${state.zoom === z}">${z}%</button>`).join('')}
          </div>
        </div>
        <div class="blank-layout${make ? ' is-making' : ''}">
          <section class="blank-main" aria-labelledby="page-title">
            <div class="page-head">
              <div><h2 id="page-title"></h2><div class="sub" id="page-sub"></div></div>
              <div class="page-nav">
                <button class="btn small" type="button" id="prev-page" aria-label="이전 쪽">←</button>
                <span class="page-progress" id="page-progress"></span>
                <button class="btn small" type="button" id="next-page" aria-label="다음 쪽">→</button>
              </div>
            </div>
            <div class="make-hint" id="make-hint" role="status" hidden></div>
            <div class="sheet-window" id="sheet-window"><div class="sheet${make ? ' is-making' : ''}" id="sheet"></div></div>
          </section>
          <aside class="card panel" id="panel" aria-label="빈칸 답 확인"></aside>
        </div>`;
      $view.querySelectorAll('[data-col]').forEach(btn => btn.onclick = () => {
        state.collection = btn.dataset.col; page = pagesIn()[0] || null; shown.clear(); selected = null; shell(); draw();
      });
      $view.querySelectorAll('[data-lv]').forEach(btn => btn.onclick = () => {
        state.difficulty = btn.dataset.lv; selected = null;
        pressed('[data-lv]', 'lv', state.difficulty);
        toast(`난이도 ${LEVEL_LABEL[state.difficulty]}: ${cfg.levels[state.difficulty]}`); draw();
      });
      $view.querySelectorAll('[data-filter]').forEach(btn => btn.onclick = () => {
        state.filter = btn.dataset.filter; pressed('[data-filter]', 'filter', state.filter);
        if (!page || !pagesIn().includes(page)) page = pagesIn()[0] || null;
        shown.clear(); selected = null; draw();
      });
      $view.querySelectorAll('[data-make]').forEach(btn => btn.onclick = () => setMake(make === btn.dataset.make ? null : btn.dataset.make));
      $view.querySelectorAll('[data-zoom]').forEach(btn => btn.onclick = () => {
        state.zoom = Number(btn.dataset.zoom);
        $view.querySelectorAll('[data-zoom]').forEach(x => x.setAttribute('aria-pressed', x === btn));
        document.getElementById('sheet').style.width = `${state.zoom}%`;
        document.getElementById('sheet-window').classList.toggle('zoomed', state.zoom > 100); persist();
      });
      $view.querySelector('#prev-page').onclick = () => movePage(-1);
      $view.querySelector('#next-page').onclick = () => movePage(1);
      bindMaking();
    }

    function movePage(d) {
      const list = pagesIn(); const i = list.indexOf(page);
      const next = list[i + d]; if (!next) return;
      page = next; shown.clear(); selected = null; pick = null; draw();
      document.getElementById('sheet-window').scrollTo(0, 0);
      document.querySelector('.blank-main').scrollIntoView({block: 'start', behavior: 'smooth'});
    }

    /* ---- 내가 만들기: 정리본 위를 네모로 그어 빈칸을 만들거나 그림을 지운다 ---- */
    function setMake(m) {
      make = m; pick = null;
      if (make && state.filter === 'due') { state.filter = 'all'; pressed('[data-filter]', 'filter', 'all'); }
      pressed('[data-make]', 'make', make || '');
      document.getElementById('sheet').classList.toggle('is-making', !!make);
      $view.querySelector('.blank-layout').classList.toggle('is-making', !!make);
      if (!page || !pagesIn().includes(page)) { page = pagesIn()[0] || null; shown.clear(); selected = null; }
      draw();
    }
    function bindMaking() {
      const sheetEl = document.getElementById('sheet');
      const win = document.getElementById('sheet-window');
      const ptrs = new Map();
      let drag = null, pan = null;
      const mid = () => { const a = [...ptrs.values()]; return {x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2}; };
      const pctOf = e => {
        const r = sheetEl.getBoundingClientRect();
        return {x: Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)), y: Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100))};
      };
      const rectOf = (a, b) => ({x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y)});
      const endDrag = () => { if (drag && drag.el) drag.el.remove(); drag = null; };
      sheetEl.addEventListener('pointerdown', e => {
        if (!make || !page) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
        // 두 손가락: 그리던 네모는 버리고 화면을 움직인다
        if (ptrs.size === 2) { endDrag(); pan = mid(); return; }
        if (ptrs.size > 2 || drag) return;
        e.preventDefault();
        try { sheetEl.setPointerCapture(e.pointerId); } catch (_) { /* 없어도 된다 */ }
        const p = pctOf(e);
        drag = {id: e.pointerId, a: p, b: p, sx: e.clientX, sy: e.clientY, el: null};
      });
      sheetEl.addEventListener('pointermove', e => {
        if (!ptrs.has(e.pointerId)) return;
        ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
        if (pan && ptrs.size >= 2) {
          const m = mid();
          window.scrollBy(0, pan.y - m.y); win.scrollLeft += pan.x - m.x; pan = m;
          return;
        }
        if (!drag || e.pointerId !== drag.id) return;
        drag.b = pctOf(e);
        if (!drag.el && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) {
          drag.el = document.createElement('div');
          drag.el.className = `make-rect${make === 'f' ? ' fig' : ''}`;
          sheetEl.appendChild(drag.el);
        }
        if (drag.el) {
          const r = rectOf(drag.a, drag.b);
          Object.assign(drag.el.style, {left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%`});
        }
      });
      const up = e => {
        ptrs.delete(e.pointerId);
        if (pan) { if (ptrs.size < 2) pan = null; return; }
        if (!drag || e.pointerId !== drag.id) return;
        const moved = !!drag.el, r = rectOf(drag.a, drag.b), at = drag.b;
        endDrag();
        if (e.type === 'pointercancel' || !make) return;
        if (moved) {
          const small = make === 'f' ? (r.w < 4 || r.h < 3) : (r.w < 1.2 || r.h < .7);
          if (small) { toast(make === 'f' ? '그림을 조금 더 크게 감싸요.' : '조금 더 크게 그어요.'); return; }
          addMine(r);
        } else {
          // 그냥 누르면 내가 만든 것을 고른다(없앨 때)
          const hitB = (store.mine[page.id] || []).filter(b => at.x >= b.x && at.x <= b.x + b.w && at.y >= b.y && at.y <= b.y + b.h).pop();
          pick = hitB ? hitB.id : null;
          paintBlanks(); hint();
        }
      };
      sheetEl.addEventListener('pointerup', up);
      sheetEl.addEventListener('pointercancel', up);
    }
    function addMine(r) {
      const b = {id: `my-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, k: make,
        x: +r.x.toFixed(2), y: +r.y.toFixed(2), w: +r.w.toFixed(2), h: +r.h.toFixed(2), t: today()};
      (store.mine[page.id] || (store.mine[page.id] = [])).push(b);
      // 만든 다음 날 처음 「복습할 내용」에 나온다(만든 날 바로 풀면 너무 쉽다)
      store.due[key(b)] = {lv: 0, d: addDays(today(), 1)};
      pick = null; persist(); draw();
      const told = ui().madeTip || 0;
      if (told < 3) {
        setUi({madeTip: told + 1});
        toast(make === 'f' ? '그림을 지웠어요. 「다 만들었어요」를 누른 뒤 지운 자리를 누르면 기억으로 그려요.' : '빈칸을 만들었어요. 내일 「복습할 내용」에 나와요.');
      }
    }
    function removeMine(id) {
      const list = store.mine[page.id] || [];
      const i = list.findIndex(b => b.id === id); if (i < 0) return;
      const [b] = list.splice(i, 1);
      if (!list.length) delete store.mine[page.id];
      delete store.marks[key(b)]; delete store.due[key(b)];
      if (b.k === 'f') { D.store.del(drawKey(b)); delete drawn[b.id]; delete thumbs[b.id]; }
      if (pick === id) pick = null;
      if (selected === id) selected = null;
      persist(); draw();
      toast(b.k === 'f' ? '지운 그림을 원래대로 돌렸어요.' : '내가 뚫은 빈칸을 없앴어요.');
    }
    function hint() {
      const el = document.getElementById('make-hint');
      if (!el) return;
      if (!make || !page) { el.hidden = true; el.innerHTML = ''; return; }
      const n = (store.mine[page.id] || []).filter(b => b.k === make).length;
      el.hidden = false;
      el.innerHTML = `<p>${make === 'w'
        ? '<b>빈칸 만들기</b> 외울 곳 위를 네모로 쓱 그어요. 만든 빈칸은 바로 가려지고, 내일 「복습할 내용」에 나와요.'
        : '<b>그림 지우기</b> 지울 그림을 네모로 크게 감싸요. 다 만든 뒤 지운 자리를 누르면 기억으로 그려요.'}
        <span class="sub">이 쪽에 만든 ${make === 'w' ? '빈칸' : '그림'} ${n}개 · 만든 것을 누르면 없앨 수 있어요${coarse() ? ' · 두 손가락으로 밀면 화면이 움직여요' : ''}</span></p>
        <div class="btn-row">${pick ? '<button class="btn small" type="button" id="del-pick">고른 것 없애기</button>' : ''}<button class="btn small primary" type="button" id="make-done">다 만들었어요</button></div>`;
      el.querySelector('#make-done').onclick = () => setMake(null);
      el.querySelector('#del-pick')?.addEventListener('click', () => removeMine(pick));
    }

    function draw() {
      const list = pagesIn();
      const sheet = document.getElementById('sheet');
      if (!page) {
        sheet.innerHTML = '';
        const mineView = state.filter === 'mine';
        document.getElementById('page-title').textContent = mineView ? '아직 만든 빈칸이 없어요' : '오늘은 복습할 내용이 없어요';
        document.getElementById('page-sub').textContent = mineView ? '위의 「빈칸 만들기」나 「그림 지우기」를 눌러 만들어 보세요.' : '「다시 보기」를 누른 빈칸과 다시 볼 날이 된 빈칸이 여기 모여요.';
        document.getElementById('page-progress').textContent = '';
        document.getElementById('panel').innerHTML = mineView
          ? '<p class="empty">아직 만든 빈칸이 없어요.<br>「빈칸 만들기」로 외울 곳을 가려 보세요.</p>'
          : '<p class="empty">오늘은 복습할 내용이 없어요.<br>「전체」를 누르면 모든 빈칸이 나와요.</p>';
        hint();
        return;
      }
      history.replaceState(null, '', `#/${s}/blank?page=${page.id}${state.filter === 'due' ? '&review=1' : state.filter === 'mine' ? '&mine=1' : ''}`);
      persist();
      document.getElementById('page-title').textContent = page.title;
      document.getElementById('page-sub').textContent = `${cfg.collections[page.collection] || ''} · ${cfg.chapters[page.chapter]} · ${state.filter === 'mine' ? '내가 뚫은 빈칸' : state.filter === 'due' ? '복습할 내용' : `난이도 ${LEVEL_LABEL[state.difficulty]}`}`;
      document.getElementById('page-progress').textContent = `${list.indexOf(page) + 1} / ${list.length}`;
      document.getElementById('prev-page').disabled = list.indexOf(page) <= 0;
      document.getElementById('next-page').disabled = list.indexOf(page) >= list.length - 1;
      sheet.style.width = `${state.zoom}%`;
      document.getElementById('sheet-window').classList.toggle('zoomed', state.zoom > 100);
      sheet.innerHTML = `<img class="page" src="${esc(page.image)}" alt="${esc(page.title)} 빈칸 정리본" width="${page.width}" height="${page.height}" draggable="false">`;
      const frag = document.createDocumentFragment();
      // 지금 풀지 않는 정리본 빈칸은 답을 채워 둔다
      for (const b of page.blanks || []) {
        if (inPlay(page, b) || !b.revealImage) continue;
        const img = document.createElement('img');
        img.className = 'restored'; img.src = b.revealImage; img.alt = '';
        Object.assign(img.style, {left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%`});
        frag.appendChild(img);
      }
      activeBlanks().forEach((b, i) => {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.dataset.id = b.id;
        btn.className = isMine(b) ? `blank mine${b.k === 'f' ? ' fig' : ''}` : 'blank';
        btn.setAttribute('aria-label', `빈칸 ${i + 1}`);
        Object.assign(btn.style, {left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%`});
        btn.onclick = () => { if (make) return; if (b.k === 'f') openFig(b, btn); else select(b, true); };
        frag.appendChild(btn);
      });
      sheet.appendChild(frag);
      paintBlanks();
      drawPanel();
      hint();
      loadDrawings();
    }

    function loadDrawings() {
      const p = page;
      const figs = (store.mine[p.id] || []).filter(b => b.k === 'f');
      if (!figs.length) return;
      Promise.all(figs.map(b => D.store.get(`${s}/${p.id}/${b.id}`).then(rec => [b.id, rec || null]))).then(list => {
        if (p !== page) return;
        for (const [id, rec] of list) { drawn[id] = rec; delete thumbs[id]; }
        paintBlanks();
        if (figs.some(f => f.id === selected)) drawPanel();
      });
    }

    function paintBlanks() {
      const blanks = activeBlanks();
      document.querySelectorAll('#sheet .blank').forEach(btn => {
        const b = blanks.find(x => x.id === btn.dataset.id); if (!b) return;
        const n = blanks.indexOf(b) + 1;
        const isShown = shown.has(b.id);
        const m = store.marks[key(b)];
        const pin = m ? `<span class="pin ${m}"></span>` : '';
        const markLabel = m === 'known' ? ', 외웠음' : m === 'review' ? ', 다시 보기' : '';
        btn.classList.toggle('is-selected', selected === b.id && !make);
        btn.classList.toggle('is-picked', !!make && pick === b.id);
        btn.setAttribute('aria-pressed', selected === b.id);
        if (b.k === 'f') {
          const rec = drawn[b.id];
          const has = !!(rec && rec.strokes && rec.strokes.length);
          btn.innerHTML = (has ? '' : `<span class="fig-label">${ICON.pen}기억으로 그리기</span>`) + pin;
          if (has) {
            let c = thumbs[b.id];
            if (!c) { c = thumbs[b.id] = document.createElement('canvas'); c.className = 'fig-ink'; D.thumb(c, rec.strokes, b, page); }
            btn.prepend(c);
          }
          btn.setAttribute('aria-label', `지운 그림 ${n}${has ? ', 내가 그린 그림 있음' : ''}${markLabel}. 누르면 기억으로 그리기`);
          return;
        }
        btn.classList.toggle('is-shown', isShown);
        if (isMine(b)) btn.innerHTML = (isShown ? '' : `<span class="num">${n}</span>`) + pin;
        else btn.innerHTML = (isShown && b.revealImage ? `<img src="${esc(b.revealImage)}" alt="">` : `<span class="num">${n}</span>`) + pin;
        btn.setAttribute('aria-label', `${isMine(b) ? '내가 뚫은 빈칸' : '빈칸'} ${n}${isShown && !isMine(b) ? `, 답 ${b.answer}` : ''}${markLabel}`);
      });
    }

    function select(b, reveal) {
      selected = b.id; if (reveal) shown.add(b.id);
      paintBlanks(); drawPanel();
    }
    function nextBlank() {
      const blanks = activeBlanks();
      const start = selected ? blanks.findIndex(b => b.id === selected) + 1 : 0;
      const order = blanks.slice(start).concat(blanks.slice(0, start));
      const next = order.find(b => store.marks[key(b)] !== 'known' && !shown.has(b.id)) || order.find(b => store.marks[key(b)] !== 'known');
      if (!next) { toast('이 쪽 빈칸을 모두 외웠어요. 다음 쪽으로 넘어가요.'); return; }
      select(next, false);
      const el = document.querySelector(`#sheet .blank[data-id="${CSS.escape(next.id)}"]`);
      el?.scrollIntoView({block: 'center', inline: 'center', behavior: 'smooth'});
    }
    function mark(b, value) {
      const k = key(b);
      // 다시 볼 날이 된 외웠음은 한 번 더 누르면 지우지 않고 다음 날짜로 미룬다
      if (store.marks[k] === value && !(value === 'known' && isDue(store, k))) { delete store.marks[k]; delete store.due[k]; }
      else { store.marks[k] = value; setDue(store, k, value); }
      shown.add(b.id); persist(); paintBlanks(); drawPanel();
      if (store.marks[k] === 'known') setTimeout(nextBlank, 250);
    }
    function dueNote(b) {
      const k = key(b), d = store.due[k];
      if (store.marks[k] !== 'known' || !d) return '';
      const n = daysUntil(d.d);
      return `<p class="note due-note">${n > 0 ? `${n}일 뒤에 다시 나와요.` : '오늘 복습할 차례예요.'}</p>`;
    }

    /* ---- 지운 그림: 기억으로 그리기 판 ---- */
    function openFig(b, opener) {
      selected = b.id; paintBlanks(); drawPanel();
      const p = page, k = key(b), dk = drawKey(b);
      D.store.get(dk).then(rec => D.openPad({
        unit: cfg.title, title: p.title, page: p, region: b,
        context: (p.blanks || []).filter(x => !inPlay(p, x) && !underFig(p, x)),
        answers: p.blanks || [],
        saved: rec || null,
        // 다시 볼 날이 된 그림은 빈 종이에서 다시 그린다
        fresh: !rec || isDue(store, k),
        opener, toast,
        onSave: r => {
          drawn[b.id] = r; delete thumbs[b.id];
          D.store.set(dk, r);
          if (page === p) paintBlanks();
        },
        onRate: (value, pred) => {
          store.marks[k] = value; setDue(store, k, value); persist();
          if (page === p) { paintBlanks(); drawPanel(); }
          if (value === 'review' && pred === 'high') toast('자신 있었는데 다른 곳이 있었네요.');
          else if (value === 'known') toast(`${daysUntil(store.due[k].d)}일 뒤에 다시 그려 봐요.`);
          else toast('복습할 내용에 넣었어요. 조금 뒤에 한 번 더 그려 봐요.');
        },
      }));
    }

    function drawPanel() {
      const panel = document.getElementById('panel');
      const blanks = activeBlanks();
      const known = blanks.filter(b => store.marks[key(b)] === 'known').length;
      const b = blanks.find(x => x.id === selected);
      const list = pagesIn();
      const library = list.map(p => {
        const all = itemsOf(p);
        const k = all.filter(x => store.marks[keyOn(p, x)] === 'known').length;
        return `<button type="button" data-page="${p.id}" aria-current="${p === page}"><b>${esc(p.title)}</b><span>${k}/${all.length}</span></button>`;
      }).join('');
      const nextBtn = '<button class="btn primary" type="button" id="next-blank">다음 빈칸 →</button>';
      let body;
      if (!b) {
        const tip = state.filter === 'all' && !make && !(store.mine[page.id] || []).length
          ? '<p class="note tip">외울 곳을 직접 가리려면 위의 「빈칸 만들기」, 그림을 지우고 기억으로 그리려면 「그림 지우기」를 눌러요.</p>' : '';
        body = `<div class="answer is-hidden">빈칸을 누르거나 아래 단추로 시작해요.</div>
          <p class="note">답을 보기 전에 머릿속으로 먼저 떠올려 보세요. 답만 보고 넘어가면 외웠음으로 기록되지 않아요.</p>
          ${tip}
          <button class="btn primary" type="button" id="next-blank">${blanks.length ? '첫 빈칸부터 →' : '이 쪽에는 빈칸이 없어요'}</button>`;
      } else if (b.k === 'f') {
        const rec = drawn[b.id];
        const has = !!(rec && rec.strokes && rec.strokes.length);
        const rate = rec && rec.rate ? ` 스스로 매긴 것: ${rec.rate === 'known' ? '거의 같아요' : '다시 볼래요'}.` : '';
        body = `<div class="answer is-hidden">지운 그림이에요. 기억으로 그려 봐요.</div>
          <p class="note">${has ? `지난번에 그린 그림이 있어요.${rate}` : '원본을 보기 전에 기억나는 대로 그리고, 다 그리면 원본과 겹쳐 비교해요.'}</p>
          ${dueNote(b)}
          <button class="btn ink" type="button" id="open-fig">${has && !isDue(store, key(b)) ? '그림 열기' : '그리러 가기'}</button>
          ${nextBtn}
          <button class="btn small ghost" type="button" id="del-mine">지운 그림 되돌리기</button>`;
      } else {
        const isShown = shown.has(b.id);
        const m = store.marks[key(b)];
        const mine = isMine(b);
        const ctx = mine ? '' : ((b.contexts && b.contexts[state.difficulty]) || b.context || '');
        const answer = mine
          ? '<canvas class="crop" id="mine-crop" role="img" aria-label="가린 곳의 원본"></canvas>'
          : `<mark>${esc(b.answer)}</mark>`;
        body = `
          <div class="answer ${isShown ? '' : 'is-hidden'}">${isShown ? answer : mine ? '내가 가린 곳이에요. 무엇이었을까요?' : '무엇이 들어갈까요?'}</div>
          ${!isShown && b.hint ? `<div class="hint">힌트: ${esc(b.hint)}</div>` : ''}
          ${isShown && ctx ? `<div class="context">${esc(ctx.replace('[ 빈칸 ]', `[ ${b.answer} ]`))}</div>` : ''}
          ${isShown ? `<div class="mark-row">
              <button class="btn ${m === 'known' ? 'ok' : ''}" type="button" id="mark-known" aria-pressed="${m === 'known'}">✓ 외웠음</button>
              <button class="btn ${m === 'review' ? 'review' : ''}" type="button" id="mark-review" aria-pressed="${m === 'review'}">다시 보기</button>
            </div>` : `<button class="btn ink" type="button" id="reveal">답 보기</button>`}
          ${dueNote(b)}
          ${nextBtn}
          ${mine ? '<button class="btn small ghost" type="button" id="del-mine">이 빈칸 없애기</button>' : ''}`;
      }
      const label = b ? `${b.k === 'f' ? '지운 그림' : isMine(b) ? '내가 뚫은 빈칸' : '빈칸'} ${blanks.indexOf(b) + 1} / ${blanks.length}` : `이 쪽 빈칸 ${blanks.length}개`;
      panel.innerHTML = `
        <div class="kicker"><span>${label}</span><span>외웠음 ${known}/${blanks.length}</span></div>
        ${bar([[pct(known, blanks.length), 'ok']])}
        ${body}
        <details class="side-only" ${innerWidth > 860 ? 'open' : ''}><summary>쪽 목록 (${list.length})</summary><div class="page-list">${library}</div></details>`;
      panel.querySelector('#next-blank')?.addEventListener('click', nextBlank);
      panel.querySelector('#reveal')?.addEventListener('click', () => select(b, true));
      panel.querySelector('#mark-known')?.addEventListener('click', () => mark(b, 'known'));
      panel.querySelector('#mark-review')?.addEventListener('click', () => mark(b, 'review'));
      panel.querySelector('#open-fig')?.addEventListener('click', e => openFig(b, e.currentTarget));
      panel.querySelector('#del-mine')?.addEventListener('click', () => removeMine(b.id));
      const crop = panel.querySelector('#mine-crop');
      if (crop) D.answerCrop(crop, page, b, page.blanks || []).catch(() => {});
      panel.querySelectorAll('[data-page]').forEach(btn => btn.onclick = () => {
        page = data.pages.find(p => p.id === btn.dataset.page); shown.clear(); selected = null; pick = null; draw();
      });
    }

    const onKey = e => {
      if (document.documentElement.classList.contains('pad-open')) return;
      if (make) { if (e.key === 'Escape') setMake(null); return; }
      if (e.target.closest('input,select,textarea')) return;
      if (e.key === 'ArrowRight') movePage(1);
      else if (e.key === 'ArrowLeft') movePage(-1);
      else if (e.key === 'Enter' || e.key === ' ') {
        if (e.target.closest('button')) return;
        e.preventDefault();
        const b = activeBlanks().find(x => x.id === selected);
        if (b && b.k === 'f') openFig(b);
        else if (b && !shown.has(b.id)) select(b, true); else nextBlank();
      }
    };
    document.addEventListener('keydown', onKey);
    cleanup = () => { document.removeEventListener('keydown', onKey); D.closePad(); };
    shell(); draw();
  }

  /* ---------- 문제 화면 ---------- */
  function buildSession(s, data, ch, mode) {
    const rec = quizStore()[s] || {};
    let pool = data.quiz.filter(q => ch === 'all' || String(q.chapter) === String(ch));
    if (mode === 'wrong') return shuffle(pool.filter(q => rec[q.id] && !rec[q.id].last)).slice(0, 20);
    const unseen = shuffle(pool.filter(q => !rec[q.id]));
    const wrong = shuffle(pool.filter(q => rec[q.id] && !rec[q.id].last));
    const right = pool.filter(q => rec[q.id] && rec[q.id].last).sort((a, b) => (rec[a.id].t || 0) - (rec[b.id].t || 0));
    return unseen.concat(wrong, right).slice(0, SESSION_SIZE);
  }

  function renderQuiz(s, data, params) {
    const cfg = SUBJECTS[s];
    const ch = params.get('ch') || 'all';
    const mode = params.get('mode') || '';
    const items = buildSession(s, data, ch, mode);
    const results = [];
    let i = 0;
    const chLabel = mode === 'wrong' ? '틀린 문제 다시' : ch === 'all' ? '전체 범위' : cfg.chapters[ch];
    document.title = `확인 문제 · ${cfg.title}`;

    if (!items.length) {
      $view.innerHTML = `<div class="quiz-wrap"><a class="crumb" href="#/${s}">← ${esc(cfg.title)}</a>
        <div class="card empty">${!data.quiz.length
          ? `<h2>이 단원은 빈칸 채우기로 공부해요</h2><p>확인 문제는 따로 없어요.</p><a class="btn primary" href="#/${s}/blank">빈칸 채우기</a>`
          : `<h2>${mode === 'wrong' ? '다시 풀 문제가 없어요' : '문제가 없어요'}</h2><p>${mode === 'wrong' ? '틀린 문제를 모두 다시 맞혔어요.' : ''}</p><a class="btn primary" href="#/${s}/quiz?ch=all">새 문제 풀기</a>`}</div></div>`;
      return;
    }

    const quizChapters = cfg.order.filter(c => data.quiz.some(x => x.chapter === c));
    const chapterFilter = mode === 'wrong' ? '' : `<div class="filter-row"><label for="ch-sel" class="sr-only">범위</label>
      <select id="ch-sel">${[['all', '전체 범위'], ...quizChapters.map(c => [String(c), `${c || '★'}. ${cfg.chapters[c]}`])].map(([v, l]) => `<option value="${v}" ${String(ch) === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;

    function drawQ() {
      const q = items[i];
      const isChoice = q.type === 'choice' && Array.isArray(q.choices);
      const box = q.box ? `<div class="qbox"><b class="label">보기</b>${q.box.map(x => `<p>${x}</p>`).join('')}</div>` : '';
      $view.innerHTML = `<div class="quiz-wrap">
        <a class="crumb" href="#/${s}">← ${esc(cfg.title)}</a>
        <div class="quiz-top"><h1 style="font-size:20px;margin:0">${esc(chLabel)}</h1><span class="count">${i + 1} / ${items.length}</span></div>
        ${bar([[pct(i, items.length), '']])}
        ${i === 0 ? chapterFilter : '<div style="height:12px"></div>'}
        <article class="card qcard" aria-labelledby="qp">
          <div class="qmeta"><span class="topic">${esc(q.topic)}</span><span>${esc(cfg.chapters[q.chapter])}</span><span>${q.type === 'choice' ? '객관식' : q.type === 'short' ? '단답형' : '서술형'}</span></div>
          <p class="qprompt" id="qp">${q.prompt}</p>
          ${q.image ? `<img class="qimg" src="${esc(q.image)}" alt="문제 자료 그림" loading="lazy">` : ''}
          ${box}
          ${isChoice ? `<ol class="choices">${q.choices.map((c, k) => `<li><button class="choice" type="button" data-k="${k + 1}"><span class="no">${CIRCLED[k]}</span><span>${c}</span></button></li>`).join('')}</ol>`
            : `<div class="selfcheck"><p>먼저 답을 떠올리거나 써 본 뒤에 모범 답안을 확인해요. 여기 쓴 답은 저장되지 않아요.</p>
                <textarea class="myanswer" aria-label="내 답 써 보기" placeholder="내 답 (써 보기만 하고 저장되지 않아요)"></textarea>
                <div class="btn-row" style="margin-top:8px"><button class="btn ink" type="button" id="show-model">모범 답안 보기</button></div></div>`}
          <div id="feedback"></div>
        </article>
        <div class="quiz-foot">
          <a class="btn ghost" href="#/${s}">그만하기</a>
          <button class="btn primary" type="button" id="next-q" hidden>${i + 1 < items.length ? '다음 문제 →' : '결과 보기 →'}</button>
        </div></div>`;
      const sel = document.getElementById('ch-sel');
      if (sel) sel.onchange = () => { location.hash = `#/${s}/quiz?ch=${sel.value}`; };
      document.getElementById('next-q').onclick = () => { i++; if (i < items.length) { drawQ(); window.scrollTo(0, 0); } else drawResult(); };
      if (isChoice) {
        $view.querySelectorAll('.choice').forEach(btn => btn.onclick = () => answerChoice(q, btn.dataset.k));
      } else {
        document.getElementById('show-model').onclick = () => showModel(q);
      }
    }

    function answerChoice(q, k) {
      const right = String(q.answer).split(/[,\s]+/).filter(Boolean);
      const ok = right.length === 1 ? right[0] === k : right.includes(k);
      $view.querySelectorAll('.choice').forEach(btn => {
        btn.disabled = true;
        const kk = btn.dataset.k;
        if (right.includes(kk)) btn.classList.add('is-right');
        else if (kk === k) btn.classList.add('is-wrong');
        else btn.classList.add('is-dim');
      });
      recordQuiz(s, q.id, ok); results.push({q, ok});
      const ans = right.map(x => CIRCLED[Number(x) - 1]).join(', ');
      document.getElementById('feedback').innerHTML = `
        <div class="verdict ${ok ? 'ok' : 'bad'}" role="status">${ok ? `맞혔어요. 정답 ${ans}` : `틀렸어요. 정답은 ${ans}`}</div>
        ${q.explanation ? `<div class="explain">${fmtExplain(q.explanation)}</div>` : ''}`;
      showNext();
    }

    function showModel(q) {
      document.getElementById('show-model').disabled = true;
      document.getElementById('feedback').innerHTML = `
        <div class="explain"><span class="model"><b>모범 답안</b><br>${fmtExplain(q.answer)}</span>${q.explanation ? fmtExplain(q.explanation) : ''}</div>
        <div class="selfcheck"><p>모범 답안의 핵심이 내 답에 들어 있었나요?</p>
          <div class="btn-row"><button class="btn ok" type="button" data-self="1">맞혔어요</button><button class="btn" type="button" data-self="0">틀렸어요</button></div></div>`;
      $view.querySelectorAll('[data-self]').forEach(btn => btn.onclick = () => {
        const ok = btn.dataset.self === '1';
        recordQuiz(s, q.id, ok); results.push({q, ok});
        $view.querySelectorAll('[data-self]').forEach(x => { x.disabled = true; });
        btn.disabled = false; btn.setAttribute('aria-pressed', 'true');
        showNext();
      });
    }

    function showNext() {
      const next = document.getElementById('next-q');
      next.hidden = false; next.focus({preventScroll: true});
      next.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    }

    function drawResult() {
      const right = results.filter(r => r.ok).length;
      const wrong = results.filter(r => !r.ok);
      const q = quizStats(s, data);
      $view.innerHTML = `<div class="quiz-wrap"><a class="crumb" href="#/${s}">← ${esc(cfg.title)}</a>
        <div class="card result">
          <div class="eyebrow">${esc(chLabel)}</div>
          <div class="score">${right}<small> / ${results.length}</small></div>
          <p class="lead" style="margin:6px auto 0">${wrong.length ? `틀린 ${wrong.length}문제는 오답함에 들어갔어요.` : '모두 맞혔어요.'} 지금까지 ${q.total}문제 중 ${q.tried}문제를 풀었어요.</p>
          ${wrong.length ? `<ul>${wrong.map(r => `<li>${esc(r.q.topic || '문제')}</li>`).join('')}</ul>` : ''}
          <div class="btn-row">
            ${q.wrong ? `<a class="btn" href="#/${s}/quiz?mode=wrong&t=${Date.now()}">틀린 문제 다시 (${q.wrong})</a>` : ''}
            <a class="btn primary" href="#/${s}/quiz?ch=${mode === 'wrong' ? 'all' : ch}&t=${Date.now()}">다음 10문제 →</a>
          </div>
        </div></div>`;
      window.scrollTo(0, 0);
    }

    drawQ();
  }

  /* ---------- 오답함 ---------- */
  function renderReview(s, data) {
    const cfg = SUBJECTS[s];
    document.title = `오답함 · ${cfg.title}`;
    const rec = quizStore()[s] || {};
    const wrongQs = data.quiz.filter(q => rec[q.id] && !rec[q.id].last);
    const b = blankStats(s, data);
    const q = quizStats(s, data);
    const byCh = cfg.order.map(ch => [ch, wrongQs.filter(x => x.chapter === ch).length]).filter(([, n]) => n);
    const hasQuiz = data.quiz.length > 0;
    $view.innerHTML = `
      <a class="crumb" href="#/${s}">← ${esc(cfg.title)}</a>
      <h1>오답함</h1>
      <p class="lead">${hasQuiz ? '틀린 문제는 다시 맞히면 빠져요. ' : ''}복습할 빈칸은 외웠음으로 바꾸면 빠지고, 정해진 날(1, 3, 7, 14, 30일 뒤)에 다시 돌아와요.</p>
      <div class="review-grid section" style="margin-top:16px">
        ${hasQuiz ? `<div class="card review-card">
          <h2>틀린 문제</h2><div class="big">${wrongQs.length}</div>
          <p>${byCh.length ? byCh.map(([ch, n]) => `${cfg.chapters[ch]} ${n}`).join(' · ') : '아직 틀린 문제가 없어요.'}</p>
          ${wrongQs.length ? `<a class="btn primary" href="#/${s}/quiz?mode=wrong">다시 풀기 →</a>` : `<a class="btn" href="#/${s}/quiz?ch=all">문제 풀러 가기</a>`}
          ${wrongQs.length ? `<ul class="wrong-list">${wrongQs.slice(0, 12).map(x => `<li><span>${esc(x.topic)}</span><span>${rec[x.id].n}번 풂</span></li>`).join('')}</ul>` : ''}
        </div>` : ''}
        <div class="card review-card">
          <h2>복습할 내용</h2><div class="big">${b.due}</div>
          <p>정리본 빈칸 ${b.total}개 중 외웠음 ${b.known}개</p>
          ${b.due ? `<a class="btn primary" href="#/${s}/blank?review=1">복습할 내용만 보기 →</a>` : `<a class="btn" href="#/${s}/blank">빈칸 채우러 가기</a>`}
        </div>
        <div class="card review-card">
          <h2>내가 만든 빈칸·그림</h2><div class="big">${b.mine}</div>
          <p>${b.mine ? '내가 가린 곳과 지운 그림만 모아서 풀어요.' : '정리본에서 외울 곳을 직접 가려 보세요.'}</p>
          ${b.mine ? `<a class="btn primary" href="#/${s}/blank?mine=1">내가 뚫은 빈칸만 풀기 →</a>` : `<a class="btn" href="#/${s}/blank?make=w">빈칸 만들러 가기</a>`}
        </div>
        ${hasQuiz ? `<div class="card review-card">
          <h2>아직 안 푼 문제</h2><div class="big">${q.total - q.tried}</div>
          <p>확인 문제 ${q.total}개 중 ${q.tried}개를 풀었어요.</p>
          <a class="btn" href="#/${s}/quiz?ch=all">안 푼 문제 풀기 →</a>
        </div>` : ''}
      </div>`;
  }

  /* ---------- PDF 받기 전 안내 ---------- 2026-12-07
   * 「종이로도 확인하기」의 PDF · ZIP 을 누를 때마다 먼저 뜬다.
   * 이 노트가 전부가 아님 · 교과서와 학습지 같이 · 빠진 건 직접 써 넣기. 「알겠어요, 받을게요」가 진짜 링크. */
  function gateClose() { const g = document.getElementById('dl-gate'); if (g) g.hidden = true; }
  function gateOpen(a) {
    let g = document.getElementById('dl-gate');
    if (!g) {
      g = document.createElement('div');
      g.id = 'dl-gate'; g.className = 'gate'; g.hidden = true;
      g.innerHTML = `<div class="gate-card card" role="dialog" aria-modal="true" aria-labelledby="gate-t">
        <p class="gate-d" id="gate-d"></p>
        <h2 id="gate-t"><span class="hl">이 노트가 전부는 아니에요</span></h2>
        <ol class="gate-l">
          <li><span>교과서 단원을 한 권으로 줄인 노트라서 빠진 내용도 있어요.</span></li>
          <li><span>이것만 보고 공부하면 안 돼요. 교과서와 수업 학습지를 같이 보세요.</span></li>
          <li><span>빠진 내용이나 헷갈린 것은 노트 여백에 직접 써 넣으세요.</span></li>
        </ol>
        <div class="gate-f"><button type="button" class="btn ghost" id="gate-x">닫기</button><a class="btn primary" id="gate-go">알겠어요, 받을게요</a></div>
      </div>`;
      document.body.appendChild(g);
      g.addEventListener('click', e => { if (e.target === g || e.target.id === 'gate-x') gateClose(); });
      g.querySelector('#gate-go').addEventListener('click', () => setTimeout(gateClose, 0));
      document.addEventListener('keydown', e => {
        if (g.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); gateClose(); }
        e.stopImmediatePropagation();
      }, true);
    }
    const go = g.querySelector('#gate-go');
    go.href = a.getAttribute('href'); go.setAttribute('download', '');
    g.querySelector('#gate-d').textContent = (a.querySelector('strong')?.textContent || 'PDF') + ' 받기 전에';
    g.hidden = false; go.focus();
  }
  document.addEventListener('click', e => {
    const a = e.target.closest ? e.target.closest('.downloads a[href]') : null;
    if (!a) return;
    e.preventDefault(); gateOpen(a);
  });

  /* ---------- 시작 ---------- */
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !/^(localhost|127\.)/.test(location.hostname)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  route();
})();
