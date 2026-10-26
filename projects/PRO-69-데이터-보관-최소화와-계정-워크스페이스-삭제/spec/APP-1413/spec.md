# APP-1413 — 처리방침 전체의 과한 구현 세부(서명 링크 시간·내부 도구명·저장소 표·처리 순서)를 업계 수준으로 일반화하기

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1413](https://linear.app/minswon/issue/APP-1413/처리방침-전체의-과한-구현-세부서명-링크-시간내부-도구명저장소-표처리-순서를-업계-수준으로-일반화하기). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

<issue id="03543d87-8c4e-415d-8b88-41bf9c21ba24" href="https://linear.app/minswon/issue/APP-1412/처리방침의-쿠키-이름httponly토큰-같은-구현-표현을-이용자-관점-문장으로-바꾸기">APP-1412</issue>(쿠키 표현) 뒤 범위 확대. 티로·다글로·Slack·Zoom 처리방침과 비교해 우리 현재판(2026-10-23)이 업계 공개 수준을 넘는 구현 세부를 일반화한다. 법적 필수 항목(제30조·제28조의8 고지)과 숫자 보관 기간·학습 안 함·무보관 약속은 유지. 시행일·이전 판 고정 파일 그대로.

## 바꾼 곳 (ko·en)

* 제1조: 에이전트 「회의록의 식별자」→「회의록을 가리키는 정보」, 초대 「초대한 사람」→「초대받은 사람」(en 과 일치시키는 명확화)
* 제2조 자동 종료 명의: 후보 순서 → 「녹음한 다른 구성원이나 관리자」
* 제4조: 웹 검색 경로의 OpenRouter 중복 제거, 「벡터」→「검색용 색인」(제6조 표·OpenRouter 카드 포함)
* 제5조: 화면 상태 저장소 표 → 한 문장, PostHog 「? 뒤」→「부가 정보 제외」, 서버 기록 예시 축약, 로그인 쿠키 「브라우저를 닫아도 남음」
* 제7조: pyannote 「1시간 다운로드 링크」 제거, AWS 「Amazon SES」 제거, Vercel 「화면을 만들어」→「웹 페이지를 전달」
* 제9조: 서명 링크 1시간 → 「유효 시간이 짧게 제한된 임시 링크」, 쿠키 보호 문장 풀어 쓰기

## 검토

codex 적대적 리뷰 2회(1회차 9건 중 6건 채택·3건 기각(기존 문구, 후속), 2회차 P1 없음·P3 1건 채택).

## 후속(이번 범위 밖)

* 제7조 이전 국가 「미국 등」(Soniox·Microsoft·Slack) 확정
* OpenRouter 처리 기록·Vercel 접속 지표 보유 기간 종료 기준
* 서버 PostHog 전송의 법적 근거(계약 이행 필요성) 검토
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1413",
  "uuid": "6861859a-ffcd-41df-8e97-c093e2ff2b5b",
  "title": "처리방침 전체의 과한 구현 세부(서명 링크 시간·내부 도구명·저장소 표·처리 순서)를 업계 수준으로 일반화하기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1413/처리방침-전체의-과한-구현-세부서명-링크-시간내부-도구명저장소-표처리-순서를-업계-수준으로-일반화하기",
  "gitBranchName": "feature/app-1413-처리방침-전체의-과한-구현-세부서명-링크-시간내부",
  "createdAt": "2026-10-23T09:09:49.982Z",
  "updatedAt": "2026-10-23T09:11:52.251Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T09:11:20.884Z",
  "startedAt": "2026-10-23T09:09:50.166Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-23T09:09:49.982Z",
      "endedAt": "2026-10-23T09:11:20.918Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T09:11:20.918Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1412",
        "title": "처리방침의 쿠키 이름·HttpOnly·토큰 같은 구현 표현을 이용자 관점 문장으로 바꾸기"
      },
      {
        "id": "APP-1414",
        "title": "처리방침에 사업자 이전 국가 「등」, 일부 사업자 보유 기간 종료 기준, 서버 이용 기록의 법적 근거가 모호하다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-77",
    "uuid": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
    "name": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-69-데이터-보관-최소화와-계정워크스페이스-삭제-99a804703f9e"
  }
}
```


### 댓글


댓글 없음.
