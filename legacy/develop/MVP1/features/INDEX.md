# INDEX — develop/MVP1/features/

> 갱신일: 2026-08-01

Web → Server → Agent → Server → Web 전체 왕복을 사용자 기능별로 설명한다. 필드 정본은 [contracts/](../contracts/INDEX.md), 경계 규칙 정본은 [interfaces/](../interfaces/INDEX.md)다.

| 파일·폴더 | 내용 | 이럴 때 읽는다 |
|---|---|---|
| [README.md](README.md) | 전체 구조·기능 지도·근거 수준·정본 경계 | 처음 들어왔을 때 / 어떤 기능 문서로 갈지 모를 때 |
| [personal-chat/](personal-chat/README.md) | 개인 Agent 채팅 — 세션·컨텍스트·SSE·히스토리 저장 | 개인 질문 한 턴이 어떻게 끝까지 도는지 |
| [shared-chat/](shared-chat/README.md) | 공유 Agent 채팅 — ACTIVE gate·입력 lock·관전자·공유 히스토리 | 회의 중 여러 사용자가 Agent를 함께 쓸 때 |
| [context-retrieval/](context-retrieval/README.md) | note/workspace 컨텍스트 pull과 데이터 소유권 | Agent가 최신 전사·요약·노트 목록을 얻는 법 |
| [read-tools/](read-tools/README.md) | 승인 없는 외부 조회 도구 실행 | Linear·GitHub 조회가 채팅 안에서 도는 법 |
| [write-tool-approval/](write-tool-approval/README.md) | 쓰기 도구 승인·interrupt 재개·감사 기록 | 외부 시스템 변경 전후의 권한과 상태를 볼 때 |
| [meeting-analysis/](meeting-analysis/README.md) | 회의 분석 `202 + callback`·멱등·watchdog | 회의 종료 후 분석 결과가 저장되는 법 |

각 기능 폴더는 `README.md`, `examples.md`, `errors.md`를 가진다.

---

> 문서를 추가·이동·삭제·개명하면 이 INDEX와 [상위 INDEX](../INDEX.md)를 같은 변경에서 갱신한다.
