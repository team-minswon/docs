# ✅ Valkey 를 세우고 RDS 를 Multi-AZ 로 바꾼다 *(2026-09-01 완료)*

- 이슈: [APP-527](https://linear.app/minswon/issue/APP-527) · **인프라** (라벨은 `heymoa-server`)
- 프로젝트: [PRO-43 서버 이중화](../../prd.md)
- 선행 없음. 2대 전환은 [APP-537](../APP-537/spec.md) 로 떼어 냈다
- 산출물이 **코드 저장소에 안 남는다** — 콘솔·CLI 다. 완료 댓글에 만든 것을 적는다

## 무엇이 문제인가

인스턴스를 넘겨야 할 상태가 셋인데 둘 자리가 없다. 현재 ElastiCache 는 복제 그룹 0 ·
서브넷 그룹 0 · 커스텀 파라미터 그룹 0 이다 (2026-09-01 실측).

## 이렇게 만든다

### 자원 넷 — 셋은 공짜고 하나만 과금이다

| | 값 | 되돌리기 |
|---|---|---|
| 서브넷 그룹 `heymoa-valkey-subnets` | `subnet-0e58c4a9314636f84`(2a) · `subnet-03e9b9ab06bca0003`(2b) — **RDS 와 같은 쌍** | ❌ 생성 후 불가 |
| 파라미터 그룹 `heymoa-valkey9` | family `valkey9` · `maxmemory-policy` = **`noeviction`** | ✅ |
| SG `heymoa-valkey-sg` | **규칙 없이 껍데기부터.** 태스크 SG 가 생기면 `6379 ←` 추가 | ✅ |
| 복제 그룹 `heymoa-valkey` | valkey **9.1** · `cache.t4g.micro` × 2 · **클러스터 모드 끔** · Multi-AZ · TLS · 저장 시 암호화 | 일부 ❌ |

🔴 **클러스터 모드를 끄는 이유는 Pub/Sub 이다.** 켜면 채널이 슬롯에 묶여 `SPUBLISH`/`SSUBSCRIBE`
를 써야 하고 「이 대화의 구독자가 어느 노드에 있나」를 우리가 신경 쓰게 된다.

⚠️ **reader endpoint 를 쓰지 않는다.** 복제 지연으로 방금 쓴 이벤트가 안 보이면 화면에는
**재생 구멍**으로 보인다. replica 는 읽기 분산이 아니라 장애 조치용이다.


⚠️ **SG 인바운드의 소스가 될 ECS 태스크 SG 는 [APP-534](../APP-534/spec.md) 에서 생긴다.**
그래서 SG 는 **규칙 없이 껍데기부터** 만들고 나중에 `6379 ←` 를 추가한다. 순서를 안 막는다.

⚠️ **복제 그룹은 [APP-533](../APP-533/spec.md) 착수일에 만든다.** 만든 순간부터 과금인데
코드가 붙기 전엔 값이 0이다. RDS Multi-AZ 와 다른 점이 이것이다.

### 실제 결과 — 검증까지

```
PING(auth):     PONG
role:master  connected_slaves:1  slave0:...state=online
PING(no auth):  NOAUTH Authentication required.
파라미터 그룹:   heymoa-valkey9 · ParameterApplyStatus: in-sync (두 노드 다)
```

| | 만든 것 |
|---|---|
| 복제 그룹 | `heymoa-valkey` · valkey **9.1.0** · `cache.t4g.micro` × 2 · 클러스터 모드 끔 · TLS · 저장 시 암호화 · 자동 장애 조치 |
| 노드 | `-001` 2a **primary** / `-002` 2b **replica** |
| endpoint | `master.heymoa-valkey.d1trbd.apn2.cache.amazonaws.com:6379` |
| AUTH | 별도 시크릿 `heymoa/valkey/auth` |
| SG 규칙 | `sgr-039ba9662ee69b1b5` — `6379 ← heymoa-app-sg` |
| RDS | `MultiAZ: true` · 백업 **7일** · 클래스는 **안 올림** |

### 🔴 검증이 잡은 것 — IAM

인스턴스 역할이 새 시크릿을 **못 읽었다**(`READ_DENIED`). `heymoa-server-secret-read` 가
`heymoa/server/prod-*` ARN 하나로 좁혀져 있었다. 인라인 정책 `heymoa-valkey-secret-read` 를
**추가**했다(기존 정책은 안 건드림).

🔴 **Fargate 태스크 역할에도 같은 권한이 필요하다** ([APP-534](../APP-534/spec.md)).
안 넣으면 태스크가 뜨고 나서 Valkey 인증에서 죽는다.

### 설계와 달라진 것

**복제 그룹을 코드보다 먼저 만들었다.** 원래는 「과금인데 코드 붙기 전엔 값이 0」이라 미루기로
했는데, 그 계산이 **되돌릴 수 없는 선택 넷과 TLS·AUTH 클라이언트 설정을 미리 밟아 보는 값**을
빠뜨렸다. 실제로 그 덕에 위 IAM 결함을 코드 착수 전에 잡았다.

---

