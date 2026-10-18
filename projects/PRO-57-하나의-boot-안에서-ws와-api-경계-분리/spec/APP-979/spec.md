# APP-979 — 팀 구현 규칙 반영 — 모듈 구조 · 의존 방향 · 새 코드 위치

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-979/팀-구현-규칙-반영-모듈-구조-의존-방향-새-코드-위치)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

팀이 함께 개발하므로 모듈이 갈린 뒤에도 새 코드를 어디에 두고 무엇을 import 할 수 있는지 읽는 문서가 코드와 같아야 한다. 구조 전환 이슈마다 자기가 어긋나게 만든 규칙 문장을 같은 PR 에서 고쳐 왔지만, 모듈 구조 전체를 한 번에 설명하는 규칙과 새 코드의 위치 판단표는 어느 이슈도 맡지 않는다. 이 초안이 끝나면 처음 합류한 개발자와 에이전트가 `harness/rules` 와 `AGENTS.md` 만 읽고 새 엔드포인트·WebSocket 메시지·이벤트·엔티티·스케줄러·테스트·의존성을 알맞은 모듈에 둘 수 있다.

## 하는 것

- [ ] `harness/rules/` 에 모듈 구조 규칙(`modules.md`)을 더한다: 모듈별 책임, 허용 의존 방향, 새 코드 위치 판단표(REST 엔드포인트·WebSocket 메시지·스케줄러·큐 소비자·이벤트 타입과 리스너·포트와 구현·엔티티와 영속 매핑·설정 Properties·테스트), `internal` 가시성과 모듈 경계, 패키지 이름을 모듈 이름으로 바꾸지 않는 규칙, 의존성은 버전 카탈로그와 규약 플러그인으로 추가하는 방법, 모듈별 빌드 명령
- [ ] 기존 규칙을 최종 구조에 맞춘다: `architecture`(도메인 모델과 영속 매핑 분리, 포트와 이벤트, 유스케이스·Handler 규칙이 사는 모듈), `testing`(모듈별 테스트 배치, 공유 테스트 지원, 경계 규칙 테스트), `api-contract`(DTO·계약 산출물은 api, WebSocket 은 realtime), `data-migration`(마이그레이션 위치), `logging`(로거를 선언한 클래스의 패키지 유지), `docs-layout`(계획 문서 경로)
- [ ] 루트 `AGENTS.md` 의 rule 표에 새 규칙을 더하고 명령어·「어디에 무엇이 있나」 경로 표·기술 스택 문장을 최종 구조에 맞춘다. 같은 줄을 `harness/README.md` 의 rule 표에도 더한다. `.claude/rules`·`.agents/skills` 는 `harness` 로 향한 심링크라 `harness` 쪽만 고친다
- [ ] 새 규칙의 금지 사항마다 지키는 수단(컴파일 오류, 경계 규칙 테스트, 리뷰 항목)을 짝지은 표를 이슈 계획 폴더에 두고, 수단이 리뷰뿐인 항목은 `code-review` skill 의 점검 항목에 올린다

## 안 하는 것

* 구조 전환 이슈가 이미 고친 규칙 문장의 중복 수정(각 이슈 몫이다)
* 규칙을 강제하는 새 도구(ArchUnit·hook) 도입(경계 규칙 테스트와 컴파일이 지킨다)
* 설계 근거 복사(설계는 docs repo 의 PRO-57 프로젝트 문서를 링크한다. `harness` 안에는 지시만 쓴다)

## 완료 기준

- [ ] `harness/rules/modules.md` 가 있고 `AGENTS.md`·`harness/README.md` 의 rule 표에 같은 줄이 있다(`rg -n 'modules' AGENTS.md harness/README.md` 로 확인한 기록이 있다)
- [ ] 규칙 문서가 가리키는 경로와 명령이 모두 실제로 존재하고 동작한다(`rg` 대조와 모듈별 `./gradlew :<모듈>:build` 실행 기록이 이슈 계획 폴더에 있다)
- [ ] 새 REST 엔드포인트, 새 WebSocket 메시지, 새 이벤트와 리스너, 새 엔티티와 포트 구현, 새 스케줄러, 새 테스트를 각각 어느 모듈 어느 폴더에 둘지 규칙 문서만으로 답할 수 있음을 점검표로 남긴다
- [ ] 새 규칙의 금지 사항마다 지키는 수단을 짝지은 표가 있다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 위험과 열린 질문

규칙 문서는 매 세션 컨텍스트에 로드되므로 길이를 키우지 않는다. 판단표 중심으로 짧게 쓰고 절차는 skill 로 내린다(`harness/README.md` 의 기준). 첫 모듈 컷이 병합되는 시점부터 팀원이 새 구조에서 일하므로, 이 이슈 전에도 구조 전환 이슈는 자기가 바꾼 규칙 문장을 같은 PR 에서 고친다.

---

* 선행: <issue id="26187e37-3933-42c5-b635-b3de905ac5aa" href="https://linear.app/minswon/issue/APP-1003/api-모듈-이전-2-sse-나머지-컨트롤러-조립-모듈-정리">APP-1003</issue>, <issue id="3d3d1108-0447-4aa7-a980-ee0c22dbb9a5" href="https://linear.app/minswon/issue/APP-968/테스트-이동-3-realtime-모듈">APP-968</issue>, <issue id="411671d0-ad0f-4e1c-b8d1-83520bc0d549" href="https://linear.app/minswon/issue/APP-950/공용-계층의-jpa-임시-허용-제거와-경계-허용-목록-비우기">APP-950</issue>
* 후속: <issue id="d2dad9e3-2ae5-4f54-a901-2f81b195bc97" href="https://linear.app/minswon/issue/APP-956/아키텍처-규칙-최종-대조-검증-시나리오-전체-실행-롤백-리허설-브랜치-리베이스">APP-956</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I61 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I61-team-implementation-rules.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 61ef3968-0411-44e6-82eb-64d00f401985

```json
{
  "id": "61ef3968-0411-44e6-82eb-64d00f401985",
  "attachments": [],
  "createdAt": "2026-10-08T01:19:57.937Z",
  "updatedAt": "2026-10-08T01:19:57.906Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/421 (프로젝트 브랜치에 squash `646820de`)

**된 것**
- `harness/rules/modules.md`(72줄)를 새로 썼습니다: 모듈별 책임과 의존, 새 코드 위치 판단표(REST·SSE·MCP·WebSocket·노트 토픽·`@Scheduled`·큐 소비자·유스케이스·이벤트와 리스너·도메인 모델·엔티티와 Repository·마이그레이션·외부 어댑터·Properties·조립 설정·테스트), `internal`·의존성 선언·새 모듈 규칙, 모듈별 빌드 명령, 위반을 누가 지키는지.
- `AGENTS.md`에 rule 표 `modules` 줄, 기술 스택(Java 25·멀티 모듈), 모듈별 빌드 명령, 「어디에 무엇이 있나」 트리와 경로 표를 최종 구조로 다시 썼고, 존재하지 않는 `cd.yml` 언급을 `ci.yml`의 `image` 잡과 `deploy.yml`로 고쳤습니다. `harness/README.md` rule 표에 같은 줄, `docs-layout`의 WebSocket 문서화 테스트 안내 경로를 realtime으로, `architecture.md`의 이미 없어진 `realtime-owned.txt` 언급 한 구절을 지웠습니다. `code-review` skill에 리뷰만이 수단인 항목을 담은 「모듈 구조」 렌즈 행을 더했습니다.
- plan 폴더(`docs/issues/APP-979-team-implementation-rules/`)에 새 코드 위치 점검표(REST 엔드포인트·WebSocket 메시지·이벤트와 리스너·엔티티와 포트 구현·스케줄러·큐 소비자·테스트·의존성·Properties 각각의 모듈·폴더·근거)와 금지 사항↔지키는 수단(컴파일 오류·규칙 테스트 이름·리뷰) 짝지은 표, 모듈별 빌드 기록 `module-builds.log`를 두었습니다.
- 검증: `rg -n 'modules' AGENTS.md harness/README.md`로 두 rule 표 확인, 문서가 가리키는 모듈 폴더를 `find`로 대조, `npx @asyncapi/cli validate asyncapi.yml` 오류 0, `:core:build` 단독 통과(21초), 하위 5개 모듈 빌드 52초, 전체 `spotlessCheck build` 2분 38초(테스트 3072건) 통과. 코드·테스트·계약 변경 0이라 병합 직전 재빌드는 생략했고, 병합 대상이 최신 프로젝트 브랜치 위의 문서 8개 파일뿐임을 확인했습니다.

**안 된 것**
- `architecture`·`testing`·`api-contract`·`data-migration`·`logging`은 구조 전환 이슈가 이미 고쳐 둔 상태라 중복 수정하지 않았습니다(이슈의 「안 하는 것」).

**설계와 달라진 것**
- 없습니다.

**남은 위험**
- `@Scheduled`를 realtime과 api 중 어디에 두는지는 사람이 판단합니다(규칙 테스트는 애너테이션과 폴더만 확인).
- `architecture.md`의 「모듈 의존 방향」 문단이 이슈 번호 이력으로 길어져 컨텍스트 비용이 큽니다. 이번 범위 밖이라 두었고 다음 정리에서 줄이면 좋습니다.
- `AGENTS.md` 경로 표를 구조 중심으로 다시 써서, 다른 브랜치가 같은 표를 고치면 줄 단위 충돌이 나기 쉽습니다(충돌하면 이 이슈의 표를 정답으로).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-979",
  "uuid": "8dc33aa9-a63a-4763-a537-df356903d358",
  "title": "팀 구현 규칙 반영 — 모듈 구조 · 의존 방향 · 새 코드 위치",
  "projectMilestone": {
    "id": "a082b72f-9128-4eac-b63c-264d7b9ebea5",
    "name": "3단계 · 테스트 이전과 영속 분리"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-979/팀-구현-규칙-반영-모듈-구조-의존-방향-새-코드-위치",
  "gitBranchName": "feature/app-979-팀-구현-규칙-반영-모듈-구조-의존-방향-새-코드-위치",
  "createdAt": "2026-10-07T11:06:41.489Z",
  "updatedAt": "2026-10-08T01:19:46.935Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T01:19:46.887Z",
  "startedAt": null,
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
      "id": "c35c6d60-c504-4a47-b7e2-b0d3e9b27b56",
      "title": "[APP-979] 팀 구현 규칙 반영 — 모듈 구조·의존 방향·새 코드의 위치·테스트 배치",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/421"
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
      "startedAt": "2026-10-07T11:06:41.489Z",
      "endedAt": "2026-10-07T11:31:18.574Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:31:18.574Z",
      "endedAt": "2026-10-08T01:19:46.926Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T01:19:46.926Z",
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
        "id": "APP-956",
        "title": "아키텍처 규칙 최종 대조 — 시나리오 · 롤백 리허설 · rebase"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1003",
        "title": "api 이전 2 — SSE · 나머지 컨트롤러 · 조립 모듈 정리"
      },
      {
        "id": "APP-950",
        "title": "core 의 JPA 임시 허용 제거"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
