# APP-1309 — 메일 유입 web 사건과 개인정보 처리방침 개정 초안

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1309](https://linear.app/minswon/issue/APP-1309/메일-유입-web-사건과-개인정보-처리방침-개정-초안). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

web 사건은 `AnalyticsEvent` 타입에 등록한 이름만 `track()`으로 보낼 수 있다. `note_opened`는 노트 목록의 행을 눌렀을 때만 나가서 메일·알림으로 노트 주소를 직접 여는 경로는 세지 못한다. 개인정보 처리방침은 수집 항목과 이메일 사용 목적을 열거해 적고 있고, 서비스 알림·메일에 회의 제목이 들어가며 발송된 메일은 회수할 수 없다는 점이 지금 문구에 없다. 이 이슈는 메일 유입 계측의 이름과 속성을 등록하고 처리방침 개정 항목을 확정한다. 알림 화면의 사건은 트랙 B의 I32가, 타임라인 안내의 사건은 I26이 각자 등록한다.

## 하는 것

- [ ] 기존 `note_opened`의 속성에 `source`(`list`, `notification`, `mail`)를 더한다. 새 사건은 PostHog로만 보낸다(GA4는 유입·광고 전환 네 가지만 유지). 속성은 종류·개수·`workspace_id`뿐이고 노트 id·이메일·이름·제목은 싣지 않는다
- [ ] docs의 사건 목록(`analytics-and-search.md` 3절)을 같은 흐름에서 갱신한다
- [ ] 개인정보 처리방침(`messages/ko/legal.json`·`messages/en/legal.json`)을 확인하고 **개정 초안**을 만든다: 5조의 서버 사건 예시가 새 서버 사건(리마인더 발송, 자동 종료, 안내 메일, 메일 건너뜀, 수신거부)을 포괄하는지, 이메일 사용 목적에 서비스 알림 메일이 필요한지, AWS(SES) 수탁과 보존, **서비스 알림·메일에 회의 제목이 들어간다는 점, 발송된 메일은 회수할 수 없다는 점, 알림 이력은 계정 삭제 때까지 보관된다는 점**을 개정 항목에 명시한다. 사용자 확인을 받는다(법률 판단은 이 프로젝트의 범위 밖). 불리한 변경은 시행 30일 전에 고지하며 web 병합이 server 배포보다 먼저여야 한다

## 안 하는 것

* 사건을 실제로 보내는 코드: I21(메일 유입), I09(알림 유입)
* 알림·설정 사건 등록: I32. 타임라인 안내 사건: I26. 서버 사건: I24
* 처리방침의 다른 조항 개편

## 완료 기준

- [ ] 등록하지 않은 이름은 타입 검사에서 실패한다. `note_opened.source`가 위 정의대로 타입에 있다(`pnpm typecheck`, 단위 테스트)
- [ ] 속성에 노트 id·이메일·이름·제목을 넣을 수 없다는 점이 타입 또는 테스트로 확인된다
- [ ] docs 사건 목록이 갱신돼 있다
- [ ] 처리방침 개정 초안(위 명시 항목 포함)과 개정 시행일 계획이 이슈 완료 댓글에 있고 사용자의 확인을 받았다. 이것이 리마인더 메일 활성화 게이트의 하나다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: 없음
* 후속: <issue id="190dbd7b-1c72-4418-b053-3708c6af7e35" href="https://linear.app/minswon/issue/APP-1312/메일-링크-착지-상태별-안내와-note-opened-출처-계측">APP-1312</issue> (PRO-67-I21)
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/observability.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/security.md`(동의·보존·삭제)

Source: PRO-67-I25 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I25-web-product-events.md` @ `38bb1549`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1309",
  "uuid": "6d716a7e-890b-4529-81ce-6ef9d75c59db",
  "title": "메일 유입 web 사건과 개인정보 처리방침 개정 초안",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1309/메일-유입-web-사건과-개인정보-처리방침-개정-초안",
  "gitBranchName": "feature/app-1309-메일-유입-web-사건과-개인정보-처리방침-개정-초안",
  "createdAt": "2026-10-21T15:41:20.661Z",
  "updatedAt": "2026-10-21T16:27:45.988Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T16:27:45.949Z",
  "startedAt": "2026-10-21T15:53:45.110Z",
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
  "attachments": [
    {
      "id": "af1aa592-f736-4842-ac92-47d3ebf7262c",
      "title": "[APP-1309] web 사건 목록에 note_opened.source 를 적음",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/248"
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
      "startedAt": "2026-10-21T15:41:20.661Z",
      "endedAt": "2026-10-21T15:53:45.130Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T15:53:45.130Z",
      "endedAt": "2026-10-21T16:27:45.980Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T16:27:45.980Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1312",
        "title": "메일 링크 착지 상태별 안내와 `note_opened` 출처 계측"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-75",
    "uuid": "e674d366-83d9-404f-84d9-c9182df53b11",
    "name": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-67-알림메일-개편과-중지-회의-후속-조치-1a88112faf34"
  }
}
```


### 댓글



#### 303eea41-a015-41d7-a2c9-d805c4602d7f


```json
{
  "id": "303eea41-a015-41d7-a2c9-d805c4602d7f",
  "attachments": [],
  "createdAt": "2026-10-21T16:27:43.393Z",
  "updatedAt": "2026-10-21T16:27:43.363Z",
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
머지: heymoa-web `a32e0309`(dev merge commit, `origin/main`에 push, Vercel 운영 배포 완료) · 커밋 `87753097`, `7cd3b0ab` · docs PR #248 squash `f2ac76c6`

**된 것**
- `note_opened`에 `source`(`list` | `notification` | `mail`)를 필수 속성으로 등록했습니다. 목록 행은 `source: "list"`를 보냅니다. 출처를 빠뜨리거나 다른 값·`title` 등을 실으면 타입 검사에서 실패합니다(`lib/analytics/track.test.ts`).
- docs `analytics-and-search.md` 3절에 `note_opened.source`를 적었습니다.
- 사용자 결정에 따라 개인정보처리방침을 위 초안 7개 항목(자동 종료 고지 포함) 그대로 한국어·영어에 반영했습니다. 별도 예고·30일 유예 없이 시행일만 2026-10-22로 바꿨습니다(`PRIVACY_EFFECTIVE`, sitemap lastmod 같이).
- 이용약관 2조에도 중지 회의 리마인더 메일(1영업일)·자동 종료와 분석(3영업일, 취소 불가, 메일을 못 받아도 같은 일정)·서비스 알림 메일(광고 아님, 수신 거부 가능)을 더했습니다. 시행일 2026-10-22(`TERMS_EFFECTIVE`).
- 운영 https://heymoa.app/privacy · /terms · /en/privacy · /en/terms 에서 새 문구와 시행일을 curl로 확인했습니다.
- 게이트: test:run 2956건·lint·typecheck·build 통과. e2e는 196/198 통과, 실패한 `meeting-review.spec.ts:147`·`smoke.spec.ts:1968`은 `--workers=1` 단독 3회 반복에서 모두 통과했습니다(병렬 부하에서 흔들리는 테스트로 보고, 이번 변경과는 무관합니다).

**안 된 것**
- 메일·알림 진입의 실제 `note_opened` 발화는 I21(APP-1312)·I09가 맡습니다.
- 법률 검토는 받지 않았습니다(사용자 결정으로 바로 반영).

**설계와 달라진 것**
- 프로젝트 문서는 불리한 변경을 30일 전에 고지한다고 했으나, 사용자 결정으로 예고·유예 없이 2026-10-22 시행으로 바로 반영했습니다. 이용약관 개정은 이 이슈 범위 밖이었으나 사용자 지시로 같이 했습니다.
```


#### ba1e6962-d295-411a-ae63-67aa7b57dc40


```json
{
  "id": "ba1e6962-d295-411a-ae63-67aa7b57dc40",
  "attachments": [],
  "createdAt": "2026-10-21T15:55:56.475Z",
  "updatedAt": "2026-10-21T15:55:56.457Z",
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
**개인정보 처리방침 개정 초안 (운영 미반영, 사용자 확인 대기)**

`legal.json`은 이 브랜치에서 고치지 않았습니다. 법률 판단이 들어가므로 아래 초안을 확인받은 뒤 별도 커밋으로 반영합니다. 조 번호(앵커)는 바꾸지 않습니다.

1. **1조 문단 추가**: 「서비스 알림: 서비스 안의 알림과 알림 메일을 만들고 보내기 위해 받는 사람, 알림의 종류, 대상 회의의 제목과 워크스페이스 이름, 알림을 읽었는지를 처리합니다.」
2. **2조 셋째 문단 교체**(현행 「회의록 공유 메일과 초대 메일을 보내고, 문의에 답하는 데 씁니다.」): 「회의록 공유 메일, 초대 메일, 서비스 알림 메일(예: 오래 중지된 회의 안내, 회의 자동 종료 안내)을 보내고, 문의에 답하는 데 씁니다. 서비스 알림 메일은 광고가 아니며, 선택 알림은 알림 설정이나 메일의 수신 거부 링크로 끌 수 있습니다.」
3. **회의 제목 고지**(2조에 이어서): 「서비스 알림과 알림 메일에는 해당 회의의 제목이 들어갑니다. 회의 내용, 스크립트, 요약, 참석자 이름은 넣지 않습니다.」
4. **5조 서버 사건 문단 교체**: 「회의 분석 완료, 화자 분리 결과, 녹음 연결 끊김, 알림 생성, 알림 메일 발송과 건너뜀, 회의 자동 종료, 메일 수신 거부처럼 서버에서 처리된 기록은 … 이 설정과 별개로 PostHog로 보냅니다. 이때도 회원 식별자, 워크스페이스 식별자와 사건의 종류·개수만 보내고, 회의 제목과 이메일은 보내지 않습니다.」 현행 「~처럼」도 포괄한다고 볼 여지는 있으나 메일 사건은 예시에 넣는 쪽을 권합니다.
5. **6조**: 첫 문단 끝에 「다만 아래 서비스 알림 이력과 이미 보낸 메일은 예외입니다.」를 붙이고 두 문단을 더합니다.
   - 「서비스 알림 이력은 계정을 삭제할 때까지 보관합니다. 알림에는 받을 당시의 회의 제목과 워크스페이스 이름이 함께 저장되므로, 회의 노트를 삭제하거나 워크스페이스를 떠나도 알림을 받은 사람의 알림 목록에는 그 제목이 남습니다. 알림을 눌러 이동할 때는 접근 권한을 다시 확인하며, 권한이 없으면 내용을 보여 주지 않습니다.」
   - 「이미 보낸 메일은 받는 사람의 메일함에 남으며, HeyMoa가 회수하거나 지울 수 없습니다. 노트나 계정을 삭제해도 같습니다.」
6. **7조 AWS 카드 「이전 항목」** 끝에 「서비스 알림 메일의 받는 사람 이메일과 회의 제목」을 더합니다. 보유 기간(6조와 같음)은 유지합니다.
7. (A-2, 선택) 자동 종료 고지: 「오랫동안 중지된 회의는 미리 안내한 뒤 자동으로 종료하고, 회의 분석을 요청한 사람의 이름으로 분석을 진행할 수 있습니다.」 이용약관에도 필요한지는 따로 판단이 필요합니다.

영어판(참고 번역) 초안도 같은 항목으로 만들어 두었습니다.

**시행일 계획(제안)**: 5번(노트 삭제 뒤에도 제목 사본 보관)은 불리한 변경으로 보고 10조대로 시행 30일 전에 고지합니다. 순서는 web(처리방침 개정·고지) 배포 = 고지일 D → server 병합·배포 → 시행일 D+30 이후 리마인더 메일 운영 플래그를 켭니다. `PRIVACY_EFFECTIVE`를 시행일로 바꿉니다. 지금 코드에는 개정 예고를 띄우는 화면이 없어서, 고지를 처리방침 페이지 상단 예고문으로 할지 제품 안 공지까지 할지 결정이 필요합니다.
```


#### 3bf59f7e-e48d-47b1-8498-b477e3b5aece


```json
{
  "id": "3bf59f7e-e48d-47b1-8498-b477e3b5aece",
  "attachments": [],
  "createdAt": "2026-10-21T15:53:51.578Z",
  "updatedAt": "2026-10-21T15:53:51.547Z",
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
착수합니다. 브랜치는 `pro-67/notification-mail`(dev 기준, 워크트리 `.worktrees/app-1309`)입니다.

1. `AnalyticsEvent`·`WebEventProperties`에서 `note_opened`의 속성을 확인하고 `source`(`list`, `notification`, `mail`)를 더합니다. 노트 id·이메일·이름·제목을 실을 수 없다는 점을 타입 테스트로 고정합니다(실제 발화는 I21·I09).
2. 처리방침(`messages/ko/legal.json`·`messages/en/legal.json`)을 대조해 개정 초안을 만듭니다. 운영 반영 여부와 시행일은 사용자 확인을 받습니다.
3. docs `analytics-and-search.md` 3절 사건 목록 갱신안을 준비합니다.
```
