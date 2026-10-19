# 사용자 표시를 사용자별 키로 옮기고 로그아웃 때 지운다

- 이슈: [APP-1182](https://linear.app/minswon/issue/APP-1182)
- 프로젝트: [PRO-63 브라우저 저장소 정리](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음

## 무엇이 문제인가

PRD 의 「왜 지금」과 같다.

## 이렇게 만들었다

- `lib/storage/user-flags.ts` 한 모듈. 세 표시의 이름을 `USER_FLAGS` 로 선언하고 `readUserFlag` · `writeUserFlag` · `clearUserFlags` 를 낸다. 읽기는 「없음(null)」과 「저장소를 못 읽음(undefined)」을 구분한다 — 소개 안내는 못 읽으면 닫힌 것으로 본다(못 읽는 브라우저에서 매번 뜨는 안내가 되지 않게).
- 옛 키 정리는 모듈을 처음 읽을 때 한 번(`purgeLegacyOnce`).
- 사용자를 모르는 상태(`useAuthUserId` 가 `undefined`)에서는 표시를 읽지도 쓰지도 않는다. `useAuthUserId` 는 공급자가 없어도 던지지 않는다.
- `leaveAuthenticatedApp` 이 `resetAnalytics()` 곁에서 `clearUserFlags()` 를 부른다. 로그아웃과 세션 만료가 모두 이 자리를 지난다.
- 모듈 머리 주석에 저장소 전체 키의 자리 기준과 지금 있는 키 목록을 둔다.
- 설계 이력: 정리안에서는 로그아웃 때 지우는 것을 별도 단계로 뒀으나, 「남은 값이 다른 사람 로그인에 문제가 될까 봐」라는 요청 의도에 맞춰 같은 이슈에서 함께 했다.

## 시험

- 사용자별 분리, 옛 키 정리 때 분석 거부 보존, 전체 삭제 때 기기 범위 키 보존, 소개 · 말풍선 · 답변 읽음 컴포넌트 시험.

## 알려진 한계

- `leaveAuthenticatedApp` 이 `clearUserFlags()` 를 부르는 연결을 직접 검증하는 시험은 없다.
