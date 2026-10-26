# APP-1340 — 사이드바 알림 모달 — 초대 처리 · 서버 필터 · 60초 개수 폴링

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1340](https://linear.app/minswon/issue/APP-1340/사이드바-알림-모달-초대-처리-서버-필터-60초-개수-폴링). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

알림은 상단 벨의 작은 드롭다운에 초대 하나만 보인다. 벨은 화면이 뜰 때와 메뉴를 열 때만 조회하고, 닫으면 첫 페이지로 돌아가며, 읽음 외에 모두 읽음이 없다. 전체 화면 노트에서는 사이드바가 가려진다. 이 이슈가 끝나면 사이드바 첫 항목 「알림」과 안 읽은 개수 배지가 알림 모달을 열고, 목록은 종류를 확장할 수 있는 구조로 그려지며, 개수는 폴링으로 갱신된다. 트랙 B에 속하며 **이벤트 스트림(트랙 C)을 기다리지 않는다.** 서버 힌트로 개수를 가속하는 일은 트랙 C의 I04가 한다.

## 하는 것

- [ ] 사이드바 첫 항목 「알림」(아이콘 `Bell`, 안 읽은 개수 배지, 99+ 상한)을 두고 상단 벨과 드롭다운을 없앤다. 자리는 작업 묶음(「알림」·「모든 노트」·「할 일」)의 맨 위다. 도움 묶음(「사용 가이드」·「문의·피드백」)은 <issue id="951333ff-8e66-47da-97da-3048f6928e3f" href="https://linear.app/minswon/issue/APP-1325/설정-탭과-사이드바의-아이콘이름순서가-서로-어긋난다">APP-1325</issue> 에서 계정 바로 위로 떼어 두었다. 전체 화면 노트에서는 노트 헤더에 같은 모달을 여는 작은 진입점을 둔다
- [ ] shadcn `Dialog`·`ScrollArea`·`Tabs`·`Skeleton`·`Badge`와 `LoadMoreButton`으로 모달을 만든다. 탭은 전체·안 읽음·처리 필요이고 필터는 서버 필터(I06)를 쓴다. 쪽 번호 대신 커서 「더 보기」다
- [ ] web의 종류별 렌더러·이동 대상 표를 둔다. 초대는 목록에서 수락·거절하고(거절은 되돌릴 수 없어 확인 모달 shadcn `AlertDialog`를 거친다. 수락은 바로 처리) 처리 뒤에는 버튼 대신 「수락함」 같은 결과를 흐리게 보인다. 원본이 없거나 권한이 없으면 「삭제되었거나 볼 권한이 없는 회의입니다」를 보이고 이동만 비활성이다. 알 수 없는 종류는 일반 행으로 그린다
- [ ] 모달 머리에 「모두 읽음」(`PUT /v1/notifications/read`, 마지막으로 받은 목록 응답의 기준 시각 `upTo`를 싣는다. 그 뒤에 도착한 알림은 읽음이 되지 않는다)과 「알림 설정」(모달을 닫고 `?settings=notifications`를 연다. 탭은 I10이 만든다)을 둔다. 「모두 읽음」은 처리가 필요한 항목을 없애지 않는다
- [ ] **읽음 전환 애니메이션**(Linear 처럼): 읽음 처리되면 행 왼쪽의 안 읽음 점이 왼쪽으로 밀려나며 사라지고, 행 내용은 점 자리만큼 자연스럽게 당겨진다. 약 150\~200ms, ease-out이고 `transform`·`opacity`만 움직인다. 레이아웃이 흔들리지 않게 점 칸(고정 폭)은 전환 중에는 레이아웃에 그대로 두고 점은 `translateX(-점 칸)`+`opacity 0`, 내용은 `translateX(-점 칸)`으로 당긴 뒤, 전환이 끝나는 프레임에 점 칸을 빼고 `transform`을 0으로 되돌린다(FLIP). 행 높이와 오른쪽 열 위치는 바뀌지 않는다. 「모두 읽음」 때는 보이는 행이 동시에 움직인다(줄줄이 지연 없음). 다시 안 읽음이 되면 반대로 점이 왼쪽에서 들어온다. `prefers-reduced-motion`이면 애니메이션 없이 바로 사라진다. 자세한 기준은 `docs/userflow.md`(알림 목록)
- [ ] 모달을 닫았다 열어도 탭·불러온 페이지·스크롤 위치·마지막 항목을 복원하고, 노트에서 「알림 목록으로 돌아가기」를 둔다. 읽는 도중 새 알림이 맨 위에 끼어들지 않고 「새 알림 N개」로 알린다
- [ ] 빈 상태와 오류 문구(첫 사용, 안 읽음 없음, 처리 필요 없음, 웹 알림 꺼짐, 조회 실패)를 `docs/userflow.md`의 표대로 둔다. 조회 실패 때 기존 숫자를 0으로 바꾸지 않는다
- [ ] 안 읽은 개수는 `unread-count`로 읽는다. 탭이 보이는 동안 60초(시작값, spec에서 확정)마다, 그리고 창 포커스·온라인 복귀 때 개수만 조회한다. 다른 탭에서 읽은 것도 이 조회로 반영한다. 복귀 때 모달을 강제로 띄우지 않는다. 힌트 가속은 트랙 C 이후의 일이라 이 이슈는 폴링만 둔다
- [ ] 목록은 열린 모달에서만 읽는다. 무한 쿼리를 무효화하면 저장된 쪽 수만큼 순서대로 다시 읽을 수 있으므로(`미확인`, 구현 때 확인) 개수 갱신이 목록 전체 재조회로 번지지 않게 한다. 새 알림은 「새 알림 N개」로만 알린다
- [ ] 알림 행을 눌러 노트로 이동하면 **이동한 화면이 정상으로 표시된 뒤에** 읽음 처리한다. 출처 표식(알림에서 왔음)을 주소에 붙이고, `note_opened`의 발화는 I21이 노트 라우트 진입에서 한다
- [ ] 옛 번들과의 호환: 새 web이 요청에 스키마 표식(I06)을 붙여 새 종류를 받는다. 알 수 없는 종류는 일반 행으로 그리고 실패하지 않는다
- [ ] 사이드바 항목의 배지는 「문의·피드백」의 안 읽은 개수 표시(`UnseenCount`)를 선례로 쓴다
- [ ] 제품 사건 `notifications_opened`(`unread_count`), `notification_clicked`(`type`, `was_unread`), `notifications_all_read_clicked`(`count`)를 보낸다. 이름은 I32가 등록한다

## 안 하는 것

* 설정 탭: I10. 검토 결과 준비 알림 행의 렌더·자동 읽음: I23
* 알림 삭제, 안 읽음·처리 필요 외의 필터, 이어서 녹음·종료 같은 실행 버튼
* 데스크톱 트레이 시스템 알림

## 완료 기준

- [ ] 사이드바 배지가 서버의 안 읽은 개수와 같고, 폴링과 창 복귀 때 다시 읽힌다. 다른 탭에서 읽은 알림이 반영된다(테스트)
- [ ] 초대 알림을 모달에서 수락·거절할 수 있고 처리 뒤 행이 흐려진다. 원본이 사라진 알림도 행이 남고 이동만 비활성이다(테스트)
- [ ] 안 읽음 탭에서 「더 보기」로 끝까지 가도 항목이 빠지지 않는다(테스트)
- [ ] 모달을 닫았다 열면 탭·불러온 페이지·스크롤 위치가 복원된다(테스트)
- [ ] 전체 화면 노트에서도 헤더 진입점으로 모달이 열린다(e2e)
- [ ] 「모두 읽음」을 누르는 사이에 도착한 알림은 읽음이 되지 않는다(테스트)
- [ ] 읽음 전환 때 점이 왼쪽으로 빠지는 애니메이션이 돌고, `prefers-reduced-motion`이면 애니메이션 없이 바로 사라진다(reduced-motion 분기 테스트)
- [ ] 이동한 화면이 표시되지 못했으면(오류·권한 없음) 읽음 처리하지 않는다(테스트)
- [ ] 옛 번들의 응답 스키마 픽스처와 새 서버 응답, 새 번들과 옛 응답 모두 목록이 그려진다(호환 테스트)
- [ ] 이벤트 속성에 `noteId`·이메일·이름·제목이 없다(테스트)
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: <issue id="f96dd992-39bb-4e88-9969-b8de6ccf6005" href="https://linear.app/minswon/issue/APP-1337/%EC%95%8C%EB%A6%BC-%EC%9D%BD%EA%B8%B0-%EB%AA%A8%EB%8D%B8-%EC%A0%84%ED%99%98-%EC%9B%90%EB%B3%B8-%EC%A1%B0%EC%9D%B8-%EC%A0%9C%EA%B1%B0-%EC%84%9C%EB%B2%84-%ED%95%84%ED%84%B0-%EA%B8%B0%EC%A4%80-%EC%8B%9C%EA%B0%81-%EB%AA%A8%EB%91%90-%EC%9D%BD%EC%9D%8C-%EA%B0%9C%EC%88%98-%EC%A1%B0%ED%9A%8C">APP-1337</issue> (PRO-67-I06), <issue id="190dbd7b-1c72-4418-b053-3708c6af7e35" href="https://linear.app/minswon/issue/APP-1312/%EB%A9%94%EC%9D%BC-%EB%A7%81%ED%81%AC-%EC%B0%A9%EC%A7%80-%EC%83%81%ED%83%9C%EB%B3%84-%EC%95%88%EB%82%B4%EC%99%80-note-opened-%EC%B6%9C%EC%B2%98-%EA%B3%84%EC%B8%A1">APP-1312</issue> (PRO-67-I21), <issue id="0c6f8389-d56c-477b-a89f-0ad3dbcf61d2" href="https://linear.app/minswon/issue/APP-1334/%EC%95%8C%EB%A6%BC-%EB%AA%A8%EB%8B%AC-%EC%95%8C%EB%A6%BC-%EC%84%A4%EC%A0%95-web-%EC%82%AC%EA%B1%B4-%EB%93%B1%EB%A1%9D">APP-1334</issue> (PRO-67-I32)
* 후속: <issue id="a5920b2f-8c9d-4485-b813-c31743a04b45" href="https://linear.app/minswon/issue/APP-1344/채팅-목록-노트-목록-알림-개수의-힌트-갱신-전환">APP-1344</issue> (PRO-67-I04), <issue id="f211d0e2-f559-47da-a10d-5ec8833788aa" href="https://linear.app/minswon/issue/APP-1345/알림-목록의-검토-결과-준비-행과-자동-읽음">APP-1345</issue> (PRO-67-I23)
* 트랙(마일스톤): B · 알림 개편
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/userflow.md`(알림 목록), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`(알림 목록과 읽음)

Source: PRO-67-I09 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I09-web-notification-modal.md` @ `1b02d393`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1340",
  "uuid": "7fa61c61-8954-4a13-9629-21c62d391d0a",
  "title": "사이드바 알림 모달 — 초대 처리 · 서버 필터 · 60초 개수 폴링",
  "projectMilestone": {
    "id": "e9e80485-0796-4c78-80c9-9a327c562cb1",
    "name": "B · 알림 개편"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1340/사이드바-알림-모달-초대-처리-서버-필터-60초-개수-폴링",
  "gitBranchName": "feature/app-1340-사이드바-알림-모달-초대-처리-서버-필터-60초-개수-폴링",
  "createdAt": "2026-10-21T23:38:31.882Z",
  "updatedAt": "2026-10-23T00:58:54.788Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T02:34:22.281Z",
  "startedAt": "2026-10-22T01:08:01.495Z",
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T23:38:31.882Z",
      "endedAt": "2026-10-22T01:08:01.518Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T01:08:01.518Z",
      "endedAt": "2026-10-22T02:34:22.307Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T02:34:22.307Z",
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
        "id": "APP-1345",
        "title": "알림 목록의 검토 결과 준비 행과 자동 읽음"
      },
      {
        "id": "APP-1344",
        "title": "채팅 목록 · 노트 목록 · 알림 개수의 힌트 갱신 전환"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1334",
        "title": "알림 모달 · 알림 설정 web 사건 등록"
      },
      {
        "id": "APP-1337",
        "title": "알림 읽기 모델 전환 — 원본 조인 제거 · 서버 필터 · 기준 시각 모두 읽음 · 개수 조회"
      },
      {
        "id": "APP-1312",
        "title": "메일 링크 착지 상태별 안내와 `note_opened` 출처 계측"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1325",
        "title": "설정 탭과 사이드바의 아이콘·이름·순서가 서로 어긋난다"
      },
      {
        "id": "APP-1401",
        "title": "노트 상단바 알림 진입점(「알림 목록」 버튼·전체 화면 벨) 제거"
      },
      {
        "id": "APP-1361",
        "title": "알림 모달을 주소에 남기고(뒤로 가기·새로고침) 목록의 구분감 높이기, MSW 로 시험 가능하게"
      },
      {
        "id": "APP-1355",
        "title": "알림 모달·사이드바 「알림」 디자인 다듬기 — 포커스 링·탭·행 위계·고정 크기"
      },
      {
        "id": "APP-1341",
        "title": "설정 > 계정 > 알림 탭과 메일 푸터용 리다이렉트 라우트"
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



#### 95d50b05-d4fe-46c0-867e-f9e8f4a1e984


```json
{
  "id": "95d50b05-d4fe-46c0-867e-f9e8f4a1e984",
  "attachments": [],
  "createdAt": "2026-10-22T02:34:20.354Z",
  "updatedAt": "2026-10-22T02:34:20.090Z",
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
로컬 dev 병합: `77193284`(병합 커밋 `d097f4e0`, 브랜치 `pro-67/notification-modal`). 아직 운영에 안 나갔습니다.

**된 것**
- 계약 미러 동기화(docs `4434730a`, 공개 87 → 90경로)와 `pnpm orval`
- 사이드바 작업 묶음 맨 위 「알림」(Bell·`UnseenCount` 99+), 상단 벨 제거. 전체 화면 노트 상단바에 벨, 알림에서 들어온 노트(`?source=notification`)에 「알림 목록으로 돌아가기」(좁은 폭은 아이콘만). `note_opened` 를 `source=notification` 으로 셈
- 개수: `unread-count?schema=2`, 보이는 동안 60초·포커스·온라인 복귀, 실패 때 마지막 값 유지. 목록은 열린 모달에서만(무한 쿼리 `staleTime: Infinity` — 다시 열어도 쪽을 다시 읽지 않음)
- 모달: 서버 필터 탭 3개, 커서 「더 보기」(limit 20), 전체 탭 날짜 묶음, 렌더러 표(초대 / 원본 지워진 초대 / 모르는 종류 일반 행), 초대 수락 즉시·거절 AlertDialog·결과를 행에 바로 적음, 「모두 읽음으로 표시」(첫 쪽 `serverTime` = `upTo`), 읽음 점 FLIP 180ms·동시·reduced-motion 즉시, 「새 알림 N개」(첫 쪽만 따로 60초 재조회), 닫았다 열 때 탭·쪽·스크롤·마지막 행 복원(모듈 상태라 워크스페이스를 옮겨도 남음), 빈 상태·웹 알림 꺼짐·조회 실패 문구
- 사건 `notifications_opened`·`notification_clicked`·`notifications_all_read_clicked`·`settings_tab_opened(from: modal)`, 속성에 노트 id·이름·제목 없음(테스트)
- 테스트: vitest(개수 포커스 재조회·실패 유지, 수락/거절, 원본 없는 초대, 안 읽음 「더 보기」 끝까지 23건, 닫았다 열기 복원·재조회 없음, 모두 읽음 upTo, 옛 응답 호환, 모르는 종류, 빈 상태, 새 알림, reduced-motion 분기), e2e `notification-modal.spec.ts`(사이드바 · 전체 화면 헤더 진입점)
- 게이트: vitest·lint·typecheck·build 통과. e2e 223 통과, `help-en.spec.ts:11`·`help-dialog-*-scrollbar` 3건은 `--workers=1` 단독 통과(병렬 흔들림). `rm -rf .next` 직후 첫 e2e 는 dev 서버 첫 컴파일 중 404 로 무더기 실패해, 서버를 먼저 띄워 데운 뒤 돌렸습니다
- 1440·1024 렌더: 모달 540px, 안 읽은 행 글 시작 +17px(점 칸)·오른쪽 열(104px) 위치 모든 행 동일, 가로 스크롤 없음

**안 된 것**
- 「이동한 화면이 표시되지 못했으면 읽음 처리하지 않는다」는 이동하는 종류가 검토 결과 준비뿐이라 APP-1345(검토 화면이 정상 표시될 때만 자동 읽음)에서 덮습니다
- 힌트 가속은 APP-1344

**설계와 달라진 것**
- 탭은 시안의 알약 대신 기존 다이얼로그(문의·피드백)와 같은 밑줄 탭(`variant="line"`)
- 원본이 지워진 초대는 「**{워크스페이스}** 워크스페이스 초대」 + 「취소되었거나 더 이상 볼 수 없는 초대입니다」(초대자 이름을 payload 가 싣지 않음)
- 시안 메모의 「전체 화면 노트에는 알림 진입점이 없다」 대신 이슈 본문대로 헤더 진입점을 두었습니다
```


#### f1fa8736-1b32-4550-a6cb-38319660de41


```json
{
  "id": "f1fa8736-1b32-4550-a6cb-38319660de41",
  "attachments": [],
  "createdAt": "2026-10-22T01:08:04.573Z",
  "updatedAt": "2026-10-22T01:08:04.559Z",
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
착수합니다. 브랜치 `pro-67/notification-modal`(dev `124e7721` 에서 땀, 워크트리 `.worktrees/pro-67-modal`).

1. docs origin/main 계약 미러(154경로 → 공개 90경로)를 `scripts/sync-openapi.mjs` 로 옮기고 `pnpm orval` — 목록 `filter`·`limit`·`schema`, `unread-count`, `PUT /v1/notifications/read`, `payload`·`serverTime`
2. 셸이 개수(60초·포커스·온라인 복귀)를 한 번 읽고 사이드바 「알림」 행·전체 화면 노트 헤더가 같은 모달을 연다. 상단 벨은 걷는다
3. 모달: 탭 3개(서버 필터)·커서 「더 보기」·날짜 묶음·종류별 렌더러 표·초대 수락/거절(거절은 AlertDialog)·모두 읽음(`upTo`)·읽음 점 애니메이션(FLIP, reduced-motion)·「새 알림 N개」·닫았다 열 때 복원
4. 목(MSW)·단위 테스트·e2e, 1440·1024 렌더 확인
```
