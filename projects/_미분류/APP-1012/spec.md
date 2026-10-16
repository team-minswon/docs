# APP-1012 — Soniox 끝점 최대 지연 1.5초와 실시간 화자 분리 끄기

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1012/soniox-끝점-최대-지연-15초와-실시간-화자-분리-끄기)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

실시간 전사는 Soniox 에 시작 메시지로 끝점 최대 지연(`max_endpoint_delay_ms`)과 실시간 화자 분리(`enable_speaker_diarization`)를 보냅니다. 기본값은 `application.yml` 의 `soniox` 아래에 있고 운영 태스크 정의에는 덮어쓰기가 없어 기본값이 그대로 운영 값입니다.

서버는 Soniox 토큰의 화자를 읽지 않습니다. 화자는 회의 뒤 pyannote 가 채웁니다. 실시간 화자 분리는 <issue id="abd0786b-3f67-453c-a679-f383fd15fb18" href="https://linear.app/minswon/issue/APP-720/화자-분리가-참여자-수를-모른-채-돌고-실시간-확정이-쉼-없는-발화에서-6초-늦다">APP-720</issue> 에서 단어 확정을 당기려고 켰던 것인데, 이번에 끄기로 결정했습니다. 끝점 최대 지연은 업체 예시 값인 1.5초로 되돌립니다.

## 하는 것

- [ ] `soniox.endpoint-detection.max-delay` 기본값을 1500ms 로 바꿉니다.
- [ ] `soniox.enable-speaker-diarization` 기본값을 false 로 바꿉니다. 환경변수로 다시 켤 수 있는 길은 남깁니다.
- [ ] 시작 메시지 스냅숏 시험을 새 기본값으로 고칩니다.

## 안 하는 것

* pyannote 화자 분리. 그대로 둡니다.
* 다른 끝점 감지 값(지연 조정 단계·민감도).

## 위험

<issue id="abd0786b-3f67-453c-a679-f383fd15fb18" href="https://linear.app/minswon/issue/APP-720/화자-분리가-참여자-수를-모른-채-돌고-실시간-확정이-쉼-없는-발화에서-6초-늦다">APP-720</issue> 실측에서 실시간 화자 분리를 켜면 쉼 없는 발화의 단어 확정이 p50 5.8초 → 2.1초로 당겨졌습니다. 끄면 확정이 다시 느려질 수 있으니 배포 뒤 전사 확정 지연을 확인합니다.

## 완료 기준

- [ ] 기본값으로 만든 시작 메시지가 `max_endpoint_delay_ms:1500`·`enable_speaker_diarization:false` 를 싣습니다(스냅숏 시험).
- [ ] 운영 배포 뒤 새 전사 세션이 정상으로 전사됩니다.

---

* 선행: 없음
* 관련: <issue id="abd0786b-3f67-453c-a679-f383fd15fb18" href="https://linear.app/minswon/issue/APP-720/화자-분리가-참여자-수를-모른-채-돌고-실시간-확정이-쉼-없는-발화에서-6초-늦다">APP-720</issue>
```

## 댓글 원문

### 댓글 b48df720-6782-4613-bc2b-d138df3a67c3

```json
{
  "id": "b48df720-6782-4613-bc2b-d138df3a67c3",
  "attachments": [],
  "createdAt": "2026-10-08T08:19:52.242Z",
  "updatedAt": "2026-10-08T08:19:52.185Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/428 (dev 32f15a4f2)

**된 것**
- `soniox.endpoint-detection.max-delay` 기본 1500ms, `soniox.enable-speaker-diarization` 기본 false. 환경변수로 다시 켤 수 있습니다
- 시작 메시지 스냅숏 시험을 먼저 고쳐 실패를 본 뒤 설정을 바꿨습니다. `./gradlew spotlessCheck build` 통과
- 운영 배포 td 86 롤아웃 COMPLETED(태스크 2). 이전 운영 이미지 42fdb7d3 와의 차이는 README 두 커밋(APP-1011)뿐이었습니다
- heymoa-lab compose 도 같은 두 값을 server 버전과 무관하게 고정했습니다

**안 된 것**
- 실시간 화자 분리를 끈 뒤 쉼 없는 발화의 단어 확정 지연은 아직 재지 않았습니다(APP-720 실측상 느려질 수 있음). 다음 lab QA 나 운영 회의에서 확인합니다

**설계와 달라진 것**
- 없습니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1012",
  "uuid": "b2b6690a-a547-4ef2-963b-1ec3ddc3c084",
  "title": "Soniox 끝점 최대 지연 1.5초와 실시간 화자 분리 끄기",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1012/soniox-끝점-최대-지연-15초와-실시간-화자-분리-끄기",
  "gitBranchName": "feature/app-1012-soniox-끝점-최대-지연-15초와-실시간-화자-분리-끄기",
  "createdAt": "2026-10-08T07:57:28.792Z",
  "updatedAt": "2026-10-09T01:48:48.053Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T08:08:00.807Z",
  "startedAt": "2026-10-08T07:57:28.920Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "aefe1a2f-c69d-4f14-9ec6-e46a35f4c091",
      "title": "[APP-1012] Soniox 끝점 최대 지연 1.5초와 실시간 화자 분리 끄기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/428"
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
      "startedAt": "2026-10-08T07:57:28.792Z",
      "endedAt": "2026-10-08T08:08:00.824Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T08:08:00.824Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1011",
        "title": "PRO-57 마무리 정리가 남았다 (qa-kit, 테스트, docs 다이어그램)"
      },
      {
        "id": "APP-1018",
        "title": "쉬지 않고 말할 때 Soniox 끝점 지연이 길어 발화 확정이 늦다"
      },
      {
        "id": "APP-962",
        "title": "배포 후 점검 — 헬스체크 · 로그 키 · 대시보드 · 알림"
      },
      {
        "id": "APP-1007",
        "title": "REST·WebSocket 계약 정리가 밀려 있다 (경로 재배치, 페이지네이션 통일, 미사용 엔드포인트)"
      }
    ],
    "duplicateOf": null
  }
}
```
