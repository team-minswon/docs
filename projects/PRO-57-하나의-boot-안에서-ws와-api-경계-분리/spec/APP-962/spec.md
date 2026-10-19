# APP-962 — 배포 후 점검 — 헬스체크 · 로그 키 · 대시보드 · 알림

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-962/배포-후-점검-헬스체크-로그-키-대시보드-알림)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

배포 점검은 병합·배포가 끝난 뒤에만 할 수 있어 병합 전에 닫는 이슈에 넣으면 끝낼 수 없다. 이전 이미지로 되돌리는 리허설은 병합 전에 <issue id="3594a0f5-54a4-4fe0-a5e5-c6f0926f107c" href="https://linear.app/minswon/issue/APP-996/모듈-뼈대-루트-프로젝트를-조립-모듈로-고정-docker-빌드의-소스-복사-일반화-롤백-리허설">APP-996</issue> 과 <issue id="d2dad9e3-2ae5-4f54-a901-2f81b195bc97" href="https://linear.app/minswon/issue/APP-956/아키텍처-규칙-최종-대조-검증-시나리오-전체-실행-롤백-리허설-브랜치-리베이스">APP-956</issue> 이 lab 에서 하므로 이 이슈는 운영에서 관측만 한다.

## 하는 것

- [ ] 병합 뒤 배포된 이미지에서 헬스체크, 로그 키(`harness/rules/logging.md` 의 보호 목록), 지표 이름, 대시보드, 알림을 기존 순서로 확인한다. 운영에서는 관측만 하고 시험은 하지 않는다
- [ ] 점검 결과를 기준선과 대조해 기록한다

## 안 하는 것

* 코드·문서 변경
* 별도 프로세스 분리
* 운영에서의 롤백 시험

## 완료 기준

- [ ] 점검 항목(헬스체크, 로그 키, 지표 이름, 대시보드, 알림)마다 결과가 기록돼 있고 `docs/qa.md` 기준선과 같다
- [ ] 이전 이미지 복귀는 <issue id="3594a0f5-54a4-4fe0-a5e5-c6f0926f107c" href="https://linear.app/minswon/issue/APP-996/모듈-뼈대-루트-프로젝트를-조립-모듈로-고정-docker-빌드의-소스-복사-일반화-롤백-리허설">APP-996</issue>·<issue id="d2dad9e3-2ae5-4f54-a901-2f81b195bc97" href="https://linear.app/minswon/issue/APP-956/아키텍처-규칙-최종-대조-검증-시나리오-전체-실행-롤백-리허설-브랜치-리베이스">APP-956</issue> 의 lab 리허설 기록을 가리키며, 운영에서 되돌려 본 기록은 요구하지 않는다

## 위험과 열린 질문

병합·배포가 끝나야 닫히므로 프로젝트에서 가장 늦게 닫히는 이슈다.

---

* 선행: <issue id="d2dad9e3-2ae5-4f54-a901-2f81b195bc97" href="https://linear.app/minswon/issue/APP-956/아키텍처-규칙-최종-대조-검증-시나리오-전체-실행-롤백-리허설-브랜치-리베이스">APP-956</issue>
* 후속: 없음
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I59 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I59-post-merge-deploy-check.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 a490cdd7-646f-4025-adc3-0c1d406c6f65

```json
{
  "id": "a490cdd7-646f-4025-adc3-0c1d406c6f65",
  "attachments": [],
  "createdAt": "2026-10-08T09:32:26.885Z",
  "updatedAt": "2026-10-08T09:32:26.733Z",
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
점검을 마치고 닫습니다(⑤). PR 없음(관측만).

**된 것 (운영, 읽기 전용)**
- 헬스·롤아웃: PRO-57(td 85) → td 86 → td 87 모두 COMPLETED, 2/2 steady, ERROR 로그 0건(WARN은 Flyway outOfOrder 안내뿐). Flyway 81개 정상 기동.
- 로그 키: `전사 부착: `(reason·disconnectedMs)과 `전사 공백 기록`(kind)이 대시보드 쿼리 형식 그대로 찍힙니다.
- 지표 이름: `transcription_session_active`·`transcription_reattach_completed_total{reason,slo}`·`transcription_session_sealed_total{seal,cause}`·`hikaricp_*`·`note_topic_*`가 모두 존재하고 값이 나옵니다.
- 알림 규칙 4개(DB 커넥션 대기·JVM 힙·디스크·`heymoa error logs`) 모두 normal/ok.
- 드레인 순서: 배포 구간 4시간 윈도에서 `server_reattach` 2건이 모두 SLO(≤3초) 충족, missed 0, TRUNCATED 0(`stopped` COMPLETE 4건).
- 수치 요약은 APP-1008 댓글(CPU·힙·Hikari·노트 토픽)에 있습니다.

**안 된 것**
- 운영에서 롤백은 시험하지 않았습니다(요구하지 않음, APP-996·APP-956 lab 리허설 기록을 가리킴).
- 대시보드 패널을 화면으로 열어 보지는 않았고, 패널이 쓰는 지표·로그 쿼리가 값을 돌려주는지로 갈음했습니다.
- 의심 현상 하나(태스크를 넘은 재부착 뒤 세션이 버려짐)는 원인을 모릅니다. 별도 Bug 이슈로 분리했습니다.

**설계와 달라진 것**
- 없습니다.
```

#### 댓글 d15f0915-53c3-4fd5-8883-cca7afa2b508

```json
{
  "id": "d15f0915-53c3-4fd5-8883-cca7afa2b508",
  "attachments": [],
  "createdAt": "2026-10-08T09:28:44.792Z",
  "updatedAt": "2026-10-08T09:28:44.717Z",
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
착수합니다(①). PRO-57을 운영에 배포했습니다(10-08 14:23 KST 롤아웃 시작 → 14:30 완료, `42fdb7d3`/td 85). 이후 APP-1012(td 86), APP-1007(td 87)이 같은 코드 위에서 나갔습니다. 아래는 읽기 전용으로 확인한 것입니다.

**확인한 것**
- 헬스·롤아웃: ECS COMPLETED, 2/2 steady. 배포 직후와 이후 구간 모두 ERROR 로그 0건(WARN은 Flyway outOfOrder 안내뿐).
- 로그 키: `전사 부착: `(reason·disconnectedMs 키 포함)과 `전사 공백 기록`(kind)이 운영 Loki에서 대시보드 쿼리 형식 그대로 찍힙니다.
- 지표: 태스크 CPU·힙·Hikari(active 최대 1, pending 0)·노트 토픽(발신 큐 0, 발행 실패 0, 재구독 0) 정상. 자세한 수치는 APP-1008에 남겼습니다.
- Flyway: 새 위치의 마이그레이션 81개가 기존 이력과 충돌 없이 기동했습니다.

**확인이 필요한 것 (의심 현상)**
- 운영 녹음 3개(10-08 05:48Z, 동시 6분)에서 05:50:50Z에 세 세션의 소켓이 같은 순간 끊겼고 반대쪽 태스크로 0.3~0.6초에 재부착(epoch 2)됐습니다. 그 뒤 ack가 오지 않다가 05:52:11Z에 「버려진 전사 세션(leaseAgeMs≈79초>60초) TRUNCATED」로 닫혔습니다. 같은 태스크 재부착은 정상 복구됐습니다.
- 소켓이 끊긴 원인과 PRO-57과의 관계는 모릅니다(제가 실험을 중단한 시각은 그보다 뒤인 05:55Z). 사용자 운영 확인 결과를 보고 결정합니다.

**남은 것**
- 대시보드·알림 규칙(`heymoa error logs`) 점검, 드레인 순서 확인, 위 의심 현상의 재현·원인 확인.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-962",
  "uuid": "03ad669d-dac4-44c6-8419-c866cb2e9079",
  "title": "배포 후 점검 — 헬스체크 · 로그 키 · 대시보드 · 알림",
  "projectMilestone": {
    "id": "a082b72f-9128-4eac-b63c-264d7b9ebea5",
    "name": "3단계 · 테스트 이전과 영속 분리"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-962/배포-후-점검-헬스체크-로그-키-대시보드-알림",
  "gitBranchName": "feature/app-962-배포-후-점검-헬스체크-로그-키-대시보드-알림",
  "createdAt": "2026-10-07T11:06:14.446Z",
  "updatedAt": "2026-10-08T09:32:28.365Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T09:32:28.334Z",
  "startedAt": "2026-10-08T09:28:40.066Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-07T11:06:14.446Z",
      "endedAt": "2026-10-07T11:30:59.592Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:30:59.592Z",
      "endedAt": "2026-10-08T09:28:40.082Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T09:28:40.082Z",
      "endedAt": "2026-10-08T09:32:28.357Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T09:32:28.357Z",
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
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-956",
        "title": "아키텍처 규칙 최종 대조 — 시나리오 · 롤백 리허설 · rebase"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-996",
        "title": "루트 프로젝트를 조립 모듈로 고정 — Docker 복사 일반화 · 롤백 리허설"
      }
    ],
    "duplicateOf": null
  }
}
```
