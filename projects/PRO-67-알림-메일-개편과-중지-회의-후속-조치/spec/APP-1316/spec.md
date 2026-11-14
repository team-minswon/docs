# APP-1316 — 중지 회의 자동 종료 실행 — 마감 대기 · 완충 · 분석 요청자 재판정

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1316/중지-회의-자동-종료-실행-마감-대기-완충-분석-요청자-재판정)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

회의를 종료로 바꾸는 코드는 `EndMeetingService` 한 곳이고 사람이 눌러야 한다. 종료하지 않으면 분석이 영영 돌지 않고 녹음 조각도 S3에 남는다. 이 이슈가 끝나면 시스템이 사용자 없이 중지된 회의를 정해진 기한에 종료하고 기존 계기가 분석을 접수한다. 종료는 되돌릴 수 없고 참여자를 확인할 기회를 건너뛰므로 안전 규칙(`docs/state.md`)이 이 이슈의 중심이다. 종료·분석이 끝난 회의만 음성 파일 삭제를 검토할 수 있게 하려는 것이 사용자가 밝힌 이유이고, 음성 삭제 자체는 이 프로젝트의 범위 밖이다.

트랙 A의 2단계다. **자동 종료 실행을 켜기 전 활성화 조건**(코드 선행이 아니라 실행 플래그를 켜는 조건): 리마인더(A-1)가 전체 단계로 가동 중이고 후보 건수·반응을 사람이 확인했다. 노트 안내(I19·I20), 자동 종료 안내 메일(I30), 사후 구제 절차, 처리방침 고지가 준비돼 있다. 자동 종료 실행은 별도 DB 플래그이며 시험 모드 → 내부 워크스페이스 → 전체 순서로 켠다.

## 하는 것

- [ ] `EndMeetingService.end()`에서 행위자와 무관한 부분(종료 가드 판정, `endMeeting`, 열린 세션 정리, 저장, `NoteMeetingEndedEvent` 발행)을 `EndMeetingHandler`로 내려 두 서비스가 같이 부른다. 사용자 검증·S3 정리·응답 조립은 기존 서비스에 남긴다
- [ ] 후속 행 하나를 받아 시스템이 종료하는 서비스를 `analysis`에 둔다. DB 플래그(자동 종료 실행)를 읽고, **리마인더가** `SENT` **또는** `SKIPPED`**로 마감된 행만** 가장 오래 기다린 순서로 고른다. 기다리는 대상은 마감이지 메일 성공이 아니다. 노트 → (세션) → 후속 행 순서로 잠근 안에서 다시 확인한다: `PAUSED`, 열린 세션 없음, 마지막 기록 세션 id가 행의 중지 세션과 같음, `auto_end_due_at` 도래, `auto_end_announced` 참, 기능 켜짐·시험 모드 아님·허용 목록, 분석 요청자를 현재 멤버로 풀 수 있음(I15, 접수를 잡는 시점에 다시 푼다)
- [ ] 닫는 기준은 「`started_at`이 있는 더 새로운 세션이 있다」·사람이 먼저 종료·삭제 셋뿐이다. 재개 시도 중·기능 꺼짐·허용 목록 밖은 닫지 않고 **보류**한다
- [ ] **완충**: 최근 세션(READY 포함)의 생성 시각 + 24시간이 지금보다 뒤이면 `auto_end_due_at = max(현재 기한, 최근 세션 생성 시각 + 24시간)`으로 올리고 `auto_end_grace_at`에 남긴 뒤 이번 틱은 끝낸다. 행당 한 번만 쓴다. `auto_end_due_at`은 줄어드는 갱신이 없다
- [ ] 분석 요청자를 풀 수 없으면 종료하지 않고 `SKIPPED(no_analysis_requester)`를 남긴다. 「분석 없이 종료」는 없다. 발화가 적은 회의는 I16이 후보에서 이미 뺐다
- [ ] 종료가 끝나면 안내 메일 단계(I30)가 이어서 시작하도록 행의 안내 열을 `PENDING`으로 만든다. 메일의 성공·실패·건너뜀은 종료를 되돌리지도 막지도 않는다
- [ ] 틱당 자동 종료 수 상한을 설정으로 둔다. 종료는 시각 제한 없이 기한에 실행한다
- [ ] 종료 완료와 분석 접수 완료를 따로 센다. 자동 종료한 노트가 N시간이 지나도 접수가 없으면 경보한다(N은 시험 모드 뒤 정한다). 별도 복구 스위퍼는 만들지 않는다. 요청자가 해소된 뒤 떠나 접수가 실패한 건수도 센다
- [ ] 로그는 `회의 자동 종료 완료`·`건너뜀` 꼴로 `noteId`·`followupId`·`reason`을 남긴다(`userId` 키 없음). 제품 사건 `meeting_auto_ended`(`idle_days`, `reminded`)를 `ProductEventName`에 등록하고 분석 요청자 귀속으로 보낸다. `meeting_analysis_completed`에 `auto_ended` 속성을 더할지 정한다
- [ ] 새 종료 진입점을 노트와 세션을 함께 바꾸는 진입점 목록(`MEETING_LIFECYCLE_ENTRYPOINTS`)과 `NoteSessionLock`의 설명 표에 선언하고, 종료 이벤트 발행 줄이 옮겨 가므로 이벤트 리스너 기준 목록의 해당 줄을 고친다

## 안 하는 것

* 자동 종료의 취소·되돌리기(사후 구제는 사람의 절차다)
* 켜는 시각 −3영업일보다 오래된 중지분의 종료
* 노트 응답과 화면: I19·I20. 안내 메일: I30. 알림 목록의 결과 준비 행: I22·I23(트랙 B)
* 요청자 해소: I15. 후속 행 생성: I16. 리마인더: I17
* 방치된 READY 세션 때문에 `IN_PROGRESS`로 남은 노트
* 음성 파일 삭제(데이터 수명 프로젝트의 몫)

## 완료 기준

- [ ] 기한이 지나고 리마인더가 마감된 중지 회의가 종료되고 기존 분석 접수 계기가 이어서 접수한다(통합 테스트). 로컬에서 기한을 줄여 한 번 끝까지 돌린다
- [ ] 리마인더가 이월 중(마감 안 됨)인 행과 예고하지 않은 행(`SKIPPED(not_announced)`)은 기한이 지나도 종료되지 않는다(테스트)
- [ ] 재개해서 녹음한 뒤 다시 중지한 회의는 옛 기한으로 종료되지 않는다. 재개를 눌렀지만 녹음이 시작되지 않은 경우 완충이 한 번만 작동하고 두 번 미뤄지지 않는다. 완충 뒤 기한이 줄지 않는다(테스트)
- [ ] 재개와 자동 종료가 겹치면 노트 잠금에서 먼저 잡은 쪽이 이기고, 자동 종료가 이기면 재개 요청은 `MeetingAlreadyEndedException`으로 거절된다(경합 테스트)
- [ ] 분석 요청자를 풀 수 없는 회의는 종료되지 않고 사유가 남는다. 요청자가 해소된 직후 떠나면 접수 실패가 센다(테스트)
- [ ] 기능 꺼짐·시험 모드·허용 목록 밖·`eligibleSince`보다 오래된 중지분은 종료되지 않는다. 자동 종료 실행 플래그만 꺼도 리마인더는 계속 나간다(테스트)
- [ ] 메일이 건너뛰어지거나 실패해도 종료는 그대로이고, 종료가 일어나면 안내 단계가 `PENDING`으로 시작한다(테스트)
- [ ] 종료 완료와 분석 접수 완료 지표가 따로 있고 둘의 차이를 볼 수 있다. 경보 조건이 정의돼 있다
- [ ] **활성화 게이트(운영에서 실행 플래그를 켜기 전)**: ① A-1 리마인더가 전체 단계로 가동 중이고 후보 건수·반응·반송을 확인했다 ② 노트 안내(I19·I20)가 운영에 나가 있다 ③ 자동 종료 안내 메일(I30)이 준비돼 있다 ④ 사후 구제 절차(영향받은 노트를 찾는 방법, 사용자 안내, 담당)가 문서화돼 있다 ⑤ 처리방침에 자동 종료 고지가 있다 ⑥ 제품 원칙 예외가 사람에 의해 결정 원장에 기록돼 있다 ⑦ 실행 시험 모드로 후보 건수를 확인했다
- [ ] 이벤트 리스너 기준 목록과 `MEETING_LIFECYCLE_ENTRYPOINTS`가 갱신돼 `EventListenerTimingBaselineTest`·`BoundaryRuleTest`·`PackageLayoutTest`가 통과한다
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 위험과 열린 질문

* 자동 종료는 참여자 확인 기회를 없애 화자 분리 품질을 바꿀 수 있다. 내부 처리 순서라서 알림·노트 문구에는 쓰지 않는다(2026-10-22 문구 축소).
* 제품 원칙 「사람의 확인이 공동 상태 변경보다 앞선다」의 예외는 사람이 결정 원장에 기록한다(이 프로젝트는 `product/`를 고치지 않는다).

---

* 선행: <issue id="a629acb2-4d3e-4d75-8fdd-9e54776b33f9" label="APP-1306" href="https://linear.app/minswon/issue/APP-1306/%ED%9A%8C%EC%9D%98-%EC%8B%9C%EC%9E%91%EC%9E%90%EA%B0%80-%EC%9B%8C%ED%81%AC%EC%8A%A4%ED%8E%98%EC%9D%B4%EC%8A%A4%EB%A5%BC-%EB%96%A0%EB%82%AC%EA%B1%B0%EB%82%98-%EC%97%86%EC%9C%BC%EB%A9%B4-%EC%A2%85%EB%A3%8C%ED%95%B4%EB%8F%84-%EC%9E%90%EB%8F%99-%EB%B6%84%EC%84%9D%EC%9D%B4-%EC%A0%91%EC%88%98%EB%90%98%EC%A7%80-%EC%95%8A%EC%8A%B5%EB%8B%88%EB%8B%A4" /> (PRO-67-I15), <issue id="9884bc21-ce5a-4404-ae8f-9dd1b60f93c5" label="APP-1307" href="https://linear.app/minswon/issue/APP-1307/%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%ED%9B%84%EC%86%8D-%ED%96%89-%ED%9B%84%EB%B3%B4-%EC%8A%A4%EC%BA%94-%EC%98%81%EC%97%85%EC%9D%BC-%EA%B8%B0%ED%95%9C-%EC%8B%9C%ED%97%98-%EB%AA%A8%EB%93%9C-db-%EC%9A%B4%EC%98%81-%ED%94%8C%EB%9E%98%EA%B7%B8" /> (PRO-67-I16), <issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" label="APP-1315" href="https://linear.app/minswon/issue/APP-1315/%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%EB%A6%AC%EB%A7%88%EC%9D%B8%EB%8D%94-%EB%A9%94%EC%9D%BC-%EC%A0%91%EC%88%98-%EC%86%8C%EB%B9%84-%EC%9E%AC%ED%99%95%EC%9D%B8-%ED%95%98%EB%A3%A8-%EC%83%81%ED%95%9C-%EC%9D%B4%EC%9B%94-%EC%9E%90%EB%8F%99-%EC%A2%85%EB%A3%8C-%EC%98%88%EC%A0%95-%EC%A4%84" /> (PRO-67-I17), <issue id="44e4645f-fc96-47ae-8afd-578d478cab8c" label="APP-1308" href="https://linear.app/minswon/issue/APP-1308/%EC%95%8C%EB%A6%BC%EB%A9%94%EC%9D%BC-%EC%84%9C%EB%B2%84-%EC%A0%9C%ED%92%88-%EC%82%AC%EA%B1%B4-%EB%93%B1%EB%A1%9D" /> (PRO-67-I24)
* 후속: <issue id="28292683-aae8-453e-8251-f3b942f9a306" label="APP-1317" href="https://linear.app/minswon/issue/APP-1317/노트-응답의-자동-종료-예정-일시-종료-주체-사유" /> (PRO-67-I19), <issue id="67517477-1a00-45fb-81f8-55a43abe7a7b" label="APP-1318" href="https://linear.app/minswon/issue/APP-1318/자동-종료-안내-메일" /> (PRO-67-I30)
* 트랙(마일스톤): A-2 · 중지 회의 자동 종료
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/state.md`(자동 종료, 안전 규칙), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/architecture.md`(C), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/security.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/rollout.md`

Source: PRO-67-I18 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I18-server-meeting-auto-end.md` @ `98bd48cb`
```

### Linear 댓글 원문

#### 댓글 56305c3f-02f1-4a89-bb3d-d68810b7ceb4

```json
{
  "id": "56305c3f-02f1-4a89-bb3d-d68810b7ceb4",
  "attachments": [],
  "createdAt": "2026-10-22T00:14:17.533Z",
  "updatedAt": "2026-10-22T00:14:17.510Z",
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

````markdown
운영 활성화: 2026-10-22 09:10:42 KST에 자동 종료 실행 플래그 `auto_end_execute`를 켰습니다(행 없음/꺼짐 → `enabled=true`). 리마인더 플래그와 `eligible_since`(2026-10-19 00:00 UTC)는 그대로 두었습니다. 운영은 td:122, `MEETING_FOLLOWUP_DRY_RUN=false`, 허용 목록 없음(전체)입니다.

- 켜기 전 후속 행은 1개입니다. 08:59에 리마인더가 SENT로 나갔고 `auto_end_announced=false`라서 자동 종료는 `SKIPPED(not_announced)`입니다. 지금 종료 대상(기한 도래 + 예고됨)은 **0건**입니다.
- 켠 뒤 3틱을 관찰했습니다. 종료 0, 행 갱신 없음. `meeting_followup_auto_end_{ended,skipped,held}`와 `unrequested.rows`는 모두 0이고 server ERROR/WARN도 0입니다.
- 이제부터 마감되는 리마인더는 예고 줄을 싣고 `announced=true`가 됩니다. 단, 요청자를 풀 수 있는 PAUSED 노트이고 시험 워크스페이스가 아니어야 합니다. 가장 이른 자동 종료는 새로 중지된 회의의 3영업일 뒤(리마인더 마감 + 1영업일 이상)입니다.

끄는 방법은 lab 경유로 운영 RDS(`postgres`)에 접속해 아래를 실행하는 것입니다. 다음 틱(1분) 안에 반영되고, 만든 행은 보류 상태로 남습니다.
```sql
UPDATE followup_operational_flags SET enabled = false, updated_at = now() WHERE flag_key = 'auto_end_execute';
```
````

#### 댓글 74af24ec-ebe0-411b-818b-4e8f408a1c58

```json
{
  "id": "74af24ec-ebe0-411b-818b-4e8f408a1c58",
  "attachments": [],
  "createdAt": "2026-10-21T18:21:30.463Z",
  "updatedAt": "2026-10-21T18:21:30.424Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/598bcf2b (dev, PR #499).

**된 것**
- `EndMeetingHandler` 로 종료 처리를 떼어 사람 종료와 공유, 예고된 회의만 종료, 24시간 안 세션이 있으면 기한 한 번 연장, 요청자 해소 실패 시 종료하지 않고 사유 기록, 종료 뒤 안내 메일 단계 열기
- 실행 플래그 기본 꺼짐 — 배포만으로 종료되지 않음

**안 된 것**
- 자동 종료 뒤 실제 분석 접수까지는 통합 시험에서 단언하지 않았습니다(종료 이벤트 발행까지만)
- 자동 종료 전용 시험 모드는 없습니다(시험 모드에서는 후속 행이 없어 후보 자체가 없음)

**설계와 달라진 것**
- 없습니다
```

#### 댓글 4f2494c3-26e7-4b2c-9018-30e3561078ec

```json
{
  "id": "4f2494c3-26e7-4b2c-9018-30e3561078ec",
  "attachments": [],
  "createdAt": "2026-10-21T18:00:43.051Z",
  "updatedAt": "2026-10-21T18:00:42.985Z",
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
착수합니다. 선행 APP-1315 는 같은 브랜치에서 방금 구현해 같은 PR 안에서 해결됩니다(APP-1306·1307·1308 은 Done).

순서: ① `EndMeetingService` 에서 행위자와 무관한 종료(가드·`endMeeting`·열린 세션 정리·저장·`NoteMeetingEndedEvent`)를 `EndMeetingHandler` 로 내림 → ② `analysis` 의 자동 종료 서비스(리마인더 마감 행만, 노트 → 후속 행 잠금 안 재판정, 완충 1회, 요청자 재해소, 안내 단계 `PENDING`) → ③ 진입점 목록·`NoteSessionLock` 표·이벤트 리스너 기준 목록 갱신 → ④ 종료 완료·접수 없음 지표. 실행 플래그(`auto_end_execute`)는 켜지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1316",
  "uuid": "daa0a213-0831-4282-9e9a-605ce36483f0",
  "title": "중지 회의 자동 종료 실행 — 마감 대기 · 완충 · 분석 요청자 재판정",
  "projectMilestone": {
    "id": "58d3bb0d-4d09-462e-986d-773f3ae4095e",
    "name": "A-2 · 중지 회의 자동 종료"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1316/중지-회의-자동-종료-실행-마감-대기-완충-분석-요청자-재판정",
  "gitBranchName": "feature/app-1316-중지-회의-자동-종료-실행-마감-대기",
  "createdAt": "2026-10-21T15:43:48.935Z",
  "updatedAt": "2026-10-22T00:14:17.510Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T18:21:38.199Z",
  "startedAt": "2026-10-21T18:00:39.284Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Feature"
  ],
  "attachments": [
    {
      "id": "8ec90b21-cd2c-44be-8bbc-0696daf99a38",
      "title": "server PR #499",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/499"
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
      "startedAt": "2026-10-21T15:43:48.935Z",
      "endedAt": "2026-10-21T18:00:39.304Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T18:00:39.304Z",
      "endedAt": "2026-10-21T18:21:38.219Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T18:21:38.219Z",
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
        "id": "APP-1317",
        "title": "노트 응답의 자동 종료 예정 일시 · 종료 주체 · 사유"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1306",
        "title": "회의 시작자가 워크스페이스를 떠났거나 없으면 종료해도 자동 분석이 접수되지 않습니다"
      },
      {
        "id": "APP-1307",
        "title": "중지 회의 후속 행 — 후보 스캔 · 영업일 기한 · 시험 모드 · DB 운영 플래그"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1316",
  "uuid": "daa0a213-0831-4282-9e9a-605ce36483f0",
  "title": "중지 회의 자동 종료 실행 — 마감 대기 · 완충 · 분석 요청자 재판정",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T15:43:48.935Z",
  "updatedAt": "2026-10-22T00:14:17.510Z",
  "url": "https://linear.app/minswon/issue/APP-1316/중지-회의-자동-종료-실행-마감-대기-완충-분석-요청자-재판정"
}
```
