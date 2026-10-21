# APP-1154 — 회의 타임라인 전환 개선과 긴 항목 추가 시 하단 추종 유지

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1154/회의-타임라인-전환-개선과-긴-항목-추가-시-하단-추종-유지)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

회의 타임라인과 데스크톱 메뉴 막대에서 항목 추가·내용 변경·근거 펼침이 갑자기 바뀌어 보입니다. 회의 중에는 하단을 따라가다가 긴 항목이 나타난 뒤 추종이 끊긴다는 제보가 있습니다. 사용자가 위를 읽으려는 동작을 지키면서 새 내용을 부드럽게 따라가도록 개선합니다. 사용성 개선으로 우선순위는 Medium으로 둡니다.

## 하는 것

* 웹·메뉴 막대의 항목·내용 갱신·펼침 흐름을 확인하고 기존 모션 패턴으로 짧고 일관된 전환을 제공합니다.
* 하단에 있던 사용자는 긴 항목, 늦게 반영되는 높이 변화에도 하단을 유지합니다.
* 직접 위로 스크롤한 사용자는 자동 이동하지 않으며 기존 최신 위치 복귀 동작을 유지합니다.
* 동작 줄이기 설정과 초기 목록·종료된 회의·필터·관계 이동 동작을 보존합니다.

## 안 하는 것

* 실제 회의 데이터·녹음·권한·서버 계약 변경과 모든 화면의 전역 스크롤 재작성은 하지 않습니다.
* 다운로드 화면과 첫 녹음 권한 개선은 별도 이슈입니다.

## 완료 기준

- [X] 긴 항목과 애니메이션 중 높이 변화에서 하단 추종 회귀를 재현하고 테스트로 방지합니다.
- [X] 수동 스크롤·복귀·종료 노트·메뉴 막대 갱신을 확인합니다.
- [X] 단위 테스트·lint·typecheck·build·E2E와 코드 리뷰가 통과합니다.
```

### Linear 댓글 원문

#### 댓글 ae0af990-4a32-4d19-a714-1f7525f0e40c

```json
{
  "id": "ae0af990-4a32-4d19-a714-1f7525f0e40c",
  "attachments": [],
  "createdAt": "2026-10-16T17:29:21.991Z",
  "updatedAt": "2026-10-16T17:29:21.961Z",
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
반영: 웹 main/dev `9eb1a72d`, 데스크톱 [0.1.2 공개 릴리스](https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.2). 문서 검증 기록은 docs main `efc3117c`에 반영했습니다.

웹·메뉴 막대의 타임라인 전환과 늦은 높이 변경 시 하단 추종을 개선했습니다. 수동으로 위를 읽을 때는 위치를 유지합니다. 긴 항목·펼침·수동 스크롤 회귀 E2E 통과. 웹 2497개, E2E 109개, 데스크톱 136개 검사와 lint·typecheck·build·리뷰 통과.

Mac 배포 파일은 서명·공증과 공개 파일 해시 검증을 통과했습니다. Homebrew도 0.1.2로 갱신했습니다.
```

#### 댓글 49314a5c-a525-40ea-89ba-d485dee62499

```json
{
  "id": "49314a5c-a525-40ea-89ba-d485dee62499",
  "attachments": [],
  "createdAt": "2026-10-16T16:05:18.914Z",
  "updatedAt": "2026-10-16T16:05:18.892Z",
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
로컬 구현·검증 완료: `84db87c` (`feature/app-1154-timeline-motion-follow`). minswon-official로 커밋했으며 dev/main 머지·push·배포는 하지 않았습니다.

**된 것**
- 웹의 늦은 높이 변화와 메뉴 막대의 갱신에서 추종 의도를 보존합니다. 위로 입력한 뒤 같은 위치의 지연 이벤트가 와도 다시 붙지 않습니다. 관계 항목으로 이동할 때 자동 추종을 먼저 끕니다.
- 첫 목록은 즉시 표시하고 새 항목만 짧게 나타납니다. 메뉴 막대는 본문·근거 갱신과 행 높이도 짧게 연결합니다. 기존 그룹·근거 펼침, 종료 노트의 맨 위 초기 위치, 동작 줄이기 설정을 유지합니다.
- 검증: 웹 단위 2472개, 네이티브 전체 130개, MSW Chromium E2E 106개, lint·typecheck·build 통과. lint에는 기존 TanStack Virtual 경고 한 개가 있습니다. codex review --base dev에서 명확한 회귀 지적이 없었습니다.

**안 된 것**
- 실제 macOS 앱의 진행 중 회의에서 새 버전을 검증하지 않았습니다. 실제 사용자 회의·녹음·권한은 변경하지 않았습니다.
- 메뉴 막대 변경은 새 데스크톱 빌드가 필요합니다. 원격 웹 배포만으로 반영되지 않습니다.

**설계와 달라진 것**
- 사용자의 추가 요청에 따라 기존 ‘새 항목 등장 효과 없음’ 지침을 짧은 등장 효과로 바꾸고 DESIGN.md를 함께 수정했습니다. 전체 목록의 첫 표시는 움직이지 않습니다.
```

#### 댓글 f7fd1195-d8fd-4eb5-ab2d-908ce8c41e44

```json
{
  "id": "f7fd1195-d8fd-4eb5-ab2d-908ce8c41e44",
  "attachments": [],
  "createdAt": "2026-10-16T16:01:50.947Z",
  "updatedAt": "2026-10-16T16:01:50.930Z",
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
사용자가 지정한 종료 노트를 읽기 전용으로 확인했습니다(200개 항목·여러 안건·긴 본문). 실제 노트·녹음·권한은 변경하지 않았습니다.

확인한 원인: 웹은 라이브 목록의 ResizeObserver에서 하단을 보정하지 않고, 하단 거리가 180px를 넘는 scroll 이벤트를 이탈로 판정했습니다. 메뉴 막대는 매초 갱신 때 거리로 추종 의도를 다시 덮어써 작은 위 스크롤도 다시 붙었습니다.

구현: 높이 증가와 사용자 이동을 구분하고, 목록·뷰포트의 늦은 높이 변화를 추종합니다. 위로 입력한 순간에는 중단하며, 맨 아래로 버튼으로 복귀합니다. 기존 그룹·근거 펼침은 유지하고 새 항목과 메뉴 막대의 내용 갱신에 짧은 전환을 추가했습니다. 첫 목록·동작 줄이기 설정은 움직이지 않습니다.

검증 중: 관련 웹 36개, 메뉴 막대 포함 네이티브 전체 130개 통과. 전체 웹 gate와 별도 MSW Chromium E2E를 수행하고 있습니다. 메뉴 막대 변경은 새 데스크톱 빌드가 있어야 사용자에게 반영됩니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1154",
  "uuid": "f5efc4d8-2f88-4c6f-8e77-9b030ec898cc",
  "title": "회의 타임라인 전환 개선과 긴 항목 추가 시 하단 추종 유지",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1154/회의-타임라인-전환-개선과-긴-항목-추가-시-하단-추종-유지",
  "gitBranchName": "feature/app-1154-회의-타임라인-전환-개선과-긴-항목-추가-시-하단",
  "createdAt": "2026-10-16T15:56:52.595Z",
  "updatedAt": "2026-10-16T17:29:38.860Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T17:29:23.387Z",
  "startedAt": "2026-10-16T15:56:52.686Z",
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
      "startedAt": "2026-10-16T15:56:52.595Z",
      "endedAt": "2026-10-16T17:29:23.404Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T17:29:23.404Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-55] 데스크톱 회의 사운드 캡처",
  "projectId": "2778ac3d-e4fa-477a-96c3-2212e9685eb7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1122",
        "title": "종료된 회의의 타임라인을 항목이 접힌 채 맨 위부터 보여줍니다"
      },
      {
        "id": "APP-1131",
        "title": "타임라인의 안건 그룹을 열고 닫을 때 애니메이션을 줍니다"
      }
    ],
    "duplicateOf": null
  }
}
```
