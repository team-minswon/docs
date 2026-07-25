# HeyMoa 프로젝트 기획 (proposal)

HeyMoa의 **방향성 단일 출처**이자 **살아있는 PM 문서 체계**.
제품이 무엇이고(비전), 무엇을 만들며(제품), 어떤 화면으로(화면), 누구를 위해(스토리), 어떤 근거로(리서치), 어떻게 확장하는가(스프린트)를 폴더로 나눠 관리한다.

**현재 위치: MVP 1 마무리 (2026-07-25). 이후 3주 단위로 MVP를 확장한다.**
매 스프린트의 인사이트는 [0-operations/insight-loop.md](0-operations/insight-loop.md) 절차로 이 문서 체계에 환류된다.

## 폴더 지도

| 폴더 | 내용 | 성격 |
|---|---|---|
| [0-operations/](0-operations/README.md) | 인사이트 루프 절차 + 템플릿 3종 (insight·sprint-review·feature-proposal) | 운영 규칙 |
| [1-vision/](1-vision/README.md) | 문제·비전·원칙 7·타깃·차별화 4축·성공지표·**3주 MVP 로드맵** | 왜·어디로 |
| [2-product/](2-product/README.md) | 시스템 컨텍스트·도메인 모델·FR-1~9·NFR·릴리스 게이트·미결 이슈 | 무엇을 |
| [3-screens/](3-screens/README.md) | 화면 인벤토리 S1~S16 · 표면별 스펙·수용 기준 · 유저 플로우 | 어떤 화면 |
| [4-user-stories/](4-user-stories/README.md) | 에픽 E1~E8 · 스토리 Given/When/Then · 검증 메모 | 누구를 위해 |
| [5-research/](5-research/README.md) | 시장·트렌드 + 경쟁 딥리서치(한국어/글로벌/에이전트/플랫폼) + 공백 검증 | 어떤 근거 |
| [6-sprints/](6-sprints/README.md) | **MVP 1 기준선(사후 구조화)** · MVP 2 계획 · 확장 백로그 · insights/ | 어떻게 확장 |
| [7-reference/](7-reference/README.md) | 인터랙티브 HTML 레퍼런스 — 문서화 전략 카탈로그(30종) | 열람용 뷰 |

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
proposal/  ←—— 제품 방향성의 정본 (이 폴더)
        │ 파생
        ├── superpowers/specs/   구체 제품 설계 (오프라인 회의 v2 등)
        ├── superpowers/plans/   기능 분해·이슈 계획
        └── contracts/           서비스 간 통신 계약 (OpenAPI/AsyncAPI)
```

- 충돌 시 우선순위: **proposal/ > superpowers/specs > contracts** (계약은 구현을 비추는 산출물)
- 문서와 실물의 불일치 발견 시 [2-product/open-issues.md](2-product/open-issues.md)에 즉시 등재
- 이슈 추적: Linear 팀 `App`, 프로젝트 "HeyMoa MVP 개발". MVP 1 에픽 = APP-102

## 구현 repo

| repo | 역할 |
|---|---|
| `heymoa-web` | Next.js 클라이언트 (contract-first: openapi3.yml → orval, ElevenLabs 에디토리얼 디자인) |
| `heymoa-server` | Kotlin Spring — 유일한 public edge. 도메인·전사·분석 잡·연동 토큰·SSE 중계 |
| `heymoa-agent` | FastAPI + LangGraph — 내부 전용 AI. 분석·채팅 루프·도구 실행 |
| `heymoa-infra` | terraform · monitoring |
| `heymoa-stt` | (예정) STT 자체 서빙 — 외부 API와 비용·품질 비교 후 |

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
| 2026-07-25 | 폴더 체계로 전면 재구조화. 웹 딥리서치(시장·경쟁) 수록, MVP 1 기준선 사후 문서화, 인사이트 루프 도입. 구 flat 파일(01~04)은 각 폴더로 흡수·확장 후 제거 |
