# APP-1100 — 회의 종료 직후 분석 흐름 상태가 자동 요청 전에 NOT_REQUESTED 로 보입니다 (server)

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1100/회의-종료-직후-분석-흐름-상태가-자동-요청-전에-not-requested-로-보입니다-server)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

회의를 종료하면 server 는 분석 자동 요청을 종료 커밋 뒤(`@TransactionalEventListener(AFTER_COMMIT)`) 별도 executor 에서 만듭니다(`RequestMeetingAnalysisOnMeetingSettled.submit`). 요청 행이 생기기 전에 흐름 상태를 조회하면 `FlowLadder.decide` 가 `NOT_REQUESTED` 를 돌려줍니다. 그래서 「곧 자동으로 요청될 상태」와 「아무도 요청하지 않은 상태(자동 요청 거절 포함)」가 같은 값입니다.

web 은 <issue id="9a792462-1db8-450e-a7a1-06f4acf125a5" href="https://linear.app/minswon/issue/APP-1099/회의를-종료하자마자-요약-탭에-분석-요청-버튼이-잠깐-눌리게-보입니다">APP-1099</issue> 에서 `NOT_REQUESTED` 를 처음 본 뒤 잠시 버튼을 숨기는 방식으로 화면만 막았습니다. 같은 흐름 상태를 읽는 다른 화면과 에이전트는 여전히 둘을 구분하지 못합니다.

## 하는 것

- [ ] 자동 요청이 켜져 있고 아직 요청 행이 없는 종료 직후 구간을 `NOT_REQUESTED` 와 구분해 응답합니다. 방법은 **새 상태값을 만들지 않고** 종료 뒤 대기 시간(`analysis.auto-request-grace`, 기본 15초) 안에는 `ANALYZING` 으로 응답하는 것입니다. 계약(enum)이 안 바뀌어 docs 미러·web 계약 갱신이 필요 없습니다
- [ ] 자동 요청이 거절·실패하면 지금처럼 `NOT_REQUESTED` 로 남아 수동 요청이 가능합니다

## 안 하는 것

* web 화면 수정. <issue id="9a792462-1db8-450e-a7a1-06f4acf125a5" href="https://linear.app/minswon/issue/APP-1099/회의를-종료하자마자-요약-탭에-분석-요청-버튼이-잠깐-눌리게-보입니다">APP-1099</issue> 의 10초 임시 숨김은 이 변경이 배포된 뒤 <issue id="7f9578c5-f072-498a-abbf-c8c77bb4409c" href="https://linear.app/minswon/issue/APP-1103/회의-종료-직후-요약-탭의-분석-요청-임시-숨김-제거">APP-1103</issue> 에서 걷어 냅니다
* 새 상태값 추가. 이유는 계약 변경 비용이고, 대기 구간 동안 사용자에게 「분석 준비 중」으로 보이는 것은 사실과 어긋나지 않습니다

## 완료 기준

- [ ] 종료 직후 흐름 조회가 `NOT_REQUESTED` 를 주지 않음을 테스트로 확인
- [ ] 자동 요청 거절 시 `NOT_REQUESTED` 가 유지됨을 테스트로 확인
- [ ] `./gradlew spotlessCheck build` 통과

web 에서 화면 증상은 막았으므로 4 Low 로 둡니다.

---

* 선행: 없음
* 관련: <issue id="9a792462-1db8-450e-a7a1-06f4acf125a5" href="https://linear.app/minswon/issue/APP-1099/회의를-종료하자마자-요약-탭에-분석-요청-버튼이-잠깐-눌리게-보입니다">APP-1099</issue>
```

## 댓글 원문

### 댓글 74abf983-0be8-40ac-b4c5-1fd49d54dd6a

```json
{
  "id": "74abf983-0be8-40ac-b4c5-1fd49d54dd6a",
  "attachments": [],
  "createdAt": "2026-10-15T06:32:03.361Z",
  "updatedAt": "2026-10-15T06:32:03.297Z",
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
머지: https://github.com/team-minswon/heymoa-server/pull/458 (squash `6dc8771`) · 운영 배포 완료(task definition `heymoa-server:103`, 이미지 `6dc8771`, 2/2 실행, 실패 0)

**된 것**
- 자동 요청이 켜져 있고 종료한 지 `analysis.auto-request-grace`(기본 15초) 안이며 요청 행이 아직 없으면 흐름 상태를 `ANALYZING` 으로 응답합니다. **새 상태값은 만들지 않아 계약(enum)이 안 바뀝니다.** 틈이 지나도 행이 없으면 `NOT_REQUESTED` 로 돌아와 직접 요청할 수 있습니다.
- 종료 시각이 시계 어긋남으로 한참 미래면 틈을 늘리지 않습니다(1초까지만 어긋남을 봐줌).
- 검증: `./gradlew spotlessCheck build` 통과(5m 41s), PR CI 통과. 테스트: `FlowLadderTest`(틈·미종료), `ReadMeetingAnalysisFlowHandlerTest`(틈 안·틈 뒤·자동 요청 꺼짐·미래 종료·종료 시각 없음·grace 0).
- 자동 요청 경로(`automatic`, SUMMARY_FIRST)는 `primary == null` 로 판정해 흐름 상태에 의존하지 않아 틈 안에서도 요청이 만들어집니다. 틈 안의 수동 요청은 `FLOW_NOT_RETRYABLE` 로 거절됩니다(의도).

**codex 리뷰 (gpt-6.1-sol, 1회차)**
- P2 미래 종료 시각이면 틈이 15초를 넘음 → 채택
- P3 테스트 공백(null·미래·grace 0) → 채택
- P3 web 10초 숨김과 겹쳐 버튼이 늦음 → APP-1103 에서 web 쪽을 걷어 냄(배포 완료)
- P3 요청 생성·거절 경로를 잇는 통합 테스트 → 미반영. 상태 계산 단위 테스트까지만 했습니다.

**안 된 것**
- 운영 노트로 종료 직후 흐름을 직접 재현해 확인하지는 않았습니다(운영 시험 금지).
- 자동 요청이 영영 안 만들어지는 노트(실행기 포화 등)는 종료 직후 15초 동안 「분석 중」으로 보였다가 `NOT_REQUESTED` 로 돌아옵니다.
- 운영 시계 어긋남이 1초를 넘는지는 확인하지 못했습니다.

**설계와 달라진 것**
- 없습니다. 이슈 본문의 방법(새 상태값 대신 틈 안 `ANALYZING`)대로 갔습니다.
```

### 댓글 6b23bfcf-66ab-4df1-be89-68bc66966e28

```json
{
  "id": "6b23bfcf-66ab-4df1-be89-68bc66966e28",
  "attachments": [],
  "createdAt": "2026-10-14T12:02:59.886Z",
  "updatedAt": "2026-10-14T12:02:59.837Z",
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
착수할 때 **회의 종료 화면 흐름(디자인)도 같이 고려해 주세요.**

지금 흐름은 종료 확인창(APP-1098에서 참여자 안내 추가) → 종료 → 요약 탭(`FlowNotice`)입니다. server 가 종료 직후 구간에 새 상태를 주면 web 이 그 구간에 무엇을 보일지(문구·진행 단계·버튼 유무)를 디자인과 함께 정해야 합니다. APP-1099 의 10초 숨김은 임시 처리라, 새 상태가 생기면 걷어 낼 수 있습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1100",
  "uuid": "c947948b-11b5-4b61-8aec-191cbf73f60b",
  "title": "회의 종료 직후 분석 흐름 상태가 자동 요청 전에 NOT_REQUESTED 로 보입니다 (server)",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1100/회의-종료-직후-분석-흐름-상태가-자동-요청-전에-not-requested-로-보입니다-server",
  "gitBranchName": "feature/app-1100-회의-종료-직후-분석-흐름-상태가-자동-요청-전에",
  "createdAt": "2026-10-14T11:58:19.838Z",
  "updatedAt": "2026-10-15T06:32:03.297Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T06:14:34.177Z",
  "startedAt": "2026-10-15T05:42:34.031Z",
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
    "Bug"
  ],
  "attachments": [
    {
      "id": "21180711-6cc7-4981-938b-8e7a04439b1f",
      "title": "[APP-1100] 회의 종료 직후 분석 흐름 상태가 자동 요청 전에 NOT_REQUESTED 로 보입니다 (server)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/458"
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
      "startedAt": "2026-10-14T11:58:19.838Z",
      "endedAt": "2026-10-15T05:42:34.046Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T05:42:34.046Z",
      "endedAt": "2026-10-15T06:14:34.193Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T06:14:34.193Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [
      {
        "id": "APP-1103",
        "title": "회의 종료 직후 요약 탭의 분석 요청 임시 숨김 제거"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1098",
        "title": "회의 종료 확인창의 참여자 지정 안내"
      },
      {
        "id": "APP-1099",
        "title": "회의를 종료하자마자 요약 탭에 분석 요청 버튼이 잠깐 눌리게 보입니다"
      }
    ],
    "duplicateOf": null
  }
}
```
