# Slack 운영 검토

> 파일 목록: [INDEX.md](INDEX.md) — 문서를 추가·이동·삭제하면 INDEX.md를 같은 커밋에서 갱신한다.

> 점검 기준일: 2026-07-22 · Slack workspace `MinsWon`

## 책임

Slack은 사람이 Hermes에 요청하고 변경안을 승인하는 **운영 인터페이스**다. 제품 정의, 작업 상태, 구현 상세의 원본으로 사용하지 않는다.

## 현재 운영 방식

- `#heymoa-pm`이 Hermes의 요청·제안·승인 채널이자 홈 채널이다. 팀원 3명과 Hermes가 참여한다.
- Hermes는 `#heymoa-pm`에서만 새 요청을 처리하며 mention은 필요 없다. 답변과 후속 대화는 같은 스레드에 유지한다.
- `#agent-pm`, `#agent-repo`, `#agent-review`는 역할별 Kanban terminal 결과를 보는 관찰 채널이다.
- `#server-alert`, `#ai-alert`, `#web-alert`는 서비스별 원본 Alert 채널이며 Hermes가 게시마다 자동 응답하지 않는다.
- 기존 `#hermes-nortify`는 과거 기록을 보존하지만 Hermes 요청 채널로 사용하지 않는다.
- `#linear`에는 Linear 이슈 생성 알림이 자동 전송된다. 최근에는 짧은 시간에 많은 생성 이벤트가 들어왔지만, 이슈 제목·상태 변화·결정 배경을 한눈에 파악하기는 어렵다.
- `#알림`, `#배포-로그`, `#작업-로그`, `#회의록`, `#backend` 등 목적별 채널이 이미 있으나 대부분 가입 메시지 외의 실제 운영 기록이 거의 없다.
- `#배포-로그`에는 배포 기록이 아니라 Hermes의 장문 사업 아이디어 조사 결과가 다수 게시되어 채널 이름과 내용이 어긋난다.
- 기존 `#알림`은 Gateway·홈서버 공통 인프라에 유지하고 서비스 Alert는 세 채널로 분리한다.

즉, 채널 수는 많지만 실제 업무 흐름은 정착되지 않았고, 자동 메시지는 목적에 맞는 분류와 요약 없이 흩어져 있다.

## 초기 관찰에서 발견한 문제

1. **사람이 요청할 단일 진입점이 없다.** Hermes 대화, 시스템 상태, 자동 보고서가 `#hermes-nortify`에 섞인다.
2. **알림이 상태를 설명하지 않는다.** `#linear`는 “이슈가 생성됨”만 반복하여 회의 준비나 우선순위 판단에 바로 쓰기 어렵다.
3. **채널 이름이 책임을 보장하지 않는다.** 비어 있는 채널이 많고 `#배포-로그`처럼 의미가 변질된 채널도 있다.
4. **Slack 내용이 원본과 연결되지 않는다.** 대화가 Notion 결정, Linear 실행 항목, GitHub 구현 근거 중 어디로 확정되었는지 추적 규칙이 없다.
5. **긴 자동 결과가 대화를 밀어낸다.** 전문 조사·백그라운드 결과를 그대로 게시하면 승인과 후속 질문이 묻힌다.

## 집중할 지점

다음 경계를 고정한다.

| 구분 | 권장 채널 | 용도 |
|---|---|---|
| 사람 ↔ PM Agent | `#heymoa-pm` | 요청, 회의 준비, 변경 제안, 승인, 실행 결과 |
| Profile 관찰 | `#agent-pm`, `#agent-repo`, `#agent-review` | task ID, 완료·차단·실패와 결과 링크 |
| 서비스 Alert | `#server-alert`, `#ai-alert`, `#web-alert` | 원본 Alert 수신, 요청 시 PM 요약 |
| 제품·개발 이벤트 | `#linear` | Linear·GitHub의 원본 이벤트 알림 전용 |
| 시스템 운영 이벤트 | `#알림` 또는 `#배포-로그` | 장애, 배포, Gateway 상태 전용 |

- `#heymoa-pm`을 단일 요청·승인 채널로 유지한다.
- `#linear`의 원본 이벤트는 보존하되 PM Agent가 회의 전에 변화량과 영향만 요약한다.
- `#배포-로그`의 장문 조사 출력은 중단하고 결과 파일·Notion·Linear 링크와 3~5줄 요약만 게시한다.
- 사용 기록이 없는 채널은 바로 삭제하지 말고 2주간 관찰 후 사람의 확인을 거쳐 보관 처리한다.

## 개선 방향

### 1단계: 채널 의미 복구

- `#heymoa-pm`의 topic에 “요청·제안·승인 전용, 원본은 Notion/Linear/GitHub”를 명시한다.
- `#linear`, `#알림`, `#배포-로그`에서는 Hermes mention을 처리하지 않는다.
- 최상위 메시지 하나를 작업 하나로 사용하고 후속 대화와 승인은 같은 스레드에 유지한다.
- 자동 출력은 요약, 원본 링크, 다음 행동만 포함한다.

### 2단계: 회의 전 요약

매일 13시 회의 전에 PM Agent를 수동 호출하여 다음을 하나의 스레드에 작성한다.

1. 마지막 회의 이후 Linear 변경
2. 연결된 PR·commit과 문서 변경
3. Notion에서 확정되지 않은 결정
4. 원본 간 불일치와 질문
5. 오늘 할당할 작업 후보

2~3회 결과가 안정된 뒤에만 Cron으로 전환한다. 개별 알림을 재전송하지 않고 변화와 불일치만 요약한다.

### 3단계: 승인된 쓰기

조회는 즉시 수행하고 Notion·Linear 쓰기는 [PM 스레드 템플릿](templates/pm-thread.md)의 Action Proposal 형식으로 제안한 뒤 멈춘다. 단순한 `승인`만으로 실행하지 않고 승인 대상과 Proposal Hash가 모두 일치해야 한다.

## Canonical 템플릿

- [PM 요청·회의 브리프·Proposal·실행 결과](templates/pm-thread.md)

## 다른 도구와 연결 규칙

- Slack 스레드는 **대화와 승인 근거**만 가진다. 확정 결정은 Notion, 실행 상태는 Linear, 구현 결과는 GitHub에 남긴다.
- 회의록에서 작업이 확정되면 Linear 이슈 URL을 Notion에 추가하고, Linear 이슈에는 해당 Notion 회의록 URL을 추가한다.
- Linear 이슈와 연결된 PR·commit은 이슈 ID를 포함하고, PM Agent는 결과 보고에 양쪽 URL을 함께 남긴다.
- 자동화는 Slack 메시지를 원본 데이터로 복사하지 않고 대상 시스템의 원본을 다시 읽어 실행한다.
- 승인 후 대상 원본이 바뀌면 실행을 중단하고 새 Proposal을 만든다.

## 권장 Hermes 설정

```yaml
group_sessions_per_user: false

slack:
  require_mention: true
  free_response_channels: "C0BJWFVE06M"
  strict_mention: false
  reply_in_thread: true
  allowed_channels: "C0BJWFVE06M"
  channel_skill_bindings:
    - id: "C0BJWFVE06M"
      skill: heymoa-pm
```

- `#heymoa-pm` 최상위 메시지와 활성화된 스레드 모두 mention 없이 대화한다.
- DM은 개인 조회와 초안 작성에만 쓰고 외부 쓰기 승인은 운영 채널에 남긴다.
- Bot에는 채널 생성·삭제·관리 권한을 주지 않는다. 채널 생성과 이름 변경은 사람이 수행한다.
- PM 채널과 허용 사용자 allowlist를 적용한다.

## 검증 근거

- Slack 채널 목록과 각 채널의 topic·purpose·최근 메시지를 MCP로 조회했다.
- `#hermes-nortify`에서 2026-07-21 Gateway 재시작/온라인 메시지와 과거 장문 자동 조사 결과를 확인했다.
- `#linear`에서 2026-07-21 이슈 생성 알림이 연속 게시된 것을 확인했다.
- `#backend`, `#회의록`, `#작업-로그`, `#알림`은 최근 기록에서 가입 메시지 외 실사용 흔적이 거의 없었다.
- 2026-07-22 `#heymoa-pm` 생성, Hermes 초대, 팀원 3명 allowlist와 채널 제한을 적용했다.

## 완료 조건

- 허용 사용자만 PM 채널에서 mention 없이 새 작업을 시작한다.
- 답변, 제안, 승인이 원래 스레드에 유지된다.
- 알림 채널의 원본 이벤트와 PM 채널의 요약·의사결정이 분리된다.
- 모든 쓰기 결과에 대상 URL과 Action ID가 포함된다.
- 회의 준비 결과만 보고도 “변경·불일치·결정 필요·작업 후보”를 구분할 수 있다.
