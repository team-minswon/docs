# Slack 운영

## 책임

Slack은 PM Agent와 사람이 대화하는 유일한 운영 인터페이스다. 제품 정의, 작업 상태와 구현 상세의 원본으로 사용하지 않는다.

## 채널

### `#heymoa-pm`

- Hermes PM 요청
- 회의 전 준비
- Notion·Linear 변경 제안
- 승인·수정·보류
- 실행 결과와 실패 보고

최상위 메시지 하나를 작업 하나로 사용하고 후속 대화는 해당 스레드에서 이어간다.

### `#heymoa-alerts`

기존 모니터링 Alert만 유지한다. PM Agent를 호출하거나 승인하는 채널로 사용하지 않는다.

초기에는 역할별 Slack 채널을 만들지 않는다. 시스템이 정형화되지 않은 동안 하나의 PM Agent가 전체 문맥을 직접 처리하는 편이 빠르고 일관적이다.

## 요청 예시

```text
@Hermes 오늘 회의 전에 지난 회의 이후 구현 변경과 Linear 변경을 정리해줘.
```

```text
@Hermes 이 Notion 회의록에서 신규 Linear 이슈 후보를 만들어줘.
https://notion.so/...
```

조회는 즉시 수행한다. 쓰기는 다음 형식으로 제안하고 멈춘다.

```markdown
# Agent Action Proposal

- Hash: P-83F1
- A1: 오늘 회의록 페이지 생성
- A2: APP-101 상태를 Review로 변경
- A3: 신규 Linear 이슈 생성

승인: `승인 A1 A3 / P-83F1`
수정: `A3 수정: 담당자=민수, 기한=금요일`
보류: `보류 A2`
```

단순한 `승인`만으로 실행하지 않는다. 승인 대상과 Proposal Hash가 모두 일치해야 한다.

## 권장 설정

```yaml
group_sessions_per_user: false

slack:
  require_mention: true
  strict_mention: false
  allowed_channels:
    - "C_REPLACE_WITH_HEYMOA_PM"
  unauthorized_dm_behavior: "ignore"
  channel_skill_bindings:
    - id: "C_REPLACE_WITH_HEYMOA_PM"
      skills:
        - heymoa-pm

platforms:
  slack:
    reply_to_mode: "all"
    extra:
      reply_in_thread: true
      reply_broadcast: false

display:
  platforms:
    slack:
      live_status: "verb"
```

- 최상위 메시지는 mention으로 시작한다.
- 활성화된 스레드에서는 mention 없이 대화를 이어간다.
- 세 명의 허용 사용자가 같은 스레드 문맥을 공유한다.
- Agent의 파일 경로와 명령 상세는 공유 채널 상태 문구에 노출하지 않는다.
- DM은 개인 조회와 초안 작성에만 사용하고 외부 쓰기 승인은 운영 채널에 남긴다.

## 권한

### 허용

- 운영 채널과 스레드의 메시지 수신·전송
- 허용 사용자 확인
- 첨부파일 읽기
- 회의 준비와 실행 결과 전송

### 제외

- 채널 생성·삭제·관리
- 사용자와 workspace 관리
- `@channel`, `@here` 자동 사용
- 운영 채널 밖의 능동 메시지
- 기존 Alert 채널의 대화 처리

채널은 사람이 만들고 Hermes Bot을 초대한다. `channels:manage` 권한은 추가하지 않는다.

## 현재 상태

2026-07-21 기준 Slack Socket Mode와 `default` Gateway는 실행 중이며 사용자 allowlist도 설정돼 있다. 채널 allowlist는 아직 적용되지 않았다.

## 완료 조건

- 허용 사용자의 mention만 새 작업을 시작한다.
- 답변과 승인이 원래 스레드에 유지된다.
- 허용되지 않은 채널의 요청은 무시한다.
- 쓰기 결과에 대상 URL과 Action ID가 포함된다.
