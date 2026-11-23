# 빈칸 학습실 통합판 (전기와 자기 · 별과 우주)

2026-11-23 Claude Code 가 만듦. 예전 단독판 두 개(`codex-work\electric-recall-github`, `codex-work\stars-recall`)를 한 앱으로 합치고 시험형 문항과 오답함을 붙인 판이다. 단독판 폴더는 건드리지 않았다(읽기만 함).

## 구성
- `index.html` · `app.css` · `app.js` — 빌드 없이 도는 정적 앱. 화면: 처음 → 단원 → 빈칸 채우기 / 시험 문제 / 오답함
- `data/<electric|stars>/study.json` + `img/` — 손글씨 단권화·카드 빈칸(단독판 STUDY 그대로)
- `data/<electric|stars>/quiz.json` + `q/` — 학습지 스튜디오 확인문제·중단원 확인 문제 JSON 에서 뽑은 문항(전기 102, 별 105)
- `downloads/` — 단독판의 빈칸 PDF
- `sw.js` · `manifest.webmanifest` — 한 번 연 화면은 오프라인에서도 열림(localhost 에서는 등록 안 함)
- `tools/build_data.py` — 원본에서 data·downloads 를 다시 만든다: `python -I tools/build_data.py`

## 학습 기록
- 서버 없음. 모두 그 기기 브라우저 localStorage.
- 빈칸 기록 키는 단독판과 같다(`science-is-jo:electric-recall:v1`, `science-is-jo:stars-recall:v1`). scienceisjo.github.io 아래에 올리면 단독판에서 쓰던 기록이 이어진다.
- 문항 기록: `science-is-jo:recall-quiz:v1` (문항 id 별 푼 횟수·맞힌 횟수·마지막 결과)
- 처음 화면의 「기록 파일로 저장 / 불러오기」로 기기를 옮긴다.

## 로컬 확인
`python -m http.server 7152 --directory .` → http://127.0.0.1:7152/

## 아직 남은 일
- 배포(GitHub 새 저장소 + Pages)는 사용자가 결정
- 문항 원본에 시중 문제집을 옮겨 온 문항이 섞였는지 사용자 확인
- voice-check · insta-ai-look 검사(배포 전)
