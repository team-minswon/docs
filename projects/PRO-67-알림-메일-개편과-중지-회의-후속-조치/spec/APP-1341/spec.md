# APP-1341 — 설정 > 계정 > 알림 탭과 메일 푸터용 리다이렉트 라우트

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1341](https://linear.app/minswon/issue/APP-1341/설정-계정-알림-탭과-메일-푸터용-리다이렉트-라우트). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

설정 다이얼로그에는 워크스페이스 그룹과 계정 그룹이 있지만 알림 탭이 없다. 서버의 설정 저장소와 API는 트랙 A의 I08이 이미 만들어 두었다. 이 이슈가 끝나면 설정 > 계정 > 알림에서 사용자가 선택 알림 2종(중지된 회의 리마인더는 메일, 검토 결과 준비는 웹)을 종류·채널별로 고르고, 전체를 끄고, 기본값으로 되돌린다. 필수 알림은 초대 하나이고 설정 화면에는 선택 알림만 보인다.

## 하는 것

- [ ] 설정 다이얼로그 계정 그룹의 「내 계정」 다음에 「알림」 탭(아이콘 `BellRing`. 사이드바 「알림」은 목록을 여는 다른 목적지라 `Bell`)을 더하고 `?settings=notifications`로 열린다. 계정 그룹 순서는 「내 계정」(`UserRound`) · 「알림」 · 「내 MCP 연결」(`Bot`)이다(<issue id="951333ff-8e66-47da-97da-3048f6928e3f" href="https://linear.app/minswon/issue/APP-1325/설정-탭과-사이드바의-아이콘이름순서가-서로-어긋난다">APP-1325</issue>)
- [ ] 선택 알림 2종의 웹·메일 스위치를 보인다. 제공하지 않는 채널은 「—」로 표시하고 칸 툴팁 「이 알림은 웹으로 보내지 않습니다」·「이 알림은 메일로 보내지 않습니다」로 설명한다. 필수 알림은 잠금 스위치 행 없이 「워크스페이스 초대 같은 필수 알림은 여기서 끌 수 없습니다.」 한 줄만 둔다. 모든 워크스페이스에 적용된다고 적는다
- [ ] 「알림 모두 끄기」·「메일 모두 끄기」를 켤 때는 확인 모달(shadcn `AlertDialog`)을 거친다. 안내 문구(「중지된 회의의 자동 종료와 분석은 계속됩니다」, 「웹 알림은 그대로입니다」)는 화면에 상시 두지 않고 이 모달 안에만 둔다. 풀 때는 모달 없이 바로 푼다. 필수 알림 안내는 종류 표 아래 한 줄만 두고 두 스위치 아래에는 반복하지 않으며, 다시 켜면 이전 설정이 돌아온다는 안내는 확인 모달 안에만 둔다. 켜면 아래 종류별 스위치가 흐려지고 「꺼짐」을 보이며 값은 보존한다
- [ ] 원칙: 확인·경고처럼 한 번 읽고 결정하면 되는 내용은 설정 화면에 상시 두지 않고 모달로 뺀다
- [ ] 「기본값으로 되돌리기」는 확인을 shadcn `AlertDialog` 모달(web `components/ui/alert-dialog.tsx`, 브라우저 `window.confirm` 금지)로 받고 두 번 눌러도 결과가 같다
- [ ] 메일 푸터의 「알림 설정」 링크가 쓸 리다이렉트 라우트를 둔다(푸터에 링크를 더하는 서버 쪽 변경은 I31)(`/settings/integrations` 선례). 서버에는 기본 워크스페이스가 없으므로 로그인한 사용자를 마지막으로 연 워크스페이스(브라우저 `localStorage`, 없으면 목록의 첫 워크스페이스)의 `?settings=notifications`로 보낸다. 로그인 복귀 허용 경로(`normalizeReturnTo`)에 이 경로를 더한다
- [ ] 설정 섹션 목록(`SETTINGS_SECTIONS`)과 설정 다이얼로그 계정 그룹에 「알림」을 더하고, 「계약에 없는 항목(알림 설정 등)은 만들지 않는다」는 주석을 고친다
- [ ] 메일 받는 주소를 읽기 전용으로 보인다. 저장은 서버에 반영된 뒤에 성공을 표시하고 실패를 구분한다
- [ ] 제품 사건 `notification_setting_changed`(`scope`, `type`, `channel`, `enabled`), `notification_settings_reset`, 기존 `settings_tab_opened`의 `section`에 `notifications`와 `from`을 더한다. 이름은 I32가 등록한다
- [ ] 새 선택 종류의 기본값을 보인다: 앞으로 더하는 선택 알림은 웹 켜짐·메일 꺼짐이고, 중지 리마인더 메일만 켜짐이다(I08의 정책 표를 그대로 읽는다. web에 기본값을 복사하지 않는다)

## 안 하는 것

* 알림 모달: I09
* 메일 푸터에 알림 설정 링크를 더하는 서버 변경: I31
* 메일 안의 수신거부 화면: I14
* 워크스페이스별 설정, 메일 주소 변경, 다이제스트, 방해 금지 시간
* 광고성 메일 수신 동의

## 완료 기준

- [ ] 각 스위치를 바꾸면 서버 설정이 바뀌고 새로고침 뒤에도 유지된다(MSW 목과 e2e)
- [ ] 알림 모두 끄기를 켰다 풀면 종류별 선택이 그대로 돌아온다(테스트)
- [ ] 기본값으로 되돌리기 확인 모달에서 취소하면 아무것도 바뀌지 않는다(테스트)
- [ ] 모두 끄기 두 가지도 확인 모달에서 취소하면 스위치와 서버 설정이 그대로다(테스트)
- [ ] 필수 알림 안내 한 줄과 「—」 칸의 툴팁(「이 알림은 웹으로/메일로 보내지 않습니다」)이 보인다
- [ ] 알림 모달의 「알림 설정」과 리다이렉트 라우트가 같은 탭을 연다(`?settings=notifications`). 라우트는 로그아웃 상태에서 열면 로그인 뒤 같은 곳으로 돌아온다
- [ ] 이벤트 속성에 금지된 값이 없다(테스트)
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: <issue id="4449beeb-8ab1-44f0-93bd-69c0f66764dc" href="https://linear.app/minswon/issue/APP-1303/%EC%95%8C%EB%A6%BC-%EC%84%A4%EC%A0%95-%EC%A0%80%EC%9E%A5%EC%86%8C%EC%99%80-%EC%A0%95%EC%B1%85-%ED%91%9C-%EC%84%9C%EB%B2%84">APP-1303</issue> (PRO-67-I08), <issue id="0c6f8389-d56c-477b-a89f-0ad3dbcf61d2" href="https://linear.app/minswon/issue/APP-1334/%EC%95%8C%EB%A6%BC-%EB%AA%A8%EB%8B%AC-%EC%95%8C%EB%A6%BC-%EC%84%A4%EC%A0%95-web-%EC%82%AC%EA%B1%B4-%EB%93%B1%EB%A1%9D">APP-1334</issue> (PRO-67-I32)
* 후속: <issue id="33061196-c610-4973-bf12-ba389e40e8ec" href="https://linear.app/minswon/issue/APP-1346/선택-메일-푸터의-알림-설정-링크">APP-1346</issue> (PRO-67-I31)
* 트랙(마일스톤): B · 알림 개편
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/userflow.md`(알림 설정), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`

Source: PRO-67-I10 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I10-web-notification-settings-tab.md` @ `1b02d393`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1341",
  "uuid": "dc630e71-10e8-4257-9e39-191c5eb3efdb",
  "title": "설정 > 계정 > 알림 탭과 메일 푸터용 리다이렉트 라우트",
  "projectMilestone": {
    "id": "e9e80485-0796-4c78-80c9-9a327c562cb1",
    "name": "B · 알림 개편"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1341/설정-계정-알림-탭과-메일-푸터용-리다이렉트-라우트",
  "gitBranchName": "feature/app-1341-설정-계정-알림-탭과-메일-푸터용-리다이렉트-라우트",
  "createdAt": "2026-10-21T23:38:50.855Z",
  "updatedAt": "2026-10-22T01:25:59.532Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T00:09:41.958Z",
  "startedAt": "2026-10-21T23:58:21.891Z",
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T23:38:50.855Z",
      "endedAt": "2026-10-21T23:58:21.916Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T23:58:21.916Z",
      "endedAt": "2026-10-22T00:09:41.988Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T00:09:41.988Z",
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
        "id": "APP-1346",
        "title": "선택 메일 푸터의 알림 설정 링크"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1303",
        "title": "알림 설정 저장소와 정책 표 (서버)"
      },
      {
        "id": "APP-1334",
        "title": "알림 모달 · 알림 설정 web 사건 등록"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1340",
        "title": "사이드바 알림 모달 — 초대 처리 · 서버 필터 · 60초 개수 폴링"
      },
      {
        "id": "APP-1342",
        "title": "「검토할 결과가 준비되었습니다」 웹 알림 생성"
      },
      {
        "id": "APP-1325",
        "title": "설정 탭과 사이드바의 아이콘·이름·순서가 서로 어긋난다"
      },
      {
        "id": "APP-1349",
        "title": "알림 설정 스위치를 낙관적 업데이트로 — 누르는 즉시 바뀌고 실패하면 되돌린다"
      },
      {
        "id": "APP-1348",
        "title": "설정 > 알림 탭에서 「검토할 결과 준비」 행 이름이 비고, 「메일 받는 주소」 카드를 걷는다"
      }
    ],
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



#### 576a1bc1-8c55-4514-9ff8-dc54104db14b


```json
{
  "id": "576a1bc1-8c55-4514-9ff8-dc54104db14b",
  "attachments": [],
  "createdAt": "2026-10-22T00:09:37.674Z",
  "updatedAt": "2026-10-22T00:09:37.647Z",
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
머지: `pro-67/timeline-hint-events` 의 `e90a1b9f`, dev 병합 `124e7721` (로컬, 아직 운영 미반영 — push 는 server 배포 뒤 감독이 합니다)

**된 것**
- 설정 창 계정 그룹 「내 계정 · 알림(`BellRing`) · 내 MCP 연결」, `?settings=notifications`
- `components/settings/notification-settings.tsx`: server 응답(`items` 중 비필수)을 그대로 그리는 종류×웹·메일 표, 안 보내는 채널은 「—」+툴팁, 필수 알림 한 줄, 모두 끄기 두 개(켤 때만 `AlertDialog`, 풀 때 바로), 가려진 칸은 흐린 스위치+「꺼짐」, 기본값으로 되돌리기(`AlertDialog`), 읽기 전용 메일 받는 주소. 저장은 서버가 돌려준 설정으로만 화면을 바꿉니다
- 사건: `notification_setting_changed`(all·email·type), `notification_settings_reset` 을 성공 뒤에 보냅니다
- `/settings/notifications` → 마지막 워크스페이스의 `?settings=notifications`, 로그인 전이면 로그인 카드, `normalizeReturnTo` 허용 경로 추가
- 목 서버: 상태 있는 GET·PUT·DELETE·items(필수·미제공 채널 400)
- 테스트: 단위 6건(취소 시 요청 0건, 모두 끄기 켰다 풀면 이전 선택 복귀, 되돌리기 취소·실행, 사건), 리다이렉트·복귀 경로 단위, e2e 2건(`e2e/notification-settings.spec.ts`)
- 렌더(1440·1024): 한 줄씩, 표의 메일 스위치 오른쪽 끝이 「모두 끄기」 스위치 오른쪽 끝과 같은 x(1141·933), 가로 스크롤 없음
- 게이트 5종 통과(e2e `skeleton-geometry.spec.ts:83` 이 병렬에서만 흔들리고 `--workers=1` 단독 통과)

**안 된 것**
- 「검토할 결과 준비」 줄, 확인 창의 자동 종료 문장(③ 참고)
- 알림 모달의 「알림 설정」 버튼(`from: "modal"`)은 I09(APP-1340) 몫입니다

**설계와 달라진 것**
- ③ 댓글 참고
```


#### 0d43fc10-631d-4e5d-bda2-e227191539f6


```json
{
  "id": "0d43fc10-631d-4e5d-bda2-e227191539f6",
  "attachments": [],
  "createdAt": "2026-10-22T00:05:10.060Z",
  "updatedAt": "2026-10-22T00:05:10.036Z",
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
**이슈 본문과 다르게 간 것 (③)**

- 「알림 모두 끄기」 확인 창에서 「중지된 회의의 자동 종료와 분석은 계속됩니다」를 뺐습니다. userflow 는 이 문장을 「자동 종료가 켜진 뒤」에만 보이라고 하는데, 설정 응답에는 자동 종료 실행 여부가 없습니다(수신거부 응답의 `autoEndActive` 같은 값이 없음). 켜지기 전에 보이면 거짓이라 지금은 「다시 켜면 이전 설정이 그대로 돌아옵니다」만 둡니다. 필요하면 server 응답에 같은 플래그를 더하는 후속이 필요합니다
- 「검토할 결과 준비」 줄은 아직 안 보입니다. 화면은 server 정책 표(응답 `items`)를 그대로 그리고, 그 종류는 server I22(APP-1342)가 더할 때 함께 나타납니다. web 은 종류 이름표(`TYPE_LABELS`)만 들고 있어 enum 이 늘면 타입 검사가 이름표를 요구합니다
- 「새로고침 뒤에도 유지」 e2e 는 브라우저 안 MSW 가 새로고침에 상태를 잃어 「다른 탭에 갔다 와서 다시 읽기」로 대신했습니다. 저장은 서버가 돌려준 설정으로만 화면을 바꿉니다(낙관 갱신 없음)
- 리다이렉트는 `/settings/integrations` 의 컴포넌트를 `SettingsReturnRedirect`(`section` 선택)로 이름을 바꿔 같이 씁니다. 로그인 전이면 노트 링크와 같은 로그인 카드를 세우고 문구만 「알림 설정을 바꾸려면 로그인해 주세요.」로 바꿉니다
```


#### adf2e57f-b354-41d3-a89e-72faef7374ee


```json
{
  "id": "adf2e57f-b354-41d3-a89e-72faef7374ee",
  "attachments": [],
  "createdAt": "2026-10-21T23:58:24.154Z",
  "updatedAt": "2026-10-21T23:58:24.123Z",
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
착수합니다. 선행 APP-1303(server 설정 저장소)은 Done 이고 계약 미러(`/v1/notification-settings` GET·PUT·DELETE, `/items` PUT)가 web 에 이미 있습니다. APP-1334(사건 등록)는 같은 묶음에 머지했습니다. 브랜치 `feature/app-1341-notification-settings`(묶음 `pro-67/timeline-hint-events`).

1. `SETTINGS_SECTIONS`·설정 창 계정 그룹에 「알림」(`BellRing`, 「내 계정」 다음)
2. `components/settings/notification-settings.tsx`: 서버 응답을 그대로 그리는 종류×채널 표, 모두 끄기 두 개(켤 때만 `AlertDialog`), 기본값으로 되돌리기(`AlertDialog`), 읽기 전용 메일 주소, 사건 발화
3. 목 서버를 상태 있는 핸들러로(GET·PUT·DELETE·items)
4. `/settings/notifications` 리다이렉트 라우트(`/settings/integrations` 선례)와 로그인 복귀 허용 경로
5. 단위·e2e 테스트, 1440·1024 렌더 확인
```
