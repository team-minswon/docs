# APP-950 — core 의 JPA 임시 허용 제거

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-950/core-의-jpa-임시-허용-제거)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

모듈 컷 동안 공용 계층이 JPA·Querydsl 어노테이션과 이를 처리하는 KSP 설정을 임시로 가졌다. 엔티티는 앞선 분리 초안들이 옮겼지만, 감사 기반 클래스(`AuditableEntity`)와 영속 설정, 경계 규칙 테스트의 허용 목록이 남아 있다.

## 하는 것

- [ ] 공용 계층에서 JPA·Hibernate·Querydsl 어노테이션과 import 를 모두 제거한다(`AuditableEntity`, `@Embeddable`·`@Converter` 값 타입, 남아 있는 `@QueryProjection` 포함)
- [ ] 공용 모듈 빌드에서 영속 규약 플러그인(KSP·Querydsl·allopen·JPA)을 뗀다. 공용 계층·api·realtime 이 직접 쓰는 `io.hypersistence.tsid.TSID`(`rg -l 'io.hypersistence.tsid.TSID'` 로 찾는다)는 영속 유틸이 아니라 TSID 라이브러리로 직접 선언하고 쓰는 모듈에서 보이게 한다
- [ ] 경계 규칙 테스트의 허용 목록 남은 항목을 해소하거나 이유와 함께 정리하고 임시 규칙을 정식 규칙으로 바꾼다
- [ ] `harness/rules/architecture.md`·`AGENTS.md` 의 임시 허용 문구를 같은 PR 에서 지운다

## 안 하는 것

* 별도 프로세스 분리

## 완료 기준

- [ ] 공용 모듈 소스에서 `rg 'jakarta.persistence|org.hibernate|io.hypersistence.utils|com.querydsl|@QueryProjection|AuditableEntity'` 결과가 비어 있다
- [ ] 공용 모듈의 빌드 설정에 KSP·Querydsl·allopen·JPA 플러그인이 없다
- [ ] 경계 규칙 테스트의 허용 목록이 비어 있다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

---

* 선행: <issue id="da4b09cf-103c-4f20-81f1-ffa6168af3f0" href="https://linear.app/minswon/issue/APP-976/영속-분리-1-녹음-세션-펜싱-핸드오버-조회-투영">APP-976</issue>, <issue id="2dbdc1e2-a9b3-4c1e-a2bf-6851f1bb6920" href="https://linear.app/minswon/issue/APP-978/영속-분리-2-회의-노트-참여자-안건">APP-978</issue>, <issue id="5f300a34-e0b7-402f-bd27-bf7c5ed5c410" href="https://linear.app/minswon/issue/APP-983/영속-분리-3-분석-요청-검토본">APP-983</issue>, <issue id="8234d8ce-6f7a-4d4f-befc-16ed7fe76232" href="https://linear.app/minswon/issue/APP-985/영속-분리-4-제안-관계-이벤트">APP-985</issue>, <issue id="0bb151c5-063d-4582-aeaa-5ef5a571bbd6" href="https://linear.app/minswon/issue/APP-991/영속-분리-5-프로젝트-지식-할-일-개념-요약">APP-991</issue>, <issue id="0dc1e158-832f-4a2b-8de5-483b7f0ac3d7" href="https://linear.app/minswon/issue/APP-997/영속-분리-6-워크스페이스-사용자-멤버-초대-게스트">APP-997</issue>, <issue id="78fbf759-3913-4adf-bae0-e92af2d4d2c0" href="https://linear.app/minswon/issue/APP-999/영속-분리-7-agentchat-agentdelegation-agentcontext">APP-999</issue>, <issue id="3e83d069-18e5-4d36-9d9f-86f6d02f259d" href="https://linear.app/minswon/issue/APP-948/영속-분리-8-diarization-outbox">APP-948</issue>, <issue id="1ae7fcd1-8840-4e03-ad46-c99dc516574a" href="https://linear.app/minswon/issue/APP-965/테스트-이동-2-api-모듈-계약-생성-집계">APP-965</issue>, <issue id="3d3d1108-0447-4aa7-a980-ee0c22dbb9a5" href="https://linear.app/minswon/issue/APP-968/테스트-이동-3-realtime-모듈">APP-968</issue>, <issue id="ca60956c-1716-4bf8-b73a-128ce7741a03" href="https://linear.app/minswon/issue/APP-945/모듈-경계-규칙-테스트-같은-모듈-안-허용되지-않는-import">APP-945</issue>, <issue id="c0c4e62d-9d91-432d-9638-3cec6b7bfe62" href="https://linear.app/minswon/issue/APP-949/영속-분리-기반-감사-기반-클래스-식별자-부여-조회-투영-규약-알림으로-증명">APP-949</issue>, <issue id="c968f6c7-4928-45ab-ab44-99a4c68837b4" href="https://linear.app/minswon/issue/APP-954/영속-분리-9-전사-발화-공백-오디오-객체">APP-954</issue>, <issue id="4b2f1c77-c3a1-460c-b2fd-5d981db790c9" href="https://linear.app/minswon/issue/APP-959/영속-분리-10-인증-도구-연동-세션-토큰-데스크톱-인증-흐름-도구-연결">APP-959</issue>
* 후속: <issue id="d2dad9e3-2ae5-4f54-a901-2f81b195bc97" href="https://linear.app/minswon/issue/APP-956/아키텍처-규칙-최종-대조-검증-시나리오-전체-실행-롤백-리허설-브랜치-리베이스">APP-956</issue>, <issue id="8dc33aa9-a63a-4763-a537-df356903d358" href="https://linear.app/minswon/issue/APP-979/팀-구현-규칙-반영-모듈-구조-의존-방향-새-코드의-위치-테스트-배치">APP-979</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I46 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I46-remove-temporary-jpa-in-core.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 ac71c0cc-f451-4bd1-9557-474c068a6d0f

```json
{
  "id": "ac71c0cc-f451-4bd1-9557-474c068a6d0f",
  "attachments": [],
  "createdAt": "2026-10-08T01:08:51.913Z",
  "updatedAt": "2026-10-08T01:08:51.881Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-server/pull/420 (프로젝트 브랜치에 squash `26cda8b3`)

**된 것**
- core에서 `AuditableEntity.kt`를 삭제하고 영속 규약 플러그인(KSP·Querydsl·kotlin-jpa·allopen)과 `api(starter-data-jpa)`·`api(hypersistence-utils)`를 뗐습니다. persistence가 `starter-data-jpa`와 `hypersistence-utils`를 직접 선언합니다. `io.hypersistence.tsid.TSID`를 쓰는 core·api·realtime(과 core testFixtures)은 `libs.hypersistence.tsid`(2.1.4, 예전에 utils가 끌어오던 버전과 같음)를 직접 선언합니다. 빌드 의존 보충으로 core는 `spring-tx`, infra는 `spring-boot-starter`, api는 `spring-jdbc`를 직접 선언했습니다(전부 Boot BOM 버전, 새 라이브러리 없음).
- core에서 Hibernate를 import하던 곳은 `DbConstraint.violates` 하나였고, 원인 사슬에서 `getConstraintName()`을 가진 예외를 리플렉션으로 읽도록 바꿨습니다(동작 불변). 진짜 Hibernate 예외로 닿는 경로는 조립 모듈의 `*IT`(동시성 시험)가 봅니다. core 단위 시험 3개는 Hibernate 예외 생성부를 core 시험용 `NamedConstraintViolation`으로 바꿨고 단언은 그대로입니다.
- `core-infra-imports.txt`는 항목이 이미 없어 파일째 지우고 `ModuleBoundaryRuleTest`에서 읽는 코드도 뺐습니다. 이제 허용 목록 없이 core의 domain·application이 infra를 import하면 실패합니다. `entity-declarations.txt`·`common-ownership.txt`는 마지막 항목 1줄씩 삭제.
- `architecture.md` 5곳(모듈 규약의 「core는 임시」, I46 임시 문장, 경계 규칙 허용 목록 문장, `CoreEntityOpenTest` 설명, Q 타입 문장)을 고쳤고, KDoc의 `@QueryProjection` 언급 6곳과 `AuditableJpaEntity`·규약 플러그인 주석의 「임시/I46」 표현을 정리했습니다.
- 검증: 병합 직전 `clean spotlessCheck build` 3분 25초 통과(3072건 실패 0). 기준선 대조 — 계약 해시 동일, 리스너 동일, 테스트 감소 0(사라진 이름 5건은 전부 개명: 앞 이슈 3건 + 이번 `CoreEntityOpenTest` 첫 시험 「core 의 엔티티와 MappedSuperclass 가 클래스패스에 있다」, `ModuleBoundaryRuleTest` 규칙 이름에서 「허용 목록 밖의」 삭제). core·api·realtime·infra 소스에서 `jakarta.persistence`·`org.hibernate`·`com.querydsl` 0건, 남은 `org.springframework.data` 히트는 Redis(`org.springframework.data.redis`)뿐입니다. 마이그레이션 변경 0.

**안 된 것**
- 없습니다. core의 영속 의존이 0이 되었습니다.

**설계와 달라진 것**
- 이슈에 없던 `DbConstraint` 리플렉션 처리와 `NamedConstraintViolation`을 추가했습니다(core에서 Hibernate import를 없애기 위해 필요).
- `core-infra-imports.txt`는 비우는 대신 파일을 삭제했습니다.
- `inventory.sh compare`에는 앞 영속 분리 이슈들이 더한 빈(`*Store`·`MeetingReviewItemJpaRepository`·`InvitationPendingHandler` 등)만 추가로 보이고 사라진 빈은 없습니다.

**남은 위험**
- Hibernate가 `getConstraintName()`을 바꾸면 위반을 알아보지 못해 409 대신 500이 나갑니다. 동시성 `*IT`가 이를 잡습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-950",
  "uuid": "411671d0-ad0f-4e1c-b8d1-83520bc0d549",
  "title": "core 의 JPA 임시 허용 제거",
  "projectMilestone": {
    "id": "a082b72f-9128-4eac-b63c-264d7b9ebea5",
    "name": "3단계 · 테스트 이전과 영속 분리"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-950/core-의-jpa-임시-허용-제거",
  "gitBranchName": "feature/app-950-core-의-jpa-임시-허용-제거",
  "createdAt": "2026-10-07T11:06:01.450Z",
  "updatedAt": "2026-10-08T01:08:27.188Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T01:08:27.174Z",
  "startedAt": "2026-10-08T01:08:25.826Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "40fb35ad-73a0-4ffe-a6eb-b435d2b9b558",
      "title": "[APP-950] 공용 계층의 JPA 임시 허용 제거와 경계 허용 목록 비우기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/420"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-07T11:06:01.450Z",
      "endedAt": "2026-10-07T11:31:12.270Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:31:12.270Z",
      "endedAt": "2026-10-08T01:08:25.844Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T01:08:25.844Z",
      "endedAt": "2026-10-08T01:08:27.184Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T01:08:27.184Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-57] 하나의 boot 안에서 ws와 api 경계 분리",
  "projectId": "290c4b47-a059-48b5-8dfa-151068bf8133",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [
      {
        "id": "APP-979",
        "title": "팀 구현 규칙 반영 — 모듈 구조 · 의존 방향 · 새 코드 위치"
      },
      {
        "id": "APP-956",
        "title": "아키텍처 규칙 최종 대조 — 시나리오 · 롤백 리허설 · rebase"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-949",
        "title": "영속 분리 기반 — 감사 기반 · 식별자 · 투영 규약"
      },
      {
        "id": "APP-945",
        "title": "모듈 경계 규칙 테스트"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
