# APP-1602 — 오디오 미터 50ms 경계 검사가 실제 시계 소수값에 따라 실패합니다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1602/오디오-미터-50ms-경계-검사가-실제-시계-소수값에-따라-실패합니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="ae35fd53-3f08-4cc3-8e9a-80d2e27d11f0" label="APP-1601" href="https://linear.app/minswon/issue/APP-1601/데스크톱-공개-가이드가-예전-팝업과-자동-업데이트-기본값을-안내합니다" /> 검증 중 변경하지 않은 lib/transcription/audio-inputs.test.ts의 50ms 경계 검사가 전체·단독 실행에서 실패했습니다. [performance.now](<http://performance.now>)()의 소수값에 50을 더한 뒤 뺄 때 부동소수점 오차로 50보다 작아질 수 있습니다. 실제 프레임 시간에 의존하는 테스트 기준 시각을 정수로 고정해 경계 조건을 정확히 검사합니다. 사용자 녹음 코드 결함으로 판정하지 않으며 우선순위는 검증 안정화 Medium입니다.

## 하는 것

- [X] 미터 재사용 테스트의 기준 시각을 정수로 고정합니다.
- [X] 10ms에서는 분석하지 않고 50ms에서 재분석하는 기존 기대값을 유지합니다.

## 안 하는 것

* 녹음·미터 구현이나 주기를 바꾸지 않습니다.

## 완료 기준

- [X] 단독 테스트와 전체 단위 검사, 저장소 필수 게이트가 통과합니다.
- [X] <issue id="ae35fd53-3f08-4cc3-8e9a-80d2e27d11f0" label="APP-1601" href="https://linear.app/minswon/issue/APP-1601/%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%EA%B3%B5%EA%B0%9C-%EA%B0%80%EC%9D%B4%EB%93%9C%EA%B0%80-%EC%98%88%EC%A0%84-%ED%8C%9D%EC%97%85%EA%B3%BC-%EC%9E%90%EB%8F%99-%EC%97%85%EB%8D%B0%EC%9D%B4%ED%8A%B8-%EA%B8%B0%EB%B3%B8%EA%B0%92%EC%9D%84-%EC%95%88%EB%82%B4%ED%95%A9%EB%8B%88%EB%8B%A4" />과 별도 커밋으로 통합합니다.

관련: <issue id="ae35fd53-3f08-4cc3-8e9a-80d2e27d11f0" label="APP-1601" href="https://linear.app/minswon/issue/APP-1601/데스크톱-공개-가이드가-예전-팝업과-자동-업데이트-기본값을-안내합니다" />
```

### Linear 댓글 원문

#### 댓글 54b016ea-9759-4d0e-8afc-79aa67dda80c

```json
{
  "id": "54b016ea-9759-4d0e-8afc-79aa67dda80c",
  "attachments": [],
  "createdAt": "2026-11-12T08:15:55.783Z",
  "updatedAt": "2026-11-12T08:47:26.845Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
머지: https://github.com/team-minswon/heymoa-web/commit/794dc0f

**된 것**
미터 테스트 기준 시각에 Math.ceil을 적용해 정확한 50ms 차이를 검사합니다. 10ms 건너뛰기·버퍼 재사용 기대값은 그대로입니다. 단독 4개, 전체 단위 301파일·3,671개, 타입 검사·린트(기존 경고 2개)·빌드와 브라우저 307개·인증 11개·OAuth 27개를 통과했습니다.

**안 된 것**
사용자 요청에 따라 2026-11-12 운영 배포까지 완료했습니다. 아래 배포 확인을 참고하세요. 녹음 구현은 변경하지 않았으며 실제 하드웨어 녹음 검증은 이번 테스트 안정화 범위가 아닙니다.

**설계와 달라진 것**
없습니다.

운영 반영: 사용자 요청으로 origin/main에 push한 0b6d2875 배포가 READY입니다. 테스트 파일만 바뀌었고 녹음 구현은 그대로입니다. APP-1601·APP-1603 완료 댓글에 한·영 운영 확인 근거를 남겼습니다.
```

#### 댓글 33ea7211-eac1-40a0-91eb-3e2e0d0e4369

```json
{
  "id": "33ea7211-eac1-40a0-91eb-3e2e0d0e4369",
  "attachments": [],
  "createdAt": "2026-11-12T08:04:56.604Z",
  "updatedAt": "2026-11-12T08:04:56.569Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
실패한 미터 테스트와 실제 간격 판정을 대조했습니다.
실제 시계 대신 정수 프레임 시각을 써서 정확한 50ms 경계를 검사합니다.
녹음 구현과 기대 호출 횟수는 유지하며, 단독·전체 검증 후 SEO 안내 수정과 별도 커밋으로 통합합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1602",
  "uuid": "9a47a8ce-4442-4ee4-9e0e-5395358c6c8f",
  "title": "오디오 미터 50ms 경계 검사가 실제 시계 소수값에 따라 실패합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1602/오디오-미터-50ms-경계-검사가-실제-시계-소수값에-따라-실패합니다",
  "gitBranchName": "feature/app-1602-오디오-미터-50ms-경계-검사가-실제-시계",
  "createdAt": "2026-11-12T08:04:32.736Z",
  "updatedAt": "2026-11-12T08:47:26.845Z",
  "archivedAt": null,
  "completedAt": "2026-11-12T08:15:54.284Z",
  "startedAt": "2026-11-12T08:04:32.975Z",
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
    "Bug"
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
      "startedAt": "2026-11-12T08:04:32.736Z",
      "endedAt": "2026-11-12T08:15:54.307Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-12T08:15:54.307Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1603",
        "title": "모바일 사용 가이드의 상단 버튼과 설치 탭이 화면 밖으로 넘칩니다"
      },
      {
        "id": "APP-1601",
        "title": "데스크톱 공개 가이드가 예전 팝업과 자동 업데이트 기본값을 안내합니다"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1602",
  "uuid": "9a47a8ce-4442-4ee4-9e0e-5395358c6c8f",
  "title": "오디오 미터 50ms 경계 검사가 실제 시계 소수값에 따라 실패합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-12T08:04:32.736Z",
  "updatedAt": "2026-11-12T08:47:26.845Z",
  "url": "https://linear.app/minswon/issue/APP-1602/오디오-미터-50ms-경계-검사가-실제-시계-소수값에-따라-실패합니다"
}
```
