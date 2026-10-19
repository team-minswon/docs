# 전사 연결을 열 때마다 그 회의의 맥락을 조립해 Soniox 에 보낸다

- 이슈: [APP-1186](https://linear.app/minswon/issue/APP-1186)
- 프로젝트: [PRO-61 전사 인식 맥락과 용어 사전](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음

## 무엇이 문제인가

`SonioxRealtimeMessageCodec.configure()` 는 전역 설정만 받아 `context.text` · `context.terms` 를 싣는다. 연결을 여는 `SonioxBranch` 는 회의 정보를 코덱에 넘길 길이 없고, `general` 영역은 코드에 없다.

## 이렇게 만든다

- **코덱**: `context.general`(key/value 배열)을 더한다. 키 순서와 기본값은 시작 메시지 스냅숏 시험이 고정한다.
- **조립 포트**: transcription 이 소유한 포트로 노트 id 를 주고 맥락(`general` · `terms` · `text`)을 받는다. 구현은 project 쪽에 둔다. 이유: 층 순서에서 transcription 이 project 보다 아래라, transcription 이 project 를 import 하면 도메인 후방 import 가 된다(`BoundaryRuleTest`).
- **자동으로 채우는 값**: `general` 에 프로젝트 이름 · 회의 제목 · 참석자 이름 · 사전 안건 제목, `terms` 에 참석자 이름. 전역 설정의 `context` 는 그대로 합친다(기본값 비어 있음).
- **호출 시점**: `SonioxBranch.openStream()` 이 연결을 열 때마다 조립한다. 재연결과 재개가 같은 경로를 지난다.
- **상한**: `terms` 글자 합계가 상한(기본 5,000자)을 넘으면 앞에 둔 것을 우선하고 뒤에서부터 자른다. 상한을 넘어 연결이 시작 실패하는 것보다 일부 용어가 빠지는 쪽이 안전하다.
- **실패 처리**: 조립이 실패하면(노트나 프로젝트를 읽지 못함) 전역 설정만으로 연결을 연다. 맥락 때문에 녹음이 시작되지 않아서는 안 된다.
- **로그**: 맥락 본문은 남기지 않는다. 개수와 글자 합계만(`termCount`, `termChars`). 참석자 이름이 사용자 글이므로 logging 규칙의 「안 남기는 것」에 따른다.

## 시험

- 코덱 스냅숏에 `general` 이 들어간 경우와 빈 경우.
- 조립: 항목마다 있는 경우 · 없는 경우, 상한 초과 시 뒤에서 자름, 조립 실패 시 전역값만.

## 완료 기준

- 회의의 제목 · 프로젝트 · 참석자가 시작 메시지의 `context` 에 실린다.
- 조립이 실패해도 연결은 열린다.
