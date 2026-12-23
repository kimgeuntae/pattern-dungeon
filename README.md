# pattern-dungeon
패턴 던전 게임 프로젝트
https://kimgeuntae.github.io/pattern-dungeon/

## v5.0 구조 — 전부 캔버스 UI
- `index.html` — 스크립트만 있는 빈 페이지. HTML 요소·CSS 없이 화면 전체를 캔버스 한 장에 그린다.
- `js/ui/dom.js` — 게임 코드가 만드는 마크업 문자열을 가상 노드로 해석 (`$`, `mbox`, `classList`, `dataset` 호환)
- `js/ui/core.js` — 화면 캔버스·DPR·테마(모던 다크, 둥근 패널)·Pretendard 폰트·히트 영역·포인터 라우팅·버튼
- `js/ui/modal.js` — 대화상자(가운데 카드 / 하단 시트) 배치·그리기·스크롤·화상 키보드
- `js/ui/screens.js` — 타이틀·영웅 선택·전투 HUD·타이머·마을 조이스틱·배너·툴팁, 테스트 API(`UI.click` · `UI.count` · `UI.rect`)
- `assets/` — 타이틀·아틀라스·마을·픽셀 몬스터 이미지 (캐릭터·몬스터·배경 도트 아트는 그대로)
- `js/` — `data` · `pattern` · `audio` · `battle` · `rewards` · `perkicons` · `run` · `village` · `town` · `render` · `art` · `runes` · `journal` 다음 `ui/modal` · `ui/screens` · `main` 순서로 로드
- `tests/*.cjs` — Playwright 회귀 테스트 (`node tests/touch.cjs` 등). 버튼은 `UI.click`, 공격은 캔버스에 실제 터치로 입력

참고: 캔버스 UI라서 스크린리더가 화면 글자를 읽지 못한다.

## v5.3

- 마을을 횡스크롤 거리로 전면 개편: 왼쪽 끝 폐광 입구(던전) ← 경비병 · 대장간 · 여관 · 시청(시계탑) · 분수 광장 · 룬 도서관 · 상인 천막 → 오른쪽 숲 울타리
- 3겹 패럴랙스 배경(하늘·산 / 실루엣 마을 / 거리), 좌우 이동(조이스틱 X축 · ←→/A·D · 거리 탭), ↑/W/E로 상호작용
- 화면 밖 폐광 방향 표시(◀ 폐광 Nm, 탭하면 자동 이동), 던전에서 돌아오면 폐광 앞에서 시작
- 배경 생성기: `tools/pixel_assets/village_side.py` → `assets/vside_far/mid/main.png`

## v5.2

- 영웅 해금: 시작 시 검사·마법사·바드만 선택 가능. 도적(최고 5층)·수도승(10층)·연금술사(15층)는 잠금 표시 후 도달 시 해금 배너
- 전투 화면의 내 캐릭터를 이전 파티 아트로 롤백
- 필드 조작(모바일 액션 RPG식): 왼쪽 화면 아무 곳이나 누르면 생기는 플로팅 조이스틱(짧은 탭은 그 위치로 이동), 오른쪽 원형 컨텍스트 버튼(대화·입장·조사 아이콘 전환), 퀘스트·가방·지도 원형 버튼, 지역 진입 타이틀 카드, NPC 말풍선, 숨은 별조각 수집
- 스테이지 RPG식 진행: 전투마다 별 3개 평가(승리·무피격·무실수), 층별 최고 별 기록, 10층 단위 챕터 별 상자(모험 지도), 일일 임무 3개 + 전체 완료 보너스, 영구 별조각으로 상인 교환소(물약·퍽·숫돌) — 과금 요소 없음

## v5.1
- 마을 아트 통일: 어두운 밤 + 불씨 조명 무드로 배경 재그레이딩, 광원 웅덩이·접지 그림자·떠오르는 불씨로 캐릭터와 배경이 같은 빛을 받게 함
- 캐릭터 리모델링: 머리:몸 약 1:4.5 비율의 마을 걷기 시트(`assets/walk.png`)(마을 전용), 오렌지 림라이트 — 전투 화면은 v5.2에서 기존 파티 아트로 롤백
- 생성기: `python3 tools/pixel_assets/village_v5.py` (원본은 `tools/pixel_assets/src/`)
- 난이도 완화: 패턴 단계 도달 층 1·4·8·13·20·30·40, 길이 증가 완만, 콤보 가속·시간 감소 축소, 긴 패턴은 시간 보너스
- 보상: 일반 전투 퍽 확률 공격 30→55%, 문양 35→60%, 가운데 칸은 회복 50% · 퍽 35% · 골드 15%

로컬 실행: `python3 -m http.server` 후 브라우저에서 열기

## 크레딧
- 폰트: [Pretendard](https://github.com/orioncactus/pretendard) · [Neo둥근모](https://github.com/neodgm/neodgm-webfont) — SIL Open Font License 1.1
