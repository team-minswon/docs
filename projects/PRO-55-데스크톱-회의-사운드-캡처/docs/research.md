# 노트테이킹 서비스 조사

조사일: 2026-10-05

공식 제품 문서의 동작 설명을 조사했습니다. 제품 내부 코드·성능·권한 실측은 확인하지 않았습니다.

| 제품 | 공식적으로 설명하는 방식 | HeyMoa에 적용할 판단 |
|---|---|---|
| [Granola](https://www.granola.ai/blog/how-to-use-granola-with-zoom) | 시스템 오디오+마이크, Zoom API 불필요 | 서비스별 SDK 없이 OS 캡처 |
| [Otter](https://help.otter.ai/hc/en-us/articles/35973988280215-Otter-Desktop-App-Mac-Windows) | 기존 웹 기능과 봇 없는 기록 | 웹 재사용·녹음 상태·빠른 제어 |
| [Fireflies](https://guide.fireflies.ai/articles/1208704416-getting-started-with-the-fireflies-desktop-app?lang=en) | 봇과 로컬 캡처 선택, Webex 등 지원 | 여러 회의 앱을 같은 캡처 경로로 지원 |
| [Fathom](https://help.fathom.video/en/articles/11577345) | 새 봇 없는 Mac 경험, Windows는 예정 | OS별 같은 기능을 실측 전 단정하지 않기 |

Fathom 공식 도움말과 마케팅의 Windows 설명은 차이가 있어 동등 지원 근거로 쓰지 않습니다. 회의 감지·자동 녹음 기능은 제품마다 다르며 HeyMoa는 사용자 시작을 유지합니다.

## OS·배포 근거

- [Apple Core Audio Tap](https://developer.apple.com/documentation/coreaudio/capturing-system-audio-with-core-audio-taps): 프로세스별 캡처 가능. 전체 시스템 소리와 특정 앱 선택을 별도 capability로 취급합니다.
- [Microsoft Application Loopback](https://learn.microsoft.com/en-us/samples/microsoft/windows-classic-samples/applicationloopbackaudio-sample/): PID·하위 프로세스 캡처, Windows build 요구가 일반 Windows 10 지원과 다릅니다.
- [Electron 캡처 소스 문서](https://github.com/electron/electron/blob/main/docs/api/desktop-capturer.md): macOS audio usage description 누락 시 dead stream 위험, 제거된 fallback flag에 의존하지 않습니다.
- [Electron 보안](https://www.electronjs.org/docs/latest/tutorial/security): 원격 웹에 Node·원시 IPC를 노출하지 않습니다.
- [Google OAuth 정책](https://developers.google.com/identity/protocols/oauth2/policies): embedded user-agent 인증을 우회하지 않습니다.
- [Electron 코드 서명](https://www.electronjs.org/docs/latest/tutorial/code-signing), [Apple Developer ID](https://developer.apple.com/developer-id/): 배포 서명·공증 및 업데이트 요건을 확인합니다.
- [Homebrew Cask 기준](https://docs.brew.sh/Acceptable-Casks): unsigned 테스트는 자체 tap과 공개 cask 등록 기준을 구분합니다.
