# APP-1580 — 메뉴 막대 회의록의 여백과 중첩 배경 때문에 읽는 공간이 부족합니다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1580/메뉴-막대-회의록의-여백과-중첩-배경-때문에-읽는-공간이-부족합니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

실제 설치 앱 캡처에서 최근 회의 목록이 큰 카드로 반복되고, 빈 상태 안내 자리가 목록 위에 남습니다. 타임라인은 좁은 폭에서 시간·안건·본문의 들여쓰기가 크고 선택 배경·근거 카드가 겹쳐 읽기 어렵습니다. 최신 이동 버튼도 본문 위를 가립니다.

## 하는 것

* 회의 목록은 제목과 보조 정보가 구분되는 촘촘한 행으로 구성하고 불필요한 빈칸을 제거합니다.
* 좁은 타임라인의 안건·시각·본문·유형·근거 위계를 정리하고 중첩 카드 배경과 과도한 들여쓰기를 줄입니다.
* 최신 이동은 읽는 내용을 가리지 않고, 상단·하단은 조작에 필요한 높이만 차지하도록 합니다.
* 이동·탭 전환·근거 펼치기에만 짧은 모션을 적용하고 실시간 갱신·동작 줄이기에서는 흔들리지 않도록 합니다.
* 설정 불투명도 범위를20\~100%로 넓히되 기본100%와 기존 저장값은 보존하고 입력·저장·IPC 경계를 함께 맞춥니다.

## 안 하는 것

회의 데이터 분류·접근 권한·녹음 소유권·업데이트 재시작 안전 조건은 바꾸지 않습니다. 새 애니메이션 의존성을 추가하지 않습니다.

## 완료 기준

* 목록·긴 제목·긴 타임라인·근거 펼침·녹음 및 빈 상태를 한국어·영어와 밝은/어두운 환경에서 캡처해 실제 크기로 읽어 봅니다.
* 반복 갱신은 스크롤·펼침·선택을 유지하고, 감소된 모션과 낮은 불투명도 경계 검사가 통과합니다.
* 웹·네이티브 검사 및 릴리스 설치·업데이트 검증 뒤 새 버전으로 배포합니다.

실제 메뉴 막대 읽기 흐름의 사용성 결함이므로 Medium으로 둡니다.
```

### Linear 댓글 원문

#### 댓글 288b34d7-696e-4f75-9810-c47be0b868dd

```json
{
  "id": "288b34d7-696e-4f75-9810-c47be0b868dd",
  "attachments": [],
  "createdAt": "2026-11-11T12:12:39.647Z",
  "updatedAt": "2026-11-11T12:33:45.689Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/d01a8a85d96c8cf60a30a6b2066e4e3df2a4e05a
릴리스: https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.7

**된 것**
- 큰 카드·빈 안내 공간을 제거해420×580창에 회의7개가 보입니다. 안건·시각·본문·근거 인용의 위계를 정리하고 최신 버튼을 하단으로 옮겼습니다.
- 상태 안내는 헤더에 통합하고 최초 조회 실패를 빈 상태로 접지 않습니다. 경고·하트비트·근거 변경에도 읽기 위치와 펼침을 유지합니다.
- 사용자 탐색140ms·근거160ms만 전환하며 동작 줄이기를 따릅니다. 근거를 펼치면 따라가기를 멈추고 최신 이동에서 명시적으로 재개합니다. 숨는 버튼의 키보드 포커스는 본문으로 옮깁니다.
- 불투명도20~100%의 입력·저장·IPC·네이티브 경계를 맞췄습니다. 기본100%와 기존 선택을 보존합니다.
- 네이티브189검사, 웹 단위3,669개, 브라우저307+인증11+OAuth27개, 타입·빌드·lint0오류를 통과했습니다. 실제 claude-opus-5-5 기능/접근성·화면UX 검토의 차단 결함을 수정하고 재검토했습니다.
- KO/EN·밝음/어두움·300px/420px·동작 줄이기 캡처와 모션 시연: /Users/kms/.codex/visualizations/2026/11/11/01a1c8f5-ddc2-7792-a8c1-8ce12e8f17e3/desktop-0.1.7/
- CI43018355953의 Mac·Windows 실제 설치·업데이트·프로필 보존과 보호 검사를 통과해0.1.7을 공개했습니다. 이 Mac도 실제 앱 내 재시작으로0.1.7 최신 상태를 확인했고, 네이티브 설정에서20%까지 조절한 뒤 원래100%로 복원했습니다. 설치된 앱의 서명과 Gatekeeper 평가도 통과했습니다.
- 실제 PostHog에서0.1.7 current 및 불투명도0.2→1.0을 확인했습니다. 공개 파일·Homebrew 후속은 APP-1581에서 완료했습니다.

**안 된 것**
- 실제 트레이 상태 항목의 수동 조작은 CUA 접근 제약으로 수행하지 못했습니다. 팝업은 실제 renderer 캡처·브라우저 및 네이티브 자동검사와 설치 ASAR의 동일 코드 확인으로 검증했습니다. 실제 앱에서는 웹 메뉴 제거·업데이트·로그인 보존·로컬 설정·20% 하한을 조작했습니다.
- Windows 실기기 오디오·SmartScreen은 수동 확인하지 않았습니다. Windows는 서명 없는 베타입니다.

**설계와 달라진 것**
- 근거 펼침을 읽기 의도로 처리해 자동 따라가기를 멈춥니다. 별도의 빈 상태 안내 슬롯은 고정 헤더로 합쳤습니다.
```

#### 댓글 d24cfe21-602a-4adb-ac3a-f67fbdf56170

```json
{
  "id": "d24cfe21-602a-4adb-ac3a-f67fbdf56170",
  "attachments": [],
  "createdAt": "2026-11-11T12:02:58.697Z",
  "updatedAt": "2026-11-11T12:02:58.467Z",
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
실제 claude-opus-5-5 기능·접근성/화면UX 두 역할 검토를 완료했습니다. 최초 read 실패의 가려진 안내, 최신 이동 뒤 키보드 포커스, 근거 펼침 중 자동 따라가기와 문서의 옛 범위를 수정했습니다.
근거를 펼치면 읽기 의도로 보고 자동 따라가기를 멈추고, 최신 이동에서 명시적으로 재개합니다. 키보드 포커스는 숨는 버튼 대신 본문에 유지합니다.
네이티브189검사가 통과했고, 수정한 웹 전체 검사를 다시 진행 중입니다. 검토 재확인 뒤 새 설치 파일을 빌드합니다.
```

#### 댓글 0250893c-dde4-46fc-bfcd-65609d2be3b3

```json
{
  "id": "0250893c-dde4-46fc-bfcd-65609d2be3b3",
  "attachments": [],
  "createdAt": "2026-11-11T11:48:48.061Z",
  "updatedAt": "2026-11-11T11:48:48.046Z",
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
올려주신 실제 캡처를 기준으로 작은 읽기 창의 밀도와 위계를 다시 잡습니다.
목록은 큰 테두리 카드 대신 구분선이 있는 행으로, 안건은 전체 폭 제목으로, 근거는 한 단계 낮은 인용으로 바꿉니다.
본문을 가리는 최신 이동 버튼은 하단 조작부로 옮기고 실시간 갱신의 스크롤·펼침 상태는 유지합니다.
불투명도20~100%와 사용자 동작에만 적용되는 짧은 모션을 구현한 뒤 실제 크기 캡처와 검사를 진행합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1580",
  "uuid": "8ca6edae-c96f-452a-8289-4fce2ef52f6c",
  "title": "메뉴 막대 회의록의 여백과 중첩 배경 때문에 읽는 공간이 부족합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1580/메뉴-막대-회의록의-여백과-중첩-배경-때문에-읽는-공간이-부족합니다",
  "gitBranchName": "feature/app-1580-메뉴-막대-회의록의-여백과-중첩-배경",
  "createdAt": "2026-11-11T11:47:59.249Z",
  "updatedAt": "2026-11-12T07:58:16.418Z",
  "archivedAt": null,
  "completedAt": "2026-11-11T12:12:12.036Z",
  "startedAt": "2026-11-11T11:47:59.409Z",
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
      "startedAt": "2026-11-11T11:47:59.249Z",
      "endedAt": "2026-11-11T12:12:12.093Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T12:12:12.093Z",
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
    "relatedTo": [
      {
        "id": "APP-1601",
        "title": "데스크톱 공개 가이드가 예전 팝업과 자동 업데이트 기본값을 안내합니다"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1580",
  "uuid": "8ca6edae-c96f-452a-8289-4fce2ef52f6c",
  "title": "메뉴 막대 회의록의 여백과 중첩 배경 때문에 읽는 공간이 부족합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": "APP-1567",
  "createdAt": "2026-11-11T11:47:59.249Z",
  "updatedAt": "2026-11-12T07:58:16.418Z",
  "url": "https://linear.app/minswon/issue/APP-1580/메뉴-막대-회의록의-여백과-중첩-배경-때문에-읽는-공간이-부족합니다"
}
```
