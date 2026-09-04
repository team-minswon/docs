# 태스크를 둘로 늘린다 — 여기가 이중화다

- 이슈: [APP-537](https://linear.app/minswon/issue/APP-537) · **인프라** (라벨 `infra` · `heymoa-server`)
- 프로젝트: [PRO-43 서버 이중화](../../prd.md)
- 선행: 🔴 [APP-531](https://linear.app/minswon/issue/APP-531) · [APP-533](https://linear.app/minswon/issue/APP-533) · **[APP-541](https://linear.app/minswon/issue/APP-541) ([PRO-44](../../../PRO-44-AgentChat-기능-Redis-Streams-로-개선/prd.md))** · [APP-534](../APP-534/spec.md).
  `deregistration_delay` 는 [APP-535](../APP-535/spec.md) 도 필요하다
- 산출물이 코드 저장소에 안 남는다 — 완료 댓글에 적는다

> 🔴 **2026-09-02 정정 — 선행이 하나 늘었다.** 앞 판은 `531 · 533 · 534` 셋이었다.
> **APP-533 의 범위가 ① 노트 토픽으로 좁아지고 채팅 팬아웃이 PRO-44 로 갔다.** 그래서
> 533 만 하고 여기로 오면 **채팅이 조용히 멈춘다** — 아래 「먼저 늘리면 안 된다」가 말하는
> 바로 그 종류다. 근거는 [APP-533 spec](../APP-533/spec.md) 의 2차 축소 정정 블록.
> ⚠️ 아래 「앞의 **넷**이 진짜 작업이고」도 그래서 **다섯**이 됐다.

> ✅ **2026-09-04 정정 — 그 선행 조건은 이미 충족돼 있었다.**
>
> Grafana 의 `heymoa-server` 로그에 `aws_ecs_task_arn` · `aws_ecs_container_arn` ·
> `container_id` · `cloud_availability_zone` · `aws_ecs_task_revision` 이 **전부 붙어 있다.**
> 태스크 정의의 `OTEL_RESOURCE_PROVIDERS_AWS_ENABLED` 가 이미 일하고 있었다. `service.instance.id`
> 자체는 SDK 가 만드는 UUID 라 재시작마다 바뀌지만, **어느 태스크인지는 위 속성들이 말한다.**
> 두 대가 되어도 로그·지표·트레이스를 가를 수 있다. 아래 블록은 그때의 판단이라 남겨 둔다.

> ~~🔴 **2026-09-02 추가 — 이슈가 아닌 선행 조건이 하나 더 있다: `service.instance.id`.**~~
>
> [APP-534](../APP-534/spec.md) 가 등록한 `heymoa-server:1` 의 OTel 설정은
> `OTEL_SERVICE_NAME` 과 `OTEL_RESOURCE_ATTRIBUTES`(namespace·environment) 뿐이라
> **인스턴스를 가르는 속성이 없다.** 한 대일 때는 암묵으로 성립했다 — **여기서 2대가 되는
> 순간 지표·트레이스·로그가 구분 없이 섞인다.** SDK 가 붙이는 UUID 는 어느 태스크인지 말해
> 주지 않고 재시작마다 바뀐다.
>
> 🔴 **아래 「알람 없이 2대를 운영한다」와 곱해진다.** 알람이 없으니 사람이 대시보드로
> 「반만 죽은 것」을 봐야 하는데, **그때 어느 태스크가 아픈지 못 가린다.**
>
> ⚠️ **해결 방법은 미확정이다.** OTel Java agent 가 ECS 메타데이터
> (`ECS_CONTAINER_METADATA_URI_V4`)를 읽어 `aws.ecs.*` 를 붙일 수 있는 것으로 **보이나
> agent 2.30.0 의 기본값과 정확한 플래그 이름을 확인 못 했다.** 조사 중이다
> ([관측](../../docs/관측.md)).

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
| ~~`service.instance.id` 가 없는 채로 늘린다~~ | ✅ **2026-09-04 정정 — 안 섞인다.** `aws_ecs_task_arn` · `container_id` · `cloud_availability_zone` 이 이미 붙는다 |

## 완료 기준

**두 브라우저를 서로 다른 태스크에 붙여야 한다.** 같은 태스크에 붙으면 아무것도 검증이 안 되는데
검증된 것처럼 보인다 — 통과하는 실패다.

- 시크릿 창 둘로 같은 노트. 한쪽에서 녹음하면 **다른 쪽 화면이 움직인다**
- A 에서 턴 시작 → 탭 닫기 → 다시 열기 → **지나간 답이 이어진다**
- 녹음 중 `update-service --force-new-deployment` 로 배포해도 전사가 **끊겼다 다시 붙는다**
- `pg_stat_activity` 로 연결 수를 확인한다
- **되돌리기**: `desiredCount: 1`. 즉시

---

## 2026-09-03 실측 — 늘리기 직전의 자리

선행 이슈 다섯(531 · 533 · 534 · 535 · APP-541)이 전부 `dev` 에 병합되고 운영에 나갔다. PRO-44 는
2026-09-03 에 ai → server → web 순으로 배포해 새로고침·중지·승인을 실사용으로 확인했다. ai 도 같은 날
Fargate 로 갔다([552](../APP-552/spec.md)). **남은 선행은 `service.instance.id` 하나다**(미결,
[관측](../../docs/관측.md)). 이것 없이 늘리면 두 태스크의 로그·지표가 섞인다 — 위 「어떻게 실패하나」의
마지막 줄. 그래서 **아직 안 올린다.** 아래는 올리는 사람이 그대로 밟을 값과 절차다.

### 지금 값 (읽기 전용 실측, CLI)

| 항목 | 지금 | 늘릴 때 |
|---|---|---|
| `heymoa-server` `desiredCount` | 1 (`heymoa-server:5`) | **2** |
| server 배포 설정 | ROLLING · `minimumHealthyPercent 0` · `maximumPercent 100` · 서킷 브레이커 롤백 켬 | **`minimumHealthyPercent 100` · `maximumPercent 200`** |
| `heymoa-ai` 배포 설정 | ROLLING · 100 / 200 | 그대로 |
| 대상 그룹 `deregistration_delay` | **60s — 이미 줄여져 있다** (535 가 끝났으니 조건도 맞다) | 그대로 |
| ALB stickiness | false | 그대로 |
| RDS Multi-AZ · 백업 7일 | ✅ [527](../APP-527/spec.md) 에서 끝났다 | 없음 |

> ⚠️ **server 의 `0 / 100` 은 한 대에서 「내리고 올리는」 배포다.** 지금도 배포마다 옛 태스크가 먼저
> 빠지고 새 것이 뜰 때까지(대략 기동 시간만큼) API 가 비어 있다. 한 대일 때는 다른 길이 없어서 그렇게
> 뒀지만 2대에서 이 값을 그대로 두면 **배포 중에 두 대가 동시에 빠질 수 있다.** 늘리는 명령에 배포
> 설정을 같이 바꾼다.

### 늘린 뒤 배포가 가는 길

`100 / 200` · desired 2 면 ECS 가 새 리비전 태스크를 먼저 올리고(순간 최대 4개), 새 것이 ALB 헬스체크를
지나면 옛 것을 하나씩 뺀다 — 대상 그룹에서 빼고 `deregistration_delay` 60초를 기다린 뒤 `SIGTERM`,
`stopTimeout` 만큼 드레인. 새 태스크가 기동에 실패하면 서킷 브레이커가 이전 리비전으로 되돌린다.

그 사이 사용자에게 일어나는 일은 PRO-43·44 가 이미 막아 둔 것들이다. 도는 채팅 턴은 ai 가 Valkey 스트림에
쓰고 있으니 옛 server 태스크가 죽어도 새 태스크의 `GET …/events?after=` 로 이어진다(PRO-44). 전사
소켓은 끊겼다가 [535](../APP-535/spec.md) 의 재연결이 새 세션으로 잇는다.

### 절차

1. `service.instance.id` 를 먼저 푼다 — task definition 의 `OTEL_RESOURCE_ATTRIBUTES` 에 태스크를 가르는
   값을 넣고 Grafana 에서 갈리는지 본다. 이것이 끝나기 전에는 2 로 가지 않는다
2. 한 명령으로 둘을 같이 바꾼다 — `desiredCount 2` 와 배포 설정 `minimumHealthyPercent=100,maximumPercent=200`.
   따로 하면 첫 배포가 옛 값(0 / 100)으로 나간다
3. `describe-services` 로 `runningCount 2`, `describe-tasks` 로 두 태스크가 `2a` · `2b` 에 하나씩인지
4. 위 「완료 기준」을 그대로 밟는다 — 시크릿 창 둘을 **서로 다른 태스크**에 붙인다(응답 헤더나 로그의
   태스크 id 로 가른다). 같은 태스크면 아무것도 검증한 게 아니다
5. `pg_stat_activity` 로 연결 수. RDS 접속은 이제 EC2 가 없으니 일회성 Fargate 태스크 + ECS Exec 으로 간다(📌 아직 안 만들었다)
6. **되돌리기**: `desiredCount 1`. 배포 설정은 `100 / 200` 을 그대로 둬도 된다 — 한 대에서도 새 것을 먼저
   올리고 옛 것을 빼는 쪽이 지금보다 낫다

---

## 2026-09-04 — 선행 둘이 미리 치워졌다

| 무엇 | 어떻게 |
|---|---|
| 배포 설정 `0/100` → **`100/200`** | 이날 server 재배포가 세 번 필요해 먼저 바꿨다. 재배포에 API 가 안 빈다 — 실제로 세 번 다 `api.heymoa.app` 이 계속 응답했다 |
| `service.instance.id` | **애초에 문제가 아니었다.** 위 정정 블록 |

**남은 것은 `desiredCount 1 → 2` 뿐이다.** 롤링이 실제로 도는 시간과 두 대일 때의 비용은
[롤링과 비용](../../docs/인프라와-배포/2026-09-04-롤링과-비용.md).

⚠️ **하나 발견했다 — `stopTimeout` 이 `deregistration_delay` 보다 짧다.** ALB 는 60초를 기다리는데
ECS 는 30초 뒤에 `SIGKILL` 한다. 긴 요청이 잘릴 수 있다. **안 고쳤다.**
