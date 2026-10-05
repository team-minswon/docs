# 보안과 개인정보

갱신: 2026-10-05

## 보호할 것

| 행위·데이터 | 위협 | 보호 방법 |
|---|---|---|
| 시스템 소리·마이크 | 웹 XSS·외부 frame의 권한 사용 | exact origin·메인 frame 검증, 사용자 시작 grant, 최소 API |
| 로그인 세션 | callback 가로채기·교환 재사용 | PKCE·state·일회용 짧은 만료 코드·HttpOnly 쿠키 |
| OS 접근 | 원격 코드의 파일·shell 사용 | nodeIntegration 해제·contextIsolation·sandbox, raw IPC 비노출 |
| 설치 파일 | 배포물 변경·출처 위장 | GitHub release 출처·SHA256·서명 상태 명시 |

매 IPC에서 senderFrame과 현재 메인 frame 및 HTTPS origin을 확인합니다. preload의 한 번의 검사만으로 대체하지 않습니다. popup·iframe·외부 navigation에 네이티브 권한을 넘기지 않고 외부 http(s) 링크는 검증 후 OS 브라우저로 엽니다. 운영 origin을 런타임 환경변수로 임의 교체할 수 있게 하지 않습니다. 로컬 개발 허용은 개발 모드로 제한합니다.

## 동의·보존·삭제

사용자가 기존 녹음 안내와 시스템 소리 포함 안내를 확인한 뒤 시작합니다. 전체 시스템 소리는 알림·음악까지 포함할 수 있음을 알립니다. 캡처 권한은 종료·navigation·renderer 종료 때 해제합니다. 원본 오디오의 새 영구 저장 경로는 도입하지 않으며 기존 메모리 버퍼 보존 의미를 유지합니다. 메인 로그·트레이에는 전사 전문·토큰·쿠키를 남기지 않습니다.

## 감사와 대응

상태 로그는 입력별 track 상태·캡처 세대·종료 사유·버전·미전송 여부만 기록합니다. origin 또는 payload 거부는 개인정보 없이 진단 가능합니다. bridge 취약점이 발견되면 웹에서 캡처 진입을 차단하고 안전한 앱 버전 다운로드를 안내합니다.
