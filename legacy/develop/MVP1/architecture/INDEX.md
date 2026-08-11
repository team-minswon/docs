# INDEX — develop/MVP1/architecture/

> 갱신일 **2026-07-26**

MVP1 시스템을 **다섯 개의 축**으로 나눠 본다. [../README.md](../README.md)가 서비스 사이의 흐름과 규약을 소유한다면, 이 폴더는 **구조를 축별로 하나씩** 소유한다. 같은 사실을 양쪽에 적지 않고, 흐름이 필요하면 README를 링크한다.

| 파일 | 정본으로 갖는 것 | 이럴 때 읽는다 |
|---|---|---|
| [system-architecture.md](system-architecture.md) | C4 수준의 시스템 경계 — 액터, 컨테이너 4개, 외부 시스템, 경계별 프로토콜과 인증 | "이 시스템에 무엇이 있고 무엇과 붙어 있나"를 한 장으로 |
| [aws-architecture.md](aws-architecture.md) | Terraform으로 **확인된** AWS 리소스와, 코드로 확인되지 않는 배포 경로의 분리 | 어디에 무엇이 떠 있나 / 배포를 건드리기 전에 |
| [application-architecture.md](application-architecture.md) | 세 서비스의 내부 모듈 구성과 **의존 방향 규칙**, 그 규칙을 강제하는 장치 | 코드를 어디에 넣나 / 이 import가 허용되나 |
| [information-architecture.md](information-architecture.md) | 사용자가 보는 정보 구조 — workspace > project > note 계층, URL, 챗봇 2종의 탐색 위치, 권한 | 화면·경로를 늘릴 때 / 무엇이 무엇 안에 있나 |
| [data-architecture.md](data-architecture.md) | 데이터 소유권, DB 분리 규칙, 서비스 사이의 데이터 흐름(push·pull) | 데이터를 어디에 두나 / 누가 원본을 갖나 |
| INDEX.md | 이 파일 | — |

```mermaid
flowchart LR
    Q(["무엇이 궁금한가"])
    Q -->|"무엇이 있고 무엇과 붙어 있나"| SY["system-architecture"]
    Q -->|"어디에 떠 있나"| AW["aws-architecture"]
    Q -->|"코드를 어디에 넣나"| AP["application-architecture"]
    Q -->|"무엇이 무엇 안에 있나"| IA["information-architecture"]
    Q -->|"누가 원본을 갖나"| DA["data-architecture"]
    SY -.->|"흐름·규약이 필요하면"| RD["../README.md"]
    DA -.-> RD
```

## 기준 커밋

이 폴더의 영구 링크는 전부 아래 커밋에 고정돼 있다. 코드가 달라졌으면 해당 문서의 기준 커밋부터 갱신한다.

| 대상 | 커밋 | 브랜치 |
|---|---|---|
| heymoa-ai | [`60ee59a`](https://github.com/team-minswon/heymoa-ai/tree/60ee59a2717c959075bc33a65e054f92b5a275fc) | `dev` |
| heymoa-server | [`bf192cc`](https://github.com/team-minswon/heymoa-server/tree/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f) | `dev` |
| heymoa-web | [`87e0834`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6) | `dev` |
| heymoa-infra | [`0c6f7b0`](https://github.com/team-minswon/heymoa-infra/tree/0c6f7b05aa88721a30ef0f0180e62b7f4b3e16e4) | `main` |

## 문서마다 세 절로 나눈다

| 절 | 무엇 | 어떻게 쓰나 |
|---|---|---|
| 확인한 사실 | 위 커밋의 코드·설정을 읽고 확인한 것 | 근거 파일을 영구 링크로 단다 |
| 설계 전제 | 코드가 그렇게 생긴 **이유**로 팀이 합의한 것 | 뒤집힐 조건을 같이 적는다 |
| 미확인 | 저장소만으로는 알 수 없는 것 | 추정을 사실로 승격하지 않는다. 어디를 봐야 하는지 적는다 |

## 여기 없는 것

| 찾는 것 | 어디로 |
|---|---|
| 요청이 오가는 순서, 공통 규약 전문 | [../README.md](../README.md) |
| 서비스 하나의 책임·입출력 요약 | [../ai/README.md](../ai/README.md) · [../server/README.md](../server/README.md) · [../web/README.md](../web/README.md) |
| API·이벤트 스키마 (정본) | [../contracts/INDEX.md](../contracts/INDEX.md) |
| 계약을 **어떻게 쓰는가**(식별자·오류·멱등성 규약) | [../interfaces/INDEX.md](../interfaces/INDEX.md) |
| 이슈 단위 판단 기록 | [../decision/INDEX.md](../decision/INDEX.md) |
| 도메인 규칙·권한·회의 상태 (정본) | [pm/2-product/domain-model.md](../../../pm/2-product/domain-model.md) |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../../AGENTS.md)
