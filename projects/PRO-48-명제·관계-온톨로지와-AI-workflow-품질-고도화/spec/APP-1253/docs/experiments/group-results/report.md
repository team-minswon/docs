# 회의 삭제 후 생존 그룹 재연결 — 고정 실호출 결과

고정한 합성 4사례가 모두 사전 기대 간선과 일치했습니다. **실제 모델 호출은 총 4회**, 응답 실비 합계 **USD 0.001376980**입니다. fan-in에서 같은 successor의 두 predecessor를 모두 반환했고, fan-out도 두 successor의 결과를 보존했습니다. 단발·소수 합성 입력에 대한 관측이며 운영 채택이나 일반 품질 보장은 아닙니다.

%2는 인계 시 record 미착수·0호출·실행 프로세스 없음을 두 차례 확인했습니다. 준비 폴더 `/tmp/ai-deletion-groups-run-20261019/`와 기존 그룹안·앞선 실험은 수정하지 않았습니다. 이번 산출물은 `/tmp/ai-deletion-groups-v2-20261019/`에만 있습니다. 제품 코드·운영 prompt·다른 WT·Linear/docs는 수정하지 않았고, Web 작업이나 새 이슈 생성도 하지 않았습니다.

## 사전 기대 간선과 실제 출력

아래 화살표는 API 방향인 **후속 source → 선행 target**입니다. A1/A2/C1/C2는 읽기 위한 별칭이며 실제 고정 입력 ID는 `inputs.json`의 labels에서 확인할 수 있습니다. 기존 설계안의 삭제 범위 설명은 모델에 보내지 않았습니다.

| 사례 | 사전 기대 | 실제 명제 출력 | 실제 안건 출력 | 판정 |
|---|---|---|---|---|
| 선택적 2×2 | C1→A1, C2→A2만 연결, 교차 2쌍 제외 | conflicts/SUPERSEDES 2개, meetingLinks 빈 배열 | 대각선 2개, 교차 없음 | 통과 |
| 그룹 분리 | 주문·채용 각 그룹 내부 1개, 범위 밖 유사 항목 제외 | 그룹별 SUCCEEDS 1개씩, conflicts 빈 배열 | 그룹별 1개씩, 교차·범위 밖 없음 | 통과 |
| fan-in | 같은 C1에서 분당 제한 A1과 순간 제한 A2로 모두 연결 | SUCCEEDS 2개, conflicts 빈 배열 | C1→A1과 C1→A2 모두 반환 | 통과 |
| fan-out | C1과 C2가 동일 오류율 문제 A1로 각각 연결 | SUCCEEDS 2개, conflicts 빈 배열 | C1→A1과 C2→A1 모두 반환 | 통과 |

명제는 총 8개(일반 이어짐 6개·명시적 전체 대체 2개), 안건도 총 8개입니다. 그룹 수는 5개이며 모든 요청 groupId가 정확히 한 번 반환됐습니다. 각 결과의 세 배열, requestId/inputVersion 반송, 그룹 범위·source/target 방향·revision·source evidence sequence를 검증했습니다. 실패나 누락을 빈 성공으로 바꾼 의미 통과는 없습니다.

fan-in의 실제 이유는 분당 제한과 순간 제한을 각각 독립적인 근거로 들었습니다. 입력의 두 선행은 확정 결정이 아닌 검토 중 ISSUE로 고정했으므로 SUCCEEDS를 기대했습니다. 2×2의 결정은 같은 대상의 기존 제한을 명시적으로 바꾸므로 SUPERSEDES를 기대했습니다. 기대 종류를 실출력에 맞춰 바꾸지 않았습니다.

```mermaid
flowchart LR
    앞분당["선행 A1: 분당 제한"]
    앞순간["선행 A2: 순간 제한"]
    뒤검토["후속 C1: 두 조건 재검토"]
    뒤검토 -->|"실제 agendaLinks 1"| 앞분당
    뒤검토 -->|"실제 agendaLinks 2"| 앞순간
    기존선택["기존 chain_links 적용: 최근 A2만 남아 A1 간선 유실"]
    뒤검토 -.-> 기존선택
```

## 기존 previous 1개와 모델의 다중 연결 품질

운영 `agenda_chains.chain_links`를 실제 호출해 새 모델의 raw 안건 간선들을 투영했습니다. fan-in은 **raw 2개 → 기존 선택기 1개**가 되어 A1을 향한 간선 1개가 빠졌습니다. 나머지 사례에서는 유실이 없었습니다. 이는 새 다중 출력을 기존 저장 전 선택기로 처리하면 생기는 표현 손실입니다. 기존 단일 previous 프롬프트를 이번에 유료 비교한 결과나 DB 다중 간선 저장의 검증은 아닙니다.

## 고정 입력·프롬프트·원문

- [계획](plan.md), [입력·사전 기대값·별칭](inputs.json), [새 그룹 prompt 전체](prompt.md), [출력 schema](output-schema.json)를 호출 전에 저장했습니다.
- prompt SHA256: `c435b2c2012b3e0ca4a472885bfa23160e191db783ef1e3ea8e974fc58ca3864`
- inputs SHA256: `0fdf37b87240e368fadfbdc19e29c3c8d9d765ca600730c2f5f66ca156f2568c`
- [최초 manifest](manifest.json)와 [복구 실행 추가 manifest](manifest-continuation.json)에 파일 해시를 남겼습니다. 검증 시 고정 입력·기대값·prompt·원본 runner·공용 의존 파일의 변경은 0개였습니다. 기반 HEAD는 `d44b14a758b9d6e4aa11f34cdc42e2990bba7c8f`입니다. 기존 작업 트리는 타 작업의 수정이 있었으며 clean 상태였다고 주장하지 않습니다.
- `preflight/*-model-input.json`은 실제로 보낼 최소 입력, `*-expected.json`은 별도 기대값입니다. 실제 렌더 입력과 이 고정 입력의 일치도 확인했습니다. expected/labels는 전송하지 않았습니다.
- 실제 파싱 전 출력과 최종 응답은 `continuation-record/*-raw.json`, `*-result.json`, 렌더 입력은 `*-rendered.json`에 있습니다. [2×2](continuation-record/two_by_two_selective-result.json), [그룹 분리](continuation-record/same_deleted_note_separate_agendas-result.json), [fan-in](continuation-record/fan_in_single_parent_boundary-result.json), [fan-out](continuation-record/fan_out_independent_sources-result.json)을 각각 확인할 수 있습니다.
- wire 요청 본문·원시 응답·HTTP 상태는 `wire/record/`와 `wire/continuation-record/`, 카세트는 `cassettes/`입니다. 인증 정보와 요청 헤더를 기록하지 않았습니다. 지정 .env 키의 원문·hex가 산출물에 포함됐는지 추가 대조한 결과도 0개였습니다([artifact-audit.json](artifact-audit.json)). .env는 지정 위치에서 읽기만 했습니다.

## 실패와 복구

첫 `run.py --mode record`는 2×2 응답·사용량·카세트를 저장한 뒤, 보조 비교 코드가 `Tsid`에 문자열을 전달해 **TypeError, 종료 코드 1**로 멈췄습니다. 최초 결과는 [record-results.json](record-results.json)에 그대로 남겼습니다. 모델·통신·의미 판정의 실패가 아니라 **실험 후처리 코드 결함**입니다.

고정 파일을 덮어쓰지 않고 `legacy_fixed.py`와 `complete.py`, `continuation_transport.py`를 추가해 실행 전에 별도 해시를 저장했습니다. 후처리의 ID 변환만 보정했습니다. 첫 사례는 기존 카세트의 요청 키와 일치할 때만 재생하고, 미호출 세 사례만 각각 한 번 record했습니다. 키 불일치나 기존 응답을 다시 실호출하려 하면 중단합니다. 유료 중복 호출·동일 사례 추가 반복은 0회입니다.

복구 record 종료 코드는 **0**, 전체 replay 종료 코드는 **0**, [종합 대조](verification.json) 종료 코드도 **0**입니다. 최초 실행의 실패 코드를 성공으로 고쳐 쓰지 않았습니다.

## 호출·비용·재현

모델 정책과 응답 모두 `openai/gpt-6-luna`, effort `medium`입니다. 응답 provider 값은 비어 있어 실제 provider는 확인하지 못했습니다. 동시성 1, SDK/transport/실험 재시도 0, 출력 상한 4096토큰, 총 실호출 상한 4회를 지켰습니다. 요청 본문 크기와 다음 호출 전 잔액도 제한했습니다.

공용 `LlmSettings → ModelRegistry → Meter/Budget/Ledger → cassette transport` 경로를 사용했습니다. 기존 `live.py`와 이전 run의 조립을 참고했지만, 이번 호출기는 새 그룹 schema/prompt를 직접 호출합니다. 기존 LangGraph 전체 분석·검색·API handler를 실제 통과했다고 주장하지 않습니다. ledger는 `/tmp`의 `ledger.jsonl`을 사용해 다른 위치에 새 실험 기록을 쓰지 않았습니다.

| 지표 | 값 |
|---|---|
| 실호출 | 최초 1 + 미호출 후속 3 = 4회 |
| 무과금 응답 재생 | 복구 중 첫 응답 1회 + 최종 replay 4회 = 5회 |
| 실비 | USD **0.001376980**, 실비 누락 0회 |
| 보수적 추정 비용 | USD 0.00275396, 상한 USD0.10의 잔액 0.09724604 |
| 입력 / 출력 / reasoning 토큰 | 7,922 / 1,689 / 467; reasoning은 출력 토큰의 하위 집계 |
| 기록 실행 경과 | 최초 6.617초 + 복구 13.012초 = 19.629초; 준비·수정 시간 제외, 복구의 캐시 재생 시간 포함 |
| 최종 replay | 0.639초, 외부 호출 0회, cassette miss 0개 |
| 재현 대조 | 네 사례의 렌더 입력·출력·기대간선 채점·기존 선택기 투영·응답 digest 모두 일치 |

비용 추정은 동결한 2026-10-01 단가표를 사용하며 현재 가격을 재조회한 값은 아닙니다. 실제 청구 근거는 응답 실비입니다. replay transport는 실비를 재기록하지 않으므로 replay 사용량의 `calls_without_actual=4`를 유료 호출의 실비 누락으로 합산하지 않았습니다.

```sh
# cwd: /home/min/Projects/HeyMoa/heymoa-ai
# 완료한 실호출 이력입니다. record는 시작 marker로 재실행을 거절합니다.
rtk proxy env PYTHONDONTWRITEBYTECODE=1 LANGSMITH_TRACING=false LANGCHAIN_TRACING_V2=false PYTHONPATH=/home/min/Projects/HeyMoa/heymoa-ai/src:/home/min/Projects/HeyMoa/heymoa-ai /home/min/Projects/HeyMoa/heymoa-ai/.venv/bin/python /tmp/ai-deletion-groups-v2-20261019/run.py --mode record --paid --env-file /home/min/Projects/HeyMoa/heymoa-ai/.env
rtk proxy env PYTHONDONTWRITEBYTECODE=1 LANGSMITH_TRACING=false LANGCHAIN_TRACING_V2=false PYTHONPATH=/home/min/Projects/HeyMoa/heymoa-ai/src:/home/min/Projects/HeyMoa/heymoa-ai /home/min/Projects/HeyMoa/heymoa-ai/.venv/bin/python /tmp/ai-deletion-groups-v2-20261019/complete.py --mode record --paid --env-file /home/min/Projects/HeyMoa/heymoa-ai/.env
# 실제 실행한 전체 무과금 replay입니다. 기존 결과를 보존하도록 같은 출력 파일의 덮어쓰기는 거절합니다.
rtk proxy env PYTHONDONTWRITEBYTECODE=1 LANGSMITH_TRACING=false LANGCHAIN_TRACING_V2=false PYTHONPATH=/home/min/Projects/HeyMoa/heymoa-ai/src:/home/min/Projects/HeyMoa/heymoa-ai /home/min/Projects/HeyMoa/heymoa-ai/.venv/bin/python /tmp/ai-deletion-groups-v2-20261019/complete.py --mode replay
# 저장 산출물 대조는 반복 실행해도 외부 호출이 없습니다.
rtk proxy env PYTHONDONTWRITEBYTECODE=1 /home/min/Projects/HeyMoa/heymoa-ai/.venv/bin/python /tmp/ai-deletion-groups-v2-20261019/verify.py
```

기존 결과를 보존하며 다시 재현하려면 아래처럼 **존재하지 않는 새 /tmp 목적지**로 복제해 replay만 실행할 수 있습니다. 이 도구는 재생 명령만 실행하며 유료 인자를 받지 않습니다. 이번에 검증한 최종 재생은 위 `complete.py --mode replay` 1회이며, 아래는 향후 재현 명령입니다.

```sh
rtk proxy env PYTHONDONTWRITEBYTECODE=1 /home/min/Projects/HeyMoa/heymoa-ai/.venv/bin/python /tmp/ai-deletion-groups-v2-20261019/reproduce.py --destination /tmp/ai-deletion-groups-replay-new
```

## 검증 범위와 남은 경계

| 영역 | 이번 확인 | 검증하지 않은 것 |
|---|---|---|
| 실제 모델 | 생존 명제·안건만으로 2×2 선택성·다중 fan-in/out·분리 그룹 출력 | 확률적 안정성, 복잡·실사용 데이터, 부분 대체·불명확 지시어의 추가 실호출 |
| 시간 | 대역에서 동일 시각·미래 predecessor 제외와 출력 동시시각 간선 거절; 실출력은 모두 엄격히 과거 | 금지 시각을 섞은 입력의 실제 모델 판정 |
| 빈 후속 | 대역 dispatch에서 빈 successors/빈 predecessors는 모델 호출 0회로 모든 그룹 빈 배열 성공 | 제품 API/SQS의 실제 no-op 경로 |
| 실패·완전성 | 대역 14검사: 역순·중복 준비, 누락·교차 그룹·버전 오류 거절, 호출 실패 시 전체 FAILED/groups=[], 간선 누락은 채점 실패 | 실제 네트워크 timeout 유발, Server 적용 중 부분 실패·트랜잭션 |
| 재생 | 공용 transport 카세트의 동일 응답 재현과 외부 호출 0회 | 실제 Server 왕복·운영 provider 식별 |
| 계약·DB | %0이 전달한 제안 그룹 모양을 실험 schema로 고정 | 최종 Server wire serializer·canonical TSID·추가 originalRequestId·실제 DB 적용 |

실험 식별자는 로컬 합성 별칭입니다. 실제 API의 canonical TSID 검증은 하지 않았고, 기존 선택기 비교에서만 별칭을 숫자로 변환해 도메인 TSID로 만들었습니다. inputVersion도 Server에서 발급받은 값이 아닌 고정 합성 값입니다. 이후 언급된 originalRequestId는 고정 입력에 추가하지 않았으므로 해당 필드 왕복을 검증했다고 볼 수 없습니다.

실제 삭제·임베딩 검색 및 삭제·보관본/스냅샷/캐시 정리·후속 연결 저장·DB 멱등성·SQS·Server 전체 적용은 검증하지 않았습니다. 프로젝트 승계 결정/할 일, 일반 분석 전체와 프로젝트 요약은 입력·출력·적용 대상이 아닙니다. 따라서 DB의 해당 항목이 보존된다는 실증도 아닙니다. 관계의 사용자 생성·수정·삭제를 위한 AI 재분석 요청은 추가하지 않았습니다.
