# APP-1548 — 민감정보를 가린 PostHog 세션 리플레이 도입

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1548/민감정보를-가린-posthog-세션-리플레이-도입)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

현재 웹은 PostHog 세션 리플레이를 꺼 두어 가입 이후 사용 흐름과 화면에서 막히는 지점을 재생할 수 없습니다. 회의 내용이 화면에 있어 입력값만 가리면 전사·요약·채팅·제목이 노출됩니다.

## 하는 것

- [ ] 기존 PostHog SDK에 세션 리플레이를 연결하고 입력·본문·속성·인증 URL·미디어가 원문으로 전송되지 않도록 브라우저에서 가립니다.
- [ ] 기존 분석 수집 거부와 내부 시험 제외를 유지하고 수집 거부 시 진행 중 녹화도 즉시 멈춥니다.
- [ ] 개인정보 처리방침의 화면 녹화 미사용 설명을 실제 수집·차단 범위와 보관 기준에 맞게 갱신합니다.
- [ ] 시작·중지·거부·민감정보 비전송 설정을 테스트하고 운영 프로젝트의 활성화 상태를 확인합니다.

## 안 하는 것

* 오디오·카메라 녹음, 회의 내용 수집, 네트워크 본문·헤더·콘솔 수집, AI 리플레이 분석과 유료 요금제 변경은 하지 않습니다.

## 완료 기준

- [ ] 공개 화면과 제품 화면의 이동·배치·클릭 흐름을 개인정보 원문 없이 재생할 수 있습니다.
- [ ] 초대·OAuth 인증 정보와 입력값·전사·요약·채팅·노트 제목·미디어가 스냅샷에 남지 않습니다.
- [ ] 수집 거부 전후 요청 차단과 개인정보 문구 정합성을 확인하고 미배포·운영 미수신 범위는 별도로 명시합니다.

사용자 요청으로 도입하며 기존 기능을 유지하는 운영 관측 기능이므로 우선순위 Medium입니다.
```

### Linear 댓글 원문

#### 댓글 49e04689-14e1-4257-993f-2c93f242c345

```json
{
  "id": "49e04689-14e1-4257-993f-2c93f242c345",
  "attachments": [],
  "createdAt": "2026-11-10T23:41:31.658Z",
  "updatedAt": "2026-11-10T23:41:31.623Z",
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
후속 원격 반영: APP-1549에서 반복 실패 테스트를 정리하고 전체 단위 3,628개·브라우저 332개, lint·typecheck·일반 빌드를 검증한 뒤 이 변경을 함께 origin/main에 push했습니다. 원격 main은 d418b271입니다.

운영 배포 완료와 실제 Replay snapshot 수신은 아직 검증하지 않았습니다. 녹화 개시 조건은 11/18 이후 + 서버 개인정보버전 2026-11-18 + 명시 동의로 유지하며 서버 동의 버전은 이번 push에서 바꾸지 않았습니다. 공고 실제 공개가 늦어지면 공고·시행 간 7일 기준에 맞춰 날짜를 다시 조정해야 합니다.
```

#### 댓글 542929e1-af54-4bad-947b-1c470460432b

```json
{
  "id": "542929e1-af54-4bad-947b-1c470460432b",
  "attachments": [],
  "createdAt": "2026-11-10T23:03:20.010Z",
  "updatedAt": "2026-11-10T23:03:19.954Z",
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
로컬 dev에 squash 병합했습니다. 운영 배포는 하지 않았습니다.

머지 커밋: eaa48cdc — [APP-1548] 민감정보를 가린 세션 리플레이와 동의 조건을 도입합니다

된 것
- 본문·입력·DOM 속성 마스킹, 미디어·인증 화면 제외, 수집 거부 즉시 중지와 다른 탭 반영을 구현했습니다.
- 새 개인정보 버전 명시 동의 및 시행일 이후에만 녹화합니다. 처리방침 공고·변경표와 기존 판 보존을 포함했습니다.
- 단위 테스트 3,575개, 빌드·타입 검사를 통과했습니다. 관련 45개 테스트도 재검증했습니다. 전체 E2E는 295개 통과·1개 제외·6개 실패였고, 실패한 6개는 --last-failed --workers=1 재실행에서 모두 통과했습니다. 병렬 실행 불안정 지점은 agent-panel.spec.ts:132, helpers-dialog-stability.ts:10, share-mail.spec.ts:19, smoke.spec.ts:1580·2166·2760입니다.
- 린트는 E2E가 생성·삭제하는 test-results 산출물 조회 ENOENT로 한 번 중단됐습니다. test-results와 playwright-report를 제외한 재실행은 오류 0·기존 경고 2개입니다.

안 된 것
- 푸시·배포, 운영 Replay 수신과 실제 스냅샷 마스킹 검증은 하지 않았습니다.
- 공고 배포 후 7일과 새 버전 동의가 필요합니다. 예정 시행일 2026-11-18 전에 공고 배포가 늦어지면 날짜를 함께 미뤄야 합니다. 서버 CONSENT_PRIVACY_VERSION은 변경하지 않았습니다.

설계와 달라진 것
- 없습니다.
```

#### 댓글 57381b03-af66-4784-81cd-c7e95b196af1

```json
{
  "id": "57381b03-af66-4784-81cd-c7e95b196af1",
  "attachments": [],
  "createdAt": "2026-11-10T22:40:06.906Z",
  "updatedAt": "2026-11-10T22:40:06.853Z",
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
구현과 로컬 검증을 완료했습니다. 별도 worktree의 feature/app-1548-session-replay-privacy 브랜치에 두었으며 커밋·푸시·배포하지 않았습니다.

- PostHog 녹화 허용은 서버에서 이미 켜져 있고 리플레이 보관은 30일입니다. 클라이언트의 기존 차단을 수동 시작 gate로 바꿨습니다.
- 텍스트·모든 입력·DOM 속성을 브라우저에서 가리고 이미지·미디어·캔버스·인증 화면·JSON-LD·네트워크 본문/헤더·콘솔은 제외합니다.
- 11/18 시행일과 서버 PRIVACY 현재버전 2026-11-18의 명시적 동의가 모두 맞아야 녹화합니다. 익명·옛버전·조회 실패·수집 거부에서는 녹화하지 않습니다. 거부 시 즉시 중지하고 새 snapshot을 폐기하며 다른 탭의 선택도 반영합니다.
- 처리방침 한·영, 11/3 이전 판 보존, 서비스 화면 공고와 변경 전후 표를 함께 추가했습니다.
- 전체 단위 테스트 299파일·3575개 통과, typecheck/build 통과, lint 오류0(기존 경고2). 실제 프로덕션 Replay 수신/마스킹은 배포·시행 전이므로 아직 검증하지 않았습니다.

배포 순서는 docs/superpowers/plans/2026-11-11-APP-1548-민감정보를-가린-posthog-세션-리플레이-도입.md에 정리했습니다. 공고를 선배포한 뒤 11/18에 서버 CONSENT_PRIVACY_VERSION을 맞춰야 합니다. 실제 공고가 늦어지면 시행일과 녹화 gate도 함께 미뤄야 합니다. 서버 운영 환경변수는 이 작업에서 변경하지 않았습니다.
```

#### 댓글 90b059be-29f5-40ec-8b99-db4eabf73b53

```json
{
  "id": "90b059be-29f5-40ec-8b99-db4eabf73b53",
  "attachments": [],
  "createdAt": "2026-11-10T22:22:54.095Z",
  "updatedAt": "2026-11-10T22:22:54.067Z",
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
기존 PostHog 초기화와 개인정보 처리방침을 함께 확인했습니다. 먼저 전체 본문·입력·속성을 가리는 녹화 설정과 인증·미디어 제외를 적용하고, 수집 거부 시 진행 중 녹화가 멈추는지 검증하겠습니다. 다른 분석 이벤트·기능 플래그·광고 전환 설정은 유지합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1548",
  "uuid": "631c9cbc-34c6-4c02-82b7-b918ad8ad695",
  "title": "민감정보를 가린 PostHog 세션 리플레이 도입",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1548/민감정보를-가린-posthog-세션-리플레이-도입",
  "gitBranchName": "feature/app-1548-민감정보를-가린-posthog-세션",
  "createdAt": "2026-11-10T22:22:36.092Z",
  "updatedAt": "2026-11-11T00:50:09.828Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T23:03:21.578Z",
  "startedAt": "2026-11-10T22:22:36.164Z",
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
    "Feature"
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
      "startedAt": "2026-11-10T22:22:36.092Z",
      "endedAt": "2026-11-10T23:03:21.647Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T23:03:21.647Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1550",
        "title": "처리방침 공고 배너 제거"
      },
      {
        "id": "APP-1549",
        "title": "웹 테스트 전수 점검과 중복·불안정 검사 정리"
      }
    ],
    "duplicateOf": null
  }
}
```
