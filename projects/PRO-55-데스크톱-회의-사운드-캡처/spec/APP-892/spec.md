# 마이크와 컴퓨터 소리를 함께 녹음해 전사하기

갱신: 2026-10-06

**마감 범위**: 사용자 요청으로 구현·자동 회귀 및 확보한 Mac 검증을 기준으로 마감한다. 아래의 전체 실기기 수용 조건 중 미실행 항목은 통과로 표시하지 않으며 이번 마감 범위에서 제외한다. Windows 실기기 검증은 취소한다. [프로젝트 마감 범위와 증거](../../docs/qa.md#프로젝트-마감-범위-확정)를 따른다.

> 사용자가 시작한 데스크톱 기록에서 두 입력을 같은 오디오 시간축으로 믹싱하고 기존 전사에 전달한다.

- 이슈: [APP-892](https://linear.app/minswon/issue/APP-892)
- 프로젝트: [PRO-55](../../prd.md)
- 영향받는 서비스: heymoa-web · Electron
- 계약 변경: optional desktop bridge의 캡처 grant와 입력 상태 추가. 공개 전사 계약 변경 없음.
- 근거 계약·ADR: 웹 `lib/transcription/capture-config.ts` · `asyncapi.yml`, [기반 앱 spec](../APP-890/spec.md)
- 읽은 문서: docs `origin/docs/pro-55/specs @ b603361`

## 문제

기존 `PcmAudioCapture`는 마이크 하나를 요청하고 감시한다. 데스크톱 기반 앱은 모든 미디어 권한을 거부한다. 시스템 소리가 없는 스트림이나 종료된 입력을 정상으로 표시하면 사용자가 상대방 발언도 기록된다고 믿게 된다. 캡처를 메인 프로세스로 옮기면 기존 PCM 변환·시간 좌표·메모리 재전송을 중복 구현해야 한다.

## 설계

사용자의 시작 동작에서 sandbox preload가 실제 transient user activation을 확인한 뒤 제한된 캡처를 요청한다. main은 매 IPC에서 현재 원격 웹 main frame과 정확한 origin을 검증한다. 원격 웹의 미디어 권한은 항상 거부한다. 마이크·시스템 stream은 앱에 포함한 신뢰된 로컬 capture renderer만 소유한다. 로컬 문서는 sandbox·contextIsolation·엄격한 CSP를 사용하고 외부 네트워크·탐색·popup·iframe을 차단한다. 승인은 로컬 정확한 main frame에만 결합하며 만료·취소·원격 navigation·두 renderer 종료 때 로컬 창을 닫아 stream을 폐기한다. display handler는 로컬 exact frame과 native userGesture를 다시 검사하고 source 조회 뒤에도 세대와 문서가 같은지 검사한다. Electron display 요청의 빈 mediaTypes와 audio-only 마이크 요청을 구별하고 카메라·임의 권한은 거부한다.

로컬 renderer는 main이 전달한 사용자 시작 동작에서 display 요청을 마이크 OS 권한 prompt 전에 시작한다. 두 입력 중 하나가 실패하면 먼저 열린 입력과 늦게 도착하는 입력 모두 해제한다. 시스템 audio track이 없으면 실패로 처리하며 API에 필요한 임시 video track은 로컬에서 audio 확보 뒤 즉시 stop하고 제거한다. 원격 웹에는 stream·video track·화면 픽셀·source ID를 노출하지 않는다. 고정한 Electron의 소스는 video 요청에 video 없는 callback을 거부하므로 audio-only callback 대안은 사용할 수 없다.

기존 `PcmAudioCapture`를 로컬 renderer에 bundle하여 입력 확보 함수를 주입하고 별도의 전사 client를 만들지 않는다. 두 source를 한 AudioContext의 explicit mono mixer에 연결해 stereo 어느 쪽의 소리도 버리지 않는다. Web Audio 리샘플러와 기존 worklet·`PcmChunkBatcher`·`captureSamples`·ACK 재전송 계약을 유지한다. 두 source가 동시에 최대 진폭을 낼 때 clipping하지 않도록 입력 gain을 둔다. 로컬에서 생성한 16kHz mono PCM16과 작은 입력 metadata만 exact-frame IPC를 통해 원격 웹의 기존 전사에 전달한다. main은 세대·payload·chunk 크기·sample 위치·빈도를 검사한다. PCM 전달은 제한된 in-flight packet과 ACK·timeout을 사용해 원격 renderer 정지 때 무제한 큐를 만들지 않고 명시적 오류로 종료한다. privacy 경계를 위해 제한된 PCM 복사 비용을 수용한다.

각 입력의 상태와 레벨을 따로 제공한다. 기존 마이크 상태 callback은 마이크 의미를 유지한다. 침묵만으로 권한 거부라고 단정하지 않는다. track 종료·mute·AudioContext 중단은 상태 변경으로 감지하고 정상 입력 하나가 다른 입력 장애를 가리지 않게 한다. meter는 활성 캡처 동안만 제한된 빈도로 실행하며 샘플 buffer를 재사용한다. metadata IPC도 제한된 빈도로 갱신한다. 활성 로컬 캡처 창의 audio 처리를 유지하며 idle에는 캡처 창·입력·미터가 없다.

비동기 입력 확보와 worklet 초기화는 세대 식별자로 보호한다. start 도중 stop이나 navigation이 발생하면 늦은 track·AudioContext를 정리하고 이전 세대 chunk를 보내지 않는다. 동시 start는 하나의 초기화만 공유한다. stop은 meter·track listener·worklet·source·context·grant를 해제하며 기존 배처의 마지막 조각 flush 의미를 유지한다. 반복 stop과 시작 실패 cleanup은 안전해야 한다.

마이크·컴퓨터 소리·연결 경고는 RecordingConnectionNotice에서 각각 별도 줄로 표시한다.
알림 너비를 화면에 맞게 제한하고 긴 문장은 자연스럽게 줄바꿈하여 좁은 화면에서도 각 입력의 누락 안내를 읽을 수 있게 한다.

브라우저는 기존 마이크 입력을 그대로 사용한다. 이번 이슈는 데스크톱 캡처 factory와 typed bridge를 제공하며 provider의 제품 선택·입력 안내 UI·로그인 왕복은 APP-893이 연결한다. optional bridge 확장을 지원하지 않는 앱에서는 시스템 캡처를 시작하지 않고 업데이트가 필요함을 알린다.

데이터 선언은 APP-897의 `@heymoa/desktop-contracts`가 소유한다. 원격 bridge·native packet·입력 상태·capability의 소비자는 type-only로 공유 선언을 사용하며 sandbox preload에 runtime dependency를 추가하지 않는다. runtime schema 검사와 상한·수명주기는 각 trust boundary에 남긴다.

captureSamples는 실제 캡처 시계의 공백을 그대로 전달하며 임의의 공백 길이 상한으로 실패시키지 않는다. main은 monotonic sample 위치·sequence·PCM byte 상한·전달 빈도·in-flight ACK로 경계를 검사한다. 정상 stop에서 마지막 PCM drain이 실패하면 factory의 stop은 reject하고 `onCaptureError`가 오류를 알린다. listener·level 정리는 finally로 보장하며 기존 전사 controller는 서버 stop을 보내 세션을 정리하는 의미를 유지한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 원격 웹 renderer에서 stream 확보 후 video 즉시 제거 | 침해된 동일 origin script가 영상 track을 직접 확보할 수 있어 sound-only 경계를 강제하지 못한다 |
| audio-only display callback | Electron 44.5.1 `electron_browser_context.cc`가 video_requested && !has_video를 거부한다 |
| 메인 프로세스에서 PCM 직접 생성 | Web Audio 변환과 worklet·배처를 중복 구현해야 한다 |
| 입력마다 별도 AudioContext·worklet | 두 시간축과 captureSamples를 정렬해야 한다 |
| 마이크 권한부터 기다린 뒤 display 요청 | OS prompt 동안 transient activation이 만료될 수 있다 |
| system picker가 handler를 우회하도록 허용 | exact frame·origin·한 번의 grant 검증을 동일 경로로 유지할 수 없다 |
| 무음이면 권한 실패로 단정 | 실제 회의의 침묵과 죽은 입력을 구별할 증거가 없다 |

## 범위 밖

APP-891 서버 인증, APP-893 제품 runtime·입력 안내와 인증 연결, APP-894 트레이·종료 보호, APP-895 공개 다운로드, APP-896 전체 OS 실측은 해당 이슈가 담당한다. 특정 앱 소리 선택·회의 감지·자동 녹음·디스크 복구·회의 봇은 추가하지 않는다.

## 실패와 되돌리기

grant 거부·만료·frame 변경·track 부재·입력 요청 실패는 시작 실패로 전달하고 이미 열린 자원을 정리한다. renderer 종료는 Chromium stream을 끝내고 main grant를 폐기한다. 강제 종료 후 메모리 복구를 주장하지 않는다. macOS audio usage description이 있어도 실제 입력이 죽어 있을 수 있으므로 packaged 앱의 시스템 음원과 마이크 각각 nonzero PCM을 확인하기 전 완료로 판정하지 않는다. Windows 컴파일 성공은 실제 Windows capture 증거가 아니다. Web Audio 원본·PCM 변환·서버 계약은 유지하므로 desktop factory와 media grant 변경을 되돌리면 브라우저 기준선으로 복귀할 수 있다.

## 열린 질문

Electron API 문서의 loopback Windows-only 주석과 최신 macOS CoreAudio Tap 설명에는 차이가 있다. 고정한 Electron의 소스 경로와 실제 packaged 앱에서 macOS system audio를 확인한다. 임시 video track 중지 뒤에도 audio가 유지되는지, display 요청과 미디어 permission callback 순서도 같은 실행에서 확인한다. 확인 전에는 Windows와 Mac의 실제 캡처 성공을 광고하지 않는다.

## 성공 기준

- [ ] 정확한 main frame·origin·실제 시작 동작·한 번의 grant가 검증되고 다른 권한과 frame은 거부된다.
- [ ] 두 source가 하나의 mono PCM 시간축으로 전달되고 기존 배처와 브라우저 마이크 회귀가 통과한다.
- [ ] 입력별 상태·레벨과 시작 실패·late async·중복 start/stop cleanup이 검증된다.
- [ ] meter·메모리·IPC가 제한되며 idle에서는 입력을 열거나 capture 상태를 폴링하지 않는다.
- [ ] packaged macOS에서 시스템 음원과 마이크 각각 실제 nonzero PCM 및 video 해제 뒤 audio 지속을 확인한다.
- [ ] 기존 웹 필수 검증과 독립·적대적 리뷰가 통과하고 실제 Windows 미검증을 명시한다.

## macOS 실물 QA 증거와 한계

2026-10-05 macOS Apple Silicon에서 별도 scratch QA packaged 앱을 CUA로 실행했다. QA main·페이지·별도 bundle identity만 다르고 당시 production ASAR에서 추출한 preload·CaptureHost·grant·protocol·로컬 renderer·HTML·worklet 등 캡처 파일 10개의 SHA가 동일함을 비교했다. 일반 packaged 앱의 origin 선택과 source는 바꾸지 않았다. QA의 별도 identity이므로 production 로그인·provider 제품 연결·기존 앱의 TCC 승인을 검증한 것은 아니다. 이후 type-only 공통 선언 연결과 gap/stop 오류 처리 수정은 단위·회귀 검증으로 확인하며 이 QA를 해당 수정 뒤의 exact-head 실물 실행으로 주장하지 않는다.

원격 마이크·display 요청 2개는 거부됐고, 로컬 두 media 요청은 exact main frame에서 승인됐다. native display request의 userGesture가 true였으며 시스템 loopback이 선택됐다. 입력 확보 뒤 임시 video 1개는 ended, 남은 video track은 0개, audio track은 live였다. 파일 worklet 시작 뒤 별도 afplay로 왼쪽 무음·오른쪽 440Hz 음원을 재생했다. 마이크 미터 최대가 0인 동안 시스템 미터 최대는 1이고 mixed PCM은 130187개의 nonzero sample, peak 약 0.25003, energy 약 102.157을 보였다. 오른쪽 stereo 소리가 mono 전사 입력에 들어오고 video 종료 뒤에도 audio가 계속됨을 확인한 증거다. 원본 PCM이나 발언은 파일로 저장하지 않고 집계만 남겼다.

중지 후 최종 집계는 250 packet·399680 sample이며 `local-host-disposed`와 `stopped`가 기록됐다. 전체 100ms packet보다 작은 마지막 조각도 종료 때 전달됐다. 마이크 권한 확보와 live 상태는 확인했지만 사람이 말한 음성의 nonzero PCM은 확인하지 않았다. 실제 Windows·Intel Mac·production 로그인 후 전체 기록 시작은 별도 수용 검증으로 남는다.

초기 QA 진단의 `fileOrigin: false`는 native securityOrigin을 문자열 `file://`와 정확히 비교한 관찰 코드의 결과이며, 로컬 문서나 권한 검증 실패를 의미하지 않는다. 실제 보안 검증은 bundled 파일 URL과 exact local frame을 사용한다. 관찰 helper는 이후 문서의 file scheme과 native origin category를 따로 표시하도록 고쳤으며 기존 증거 값을 소급 변경하지 않았다.

## 테스트 품질 검토

권한 만료 테스트의 직접 Date.now 변경은 Node 가상 시계로 교체하여 실제 TTL callback 폐기와 ready 이후 deadline 취소를 검증한다. Host tests는 ACK timeout 직전·직후, 정상 ACK의 deadline 취소, 빠른 입력 상태 변경의 최신 ended 전달, 큰 capture gap 전달, local crash, tail drain 실패 후 자원 해제를 검증한다. 입력 확보·worklet loading 테스트는 polling sleep 대신 observable stop/module-request deferred promise로 동기화한다. runtime에 테스트 전용 adapter를 추가하지 않았다. 기존 realtime session tests는 socket/audio dependency와 가상 timer를 사용하며 기존 재연결·ACK·서버 stop 의미를 유지했다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-892/마이크와-컴퓨터-소리를-함께-녹음해-전사하기)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

기존 캡처는 마이크만 요청하며 한 audio track 상태만 감시합니다.

## 하는 것

- [X] Electron display media grant와 시스템 입력·마이크를 동일 AudioContext로 믹싱합니다.
- [X] 기존 PCM 형식과 captureSamples 좌표·batcher·ACK 재전송을 유지합니다.
- [X] 입력별 상태·음량·권한 실패·중단·비동기 시작 취소·자원 해제를 구현합니다.
- [X] I01에서 확정한 Electron·OS·CPU 지원 행렬의 capability를 확인하고 미지원 환경에서는 캡처 시작을 차단하며 안내합니다.

## 안 하는 것

특정 앱 오디오 선택·회의 자동 감지는 별도 capability로 후속 검토합니다.

## 완료 기준

- 이번 마감 범위 제외 — 미검증·미측정: 실제 macOS packaged app에서 시스템 음원과 마이크 각각 nonzero PCM
- [X] 권한 거부·track 부재·입력 ended·start-stop race 때 거짓 정상 표시 없음
- [X] 16kHz 모노 PCM 계약과 브라우저 마이크 회귀·재연결 검증

## 관련 문서

* [PRD](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/prd.md>)
* [책임 경계](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/architecture.md>)
* [앱 계약](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/contract.md>)
* [보안](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/security.md>)
* [출시](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/rollout.md>)
* [검증](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md>)

---

선행: <issue id="9d3037da-0c3a-4186-bd85-a841f474ad9c" href="https://linear.app/minswon/issue/APP-890/웹-루트를-유지하는-electron-workspace와-보안-경계-구축">APP-890</issue>

Source: PRO-55-I03 · docs projects/PRO-55-데스크톱-회의-사운드-캡처/docs/issues/PRO-55-I03-dual-audio-capture.md @ f5002a4

## 마감 범위 확정 · 2026-10-06

사용자가 Windows 실기기 검증 취소와 완료한 작업을 기준으로 프로젝트 마감을 요청했습니다. 이 이슈는 두 입력 믹싱·PCM·입력 상태·권한 실패·정리 구현과 자동 회귀, 확보한 Mac 시스템 입력 QA를 완료 범위로 닫습니다. 미실행 실기기 수용·미측정 성능은 통과로 표시하지 않고 이번 마감 범위에서 제외합니다. Windows 실기기 검증은 취소합니다. 별도 QA 이슈는 만들지 않습니다.

[확정 범위와 증거](<https://github.com/team-minswon/docs/blob/3a276cfdc69397268074330302d7fdaff7cea2aa/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md#%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EB%A7%88%EA%B0%90-%EB%B2%94%EC%9C%84-%ED%99%95%EC%A0%95>) · docs main `3a276cfdc69397268074330302d7fdaff7cea2aa`.
```

### Linear 댓글 원문

#### 댓글 d7d03a0d-fc54-4db2-bb97-b34cf5b0dc9f

```json
{
  "id": "d7d03a0d-fc54-4db2-bb97-b34cf5b0dc9f",
  "attachments": [],
  "createdAt": "2026-10-05T22:44:37.418Z",
  "updatedAt": "2026-10-05T22:44:37.388Z",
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
- 두 입력 믹싱·PCM·입력 상태·권한 실패·정리 구현과 자동 회귀, 확보한 Mac 시스템 입력 QA를 완료했습니다. 실제 실행 범위와 기존 검증 근거는 [QA](https://github.com/team-minswon/docs/blob/3a276cfdc69397268074330302d7fdaff7cea2aa/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md)에 연결했습니다.

**안 된 것**
- 미실행 실기기 수용 및 미측정 성능은 이번 완료 범위에서 제외했습니다. Windows 실기기 검증은 사용자 요청으로 취소했습니다. 미검증을 성공으로 표시하지 않았습니다.

**설계와 달라진 것**
- 2026-10-06 사용자 요청에 따라 전체 OS 수용 대신 완료한 구현·배포·설계·검증을 기준으로 마감했습니다. 이 기준으로 Done 처리했습니다.
```

#### 댓글 a9c7af73-2d22-44e1-b8bb-4d761dcaa958

```json
{
  "id": "a9c7af73-2d22-44e1-b8bb-4d761dcaa958",
  "attachments": [],
  "createdAt": "2026-10-05T16:11:24.700Z",
  "updatedAt": "2026-10-05T16:11:24.677Z",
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
구현·회귀 기준은 최신 통합 검증으로 체크했습니다. 실제 system-only 440Hz PCM 관측 및 stop/drain 증거는 기존 QA에 있습니다. 사용자 직접 녹음 중 실제 전사·타임라인이 설치 앱에서 보이는 것을 추가 관측했으나, 이 관측으로 마이크/컴퓨터 입력 각각의 독립 nonzero PCM을 입증하지 않으므로 해당 완료 기준은 열어 둡니다. 현재 사용 중인 녹음에 검증용 새 캡처를 시작하거나 강제 종료하지 않습니다. 남은 것은 실제 마이크 독립 입력 수용이며 전체 OS 행렬은 APP896입니다.
```

#### 댓글 cf77e665-6884-4774-b896-f4bc17ae3c56

```json
{
  "id": "cf77e665-6884-4774-b896-f4bc17ae3c56",
  "attachments": [],
  "createdAt": "2026-10-05T15:39:18.201Z",
  "updatedAt": "2026-10-05T15:39:18.166Z",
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
캡처 연결 경고의 표시를 개선했습니다. 마이크·컴퓨터 소리·네트워크 경고를 한 문장으로 연결하지 않고 각각 별도 줄로 표시합니다. 알림 너비를 화면에 맞게 제한하고 자연스러운 줄바꿈과 위쪽 아이콘 정렬을 적용했습니다.

기존 상태·문구·캡처 동작은 유지합니다. 동시 입력 경고를 포함한 집중 검사 13개, typecheck, 변경 파일 eslint, diff check가 통과했고 독립 코드 리뷰에서 추가 결함이 없었습니다. 전용 로컬 브랜치 `fix/app-892/capture-notice-wrap`에서 통합 후보를 준비했습니다. 전체 조합 검증과 화면 확인은 부모 통합 단계에서 이어갑니다. 실제 OS 캡처 QA가 남아 APP-892는 In Progress를 유지합니다.
```

#### 댓글 d56d1fd6-d57d-4639-a0c5-c40d6bb3b514

```json
{
  "id": "d56d1fd6-d57d-4639-a0c5-c40d6bb3b514",
  "attachments": [],
  "createdAt": "2026-10-05T07:42:31.806Z",
  "updatedAt": "2026-10-05T07:42:31.771Z",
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
종료 확인 추가: CUA 화면이 '중지 완료'로 전환됐고 진단에 local-host-disposed 및 stopped를 확인했습니다. 마지막 tail drain 포함 최종250 packets/399680 samples이며 종료 뒤 PCM count가 고정됐습니다. 시스템 소리 검증 및 캡처 종료 검증은 통과입니다.
```

#### 댓글 4e782951-5ee8-4f3f-8fd1-67c61c8d8a5b

```json
{
  "id": "4e782951-5ee8-4f3f-8fd1-67c61c8d8a5b",
  "attachments": [],
  "createdAt": "2026-10-05T07:42:12.585Z",
  "updatedAt": "2026-10-05T07:42:12.545Z",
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
macOS 실제 UI/패키지 캡처 검증(2026-10-05): fresh production ASAR와 10개 capture 모듈 SHA가 같은 별도 QA 앱에서 CUA 클릭으로 실행했습니다. 원격 mic/display 요청 2건은 모두 거부. 로컬 입력 획득 후 임시 videoEnded=true, remainingVideoCount=0, audioLive=true 및 worklet-started 확인. 별도 440Hz 오른쪽 채널 음원을 재생한 시스템 단계에서 microphoneLevelMax=0, systemAudioLevelMax=1, PCM 248 packets/396800 samples/nonzero130187/peak0.2500305/energy102.157 확인했습니다. 음원·캡처 중지를 클릭했고 종료 진단 확인을 이어갑니다. 원본 오디오 저장 없음.

테스트용 앱 이름 변경으로 Electron helper를 찾지 못했던 launch 오류는 CFBundleName/Executable을 원래 값으로 유지해 수정했습니다(shipping capture 소스 변경 없음).

마이크 말소리, Windows, 운영 앱 로그인과 전사 E2E는 이 결과로 완료 처리하지 않습니다. QA 진단의 fileOrigin 표시도 실제 opaque-origin 표현과 일치하도록 확인 중입니다. APP-892는 In Progress 유지.
```

#### 댓글 6278fa23-fecb-478f-bfb3-6c7b331be5fd

```json
{
  "id": "6278fa23-fecb-478f-bfb3-6c7b331be5fd",
  "attachments": [],
  "createdAt": "2026-10-05T07:13:27.922Z",
  "updatedAt": "2026-10-05T07:13:27.886Z",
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

사용자 activation과 정확한 main frame/origin을 검증하는 일회용 grant, renderer 단일 AudioContext와 기존 mono PCM 경로를 확정했습니다.
입력별 상태·빈도를 제한한 음량 표시·늦게 완료된 비동기 시작의 자원 해제를 제공하며, PCM을 IPC로 복사하거나 입력을 상시 켜두지 않습니다.
인증과 웹 제품 연결은 APP-893 범위입니다. macOS packaged 앱에서 permission 순서와 시스템 audio track의 실제 출력을 확인하겠습니다.

Spec: docs `docs/app-892/dual-audio-capture` @ `81204c5` · `projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-892/spec.md`
```

#### 댓글 e5814861-f3db-4d26-8d80-61c1edbaaf0f

```json
{
  "id": "e5814861-f3db-4d26-8d80-61c1edbaaf0f",
  "attachments": [],
  "createdAt": "2026-10-05T07:10:53.833Z",
  "updatedAt": "2026-10-05T07:10:53.807Z",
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

APP-890 기반이 web·docs 프로젝트 브랜치에 반영돼 `feat/app-892/dual-audio-capture`를 만들었습니다.
단일 AudioContext에서 마이크·시스템 소리를 믹싱하며 기존 16kHz PCM·batcher·ACK 경로를 재사용하겠습니다.
권한 거부·입력 종료·시작 취소·화면 이동 때 자원 해제를 먼저 검증하고 packaged macOS에서 실제 nonzero PCM을 확인하겠습니다.
오디오의 IPC 복사를 피하고 상태·음량 갱신을 제한해 캡처 중 CPU·메모리 비용도 확인하겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-892",
  "uuid": "488650e9-b164-464e-8012-0b6ae7eb3102",
  "title": "마이크와 컴퓨터 소리를 함께 녹음해 전사하기",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-892/마이크와-컴퓨터-소리를-함께-녹음해-전사하기",
  "gitBranchName": "feature/app-892-마이크와-컴퓨터-소리를-함께-녹음해-전사하기",
  "createdAt": "2026-10-05T06:55:56.190Z",
  "updatedAt": "2026-10-05T22:44:36.167Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T22:44:36.154Z",
  "startedAt": "2026-10-05T07:10:50.503Z",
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
      "id": "a33529b0-c179-4c03-ada7-d56560954396",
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
      "startedAt": "2026-10-05T06:55:56.190Z",
      "endedAt": "2026-10-05T07:09:41.326Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-05T07:09:41.326Z",
      "endedAt": "2026-10-05T07:10:50.524Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T07:10:50.524Z",
      "endedAt": "2026-10-05T22:44:36.167Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T22:44:36.167Z",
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
        "id": "APP-893",
        "title": "데스크톱 앱에서 로그인·외부 연동·회의 녹음 사용하기 (웹)"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-890",
        "title": "기존 웹을 그대로 사용하는 Mac·Windows 데스크톱 앱 기반 만들기"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
