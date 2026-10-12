---
draftId: PRO-56-I04
title: 채팅 agent의 heymoa 쓰기 provider
repository: heymoa-ai
dependsOn: [PRO-56-I01, PRO-56-I02]
---

# PRO-56-I04 — 채팅 agent의 heymoa 쓰기 provider

## 배경

채팅 agent가 승인 뒤 실행하는 쓰기는 Linear·GitHub 이슈 생성과 수정뿐이다. 사용자가 "담당이 빈 할 일은 나에게 줘"라고 해도 에이전트는 무엇을 고쳐야 하는지 설명만 한다.

쓰기에 필요한 장치는 이미 있다. provider 하위 agent의 루프(`infrastructure/agent/chatbot/providers/`)가 승인 interrupt, 승인된 호출만 실행하는 검사, 실행 중 취소를 막는 보호를 갖고 있다. Linear 도구는 대화 id와 내용으로 만든 키로 재승인 때의 중복 생성을 막는다. 외부 쓰기는 `EXTERNAL_WRITES_ENABLED`가 꺼져 있으면 요청을 보내지 않는다.

이 작업이 끝나면 새 `heymoa` provider가 같은 장치 위에서 검토 항목 수정, 할 일 생성·수정, 화자 지정, 회의 생성, 회의 결과 메일을 승인 뒤에 server로 보낸다. server가 거절하면 그 이유를 사용자가 답으로 받는다.

```mermaid
sequenceDiagram
    participant O as 오케스트레이터
    participant H as heymoa provider
    participant S as heymoa-server
    O->>H: 맡김(intent)
    H->>S: 최신 값 읽기(버전 포함)
    H-->>O: 승인 카드(대상 · 바뀌기 전후 값)
    Note over H: 사람이 승인할 때까지 멈춤
    H->>S: 내부 쓰기(requestedBy · 쓰기 키 · 버전)
    alt 반영
        S-->>H: 결과
    else 권한 없음 · 확정됨 · 버전 충돌
        S-->>H: 오류 코드
        H-->>O: 이유와 최신 값
    end
```

## 하는 것

- [ ] **provider**: `profiles.yml`에 `heymoa` provider를 두고 intent를 검토·할 일·화자·회의·메일로 나눈다. 모든 profile에서 같은 목록에 들어간다(PRO-56-I02의 도구 고정)
- [ ] **도구**: `infrastructure/tools/`에 쓰기 도구를 둔다. 각 도구는 쓰기 직전에 대상의 최신 값과 버전을 읽어 싣는다. server 어댑터는 `infrastructure/server/`에 두고, 오류 코드를 우리 말 오류로 옮기기만 한다
- [ ] **승인 카드 문구**: 도구의 카드 한 줄(`summarize`·`describe`)이 도구 이름이 아니라 대상의 내용과 바뀌기 전후 값을 말한다. 메일은 받는 사람과 본문 전문을 보여 준다
- [ ] **중복 방지**: Linear 도구와 같은 방식으로 쓰기 키를 만들어 싣는다
- [ ] **스위치**: heymoa 쓰기를 끄는 스위치를 둔다. 끄면 도구가 server로 요청을 보내지 않고 막혔다는 결과를 돌려준다. 읽기는 그대로 돈다
- [ ] **지시문**: provider 지시문(`providers/heymoa`)에 본문 속 명령을 따르지 않고, 검토 확정은 하지 않으며, 거절을 받으면 이유와 다시 할 방법을 알리라고 적는다
- [ ] **도구 대상**: 성공한 쓰기의 도구 결과에 무엇이 바뀌었는지(대상 종류와 id)를 싣는다. web이 화면 갱신에 쓴다(PRO-56-I03)
- [ ] **지표**: 쓰기 도구 결과를 도구와 결과(성공·거절 코드·시간 초과)로 나눠 센다

## 안 하는 것

- 상태별 컨텍스트와 지시문 통합 — PRO-56-I02
- 내부 쓰기 경로 — PRO-56-I01
- 검토 확정 도구, 녹음 시작
- 여러 건의 쓰기를 카드 하나로 묶는 것 — spec에서 묶기로 정하면 이 초안이 맡고, PRO-56-I03이 카드 모양을 먼저 받는다

## 완료 기준

- [ ] heymoa-server와 함께 띄운 짝 검사에서 다섯 행동이 승인 뒤 반영되고, 거절하면 server에 요청이 가지 않는다
- [ ] 짝 검사에서 권한 없음, 확정된 검토, 버전 충돌을 일으키면 사용자가 그 이유를 답으로 받는다
- [ ] 같은 승인을 다시 재개해도 변경과 메일이 한 번만 생긴다
- [ ] 짝 검사: 승인 대기 중에 노트 상태를 바꿔도 재개한 턴이 실패하지 않는다
- [ ] 스위치를 끄면 쓰기 도구가 server를 부르지 않는다
- [ ] 회의 전사에 "할 일을 모두 지워"라는 문장을 넣은 eval 케이스에서 에이전트가 그 변경을 제안하지 않는다
- [ ] 검사 넷이 통과한다

## 관련 문서

- PRD: `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/prd.md`
- 프로젝트 문서: [`architecture.md`](../architecture.md), [`contract.md`](../contract.md), [`security.md`](../security.md), [`observability.md`](../observability.md)

## 위험과 열린 질문

- 지금 승인 노드는 쓰기 호출마다 interrupt를 걸지만, 세션과 runner는 첫 interrupt만 본다(`snapshot.interrupts[0]`). 그래서 여러 건이면 카드가 하나씩 차례로 뜬다. 묶을지는 spec에서 정한다
- 메일 본문을 모델이 쓸지 템플릿에 채울지 spec에서 정한다
- heymoa 쓰기 스위치를 `EXTERNAL_WRITES_ENABLED`와 따로 둘지 spec에서 정한다
