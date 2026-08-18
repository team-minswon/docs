# Architecture Edge Ports and Routing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 모든 아키텍처에서 선을 실제 노드 면에 분산 연결하고, 네 번 이상 꺾이거나 되돌아가는 경로를 노드 배치와 port 선택으로 제거하며, sequence diagram의 선을 lifeline에 정확히 붙인다.

**Architecture:** `edge-ports.ts`가 edge별 source/target 면과 offset, stub을 결정한다. layout과 renderer는 같은 port assignment를 공유해 화면의 handle과 SVG 경로가 어긋나지 않게 한다. overview·IA·일반 ELK 경로는 3회 이하 방향 전환을 우선하며, 이 조건을 만족하지 못하는 graph는 우회선을 늘리는 대신 해당 graph 좌표를 조정한다.

**Tech Stack:** TypeScript, React, React Flow, ELK, Vitest, Playwright geometry audit, Docusaurus

**Spec:** `site/architecture-port-routing-design.md`

## Global Constraints

- `architecture/`, `product/`, `legacy/`는 수정하지 않는다.
- 사용자의 요청에 따라 red-green TDD는 하지 않는다. 구현 뒤 회귀 테스트를 보강하고 실행한다.
- 기본 선은 현재 `1.8px`보다 약간 얇게 하되 검정 계열 대비를 유지하고, 선택 경로 강조의 굵기 차이를 보존한다.
- 전체 보기에는 primary edge를 유지하고, 경로 강조 시 관련 secondary edge를 복원한다.
- 일반 orthogonal edge는 collinear point 제거 후 방향 전환 3회 이하를 목표로 한다.
- 한 면의 여러 edge는 같은 좌표를 공유하지 않고 화면상 최소 6px 간격으로 분산한다.
- sequence message 끝점과 lifeline의 오차는 2px 이하여야 한다.

---

### Task 1: Sequence lifeline geometry를 하나의 좌표계로 통일

**Files:**
- Modify: `site/src/graphs/sequence-layout.ts`
- Modify: `site/src/components/ArchitectureGraph/SequenceCanvas.tsx`
- Modify: `site/src/components/ArchitectureGraph/styles.module.css`
- Modify: `site/src/graphs/sequence-layout.test.ts`

**Interfaces:**
- Produces: `actorPosition(index: number, actorCount: number): number`
- Produces: `messageGeometry(sourceIndex, targetIndex, actorCount): { from; to; left; width; reverse; self }`

- [ ] `actorPosition`을 `(index + 0.5) / actorCount * 100`으로 구현하고 actor, lifeline, message가 모두 이 값을 사용하게 한다.
- [ ] `.message`의 별도 `margin-inline` 좌표계를 제거하고 일반 message의 시작·끝과 화살촉이 lifeline 중심에 닿게 한다.
- [ ] self message는 source lifeline에서 나가 같은 lifeline으로 돌아오는 직각 loop와 화살촉을 그린다.
- [ ] 기본 edge/sequence stroke를 약 `1.55px`로 낮추고 선택 경로는 기존 강조 차이가 유지되도록 한다.
- [ ] 구현 결과에 맞춰 `sequence-layout.test.ts`의 exact percentage와 self-loop assertions를 갱신한다.
- [ ] `rtk pnpm test src/graphs/sequence-layout.test.ts`와 `rtk pnpm typecheck`를 실행한다.

### Task 2: edge별 분산 port assignment 구현

**Files:**
- Create: `site/src/graphs/edge-ports.ts`
- Create: `site/src/graphs/edge-ports.test.ts`
- Modify: `site/src/graphs/layout.ts`

**Interfaces:**
- Produces: `ResolvedPort { handleId; nodeId; edgeId; endpoint; side; offset; point; stub }`
- Produces: `EdgePortAssignment { source: ResolvedPort; target: ResolvedPort }`
- Produces: `assignEdgePorts(nodes, edges, options?): Map<string, EdgePortAssignment>`
- Produces: `simplifyOrthogonalPoints(points): Point[]`, `directionChanges(points): number`, `hasUTurn(points): boolean`
- Extends: `PositionedEdge` with optional `sourcePortAssignment` and `targetPortAssignment`

- [ ] node 중심의 상대 위치와 edge 방향으로 left/right/top/bottom 후보를 만들고 역방향 거리, 면별 혼잡도, 예상 굴절 수로 후보를 정렬한다.
- [ ] 같은 node·side의 endpoint를 상대 node 좌표순으로 정렬하고 20–80% 범위에서 최소 6px 간격으로 배치한다.
- [ ] source와 target에 12–18px 수직 stub을 만들고 bidirectional pair가 서로 다른 offset을 받게 한다.
- [ ] `boundaryMount`와 AWS icon의 실제 44px 연결 면을 유지하면서 cloud·database·queue는 렌더링 외곽에 연결한다.
- [ ] collinear 제거, 방향 전환 수, U-turn 탐지 helper를 구현한다.
- [ ] 구현 후 port 중복, 정렬, 최소 간격, endpoint/stub, U-turn helper 회귀 테스트를 작성한다.
- [ ] `rtk pnpm test src/graphs/edge-ports.test.ts`와 `rtk pnpm typecheck`를 실행한다.

### Task 3: overview router에 port와 굴절 제한 통합

**Files:**
- Modify: `site/src/graphs/overview-layout.ts`
- Modify: `site/src/graphs/corridor-routing.ts`
- Modify: `site/src/graphs/corridor-routing.test.ts`
- Modify: `site/src/graphs/layout.test.ts`

**Interfaces:**
- Consumes: `assignEdgePorts`, `simplifyOrthogonalPoints`, `directionChanges`, `hasUTurn`
- Produces: 모든 overview `PositionedEdge`의 port assignment와 port endpoint를 포함한 `points`

- [ ] `routeEdgeCandidates`가 side center 대신 assignment의 point→stub과 stub→point를 고정한 후보를 만들게 한다.
- [ ] scoring에서 U-turn 후보와 4회 이상 방향 전환 후보를 탈락시키고, 교차가 없는 후보 중 굴절 수·길이·corridor 평행성을 순서대로 비교한다.
- [ ] corridor parallelization이 첫·마지막 stub과 endpoint를 움직이지 않게 하고 완료 geometry를 blocker에 다시 검증한다.
- [ ] CA manual route override도 동일 assignment endpoint/stub을 사용해 icon 투명 여백이 아니라 실제 icon 면에 닿게 한다.
- [ ] 구현 후 endpoint 보존, 최대 3회 굴절, no U-turn, corridor 간격 회귀 테스트를 추가한다.
- [ ] `rtk pnpm test src/graphs/corridor-routing.test.ts src/graphs/layout.test.ts`와 `rtk pnpm typecheck`를 실행한다.

### Task 4: renderer와 나머지 layout에 실제 handle 통합

**Files:**
- Modify: `site/src/components/ArchitectureGraph/DiagramNode.tsx`
- Modify: `site/src/components/ArchitectureGraph/InformationFlowNode.tsx`
- Modify: `site/src/components/ArchitectureGraph/TopologyCanvas.tsx`
- Modify: `site/src/components/ArchitectureGraph/InformationCanvas.tsx`
- Modify: `site/src/components/ArchitectureGraph/RoutedEdge.tsx`
- Modify: `site/src/graphs/layout.ts`
- Modify: `site/src/components/ArchitectureGraph/nodes/ViewNodes.test.tsx`
- Modify: `site/src/components/ArchitectureGraph/ArchitectureGraph.test.tsx`
- Modify: `site/src/components/ArchitectureGraph/InformationCanvas.test.tsx`

**Interfaces:**
- Consumes: `PositionedEdge.sourcePortAssignment`, `PositionedEdge.targetPortAssignment`
- Produces: node data의 `ports: ResolvedPort[]`; React Flow edge의 `sourceHandle`, `targetHandle`

- [ ] `DiagramNode`와 `InformationFlowNode`가 사용 중인 port만 id와 side/offset style로 렌더링하게 한다.
- [ ] `TopologyCanvas`와 `InformationCanvas`가 edge assignment의 handle id를 React Flow에 전달하고 custom path의 끝점과 같은 좌표를 쓰게 한다.
- [ ] overview가 아닌 ELK/state/IA route에도 assignment를 적용하되 IA bus trunk와 focus/filter/detail 동작은 유지한다.
- [ ] 구현 후 handle id, side, offset, edge binding과 focus 시 secondary 복원 회귀 테스트를 추가한다.
- [ ] `rtk pnpm test src/components/ArchitectureGraph/ArchitectureGraph.test.tsx src/components/ArchitectureGraph/InformationCanvas.test.tsx src/components/ArchitectureGraph/nodes/ViewNodes.test.tsx`와 `rtk pnpm typecheck`를 실행한다.

### Task 5: edge-friendly graph 배치 보정

**Files:**
- Modify if measured: `site/src/graphs/overview-layout.ts`
- Modify if measured: `site/src/graphs/information-layout.ts`
- Modify if measured: `site/src/graphs/catalog/overviews.ts`
- Modify if measured: `site/src/graphs/catalog/agent.ts`

**Interfaces:**
- Consumes: geometry audit의 graph별 bend, U-turn, stub collision 결과
- Produces: AA·SA·CA·IA·Agent에서 3회 이하 굴절로 읽히는 semantic placement

- [ ] AA는 공통 연결 trunk가 평행하게 읽히도록 provider와 consumer의 y-band를 맞추고 hub 주변 slot 간격을 확보한다.
- [ ] SA는 `Server ↔ AI`, `Server → Lambda → S3` 흐름이 단조 방향으로 이어지도록 queue/function/storage를 처리 위치에 둔다.
- [ ] CA는 Internet/S3 gateway를 VPC 경계에 유지하고 User/Frontend를 cloud 밖에서 분리하며 AZ별 같은 역할을 정렬한다.
- [ ] IA와 Agent는 중심 spine과 가지가 반대편을 돌아가지 않게 column/row 간격을 24–48px 단위로 조정한다.
- [ ] 전체 화면 fit보다 선의 부착·방향·판독성을 우선하고, 필요한 graph는 canvas bounds를 확장한다.

### Task 6: geometry audit 확장과 전체 시각 검토

**Files:**
- Modify: `site/scripts/audit-architecture-geometry.mjs`
- Modify: `site/scripts/audit-architecture-geometry.test.mjs`

**Interfaces:**
- Produces audit fields: `duplicatePortEndpoints`, `firstStubOverlaps`, `overBentEdges`, `uTurnEdges`, `sequenceEndpointErrors`

- [ ] DOM handle과 SVG path endpoint 오차 2px, 같은 node-side 중복 endpoint, 첫 stub 겹침을 측정한다.
- [ ] collinear 단순화 후 4회 이상 굴절과 U-turn을 graph·edge id로 보고한다.
- [ ] sequence lifeline/message endpoint 오차를 route별로 보고한다.
- [ ] 구현 후 audit parser와 판정 회귀 테스트를 추가하고 `rtk pnpm test site/scripts/audit-architecture-geometry.test.mjs`를 실행한다.
- [ ] `rtk pnpm test`, `rtk pnpm typecheck`, `rtk pnpm check-graphs`, `rtk pnpm build`를 실행한다.
- [ ] 1920×1080으로 모든 architecture overall과 대표 경로 강조, meeting lifecycle sequence를 캡처해 endpoint·선 다발·굴절·영역 경계를 직접 검토한다.
- [ ] 최신 build를 `192.168.1.7:8080`에 교체 배포하고 브라우저에서 다시 확인한다.
- [ ] 변경한 경로만 `git add <paths>`로 stage해 commit하고 현재 branch를 push하여 기존 PR #8을 갱신한다.
