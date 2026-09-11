# 계약 변경 제안

- 관련 정본: [`contracts/specs/openapi3-ai.yml`](../../../contracts/specs/openapi3-ai.yml) · [`contracts/specs/openapi3-server.yml`](../../../contracts/specs/openapi3-server.yml) · [`contracts/server-ai.md`](../../../contracts/server-ai.md) · [`contracts/server-web.md`](../../../contracts/server-web.md)
- 발행자: `heymoa-ai` (분석·재점검 결과), `heymoa-server` (요청·반영 신호·흐름 상태·검토 API)
- 소비자: `heymoa-server`, `heymoa-web`

스키마는 정본에만 둔다. 이 문서는 무엇이 바뀌는지와 호환성만 적는다.

## 바뀌는 약속

| 방향 | 경로·이벤트 | 변경 | 호환성 |
|---|---|---|---|
| server → ai | `POST /internal/v1/meeting-analyses` | 요청에 분석 기준 날짜를 싣는다. 결과에 할 일의 담당(화자 참조·이름·미정과 후보)·기한(연월일·미정과 후보)과 충돌 판정을 싣는다 | 필드 추가. 서버가 먼저 받을 준비를 해야 한다 |
| ai → server | 회의 분석 콜백 | 위 결과 필드와 요약(SUMMARY) 영역을 받는다. 서버의 영역 목록은 지금 관계·평가 둘뿐이다 | 서버가 모르는 영역·필드를 거절하는지 무시하는지 `미확인` |
| server → ai | 확정 뒤 재점검·회의 간 관계 연결 요청 | 새 경로. 이름은 서버 흐름 spec 에서 정한다 | 추가 |
| ai → server | 재점검·연결 결과 콜백 | 새 경로. 편입할 관계와 회의 간 관계를 싣는다 | 추가 |
| server → ai | 승인 지식 반영 신호 | 새 약속. 이벤트·폴링·콜백 중 형태 미정 | 추가 |
| server → ai | `POST /internal/v1/project-analyses` 비교 목적 | 충돌은 회의 분석으로, 대체·완료·취소·보강·재언급은 회의 간 연결로 옮겨 이 목적의 역할이 없어진다. 유지·제거는 spec 에서 정한다 | `미확인` |
| server ↔ ai | `POST /internal/v1/analyses` · 구형 분석 콜백 | 제거 | 비호환 |
| web → server | `POST /v1/notes/{noteId}/analyses` | 제거 | 비호환 |
| web → server | `GET /v1/notes/{noteId}/analyses/latest` | 지난 노트의 구형 결과를 읽기 전용으로 남긴다. 새 노트의 요약 탭은 새 결과를 읽는다 — [`migration.md`](migration.md) | 호환 |
| web → server | 확정 | web 은 `POST·GET /v1/notes/{noteId}/meeting-approval`, 서버와 계약은 `POST /v1/notes/{noteId}/approval` 이다. 한쪽으로 맞춘다 | 지금 불일치 |
| web → server | `/v1/notes/{noteId}/meeting-review/relations/{relationId}` · `…/relations/recheck` | 계약과 서버에 없다. 사용자가 관계를 검토하지 않으므로 화면에서 뺀다 | web 만 영향 |
| web → server | `/v1/projects/{projectId}/concept-summary` · `…/refresh` | 계약과 서버에 없다(내부용 조회만 있음). 계약에 넣을지 화면에서 뺄지 정한다 | `미확인` |
| web → server | `PATCH /v1/notes/{noteId}/meeting-review/items/{itemId}` | 사람 수정이 원본을 덮지 않고 revision 으로 남는다는 것을 응답에서 구분한다 | 응답 모양 `미확인` |
| server → web | 노트 흐름 상태 조회 | 새 약속. [`state.md`](state.md)의 상태를 돌려준다 | 추가 |
| server (내부) | 승인 지식 조회 | 관계 revision 이력을 읽는 조회를 더한다 | 추가 |

## 정상·실패 순서

```mermaid
sequenceDiagram
    participant Web as heymoa-web
    participant Server as heymoa-server
    participant AI as heymoa-ai
    Server->>AI: 회의 분석 요청 (분석 기준 날짜)
    AI-->>Server: 접수
    AI->>Server: 결과 콜백 (담당·기한 · 충돌 · 요약)
    Server-->>Web: 흐름 상태 검토 가능
    Web->>Server: 수정 · 저장 (검토 완료)
    Server->>AI: 재점검 · 회의 간 연결 요청
    alt 성공
        AI->>Server: 결과 콜백 (편입할 관계)
        Server->>AI: 반영 신호
        Server-->>Web: 흐름 상태 완료
    else 실패 · 시간 초과
        AI->>Server: 실패 콜백 또는 무응답
        Server-->>Web: 흐름 상태 연결 실패 (확정 유지)
        Web->>Server: 다시 요청
    end
```

## 경계 조건

- 식별자와 멱등성: 분석·재점검 요청은 요청 ID 로 멱등이다. 같은 요청의 재전송은 보관된 결과로 수렴한다. 확정은 회의 단위로 한 번이다.
- 시간: 분석 기준 날짜는 서버가 요청을 보관할 때 정하고 재전달·재생에서 바꾸지 않는다. 서버에 워크스페이스·사용자 시간대가 없어 `Asia/Seoul` 로 자른다.
- 담당자: 화자 참조는 요청에 준 화자 식별자와 같은 형식이다. 이름은 발화의 원문 텍스트다. 미정이면 후보를 따로 싣는다. 필드 이름은 `미확인`.
- 순서: 반영 신호보다 늦게 도착한 옛 신호가 heymoa-ai 색인을 되돌리지 않는다. 늦게 도착한 콜백은 흐름 상태를 되돌리지 않는다.
- 재점검 결과는 사람 revision 을 덮지 않는다.

## 배포 순서와 정본 반영

```mermaid
flowchart TD
    AGREE["계약 합의"] --> MIX{"혼합 버전이 호환되는가?"}
    MIX -->|"필드 추가 · 새 경로"| SERVER["server 가 먼저 받을 준비"] --> AI["ai 가 싣기 시작"] --> WEB["web 전환"]
    MIX -->|"구형 제거 · web 경로 정리"| TOGETHER["세 레포 pro-34 를 dev 에 함께 병합"]
```

- 추가 계약은 서버가 모르는 필드를 받아도 거절하지 않게 먼저 준비하고, heymoa-ai 가 싣고, heymoa-web 이 마지막에 쓴다. heymoa-ai 가 먼저 나가면 서버의 엄격한 파싱에 거절될 수 있다(`미확인`).
- 제거·불일치 정리는 한 레포만 바꾸면 경로가 어긋나므로 세 레포의 `pro-34` 를 dev 에 함께 병합한다. 병합과 되돌리기는 [`rollout.md`](rollout.md)를 따른다.
- 병합 뒤 되돌릴 때도 세 레포를 함께 되돌린다.
- [ ] `openapi3-ai.yml`·`openapi3-server.yml` 을 기존 계약 미러 흐름(spec 브랜치 → `docs/pro-34/specs`)으로 갱신한다
- [ ] `contracts/server-ai.md`·`contracts/server-web.md` 에 흐름 순서와 확정·흐름 상태 경로를 반영한다
