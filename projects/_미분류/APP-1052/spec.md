# APP-1052 — Actions 저장공간 한도에 걸려 dev·main push 의 이미지 빌드가 jar 업로드에서 실패한다

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1052/actions-저장공간-한도에-걸려-devmain-push-의-이미지-빌드가-jar-업로드에서-실패한다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

2026-10-10 dev push 의 `Build and format` 이 `Upload boot jar` 에서 `Artifact storage quota has been hit` 로 죽고 `Build and push image` 가 건너뛰어졌다(run 38028520286, 재실행도 같음). 새 이미지가 ECR 에 올라가지 않아 배포를 못 한다.

원인: 조직 월 Actions 저장공간 포함분(0.5GB ≈ 372 GB·시간)을 10월 누계 733 GB·시간으로 넘겼다. 9월은 58.6 이었다. 9-28 <issue id="8f0c3f80-ca86-4c74-a742-6a4eddb53668" href="https://linear.app/minswon/issue/APP-745/server-ci-가-같은-코드를-두-번-컴파일하고-이미지-캐시가-매번-비어-한-판이-95분-걸린다">APP-745</issue>(<pull-request id="894d165e-cf23-4a67-97a7-bf7fa875326a" href="https://linear.app/minswon/review/app-745-ci-이미지-잡이-build-잡의-jar-를-재사용하고-레이어-캐시를-판-사이에-유지-697bb727aa62">team-minswon/heymoa-server#290</pull-request>)이 build→image 사이에 jar(110MB)를 아티팩트로 넘기게 바꾼 뒤 서버 사용량이 약 6배가 됐고, web 데스크톱 빌드(10-05 이후 3.6GB, 보관 90일)가 겹쳤다. 아티팩트를 모두 지워도 이미 쌓인 GB·시간은 줄지 않아 월말까지 막힐 수 있다. 돈은 내지 않기로 했다.

## 방향

* server: jar 를 아티팩트 대신 Actions 캐시(`actions/cache`, 저장소당 10GB·별도 한도)로 build→image 잡 사이에 넘긴다. 잡 분리와 권한 분리는 유지한다.
* server·ai: 도커 빌드 기록 아티팩트는 이미 서버에서 끔(<pull-request id="afd6dc4d-26af-48c9-af5d-620b5cad0978" href="https://linear.app/minswon/review/app-1051-도커-빌드-기록-아티팩트-업로드를-끕니다-b116bdb63269">team-minswon/heymoa-server#445</pull-request>). ai 도 끄고 남은 기록을 지운다.
* web: 보관 기간 3일(b0b1989) — 완료.

## 이미 한 것

오래된 `boot-jar`·`*.dockerbuild`(server), 데스크톱 빌드 18개(web, 3.6GB) 삭제.
```

### Linear 댓글 원문

#### 댓글 8cb16e98-de7a-4e53-a78f-0bd9fa5a7727

```json
{
  "id": "8cb16e98-de7a-4e53-a78f-0bd9fa5a7727",
  "attachments": [],
  "createdAt": "2026-10-10T06:14:34.473Z",
  "updatedAt": "2026-10-10T06:14:34.452Z",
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
## 완료

- server: jar 를 아티팩트 대신 Actions 캐시로 넘김 (heymoa-server#446, 233a769a2). dev push run 38029835810 에서 `Save boot jar` → `Restore boot jar` → `Build and push` 모두 성공, 아티팩트 0개, 이미지 잡 28초.
- server: 도커 빌드 기록 업로드 끔 (#445).
- ai: 도커 빌드 기록 업로드 끔 (heymoa-ai#260, 4cbed6c0). dev push run 38030187372 성공, 아티팩트 0개. 기존 기록 100개 삭제.
- web: 데스크톱 빌드 `retention-days: 3` (b0b1989), 기존 18개(3.6GB) 삭제.

## 남은 것

- 10월 누계(733 GB·시간)는 줄지 않는다. 새 아티팩트가 거의 없으므로 더는 늘지 않는다.
- 캐시가 저장공간 한도에 안 걸린다는 것은 이번 run 으로 확인했다(아티팩트 한도가 막힌 상태에서 성공).
- web 데스크톱 빌드를 다시 돌리면 3일 보관으로 약 600MB 가 잠깐 쌓인다. 한도 확인 필요.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1052",
  "uuid": "2037a913-cab4-43c8-ad2a-5020baad293c",
  "title": "Actions 저장공간 한도에 걸려 dev·main push 의 이미지 빌드가 jar 업로드에서 실패한다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1052/actions-저장공간-한도에-걸려-devmain-push-의-이미지-빌드가-jar-업로드에서-실패한다",
  "gitBranchName": "feature/app-1052-actions-저장공간-한도에-걸려-devmain-push-의-이미지",
  "createdAt": "2026-10-10T06:03:01.571Z",
  "updatedAt": "2026-10-10T06:14:34.452Z",
  "archivedAt": null,
  "completedAt": "2026-10-10T06:07:16.764Z",
  "startedAt": "2026-10-10T06:03:01.655Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "heymoa-server",
    "Bug"
  ],
  "attachments": [
    {
      "id": "98a04ec7-2323-44bc-ae9c-8fcdc9640016",
      "title": "[APP-1052] 도커 빌드 기록 아티팩트 업로드 끄기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/260"
    },
    {
      "id": "16d52623-342b-4ee7-8f11-90af85bbada1",
      "title": "[APP-1052] build→image 잡 사이 jar 를 아티팩트 대신 Actions 캐시로 넘깁니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/446"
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
      "startedAt": "2026-10-10T06:03:01.571Z",
      "endedAt": "2026-10-10T06:07:16.784Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-10T06:07:16.784Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
