# 도메인 모델

갱신: 2026-07-29 · 계약 세부는 [contracts/](../../develop/MVP1/contracts/README.md)

## 계층과 권한

```
workspace ─┬─ member (ADMIN | MEMBER)        초대·연동·권한의 경계
           ├─ integration (GitHub·Linear·…)   ADMIN 연결, 토큰은 워크스페이스 자산
           └─ project ─── note (= 회의 1건)
```

| 행위 | ADMIN | MEMBER |
|---|---|---|
| 초대·멤버 관리 | ✅ | ❌ |
| 도구 연동 연결/해제 | ✅ | ❌ (상태 열람만) |
| 회의 시작·노트 생성 | ✅ | ✅ |
| 챗봇 통한 연동 도구 사용 | ✅ | ✅ (ADMIN의 연동 = 팀 사용 동의) |

역할 세분화·강퇴는 스코프 아웃 (2단계 부족 근거 확보 시 재검토).

## 회의(노트) 상태 머신

```
[*] → NOT_STARTED → IN_PROGRESS ⇄ PAUSED → ENDED(종료·요약 생성)
```

- 노트 생성은 `NOT_STARTED`다. 전사 세션 생성은 `NOT_STARTED`/`PAUSED`를 `IN_PROGRESS`로, 정상 종료·중단은 `IN_PROGRESS`를 `PAUSED`로 전이한다. `ENDED`는 최종 상태다.
- **조작권은 최초 녹음 시작자 1인에게만 생긴다.** 시작 전에는 멤버가 `회의 시작`할 수 있고, 시작 뒤에는 그 시작자만 중지·재개·회의 종료를 조작한다. 나머지는 뷰어다.
- 시작·중지·재개는 전사 세션 start/stop 하나로 한다. 별도 meeting pause/resume 명령이나 `meeting.paused` 실시간 이벤트는 두지 않는다. `recording.started`·`recording.stopped`를 받으면 노트·목록을 REST로 다시 읽어 늦은 이벤트와 다른 탭·기기의 조작에도 서버 상태로 수렴한다.
- `IN_PROGRESS`는 세션 생성 직후부터다. 다만 WebSocket 연결 전 READY 구간에는 `activeSessionStartedAt = null`일 수 있으며, 이때는 아직 실제 녹음 중이 아니다.

### 시간과 화면 표기

| 값 | 뜻 | 화면 사용 |
|---|---|---|
| `meetingStartedAt` | 최초 ACTIVE 전사 세션의 절대 시작 시각 | `7월 28일 오후 11:21 시작`처럼 시작 시각만 표시 |
| `recordedDurationMs` | 끝난 ACTIVE 세션들의 `endedAt - startedAt` 누적 | PAUSED·ENDED의 기록 시간 |
| `activeSessionStartedAt` | 현재 ACTIVE 세션의 실제 시작 시각. READY·비활성 세션이면 null | IN_PROGRESS의 진행 중 구간 계산 |

- 현재 누적 기록 시간은 NOT_STARTED `0`, IN_PROGRESS `recordedDurationMs + (now - activeSessionStartedAt)`, PAUSED·ENDED `recordedDurationMs`다. `activeSessionStartedAt`이 null인 READY는 기존 `recordedDurationMs`를 그대로 보인다.
- `now - meetingStartedAt`은 쉬는 시간을 섞으므로 회의/기록 시간으로 표시하지 않는다.
| 시나리오 | 상태 순서 | 시간 |
|---|---|---|
| 생성만 | `NOT_STARTED` | 시작 시각 없음, 누적 0 |
| 시작 → 직접 종료 | `NOT_STARTED → IN_PROGRESS → PAUSED → ENDED` | 확인 한 번 안에서 마지막 활성 구간까지 누적 |
| 시작 → 중지 → 종료 | `NOT_STARTED → IN_PROGRESS → PAUSED → ENDED` | 중지 시점 누적을 유지 |
| 시작 → 중지 → 재개 → 중지 | `NOT_STARTED → IN_PROGRESS → PAUSED → IN_PROGRESS → PAUSED` | 두 활성 구간의 합, 중지 구간 제외 |
| 중지/재개 반복 → 최종 종료 | `IN_PROGRESS ⇄ PAUSED → ENDED` | 모든 활성 구간만 합산하고 종료 뒤 고정 |
- 워크스페이스 내 서로 다른 노트의 동시 녹음 허용, 같은 노트 이중 조작만 금지
- final 세그먼트는 확정 즉시 저장. 요약 3종(overview/actionItems/insights, markdown)은 종료 시 생성, 실패 시 재분석

## 챗봇 2종

| | 공유 챗봇 | 개인 챗봇 |
|---|---|---|
| 소속 | 노트 (1건당 1개, 영구 세션) | 사용자 글로벌 1개 |
| 가시성 | 노트 열람 가능한 전 멤버 | 본인만 |
| 쓰기 | **IN_PROGRESS에만** (PAUSED·ENDED는 읽기 전용) | 항상 |
| 동시성 | 한 번에 한 명 — 서버 소유 입력 잠금, 대기 큐 없음 | — |
| 세션 | "새 대화" 없음 — 회의 기록의 일부 | 스코프 대상별 활성 세션(워크스페이스 1 + 노트당 1), "새로운 대화 시작"으로 교체 |
| 컨텍스트 | 해당 노트 전사(시점까지) + 요약 | 여는 위치가 결정: 워크스페이스=agentic 검색, 노트=통째 주입 |
| 스트림 | 입력자만 SSE, 관전자는 폴링(완성본+잠금 상태) | 본인 SSE |

시점 정렬: 전사 세그먼트·챗봇 메시지 모두 서버 타임스탬프 — 별도 앵커 없이 시간으로 조인 (아카이브 타임라인 뷰).

## 도구 실행·승인 모델

- 도구 정의에 조회/쓰기 메타데이터: **조회=자동, 쓰기=승인**
- 승인 주체는 입력자 본인. 관전자에게는 대기 상태만
- 승인·실행 결과는 `role=TOOL` 메시지(+`toolEvent`)로 채팅 기록 영속화
- 승인 대기 중 SSE keepalive. pendingApproval 존재 시 잠금 타임아웃 정지, 승인 타임아웃이 잠금 해제 트리거
- 외부 기록 명의는 연동 계정(ADMIN) — 실제 수행자는 채팅 기록으로 추적 (수용된 트레이드오프)

## 프로젝트 기억 도메인 📋 (MVP 3 설계 예정 — 방향만 고정)

- 1급 객체(안): **Decision**(결정 — 버전·번복 체인, 제안자/승인자, 원문 근거 발화 FK), **Change**(변경 — 이전/이후, 사유), **ActionItem**(담당자·기한·우선순위·완료 조건·근거 Decision, 외부 이슈 ID·실행 상태)
- 상태 규칙: AI 추출물은 항상 **제안(proposed)** 상태로 저장 → 사용자 확정(confirmed) → 외부 실행(executed) — 각 전이가 감사 기록
- 저장 전략: 관계형(제안/확정/실행 상태) + pgvector(의미 검색) 우선. 그래프 DB는 병목 입증 시
- **설계 원칙: 확인 부담 최소화** — 리서치 결론(구조화 비용이 성패를 가름)을 스키마·UX에 우선 반영

## 변경 이력

| 날짜 | 변경 |
|---|---|
| 2026-07-25 | 최초 성문화 (기획 v2 + v2-draft 계약 + 검토 반영 사항 종합) |
