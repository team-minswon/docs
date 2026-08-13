- 날짜: 2026-07-30 (근거: 규약이 명문화된 harness v002 디렉터리 날짜 `harness/v002-2026-07-30/`. 관행 자체는 그 전부터 있었고 테스트는 APP-148·APP-218·APP-394에서 갱신됨)
- 상태: 유효
- 영역: contract · server
- 관련 이슈: APP-148, APP-218, APP-394

## 요약
DTO 규칙(application `Result`·도메인 모델을 응답에 직접 노출하지 않는다)의 예외로 enum만 둔다. 도메인 enum은 응답 DTO의 프로퍼티 타입으로 그대로 쓴다. 외부에 노출되는 값 집합은 `ExposedEnumContractTest`가 못박아 값 추가·이름 변경이 테스트를 깨뜨리며 계약 변경임을 드러낸다. presentation enum을 병행하면 값 하나에 두 곳을 고쳐야 해서 그 값을 감춰야 하는 시점에 그 enum만 분리한다(YAGNI).

## 맥락
DTO 규칙상 application의 `Result`·도메인 모델을 응답으로 직접 노출하지 않는다. enum도 같은 규칙을 적용하면 presentation enum을 병행해야 하는데, 그러면 값 하나를 추가할 때 두 곳을 고친다.

## 결정
**enum은 예외로 둔다.** 도메인 enum을 응답 DTO의 프로퍼티 타입으로 그대로 쓰되, 외부에 노출되는 enum의 값 집합을 `ExposedEnumContractTest`에 못박아 값 추가·이름 변경이 테스트를 깨뜨려 계약 변경임을 드러내게 한다. presentation enum을 병행해서 사는 것(도메인·계약 어휘의 독립)은 지금 필요하지 않다. 외부에 보이면 안 되는 값이 생기는 그 시점에 그 enum만 분리한다(YAGNI).

## 대안
- presentation 전용 enum 병행: 값마다 두 곳 수정 + 매핑 코드.
- 아무 장치 없이 도메인 enum 노출: 값이 조용히 늘어 계약이 소리 없이 바뀐다.

## 감수한 것
- 도메인 어휘와 계약 어휘가 묶인다. 도메인 enum 이름·값을 고치는 순간 그것이 곧 외부 계약 변경이라 내부 리팩터링의 자유를 포기한 것이다.
- 외부에 보이면 안 되는 값이 생기는 날 그 enum을 분리하는 작업이 뒤로 미뤄져 있다.
- 응답 DTO·Companion 팩토리의 커버리지를 일부러 안 채우는 근거도 여기다 — "계약은 DocsTest·`ExposedEnumContractTest`가 잡는다". 그 테스트가 놓치는 자리는 아무도 안 본다.

## 이후
계약 변경이 테스트 실패로 드러난다. 실제로 `WorkspaceInvitationStatus`에 `EXPIRED` 추가(APP-148), `MeetingStatus`에서 `PAUSED` 제거(APP-218), evidence 관련 값 추가(APP-394)가 전부 이 테스트 갱신을 동반했다.
