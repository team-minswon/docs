# 아키텍처 변경 제안

갱신: 2026-10-05

영향: heymoa-web·Electron 앱, 인증 계약은 필요 시 heymoa-server.

## 현재 책임

웹 `lib/transcription/audio.ts`가 마이크를 PCM으로 변환하고 `realtime-session.ts`가 전송·ACK·재연결을 담당합니다. 캡처 factory 주입 지점이 있으므로 별도 전사 클라이언트를 만들 필요가 없습니다. 현재 미ACK 버퍼는 메모리이며 강제 종료·프로세스 충돌 뒤 디스크 복구는 지원하지 않습니다.

## 바뀐 책임

```mermaid
flowchart LR
    WEB["운영 HeyMoa 웹"] --> CAPTURE["브라우저 오디오 입력·믹싱"]
    DESKTOP["Electron 메인·preload"] -->|"사용자 승인 캡처"| CAPTURE
    CAPTURE --> PCM["기존 PCM worklet"] --> SESSION["기존 전사·복구"]
    WEB -->|"상태 요약"| TRAY["메뉴 막대·트레이"]
```

웹을 현재 레포 루트에 유지하고 `apps/desktop` workspace를 추가합니다. 운영 웹을 HTTPS URL로 열어 웹 기능을 복제하거나 앱에 Next 서버를 포함하지 않습니다. Electron 메인은 캡처 권한·화면 요청·창·트레이·종료 보호를 담당하며 remote renderer는 기존 AudioContext와 worklet에서 마이크와 시스템 입력을 같은 시간축으로 믹싱합니다.

신규 배포의 지원 기준은 macOS 14.2 이상 Apple Silicon과 Windows 11 x64입니다. Intel Mac 신규 다운로드·빌드·Homebrew 설치는 제공하지 않으며 과거 Intel 릴리스 파일과 당시 검증 기록은 보존합니다. Electron은 지원되는 안정 버전을 정확히 고정하고 해당 버전의 OS 요구사항과 캡처 동작을 확인합니다. Windows 10·Windows ARM·특정 앱 캡처는 지원으로 광고하지 않습니다.

## 경계와 불변식

| 경계 | 책임 | 불변식 |
|---|---|---|
| OS 입력→웹 캡처 | Electron grant·브라우저 미디어 | 각 입력 종료를 별도로 감지하고 실패 시 다른 입력으로 정상 표시하지 않음 |
| 캡처→전사 | 기존 capture-config·session | 샘플 형식·captureSamples 좌표·ACK 재전송 계약 유지 |
| 웹→메인 | 검증된 bridge | 승인한 정확한 origin과 메인 frame만 허용 |
| 창→종료 | 메인·웹 상태 | 창 X는 숨김, 미전송 버퍼 존재 시 종료 확인, 강제 종료 복구를 주장하지 않음 |
| 웹→Vercel | 기존 root build | desktop 패키지·바이너리를 웹 tracing 산출물에 넣지 않음 |

전체 시스템 오디오부터 제공합니다. 특정 앱 캡처는 Apple Core Audio Tap과 Windows Application Loopback의 OS별 모듈이 추가로 필요하므로 별도 capability로 분리합니다. 앱별 선택·회의 자동 감지는 초기 동작의 전제에 넣지 않습니다.

## 선택한 이유

| 대안 | 판단 |
|---|---|
| 웹 소스를 앱에 번들 | 웹 변경에도 앱 업데이트가 필요해 사용자 목적과 어긋남 |
| 웹을 apps/web로 이동 | Vercel root·alias·하네스 이동 위험에 비해 현재 목표에 이득이 작음 |
| 별도 OS 전사 클라이언트 | 기존 복구·프로토콜을 복제하게 됨 |
| 회의 서비스별 SDK | 단순 소리 캡처에 서비스별 인증·권한이 불필요 |

계약 정본은 구현 레포에서 확정합니다. 프로젝트 문서는 변경 제안이며 현재 구조 정본을 대신하지 않습니다.
