# 빈칸 학습실 통합판 (전기와 자기 · 별과 우주 · 동물과 에너지 · 태양계)

2026-11-23 Claude Code 가 만듦. 예전 단독판 두 개(`codex-work\electric-recall-github`, `codex-work\stars-recall`)를 한 앱으로 합치고 시험형 문항과 오답함을 붙인 판이다. 단독판 폴더는 건드리지 않았다(읽기만 함).

## 구성
- `index.html` · `app.css` · `app.js` — 빌드 없이 도는 정적 앱. 화면: 처음 → 단원 → 빈칸 채우기 / 시험 문제 / 오답함
- `draw.js` — 「기억으로 그리기」 판(`window.RecallDraw`): 그리기 · 원본 비교 · 비교 카드 그림 · 그림 저장(IndexedDB). app.js 보다 먼저 불러온다
- `data/<electric|stars>/study.json` + `img/` — 손글씨 단권화·카드 빈칸(단독판 STUDY 그대로)
- `data/<electric|stars>/quiz.json` + `q/` — 학습지 스튜디오 확인문제·중단원 확인 문제 JSON 에서 뽑은 문항(전기 102, 별 105)
- `downloads/` — 단독판의 빈칸 PDF
- `sw.js` · `manifest.webmanifest` — 한 번 연 화면은 오프라인에서도 열림(localhost 에서는 등록 안 함)
- `tools/build_data.py` — 원본에서 전기·별 data·downloads 를 다시 만든다: `python -I tools/build_data.py` (끝에 `quiz_fixes.py` 를 부른다)
- `tools/quiz_fixes.py` — 2026-12-02 문항 점검(손글씨 단권화 기준)에서 고친 것. id 로 찾아 고치고, 여러 번 돌려도 같다
- `tools/build_new_units.py` — 동물과 에너지(`animal`)·태양계(`solar`) 손글씨 노트 PDF 에서 빈칸 자료를 만든다: `python -I tools/build_new_units.py`
  - 빈칸 목록(답 · 난이도 · 옆 칸 문장)은 이 파일 안 `ANIMAL` · `SOLAR` 에 있다. 빈칸을 바꾸려면 여기를 고치고 다시 돌린다
  - PDF 글자 위치로 빈칸을 잡고, 글자를 지운 뒤 옅은 상자를 그린다 → 앱 그림(webp) · 정답 조각(png) · 난이도별 빈칸 PDF · 정답 PDF
  - 옆 칸 문장에서 이 빈칸은 `[ 빈칸 ]`, 같은 줄의 다른 빈칸은 `[ ··· ]` (앱이 답을 보여 줄 때 첫 `[ 빈칸 ]` 자리에 넣으므로)
- `tools/make_font.py` — 손글씨 글꼴(나눔바른히피)에서 앱에 쓰는 글자만 `fonts/notehand.woff2` 로 자른다. 화면 글자나 자료를 바꾸면 다시 돌린다

## 학습 기록
- 서버 없음. 모두 그 기기 브라우저 localStorage.
- 빈칸 기록 키는 단독판과 같다(`science-is-jo:electric-recall:v1`, `science-is-jo:stars-recall:v1`). scienceisjo.github.io 아래에 올리면 단독판에서 쓰던 기록이 이어진다.
- 빈칸 기록 안: `marks`(빈칸 key → `known`/`review`) · `view` · `due`(key → `{lv, d}` 다음에 볼 날, KST) · `mine`(쪽 id → 학생이 만든 빈칸·그림 목록 `{id:'my-…', k:'w'|'f', x,y,w,h}` %)
- 학생이 그린 그림: IndexedDB `science-recall-draw` 의 `draw` 저장소, key `<단원>/<쪽 id>/<my-id>` → `{strokes, pred, rate, n, t}`. 획은 쪽 너비 기준 % 좌표라 화면 크기가 바뀌어도 그대로 맞는다
- 문항 기록: `science-is-jo:recall-quiz:v1` (문항 id 별 푼 횟수·맞힌 횟수·마지막 결과)
- 처음 화면의 「기록 파일로 저장 / 불러오기」로 기기를 옮긴다(그림도 함께 들어간다).

## 내가 만들기 · 기억으로 그리기 (2026-12-02)
빈칸 채우기 화면 도구줄의 「빈칸 만들기」「그림 지우기」.
- **빈칸 만들기**: 노트 위를 끌어서 외울 곳을 직접 가린다(노란 붙임쪽지). 눌러 보면 그 자리의 원본 조각이 정답으로 나온다. 휴대폰은 두 손가락으로 화면을 옮긴다
- **그림 지우기**: 그림을 끌어서 지운다(모눈 + 빨간 점선). 지운 그림을 누르면 그리기 판이 열린다
  1. 그리기 — 10초 보기는 첫 획 전에 한 번만
  2. 원본을 보기 전에 얼마나 같을지 고른다(거의 다 / 반쯤 / 잘 모르겠어요)
  3. 원본과 겹쳐 보고 빨간 펜으로 고친다 → 「거의 같아요 / 다시 볼래요」 → 비교 카드(그림 파일) 저장
- **날을 띄워 다시**: 맞힌 빈칸·그림은 1 → 3 → 7 → 14 → 30일 뒤에 「오늘 다시 볼 것」으로 돌아온다. 틀리면 바로 다시. 새로 만든 것은 다음 날부터
- 지운 그림 안에 있던 원래 빈칸은 그 그림을 그리는 동안 빠진다(그림 판의 원본에서 답과 함께 보인다)

왜 이렇게 만들었나(처음 화면 「왜 이렇게 공부하나요」에 학생 말로 옮겨 둠)
- 다시 읽기보다 떠올리기가 오래 남는다 — Karpicke & Blunt 2011, *Science* https://pubmed.ncbi.nlm.nih.gov/21252317/ · Dunlosky 외 2013 https://www.psychologicalscience.org/news/releases/which-study-strategies-make-the-grade.html
- 스스로 만든 것이 더 잘 남는다(생성 효과, 메타분석 d≈.40) — Bertsch 외 2007 https://pubmed.ncbi.nlm.nih.gov/17645161/ · 스스로 문제를 만드는 것도 시험만큼 효과 — Ebersbach 외 2020
- 그리면 더 잘 기억한다, 잘 그릴 필요는 없다 — Wammes 외 2016 https://uwaterloo.ca/news/news/need-remember-something-better-draw-it-study-finds · 원본과 맞춰 보는 안내가 있을 때 효과가 크다 — Fiorella & Zhang 2018
- 자신 있게 틀린 것을 고치면 오래 남는다(과잉 교정) — Butterfield & Metcalfe 2001 → 그리기 전에 예상을 고르게 하고, 「자신 있었는데 틀린」 경우 따로 알려 준다
- 날을 띄워 다시 하면 오래 남는다 — Cepeda 외 2006 https://pubmed.ncbi.nlm.nih.gov/16719566/

## 화면 모양 (2026-12-02)
- 손글씨 단권화 노트와 같은 약속: 모눈종이(#fcfbf7, 파란 모눈) · 나눔바른히피 · 제목 형광펜 · 머리줄 아래 초록 줄
- 단원마다 펜 색과 형광펜 색: 전기 초록 · 별 파랑(노랑 형광펜) · 동물 벽돌색(살구 형광펜) · 태양계 남색(하늘 형광펜)
- 채점은 빨간 펜: 고른 빈칸·맞은 보기는 빨간 동그라미, 틀린 보기는 빗금
- 글씨 진하게: 글자 둘레에 같은 색 선(`-webkit-text-stroke:.025em`)을 둘러 손글씨 획을 두껍게 한다(Handy Note 와 같은 방법)
- 동물과 에너지 · 태양계는 시험 문제를 내지 않는다(2026-12-02 선생님 결정, quiz.json 은 빈 채로 둔다). 문항이 없으면 시험 문제·문제 통계가 화면에서 빠진다

## 로컬 확인
`python -m http.server 7152 --directory .` → http://127.0.0.1:7152/

## 아직 남은 일
- 배포(GitHub 새 저장소 + Pages)는 사용자가 결정
- 문항 원본에 시중 문제집을 옮겨 온 문항이 섞였는지 사용자 확인
- voice-check · insta-ai-look 검사(배포 전) — 2026-12-02 손글씨판으로 다시 돌려 둘 다 통과, 내가 만들기·그리기판(app.js · draw.js 화면 글자 포함)도 통과
- 별과 우주 「우주 탐사」(단권화 5쪽 4~5) 문항이 없다
- 전기·별 옛 빈칸 자료의 옆 칸 문장은 다른 빈칸도 `[ 빈칸 ]` 으로 적혀 있어, 한 줄에 빈칸이 둘 이상이면 답 보기 때 첫 자리에 답이 들어간다(옆 칸 문장 144개: 전기 28 · 별 116). 원본 빌드에서 고쳐야 한다
