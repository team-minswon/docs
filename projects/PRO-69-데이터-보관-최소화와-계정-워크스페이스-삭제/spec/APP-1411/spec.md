# APP-1411 — 사용 가이드 이미지·영상을 최근 화면에 맞게 다시 찍고 흐름 클립 추가

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1411](https://linear.app/minswon/issue/APP-1411/사용-가이드-이미지영상을-최근-화면에-맞게-다시-찍고-흐름-클립-추가). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

최근 화면 변경(녹음 독 ⏸ 아이콘·툴팁, 「일시정지됨」 칩, 일시정지 직후 종료 안내, 타임라인 첫 항목 안내, 알림 모달·알림 설정, 계정·워크스페이스 삭제, 노트 화면 알림 벨 제거 등)으로 `/help`(ko·en)의 이미지·클립 일부가 지금 화면과 다르다. `recording/dock.webp` 는 옛 ■ 버튼이 찍혀 있다.

## 할 일

* `pnpm help:shots` 가 페이지 로드 대기 시간 초과로 실패하던 원인을 고쳐 스크립트로 다시 찍는다(손 캡처 없음).
* 낡은 이미지·클립 재생성, 흐름이 있는 곳(일시정지 → 종료 안내, 계정 삭제, 알림 설정)은 짧은 무음 클립 추가.
* 본문은 이미지와 어긋나는 문장만 ko·en 같이 고친다.

## 완료 조건

* test:run·lint·typecheck·build·help e2e 통과
* 이미지 webp, 클립 기존 형식·용량 수준, 목 데이터만 사용
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1411",
  "uuid": "f214a173-70f8-49db-891e-0f0eccfd42ed",
  "title": "사용 가이드 이미지·영상을 최근 화면에 맞게 다시 찍고 흐름 클립 추가",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1411/사용-가이드-이미지영상을-최근-화면에-맞게-다시-찍고-흐름-클립-추가",
  "gitBranchName": "feature/app-1411-사용-가이드-이미지영상을-최근-화면에-맞게-다시-찍고",
  "createdAt": "2026-10-23T05:41:34.170Z",
  "updatedAt": "2026-10-23T06:03:31.507Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T06:03:31.454Z",
  "startedAt": "2026-10-23T05:41:34.235Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-23T05:41:34.170Z",
      "endedAt": "2026-10-23T06:03:31.496Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T06:03:31.496Z",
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
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1335",
        "title": "web 이벤트 스트림 provider — 힌트별 쿼리 무효화 · 숨은 탭 모으기 · 폴링 복귀"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-77",
    "uuid": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
    "name": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-69-데이터-보관-최소화와-계정워크스페이스-삭제-99a804703f9e"
  }
}
```


### 댓글



#### 8d01fcf3-9794-4873-bbff-a79e4b3f181c


```json
{
  "id": "8d01fcf3-9794-4873-bbff-a79e4b3f181c",
  "attachments": [],
  "createdAt": "2026-10-23T06:03:26.322Z",
  "updatedAt": "2026-10-23T06:03:26.248Z",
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
완료 — web dev squash `da9852bb` → `origin/main` push, Vercel success.

- 원인: `help:shots` 가 `waitUntil: "networkidle"` 로 기다렸는데 앱이 이벤트 스트림 `/v1/events`(APP-1335)를 늘 열어 둬 idle 이 오지 않음 → `domcontentloaded` + MSW 컨트롤러 + 폰트 준비 대기로 바꿈(clips.mjs 와 같은 방식)
- 정지 이미지 12장 재생성(1440 폭 기준), 기존 클립 10개 재녹화, 새 클립 3개(`pause-end-nudge`·`notification-settings`·`account-delete`)
- 가이드 목 프리셋 알림 2건 추가(검토할 결과 준비·문의 답변)
- ko·en 본문: 클립 3곳, alt 2곳
- 게이트: test:run·lint·typecheck·build 통과, help e2e 4개 파일 통과(`help-search.spec.ts:46` 은 병렬에서만 한 번 깨지고 단독 `--workers=1` 23/23 통과)
```
