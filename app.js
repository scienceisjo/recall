/* 빈칸 학습실 통합판 — 전기와 자기 · 별과 우주 · 동물과 에너지 · 태양계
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
      chapters: {1: '전기의 발생', 2: '전기의 이용', 3: '전류의 자기 작용', 0: '찐막 한 장 정리'},
      order: [1, 2, 3, 0],
      collections: {notes: '손글씨 단권화', cards: '가로형 카드'},
      levels: {low: '핵심 용어부터', medium: '주요 관계와 공식까지', high: '조건과 설명까지 전체 점검'},
    },
    stars: {
      title: '별과 우주', grade: '중2 과학 Ⅷ · 2015 개정 중3 포함',
      key: 'science-is-jo:stars-recall:v1',
      chapters: {1: '별까지의 거리', 2: '별의 밝기·등급·색', 3: '은하·우주·탐사', 0: '찐막 한 장 정리'},
      order: [1, 2, 3, 0],
      collections: {notes: '손글씨 단권화', cards: '가로형 카드'},
      levels: {low: '핵심 단어부터', medium: '핵심 개념과 관계까지', high: '정의와 조건까지 꼼꼼하게'},
    },
    animal: {
      title: '동물과 에너지', grade: '중2 과학 Ⅵ',
      key: 'science-is-jo:animal-recall:v1',
      chapters: {1: '영양소와 소화', 2: '순환', 3: '호흡', 4: '세포호흡과 배설'},
      order: [1, 2, 3, 4],
      collections: {notes: '손글씨 단권화'},
      levels: {low: '핵심 용어부터', medium: '주요 개념과 관계까지', high: '조건과 설명까지 전체 점검'},
    },
    solar: {
      title: '태양계', grade: '중1 과학 Ⅶ',
      key: 'science-is-jo:solar-recall:v1',
      chapters: {1: '태양계의 구성', 2: '태양', 3: '지구의 운동', 4: '달의 운동', 0: '핵심 정리'},
      order: [1, 2, 3, 4, 0],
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
  const blankStore = s => {
    const v = readJSON(SUBJECTS[s].key, {});
    return {version: v.version || '', marks: (v.marks && typeof v.marks === 'object') ? v.marks : {}, view: v.view || {}};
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

  /* ---------- 자료 ---------- */
  async function load(s) {
    if (cache[s]) return cache[s];
    const [study, quiz] = await Promise.all([
      fetch(`data/${s}/study.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      // 문항이 아직 없는 단원도 있다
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
  function blankStats(s, data, filter = () => true) {
    const {marks} = blankStore(s);
    let total = 0, known = 0, review = 0;
    for (const p of data.pages) {
      if (!filter(p)) continue;
      for (const b of p.blanks || []) {
        total++;
        const m = marks[`${p.id}::${b.id}`];
        if (m === 'known') known++; else if (m === 'review') review++;
      }
    }
    return {total, known, review};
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
    document.title = '빈칸 학습실 | 과학이조선생';
    const cards = await Promise.all(Object.entries(SUBJECTS).map(async ([s, cfg]) => {
      let stats = '';
      try {
        const data = await load(s);
        const b = blankStats(s, data), q = quizStats(s, data);
        stats = `
          <div class="stat"><span>빈칸 외웠음</span><strong>${b.known} / ${b.total}</strong></div>${bar([[pct(b.known, b.total), 'ok'], [pct(b.review, b.total), 'review']])}
          ${q.total ? `<div class="stat"><span>시험 문제 맞힘</span><strong>${q.right} / ${q.total}</strong></div>${bar([[pct(q.right, q.total), 'ok'], [pct(q.wrong, q.total), 'bad']])}` : '<div class="stat"><span>시험 문제는 아직 없어요</span></div>'}
          ${q.wrong ? `<div class="stat"><span>다시 풀 문제</span><strong>${q.wrong}개</strong></div>` : ''}`;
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
        <h1><span>빈칸 학습실</span></h1>
        <p class="lead">승재쌤 손글씨 노트의 빈칸을 채우고, 수업 문항으로 확인해요. 로그인 없이 바로 쓰고, 기록은 지금 쓰는 기기에 남아요.</p>
      </section>
      <section class="subjects" aria-label="단원 고르기">${cards.join('')}</section>
      <section class="section" aria-labelledby="how-title">
        <h2 id="how-title">이렇게 공부해요</h2>
        <ol class="steps">
          <li class="card"><h3>빈칸 채우기</h3><p>손글씨 정리본의 빈칸을 머릿속으로 먼저 떠올린 뒤 눌러서 확인해요. 외웠으면 「외웠음」, 헷갈리면 「다시 보기」를 눌러요.</p></li>
          <li class="card"><h3>시험 문제 풀기</h3><p>객관식, 단답형, 서술형 문제를 10문제씩 풀어요. 객관식은 고르면 바로 해설이 나와요.</p></li>
          <li class="card"><h3>틀린 것만 다시</h3><p>틀린 문제와 다시 볼 빈칸이 오답함에 모여요. 맞힐 때까지 다시 풀면 오답함에서 빠져요.</p></li>
        </ol>
      </section>
      <section class="section">
        <div class="card storage-box">
          <h2>학습 기록</h2>
          <p>기록은 이 기기의 브라우저에만 저장돼요. 이름이나 학번은 받지 않고, 서버로 보내지 않아요. 브라우저 기록을 지우면 함께 지워지니, 기기를 바꿀 때는 파일로 옮겨 주세요.</p>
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
    document.getElementById('export-btn').onclick = () => {
      const payload = {app: 'science-recall', savedAt: new Date().toISOString(), quiz: quizStore()};
      for (const [s, cfg] of Object.entries(SUBJECTS)) payload[s] = blankStore(s);
      const blob = new Blob([JSON.stringify(payload)], {type: 'application/json'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `빈칸학습실_기록_${new Date().toISOString().slice(0, 10)}.json`;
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
        toast('기록을 불러왔어요.'); route();
      } catch (_) { toast('빈칸 학습실 기록 파일이 아니에요.'); }
      file.value = '';
    };
  }

  /* ---------- 단원 화면 ---------- */
  function renderSubject(s, data) {
    const cfg = SUBJECTS[s];
    document.title = `${cfg.title} | 빈칸 학습실`;
    const b = blankStats(s, data), q = quizStats(s, data);
    const store = blankStore(s);
    const lastPage = store.view && data.pages.find(p => p.id === store.view.pageId);
    const reviewCount = q.wrong + b.review;
    const hasQuiz = q.total > 0;
    const firstNotes = Object.values(cfg.collections)[0];
    const rows = cfg.order.filter(ch => data.pages.some(p => p.chapter === ch)).map(ch => {
      const bs = blankStats(s, data, p => p.chapter === ch);
      const qs = quizStats(s, data, x => x.chapter === ch);
      const firstPage = data.pages.find(p => p.chapter === ch && p.collection === 'notes') || data.pages.find(p => p.chapter === ch);
      return `<div class="card chapter">
        <h3><span class="num">${ch || '★'}</span>${esc(cfg.chapters[ch])}</h3>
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
          <p class="lead">빈칸 ${b.total}개${hasQuiz ? ` · 시험 문제 ${q.total}개` : ''}</p></div>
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
          <h3>시험 문제 풀기</h3>
          <p>${q.tried ? `${q.total}문제 중 ${q.tried}문제 풀었어요. 안 푼 문제부터 10개씩.` : '안 푼 문제부터 10문제씩 풀어요.'}</p>
          <span class="go">10문제 풀기 →</span>
        </a>` : ''}
        <a class="card action ${reviewCount ? '' : 'is-empty'}" href="#/${s}/review">
          <h3>${hasQuiz ? '틀린 것만 다시' : '다시 볼 빈칸'}</h3>
          <p>${reviewCount ? (hasQuiz ? `틀린 문제 ${q.wrong}개 · 다시 볼 빈칸 ${b.review}개` : `다시 볼 빈칸 ${b.review}개`) : '아직 오답함이 비어 있어요.'}</p>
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
      ['notes-blank-low.pdf', '손글씨 단권화 빈칸(하)', 'PDF'],
      ['notes-blank-medium.pdf', '손글씨 단권화 빈칸(중)', 'PDF'],
      ['notes-blank-high.pdf', '손글씨 단권화 빈칸(상)', 'PDF'],
      ['notes-answer.pdf', '손글씨 단권화 정답', 'PDF'],
    ],
    solar: [
      ['notes-blank-low.pdf', '손글씨 개념노트 빈칸(하)', 'PDF'],
      ['notes-blank-medium.pdf', '손글씨 개념노트 빈칸(중)', 'PDF'],
      ['notes-blank-high.pdf', '손글씨 개념노트 빈칸(상)', 'PDF'],
      ['notes-answer.pdf', '손글씨 개념노트 정답', 'PDF'],
    ],
  };

  /* ---------- 빈칸 화면 ---------- */
  function renderBlank(s, data, params) {
    const cfg = SUBJECTS[s];
    const store = blankStore(s);
    const v = store.view || {};
    const state = {
      collection: v.collection === 'cards' ? 'cards' : 'notes',
      difficulty: LEVEL_RANK[v.difficulty] !== undefined ? v.difficulty : 'medium',
      zoom: v.zoom || (innerWidth <= 760 ? 150 : 100),
      reviewOnly: params.get('review') === '1',
      pageId: params.get('page') || v.pageId,
    };
    const shown = new Set();
    let selected = null;
    // 이 단원에 실제로 있는 정리본 종류만
    const cols = Object.entries(cfg.collections).filter(([k]) => data.pages.some(p => p.collection === k));
    if (!cols.some(([k]) => k === state.collection)) state.collection = cols[0]?.[0] || 'notes';
    let page = data.pages.find(p => p.id === state.pageId);
    if (page) state.collection = page.collection;

    const pagesIn = () => data.pages.filter(p => p.collection === state.collection)
      .filter(p => !state.reviewOnly || (p.blanks || []).some(b => store.marks[`${p.id}::${b.id}`] === 'review'));
    if (!page || !pagesIn().includes(page)) page = pagesIn()[0] || null;

    const key = b => `${page.id}::${b.id}`;
    const active = b => LEVEL_RANK[b.minLevel] === undefined || LEVEL_RANK[b.minLevel] <= LEVEL_RANK[state.difficulty];
    const activeBlanks = () => (page?.blanks || []).filter(active)
      .filter(b => !state.reviewOnly || store.marks[key(b)] === 'review')
      .sort((a, b) => (a.y - b.y) || (a.x - b.x));
    const persist = () => {
      store.version = data.study.version;
      store.view = {collection: state.collection, chapter: 'all', pageId: page?.id, zoom: state.zoom, difficulty: state.difficulty};
      saveBlankStore(s, store);
    };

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
          <label class="check"><input type="checkbox" id="review-only" ${state.reviewOnly ? 'checked' : ''}> 다시 볼 빈칸만</label>
          <span class="grow"></span>
          <div class="seg" role="group" aria-label="확대">
            ${[100, 150, 200].map(z => `<button type="button" data-zoom="${z}" aria-pressed="${state.zoom === z}">${z}%</button>`).join('')}
          </div>
        </div>
        <div class="blank-layout">
          <section class="blank-main" aria-labelledby="page-title">
            <div class="page-head">
              <div><h2 id="page-title"></h2><div class="sub" id="page-sub"></div></div>
              <div class="page-nav">
                <button class="btn small" type="button" id="prev-page" aria-label="이전 쪽">←</button>
                <span class="page-progress" id="page-progress"></span>
                <button class="btn small" type="button" id="next-page" aria-label="다음 쪽">→</button>
              </div>
            </div>
            <div class="sheet-window" id="sheet-window"><div class="sheet" id="sheet"></div></div>
          </section>
          <aside class="card panel" id="panel" aria-label="빈칸 답 확인"></aside>
        </div>`;
      $view.querySelectorAll('[data-col]').forEach(btn => btn.onclick = () => {
        state.collection = btn.dataset.col; page = pagesIn()[0] || null; shown.clear(); selected = null; shell(); draw();
      });
      $view.querySelectorAll('[data-lv]').forEach(btn => btn.onclick = () => {
        state.difficulty = btn.dataset.lv; selected = null;
        $view.querySelectorAll('[data-lv]').forEach(x => x.setAttribute('aria-pressed', x === btn));
        toast(`난이도 ${LEVEL_LABEL[state.difficulty]}: ${cfg.levels[state.difficulty]}`); draw();
      });
      $view.querySelector('#review-only').onchange = e => {
        state.reviewOnly = e.target.checked;
        if (!pagesIn().includes(page)) page = pagesIn()[0] || null;
        selected = null; draw();
      };
      $view.querySelectorAll('[data-zoom]').forEach(btn => btn.onclick = () => {
        state.zoom = Number(btn.dataset.zoom);
        $view.querySelectorAll('[data-zoom]').forEach(x => x.setAttribute('aria-pressed', x === btn));
        document.getElementById('sheet').style.width = `${state.zoom}%`; persist();
      });
      $view.querySelector('#prev-page').onclick = () => movePage(-1);
      $view.querySelector('#next-page').onclick = () => movePage(1);
    }

    function movePage(d) {
      const list = pagesIn(); const i = list.indexOf(page);
      const next = list[i + d]; if (!next) return;
      page = next; shown.clear(); selected = null; draw();
      document.getElementById('sheet-window').scrollTo(0, 0);
      document.querySelector('.blank-main').scrollIntoView({block: 'start', behavior: 'smooth'});
    }

    function draw() {
      const list = pagesIn();
      const sheet = document.getElementById('sheet');
      if (!page) {
        sheet.innerHTML = '';
        document.getElementById('page-title').textContent = '다시 볼 빈칸이 없어요';
        document.getElementById('page-sub').textContent = '다시 보기로 표시한 빈칸이 여기 모여요.';
        document.getElementById('page-progress').textContent = '';
        document.getElementById('panel').innerHTML = `<p class="empty">다시 볼 빈칸이 없어요.<br>「다시 볼 빈칸만」을 끄면 모든 빈칸이 나와요.</p>`;
        return;
      }
      history.replaceState(null, '', `#/${s}/blank?page=${page.id}${state.reviewOnly ? '&review=1' : ''}`);
      persist();
      document.getElementById('page-title').textContent = page.title;
      document.getElementById('page-sub').textContent = `${cfg.collections[page.collection] || ''} · ${cfg.chapters[page.chapter]} · 난이도 ${LEVEL_LABEL[state.difficulty]}`;
      document.getElementById('page-progress').textContent = `${list.indexOf(page) + 1} / ${list.length}`;
      document.getElementById('prev-page').disabled = list.indexOf(page) <= 0;
      document.getElementById('next-page').disabled = list.indexOf(page) >= list.length - 1;
      sheet.style.width = `${state.zoom}%`;
      sheet.innerHTML = `<img class="page" src="${esc(page.image)}" alt="${esc(page.title)} 빈칸 정리본" width="${page.width}" height="${page.height}" draggable="false">`;
      const frag = document.createDocumentFragment();
      // 난이도 밖의 빈칸은 답을 채워 둔다
      for (const b of page.blanks || []) {
        if (active(b) && !(state.reviewOnly && store.marks[key(b)] !== 'review')) continue;
        if (!b.revealImage) continue;
        const img = document.createElement('img');
        img.className = 'restored'; img.src = b.revealImage; img.alt = '';
        Object.assign(img.style, {left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%`});
        frag.appendChild(img);
      }
      activeBlanks().forEach((b, i) => {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'blank'; btn.dataset.id = b.id;
        btn.setAttribute('aria-label', `빈칸 ${i + 1}`);
        Object.assign(btn.style, {left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%`});
        btn.onclick = () => { select(b, true); };
        frag.appendChild(btn);
      });
      sheet.appendChild(frag);
      paintBlanks();
      drawPanel();
    }

    function paintBlanks() {
      const blanks = activeBlanks();
      document.querySelectorAll('#sheet .blank').forEach(btn => {
        const b = blanks.find(x => x.id === btn.dataset.id); if (!b) return;
        const isShown = shown.has(b.id);
        const m = store.marks[key(b)];
        btn.classList.toggle('is-shown', isShown);
        btn.classList.toggle('is-selected', selected === b.id);
        btn.setAttribute('aria-pressed', selected === b.id);
        btn.innerHTML = (isShown && b.revealImage ? `<img src="${esc(b.revealImage)}" alt="">` : `<span class="num">${blanks.indexOf(b) + 1}</span>`)
          + (m ? `<span class="pin ${m}"></span>` : '');
        btn.setAttribute('aria-label', `빈칸 ${blanks.indexOf(b) + 1}${isShown ? `, 답 ${b.answer}` : ''}${m === 'known' ? ', 외웠음' : m === 'review' ? ', 다시 보기' : ''}`);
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
      if (store.marks[k] === value) delete store.marks[k]; else store.marks[k] = value;
      shown.add(b.id); persist(); paintBlanks(); drawPanel();
      if (store.marks[k] === 'known') setTimeout(nextBlank, 250);
    }

    function drawPanel() {
      const panel = document.getElementById('panel');
      const blanks = activeBlanks();
      const known = blanks.filter(b => store.marks[key(b)] === 'known').length;
      const b = blanks.find(x => x.id === selected);
      const list = pagesIn();
      const library = list.map(p => {
        const all = (p.blanks || []).filter(active);
        const k = all.filter(x => store.marks[`${p.id}::${x.id}`] === 'known').length;
        return `<button type="button" data-page="${p.id}" aria-current="${p === page}"><b>${esc(p.title)}</b><span>${k}/${all.length}</span></button>`;
      }).join('');
      let body;
      if (!b) {
        body = `<div class="answer is-hidden">빈칸을 누르거나 아래 단추로 시작해요.</div>
          <p class="note">답을 보기 전에 머릿속으로 먼저 떠올려 보세요. 답만 보고 넘어가면 외웠음으로 기록되지 않아요.</p>
          <button class="btn primary" type="button" id="next-blank">${blanks.length ? '첫 빈칸부터 →' : '이 쪽에는 빈칸이 없어요'}</button>`;
      } else {
        const isShown = shown.has(b.id);
        const m = store.marks[key(b)];
        const ctx = (b.contexts && b.contexts[state.difficulty]) || b.context || '';
        body = `
          <div class="answer ${isShown ? '' : 'is-hidden'}">${isShown ? `<mark>${esc(b.answer)}</mark>` : '무엇이 들어갈까요?'}</div>
          ${!isShown && b.hint ? `<div class="hint">힌트: ${esc(b.hint)}</div>` : ''}
          ${isShown && ctx ? `<div class="context">${esc(ctx.replace('[ 빈칸 ]', `[ ${b.answer} ]`))}</div>` : ''}
          ${isShown ? `<div class="mark-row">
              <button class="btn ${m === 'known' ? 'ok' : ''}" type="button" id="mark-known" aria-pressed="${m === 'known'}">✓ 외웠음</button>
              <button class="btn ${m === 'review' ? 'review' : ''}" type="button" id="mark-review" aria-pressed="${m === 'review'}">다시 보기</button>
            </div>` : `<button class="btn ink" type="button" id="reveal">답 보기</button>`}
          <button class="btn primary" type="button" id="next-blank">다음 빈칸 →</button>`;
      }
      panel.innerHTML = `
        <div class="kicker"><span>${b ? `빈칸 ${blanks.indexOf(b) + 1} / ${blanks.length}` : `이 쪽 빈칸 ${blanks.length}개`}</span><span>외웠음 ${known}/${blanks.length}</span></div>
        ${bar([[pct(known, blanks.length), 'ok']])}
        ${body}
        <details class="side-only" ${innerWidth > 860 ? 'open' : ''}><summary>쪽 목록 (${list.length})</summary><div class="page-list">${library}</div></details>`;
      panel.querySelector('#next-blank')?.addEventListener('click', nextBlank);
      panel.querySelector('#reveal')?.addEventListener('click', () => select(b, true));
      panel.querySelector('#mark-known')?.addEventListener('click', () => mark(b, 'known'));
      panel.querySelector('#mark-review')?.addEventListener('click', () => mark(b, 'review'));
      panel.querySelectorAll('[data-page]').forEach(btn => btn.onclick = () => {
        page = data.pages.find(p => p.id === btn.dataset.page); shown.clear(); selected = null; draw();
      });
    }

    const onKey = e => {
      if (e.target.closest('input,select,textarea')) return;
      if (e.key === 'ArrowRight') movePage(1);
      else if (e.key === 'ArrowLeft') movePage(-1);
      else if (e.key === 'Enter' || e.key === ' ') {
        if (e.target.closest('button')) return;
        e.preventDefault();
        const b = activeBlanks().find(x => x.id === selected);
        if (b && !shown.has(b.id)) select(b, true); else nextBlank();
      }
    };
    document.addEventListener('keydown', onKey);
    cleanup = () => document.removeEventListener('keydown', onKey);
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
    document.title = `시험 문제 · ${cfg.title}`;

    if (!items.length) {
      $view.innerHTML = `<div class="quiz-wrap"><a class="crumb" href="#/${s}">← ${esc(cfg.title)}</a>
        <div class="card empty">${!data.quiz.length
          ? `<h2>이 단원은 아직 시험 문제가 없어요</h2><p>빈칸 채우기로 먼저 공부해요.</p><a class="btn primary" href="#/${s}/blank">빈칸 채우기</a>`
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
      <p class="lead">${hasQuiz ? '틀린 문제는 다시 맞히면 빠지고, 다시 볼 빈칸은 외웠음으로 바꾸면 빠져요.' : '다시 볼 빈칸은 외웠음으로 바꾸면 빠져요.'}</p>
      <div class="review-grid section" style="margin-top:16px">
        ${hasQuiz ? `<div class="card review-card">
          <h2>틀린 문제</h2><div class="big">${wrongQs.length}</div>
          <p>${byCh.length ? byCh.map(([ch, n]) => `${cfg.chapters[ch]} ${n}`).join(' · ') : '아직 틀린 문제가 없어요.'}</p>
          ${wrongQs.length ? `<a class="btn primary" href="#/${s}/quiz?mode=wrong">다시 풀기 →</a>` : `<a class="btn" href="#/${s}/quiz?ch=all">문제 풀러 가기</a>`}
          ${wrongQs.length ? `<ul class="wrong-list">${wrongQs.slice(0, 12).map(x => `<li><span>${esc(x.topic)}</span><span>${rec[x.id].n}번 풂</span></li>`).join('')}</ul>` : ''}
        </div>` : ''}
        <div class="card review-card">
          <h2>다시 볼 빈칸</h2><div class="big">${b.review}</div>
          <p>빈칸 ${b.total}개 중 외웠음 ${b.known}개</p>
          ${b.review ? `<a class="btn primary" href="#/${s}/blank?review=1">다시 볼 빈칸만 보기 →</a>` : `<a class="btn" href="#/${s}/blank">빈칸 채우러 가기</a>`}
        </div>
        ${hasQuiz ? `<div class="card review-card">
          <h2>아직 안 푼 문제</h2><div class="big">${q.total - q.tried}</div>
          <p>시험 문제 ${q.total}개 중 ${q.tried}개를 풀었어요.</p>
          <a class="btn" href="#/${s}/quiz?ch=all">안 푼 문제 풀기 →</a>
        </div>` : ''}
      </div>`;
  }

  /* ---------- 시작 ---------- */
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !/^(localhost|127\.)/.test(location.hostname)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  route();
})();
