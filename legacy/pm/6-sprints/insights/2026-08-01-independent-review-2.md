# 독립 PM 2차 검토 — 권고 반영, Action Item, 삭제, 리서치, 실패 경로

- 검토일: 2026-08-01
- 검토자 역할: HeyMoa 팀 외부 독립 검토자(제3자 PM 자문)
- 검토 범위: 1차 검토 이후 개정·신규 작성된 지정 문서와 현재 `mvp-2-plan.md`
- 근거 수준: 저장소 문서의 내부 정합성과 인용된 수치·계산의 주장 범위 검토. 구현 저장소 실행, 외부 베타 모집, 법률 적합성은 이번 검토에서 검증하지 않았다.

## 총평

**방향은 크게 고쳐졌지만 실행계획은 아직 고쳐지지 않았다.** 정체성을 가설로 낮추고 Action Item 최소형을 문서화했으며 제외 항목도 FR에 표시했다. 그러나 실제 스프린트 정본은 여전히 화자 분리·`language·participants`·Slack·카탈로그를 백로그에 두고, 삭제와 Action Item을 “논의 안건”으로 남긴다 ([mvp-2-plan.md:9-28](../mvp-2-plan.md#L9-L28)). 문서 층위가 앞서갔고 실행 층위가 뒤에 남았다.

더 큰 문제는 **8 사람·일이라는 숫자를 유지한 채 Action Item 범위를 넓힌 것**이다. 현재 명세는 추출 계약 변경, 근거 세그먼트 결합, 구조화 저장, 편집·권한, 프로젝트 화면, 재열람 계측까지 요구한다 ([06-project-memory.md:41-71](../../2-product/feature-specs/06-project-memory.md#L41-L71), [06-project-memory.md:139-182](../../2-product/feature-specs/06-project-memory.md#L139-L182)). 이것은 8일짜리 한 기능이 아니다.

---

## R1. 권고 반영 판정

### 판정표

| # | 1차 권고 | 판정 | 근거와 판단 |
|---|---|---|---|
| 1 | 정체성 문구 유지, 내부 상태를 검증할 전략 가설로 낮춤 | **충실 반영** | 비전은 “확정된 방향이자 검증 대기 중인 가설”로 지위를 분리하고 H3가 기각되면 재검토한다고 명시했다 ([vision-and-principles.md:28-35](../../1-vision/vision-and-principles.md#L28-L35)). `problem.md`도 확인 사실과 H1~H5를 분리하고 H3가 정체성의 하중을 받는다고 적었다 ([problem.md:40-66](../../1-vision/problem.md#L40-L66)). “확정”이라는 단어가 남았지만 방향 결정과 시장 검증을 구분했으므로 실질 반영이다. |
| 2 | MVP 2를 30 사람·일: 삭제, `chatKind`, Action Item 최소형, 조건부 이메일, 실제 전사 평가, 계측·관찰로 확정 | **형식만 반영** | FR에는 삭제·Action Item·`chatKind`·이메일이 MVP 2로 배치됐다 ([functional-requirements.md:31-36](../../2-product/functional-requirements.md#L31-L36), [functional-requirements.md:45-56](../../2-product/functional-requirements.md#L45-L56), [functional-requirements.md:74-83](../../2-product/functional-requirements.md#L74-L83)). 그러나 실행 정본인 `mvp-2-plan.md`에는 삭제와 Action Item이 백로그가 아니라 여전히 논의 안건이고, 항목별 사람·일과 30일 합계도 없다 ([mvp-2-plan.md:9-28](../mvp-2-plan.md#L9-L28), [mvp-2-plan.md:30-40](../mvp-2-plan.md#L30-L40)). 문구와 명세는 생겼지만 스프린트 범위가 바뀌지 않았다. |
| 3 | 화자 분리·실시간 안건·Slack·카탈로그·`language·participants` 제외 | **형식만 반영** | FR 요약은 화자 분리·메타를 MVP 3, 안건을 MVP 3, Slack을 제외, 카탈로그를 MVP 3으로 옮겼다 ([functional-requirements.md:148-172](../../2-product/functional-requirements.md#L148-L172)). 반면 스프린트 백로그에는 화자 분리와 메타가 P1, Slack과 카탈로그가 P2로 그대로 남아 있다 ([mvp-2-plan.md:16-20](../mvp-2-plan.md#L16-L20)). “stretch”도 범위다. 실행 문서에서 제거되기 전까지 제외는 성립하지 않는다. |
| 4 | 기업 보고서급 PRD 중단, 2일 결정 패킷 후 3~5팀 모집 | **왜곡 반영** | 마스터플랜은 제품 전체 PRD를 만들지 않는다고 쓰면서 동시에 MVP 2 PRD를 신규 산출물로 계획한다 ([deliverables-masterplan.md:35-46](../../0-operations/deliverables-masterplan.md#L35-L46), [deliverables-masterplan.md:67-74](../../0-operations/deliverables-masterplan.md#L67-L74)). 여기에 기능 명세 6종 이상, 시장규모, 회의유형, 설문·인터뷰, 베타 계획, 경쟁 재분석, 방법론까지 동시에 벌렸다. “두꺼운 단일 PRD”를 피했을 뿐, 더 큰 문서 포트폴리오로 바꿨다. 4팀 베타 계획은 생겼지만 개발 완료 뒤인 08-25 착수로 잡혀 있어 “2일 패킷 후 바로 모집”도 반영되지 않았다 ([beta-recruitment-plan.md:143-147](../../5-research/user-research/beta-recruitment-plan.md#L143-L147)). |
| 5 | 성공은 같은 팀 2회차에서 지난 Action Item 재사용 | **부분 반영** | F8-3은 2회차 재열람률을 핵심 지표로 선언하고 F8-4에도 다른 날 목록 조회 이벤트를 둔다 ([06-project-memory.md:129-149](../../2-product/feature-specs/06-project-memory.md#L129-L149), [06-project-memory.md:166-180](../../2-product/feature-specs/06-project-memory.md#L166-L180)). 그러나 베타 성공 기준은 반복 녹음, 편집, 외부 공유, 계속 사용 요청이며 **지난 Action Item 재열람을 필수 성공 조건으로 두지 않는다** ([beta-recruitment-plan.md:149-160](../../5-research/user-research/beta-recruitment-plan.md#L149-L160)). 계측 항목에는 반영됐지만 의사결정 게이트에는 반영되지 않았다. |

### 권고 4에 대한 “AI가 쓰므로 팀 캐파 0” 반론

**반론은 일부만 타당하다. 내 1차 계산의 “사람이 초안을 직접 쓴다”는 전제는 약해졌다. 그러나 권고 결론은 무너지지 않았다.** AI가 조사·초안·형식 통일을 하면 타이핑 비용은 크게 줄어든다. 이 점은 인정한다.

하지만 마스터플랜 자체가 사람이 해야 할 일을 “결정”과 “사실 확인·판단 승인”으로 남기고, 문서당 20~30분 검수를 요구한다 ([deliverables-masterplan.md:150-160](../../0-operations/deliverables-masterplan.md#L150-L160), [deliverables-masterplan.md:193-217](../../0-operations/deliverables-masterplan.md#L193-L217)). 신규 산출물 10종과 개정 문서 14종을 계획하면서 ([deliverables-masterplan.md:31-65](../../0-operations/deliverables-masterplan.md#L31-L65)) 총 인간 부담을 “3인 × 반나절 = 1.5 사람·일”로 잡은 것은 산술적으로도 낙관적이다. 신규 10종만 문서당 30분이면 5시간이고, 출처 원문 확인·정본 충돌 해결·결정 회의·재검수는 그 밖이다.

남는 비용은 세 가지다.

1. **검수 병목**: AI는 초안을 병렬화하지만 최종 판단 owner는 병렬화하지 않는다고 팀 스스로 정했다 ([deliverables-masterplan.md:176-189](../../0-operations/deliverables-masterplan.md#L176-L189)). 산출물이 늘수록 통합자의 대기열이 길어진다.
2. **오류 전파**: 잘못된 수치나 범위를 한 문서에서 정본으로 승인하면 FR·화면·스토리·계획으로 복제된다. 마스터플랜도 이를 실제 위험으로 인정한다 ([deliverables-masterplan.md:267-275](../../0-operations/deliverables-masterplan.md#L267-L275)).
3. **문서 과잉의 해악**: 읽을 문서가 늘면 결정이 명확해지는 것이 아니라 서로 다른 상태가 공존한다. 지금도 FR은 제외했다고 하고 스프린트 계획은 포함한다. 이것이 이미 과잉의 비용이다.

따라서 수정된 권고는 이렇다. **AI 초안은 금지할 이유가 없다. 다만 PRD를 포함한 새 요약 문서는, 그것이 대체·삭제할 기존 문서를 먼저 지정하지 못하면 만들지 않는다.** 지금 필요한 것은 새 PRD가 아니라 `mvp-2-plan.md` 한 파일을 실행 가능한 30일 계획으로 고치는 일이다.

---

## R2. Action Item 세로 조각 명세의 실행 가능성

### 판정

**F8-1~F8-4 전체는 3주 안에는 가능할 수 있으나, 8 사람·일 범위는 아니다. 현재 명세 그대로라면 13~18 사람·일이 더 현실적이다.** 1차 리뷰의 8일 추정은 “기존 추출 결과를 최소 구조화하고 수정·확정·목록 재열람”하는 범위를 전제했다 ([1차 검토:61-85](2026-08-01-independent-review.md#L61-L85)). 새 명세는 근거 강제, 원본 보관, 상태 전이, 권한, 페이지네이션, 계측 저장소 결정까지 추가했다.

| 묶음 | 현실적 범위 | 판단 |
|---|---:|---|
| F8-1 추출 계약·근거 매핑·저장·기존 데이터 처리 | 4~6일 | agent 출력 스키마, segment ID 전달, 검증, DB, API 계약, 실패·재분석 경로를 함께 바꿔야 한다. |
| F8-2 수정·기각·확정·추가·완료·권한·원본 보관 | 3~4일 | API 하나가 아니라 상태 전이 5종과 권한·회귀가 있다. |
| F8-3 프로젝트 목록·근거 점프 | 3~4일 | 새 프로젝트 표면, 조회 API, 정렬·필터·페이지네이션, 삭제된 근거 처리가 필요하다. 화면 위치도 아직 미결이다 ([06-project-memory.md:151-158](../../2-product/feature-specs/06-project-memory.md#L151-L158)). |
| F8-4 제품 계측·조회 | 3~4일 | 기존 제품 분석 저장소가 이미 준비돼 있을 때 3일. 저장소가 미정인 현재는 이벤트 적재·쿼리·검증까지 3일을 넘길 가능성이 높다 ([06-project-memory.md:178-182](../../2-product/feature-specs/06-project-memory.md#L178-L182)). |

### `evidence` 필수 규칙

원칙은 맞지만 일정 추정에는 반영되지 않았다. 현재 분석은 markdown 문자열을 내는데 새 규칙은 각 Action Item마다 전사 segment ID와 timestamp를 정확히 반환하고, 근거를 못 찾으면 항목 자체를 버리라고 한다 ([06-project-memory.md:41-65](../../2-product/feature-specs/06-project-memory.md#L41-L65)). 이를 지키려면 최소한 다음이 필요하다.

- 모델 입력에 안정적인 segment ID를 포함하고 출력 스키마에서 그 ID만 허용한다.
- 존재하지 않는 ID, 다른 note의 ID, 시간 불일치를 서버에서 검증한다.
- 재분석 때 같은 항목과 근거가 어떻게 교체되는지 정한다.
- 긴 회의에서 segment가 컨텍스트 밖으로 잘렸을 때의 정책을 정한다.
- 근거 연결의 정확도를 실제 전사 5건에서 사람이 평가한다.

특히 “근거를 못 찾으면 항목을 버린다”는 정책은 신뢰도를 높이지만 recall을 낮춘다. 누락률을 계측하지 않으면 제품은 조용히 할 일을 잃는다. F8-4에는 수정률·기각률만 있고 **근거 실패로 폐기된 후보 수와 근거 정확도**가 없다 ([06-project-memory.md:166-176](../../2-product/feature-specs/06-project-memory.md#L166-L176)). 이것이 빠진 핵심 계측이다.

또한 `evidence`를 필수 필드라고 정의하면서 사람이 추가한 항목은 evidence 없이 허용한다 ([06-project-memory.md:43-53](../../2-product/feature-specs/06-project-memory.md#L43-L53), [06-project-memory.md:83-91](../../2-product/feature-specs/06-project-memory.md#L83-L91)). 스키마는 “필수”가 아니라 **`origin=ai`일 때 필수, `origin=user`일 때 선택**이어야 한다.

### markdown 병행 저장

**현재 결정은 부채다.** 구조화 레코드와 markdown을 동시에 원본처럼 저장하고, 실패하면 markdown으로 폴백하겠다고 했다 ([06-project-memory.md:55-71](../../2-product/feature-specs/06-project-memory.md#L55-L71)). 두 표현이 달라졌을 때 어느 쪽이 맞는지, 사용자가 구조화 항목을 수정한 뒤 markdown을 갱신하는지, 재분석이 어느 쪽을 덮는지가 없다.

가장 싼 해법은 하나다. **신규 분석부터 구조화 레코드를 원본으로 두고 markdown은 렌더링해서 만든다.** 기존 노트의 markdown은 읽기 전용 legacy로 남기고 마이그레이션하지 않는다. 별도 동기화 로직과 폐기 프로젝트가 사라진다.

### 확정 권한을 시작자 1인으로 좁힌 판단

**MVP 2의 임시 규칙으로는 타당하다.** 1차 검토가 지적한 충돌을 가장 싼 방식으로 닫았고, 시작자만 확정하도록 명시했다 ([06-project-memory.md:102-114](../../2-product/feature-specs/06-project-memory.md#L102-L114)). 내 권고는 유지한다.

다만 명세 내부가 덜 닫혔다. “다른 멤버는 제안만”이라고 했지만 제안 동작은 정의하지 않았고, 시작자가 이탈하거나 회의에 다시 들어오지 않으면 영구 미확정이다. 더구나 미확정 `proposed`도 프로젝트 목록에 보이므로 ([06-project-memory.md:93-100](../../2-product/feature-specs/06-project-memory.md#L93-L100)) 사용자는 확정의 효용을 느끼지 못할 수 있다. MVP 2에서는 권한 위임 UI까지 만들지 말고, **ADMIN이 시작자 부재 시 확정 가능**한 한 줄 예외와 proposed/confirmed의 제품상 차이만 명확히 하면 충분하다.

### F8-4가 3 사람·일에 들어가는가

**조건부로만 들어간다.** 기존 이벤트 수집·사용자/팀 식별·조회 쿼리 환경을 그대로 재사용할 수 있다면 이벤트 6~8개와 검증 쿼리는 3일 안에 가능하다. 하지만 현재 저장소가 미결이고 ([06-project-memory.md:180-182](../../2-product/feature-specs/06-project-memory.md#L180-L182)), “확정까지 클릭 수”와 “다른 날 2회차 재열람”은 단순 로그 한 줄이 아니라 세션 결합 규칙을 요구한다. 새 분석 도구 도입, 대시보드, 인앱 위젯까지 포함하면 불가능하다.

따라서 3일 범위는 **기존 로그/DB에 append-only 이벤트 저장 + SQL 3개**로 제한해야 한다. 피드백은 베타 계획이 제안한 외부 폼 링크로 대체할 수 있다 ([beta-recruitment-plan.md:235-247](../../5-research/user-research/beta-recruitment-plan.md#L235-L247)).

---

## R3. 노트 삭제 명세의 구멍

### 7종 판정

| 대상 | 현재 판정 검토 |
|---|---|
| 전사 세그먼트·요약 3종 | **맞다.** 노트의 직접 파생물이다 ([01-workspace-and-notes.md:80-84](../../2-product/feature-specs/01-workspace-and-notes.md#L80-L84)). |
| 공유 챗봇 기록 | **맞다.** 원칙 4가 회의 기록의 일부로 정의하므로 함께 삭제하는 해석이 일관된다 ([01-workspace-and-notes.md:84](../../2-product/feature-specs/01-workspace-and-notes.md#L84)). |
| 개인 챗봇 노트 스코프 세션 | **틀렸다.** “대화 소유자는 개인”이라는 이유로 보존하지만, 그 대화 안에는 삭제된 전사·요약의 인용·파생 답변이 남을 수 있다 ([01-workspace-and-notes.md:85](../../2-product/feature-specs/01-workspace-and-notes.md#L85)). 링크만 끊는 것은 삭제가 아니다. 세션 전체 보존이 필요하면 삭제 노트에서 파생된 메시지·인용을 삭제 또는 비식별화해야 한다. |
| Action Item | **조건부 보존 규칙이 무결성을 깨뜨린다.** 프로젝트 승격 항목을 보존하면서 `sourceNoteId`와 필수 evidence는 삭제된 세그먼트를 가리키게 된다 ([01-workspace-and-notes.md:86](../../2-product/feature-specs/01-workspace-and-notes.md#L86), [06-project-memory.md:43-53](../../2-product/feature-specs/06-project-memory.md#L43-L53)). 보존하려면 삭제 시 근거를 함께 삭제하고 “출처 삭제됨” 상태로 바꾸거나, 사용자가 노트 삭제 전에 항목까지 보존할지 별도 동의해야 한다. |
| Graph RAG·임베딩 | **원칙은 맞지만 범위로 세면 안 된다.** 아직 존재하지 않는 대상을 MVP 2 연쇄 삭제 7종에 넣으면 완료 기준만 흐린다 ([01-workspace-and-notes.md:87](../../2-product/feature-specs/01-workspace-and-notes.md#L87)). FR-8 구현과 동시에 삭제 계약을 만드는 후속 조건이면 충분하다. |
| 외부 Linear·GitHub 이슈 | **삭제하지 않는 판단은 맞다.** 다만 외부 이슈 본문의 HeyMoa 링크·근거 인용과 내부 매핑 레코드를 어떻게 처리할지 빠졌다. 외부 삭제는 승인 없이 하지 말되, 삭제 확인에서 잔존 사실을 알리고 내부 연결은 끊어야 한다 ([01-workspace-and-notes.md:88](../../2-product/feature-specs/01-workspace-and-notes.md#L88)). |

### 빠진 대상

최소한 다음은 구현 전 실제 저장소에서 확인해야 한다.

- 원본 음성·녹음 blob 및 object storage key
- 분석 job, callback payload, 재분석 이력과 실패 큐
- 검색 인덱스·캐시·아카이브 조인 테이블
- 개인 챗봇 안의 노트 인용·파생 메시지
- Action Item 원본·수정 이력·제품 계측 이벤트
- 백업과 로그에서의 보존 기간 및 삭제 예외

현재 명세도 프로젝트 삭제가 하위 노트를 어떻게 처리하는지 미확인이라고 인정한다 ([01-workspace-and-notes.md:111-115](../../2-product/feature-specs/01-workspace-and-notes.md#L111-L115)). 이 확인 전에는 “연쇄 범위 7종 확정”이라고 부르면 안 된다.

### soft delete 30일

**30일은 근거 없는 제품 결정이며, 현재 성공 지표와 충돌한다.** 명세는 “삭제 후 잔존 데이터 0건”을 성공 지표로 두면서 ([01-workspace-and-notes.md:60-66](../../2-product/feature-specs/01-workspace-and-notes.md#L60-L66)) 실제로는 30일간 모든 데이터를 보존한다 ([01-workspace-and-notes.md:68-76](../../2-product/feature-specs/01-workspace-and-notes.md#L68-L76)). UI 복구 경로도 없고 “관리 경로”의 권한·감사도 정의되지 않았다.

베타에서 가장 싼 안전한 결정은 **즉시 물리 삭제**다. 복구 요구가 실제로 생기기 전에는 휴지통·배치·관리자 복구를 만들 필요가 없다. 30일 soft delete를 유지하려면 최소한 사용자에게 보존 기간을 사전에 알리고, 즉시 파기 요청 경로, backup 만료, 복구 권한과 감사 로그를 정의해야 한다. 법적 판단은 별도 검토가 필요하다는 명세의 미결도 그대로 남아 있다 ([01-workspace-and-notes.md:111-114](../../2-product/feature-specs/01-workspace-and-notes.md#L111-L114)).

---

## R4. 새 리서치 문서의 신뢰도

### 시장 규모

**표기 규율은 좋아졌지만, 채택값은 근거보다 강하다.** `[사실]·[추정]·[가정]`을 구분하고 미확보를 적은 것은 좋은 개선이다 ([market-sizing.md:7-16](../../5-research/market-sizing.md#L7-L16)). 문제는 가정의 폭이 큰데도 마지막 숫자는 정밀한 시장 크기처럼 제시된다는 점이다.

1. **TAM 550억~1,100억원은 “삼각검증”이 아니다.** 글로벌 시장에 한국 SW 점유율 1~2%를 곱했는데, 문서가 가진 SaaS 실측 앵커는 0.5%이고 2% 상단은 클로바노트 가입자 수를 이유로 올린 가정이다 ([market-sizing.md:78-95](../../5-research/market-sizing.md#L78-L95)). 가입자가 많다는 사실은 지출 점유율이 높다는 증거가 아니다. 그 뒤 top-down 하단 547억과 bottom-up의 임의 15% 전환 시나리오 594억이 가깝다는 이유로 “두 방법이 만난다”고 한 것은 독립 검증이 아니라 **가정끼리 맞춘 것**이다 ([market-sizing.md:119-150](../../5-research/market-sizing.md#L119-L150)).
2. **660만 누적 가입자를 유료 가능 인구로 쓸 수 없다.** 누적 가입자는 활성 사용자·회의용 사용자·팀 사용자·중복 제거 사용자 수가 아니다 ([market-sizing.md:99-117](../../5-research/market-sizing.md#L99-L117)). “카테고리 교육 비용이 0에 수렴”한다는 결론도 가입 사실만으로 지지되지 않는다 ([market-sizing.md:136-142](../../5-research/market-sizing.md#L136-L142)).
3. **SAM 110억원은 대상 필터를 거의 적용하지 않았다.** 전체 벤처기업 평균 인원을 SW 업종에 적용하고, 그 종사자 전원이 4인 팀으로 HeyMoa를 쓴다고 가정했다 ([market-sizing.md:168-193](../../5-research/market-sizing.md#L168-L193)). 핵심 조건인 회의록 담당자 없음과 대면 회의는 적용하지 않았고 ([market-sizing.md:154-166](../../5-research/market-sizing.md#L154-L166)), 학생 축은 4개 학년 전체를 캡스톤 팀으로 환산해 연간 캡스톤 팀 수를 4배로 부풀린다 ([market-sizing.md:205-224](../../5-research/market-sizing.md#L205-L224)). “상한이면서 하한”이라는 설명은 오차 방향을 모른다는 뜻이지 110억원을 채택할 근거가 아니다.
4. **SOM은 목표를 계산으로 꾸몄다.** 1년차 15~30팀에서 2년차 150~300팀으로 10배 성장하는 채널·획득비용 근거가 없고, 유료 전환 80%도 가정일 뿐이다 ([market-sizing.md:238-264](../../5-research/market-sizing.md#L238-L264)). “3인 팀이 3년에 1% 점유는 PLG가 작동하면 가능”은 PLG가 작동한다는 가장 큰 가정을 결론 안에 숨긴 순환 논리다.

**판정:** 이 문서는 시장 규모 보고서가 아니라 **가정 레지스터**로는 쓸 수 있다. 현재 근거로 방어 가능한 숫자는 접근 가능한 user pool과 베타 접촉 수뿐이다. TAM/SAM/SOM 채택값은 “계획용 범위, 투자·사업성 근거로 인용 금지”로 낮춰야 한다.

### 사용자 조사 3종

`README.md`의 원본/해석 분리와 개인정보 규칙, 설문 문항을 배포 전에 고정하는 원칙은 신뢰도를 높인다 ([user-research/README.md:22-52](../../5-research/user-research/README.md#L22-L52), [survey-and-interview-design.md:1-5](../../5-research/user-research/survey-and-interview-design.md#L1-L5)). 과거 행동 질문과 인터뷰 선행도 방향은 맞다 ([survey-and-interview-design.md:21-35](../../5-research/user-research/survey-and-interview-design.md#L21-L35)).

그러나 세 가지 과장이 남는다.

- **설문 60~100명을 “규모 검증”이라고 부르면 안 된다.** 공개 커뮤니티 편의표본이고 확률표집이 아니므로 ±10~13%p 신뢰구간 계산은 표본오차만 반영할 뿐 선택 편향을 반영하지 않는다 ([survey-and-interview-design.md:265-275](../../5-research/user-research/survey-and-interview-design.md#L265-L275)). 이 설문은 채널 내 문제 분포 탐색이지 국내 타깃 모집단 비율 추정이 아니다.
- **8명 인터뷰에 3명/5명 문턱을 붙여 가설을 기각·지지하는 것은 정량 판정처럼 보이게 한다.** 인터뷰는 기전·사건을 찾는 도구라고 스스로 정의했으므로 ([survey-and-interview-design.md:9-19](../../5-research/user-research/survey-and-interview-design.md#L9-L19)), 8명에서 나온 빈도는 “강한 신호/약한 신호” 이상으로 일반화할 수 없다.
- **같은 SW마에스트로 네트워크를 인터뷰·베타의 주 채널로 쓰면 친분 편향과 세그먼트 편향이 중첩된다.** 계획은 호의적 발언 편향을 재사용 로그로 완화한다고 하지만 ([beta-recruitment-plan.md:58-67](../../5-research/user-research/beta-recruitment-plan.md#L58-L67)), 친분 때문에 3주 사용을 지속하는 행동 편향은 로그로 제거되지 않는다. 최소 1팀은 2차 연결에서 받아야 한다.

### 4팀·3주 베타 현실성

**운영 자체는 현실적이지만, 모집과 성공 판정은 낙관적이다.** 팀당 주 2시간 지원으로 4팀을 상한으로 잡은 계산은 합리적이다 ([beta-recruitment-plan.md:118-127](../../5-research/user-research/beta-recruitment-plan.md#L118-L127)). 주간 회의의 2·3주차 재사용 기회를 보는 3주 기간도 최소 관찰창으로 타당하다 ([beta-recruitment-plan.md:143-147](../../5-research/user-research/beta-recruitment-plan.md#L143-L147)).

하지만 접촉 6~7팀에서 4팀을 얻는다는 가정은 전원 녹음 동의, 대면·3~6인·주간회의·회의록 담당자 없음·프로젝트 잔여 1개월이라는 7개 필터를 통과해야 하는데 과거 전환 데이터가 없다 ([beta-recruitment-plan.md:120-139](../../5-research/user-research/beta-recruitment-plan.md#L120-L139)). 무응답을 60~70%로 예상하면서 ([beta-recruitment-plan.md:164-181](../../5-research/user-research/beta-recruitment-plan.md#L164-L181)) 6~7팀 접촉이면 충분하다고 한 것은 서로 맞지 않는다. **첫 주 10~12팀 접촉, 적격 4팀 확보**가 더 현실적이다.

또한 4팀에서 “3팀 성공”은 통계가 아니라 운영 게이트다. 그렇게 써야 한다. 특히 성공 기준에 1차 권고의 핵심인 **지난 Action Item 재열람**을 넣고, S2 “편집 흔적”은 품질이 나빠서 많이 고친 경우도 성공으로 세므로 보조 지표로 낮춰야 한다 ([beta-recruitment-plan.md:149-160](../../5-research/user-research/beta-recruitment-plan.md#L149-L160)).

---

## R5. 가장 큰 실패 시나리오와 가장 싼 방지책

### 가장 그럴듯한 실패 경로

**팀은 문서상으로 Action Item 중심 MVP 2를 선택했지만, 실행 계획을 닫지 못한 채 기존 이슈를 계속 수행한다.**

1. FR과 명세에는 삭제·Action Item·재열람이 MVP 2라고 적힌다.
2. 실제 `mvp-2-plan.md`에는 기존 P0/P1과 화자 분리·메타·Slack·카탈로그가 남아 있다 ([mvp-2-plan.md:9-22](../mvp-2-plan.md#L9-L22)).
3. 개발자는 이미 번호와 담당이 있는 기존 이슈를 먼저 잡고, 화면 위치·계측 저장소·Action Item 계약처럼 아직 미결인 일은 뒤로 미룬다.
4. 3주가 끝날 때 Action Item은 일부 구조화됐지만 evidence나 프로젝트 재열람이 빠지거나, 계측이 마지막 날 미완성으로 남는다.
5. 베타는 삭제·법적 조건 때문에 08-25보다 늦어지고, 들어온 4팀도 전사·요약만 쓴다. 팀은 반복 녹음과 편집 로그를 보고 “가치가 있다”고 해석하지만, **지난 Action Item이 다시 쓰였는지는 모른다.**

이 실패는 기술 난이도보다 **서로 다른 정본이 각기 다른 행동을 지시하는 것**에서 시작한다.

### 가장 싼 조치

**새 문서를 더 만들지 말고, 착수 전에 `mvp-2-plan.md`의 백로그 표 한 개만 교체한다.**

- P0: 노트 삭제 5일, `chatKind` 1일, Action Item F8-1~3 10~14일
- P1: 기존 로그/DB 기반 F8-4 3일, 실제 전사 5건 근거 평가 3일, 조건부 이메일 최대 2일 탐색 후 수동 초대 전환
- 운영: 베타 owner 1명, 첫 주 10~12팀 접촉, 적격 4팀 확보
- 성공 게이트: **4팀 중 최소 2팀이 2회차 회의 전후에 지난 Action Item과 근거를 자발적으로 재열람**
- 제외: 화자 분리, 안건, Slack, 카탈로그, `language·participants`, 새 PRD

합계가 30일을 넘으면 이메일 자동화를 먼저 빼고 수동 초대로 대체한다. 이것이 문서 추가 없이 실행과 학습을 다시 일치시키는 가장 싼 조치다.

---

## R1~R5 결론 요약

- **R1:** 권고 1은 충실, 2·3은 형식만, 4는 왜곡, 5는 부분 반영이다. 가장 중요한 스프린트 정본이 아직 옛 범위를 유지한다.
- **R2:** F8-1~4는 8일이 아니라 13~18일 범위다. evidence 강제와 계측 저장소 미결이 숨은 일정이며, markdown 이중 저장은 만들지 않는 편이 낫다.
- **R3:** 개인 챗봇 보존과 승격 Action Item 보존은 삭제 의미·근거 무결성을 깨뜨린다. 30일 soft delete는 근거도 복구 UX도 없으므로 베타에는 즉시 물리 삭제가 더 싸고 안전하다.
- **R4:** 리서치 문서의 표기 규율은 좋아졌지만 TAM/SAM/SOM과 표본 신뢰구간은 편의표본·가정을 넘어선 주장이다. 4팀·3주는 가능하나 10~12팀 접촉과 재열람 성공 게이트가 필요하다.
- **R5:** 가장 큰 실패는 문서상 새 범위와 실제 스프린트 백로그가 갈라져 기존 이슈만 완료되는 것이다. 새 PRD 대신 `mvp-2-plan.md` 표 하나를 30일·중단 조건·재열람 게이트로 즉시 교체해야 한다.
