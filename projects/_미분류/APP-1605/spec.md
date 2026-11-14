# APP-1605 — 시험 출력의 경고에 가려 하이드레이션 오류와 버튼 속성 누락이 보이지 않습니다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1605/시험-출력의-경고에-가려-하이드레이션-오류와-버튼-속성-누락이-보이지-않습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`pnpm test:run` 을 돌리면 jsdom 이 구현하지 않은 기능 경고가 58건 찍히고, React 의 act 환경 표시가 꺼져 있어 106건이 더 숨어 있습니다. 경고가 늘 나오다 보니 그 속의 진짜 결함이 보이지 않았습니다. 구독 해지 안내 화면은 `<p>` 안에 `<div>` 를 넣어 하이드레이션 오류를 내고, 데스크톱 앱 안내와 업데이트 설정의 링크 버튼 둘은 Base UI 가 요구하는 속성이 빠져 있습니다. 이 작업이 끝나면 시험 출력이 조용해져 새 경고가 곧 새 문제라는 신호가 됩니다.

경고를 낸 시험 자체는 모두 제 역할을 합니다(다른 시험과 겹치지 않고, 제품이 바뀌면 실패합니다). 예외는 아래에 적은 한 건입니다. 우선순위는 Medium 으로 둡니다. 사용자에게 보이는 깨짐은 확인되지 않았고, 시험 신호를 되찾는 정리이기 때문입니다.

## 하는 것

- [ ] 제품: `components/notification/unsubscribe-landing.tsx` 의 `<p>` 안 `Skeleton`(div)을 유효한 중첩으로 바꿉니다
- [ ] 제품: `components/workspace/desktop-app-promo.tsx` · `components/settings/desktop-update-settings.tsx` 의 `Button render={<a>}` 에 `nativeButton={false}` 를 답니다(저장소의 다른 세 곳과 같게)
- [ ] 시험 설정: act 환경 표시를 켭니다(`IS_REACT_ACT_ENVIRONMENT`). 세 파일이 `act` 를 `react` 에서 바로 가져와 RTL 이 켜 주지 못합니다
- [ ] 시험 설정: jsdom 이 구현하지 않은 `HTMLMediaElement.prototype.pause` · `window.scrollTo` · 링크 클릭의 문서 이동을 setup 에서 받습니다
- [ ] 시험 목·고정값: `personal-chat.test.tsx` 의 `queryFn` 없는 조회, `recording-provider.test.tsx` 의 undefined 응답, `note-panel.test.tsx` 고정값의 `participantId` 누락을 고칩니다
- [ ] `chat-thread.test.tsx` 의 「turn_started·stream_resync는 DOM을 하나도 안 늘린다」를 지웁니다. 두 이벤트는 계약(`asyncapi.yml`)에서 사라졌고, 「모르는 이벤트는 상태를 안 바꾼다」는 `stream-protocol.test.ts` 가 지킵니다
- [ ] lint 경고 둘(`chain-of-thought.tsx` 의 의존 목록 없는 `useLayoutEffect`, `note-archive.tsx` 의 `useVirtualizer`)에 이유를 단 예외 주석을 답니다

## 안 하는 것

* `chain-of-thought.tsx` 에 lint 가 권하는 `[tail, overflow]` 의존 목록을 넣지 않습니다. 줄이 늘어도 다시 재지 않아 바닥 따라가기가 깨집니다
* 실패 경로를 일부러 시험하는 출력(`Error: boom`, `ApiError: x`)과 제품의 진단 로그(`[transcription]`)는 그대로 둡니다
* vitest `globals` 를 켜는 방식으로 풀지 않습니다. 전역 이름이 시험 파일에 섞입니다
* 결제(PRO-75) 브랜치의 파일은 건드리지 않습니다

## 완료 기준

- [ ] `pnpm test:run` 출력에 `HTMLMediaElement's pause()` · `Window's scrollTo()` · `navigation to another Document` 가 0건입니다
- [ ] act 환경 경고가 0건이고, 표시를 켠 뒤 새로 드러나는 「act 로 감싸지 않은 갱신」 경고도 0건입니다
- [ ] `No queryFn was passed` · `Query data cannot be undefined` · 목록 key 경고가 0건입니다
- [ ] `pnpm lint` 경고가 0건입니다
- [ ] 구독 해지 안내 화면의 브라우저 콘솔에 하이드레이션 오류가 없고, 두 링크 버튼에서 Base UI 경고가 나오지 않습니다
- [ ] 시험은 지운 1건만 줄고 모두 통과하며, typecheck · build · e2e 가 통과합니다

---

* 선행: 없음
* 후속: 없음
```

### Linear 댓글 원문

#### 댓글 ba86dcce-d8f5-4b4b-9624-b5665e25ea39

```json
{
  "id": "ba86dcce-d8f5-4b4b-9624-b5665e25ea39",
  "attachments": [],
  "createdAt": "2026-11-12T14:30:39.805Z",
  "updatedAt": "2026-11-12T14:30:39.781Z",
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
로컬 dev 에 squash 로 합쳤습니다(`7e528d9a`). push 는 하지 않았고 운영에는 나가지 않았습니다.

**된 것**
- 수신 거부 화면의 하이드레이션 오류(`<p>` 안의 div)를 고쳤습니다.
- 링크를 `Button render={<a>}` 로 그리던 두 자리를 새 `AnchorButton` 으로 바꿨습니다. verbose 출력의 `nativeButton` 경고가 2건에서 0건이 됐고, 두 갈래(녹음 중 비활성 버튼 / 평소 링크)의 안쪽 구조가 같은지 시험이 지킵니다.
- 시험 출력: `pause()` 47 · `scrollTo()` 5 · 문서 이동 4건이 0건, `No queryFn was passed` 801건 · `Query data cannot be undefined` 21건 · 목록 key 1건이 0건이 됐습니다.
- 계약에서 사라진 이벤트를 다시 확인하던 시험 하나를 지웠습니다. lint 경고는 2건에서 0건입니다.
- 검증: vitest 301파일 3,670건(지운 1건만 줄어듦), typecheck, build, e2e 308건 통과. e2e 1건(`notification-modal.spec.ts:257`)은 전체 실행에서 실패했고 그 파일만 워커 하나로 돌리면 19건 모두 통과합니다. 부하 때 흔들리는 시험입니다.

**안 된 것**
- act 환경 표시(`IS_REACT_ACT_ENVIRONMENT`)는 켜지 않았습니다. 켜면 「act 로 감싸지 않은 갱신」이 591건(시험 186개, 파일 29개) 드러납니다. 그중 약 185건은 Base UI `ScrollAreaViewport` 가 마운트 때 마이크로태스크로 상태를 바꿔서 나고, 시험을 하나씩 비동기로 바꿔야 없어집니다. 일부만 켜면 기본 출력이 지금보다 시끄러워져 전부 되돌렸습니다. 숨은 106건은 그대로입니다.
- 두 링크 버튼의 폭이 실제로 같은지는 브라우저에서 px 로 재지 않았습니다.

**설계와 달라진 것**
- 이슈는 `nativeButton={false}` 를 달라고 했지만 달지 않았습니다. Base UI 가 그 값을 받으면 앵커에 `role="button"` 을 붙여 링크가 링크로 읽히지 않습니다(`components/ui/button.tsx` 의 `LinkButton` 주석이 같은 이유로 금지). 대신 primitive 를 거치지 않는 `AnchorButton` 을 더했습니다.
- 완료 기준의 「act 환경 경고 0건」은 위 이유로 이 이슈에서 뺐습니다.
```

#### 댓글 70bc0ef6-4e61-4a48-9363-8aba8bdf0b43

```json
{
  "id": "70bc0ef6-4e61-4a48-9363-8aba8bdf0b43",
  "attachments": [],
  "createdAt": "2026-11-12T13:55:32.582Z",
  "updatedAt": "2026-11-12T13:55:32.544Z",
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
착수했습니다. 읽기 전용 점검에서 원인을 이미 갈라 두어, 그 목록대로 고칩니다.

- 먼저 dev 에서 전체 시험을 돌려 경고별 건수를 다시 셉니다. 점검은 결제 브랜치에서 했기 때문에 줄 번호와 건수가 다를 수 있습니다.
- 제품 결함 셋(구독 해지 안내의 `<p>` 안 div, 링크 버튼 `nativeButton` 누락 둘)을 한 커밋으로, 시험 설정·목·lint 정리를 다른 커밋으로 나눕니다.
- act 환경 표시를 켠 뒤 새로 드러나는 경고는 끄지 않고 그 시험을 고칩니다.
- 브랜치는 `feature/app-1605-test-warnings`(`.worktrees/app-1605`)이고, 고친 뒤 깨끗한 상태에서 전체 게이트(시험·lint·typecheck·build·e2e)를 다시 돌립니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1605",
  "uuid": "76f3bfc4-9e52-4e5d-adf3-981d97b1eaa6",
  "title": "시험 출력의 경고에 가려 하이드레이션 오류와 버튼 속성 누락이 보이지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1605/시험-출력의-경고에-가려-하이드레이션-오류와-버튼-속성-누락이-보이지-않습니다",
  "gitBranchName": "feature/app-1605-시험-출력의-경고에-가려-하이드레이션",
  "createdAt": "2026-11-12T13:53:53.116Z",
  "updatedAt": "2026-11-14T05:19:09.285Z",
  "archivedAt": null,
  "completedAt": "2026-11-12T14:30:29.683Z",
  "startedAt": "2026-11-12T13:53:53.186Z",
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
      "startedAt": "2026-11-12T13:53:53.116Z",
      "endedAt": "2026-11-12T14:30:29.989Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-12T14:30:29.989Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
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
        "id": "APP-1600",
        "title": "나이스페이 연결 — 우리 화면에서 카드 정보를 받아 정기결제용 키 발급 · 승인 · 조회 · 취소"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1605",
  "uuid": "76f3bfc4-9e52-4e5d-adf3-981d97b1eaa6",
  "title": "시험 출력의 경고에 가려 하이드레이션 오류와 버튼 속성 누락이 보이지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-12T13:53:53.116Z",
  "updatedAt": "2026-11-14T05:19:09.285Z",
  "url": "https://linear.app/minswon/issue/APP-1605/시험-출력의-경고에-가려-하이드레이션-오류와-버튼-속성-누락이-보이지-않습니다"
}
```
