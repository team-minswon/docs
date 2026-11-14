# APP-1372 — 외부 AI 무보관 강제 — OpenRouter ZDR · 웹 검색 Exa 차단 · 실험 코드 운영 DB 경로 제거

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1372/외부-ai-무보관-강제-openrouter-zdr-웹-검색-exa-차단-실험-코드-운영-db-경로-제거)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

ai는 OpenRouter 요청에 공급자 허용 목록(`provider.only`)만 보내고 `zdr`을 보내지 않는다. 그래서 요청이 ZDR 목록에 없는 OpenAI 1차 경로(남용 감시 로그 최대 30일)로 갈 수 있다. 실시간 판정(TypeSafe Jev, OpenRouter alpha 엔드포인트)은 허용 목록 밖 경로다. 웹 검색은 모델 내장 검색이 없으면 Exa로 가는데 Exa 일반 정책은 질의를 학습·개선에 쓴다. 또 벤치마크 실험 코드(`benchmarks/meeting_links`)가 운영 DB 복원본에서 회의 발화를 읽어 `heymoa-prod-benchmarks`(버전 삭제 거부, 영구 보존)에 올리는 경로가 있다. 지금 그 버킷의 데이터는 런칭 전 팀 회의라 문제없다(사용자 확인). 이 이슈가 끝나면 모든 LLM 요청이 무보관 경로로만 가고, 검색어가 Exa로 가지 않으며, 실험 코드가 운영 사용자 데이터를 읽지 못한다.

## 하는 것

- [ ] 모든 추론·임베딩 요청에 `provider.zdr: true`와 `provider.data_collection: "deny"`를 싣는다(공통 요청 조립 한 곳). OpenRouter 계정 설정에 기대지 않고 요청 파라미터로 보장한다
- [ ] Jev 판정 요청도 같은 조건을 싣거나, 실을 수 없으면 판정을 끄는 쪽을 spec에서 고른다
- [ ] 웹 검색 엔진을 Exa로 가지 않게 고정한다. 고정할 수 없으면 웹 검색을 끈다
- [ ] 켜기 전에 Azure·TypeSafe ZDR 경로의 용량과 지연을 확인한다(OpenAI 1차 경로가 빠진다)
- [ ] ZDR 엔드포인트가 없을 때 비 ZDR로 우회하지 않고 기존 실패 처리로 끝나게 한다
- [ ] 실험 코드의 운영 DB 입력 경로를 없애거나 런칭 전 팀 워크스페이스 id로만 고정하고, 「운영 사용자 데이터를 벤치마크 버킷에 넣지 않는다」를 ai 레포 규칙 문서와 실험 README에 한 줄로 둔다

## 안 하는 것

* OpenRouter 계정 Privacy 설정: 쓰지 않는다(요청 파라미터로 보장, <issue id="d64931af-cc5d-4ca6-a0eb-7e074454d000" label="APP-1373" href="https://linear.app/minswon/issue/APP-1373/%EC%99%B8%EB%B6%80-%EC%82%AC%EC%97%85%EC%9E%90-%EA%B3%84%EC%A0%95-%EC%84%A4%EC%A0%95-%ED%99%95%EC%9D%B8-openrouter-posthog-ga4" />)
* 처리방침 수탁 표 수정: <issue id="9e40c091-80f0-43e1-9d82-5cf363d0de46" label="APP-1385" href="https://linear.app/minswon/issue/APP-1385/%EC%B2%98%EB%A6%AC%EB%B0%A9%EC%B9%A8-%EC%95%BD%EA%B4%80-%EB%8F%84%EC%9B%80%EB%A7%90-%EB%8B%A4%EC%8B%9C-%EC%93%B0%EA%B8%B0%EC%99%80-%EC%9D%B4%EC%9A%A9-%ED%86%B5%EA%B3%84-%EB%B3%B4%EB%82%B4%EA%B8%B0-%EC%A0%9C%EA%B1%B0" />
* 벤치마크 버킷 정리: 하지 않는다(사용자 결정)

## 완료 기준

- [ ] 요청 조립 단위 테스트가 모든 경로(채팅·요약·임베딩·판정)에서 `zdr: true`·`data_collection: "deny"`를 확인한다
- [ ] 운영 OpenRouter 요청 로그에서 하루 동안 비 ZDR 엔드포인트와 Exa 검색이 0건이다
- [ ] 배포 뒤 하루 LLM 오류율·지연이 평소 범위다(아니면 사람이 판단)
- [ ] 실험 코드에서 운영 DB 연결 설정·워크스페이스 필터 없는 추출이 사라졌다(코드 검토)
- [ ] ai 레포 검증 명령이 통과한다

## 위험과 열린 질문

ZDR 경로 용량이 모자라면 오류가 늘어난다. 무보관을 끄는 것은 사람이 결정한다.

---

* 선행: 없음
* 후속: <issue id="f619e20d-523a-465d-9b0d-33eb4256b81f" label="APP-1376" href="https://linear.app/minswon/issue/APP-1376/차다인-님-문의-답변-발송" />, <issue id="9e40c091-80f0-43e1-9d82-5cf363d0de46" label="APP-1385" href="https://linear.app/minswon/issue/APP-1385/처리방침-약관-도움말-다시-쓰기와-이용-통계-보내기-제거" />
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I01 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I01-ai-zdr-exa.md` @ `1ce8ca65`
```

### Linear 댓글 원문

#### 댓글 66686693-1328-4b8f-8fd8-e89959cb7fd4

```json
{
  "id": "66686693-1328-4b8f-8fd8-e89959cb7fd4",
  "attachments": [],
  "createdAt": "2026-10-22T15:31:43.771Z",
  "updatedAt": "2026-10-22T15:31:43.721Z",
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
구현·병합·운영 배포를 마쳤습니다. PR https://github.com/team-minswon/heymoa-ai/pull/284 (dev `d6b75220`), ai 운영 `heymoa-ai:69` 롤아웃 COMPLETED.

**바꾼 것**
- `provider_routing`(채팅·요약·실시간·임베딩·웹 검색이 모두 지나는 조립)과 Jev 판정 요청에 `provider.zdr: true`·`data_collection: "deny"` 를 싣습니다. 맞는 엔드포인트가 없으면 게이트웨이 404 로 기존 실패 처리에 들어가고 비 ZDR 로 우회하지 않습니다
- 웹 검색 엔진을 `native` 로 고정했습니다(`WebSearchSpec.engine: Literal["native"]`, exa·parallel·auto 설정은 기동에서 막힘)
- `benchmarks/meeting_links` 의 운영 복원 DB 읽기와 운영 회의 입력(`series-ops`·`sections`) 업로드를 지웠습니다
- 규칙 `security.md`·실험 문서 `experiments.md` 에 한 줄씩 추가했습니다

**ZDR 대조(2026-10-23, /api/v1/endpoints/zdr)**: gpt-6-luna → Azure(내장 web_search 있음), text-embedding-3-small → Azure, jev-1.13 → TypeSafe. 빠지는 모델은 없습니다. 운영 키로 직접 호출해 채팅·임베딩·Jev·native 검색 모두 200, provider Azure 를 확인했습니다. Jev alpha 엔드포인트도 `provider` 를 존중합니다.

**지연·비용**: 채팅 지연은 OpenAI 1.3~1.6초 대 Azure ZDR 1.3~1.8초로 차이가 없습니다. native 웹 검색은 4.4초, 0.0105 USD 로 parallel(0.0014 USD)보다 **검색 1회 비용이 약 7배**입니다.

**배포 뒤**: 새 태스크 기동(게이트웨이 검증·임베딩 프로브 포함)이 통과했고, 배포 이후 ai 로그 ERROR·WARNING 0건입니다. 배포 직전 24시간 `heymoa_model_call_total` 은 ok 948·오류 0건이었습니다. 배포가 새벽이라 아직 실제 호출이 없어, **완료 기준의 「하루 동안 오류율·지연 평소 범위」와 「비 ZDR·Exa 0건」은 하루 뒤 확인이 남아 있습니다**.

남은 제안: 기동 검증이 ZDR 엔드포인트 목록을 보지 않아, ZDR 없는 모델로 설정을 바꾸면 기동은 통과하고 호출마다 404 가 납니다. 필요하면 후속 이슈로 올리겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1372",
  "uuid": "98712472-be91-4957-9e71-d272f2c1da81",
  "title": "외부 AI 무보관 강제 — OpenRouter ZDR · 웹 검색 Exa 차단 · 실험 코드 운영 DB 경로 제거",
  "projectMilestone": {
    "id": "ee33b256-5bf9-4f3d-a62d-5ee9e7bccaef",
    "name": "1 · 바로 막기"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1372/외부-ai-무보관-강제-openrouter-zdr-웹-검색-exa-차단-실험-코드-운영-db-경로-제거",
  "gitBranchName": "feature/app-1372-외부-ai-무보관-강제-openrouter-zdr-웹",
  "createdAt": "2026-10-22T12:03:46.278Z",
  "updatedAt": "2026-11-03T04:30:45.625Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T15:08:17.878Z",
  "startedAt": "2026-10-22T15:00:14.399Z",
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
      "id": "bcfa27fb-0bc1-4be1-8e0a-5c04b035f56a",
      "title": "[APP-1372] 외부 AI 무보관 강제와 웹 검색 내장 엔진 고정",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/284"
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
      "startedAt": "2026-10-22T12:03:46.278Z",
      "endedAt": "2026-10-22T15:00:14.427Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T15:00:14.427Z",
      "endedAt": "2026-10-22T15:08:17.916Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T15:08:17.916Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1385",
        "title": "처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거"
      },
      {
        "id": "APP-1376",
        "title": "차다인 님 문의 답변 발송"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1373",
        "title": "외부 사업자 계정 설정 확인 — OpenRouter · PostHog · GA4"
      },
      {
        "id": "APP-1481",
        "title": "무보관 조건 때문에 실시간 분석이 Azure로만 가고 콘텐츠 필터에 막힌 회의가 분석되지 않음"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1372",
  "uuid": "98712472-be91-4957-9e71-d272f2c1da81",
  "title": "외부 AI 무보관 강제 — OpenRouter ZDR · 웹 검색 Exa 차단 · 실험 코드 운영 DB 경로 제거",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:03:46.278Z",
  "updatedAt": "2026-11-03T04:30:45.625Z",
  "url": "https://linear.app/minswon/issue/APP-1372/외부-ai-무보관-강제-openrouter-zdr-웹-검색-exa-차단-실험-코드-운영-db-경로-제거"
}
```
