# APP-1567 — 데스크톱 회의 팝업 고정·이동·투명도와 업데이트 안내 개선

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1567/데스크톱-회의-팝업-고정이동투명도와-업데이트-안내-개선)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

데스크톱 메뉴 막대 팝업을 회의록을 고르고 읽을 수 있는 작은 앱으로 개선합니다. 녹음 종료·재개·실시간 갱신 때문에 내용과 읽던 위치가 사라지거나 창이 흔들리는 문제를 함께 수정합니다.

## 하는 것

- [X] 기본 최근 회의 목록에서 진행 중·일시정지·시작 전·종료 회의를 선택하고 작은 창 안에서 요약·타임라인을 조회합니다.
- [X] 본 화면과 같은 유형 필터·개수·시각·안건과 실시간 전사를 표시하며 명시적인 열기에서만 큰 앱으로 이동합니다.
- [X] 녹음 중지·재개 후 창과 읽기 상태를 유지하고, 조회 회의와 무관하게 현재 녹음 표시·제어·녹음 회의로 이동을 제공합니다.
- [X] 핀 고정·머리글 드래그·화면 안 위치 복원과 메뉴 막대 로컬 설정의 불투명도 조절을 제공합니다.
- [X] 로딩·오류·빈 상태·스크롤·키보드 초점·전환 효과 및 한·영 설정 표시를 검증합니다.
- [X] 신규·미설정 자동 업데이트 기본 켜짐과 명시적 끄기 보존, 최신 버전 안내 숨김, 녹음·미전송 오디오·미확인 상태의 설치 보호를 유지합니다.
- [X] 실제 설치 앱의 설정 이벤트가 PostHog에 수신되는지 확인합니다.
- [X] 선택별 권한 재확인·범위와 요청 식별자 검증, 늦은 응답 거부, 일시적인 조회 실패 복구와 0.1.5 호환을 검증합니다.

## 완료 기준

- [X] 사용자 요청으로 Claude Opus 5.5 기능·UI/UX·보안 역할별 적대적 검토와 후속 검토를 진행하고 P1·P2를 해결합니다.
- [X] 다른 세션의 <issue id="9cdcc57e-64e6-44a1-8d86-4a7b9ba59928" label="APP-1569" href="https://linear.app/minswon/issue/APP-1569/검토-항목-줄에-수정-표시를-상시로-보이게-한다" /> 변경 위로 rebase하고 웹 단위·타입·lint·빌드·전체 브라우저 및 데스크톱 검사를 통과한 뒤 dev에 병합합니다.

## 안 하는 것

전체 회의 검색과 워크스페이스 간 탐색은 큰 앱을 사용합니다. 작은 창은 현재 범위의 최근 20건, 타임라인 최근 120개로 제한합니다. Windows 코드 서명과 실물 오디오·SmartScreen 수용은 포함하지 않습니다.

공개 릴리스·Homebrew 갱신: <issue id="1a32789f-172a-4a86-bc77-31d3282673cd" label="APP-1574" href="https://linear.app/minswon/issue/APP-1574/데스크톱-016-공개-릴리스와-homebrew-갱신" />. 앞선 0.1.5 배포 기록: <issue id="6efa27c4-8c92-4932-98f6-9e5a25c7edf8" label="APP-1568" href="https://linear.app/minswon/issue/APP-1568/데스크톱-015-공개-릴리스와-homebrew-배포-정보를-갱신합니다" />.
```

### Linear 댓글 원문

#### 댓글 bc9b6309-d7c8-44bf-8d6d-3c9f4f70ee12

```json
{
  "id": "bc9b6309-d7c8-44bf-8d6d-3c9f4f70ee12",
  "attachments": [],
  "createdAt": "2026-11-11T10:46:11.941Z",
  "updatedAt": "2026-11-11T10:46:11.638Z",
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
운영 웹 배포 완료: Vercel `dpl_7GRFFCCe7gLVHwJ8iCeLwuoe8HWq`가 READY이며 소스 `32d53bf34c5f36debe44f481152ed00c58914037`, heymoa.app/www.heymoa.app alias를 확인했습니다. [배포 검사](https://vercel.com/minswon/heymoa-web/7GRFFCCe7gLVHwJ8iCeLwuoe8HWq). 데스크톱0.1.6은 [Actions43005956446](https://github.com/team-minswon/heymoa-web/actions/runs/43005956446)에서 같은 소스로 패키징·서명·OS 업데이트 검증을 진행하며 아직 공개 전입니다.
```

#### 댓글 50d51edc-1cde-4889-a989-e2515d28eb1b

```json
{
  "id": "50d51edc-1cde-4889-a989-e2515d28eb1b",
  "attachments": [],
  "createdAt": "2026-11-11T10:43:01.013Z",
  "updatedAt": "2026-11-11T10:43:00.717Z",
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
⑤ dev에 squash 병합했습니다: `32d53bf3`(다른 세션 APP-1569 `39e43735` 보존). 최종 f616be84와 병합 트리의 변경이 동일합니다. 웹 단위 300파일/3,659개, 데스크톱 186개, 브라우저 일반301+인증11+OAuth27, 타입·lint(기존 경고2개)·제품 빌드 통과했습니다. 최종 전체 브라우저 실행에서는 단독 재시도 없이 전부 통과했습니다. Claude Opus 5.5 역할별 검토 및 최종 좁힌 검토에서 이전 P2의 해소를 확인했습니다. 아직 운영 웹과 0.1.6 바이너리는 배포 전이며, 사용자 승인에 따라 이어서 main 배포와 APP-1574 릴리스를 진행합니다.
```

#### 댓글 d13edf0c-5097-463d-b198-e05492fc55a9

```json
{
  "id": "d13edf0c-5097-463d-b198-e05492fc55a9",
  "attachments": [],
  "createdAt": "2026-11-11T10:41:00.788Z",
  "updatedAt": "2026-11-11T10:41:00.752Z",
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
④ 최종 후속 검토: f616be84를 Claude Opus 5.5로 재검토했고(modelUsage 확인), 이전 P2의 해소를 확인했습니다. 키보드 일시정지 후 초점 유실은 수정 전 실제 Chromium에서 재현한 뒤 수정 후 목록·상세 양쪽 회귀 검사를 통과했습니다. 복구 후 3초 폴링 중단도 단위 검사로 잠갔습니다. 남은 P3(실패한 RPC 뒤 키보드 초점 재시작, 메뉴 라벨의 최대 1초 지연, 재현되지 않은 좁은 응답 경합)은 머지를 막지 않는 한계로 기록합니다. 불투명도 텔레메트리는 사용자께서 이벤트 수신 검증을 요청한 범위이며 ‘설정에서만 조절’은 제어 위치 기준이라 전송 금지로 해석하지 않았습니다. 최종 웹 단위 3,659개·데스크톱 186개·타입·lint·빌드 통과. 직전 전체 브라우저 실행의 e2e/agent-connections.spec.ts:137은 병렬에서 1회 실패하고 파일 단독 --workers=1 재실행 3개 모두 통과했습니다. 현재 최종 커밋으로 전체 브라우저 검사를 다시 진행하며 해당 검사도 병렬에서 통과했습니다.
```

#### 댓글 64b05bf7-34d6-4463-8f3f-5a3d08ca77f4

```json
{
  "id": "64b05bf7-34d6-4463-8f3f-5a3d08ca77f4",
  "attachments": [],
  "createdAt": "2026-11-11T10:31:22.449Z",
  "updatedAt": "2026-11-11T10:31:22.347Z",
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
④ Claude Opus 5.5 역할별 재검토를 실제 모델로 진행했습니다(기능·UI/UX·보안, 각 modelUsage=claude-opus-5-5). 2d4cba60 기준 이전 주요 지적의 수정은 확인했고, 추가 P2인 긴 목록의 잘못된 바닥 따라가기·동일 회의 녹음 재개 시 초기화·긴 실시간 전사의 내부 스크롤·키보드 초점 이동·목록에서 앱 열기의 과거 회의 이동·선택 초기화 후 opening 잔존을 42ff8bdf에서 수정했습니다. 관련 네이티브 회귀 검사 186개가 통과했으며 최종 전체 게이트와 후속 검토를 진행합니다. 다른 세션의 APP-1569(39e43735) 위로 rebase 완료했습니다. 아직 0.1.6은 공개하지 않았습니다. 공개 릴리스·cask 갱신은 하위 APP-1574에서 추적합니다.
```

#### 댓글 f8c95f5e-6c4b-4e93-a181-af3426e160e8

```json
{
  "id": "f8c95f5e-6c4b-4e93-a181-af3426e160e8",
  "attachments": [],
  "createdAt": "2026-11-11T09:15:10.608Z",
  "updatedAt": "2026-11-11T09:15:10.588Z",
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
사용자 실사용 캡처에서 정상 전송 대기 문구가 출몰하며 본문이 튀고, 분류·안건 묶음·실시간 전사가 빠진 문제가 확인되어 같은 작업을 보완합니다. 요약 전용으로 줄였던 해석을 수정해 본 회의 타임라인의 작은 버전으로 맞춥니다. 기존 worktree에서 경고 조건·스크롤·IPC 표시 계약을 함께 검사합니다.
```

#### 댓글 55b4b3a5-b74f-4fc4-8dc4-bb305be7e707

```json
{
  "id": "55b4b3a5-b74f-4fc4-8dc4-bb305be7e707",
  "attachments": [],
  "createdAt": "2026-11-11T08:43:29.846Z",
  "updatedAt": "2026-11-11T08:43:29.779Z",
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
사용자가 지정하신 메뉴 막대 중심 UX로 수정해 로컬 dev에 다시 병합했습니다. 웹의 데스크톱 화면 탭은 제거했고, 메뉴 막대 팝업의 설정 버튼·우클릭 설정·앱 메뉴에서 로컬 `preferences.html` 창을 엽니다. 투명도·자동 업데이트·다운로드·안전한 재시작은 이 창에서 처리하며 메인 회의록 화면을 이동시키지 않습니다. 핀은 Lucide의 세로 압정 모양으로 교체하고 고정 시 채움으로 구분합니다.

웹 단위 3,646개와 새 native 연동 계측·진입점 테스트, E2E 301개·인증 11개·OAuth 27개, 데스크톱 168개가 통과했습니다. 실제 로컬 창을 메뉴 막대 팝업 버튼으로 열어 캡처를 제공했습니다. 이전 0.1.5 draft는 공개하지 않고 폐기했습니다. 수정한 서명 패키지의 배포·설치 검증은 APP-1568에서 이어갑니다.
```

#### 댓글 9066982f-689d-4f94-ac12-157a6de9fb0d

```json
{
  "id": "9066982f-689d-4f94-ac12-157a6de9fb0d",
  "attachments": [],
  "createdAt": "2026-11-11T08:34:08.760Z",
  "updatedAt": "2026-11-11T08:34:08.743Z",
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
사용자가 캡처를 보고 설정 위치를 바로잡으셨습니다. 투명도·업데이트는 메인 웹 설정으로 보내지 않고 메뉴 막대에서 바로 여는 작은 로컬 데스크톱 설정 창으로 변경합니다. 팝업에는 요약 중심 본문과 알아보기 쉬운 새 압정 아이콘을 유지하고, 설정 진입점도 메뉴 막대 팝업/우클릭 메뉴에서 제공합니다. 웹에 추가했던 데스크톱 화면 탭은 제거합니다. 0.1.5 릴리스는 아직 draft이며 공개·사용자 기기 적용은 보류한 상태에서 수정 후 재검증합니다.
```

#### 댓글 017db285-9f24-4607-ae19-0964a0c34ef9

```json
{
  "id": "017db285-9f24-4607-ae19-0964a0c34ef9",
  "attachments": [],
  "createdAt": "2026-11-11T08:16:37.354Z",
  "updatedAt": "2026-11-11T08:16:37.319Z",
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
로컬 dev에 구현을 병합했습니다: https://github.com/team-minswon/heymoa-web/commit/179e8a4

- 요약 중심 팝업, 상단 핀·바깥 클릭 유지·드래그 영역·위치 복원, 설정에서만 불투명도 조절, 한·영 앱 메뉴를 반영했습니다.
- 신규·미설정 자동 업데이트 기본 켜짐, 명시적 끄기 보존, 다운로드 선택 및 최신 버전 안내 숨김을 반영했습니다. 녹음·미전송 오디오·상태 미확인 설치 차단을 유지했습니다.
- 데스크톱 167개, 웹 단위 3,648개, 웹 E2E 301개·인증 11개·OAuth 27개 및 새 설정 E2E 3개가 통과했습니다. lint 오류 0, 타입·운영 빌드 통과입니다. lint의 기존 경고 2개는 변경하지 않았습니다.
- 실제 Electron 창에서 항상 위·고정 상태 blur 유지·위치 복원·불투명도 적용과 한·영 화면을 확인했습니다. 신규 설치 화면의 자동 업데이트 선택과 작은 화면의 설정 메뉴 스크롤도 확인했습니다.

아직 운영 배포 전입니다. APP-1568에서 서명·공증·실제 Mac/Windows 업데이트 설치 검사, 공개 릴리스·Homebrew 및 사용자 기기 적용을 이어갑니다. Windows 실제 마이크/시스템 소리 장치와 SmartScreen 수동 수용은 별도 하드웨어에서 확인하지 않았습니다.
```

#### 댓글 1c468f91-869e-4d1d-bd72-743ce8003f00

```json
{
  "id": "1c468f91-869e-4d1d-bd72-743ce8003f00",
  "attachments": [],
  "createdAt": "2026-11-11T08:07:50.133Z",
  "updatedAt": "2026-11-11T08:07:50.086Z",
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
사용자 추가 결정을 반영했습니다. 투명도는 설정 > 데스크톱 화면에서만 조절하며 팝업에는 상단 핀과 닫기를 둡니다. 실시간 요약 본문에서는 분류 탭·시간·유형 표시를 제거하고 근거 발언은 클릭 시에만 펼칩니다. macOS 앱 메뉴/Windows 파일 메뉴에 설정 및 앱 업데이트 진입점을 추가했습니다.

현재 데스크톱 테스트 166개, 웹 단위 테스트 3,648개가 통과했습니다. 실제 Electron 창에서 고정 후 blur 유지, 위치 복원, 항상 위, 불투명도 적용과 한·영 렌더링을 확인했습니다. 전체 E2E와 서명된 0.1.5 배포 검증은 진행 중입니다.
```

#### 댓글 40dbe2b6-96d5-4f84-ae32-674829eab871

```json
{
  "id": "40dbe2b6-96d5-4f84-ae32-674829eab871",
  "attachments": [],
  "createdAt": "2026-11-11T07:50:09.556Z",
  "updatedAt": "2026-11-11T07:50:09.410Z",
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
별도 worktree app-1567-desktop-panel에서 시작합니다. 확정한 동작은 핀 고정 시 항상 위·바깥 클릭 유지, 헤더 드래그, 불투명도 저장입니다. 신규·미설정은 자동 업데이트 기본 켜짐이고 명시적 꺼짐은 보존합니다. 자동 업데이트를 꺼도 메타데이터 확인은 하되 다운로드는 사용자가 시작하며, 설정 배지와 앱 내부 작은 안내만 사용합니다. 최신 버전에 안내를 남기지 않습니다.

현재 팝업은 빈 상태에서도 420×580으로 고정되고 상태와 제목이 중복되며 강조색 초점·여러 단계 애니메이션을 사용합니다. 내용이 없는 상태는 작게, 진행 중 타임라인은 읽기 공간을 확보하도록 바꾸고 양 언어와 동작 줄이기를 확인합니다. 녹음·미전송 오디오 보호는 모든 업데이트 적용 경로에서 유지합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1567",
  "uuid": "eddb99de-5fc9-4d31-9fcc-204d1e1b5ca8",
  "title": "데스크톱 회의 팝업 고정·이동·투명도와 업데이트 안내 개선",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1567/데스크톱-회의-팝업-고정이동투명도와-업데이트-안내-개선",
  "gitBranchName": "feature/app-1567-데스크톱-회의-팝업-고정이동투명도와",
  "createdAt": "2026-11-11T07:49:13.702Z",
  "updatedAt": "2026-11-12T07:58:16.418Z",
  "archivedAt": null,
  "completedAt": "2026-11-11T10:42:59.510Z",
  "startedAt": "2026-11-11T07:49:13.778Z",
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
      "startedAt": "2026-11-11T07:49:13.702Z",
      "endedAt": "2026-11-11T08:16:34.657Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T08:16:34.657Z",
      "endedAt": "2026-11-11T08:32:37.001Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-11T08:32:37.001Z",
      "endedAt": "2026-11-11T08:43:28.519Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T08:43:28.519Z",
      "endedAt": "2026-11-11T09:15:09.402Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-11T09:15:09.402Z",
      "endedAt": "2026-11-11T10:42:59.518Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T10:42:59.518Z",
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
    "relatedTo": [
      {
        "id": "APP-1569",
        "title": "검토 항목 줄에 수정 표시를 상시로 보이게 한다"
      },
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
  "id": "APP-1567",
  "uuid": "eddb99de-5fc9-4d31-9fcc-204d1e1b5ca8",
  "title": "데스크톱 회의 팝업 고정·이동·투명도와 업데이트 안내 개선",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-11T07:49:13.702Z",
  "updatedAt": "2026-11-12T07:58:16.418Z",
  "url": "https://linear.app/minswon/issue/APP-1567/데스크톱-회의-팝업-고정이동투명도와-업데이트-안내-개선"
}
```
