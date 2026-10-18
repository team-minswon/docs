# APP-522 — 옛 전사 임베딩 표 삭제 — transcript_embeddings와 부속 인덱스

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-522/옛-전사-임베딩-표-삭제-transcript-embeddings와-부속-인덱스)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

````markdown
## 배경

전사 검색은 새 표 `transcript_units`로 옮겨졌고, 옛 표로 복사하던 코드도 지워졌습니다. 그런데 옛 표 `transcript_embeddings`와 그 인덱스는 DB에 그대로 있습니다. 2026-10-02 origin/dev 기준으로 이 표를 지우는 마이그레이션은 없고(최신 revision 0024), 노트 삭제 코드(`deleted_notes.py`)가 아직 이 표에서 행을 지웁니다. 끝나면 옛 표가 사라지고, 새 DB와 기존 DB 모두 같은 스키마가 됩니다.

과거 마이그레이션 0003의 downgrade에 있는 drop은 이 작업을 대신하지 않습니다.

## 바뀌는 흐름

```mermaid
flowchart LR
    subgraph before["지금"]
        A1["검색"] --> A2["transcript_units"]
        A3["노트 삭제"] --> A2
        A3 --> A4["transcript_embeddings 남은 표"]
    end
    subgraph after["이 이슈 뒤"]
        B1["검색"] --> B2["transcript_units"]
        B3["노트 삭제"] --> B2
    end
```

## 하는 것

- [ ] 운영 배포와 롤백 대상 버전이 옛 표를 읽지 않는지 확인하고, 지워도 되는 배포 경계를 기록합니다.
- [ ] 최신 revision 뒤에 옛 표와 부속 인덱스를 지우는 upgrade revision을 더합니다. 이미 적용된 마이그레이션은 고치지 않습니다.
- [ ] `deleted_notes.py`의 삭제 대상 목록에서 옛 표를 뺍니다.
- [ ] 복제 DB나 같은 모양의 테스트 DB에서 기존 스키마 → upgrade, 빈 DB → head를 둘 다 돌립니다. `transcript_units`의 행과 검색이 그대로인지 확인합니다.
- [ ] 옛 표를 지키려고만 있던 테스트가 있으면 지웁니다.

## 안 하는 것

* 이미 지운 `legacy.py`와 기동 배선을 다시 만지기
* 과거 마이그레이션 안의 옛 표 참조 지우기. 이력으로 남깁니다.
* 새 검색 방식이나 임베딩 도입: <issue id="ffc2b57d-29b5-4d3b-98ca-9392e5454b30" href="https://linear.app/minswon/issue/APP-605/에이전트-채팅-lane-고도화-탐색-구조-한국어-검색-웹과-guardrail">APP-605</issue>

## 완료 기준

- [ ] upgrade 뒤 옛 표와 부속 인덱스가 없고, `transcript_units`와 검색은 그대로입니다.
- [ ] 빈 DB 초기화와 기존 DB upgrade가 모두 통과합니다.
- [ ] 실행 코드(`src/`)에 옛 표 이름이 남지 않습니다.
- [ ] 검사 넷이 통과하고, 되돌릴 수 있는 revision 경계를 적어 둡니다. 운영 적용 여부는 실제 실행 기록으로 나눠 적습니다.

---

* 선행: <issue id="19adec6c-cf6c-40c2-9fbe-2a773d98b911" href="https://linear.app/minswon/issue/APP-514/실시간-후보-선별의-3축-검색-전환과-배치-단위-색인">APP-514</issue>의 새 검색 경로 운영 반영과 옛 앱 사용 종료 확인
* 후속: 없음
* 관련: <issue id="ffc2b57d-29b5-4d3b-98ca-9392e5454b30" href="https://linear.app/minswon/issue/APP-605/에이전트-채팅-lane-고도화-탐색-구조-한국어-검색-웹과-guardrail">APP-605</issue>
* 설계: docs `projects/PRO-33-회의-중-맥락-연결/spec/APP-514/spec.md`

>>> 이전 본문

## 배경

검색은 transcript_units로 옮겨졌고 옛 델타 복사 코드와 기동 배선은 제거됐습니다. 남은 작업은 transcript_embeddings와 부속 인덱스를 지우는 후속 upgrade migration입니다. 과거 migration의 downgrade에 있는 drop은 이 작업의 완료 근거가 아닙니다.

변경 대상은 heymoa-ai입니다. 운영 DB의 실제 잔재와 현재 배포 revision은 실행 전에 다시 확인합니다.

## 하는 것

- [ ] 운영 배포와 롤백 대상이 옛 표를 읽지 않는지 확인하고 삭제 가능한 배포 경계를 기록합니다.
- [ ] 현재 migration head 뒤에 옛 표와 부속 인덱스를 삭제하는 upgrade revision을 추가합니다. 과거 적용 migration은 고치지 않습니다.
- [ ] 복제 DB 또는 동등한 테스트 DB에서 기존 schema → upgrade와 신규 DB → head를 확인합니다. transcript_units의 행·색인과 검색이 보존되는지 검증합니다.
- [ ] 옛 표 보존만을 위한 임시 테스트가 남아 있으면 정리하고, migration 전후 schema와 복구 제약을 기록합니다.

## 안 하는 것

* 이미 제거된 [legacy.py](<http://legacy.py>)·기동 배선의 재작업
* 과거 migration 이력의 옛 표 참조 삭제
* 새 검색 축·임베딩 도입. 해당 비교와 채택은 [APP-605](<https://linear.app/minswon/issue/APP-605>)가 맡습니다.

## 완료 기준

- [ ] upgrade 뒤 옛 표·부속 인덱스가 없고 transcript_units와 현재 검색이 유지됩니다.
- [ ] 신규 DB 초기화와 기존 DB upgrade가 모두 통과합니다.
- [ ] 실행 코드에 옛 표 읽기·복사 경로가 없으며 과거 migration 참조는 이력으로 남깁니다.
- [ ] 저장소 필수 검사가 통과하고 배포·복구 가능한 revision 경계가 명시됩니다. 운영 적용 여부는 실제 실행 증거로 구분합니다.

---

* 선행: [APP-514](<https://linear.app/minswon/issue/APP-514>)의 새 검색 경로 운영 반영과 구형 앱 사용 종료 확인
* 관련: [APP-605](<https://linear.app/minswon/issue/APP-605>) — 새 색인 후보의 용량 판단
* 경위: docs `projects/PRO-33-회의-중-맥락-연결/spec/APP-514/spec.md`

>>>
````

### Linear 댓글 원문

#### 댓글 d169c906-925a-49d5-99a6-6887e9db481b

```json
{
  "id": "d169c906-925a-49d5-99a6-6887e9db481b",
  "attachments": [],
  "createdAt": "2026-10-01T15:56:04.393Z",
  "updatedAt": "2026-10-01T15:56:04.363Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
정리: 제목과 본문을 쉬운 말로 다시 썼습니다. 이전 본문은 맨 아래 접힌 절에 그대로 있습니다. 2026-10-02 origin/dev에 `transcript_embeddings`를 지우는 마이그레이션이 없고(최신 0024) `deleted_notes.py`가 아직 이 표를 참조해 상태는 Backlog로 둡니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-522",
  "uuid": "849efdfe-7e88-4dbd-a867-eb140d4c3941",
  "title": "옛 전사 임베딩 표 삭제 — transcript_embeddings와 부속 인덱스",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-522/옛-전사-임베딩-표-삭제-transcript-embeddings와-부속-인덱스",
  "gitBranchName": "feature/app-522-옛-전사-임베딩-표-삭제-transcript_embeddings와-부속",
  "createdAt": "2026-08-31T09:50:08.524Z",
  "updatedAt": "2026-10-15T10:33:23.748Z",
  "archivedAt": null,
  "completedAt": null,
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Todo",
  "statusType": "unstarted",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-08-31T09:50:08.524Z",
      "endedAt": "2026-10-15T10:33:23.744Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-15T10:33:23.744Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-605",
        "title": "에이전트 채팅 lane 고도화 — 탐색 구조 · 한국어 검색 · 웹과 Guardrail"
      }
    ],
    "duplicateOf": null
  }
}
```
