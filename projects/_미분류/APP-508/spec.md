# heymoa-server 하네스 정리

> server 코드·하네스 개선으로 열었지만 하네스(에이전트 지시 파일)만 고쳐 닫았다. 코드 쪽 개선 과제는 기록만 남겼다.

- 이슈: [APP-508](https://linear.app/minswon/issue/APP-508)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server (하네스·지시 파일만, `.kt` 변경 0건)
- 계약 변경: 없음

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 반영: heymoa-server `21b9efd3`(PR 없이 dev 스쿼시, 2026-08-31). 지시 파일 자체를 고치는 작업이라 PR 을 안 거쳤다.
- 한 것: 하네스 버전 폴더(v001·v002·v003)를 걷고 `harness/rules`·`harness/skills` 로 폈다. `.codex/` 를 지웠다(codex 가 `.agents/skills` 를 탐색해 한 자리면 충분). `CLAUDE.md` 를 `@AGENTS.md` 임포트로 줄이고(4,719B → 363B) 내용을 `AGENTS.md` 에 모았다 — codex 는 `.claude/rules/` 를 자동으로 안 읽어 `AGENTS.md` 에 rule 라우팅 표를 둔다. `exception-handling` rule 을 새로 만들고 `logging` 의 「안 남기는 것」을 채웠다. 지워진 클래스(`RelayNoteSharedChatMessageService`)를 가리키던 `architecture` 의 SSE 예외 조항을 걷었다. rule 예시의 실제 클래스 이름 7곳을 가상 이름으로 바꿨다.
- 검증: 마크다운 상대 링크 전수(끊긴 것 0), rule 개수 3곳 동기, 스쿼시 결과 트리가 브랜치 커밋과 해시 동일.
- 남긴 코드 과제(`src/**` 라 범위 밖): `RelayAgentChatMessageService` 의 public 메서드 둘(예외 조항을 걷어 이제 위반), `exception-handling` rule 미준수 다섯(`when` 분기 없이 `BAD_REQUEST` 로 떨어지는 예외 둘·`logsStackTrace`·`details` 의 `activeTurnId`·domain `require` 91곳·`AppErrorType` 매핑 테스트 부재), 외부 API 클라이언트 셋에 로거 없음, rule 없는 주석(형식 표기 1,227건)·시간(JPA auditing 이 `Clock` 우회·`Instant.now()` 13곳·`timestamptz` 0컬럼), `code-review` skill 의 자기모순, `testing.md` 212줄(하네스의 22%).
- 이후: `RelayAgentChatMessageService` 는 APP-541 로 사라져 2026-09-29 server `origin/dev` 에 없다.
