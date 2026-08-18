# 아키텍처 그래프 port와 화살표 연결 설계

갱신: 2026-08-18

## 결론

노드마다 좌우 중앙 handle 하나씩을 공유하는 방식을 없앤다. 라우팅 결과와 상대 노드 위치를 바탕으로 연결 면을 고르고, 같은 면의 edge를 여러 port로 나눈다. 선은 port에서 짧게 수직으로 빠져나간 뒤에만 꺾거나 공용 corridor에 합류한다.

sequence diagram은 같은 port 알고리즘을 쓰지 않는다. actor header와 message row를 하나의 좌표계로 맞추고, 각 메시지를 actor lifeline 중앙에 직접 연결한다.

## 현재 문제

- 일반 노드는 target-left와 source-right 중앙 handle만 렌더링한다.
- overview router는 여러 후보 경로를 비교하지만 노드별 endpoint는 대체로 한 점에 모인다.
- 여러 edge가 같은 endpoint와 첫 segment를 공유해 어느 선이 어느 연결인지 노드 가까이에서 구분하기 어렵다.
- AWS 노드는 icon 외곽 handle을 사용하지만 하나의 중앙점에 연결이 몰린다.
- sequence diagram은 actor 중심과 다른 백분율 좌표계를 사용한다. 참여자가 늘수록 오른쪽 메시지가 lifeline에서 멀어진다.
- 자기 호출은 같은 lifeline으로 돌아오지 않고 loop 바깥에 화살촉이 붙는다.

## port 배정 규칙

### 연결 면

라우터가 선택한 첫 segment와 마지막 segment로 source·target의 연결 면을 확정한다. 경로가 아직 없는 일반 layout은 두 노드 중심의 주축을 사용한다. 가로 거리가 크면 left/right, 세로 거리가 크면 top/bottom을 선택한다.

source는 항상 right, target은 항상 left라는 고정 규칙을 두지 않는다. edge마다 left·right·top·bottom 조합을 모두 비교하고 방향 전환 수, 역행 거리, 다른 port와의 혼잡, node·label 충돌을 합산해 가장 짧고 자연스러운 조합을 고른다. 같은 node에서도 위쪽 provider로 가는 edge는 top, 오른쪽 실행 단계로 가는 edge는 right처럼 서로 다른 면을 사용할 수 있다.

`boundaryMount`가 있는 gateway는 mount 면을 우선한다. AWS service node는 카드 전체가 아니라 44px icon 외곽을 연결 기준으로 삼는다. cloud·database·queue처럼 별도 도형이 있는 node도 renderer가 제공하는 연결 외곽을 사용한다.

### 같은 면의 port 분산

한 면에 연결이 하나면 중앙을 쓴다. 둘 이상이면 모서리에서 20%를 비운 20~80% 구간에 균등 배치한다. port 순서는 상대 노드의 수직 또는 수평 위치 순서와 같게 만들어 선이 노드 앞에서 서로 뒤집히지 않게 한다.

입력과 출력이 같은 면을 써야 한다면 방향별로 번갈아 배치한다. bidirectional edge는 같은 점을 왕복하지 않고 인접한 두 slot을 사용한다. port 사이의 화면상 간격은 최소 6px로 유지한다. 공간이 부족하면 개별 port를 더 촘촘히 만들지 않고 같은 의미의 edge가 stub 이후 corridor를 공유하게 한다.

### node stub

각 edge는 port에서 면에 수직인 방향으로 12~18px 이동한 뒤 처음 꺾는다. 서로 다른 port의 stub은 겹치지 않는다. 공용 corridor와 평행 trunk는 stub 바깥에서만 합친다. corridor 정렬은 endpoint와 stub을 이동하지 않는다.

### 꺾임과 진행 방향

일반 edge는 방향 전환을 최대 3회까지만 허용한다. 같은 축의 연속 segment는 하나로 합친 뒤 방향 전환 수를 센다. source에서 target 쪽으로 진행하다가 target을 지나쳐 되돌아오는 U-turn, 같은 축을 앞뒤로 반복하는 zigzag, node 둘레를 한 바퀴 도는 경로는 허용하지 않는다.

충돌 없는 후보가 모두 4회 이상 꺾여야 한다면 라우터가 더 긴 우회선을 선택하지 않는다. 해당 edge를 layout conflict로 보고 source·target 또는 중간 hub의 배치를 바꾼다. 자기 호출 loop와 경계에 장착된 gateway의 짧은 경계 진입은 일반 edge 방향 전환 제한에서 제외하되, loop 자체도 최소 사각 경로만 사용한다.

## 화살표를 먼저 고려한 노드 배치

배치와 라우팅을 별도 단계로 보지 않는다. 전체 화면의 primary edge를 먼저 놓고 다음 순서로 node 위치를 조정한다.

- 실행 순서가 있는 node는 진행 방향에 따라 좌→우 또는 위→아래로 단조롭게 배치한다.
- 연결이 많은 hub는 소비자·provider 사이 중앙에 두고, 상대 node를 port 순서와 같은 순서로 배치한다.
- provider island는 가장 많이 사용하는 내부 node와 같은 band에 둔다.
- queue·function·storage의 연속 처리는 같은 band에 인접 배치한다.
- 왕복 연결은 두 node 사이에 다른 node를 끼우지 않는다.
- AZ A·B처럼 반복되는 구조는 같은 역할의 node를 같은 행에 맞춰 edge가 평행하게 진행하도록 한다.
- secondary edge 때문에 primary backbone을 꺾지 않는다. secondary edge가 3회 제한을 넘으면 provider 또는 보조 node를 옮긴다.

port를 분산해도 첫 stub이 겹치거나 3회 이내 경로가 나오지 않으면 여백을 늘린다. sibling node 사이는 기본 간격에 16px씩 추가하고, 고차수 node 주변과 area 경계에는 24~48px의 전용 corridor를 확보한다. 특정 면이 혼잡하면 node를 옮기기 전에 덜 혼잡한 top·bottom 면을 우선 검토한다.

한 화면에 억지로 맞추기 위해 여백을 줄이지 않는다. 전체 보기의 자동 fit은 유지하되, graph bounds가 커지더라도 port와 label을 읽을 수 있는 간격을 우선한다. 불필요한 공백은 줄이지만 routing corridor로 쓰이는 공백은 제거하지 않는다.

자동 layout graph는 방향 전환 수와 역행 거리를 layout 점수에 포함한다. 전용 좌표를 쓰는 overview와 상세 graph는 감사 결과에서 제한을 넘은 edge를 찾고 해당 좌표를 직접 조정한다.

## renderer 연결

layout 결과에 source·target port의 면, offset, handle id를 포함한다. `DiagramNode`는 실제로 사용되는 port만 렌더링하고 edge는 해당 `sourceHandle`·`targetHandle`을 참조한다. custom routed edge의 첫·마지막 point와 DOM handle 위치가 같아야 한다.

IA도 같은 분산 규칙을 쓰되 기존 상·하단 공용 bus는 유지한다. 개별 edge는 노드에서 고유 port와 stub으로 나온 뒤 bus에 합류한다. 상세 panel과 경로 강조는 기존 동작을 유지한다.

## sequence diagram

actor 중심은 `(index + 0.5) / actorCount`로 계산한다. actor header와 message row는 동일한 전체 너비를 사용하며 message row의 임의 좌우 margin을 제거한다.

정방향·역방향 메시지는 source lifeline에서 시작해 target lifeline에서 끝난다. 자기 호출은 source lifeline에서 오른쪽으로 나가 아래로 꺾인 뒤 같은 lifeline으로 돌아오며, 화살촉은 돌아오는 지점에 둔다.

## 검증 기준

- 34개 graph의 기존 node·boundary·label·edge 충돌 항목이 모두 0이어야 한다.
- 모든 visible edge의 첫·마지막 point가 실제 DOM node 도형 외곽 또는 actor lifeline에서 2px 이내여야 한다.
- 같은 node 면에서 서로 다른 edge가 같은 port 좌표를 공유하지 않아야 한다. 의도한 bidirectional pair도 별도 slot을 사용한다.
- 서로 다른 port의 첫 stub이 겹치지 않아야 한다.
- port를 나온 첫 segment가 다른 node나 boundary label을 통과하지 않아야 한다.
- 자기 호출을 제외한 모든 edge는 방향 전환이 3회 이하여야 한다.
- target을 지나쳤다가 되돌아오는 U-turn과 동일 축 zigzag가 없어야 한다.
- `meeting.02`, `meeting.04`의 모든 message endpoint와 actor lifeline 중심 오차가 2px 이하여야 한다.
- 자기 호출 화살촉은 같은 actor lifeline으로 돌아와야 한다.
- AA·SA·CA·AI의 전체 화면과 대표 Focus, IA 전체 화면, 두 sequence를 1920×1080에서 직접 검토한다.
- 경로 강조, node 상세 panel, layer filter, 검색은 기존 동작을 유지한다.

## 수정 범위

- `site/src/graphs/`: port 배정, route endpoint·stub 조정, sequence 좌표
- `site/src/components/ArchitectureGraph/`: 동적 handle, edge handle 연결, sequence markup·style
- `site/scripts/audit-architecture-geometry.mjs`: port 중복, stub 중첩, sequence endpoint 계측
- 관련 검증 파일

문서 원문인 `architecture/`, 제품 정본인 `product/`, 동결된 `legacy/`는 수정하지 않는다.
