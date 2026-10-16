# APP-1081 — 도움말 → 사용 가이드로 이름·경로를 통일하고 문장·머리 판을 다듬는다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1081/도움말-사용-가이드로-이름경로를-통일하고-문장머리-판을-다듬는다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

같은 페이지를 사이드바·머리 판은 「도움말」, 랜딩은 「사용 가이드」로 부르고 경로는 `/help` 라 이름이 갈라져 있습니다. 문장에도 AI 말투(꾸밈말·같은 구조 반복)가 많고, 머리 판의 「고친 날」·「N개 항목」은 독자에게 쓸모가 적습니다.

## 할 일

* 이름을 「사용 가이드」 하나로, 경로를 `/guide`(`/guide/desktop`)로 통일하고 `/help*` 는 영구 리다이렉트로 남깁니다(제품 안 `#id` 링크 포함)
* 머리 판: 「고친 날」→「업데이트」, 항목 개수 제거, 라벨·제목 정리
* 본문·메타 문구를 codex(gpt-6.1-sol, medium) 검토를 받아 윤문합니다. UI 문구(「」)와 섹션 id 는 건드리지 않습니다
* 약관·개인정보와 같은 틀(`LegalDocument`)을 쓰는 곳의 시각 일관성을 확인합니다

## 안 하는 것

* 사용법의 사실 관계(기능·권한 절차) 변경
```

## 댓글 원문

### 댓글 f4a25796-1e94-4098-8f0a-dc41dc7081c3

```json
{
  "id": "f4a25796-1e94-4098-8f0a-dc41dc7081c3",
  "attachments": [],
  "createdAt": "2026-10-13T00:52:00.063Z",
  "updatedAt": "2026-10-13T00:52:00.041Z",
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
머지: 68518bc (dev squash → main ff, push 완료)

**된 것**
- 이름을 「도움말」 하나로 통일(랜딩 상단 바 「사용 가이드」→「도움말」, 사이드바·머리 라벨·탭 제목 일치). codex(gpt-6.1-sol, medium, fast) 검토 권고를 따랐습니다
- 경로는 `/help`·`/help/desktop` 유지 — 제품 안 `/help#id` 링크, 데스크톱 앱, 토스트가 이미 쓰고 있어 옮겨서 얻는 것이 없습니다
- 머리 판: 「고친 날」→「최종 수정일」, 「N개 항목/조항」은 도움말·약관·개인정보·목차 모두에서 제거(`unit` 속성 삭제). 「업데이트」는 데스크톱 앱 업데이트 절과 헷갈려 쓰지 않았습니다
- 두 페이지 본문·설명문 윤문(UI 문구 「」·섹션 id·사실 관계 그대로). 「막힐 때」→「문제 해결」(id 유지)
- 사실 보강: MCP 연결 허용을 끄면 기존 연결이 모두 회수되고 다시 켜도 되살아나지 않음(openapi3.yml 계약과 대조)
- test:run 2304, lint 에러 0, typecheck, build, e2e 통과(smoke 1건은 부하 시 한 번 실패, 단독 재실행 통과), codex 리뷰 지적 없음

**안 된 것**
- 아래 codex 지적은 사실 확인이 필요해 문장을 건드리지 않았습니다: 요약 「검토 완료」가 모든 제안을 반영하는지(선택 조건), 메뉴 막대 「30초 넘게 새 내용이 없으면」의 실제 조건, 일반 페이지에서 화상회의 상대 소리 기록 제한(Zoom·Webex 확인 중) 안내, macOS 버전별 「화면 및 시스템 오디오 녹음」 경로
- 머리 판 레이아웃·색은 그대로입니다(약관·개인정보와 같은 틀이라 이미 일관). 스크린샷은 못 확인했습니다

**설계와 달라진 것**
- 이슈 초안은 경로를 `/guide`로 바꾸는 것이었으나 위 이유로 `/help` 유지
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1081",
  "uuid": "a3f015f9-c8ea-432f-959f-1bf7ec492367",
  "title": "도움말 → 사용 가이드로 이름·경로를 통일하고 문장·머리 판을 다듬는다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1081/도움말-사용-가이드로-이름경로를-통일하고-문장머리-판을-다듬는다",
  "gitBranchName": "feature/app-1081-도움말-사용-가이드로-이름경로를-통일하고-문장머리",
  "createdAt": "2026-10-13T00:44:32.298Z",
  "updatedAt": "2026-10-13T11:41:38.524Z",
  "archivedAt": null,
  "completedAt": "2026-10-13T00:52:01.518Z",
  "startedAt": "2026-10-13T00:44:32.375Z",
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
      "startedAt": "2026-10-13T00:44:32.298Z",
      "endedAt": "2026-10-13T00:52:01.542Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-13T00:52:01.542Z",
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
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1088",
        "title": "랜딩 상단 바 메뉴 정리와 구간 이동 위치 정정"
      }
    ],
    "duplicateOf": null
  }
}
```
