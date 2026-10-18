# APP-996 — 루트 프로젝트를 조립 모듈로 고정 — Docker 복사 일반화 · 롤백 리허설

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-996/루트-프로젝트를-조립-모듈로-고정-docker-복사-일반화-롤백-리허설)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

저장소는 Gradle 모듈이 하나라 경계를 만들 자리가 없다. 조립 모듈(`app-boot` 역할)을 새 폴더로 만들어 소스 전체를 옮기면 모든 파일의 경로가 한 번에 바뀌어, 병행 브랜치가 옛 경로에 새로 만드는 파일이 컴파일 대상에서 조용히 빠지고 `deploy/app/Dockerfile` builder 단계의 소스 복사와 CI 의 마이그레이션 점검 경로도 함께 깨진다. 그래서 조립 모듈은 새 폴더가 아니라 지금의 루트 프로젝트로 두고 소스를 옮기지 않는다. 이후 모듈(`core`·`realtime` 등)은 루트 아래 하위 폴더로 추가되고 루트가 모두를 의존한다. 이 초안이 끝나면 모듈 폴더가 늘어도 Docker builder 가 같은 줄로 모두 복사하고, 이전 이미지로 되돌릴 수 있음이 확인돼 있다.

## 하는 것

- [ ] 루트 프로젝트를 조립 모듈로 고정한다. 소스·테스트·리소스는 옮기지 않는다. 이후 모듈은 루트 아래 하위 폴더로 `settings.gradle.kts` 에 선언하고 루트가 모두를 의존한다는 규칙을 설정과 규칙 문서에 적는다
- [ ] `deploy/app/Dockerfile` builder 단계의 소스 복사를 모듈 폴더가 늘어도 다시 고치지 않는 형태로 일반화한다(<issue id="21c125d3-f591-4617-a492-e13c89443206" href="https://linear.app/minswon/issue/APP-953/빌드-공통-설정-추출-build-logic-규약-플러그인-버전-카탈로그">APP-953</issue> 이 더한 `build-logic` 복사에 이어 모듈 폴더를 함께 복사하고, `.dockerignore` 는 빌드 산출물과 `docs` 를 계속 제외한다). jar 의 이름·위치, 계약 산출물 경로(`build/api-spec/openapi3.yml`), 커버리지 리포트 경로(`build/reports/kover/report.xml`)는 루트 프로젝트가 계속 만들어 기존과 같다
- [ ] 병합 전에 lab 또는 로컬 compose 에서 이전 커밋 이미지와 이 브랜치 이미지를 번갈아 기동해 같은 점검(헬스체크, WebSocket 접속)이 통과하는지 확인하고 기록한다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

* 소스·테스트·리소스 폴더의 이동
* 패키지 변경
* 모듈 선언과 코드 이동(후속 초안)
* jar 이름·위치, CI·Dockerfile 의 단계 구성 변경(소스·모듈 위치를 가리키는 줄만 고친다)

## 완료 기준

- [ ] `./gradlew bootJar` 뒤 `build/libs/` 에 기존 이름의 jar 가 기존 위치에 있고 `java -jar` 로 기동해 `/actuator/health` 가 UP 이다
- [ ] 같은 `dev` 커밋에서 이동 전·후를 각각 빌드해 `./gradlew clean openapi3` 산출물과 `asyncapi.yml` 을 비교하면 차이가 없다
- [ ] `git diff --stat -M origin/dev...HEAD` 에 소스·테스트·리소스 파일의 변경이 없고 변경이 `deploy`·`settings.gradle.kts`·규칙 문서에 한정된다
- [ ] `docker build -f deploy/app/Dockerfile .`(기본 타깃)이 통과하고, 빈 모듈 폴더를 임시로 하나 더해도 Dockerfile 을 다시 고치지 않고 통과한다(확인 뒤 되돌린다)
- [ ] 이전·이후 이미지 교차 기동 점검 기록이 이슈 계획 폴더에 있다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 위험과 열린 질문

병행 브랜치와의 경로 충돌은 이 이슈가 만들지 않는다(소스를 옮기지 않는다). 파일을 옮기는 이후 이슈가 각자 착수 조건에서 다룬다. Docker 빌드 컨텍스트에 모듈 폴더의 빌드 산출물이 실리지 않는지 `.dockerignore` 로 확인한다. 후속 이슈가 병합된 뒤에는 이 이슈를 단독으로 되돌리지 않고 병합의 역순으로 되돌린다.

---

* 선행: <issue id="21c125d3-f591-4617-a492-e13c89443206" href="https://linear.app/minswon/issue/APP-953/빌드-공통-설정-추출-build-logic-규약-플러그인-버전-카탈로그">APP-953</issue>
* 후속: <issue id="4d53b952-449d-4696-b450-92ad38279a96" href="https://linear.app/minswon/issue/APP-1000/빈-모듈-선언-의존-방향-설정-querydslksp-수직-절편">APP-1000</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I21 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I21-root-project-as-assembly-module.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 9c05d695-fa15-45c1-a8a3-2b2cdb907c27

```json
{
  "id": "9c05d695-fa15-45c1-a8a3-2b2cdb907c27",
  "attachments": [],
  "createdAt": "2026-10-07T13:27:19.450Z",
  "updatedAt": "2026-10-07T13:27:19.354Z",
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
프로젝트 브랜치에 squash 했습니다(APP-994 위에서 전체 `./gradlew spotlessCheck build` 와 `docker build -f deploy/app/Dockerfile .` 통과).

**된 것**
- 조립 모듈을 새 폴더가 아니라 루트 프로젝트로 고정했습니다(소스·테스트·리소스 이동 없음, `git diff` 에 `src/` 0건). `settings.gradle.kts` 주석과 `harness/rules/architecture.md` 한 절에 규칙을 적었습니다: 이후 모듈은 루트 아래 하위 폴더로 `include` 하고 루트 `dependencies {}` 가 모두를 의존하며 Dockerfile 은 다시 고치지 않는다.
- `deploy/app/Dockerfile` builder 의 소스 복사 다섯 줄을 `COPY . .` 하나로 일반화했고(APP-953 의 `build-logic`·`gradle.properties` 복사를 포함, 단계 구성·베이스 이미지·jar 이름과 위치 불변), `.dockerignore` 를 `**/build`·`**/.gradle`·`**/.kotlin`·`.worktrees` 로 넓혔습니다.
- 빈 모듈 `modx/` 를 임시로 `include` 하고 루트가 의존하게 해도 Dockerfile 수정 없이 기본 타깃 빌드가 통과하고 결과 jar 에 `BOOT-INF/lib/modx.jar` 가 실렸습니다(시험 뒤 되돌림, Dockerfile md5 전후 동일). `--target prebuilt` 도 통과.
- 롤백 리허설(로컬 Docker, postgres 18.4·valkey 9.1 컨테이너): 이전 이미지(`e3941d31`)와 이 브랜치 이미지를 before→after→before→after 로 번갈아 기동해 네 번 모두 `/actuator/health` UP, WebSocket 쿠키 없는 핸드셰이크 401, JWT 쿠키 시 101 후 STOMP `CONNECTED`, 두 이미지 `app.jar` 엔트리 2861개 이름 동일.
- 같은 커밋 이동 전·후 `clean openapi3` 산출물·`asyncapi.yml` 해시 차이 없음.

**못 한 것**: lab·ECS 기동, 실제 태스크 정의의 healthCheck 판정, SQS·S3·SES 경로, 로그 키 점검, 오디오 프레임 WebSocket 흐름, ARM 이미지. 같은 소스라 스키마 되돌림도 시험되지 않았습니다(SQS 는 큐 속성 해석 때문에 `AWS_SQS_LISTENER_ENABLED=false` 로 껐습니다).

**설계와 달라진 것(③)**: `.dockerignore` 도 함께 바꿨습니다(이슈 변경 범위 목록에는 없지만 빌드 컨텍스트를 정하는 파일). `COPY . .` 의 대가로 `deploy/`·문서만 바뀐 커밋에서도 builder 캐시가 깨지는데 영향은 재지 않았습니다.

**남은 위험**: `ci.yml` 의 마이그레이션 점검 경로는 APP-992 몫입니다. builder 에 `asyncapi.yml`·`deploy/`·`harness/` 도 복사됩니다(`bootJar` 는 읽지 않음). 후속 모듈 폴더에 `build` 라는 이름의 폴더·패키지를 두면 `**/build` 에 걸려 빠집니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-996",
  "uuid": "3594a0f5-54a4-4fe0-a5e5-c6f0926f107c",
  "title": "루트 프로젝트를 조립 모듈로 고정 — Docker 복사 일반화 · 롤백 리허설",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-996/루트-프로젝트를-조립-모듈로-고정-docker-복사-일반화-롤백-리허설",
  "gitBranchName": "feature/app-996-루트-프로젝트를-조립-모듈로-고정-docker-복사-일반화",
  "createdAt": "2026-10-07T11:07:07.254Z",
  "updatedAt": "2026-10-07T18:57:30.720Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T13:27:20.977Z",
  "startedAt": "2026-10-07T12:13:49.065Z",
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
      "id": "00271a5d-e199-4356-993c-e8f0f66f48d1",
      "title": "[APP-996] 루트 프로젝트를 조립 모듈로 고정 — Docker 복사 일반화 · 롤백 리허설",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/370"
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
      "startedAt": "2026-10-07T11:07:07.254Z",
      "endedAt": "2026-10-07T11:31:03.620Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:31:03.620Z",
      "endedAt": "2026-10-07T12:13:49.082Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T12:13:49.082Z",
      "endedAt": "2026-10-07T13:27:20.999Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T13:27:20.999Z",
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
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-990",
        "title": "외부 어댑터의 infra 모듈 이전"
      },
      {
        "id": "APP-1001",
        "title": "전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)"
      },
      {
        "id": "APP-973",
        "title": "core 이동 0 — realtime 이 쓰는 커널"
      },
      {
        "id": "APP-962",
        "title": "배포 후 점검 — 헬스체크 · 로그 키 · 대시보드 · 알림"
      },
      {
        "id": "APP-956",
        "title": "아키텍처 규칙 최종 대조 — 시나리오 · 롤백 리허설 · rebase"
      }
    ],
    "duplicateOf": null
  }
}
```
