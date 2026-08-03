# pm — HeyMoa 제품 관리 정본

> 파일 목록: [INDEX.md](INDEX.md) — 문서를 추가·이동·삭제하면 INDEX.md를 같은 커밋에서 갱신한다.

HeyMoa의 **방향성 단일 출처**이자 **살아있는 PM 문서 체계**.
제품이 무엇이고(비전), 무엇을 만들며(제품), 어떤 화면으로(화면), 누구를 위해(스토리), 어떤 근거로(리서치), 어떻게 확장하는가(스프린트)를 폴더로 나눠 관리한다.

**현재 위치: MVP 1 마무리 (2026-07-25). 이후 3주 단위로 MVP를 확장한다.**
매 스프린트의 인사이트는 [0-operations/insight-loop.md](0-operations/insight-loop.md) 절차로 이 문서 체계에 환류된다.

## 폴더 지도

| 폴더 | 내용 | 성격 |
|---|---|---|
| [0-operations/](0-operations/README.md) | 인사이트 루프 절차 + 템플릿 4종 (insight·sprint-plan·sprint-review·feature-proposal) | 운영 규칙 |
| [1-vision/](1-vision/README.md) | 문제·비전·원칙 7·타깃·차별화 4축·성공지표·**3주 MVP 로드맵** | 왜·어디로 |
| [2-product/](2-product/README.md) | 시스템 컨텍스트·도메인 모델·FR-1~9·NFR·릴리스 게이트·미결 이슈 | 무엇을 |
| [3-screens/](3-screens/README.md) | 화면 인벤토리 S1~S16 · 표면별 스펙·수용 기준 · 유저 플로우 | 어떤 화면 |
| [4-user-stories/](4-user-stories/README.md) | 에픽 E1~E8 · 스토리 Given/When/Then · 검증 메모 | 누구를 위해 |
| [5-research/](5-research/README.md) | 시장·트렌드 + 경쟁 딥리서치(한국어/글로벌/에이전트/플랫폼) + 공백 검증 | 어떤 근거 |
| [6-sprints/](6-sprints/README.md) | **MVP 1 기준선(사후 구조화)** · MVP 2 계획 · 확장 백로그 · insights/ | 어떻게 확장 |
| [7-reference/](7-reference/README.md) | 인터랙티브 HTML 레퍼런스 — 문서화 전략 카탈로그(30종) | 열람용 뷰 |
| [skills/](skills/README.md) | 외부 PM 스킬(pm-skills) 채택 판정 · 도입 지점 · 미채택 근거 | 방법론 출처 |
| [tools/](tools/README.md) | 도구 운영 — Slack·Linear·Notion·GitHub·Hermes · 운영 설계·도입 계획 | 어떻게 굴리나 |

폴더 이름 규칙: **숫자 접두어(0~7)는 제품 문서 층위**로 읽는 순서가 있다. 숫자 없는 폴더(`skills/`·`tools/`)는 그 층위를 지탱하는 지원 체계다.

`0-operations/`와 `tools/`의 차이 — `0-operations/`는 **이 문서 체계를** 살아있게 유지하는 절차(인사이트 루프·템플릿)이고, `tools/`는 **제품을** 굴리는 도구 운영(요청·승인·실행 원장)이다.

## 읽는 순서

- 처음 온 사람: `1-vision/vision-and-principles.md` → `1-vision/roadmap.md` → `2-product/functional-requirements.md`
- 스프린트 시작: `2-product/release-gates.md` → `6-sprints/mvp-N-plan.md`
- 기능 논의: `4-user-stories/` 해당 에픽 → `3-screens/` 해당 표면
- 전략 논의: `5-research/competitive/summary.md` → `1-vision/differentiation.md`

## 정본 관계

```
AI·SW마에스트로 기획서 최종개선본 (비전·포지셔닝의 출처)
        │ 승계
        ▼
pm/  ←—— 제품 방향성의 정본 (이 폴더) — 무엇을 왜 만드는가
        │ 파생
        ├── 2-product/feature-specs/  기능별 구체 제품 설계
        └── develop/MVP{n}/      단계별 구현 아키텍처
                ├── architecture/  구조를 어떻게 잡았나 (C4 · AWS · AA · IA · DA)
                └── contracts/   서비스 간 통신 계약 (OpenAPI/AsyncAPI)
        │
        └── pm/tools/            도구 운영 — 요청·승인·실행 원장이 도는 곳
```

- 충돌 시 우선순위: **pm/ > develop/MVP{n}/contracts** (계약은 구현을 비추는 산출물)
- [`tools/`](tools/README.md)와의 경계: 제품 판단·요구사항·스토리는 `1-vision`~`6-sprints`, 도구 운영·승인 경로·자동화는 `tools/`. 도구는 원본을 소유하지 않는다 — 같은 사실을 양쪽에 복사하지 않는다
- 문서와 실물의 불일치 발견 시 [2-product/open-issues.md](2-product/open-issues.md)에 즉시 등재
- 이슈 추적: Linear 팀 `App`, 프로젝트 "HeyMoa MVP 개발". MVP 1 에픽 = APP-102

## 구현 repo

| repo | 역할 |
|---|---|
| `heymoa-web` | Next.js 클라이언트 (contract-first: openapi3.yml → orval, ElevenLabs 에디토리얼 디자인) |
| `heymoa-server` | Kotlin Spring — 유일한 public edge. 도메인·전사·분석 잡·연동 토큰·SSE 중계 |
| `heymoa-agent` | FastAPI + LangGraph — 내부 전용 AI. 분석·채팅 루프·도구 실행 |
| `heymoa-infra` | terraform · monitoring |
| ~~`heymoa-stt`~~ | ❌ **만들지 않는다** ([S-014](DECISIONS.md), 2026-08-01). STT는 외부 API를 쓴다 — 빈 저장소는 계획에서 제외 |

## 용어

| 용어 | 정의 |
|---|---|
| 워크스페이스 | 팀 단위 최상위 컨테이너. 초대·연동·권한의 경계 |
| 프로젝트 / 노트 | 워크스페이스 하위 작업 묶음 / 회의 1건 |
| 회의 상태 | `IN_PROGRESS` / `PAUSED` / `ENDED`. **ACTIVE = IN_PROGRESS && meetingStartedBy != null** |
| 시작자 | 녹음을 시작한 1인 — 중지·재개·종료 조작권 독점 |
| 공유 챗봇 | 노트 소속, 회의 기록의 일부. ACTIVE에만 쓰기, 한 번에 한 명 |
| 개인 챗봇 | 사용자 글로벌. 여는 위치가 스코프(workspace/note) 결정 |
| Action Item | 담당자·기한·우선순위·완료 조건·근거 결정을 갖춘 실행 단위 |
| 프로젝트 기억 | 결정·변경·Action Item을 발언자·원문 근거·영향 관계와 함께 축적한 이력 |
| 승인 기반 실행 | 조회 자동·쓰기는 입력자 승인 후에만 (Human-in-the-Loop) |

## 변경 이력

| 날짜 | 변경 |
|---|---|
| 2026-07-26 | `proposal/` → `pm/`으로 흡수하고, 구 `pm/` 루트의 도구 연동 문서는 [`tools/`](tools/README.md)로 내렸다. `skills/` 신설 (pm-skills 채택 카탈로그), `0-operations/`에 sprint-plan 템플릿 추가 |
| 2026-07-25 | 폴더 체계로 전면 재구조화. 웹 딥리서치(시장·경쟁) 수록, MVP 1 기준선 사후 문서화, 인사이트 루프 도입. 구 flat 파일(01~04)은 각 폴더로 흡수·확장 후 제거 |
