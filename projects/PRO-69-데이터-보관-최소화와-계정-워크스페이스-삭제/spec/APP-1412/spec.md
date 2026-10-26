# APP-1412 — 처리방침의 쿠키 이름·HttpOnly·토큰 같은 구현 표현을 이용자 관점 문장으로 바꾸기

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1412](https://linear.app/minswon/issue/APP-1412/처리방침의-쿠키-이름httponly토큰-같은-구현-표현을-이용자-관점-문장으로-바꾸기). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

현재판(2026-10-23) 처리방침(`messages/ko/legal.json`·en)에 `access_token`·`refresh_token`·HttpOnly·`sidebar_state`·localStorage·sessionStorage·「토큰」 같은 내부 구현 표현이 있다. 의미(무엇을·왜·얼마나)는 그대로 두고 이용자 관점 표현으로 바꾼다. 시행일 그대로, 이전 판 고정 파일(`content/legal/privacy/*`)은 건드리지 않는다.

## 바꾼 곳

* 제3조 처리 항목 「로그인 유지」: 쿠키 이름·HttpOnly 제거 → 「로그인 상태를 유지하기 위한 인증 쿠키」
* 제3조 「외부 연동」·제6조 표·제9조 암호화: 「접근 토큰/연동 토큰」 → 「연동 인증 정보」
* 제5조 필수 쿠키 문장: 로그인 동안 유지, 마지막 이용부터 최대 30일 뒤 만료, 로그아웃하면 삭제, 차단하면 로그인 불가 (heymoa-server `auth.refresh-token.ttl: 30d`(마지막 사용 기준 연장)·로그아웃 시 Max-Age=0 쿠키로 확인)
* 제5조 화면 상태 표: 키 이름·localStorage·sessionStorage 제거, 열 「이름」→「구분」, 탭 저장소는 「탭을 닫으면 사라짐」
* 제9조 인증 정보 관리: HttpOnly 문장 → 「웹 페이지 안의 프로그램이 읽을 수 없는 쿠키로 보관」

## 완료 조건

* ko·en 같은 내용, test:run·lint·typecheck·build·i18n/legal e2e 통과, 운영 반영
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1412",
  "uuid": "03543d87-8c4e-415d-8b88-41bf9c21ba24",
  "title": "처리방침의 쿠키 이름·HttpOnly·토큰 같은 구현 표현을 이용자 관점 문장으로 바꾸기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1412/처리방침의-쿠키-이름httponly토큰-같은-구현-표현을-이용자-관점-문장으로-바꾸기",
  "gitBranchName": "feature/app-1412-처리방침의-쿠키-이름httponly토큰-같은-구현-표현을",
  "createdAt": "2026-10-23T08:58:06.631Z",
  "updatedAt": "2026-10-23T09:10:36.558Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T09:10:36.534Z",
  "startedAt": "2026-10-23T08:58:06.740Z",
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
      "id": "32fbdeb0-af18-4593-9354-30f4af3541f4",
      "title": "[PRO-69] 처리방침 표현 정리(APP-1412·1413) 기록",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/292"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-23T08:58:06.631Z",
      "endedAt": "2026-10-23T09:10:36.552Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T09:10:36.552Z",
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
        "id": "APP-1413",
        "title": "처리방침 전체의 과한 구현 세부(서명 링크 시간·내부 도구명·저장소 표·처리 순서)를 업계 수준으로 일반화하기"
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
