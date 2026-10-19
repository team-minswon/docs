# APP-956 — 아키텍처 규칙 최종 대조 — 시나리오 · 롤백 리허설 · rebase

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-956/아키텍처-규칙-최종-대조-시나리오-롤백-리허설-rebase)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

구조 전환 이슈마다 규칙 문서를 고쳤지만 최종 구조와 문서의 일치를 한 번 확인해야 하고, 운영 점검은 병합 뒤에만 할 수 있다.

## 하는 것

- [ ] `harness/rules/architecture.md`, `AGENTS.md` 의 구조 설명, `testing.md` 의 테스트 배치 설명, `data-migration.md` 의 경로 문구가 최종 모듈 구조와 일치하는지 대조해 어긋남을 고친다
- [ ] `docs/qa.md` 의 검증 시나리오를 전부 실행하고 결과를 기록한다
- [ ] 최종 이미지와 이전 이미지를 lab 또는 로컬 compose 에서 번갈아 기동해 <issue id="3594a0f5-54a4-4fe0-a5e5-c6f0926f107c" href="https://linear.app/minswon/issue/APP-996/모듈-뼈대-루트-프로젝트를-조립-모듈로-고정-docker-빌드의-소스-복사-일반화-롤백-리허설">APP-996</issue> 과 같은 롤백 리허설을 되풀이하고 기록한다
- [ ] 프로젝트 브랜치를 `dev` 위로 rebase 한다

## 안 하는 것

* 별도 프로세스 분리

## 완료 기준

- [ ] `settings.gradle.kts` 의 모듈 이름 각각이 `AGENTS.md`·`harness/rules/architecture.md` 에 적힌 디렉터리 경로와 일치하고 그 경로가 실제로 존재한다(대조 명령이 기록돼 있다)
- [ ] `AGENTS.md`·`harness/` 의 경로 표기가 실제 구조(루트 조립 모듈과 각 모듈 폴더)와 일치한다 — 문서가 가리키는 경로가 모두 존재하고, 존재하는 모듈 폴더가 모두 문서에 있다(대조 명령이 기록돼 있다)
- [ ] `docs/qa.md` 의 검증 시나리오가 모두 통과로 기록돼 있다
- [ ] 롤백 리허설 기록이 있고 두 점검의 결과가 기준선과 같다
- [ ] 시작 커밋 이후 `.github`·`deploy` 의 변경이 소스 위치를 가리키는 줄에 한정되고 jar 이름·위치와 단계 구성은 같다(`git diff <시작 커밋>..HEAD -- .github deploy` 로 확인)
- [ ] 프로젝트 브랜치가 `dev` 위로 충돌 없이 rebase 되고 rebase 뒤 `./gradlew spotlessCheck build` 가 통과한다

## 위험과 열린 질문

후속 이슈가 병합된 뒤에는 이 이슈를 단독으로 되돌리지 않고 병합의 역순으로 되돌린다.

---

* 선행: <issue id="411671d0-ad0f-4e1c-b8d1-83520bc0d549" href="https://linear.app/minswon/issue/APP-950/공용-계층의-jpa-임시-허용-제거와-경계-허용-목록-비우기">APP-950</issue>, <issue id="524496d4-5a8c-4996-bffc-8c3ed0c1f0cb" href="https://linear.app/minswon/issue/APP-992/마이그레이션-리소스의-영속-모듈-이전-flyway-위치-중복-점검-경로">APP-992</issue>, <issue id="8dc33aa9-a63a-4763-a537-df356903d358" href="https://linear.app/minswon/issue/APP-979/팀-구현-규칙-반영-모듈-구조-의존-방향-새-코드의-위치-테스트-배치">APP-979</issue>
* 후속: <issue id="03ad669d-dac4-44c6-8419-c866cb2e9079" href="https://linear.app/minswon/issue/APP-962/병합-뒤-배포-점검-헬스체크-로그-키-지표-이름-대시보드-알림">APP-962</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I47 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I47-final-rules-and-operations-check.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 fe81afe7-1e9c-4ce3-b162-c601fb26b958

```json
{
  "id": "fe81afe7-1e9c-4ce3-b162-c601fb26b958",
  "attachments": [],
  "createdAt": "2026-10-08T01:57:57.219Z",
  "updatedAt": "2026-10-08T01:57:57.158Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/422 (프로젝트 브랜치에 squash `58b46d27`)

**된 것**
- 문서 대조: `settings.gradle.kts`의 모듈 다섯(core·persistence·infra·api·realtime)이 `AGENTS.md`·`architecture.md`의 경로와 일치하고 폴더·`build.gradle.kts`가 모두 있습니다. 문서가 가리키는 경로 191건 중 없는 것 0건(빌드 생성물·docs 레포·브랜치 이름 22건은 외부로 분류), `build.gradle.kts`를 가진 최상위 폴더 중 문서에 없는 모듈 없음. 대조 명령은 `commands.md`·`doc-paths.py`에 있습니다.
- `docs/qa.md` Q1~Q18 전부 통과로 기록했습니다(`qa-results.md`). Q1 계약 해시는 `dev`(`c0c98a8a`)와 이 브랜치를 각각 `clean openapi3` 해 openapi3.yml `2f7b0792…`·asyncapi.yml `56b8892c…`로 같습니다. Q3 영속 동작 고정 IT 21개 클래스 108건, Q6 위반 import 3종이 규칙 시험을 실패시켰고 원복 뒤 통과, Q11 엔티티 50개 이름 집합이 `dev`와 같음, Q13 ACK 순서 시험, Q17 종료 리스너 순서(펌프 → 드레인, 이제 `@Order`로 고정) 등.
- 롤백 리허설(로컬 docker): 같은 PostgreSQL 18.4·Valkey 9.1에 이전→최종→이전→최종 순으로 기동해 매 단계 `/actuator/health` UP, WebSocket 핸드셰이크(쿠키 없음 401·있음 101+`CONNECTED`), Flyway 81개 체크섬 동일, ERROR 0. 빈 DB에서 최종 이미지만 띄워도 81개가 같은 md5로 적용됩니다(`rollback-rehearsal.md`).
- `.github`·`deploy` diff: 파일은 `ci.yml`(마이그레이션 경로 한 줄)과 `Dockerfile`(builder의 COPY 네 줄 → `COPY . .` 한 줄)뿐이고 jar 이름·위치와 나머지 줄은 같습니다.
- rebase: `origin/dev`는 시작 커밋 `c0c98a8a`에서 움직이지 않아(`origin/dev..HEAD` 61줄, 반대 0줄) 충돌 없이 그대로 얹힙니다. 마이그레이션 81개는 모두 rename(100%), 옛 경로에 파일 없음. 최종 `clean spotlessCheck build` 세 번 통과(3분 46초·50초·59초, 3072건 실패 0, 목록 동일), `test-results.sh compare` 차이 없음.
- `harness/rules/testing.md`의 낡은 미래형 두 줄(루트 테스트 설명)을 현재 사실로 고쳤습니다.

**안 된 것**
- 롤백 리허설을 lab·ECS·실제 AWS로 하지 못했습니다. healthCheck의 실제 태스크 정의 판정, SQS·S3·SES·ai 경로, prod 프로파일(local로만 시험), ARM 이미지도 못 해 봤습니다.
- Q12의 `npx @asyncapi/cli validate`는 npm 다운로드가 필요해 이 리허설에서는 실행하지 않았습니다(APP-979 작업에서는 오류 0으로 통과). Q15는 구현체를 실제로 빼 보지는 않았고 시험의 자체 검증만 통과시켰습니다.

**설계와 달라진 것**
- 없습니다.

**발견한 것 (코드 불변이라 안 고침)**
- 독립된 리스너 둘(`TranscriptAnalysisRunCompletedEvent`의 `RequestMeetingAnalysisOnMeetingSettled`와 `TranscriptAnalysisPublishScheduler`)의 실행 순서가 `dev`와 반대입니다. 둘 다 `@Order`가 없고 서로 결과를 쓰지 않아 영향은 없다고 판단했습니다. 한쪽이 다른 쪽 결과에 기대는 순간 `@Order`가 필요합니다.
- `origin/dev`의 Dockerfile은 `gradle.properties`를 복사하지 않아 Docker VM 8GB에서 소스 빌드가 `compileKotlin` OOM으로 죽습니다(이 브랜치의 `COPY . .`가 해결하는 기존 결함).
- 루트가 `heymoa.persistence-conventions`를 붙이는데 qa.md는 엔티티 모듈에만 붙인다고 적었습니다(루트에 엔티티 없음, `dev` 루트도 같음).
- 컨텍스트 인벤토리 빈이 +27(테스트 지원 `*Store` 15 + 이미 병합된 이슈가 더한 운영 빈 12)이고 REST·STOMP·스케줄·풀·큐는 차이 0입니다.

**남은 위험**
- 병합 뒤 실제 배포 점검(헬스체크·로그 키·지표·대시보드·알림)은 I59(APP-962) 몫입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-956",
  "uuid": "d2dad9e3-2ae5-4f54-a901-2f81b195bc97",
  "title": "아키텍처 규칙 최종 대조 — 시나리오 · 롤백 리허설 · rebase",
  "projectMilestone": {
    "id": "a082b72f-9128-4eac-b63c-264d7b9ebea5",
    "name": "3단계 · 테스트 이전과 영속 분리"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-956/아키텍처-규칙-최종-대조-시나리오-롤백-리허설-rebase",
  "gitBranchName": "feature/app-956-아키텍처-규칙-최종-대조-시나리오-롤백-리허설-rebase",
  "createdAt": "2026-10-07T11:06:08.007Z",
  "updatedAt": "2026-10-08T01:57:42.747Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T01:57:42.727Z",
  "startedAt": "2026-10-08T01:57:41.796Z",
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
      "id": "7f6174cf-f584-4f19-abbc-5f60a45bddba",
      "title": "[APP-956] 아키텍처 규칙 최종 대조 — 검증 시나리오·롤백 리허설·dev 위 rebase 확인",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/422"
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
      "startedAt": "2026-10-07T11:06:08.007Z",
      "endedAt": "2026-10-07T11:30:52.985Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:30:52.985Z",
      "endedAt": "2026-10-08T01:57:41.812Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T01:57:41.812Z",
      "endedAt": "2026-10-08T01:57:42.743Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T01:57:42.743Z",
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
        "id": "APP-962",
        "title": "배포 후 점검 — 헬스체크 · 로그 키 · 대시보드 · 알림"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-979",
        "title": "팀 구현 규칙 반영 — 모듈 구조 · 의존 방향 · 새 코드 위치"
      },
      {
        "id": "APP-950",
        "title": "core 의 JPA 임시 허용 제거"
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
