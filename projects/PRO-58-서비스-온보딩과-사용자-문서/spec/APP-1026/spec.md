# 데스크톱 앱 사용법을 `/help/desktop` 한 쪽에 두고, 공개 릴리스와 앱 코드로 확인한 동작만 쓴다

- 이슈: [APP-1026](https://linear.app/minswon/issue/APP-1026) — 관련 [APP-1024](https://linear.app/minswon/issue/APP-1024)(`/help`) · [APP-895](https://linear.app/minswon/issue/APP-895)(설치 파일 배포) · [APP-896](https://linear.app/minswon/issue/APP-896)(실기기 검증 미완) · [APP-1014](https://linear.app/minswon/issue/APP-1014)(메인 창 멈춤에 녹음 끊김)
- 프로젝트: [PRO-58 서비스 온보딩과 사용자 문서](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 읽은 코드: heymoa-web `986cbaa` · `origin/dev @ 3934e2f` · 데스크톱 소스 `497c8d9`(공개 릴리스 `desktop-v0.1.0-beta.1`의 빌드 소스)

## 무엇이 문제인가

데스크톱 앱은 Mac(arm64·x64)·Windows(x64) 설치 파일과 Homebrew tap으로 배포된다(APP-895). 그런데 설치부터 첫 녹음까지의 설명이 없었다. 사용자가 스스로 알아내야 했던 것:

- 서명·공증이 없어 처음 열 때 OS가 막는다.
- 마이크와 컴퓨터 소리 권한을 어디서 허용하는지.
- 앱 로그인이 브라우저를 거쳐 돌아온다.
- 메뉴 막대·트레이의 상태 표시를 어떻게 읽는지.
- 「녹음 중지」와 「앱 종료」가 어떻게 다르고, 보내지 못한 소리가 있을 때 앱을 끄면 어떻게 되는지.
- 지원하지 않는 환경에서 앱이 왜 꺼지는지.

`/help`의 「데스크톱 앱」 항목(APP-1024)은 다운로드 페이지에 적힌 사실까지만 다뤘다. 실기기 검증(Zoom·Webex 상대방 소리, 권한 거부, Bluetooth, 절전 복귀)은 APP-896에서 마감 범위 밖으로 미뤄져 확인되지 않은 상태다.

## 이렇게 만든다

### 위치

- 새 공개 정적 페이지 `/help/desktop`(`app/(static)/help/desktop/page.tsx`, `force-static`). 문서 틀은 `/help`와 같은 `LegalDocument`이고 「고친 날」·「항목」을 쓴다.
- `/help`의 `#desktop` 항목은 지원 환경·서명 없음 두 줄과 이 페이지·다운로드 페이지로 가는 링크만 남긴다.
- 다운로드 페이지(`app/(static)/download/page.tsx`)의 「설정과 업데이트」 판에서 이 페이지로 잇는다.
- 공개 페이지 등록은 `/help`와 같게 한다.
  - 랜딩 상단 바·푸터: `isLandingChromeRoute`(`lib/routes/app-route.ts`)에 `/help/desktop`
  - sitemap: `app/sitemap.ts`, 검사 `app/robots.test.ts`
  - 색인 허용 검사: `e2e/noindex.spec.ts`
  - 목록 정본은 [분석 이벤트 · UTM · 검색 노출 §2](../../docs/analytics-and-search.md#2-검색에-열어-둔-페이지)다.

### 항목

| id | 제목 | 다루는 것 |
|---|---|---|
| `install` | 설치 | 신규 배포 지원 환경(macOS 14.2 이상 Apple Silicon, Windows 11 x64), 고정 다운로드 주소와 DMG·EXE, Apple Silicon 전용 Homebrew, Mac 서명·공증과 Windows 미서명·SmartScreen, `SHA256SUMS`. Intel 신규 배포는 중단하며 과거 파일은 보존한다. |
| `first-run` | 첫 실행과 로그인 | 「HeyMoa 시작하기」 창, 마이크 상태 세 가지, 컴퓨터 소리는 첫 녹음 때 확인, 브라우저를 거치는 로그인, 5분 시간 초과 |
| `recording` | 회의 녹음 | 마이크와 컴퓨터 소리 함께 기록, 화상회의 상대방 소리(앱별 확인은 진행 중), 입력 끊김 안내, 창 닫기는 숨기기 |
| `menubar` | 메뉴 막대와 트레이 | 지난 시간 표시, 타임라인 거르기, 「갱신이 멈췄습니다」, 상태 줄(「전송 대기」·「앱 종료 대기」·「녹음 상태 확인 불가」 등) 읽는 법 |
| `quit` | 녹음 중지와 앱 종료 | 「녹음 중지」와 「앱 종료」의 차이, 종료 확인 창의 세 갈래(녹음 종료 후 앱 종료 · 소리를 버리고 종료 · 앱 종료 취소) |
| `update` | 업데이트 | 자동 업데이트 없음, DMG 덮어쓰기, `brew upgrade --cask heymoa`, 「앱을 업데이트한 뒤 다시 로그인해 주세요」 |
| `trouble` | 막힐 때 | 녹음 시작 실패, 상대방 소리 없음, 소리 캡처 중단, 앱 화면 중단, 연결 실패, 로그인 안 됨, Bluetooth·절전, 웹과 같은 문제는 `/help#trouble` |

### 무엇을 근거로 쓰나

- **앱 화면 문구는 코드에서 그대로 옮긴다.** 데스크톱 `apps/desktop/src`(트레이, 종료 확인, 지원 환경 `policy.ts`의 `platformSupport`)와 `renderer/onboarding.*`, 앱 안에서 보이는 웹 문구(`components/transcription/recording-provider.tsx`, `components/auth/google-login-button.tsx`)다. 페이지 머리 주석에 「그쪽 문구를 바꾸면 여기도 고친다」고 적는다.
- **설치·서명은 공개 릴리스로 확인한다.** `team-minswon/homebrew-tap`의 `desktop-v0.1.0-beta.1`(사전 공개)은 서명·Apple 공증이 없다고 적고, 소스 `497c8d9`로 빌드됐다. 파일은 `mac-arm64.dmg`·`mac-x64.dmg`·`win-x64.exe`·`SHA256SUMS` 등이다. Homebrew 명령은 tap README의 `brew install --cask team-minswon/tap/heymoa`, `brew upgrade --cask heymoa`다.
- **확인하지 않은 동작은 약속하지 않는다.** Zoom·Webex 상대방 소리, Bluetooth, 절전 복귀, 실제 Windows 설치·녹음은 「확인 중」으로 쓴다.
- **두 버전에 다 맞는 문장으로 쓴다.** 공개된 beta.1에는 APP-1014 수정(메인 창이 3초까지 멈춰도 녹음 유지)이 없다. 「소리 캡처가 중단됐습니다」 설명은 「앱 화면이 잠시 응답하지 않을 때 멈출 수 있다」로 써 beta.1(짧은 멈춤에도 끊김)과 beta.2(3초 넘게 멈추면 끊김) 모두에 맞게 한다.
- 컴퓨터 소리 권한 거부(`AUDIO_PERMISSION_DENIED`)와 옛 앱(`DESKTOP_CAPTURE_UPDATE_REQUIRED`)은 웹에서 일반 문구 「녹음을 시작하지 못했습니다」로 떨어진다(`lib/transcription/recording-messages.ts`). 가이드는 이 문구에서 Mac·Windows의 권한 화면으로 안내한다.
- 명령은 문단 안 인라인 코드로 쓴다. 어두운 코드 상자는 쓰지 않는다.

### 같은 커밋에서 바꾼 것 (사용자 요청)

- 다운로드 페이지
  - Windows 카드 문구를 「Windows 11 x64에서 EXE 설치 파일을 사용합니다.」로 바꾼다. 앱이 그 밖의 Windows에서는 시작하지 않는다(`policy.ts`).
  - 「웹으로 돌아가기」 링크를 뺀다.
- `LegalDocument` 맨 아래 문의·관련 문서 상자와 그 인자(`relatedHref`·`relatedLabel`·`contactLead`)를 뺀다. 약관·처리방침·도움말 모두에서 빠진다. 문의처는 푸터에 있다.
- 처리방침의 「아래 연락처로」는 그 상자를 가리켰다. 문장에 문의 메일 주소(`siteConfig.contactEmail`)를 직접 넣는다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| `/help`의 「데스크톱 앱」 항목 안에 다 쓴다 | 설치·첫 실행·메뉴 막대·종료·업데이트·문제 해결이 일곱 덩어리라 한 항목에 넣으면 `/help`의 다른 항목보다 몇 배 길어진다. 따로 두면 다운로드 페이지와 `/help`가 같은 곳을 가리킨다 |
| 다운로드 페이지에 사용법을 붙인다 | 다운로드 페이지는 받는 곳이고, 녹음 중 종료·문제 해결은 앱을 쓰는 중에 찾는다. 문서 틀(목차·앵커)도 없다 |
| 「미지원 환경」을 따로 항목으로 둔다(이슈 본문 초안) | 설치 전에 알아야 하는 사실이라 「설치」 첫 줄에 넣었다 |
| 확인 안 된 환경(Zoom·Webex·Bluetooth·절전)도 된다고 쓴다 | APP-896에서 실기기 확인이 안 됐다. 「확인 중」으로 둔다 |
| 권한 거부 전용 오류 문구를 만든다 | 앱·웹 동작을 바꾸는 일이라 이 이슈(문서) 범위 밖이다. 일반 문구에서 권한 화면으로 안내한다 |

## 범위 밖

- 앱 기능 변경, 인증서 서명·공증, 자동 업데이트.
- 권한 거부·옛 앱 전용 오류 문구. 이슈는 아직 없다.
- 외부 AI 앱(MCP) 가이드. APP-1025로 잡았다가 필요 없다고 판단해 지웠다.
- beta.2 공개 뒤의 문구 갱신. 지금 문장은 두 버전에 다 맞게 썼다.

## 어떻게 실패하나

| 실패 | 감지 | 영향과 복구 |
|---|---|---|
| 앱·웹 문구가 바뀌었는데 가이드를 안 고친다 | 자동 감지 없음. 페이지 주석과 사람의 확인뿐이다 | 사용자가 없는 메뉴 이름을 찾는다. 정적 페이지 한 파일을 고친다 |
| 새 릴리스에서 파일 이름·서명 상태·지원 환경이 바뀐다 | 자동 감지 없음 | 잘못된 파일을 받거나 경고를 오해한다. 릴리스 때 가이드도 같이 본다 |
| 「확인 중」인 환경에서 실제로 소리가 안 들어간다 | 사용자 보고 | 가이드는 약속하지 않았다. 확인되면 문구를 바꾼다 |
| `/help` → `/help/desktop` 링크가 깨진다 | vitest 「links the desktop guide from the help page」 | — |

데이터나 계약을 바꾸지 않아 되돌리는 비용은 작다. 문의 상자를 뺀 것도 한 커밋을 되돌리면 돌아온다.

## 열린 질문

- [ ] 새 Mac·Windows에서 가이드만 보고 설치부터 첫 녹음까지 성공하는가. [APP-1069](https://linear.app/minswon/issue/APP-1069)에서 사람이 가이드를 따라 확인했지만, 어느 OS에서 했는지와 Windows 실기기 결과는 미확인이다.
- [ ] Zoom·Webex 상대방 소리, Bluetooth, 절전 복귀가 실제로 되는가. 실기기 확인으로 정해진다(APP-896에서 미검증).
- [ ] `apps/desktop/docs/release.md`는 아직 「GitHub Release와 Homebrew cask를 게시하지 않았다」고 적는다. 실제로는 게시됐다. 언제 고칠지 정하지 않았다.

## 다 됐다고 판단하는 기준

- [ ] `/help/desktop`이 7개 항목과 목차를 보이고, `/help#desktop`과 다운로드 페이지에서 링크로 닿는다.
- [ ] 서명·공증 없음, 파일 이름, Homebrew 명령, 지원 환경이 공개 릴리스 `desktop-v0.1.0-beta.1`과 tap README와 같다.
- [ ] 확인되지 않은 환경은 「확인 중」으로만 적혀 있다.
- [ ] `/help/desktop`이 sitemap에 있고 noindex가 아니다.
- [ ] 320px 폭에서 가로로 넘치는 곳이 없다.
- [ ] 새 Mac·Windows에서 가이드만 보고 첫 녹음까지 성공한 기록이 있다. APP-1069의 사람 확인은 OS별 기록이 없다.

## 구현 기록

- 커밋: heymoa-web `986cbaa`(프로젝트 브랜치 `pro-58/서비스-온보딩과-사용자-문서`에서 딴 `feature/app-1026-desktop-guide`) → PRO-58 통합 `f621d89`(dev·main).
- 리뷰: 게이트 5종 통과, codex 2회 모두 지적 없음, 320px 폭 확인(완료 댓글).
- 이슈 본문과 달라진 것
  - 「미지원 환경」은 따로 항목이 아니라 「설치」 첫 줄이다.
  - 「입력 상태 표시 읽는 법」은 「첫 실행과 로그인」(마이크 상태 세 가지)과 「메뉴 막대와 트레이」(상태 줄)로 나눴다.
  - 문의 상자 제거, 다운로드 페이지 「웹으로 돌아가기」 제거는 이슈에 없던 사용자 요청이다.
- 뒤에 바뀐 것: `986cbaa` 이후 `/help/desktop`·`/help`·다운로드 페이지를 고친 커밋은 `origin/dev`에 없다. `LegalDocument`에는 처리방침 개정 안내 인자 `notice`가 더해졌다(`ad42643`, APP-1068). 도움말은 이 인자를 쓰지 않는다.

---

## Linear 원문 보존 (2026-10-16)

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1026/데스크톱-앱-설치와-컴퓨터-소리-녹음-사용법-가이드가-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

데스크톱 앱(PRO-55)은 Mac(arm64/x64)·Windows(x64) 설치 파일을 GitHub Releases 로 배포하고 brew tap 도 제공하지만(<issue id="af188bd4-0555-4d31-9ffe-9654093e9d60" href="https://linear.app/minswon/issue/APP-895/앱-아이콘과-macwindows-설치-파일을-만들고-github로-배포하기">APP-895</issue>), 사용자가 설치하고 처음 회의를 녹음하기까지의 설명이 없습니다. 인증서가 없는 상태라 설치할 때 OS 경고가 뜨는 점, 시스템 소리 권한, 브라우저 로그인 연결, 메뉴 막대/트레이, 종료할 때의 녹음 보호 같은 것을 사용자가 스스로 알아내야 합니다.

## 하는 일 (초안)

* 설치: 다운로드 위치, Mac(brew 또는 dmg)·Windows 단계, **서명·공증 상태와 OS 경고 우회 안내**(현재 서명 여부를 릴리스에서 확인해 사실대로 씀), 업데이트 방법.
* 첫 실행: 브라우저 로그인 → 앱 연결, 마이크와 컴퓨터 소리 권한 허용(OS별 화면), 입력 상태 표시 읽는 법.
* 회의 녹음: 마이크와 컴퓨터 소리 함께 녹음, Zoom·Webex 상대방 소리, 메뉴 막대/트레이로 상태 확인, 「녹음 종료」와 「앱 종료」의 차이, 종료할 때 미전송 보호.
* 문제 해결: 소리가 안 들어옴, 권한 거부, 녹음이 끊김(메인 창 멈춤으로 인한 중단 <issue id="5aea5971-f180-49be-8404-aaf90a698f62" href="https://linear.app/minswon/issue/APP-1014/데스크톱-앱에서-메인-창이-잠깐만-멈춰도-녹음이-끊깁니다">APP-1014</issue> 이력), 블루투스·절전, 로그인 안 됨.
* 미지원 환경(Electron/OS 행렬 밖)에서 시작이 막히는 이유.

## 하지 않는 것

* 앱 기능 변경, 인증서·자동 업데이트 구축(별도), 문서 위치 결정(「도움말 문서」 이슈).

## 알아 둘 것

* <issue id="86bbd7bc-14c6-40d7-96d1-e7db3539fb37" href="https://linear.app/minswon/issue/APP-896/mac-관찰회귀보안-리뷰와-베타-배포-검증-정리">APP-896</issue> 의 Mac·Windows 실제 캡처 검증(Zoom/Webex 상대방 소리, 권한 거부, Bluetooth, sleep/wake)은 「이번 마감 범위 제외 — 미검증」이었습니다. 가이드가 약속하는 동작은 **실제로 확인한 것만** 씁니다.

## 완료 기준

* 새 Mac·Windows 에서 가이드만 보고 설치부터 첫 녹음까지 성공한 기록이 있다.
* 서명·권한 안내가 현재 릴리스의 실제 상태와 일치한다.
```

## 댓글 원문

### 댓글 bf3976c6-da2b-44d1-ae95-d50723c795f4

```json
{
  "id": "bf3976c6-da2b-44d1-ae95-d50723c795f4",
  "attachments": [],
  "createdAt": "2026-10-12T04:04:22.480Z",
  "updatedAt": "2026-10-12T04:04:22.433Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
머지: [f621d89](https://github.com/team-minswon/heymoa-web/commit/f621d890f7d372936e36cdadb1c6bc0b9d3b4d2a)(PRO-58 통합, dev·main) · 이슈 커밋 [986cbaa](https://github.com/team-minswon/heymoa-web/commit/986cbaa4fbfada86f23d58d4783a7fa00c4d9227)

**된 것**
- `/help/desktop` 데스크톱 앱 사용법을 만들었습니다. 항목은 7개입니다.
  - **설치**: 지원 환경, DMG·EXE, Homebrew, 서명 없음 경고, SHA256SUMS
  - **첫 실행과 로그인**
  - **회의 녹음**
  - **메뉴 막대와 트레이**: 상태 줄 읽는 법
  - **녹음 중지와 앱 종료**: 종료 확인 창의 세 갈래
  - **업데이트**
  - **막힐 때**
- 화면 문구는 아래에서 그대로 옮겼습니다.
  - 앱 코드: `apps/desktop/src`(트레이·종료 확인·`policy.ts`)와 `renderer/onboarding.*`
  - 공개 릴리스 `desktop-v0.1.0-beta.1`: 서명·공증 없음, 파일 이름, tap README의 brew 명령
- 도움말 「데스크톱 앱」 항목은 세 줄로 줄이고 이 페이지로 잇습니다. 다운로드 페이지에서도 잇습니다.
- 다운로드 페이지 Windows 카드에 「Windows 11」을 적었습니다. 앱은 그 밖의 환경에서 시작하지 않습니다(`policy.ts`).
- 같이 한 것
  - 약관·처리방침·도움말 맨 아래의 문의 상자와 다운로드 페이지의 「웹으로 돌아가기」를 뺐습니다.
  - 처리방침의 「아래 연락처로」는 그 상자를 가리키고 있었으므로 메일 주소를 직접 적었습니다.
- 게이트 5종을 통과했고, codex 2회에서 지적이 없었습니다. 320px 폭에서 넘치는 곳이 없음을 확인했습니다.

**안 된 것**
- 완료 기준 「새 Mac·Windows에서 가이드만 보고 첫 녹음까지」는 사람이 해야 하는 확인이라 남아 있습니다.
- Zoom·Webex 상대방 소리, Bluetooth, 절전에서 깨어난 뒤의 녹음은 APP-896에서 미검증이라 「확인 중」으로만 적었습니다.
- 공개 릴리스는 beta.1이라 APP-1014 수정(메인 창이 잠깐 멈춰도 3초까지 버팀)이 들어 있지 않습니다. 「막힐 때」는 두 버전 모두에 맞는 문장으로 썼습니다.
- 코드로 보면 컴퓨터 소리 권한 거부(`AUDIO_PERMISSION_DENIED`)와 옛 앱(`DESKTOP_CAPTURE_UPDATE_REQUIRED`)은 일반 문구 「녹음을 시작하지 못했습니다」로 떨어집니다. 가이드는 그 문구에서 권한 확인으로 안내합니다. 전용 문구를 만드는 것은 앱·웹 변경이라 이번 범위 밖입니다.
- `apps/desktop/docs/release.md`는 아직 「GitHub Release와 Homebrew cask를 게시하지 않았다」고 적고 있습니다. 실제로는 10/5에 게시됐습니다.

**설계와 달라진 것**
- 「미지원 환경」은 따로 항목을 두지 않고 「설치」 첫 줄에 넣었습니다.
```

### 댓글 66fd47a3-f111-4671-9359-7612d6e023fe

```json
{
  "id": "66fd47a3-f111-4671-9359-7612d6e023fe",
  "attachments": [],
  "createdAt": "2026-10-12T03:45:41.791Z",
  "updatedAt": "2026-10-12T03:45:41.708Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. 브랜치 `feature/app-1026-desktop-guide` 는 프로젝트 브랜치 `pro-58/서비스-온보딩과-사용자-문서` 에서 땄습니다.

1. 앱 코드(`apps/desktop/src`)와 다운로드 페이지·릴리스 주소에서 설치·서명·첫 실행·녹음·종료 동작을 짚습니다.
2. 도움말(APP-1024 `/help`) 아래에 데스크톱 가이드 한 쪽을 두고 `/help#desktop`·`/download` 에서 잇습니다.
3. 코드로 확인되는 동작만 씁니다. APP-896 에서 미검증으로 남은 실제 캡처(Zoom·Webex 상대방 소리, Bluetooth, 절전 복귀)는 약속하지 않고 「확인되지 않은 환경」으로 적습니다.
4. 완료 기준의 「새 Mac·Windows 에서 가이드만 보고 첫 녹음까지」는 사람이 해야 하는 확인이라 머지 뒤에도 남깁니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1026",
  "uuid": "a3586759-d8b5-4996-81f5-01aa20394ba0",
  "title": "데스크톱 앱 설치와 컴퓨터 소리 녹음 사용법 가이드가 없다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1026/데스크톱-앱-설치와-컴퓨터-소리-녹음-사용법-가이드가-없다",
  "gitBranchName": "feature/app-1026-데스크톱-앱-설치와-컴퓨터-소리-녹음-사용법-가이드가",
  "createdAt": "2026-10-09T02:29:32.488Z",
  "updatedAt": "2026-10-12T05:08:00.499Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T04:04:36.186Z",
  "startedAt": "2026-10-12T03:45:28.584Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-09T02:29:32.488Z",
      "endedAt": "2026-10-09T02:58:28.302Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-09T02:58:28.302Z",
      "endedAt": "2026-10-09T06:34:24.183Z"
    },
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-09T06:34:24.183Z",
      "endedAt": "2026-10-12T03:45:29.144Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T03:45:29.144Z",
      "endedAt": "2026-10-12T04:04:36.203Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T04:04:36.203Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-58] 서비스 온보딩과 사용자 문서",
  "projectId": "47278488-4a39-48a7-83e3-f376bd2852fa",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1024",
        "title": "사용자가 읽을 도움말 문서가 없다"
      },
      {
        "id": "APP-895",
        "title": "앱 아이콘과 Mac·Windows 설치 파일을 만들고 GitHub로 배포하기"
      },
      {
        "id": "APP-896",
        "title": "Mac 관찰·회귀·보안 리뷰와 베타 배포 검증 정리"
      },
      {
        "id": "APP-1014",
        "title": "데스크톱 앱에서 메인 창이 잠깐만 멈춰도 녹음이 끊깁니다"
      },
      {
        "id": "APP-1069",
        "title": "온보딩·도움말·데스크톱 가이드를 사람이 직접 따라가 확인하지 않았다"
      },
      {
        "id": "APP-1036",
        "title": "검색에서 HeyMoa 가 안 나온다 (Search Console·검색용 정적 페이지 없음)"
      }
    ],
    "duplicateOf": null
  }
}
```
