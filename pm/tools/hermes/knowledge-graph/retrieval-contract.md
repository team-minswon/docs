# Hermes 전체 docs 인출 계약

갱신: 2026-07-26

## 목적

Hermes는 `docs/main`의 허용된 **전체 Git 추적 지식 문서**를 공식 brain corpus로 사용한다. `pm/**`, `contracts/**`, `superpowers/**`를 모두 포함하지만 이 경로들로 한정하지 않으며, 미래에 추가될 decision·review·incident·runbook 같은 문서도 자동으로 포함한다. 폴더 allowlist를 사용하지 않는다.

`INDEX.md`와 사람이 읽는 원문이 단일 원본이다. embedding, vector DB, chunk, query log와 session memory는 Git 밖의 파생 캐시다.

## 고정 snapshot

한 답변은 최초에 고정한 40자리 revision 하나로 끝까지 완성한다. main이 중간에 움직여도 섞지 않는다.

- `OFFICIAL`: fresh `origin/main` SHA
- `OFFICIAL_SNAPSHOT_NOT_FRESH`: fetch 실패 시 마지막 확인 SHA. 현재 상태라고 단정하지 않는다.
- `PROVISIONAL`: 허용된 열린 docs PR의 head SHA

공식 문서와 provisional 문서는 별도 절로 답한다. 삭제 문서는 새 main tree에서 즉시 사라지고, 이동·추가·변경 문서는 같은 commit의 INDEX 갱신으로 라우팅된다.

## 안정 인터페이스

- `snapshot(ref)`: repository, revision, status
- `retrieve(query, revision, limit)`: routes와 path·blob SHA·excerpt를 가진 documents
- `read(path, revision)`: 고정 revision의 원문
- `health()`: backend, revision, freshness

초기 backend는 read-only Git이다. 추후 memd/OpenViking도 path, source revision, blob SHA와 status를 보존해야 하며 indexed revision이 current main과 다르면 공식 답변에 사용하지 않는다. 실패하면 Git backend로 돌아간다.

## 소스 역할

프로젝트·코드베이스 질문은 docs에서 시작한다. 실제 구현 여부는 implementation repository에서 교차 검증하고, Knowledge Graph는 구조와 영향 범위 탐색에 사용한다. Notion은 회의 원문, Linear는 담당자·상태·기한, Slack은 요청·승인·결과 대화의 정본이다.
