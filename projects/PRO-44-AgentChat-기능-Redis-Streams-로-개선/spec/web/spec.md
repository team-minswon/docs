# web — 커서를 문자열로 (이슈 번호 미정)

저장소 `heymoa-web` · 브랜치 `pro-44` · server 쪽 [../APP-541/spec.md](../APP-541/spec.md)

**server 와 같은 창에 나간다.** 먼저 나가면 `Number("01K4…-…")` 이 `NaN` 이라 커서가 영영 `null`.

---

## 바뀌는 것 넷

| 자리 | 전 | 후 |
|---|---|---|
| `lib/chat/stream-protocol.ts:99` `seq: number \| null` | 숫자 | `cursor: string \| null` |
| `:286` `Number(id)` | 숫자 파싱 | 그대로 문자열. 빈 문자열이면 `null` |
| `:296` `advanceCursor` — 「더 큰 것만」 | 단조 비교 | **마지막에 본 것.** 프레임은 순서대로 오고 문자열은 크기 비교가 안 된다 |
| `GET /messages` 응답 `cursor: number` | `0` 이 정상값 | `string \| null`. **`null` 이면 물을 스트림이 없다** — `GET /events` 를 안 연다 |

## 지우는 것

- `turn_started` payload 의 `startSeq` 읽기 (`stream-protocol.ts:12` 주석, `sse-handler.ts:153,293,626`)
- 「`0` 이면 null 이 아니다」 분기 (`:182`) — `0` 이 더 이상 없다
- `stream_resync` 의 `id:` 로 커서 올리기 (`:288`) — 이제 `id:` 가 없다. **`needsResync` 만 세운다** (이미 있는 동작)
- 「턴 경계에 구멍 `40 → 1001`」 주석 — 구멍이 없다

## mocks

`lib/mocks/sse-handler.ts` 의 `seq` 카운터를 `"MOCKTURN00001-{n}-0"` 꼴 문자열로. 계약 검사(`contract-consistency.test.ts:140`)가 `cursor` 필드 존재를 보므로 이름은 `cursor` 로 유지.

## 테스트

| | 기대 |
|---|---|
| `id: 01K4XABCDEFGH-1735689600000-0` 프레임 | `cursor` 가 그 문자열 그대로 |
| `id:` 없는 `stream_resync` | `needsResync=true`, `cursor` 그대로 |
| `GET /messages` `cursor: null` | `GET /events` 요청 **0회** |
| 새로고침 → `cursor` 로 `GET /events?after=` | 쿼리에 그 문자열 그대로 |
