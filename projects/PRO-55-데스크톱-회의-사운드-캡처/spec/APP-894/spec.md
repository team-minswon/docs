# 메뉴 막대 녹음 상태와 종료 보호

갱신: 2026-10-06

**마감 범위**: 사용자 요청으로 메뉴·종료 보호 구현, 자동 회귀·독립 리뷰 및 실제 Mac 메뉴 표시 관찰을 기준으로 마감한다. 아래의 미전송 종료·숨김 중 지속 캡처 등 미실행 실기기 조건은 이번 완료 범위에서 제외하며 Windows 실기기 검증은 취소한다. [프로젝트 마감 범위와 증거](../../docs/qa.md#프로젝트-마감-범위-확정)를 따른다.

> 창을 숨겨도 실제 녹음 상태를 확인하고, 앱 종료 전에 미전송 소리의 손실을 판단한다.

- 이슈: [APP-894](https://linear.app/minswon/issue/APP-894)
- 프로젝트: [PRO-55 데스크톱 회의 사운드 캡처](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: `packages/desktop-contracts/index.d.ts`의 optional 녹음 행동 구독
- 근거 계약·ADR: [앱 계약](../../docs/contract.md), 서버 공개 전사 계약은 변경 없음
- 읽은 문서: docs `origin/docs/pro-55/specs @ 71ec4ed`; 계약 owner 표 `origin/main @ a391161`
- 후속 통합 검토: APP-893 spec `origin/docs/pro-55/specs @ abfde8c`; 로컬 코드 PRO `798cc70`

## 문제

기반 앱은 창을 닫으면 종료되고, 검증한 녹음 상태 보고를 화면 밖에 표시하지 않는다. 웹 controller의 미ACK 오디오는 메모리에 있으므로, 입력을 이미 멈췄더라도 전송이 끝나기 전에 앱을 종료하면 소리를 잃는다. APP-893 웹 runtime은 선행 작업이며 로컬 프로젝트 코드 `798cc70`에 통합되었다. 운영 웹 배포와 실제 패키지 검증은 로컬 코드 통합과 별도로 판정한다.

## 설계

메뉴 막대와 Windows 트레이는 기존 `RecordingSummary`로 상태, 시작 이후 경과 시간, 미전송 상태, 입력 장애를 표시한다. 개인정보가 포함된 제목이나 본문, 회의 URL을 복제하지 않는다. 경과 시간은 녹음 분량이 아닌 시작 후 경과 시간이다.

현재 회의 열기는 창을 표시한 뒤 웹에 고정된 행동을 전달한다. 웹이 자신의 현재 녹음 경로를 판단한다. 녹음 종료는 기존 controller를 호출하며 서버 기록 완료로 대체하지 않는다. optional 행동 구독의 선언은 공통 bridge 타입 패키지에 두고, main의 고정 행동 검증과 preload 구독 정리는 각각 자신의 경계에서 수행한다. 오래된 웹이나 앱은 구독이 없으면 동작을 강요하지 않는다.

창 닫기는 창 숨김이다. 앱 종료는 실제 활성 단계나 미전송 상태가 있으면 기본 취소인 확인을 표시한다. 녹음 종료 후 앱 종료를 선택하면 웹 controller에 종료를 요청하고, 새 summary에서 입력 비활성 및 미전송 없음이 확인될 때까지 앱을 유지한다. 종료 요청 실패나 기다리는 시간이 길어져도 안전 상태로 바꾸지 않는다. 강제 손실 종료는 별도의 확인에서 명시적으로 선택한다. 실패 단계에서 미전송 소리가 없으면 로컬 소리 손실 보호 조건은 해제할 수 있으며, 서버 회의 종료를 보장하는 의미는 없다.

renderer가 중단되거나 문서가 교체되면 이전 녹음 상태를 완료로 접지 않는다. 새로운 신뢰된 보고가 오기 전 상태 불명 및 손실 가능성을 표시한다. 행동 수신자가 사라져도 녹음 종료 성공으로 판단하지 않는다. timer, 메뉴, 창 및 앱 event listener는 종료 때 정리한다.

단, 이 앱 프로세스에서 캡처 요청·활성 단계·미전송 보고가 한 번도 없고 host/acquisition도 없는 시작 전 상태는 native가 녹음 대기로 확인할 수 있다. 이 경우 웹 로드 실패나 초기 summary 부재 때문에 소리 폐기 확인을 요구하지 않는다. 근거는 desktop `createRecordingSession`이 native capture만 사용하고 미지원 bridge에서 browser microphone으로 fallback하지 않으며, 원격 웹 session의 미디어 권한을 `secureContents`가 모두 거부한다는 것이다. 권한은 별도 local capture host에만 주어진다.

`RecordingLifecycle.captureRequested()`는 main의 검증된 capture IPC에서 host 생성 및 첫 await 전에 시작 이력을 남긴다. host/acquisition이 살아 있으면 idle 보고만으로 종료하지 않는다. `captureDisposed()`는 host의 존재만 해제하고 시작 이력은 지우지 않는다. unsafe 또는 pending 보고 이력도 문서 교체·crash에서 보존하여 시작 전 상태로 되돌아가지 않는다. 캡처 시작 이후 상태가 불명이라면 기존 보호를 유지하고 새 비활성·미전송 없음 보고를 기다린다. host 해제와 PCM bridge ACK는 서버의 저장 완료로 판단하지 않는다.

앱의 `before-quit`은 녹음 보호가 취소할 수 있는 요청 단계다. 이 단계에서 진행 중인 인증을 취소하지 않는다. 인증 정리는 창이 실제 닫히거나 `will-quit`에 도달했을 때 수행한다. 종료 확인 취소 후 기존 OAuth callback이 성공하는 경로와 안전한 종료에서 인증 요청이 취소되는 경로를 실제 main entry·broker·tray 연결을 실행하는 회귀 테스트로 검증한다.

native 상태·종료 모듈은 웹 controller의 행동 구독과 상태 보고에 연결한다. 실제 패키지에서 창 숨김·복귀·메뉴 종료를 확인하기 전 완료하지 않는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 창 닫기와 앱 종료를 동일하게 처리 | 회의 앱을 보는 동안 HeyMoa 창만 숨기는 사용자 의도와 다르다 |
| active 단계만 종료 확인 | stopped 또는 failed에서도 미ACK 소리가 남는다 |
| 종료 메뉴에서 캡처 자원만 즉시 해제 | 기존 controller의 전송 및 서버 종료 처리를 건너뛴다 |
| native에 회의 URL과 제목 저장 | 현재 회의 이동은 웹이 이미 소유하며 개인정보 복제가 필요 없다 |

## 범위 밖

자동 녹음, 새 pause 의미, force quit 및 crash 뒤 디스크 복구, 서버 회의 상태 변경 API는 추가하지 않는다. 배포 아이콘과 설치 파일은 APP-895가 다룬다. 승인된 단색 트레이 템플릿을 사용하되 실제 설치 아이콘 검증을 대신하지 않는다.

## 실패와 되돌리기

상태 보고가 잘못됐거나 renderer가 사라지면 종료를 안전하게 허용하지 않는다. 메뉴 종료 요청은 실패 뒤 재시도할 수 있으며, 미전송 소리를 버리는 종료는 복구할 수 없다. 사용자 요청에서 확인된 종료 손실 안내와 자동 복구 제외 범위를 따른다. 앱 모듈과 optional bridge 추가를 되돌려도 기존 브라우저 녹음과 공개 전사 계약에는 영향이 없다.

## 열린 질문

없습니다. 실제 Mac·Windows 실행의 미검증 항목은 성공 기준에서 별도로 판정한다.

## 성공 기준

- [ ] 활성 단계, 입력 장애, stopped/failed의 미전송 소리, 완료 상태가 메뉴에 구분돼 표시된다.
- [ ] 창을 닫아 숨겨도 녹음이 계속되고 현재 회의 열기로 복귀한다.
- [ ] 종료 후 앱 종료는 controller 종료 요청과 미전송 해소를 기다리며 늦은 응답이나 renderer 중단이 종료 허용으로 바뀌지 않는다.
- [ ] 손실 종료는 별도의 명시 확인으로만 가능하고 취소하면 앱이 유지된다.
- [ ] 캡처·unsafe·pending 이력이 없는 landing은 summary가 없어도 소리 폐기 확인 없이 종료되고, 시작 이후 acquisition·renderer loss·pending은 같은 예외로 종료되지 않는다.
- [ ] 종료 확인 취소는 진행 중인 인증을 중단하지 않으며 실제 종료에서는 인증 자원이 정리된다.
- [ ] listener와 timer 정리가 검증되고 실제 패키지 메뉴 종료가 웹 controller와 연결된다.
- [ ] 브라우저 기존 녹음 회귀 검증 및 Mac·Windows 실측 여부를 구분해 기록한다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-894/메뉴-막대에-녹음-상태-표시하고-종료-시-녹음-보호하기)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

미ACK 오디오가 메모리에 있어 앱 종료 시 손실되고 사용자가 회의 앱을 보고 있으면 기록 상태를 확인하기 어렵습니다.

## 하는 것

- [X] 메뉴 막대·Windows 트레이에 phase·경과 시간·입력 장애·현재 회의 열기를 제공합니다.
- [X] 창 X는 숨기고 앱 종료는 실제 미전송 상태를 포함해 손실 확인합니다.
- [X] 메뉴의 종료 행동은 웹 기존 controller로 연결하고 이벤트 cleanup·renderer crash 상태를 처리합니다.
- [X] '녹음 종료'와 '앱 종료'를 구분하고 서버 기록 종료와 메모리 자원 해제를 혼동하지 않습니다.

## 안 하는 것

자동 녹음·force quit/crash 뒤 디스크 복구·지원되지 않는 pause 의미는 추가하지 않습니다.

## 완료 기준

* 이번 마감 범위 제외 — 미검증·미측정: 트레이 상태와 실제 녹음/미전송 상태 일치
* 이번 마감 범위 제외 — 미검증·미측정: 녹음·stopped/failed+pending·완료 상태에서 종료 처리 검증
* 이번 마감 범위 제외 — 미검증·미측정: 창 숨김 뒤 녹음 지속·복귀·메뉴 종료 실행

## 관련 문서

* [PRD](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/prd.md>)
* [책임 경계](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/architecture.md>)
* [앱 계약](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/contract.md>)
* [보안](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/security.md>)
* [출시](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/rollout.md>)
* [검증](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md>)

---

선행: <issue id="2161846b-78b7-4286-b0c6-f60553ca4b81" href="https://linear.app/minswon/issue/APP-893/데스크톱-로그인과-기존-웹-기록-runtime-통합">APP-893</issue>

Source: PRO-55-I05 · docs projects/PRO-55-데스크톱-회의-사운드-캡처/docs/issues/PRO-55-I05-recording-tray.md @ f5002a4

## 마감 범위 확정 · 2026-10-06

사용자가 Windows 실기기 검증 취소와 완료한 작업을 기준으로 프로젝트 마감을 요청했습니다. 이 이슈는 메뉴 녹음 상태·시간·배경 중지·창 숨김·미전송 종료 보호 구현, 자동 회귀·독립/적대적 리뷰 및 Mac 메뉴 관찰를 완료 범위로 닫습니다. 미실행 실기기 수용·미측정 성능은 통과로 표시하지 않고 이번 마감 범위에서 제외합니다. Windows 실기기 검증은 취소합니다. 별도 QA 이슈는 만들지 않습니다.

[확정 범위와 증거](<https://github.com/team-minswon/docs/blob/3a276cfdc69397268074330302d7fdaff7cea2aa/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md#%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EB%A7%88%EA%B0%90-%EB%B2%94%EC%9C%84-%ED%99%95%EC%A0%95>) · docs main `3a276cfdc69397268074330302d7fdaff7cea2aa`.
```

### Linear 댓글 원문

#### 댓글 02d8a29a-f7b4-4492-830b-3131507f8203

```json
{
  "id": "02d8a29a-f7b4-4492-830b-3131507f8203",
  "attachments": [],
  "createdAt": "2026-10-05T22:44:44.537Z",
  "updatedAt": "2026-10-05T22:44:44.518Z",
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
반영: web dev/main `2e14edb`, 공개 native source `497c8d9`, [docs main 마감 기록](https://github.com/team-minswon/docs/commit/3a276cfdc69397268074330302d7fdaff7cea2aa)

**된 것**
- 메뉴 녹음 상태·시간·배경 중지·창 숨김·미전송 종료 보호 구현, 자동 회귀·독립/적대적 리뷰 및 Mac 메뉴 관찰를 완료했습니다. 실제 실행 범위와 기존 검증 근거는 [QA](https://github.com/team-minswon/docs/blob/3a276cfdc69397268074330302d7fdaff7cea2aa/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md)에 연결했습니다.

**안 된 것**
- 미실행 실기기 수용 및 미측정 성능은 이번 완료 범위에서 제외했습니다. Windows 실기기 검증은 사용자 요청으로 취소했습니다. 미검증을 성공으로 표시하지 않았습니다.

**설계와 달라진 것**
- 2026-10-06 사용자 요청에 따라 전체 OS 수용 대신 완료한 구현·배포·설계·검증을 기준으로 마감했습니다. 이 기준으로 Done 처리했습니다.
```

#### 댓글 4fa3e9af-cece-45ee-ba12-17461f5e60ea

```json
{
  "id": "4fa3e9af-cece-45ee-ba12-17461f5e60ea",
  "attachments": [],
  "createdAt": "2026-10-05T16:48:35.877Z",
  "updatedAt": "2026-10-05T16:48:35.853Z",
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
구현된 '하는 것' 4개를 체크했습니다. native108 tests / web2090 tests / E2E88 tests와 독립리뷰를 통과했고, 실제 설치앱에서 메뉴바 녹음 상태·타임라인은 확인했습니다. 종료 테스트에는 네이티브 자원 해제와 웹 미전송 drain 양쪽이 완료돼야 quit하는 순서 검증이 포함됩니다.
하지만 실제 사용자 녹음의 창 숨김/복귀/종료취소/종료시drain은 현재 녹음을 방해하므로 실행하지 않았습니다. 실제 종료 시나리오 완료 기준은 미체크이며 In Progress를 유지합니다.
```

#### 댓글 4a383d31-1759-41ff-ac17-fdbcf2d00a56

```json
{
  "id": "4a383d31-1759-41ff-ac17-fdbcf2d00a56",
  "attachments": [],
  "createdAt": "2026-10-05T16:12:44.095Z",
  "updatedAt": "2026-10-05T16:12:44.051Z",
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
④ 최신 `497c8d9`의 종료 보호 기준을 코드와 테스트에 다시 대조했습니다. 자동 검증으로 완료할 수 있는 경로는 기존 상태 기계·트레이·preload·웹 수신 및 실제 main 연결 회귀로 확인했고, native host 해제와 비활성·미전송 없음 보고가 어느 순서로 와도 둘 다 확인하기 전에는 종료하지 않는 통합 회귀를 추가했습니다.

로컬 테스트 전용 source `cdda8f596074198f69fea78f9e19680b396cd75f`: 관련 회귀 43개, 보강 후 native 108개·desktop typecheck 통과. `codex exec review --base dev` exit 0, 새 지적 없음. runtime·권한·인증·웹 코드는 변경하지 않아 최신 통합 웹 관문을 중복 실행하지 않았습니다.

현재 사용자의 녹음을 유지하여 실제 녹음 중 창 숨김·복귀, 미전송 상태의 종료 기다림·취소·완료 후 정상 종료는 실행하지 않았습니다. Intel·Windows 실제 메뉴·로그인·캡처 수용도 남아 In Progress를 유지합니다. 테스트가 실제 장비 수용을 대신하지 않습니다.

검증 정본 checkpoint: docs `docs/app-894/acceptance-audit @ f6952cb`, `projects/PRO-55-데스크톱-회의-사운드-캡처/docs/qa.md`. source 병합·push·앱/UI 조작은 하지 않았습니다.
```

#### 댓글 2a63b17a-745a-487c-9118-6c4c9f856208

```json
{
  "id": "2a63b17a-745a-487c-9118-6c4c9f856208",
  "attachments": [],
  "createdAt": "2026-10-05T11:30:05.357Z",
  "updatedAt": "2026-10-05T11:32:13.241Z",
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
이전 앱의 실제 종료 중 `TypeError: Object has been destroyed`를 발견했습니다. BrowserWindow가 닫힌 뒤 webContents getter를 다시 조회한 것이 원인입니다. 생성 시점의 WebContents 참조를 보관하도록 수정했고, 파괴된 getter와 중복 dispose를 재현하는 회귀 테스트를 추가했습니다.

로컬 커밋 `4a3c4c0a` → 프로젝트 브랜치 → dev/main `edcdf26e` 통합 완료. 검증받은 tree `22e65dff`가 최종 통합 tree와 같습니다. Native 75개, 웹 2071개, lint/typecheck/build, E2E 84개 통과 및 최종 codex 리뷰 완료.

수정본 package:dir allowlist 검증 후 /Applications/HeyMoa.app에 설치했습니다. 앱 재실행 후 로그인 세션이 유지되고 워크스페이스로 돌아왔습니다. 정상 Quit에서 이전 오류창 없이 앱이 종료되고 PID가 사라지는 것을 실제로 확인했습니다. 최신 앱을 다시 켜두었으며 Audio QA 앱은 유지했습니다.

설치본 app.asar 91,860 bytes / SHA256 `16342848fc20ff9b7322c0c77226de92b40c5d32fe5002e7b590d5ae5cc3dff1`. 로그 `app894-cleanup-package.log`. 실제 회의 녹음 중 종료 보호와 Windows 실제 실행 검증은 APP-896에 남아 있습니다.
```

#### 댓글 fffe7ad7-77cb-4ace-9424-96f2e71a863f

```json
{
  "id": "fffe7ad7-77cb-4ace-9424-96f2e71a863f",
  "attachments": [],
  "createdAt": "2026-10-05T10:14:49.973Z",
  "updatedAt": "2026-10-05T10:27:36.020Z",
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
### 종료 보호 후속 통합 — 2026-10-05

기존 테스트 앱의 Quit에서 종료·전송 대기 경고를 실제 관찰했고 즉시 취소했습니다. 실제 pending 음성이 있었다는 증거와는 구분합니다.

캡처 요청·unsafe·pending 이력이 없는 최초 실행은 summary 없이도 정상 종료하도록 개선했습니다. native 캡처 요청 직후에는 보호를 켜며, host 종료만으로 전송 완료를 판단하지 않습니다. 캡처 이후 문서 교체·renderer 소실 시 보호 이력은 유지됩니다.

- 전체 검증: 웹 155파일·2,071개, lint·typecheck·build, E2E 84개 통과. Native 75개·관련 웹 5개도 통과했습니다.
- 독립 적대적 검토 및 필수 codex `--base dev` exit 0: 조치 가능한 새 결함 없음.
- local fix `bbcfc53` → PRO `0eb0b01` → dev/main `9c0d1ac808f6abf2123ef1d0cd166ee40d3f13b2`로 squash/FF 통합 후 정상 Git push 완료. 전 단계 tree `6ef1e8d85c229c200801722e60553671d9d310cf` 일치. 원격 기능 브랜치·PR 없음.
- docs checkpoint `812b387`, docs PRO `aa952845366d59de63198073fc69f2e8fb82c086`에 spec·rollout·QA 기록.
- 새 source의 Desktop Actions #3을 minswon-official로 실행했습니다: https://github.com/team-minswon/heymoa-web/actions/runs/37296653557

실제 설치 앱의 녹음·전송 중 Quit, 취소·대기·완료 후 종료는 추가 검증이 필요하므로 In Progress를 유지합니다. 기존 앱과 오디오 fixture를 강제 종료하거나 데이터를 버리지 않았습니다. 공개 Release·Homebrew cask는 아직 없습니다.
```

#### 댓글 2e315546-0ef7-4a0f-a567-1ebfe1845033

```json
{
  "id": "2e315546-0ef7-4a0f-a567-1ebfe1845033",
  "attachments": [],
  "createdAt": "2026-10-05T08:31:23.932Z",
  "updatedAt": "2026-10-05T08:31:23.906Z",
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
로컬 프로젝트 코드와 설계 문서를 통합했습니다.

- 문서: `docs/pro-55/specs @ 3d0d907`
- 구현: 로컬 `pro-55/desktop-audio @ 6931a3642b8fd64dfc3ef3a4aaf79b05bd43f310` (squash)
- 원본 구현과 통합 결과 tree가 동일하며 작업 트리가 깨끗합니다.
- native 테스트 63개, 웹 전체 2,049개, lint·타입 검사·빌드가 통과했습니다. Node 25의 기존 webstorage 충돌을 피하는 검증 환경 옵션을 적용했습니다.

종료 확인 취소 시 진행 중인 인증이 중단되던 문제는 실제 main/broker/tray를 연결한 회귀 테스트로 수정했습니다. 실제 최종 Mac·Windows 앱의 메뉴와 녹음 동작 검증은 남아 있으므로 In Progress를 유지합니다. 사용자 지시에 따라 웹 원격 push·PR·배포는 하지 않았습니다.
```

#### 댓글 b3a3be6d-cd3e-42ef-b0d4-747b5366fdfe

```json
{
  "id": "b3a3be6d-cd3e-42ef-b0d4-747b5366fdfe",
  "attachments": [],
  "createdAt": "2026-10-05T08:23:10.605Z",
  "updatedAt": "2026-10-05T08:23:10.453Z",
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
### ④ 리뷰 P2 수정 · 종료 취소 후 인증 유지

리뷰에서 실제 main의 global before-quit 리스너가 녹음 보호 veto보다 먼저 OAuth를 취소하는 결함을 확인했습니다. main의 인증 정리를 will-quit으로 옮겨, 취소된 종료 요청은 pending PKCE 요청에 영향을 주지 않게 했습니다. 실제 window closed 정리는 유지했습니다.

회귀는 production 문자열이나 구현 복제가 아니라 compiled main entry를 실제 broker·auth-session·security·tray·lifecycle과 함께 실행합니다. Electron OS 경계만 대체하여 before-quit → veto 또는 창 close → will-quit 순서를 검증합니다. 수정 전 종료 취소 후 요청 signal이 abort되어 첫 테스트가 실패했고, 수정 후 같은 state의 실제 callback이 exchange를 거쳐 성공합니다. 안전한 종료에서는 pending 요청이 cancelled로 정리되는 반대 경로도 검증했습니다.

- 로컬 소스 커밋 `ee345efeb60314bb0cf432b1b63c261c44844d37` (PRO `798cc70` 기반)
- docs checkpoint `origin/docs/app-894/recording-tray @ e4d9595` — 종료/인증 조건과 현재 통합 기준 보완
- native 63 tests, 웹 2,049 tests, E2E 81 tests 통과
- lint/typecheck/production build 통과
- unsigned mac-arm64 package allowlist 통과, app.asar 88,795 bytes
- codex exec review --uncommitted: 추가한 두 회귀도 실행/통과, 수정 필요 결함 없음

웹 원격 push/PR은 만들지 않았습니다. 문서와 소스의 최종 로컬 PRO 통합은 부모가 처리하며 In Progress 유지합니다. 실제 설치본의 tray/녹음 동작과 Windows 검증은 위 VM 회귀·패키징 성공으로 대체하지 않습니다.
```

#### 댓글 30680034-b030-4713-bfa4-cad168b16ae2

```json
{
  "id": "30680034-b030-4713-bfa4-cad168b16ae2",
  "attachments": [],
  "createdAt": "2026-10-05T08:02:21.821Z",
  "updatedAt": "2026-10-05T08:02:21.797Z",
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
통합 대기 사유: native 메뉴 막대/종료 보호 구현과 native 28개 테스트 및 Mac 패키지 검증은 통과했습니다. 독립 리뷰는 APP-893의 reportRecording/subscribeRecordingActions 소비자가 연결되어야 초기 unknown 상태와 종료 요청 대기를 해소할 수 있다는 P2를 확인했습니다.

APP-893의 summary reporter/action listener 연결 → 로컬 rebase/통합 → 회귀 테스트/재리뷰 순서로 처리합니다. 현재는 미통합 구현을 완료로 표시하거나 단독 통합하지 않으며 In Progress를 유지합니다.
```

#### 댓글 b1ea395c-82de-48c6-95ae-57c7e440841c

```json
{
  "id": "b1ea395c-82de-48c6-95ae-57c7e440841c",
  "attachments": [],
  "createdAt": "2026-10-05T07:53:33.266Z",
  "updatedAt": "2026-10-05T07:53:33.225Z",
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
① 착수

feat/app-894/recording-tray를 현재 PRO d6a70f7에서 별도 worktree로 만들고 구현 계획을 원격에 올렸습니다.
먼저 종료 보호 상태 기계와 늦은 응답·미전송·crash 테스트를 구현한 뒤 트레이 adapter를 연결합니다.
APP-893 소비자 통합과 실제 패키지 확인 전에는 land 또는 Done 처리하지 않습니다.
계획: heymoa-web docs/issues/APP-894-recording-tray/plan.md
```

#### 댓글 e5308cb8-6b1c-422a-aed6-1052dce5ece2

```json
{
  "id": "e5308cb8-6b1c-422a-aed6-1052dce5ece2",
  "attachments": [],
  "createdAt": "2026-10-05T07:53:09.433Z",
  "updatedAt": "2026-10-05T07:53:09.385Z",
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
② 설계 확정

기존 RecordingSummary를 메뉴 막대·트레이에 표시하고, 창 X는 숨기기로 처리합니다. 녹음 종료는 기존 웹 controller에 고정 행동을 전달하며, 앱 종료는 미전송 없음과 비활성 상태가 보고될 때까지 유지합니다. 상태 불명·renderer 중단은 완료로 접지 않고 손실 종료를 별도로 확인합니다.
회의 제목·본문·임의 URL 복제, 새 pause 의미, crash 뒤 디스크 복구는 제외합니다. APP-893 통합 전에는 독립 native 모듈과 테스트를 먼저 구현하고 최종 통합·실제 패키지 검증 전 Done 처리하지 않습니다.
Spec: docs/app-894/recording-tray @ 237218f · projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-894/spec.md
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-894",
  "uuid": "2abbe3f2-f674-4f33-aa4e-bccc78aab936",
  "title": "메뉴 막대에 녹음 상태 표시하고 종료 시 녹음 보호하기",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-894/메뉴-막대에-녹음-상태-표시하고-종료-시-녹음-보호하기",
  "gitBranchName": "feature/app-894-메뉴-막대에-녹음-상태-표시하고-종료-시-녹음-보호하기",
  "createdAt": "2026-10-05T06:56:01.906Z",
  "updatedAt": "2026-10-05T22:44:43.227Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T22:44:43.215Z",
  "startedAt": "2026-10-05T07:16:04.646Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "2d0b6fea-5816-40fc-834f-92957a1e117a",
      "title": "실제 검증 결과와 남은 완료 조건",
      "subtitle": "",
      "url": "https://github.com/team-minswon/docs/blob/09050cf43d32f018cdd26f4c13b0e770d0507ce7/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md#%EC%8B%A4%EC%A0%9C-%EC%82%AC%EC%9A%A9-%EA%B2%80%EC%A6%9D%EA%B3%BC-%EB%82%A8%EC%9D%80-%EB%A7%88%EA%B0%90-%EC%A1%B0%EA%B1%B4"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-05T06:56:01.906Z",
      "endedAt": "2026-10-05T07:09:45.176Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-05T07:09:45.176Z",
      "endedAt": "2026-10-05T07:16:04.664Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T07:16:04.664Z",
      "endedAt": "2026-10-05T22:44:43.227Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T22:44:43.227Z",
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
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [
      {
        "id": "APP-895",
        "title": "앱 아이콘과 Mac·Windows 설치 파일을 만들고 GitHub로 배포하기"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-893",
        "title": "데스크톱 앱에서 로그인·외부 연동·회의 녹음 사용하기 (웹)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-896",
        "title": "Mac 관찰·회귀·보안 리뷰와 베타 배포 검증 정리"
      },
      {
        "id": "APP-890",
        "title": "기존 웹을 그대로 사용하는 Mac·Windows 데스크톱 앱 기반 만들기"
      }
    ],
    "duplicateOf": null
  }
}
```
