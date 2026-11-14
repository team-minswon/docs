# APP-1621 — 서버 감사 후속 — 재현 오류 최소 수정과 중복 코드 정리

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1621/서버-감사-후속-재현-오류-최소-수정과-중복-코드-정리)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

서버 감사에서 나온 후보를 모두 방어하면 새로운 상태·설정과 테스트가 늘어납니다. 사용자는 실제 위험과 수정 비용을 기준으로 범위를 줄여 처리하도록 지시했습니다. 최신 dev와 대조해 이미 반영된 항목은 제외하고, 정상 운영 절차에서 틀린 결과를 내는 오류와 기존 코드 재사용·삭제로 끝나는 중복만 수정합니다.

## 하는 것

- [X] 문의 답변의 최초 알림 판단을 직렬화하고 답변·읽음 시각이 트랜잭션 시작 시각으로 역전되는 문제를 수정합니다.
- [X] 녹음 삭제 스크립트가 계획한 버킷과 다른 버킷에 적용되지 않게 합니다.
- [X] 배포 워크플로가 이번 배포의 성공·롤백을 판단하게 합니다.
- [X] Redis 릴레이 실행기의 종료 소유권을 정리하고 기존 MDC decorator를 재사용합니다.
- [X] 문서 설명 분기는 최신 dev에서 이미 수정된 것을 확인했습니다. 참여자 응답 descriptor 두 곳은 기존 NoteDocumentation helper로 합쳤습니다.
- [X] 실제 조건을 실행하지 않는 중복 테스트와 낡은 설정 안내를 작은 범위에서 정리합니다.

## 안 하는 것

* 녹음 버퍼 제한·재연결 상태 회수 정책·인코딩 전체 마감 설계 변경
* 스키마 통합·테이블 및 열 삭제·모듈 재편·새 공통 프레임워크
* 극단값을 위한 추가 검증과 커버리지 숫자를 올리는 테스트
* 운영 DB·버킷의 데이터 변경

## 완료 기준

- [X] 수정한 동시성·배포·삭제 분기의 재현 검증이 통과합니다.
- [X] 기존 인증·검증·계약 동작을 유지하고 불필요한 구현 및 테스트 중복이 줄어듭니다.
- [X] spotlessCheck build를 통과하고 변경·보류 항목을 결과에 구분해 기록합니다.

선행: 없음
후속: 없음

## 검증 결과

* PR <pull-request id="24fd9d37-c14e-4e72-b84e-a41b489df869" label="\[APP-1621\] 서버 감사 후속 — 재현 오류 최소 수정과 중복 코드 정리" href="https://linear.app/minswon/review/app-1621-%EC%84%9C%EB%B2%84-%EA%B0%90%EC%82%AC-%ED%9B%84%EC%86%8D-%EC%9E%AC%ED%98%84-%EC%98%A4%EB%A5%98-%EC%B5%9C%EC%86%8C-%EC%88%98%EC%A0%95%EA%B3%BC-%EC%A4%91%EB%B3%B5-%EC%BD%94%EB%93%9C-%EC%A0%95%EB%A6%AC-e0e1777fc2b7" />를 dev에 병합했습니다. 병합 커밋은 `de781a53e200fa39e45abef73463c2f97e388615`이며 [운영 배포](<https://github.com/team-minswon/heymoa-server/actions/runs/43602916649>)를 완료했습니다. ECS 리비전 `176`이 `COMPLETED`이고 태스크와 로드밸런서 대상이 모두 정상입니다.
* `./gradlew --parallel spotlessCheck build`: 4,889개 테스트, 실패·오류·스킵 0개입니다.
* `./gradlew clean openapi3`: 174개 경로를 생성했고, 생성된 OpenAPI 전체가 변경 전과 같습니다.
* `python3 scripts/test_purge_legacy_recordings.py`: 2개 테스트 통과입니다.
* 배포 응답 4가지에 실제 AWS CLI의 JMESPath 평가기를 적용해 이번 리비전만 선택하는 것을 확인했습니다. actionlint·shellcheck도 통과했습니다.
* 실제 녹음 삭제와 운영 DB 변경은 하지 않았습니다.

스키마 통합·열 삭제, 녹음 버퍼/세션 회수 정책, 극단값 추가 검증 및 공통 프레임워크 도입은 이번 수정에서 보류했습니다.
```

### Linear 댓글 원문

#### 댓글 53f6b18e-711b-4bd4-b555-ef019d756663

```json
{
  "id": "53f6b18e-711b-4bd4-b555-ef019d756663",
  "attachments": [],
  "createdAt": "2026-11-14T13:58:49.104Z",
  "updatedAt": "2026-11-14T14:13:10.965Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-server/pull/574

**된 것**
- 재현 오류 최소 수정과 중복 정리를 dev에 병합했습니다(`de781a53e200fa39e45abef73463c2f97e388615`).
- 로컬 테스트 4,889개, Python 테스트 2개 및 PR·병합 후 CI가 통과했습니다. OpenAPI 전체는 기존 미러와 같습니다.
- [운영 배포](https://github.com/team-minswon/heymoa-server/actions/runs/43602916649)를 완료했습니다. ECS 리비전 `176`이 `COMPLETED`이며 요청한 커밋 이미지로 실행됩니다. desired/running 1, pending 0, 컨테이너와 로드밸런서 대상 모두 정상입니다.

**안 된 것**
- 스키마 재설계·녹음 버퍼 정책·극단값 추가 방어는 합의한 기준에 따라 보류했습니다.
- 실제 녹음 삭제와 운영 DB 데이터 변경 시험은 하지 않았습니다.

**설계와 달라진 것**
- 문서 설명 분기는 최신 dev에서 이미 수정돼 있어 중복 수정하지 않았습니다.
```

#### 댓글 42d6d6de-6706-4fb1-8753-eaf9a699756a

```json
{
  "id": "42d6d6de-6706-4fb1-8753-eaf9a699756a",
  "attachments": [],
  "createdAt": "2026-11-14T13:38:56.974Z",
  "updatedAt": "2026-11-14T13:38:56.954Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
최신 origin/dev 기준으로 작업합니다. 기존 감사 체크아웃 이후 반영된 변경부터 대조하고, 재현 오류와 기존 helper 재사용·삭제로 끝나는 정리만 적용합니다.
문의 답변 경합 → 삭제·배포 스크립트 → 실행기 소유권·중복 순으로 수정하고, 관련 검증 뒤 전체 spotlessCheck build를 실행합니다.
DB migration과 녹음 상태·버퍼 정책 변경은 이번 범위에서 제외합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1621",
  "uuid": "b8966503-b897-43c3-9c5b-174b887e02e7",
  "title": "서버 감사 후속 — 재현 오류 최소 수정과 중복 코드 정리",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1621/서버-감사-후속-재현-오류-최소-수정과-중복-코드-정리",
  "gitBranchName": "feature/app-1621-서버-감사-후속-재현-오류-최소-수정과",
  "createdAt": "2026-11-14T13:38:40.069Z",
  "updatedAt": "2026-11-14T14:13:09.341Z",
  "archivedAt": null,
  "completedAt": "2026-11-14T13:58:22.729Z",
  "startedAt": "2026-11-14T13:38:40.146Z",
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
      "id": "3265b9f3-3dde-4654-b1b8-4598308f348d",
      "title": "[APP-1621] 서버 감사 후속 — 재현 오류 최소 수정과 중복 코드 정리",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/574"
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
      "startedAt": "2026-11-14T13:38:40.069Z",
      "endedAt": "2026-11-14T13:58:22.746Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-14T13:58:22.746Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1621",
  "uuid": "b8966503-b897-43c3-9c5b-174b887e02e7",
  "title": "서버 감사 후속 — 재현 오류 최소 수정과 중복 코드 정리",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-14T13:38:40.069Z",
  "updatedAt": "2026-11-14T14:13:09.341Z",
  "url": "https://linear.app/minswon/issue/APP-1621/서버-감사-후속-재현-오류-최소-수정과-중복-코드-정리"
}
```
