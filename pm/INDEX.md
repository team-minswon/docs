# INDEX — pm/

HeyMoa 제품 관리 정본. **숫자 접두어(0~7)는 읽는 순서가 있는 제품 문서 층위**, 숫자 없는 폴더는 그 층위를 지탱하는 지원 체계다.

서술·경계 규칙·용어는 [README.md](README.md)에 있다.

## 하위 폴더

| 폴더 | 담는 것 | 이럴 때 |
|---|---|---|
| [0-operations/](0-operations/INDEX.md) | 인사이트 루프 절차 + 템플릿 4종 | 스프린트를 시작·종료할 때, 기능을 제안할 때 |
| [1-vision/](1-vision/INDEX.md) | 문제·비전·원칙 7·타깃·차별화·성공지표·로드맵 | "왜 이걸 만드나", 방향이 흔들릴 때 |
| [2-product/](2-product/INDEX.md) | 시스템 컨텍스트·도메인 모델·FR·NFR·릴리스 게이트·미결 이슈 | "정확히 무엇을 만드나", 규칙을 확인할 때 |
| [3-screens/](3-screens/INDEX.md) | 화면 S1~S16 요구·수용 기준 · 유저 플로우 | 화면이 무엇을 해야 하는지 |
| [4-user-stories/](4-user-stories/INDEX.md) | 에픽 E1~E8 · Given/When/Then · 검증 메모 | 인수 조건·회귀 기준이 필요할 때 |
| [5-research/](5-research/INDEX.md) | 시장·트렌드 + 경쟁 딥리서치 | 전략 판단의 외부 근거가 필요할 때 |
| [6-sprints/](6-sprints/INDEX.md) | MVP 기준선·계획·리뷰·확장 백로그·insights/ | 무엇이 언제 만들어졌나, 다음에 뭘 하나 |
| [7-reference/](7-reference/INDEX.md) | 인터랙티브 HTML 레퍼런스 | 탐색형 열람이 나은 자료 |
| [skills/](skills/INDEX.md) | 외부 PM 스킬 채택 판정·도입 지점·미채택 근거 | 절차 프레임의 출처를 확인할 때 |
| [tools/](tools/INDEX.md) | 도구 운영 — Slack·Linear·Notion·GitHub·Hermes | 요청·승인·실행 원장을 어떻게 굴리나 |

## 이 폴더의 파일

| 파일 | 내용 |
|---|---|
| [README.md](README.md) | 폴더 지도·읽는 순서·정본 관계·구현 repo·용어·변경 이력 |
| INDEX.md | 이 파일 |

## 층위 판단 (인사이트를 어디에 반영하나)

| 인사이트 성격 | 반영 위치 |
|---|---|
| 타깃·문제·차별화가 바뀌었다 | `1-vision/` (신중히 — 원칙 개정은 팀 합의) |
| 기능이 필요/불필요하다, 동작이 달라야 한다 | `2-product/` FR + `4-user-stories/` |
| 화면이 이렇게 바뀌어야 한다 | `3-screens/` 해당 표면 |
| 경쟁사·시장 수치가 바뀌었다 | `5-research/` + `1-vision/differentiation.md` |
| 당장은 아니지만 언젠가 | `6-sprints/expansion-backlog.md` |
| 아키텍처·구현 방식 | pm/이 아니라 각 repo의 설계 문서 (여기엔 제품 함의만) |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../AGENTS.md)
