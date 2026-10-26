# APP-1407 — 사용 가이드를 운영 변경(알림·탈퇴·음성 보관 등)에 맞추기

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1407](https://linear.app/minswon/issue/APP-1407/사용-가이드를-운영-변경알림탈퇴음성-보관-등에-맞추기). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
10-22\~23 운영에 나간 변경을 /help 가이드(ko·en)에 반영한다.

* 알림: 사이드바 \[알림\] 창·설정 \[알림\] 탭(인앱/메일, 모두 끄기) 새 섹션 `account#notifications`. 알림 벨·「초대 한 종류뿐」 문장 정정
* 탈퇴 단계(사유 → 워크스페이스별 처리 → 문구 입력, 재로그인 없음), 워크스페이스 삭제 즉시 차단·녹음 중 불가, 백업 7일
* 음성 화자 구분 뒤 삭제(늦어도 30일), 웹 검색 무보관 아님(처리방침 3·4조와 맞춤)
* 로그인 동의 체크박스, 중지 회의 1영업일 메일·3영업일 자동 종료, 분석 완료·문의 답변 알림, 타임라인 첫 항목 말풍선
* 노트 삭제는 관리자만(노트 화면 참고 문구 정정), 검토 제안 라벨 \[대체\]/\[유지\]·\[반영 예정\]·확정 막대 문구 정정
* 렌더: 굵은 라벨 뒤 조사 앞 공백 제거(remark 플러그인), 단축키 kbd 표기
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1407",
  "uuid": "599d0a20-60f4-43be-9f45-12e342bc8cba",
  "title": "사용 가이드를 운영 변경(알림·탈퇴·음성 보관 등)에 맞추기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1407/사용-가이드를-운영-변경알림탈퇴음성-보관-등에-맞추기",
  "gitBranchName": "feature/app-1407-사용-가이드를-운영-변경알림탈퇴음성-보관-등에",
  "createdAt": "2026-10-23T03:26:41.771Z",
  "updatedAt": "2026-10-23T03:28:27.770Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T03:28:27.735Z",
  "startedAt": "2026-10-23T03:26:41.813Z",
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
      "startedAt": "2026-10-23T03:26:41.771Z",
      "endedAt": "2026-10-23T03:28:27.761Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T03:28:27.761Z",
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
    "relatedTo": [],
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
