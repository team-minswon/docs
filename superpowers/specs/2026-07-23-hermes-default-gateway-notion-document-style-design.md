# Hermes Default Gateway와 Notion 문서 형식 설계

## 목표

Hermes 운영 진입점을 Slack `#헤르메스`로 통합하고 Hermes Profile을
`default` 하나로 줄인다. Hermes가 Notion 문서를 만들거나 수정할 때는
축약된 공통 양식을 강제하지 않고 기존 팀 문서의 구조와 표현 방식을
따른다.

## 확인된 현재 상태

- Slack `#헤르메스`는 공개 채널이며 ID는 `C0BKB66J5H7`이다.
- 실행 중인 Gateway는 `heymoa` Profile 소유다.
- `default` Gateway는 중지 상태다.
- Hermes Profile은 `default`, `heymoa`, `pm`, `repo`, `reviewer` 다섯 개다.
- `default`와 `heymoa` 모두 Slack 인증 환경 변수와 사용자 allowlist를
  가지고 있다.
- `heymoa`는 기존 `#heymoa-pm` 채널 바인딩과 `heymoa-pm` Skill을 사용한다.
- 실제 Notion의 예전 문서는 고정된 세 구역보다 배경, 문제, 흐름, 설계,
  결정과 작업을 계층적으로 전개한다. 콜아웃, 목차, 토글, 표와 텍스트
  다이어그램도 문맥에 맞게 사용한다.

## 범위

### 포함

- 모든 Hermes Profile의 전환 전 복구본 생성
- `default`의 Slack Gateway 대상을 `#헤르메스`로 변경
- `default`를 유일한 실행 Gateway로 전환
- 전환 검증 후 `heymoa`, `pm`, `repo`, `reviewer` Profile 삭제
- Hermes의 Notion 작성 지침을 기존 문서 중심 형식으로 변경
- 현재 운영 문서에서 Profile, 채널과 Notion 작성 기준 갱신

### 제외

- Slack 채널 생성, 삭제 또는 archive
- 기존 Notion 페이지의 일괄 재작성
- Notion 데이터베이스나 속성의 생성, 삭제 또는 재구성
- Slack이나 Notion에 시험용 메시지 또는 페이지 생성
- 새로운 Hermes Profile, worker, Kanban board 또는 Gateway 추가

## Gateway 전환 설계

`default`를 제자리에서 변경한다. `heymoa`의 전체 설정을 덮어쓰지 않고
`default`가 이미 가진 모델, MCP, 도구, 세션과 Slack 인증 설정을 보존한다.
Slack 대상 설정만 다음 기준으로 바꾼다.

- 허용 채널: `C0BKB66J5H7`
- 홈 채널: `C0BKB66J5H7`
- 자유 응답 채널: `C0BKB66J5H7`
- 기존 `#heymoa-pm` 전용 Skill 바인딩: 제거
- 사용자 allowlist: 기존 값을 보존
- thread 응답과 mention 정책: 기존 `default` 설정을 보존

두 Gateway가 같은 Slack 앱 토큰으로 동시에 Socket Mode 연결을 시도하지
않도록 전환 순서를 고정한다.

1. 다섯 Profile을 Profile export 또는 동등한 복구 가능한 보관 파일로
   백업한다.
2. 백업 파일이 존재하고 Profile별로 구분되는지 확인한다.
3. `heymoa` Gateway를 중지한다.
4. `default`의 Slack 대상 설정을 변경한다.
5. `default` Gateway를 설치 또는 갱신하고 시작한다.
6. 서비스 상태, 실행 Profile, 허용 채널과 최근 오류 로그를 확인한다.
7. 검증이 성공한 경우에만 `heymoa`, `pm`, `repo`, `reviewer`를 삭제한다.
8. 최종 Profile과 Gateway 상태를 다시 확인한다.

`default` 시작이나 연결 검증이 실패하면 Profile을 삭제하지 않는다.
`default`를 중지하고 기존 `heymoa` 설정과 Gateway를 복구할 수 있도록
백업 위치와 복구 명령을 결과에 남긴다.

## Notion 문서 형식

Hermes는 새 Notion 문서를 만들 때 실제 대상 데이터베이스의 기존
템플릿이 있으면 그 템플릿을 먼저 적용한다. 본문은 고정된 빈 섹션을
채우는 방식이 아니라 문서의 목적과 기존 인접 문서에 맞춰 구성한다.

기본 전개 순서는 다음과 같다.

1. 배경과 문제
2. 목표와 범위
3. 상세 흐름, 요구사항 또는 설계
4. 결정과 근거
5. 다음 작업, 담당자와 관련 링크

이 순서는 기본 골격이며 내용이 없는 섹션은 만들지 않는다. 조사 문서는
비교 기준과 근거를, 기능 문서는 사용자·시스템 흐름과 성공 기준을,
회의 문서는 안건·논의·결정·각자 할 일을 중심으로 조정한다.

표현 규칙은 다음과 같다.

- 큰 주제 아래에 중첩 목록으로 세부 흐름과 쟁점을 전개한다.
- 중요한 기준이나 현재 단일 기준은 콜아웃으로 강조한다.
- 긴 세부 자료나 대안은 토글로 접을 수 있게 한다.
- 비교와 정확한 매핑은 표를 사용한다.
- 시스템이나 데이터 흐름은 필요할 때 텍스트 다이어그램 또는 코드
  블록으로 표현한다.
- Linear, GitHub, repo 문서와 원본 회의록 링크를 가까운 문맥에 둔다.
- 기존 페이지 수정 시 해당 페이지의 제목 체계, 구역 순서, 문체와
  사람이 쓴 내용을 우선 보존한다.

저장소의 `pm/notion/templates/note.md`는 최소 체크리스트로만 취급한다.
실제 예전 Notion 문서보다 우선하는 강제 본문 형식으로 사용하지 않는다.

## 문서와 지침 갱신

운영 문서는 실제 최종 상태만 기록한다.

- Hermes 운영 채널을 `#헤르메스`로 표시한다.
- 유일한 Profile과 Gateway 소유자를 `default`로 표시한다.
- `heymoa`, `pm`, `repo`, `reviewer` 위임 흐름을 현재 운영 방식에서
  제거한다.
- Notion 작성 지침에 대상 DB 템플릿 우선 적용과 기존 문서 스타일
  보존 규칙을 추가한다.
- 과거 설계와 구현 기록은 당시 이력으로 보존하고 완료 내용을
  소급해서 바꾸지 않는다.

## 검증

완료 조건은 다음과 같다.

- `hermes profile list`에 `default`만 표시된다.
- `hermes gateway list`에서 `default`만 실행 중이다.
- `default` Gateway 서비스가 정상 실행 상태다.
- `default`의 허용 채널, 홈 채널과 자유 응답 채널이 모두
  `C0BKB66J5H7`을 가리킨다.
- 기존 Slack 토큰과 사용자 allowlist 값이 유지된다.
- `#heymoa-pm` 전용 채널 바인딩이 남지 않는다.
- Hermes Notion 지침이 대상 DB 템플릿과 기존 페이지 형식을 우선한다.
- 운영 문서의 현재 상태가 실제 Profile과 Gateway 상태와 일치한다.
- 백업 위치와 복구 절차가 작업 결과에 기록된다.

Slack 메시지 전송과 Notion 페이지 생성은 검증에 포함하지 않는다.
실제 쓰기 검증이 필요해지면 사용자의 별도 지시를 받는다.
