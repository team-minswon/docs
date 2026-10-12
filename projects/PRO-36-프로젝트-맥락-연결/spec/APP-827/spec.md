# 회의 간 연결 판정과 프로젝트 요약 교체

> 회의 뒤 분석이 이번 회의의 명제·확정 안건을 같은 프로젝트의 앞선 회의와 잇고, 그 연결이 개념 요약을 대신해 프로젝트 화면과 채팅의 프로젝트 그림이 된다.

- 이슈: [APP-827](https://linear.app/minswon/issue/APP-827) — 선행 [APP-1054](https://linear.app/minswon/issue/APP-1054)(안건 확정) · [APP-925](https://linear.app/minswon/issue/APP-925)(server) · 후속 [APP-926](https://linear.app/minswon/issue/APP-926)(web)
- 프로젝트: [PRO-36 회의 간 연결](../../prd.md)
- 영향받는 서비스: heymoa-ai · heymoa-server · heymoa-web
- 계약 변경: `contracts/specs/openapi3-ai.yml` 회의 분석 callback `RELATIONS` 에 `meetingLinks`·`agendaLinks`. 개념 요약(프로젝트 분석) 서술 삭제. server 쪽(요청 본문 `inputs.priorNotes`, 프로젝트 회의 간 연결 조회)은 `openapi3-server.yml` 생성물로 따라온다. 마이그레이션 없음
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml`(server 원본, 빌드 생성물) · `contracts/server-ai.md` §7(큐로 받는 분석 요청)
- 읽은 문서: docs `origin/docs/pro-36/cross-meeting-links @ cb38680` · `origin/main @ 27a0c29` · heymoa-ai `origin/dev @ 4cbed6c0` · heymoa-server `origin/dev @ fd2158d2`

## 문제

- 회의 뒤 분석은 같은 프로젝트의 지난 회의를 보지 못한다. 지난 결정이 이번 회의에서 바뀌었는지, 지난 할 일이 끝났는지를 사용자가 직접 찾는다.
- 프로젝트 화면의 개념 요약(프로젝트 분석)은 승인 지식을 묶은 글 한 편이라, 무엇이 언제 바뀌었는지 따라갈 수 없다.
- 지금 회의 분석 callback 은 요청 밖 참조가 하나라도 있으면 `RELATIONS` 전체를 거절한다(server `ReceiveMeetingAnalysisCallbackService:48-58`). 앞선 회의 명제를 가리키는 순간 결과가 통째로 버려진다.
- 10-06~10-12 실험(teacher gpt-6-sol · student gpt-6-luna · 판정 Claude Sonnet, 구독)의 결과. 모든 회차를 같은 관계 정의로 다시 채점한 값이다(실험 태그 `exp/cross-meeting-links-1010`, 결론 보드 `50-실험-현황/09-결론-1500`).

| 기준선(luna low) 대비 채택 구성 | 결과 |
|---|---|
| 쓸모 있는 연결 · 맞는 연결 버림(회의 93개 부호 검정) | 54:23 (p=0.001) · 56:27 (p=0.002) 개선 |
| 연결 하나당 강한 관계 틀림(운영 / AMI, 고유 연결) | 16% → 10% / 19% → 18% |
| 회의마다 틀린 강한 연결 수 | 10:22 (p=0.05) 열세 — 연결을 약 27% 더 낸 몫 |
| 심은 강한 관계 · 충돌 놓침(운영) | 1/48 · 0/32 |
| 회의 간 안건 이어짐(앞 안건 전부를 한 호출, AMI 2묶음) | 정밀 80% · 재현 96% |

강한 관계 틀림 목표(5% 미만)에는 못 미쳤다. 운영 고유 강한 연결이 60건 안팎이라 5% 미만을 신뢰 구간으로 증명할 분모도 없다.

## 설계

```mermaid
sequenceDiagram
    participant S as server
    participant A as ai 회의 뒤 분석
    participant W as web·채팅
    Note over S: 앞선 노트의 안건 행(agendas)에 최종 주제가 있음
    S->>A: 분석 요청 본문(inputs.priorNotes: 앞선 노트의 주제·명제·근거 줄)
    A->>A: 명제 간 연결 — 후보 단계 → 검증 단계 → 코드 관문
    A->>A: 안건 이어짐 — 앞 노트 안건 전부를 한 호출
    A->>S: callback SUMMARY.sections(이번 노트 최종 주제, agendaId 또는 ref)
    A->>S: callback RELATIONS.meetingLinks · agendaLinks(source 는 agendaId 또는 ref)
    Note over S: 같은 트랜잭션에서 ref 를 agendaId 로 풀고 agendas 행 교체<br/>연결은 callback 본문 그대로 저장(별도 원장 없음)
    W->>S: 프로젝트 회의 간 연결 조회(노트 callback 들을 모음)
```

### 판정 (ai)

- **명제 간 연결은 두 단계다.** 후보 단계가 이번 명제마다 앞선 명제 후보 중 하나와 관계 가설을 세우고, 검증 단계가 가설마다 조건 질문(같은 대상인가·팀이 정했는가·끝났는가·같은 사건인가 등)에 예/아니오/모름으로 답한다. **연결을 낼지는 코드가 정한다** — 관계마다 필요한 조건이 모두 「예」일 때만 낸다. 모델의 관계 라벨을 그대로 믿지 않는 것은 사람 검토가 없어서 틀린 연결이 연결 없음보다 나쁘기 때문이다.
- 지난 **결정**에 붙은 「완료」는 「승계」로 바꾼다. 결정은 구현돼도 계속 유효하다(10-10 사용자 결정).
- 지난 결정의 **일부만 바꾸고 나머지는 유지한 결정**은 바꿈(`SUPERSEDES`)이다. 옛 결정대로 하면 일부가 틀려지므로 사용자에게는 충돌이다(10-12 사용자 결정). 후보·검증 지시문의 대체 정의와 판정 루브릭(`benchmarks/meeting_links/prompts/relations.md`)에 같은 문장을 넣는다. 실험에서 AMI 충돌 틀림의 대부분이 이 경계였고 판정자는 보강으로 읽었으므로, 루브릭을 바꾸면 그 몫이 틀림에서 빠진다.
- 대상 명제 종류·후보 수·단계별 호출 상한·추론 강도는 정책 값이다. 실험의 값과 근거는 `benchmarks/meeting_links/linking.py`(`_CANDIDATES_PER_PROPOSAL`·`_MAX_CANDIDATE_CALLS`·`_MAX_VERIFY_CALLS`·`REQUIRED`)와 `benchmarks/meeting_links/prompts/`(candidate·verify)가 갖는다. 회의당 호출 상한은 두 단계 상한의 합이다.
- **안건 이어짐**: 이번 노트의 최종 안건과, 이번 안건마다 제목 임베딩이 가까운 앞선 안건 후보(상위 몇 개인지는 정책 값, 실험은 상위 10에서 재현 100%)를 한 호출에 넣고 「이어짐/없음」만 판정한다. 앞선 안건 임베딩은 APP-1054 가 안건을 쓸 때 넣는 ai 색인(`candidate_index`, kind AGENDA, 키 agendaId)에서 읽고, 없으면 그 자리에서 임베딩한다. 앞선 노트가 늘어도 이 호출의 맥락이 커지지 않게 하려는 것이다(임베딩 상위 3 으로 자르면 이어진 쌍의 40%를 놓쳤으므로 3 보다 넓게 둔다). 위아래(상위·하위)는 두지 않는다. 안건에 안 붙은 명제는 안건 이어짐에서 빠지고 명제 간 연결에는 그대로 나온다. 앞선 노트에 주제(`agendaId`)가 없으면(옛 회의·확정 실패) 안건 이어짐만 빠진다.
- 관계 7종과 화면 세 갈래:

| 갈래 | kind | 화면 |
|---|---|---|
| 바꿈(충돌) | `SUPERSEDES` 대체 · `CANCELS` 취소 | 항목에 근거와 함께 |
| 닫음 | `COMPLETES` 완료 · `RESOLVES` 해결 | 항목에 근거와 함께 |
| 이어짐 | `SUCCEEDS` 승계 · `REINFORCES` 보강 | 항목에 |
| 이어짐 | `DEPENDS_ON` 의존 | 안건 단위로만(web 이 묶음) |

  「재언급」은 판정 안에서만 쓰고 보내지 않는다. 세 갈래는 kind 에서 파생되므로 필드로 보내지 않는다.

### 계약 (ai ↔ server, 10-12 server 세션 합의 · 사용자 최소안 확정)

- **입력** `inputs.priorNotes`: 같은 프로젝트에서 이번 노트보다 먼저 시작했고 회의가 끝난 노트. server 가 각 노트의 안건 행 하나(`agendaId`·제목·완료·`planned`·소속 명제·설명·결론, APP-1054. 설명·결론은 근거 명제가 붙은 문장 목록이고 827 은 문장만 읽는다)와 명제(참조·종류·내용·상태·근거 줄)로 요청 본문에 싣는다. 노트별 조회를 따로 두지 않는다 — 요청 스냅숏 하나가 판정의 기준이다. 노트 수·명제당 근거 줄 수는 server 설정값이고 ai 정책과 맞춘다. 노트 수는 넉넉하게 둔다 — 모델에 넣는 것은 명제마다 후보 몇 개와 안건 후보 몇 개뿐이라 노트가 늘어도 모델 맥락은 그대로이고, 노트가 적으면 오래전 결정이 연결 대상에서 빠진다. 걸리는 한도는 ai 입력 상한(`INPUT_TOO_LARGE`)이다. 전사 원문은 싣지 않는다. 승인 여부와 무관하다.
- **이번 노트의 주제**: 안건은 회의 중 확정 일꾼만 만들고, 회의 뒤 분석의 첫 단계가 회의 뒤 확정(APP-1054)이다. 별도 쓰기 요청은 없고 callback `SUMMARY.sections` 가 확정 결과다 — 원소는 이어 쓰는 주제면 `agendaId`, 새 주제면 요청 안 임시 참조 `ref` 를 갖는다. server 는 callback 저장 트랜잭션에서 ref 를 agendaId 로 풀고 agendas 행을 교체하며, 같은 요청의 다음 callback 에서는 같은 ref 를 같은 agendaId 로 푼다. 회의 간 연결은 회의 뒤 확정 뒤에 돈다. `RELATIONS_RETRY` 처럼 확정을 다시 하지 않는 요청은 이번 노트의 `agendaId` 를 `GET /internal/v1/notes/{noteId}/agendas` 로 읽는다. 재시도 요청에도 server 가 같은 조립으로 `priorNotes` 를 싣는다.
- **출력** callback `RELATIONS`: `meetingLinks[]`(source 이번 명제 참조 · target 노트와 명제 참조 · kind · 이번 쪽 근거 sequence · reason 한 줄), `agendaLinks[]`(source 이번 노트의 `agendaId` 또는 같은 요청 sections 의 `ref` · target 노트와 `agendaId`). ai 는 안건 이어짐을 이번 노트 sections 가 정해진 뒤에만 싣는다. source 의 ref 가 같은 요청 sections 에 없거나, sections 없이 agendaLinks 만 온 callback 이면 server 는 그 agendaLinks 만 버린다. 둘 다 없는 옛 callback 도 받는다.
- **저장**: 별도 원장을 두지 않는다. callback 본문(원문 그대로 저장됨)에만 싣는다. 노트의 연결은 그 노트에서 RELATIONS 를 가장 최근에 요청한 곳의 callback 에서 읽으므로(server `ReadMeetingAnalysisFlowHandler.latestRelations`) 재분석이 곧 교체다. server 는 새 두 목록을 기존 범위 검사(callback 전체 거절)에서 빼고 source 쪽만 기존 규칙으로 본다. target 은 쓸 때 검사하지 않고, 읽을 때 같은 프로젝트 노트에서 못 찾으면 그 연결을 내지 않는다. kind 는 ai 계약에서 7개 enum 으로 묶는다(ai 가 원본이고, 오타가 화면에 나가지 않게 한다). server 는 문자열로 받아 그대로 낸다.
- **고치기**: 되돌리기 기록을 두지 않는다. 틀린 연결은 재분석으로 교체한다.
- **보이는 시점**: 저장 즉시 보인다. 회의 검토 승인과 무관하다(10-12 사용자 결정).
- **주제 원소의 `planned`**: 회의 전에 사람이 적은 안건이면 true 인 server 읽기 전용 칸이다. `priorNotes` 와 조회의 주제 원소에 실린다. 827 판정에는 쓰지 않는다.
- **조회**: server 가 연결은 각 노트의 최신 RELATIONS callback 에서, 주제(제목·완료·`planned`)는 agendas 행에서 읽어 모은 `GET /v1/projects/{projectId}/meeting-links`(web)와 같은 모양의 내부 경로 `GET /internal/v1/projects/{projectId}/meeting-links`(채팅)를 연다. 이미 있는 승인 지식 관계(`.../knowledge/relations`)·회의 중 관계 원장과 헷갈리지 않게 응답 목록 이름(`meetingLinks`·`agendaLinks`)과 같은 명사를 쓰고, 채팅 도구 이름도 이 명사에 맞춰 지식 관계 도구와 가른다. 최근 노트 몇 개로 자르는지는 server 설정이고 계약에 넣지 않는다. 경로와 필드의 원본은 server 생성 계약이다.

### 개념 요약 교체

프로젝트 화면과 채팅에서 개념 요약이 하던 자리를 회의 간 연결이 맡는다. ai 는 한 릴리스에서 코드만 지우고, server 는 배포 순서(아래)의 ①에서 생성을 멈추고 ②에서 코드를 지운다.

- ai: 채팅 도구 `project_knowledge_summary`(`infrastructure/tools/project_knowledge.py` 의 `build_summary`)를 빼고 위 내부 관계 조회를 읽는 도구로 바꾼다. 같은 파일의 다른 지식 도구는 남긴다. 프로젝트 분석 일꾼과 그 lane(application `project_analysis`, agent `project`, 개념 요약 프롬프트·정책·계측)을 지운다
- 실행 기록 테이블은 지우지 않는다(마이그레이션 없음)
- 채팅이 쓰는 프로젝트 지식 색인과 회의 분석의 프로젝트 대비(`project_relations`)는 개념 요약과 별개라 남긴다. server 확인: 요약 테이블은 지식 색인·관계 테이블과 공유하지 않는다

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 명제마다 한 호출로 관계 라벨까지 받기(10-01 스모크) | 충돌·해결·승계 29건 중 12건이 틀렸다. 라벨을 믿으면 사람 검토 없이 그대로 화면에 나간다 |
| 검증을 「이유 먼저」로 쓰기(PE·RF) | 강한 관계를 거의 내지 않아 재현율을 잃었다 |
| 강한 관계 검증만 medium(SE) | 채택 구성보다 모든 자에서 나빴다 |
| 대주제 층(안건을 다시 묶음) | 판정자끼리 위아래에 합의하지 못했고, 다시 묶을 때마다 묶음의 약 3분의 1이 흩어졌다 |
| 안건 후보를 임베딩 상위 3개로 자르기 | 이어진 쌍의 40%가 후보에서 빠졌다. 뒤 회의의 큰 안건이 앞의 세부 안건 여럿을 이어받기 때문이다 |
| 앞선 안건 전부를 한 호출에 넣기 | 정밀·재현은 같지만(AMI 2묶음) 프로젝트가 길어지면 한 호출에 안건 100~200개가 들어간다 |
| 연결을 `relation_events` 에 함께 쓰기 | 그쪽은 노트 잠금 순번·바퀴 멱등이 있는 회의 중 원장이고, 이쪽은 분석 실행마다 바뀌는 스냅숏이다 |
| 연결 전용 테이블과 연결 단위 거절(`linkRejections`) | 마이그레이션 축을 늘리고 검증 절차가 생긴다. 사용자가 검증·수정 절차를 줄이기로 했다(10-12) |
| 앞선 노트를 노트별 조회로 따로 읽기 | 요청 스냅숏과 조회 시점이 어긋나 server 가 같은 기준으로 검증할 수 없다 |
| 사용자 되돌리기 기록 | 마이그레이션과 화면 기능이 늘어난다. 틀린 연결은 재분석으로 고친다(10-12 사용자 결정) |
| 승인 뒤에만 보이기 | 승인을 안 하는 팀에서는 연결이 안 보인다. 사람 검토 없음(10-06 결정)과 어긋난다 |

## 범위 밖

- 실시간 안건 확정과 회의 뒤 안건 확정: APP-1054
- 대주제 보기: 화면 기획이 요구할 때 따로 연다
- 실시간 분류기가 질문이 아닌 문장을 QUESTION 으로 분류하는 문제(운영 강한 틀림 일부의 원인): 실시간 분류 쪽
- SQS 큐·IAM 등 인프라 삭제: 인프라 레포
- 강한 관계 틀림을 5% 아래로 내리는 개선: 인터페이스를 고정하고 병렬 개발한 뒤 성능 개선으로 따로 한다

## 실패와 되돌리기

- **판정 실패**: 호출 하나가 실패하면 그 호출의 가설만 잃고 회의 전체를 버리지 않는다. 호출 수·지연·토큰·관계 종류별 개수를 계측한다.
- **틀린 연결**: 사람 검토도 되돌리기도 없으므로 틀린 강한 연결은 다음 재분석 전까지 화면에 남는다. 연결 하나당 운영 약 10% · AMI 약 18%를 사용자가 받기로 했다(10-12). 강한 연결은 근거 발화를 함께 보인다.
- **계약 어김**: 끝점이 틀린 연결은 server 가 읽을 때 조용히 뺀다. 그래서 ai 가 보내기 전에 끝점이 `priorNotes` 안인지 스스로 걸러 보내고, 걸러 낸 수를 계측한다.
- **배포 순서**: server ① → ai → web → server ②. 옛 server 는 모르는 callback 필드를 거절하고, AGENDA 를 명제 종류에서 빼면 옛 ai 의 run 이 거절되기 때문이다.
  - server ①(더하기와 채우기): `priorNotes` 싣기, `meetingLinks`·`agendaLinks` 받기(옛 callback 도 받음), `meeting-links` 조회 두 경로, `GET agendas`, 개념 요약 생성 중단(지식 변경 리스너 제거). 개념 요약 되묻기·callback·내부 조회는 ②까지 남아, 옛 ai 가 이미 받은 요청은 끝까지 처리된다
  - ai: 회의 간 연결을 켜고, 개념 요약 일꾼과 채팅 도구 `project_knowledge_summary` 를 지운다
  - web: 회의 간 연결 화면
  - server ②(지우기): 개념 요약 코드. 개념 요약에는 web 이 읽는 경로가 없어(내부 조회 하나, ai 채팅 도구만 읽음) 이때 web 이 깨지지 않는다
  - 안건 이어짐은 agendas 행이 있는 노트부터 채워진다.
- **못 되돌리는 지점**: 없다. 개념 요약은 코드만 지우고 테이블은 남기므로 코드를 되돌리면 복구된다. server ①이 생성을 먼저 멈추므로 버려지는 요청도 없다.

## 열린 질문

- [ ] 운영 큰 묶음(앞 안건 100개 안팎)에서 상위 후보만 넣은 안건 이어짐의 정밀·재현 — 운영 회의로 실측
- [ ] 안건(주제) 검색: 실시간 cycle 이 AGENDA 명제를 더는 만들지 않아 안건이 명제 색인에서 빠진다. 주제 제목을 검색 색인에 넣을지(10-10 「만들 때 임베딩」 결정의 대체) — 사용자 결정, APP-1054 와 함께

## 성공 기준

- [ ] 실험 셋 재생에서 기준선(luna low) 대비 쓸모 있는 연결과 맞는 연결 버림의 부호 검정이 실험과 같은 방향(개선, p<0.05)으로 나온다
- [ ] 운영 회의에 심은 강한 관계·충돌을 90% 이상 잡는다(실험: 강한 관계 47/48, 충돌 32/32)
- [ ] 구현이 들어간 뒤 확인용 운영 회의 5개(실험 내내 열지 않음)를 운영 경로로 한 번 돌려, 위 두 기준과 강한 관계 틀림을 잰다(10-12 사용자 결정)
- [ ] 회의당 판정 호출이 정책의 상한을 넘지 않는다
- [ ] 지난 결정 위의 「완료」가 callback 에 `COMPLETES` 로 나가지 않는 것을 테스트로 확인한다
- [ ] 짝 검사에서 callback 의 `meetingLinks`·`agendaLinks` 가 프로젝트 회의 간 연결 조회에 끝점 본문과 함께 나온다
- [ ] 재분석하면 그 노트에서 나가는 연결이 새 결과로 바뀌고 옛 연결이 조회에 남지 않는다(짝 검사)
- [ ] 개념 요약 교체 뒤 채팅의 프로젝트 질문이 내부 회의 간 연결 조회로 답하고, `project_knowledge_summary` 도구가 목록에 없다
