# agent 채팅 프레임은 ai 가 Valkey Stream 에 쓰고 server 는 읽어서 SSE 로 흘린다

- 상태: 채택됨
- 작성일: 2026-09-03
- 대체: [ADR-0012](0012-agent-chat-sse-relay.md) 의 「`POST /messages` 응답이 곧 SSE 이고 server 가 ai 의 SSE 를 받아 통과시킨다」
- 관련 문서: [PRO-44](../projects/PRO-44-AgentChat-기능-Redis-Streams-로-개선/prd.md), [ADR-0011](0011-server-only-oauth-credentials.md), APP-541 · APP-550 · APP-551

## 맥락

ADR-0012 는 server 가 유일한 public edge 로 ai 의 SSE 를 받아 브라우저로 통과시키는 구조를 골랐다. 그 결과
프레임이 server 프로세스 메모리(링·로그)에만 있고, ai 로 가는 연결을 server 의 릴레이 스레드가 붙들고 있어
**턴의 수명이 그 스레드의 수명**이었다. 새로고침·재시작·인스턴스 추가·중지 전파·중지 시 부분 답 유실이 전부
이 한 원인이다. PRO-43 이 server 를 두 대로 늘리려다 이것을 드러냈고, 한 대에서도 이미 아팠다.

## 결정

- **프레임의 producer 는 ai 다.** ai 는 턴 시작·승인 재개 요청에 `202` 로 답하고 백그라운드 태스크가 프레임을
  Valkey Stream `heymoa:turn:{turnId}` 에 `XADD` 한다. TTL 600초, `MAXLEN ~ 20000`. ai 는 server 를 부르지 않는다.
- **server 는 읽는다.** 브라우저가 `GET /v1/agent-chats/{chatId}/turns/{turnId}/events?after=` 로 붙으면 `XRANGE` 를
  200ms 로 폴링해 SSE 로 흘린다. `id:` 는 entry id 그대로다. `POST /messages` 와 `POST …/resolve` 는 `202 {turnId}` 다.
- **저장은 끝날 때 한 번.** 종료 프레임을 먼저 본 쪽(전달용 리더 · 중지 핸들러 · 1초 워치독)이 스트림을 처음부터
  읽어 행을 만들고 조건부 UPDATE 로 턴을 굳힌다. 항상 도는 소비자(consumer group)는 두지 않는다.
- **중지는 Valkey 키 플래그.** server 가 `heymoa:turn:{turnId}:cancel` 을 세우고 ai 가 프레임마다 본다. 협조적 취소다.
- server 가 유일한 public edge 인 것, 도구 자격증명이 server 에만 있는 것, 인증이 `access_token` 쿠키인 것은 ADR-0012 그대로다.

## 대안

**대안 1 — server 가 producer.** ai 의 SSE 를 server 가 받아 `XADD`. 재생과 팬아웃은 풀리지만 ai 로 가는 연결을 server
스레드가 여전히 붙들어 배포 순간 도는 턴이 죽는 자리가 남는다. 기각.

**대안 2 — consumer group 으로 프레임마다 DB 저장.** 스트림에 전부 있어 프레임마다 쓸 이유가 없고, 컨트롤
스트림·클레임·중복 처리가 딸려 온다. 서버 측 소비자가 여럿 생길 때 다시 본다. 기각.

**대안 3 — ai → server HTTP 완료 콜백.** 워치독이 1초 안에 보므로 ai 가 server 를 알 필요가 없다. 기각.

**대안 4 — Pub/Sub 으로 구독자 깨우기·취소 전파.** 마지막 알림 하나가 유실되면 「다음」이 없어 영영 멈춘다. 취소는
유실 대비로 플래그가 밑에 있어야 하므로 플래그가 본체다. 기각.

## 결과

- 새로고침·재시작·다른 인스턴스 모두 같은 스트림에서 이어받는다. 탭을 닫아도 답이 남는다. 중지하면 부분 답이 남는다.
- server 의 릴레이 스레드 풀(동시 32)·링·로그·번호 발급기·`drainThrough` 가 사라진다.
- **Valkey 가 새 단일 장애점이다.** 지금은 채팅이 Valkey 없이 돈다. 뒤에는 못 돈다. 앱은 떠 있어야 한다.
- 세 저장소가 서로 호환이 안 돼 한 창에 `ai → server → web` 순으로 나간다.
- ai 인스턴스가 턴 도중 죽으면(드레인 상한 120초를 넘는 턴) 워치독이 실패로 굳힌다. 이어 돌리기는 별건.
- ElastiCache 비동기 복제라 장애 조치 때 entry id 가 되감길 수 있다. 정본은 Postgres 라 감수한다.
- `POST` + SSE 가 사라져 브라우저가 `EventSource` 를 쓸 수 있는 길이 열린다. 다만 이 프로젝트는 `fetch` 를 유지한다.
