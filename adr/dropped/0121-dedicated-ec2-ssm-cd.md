- 날짜: 2026-07-26 (근거: ADR 본문에 "결정일 2026-07-26" 명시. APP-192는 2026-07-26 생성 / 2026-07-27 완료)
- 상태: 유효
- 영역: infra
- 관련 이슈: APP-190, APP-192, APP-230, APP-240

## 요약
heymoa-app은 t4g.small 1GiB인데 그 위에서 Spring 컨테이너가 빌드까지 해서, Python을 얹으면 빌드
피크에 둘 다 위험해진다. heymoa-ai를 별도 t4g.micro로 분리하되 RDS는 공유하고, 배포는
`dev` push → GitHub Actions OIDC → SSM SendCommand → EC2의 `deploy.sh`로 간다. 시크릿은 컨테이너가
기동할 때마다 읽고, 헬스체크가 60초 안에 실패하면 이전 이미지로 자동 롤백한다.

## 맥락
heymoa-ai를 운영에 올려야 하는데 AWS 리소스는 이미 있었다. 정할 것은 "레포가 그 위에 어떻게
올라가는가"였다. heymoa-app은 t4g.small 1GiB인데 Spring 컨테이너가 그 위에서 빌드까지 한다.
여기에 Python을 얹으면 빌드 피크에서 둘 다 위험해진다.

## 결정
네 가지를 정했다.
- **EC2를 분리한다** — heymoa-ai는 별도 t4g.micro. 분리 비용 월 $12.7(그중 $3.65가 퍼블릭 IPv4).
  private subnet에 두면 NAT가 월 $35라 더 비싸다.
- **RDS는 공유한다** — 같은 인스턴스 안에 `heymoa_ai` 데이터베이스를 따로 판다. 인스턴스를 나누면 월 $18 추가.
- **DB 자격증명은 RDS 마스터를 쓴다** — 전용 유저는 자동 회전이 안 붙어 사람이 비밀번호를 관리해야 하는데 그러면 회전을 도입한 이유가 사라진다.
- **시크릿은 컨테이너가 기동할 때마다 읽는다** — 배포 시점에 읽어 환경변수로 굳히면 7일 회전 뒤 재연결에서 인증이 깨진다. 기동 시 읽으면 `docker restart` 하나로 회복된다.

배포 경로는 `dev` push → GitHub Actions가 OIDC로 역할을 맡아 → SSM SendCommand → EC2의
`deploy.sh`(git pull → build → alembic → 교체 → 헬스체크). 헬스체크가 60초 안에 실패하면
빌드 전에 잡아둔 이전 이미지 ID로 자동 롤백한다.

## 대안
- 컨테이너 오케스트레이션(ECS/k8s) — 형상 대비 과함.
- ECR 사용 — 이미지 하나를 위해 레지스트리와 arm64 빌드 러너를 사는 값이 지금은 비싸다. EC2에서 직접 빌드한다.
- 무중단 배포 — 내부 서비스이고 heymoa-server가 재시도를 갖는다. `up -d --build`의 몇 초 끊김을 받아들인다.
- 마이그레이션을 Dockerfile `CMD`에 — 인스턴스가 늘면 동시에 돌아 서로를 밟는다. `deploy.sh` 별도 스텝으로.
- `dev` 환경용 서버 — 지금 EC2는 prod 하나뿐. `APP_ENV=dev` 분기만 미리 갈라둔다.

## 감수한 것
- 인스턴스 분리로 월 $12.7이 는다. 그중 $3.65인 퍼블릭 IPv4를 쓰는 대신 private subnet + NAT(월 $35)를 포기했다.
- DB 자격증명을 전용 유저 없이 RDS 마스터로 쓴다.
- ECR 없이 EC2에서 직접 빌드해서, t4g.micro가 빌드 부하를 그대로 받는다.
- 무중단 배포를 포기하고 `up -d --build`의 몇 초 끊김을 받아들인다.
- `dev` 환경용 서버가 없다 — prod 한 대에 `APP_ENV=dev` 분기만 미리 갈라 뒀다.
- heymoa-server 쪽은 여전히 수동 배포이고 롤백 경로가 없다(`ddl-auto: validate` 때문에
  마이그레이션 적용 후 옛 JAR을 올리면 컨테이너가 안 뜬다).

## 이후
- 첫 배포가 못 나갔다 — APP-240 「CD의 OIDC 역할 위임이 거부된다」(2026-07-27 → 07-28 완료).
- 배포 검증 중 프로덕션 채팅이 통째로 죽어 있는 것을 발견했다. LangGraph checkpoint 풀의
  커넥션이 한쪽만 살아 952초(리눅스 `tcp_retries2=15`) 매달리는 사고였고, 별도 ADR
  `2026-07-28-checkpoint-connection-stability`로 분리됐다. 이때 프로덕션 컨테이너를 직접
  핫패치했다가 APP-250에서 유실됐다. 핫패치를 고른 근거는 재현 조건(낡은 커넥션 풀)이
  프로덕션에만 있었다는 것이다. 이미지를 다시 빌드해서는 그 상태를 못 만든다. 대신
  recreate 한 번이면 패치가 사라지므로 같은 내용을 리포에 반영해 뒀다. 여기서 습관 하나가
  같이 생겼다. 프로덕션에서 재시작하기 전에 로그를 먼저 떠 둔다. `docker compose up -d`로
  컨테이너를 recreate하면서 05:48·05:51 턴의 traceback이 json-file 로그와 함께 사라졌다.
- APP-230 「heymoa-ai CD 파이프라인」은 이 작업에 흡수돼 Canceled.
