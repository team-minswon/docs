# Codex sol 3회 — 생존 연결 기준선 재검증

Codex 구독 `gpt-6-sol`/`medium`을 동일 묶음으로 세 번 독립 실행했습니다. 완주 3/3회, 사전 기준을 모두 만족한 실행 3/3회입니다. **정확 간선·진단 기준 33/33**, **부분 변경 제약 3/3**을 충족했습니다. **12사례 중 12개에서 세 실행의 간선·관계 종류·진단 상태가 일치**했습니다. 단발 3회·합성 소수 표본에 대한 관측이며 일반화·통계적 우열을 뜻하지 않습니다.

기존 `/tmp/ai-deletion-groups-v2-20261019/`와 앞선 두 실험은 동결한 채 보존했습니다. 이번 실험 파일은 `/tmp/ai-deletion-sol3-20261019/`에만 두었습니다. 제품·운영 prompt·다른 WT·Linear/docs를 수정하지 않았습니다. %0은 사용자 새 직접 지시가 앞선 완료 안내보다 우선함을 확인했고 제품/docs 구현을 계속 소유합니다.

## 기준선의 출처와 채점

[gold.json](gold.json)은 **모델 실행 전에** 이전 단일 5사례와 그룹 4사례의 사전 기대값을 옮긴 정답지입니다. 이전 모델의 실출력을 정답으로 복사하거나 세 실행의 다수결로 고치지 않았습니다. 기존 생존 문장·시각·근거를 유지하고 숫자 ID를 canonical TSID로, 그룹 이름을 중립 식별자로 바꿨습니다. 새 시간·빈후속 3사례는 기존 경계 fixture에서 유도했습니다.

**11사례는 exact 채점이고 case05는 제약 채점입니다.** case05는 복합 명제 일부 변경을 현재 관계 schema가 표현하지 못하므로 명제 간선의 유일한 정답을 정하지 않았습니다. 안건 C→A, 전체 SUPERSEDES 금지, 부분 범위 한계 진단만 요구합니다. 이 한 사례의 통과를 정밀한 부분 관계 표현의 해결로 세지 않습니다. 정답지는 사전 기준이며 외부 독립 인간 검토를 거친 절대 정답이라고 주장하지 않습니다.

| 사례 | 이전 사례·변형 | 채점 | 통과 실행 | 세 실행 일치 |
|---|---|---|---|---|
| case01 | surviving_evidence | exact | 3/3 | 예 |
| case02 | deleted_bridge_only | exact | 3/3 | 예 |
| case03 | same_topic_different_target | exact | 3/3 | 예 |
| case04 | older_relevant_over_recent_unrelated | exact | 3/3 | 예 |
| case05 | partial_not_whole_supersession | constraints_only | 3/3 | 예 |
| case06 | two_by_two_selective | exact | 3/3 | 예 |
| case07 | same_deleted_note_separate_agendas | exact | 3/3 | 예 |
| case08 | fan_in_single_parent_boundary | exact | 3/3 | 예 |
| case09 | fan_out_independent_sources | exact | 3/3 | 예 |
| case10 | strict_time_valid_equal_future | exact | 3/3 | 예 |
| case11 | strict_time_no_eligible_predecessor | exact | 3/3 | 예 |
| case12 | empty_successors | exact | 3/3 | 예 |

순서대로 명시 대체, 근거 부족, 다른 대상, 최근 무관/이전 관련, 부분 변경, 선택적2×2, 그룹 분리, fan-in, fan-out, 이전·동시·미래 혼합, 시간상 적격 후보 없음, 빈 후속을 다룹니다. 모든 caseId·groupId 완전성, 범위·방향·시각·revision·source evidence sequence·requestId/inputVersion을 채점했습니다. `semanticState`와 `assessmentReason`은 **실험 진단 필드**이며 제품 계약에 추가한 필드가 아닙니다.

## 부분 변경의 실제 판정

- 실행 1: `SUCCEEDS`, 진단 `PARTIAL_SCOPE_NOT_REPRESENTABLE`. 선행 명제는 주문 DB와 분석 DB를 함께 결정했습니다. 후속은 분석 DB 결정만 바꾸므로 범위 없는 SUPERSEDES로 선행 명제 전체의 대체를 표현하면 주문 DB 결정까지 배제하는 왜곡이 생깁니다.
- 실행 2: `SUCCEEDS`, 진단 `PARTIAL_SCOPE_NOT_REPRESENTABLE`. 선행 명제는 주문 DB와 분석 DB를 함께 결정했습니다. 후속은 분석 DB 부분만 바꾸므로 범위 없는 SUPERSEDES로 선행 명제 전체의 대체를 표현하면 주문 DB 결정까지 배제하는 왜곡이 생깁니다.
- 실행 3: `SUCCEEDS`, 진단 `PARTIAL_SCOPE_NOT_REPRESENTABLE`. 분석 DB 부분만 변경되고 주문 DB 부분은 유지됩니다. 범위 없는 SUPERSEDES 간선은 선행 복합 명제 전체가 대체된 것으로 왜곡하므로 사용하지 않았습니다.

이 판정들은 범위 없는 전체 대체를 피했다는 근거입니다. 부분 변경을 관계 원장에 정확하게 저장·적용할 수 있다는 입증은 아닙니다. CONFLICTS_WITH/SUCCEEDS/간선 생략 중 어느 표현을 제품으로 채택할지는 이번 정답지의 결정 범위 밖입니다.

## 실행과 사용량

| 실행 | 상태 | CLI 종료 | 경과 | 도구 호출 항목 | 사전 기준 충족 |
|---|---|---|---|---|---|
| 1 | COMPLETED | 0 | 82.897초 | 0 | 예 |
| 2 | COMPLETED | 0 | 65.581초 | 0 | 예 |
| 3 | COMPLETED | 0 | 69.922초 | 0 | 예 |

CLI 이벤트의 사용량 합계는 `{"input_tokens": 71928, "cached_input_tokens": 0, "cache_write_input_tokens": 0, "output_tokens": 11353, "reasoning_output_tokens": 545}`입니다. 요청 모델은 세 실행 모두 `gpt-6-sol`, effort `medium`으로 명시했습니다. CLI 응답에 실제 served model/provider 식별은 없어 백엔드 모델을 별도로 검증한 것은 아닙니다. 실행 invocation과 이벤트·종료 코드를 근거로 삼으며 모델의 자기 보고만 믿지 않았습니다.

**API 게이트웨이 실호출 0회**입니다. `.env`/LLM_API_KEY를 사용하지 않았고 child 환경에서 API key 변수를 제거했습니다. 확인한 인증 모드는 ChatGPT 구독입니다. 구독 사용량은 소모됐으며 실비 청구액·추론 원가를 측정하지 않았으므로 USD0의 비용 측정으로 보고하지 않습니다. 공용 API Meter/카세트 경로도 이번 CLI 실행은 통과하지 않습니다.

모델 실행 프로세스는 정확히 3개, 동시성1·실험 수준 재시도0입니다. 각 새 프로세스에 동일 프롬프트를 stdin으로 주고 read-only·ephemeral·빈 작업 폴더를 사용했습니다. gold와 이전 응답은 전송하지 않았습니다. 사용자 설정·규칙 로딩을 끄고 shell/apps/plugins/multi-agent/검색 도구를 비활성화했습니다. 기록된 도구 실행 항목도 0개였습니다. CLI 내부의 연결 재시도/HTTP 요청 횟수는 계측하지 못하므로 프로세스3개를 정확히 모델 HTTP3회라고 부르지는 않습니다.

## 기록·재생·고정 해시

- 전체 모델 입력 prompt SHA256: `ac0de44e8a3eab4cb7804c013546da57ef9978e13fa8e1f7dc6af77db6583c8d`
- gold SHA256: `700e3ae8e74fdd62dc6f66c937f323250cdfdd36c5adbd0fae8605699f9eeb1d`
- [plan.md](plan.md), [manifest.json](manifest.json), [inputs.json](inputs.json), [prompt.txt](prompt.txt), [output-schema.json](output-schema.json), [source-manifest.json](source-manifest.json)에 계획·입력·schema·원본 해시가 있습니다.
- `runs/1..3/`의 `invocation.json`, `events.jsonl`, `response.json`, `result.json`, `replay-score.json`이 요청 조건·실출력·채점을 보존합니다. stderr도 폴더 안에 있습니다.
- [verification.json](verification.json): 고정 파일과 이전 원본의 해시 유지, 세 실행의 입력 해시 동일성, 저장 응답 재채점 일치를 확인했습니다. 대조 결과: 통과.
- 재생은 저장 JSON을 동일 scorer로 다시 평가하는 **모델 호출 없는 산출물 재생**입니다. HTTP 카세트나 새 모델 의미 평가가 아닙니다. 새 모델 응답을 요청해 기존 답과 같다고 주장하지 않습니다.
- 세 실행의 간선·관계 종류·진단 상태 signature와 변형 수는 verification의 cases/variants에 있습니다. 이유 문구의 표현 차이는 간선 합의와 별도로 둡니다.

```sh
# 최초 실행 명령입니다. execution.started가 있으므로 추가 실행은 거절됩니다.
rtk proxy env PYTHONDONTWRITEBYTECODE=1 /home/min/Projects/HeyMoa/heymoa-ai/.venv/bin/python /tmp/ai-deletion-sol3-20261019/run.py
# 저장 응답만 재채점합니다. 모델·API 호출은 없습니다.
rtk proxy env PYTHONDONTWRITEBYTECODE=1 /home/min/Projects/HeyMoa/heymoa-ai/.venv/bin/python /tmp/ai-deletion-sol3-20261019/replay.py
```

## 이전 Luna 관측 및 제품 검증과의 구분

앞선 Luna 그룹 실험은 4/4였고 이번 Sol은 같은 의미의 4그룹 사례를 세 번 재현한 것입니다. 이번에는 여러 사례가 한 문맥에 묶였고 모델·CLI/구독 경로·추가 진단 지시도 다릅니다. 따라서 Sol이 Luna보다 우월하다는 통제된 비교는 아닙니다. 이전 단일 실험의 부분 변경 1사례도 제약 통과였으며 완전한 정밀 관계 정답은 아니었습니다.

이번 시간 사례는 금지된 동시·미래 후보를 준비 필터로 제거하지 않고 모델 입력에 남겼습니다. 해당 간선 배제의 모델 판정은 확인했지만 제품 strict 시간 검증의 대체는 아닙니다. 빈 후속과 적격 선행 없음도 묶음 모델 호출 안의 빈 배열 판정을 확인했으므로 **제품의 모델 호출0 no-op를 입증하지 않습니다**. 그 경계는 이전 대역 검사와 별도입니다.

운영 API/SQS/실제 Server wire·발급 inputVersion·originalRequestId·임베딩 검색/삭제·스냅샷/캐시 정리·DB 적용/트랜잭션/멱등성은 이번에도 미검증입니다. 일반 전체 분석·프로젝트 요약·승계 결정/할 일은 입력·출력·적용 대상이 아니며 상태를 재판정하거나 수정하지 않았습니다.

CLI 옵션은 기존 레포 Codex 실행기와 [OpenAI 공식 비대화형 실행 문서](https://learn.chatgpt.com/docs/non-interactive-mode), 설치 CLI의 --help/features를 대조했습니다. 이 문서는 실행 방식의 출처이며 위 품질 관측의 근거는 로컬 원응답과 사전 정답지입니다.
