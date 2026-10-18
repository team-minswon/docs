# APP-1014 — 데스크톱 앱에서 메인 창이 잠깐만 멈춰도 녹음이 끊깁니다

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1014/데스크톱-앱에서-메인-창이-잠깐만-멈춰도-녹음이-끊깁니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

데스크톱 앱(Electron)은 소리를 별도 캡처 창에서 받아 100ms 조각마다 메인 창(웹)으로 넘기고 확인 응답을 기다립니다. 확인을 기다리는 조각 1개와 대기열 1칸만 허용해서, 웹 메인 스레드가 약 200ms 이상 멈추면 다음 조각에서 `DESKTOP_AUDIO_BACKPRESSURE` 로 캡처를 멈추고 웹이 녹음을 정상 종료(`stop`)합니다. 사용자는 녹음을 다시 눌러야 합니다. 브라우저는 AudioWorklet 포트가 조각을 쌓아 두므로 같은 멈춤에도 끊기지 않습니다.

운영(10-05\~10-08) 근거: 데스크톱 세션 길이 중앙값 184초(브라우저 1,396초), 같은 노트를 120초 안에 다시 시작한 횟수 시간당 2.7회(브라우저 0.4회). 서버에는 모두 `cause=stop` 으로만 남아 사용자가 멈춘 것과 구별되지 않습니다.

## 하는 것

- [ ] `apps/desktop/renderer/capture.ts`: 대기열 1칸을 몇 초 분량의 제한 있는 대기열로 바꿉니다. 한도를 넘을 때만 실패합니다.
- [ ] `apps/desktop/src/capture-protocol.ts`·`capture-host.ts`: 전달 속도 검사의 여유를 대기열 한도와 맞추고, 기준을 첫 도착 시각이 아닌 실제 캡처 시각으로 바꿉니다.
- [ ] `components/transcription/recording-provider.tsx`: 캡처 오류 코드를 버리지 않고 남깁니다(사용자 중지와 구별).

## 안 하는 것

* 서버의 종료 원인 기록 방식.
* 데스크톱 앱 배포 채널·서명.

## 완료 기준

- [ ] 메인 창을 300ms 막아도(`while(performance.now()-t<300){}`) 녹음이 끊기지 않습니다(단위 시험으로 대기열·속도 검사 경계 고정).
- [ ] 대기열 한도를 넘는 긴 멈춤에서는 오류 코드와 함께 끝나고 그 코드가 남습니다.
- [ ] 운영 배포 뒤 데스크톱 세션의 짧은 재시작 비율을 다시 잽니다.

---

* 선행: 없음 (같은 web 저장소의 <issue id="22ee000d-d7e4-43b5-b12a-c48efe62c5f7" href="https://linear.app/minswon/issue/APP-1013/에이전트-채팅의-생각-과정이-단계마다-한-줄씩-길게-쌓이고-라벨이-두-번-찍힙니다">APP-1013</issue> 다음에 dev 에 합칩니다)
```

### Linear 댓글 원문

#### 댓글 0a138082-320a-4f72-85a0-a8381ec08694

```json
{
  "id": "0a138082-320a-4f72-85a0-a8381ec08694",
  "attachments": [],
  "createdAt": "2026-10-08T09:28:00.064Z",
  "updatedAt": "2026-10-08T09:27:59.941Z",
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
완료로 옮깁니다.

**된 것**
- 코드: web dev·main `c39378b`(수정)·`4266c27`(0.1.0-beta.2), 운영 web 반영(Vercel).
- 설치 파일: Build HeyMoa Desktop 세 플랫폼 성공, Mac arm64 체크섬 검증. 개발자 Mac 의 HeyMoa 가 beta.2 로 실행 중입니다(10-08 18:24 재시작 확인).

**안 된 것**
- `team-minswon/homebrew-tap` 공개 게시: release.md 관문상 `minswon-official` 계정으로 사람이 브라우저에서 합니다. 다른 사용자는 게시 전까지 beta.1 입니다.
- 데스크톱 짧은 재시작 비율 재측정: 사용 데이터가 쌓인 뒤.

**설계와 달라진 것**
- 없습니다.
```

#### 댓글 9cfbbd00-06d0-4d54-84be-da7d228bc8c0

```json
{
  "id": "9cfbbd00-06d0-4d54-84be-da7d228bc8c0",
  "attachments": [],
  "createdAt": "2026-10-08T08:49:44.946Z",
  "updatedAt": "2026-10-08T08:49:44.926Z",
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
배포 상태
- web 쪽(오류 코드 보존, `recording-provider.tsx`·`lib/desktop/capture.ts`): main `c39378b` 로 운영 반영(Vercel).
- 설치 앱 쪽(대기열 3초·속도 검사 캡처 시각 기준): 버전 `0.1.0-beta.2`(`4266c27`)로 [Build HeyMoa Desktop run](https://github.com/team-minswon/heymoa-web/actions/runs/37751659103) 세 플랫폼 성공. Mac arm64 DMG·ZIP 체크섬 검증 OK.
- 개발자 Mac 의 `/Applications/HeyMoa.app` 을 beta.2 로 교체해 두었습니다(앱 재시작 뒤 적용).
- 남은 것: `team-minswon/homebrew-tap` 공개 게시(사용자 계정 `minswon-official` 필요, release.md 관문), 배포 뒤 데스크톱 짧은 재시작 비율 재측정.
```

#### 댓글 a3144d75-2433-4884-ab5e-abf4b3e238f6

```json
{
  "id": "a3144d75-2433-4884-ab5e-abf4b3e238f6",
  "attachments": [],
  "createdAt": "2026-10-08T08:40:21.274Z",
  "updatedAt": "2026-10-08T08:40:21.243Z",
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
## 구현 (dev `c39378b`)

**바뀐 것**
- `apps/desktop/src/capture-protocol.ts`: 한도 상수 `CAPTURE_BACKLOG_MS = 3000` 를 새로 두었습니다. 3초는 100ms 조각 30개, 약 96KB입니다. 장기 작업이나 GC 멈춤은 수백 ms 수준이고 3초 넘게 응답이 없으면 창이 멈춘 것으로 봅니다. 이 상수 하나로 다음 세 가지를 맞췄습니다.
  - 호스트 확인 응답 시한(`CAPTURE_ACK_TIMEOUT_MS`, 2초에서 3초로)
  - 전달 속도 검사 여유
  - 정지 drain 시한
- 같은 파일의 새 `PcmSender`: 조각 1개를 보내 놓고 나머지를 3초 한도의 대기열에 둡니다. 한도를 넘을 때만 `DESKTOP_AUDIO_BACKPRESSURE` 로 끝납니다. drain 은 확인 응답이 3초 동안 하나도 없을 때만 실패합니다.
- `apps/desktop/renderer/capture.ts`: 1칸 대기열 대신 `PcmSender` 를 씁니다.
- `apps/desktop/src/capture-host.ts`: 속도 검사 기준을 바꿨습니다.
  - 이전: 첫 도착 시각부터 누적 샘플 수를 셌습니다.
  - 지금: 조각 끝의 `captureSamples` 가 `(now - start() 시각)×16 + 3초분` 을 넘으면 거절합니다. `captureSamples` 는 `start()` 뒤에 만들어지는 AudioContext 의 프레임 시계입니다.
  - 기준 시각은 main 프로세스가 가진 `start()` 시각입니다. 렌더러가 보낸 값만 믿지 않기 위해서입니다.
  - `start()` 전에 들어온 PCM 은 거절합니다.
- 오류 코드 보존
  - `recording-provider.tsx`: `onCaptureError(code)` 를 콘솔(`[transcription] capture_error {noteId, code}`)과 토스트 설명(`오류 코드: …`)에 남깁니다.
  - `lib/desktop/capture.ts`: `endCapture` 가 거절될 때 Electron 이 감싼 메시지에서 코드를 꺼냅니다. 이전에는 `AUDIO_CAPTURE_FAILED` 로 덮었습니다.

**시험** (먼저 쓰고 실패를 확인한 뒤 고쳤습니다)
- 대기열: 확인 응답 없이 300ms가 지나도 넘치지 않고 순서대로 비워집니다. 30개까지는 받고 31번째에서 넘칩니다.
- drain: 확인 응답이 계속 오면 3초가 넘어도 기다리고, 응답 없이 3초가 지나면 실패합니다.
- 호스트
  - 첫 조각이 500ms 늦게 도착한 뒤 따라잡아도 통과합니다.
  - 확인 응답이 300ms 늦어도 끊기지 않습니다.
  - 캡처 시계가 벽시계보다 한도 넘게 앞서면 실패합니다.
  - `start` 전 PCM 은 거절합니다.
  - 확인 응답 시한은 2999ms에서 멀쩡하고 3000ms에 실패합니다.
- web: 오류 코드를 로그와 토스트에 남기는지, `endCapture` 의 감싼 오류에서 코드를 보존하는지 확인합니다.
- 결과: desktop 117개, vitest 2116개, lint·typecheck·prettier(바뀐 파일) 모두 통과했습니다.

**codex 적대 검토**
- 받아들임 (P2) drain 이 대기열 전체에 고정 3초를 걸어, 확인 응답이 이어지는데도 꼬리 조각을 잃었습니다. 진행 기준 시한으로 고쳤습니다.
- 받아들임 (P2) `lib/desktop/capture.ts:118` 이 정지 중 거절을 `AUDIO_CAPTURE_FAILED` 로 덮어 코드가 사라졌습니다. 코드를 꺼내 쓰도록 고쳤습니다.
- 거절한 지적은 없습니다. codex 가 실환경(Electron 메모리, 재연결 경합)에서 확인하지 못했다고 적은 부분은 추정이라 별도 조치를 하지 않았습니다.

**안 바뀐 것**
- 서버 계약, 그리고 서버가 남기는 `cause=stop` 기록은 그대로입니다. 구별은 클라이언트 콘솔과 토스트에서만 됩니다.
- 브라우저 녹음 경로는 바꾸지 않았습니다.
- main 에는 아직 push 하지 않았습니다.

## 출시 경로
- **web 쪽**(`recording-provider.tsx`, `lib/desktop/capture.ts`, `log.ts`): 데스크톱 앱은 `https://heymoa.app` 을 띄우는 원격 웹 셸입니다. 그래서 main push 뒤 Vercel 배포로 바로 반영됩니다.
- **대기열과 속도 검사 수정**(`capture.ts` 렌더러, `capture-host`, `capture-protocol`): app.asar 에 묶여 있어 **새 데스크톱 설치 파일이 나와야** 사용자에게 갑니다. 자동 업데이트가 없어서 사용자가 직접 다시 설치해야 합니다.
- 출시 절차(`apps/desktop/docs/release.md`)
  1. `apps/desktop/package.json` 버전을 올립니다(현재 `0.1.0-beta.1`, 이미 공개됨).
  2. main(또는 dev)에서 Actions 「Build HeyMoa Desktop」을 수동으로 실행합니다.
  3. 세 job 의 산출물을 내려받아 `node apps/desktop/scripts/checksums.mjs <dir>` 로 SHA256SUMS 를 다시 만들고 검증합니다.
  4. 브라우저에서 `minswon-official` 계정으로 `team-minswon/homebrew-tap` 에 `desktop-vX` pre-release 를 게시합니다.
  5. `release-manifest.mjs` 로 downloads.json 을, `update-cask.mjs` 로 cask 를 만듭니다.
- 서명과 공증은 지금 없습니다(unsigned beta). 자격 증명이 필요한 단계는 게시 계정뿐입니다.
- 완료 기준 중 「배포 뒤 짧은 재시작 비율 재측정」은 새 설치 파일을 배포한 뒤에야 할 수 있습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1014",
  "uuid": "5aea5971-f180-49be-8404-aaf90a698f62",
  "title": "데스크톱 앱에서 메인 창이 잠깐만 멈춰도 녹음이 끊깁니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1014/데스크톱-앱에서-메인-창이-잠깐만-멈춰도-녹음이-끊깁니다",
  "gitBranchName": "feature/app-1014-데스크톱-앱에서-메인-창이-잠깐만-멈춰도-녹음이",
  "createdAt": "2026-10-08T08:10:20.786Z",
  "updatedAt": "2026-10-09T02:29:32.789Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T09:28:01.944Z",
  "startedAt": "2026-10-08T08:10:20.904Z",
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
      "startedAt": "2026-10-08T08:10:20.786Z",
      "endedAt": "2026-10-08T09:28:01.963Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T09:28:01.963Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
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
