# PRO-33 보안·권한·개인정보

갱신: 2026-08-19

## 신뢰 경계

| 경계 | 위험 | 통제 |
|---|---|---|
| server → ai | 권한 밖 맥락·원문 전달 | server가 workspace·project·note·session scope를 확정하고 필요한 본문만 전달 |
| ai output → server | model이 ID·권한·승인을 위조 | ID 생성·인가·revision·transaction은 server가 결정 |
| server → PRO-34 | payload로 숨은 원문·항목 존재 노출 | projection에 필요한 최소 데이터와 현재 권한만 제공 |
| web → server | 낡은 화면에서 사람 수정 | actor 재인가와 base revision 검사 |
| heymoa → heymoa_ai | DB 분리로 삭제·권한 지연 | self-contained scope, 단조 revision, tombstone, 최종 server 재검사 |
| 실험·평가 | 회의 원문이 artifact·prompt·로그로 유출 | 원문 비커밋, 비식별 fixture, 본문 없는 운영 metric |

## 권한

- 회의 시작 기록은 현재 열람 권한이 아니다. 분석·발행·재생·후처리·confirmation·검색마다 현재 권한을 확인한다.
- ai는 server DB credential을 받지 않는다.
- LangGraph state에 credential·DB handle·장기 사용자 데이터를 넣지 않는다.
- 권한 밖 항목은 제목·개수·빈자리·score·오류에도 나타내지 않는다.
- PRO-34는 PRO-33 event log에서 파생한 service delivery feed와 snapshot만 소비하고 원본 table을 직접 조회하지 않는다.

## 원문과 로그

- transcript 본문, prompt의 동적 맥락, model raw output을 기본 운영 metric에 넣지 않는다.
- run ID, prompt hash, workflow revision, 단계별 시간, token 수, 결과 개수, 오류 종류만 기본 관측으로 남긴다.
- 평가용 실제 회의는 승인된 범위에서 비식별화하고 원문 artifact의 저장·공유 범위를 별도로 제한한다.
- 미지 model 필드를 extra에 보존할 때 secret·credential·권한 밖 ID가 들어오지 않도록 allow/deny 검사를 거친다.

## 삭제와 복구

- 삭제 중인 source는 분석 input과 검색 후보 단계에서 제외한다.
- ai tombstone보다 낮은 revision의 upsert를 거부한다.
- 백업 복구 뒤 삭제 대상이 Viewer·PRO-34·검색에 다시 나타나지 않는지 검사한다.
- 감사 기록은 행위 주체·범위·시각·결과만 남기고 삭제한 본문을 복제하지 않는다.

## 위협 시나리오

- 다른 회의 segment ID를 evidence로 반환
- prompt injection이 line ID·verdict·권한 scope를 출력
- 낡은 confirmation으로 최신 사람 수정을 덮음
- suppressed event payload에서 권한 밖 원문 복구
- projection lag 동안 삭제한 항목을 chatbot이 인용
- 다른 run의 사람 판정을 유사 본문 line에 자동 이식

위 시나리오는 모두 QA의 0건 불변식으로 다룬다.
