# APP-525 — 필수 설정이 빠져도 배포가 마이그레이션까지 진행됩니다

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-525/필수-설정이-빠져도-배포가-마이그레이션까지-진행됩니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

````markdown
## 배경

지금 배포(`deploy.yml`)는 필수 환경변수가 빠졌는지 확인하지 않고 바로 DB 마이그레이션을 돌립니다. 키가 빠진 이미지는 기동에서 죽고, ECS 서킷 브레이커가 옛 버전으로 되돌립니다. 하지만 그때는 마이그레이션이 이미 끝났고, 어느 키가 빠졌는지는 아무 데도 남지 않습니다. 이 이슈가 끝나면 배포가 마이그레이션 전에 빠진 키 이름을 찍고 멈춥니다. dev에 병합하면 자동으로 배포됩니다.

설계는 2026-09-09에 확정했고, PRO-34를 먼저 하려고 plan 전에 미뤄 둔 상태입니다(아래 댓글 ②).

## 바뀌는 흐름

```mermaid
flowchart LR
    subgraph before["지금"]
        A1["수동 배포 실행"] --> A2["마이그레이션"] --> A3["서비스 갱신"] --> A4["키가 없으면 기동 실패 후 서킷 브레이커 롤백"]
    end
    subgraph after["이 이슈 뒤"]
        B1["dev 이미지 생성 성공"] --> B2["컨테이너 안 설정 검사"]
        B2 -->|"빠진 키 이름 출력 후 중단"| B3["배포 멈춤"]
        B2 -->|"통과"| B4["마이그레이션"] --> B5["서비스 갱신"]
    end
```

## 하는 것

- [ ] 이미지 안에 설정 검사 진입점을 둡니다. 운영과 같은 롤·시크릿 주입 경로로 `Settings.from_env()`를 읽습니다.
- [ ] 필수 여부는 설정 필드의 메타데이터 표식으로 정합니다. 손으로 든 목록은 두지 않습니다. 값이 주어졌는지와 비어 있지 않은지를 함께 봅니다.
- [ ] 표식은 여덟 필드에 답니다: `GATEWAY_BASE_URL` `LLM_API_KEY` `DATABASE_URL` `INTERNAL_API_TOKEN` `VALKEY_URL` `VALKEY_PASSWORD` `LANGFUSE_PUBLIC_KEY` `LANGFUSE_SECRET_KEY`.
- [ ] `deploy.yml`에서 검사를 마이그레이션 앞에 둡니다. 실패하면 마이그레이션과 서비스 갱신을 모두 건너뜁니다.
- [ ] `deploy.yml`을 `workflow_call`로 열고, `image.yml`이 dev에서만 이미지 생성 뒤에 부릅니다. main은 이미지만 만들고, `workflow_dispatch`는 수동 배포와 되돌리기용으로 남깁니다.
- [ ] 재사용 실행에도 `deploy.yml`의 `concurrency`가 걸리는지 확인합니다.
- [ ] README 배포 안내, `docs/design/gates.md` ⑥, 2026-07-26 배포 ADR(superseded 표시), `.env.example` 머리말을 새 순서에 맞춥니다.

## 안 하는 것

* 키 이름 통일(`LLM_API_KEY` → `GATEWAY_API_KEY`): <issue id="6230144b-8197-4a9e-b32d-046037f2a1e2" href="https://linear.app/minswon/issue/APP-576/게이트웨이-키-이름을-gateway-api-key로-통일">APP-576</issue>. 두 이슈를 같이 하면 운영 시크릿 교체를 한 번에 끝낼 수 있습니다. 그 경우 위 표식 목록의 키 이름도 같이 바뀝니다.
* 운영 시크릿 값 채우기, heymoa-server 자동 배포, `LIVE_CONTEXT_ENABLED`, 무중단 배포, 배포 실패 알림
* 옛 `deploy.sh`·compose 롤백 재구현. ECS 서킷 브레이커를 그대로 씁니다.
* 운영에 일부러 장애 넣기

## 완료 기준

- [ ] 필수 키가 없거나 빈 값이면 키 이름만 찍고 0이 아닌 코드로 끝납니다. 비밀 값은 로그에 나오지 않습니다.
- [ ] 검사가 실패하면 마이그레이션과 서비스 갱신이 호출되지 않습니다.
- [ ] 필드에 표식을 더하면 다른 곳을 고치지 않아도 검사에 들어갑니다.
- [ ] dev 이미지 성공 → 검사 → 마이그레이션 → 배포 순서가 확인되고, 이미지 실패나 main 실행에서는 배포하지 않습니다.
- [ ] 검증 환경에서 돌린 것과 운영에 적용한 것을 나눠 기록합니다.

---

* 선행: 없음
* 후속: 없음
* 관련: <issue id="8e19476f-397a-4643-8c0c-eb8dcbdca1e5" href="https://linear.app/minswon/issue/APP-552/ai-가-ec2-한-대에-남아-있어-server-가-사설-ip-로-부르고-valkey-에-닿지-못한다">APP-552</issue>, <issue id="6230144b-8197-4a9e-b32d-046037f2a1e2" href="https://linear.app/minswon/issue/APP-576/게이트웨이-키-이름을-gateway-api-key로-통일">APP-576</issue>
* 설계: docs `projects/_미분류/APP-525/spec.md` — `docs/app-525/deploy-preflight` @ `a7b5353`

>>> 이전 본문

## 배경

필수 설정이 빠진 이미지가 배포되면 기동에 실패하고, 배포 전에 누락된 키를 알 수 없습니다. <issue id="8e19476f-397a-4643-8c0c-eb8dcbdca1e5" href="https://linear.app/minswon/issue/APP-552/ai-%EA%B0%80-ec2-%ED%95%9C-%EB%8C%80%EC%97%90-%EB%82%A8%EC%95%84-%EC%9E%88%EC%96%B4-server-%EA%B0%80-%EC%82%AC%EC%84%A4-ip-%EB%A1%9C-%EB%B6%80%EB%A5%B4%EA%B3%A0-valkey-%EC%97%90-%EB%8B%BF%EC%A7%80-%EB%AA%BB%ED%95%9C%EB%8B%A4">APP-552</issue>의 ECS 이관으로 옛 [deploy.sh](<http://deploy.sh>) 롤백과 compose·README 문제의 대상은 사라졌습니다. 이 이슈는 댓글에 확정된 설계에 따라 마이그레이션 전 설정 검사와 dev 자동 배포 연결을 맡습니다.

변경 대상은 heymoa-ai입니다. 롤백은 기존 ECS 서킷 브레이커를 사용하며 새 롤백 장치를 구현하지 않습니다.

## 하는 것

- [ ] 이미지 내부의 사전 검사 진입점이 운영과 같은 설정·롤·시크릿 주입 경로를 사용하도록 합니다.
- [ ] 필수 설정은 코드 필드의 메타데이터에서 파생합니다. 값의 제공 여부와 빈 값 여부를 함께 검사하고, 누락된 키 이름만 출력한 뒤 0이 아닌 코드로 끝냅니다.
- [ ] `deploy.yml`에서 사전 검사를 migration보다 먼저 실행합니다. 실패하면 migration과 서비스 갱신을 모두 중단하고 수동 배포도 같은 검사를 거칩니다.
- [ ] 확정된 설계대로 `deploy.yml`을 workflow_call로 재사용하고 `image.yml`의 dev 이미지 생성 성공 뒤 배포를 연결합니다. main은 이미지 생성만 유지하며 workflow_dispatch는 수동 배포·되돌리기에 남깁니다.
- [ ] 재사용 workflow의 concurrency와 연속 dev 변경에서 배포가 겹치는 조건을 확인합니다.
- [ ] 저장소 배포 안내·gates·옛 배포 ADR을 새 실행 순서에 맞추고 .env.example의 로컬 견본 경계를 명시합니다. ECS 롤백 확인 경로를 안내합니다.

## 안 하는 것

* 운영 시크릿 값 채우기와 이름 전환. 키 이름 통일은 [APP-576](<https://linear.app/minswon/issue/APP-576>)에 남깁니다.
* 옛 [deploy.sh](<http://deploy.sh>)·compose 롤백 재구현과 이미 정리된 로그 안내 재작업
* heymoa-server 자동 배포, LIVE_CONTEXT_ENABLED 활성화, 새로운 무중단 배포 구조
* 검증을 위한 운영 장애 주입

## 완료 기준

- [ ] 필수 키 누락·빈 값 사례에서 키 이름만 남기고 실패하며 비밀 값은 로그에 노출되지 않습니다.
- [ ] 사전 검사 실패 시 migration과 서비스 갱신을 호출하지 않습니다. 정상 설정에서는 다음 단계로 진행합니다.
- [ ] 필수 필드의 메타데이터를 추가하면 별도 목록 수정 없이 검사에 포함됩니다.
- [ ] dev 이미지 성공 → 검사 → migration → 배포 순서가 검증되고, 이미지 실패·main 실행에서는 자동 배포하지 않습니다.
- [ ] 수동 실행과 재사용 실행의 concurrency·실패 전달을 확인하고 저장소 필수 검사가 통과합니다.
- [ ] 검증 환경 실행과 운영 적용 여부를 구분해 기록합니다.

---

* 관련: [APP-552](<https://linear.app/minswon/issue/APP-552>), [APP-576](<https://linear.app/minswon/issue/APP-576>)
* 설계: docs `projects/_미분류/APP-525/spec.md` — `docs/app-525/deploy-preflight` @ `a7b5353`

>>>
````

### Linear 댓글 원문

#### 댓글 c925e729-6d52-4943-8e4f-4ef65bfce48b

```json
{
  "id": "c925e729-6d52-4943-8e4f-4ef65bfce48b",
  "attachments": [],
  "createdAt": "2026-10-01T19:37:31.572Z",
  "updatedAt": "2026-10-01T19:37:31.536Z",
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

````markdown
## 사전 검사를 병합했습니다 (#231)

```mermaid
flowchart LR
  A[리비전 등록] --> B[필수 설정 검사]
  B -->|통과| C[마이그레이션] --> D[서비스 교체]
  B -->|빠진 키| X[이름을 찍고 멈춤]
```

| 무엇 | 상태 |
|---|---|
| 운영 필수 설정 여덟에 표식, 빠지면 이름을 찍는 검사 | 병합됨 |
| `deploy.yml` 이 마이그레이션 앞에서 검사 | 병합됨 |
| 손 배포 절차도 같은 순서 | 병합됨 |
| 운영에서 검사 단계 통과 확인 | **다음 배포 때 확인합니다** |
| 자동 배포 (dev 머지 즉시 운영) | **확인을 받은 뒤 붙입니다** |

자동 배포는 운영 앞의 사람 게이트를 없애는 변경입니다. 09-29 에 운영 배포를 막으라는 지시가 있었기 때문에 이번 PR 에서 뺐습니다. 검사가 먼저 들어갔으므로, 붙이더라도 "검사 없는 자동 배포" 창은 생기지 않습니다.

아티팩트: https://claude.ai/artifact/6GA3KgaCXZ2ETp7ygGnRxm · 파일 `docs/issues/APP-525-deploy-preflight/artifact.html`
````

#### 댓글 cf794380-c761-4b70-bc33-589a7599b7a2

```json
{
  "id": "cf794380-c761-4b70-bc33-589a7599b7a2",
  "attachments": [],
  "createdAt": "2026-10-01T15:56:02.622Z",
  "updatedAt": "2026-10-01T15:56:02.600Z",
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
정리: 제목과 본문을 쉬운 말로 다시 썼습니다. 이전 본문은 맨 아래 접힌 절에 그대로 있습니다. 2026-10-02 origin/dev에 배포 전 설정 검사나 `workflow_call` 연결이 없어 상태는 Todo로 둡니다.
```

#### 댓글 883701ae-f060-4539-a18e-e7595fb6e888

```json
{
  "id": "883701ae-f060-4539-a18e-e7595fb6e888",
  "attachments": [],
  "createdAt": "2026-09-09T14:14:55.026Z",
  "updatedAt": "2026-09-09T14:14:54.988Z",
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
## ② 설계 확정

spec: docs `docs/app-525/deploy-preflight` @ `a7b5353` · `projects/_미분류/APP-525/spec.md` (프로젝트가 없는 이슈라 `_미분류` 에 둡니다)

**이슈 본문과 달라진 전제**
- APP-552 가 배포를 ECS Fargate 로 옮겨서 `deploy.sh`·compose 가 없습니다. 롤백 두 항목은 대상이 사라졌고, README 「시크릿」·「로그」 절은 그때 이미 고쳐졌습니다.
- 서킷 브레이커를 실측했습니다. heymoa-ai·heymoa-server 둘 다 rollback 켜짐, minimumHealthy 100 % 입니다. 2026-09-01 모양(옛 컨테이너가 죽고 새 것이 크래시 루프)은 ECS 에서는 재현되지 않습니다. 다만 그 경로로는 마이그레이션이 이미 돈 뒤이고 어느 키가 없는지 아무 데도 안 나옵니다.

**정한 것**
1. 사전 검사는 컨테이너 안에서 합니다. `deploy.yml` 의 마이그레이션 앞에 `run_once` 하나를 더 두고, 이미지 안의 진입점이 `Settings.from_env()` 를 읽어 빠진 환경변수 이름을 전부 찍고 0 이 아닌 코드로 끝납니다. 운영과 같은 롤·시크릿 주입 경로라 새 권한이 없고, 손 배포도 같은 한 줄입니다.
2. "필수" 는 설정 필드의 메타데이터 표식 하나입니다. 목록은 표식에서 파생하고 손으로 든 목록은 없습니다. 판정은 "어떤 소스든 값을 줬고 비어 있지 않다" 둘을 같이 봅니다 — 환경변수의 빈 값이 `model_fields_set` 에 잡히는 것을 실측했습니다.
3. 표식을 다는 필드는 여덟입니다: `GATEWAY_BASE_URL` `LLM_API_KEY` `DATABASE_URL` `INTERNAL_API_TOKEN` `VALKEY_URL` `VALKEY_PASSWORD` `LANGFUSE_PUBLIC_KEY` `LANGFUSE_SECRET_KEY`. Langfuse 둘은 없으면 배포가 초록으로 끝나면서 추적 없이 코드 fallback 프롬프트로 도는 것이 확인돼 넣었습니다.
4. `dev` 머지는 자동 배포입니다. `deploy.yml` 에 `workflow_call` 을 열고 `image.yml` 이 dev 에서만 `needs: image` 로 부릅니다. `workflow_dispatch` 는 되돌리기용으로 남깁니다. `main` 은 지금처럼 이미지만 굽습니다. "배포는 사람이 누른다"(PRO-43·APP-552) 를 뒤집는 결정이고, 레포 사이 순서는 프로젝트 합의가 갖고 CD 는 보지 않습니다.
5. 롤백은 ECS 서킷 브레이커에 맡기고 README 「막혔을 때」 에 확인 명령만 둡니다. 운영에 장애를 일부러 넣지 않습니다.
6. 2026-07-26 배포 ADR 은 `superseded` 로 표시하고 `docs/README.md` 표를 맞춥니다. `docs/design/gates.md` ⑥ 을 새 흐름으로 고칩니다. `.env.example` 머리에 로컬 견본임을 한 줄 적습니다.

**일부러 안 하는 것**
- 운영 시크릿 값 채우기, heymoa-server 의 자동 배포, ECS 이관의 새 ADR, 배포 실패 알림 훅, `LIVE_CONTEXT_ENABLED`, 무중단 배포

**열린 질문**
- 재사용 워크플로에서 `deploy.yml` 의 최상위 `concurrency` 가 호출된 실행에도 걸리는지. plan 에서 확인합니다.

다음은 `/moa:plan APP-525` 입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-525",
  "uuid": "265d03a1-59a6-440b-afc7-e07d8360273e",
  "title": "필수 설정이 빠져도 배포가 마이그레이션까지 진행됩니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-525/필수-설정이-빠져도-배포가-마이그레이션까지-진행됩니다",
  "gitBranchName": "feature/app-525-필수-설정이-빠져도-배포가-마이그레이션까지-진행됩니다",
  "createdAt": "2026-09-01T05:56:34.510Z",
  "updatedAt": "2026-10-06T05:55:42.290Z",
  "archivedAt": null,
  "completedAt": "2026-10-06T05:55:42.191Z",
  "startedAt": "2026-10-01T19:37:02.856Z",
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
    "Bug"
  ],
  "attachments": [
    {
      "id": "626e2370-ae77-4c8d-aa34-b6435a633bed",
      "title": "[APP-525] 배포 전 필수 설정 검사",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/231"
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
      "startedAt": "2026-09-01T05:56:34.510Z",
      "endedAt": "2026-10-01T19:37:02.867Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-01T19:37:02.867Z",
      "endedAt": "2026-10-06T05:55:42.268Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-06T05:55:42.268Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
