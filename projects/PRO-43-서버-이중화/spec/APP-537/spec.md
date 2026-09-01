# 태스크를 둘로 늘린다 — 여기가 이중화다

- 이슈: [APP-537](https://linear.app/minswon/issue/APP-537) · **인프라** (라벨 `infra` · `heymoa-server`)
- 프로젝트: [PRO-43 서버 이중화](../../prd.md)
- 선행: 🔴 [APP-531](https://linear.app/minswon/issue/APP-531) · [APP-533](https://linear.app/minswon/issue/APP-533) · [APP-534](../APP-534/spec.md).
  `deregistration_delay` 는 [APP-535](../APP-535/spec.md) 도 필요하다
- 산출물이 코드 저장소에 안 남는다 — 완료 댓글에 적는다

## 무엇이 문제인가

없다. **이 이슈는 스위치를 올리는 것이다.** 앞의 넷이 진짜 작업이고, 여기서 하는 일은
`desiredCount: 1` → `2` 다.

🔴 **먼저 늘리면 안 된다.** 앞이 안 끝난 채로 늘리면
[판정 표](../../docs/README.md#판정-한-표--전수)의 「조용한 정지」가 프로덕션에서 난다 —
오류로 안 드러나는 종류라 알아채는 데 오래 걸린다.

## 이렇게 만든다

| | 값 |
|---|---|
| `desiredCount` | **2** · AZ `2a` / `2b` (VPC 에 이 둘뿐이다) |
| `deregistration_delay` | 300s → **60s** — [APP-535](../APP-535/spec.md) 가 끝난 뒤에만 |
| ALB `stickiness` | **false 유지** |
| RDS | 단일 AZ → **Multi-AZ** · 백업 1일 → 7일 · 인스턴스 한 단계 위 |

### stickiness 를 안 켜는 이유

WebSocket 은 Upgrade 시점에 **TCP 로 이미** 한 인스턴스에 귀속되고, transcription REST 는
`contexts` 를 안 본다(`grep streamHandler transcription/presentation/api/` → 결과 없음).
켜도 동작이 같고, **켜면 재연결이 죽은 인스턴스로 다시 가려 해 오히려 나쁠 수 있다.**

### RDS 는 독립이다

서브넷 그룹 `heymoa-database-subnets` 가 **이미 2a·2b 를 걸친다.** 서브넷 작업이 없고 코드
의존이 0이라 **언제 해도 된다** — 다만 전환 중 짧은 끊김이 있으니 여기 묶어 둔다.

## 무엇을 포기했나

🔴 **알람 없이 2대를 운영한다.** 지금은 죽으면 서비스가 죽어서 알지만, 2대에선 **반만 죽어도
조용하다.** 한 대가 죽은 채로 며칠 갈 수 있고 그동안 나머지가 두 배를 받는다.
감수하기로 한 결정이다 ([안 하는 것 B](../../docs/안-하는-것.md)).

## 범위 밖

- 최소 알람 · CloudWatch — 📌 [안 하는 것](../../docs/안-하는-것.md)
- DRAINING 수명주기 — 📌 미결. 재연결이 있으면 배포가 「죽음」이 아니라 「끊겼다 붙음」이다
- 조립 디스크 총량 · 아웃박스 처리량 — 두 대로 나눠도 안 풀린다

## 어떻게 실패하나

| | |
|---|---|
| 앞의 넷 중 하나라도 덜 끝났다 | **조용한 정지.** 절반의 화면이 오류 없이 멈춘다 |
| `dereg` 를 [APP-535](../APP-535/spec.md) 전에 줄인다 | 재연결이 없는데 유예만 줄어 **더 자주 끊긴다** |
| DB 연결이 모자란다 | 태스크 2 × 10 + ai 15 = **35**. `max_connections` 를 안 쟀다 |

## 완료 기준

**두 브라우저를 서로 다른 태스크에 붙여야 한다.** 같은 태스크에 붙으면 아무것도 검증이 안 되는데
검증된 것처럼 보인다 — 통과하는 실패다.

- 시크릿 창 둘로 같은 노트. 한쪽에서 녹음하면 **다른 쪽 화면이 움직인다**
- A 에서 턴 시작 → 탭 닫기 → 다시 열기 → **지나간 답이 이어진다**
- 녹음 중 `update-service --force-new-deployment` 로 배포해도 전사가 **끊겼다 다시 붙는다**
- `pg_stat_activity` 로 연결 수를 확인한다
- **되돌리기**: `desiredCount: 1`. 즉시
