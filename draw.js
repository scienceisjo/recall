/* Recall Note — 「기억으로 그리기」 도구: 그림판 · 그림 기록 저장 · 작은 그림 · 비교 카드
 * 그린 획은 쪽 그림 기준 백분율 좌표로 저장한다. 화면 크기가 달라도 같은 자리에 다시 그릴 수 있다.
 *   획 = {c: 색, w: 굵기(쪽 너비의 %), e: 1이면 지우개, p: [x, y, x, y, …](쪽 %)}
 * 그림 기록은 이 기기의 IndexedDB(science-recall-draw)에만 남는다. 서버로 보내지 않는다.
 * 학습 흐름(근거는 README 「내가 만들기」): 지운 자리에 기억으로 그리기 → 원본 보기 전에 얼마나 맞을지 고르기
 *   → 원본과 겹쳐 보며 빨간 펜으로 고치기 → 스스로 매기기(외웠음이면 1·3·7·14·30일 뒤 다시)
 */
'use strict';
(() => {
  const PAPER = '#fffefa', GRID = 'rgba(96,140,178,.16)', INK = '#24303b', RED = '#c0392b', BLUE = '#2a67a8';
  const FONT = "'NoteHand', 'Malgun Gothic', sans-serif";

  /* ---------- 그림 기록 저장(IndexedDB, 안 되면 이 화면에서만 기억) ---------- */
  const mem = new Map();
  let dbp = null;
  function openDb() {
    if (!dbp) dbp = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('science-recall-draw', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('draw');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
    return dbp;
  }
  function tx(mode, fn) {
    return openDb().then(db => new Promise((res, rej) => {
      const t = db.transaction('draw', mode);
      const req = fn(t.objectStore('draw'));
      t.oncomplete = () => res(req ? req.result : undefined);
      t.onerror = t.onabort = () => rej(t.error);
    }));
  }
  const store = {
    get: k => tx('readonly', s => s.get(k)).then(v => v ?? mem.get(k)).catch(() => mem.get(k)),
    set: (k, v) => { mem.set(k, v); return tx('readwrite', s => s.put(v, k)).catch(() => {}); },
    del: k => { mem.delete(k); return tx('readwrite', s => s.delete(k)).catch(() => {}); },
    // 기록 파일로 옮길 때 쓴다: [[열쇠, 기록], …]
    entries: () => openDb().then(db => new Promise((res, rej) => {
      const out = [];
      const t = db.transaction('draw', 'readonly');
      const c = t.objectStore('draw').openCursor();
      c.onsuccess = () => { const cur = c.result; if (cur) { out.push([cur.key, cur.value]); cur.continue(); } };
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
    })).catch(() => [...mem.entries()]),
  };

  /* ---------- 쪽 그림 그리기 ---------- */
  const imgs = new Map();
  function loadImg(src) {
    if (!imgs.has(src)) imgs.set(src, new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => { imgs.delete(src); rej(new Error(src)); };
      im.src = src;
    }));
    return imgs.get(src);
  }
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  // 쪽 백분율 사각형 r 을 화면 칸 box 에 맞추는 변환
  const mapper = (r, box) => (x, y) => [box.x + (x - r.x) / r.w * box.w, box.y + (y - r.y) / r.h * box.h];

  // 쪽의 한 부분(r)을 box 에 그린다. overlays = 그 위에 덮을 빈칸 답 그림(revealImage)
  async function paintRegion(ctx, page, r, box, overlays = []) {
    const base = await loadImg(page.image);
    const W = base.naturalWidth, H = base.naturalHeight;
    ctx.drawImage(base, r.x / 100 * W, r.y / 100 * H, r.w / 100 * W, r.h / 100 * H, box.x, box.y, box.w, box.h);
    const list = overlays.filter(b => b.revealImage && hit(b, r));
    const loaded = await Promise.all(list.map(b => loadImg(b.revealImage).then(im => [b, im]).catch(() => null)));
    const m = mapper(r, box);
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
    for (const it of loaded) {
      if (!it) continue;
      const [b, im] = it;
      const [x, y] = m(b.x, b.y);
      ctx.drawImage(im, x, y, b.w / r.w * box.w, b.h / r.h * box.h);
    }
    ctx.restore();
  }
  // 지운 자리: 모눈종이로 덮고(그림판에서는) 빨간 점선으로 테두리
  function paintErased(ctx, crop, region, box, outline) {
    const [x0, y0] = mapper(crop, box)(region.x, region.y);
    const w = region.w / crop.w * box.w, h = region.h / crop.h * box.h;
    ctx.save();
    ctx.fillStyle = PAPER; ctx.fillRect(x0, y0, w, h);
    const step = Math.max(8, box.w / crop.w * 1.6); // 모눈 한 칸 = 쪽 너비의 1.6%
    ctx.strokeStyle = GRID; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = x0 + step; x < x0 + w; x += step) { ctx.moveTo(Math.round(x) + .5, y0); ctx.lineTo(Math.round(x) + .5, y0 + h); }
    for (let y = y0 + step; y < y0 + h; y += step) { ctx.moveTo(x0, Math.round(y) + .5); ctx.lineTo(x0 + w, Math.round(y) + .5); }
    ctx.stroke();
    if (outline) {
      ctx.setLineDash([Math.max(6, box.w / 120), Math.max(5, box.w / 160)]);
      ctx.strokeStyle = 'rgba(192,57,43,.6)'; ctx.lineWidth = Math.max(1.5, box.w / 500);
      ctx.strokeRect(x0 + 1, y0 + 1, w - 2, h - 2);
    }
    ctx.restore();
  }
  function strokePath(ctx, s, m, k) {
    const p = s.p;
    if (!p || p.length < 2) return;
    ctx.globalCompositeOperation = s.e ? 'destination-out' : 'source-over';
    ctx.strokeStyle = ctx.fillStyle = s.c || INK;
    const lw = Math.max(.8, s.w * k);
    ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const [x0, y0] = m(p[0], p[1]);
    ctx.beginPath();
    if (p.length <= 2) { ctx.arc(x0, y0, lw / 2, 0, Math.PI * 2); ctx.fill(); return; }
    ctx.moveTo(x0, y0);
    for (let i = 2; i < p.length - 2; i += 2) {
      const [x1, y1] = m(p[i], p[i + 1]);
      const [x2, y2] = m(p[i + 2], p[i + 3]);
      ctx.quadraticCurveTo(x1, y1, (x1 + x2) / 2, (y1 + y2) / 2);
    }
    const [xl, yl] = m(p[p.length - 2], p[p.length - 1]);
    ctx.lineTo(xl, yl); ctx.stroke();
  }
  // 획만 따로 판에 그린다(지우개가 바탕 그림까지 지우지 않게)
  function inkLayer(strokes, crop, w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    const ctx = c.getContext('2d');
    const box = {x: 0, y: 0, w: c.width, h: c.height};
    const m = mapper(crop, box), k = box.w / crop.w;
    for (const s of strokes || []) strokePath(ctx, s, m, k);
    ctx.globalCompositeOperation = 'source-over';
    return c;
  }
  // 정리본 위 지운 자리에 올릴 작은 그림
  function thumb(canvas, strokes, region, page) {
    let w = region.w / 100 * page.width, h = region.h / 100 * page.height;
    const f = Math.min(1, 900 / Math.max(w, h));
    w = Math.round(w * f); h = Math.round(h * f);
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(inkLayer(strokes, region, w, h), 0, 0);
  }
  // 내 빈칸 답: 가린 부분의 원본(빈칸 답까지 채운 모습)을 잘라 보여 준다
  async function answerCrop(canvas, page, r, answers, maxW = 600) {
    let w = r.w / 100 * page.width, h = r.h / 100 * page.height;
    const f = Math.min(2.2, maxW / w);
    canvas.width = Math.max(1, Math.round(w * f)); canvas.height = Math.max(1, Math.round(h * f));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    await paintRegion(ctx, page, r, {x: 0, y: 0, w: canvas.width, h: canvas.height}, answers);
  }
  // 그림판에 보일 범위: 지운 자리 둘레를 조금 넓혀 이름표·화살표 같은 실마리가 보이게
  function cropOf(r) {
    const mx = Math.max(3, r.w * .18), my = Math.max(2.2, r.h * .18);
    const x = Math.max(0, r.x - mx), y = Math.max(0, r.y - my);
    return {x, y, w: Math.min(100, r.x + r.w + mx) - x, h: Math.min(100, r.y + r.h + my) - y};
  }
  const kstDate = () => {
    const d = new Date(Date.now() + 9 * 3600e3);
    return `${d.getUTCFullYear()}. ${d.getUTCMonth() + 1}. ${d.getUTCDate()}.`;
  };

  /* ---------- 비교 카드(인스타 세로 1080×1350) ---------- */
  async function makeCard(o, strokes) {
    const W = 1080, H = 1350;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    try { await document.fonts.load(`48px ${FONT}`); } catch (_) { /* 글꼴이 없으면 기본 글꼴 */ }
    ctx.fillStyle = '#fcfbf7'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(96,140,178,.13)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 36; x < W; x += 36) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); }
    for (let y = 36; y < H; y += 36) { ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); }
    ctx.stroke();
    // 손글씨를 화면과 같은 진하기로(글자 둘레에 같은 색 선)
    const text = (t, x, y, size, color, align = 'left') => {
      ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = color; ctx.fillText(t, x, y);
      ctx.lineWidth = size * .03; ctx.strokeStyle = color; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y);
    };
    const title = '기억으로 그리기 챌린지';
    ctx.font = `64px ${FONT}`;
    const tw = ctx.measureText(title).width;
    ctx.fillStyle = 'rgba(255,220,80,.72)'; ctx.fillRect(54, 92, tw + 14, 34);
    text(title, 60, 120, 64, INK);
    text(`${o.unit} · ${o.title}`, 60, 172, 32, '#55626e');

    const crop = cropOf(o.region);
    const aspect = (crop.w * o.page.width) / (crop.h * o.page.height);
    const regionAnswers = o.answers.filter(b => hit(b, o.region));
    const gap = 34, lab = 52, top = 210, room = 1040;
    // 나란히 놓기와 위아래 놓기 중 그림이 더 크게 보이는 쪽을 고른다(세로로 긴 그림은 나란히)
    const fit = (w, h) => (w / aspect <= h ? [w, w / aspect] : [h * aspect, h]);
    const [sw, sh] = fit((960 - gap) / 2, room - lab), [tw2, th2] = fit(960, (room - gap) / 2 - lab);
    const side = sw * sh > tw2 * th2;
    const [iw, ih] = side ? [sw, sh] : [tw2, th2];
    const totalW = side ? iw * 2 + gap : iw, totalH = side ? lab + ih : 2 * (lab + ih) + gap;
    const x0 = (W - totalW) / 2, y0 = top + Math.max(0, (room - totalH) / 2);
    const panel = async (i, label, color, mine) => {
      const x = side ? x0 + i * (iw + gap) : x0, y = side ? y0 : y0 + i * (lab + ih + gap);
      text(label, x, y + 38, 40, color);
      const box = {x, y: y + lab, w: iw, h: ih};
      ctx.fillStyle = '#fff'; ctx.fillRect(box.x, box.y, box.w, box.h);
      await paintRegion(ctx, o.page, crop, box, mine ? o.context : o.context.concat(regionAnswers));
      if (mine) {
        paintErased(ctx, crop, o.region, box, false);
        ctx.drawImage(inkLayer(strokes, crop, box.w, box.h), box.x, box.y);
      }
      ctx.strokeStyle = '#c2bcad'; ctx.lineWidth = 2; ctx.setLineDash([]);
      ctx.strokeRect(box.x, box.y, box.w, box.h);
    };
    await panel(0, '내가 기억으로 그린 것', RED, true);
    await panel(1, '원본', INK, false);
    text(kstDate(), 60, H - 46, 30, '#7d8892');
    text('Recall Note · @science_is_jo', W - 60, H - 46, 30, '#7d8892', 'right');
    return cv;
  }
  async function saveCard(cv, name) {
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    if (!blob) throw new Error('card');
    // 휴대폰·태블릿은 공유 창(인스타 스토리·카톡으로 바로), 노트북은 파일로 저장
    if (matchMedia('(pointer: coarse)').matches && typeof File === 'function' && navigator.canShare) {
      const file = new File([blob], name, {type: 'image/png'});
      if (navigator.canShare({files: [file]})) {
        try { await navigator.share({files: [file]}); return 'shared'; }
        catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return 'saved';
  }

  /* ---------- 그림판 ---------- */
  let current = null;
  /* o = {unit, title, page, region, context, answers, saved, fresh, opener, onSave(rec), onRate(value, pred), toast(msg)}
   * context: 바탕에 채워 보여 줄 빈칸들(정리본에서 답이 채워진 것) · answers: 원본에 쓸 모든 빈칸 답 */
  function openPad(o) {
    if (current) current.close();
    const crop = cropOf(o.region);
    const reuse = !!(o.saved && !o.fresh && o.saved.strokes && o.saved.strokes.length);
    let strokes = reuse ? o.saved.strokes.slice() : [];
    let phase = reuse ? 'compare' : 'draw';
    let pred = reuse ? (o.saved.pred || null) : null;
    let view = 'both', pen = reuse ? RED : INK, size = 3, erase = false;
    let undo = [], dirty = false, cur = null, penSeen = false;
    let peek = null, SW = 0, SH = 0, token = 0;

    const root = document.createElement('div');
    root.className = 'pad';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'pad-title');
    root.innerHTML = `
      <div class="pad-top">
        <div><h2 id="pad-title"><span>기억으로 그리기</span></h2><div class="pad-sub">${esc(o.unit)} · ${esc(o.title)}</div></div>
        <button class="btn small" type="button" data-act="close">닫기</button>
      </div>
      <div class="pad-tools" role="toolbar" aria-label="그리기 도구">
        <div class="pens">
          <button type="button" data-pen="${INK}" aria-label="검정 펜"><i style="background:${INK}"></i></button>
          <button type="button" data-pen="${RED}" aria-label="빨간 펜"><i style="background:${RED}"></i></button>
          <button type="button" data-pen="${BLUE}" aria-label="파란 펜"><i style="background:${BLUE}"></i></button>
          <button type="button" data-pen="erase" class="eraser">지우개</button>
        </div>
        <div class="seg" role="group" aria-label="펜 굵기"><button type="button" data-size="3">가늘게</button><button type="button" data-size="6">굵게</button></div>
        <span class="grow"></span>
        <button class="btn small" type="button" data-act="undo">되돌리기</button>
        <button class="btn small ghost" type="button" data-act="clear">모두 지우기</button>
      </div>
      <div class="pad-stage-wrap"><div class="pad-stage">
        <canvas class="pad-bg" aria-hidden="true"></canvas>
        <canvas class="pad-orig" aria-hidden="true"></canvas>
        <canvas class="pad-ink" aria-label="그리는 곳. 빨간 점선 안에 기억나는 대로 그려요."></canvas>
        <div class="pad-peek" hidden></div>
      </div></div>
      <div class="pad-foot" aria-live="polite"></div>`;
    document.body.appendChild(root);
    document.documentElement.classList.add('pad-open');
    const $ = sel => root.querySelector(sel);
    const wrap = $('.pad-stage-wrap'), stage = $('.pad-stage'), bg = $('.pad-bg'), orig = $('.pad-orig'), ink = $('.pad-ink');
    const foot = $('.pad-foot'), peekEl = $('.pad-peek');

    async function layout() {
      const aw = wrap.clientWidth - 8, ah = wrap.clientHeight - 8;
      const aspect = (crop.w * o.page.width) / (crop.h * o.page.height);
      let w = aw, h = w / aspect;
      if (h > ah) { h = ah; w = h * aspect; }
      w = Math.floor(w); h = Math.floor(h);
      if (w < 40 || h < 40 || (w === SW && h === SH)) return;
      SW = w; SH = h;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      stage.style.width = `${w}px`; stage.style.height = `${h}px`;
      for (const c of [bg, orig, ink]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      const box = {x: 0, y: 0, w: bg.width, h: bg.height};
      const my = ++token;
      redraw();
      const bctx = bg.getContext('2d');
      bctx.fillStyle = '#fff'; bctx.fillRect(0, 0, box.w, box.h);
      try { await paintRegion(bctx, o.page, crop, box, o.context); } catch (_) { /* 그림을 못 불러와도 그리기는 된다 */ }
      if (my !== token) return;
      paintErased(bctx, crop, o.region, box, true);
      // 원본은 지운 자리 안쪽만(바깥은 바탕과 같으므로)
      const octx = orig.getContext('2d');
      octx.clearRect(0, 0, box.w, box.h);
      const [rx, ry] = mapper(crop, box)(o.region.x, o.region.y);
      const rw = o.region.w / crop.w * box.w, rh = o.region.h / crop.h * box.h;
      octx.save(); octx.beginPath(); octx.rect(rx, ry, rw, rh); octx.clip();
      try { await paintRegion(octx, o.page, crop, box, o.context.concat(o.answers.filter(b => hit(b, o.region)))); } catch (_) { /* 위와 같음 */ }
      octx.restore();
    }
    function redraw() {
      const ctx = ink.getContext('2d');
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, ink.width, ink.height);
      if (strokes.length) ctx.drawImage(inkLayer(strokes, crop, ink.width, ink.height), 0, 0);
    }
    const pxPerPct = () => SW / crop.w; // 화면 px ÷ 쪽 %
    function toPct(e) {
      const r = ink.getBoundingClientRect();
      const x = crop.x + (e.clientX - r.left) / r.width * crop.w;
      const y = crop.y + (e.clientY - r.top) / r.height * crop.h;
      return [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000];
    }
    function seg(s) {
      const p = s.p, n = p.length;
      const ctx = ink.getContext('2d');
      const box = {x: 0, y: 0, w: ink.width, h: ink.height};
      const m = mapper(crop, box);
      ctx.globalCompositeOperation = s.e ? 'destination-out' : 'source-over';
      ctx.strokeStyle = ctx.fillStyle = s.c;
      ctx.lineWidth = s.w * box.w / crop.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const [x1, y1] = m(p[n - 2], p[n - 1]);
      ctx.beginPath();
      if (n <= 2) { ctx.arc(x1, y1, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); }
      else { const [x0, y0] = m(p[n - 4], p[n - 3]); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
      ctx.globalCompositeOperation = 'source-over';
    }

    ink.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.pointerType === 'pen') penSeen = true;
      else if (e.pointerType === 'touch' && penSeen) return; // 펜을 쓰면 손바닥 닿는 것은 무시
      if (cur || !SW) return;
      e.preventDefault();
      stopPeek();
      try { ink.setPointerCapture(e.pointerId); } catch (_) { /* 없어도 그려진다 */ }
      const s = {c: erase ? '#000' : pen, w: +((erase ? 24 : size) / pxPerPct()).toFixed(3), p: toPct(e)};
      if (erase) s.e = 1;
      cur = {id: e.pointerId, s};
      strokes.push(s); undo.push({t: 'add'}); dirty = true;
      seg(s);
      if (strokes.length === 1 && phase === 'draw') syncFoot();
    });
    ink.addEventListener('pointermove', e => {
      if (!cur || e.pointerId !== cur.id) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (evs.length ? evs : [e])) {
        const [x, y] = toPct(ev);
        const p = cur.s.p;
        if (Math.hypot((x - p[p.length - 2]) * pxPerPct(), (y - p[p.length - 1]) * SH / crop.h) < 1.5) continue;
        p.push(x, y); seg(cur.s);
      }
    });
    const endStroke = e => { if (!cur || e.pointerId !== cur.id) return; cur = null; redraw(); };
    ink.addEventListener('pointerup', endStroke);
    ink.addEventListener('pointercancel', endStroke);

    function stopPeek() {
      if (!peek) return;
      clearInterval(peek); peek = null; peekEl.hidden = true; applyView();
      syncFoot();
    }
    function startPeek() {
      let n = 10;
      peekEl.hidden = false; peekEl.textContent = `외우는 중 ${n}`;
      orig.style.opacity = '1';
      peek = setInterval(() => {
        n -= 1;
        if (n <= 0) { stopPeek(); say('이제 가렸어요. 기억나는 대로 그려요.'); return; }
        peekEl.textContent = `외우는 중 ${n}`;
      }, 1000);
      syncFoot();
    }
    function applyView() {
      if (peek) return;
      orig.style.opacity = phase !== 'compare' ? '0' : view === 'mine' ? '0' : view === 'both' ? '.45' : '1';
      ink.style.opacity = phase === 'compare' && view === 'orig' ? '0' : '1';
      root.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
    }
    function syncTools() {
      root.querySelectorAll('[data-pen]').forEach(b => b.setAttribute('aria-pressed', erase ? b.dataset.pen === 'erase' : b.dataset.pen === pen));
      root.querySelectorAll('[data-size]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.size === size));
    }
    function say(msg) { if (o.toast) o.toast(msg); }
    function syncFoot() {
      const has = strokes.length > 0;
      if (phase === 'draw') {
        foot.innerHTML = `
          <p class="pad-help">빨간 점선 안이 지운 자리예요. 잘 그릴 필요 없어요. 기억나는 대로 그리고, 이름표와 화살표까지 넣어 보세요.</p>
          <div class="row">
            ${has ? '' : `<button class="btn" type="button" data-act="peek" ${peek ? 'disabled' : ''}>${peek ? '보는 중…' : '10초 보고 시작'}</button>`}
            <span class="grow"></span>
            <button class="btn primary" type="button" data-act="done" ${has ? '' : 'disabled'}>다 그렸어요</button>
          </div>`;
      } else if (phase === 'predict') {
        foot.innerHTML = `
          <p class="pad-help"><b>원본을 보기 전에</b> 골라요. 원본과 얼마나 같을까요?</p>
          <div class="row">
            <button class="btn" type="button" data-pred="high">거의 다 맞을 것 같아요</button>
            <button class="btn" type="button" data-pred="mid">반쯤</button>
            <button class="btn" type="button" data-pred="low">잘 모르겠어요</button>
          </div>`;
      } else {
        foot.innerHTML = `
          <div class="row">
            <div class="seg" role="group" aria-label="비교해서 보기">
              <button type="button" data-view="mine">내 그림</button><button type="button" data-view="both">겹쳐 보기</button><button type="button" data-view="orig">원본</button>
            </div>
            <span class="grow"></span>
            <button class="btn small" type="button" data-act="card">비교 카드 저장</button>
          </div>
          <p class="pad-help">빠진 곳은 빨간 펜으로 고쳐 그려요. 그다음 스스로 매겨요.</p>
          <div class="row">
            <button class="btn ok" type="button" data-rate="known">✓ 거의 같아요</button>
            <button class="btn review" type="button" data-rate="review">다시 볼래요</button>
            <span class="grow"></span>
            <button class="btn small ghost" type="button" data-act="again">처음부터 다시 그리기</button>
          </div>`;
      }
      applyView();
    }
    function record(extra = {}) {
      const prev = o.saved || {};
      return {strokes: strokes.slice(), pred, rate: prev.rate || null, n: prev.n || 0, t: Date.now(), ...extra};
    }
    function save(extra) { dirty = false; const rec = record(extra); o.saved = rec; o.onSave && o.onSave(rec); }

    root.addEventListener('click', async e => {
      const t = e.target.closest('button');
      if (!t || t.disabled) return;
      if (t.dataset.pen) {
        if (t.dataset.pen === 'erase') erase = true; else { erase = false; pen = t.dataset.pen; }
        syncTools(); return;
      }
      if (t.dataset.size) { size = +t.dataset.size; erase = false; syncTools(); return; }
      if (t.dataset.view) { view = t.dataset.view; applyView(); return; }
      if (t.dataset.pred) {
        pred = t.dataset.pred; phase = 'compare'; view = 'both';
        pen = RED; erase = false; syncTools(); syncFoot(); save();
        say(pred === 'high' ? '자신 있게 골랐어요. 원본과 겹쳐 보고 다른 곳을 찾아봐요.' : '원본과 겹쳐 보고 빠진 곳을 찾아봐요.');
        return;
      }
      if (t.dataset.rate) {
        save({rate: t.dataset.rate, n: (o.saved && o.saved.n || 0) + 1});
        const value = t.dataset.rate;
        close(false);
        o.onRate && o.onRate(value, pred);
        return;
      }
      switch (t.dataset.act) {
        case 'close': close(); break;
        case 'undo': {
          const op = undo.pop(); if (!op) break;
          if (op.t === 'add') strokes.pop(); else if (op.t === 'clear') strokes = op.prev;
          dirty = true; redraw(); if (phase === 'draw') syncFoot();
          break;
        }
        case 'clear':
          if (!strokes.length) break;
          undo.push({t: 'clear', prev: strokes}); strokes = []; dirty = true; redraw();
          if (phase === 'draw') syncFoot();
          break;
        case 'peek': startPeek(); break;
        case 'done': phase = 'predict'; syncFoot(); save(); break;
        case 'again':
          strokes = []; undo = []; pred = null; phase = 'draw'; pen = INK; erase = false;
          dirty = true; syncTools(); redraw(); syncFoot();
          break;
        case 'card': {
          const label = t.textContent;
          t.disabled = true; t.textContent = '만드는 중…';
          try {
            const cv = await makeCard(o, strokes);
            const r = await saveCard(cv, `기억으로그리기_${o.unit}_${Date.now().toString(36)}.png`.replace(/\s+/g, ''));
            if (r === 'saved') say('비교 카드를 저장했어요.');
          } catch (_) { say('카드를 만들지 못했어요. 다시 눌러 보세요.'); }
          t.disabled = false; t.textContent = label;
          break;
        }
      }
    });
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); root.querySelector('[data-act="undo"]').click(); }
    };
    document.addEventListener('keydown', onKey);
    const ro = window.ResizeObserver ? new ResizeObserver(() => layout()) : null;
    if (ro) ro.observe(wrap); else window.addEventListener('resize', layout);

    function close(saveIt = true) {
      if (!root.isConnected) return;
      if (saveIt && dirty && strokes.length) save();
      if (peek) clearInterval(peek);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', layout);
      document.removeEventListener('keydown', onKey);
      root.remove();
      document.documentElement.classList.remove('pad-open');
      current = null;
      if (o.onClose) o.onClose();
      if (o.opener && o.opener.isConnected) o.opener.focus({preventScroll: true});
    }
    current = {close};
    syncTools(); syncFoot();
    requestAnimationFrame(() => { layout(); $('[data-act="close"]').focus({preventScroll: true}); });
  }
  function esc(t) { return String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])); }

  window.RecallDraw = {store, openPad, thumb, answerCrop, makeCard, closePad: () => current && current.close()};
})();
