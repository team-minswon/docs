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
