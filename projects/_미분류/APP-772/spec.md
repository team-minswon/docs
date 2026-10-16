# APP-772 — 화자 분리가 옛 모델 precision-2 로 돌고 있어, 새 회의 전부의 화자 구분이 기본 모델에 묶여 있습니다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-772/화자-분리가-옛-모델-precision-2-로-돌고-있어-새-회의-전부의-화자-구분이-기본-모델에-묶여-있습니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 증상

운영 server 는 pyannote `POST /diarize` 의 `model` 을 코드 기본값 `precision-2` 로 보낸다. 운영 태스크 정의 td:63 에 `PYANNOTE_MODEL` 이 없고, Secrets Manager `heymoa/server/prod`·`heymoa/server/dev` 에도 모델 키가 없다(2026-09-30 확인). docs 에는 모델 선택 결정이 없고 「`precision-2` vs `community-1`, 가격·정확도를 콘솔에서」가 미결로 남아 있다. `precision-3` 은 코드가 허용만 한다.

## 하는 것

- [ ] 시험 먼저: 기본 설정의 `model` 이 `precision-3` 이어야 한다 — 고치기 전 `precision-2` 로 실패를 본다
- [ ] `application.yml` `PYANNOTE_MODEL` 기본값을 `precision-3` 으로
- [ ] 기본값을 단언하는 시험 갱신(`DiarizationPropertiesTest`, `AssembleDiarizationJobServiceIT`)
- [ ] `precision-3` 이 거절하는 옵션 조합이 기본 설정에 없는지 기동 검증으로 확인(`confidence` 비움)
- [ ] lab(진짜 pyannote)에서 회의 종료 뒤 화자 분리가 SUCCEEDED 로 끝나는지 확인

## 완료 기준

- [ ] lab 에서 `diarization_jobs` 가 SUCCEEDED, `diarization_turns` 가 채워지고 제출 요청의 `model` 이 `precision-3`
- [ ] 운영 배포 뒤 새 회의의 화자 분리 실패율이 배포 전과 같다

## SLI · SLO

| SLI | 목표 | 어디서 |
| -- | -- | -- |
| 화자 분리 잡 SUCCEEDED 비율(종료된 회의 중) | 배포 전 값 이상 | server DB `diarization_jobs.outcome` |

---

* 저장소: heymoa-server
* 관련: <issue id="451ebd0b-f73a-4c12-8bee-ce21e157372f" href="https://linear.app/minswon/issue/APP-693/pyannotesoniox-요청-옵션-설정화와-화자-분리-원본-결과-보존">APP-693</issue>(모델·옵션을 설정으로 뺌), <issue id="ce841852-4f2d-4382-9b08-47310a460006" href="https://linear.app/minswon/issue/APP-768/실시간-분석이-새-버림-사유를-만나면-server-가-400-으로-거절하고-회의-분석이-시작되지-않습니다">APP-768</issue>(같이 나가는 화자 원문 보관)
* 가격·정확도는 확인하지 못했다. 사용자 결정으로 바꾼다.
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-772",
  "uuid": "d3763815-79a2-45bc-bb83-62581339ec1f",
  "title": "화자 분리가 옛 모델 precision-2 로 돌고 있어, 새 회의 전부의 화자 구분이 기본 모델에 묶여 있습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-772/화자-분리가-옛-모델-precision-2-로-돌고-있어-새-회의-전부의-화자-구분이-기본-모델에-묶여-있습니다",
  "gitBranchName": "feature/app-772-화자-분리가-옛-모델-precision-2-로-돌고-있어-새-회의",
  "createdAt": "2026-09-30T04:51:19.653Z",
  "updatedAt": "2026-09-30T05:02:18.423Z",
  "archivedAt": null,
  "completedAt": "2026-09-30T05:02:18.392Z",
  "startedAt": "2026-09-30T04:51:19.789Z",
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
      "id": "5c576644-1088-4542-b648-a4d1a72e71a7",
      "title": "[APP-772] 화자 분리 기본 모델을 precision-3 으로",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/306"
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
      "startedAt": "2026-09-30T04:51:19.653Z",
      "endedAt": "2026-09-30T05:02:18.414Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-30T05:02:18.414Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
