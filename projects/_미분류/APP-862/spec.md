# APP-862 — DB 접근 계층 재구성 — 동기 엔진 하나 · ORM 전환 · 자체 checkpoint 저장기 · 연결 관측

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-862/db-접근-계층-재구성-동기-엔진-하나-orm-전환-자체-checkpoint-저장기-연결-관측)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

````markdown
## 배경

heymoa-ai는 DB 연결을 13개 파일 71곳에서 각자 열고, 풀도 둘(SQLAlchemy 일반 풀 · LangGraph checkpoint용 psycopg 풀)이라 누가 연결을 얼마나 쥐는지 보이지 않고 lane별로 제어할 수도 없습니다. SQLAlchemy를 쓰지만 쿼리의 대부분이 원문 SQL(`text()` 46곳)이고, 같은 실행 저장소 코드가 회의 · 프로젝트로 두 벌 있습니다. 이 작업이 끝나면 연결은 한 엔진 · 한 경계로만 열리고, 어느 lane이 연결을 얼마나 기다리고 쥐는지 지표와 `pg_stat_activity`로 보입니다.

```mermaid
flowchart LR
    subgraph 지금
        A1["앱 코드 71곳"] --> P1["SQLAlchemy 풀"]
        C1["공식 checkpoint 저장기<br/>인스턴스 잠금"] --> P2["psycopg 풀"]
    end
    subgraph 후
        A2["리포지토리 메서드<br/>@transactional(설정값)"] --> P3["동기 엔진 하나"]
        C2["PgCheckpointSaver<br/>잠금 없음"] --> P3
    end
```

## 하는 것

- [ ] SQLAlchemy 동기 엔진 하나와 리포지토리 메서드의 트랜잭션 경계 데코레이터(읽기 · 쓰기 · 격리 등은 설정값으로)
- [ ] 경계가 거는 공통 처리: 목적 태그(`application_name`) · 쿼리 상한 · lane별 동시 몫 · 취소 시 쿼리 끊기 · 대기/점유 지표 · 오류 번역
- [ ] 공식 checkpoint 테이블을 그대로 쓰는 자체 `PgCheckpointSaver` — 기존 채팅 데이터 이관 없음, 인스턴스 잠금 없음
- [ ] trigram 연산이 든 쿼리 5곳을 뺀 DB 접근을 ORM으로 전환 (Advanced Alchemy 동기 리포지토리 포함)
- [ ] 두 벌 코드(회의 · 프로젝트 실행 저장소, 보관 헬퍼) 하나로, 쓰이지 않게 되는 풀 설정 · 정책 칸 · 잠금 삭제
- [ ] 임대를 `leases` 테이블 하나로, 관계 원장 advisory lock을 유니크 제약으로
- [ ] 영속 계층 이름을 writing-code 이름 규칙에 맞춤

## 안 하는 것

* 관계 임대를 실시간 cycle에 합치기 — 배치 게이트에서 관계를 뺀 결정(ADR 2026-09-29)을 다시 열어야 해서 별도로 봅니다
* 채팅 턴 Valkey 잠금 제거 — 서버의 같은 turnId 재전송 경로를 확인한 뒤 판단합니다
* 바깥 API 호출(서버 · LLM)의 오류 처리 데코레이터 — DB와 별개 작업입니다
* 읽기 복제본 · Litestar 이전 · DI 라이브러리 도입
* writing-code 규칙 문서 수정(데코레이터 이름 관례) — 하네스 PR로 따로 올립니다

## 완료 기준

- [ ] 서비스 실행 경로에서 DB 연결을 여는 곳이 경계 하나뿐이고, psycopg 풀 생성 코드가 없습니다
- [ ] 공식 checkpoint 적합성 묶음(`langgraph-checkpoint-conformance`) 기본 항목이 통과합니다
- [ ] 공식 저장기가 쓴 승인 대기 채팅을 새 저장기가 재개하고, 그 반대도 됩니다
- [ ] 같은 checkpoint에 동시 `aput_writes`, 다른 thread 동시 실행 시험이 통과합니다
- [ ] 운영 DB에서 `application_name`으로 lane이 구분되어 보입니다
- [ ] 검색 쿼리의 실행 계획 고정 테스트와 짝 검사(`pair`)가 통과합니다
- [ ] 검사 넷이 통과합니다

우선순위는 Medium으로 두었습니다. 지금 장애는 아니지만, 이후 DB 관련 작업이 모두 이 구조 위에 올라가기 때문입니다.

---

* 선행: 없음
* 관련: <issue id="6b311bc2-20e9-4fa6-b185-69a0a44a87d3" href="https://linear.app/minswon/issue/APP-766/모델-호출-중-db-연결-점유-해소-실행-임대-관계-이력-증분-조회">APP-766</issue>(모델 호출 중 DB 연결 점유 해소) · <issue id="467a645e-5ed1-4010-80ae-28347566e9dd" href="https://linear.app/minswon/issue/APP-849/ai-일반-db-풀을-pool-size-5-max-overflow-10sqlalchemy-기본값으로-되돌린다">APP-849</issue>(일반 풀 크기) · <issue id="9d0b71bd-ada9-4cb3-b53f-b89e864148bd" href="https://linear.app/minswon/issue/APP-769/과한-검증공개면테스트-정리-dto-이중-검사-테스트-파라미터-폭증-회의-분석-큐-밖-경로-삭제">APP-769</issue>(과한 검증 정리)
````

### Linear 댓글 원문

#### 댓글 226938bb-4d8a-478a-9558-edef9c0c8a6f

```json
{
  "id": "226938bb-4d8a-478a-9558-edef9c0c8a6f",
  "attachments": [],
  "createdAt": "2026-10-03T11:58:08.585Z",
  "updatedAt": "2026-10-03T11:58:08.530Z",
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
설계가 하나 바뀌었습니다. **trigram 쿼리도 ORM 식으로 옮깁니다.**

- 처음에는 trigram·측정 쿼리 5곳을 원문 SQL로 남길 계획이었습니다. 이 5곳도 ORM 식(`.op("%")` · `func.similarity` · `.cte()` · `table_valued`)으로 쓰기로 바꿨습니다.
- 전환 뒤 기준선과 같은 데이터로 다시 재서, 속도 차이가 큰 쿼리만 `search/queries.py`에 원문으로 남깁니다. 남긴 쿼리는 근거를 `baseline.md`에 적습니다.
- 이유: 속도 차이가 크지 않으면 ORM으로 통일한다는 사용자 결정을 따랐습니다.

spec: `docs/app-862/db-access-layer` @ `c88a846` · plan 갱신 `f52d392b`
```

#### 댓글 c097c6f9-6bef-4673-abd6-dc4482cc72dd

```json
{
  "id": "c097c6f9-6bef-4673-abd6-dc4482cc72dd",
  "attachments": [],
  "createdAt": "2026-10-03T11:51:28.229Z",
  "updatedAt": "2026-10-03T11:51:28.181Z",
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
착수했습니다. 브랜치는 `refactor/app-862/db-access-layer`(← `dev`)이고, 계획은 `docs/issues/APP-862-db-access-layer/plan.md`(`f516beef`)에 올렸습니다.

진행 순서
1. 전환 전 기준선 측정 (뜨거운 경로 쿼리의 실행 계획과 지연)
2. 트랜잭션 경계와 동기 엔진 도입 (기존 async 엔진과 잠시 공존)
3. checkpoint 저장기
4. 칸 타입과 레코드 이름 정리
5. 실행 저장소 하나로 합치기와 `leases` 표
6. 실시간 영속 계층
7. 검색 계층
8. 삭제 정리와 오류 소비자
9. 옛 경로 걷어내기
10. 기준선 다시 재기

마이그레이션은 `0026_db_access_layer` 하나로 두고, 단계가 진행되면서 그 파일을 고쳐 씁니다.
```

#### 댓글 f4484b3a-1662-4298-95f1-da11d6471e51

```json
{
  "id": "f4484b3a-1662-4298-95f1-da11d6471e51",
  "attachments": [],
  "createdAt": "2026-10-03T11:48:45.541Z",
  "updatedAt": "2026-10-03T11:48:45.494Z",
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
설계를 하나 더했습니다. **DB 오류 표준**입니다.

- 오류 번역은 트랜잭션 경계 한 곳에서만 합니다. SQLSTATE 계열에 따라 `StorageUnavailableError` · `StorageTimeoutError` · `StorageConflictError` 셋으로 바꾸고, 셋의 공통 조상은 `StorageError`입니다. 문법 오류나 없는 칸 같은 우리 코드의 버그는 번역하지 않고 그대로 터지게 둡니다.
- 경계 밖에서는 SQLAlchemy·psycopg 예외를 잡지 않습니다. 그래서 다음 세 자리가 정리됩니다.
  - 어댑터의 `except Exception`
  - `live_dispatch/reports.py`가 예외 이름을 문자열로 비교하는 부분
  - `deleted_note_sweep.py`의 SQLAlchemy import
- 도메인 의미가 있는 오류(`MeetingRunConflictError` 등)는 그대로 둡니다.
- 재시도는 `SERIALIZABLE`에서 생기는 `40001`만 경계가 직접 합니다.

바깥 API 오류는 여전히 이번 범위 밖입니다.

spec: `docs/app-862/db-access-layer` @ `26acd7e`
```

#### 댓글 e5f9b433-35ef-40ea-8d68-f2ae75ceb54d

```json
{
  "id": "e5f9b433-35ef-40ea-8d68-f2ae75ceb54d",
  "attachments": [],
  "createdAt": "2026-10-03T11:46:34.714Z",
  "updatedAt": "2026-10-03T11:46:34.684Z",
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
설계를 확정했습니다.

**정한 것**
- SQLAlchemy **동기 엔진 하나**를 둡니다. async 엔진과 checkpoint용 psycopg 풀은 없앱니다.
- 리포지토리 메서드에 트랜잭션 경계 데코레이터를 하나 붙입니다. 읽기·쓰기·격리 수준 같은 방식은 설정값 객체로 넘깁니다. 경계는 목적 태그, 쿼리 상한, lane별 몫, 취소, 대기·점유 지표, 오류 번역을 공통으로 처리합니다.
- 엔진에 넘기는 길은 둘입니다. 기본은 **ORM 모델 경로**(Advanced Alchemy 리포지토리)입니다. 원문 SQL은 `queries.py`에 이름을 등록한 trigram 쿼리 5개만 받습니다.
- 연결은 쿼리를 보내는 동안만 쥡니다. 연결은 첫 쿼리 때 빌리고, 직렬화와 역직렬화는 트랜잭션 밖에서 합니다.
- LangGraph는 `BasePostgresSaver`를 상속한 자체 `PgCheckpointSaver`로 같은 엔진·같은 경계 위에 올립니다. 공식 테이블과 버전 형식을 그대로 써서 기존 채팅을 이관하지 않아도 됩니다. 인스턴스 잠금은 없앱니다. 시제품에서 적합성 시험, 공식 저장기와의 상호 재개, 동시 쓰기 시험을 모두 통과했습니다.
- 임대는 `leases` 테이블 하나로 모으고, 관계 원장의 advisory lock은 유니크 제약으로 바꿉니다.
- 두 벌로 있는 코드와 쓰이지 않는 의존성을 정리합니다. 대상은 `greenlet`과 운영에서 꺼져 있는 DB 계측 두 개입니다.

**일부러 안 한 것**
- 관계 임대를 cycle에 합치기
- 채팅 턴 Valkey 잠금 제거
- 바깥 API 오류 처리 데코레이터
- 읽기 복제본
- Litestar 이전
- 옛 임대 칸과 옛 앱 호환 칸 삭제 (다음 배포에서 합니다)

**설계:** docs `projects/_미분류/APP-862/spec.md` — 브랜치 `docs/app-862/db-access-layer` @ `358aede`
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-862",
  "uuid": "579181b2-3627-466c-9a1d-f839f626e6d2",
  "title": "DB 접근 계층 재구성 — 동기 엔진 하나 · ORM 전환 · 자체 checkpoint 저장기 · 연결 관측",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-862/db-접근-계층-재구성-동기-엔진-하나-orm-전환-자체-checkpoint-저장기-연결-관측",
  "gitBranchName": "feature/app-862-db-접근-계층-재구성-동기-엔진-하나-orm-전환-자체",
  "createdAt": "2026-10-03T11:34:28.178Z",
  "updatedAt": "2026-10-06T05:53:02.720Z",
  "archivedAt": null,
  "completedAt": "2026-10-03T19:04:46.115Z",
  "startedAt": "2026-10-03T11:49:45.339Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "2a8f176a-ef95-4277-8d98-db5772e63968",
      "title": "APP-862 아티팩트 (URL)",
      "subtitle": "Try out Artifacts created by Claude users",
      "url": "https://claude.ai/artifact/CwdQWXTAk8SbDJNaudRdLk"
    },
    {
      "id": "5c0a4703-f59a-42be-a7ef-b71ed1e381f3",
      "title": "APP-862 아티팩트 (파일)",
      "subtitle": null,
      "url": "https://uploads.linear.app/55cc7f65-2255-4795-9c50-a83811630c40/f0f3d705-7c3d-4af7-85ed-c1f9f2a05dd3/2f181726-6b84-4836-8dc9-610ddd85b0e9?signature=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwYXRoIjoiLzU1Y2M3ZjY1LTIyNTUtNDc5NS05YzUwLWE4MzgxMTYzMGM0MC9mMGYzZDcwNS03YzNkLTRhZjctODVlZC1jMWY5ZjJhMDVkZDMvMmYxODE3MjYtNmI4NC00ODM2LThkYzktNjEwZGRkODViMGU5IiwiaWF0IjoxNzkyMzEzODIzLCJleHAiOjE3OTIzMTQxMjN9.3ZsV82V5qSyyqTFDdd7yTjVsYd-DdB0DLLi-57MBwP0"
    },
    {
      "id": "f39b5d0f-c446-49f7-a817-47a691acc736",
      "title": "[APP-862] DB 접근 계층의 동기 관문 재구성",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/246"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-03T11:34:28.178Z",
      "endedAt": "2026-10-03T11:49:45.354Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-03T11:49:45.354Z",
      "endedAt": "2026-10-03T19:04:46.138Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-03T19:04:46.138Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-769",
        "title": "과한 검증·공개면·테스트 정리 — DTO 이중 검사 · 테스트 파라미터 폭증 · 회의 분석 큐 밖 경로 삭제"
      },
      {
        "id": "APP-766",
        "title": "모델 호출 중 DB 연결 점유 해소 — 실행 임대 · 관계 이력 증분 조회"
      },
      {
        "id": "APP-922",
        "title": "회의 뒤 분석을 요약 먼저 · 화자 분리 뒤 담당으로 나눠 실행 (ai)"
      }
    ],
    "duplicateOf": null
  }
}
```
