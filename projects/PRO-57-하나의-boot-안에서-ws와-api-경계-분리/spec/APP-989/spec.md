# APP-989 — 영속 구현의 persistence 모듈 이전

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-989/영속-구현의-persistence-모듈-이전)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

Repository, Dao, Querydsl, JPA 설정이 조립 모듈에 있다. 엔티티는 아직 공용 계층에 있다.

## 하는 것

- [ ] 영속 구현(Repository, Dao 구현, `common/infra/persistence` 의 JPA·Querydsl 설정)을 영속 모듈로 옮긴다. 공용 계층이 쓰는 `DbConstraint`·`afterCommit`·감사 필드 기반 타입은 <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue>·<issue id="077f66c4-1f78-43c0-822d-2e2fafc2da0c" href="https://linear.app/minswon/issue/APP-951/공용-계층-이동-1-workspace-user-outbox-notification-auth-integration">APP-951</issue> 에서 공용 계층에 있으므로 옮기지 않는다
- [ ] <issue id="4d53b952-449d-4696-b450-92ad38279a96" href="https://linear.app/minswon/issue/APP-1000/빈-모듈-선언-의존-방향-설정-querydslksp-수직-절편">APP-1000</issue> 에서 정한 투영 DTO·Q 클래스 방식대로 옮긴다
- [ ] <issue id="5bd3b775-41d3-4852-969e-a7e8efe9a79c" href="https://linear.app/minswon/issue/APP-964/경계-규칙-테스트-도메인-후방-import-순환-임시-규칙">APP-964</issue> 허용 목록의 Q 클래스 교차 조인 항목(영속 구현이 다른 도메인의 Q 클래스를 import 하는 곳)을 이 이전에서 처리한다. 영속 구현이 모두 영속 모듈로 가므로 도메인 순서 규칙의 대상에서 영속 구현의 Q 클래스 import 를 제외하는 규칙으로 바꾸고 해당 항목을 목록에서 지운다. 남는 항목은 이유를 적는다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

* 엔티티 이동(영속 분리 초안)

## 완료 기준

- [ ] 영속 통합 테스트가 이동 전후 같은 결과를 낸다
- [ ] 스프링 컨텍스트가 뜨면서 `@Query` 의 JPQL 검증 오류 없이 통과한다
- [ ] `./gradlew :core:build` 가 영속 모듈 없이 통과한다
- [ ] JPA 감사 설정(`@EnableJpaAuditing`)을 영속 모듈로 옮겨도 엔티티의 생성·수정 시각이 채워진다(영속 통합 테스트가 단언하는지 확인하고 없으면 더한다)
- [ ] <issue id="5bd3b775-41d3-4852-969e-a7e8efe9a79c" href="https://linear.app/minswon/issue/APP-964/경계-규칙-테스트-도메인-후방-import-순환-임시-규칙">APP-964</issue> 허용 목록에 Q 클래스 교차 조인 항목이 남지 않거나, 남는 항목마다 이유가 적혀 있다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

---

* 선행: <issue id="e047f677-7e03-4f14-8d78-a7b45906750b" href="https://linear.app/minswon/issue/APP-963/공용-계층-이동-3-analysis-project-agentchat-agentcontext-agentdelegation">APP-963</issue>, <issue id="b501cd5f-b7f0-42c5-8339-b358e80a5678" href="https://linear.app/minswon/issue/APP-980/presentation-의-infra-직접-의존-정리-모듈-경계를-넘는-것만-끊기">APP-980</issue>
* 후속: <issue id="26187e37-3933-42c5-b635-b3de905ac5aa" href="https://linear.app/minswon/issue/APP-1003/api-모듈-이전-2-sse-나머지-컨트롤러-조립-모듈-정리">APP-1003</issue>, <issue id="34a8f2ea-6311-462a-94f8-3aa0240d8b07" href="https://linear.app/minswon/issue/APP-955/테스트-지원-코드-분리-문서-응답-빌더-엔티티-저장-준비-컨테이너-초기화-stomp-목-서버">APP-955</issue>, <issue id="da4b09cf-103c-4f20-81f1-ffa6168af3f0" href="https://linear.app/minswon/issue/APP-976/영속-분리-1-녹음-세션-펜싱-핸드오버-조회-투영">APP-976</issue>, <issue id="c0c4e62d-9d91-432d-9638-3cec6b7bfe62" href="https://linear.app/minswon/issue/APP-949/영속-분리-기반-감사-기반-클래스-식별자-부여-조회-투영-규약-알림으로-증명">APP-949</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I27 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I27-persistence-cut.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 ae4083dd-7926-4c2c-bb74-32e828dd4c65

```json
{
  "id": "ae4083dd-7926-4c2c-bb74-32e828dd4c65",
  "attachments": [],
  "createdAt": "2026-10-07T18:18:47.263Z",
  "updatedAt": "2026-10-07T18:18:47.154Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/397 (프로젝트 브랜치에 squash 병합 `d842eca3`)

**된 것**
- 모든 도메인의 `infra/persistence` 116파일과 `common/infra/persistence` 의 `JpaConfig`·`QuerydslConfig` — **118파일**을 `git mv` 로 `persistence/src/main/kotlin/<같은 경로>` 에 옮겼습니다(350 미만이라 한 커밋). 내용·패키지 불변. `persistence/build.gradle.kts` 는 APP-1000 구성 그대로(core 만 의존)이고 조립 모듈 클래스를 못 봐서 막힌 곳은 없었습니다. `AuditableEntity` 는 이미 core 에 있고 로거를 선언한 영속 클래스는 없었습니다
- **`BoundaryRuleTest`**: `/infra/persistence/` 파일의 다른 도메인 Q 클래스 import 를 후방 import·순환 판정에서 뺐고 `q-join` 종류를 없앴습니다. 규칙 이름은 바꾸지 않았고 합성 입력 단위 시험이 제외됨을 단언합니다
- 허용 목록 `backward-imports.txt` 에서 q-join **11줄 삭제**, 남은 항목 0줄, 추가 0줄
- **감사 단언 신규**: `UserRepositoryImplIT` 에 `저장하면 생성 시각과 수정 시각이 감사 기능으로 채워진다` 를 더했습니다. 기존 IT 에는 시각이 채워졌는지 단언하는 곳이 없었고(기본값이 `Instant.EPOCH` 라 `isNotNull` 은 무의미) 새 테스트는 EPOCH 이후인지 단언합니다
- `architecture.md` 모듈 절·`AGENTS.md` 에 persistence 소속 추가, 계획·증거는 `docs/issues/APP-989-persistence-impl-to-persistence-module/plan.md`
- **완료 기준**: `:core:build` 가 persistence 없이 통과 / 영속 통합 테스트 이동 전후 같은 결과 / `@Query` JPQL 검증 오류 없이 컨텍스트 기동 / 실행 jar 의 `BOOT-INF/lib/persistence.jar` 에 `db/migration` 81개와 `infra/persistence` 클래스 143개 / **단일 jar 를 PostgreSQL·Valkey 컨테이너와 띄워 `/actuator/health` UP 이고 Flyway 81건 적용**(이 확인은 rebase 전 jar 로 했고 rebase 뒤에는 다시 하지 않음) / kover 가 영속 패키지 16개를 집계 / `docker build` 통과
- 프로젝트 브랜치 head(`d6a3c9e8`, APP-1001 병합 후) 위로 rebase(충돌 하나를 풀었음)하고 `kspCaches` 를 지운 뒤 `clean spotlessCheck build` 전체 통과(3분 57초)
- **기준선 대조**: 계약 해시 동일(openapi3 `2f7b0792…`·asyncapi `56b8892c…`, rebase 전 상태에서 대조). 테스트 목록은 이 이슈로 인한 감소·개명 0건이고 추가는 감사 단언 1건입니다(기준선 대비 사라진 19건은 APP-972 의 `*MetricsTest` 이동). 인벤토리는 이동 전 HEAD 와 바이트 동일, 같은 order 리스너의 순서 변동(`SessionDisconnectEvent`·`TranscriptAnalysisRunCompletedEvent` 의 #1/#2)은 이동 전 HEAD 에서도 이미 같아 이 이슈가 만든 변화가 아닙니다

**안 된 것**
- core 에 남은 `@QueryProjection` 투영 DTO **40파일**은 이 이슈에서 처리하지 않았습니다(영속 분리 이슈 몫). 목록을 plan 에 적어 두었고, 그래서 Q 투영 타입은 아직 core 의 KSP 가 만들고 persistence 가 사용합니다
- 영속 통합 테스트는 여전히 조립 모듈 `src/test` 에 있습니다(I34 몫)

**설계와 달라진 것**
- 기준선 `baseline/*` 대조는 앞선 이슈들 때문에 이미 어긋나 있어 이동 전 HEAD 와 직접 대조해 이 이슈의 영향이 없음을 확인했습니다

**남은 위험**
- 충돌 가능 파일: `architecture.md` 모듈 절·`AGENTS.md` 모듈 표(APP-990·1001 과 같은 자리), `backward-imports.txt`(다른 이슈도 줄을 지움)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-989",
  "uuid": "764bfd4a-6283-40bd-844e-80fbda138272",
  "title": "영속 구현의 persistence 모듈 이전",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-989/영속-구현의-persistence-모듈-이전",
  "gitBranchName": "feature/app-989-영속-구현의-persistence-모듈-이전",
  "createdAt": "2026-10-07T11:06:58.642Z",
  "updatedAt": "2026-10-07T18:18:35.162Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T18:18:35.129Z",
  "startedAt": "2026-10-07T17:53:35.695Z",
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
      "id": "ae01164d-58e6-48b7-8428-61e10897af0d",
      "title": "[APP-989] 영속 구현의 persistence 모듈 이전",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/397"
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
      "startedAt": "2026-10-07T11:06:58.642Z",
      "endedAt": "2026-10-07T11:30:44.226Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:30:44.226Z",
      "endedAt": "2026-10-07T17:53:35.728Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T17:53:35.728Z",
      "endedAt": "2026-10-07T18:18:35.153Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T18:18:35.153Z",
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
        "id": "APP-1003",
        "title": "api 이전 2 — SSE · 나머지 컨트롤러 · 조립 모듈 정리"
      },
      {
        "id": "APP-949",
        "title": "영속 분리 기반 — 감사 기반 · 식별자 · 투영 규약"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-963",
        "title": "core 이동 3 — analysis · project · agent 도메인"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1001",
        "title": "전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)"
      },
      {
        "id": "APP-990",
        "title": "외부 어댑터의 infra 모듈 이전"
      },
      {
        "id": "APP-951",
        "title": "core 이동 1 — workspace · user · outbox · notification · auth · integration"
      },
      {
        "id": "APP-973",
        "title": "core 이동 0 — realtime 이 쓰는 커널"
      },
      {
        "id": "APP-964",
        "title": "경계 규칙 테스트 — 후방 import · 순환 · 새 엔티티 금지"
      }
    ],
    "duplicateOf": null
  }
}
```
