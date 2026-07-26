# INDEX — develop/MVP1/decision/

> 갱신일 2026-07-26

MVP1 의사결정 문서를 찾는 진입점이다. **공통 설계는 이 docs 저장소가 정본**이고, 서비스별 Issue/Sub-issue의 `spec.md`·`plan.md`·`decisions.md`는 각 구현 저장소가 정본이다. 구현 저장소 문서는 [`mirrors/`](mirrors/INDEX.md)에 읽기 전용으로 모아 검색한다.

## 어디서 무엇을 찾나

| 범위 | 정본 | 이곳의 역할 | 이럴 때 읽는다 |
|---|---|---|---|
| 제품 범위·우선순위 | [`pm/`](../../../pm/INDEX.md) | 링크 | 무엇을 왜 만드는지 판단할 때 |
| 교차 서비스 brainstorming·spec·plan | [`superpowers/`](../../../superpowers/INDEX.md) | 링크 | 둘 이상의 서비스가 함께 바뀔 때 |
| 시스템·AWS·AA·IA·DA | [`architecture/`](../architecture/INDEX.md) | 링크 | 전체 구조와 책임 경계를 볼 때 |
| server-web·server-ai 공통 규약 | [`interfaces/`](../interfaces/INDEX.md) | 링크 | 통신 방식과 공통 규칙을 정할 때 |
| OpenAPI·AsyncAPI 스키마 | [`contracts/`](../contracts/INDEX.md) | 링크 | 필드·enum·event의 실제 값을 볼 때 |
| ai Issue/Sub-issue | 구현 저장소 | [`mirrors/ai/`](mirrors/ai/INDEX.md) | AI 이슈의 spec·plan·판단을 한곳에서 찾을 때 |
| server Issue/Sub-issue | 구현 저장소 | [`mirrors/server/`](mirrors/server/INDEX.md) | 서버 이슈의 spec·plan·판단을 한곳에서 찾을 때 |
| web Issue/Sub-issue | 구현 저장소 | [`mirrors/web/`](mirrors/web/INDEX.md) | 웹 이슈의 spec·plan·판단을 한곳에서 찾을 때 |

같은 공통 문서를 `decision/` 아래에 다시 복사하지 않는다. 위 링크가 공통 정본을 가리킨다.

## Issue 계층

미러 경로는 Linear의 명시된 계층만 반영한다.

```text
mirrors/{service}/
  APP-102-chat-agent/
    INDEX.md
    spec.md
    APP-76-agent-chat-loop/
      INDEX.md
      spec.md
      plan.md
```

- 폴더명은 원본에 안정적인 slug가 있으면 `APP-{번호}-{slug}`, 없으면 `APP-{번호}`다. 동기화 과정에서 slug를 추측하지 않는다.
- 확인된 Parent Issue 아래에만 Sub-issue 폴더를 둔다.
- 의존 관계, 문서의 단순 언급, 번호의 근접성을 부모 관계로 추측하지 않는다.
- 계층이 확인되지 않으면 서비스 루트에 평면으로 두고 다음 동기화에서 보완한다.
- `APP-{번호}`는 영구 불변이며 폐기된 번호를 재사용하지 않는다.

각 서비스 트리는 그 저장소에서 확인된 관계만 보여주는 **서비스별 투영**이다. 같은 Parent Issue라도 서비스마다 보유한 Sub-issue가 다르고, 근거가 없는 서비스에는 Parent 폴더가 없을 수 있다. 전사 Linear 계층의 정본으로 사용하지 않는다.

## 정본과 미러 규약

| 항목 | 규칙 |
|---|---|
| 쓰기 위치 | 구현 저장소의 기존 Issue 문서 경로 |
| 동기화 방향 | **구현 저장소 → docs** 단방향 |
| 미러 본문 | Issue가 직접 소유하는 Markdown/HTML 산출물을 원본 그대로 byte-identical 복사하며 편집하지 않음 |
| 출처 기록 | Issue `INDEX.md`에 저장소·원본 경로·40자 commit SHA·동기화일·파일 목록·SHA 영구 링크 |
| 이름 변환 | 날짜형 원본도 미러에서는 `spec.md`·`plan.md`로 정규화할 수 있으나 본문은 변경하지 않음 |
| 인덱스 | 동기화 시 서비스 `INDEX.md`와 Issue `INDEX.md`를 함께 생성·갱신 |
| 충돌 | 미러에 수동 변경이 있으면 덮어쓰지 않고 동기화 실패 |
| 삭제 | 원본에서 사라져도 즉시 삭제하지 않고 누락으로 보고; 검토 후 별도 이관 기록과 함께 삭제 |

미러의 `spec.md`·`plan.md`·`decisions.md`를 직접 고치지 않는다. 수정은 정본 저장소에서 하고 다음 동기화로 가져온다. 인덱스는 출처 메타데이터이므로 docs 동기화 작업이 소유한다.

Issue `INDEX.md`의 표현 형식은 구현 저장소마다 달라도 되지만 위 출처 항목은 빠지면 안 된다. 향후 cronjob은 자유 형식 INDEX를 파싱하지 않고 동기화 시 알고 있는 원본 정보로 INDEX를 다시 생성한다.

원본 안의 상대 링크는 원본 저장소 경로를 기준으로 하므로 미러 위치에서는 끊길 수 있다. byte-identical 원칙 때문에 본문 링크를 고치지 않으며, 링크 검사는 `mirrors/**`의 **본문을 제외하고 INDEX 링크만** 검사한다. 원문은 Issue INDEX의 GitHub SHA 링크로 읽는다.

## 향후 cronjob 절차

```mermaid
flowchart LR
    A["각 구현 repo<br/>origin/dev"] --> B["Issue 문서 탐색"]
    B --> C["APP 번호·명시적 Parent 검증"]
    C --> D["원본 SHA와 기존 미러 비교"]
    D -->|변경 없음| E["종료"]
    D -->|정상 변경| F["본문 복사 + INDEX 재생성"]
    D -->|수동 수정·경로 충돌| G["실패 및 보고"]
    F --> H["byte 비교·내부 링크 검사"]
    H --> I["docs 변경 제안"]
```

cronjob은 자동 커밋·push까지 전제하지 않는다. 우선 미러 갱신과 검증 결과를 만들고, 저장소 반영은 별도 승인 절차가 소유한다.

## 문서 파일의 경계

| 파일 | 정본으로 갖는 것 |
|---|---|
| `spec.md` | 무엇을 왜 만드는지, 범위와 제외 범위 |
| `plan.md` | 구현 순서, 의존성, 검증 방법 |
| `decisions.md` | 게이트에서 고른 선택, 이유, 되돌리는 조건 |
| 그 밖의 `.md`·`.html` | 해당 Issue가 직접 만든 review·artifact·report·design 산출물. 원본 파일명을 유지 |
| `INDEX.md` | 출처와 계층, 문서 목록, 영구 링크 |

`decisions.md`는 판단이 있을 때만 존재한다. 진행 상황이나 커밋 로그를 대신 저장하지 않는다.

현재 시스템 상태를 계속 갱신하는 architecture·ADR·운영 문서는 Issue 폴더에 복제하지 않고 정본의 SHA 링크만 둔다. 반대로 Issue 폴더 안의 산출물은 파일명이 `spec.md`·`plan.md`가 아니어도 누락하지 않는다.
