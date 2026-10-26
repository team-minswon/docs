# 워크스페이스 용어 사전을 저장하고 연결 맥락에 합친다

> **변경(2026-10-18, 사용자 결정)**: 프로젝트 용어 사전은 하지 않기로 했다. 이 문서의 프로젝트 쪽(`project_terms`, 프로젝트 경로, `inWorkspace`, `TERM_IN_WORKSPACE`)은 APP-1226 에서 제거됐다 — 아래는 워크스페이스 사전 기준으로 정리한 것이다. 일괄 추가는 [APP-1226](../APP-1226/spec.md).

- 이슈: [APP-1187](https://linear.app/minswon/issue/APP-1187)
- 프로젝트: [PRO-61 전사 인식 맥락과 용어 사전](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 있음 — 워크스페이스 용어 조회 · 추가 · 삭제. 스키마는 `openapi3-server.yml` 이 정본

## 무엇이 문제인가

제품명 · 사내 용어 · 영어 약어를 인식에 알려 줄 자리가 없다.

## 이렇게 만든다

- **저장**: 표 `workspace_terms`. 용어 한 줄이 한 행이고 순서를 보존한다. 워크스페이스 삭제와 함께 지워진다(외래키).
- **API 는 항목 단위다.** 목록 통째 교체(PUT)로 하지 않는다. 통째 교체는 두 멤버가 동시에 고치면 한쪽의 추가가 조용히 사라지고(마지막 쓰기 승리), 화면의 낙관적 갱신과 순서가 어긋나면 옛 목록이 새 목록을 덮는다. 항목 단위면 서로 다른 항목에 대한 동시 편집이 충돌하지 않는다.
  - 경로: `/v1/workspaces/{workspaceId}/terms` (삭제는 뒤에 `/{termId}`).
  - 조회 `GET …/terms` → `{ terms: [{ termId, term }], limit }` (한도 200).
  - 추가 `POST …/terms` 본문 `{ term }` → 만들어진(또는 이미 있는) 항목. **멱등이다** — 정규화한 값이 이미 있으면 새로 만들지 않고 그 항목을 돌려준다(새로 만들면 201, 이미 있으면 200 이고 한도여도 200).
  - 삭제 `DELETE …/terms/{termId}` → 이미 없어도 성공(204).
  - 멤버 전원이 읽고 고친다.
- **정규화와 제한**: 앞뒤 공백 · 줄바꿈을 지우고 대소문자를 무시해 중복을 하나로 본다(비교 키 = 대문자로 접은 뒤 소문자, Σ·σ·ς 와 ß 포함 / 정규화한 값에 유니크 제약). 용어 40자, 워크스페이스 200개. 개수 확인은 워크스페이스 행을 잠근 뒤 센다. 넘으면 409 `TERM_LIMIT_EXCEEDED`, 길이 · 빈 값은 400 이다.
- **연결 맥락에 합치기**: APP-1186 의 조립이 참석자 이름 → 워크스페이스 용어 순으로 `terms` 에 싣는다(상한에 걸려도 이름이 먼저 남는다). 같은 용어는 하나만, 글자 합계 상한 안에서만.
- 도메인 모델과 엔티티를 가르는 규약을 따른다(`Model` ↔ `Entity`, 저장은 교체 단위).

## 시험

- 정규화 · 멱등한 추가 · 삭제 멱등 · 개수·길이 초과, 멤버 아닌 사용자 거절, 동시에 두 요청이 한도 직전에 들어올 때 한도를 못 넘는지.
- 문서화 시험과 `clean openapi3` 경로 수 확인, docs 계약 미러.

## 완료 기준

- 사전이 저장되고 조회 · 교체가 되며, 연결 시작 메시지에 합쳐진 용어가 실린다.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1187](https://linear.app/minswon/issue/APP-1187/워크스페이스와-프로젝트에-전사-용어-사전을-둘-곳이-없습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

제품명·사내 용어·영문 약어를 Soniox 에 알려 줄 방법이 없습니다. 용어 사전을 워크스페이스 단계와 프로젝트 단계로 둡니다. 설계: docs `projects/PRO-61-전사-인식-맥락과-용어-사전/spec/APP-1187/spec.md`

## 할 일

* 표 둘: `workspace_terms`·`project_terms`(용어 한 줄 한 행, 정규화한 값에 유니크)
* API는 **항목 단위**입니다(통째 교체 PUT 은 동시 편집에서 한쪽 추가가 사라지고 낙관적 갱신과 순서가 어긋남): 조회 `GET …/terms`, 추가 `POST …/terms`(멱등: 이미 있으면 그 항목을 돌려줌), 삭제 `DELETE …/terms/{termId}`(이미 없어도 204). 워크스페이스·프로젝트 둘 다. 멤버 전원이 읽고 고칩니다. 프로젝트 응답은 용어마다 `inWorkspace`
* 제한: 용어 40자, 워크스페이스 200개, 프로젝트 100개. 개수는 대상 행을 잠근 뒤 셉니다. 넘으면 409 `TERM_LIMIT_EXCEEDED`, 프로젝트에 워크스페이스에 있는 용어를 더하면 409 `TERM_IN_WORKSPACE`
* 연결을 열 때 프로젝트 용어를 앞, 워크스페이스 용어를 뒤로 합쳐 `terms` 에 싣습니다(같은 용어는 하나). 글자 합계 상한 안에서만
* 단위·문서화 시험, 계약 미러

## 하는 일 아닌 것

자동 수집, 용어 가져오기 파일, 관리자 전용 권한
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1187",
  "uuid": "b686ee38-126b-49db-a38c-ea09978ef871",
  "title": "워크스페이스와 프로젝트에 전사 용어 사전을 둘 곳이 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1187/워크스페이스와-프로젝트에-전사-용어-사전을-둘-곳이-없습니다",
  "gitBranchName": "feature/app-1187-워크스페이스와-프로젝트에-전사-용어-사전을-둘-곳이",
  "createdAt": "2026-10-18T07:40:05.288Z",
  "updatedAt": "2026-10-18T08:24:46.518Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T08:24:46.496Z",
  "startedAt": "2026-10-18T07:40:05.388Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "0f305024-dc42-48af-ba74-a201e4492df9",
      "title": "[APP-1187] 워크스페이스·프로젝트 전사 용어 사전과 연결 맥락 병합",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/474"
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
      "startedAt": "2026-10-18T07:40:05.288Z",
      "endedAt": "2026-10-18T08:24:46.513Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T08:24:46.513Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-61] 전사 인식 맥락과 용어 사전",
  "projectId": "eac85311-3cd6-43df-8342-117cf425c9ae",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1188",
        "title": "회의마다 주제와 배경을 적어 전사 인식에 쓸 곳이 없습니다"
      },
      {
        "id": "APP-1189",
        "title": "용어 사전을 설정과 프로젝트 정보에서 볼 화면이 없습니다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-69",
    "uuid": "eac85311-3cd6-43df-8342-117cf425c9ae",
    "name": "[PRO-61] 전사 인식 맥락과 용어 사전",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:50:04.977Z",
    "url": "https://linear.app/minswon/project/pro-61-전사-인식-맥락과-용어-사전-2c37c46d4c87"
  }
}
```


### 댓글



#### 22308de8-b67f-4230-b008-55ca131cecb5


```json
{
  "id": "22308de8-b67f-4230-b008-55ca131cecb5",
  "attachments": [],
  "createdAt": "2026-10-18T08:24:55.426Z",
  "updatedAt": "2026-10-18T08:24:55.390Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/474 — pro-61 브랜치(`pro-61/전사-인식-맥락과-용어-사전`)에 병합, dev 반영은 PRO 단위 병합 때 (squash e20b8e88b)

**된 것**
- 표 `workspace_terms`·`project_terms`(`V20261018_1704__workspace_and_project_terms.sql`, 비교 키 유니크, 워크스페이스·프로젝트 삭제와 함께 CASCADE)
- 항목 단위 API: 워크스페이스 `GET|POST /v1/workspaces/{workspaceId}/terms`, `DELETE …/terms/{termId}` / 프로젝트 `/v1/workspaces/{workspaceId}/projects/{projectId}/terms` 아래 같은 모양. POST 는 멱등(새로 만들면 201, 이미 있으면 200), DELETE 는 없어도 204, 멤버 전원
- 409 `TERM_LIMIT_EXCEEDED`(200/100, 대상 행을 잠근 뒤 셈), 409 `TERM_IN_WORKSPACE`, 400(빈 값·40자 초과), 프로젝트 응답 `inWorkspace`
- 연결 맥락 `terms`: 참석자 이름 → 프로젝트 용어 → 워크스페이스 용어, 대소문자 무시 중복 제거 후 5,000자 상한
- 검증: `spotlessCheck build` 통과(단위·DocsTest·동시 추가/삭제 IT·CASCADE IT), `clean openapi3` 129경로(+4), codex 적대적 리뷰 P2 3건 반영

**안 된 것**
- docs 계약 미러는 APP-1188 까지 끝난 뒤 pro-61 끝에서 한 번에(로컬 커밋). 5,000자 상한의 토큰 기준 실측은 PRD 대로 효과 측정 때

**설계와 달라진 것**
- spec 에 없던 정한 것: 경로(위), POST 201/200 구분, 이미 프로젝트에 있는 항목은 워크스페이스에도 있어도 200(멱등 우선, `inWorkspace=true`), 비교 키는 `uppercase().lowercase()`(Σ·σ·ς, ß), 목록 응답은 `{terms, limit}`
- 이름을 사전보다 앞에 둠(상한에 걸려도 이름이 먼저 남음)
```


#### 7e42de7e-ac43-48f0-bfc7-d56561f2d4ff


```json
{
  "id": "7e42de7e-ac43-48f0-bfc7-d56561f2d4ff",
  "attachments": [],
  "createdAt": "2026-10-18T08:04:55.443Z",
  "updatedAt": "2026-10-18T08:04:55.408Z",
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
착수합니다. (plan 문서는 쓰지 않고 spec 만으로 갑니다 — 한 계통 안에서 끝나는 작업이라 순서 의존이 적습니다.)

**순서**
1. 마이그레이션 `workspace_terms`·`project_terms`(정규화 값 유니크, 워크스페이스·프로젝트 삭제와 함께 CASCADE)
2. 도메인 모델 `WorkspaceTerm`·`ProjectTerm` ↔ 엔티티, 저장소 포트(워크스페이스는 `workspace`, 프로젝트는 `project` 도메인 — 층 순서상 project 가 workspace 를 읽는 방향)
3. 서비스 6개(조회·추가·삭제 × 두 단계)와 컨트롤러 둘. 개수 확인은 워크스페이스/프로젝트 행을 잠근 뒤
4. 예외 `TERM_LIMIT_EXCEEDED`·`TERM_IN_WORKSPACE`(409) 매핑
5. `BuildTranscriptionContextHandler` 가 terms 에 프로젝트→워크스페이스 용어를 합침
6. 단위·문서화·동시성 시험, `clean openapi3` 후 docs 계약 미러

설계: docs `projects/PRO-61-전사-인식-맥락과-용어-사전/spec/APP-1187/spec.md`
```
