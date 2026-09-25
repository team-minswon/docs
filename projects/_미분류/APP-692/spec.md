# 나중에 분석할 관측 데이터 쌓기

> 경보를 늘리지 않고, 에이전트가 사후에 성능과 장애를 읽을 수 있는 로그·지표를 AWS 에 남긴다. DB 는 여유 메모리가 바닥에 닿아 한 급 올린다.

- 이슈: [APP-692](https://linear.app/minswon/issue/APP-692)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: 인프라 (RDS · ALB · CloudWatch Logs). 코드 레포 변경 없음
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ c04f784`
- 현황판: [관측 현황판](docs/관측-현황판.md)

## 문제

**DB 쪽 근거가 없다.** RDS 가 기본 파라미터 그룹이라 느린 쿼리·잠금 대기·실행 계획이 어디에도 남지 않는다. 기본 그룹은 값을 바꿀 수 없다.

**배포 때 끊긴 연결의 근거가 ALB 쪽에 없다.** ALB access·connection 로그가 꺼져 있다. 배포가 녹음 소켓을 끊어도 ALB 지표는 5XX 0 이라, 남는 흔적은 앱의 중단 카운터 하나다.

**오래 남는 곳이 없다.** Grafana Cloud 는 무료 플랜이라 로그·지표·트레이스가 14일만 남는다. AWS 로그 그룹은 30일, Container Insights 성능 로그는 1일이다.

**DB 여유 메모리가 바닥에 닿는다.** `db.t4g.micro`(1 GiB)의 7일 `FreeableMemory` 최소가 수십 MiB 대다. 연결 한도는 메모리에 비례해서, 한도가 스케일 아웃의 천장이기도 하다(배포 중 태스크가 두 벌이 된다).

## 설계

경보는 늘리지 않는다. 데이터를 남기는 쪽만 바꾼다.

| 자리 | 바꾸는 것 | 남는 곳 |
|---|---|---|
| RDS 클래스 | `db.t4g.micro` → `db.t4g.small`, 스토리지 gp2 → gp3 | - |
| RDS 파라미터 그룹 | 기본 그룹 → 전용 그룹 `heymoa-postgres18`. 느린 쿼리 · 잠금 대기 · 임시 파일 · `auto_explain`(json) | CloudWatch Logs `/aws/rds/instance/heymoa-postgres/postgresql` |
| RDS 로그의 바인드 값 | 남기지 않는다(`log_parameter_max_length` 계열 0) | - |
| ALB | access · connection 로그 켬 | S3 `heymoa-alb-logs-110080810555` (퍼블릭 차단, 만료 있음) |
| CloudWatch Logs 보존 | RDS · RDS OS 지표 · Valkey slow/engine 로그를 늘리고, Container Insights 성능 로그를 늘린다 | 각 로그 그룹 |

값의 정본은 AWS 다. 파라미터는 `heymoa-postgres18`, 보존은 각 로그 그룹의 retention, 만료는 버킷 lifecycle 규칙이 쥔다. 현재 값은 [현황판](docs/관측-현황판.md)에 적는다.

**바인드 값을 끄는 이유.** 느린 쿼리 로그는 기본으로 `$1 = '…'` 형태의 인자를 같이 남긴다. 전사 문장과 노트 본문이 인자로 들어가므로, 그대로 두면 사용자 데이터가 90일짜리 로그 그룹으로 복제된다. 문장 모양만으로 원인을 읽는 데는 충분하다.

**small 에서 멈추는 이유.** 느린 쿼리 로그 · Performance Insights · `pg_stat_statements` 는 클래스와 무관하다. small 이 여유 메모리를 풀고 연결 한도를 약 두 배로 올려, Hikari 풀을 키우는 처방(벽 8)과 스케일 아웃 몇 쌍을 받는다. CPU 는 평균 한 자릿수 %라 medium 의 몫은 아직 없다.

## 검토한 다른 안

- **경보 추가(CloudWatch · Grafana).** 사용자 결정으로 뺐다. 이번 목적은 사후 분석이다.
- **Grafana 에 CloudWatch 데이터소스 연결.** AWS 와 앱 관측을 한 화면에 모은다. IAM 역할을 새로 만들어야 해서 이번에는 뺐다.
- **Grafana 유료 플랜으로 보존 연장.** 오래 둘 것은 AWS 쪽에 쌓으면 비용이 거의 들지 않는다.
- **`db.t4g.medium`.** 월 비용이 small 의 약 두 배인데 지금 부하로는 쓸 곳이 없다.
- **Single-AZ 로 내려 비용 절감.** 장애 조치가 사라진다. 이번 변경과 방향이 반대다.

## 범위 밖

- server 헬스체크가 DB 를 포함해, DB 가 20초 넘게 흔들리면 태스크가 모두 교체되는 문제
- ai DB 엔진에 연결 타임아웃이 없는 문제
- ALB 로그 Athena 테이블
- 트레이스 샘플링 조정

앞의 둘은 이 변경의 장애 조치에서 드러났다. 기록은 heymoa 작업 폴더 `성능과-한계` 에 있고, 이슈로 만들지 않기로 했다.

## 실패와 되돌리기

- **클래스 변경은 Multi-AZ 장애 조치를 한 번 부른다.** 그동안 DB 연결이 끊긴다. 운영 녹음과 요청이 없는 때에 적용한다.
- **파라미터 그룹 교체와 `shared_preload_libraries` 는 재부팅 뒤에 적용된다.** 적용 상태가 `pending-reboot` 이면 재부팅이 한 번 더 필요하다.
- **gp3 전환은 스토리지 최적화 상태를 몇 시간 남긴다.** 그동안 다른 스토리지 변경을 받지 않는다.
- 되돌리기:
  - ALB 로그: 속성 두 개를 false 로 돌린다.
  - 파라미터: 인스턴스를 `default.postgres18` 로 되돌리고 재부팅한다.
  - 클래스: micro 로 내린다(장애 조치 한 번).
  - 버킷과 파라미터 그룹은 남겨도 비용이 거의 없다.

## 열린 질문

- [ ] 느린 쿼리 500ms 문턱이 너무 높거나 낮은지. 첫 2주 로그 양과 잡힌 문장으로 확인한다
- [ ] `max_connections` 실측값. DB 에 붙어 `SHOW max_connections` 로 확인한다(이번에는 메모리 공식으로 추정)

## 성공 기준

- [ ] `heymoa-postgres` 가 `db.t4g.small` · gp3 이고 파라미터 그룹 적용 상태가 `in-sync` 다
- [ ] 500ms 를 넘는 문장이 CloudWatch postgresql 로그에 바인드 값 없이 남는다
- [ ] ALB access·connection 로그가 5분 단위로 S3 에 쌓인다
- [ ] 로그 그룹 보존이 [현황판](docs/관측-현황판.md)의 값과 같다
- [ ] 경보 개수는 그대로다
