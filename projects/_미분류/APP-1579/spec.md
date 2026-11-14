# APP-1579 — 메뉴 막대 설정으로 이동한 뒤 웹 설정에 빈 앱 업데이트 화면이 남아 있습니다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1579/메뉴-막대-설정으로-이동한-뒤-웹-설정에-빈-앱-업데이트-화면이-남아-있습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

네이티브 설정을 지원하는 앱에서도 웹 설정에 앱 업데이트 메뉴와 버튼 하나뿐인 큰 화면이 남아 있습니다. 메뉴 막대에서 설정하도록 바꾼 사용자 요청과 맞지 않는 중복 진입점입니다.

## 하는 것

* 네이티브 설정을 지원하는 앱에서는 웹 설정의 앱 업데이트 메뉴와 빈 중간 화면을 제거합니다.
* 기존 appUpdates 주소는 빈 웹 설정을 띄우지 않고 네이티브 설정으로 연결합니다.
* 네이티브 설정이 없는 구버전의 기존 업데이트·안전 차단 UI는 보존합니다.

## 안 하는 것

네이티브 바이너리 변경과 자동 업데이트·녹음 보호 정책 변경은 하지 않습니다.

## 완료 기준

* 한국어·영어에서 새 앱의 중복 메뉴가 보이지 않고 기존 주소가 네이티브 설정으로 연결됩니다.
* 구버전의 다운로드·자동 업데이트·재시작 보호 검사가 통과합니다.
* 웹 검사를 통과하고 운영에 배포합니다.

사용자가 실제 설치 앱에서 만난 중복 화면이므로 Medium으로 둡니다.
```

### Linear 댓글 원문

#### 댓글 100776fb-273c-4f07-bab4-be2878302ffc

```json
{
  "id": "100776fb-273c-4f07-bab4-be2878302ffc",
  "attachments": [],
  "createdAt": "2026-11-11T12:12:38.592Z",
  "updatedAt": "2026-11-11T12:33:44.785Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/cea371a
운영: d01a8a85d96c8cf60a30a6b2066e4e3df2a4e05a / Vercel dpl_2HDB6gaJoztZhF23gnUtQHJ2GXYk READY, heymoa.app 연결

**된 것**
- 새 앱의 웹 설정에서 중복 앱 업데이트 메뉴·빈 화면을 제거했고 구버전 UI는 보존했습니다.
- 예전 주소는 웹 창과 URL을 정리한 뒤 안내의 명시적 클릭으로 네이티브 설정을 엽니다. 실제 preload와 같은 사용자 제스처 보호 및 동기·비동기 오류를 검사했습니다.
- KO/EN·StrictMode·동기 오류를 포함해 웹 단위3,669개, 브라우저307+인증11+OAuth27개, 타입·빌드·lint0오류(기존경고2개), 최종 업데이트E2E4개를 통과했습니다.
- 실제 claude-opus-5-5 두 역할 검토와 차단 결함 재검토를 마쳤습니다.
- 운영 반영 후 실제 /Applications/HeyMoa.app0.1.6에서 계정 설정을 열어 중복 항목이 없는 것을 확인하고 보시던 프로젝트 화면으로 복귀했습니다. 이후 앱 내 업데이트로0.1.7이 설치된 뒤에도 메뉴 제거를 확인했습니다.

**안 된 것**
- 구버전0.1.4의 물리 설치 앱을 별도로 수동 조작하지 않았습니다. 해당 다운로드·자동 업데이트·재시작 보호는 브라우저 검사로 유지했습니다.

**설계와 달라진 것**
- 예전 주소의 자동 네이티브 호출은 제스처 보호와 충돌하므로 작은 안내의 action으로 연결했습니다. 정상 메뉴에는 중복 항목이 없습니다.
```

#### 댓글 685cf7a4-9d63-4949-8d98-66813dab1305

```json
{
  "id": "685cf7a4-9d63-4949-8d98-66813dab1305",
  "attachments": [],
  "createdAt": "2026-11-11T12:02:57.152Z",
  "updatedAt": "2026-11-11T12:02:57.134Z",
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
추가 Opus5.5 검토에서 실제 preload의 사용자 제스처 검사가 effect의 자동 호출을 동기로 거부하는 경로를 발견했습니다.
예전 주소는 빈 웹 화면과 URL을 정리한 뒤, 작은 안내의 설정 열기 버튼으로 네이티브에 연결하도록 수정했습니다. 정상 메뉴에서는 중복 항목 자체가 보이지 않습니다.
네이티브 보호를 완화하지 않았고, 목도 실제처럼 사용자 활성화가 없으면 동기로 실패하도록 맞췄습니다. 오류를 잡는 검사와 StrictMode 중복 안내 검사도 보강했습니다.
```

#### 댓글 3daa8431-c15a-4fb8-8f70-f4e8b85170ab

```json
{
  "id": "3daa8431-c15a-4fb8-8f70-f4e8b85170ab",
  "attachments": [],
  "createdAt": "2026-11-11T11:45:29.477Z",
  "updatedAt": "2026-11-11T11:45:29.461Z",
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
새 앱에서 버튼 하나만 남은 중복 설정을 제거합니다.
웹 설정의 앱 업데이트 항목은 네이티브 설정이 없는 구버전에서만 유지합니다.
기존 주소는 웹 다이얼로그를 띄우지 않고 바로 네이티브 설정을 연 뒤 주소를 정리합니다.
한국어·영어와 구버전 업데이트 보호 검사를 확인해 웹으로 배포합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1579",
  "uuid": "a8fb4dc5-e10c-48ca-b089-116e9bae2435",
  "title": "메뉴 막대 설정으로 이동한 뒤 웹 설정에 빈 앱 업데이트 화면이 남아 있습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1579/메뉴-막대-설정으로-이동한-뒤-웹-설정에-빈-앱-업데이트-화면이-남아-있습니다",
  "gitBranchName": "feature/app-1579-메뉴-막대-설정으로-이동한-뒤-웹",
  "createdAt": "2026-11-11T11:45:09.169Z",
  "updatedAt": "2026-11-11T12:33:44.785Z",
  "archivedAt": null,
  "completedAt": "2026-11-11T12:12:10.066Z",
  "startedAt": "2026-11-11T11:45:09.242Z",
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
    "Bug"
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
      "startedAt": "2026-11-11T11:45:09.169Z",
      "endedAt": "2026-11-11T12:12:10.085Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T12:12:10.085Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "parentId": "APP-1567",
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
  "id": "APP-1579",
  "uuid": "a8fb4dc5-e10c-48ca-b089-116e9bae2435",
  "title": "메뉴 막대 설정으로 이동한 뒤 웹 설정에 빈 앱 업데이트 화면이 남아 있습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": "APP-1567",
  "createdAt": "2026-11-11T11:45:09.169Z",
  "updatedAt": "2026-11-11T12:33:44.785Z",
  "url": "https://linear.app/minswon/issue/APP-1579/메뉴-막대-설정으로-이동한-뒤-웹-설정에-빈-앱-업데이트-화면이-남아-있습니다"
}
```
