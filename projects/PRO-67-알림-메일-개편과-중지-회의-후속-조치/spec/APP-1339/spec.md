# APP-1339 — 분석 흐름 · 최신 분석의 힌트 갱신 전환

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1339](https://linear.app/minswon/issue/APP-1339/분석-흐름-최신-분석의-힌트-갱신-전환). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

종료된 노트를 열면 분석 흐름 쿼리를 노트 타임라인·검토 탭·삭제 확인창·전사 탭이 같은 키로 각자 관찰하며 폴링한다(분석 중·화자 분리 중·대기는 3초, 검토 가능·실패는 15초, 분석 요청 대기 상태는 중지 조건 없이 3초). 요약 탭의 최신 분석도 진행 중에는 3초다. 대부분의 응답은 「아직」인 빈 왕복이고, 분석은 변화가 분 단위다. 종료 뒤에 연 화면에는 노트 소켓이 없는 경우도 있다. 열린 노트의 회의 상태는 이미 노트 토픽(STOMP)이 알려 폴링이 없으므로 이 이슈에는 「노트 상태」 전환이 없다. 이 이슈가 끝나면 분석 흐름과 최신 분석은 `note.changed` 힌트가 오면 다시 읽고, 스트림이 건강할 때만 폴링을 느슨하게 둔다.

## 하는 것

- [ ] 분석 흐름(`useGetAnalysisFlow`)을 관찰하는 모든 자리(노트 타임라인, 검토 탭, 삭제 확인창, 전사 탭의 5초 폴링 포함)와 최신 분석(`useGetLatestAnalysis`)의 `refetchInterval`을 I02의 공용 헬퍼로 바꾼다: 스트림이 건강하면 느슨한 안전망, 아니면 지금 간격
- [ ] 종료 상태에서 폴링이 멈추는 지금의 상태별 게이트를 유지한다. 분석 요청 대기 상태(`NOT_REQUESTED`)가 상한 없이 3초 폴링을 이어가는 동작을 힌트 전환으로 줄인다
- [ ] `note.changed`의 `analysis`를 받으면 그 노트의 분석 흐름·최신 분석(검토 가능·확정이면 검토 쿼리)을 무효화한다. 소켓이 열린 노트는 STOMP가 이미 무효화하는 쿼리를 건너뛴다
- [ ] 노트 화면에 있을 때만 거친 단계(요약 → 담당·기한·관계 → 검토 가능)를 보이고 퍼센트나 세부 진행은 보이지 않는다. 화면을 떠난 사람은 분석 완료 알림(I22·I23)이 알린다
- [ ] 프로덕션 호출처가 없는 `MEETING_POLL_MS`·`meetingRefetchInterval`과 그 테스트(`lib/notes/meeting-state.ts`)를 정리한다
- [ ] 바꾼 쿼리의 요청 수를 같은 시나리오로 전환 전후에 재서 이슈 완료 댓글에 기록한다

## 안 하는 것

* 전사 5초(화자 분리 중 근거 펼침 포함), 안건 10초, 검토 공유 메일 상태: 화자 분리 상태 변화에 이벤트가 없어 이번에 바꾸지 않는다(`transcript`·`agendas` aspect는 이름만 예약)
* STOMP 60초 캐치업, 녹음 세션 3초, 소켓 끊김 뒤 노트 3초: 그대로 둔다
* 채팅 목록, 노트 목록: I04. 알림 개수: I09
* 분석 완료 알림 행: I23

## 완료 기준

- [ ] `note.changed`의 `analysis`를 받으면 해당 노트의 분석 흐름·최신 분석이 다시 읽히고, 스트림이 건강한 동안에는 느슨한 안전망 외에 요청이 나가지 않는다(테스트)
- [ ] 스트림을 끊으면 폴링이 지금 간격으로 돌아와 상태가 맞춰진다(테스트)
- [ ] I01의 분석 원천 아홉 가지(요청 보관·콜백 저장·거절·만료, 오디오 봉인, 화자 분리 완료·실패, 검토 확정, 회의 종료)가 모두 구현돼 있음을 확인한 뒤에만 이 폴링을 줄인다
- [ ] 노트 화면을 연 채 분석이 끝나도 알림 토스트를 띄우지 않고 결과를 표시한다
- [ ] 전환 전후 요청 수가 기록돼 있다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: <issue id="4def5b6b-0a7e-46bd-a681-9e427637ee94" href="https://linear.app/minswon/issue/APP-1335/web-이벤트-스트림-provider-힌트별-쿼리-무효화-숨은-탭-모으기-폴링-복귀">APP-1335</issue> (PRO-67-I02)
* 후속: 없음
* 트랙(마일스톤): C · 이벤트 스트림
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/architecture.md`(A, 현재 폴링 표), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`(힌트 표)

Source: PRO-67-I03 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I03-web-analysis-flow-hints.md` @ `1b02d393`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1339",
  "uuid": "4452222f-080c-4b7f-911e-da3d6243f211",
  "title": "분석 흐름 · 최신 분석의 힌트 갱신 전환",
  "projectMilestone": {
    "id": "2eb9a569-e14e-4a9b-9349-637e3bb3709d",
    "name": "C · 이벤트 스트림"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1339/분석-흐름-최신-분석의-힌트-갱신-전환",
  "gitBranchName": "feature/app-1339-분석-흐름-최신-분석의-힌트-갱신-전환",
  "createdAt": "2026-10-21T23:37:59.647Z",
  "updatedAt": "2026-10-22T03:24:45.067Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T03:24:45.050Z",
  "startedAt": null,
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
      "startedAt": "2026-10-21T23:37:59.647Z",
      "endedAt": "2026-10-22T03:24:45.062Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T03:24:45.062Z",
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
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1335",
        "title": "web 이벤트 스트림 provider — 힌트별 쿼리 무효화 · 숨은 탭 모으기 · 폴링 복귀"
      }
    ],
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



#### 9b5b5a46-674e-46a4-bef5-c5bfb2a4c5f5


```json
{
  "id": "9b5b5a46-674e-46a4-bef5-c5bfb2a4c5f5",
  "attachments": [],
  "createdAt": "2026-10-22T03:24:43.672Z",
  "updatedAt": "2026-10-22T03:24:43.610Z",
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
로컬 dev 병합: `e7101016`(병합 커밋 `49416e05`). 아직 운영에 안 나갔습니다.

**된 것**
- 분석 흐름 관찰자 넷(노트 타임라인, 요약 검토 탭, 삭제 확인창, 전사 탭의 흐름 5초)과 요약의 최신 분석을 `hintedInterval(useEventStreamHealthy(), 원래 간격)` 으로 전환. 종료 상태 `false` 게이트는 그대로
- `note.changed`(analysis) → 흐름·최신 분석·검토본(meeting-review) 무효화(APP-1335 표에 검토본 추가)
- server 원천 아홉이 `NoteChangedHintListener`(server dev `ba57dcc6`)에 모두 있음을 확인: 분석 변경 넷(`MeetingAnalysisChangedEvent`), 오디오 봉인, 화자 분리 완료·실패, 검토 확정, 회의 종료
- `MEETING_POLL_MS`·`meetingRefetchInterval`과 테스트 제거
- 노트 화면을 연 채 분석이 끝나도 토스트 없이 결과를 그림(기존 동작, 추가 토스트 없음)
- 테스트: 건강하면 분석 중 흐름이 3.5초 동안 1회만 읽힘 / 끊기면 2회 이상(삭제 확인창), 힌트 표의 검토본 포함
- 게이트: vitest 3041 · lint · typecheck · build 통과, e2e 224 통과 · `meeting-review.spec.ts:147`·`skeleton-geometry.spec.ts:159(workspaceAgents)`·`smoke.spec.ts:1483` 은 `--workers=1` 단독 통과

**전환 전후 요청 수**(목 서버, 1440, 요약 탭을 연 채 60초, 스트림 건강)

| 시나리오 | 전 | 후 |
|---|---|---|
| 분석 중 → 검토 가능 노트(`01K0000000022`) 분석 흐름 | 6 | 2 (힌트로 다음 단계 1회 + 첫 조회) |
| 분석 요청 전 노트(`01K0000000023`, `NOT_REQUESTED`) 분석 흐름 | 20 | 1 |

**안 된 것**
- 운영은 스트림이 꺼져 있어(404 → 건강하지 않음) server 플래그를 켜기 전까지는 지금 간격 그대로입니다
- 「거친 단계만 보이기」는 기존 진행 표시(요약 → 담당·기한·관계 → 검토 가능)가 이미 그 모양이라 손대지 않았습니다

**설계와 달라진 것**
- 목 이벤트 스트림이 다음 단계로 넘어갈 분석 노트에 2초마다 `note.changed` 를 보냅니다(목의 분석은 다시 읽을 때 진행하므로, 건강한 동안 힌트가 없으면 목 분석이 멈춤)
```
