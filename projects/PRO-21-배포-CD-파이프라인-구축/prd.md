# PRO-21 배포 CD 파이프라인 구축

> **무엇을 바꾸는가**: 손으로 배포하고 실패해도 모른다 → push하면 SSM으로 자동 배포된다

- 닿는 곳: ai · server
- 계약 변경: 없음. 배포 경로만 바뀌고 서비스 간 인터페이스는 그대로다. heymoa-server의 `application-prod.yml`도 그 레포에서 다룬다.
- 관련 ADR: api-port-security-group · dedicated-ec2-ssm-cd · uvicorn-alone-with-one-worker · bind-all-interfaces-without-proxy-headers · stacktrace-unexpected-only · checkpoint-connection-stability · secrets-manager-migration · prompt-registration-after-healthcheck · pause-github-actions-ci · defer-local-zone

## 왜 지금

heymoa-ai를 운영에 올려야 하는데 배포가 손이다. heymoa-app은 t4g.small 1GiB에서 Spring 컨테이너가
그 위에서 빌드까지 하고 있다. 여기에 Python을 얹으면 빌드 피크에 둘 다 위험해진다.
운영 설정은 EC2의 `.env.prod` 파일에 있어서 인스턴스를 잃으면 설정도 같이 잃는다.
RDS 마스터 비밀번호가 7일마다 회전하는데 배포 시점에 읽어 환경변수로 굳히면 회전 뒤 재연결에서 인증이 깨진다.
그리고 손으로 넣은 것은 리포에 안 남는다. 프로덕션 핫패치 2건(checkpoint 커넥션 방어, 검증 실패 로그)이
그렇게 유실됐다.

## 시나리오

`dev`에 push하면 GitHub Actions가 OIDC로 역할을 맡고 SSM SendCommand로 EC2의 `deploy.sh`를 부른다.
스크립트가 pull, build, alembic, 컨테이너 교체를 돈다. 헬스체크가 60초 안에 실패하면 빌드 전에 잡아둔
이전 이미지로 되돌린다. 사람이 EC2에 들어가 배포하지 않는다.

## 흐름

GitHub Actions가 AWS 역할을 OIDC로 위임받아 SSM SendCommand를 보내고 heymoa-ai EC2의 `deploy.sh`가
git pull → build → alembic → 교체 → 헬스체크를 돈다. 컨테이너는 기동할 때마다 Secrets Manager에서
앱 시크릿과 RDS 관리형 시크릿을 읽어 DB 접속 문자열을 조립한다. heymoa-server는 heymoa-app EC2에서
`:8000`으로 붙고 heymoa-ai는 `https://api.heymoa.app`으로 되돌아온다. RDS는 인스턴스를 공유하고
`heymoa_ai` 데이터베이스만 따로 판다.

## 하는 것

- heymoa-ai를 별도 t4g.micro로 분리하고 RDS는 같은 인스턴스 안의 `heymoa_ai` 데이터베이스를 공유한다 (APP-190·192).
- `APP_ENV`로 `local`, `dev`, `prod` 설정 소스를 가르고 prod에서만 Secrets Manager를 붙인다. 환경변수를 시크릿보다 위에 둬 사고 시 재배포 없이 덮을 수 있게 한다 (APP-192).
- 시크릿을 컨테이너가 기동할 때마다 읽는다. 회전 뒤에도 `docker restart` 하나로 회복된다 (APP-192).
- `deploy/compose.yml`, `deploy/deploy.sh`, `.github/workflows/cd.yml`을 만들고 마이그레이션은 Dockerfile `CMD`가 아니라 `deploy.sh`의 별도 스텝에 둔다 (APP-192).
- OIDC 신뢰 정책의 주체 조건을 `repo:team-minswon/heymoa-ai:ref:refs/heads/dev` 형태로 좁혀 첫 배포를 통과시키고 (APP-240), 프로덕션 핫패치 2건을 리포로 되돌린다 (APP-250).

## 안 하는 것

- ECR을 쓰지 않고 EC2에서 직접 빌드한다. 이미지 하나를 위해 레지스트리와 arm64 빌드 러너를 사는 값이 지금은 비싸다. 빌드가 EC2를 흔들기 시작하면 그때 옮긴다.
- 무중단 배포를 하지 않는다. `up -d --build`의 몇 초 끊김은 내부 서비스이고 heymoa-server가 재시도를 갖는다. ECS·k8s도 EC2 두 대 + RDS 하나라는 형상 대비 과하다.
- `dev` 환경용 서버를 띄우지 않는다. 지금 EC2는 prod 하나뿐이고 `APP_ENV` 분기만 미리 갈라둔다.
- `deploy.sh`의 git pull 실패 처리(APP-228)와 heymoa-ai CD를 다시 세우려던 APP-230은 Canceled다. LA Local Zone 배포(APP-366)는 이슈 본문의 "부모 리전: 오레곤"이 현재 서울 리전과 모순돼 검증이 먼저다.
- 과금 차단으로 멈춘 CI·CD 경로 복구(APP-321)를 여기서 닫지 않는다. 차단이 언제 풀리는지 미정이다.

## 다 됐다고 판단하는 기준

- `dev` push가 사람 손 없이 SSM 단계까지 가고 heymoa-app EC2에서 heymoa-ai의 `/health`가 200을 돌려준다.
- 헬스체크가 60초 안에 실패하면 이전 이미지로 자동 롤백된다.
- 저장소와 EC2에 `.env.prod`가 없고 RDS 비밀번호가 회전해도 재배포 없이 컨테이너 재기동만으로 회복된다.
- OIDC 주체 조건이 `dev` 브랜치로 좁혀져 있어 아무 브랜치·PR에서 운영으로 배포되지 않는다.
- 프로덕션에 직접 넣었던 변경이 리포에 반영돼 다음 배포가 그것을 덮지 않는다.

## 이슈

- APP-190
- APP-192
- APP-240
- APP-250
