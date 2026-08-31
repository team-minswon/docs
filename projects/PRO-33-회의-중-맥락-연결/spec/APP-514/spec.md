# shortlist 선별이 서버 재전송 없이 ai 자기 색인의 3축으로 돈다

- 이슈: [APP-514](https://linear.app/minswon/issue/APP-514)
- 프로젝트: [PRO-33 회의 중 맥락 연결](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음 — APP-497이 발행한 피드(`GET /internal/v1/notes/{noteId}/context-candidate-operations`)를 소비하는 쪽이다
- 읽은 문서: docs `origin/main @ dfacdc2`

## 무엇이 문제인가

실시간 shortlist(분석에 넣을 후보 고르기)는 `retrieve.py`의 RRF다 — 어휘 3-gram
겹침과 의미(질의 임베딩 대 후보 임베딩) 두 축. 재료는 snapshot이 매 배치 다시
싣는 후보 전문이고, cycle 고정비 3,788 token 중 1,920이 그 재전송이다(APP-497
실측 — web이 AWS 실전사 1,404발화를 돌린 run 89건).

후보를 `segmentId`로 역추적할 색인이 ai에 없어 식별자 축을 만들 수 없었다.
APP-497이 그 재료(후보 operation 증분 피드)를 열었다 — 행별 불투명 cursor,
`since`/`limit`(기본 100, 최대 500), REAFFIRM의 `addedEvidenceRevision`,
`since` 생략 시 처음부터.

버리는 재료도 있다. cycle은 질의 임베딩을 만들고 버리고, apply 응답의
`candidateIds`(그 배치가 만든·갱신한 후보)는 아무 데도 적지 않는다. 명제 추출이
돈 단위(배치)와 그 결과의 연결이 이미 손에 있는데 기록만 없는 상태다.

## 이렇게 만든다

색인 둘을 두고, 선별이 둘을 읽는다.

```mermaid
flowchart LR
    F["서버 피드<br/>(APP-497)"] -->|"백그라운드 drain"| CI["후보 색인<br/>DB (pgvector + trgm)"]
    CY["cycle (8초 예산)"] -->|"apply 성공 후<br/>warm 경로 임베딩"| BI["배치 색인<br/>DB (pgvector)"]
    CI --> R["3축 선별<br/>(`retrieve.py`)"]
    BI --> R
    R -->|"shortlist ≤12<br/>신고 계약 유지"| CY
```

**색인 둘 다 DB다.** `transcript_embeddings` 이웃 모양으로 테이블 둘을 두고,
표면형은 trgm GIN, 의미는 pgvector가 재도록 전건 임베딩한다.

- **후보 색인** — note_id · candidate_id · revision · kind · status · content ·
  evidence(segmentId·sequence·role) · 임베딩. 피드를 cycle 밖 백그라운드 루프가
  소비해 upsert한다 — 마지막 행의 `cursor`를 다음 `since`로, 행 수가 `limit`
  미만이면 drain 완료, 빈 결과면 커서 유지. 재기동하면 저장된 커서부터 이어
  받고, 색인이 비어 있으면 `since` 없이 백필한다. 임베딩이 남아 있어 재기동에
  재구매가 없다.
- **배치 색인** — note_id · run_key · from_sequence · to_sequence · 배치 원문 ·
  임베딩 · candidate_ids. 쓰는 시점은 apply 성공 응답 뒤이고, 임베딩은 배치
  원문만 따로 후보 warm과 같은 deadline 밖 경로로 만든다 — 질의 임베딩은
  window가 겹쳐 이웃 cycle과 near-duplicate라 재사용하지 않는다.

**선별은 3축이고, 세 축을 SQL이 잰다.** 표면형(trgm `similarity` — 후보·배치
content 대 현재 배치 텍스트), 의미(질의 임베딩 대 후보·배치 임베딩 cosine.
비슷한 과거 배치의 `candidate_ids`를 후보로 되살리는 경로 포함), 식별자(후보
evidence의 sequence와 현재 구간의 근접 — 범위 질의). 축별 순위를 RRF로 합치는
것만 파이썬이다. 어휘 3-gram 수제 함수는 trgm으로 대체되어 사라진다. 축별
가중치와 상수는 구현 실측 영역이고 spec이 정하지 않는다.

cycle이 기다리는 임베딩은 지금처럼 질의 하나뿐이다. `vectors.py`의
"회의 하나 안에서는 in-process cosine이 더 빠르다"는 참이지만, lane은 이미 매
tick Postgres(progress·attempts)를 치고 있고, 세 축을 한 저장소에서 묻는 단순함과
회의 간 검색으로 가는 길이 ms 차이보다 크다 — 같은 파일이 pgvector를 "회의 간
검색이 필요로 하는 것"으로 이미 지목해 두었다.

**신선도 판정.** 피드는 비동기라 색인이 snapshot보다 늦을 수 있다. snapshot
head의 revision이 색인의 revision보다 크면 그 후보는 그 cycle의 shortlist에서
뺀다 — 낡은 content로 고른 CORRECT 대상은 apply에서 죽기 때문이다. 제외 건수를
지표로 낸다. apply payload의 `shortlist` 신고(ordinal 일치, 12개 상한)는 계약
그대로다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 후보 색인을 in-process로 (초안의 선택) | 재기동마다 후보 임베딩을 다시 사고, 어휘 축을 파이썬 수제 3-gram으로 유지해야 하며, 저장 패턴이 후보=메모리·배치=DB로 갈라진다. 전건 DB로 통일하면 세 축이 SQL 하나로 잰다 — 사용자가 통일을 결정했다 |
| 색인 둘을 in-process로 | 임베딩은 과금이라 재기동마다 다시 사면 긴 회의일수록 비싸다. pgvector와 `transcript_embeddings` 선례가 이미 DB에 있다 |
| 질의 임베딩을 저장해 재사용 | window 겹침으로 이웃 cycle 벡터가 near-duplicate가 되어 의미 축을 오염시킨다. 배치 원문만 따로 임베딩한다 |
| snapshot 후보 전문 소비를 곧장 끊기 | 대조 실측 전에 끊으면 선별 품질 회귀를 잴 기준이 없다. 이 이슈에서는 이중으로 돌려 대조하고, 끊는 것은 후속(snapshot `candidates` 축소, 서버 계약 변경) |

## 범위 밖

- snapshot `candidates` 축소 — 서버 계약 변경, 이 색인이 실측으로 안정된 뒤 별도 이슈
- 회의 후 채팅 검색의 chunk 색인(`transcript_embeddings`) — 소비자가 다르고 전체 분석 lane에는 배치가 없다
- 축별 가중치·RRF 상수 튜닝 — 구현 실측 영역
- 피드 자체의 변경 — server 소유(APP-497로 종결)

## 어떻게 실패하나

**피드가 늦으면 후보가 일시적으로 안 보인다.** 신선도 판정이 빼는 동안 그
후보를 겨냥한 정정이 CREATE 중복으로 새로 설 수 있다. 제외 건수 지표로 감지하고,
지표가 상시로 뜨면 drain 주기를 줄인다. 후보 원장은 서버에 있으므로 데이터가
깨지지는 않는다.

**색인 쓰기·임베딩이 실패하면** 그 행 또는 그 축만 빠지고 cycle은 계속 돈다 —
`vectors.py`의 "축 하나가 빠지는 것이 cycle 실패보다 낫다"와 같은 원칙이다.
임베딩이 아직 없는 후보는 의미 축 점수 없이 나머지 두 축으로 선다. DB 자체가
죽으면 lane 전체가 이미 서는 환경이라(progress·attempts가 같은 DB) 새 실패
모드가 아니다.

**긴 회의의 재기동 백필이 몰리면** limit 페이지네이션이 상한이고, drain이 끝나기
전에는 신선도 판정이 안전망이다 — 색인이 덜 찬 동안은 선별이 좁아질 뿐 틀리지
않는다.

**선별 품질이 기존보다 나빠지면** `retrieve.py` 교체 커밋만 revert하면 기존
2축으로 돌아간다. 색인 둘은 부가물이라 남아 있어도 해가 없다. 대조 실측(이슈
완료 기준)이 병합 전 관문이다.

## 열린 질문

- [x] 없습니다 — 가중치는 열린 질문이 아니라 실측으로 정하는 값이다

## 다 됐다고 판단하는 기준

- [ ] pair 검사에서 shortlist가 3축 색인으로 선별되고 apply가 통과한다
- [ ] snapshot 후보 전문 없이 피드·색인만으로 기존 선별과 대조한 실측이 있다
- [ ] 재기동 뒤 백필로 색인이 재구축되고 선별이 이어진다
- [ ] 피드가 뒤처진 후보가 shortlist에서 제외되는 경로가 테스트로 덮이고, 제외 건수가 지표로 나온다

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다. docs/contracts/ 가 정본이다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 이 파일은 docs 레포의 projects/PRO-N-<이름>/spec/APP-nnn/spec.md 에 저장한다.
-->
