# 빈칸 학습실 통합판 (전기와 자기 · 별과 우주 · 동물과 에너지 · 태양계)

2026-11-23 Claude Code 가 만듦. 예전 단독판 두 개(`codex-work\electric-recall-github`, `codex-work\stars-recall`)를 한 앱으로 합치고 시험형 문항과 오답함을 붙인 판이다. 단독판 폴더는 건드리지 않았다(읽기만 함).

## 구성
- `index.html` · `app.css` · `app.js` — 빌드 없이 도는 정적 앱. 화면: 처음 → 단원 → 빈칸 채우기 / 시험 문제 / 오답함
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
- 문항 기록: `science-is-jo:recall-quiz:v1` (문항 id 별 푼 횟수·맞힌 횟수·마지막 결과)
- 처음 화면의 「기록 파일로 저장 / 불러오기」로 기기를 옮긴다.

## 화면 모양 (2026-12-02)
- 손글씨 단권화 노트와 같은 약속: 모눈종이(#fcfbf7, 파란 모눈) · 나눔바른히피 · 제목 형광펜 · 머리줄 아래 초록 줄
- 단원마다 펜 색과 형광펜 색: 전기 초록 · 별 파랑(노랑 형광펜) · 동물 벽돌색(살구 형광펜) · 태양계 남색(하늘 형광펜)
- 채점은 빨간 펜: 고른 빈칸·맞은 보기는 빨간 동그라미, 틀린 보기는 빗금
- 동물과 에너지 · 태양계는 아직 문항이 없다(quiz.json 비어 있음). 문항이 없으면 시험 문제·문제 통계가 화면에서 빠진다

## 로컬 확인
`python -m http.server 7152 --directory .` → http://127.0.0.1:7152/

## 아직 남은 일
- 배포(GitHub 새 저장소 + Pages)는 사용자가 결정
- 문항 원본에 시중 문제집을 옮겨 온 문항이 섞였는지 사용자 확인
- voice-check · insta-ai-look 검사(배포 전) — 2026-12-02 손글씨판으로 다시 돌려 둘 다 통과
- 동물과 에너지 · 태양계 시험 문항(학습지 원본이 생기면 build_data.py QUIZ_SOURCES 처럼 붙인다)
- 별과 우주 「우주 탐사」(단권화 5쪽 4~5) 문항이 없다
- 전기·별 옛 빈칸 자료의 옆 칸 문장은 다른 빈칸도 `[ 빈칸 ]` 으로 적혀 있어, 한 줄에 빈칸이 둘 이상이면 답 보기 때 첫 자리에 답이 들어간다(옆 칸 문장 144개: 전기 28 · 별 116). 원본 빌드에서 고쳐야 한다
