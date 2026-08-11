# Caret

조사일: 2026-08-11

Caret은 회의 내용을 실시간으로 전사·시각화하고 팀 지식에 근거한 답과 행동을 먼저 제안한다. 한국어를 포함한 다국어 실시간 지원과 외부 후속 자동화가 HeyMoa의 회의 중 지원 축에 직접 겹치므로 독립 감시한다.[^live-meeting] [^assistant]

## 확인된 경쟁 동작

Live Meeting은 실시간 전사, 화자 식별, 타임스탬프와 함께 발화·청취 비율과 필러워드 지표를 화면에 보여 준다. Zoom·Google Meet·Teams를 감지하고 영어·한국어·일본어를 포함한 50개 이상 언어를 자동 인식한다고 공식 문서가 설명한다.[^live-meeting]

Live Assistant는 발화 비율이 높을 때 알리고, 회의가 끝나기 전에 필수 질문을 상기시키며, 전문 주제가 나오면 Knowledge Base의 답을 자동으로 보여 준다. 과거 회의와 내부 문서를 검색해 실시간 제안에 쓰고, 회의 뒤 요약과 할 일을 Slack·Notion·Gmail·CRM 등 연결 도구로 동기화하는 흐름도 안내한다.[^assistant] [^intro]

## 참고할 강점과 패턴

잘하는 점은 선제 개입을 발화 비율, 남은 질문, 주제 감지처럼 설명 가능한 조건에 묶은 것이다. 실시간 지표와 근거 맥락을 같은 화면에 두어 사용자가 왜 알림을 받았는지 이해하게 한다.

## 한계와 차별화 기회

Knowledge Base와 과거 회의 검색은 확인되지만 결정의 확정·대체 이력이나 상충 상태를 관리한다는 근거는 없다. 후속 동기화도 건별 승인과 결과 회수 방식이 미확인이다. HeyMoa는 세일즈 코칭보다 프로젝트의 현재 상태와 방해 비용을 함께 관리하는 개입에 집중할 수 있다.

## 판단을 뒤집을 신호

Caret이 저장된 결정 상태와 외부 업무 결과를 실시간 트리거로 사용하고, 한국어 대면 회의에서도 같은 선제 지원을 제공하면 HeyMoa의 회의 지원과 기억 경계를 재판정한다.

## 미확인

- 한국어 화자 식별·실시간 제안의 실제 품질
- 대면 회의에서 Live Assistant가 같은 수준으로 동작하는지
- 외부 동기화의 승인·중복 방지·결과 회수
- Knowledge Base가 상충하거나 폐기된 결정을 구분하는지

## 참고문헌

[^live-meeting]: Caret, 「Live Meeting」, 공식 문서, 2026-08-11 확인, https://docs.caret.so/features/live-meeting.
[^assistant]: Caret, 「라이브 어시스턴트」, 공식 문서, 2026-08-11 확인, https://docs.caret.so/ko/features/live-assistant.
[^intro]: Caret, 「Introduction」, 공식 문서, 2026-08-11 확인, https://docs.caret.so/introduction.
