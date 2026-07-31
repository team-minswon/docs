# INDEX — sprint2/decision/

> 갱신일 2026-07-31

Sprint 2의 의사결정 문서를 찾는 진입점이다. 교차 서비스 설계·판단은 이 docs 저장소가 정본이고, 서비스별 Issue/Sub-issue의 `spec.md`·`plan.md`·`decisions.md`는 각 구현 저장소가 정본이다. 구현 저장소 문서는 [`mirrors/`](mirrors/INDEX.md)에 읽기 전용으로 모아 계속 증분 동기화한다.

## 어디서 무엇을 찾나

| 범위 | 정본 | 이곳의 역할 | 이럴 때 읽는다 |
|---|---|---|---|
| 제품 범위·우선순위 | [`pm/`](../../pm/INDEX.md) | 링크 | 무엇을 왜 만드는지 판단할 때 |
| Sprint 2 교차 서비스 설계·판단 | [`sprint2/`](../INDEX.md) | 링크 | 둘 이상의 서비스가 함께 바뀌거나 Sprint 2 판단을 볼 때 |
| 공통 brainstorming·spec·plan | [`superpowers/`](../../superpowers/INDEX.md) | 링크 | 단계에 묶이지 않는 교차 서비스 설계를 볼 때 |
| ai/server/web Issue 문서 | 각 구현 저장소 | [`mirrors/`](mirrors/INDEX.md)의 서비스별 문서 링크 | 구현 이슈의 spec·plan·판단을 찾을 때 |

## Issue 계층과 경로

미러 본문은 Linear 계층과 무관하게 항상 다음 flat 경로에 둔다.

```text
mirrors/current/{service}/{APP-ID}/{filename}
```

- `APP-{번호}`는 영구 식별자이며 폴더 slug나 parent 경로를 만들지 않는다.
- 상위·하위 관계의 정본은 Linear의 명시적 `parentId`다.
- [`mirrors/catalog.json`](mirrors/catalog.json)이 전역 APP graph와 서비스별 문서 링크를 생성물로 보관한다.
- 같은 APP 이슈가 여러 구현 저장소에 문서를 가져도 catalog node는 하나다.
- 부모가 바뀌어도 본문 경로와 bytes는 변경하지 않고 catalog와 root INDEX만 갱신한다.
- 경로·제목·related/duplicate 관계로 parent를 추측하지 않는다. parent 접근 실패·orphan·cycle은 자동 반영하지 않는다.

## 정본과 미러 규약

| 항목 | 규칙 |
|---|---|
| 쓰기 위치 | 구현 저장소의 기존 Issue 문서 경로 |
| 동기화 방향 | **구현 저장소 → docs** 단방향 |
| 미러 본문 | Issue가 직접 소유하는 Markdown/HTML 산출물을 원본 그대로 byte-identical 복사하며 편집하지 않음 |
| 출처 기록 | `catalog.json`에 저장소·원본 경로·Linear graph를, `latest.json`에 repository·Linear checkpoint를 기록 |
| 인덱스 | `catalog.json`을 기반으로 root `mirrors/INDEX.md`만 생성·갱신 |
| 충돌 | 미러 수동 변경, orphan body/state, destination collision이면 덮어쓰지 않고 동기화 실패 |
| 삭제 | 원본에서 사라져도 즉시 삭제하지 않고 누락으로 보고; 검토 후 별도 이관 기록과 함께 삭제 |

미러 본문을 직접 고치지 않는다. `catalog.json`, `latest.json`, `runs/`, root `INDEX.md`는 동기화 도구가 소유하는 생성물이다. 동기화 도구는 자유 형식 Markdown을 runtime 입력으로 파싱하지 않고 manifest/state/Git checkpoint와 Linear의 명시적 hierarchy만 사용한다.

## 지속 동기화와 1회 이관의 구분

2026-07-31에 기존 191개 본문과 manifest/state/catalog/checkpoint를 `develop/MVP1/decision/mirrors/`에서 현재 경로로 **한 번만 위치 이관**했다. 이 이관은 원본 mapping이나 승인 bytes를 바꾸지 않는다.

이후 전략은 이전과 같은 **일일 changed-only 증분 mirror**다. [`pm/tools/hermes/repository-mirror/`](../../pm/tools/hermes/repository-mirror/INDEX.md)가 변경된 mapping만 immutable source SHA에서 읽고, 본문·state·catalog·INDEX·run을 transaction으로 검증한 뒤 checkpoint를 전진한다. 기본은 dry-run이며 apply와 push/PR은 각각 명시해야 하고 자동 merge는 없다. cron은 이 PR에서 등록하지 않는다.

`APP-192`의 새 `decisions.md` 후보는 authoritative ownership mapping이 확인되기 전까지 `review_required`로 남기며 추측해 추가하지 않는다.

원본 안의 상대 링크는 원본 저장소 경로 기준이므로 mirror 위치에서는 끊길 수 있다. byte-identical 원칙 때문에 본문 링크를 고치지 않으며, 링크 검사는 `mirrors/current/**` 본문을 제외한 생성 INDEX와 일반 docs를 대상으로 한다.
