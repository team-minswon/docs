# HeyMoa PM 문서

## 도구별 역할

| 도구 | 책임 | 문서 |
|---|---|---|
| Slack | 사람의 요청, 변경 제안, 승인, 결과 확인 | [Slack 운영](slack/README.md) |
| Linear | 누가, 언제 수행하는지와 작업 상태 | [Linear 운영](linear/README.md) |
| Notion | 왜 만드는지, 무엇을 만들지와 회의 기록 | [Notion 운영](notion/README.md) |
| GitHub·repo | 실제 구현, 변경 근거, 검증 결과 | [GitHub·repo 운영](github/README.md) |
| `docs` | 서비스가 어떻게 연결되는지와 공통 계약 | [서비스 통신 계약](../contracts/README.md) |
| Hermes | 여러 원본의 조회·비교와 승인된 변경 실행 | [Hermes PM 운영](hermes/README.md) |

Hermes는 원본을 소유하지 않는다. Slack에서 요청을 받고 각 도구의 원본을 직접 읽은 뒤, 승인된 변경만 해당 원본에 반영한다.

## 기본 흐름

1. 팀원이 `#heymoa-pm`에서 PM Agent를 mention한다.
2. PM Agent가 Notion·Linear·repo·`docs`를 직접 조회한다.
3. 조회 요청은 근거 링크와 함께 바로 답한다.
4. 쓰기 요청은 Action ID와 Proposal Hash를 포함한 제안으로 바꾼다.
5. 같은 Slack 스레드에서 승인된 Action만 실행한다.
6. 결과 URL과 실패한 Action을 같은 스레드에 남긴다.

대화형 요청은 다른 프로필에 Kanban으로 넘기지 않는다. Kanban은 장시간 코드 작업이나 재시도 가능한 백그라운드 작업이 실제로 필요할 때만 사용한다.

## 문서 원칙

- 같은 내용을 여러 도구에 복사하지 않고 원본 링크를 남긴다.
- 알 수 없는 담당자·기한·결정은 추측하지 않는다.
- repo 변경만으로 Linear 이슈를 완료 처리하지 않는다.
- Linear 내용을 실제 회의 결정으로 간주하지 않는다.
- 구조 변경과 쓰기 작업은 Slack 승인 기록을 남긴다.
