# 아키텍처 — HeyMoa

> 갱신일 **2026-08-12**
> HeyMoa를 **네 개의 축**(IA · AA · SA · CA)으로 하나씩 본다. 같은 사실을 두 문서에 적지 않고, 필요하면 링크한다.
> 데이터 소유권은 네 축을 가로지르므로 [DA](data-architecture/README.md)로, 물리 스키마는 [ERD](erd/README.md)로 따로 뺐다.
> 네 축이 구조를 세로로 자른다면 [사용자 흐름](user-flow/README.md)은 시간으로 가로로 자른다 — 한쪽에서만 보이는 것이 있다.

| 문서 | 정본으로 갖는 것 | 이럴 때 읽는다 |
|---|---|---|
| [user-flow/](user-flow/README.md) | 회의 전 · 중 · 후로 자른 사용자 흐름 · 각 지점에서 시스템이 아는 것 · 구간 사이가 끊긴 자리 | 기능을 새로 얹기 전에 / 이게 어느 구간의 문제인가 |
| [information-architecture/](information-architecture/README.md) | 화면 트리 · URL · 정보 계층(workspace > project > note) · 권한 · 상태가 화면을 가르는 축 | 화면·경로를 늘릴 때 / 무엇이 무엇 안에 있나 |
| [application-architecture/](application-architecture/README.md) | UI ↔ API ↔ 저장소 대응 · 세 서비스의 내부 구성 · **의존 방향과 그것을 강제하는 장치** · 계약 동기화 사슬 | 코드를 어디에 넣나 / 이 import가 허용되나 |
| [system-architecture/](system-architecture/README.md) | 액터 · 컨테이너 · 외부 시스템 · **경계별 프로토콜과 인증** · 런타임 흐름 3종 · 시간 상수 · 확장 천장 | 무엇이 무엇과 붙어 있나 / 왜 여기서 끊겼나 |
| [cloud-architecture/](cloud-architecture/README.md) | AWS 실측 형상 · 네트워크 격리 · 배포 경로와 롤백 · 관측 · 비용 | 어디에 떠 있나 / 배포를 건드리기 전에 |
| [data-architecture/](data-architecture/README.md) | 원본과 파생의 경계 · 무엇을 지워도 되나 · 재생성 경로 | 데이터가 어디서 나서 어디로 흐르나 |
| [scaling/](scaling/README.md) | 사용자가 늘 때 무엇이 어떤 순서로 먼저 부러지나 · 1만 명 / 10만 명에 무엇을 하나 | 규모를 올리기 전에 / 무엇부터 고쳐야 하나 |
| [erd/](erd/README.md) | 테이블 23개 · 외래키 · 제약 · 삭제 사슬 · 마이그레이션 이력 | 이 칼럼이 무엇을 담나 / 이걸 지우면 뭐가 따라 지워지나 |

```mermaid
flowchart LR
    Q(["무엇이 궁금한가"])
    Q -->|"사용자가 언제 무엇을 하나"| UF["user-flow"]
    Q -->|"사용자가 무엇을 보나"| IA["information-architecture"]
    Q -->|"코드를 어디에 넣나"| AA["application-architecture"]
    Q -->|"무엇이 무엇과 붙어 있나"| SA["system-architecture"]
    Q -->|"어디에 떠 있나"| CA["cloud-architecture"]
    UF -.-> IA -.-> AA -.-> SA -.-> CA
```

## 판(버전)은 날짜로 관리한다

문서 하나가 폴더 하나다. **`README.md` 가 언제나 현재 판이고**, 얼려둔 지난 판이 `YYYY-MM-DD.md` 로 그 옆에 눕는다.

```
architecture/erd/
  README.md        ← 현재 판 (링크는 항상 여기를 가리킨다)
  2026-08-11.md    ← 2026-08-11 자로 얼린 판
```

크게 고치기 **전에** 지금 판을 얼린다. 파일명은 얼리는 날이 아니라 **그 판의 갱신일**이다.

```bash
cp architecture/erd/README.md architecture/erd/2026-08-11.md   # 그 판의 갱신일로
```

- 판 번호는 손으로 붙이지 않는다. 파일명이 곧 버전이고, 현재 판의 버전은 마지막 커밋 날짜다.
- 얼린 판은 **고치지 않는다.** 그때의 기록이다. 오타도 그대로 둔다.
- 사이트에서는 현재 판이 기본으로 뜨고(`/architecture/erd/`), 문서 끝에 판 이력이 자동으로 붙는다. 지난 판 위에는 낡았다는 띠가 붙는다. 둘 다 `site/scripts/sync-content.mjs` 가 만들며 원본 파일에는 넣지 않는다.
- 모든 판을 남길 필요는 없다. 나중에 "그때 왜 이랬나"를 물을 만한 판만 얼린다. 나머지는 git 이 갖고 있다.

## 이 문서들을 읽기 전 알아야 할 것

**MVP 1은 완성된 제품이 아니라 PoC·베타테스트였다.** 기능이 구현돼 있다는 사실이 제품 방향의 근거가 되지 않는다. 이 문서들은 **지금 무엇이 어떻게 서 있는가**를 적은 것이지, 그대로 유지하자는 주장이 아니다.

각 문서는 세 종류를 구분해서 적는다.

| 종류 | 무엇 | 표기 |
|---|---|---|
| 확인한 사실 | 코드·설정·실측으로 확인한 것 | 표와 본문 |
| 설계 전제 | 그렇게 생긴 **이유**로 합의한 것 | "설계 전제" 절 — 뒤집힐 조건을 함께 |
| 미확인 | 지금 아는 것만으로는 단정할 수 없는 것 | "미확인" 절 — 추정을 사실로 승격하지 않는다 |

## 지금 열려 있는 큰 것 다섯

| # | 무엇 | 어디에 |
|---|---|---|
| ① | **AI 산출물의 원문 근거 연결이 아직 없다** — 제품 원칙 2이자 차별화의 본체. 설계(APP-391)는 끝났고 구현 전 | [IA §7](information-architecture/README.md#7-미확인--문서와-코드가-갈린-곳) |
| ② | **server → ai 경계에 애플리케이션 인증이 없다.** 지금은 보안그룹 하나가 막고 있다 | [SA §4](system-architecture/README.md#4-경계-다섯--프로토콜과-인증)·[§12](system-architecture/README.md#12-미확인) · [CA §4](cloud-architecture/README.md#4-네트워크-경로와-격리) |
| ③ | **앱 인스턴스 1개가 기능 정확성의 조건이다** (JVM 내부 STOMP 브로커) | [SA §10](system-architecture/README.md#10-확장-천장--지금-구조가-못-넘는-선) |
| ④ | **IaC가 없다.** 운영 형상이 콘솔에만 있어 재생성이 전부 수작업이다 | [CA §3](cloud-architecture/README.md#3-의도적으로-두지-않은-것)·[§8](cloud-architecture/README.md#8-미확인--열려-있는-것) |
| ⑤ | **회의 하나가 그 안에서 닫힌다.** 회의 전이 비어 있고 회의 후 산출물이 다음 회의로 안 넘어간다 | [사용자 흐름 §5](user-flow/README.md#5-다음-회의로-넘어가는-것--없다) · [확장 판](scaling/user-flow.md) |

## 여기 없는 것

| 찾는 것 | 어디로 |
|---|---|
| API·이벤트 스키마 (정본) | [`contracts/`](../contracts/README.md) |
| 계약을 어떻게 쓰는가 (식별자·오류·멱등성) | [`interfaces/`](../interfaces/README.md) |
| 도메인 규칙·권한·회의 상태 (정본) | [`domain/domain-model.md`](../domain/domain-model.md) |
| 제품 결정 원장 (P-xxx · S-xxx) | Linear · 팀 내부 문서 |
| 이슈 단위 판단 기록 | 각 저장소 `docs/work/` |
