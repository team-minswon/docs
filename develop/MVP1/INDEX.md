# INDEX — develop/MVP1/

MVP1 시점의 HeyMoa 3-서비스 구조. [README.md](README.md)는 **어디를 읽을지 알려주는 랜딩**이고, 사실의 정본은 아래 폴더들이 축별로 하나씩 소유한다. 같은 사실을 두 곳에 쓰지 않는다.

| 파일·폴더 | 무엇 | 이럴 때 읽는다 |
|---|---|---|
| [README.md](README.md) | 랜딩 — 기준 커밋, 서비스 책임 표, 최상위 구성도, **무엇을 어디서 읽나** 지도, 핵심 공통 원칙 6개 | 이 폴더에 처음 들어올 때 **먼저** / 어느 문서로 가야 할지 모를 때 |
| [architecture/](architecture/INDEX.md) | 구조를 다섯 축으로 — system(C4 경계) · aws(리소스·배포) · application(모듈·의존 방향) · information(계층·URL·권한) · data(소유권·DB 분리·흐름) | 구조가 왜 이렇게 생겼나 / 코드를 어디에 넣나 / 어디에 떠 있나 |
| [interfaces/](interfaces/INDEX.md) | 계약을 **어떻게 쓰는가** — common-conventions(식별자·인증·오류·멱등성·SSE 종료) · server-web · server-ai · api-registry(원본·미러 방향) | 새 엔드포인트·이벤트를 설계할 때 / 계약을 고치기 전에 |
| [contracts/](contracts/INDEX.md) | 계약 **스키마 본문** — OpenAPI 2종 · AsyncAPI 2종 + 채팅 흐름 서술. 값과 필드의 정본 | 필드·enum·example 실제 값이 궁금할 때 |
| [features/](features/INDEX.md) | 사용자 기능별 Web→Server→Agent 전체 왕복 — 시각화·단계별 계약·정상/오류 예제·구현 차이 | 한 기능이 public API부터 SSE·callback·저장까지 어떻게 도는지 |
| [ai/](ai/INDEX.md) | heymoa-ai(FastAPI + LangGraph, 내부 전용)의 책임·입출력·인프라 | 분석 파이프라인·도구 실행·프롬프트가 어디 있나 |
| [server/](server/INDEX.md) | heymoa-server(Kotlin Spring)의 책임, 도메인 모듈, 계층 규칙 | 도메인 상태·권한·SSE 중계를 누가 소유하나 |
| [web/](web/INDEX.md) | heymoa-web(Next.js)의 책임, 렌더링·실시간 계층, 브라우저 의존성 | 화면·전사 캡처·계약 생성 클라이언트가 어떻게 도나 |
| [decision/](decision/INDEX.md) | 공통 결정 정본의 라우팅과 구현 repo별 Issue/Sub-issue 읽기 전용 미러 | 어떤 결정이 왜 내려졌나 / 정본과 미러 위치를 구분할 때 |
| INDEX.md | 이 파일 | — |

**세 폴더가 헷갈릴 때** — `architecture/`는 *구조가 왜 이런가*, `interfaces/`는 *경계를 어떻게 쓰는가*, `contracts/`는 *실제 값이 무엇인가*. 필드 하나가 궁금하면 contracts, 그 필드를 어떻게 다뤄야 하는지가 궁금하면 interfaces다.

> **`contracts/`는 2026-07-26에 저장소 루트에서 여기로 내려왔다.** 파일명과 원본·미러 성격은 그대로다 — 계약이 그 단계의 구현을 비추는 산출물이라 단계 폴더에 귀속시켰을 뿐이다. 옛 경로는 [루트 README](../../README.md)의 이관 원장에 남아 있다.

## 기준 커밋

이 폴더의 영구 링크는 아래 커밋에 고정돼 있다. 링크가 가리키는 코드가 달라졌으면 **해당 문서의 기준 커밋부터** 갱신한다.

| 대상 | 기준 커밋 | 레포 |
|---|---|---|
| ai | `60ee59a` | [team-minswon/heymoa-ai](https://github.com/team-minswon/heymoa-ai) |
| server | `bf192cc` | [team-minswon/heymoa-server](https://github.com/team-minswon/heymoa-server) |
| web | `87e0834` | [team-minswon/heymoa-web](https://github.com/team-minswon/heymoa-web) |
| infra | `0c6f7b0` | [team-minswon/heymoa-infra](https://github.com/team-minswon/heymoa-infra) — [aws-architecture.md](architecture/aws-architecture.md)만 참조 |

## 여기 없는 것

| 찾는 것 | 어디로 |
|---|---|
| 3-서비스 계약 설계의 근거 | [superpowers/specs/](../../superpowers/INDEX.md) |
| 무엇을 왜 만드나 (요구사항·도메인 규칙·화면 정의) | [pm/](../../pm/INDEX.md) |
| MVP1에서 무엇이 만들어졌나 (이슈 단위 기준선·회고) | [pm/6-sprints/mvp-1-baseline.md](../../pm/6-sprints/mvp-1-baseline.md) |
| 알려진 불일치·미결 원장 | [pm/2-product/open-issues.md](../../pm/2-product/open-issues.md) — 문서별 미결은 각 문서의 "미결"·"미확인" 절 |
| 각 서비스의 코드·테스트·PR 규칙 원본 | 각 구현 레포의 `AGENTS.md` (레포 폴더 INDEX가 링크한다) |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../AGENTS.md)
