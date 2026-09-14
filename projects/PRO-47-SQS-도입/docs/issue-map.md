# PRO-47 이슈 지도

> 이 표가 **이슈 사이 순서의 정본이다.** 상태·담당·일정·우선순위는 Linear 에서만 관리한다.

초안 문서(`PRO-47-Ixx`) 단계를 거치지 않고 Linear 에 바로 발행했다. 그래서 초안 ID 대신 APP 번호가 행의 키다.

## 구현 순서

Mermaid 는 아래 표를 읽기 쉽게 그린 것이다. 표가 바뀌면 같이 고친다.

```mermaid
flowchart LR
    A587["APP-587 · 초대 메일을 아웃박스로<br/>server"] --> A590["APP-590 · 초대 메일을 SQS 로<br/>server"]
    A596["APP-596 · SQS 발행·수신 배선<br/>server"] --> A590
    A596 --> A591["APP-591 · 화자 분리 조립·제출을 큐로<br/>server"]
    A588["APP-588 · 스케줄러 스레드 풀 분리<br/>server"]
    A589["APP-589 · 접음 ✖"] -.->|큐·IAM 은 실물로 남는다| A596
```

**APP-587 · APP-588 · APP-596 은 서로 안 막는다** — 코드 · 설정 · 배선으로 갈려 셋을 같이 시작할 수 있다. **APP-590 부터 일렬이다.**

**APP-589 는 접었다.** 큐 넷과 IAM 은 그 이슈가 **실제로 만들었고 계정에 서 있다** — [infra.md](../spec/APP-589/infra.md) 가 그 기록이고 2026-09-14 실측으로 값이 일치한다. 접은 것은 손으로 든 폴링 루프 243줄이다. `src/main` 에 소비자도 발행 호출도 0건이라 **프로덕션에서 한 줄도 안 도는 코드**였고, 쓰는 사람(APP-590·591)이 생기기 전이라 지금 바꾸는 값이 가장 쌌다. → [APP-596](../spec/APP-596/spec.md)

## 이슈

| 이슈 | 제품 결과 | 대상 레포 | 선행 | 구현 지시 |
|---|---|---|---|---|
| [APP-587](https://linear.app/minswon/issue/APP-587) | 재배포·SES 실패에도 초대 메일이 결국 나간다 | heymoa-server | 없음 | [spec](../spec/APP-587/spec.md) |
| [APP-588](https://linear.app/minswon/issue/APP-588) | 조립이 남의 회의 녹음을 안 끊는다 | heymoa-server | 없음 | [spec](../spec/APP-588/spec.md) |
| ~~[APP-589](https://linear.app/minswon/issue/APP-589)~~ | **접음** — 큐·DLQ·IAM 은 실물로 남는다 | — | — | [spec](../spec/APP-589/spec.md) · **[infra](../spec/APP-589/infra.md) 는 유효** |
| [APP-596](https://linear.app/minswon/issue/APP-596) | 큐로 옮길 일들이 올라탈 바닥이 선다 | heymoa-server | 없음 | [spec](../spec/APP-596/spec.md) |
| [APP-590](https://linear.app/minswon/issue/APP-590) | 발송 경로가 큐가 된다 (동작 변화 없음) | heymoa-server | APP-587, APP-596 | [spec](../spec/APP-590/spec.md) |
| [APP-591](https://linear.app/minswon/issue/APP-591) | 회의 종료 뒤 화자 분리가 즉시 시작된다 | heymoa-server | APP-596 | [spec](../spec/APP-591/spec.md) |

## 보류 — `heymoa-ai` 가 걸리는 셋

**이슈를 만들지 않고 보류한다.** 배포 순서가 두 저장소에 얽히는 것에 더해, **다른 프로젝트가 같은 자리를 건드리고 있어 충돌 가능성이 있다.** 그쪽이 정리된 뒤에 다시 본다.

그래서 이 프로젝트의 완료 기준에서도 이 셋에 달린 항목은 빠진다 — 아래 PRD 의 기준 중 `callbackUrl` 이 0 이 되는 것과 답이 DB 에 남는 것이 그렇다.

| 무엇 | 대상 레포 | 왜 미뤘나 |
|---|---|---|
| 에이전트 채팅 턴 결과를 큐로 받는다 | heymoa-server · heymoa-ai | 답의 정본이 Valkey 스트림에서 DB 로 옮겨가는 변경이라 두 레포의 배포 순서를 먼저 정해야 한다 |
| 회의 분석 요청을 큐로 옮긴다 | heymoa-server · heymoa-ai | `callbackUrl` 경계가 사라지는 본체. 계약 변경이 따라온다 |
| 개념 요약·승인 재개·재점검을 같은 큐에 얹는다 | heymoa-server · heymoa-ai | 위 둘이 배선을 증명한 뒤에 나머지 `kind` 를 얹는다 |

## 착수 조건

| 이슈 | 먼저 닫아야 할 결정 |
|---|---|
| APP-596 | BOM import 순서 — SDK 를 레포 핀(2.31.24)에 둘지 starter 핀(2.31.78)에 맞출지 |
| APP-596 | [통합 테스트 방식](통합-테스트.md) — 루프가 프레임워크 것이 되면 컨테이너로 지킬 것이 줄어든다 |
| APP-591 | 리스너가 lease 를 걸고 메시지를 먼저 지우는 순서 |

프로젝트 마감은 Linear 의 [PRO-47](https://linear.app/minswon/project/pro-47-sqs-도입-ce2de45bc45a) 이 정본이다.
