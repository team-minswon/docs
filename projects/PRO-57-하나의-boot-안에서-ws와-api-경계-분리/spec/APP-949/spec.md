# APP-949 — 영속 분리 기반 — 감사 기반 · 식별자 · 투영 규약

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-949/영속-분리-기반-감사-기반-식별자-투영-규약)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

영속 분리의 공통 장치가 아직 없다. 모든 엔티티가 `AuditableEntity` 를 상속하고, 식별자는 Hibernate 가 `val id` 에 채우며(`Notification` 의 `@Tsid val id: String? = null`), 조회 투영은 공용 계층의 `@QueryProjection` 타입이고, JPQL 문자열(`@Query`)이 엔티티 이름을 쓴다. 가장 위험한 녹음 세션에서 이 장치를 처음 만들면 위험이 겹치므로, 가장 작은 애그리거트인 알림(엔티티 하나, 변경 감지로 읽음 처리, 비관적 락, 조회 투영 하나)으로 먼저 증명한다.

## 하는 것

- [ ] 알림의 도메인 모델과 JPA 엔티티를 분리한다. 엔티티는 영속 모듈에 둔다
- [ ] 영속 모듈에 감사 기반 클래스를 만든다. 공용 계층의 기존 `AuditableEntity` 는 아직 분리되지 않은 엔티티가 쓰므로 <issue id="411671d0-ad0f-4e1c-b8d1-83520bc0d549" href="https://linear.app/minswon/issue/APP-950/공용-계층의-jpa-임시-허용-제거와-경계-허용-목록-비우기">APP-950</issue> 까지 남긴다
- [ ] 식별자 부여(저장 전 null, 저장 뒤 id 와 감사 시각이 도메인 모델에 채워지는 방식)와 도메인 모델과 엔티티 사이 변환의 위치 규약을 정한다
- [ ] 엔티티 이름(JPQL 이 쓰는 이름)과 Q 클래스 이름의 처리(바꾸지 않거나 바뀌는 범위)를 규약으로 정한다
- [ ] 변경 감지로 반영되던 지점을 명시 저장으로 바꾸는 규칙을 정하고 알림에 적용한다
- [ ] 조회 투영 타입에서 `@QueryProjection` 을 떼는 방식(<issue id="4d53b952-449d-4696-b450-92ad38279a96" href="https://linear.app/minswon/issue/APP-1000/빈-모듈-선언-의존-방향-설정-querydslksp-수직-절편">APP-1000</issue> 의 결정)을 알림 투영 하나에 실제로 적용한다
- [ ] 공용 계층과 영속 모듈이 모두 KSP·Querydsl 을 가진 과도기 빌드 설정이 동작함을 확인한다(공용 쪽은 <issue id="411671d0-ad0f-4e1c-b8d1-83520bc0d549" href="https://linear.app/minswon/issue/APP-950/공용-계층의-jpa-임시-허용-제거와-경계-허용-목록-비우기">APP-950</issue> 에서 뗀다)
- [ ] `harness/rules/architecture.md` 의 엔티티 규칙을 이 규약으로 고친다

## 안 하는 것

* 알림 외 애그리거트 분리
* 알림의 동작·응답 변경
* 스키마 변경

## 완료 기준

- [ ] 알림 통합·인수 테스트가 단언을 바꾸지 않고 이전 전후 통과한다
- [ ] 읽음 처리가 `save` 없이 반영되던 지점이 명시 저장으로 바뀌어 있고 변경 감지 의존 목록이 이슈에 기록돼 있다
- [ ] `build` 의 통합 테스트 컨텍스트가 기동한다(Spring Data 가 `@Query` JPQL 을 기동 시 검증한다)
- [ ] 마이그레이션 파일 변경이 0개다
- [ ] 규약이 `harness/rules/architecture.md` 에 적혀 있다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 위험과 열린 질문

Hibernate 가 `val id` 를 채우던 방식과 달리 도메인 모델은 id 를 밖에서 받는다. 저장에 쓴 인스턴스를 저장 뒤에도 읽는 지점이 틀어질 수 있으니 그 목록을 만든다.

---

* 선행: <issue id="764bfd4a-6283-40bd-844e-80fbda138272" href="https://linear.app/minswon/issue/APP-989/영속-구현의-영속-모듈-이전">APP-989</issue>, <issue id="35ed2140-6fab-459c-ab74-a9f462f75195" href="https://linear.app/minswon/issue/APP-960/테스트-이동-1-공용-모듈-순수-단위-테스트">APP-960</issue>
* 후속: <issue id="da4b09cf-103c-4f20-81f1-ffa6168af3f0" href="https://linear.app/minswon/issue/APP-976/영속-분리-1-녹음-세션-펜싱-핸드오버-조회-투영">APP-976</issue>, <issue id="411671d0-ad0f-4e1c-b8d1-83520bc0d549" href="https://linear.app/minswon/issue/APP-950/공용-계층의-jpa-임시-허용-제거와-경계-허용-목록-비우기">APP-950</issue>, <issue id="4b2f1c77-c3a1-460c-b2fd-5d981db790c9" href="https://linear.app/minswon/issue/APP-959/영속-분리-10-인증-도구-연동-세션-토큰-데스크톱-인증-흐름-도구-연결">APP-959</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I56 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I56-persistence-split-foundation-notification.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 c0bdd8db-b51d-4f50-80dc-8ffda751f4a2

```json
{
  "id": "c0bdd8db-b51d-4f50-80dc-8ffda751f4a2",
  "attachments": [],
  "createdAt": "2026-10-07T21:58:14.106Z",
  "updatedAt": "2026-10-07T21:58:14.074Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/408 (프로젝트 브랜치에 squash `8536ee63`)

**된 것**
- 알림 하나를 도메인 모델(core)과 JPA 엔티티(persistence)로 나눴습니다. `Notification`은 JPA를 모르는 순수 모델(저장 전 id·감사 시각 null, 복원용 `restore(...)`), persistence에 `AuditableJpaEntity`·`NotificationEntity`(`from`·`toDomain`·`reflect`)·`NotificationRow`(`@QueryProjection`)를 두었습니다. JPQL은 `select n from NotificationEntity n`으로 바뀌었고 `NotificationRepository.save`는 id·감사 시각이 채워진 모델을 돌려줍니다.
- 읽음 처리의 변경 감지 의존은 `MarkNotificationReadService` 한 곳이었고 명시 `save`로 바꿨습니다.
- `harness/rules/architecture.md`의 엔티티 절에 식별자·변환 위치·엔티티 이름·변경 감지·조회 투영 규약 표를 추가했습니다.
- 검증: 병합 직전 `clean spotlessCheck build` 3분 18초 통과(에이전트 이후 결과가 지워져 재실행). 기준선 대조 — 계약 해시 동일, 리스너·인벤토리 동일, 테스트 감소·개명 0, 늘어난 것은 `NotificationRepositoryImplIT` 2건뿐. 마이그레이션 변경 0. `:core:kspKotlin`·`:persistence:kspKotlin` 둘 다 돌고 알림 통합·인수 테스트는 단언 변경 없이 통과했습니다.
- 허용 목록: `entity-declarations.txt`에서 `notification/domain/Notification.kt` 1줄 삭제, `common-ownership.txt`에 새 파일 분류 1줄 추가(소속 분류표라 예외 목록이 늘어난 것은 아닙니다).

**안 된 것**
- 알림 외 엔티티는 후속 분리 이슈 몫입니다. `core-infra-imports.txt`의 `AuditableEntity` 줄은 다른 엔티티가 아직 쓰므로 남겼습니다.

**설계와 달라진 것**
- 엔티티 이름을 `@Entity(name="Notification")`으로 옛 이름에 잇지 않고 `NotificationEntity`로 바꿨습니다(도메인 모델과 이름 혼동 방지, 바뀌는 범위는 JPQL 하나와 Q 클래스).
- 감사 기반 클래스는 `shared`가 아니라 persistence 모듈의 `com.heymoa.common.infra.persistence.AuditableJpaEntity`에 두었습니다(core의 `AuditableEntity`와 클래스 충돌 방지).

**남은 위험**
- `AuditableJpaEntity`와 `AuditableEntity` 두 벌이 I46까지 공존합니다.
- 후속 분리 이슈는 「save 반환값 사용」과 「save 명시」 지점을 같은 형식으로 점검해야 합니다.
- 충돌 가능 파일: `architecture.md`(엔티티 절), `entity-declarations.txt`, `common-ownership.txt`.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-949",
  "uuid": "c0c4e62d-9d91-432d-9638-3cec6b7bfe62",
  "title": "영속 분리 기반 — 감사 기반 · 식별자 · 투영 규약",
  "projectMilestone": {
    "id": "a082b72f-9128-4eac-b63c-264d7b9ebea5",
    "name": "3단계 · 테스트 이전과 영속 분리"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-949/영속-분리-기반-감사-기반-식별자-투영-규약",
  "gitBranchName": "feature/app-949-영속-분리-기반-감사-기반-식별자-투영-규약",
  "createdAt": "2026-10-07T11:05:58.024Z",
  "updatedAt": "2026-10-07T21:58:15.574Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T21:58:15.538Z",
  "startedAt": "2026-10-07T21:58:03.782Z",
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
      "id": "d216e3e0-c883-4d16-b4c7-cae6fb0feccd",
      "title": "[APP-949] 영속 분리 기반 — 감사 기반 클래스·식별자 부여·조회 투영 규약, 알림으로 증명",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/408"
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
      "startedAt": "2026-10-07T11:05:58.024Z",
      "endedAt": "2026-10-07T11:31:15.900Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:31:15.900Z",
      "endedAt": "2026-10-07T21:58:03.796Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T21:58:03.796Z",
      "endedAt": "2026-10-07T21:58:15.565Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T21:58:15.565Z",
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
        "id": "APP-950",
        "title": "core 의 JPA 임시 허용 제거"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-989",
        "title": "영속 구현의 persistence 모듈 이전"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-945",
        "title": "모듈 경계 규칙 테스트"
      }
    ],
    "duplicateOf": null
  }
}
```
