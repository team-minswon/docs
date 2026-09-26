# PRO-51 프로젝트 문서

> PRD: [`../prd.md`](../prd.md) 가 **왜**를, 여기가 **어떻게**와 **무엇을 정했나**를 든다. 이슈별 구현 설계는 `../spec/APP-N/`.

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [결정 기록](결정.md) | **판단의 정본.** 30초 창·알림 시각·리스 기준 종료·3초 규칙·공백 표시·로그·배포 게이트 없음 등 25건과 버린 안 |
| [구조](architecture.md) | 녹음 한 번이 여러 연결에 걸칠 때 누가 무엇을 들고 어디서 저장을 확인하나. 바뀌는 경계와 계약 |
| [끊김 사다리](state.md) | 끊긴 뒤 몇 초에 브라우저·server·화면이 무엇을 하나. 원인별 한 줄 |
| [관측](observability.md) | 로그 형식·사건별 키·ERROR 기준·시험과 운영의 LogQL |
| [출시](rollout.md) | 브랜치·배포 순서·옛 web 과 새 server 호환·되돌리기 |
| [데이터 관계](erd.md) | 열 넷 추가·`audio_objects` 유일 제약 교체·새 표 `transcript_gaps` |
| [QA](qa.md) | 세 층(테스트·docker·lab)과 시나리오 Q1~Q12 |
| [이슈 지도](issue-map.md) | 이슈 6개(초안 14개를 합침)의 선행 관계와 APP 번호 |

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> DEC["결정 기록"]
    DEC --> ARCH["구조"]
    DEC --> STATE["끊김 사다리"]
    DEC --> OBS["관측"]
    ARCH --> ROLL["출시"]
    STATE --> QA["QA"]
    OBS --> QA
    ARCH --> MAP["이슈 지도"]
    STATE --> MAP
    OBS --> MAP
```

판단의 원본 자료는 로컬 `heymoa/실시간-전사-장애복구/` 폴더다(분석·조사·재현기·보고서 사이트).

## 아직 정하지 않은 것

- ALB `deregistration_delay` 60 → 30초 — 드레인 실측 뒤([D-19](결정.md#d-19))
- 발화 길이 상한(S2) — 운영 발화 길이 분포를 잰 뒤 다른 프로젝트에서([D-20](결정.md#d-20))
