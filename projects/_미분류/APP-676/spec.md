# 뒤 요청이 자리를 가져가도 앞 요청의 요약 성공을 버리지 않는다

> 성공한 요약이 저장되지 않고 사라지던 것을 멈추고, 신구를 요청 id 가 아니라 판으로 가른다.

- 이슈: [APP-676](https://linear.app/minswon/issue/APP-676)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 (`status`·`result`·`stale` 필드 그대로, 채워지는 경우만 늘어난다)
- 읽은 문서: docs `origin/main @ 0c6fe5a`

## 문제

2026-09-22 19:27 KST, 할 일 수정 일곱 번이 요약 요청 일곱 개를 만들었다.

| 승인 버전 | 결과 |
|---|---|
| 5 · 6 · 7 · 8 | FAILED |
| **9** | **SUCCEEDED** |
| 10 · 11 | FAILED |

저장된 요약은 `status=FAILED`, `success_result_version = null` 이다. **판 9 의 성공이 사라졌다.**

```kotlin
fun succeed(requestId: String, resultVersion: String, criteria: String) {
    if (generationRequestId != requestId) return   // ← 조용히 버린다
```

판 9 의 콜백이 도착했을 때 `generationRequestId` 는 이미 판 11 이었다.

`RequestProjectSummaryHandler` 의 `ponytail:` 주석이 이 상황을 예고해 두었다 — 「먼저 접수된 쪽이 성공해도 그 결과는 버려진다.」

## 받을 자리는 이미 있었다

`ProjectConceptSummaryResponse` 가 `status`·`result`·`stale` 을 **따로** 내보내고, `ReadProjectConceptSummaryService` 는 성공의 판을 프로젝트 현재 판과 비교해 `stale` 을 이미 계산한다.

**「낡았지만 있는 요약」을 표현할 그릇이 이미 있었다.** 그 자리에 넣지를 않았을 뿐이다.

## 설계

성공 결과는 `generationRequestId` 와 **무관하게** 기록하고, `status` 만 최신 요청이 정한다. 그래서 「FAILED 인데 낡은 결과가 있다」가 표현되고 `stale` 이 그 사실을 말한다.

### 신구를 무엇으로 가르나 — 요청 id 가 아니라 판

처음에는 TSID 가 시간순인 것을 이용해 요청 id 사전순으로 가르려 했다. **기존 통합 검사 둘이 빨개졌다.**

읽어 보니 그 검사들은 **같은 판**의 성공 둘을 다룬다(`capture(..., 1, 0)` 이 전부 같다). 같은 판이면 갈아치울 이유가 없고, 갈아치우면 `resultVersion` 만 흔들린다. 요청 id 로 가르면 같은 판에서도 나중 것이 이겨 그 계약이 깨진다.

판으로 가르면 같은 판은 처음 것을 지키고 새 판만 덮는다. **`stale` 이 비교하는 것도 판이라 기준이 하나로 맞는다.**

### 판을 요약 행이 직접 든다

`lastSuccess` 뷰는 `successRequestId` 로 요청 행을 이어 판을 읽는다. 엔티티 자신은 판을 모른다. 비교하려면 매번 조회하거나 들고 있어야 한다.

nullable 두 열을 더해 엔티티가 들게 한다. 기존 행은 NULL 이고 NULL 이면 비교 없이 받는다 — 지금 성공 결과가 있는 행이 없어 손실이 없다.

## 안 하는 것

**계기를 안 건드린다.** 할 일 수정 일곱 번이 요청 일곱 개를 만드는 것 자체가 더 큰 문제다 — 비용도 경합도 거기서 온다. 다만 「마감일 변경에 전체 재요약이 맞는가」는 제품 판단이라 따로 정한다. 이 이슈는 **이미 만든 결과를 버리지 않는 것**만 한다.

## 검증

- 뒤 요청이 진행 중일 때 앞 요청의 성공이 결과로 남는 것을 본다
- 판이 새롭지 않은 성공이 덮지 않는 것을 본다
- `status` 는 최신 요청이 정하는 것을 본다
- 기존 통합 검사 둘이 그대로 초록인 것을 본다 — 같은 판을 안 갈아치우는 계약이 살아 있어야 한다
- `./gradlew spotlessCheck build`

## 배포 뒤 볼 것

다음에 요약이 연달아 걸렸을 때 `status=FAILED` 인데 `result` 가 채워지고 `stale=true` 로 나오는지.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- PR: heymoa-server #252 → dev `d69f8eba`. spec docs `main @ 10e0b5d`.
- 운영에서 난 사례: 2026-09-22 19:27 KST, 할 일 수정 일곱 번이 요약 요청 일곱 개(승인 판 5~11)를 만들었다. 판 9 만 SUCCEEDED 였는데 콜백이 왔을 때 `generationRequestId` 가 이미 판 11 이라 버려졌고, 저장된 요약은 `status=FAILED`, `success_result_version = null` 이었다. `RequestProjectSummaryHandler` 의 `ponytail:` 주석이 예고한 경합이다.
- 마이그레이션 `V20260922_1946__summary_success_version.sql` 로 nullable 두 열을 더했다.
- 빨강 먼저: 네 검사 중 「결과를 남긴다」 하나만 빨갰고 나머지 셋은 수정 전에도 맞는 동작이라 초록이었다.
- 남은 것: 계기(할 일 수정마다 전체 재요약)는 제품 판단으로 남겼다. 배포 뒤 확인(`status=FAILED` 인데 `result` 가 차고 `stale=true`)은 이슈에 기록이 없다.
