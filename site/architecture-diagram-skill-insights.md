# 아키텍처 다이어그램 배치·연결선 skill 설계 인사이트

갱신: 2026-08-18

## 이 문서의 목적

이 문서는 아키텍처 다이어그램을 자동으로 그리거나 고칠 때 반복해서 적용할 판단 기준을 정리한다. 특정 그래프의 좌표를 보존하려는 문서가 아니다. 다른 프로젝트에서도 쓸 수 있도록 다음 질문에 답한다.

- 무엇을 먼저 배치해야 하는가?
- node와 area는 어떤 기준으로 묶고 분리해야 하는가?
- edge는 어느 면에 연결하고 어디에서 꺾어야 하는가?
- 자동 감사와 screenshot 검토는 각각 무엇을 잡아야 하는가?
- 이 지식을 skill로 만들 때 무엇을 본문·reference·script로 나눠야 하는가?

여기서 `node`, `edge`, `port`, `area`, `boundary`, `lane`, `corridor`는 그래프 구현에서 쓰는 식별자이므로 원문을 유지한다.

## 목차

- 먼저 확인한 사실과 핵심 결론
- 의미 모델과 diagram별 관점
- node·port·edge·area 배치 정책
- sequence diagram의 별도 정책
- 자동 검증과 screenshot 비평
- 반복해서 실패한 접근
- skill package와 실행 절차 초안
- 아직 일반화하지 않은 부분

## 먼저 확인한 사실

현재 구현과 1920×1080 browser audit에서 다음을 확인했다.

- node 중앙의 한 port로 연결을 몰면 edge가 node 가까이에서 겹쳐 연결 대상을 구분하기 어렵다.
- 모든 edge를 직교선으로 바꿔도 node 배치가 흐름을 따르지 않으면 굴절과 U-turn이 남는다.
- node·boundary·label 충돌이 0이어도 전체 화면에서 선 다발의 순서를 읽기 어려울 수 있다.
- 외부 provider를 하나의 큰 `External` area로 묶으면 소유권은 보이지만 실제 소비 모듈과의 관계는 멀어진다.
- queue·function·storage를 자원 종류별로 한곳에 모으면 순차 처리 경로가 장거리 배선처럼 보인다.
- 아이콘 중심 node에서 카드 폭을 연결 기준으로 쓰면 투명 여백 때문에 arrowhead가 아이콘과 떨어져 보인다.
- sequence diagram은 일반 node-link router를 재사용하면 actor lifeline과 message endpoint가 어긋난다.
- 자동 수치 검사는 재현 가능한 결함을 잘 찾지만, 의미 흐름과 시선 이동은 screenshot을 직접 봐야 판정할 수 있다.

현재 audit는 충돌, 대각선, endpoint gap 같은 명확한 오류를 잡는다. 반면 최근 전체 감사에서는 핵심 오류가 0이어도 `overBentEdges`와 `uTurnEdges` 진단이 각각 다수 남았다. 이 수치는 곧바로 실패를 뜻하지 않는다. 상세 그래프와 overview의 허용 기준이 다르며, self-loop와 경계 진입처럼 예외도 있기 때문이다. 다만 “기하 오류 0”만으로 완료를 선언하면 안 된다는 근거는 된다.

## 핵심 결론

좋은 배치는 node를 예쁘게 정렬한 결과가 아니라, 독자가 가장 중요한 edge를 적은 시선 이동으로 추적하게 만든 결과다.

따라서 작업 순서는 다음과 같아야 한다.

1. 독자와 diagram 관점을 정한다.
2. 의미상 반드시 보여야 하는 흐름과 포함관계를 추출한다.
3. primary backbone을 먼저 배치한다.
4. backbone에 맞춰 node·area·provider를 놓는다.
5. 각 edge의 연결 면과 port 순서를 정한다.
6. 충돌 없는 직교 route를 만든다.
7. 관련 edge를 평행 corridor로 정돈한다.
8. 자동 감사와 screenshot 비평을 반복한다.

라우터가 나쁜 배치를 구제하게 만들지 않는다. 네 번 이상 꺾어야만 연결되는 edge는 대개 routing 문제가 아니라 layout conflict다.

## 1. 의미 모델을 기하보다 먼저 고정한다

### diagram마다 질문이 다르다

같은 시스템이라도 diagram 종류에 따라 최적 배치가 달라진다.

| 관점 | 독자가 답해야 하는 질문 | 우선하는 배치 |
|---|---|---|
| Information Architecture | 어떤 화면과 기능으로 이동하는가? | root에서 여러 행·열로 퍼지는 탐색 구조 |
| Application Architecture | 어떤 모듈이 책임을 나누고 상호작용하는가? | 도메인·runtime area와 호출 backbone |
| System Architecture | 요청과 비동기 처리가 어떤 실행 단위를 거치는가? | 처리 순서와 handoff 위치 |
| Cloud Architecture | 트래픽·데이터·배포·관측이 어떤 경계를 통과하는가? | Region·VPC·AZ·subnet 포함관계와 traffic lane |
| State diagram | 어떤 상태와 조건 분기가 있는가? | 상태 전이 spine과 branch |
| Sequence diagram | 누가 언제 누구에게 메시지를 보내는가? | actor lifeline과 시간축 |

모든 관점을 같은 tree layout으로 처리하지 않는다. “같은 계층은 같은 열” 같은 규칙은 탐색 구조에는 도움이 될 수 있지만, 실행 흐름에서는 불필요한 폭이나 높이를 만든다.

### 정본은 graph 의미다

layout을 바꾸기 전에 다음 의미를 고정한다.

- node의 책임과 소유 주체
- edge의 source, target, 방향, 동기·비동기 여부
- group의 실제 포함관계
- primary와 secondary 관계
- gateway처럼 boundary에 걸쳐야 하는 node
- 외부 provider와 이를 소비하는 내부 모듈

좌표를 맞추기 위해 의미를 바꾸지 않는다. 특히 ALB와 NAT처럼 역할이 다른 구성요소를 선이 편하다는 이유로 연결하거나, IAM을 runtime traffic node처럼 놓지 않는다.

## 2. node 배치 정책

### primary backbone을 먼저 그린다

전체 화면에서 반드시 읽혀야 하는 edge만 골라 backbone을 만든다. 대체로 다음 흐름이 primary가 된다.

- 사용자 요청의 ingress와 응답
- server와 AI 사이의 핵심 왕복
- queue → worker/function → storage 같은 비동기 처리
- task → NAT/gateway → 외부 provider 같은 outbound
- CI/CD → IAM/registry/runtime 같은 control plane
- 상태 전이의 정상 경로

primary node는 진행 방향에 따라 x 또는 y가 단조 증가하도록 둔다. 독자가 정상 경로를 따라가면서 되돌아보지 않게 만드는 것이 목표다.

### 자원 종류보다 처리 순서를 우선한다

`Queues`, `Functions`, `Storage`처럼 자원 종류만으로 큰 area를 만들지 않는다. 다음과 같이 실제 처리 위치에 분산한다.

```text
API → meeting-end queue → audio assembly → S3
API → analysis queue → AI workflow → PostgreSQL
Realtime → speech provider
```

도형과 아이콘이 자원 종류를 이미 알려주므로, area는 소유권·runtime·보안 경계처럼 공간적 포함관계가 중요한 경우에 쓴다.

### hub와 상대 node의 순서를 맞춘다

연결이 많은 hub는 소비자와 provider 사이에 둔다. hub의 한 면에 여러 edge가 붙으면 상대 node의 화면상 순서와 port 순서를 같게 만든다. 위에 있는 상대는 위 port, 아래에 있는 상대는 아래 port를 쓴다. 선이 node 바로 앞에서 서로 교차해 순서가 뒤집히는 것을 막는다.

### provider island는 소비 지점 가까이에 둔다

외부 서비스 전체를 하나의 큰 boundary에 모으지 않는다. 의미별 island를 만들고 가장 많이 사용하는 내부 node와 같은 band에 둔다.

- OAuth·mail은 인증·알림 모듈 근처
- speech provider는 realtime·transcription 근처
- model·tool provider는 AI workflow 근처
- observability는 telemetry를 내보내는 runtime 근처
- CI provider는 delivery control plane 근처

소유권은 node role과 island label로 보여주고, 소비 관계는 거리와 edge로 보여준다.

### 반복 구조는 역할을 정렬한다

AZ A·B, active·standby, primary·replica처럼 반복되는 구조는 같은 역할을 같은 행이나 열에 맞춘다. 포함관계만 맞고 역할 위치가 뒤집히면 edge가 대칭을 잃고 이중화 구조를 비교하기 어렵다.

### boundary-mounted node는 경계에 놓는다

Internet Gateway나 VPC Endpoint처럼 경계를 통과시키는 node는 area 중앙에 두지 않는다. node 중심 또는 지정한 mount point를 boundary 선에 맞춘다. 다만 mount된 node가 부모 bounds를 불필요하게 늘리지 않도록 group bounds 계산과 containment 검사를 분리한다.

### 한 화면 강제 수용을 목표로 삼지 않는다

자동 fit은 전체 구조 파악에 쓰고, node와 label의 판독 가능성을 희생하지 않는다. 줄여야 할 것은 의미 없는 공백이다. routing corridor, area label rail, provider gutter처럼 선을 읽게 하는 공백은 보존한다.

## 3. port와 연결 면 정책

### 실제 도형 외곽에 연결한다

연결 기준은 node wrapper가 아니라 사용자가 보는 도형이다.

- AWS icon node: icon 외곽
- cloud: cloud silhouette 외곽
- database: cylinder 외곽
- queue: queue card 외곽
- 일반 module: card border
- sequence: actor lifeline 중심

라벨 폭을 확보하려고 node wrapper를 넓혔다면, 그 투명 여백을 port 기준에 포함하지 않는다.

### 면을 edge마다 선택한다

source는 항상 right, target은 항상 left라는 전역 규칙을 쓰지 않는다. left·right·top·bottom 후보를 비교한다.

우선순위는 다음과 같다.

1. 상대 node를 향하는 면
2. 다른 node·boundary label과 충돌하지 않는 면
3. 같은 면의 port 혼잡이 적은 면
4. 굴절과 역행이 적은 면
5. primary 흐름의 진행 방향을 유지하는 면

왕복 edge는 같은 port를 공유하지 않는다. 서로 인접한 slot을 써서 입력과 출력 방향을 구분한다.

### port를 순서대로 분산한다

한 면에 연결이 하나면 중앙을 쓴다. 둘 이상이면 모서리를 비운 구간에 균등하게 나눈다. 최소 화면 간격을 확보하지 못하면 slot을 무한히 줄이지 않는다. node를 키우거나 다른 면으로 분산하거나, stub 이후 corridor를 공유한다.

### stub을 보호한다

edge는 port에서 면에 수직으로 짧게 빠져나온 뒤 꺾는다. 이 첫 segment를 stub이라 한다.

- port에서 12~18px 직진한다.
- 다른 edge의 stub과 겹치지 않는다.
- node나 boundary label을 통과하지 않는다.
- corridor 정렬이 endpoint와 stub을 이동시키지 않게 한다.

stub이 보이면 arrowhead가 어느 node에 붙었는지 즉시 알 수 있다.

## 4. edge routing 정책

### 직교선을 기본으로 한다

대부분의 시스템 구조도는 수평·수직 segment로 충분하다. 대각선은 거리를 줄여도 edge의 시작과 끝을 읽기 어렵게 하고, 평행 정렬과 충돌 검사를 복잡하게 만든다.

대각선은 자유 배치 자체가 의미인 특수 그래프에서만 허용한다. 일반 architecture, flow, state graph에서는 허용하지 않는다.

### 후보를 사전식으로 평가한다

가중합 하나로 모든 품질을 섞으면 짧지만 node를 관통하는 경로가 선택될 수 있다. 다음처럼 절대 피해야 할 오류부터 사전식으로 비교한다.

```text
node crossing
→ boundary label crossing
→ endpoint·stub 오류
→ bend와 U-turn
→ perpendicular crossing
→ coincident segment
→ parallel corridor 보상
→ 전체 길이
```

짧은 경로보다 충돌 없는 경로가 우선이고, 평행 정렬보다 endpoint 보존이 우선이다.

### 굴절 수를 layout feedback으로 쓴다

같은 축의 연속 segment를 합친 뒤 방향 전환을 센다. self-loop와 boundary mount의 짧은 진입을 제외한 primary edge는 세 번 이내를 목표로 한다.

네 번 이상 꺾여야 한다면 다음 순서로 고친다.

1. 덜 혼잡한 node 면을 선택한다.
2. source와 target 사이의 방해 node를 옮긴다.
3. sibling 간격이나 boundary gutter를 늘린다.
4. provider를 소비 band로 옮긴다.
5. 중간 hub의 위치를 바꾼다.

라우터에 새로운 예외 좌표를 추가하는 것은 마지막 수단이다.

### 같은 흐름은 평행 corridor로 정돈한다

관련 edge의 긴 segment가 같은 방향과 band를 공유하면 8px 안팎의 별도 track으로 놓는다. 선을 하나로 합치지는 않는다. 각각의 edge를 끝까지 추적할 수 있어야 한다.

track 순서는 source나 target의 화면상 순서를 유지한다. corridor 이동 뒤에도 endpoint, stub, 장애물 충돌을 다시 검사한다. 서로 다른 수평·수직 corridor를 연결 관계만으로 한 cluster에 묶지 않는다.

### label을 obstacle로 취급한다

area label과 edge label은 장식이 아니라 실제 공간을 차지한다. router가 text 길이만 추정하지 말고 가능한 경우 DOM bounding box를 사용한다. 기술 아이콘이 label에 포함되면 아이콘 폭과 gap도 obstacle에 포함한다.

### primary와 secondary를 분리한다

전체 보기에는 backbone을 보여주고, node를 선택하면 관련 secondary edge를 복원한다. 이 정책은 정보를 삭제하는 것이 아니다. 상세 관계 목록은 항상 전체 edge를 사용해야 한다.

단, 정상 흐름의 왕복이나 필수 처리 단계까지 secondary로 숨기지 않는다. 숨겼을 때 시스템이 단방향이나 단순 pipeline으로 오해된다면 primary다.

## 5. area와 포함관계 정책

area는 다음 중 하나를 설명할 때만 쓴다.

- 소유권
- runtime 또는 framework 경계
- 보안·네트워크 경계
- 배포 단위
- 책임 범위

단지 node가 같은 종류라는 이유로 area를 만들지 않는다. 부모와 자식 area의 label rail은 서로 다른 위치를 쓰고, padding 차이는 실제 label 높이보다 커야 한다.

최상위 내부·외부 area를 동시에 쓸 때는 논리적 gutter를 둔다. 서로 겹치지 않는 것만으로 부족하다. 축소된 화면에서도 두 소유권 영역이 하나처럼 붙어 보이지 않아야 한다.

## 6. sequence diagram은 별도 정책을 쓴다

sequence는 graph layout이 아니라 시간축 표현이다.

- actor header와 message row가 같은 grid를 사용한다.
- actor 중심은 `(index + 0.5) / actorCount`로 계산한다.
- lifeline은 actor 중심에서 sequence 전체 높이까지 이어진다.
- 정방향과 역방향 message는 각 lifeline에서 정확히 시작하고 끝난다.
- self-message는 같은 lifeline에서 나가 최소 사각 loop로 돌아온다.
- 일반 corridor router와 port 분산을 적용하지 않는다.

메시지 endpoint 오차는 DOM에서 계측한다. 화면상 비슷해 보인다는 이유로 통과시키지 않는다.

## 7. 자동 검증과 screenshot 비평

### 정적·기하 검증

최소한 다음 항목을 자동으로 센다.

- node overlap
- sibling boundary overlap과 잘못된 containment
- label과 node·boundary·edge 충돌
- edge-node crossing
- diagonal segment
- endpoint와 실제 도형 외곽의 gap
- 같은 node 면의 duplicate port
- first stub overlap
- coincident segment
- bend와 U-turn
- canvas clipping과 content overflow
- sequence message와 lifeline endpoint 오차

검사는 전체 보기와 node 선택 상태를 나눠 수행한다. 선택 상태에서 secondary edge가 복원되면서 새 충돌이 생길 수 있다.

### screenshot 비평

1920×1080 원본 screenshot을 diagram마다 연다. contact sheet만 보고 끝내지 않는다. 다음 질문에 답한다.

- 제목을 읽은 뒤 첫 시선이 primary 시작점으로 가는가?
- 정상 흐름을 되돌아보지 않고 따라갈 수 있는가?
- arrowhead가 실제 도형에 붙어 보이는가?
- 같은 node의 입력과 출력이 구분되는가?
- 관련 edge가 평행한 선 다발로 읽히는가?
- area가 포함관계를 돕는가, 빈 공간만 만드는가?
- 외부 provider가 소비 모듈과 가까운가?
- 아이콘과 label이 축소 배율에서도 구분되는가?
- controls와 상세 panel이 node나 edge를 가리지 않는가?

문제 하나를 고친 뒤 모든 그래프를 다시 본다. 공용 router나 CSS 변경은 다른 관점의 diagram에 회귀를 만들 수 있다.

### 완료 조건

“테스트 통과”와 “읽기 좋음”을 별도 조건으로 둔다.

- 의미 무결성 검사 통과
- geometry audit의 blocking 항목 0
- primary edge의 과도한 굴절을 diagram별 기준 안으로 제한
- 전체·선택 상태의 관계 수 일치
- 1920×1080 screenshot 직접 검토
- 실제 배포 build와 감사한 build가 동일함

## 8. 반복해서 실패한 접근

### 자동 layout에 모든 판단을 맡긴다

계층은 정렬되지만 의미 흐름이 멀어지고 그래프가 한 방향으로 끝없이 늘어난다. 자동 layout은 초안과 상세 graph에 쓰고, overview는 의미 좌표나 강한 constraint를 제공한다.

### node 간격을 무조건 줄인다

그래프 크기는 줄지만 stub과 label rail이 사라지고 edge가 겹친다. 빈 공간을 “낭비”와 “corridor”로 구분해야 한다.

### 선을 짧게 만들기 위해 대각선을 쓴다

길이는 줄어도 연결 면과 arrowhead가 불분명해진다. 먼저 node와 port를 옮기고 직교 경로를 유지한다.

### 외부 시스템을 한쪽 끝에 모은다

내부·외부 구분은 선명하지만 실제 의존 관계가 긴 횡단선으로 바뀐다. provider island를 관련 도메인 옆에 분산한다.

### audit 숫자만 보고 완료한다

기하 충돌이 없어도 edge 다발의 순서, area 비중, 시선 흐름은 나쁠 수 있다. screenshot 비평을 별도 gate로 둔다.

### screenshot만 보고 완료한다

눈으로 보이지 않는 1~2px endpoint gap, 투명 wrapper 기준 port, 선택 상태의 crossing을 놓친다. DOM 계측과 screenshot을 함께 쓴다.

## 9. skill로 옮길 때의 구성

권장 이름은 `design-architecture-diagrams`다. 실제 skill은 다음처럼 작게 유지한다.

```text
design-architecture-diagrams/
├── SKILL.md
├── agents/
│   └── openai.yaml
├── references/
│   ├── placement-and-routing.md
│   └── review-checklist.md
└── scripts/
    └── audit_diagram_geometry.mjs
```

### `SKILL.md`에 둘 것

- 의미 모델 → backbone → node 배치 → port → route → 검증 순서
- diagram 종류를 판별하는 분기
- 반드시 지킬 우선순위
- 어떤 reference와 script를 언제 읽고 실행하는지
- screenshot을 직접 검토하라는 완료 gate

### reference로 분리할 것

- 이 문서의 세부 배치·routing 정책
- diagram 종류별 예시
- 실패 패턴과 교정 방법
- audit 항목의 정의와 허용 예외

### script로 고정할 것

수치 판정은 자유 형식 지시보다 script가 적합하다.

- DOM node·boundary·label rect 수집
- SVG path segment 정규화
- crossing·overlap·endpoint·bend·U-turn 계산
- 전체 보기와 선택 상태 screenshot 생성
- 결과 JSON과 이미지 경로 출력

### asset은 우선 만들지 않는다

아이콘과 renderer는 프로젝트마다 다르다. 특정 AWS·framework asset을 skill에 넣으면 적용 범위가 좁아진다. 대신 프로젝트의 기존 icon system을 먼저 찾도록 지시한다. 반복 사용이 확인된 뒤에만 provider별 asset pack을 추가한다.

### trigger description 초안

```yaml
description: Design, review, and repair architecture diagrams by aligning node placement, boundaries, ports, orthogonal routes, parallel corridors, arrowheads, and visual validation with the diagram's semantic flow. Use when Codex needs to create or improve node-link, application, system, cloud, state, information-architecture, or sequence diagrams; fix overlaps, crossings, excessive bends, unclear arrows, or unbalanced layouts; or audit diagram screenshots and interaction states.
```

## 10. skill의 실행 절차 초안

1. diagram source, renderer, layout, CSS, 검증 script를 찾는다.
2. diagram 관점과 독자를 한 문장으로 적는다.
3. node·edge·group 의미를 검사하고 미확인을 표시한다.
4. primary backbone과 secondary 관계를 분류한다.
5. 현재 화면을 1920×1080으로 촬영하고 baseline audit를 남긴다.
6. backbone을 기준으로 node와 area를 재배치한다.
7. 연결 면, port 순서, stub을 배정한다.
8. 직교 후보를 만들고 충돌 우선순위로 선택한다.
9. 관련 segment만 평행 corridor로 정돈한다.
10. 전체 보기와 선택 상태를 다시 감사한다.
11. 각 diagram 원본 screenshot을 열어 자기 비평한다.
12. 검증한 build와 배포 build가 같은지 확인한다.

한 번에 공용 router, 모든 좌표, renderer style을 동시에 바꾸지 않는다. 먼저 의미 배치, 다음 port, 마지막 route polish 순서로 나눠 회귀 원인을 추적할 수 있게 한다.

## 11. 아직 일반화하지 않은 부분

다음 값은 현재 구현에서 유효했지만 보편 규칙으로 확정하지 않았다.

- corridor track 간격 8px
- stub 길이 12~18px
- primary edge 굴절 최대 3회
- provider gutter 24~48px
- overview 전체 fit scale의 하한

이 값들은 node 크기, font, viewport, renderer에 따라 달라진다. skill에서는 기본값으로 제안하되 screenshot과 DOM 계측으로 조정하게 해야 한다.

또한 `overBentEdges`와 `uTurnEdges`는 현재 모든 diagram에 같은 실패 기준을 적용하기 어렵다. 다음 skill 구현에서는 diagram kind, self-loop, boundary mount, overview visibility를 반영한 예외 모델을 먼저 설계해야 한다.

## 구현 근거

- [아키텍처 그래프 port와 화살표 연결 설계](architecture-port-routing-design.md)
- [`corridor-routing.ts`](src/graphs/corridor-routing.ts)
- [`audit-architecture-geometry.mjs`](scripts/audit-architecture-geometry.mjs)

이 문서는 위 구현과 audit 결과에서 반복된 패턴을 추출한 것이다. 특정 좌표와 개별 edge override는 일반 원칙으로 승격하지 않았다.
