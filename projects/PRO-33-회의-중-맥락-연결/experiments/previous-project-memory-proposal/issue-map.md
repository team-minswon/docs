# PRO-33 이슈 지도

갱신: 2026-08-19

> 이 문서는 구현 경계와 의존성의 정본이다. 상태·담당·일정은 Linear에서 관리한다.

## 의존성

~~~mermaid
flowchart LR
    I01["I01 server<br/>입력·실행 경계"] --> I02["I02 ai<br/>상태 델타 workflow"]
    I01 --> I03["I03 server<br/>후보 저장·발행"]
    I02 --> I03
    I02 --> I04["I04 ai<br/>후처리 lane"]
    I03 --> I11["I11 ai<br/>지식 효과 제안"]
    I04 --> I11
    I03 --> I05["I05 server<br/>후처리 수락·승인 입력"]
    I04 --> I05
    I11 --> I05
    I03 --> I06["I06 web<br/>근거 검토·확인"]
    I05 --> I06["I06 web<br/>근거 검토·확인"]
    I05 --> I08["I08 server<br/>승인 지식 그래프"]
    I08 --> I07["I07 ai<br/>Hybrid 투영·RRF"]
    I03 --> I09["I09 server<br/>권한·삭제·복구"]
    I04 --> I09
    I05 --> I09
    I07 --> I09
    I08 --> I09
    I02 --> I10["I10 ai<br/>평가·계보"]
    I04 --> I10
    I07 --> I10
    I08 --> I10
    I11 --> I10
~~~

## 초안

| ID | 결과 | 레포 | 선행 |
|---|---|---|---|
| [I01](issues/PRO-33-I01-live-input-boundary.md) | 확정 전사 묶음과 다섯 맥락 층의 입력 계약 | heymoa-server | 없음 |
| [I02](issues/PRO-33-I02-s3-live-workflow.md) | 4-node 상태 델타 workflow | heymoa-ai | I01 |
| [I03](issues/PRO-33-I03-candidate-store-publish.md) | 후보·전이·근거 원자 저장과 재생 가능한 발행 | heymoa-server | I01, I02 |
| [I04](issues/PRO-33-I04-postprocessing-lane.md) | regress→rekind→derive→check 후처리와 채택 gate | heymoa-ai | I02 |
| [I05](issues/PRO-33-I05-confirmation-approved-items.md) | 후처리 diff·지식 효과 저장과 사람 행동·승인 revision 입력 | heymoa-server | I03, I04, I11 |
| [I06](issues/PRO-33-I06-review-confirmation-ui.md) | 줄·전이·근거 검토와 확인·기각·미룸·수정 | heymoa-web | I03, I05 |
| [I07](issues/PRO-33-I07-search-projection.md) | `pg_trgm + pgvector → RRF` 투영·retrieval·revision 동기화 | heymoa-ai | I08 |
| [I08](issues/PRO-33-I08-validated-relations-query.md) | PostgreSQL 승인 지식 그래프·변경 사건·구조화 조회 | heymoa-server | I05 |
| [I09](issues/PRO-33-I09-permission-deletion-recovery.md) | 현재 권한·삭제·tombstone·장애 격리 | heymoa-server | I03, I04, I05, I07, I08, PRO-34 소비자 적용 |
| [I10](issues/PRO-33-I10-ai-evaluation-lineage.md) | prefix replay·holdout·run·hybrid retrieval 계보 평가 | heymoa-ai | I02, I04, I07, I08, I11 |
| [I11](issues/PRO-33-I11-knowledge-proposal-workflow.md) | 후보·후처리 diff의 typed 지식 효과 제안 | heymoa-ai | I03, I04 |

## 분리 원칙

- I03은 PRO-33 발행 의미와 원장을 만든다. PRO-34의 projection·알림 정책은 만들지 않는다.
- I05는 사람이 본 proposed effect만 I08의 approval revision 입력으로 고정한다. I08의 승인 그래프가 단일 정본이며 병렬 승인 저장소를 만들지 않는다.
- I11은 분류·추출·knowledge-putting 계산만 하고 제안 ID·저장·승인은 server가 맡는다.
- I07은 `pg_trgm + pgvector → RRF`와 두 lane 장애 축소 운영을 함께 구현한다. 잘 모르는 파라미터는 출처 없이 정하지 않는다.
- I08은 승인 지식 그래프의 정본이며 I07에 self-contained projection revision을 보낸다. AI 유사도만으로 관계를 확정하지 않는다.
- I04의 regress·rekind는 계약 구현과 제품 활성화를 분리한다. 개선 근거가 없으면 비활성으로 둔다.
