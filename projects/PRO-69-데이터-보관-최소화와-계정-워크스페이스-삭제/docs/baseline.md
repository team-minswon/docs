# 착수 시점 현황 (2026-10-22 기준)

> PRD: [`../prd.md`](../prd.md) · 법령: [`legal-reference.md`](legal-reference.md)

프로젝트가 끝난 뒤 같은 방법으로 다시 재서 비교하는 기준이다. 값을 고치지 않고, 끝난 뒤의 값은 새 절로 덧붙인다.

표시: **실측** = 2026-10-22 AWS CLI 읽기 명령(`AWS_PROFILE=heymoa`, 계정 110080810555)이나 공개 API로 직접 읽음. **코드** = 그날 레포를 읽음(server `dev` 4bea4df04·360381366, ai `dev` 6bc99ae22, web `origin/main`). **문서** = 레포 문서·이전 기록·사용자 확인. **미확인** = 확인하지 못함.

## 데이터별 저장 위치와 삭제

| 데이터 | 저장 위치 | 보관 | 삭제 동작 | 표시 |
|---|---|---|---|---|
| 녹음 조각(PCM) | S3 `heymoa-audio` `notes/{noteId}/sessions/…` | 무기한 | 노트 삭제 때만 아웃박스로 즉시 + 리스 만료 뒤 한 번 더 | 코드·실측(수명주기) |
| 화자 분리 합본(FLAC) | S3 `heymoa-audio` `notes/{noteId}/merged/…` | 무기한 | 같음 | 코드 |
| 공유 메일 PDF | S3 `heymoa-audio` `share-mails/{noteId}/` | 30일 수명주기 | 노트 삭제 아웃박스가 같이 지움 | 실측 |
| 전사·노트·분석 | RDS server DB | 무기한 | 노트 삭제 = 즉시 하드 삭제, FK CASCADE. 휴지통 없음 | 코드 |
| 전사 단위·임베딩·명제 색인·체크포인트 | RDS ai DB(`heymoa_ai`, 같은 인스턴스) | 무기한 | `NOTE_DELETED` 소비 + 24시간 sweep | 코드 |
| 프로젝트 단위 색인(`project_knowledge_index` 등) | ai DB | 무기한 | 삭제 경로 없음 | 코드 |
| 개인 에이전트 채팅 | server DB + ai 체크포인트 | 무기한 | 노트에 묶이지 않은 채팅은 삭제 경로 없음. ai 쪽 채팅 삭제 API 없음 | 코드 |
| 알림 | server DB | 계정 삭제까지(처리방침) | 노트를 지워도 남음 | 코드·문서 |
| 계정·워크스페이스 | server DB | 무기한 | **삭제 기능 없음**(탈퇴·워크스페이스 삭제 API 없음) | 코드 |
| 외부 도구 연동 토큰 | server DB(AES-256-GCM) | 해제 때까지 | 행 삭제만, 제공자 쪽 토큰 회수 없음 | 코드 |
| 문의·피드백 본문 | 로그 → Slack | Slack 정책 | 회수 불가 | 코드 |

노트 삭제 권한은 코드상 노트 멤버(`requireNoteMemberForDeletion`)이고, 제품 문서는 「회의 시작자 또는 ADMIN」이다.

## AWS 설정

| 대상 | 값 | 확인 방법 | 표시 |
|---|---|---|---|
| RDS `heymoa-postgres` 저장 암호화 | 켬, AWS 관리 키 `aws/rds` | `rds describe-db-instances` | 실측 |
| RDS 구성 | PG 18.4, Multi-AZ, 퍼블릭 아님, `rds.force_ssl=1` | 같음·파라미터 그룹 | 실측 |
| RDS 자동 백업 | 7일, 수동 스냅샷 없음 | `BackupRetentionPeriod` | 실측 |
| RDS 삭제 보호 | 꺼짐 | `DeletionProtection` | 실측 |
| RDS 마스터 비밀 회전 | 꺼짐(README는 「7일마다」라고 적음), 마지막 회전 08-02 | `secretsmanager describe-secret` | 실측 |
| 앱의 DB 계정 | server·ai 모두 RDS 마스터 계정 | taskdef | 코드 |
| S3 `heymoa-audio` 암호화 | SSE-S3(AES256) + 버킷 키 | `get-bucket-encryption` | 실측 |
| S3 `heymoa-audio` 전송 | 정책 `DenyInsecureTransport`(TLS 강제) | `get-bucket-policy` | 실측 |
| S3 `heymoa-audio` 노출 | 퍼블릭 차단 4개 켬, ACL 끔, 태스크 역할만 Put/Get/Delete/List | `get-public-access-block` 등 | 실측 |
| S3 `heymoa-audio` 버전 관리 | 꺼짐 | `get-bucket-versioning` | 실측 |
| S3 `heymoa-audio` 수명주기 | `share-mails/` 30일 규칙 하나. 음성·미완료 멀티파트 규칙 없음 | `get-bucket-lifecycle-configuration` | 실측 |
| 화자 분리 전달 | pyannote에 1시간짜리 presigned URL | 코드 | 코드 |
| S3 `heymoa-prod-benchmarks` | 버전 관리 + 버전 삭제 거부 정책, SSO 역할만. 내용은 런칭 전 팀 회의(사용자 확인) | `get-bucket-policy` | 실측·문서 |
| CloudWatch 앱 로그 | `/ecs/heymoa-server`·`/ecs/heymoa-ai` 30일, Container Insights 30일 | `logs describe-log-groups`(2026-10-22) | 실측 |
| RDS 로그 | `/aws/rds/instance/heymoa-postgres/postgresql` 90일, 바인드 값 안 남김 | 같음(2026-10-22) | 실측 |
| Valkey 로그 | engine-log·slow-log 90일 | `logs describe-log-groups`(2026-10-22) | 실측 |
| Valkey `heymoa-valkey` | 저장·전송 암호화 켬, AUTH 토큰 하나, 스냅샷 0 | `elasticache describe-*` | 실측 |
| Grafana Cloud | 약 14일, 일본 리전 | 이전 기록 | 문서 |
| CloudTrail | trail 없음(기본 90일 이벤트 기록만) | `cloudtrail describe-trails` = [] | 실측 |
| GuardDuty·Config·Security Hub | 꺼짐 | `guardduty list-detectors` = [] | 실측 |
| `/internal/**` | ALB 443 리스너 기본 규칙 하나가 전부 전달, WAF 없음. 정적 토큰 하나로 인증 | `elbv2 describe-rules`, `wafv2 list-web-acls` = [] | 실측·코드 |
| ECS Exec | 두 서비스 모두 꺼짐 | `ecs describe-services` | 실측 |
| 인프라 코드(IaC) | 없음, README의 CLI 절차 | 레포 검색 | 코드 |

## 외부 사업자

출처 URL은 [`integration.md`](integration.md)에 있다. 모두 2026-10-22 공개 문서 기준이다.

| 사업자 | 받는 것 | 보관 | 학습(기본) | 처리 국가 | 우리 설정 |
|---|---|---|---|---|---|
| Soniox | 실시간 음성, 참석자 이름·안건·용어 | 실시간은 저장 안 함, 메타데이터 기간 공개 안 됨 | 안 함 | 미국 등(지역 고정 미적용) | 기본 도메인 |
| pyannote.ai | 회의 뒤 합본 | 입력 사본 없음, 결과 24시간 | 안 함 | **EU**(사용자 확인) | presigned URL 1시간 |
| OpenRouter | 전사·노트·질문·임베딩 입력, 검색어 | 프롬프트 기본 저장 안 함, 메타데이터 기간 공개 안 됨 | 안 함 | 미국 | 요청에 `zdr` 없음(코드). 계정 설정 대신 요청 파라미터(`zdr`·`data_collection: "deny"`)로 처리하기로 함 |
| └ OpenAI(1차 경로) | 같음 | 남용 감시 최대 30일, ZDR 목록에 없음 | 안 함 | 미국 | `store=False` |
| └ Azure | 같음 | ZDR 목록에 있음 | 안 함 | 배포 지역 | 지역 고정 안 함 |
| └ TypeSafe(Jev) | 전사 + 명제 판정 | 기간 공개 안 됨, ZDR 목록에 있음 | 안 함 | 미국 | 허용 목록 밖 경로, 처리방침에 없음 |
| └ 웹 검색(Exa 대체) | 모델이 만든 검색어 | 공개 안 됨 | **Exa는 학습·개선에 사용** | 미국 | 엔진 미고정 |
| AWS | 전부 | 우리 설정(위 표) | 안 함 | 한국(서울) | — |
| Vercel | 웹 요청 | 런타임 로그 1시간(Hobby) | 학습 옵트아웃 미확인 | 미국(`iad1` 기본) | 미확인 |
| Grafana Cloud | 로그·지표·트레이스 | 14일(Free) | 언급 없음 | 일본 | — |
| PostHog | 화면 이벤트(autocapture·녹화 끔) | 1년, 줄일 수 없음 | **기본 사용(옵트아웃 필요)** | 미국(US 프로젝트, 사용자 확인) | AI 학습(데이터 사용) 옵션 끔(2026-10-22 사용자 확인) |
| GA4 | 페이지뷰·전환 | 이벤트·사용자 데이터 2개월, 「새 활동 시 사용자 데이터 재설정」 끔 | 공유 설정에 따름 | 미공개 | 보관 값 사용자 확인(2026-10-22) |
| Slack | 문의·피드백 본문 | 무료 90일/1년 | 비생성형 ML 기본 포함 | 미국 등 | 미확인 |

## 처리방침과 실제가 어긋난 곳

| 처리방침(heymoa-web `messages/ko/legal.json`) | 실제 | 표시 |
|---|---|---|
| 「계정 삭제가 처리되면 지체 없이 파기」(6조) | 계정 삭제 기능이 없다 | 코드 |
| 보유 기간 「서비스 제공에 필요한 기간」 | 숫자 없음. 음성은 사실상 무기한 | 코드 |
| 백업 「운영 주기에 따라 차례로 제거」 | RDS 7일 | 실측 |
| 수탁 표의 OpenRouter 행 「OpenAI·Microsoft Azure」 | 전사가 TypeSafe(Jev)로도 간다. OpenRouter → 모델 사업자는 재위탁인데 표시 없음 | 코드 |
| 국외 이전 국가·연락처·보유 기간 | PostHog 외 대부분 빈칸, 「그 사업자의 정책에 따라」 | 문서 |
| 「일반 낱말로 된 검색어만 검색 사업자에게」 | 검색어는 모델이 만들고 거르는 장치가 없다 | 코드 |
| AI 학습 사용 여부 | 문장이 없다 | 문서 |
| 개인정보 보호책임자 | 없다 | 문서 |
| 도움말 「분석이 끝난 회의는 삭제할 수 없어요」(`content/help/situations/data-privacy.md`) | 코드는 지운다 | 코드 |
| 서버 README 「awslogs 안 붙였다」, 「음성 수명주기 없다(보류)」, 「비밀 7일 회전」 | awslogs 있음, 수명주기 없음은 맞음, 회전 꺼짐 | 실측 |

## 알려진 제약(인지만)

- AWS 루트 계정 MFA 꺼짐(`AccountMFAEnabled=0`). 샌드박스 계정이라 이 프로젝트에서 걸 수 없다(사용자 확인).
- IAM 사용자 `kiro-user`: `AdministratorAccess` + 활성 장기 키 + MFA 없음. 지금 지울 수 없고 약 2개월 뒤 사라진다(사용자 확인).
