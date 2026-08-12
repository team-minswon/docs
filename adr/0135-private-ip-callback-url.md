- 날짜: 2026-07-27 (근거: APP-225 생성일 = 완료일)
- 상태: 유효
- 영역: infra
- 관련 이슈: APP-225, APP-229

## 요약
heymoa-ai의 `HEYMOA_SERVER_BASE_URL`이 공개 도메인으로 잘못 설정돼 분석 콜백의 origin이 어긋났고 `same_origin` 가드가 이를 거절했다. `callbackUrl`을 사설 IP 기반으로 바로잡되 가드는 완화하지 않는다. 가드는 회의 요약이 임의 서버로 발송되는 것을 막는 장치이고 제 역할을 했으며, 틀린 것은 가드가 아니라 설정이다. 추적을 어렵게 만든 낡은 주석은 "무엇과 같아야 하는지"를 적는 형태로 재작성한다.

## 맥락
heymoa-ai의 `HEYMOA_SERVER_BASE_URL`이 공개 도메인으로 잘못 설정돼 있어 분석 콜백의
origin이 불일치했다. heymoa-ai의 `same_origin` 가드가 이를 거절했다.
원인 추적을 어렵게 만든 것은 낡은 주석("server의 8080이 루프백이라서")이었다.

## 결정
`callbackUrl`을 공개 도메인이 아니라 **사설 IP 기반**으로 설정한다.
`same_origin` 가드는 **완화하지 않고 유지한다.** 가드는 회의 요약이 임의 서버로 발송되는 것을
막는 장치이고 제 역할을 했다. 틀린 것은 가드가 아니라 설정이다.
낡은 주석은 "server의 `ANALYSIS_AI_CALLBACK_BASE_URL`과 scheme·host·port가 같아야 한다"로 재작성한다.

## 대안
- 가드 완화 — 보안 장치를 설정 실수의 대가로 낮추는 것이라 기각.

## 감수한 것
설정이 사설 IP에 묶여 EC2를 재생성하면 IP가 바뀐다 — ai의 `SERVER_BASE_URL`, server의 `ANALYSIS_AI_BASE_URL`·`ANALYSIS_AI_CALLBACK_BASE_URL` 세 값을 매번 같이 맞춰야 하고, 정확히 같지 않으면 분석 요청이 전부 400으로 거절된다. 가드를 유지했으므로 설정 실수는 앞으로도 100% 실패로 나타나며, 그 정합성을 지켜주는 것은 문서 경고와 주석뿐이다.

## 이후
"다른 서비스의 결정에 의존하는 설정에는 무엇과 같아야 하는지를 적는다"가 일반 규칙으로
승격됐다 — "server의 8080이 루프백이라서"는 상하고 "`ANALYSIS_AI_CALLBACK_BASE_URL`과
scheme·host·port가 같아야 한다"는 안 상한다.
cloud-architecture.md §4가 이를 경고로 상설화했다. EC2를 재생성하면 사설 IP가 바뀌므로
ai의 `SERVER_BASE_URL`, server의 `ANALYSIS_AI_BASE_URL`·`ANALYSIS_AI_CALLBACK_BASE_URL`
세 값을 같이 맞춰야 하고, 정확히 같지 않으면 분석 요청이 전부 400으로 거절된다.
