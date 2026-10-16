# APP-1082 — ai DB 프롬프트 버전과 배포 등록 경로

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

````markdown
## 배경

운영은 지금 Langfuse를 꺼 둔 채 `prompts.yml`을 그대로 프롬프트로 씁니다. 그런데 배포의 `Register prompts` 단계는 여전히 Langfuse에 등록하고, 그마저 서비스를 교체한 **뒤에** 돕니다. lab에서 프롬프트 후보를 올려 그 버전으로 돌려 볼 자리도 없습니다.

이 이슈가 끝나면 ai는 자기 DB에서 프롬프트 버전을 읽고, lab은 내부 경로로 후보를 올립니다. 운영 활성 버전을 바꾸는 것은 배포뿐입니다.

```mermaid
flowchart LR
    MIG["마이그레이션"] --> REG["yml이 바뀐 이름만<br/>등록·활성화"] --> ROLL["서비스 교체"]
    REG -->|"실패"| STOP["배포 중단"]
    LAB["lab"] -->|"후보 등록"| DB[("ai DB<br/>프롬프트 버전")]
    REG --> DB
    DB -->|"없거나 못 읽으면 yml"| AI["ai 실행"]
```

## 하는 것

- [ ] ai DB에 프롬프트 버전(이름, 본문, 본문 해시, 출처, 등록 시각)과 이름별 활성 버전을 저장합니다. 마이그레이션은 테이블 추가만 합니다
- [ ] `PromptSource` 뒤에 `DbPrompts`를 둡니다. 활성 버전이 없거나 DB를 못 읽으면 yml로 돌고, 그 사실을 메트릭과 경고 로그로 남깁니다
- [ ] 실행 하나가 버전을 지정하면 그 실행에만 그 버전을 씁니다
- [ ] 내부 경로 셋을 엽니다: 버전 등록(같은 본문이면 같은 버전), 활성화, 이름별 활성 버전과 이력 조회. `openapi3-ai.yml` 미러를 구현보다 먼저 올립니다
- [ ] `deploy.yml`의 순서를 마이그레이션 → 등록·활성화 → 서비스 교체로 바꾸고, 등록이 실패하면 배포를 멈춥니다
- [ ] 운영 ai에 쓰는 주체를 배포로 한정하고, 활성화 이력에 출처와 배포 커밋을 남깁니다

## 안 하는 것

* Langfuse 코드·패키지·drift 대조 제거: 이 이슈가 운영에서 한 번 이상 안정된 뒤 <issue id="bba3b21a-12a6-4c86-bf2a-0da5286b5638" href="https://linear.app/minswon/issue/APP-1083/langfuse-제거와-grafana-프롬프트-버전-관측">APP-1083</issue>이 합니다
* 배치 실행에서 버전을 받는 경로: <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue>가 이 이슈의 "실행별 버전 지정"을 씁니다
* Langfuse에 쌓인 옛 버전 이력 이관: 정본이 이미 `prompts.yml`입니다

## 완료 기준

- [ ] 배포 뒤 이름별 활성 버전이 배포 커밋의 `prompts.yml` 본문 해시와 모두 같습니다
- [ ] 같은 yml로 다시 배포해도 새 버전이 생기지 않습니다
- [ ] DB가 끊겨도 ai가 yml로 돌고, yml 대체 메트릭이 오릅니다(테스트)
- [ ] 버전을 지정한 실행과 지정하지 않은 실행이 서로의 프롬프트를 바꾸지 않습니다(테스트)
- [ ] 검사 넷과 `pair` 짝 검사를 통과합니다

## 위험과 열린 질문

* DB 원천을 끄는 설정 스위치를 둘지는 spec에서 정합니다
* 등록 단계가 내부 경로를 HTTP로 부를지, 같은 유스케이스를 일회성 태스크로 돌릴지도 spec에서 정합니다. 어느 쪽이든 쓰는 주체는 배포 하나입니다

---

* 선행: 없음 · 후속: <issue id="bba3b21a-12a6-4c86-bf2a-0da5286b5638" href="https://linear.app/minswon/issue/APP-1083/langfuse-제거와-grafana-프롬프트-버전-관측">APP-1083</issue>, <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue>
* 우선순위: 판단할 근거가 없어 3 Medium으로 두었습니다
* PRD: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/prd.md`
* 이슈 지도: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issue-map.md`

Source: PRO-59-I01 · docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issues/PRO-59-I01-prompt-versions-api.md` @ `ed90e5f`
````

## 댓글 원문

### 댓글 0898f5d0-4055-4cd8-b01c-2c0a87952f45

```json
{
  "id": "0898f5d0-4055-4cd8-b01c-2c0a87952f45",
  "attachments": [],
  "createdAt": "2026-10-15T06:36:16.526Z",
  "updatedAt": "2026-10-15T06:36:16.495Z",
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
## ⑤ 완료

반영: 코드 `pro-59/lab-벤치마크와-프롬프트-API` @ `36f2de1e` · docs `docs/pro-59/specs` @ `be55698`(spec·PRO-59 contract.md·`openapi3-ai.yml` 미러)

**된 것**
- ai가 모델을 부를 때 DB의 활성 프롬프트를 읽습니다(`DbPrompts`). DB가 비었거나 못 읽으면 yml로 돌고 `heymoa.prompt.resolve{source=yml}`와 경고 로그를 남깁니다. 경고는 사유가 바뀔 때만 남깁니다
- 배포가 마이그레이션 바로 뒤에 `scripts.activate_prompts --commit <SHA>`로 yml 전체를 한 트랜잭션으로 등록·활성화하고, 실패하면 서비스를 교체하기 전에 멈춥니다. 이 이슈 이전 커밋으로 되돌릴 때는 이 단계를 건너뜁니다
- `GET /internal/v1/prompts`(조회)와 lab 전용 `POST /internal/v1/prompts`(후보 등록, `LAB_ROUTES_ENABLED` 기본 꺼짐)를 열었습니다. 실행별 버전 지정(`PINNED_PROMPT_VERSIONS`)도 동작합니다
- 검증: 검사 넷 `4616 passed`, 짝 검사 `84 passed`(활성 해시 = 이미지 yml 해시 확인), 실패 경로 테스트 10개는 코드를 일부러 망가뜨려 잡는지 확인했습니다. Codex 교차 리뷰 5회차, 남은 P1·P2는 0건입니다(`docs/issues/APP-1082-prompt-versions/review.md`)

**안 된 것**
- 운영 배포는 PRO-59가 dev로 갈 때 함께 나갑니다
- **평가 주의**: 배포가 더 이상 Langfuse에 프롬프트를 올리지 않습니다. 그런데 `tests/evaluation/chatbot/deployed.py`는 Langfuse 키가 있으면 Langfuse production 프롬프트를 읽습니다. 이 변경이 배포된 뒤에는 키가 있는 환경의 평가가 옛 본문으로 조용히 돕니다. APP-1083 전까지는 Langfuse 키를 비우고 평가해 주세요. APP-1083에도 같은 내용을 남겼습니다
- 리뷰에서 반려한 기존 위험 둘은 별도 결정이 필요합니다. 마이그레이션을 사이에 둔 옛 SHA 되돌리기가 이미 동작하지 않는 것, DB 엔진에 연결 시한이 없는 것입니다

**설계와 달라진 것**
- 활성화 이력에 출처 칸을 두지 않고 배포 커밋을 필수로 했습니다. 활성화하는 주체가 배포뿐이기 때문입니다
- 지정 버전은 캐시하지 않습니다. 카탈로그는 한 시점에서 읽습니다. 배포 단계는 태스크가 있는 커밋에서만 돕니다
- spec에 모두 반영했습니다
```

### 댓글 d23db39c-8faa-428d-8ebf-b571908d76d4

```json
{
  "id": "d23db39c-8faa-428d-8ebf-b571908d76d4",
  "attachments": [],
  "createdAt": "2026-10-15T03:50:46.464Z",
  "updatedAt": "2026-10-15T03:50:46.440Z",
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
## ① 착수

plan을 `feat/app-1082/prompt-versions` @ `d5a366ff`(`docs/issues/APP-1082-prompt-versions/plan.md`)에 올렸습니다. base는 이번에 새로 만든 `pro-59/lab-벤치마크와-프롬프트-API`입니다.

작업 순서입니다.
1. 저장소(마이그레이션 0030)
2. 유스케이스
3. `DbPrompts`와 실행별 지정
4. 활성화 태스크와 배포 순서
5. 내부 경로 둘과 lab 스위치
6. 짝 검사

spec의 열린 질문이던 "DB 복구 뒤 원천 전환"은 3단계에 테스트 하나로 고정합니다.
```

### 댓글 96767a0d-df6e-4e3c-a174-26dda8054e05

```json
{
  "id": "96767a0d-df6e-4e3c-a174-26dda8054e05",
  "attachments": [],
  "createdAt": "2026-10-15T03:46:09.665Z",
  "updatedAt": "2026-10-15T03:46:09.564Z",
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

프롬프트 정본은 `prompts.yml`로 그대로 두고, ai는 자기 DB에서 프롬프트 버전을 읽습니다. 운영 활성 버전은 배포 태스크만 바꾸고, lab은 후보를 올린 뒤 실행마다 버전을 지정합니다.

| 정한 것 | 내용 |
|---|---|
| 배포 등록 | 일회성 태스크 `scripts.activate_prompts --commit <SHA>`를 마이그레이션 바로 뒤, 서비스 교체 앞에 둡니다. 실패하면 배포가 멈춥니다 |
| 경로 | `GET /internal/v1/prompts`(조회, 운영에서도 열림) · `POST /internal/v1/prompts`(후보 등록, lab에서만 열림). 활성화 경로는 없습니다 |
| 버전 | (이름, sha256 본문 해시). 본문이 같으면 새 버전을 만들지 않습니다 |
| 읽기 | `DbPrompts`가 프로세스 동안 캐시합니다. 활성 버전이 없거나 DB를 못 읽으면 yml로 돌고 메트릭과 경고 로그를 남깁니다 |
| 실행별 지정 | `ContextVar`의 `{이름: 버전}` 맵으로 넘깁니다. 지정한 버전이 없으면 yml로 대체하지 않고 실패합니다 |
| 인증 | 붙이지 않습니다. 운영에는 쓰기 경로가 없습니다 |

**일부러 안 하는 것**: DB 원천을 끄는 스위치, lab에서 활성화 바꾸기, Grafana에서 프롬프트 조회·변경, 계측 대시보드(최소 구현에서 뺐습니다). Langfuse 제거는 APP-1083, 배치 실행이 버전을 넣는 경로와 계측 누적은 APP-1084·1085가 맡습니다.

PRO-59 `docs/contract.md`의 "프롬프트 활성화" 행은 경로 없는 배포 태스크로 바뀝니다. 마감할 때 고치겠습니다.

- spec: docs `docs/app-1082/prompt-versions` @ `46a9a76` · `projects/PRO-59-lab-벤치마크와-프롬프트-API/spec/APP-1082/spec.md`
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1082",
  "uuid": "a46a5067-b489-4be1-a0b9-1cdce6913cef",
  "title": "ai DB 프롬프트 버전과 배포 등록 경로",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로",
  "gitBranchName": "feature/app-1082-ai-db-프롬프트-버전과-배포-등록-경로",
  "createdAt": "2026-10-13T05:10:53.138Z",
  "updatedAt": "2026-10-15T06:36:18.205Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T06:36:18.185Z",
  "startedAt": "2026-10-15T03:49:41.647Z",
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
    "Feature"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-13T05:10:53.138Z",
      "endedAt": "2026-10-15T03:49:41.674Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T03:49:41.674Z",
      "endedAt": "2026-10-15T06:36:18.200Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T06:36:18.200Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-59] lab 벤치마크와 프롬프트 API",
  "projectId": "15763a54-6e06-42b0-92e8-c7d7d5bf77f7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [
      {
        "id": "APP-1084",
        "title": "실시간 lane부터 프로젝트 분석까지 순차 배치 실행"
      },
      {
        "id": "APP-1083",
        "title": "Langfuse 제거와 Grafana 프롬프트 버전 관측"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
