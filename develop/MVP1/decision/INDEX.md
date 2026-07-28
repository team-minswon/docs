# INDEX — develop/MVP1/decision/

> 갱신일 2026-07-28

MVP1 의사결정 문서를 찾는 진입점이다. **공통 설계는 이 docs 저장소가 정본**이고, 서비스별 Issue/Sub-issue의 `spec.md`·`plan.md`·`decisions.md`는 각 구현 저장소가 정본이다. 구현 저장소 문서는 [`mirrors/`](mirrors/INDEX.md)에 읽기 전용으로 모아 검색한다.

## 어디서 무엇을 찾나

| 범위 | 정본 | 이곳의 역할 | 이럴 때 읽는다 |
|---|---|---|---|
| 제품 범위·우선순위 | [`pm/`](../../../pm/INDEX.md) | 링크 | 무엇을 왜 만드는지 판단할 때 |
| 교차 서비스 brainstorming·spec·plan | [`superpowers/`](../../../superpowers/INDEX.md) | 링크 | 둘 이상의 서비스가 함께 바뀔 때 |
| 시스템·AWS·AA·IA·DA | [`architecture/`](../architecture/INDEX.md) | 링크 | 전체 구조와 책임 경계를 볼 때 |
| server-web·server-ai 공통 규약 | [`interfaces/`](../interfaces/INDEX.md) | 링크 | 통신 방식과 공통 규칙을 정할 때 |
| OpenAPI·AsyncAPI 스키마 | [`contracts/`](../contracts/INDEX.md) | 링크 | 필드·enum·event의 실제 값을 볼 때 |
| ai Issue 문서 | 구현 저장소 | [`mirrors/`](mirrors/INDEX.md)의 ai 문서 링크 | AI 이슈의 spec·plan·판단을 찾을 때 |
| server Issue 문서 | 구현 저장소 | [`mirrors/`](mirrors/INDEX.md)의 server 문서 링크 | 서버 이슈의 spec·plan·판단을 찾을 때 |
| web Issue 문서 | 구현 저장소 | [`mirrors/`](mirrors/INDEX.md)의 web 문서 링크 | 웹 이슈의 spec·plan·판단을 찾을 때 |

같은 공통 문서를 `decision/` 아래에 다시 복사하지 않는다. 위 링크가 공통 정본을 가리킨다.

## Issue 계층

미러 본문은 Linear 계층과 무관하게 항상 다음 flat 경로에 둔다.

```text
mirrors/current/{service}/{APP-ID}/{filename}
```

- `APP-{번호}`는 영구 식별자이며 폴더 slug나 parent 경로를 만들지 않는다.
- 상위·하위 관계의 정본은 Linear의 명시적 `parentId`다.
- [`mirrors/catalog.json`](mirrors/catalog.json)이 전역 APP graph와 서비스별 문서 링크를 생성물로 보관한다.
- 같은 APP 이슈가 여러 구현 저장소에 문서를 가져도 catalog node는 하나다.
- 부모가 바뀌어도 본문 경로와 bytes는 이동·변경하지 않고 catalog와 root INDEX만 갱신한다.
- 경로, 제목, cycle, related/duplicate 관계로 parent를 추측하지 않는다.
- parent 접근 실패, orphan, cycle은 자동 반영하지 않고 동기화를 중단한다.
- 부모 이슈가 완료·취소되어도 child 문서를 자동 삭제하지 않는다.

## 정본과 미러 규약

| 항목 | 규칙 |
|---|---|
| 쓰기 위치 | 구현 저장소의 기존 Issue 문서 경로 |
| 동기화 방향 | **구현 저장소 → docs** 단방향 |
| 미러 본문 | Issue가 직접 소유하는 Markdown/HTML 산출물을 원본 그대로 byte-identical 복사하며 편집하지 않음 |
| 출처 기록 | `catalog.json`에 저장소·원본 경로·Linear graph를, `latest.json`에 repository·Linear checkpoint를 기록 |
| 이름 변환 | 날짜형 원본도 미러에서는 `spec.md`·`plan.md`로 정규화할 수 있으나 본문은 변경하지 않음 |
| 인덱스 | `catalog.json`을 기반으로 root `mirrors/INDEX.md`만 생성·갱신 |
| 충돌 | 미러에 수동 변경, orphan body/state, destination collision이 있으면 덮어쓰지 않고 동기화 실패 |
| 삭제 | 원본에서 사라져도 즉시 삭제하지 않고 누락으로 보고; 검토 후 별도 이관 기록과 함께 삭제 |

미러의 본문을 직접 고치지 않는다. 수정은 정본 저장소에서 하고 다음 동기화로 가져온다. `catalog.json`, `latest.json`, `runs/`, root `INDEX.md`는 동기화 도구가 소유하는 생성물이다.

동기화 도구는 자유 형식 Markdown을 runtime 입력으로 파싱하지 않는다. `manifest.json`, `state.json`, Git checkpoint와 Linear의 명시적 hierarchy만 사용하며, 전체 destination/state/catalog 불변식을 매 실행마다 확인한다.

현재 v2 schema/layout과 일일 증분 runner는
[`pm/tools/hermes/repository-mirror/`](../../../pm/tools/hermes/repository-mirror/INDEX.md)에
있다. 기본 동작은 dry-run이며 apply·push/PR은 각각 명시해야 한다. 운영 cron은 전용 automation clone과 Linear credential 검증 후에만 등록한다.

원본 안의 상대 링크는 원본 저장소 경로를 기준으로 하므로 미러 위치에서는 끊길 수 있다. byte-identical 원칙 때문에 본문 링크를 고치지 않으며, 링크 검사는 `mirrors/current/**`의 본문을 제외한 생성 INDEX와 일반 docs 링크를 대상으로 한다. 원문 위치는 `catalog.json`의 source path와 `latest.json`의 저장소 SHA를 조합해 조회한다.

## 향후 cronjob 절차

```mermaid
flowchart LR
    A["repository별 latest SHA"] --> B["origin/dev fetch + ancestry 검사"]
    B --> C["Git name-status diff"]
    C --> D["changed mapping만 immutable SHA에서 읽기"]
    D --> E["Linear updated window + parent graph"]
    E --> F["affected body + catalog + run 검증"]
    F -->|변경 없음| G["no_change: commit/PR 없음"]
    F -->|정상 변경| H["date branch + commit + PR"]
    C -->|D/R/C·candidate·drift| I["review_required: checkpoint 유지"]
```

cronjob은 자동 merge하지 않는다. 변경이 있을 때만 날짜 branch·commit·PR을 만들고, 실패하면 Git·Linear checkpoint를 전진시키지 않는다.

## 문서 파일의 경계

| 파일 | 정본으로 갖는 것 |
|---|---|
| `spec.md` | 무엇을 왜 만드는지, 범위와 제외 범위 |
| `plan.md` | 구현 순서, 의존성, 검증 방법 |
| `decisions.md` | 게이트에서 고른 선택, 이유, 되돌리는 조건 |
| 그 밖의 `.md`·`.html` | 해당 Issue가 직접 만든 review·artifact·report·design 산출물. 원본 파일명을 유지 |
| `catalog.json`·root `INDEX.md` | Linear parent graph, 문서 목록, flat current 링크를 담는 생성물 |

`decisions.md`는 판단이 있을 때만 존재한다. 진행 상황이나 커밋 로그를 대신 저장하지 않는다.

현재 시스템 상태를 계속 갱신하는 architecture·ADR·운영 문서는 Issue 폴더에 복제하지 않고 정본의 SHA 링크만 둔다. 반대로 Issue 폴더 안의 산출물은 파일명이 `spec.md`·`plan.md`가 아니어도 누락하지 않는다.
