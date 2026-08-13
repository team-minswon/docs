- 날짜: 2026-07-28 (근거: APP-260 생성일 = 완료일)
- 상태: 유효
- 영역: infra
- 관련 이슈: APP-192, APP-248, APP-260

## 요약
heymoa-server의 운영 설정이 EC2의 `.env.prod` 파일에 있어 인스턴스를 잃으면 설정도 같이 잃었다. 앱 설정을 Secrets Manager의 JSON 하나(`heymoa/server/prod`)로 옮기고 저장소에 `.env.prod`를 두지 않는다. 다만 비밀이 아닌 설정은 시크릿이 아니라 compose env에 둔다. env가 시크릿보다 우선이라 같은 키를 두 곳에 두면 어느 쪽이 이겼는지 알 수 없게 된다. DB 자격증명은 RDS 관리형 시크릿이 따로 회전시키므로 여기 넣지 않는다.

## 맥락
heymoa-server의 운영 설정이 EC2의 `.env.prod` 파일에 있었다. 파일은 EC2를 잃으면 같이 잃는다.
heymoa-ai는 APP-192에서 이미 Secrets Manager 경로를 깔아둔 상태였다.

## 결정
앱 설정을 Secrets Manager에 JSON 하나(`heymoa/server/prod`)로 둔다. 저장소에 `.env.prod`를 두지 않는다.
다만 **비밀이 아닌 설정은 시크릿에 넣지 않고 compose env에 둔다.** 이미 APP-192에서 heymoa-ai의
`LANGFUSE_BASE_URL`(EU 리전 지정)을 그렇게 갈랐다. 비밀이 아니기도 하지만, env가 시크릿보다 우선이라
같은 키를 두 곳에 두면 어느 쪽이 이겼는지 알 수 없게 된다.
AWS 자격증명은 EC2에 저장하지 않고 SDK 기본 체인이 IMDS에서 임시 자격증명을 받는다.
DB 자격증명은 여기 넣지 않는다. RDS 관리형 시크릿(`rds!db-…`)이 7일마다 회전하고 앱이 기동할 때마다 읽는다.

## 대안
- EC2의 `.env.prod` 파일 유지 — 인스턴스를 잃으면 설정도 잃는다.

## 감수한 것
설정이 세 곳(Secrets Manager JSON, compose env, RDS 관리형 시크릿)으로 흩어져 "어느 값이 어디 있나"를 사람이 알아야 하고, 같은 키가 겹치면 env가 조용히 이긴다. JSON → env 변환에 함정이 있다. `null`을 넣으면 `KEY=null`이라는 *문자열*이 되고 compose의 `${VAR:?}`가 그것을 통과시켜, `INTERNAL_API_TOKEN`이 `"null"`인 채로 정상 기동한다. 그리고 `deploy.sh`가 시크릿을 읽어 환경변수로 굳히는 방식이라 값이 배포 시점에 고정된다. heymoa-ai가 회전 대응으로 택한 "기동할 때마다 읽기"와는 다른 모델이다.

## 이후
운영에서 함정 하나가 드러나 cloud-architecture.md §5에 경고로 기록됐다.
**JSON `null`을 넣으면 안 된다.** 변환이 `KEY=null`이라는 *문자열*을 만들고 compose의
`${VAR:?}`가 그것을 통과시킨다. `INTERNAL_API_TOKEN`이 그렇게 되면 서버가 `"null"`을
공유 시크릿으로 쓰면서 정상 기동한다. 비울 키는 빈 문자열로 둬야 한다.
heymoa-server는 `deploy.sh`가 시크릿을 읽어 환경변수로 굳히는 방식이라, 회전 뒤 재연결에서
인증이 깨지는 문제를 피하려 heymoa-ai가 택한 "기동할 때마다 읽기"와는 다르다.
