# 회의록 메일 공유

> 사용자가 web에서 만든 회의록 PDF를 첨부해, 직접 고른 주소(워크스페이스 밖 포함)로 메일을 보낼 수 있게 된다.

- 이슈: [APP-1113](https://linear.app/minswon/issue/APP-1113) — 짝 이슈 [APP-1111](https://linear.app/minswon/issue/APP-1111)(web PDF) · [APP-1114](https://linear.app/minswon/issue/APP-1114)(web 메일 화면)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server · heymoa-web
- 계약 변경: `contracts/specs/openapi3-server.yml` 에 `POST /v1/notes/{noteId}/share-mails` 추가 — 검토용 제안은 [docs/openapi.yaml](docs/openapi.yaml)
- 근거 계약·ADR: `contracts/common-conventions.md` §5 오류(`AppResponse` 봉투, 사용자 문구는 서버 소유) · `contracts/server-web.md`
- 읽은 문서: docs `origin/main @ e385e1b`

## 문제

- 워크스페이스 밖 사람과 회의 내용을 나눌 방법이 초대뿐이다. 멘토 피드백에서 "메일이나 PDF로 공유"가 요청됐다.
- 서버에는 메일 기반이 있다. `EmailSendPort`·`SesEmailSender`(SESv2), Thymeleaf 메일 틀, outbox 발송과 수신자별 커밋·재시도·DLQ(`NoteResultMailConsumer`).
- 그러나 지금 사용자 메일은 회의 결과 메일(`MailKind.NOTE_RESULT`) 하나이고, 에이전트 전용 `/internal/v1/notes/{noteId}/result-mails` 로만 들어오며 **워크스페이스 멤버 userId 로만** 보낸다(`SendNoteResultMailRequest` 주석).
- `SesEmailSender` 는 SES 단순 형식(제목·본문)만 써서 **첨부를 붙일 수 없다.**
- 운영 SES 가 sandbox 를 벗어났는지 확인되지 않았다(`SesEmailSender` 주석에 프로덕션 액세스 신청 필요라고 남아 있음).

## 설계

```mermaid
sequenceDiagram
  participant W as web
  participant A as server API
  participant S3
  participant Q as outbox
  participant C as 발송 소비자
  participant SES
  W->>W: 회의록 PDF 생성 (APP-1111)
  W->>A: POST /v1/notes/{noteId}/share-mails (multipart)
  A->>A: 권한·형식·크기·수신자·빈도 검증
  A->>S3: PDF 보관 (해시 기록)
  A->>Q: 발송 요청 (식별자만)
  A-->>W: 202 { mailId }
  Q->>C: 봉투
  C->>S3: PDF 읽기
  C->>SES: 수신자별 MIME 발송 (PDF 첨부)
```

**PDF는 web이 만들고 서버는 검증해 보낸다.** 화자 이름·타임라인 구분·시각 표기 규칙이 web에만 있어 서버가 다시 만들면 두 벌이 된다.

**경로와 입력.** `POST /v1/notes/{noteId}/share-mails`, `multipart/form-data`. 부분은 `file`(PDF), `recipients`(주소 목록), `message`(선택, 보낸 사람이 남기는 말), `include`(붙임 종류, 기록용). 응답은 `202` 와 `mailId`. 실패는 `AppResponse` 봉투이고 문구는 서버가 정한다. 필드·코드 이름은 [docs/openapi.yaml](docs/openapi.yaml) 제안을 따른다.

**권한.** 그 노트를 열람할 수 있는 워크스페이스 멤버만 보낸다. 노트 열람 판정은 기존 노트 조회와 같은 판정을 쓴다.

**수신자 정책 — 외부 주소를 허용한다.** 회의 결과 메일과 달리 이메일 주소를 직접 받는다. 사용자가 올린 파일을 우리 도메인으로 보내는 통로가 되지 않게 아래 제한을 함께 둔다. 값은 사용자가 확정했고, 정의는 서버의 공유 메일 도메인 상수가 소유한다.

| 제한 | 확정값 | 정의 위치(구현 시 생성) |
|---|---|---|
| 한 번에 받는 사람 | 10명 | 공유 메일 도메인 상수 |
| 파일 크기 | 10MB | 같은 곳. web(APP-1111) 실측 뒤 조정 |
| 요청자별 발송 횟수 | 시간당 30회 — 1시간 칸마다 Valkey `INCR` 로 센다. 잠금이 없고, 칸 경계를 끼면 짧은 사이에 최대 두 배까지 나간다. 실패한 시도도 센다 | 같은 곳 |
| `message` 길이 | 구현 시 정하고 코드 심볼이 소유 | 같은 곳 |

**검증.** 파일 앞부분이 `%PDF-` 인지 본다. Content-Type 과 첨부 파일 이름은 서버가 정한다(클라이언트 파일 이름을 쓰지 않는다). 주소는 형식만 보고 중복을 합친다.

**보관과 추적.** PDF 를 S3 에 두고 해시·요청자·노트·수신자 수·`include` 를 발송 기록으로 남긴다. **PDF 는 30일 뒤 지운다**(사용자 확정, S3 수명 주기). 기록 행은 남는다. 로그에는 수신자 주소와 메시지 원문을 넣지 않는다(기존 발송 로그 규칙과 같다).

**발송.** 기존 outbox 를 쓴다. 봉투에는 `mailId` 만 싣고 소비자가 행과 S3 를 다시 읽는다(claim-check). 수신자마다 따로 보내고 따로 커밋해, 한 명 실패가 나머지를 막지 않고 재배달이 같은 사람에게 두 번 보내지 않는다 — `NoteResultMailConsumer` 와 같은 모양이다.

**첨부.** `SesEmailSender` 를 첨부를 실을 수 있게 넓힌다. 첨부가 없는 기존 메일 종류는 지금 형식 그대로 나간다. MIME 원문으로 짤지, 쓰는 SDK 버전의 단순 형식 첨부를 쓸지는 plan 에서 SDK 를 열어 정한다.

**발송 상태 — SES 발송 응답만으로 정한다(최소 구현).** 받는 사람마다 `PENDING` → `SENT`(SES 가 받음) 또는 `FAILED` 로 둔다. 스로틀링·5xx 는 큐가 다시 보내 `PENDING` 에 머문다. 받는 사람 탓의 거절(`MessageRejected`·`BadRequest`)과 첨부 PDF 만료는 다시 보내지 않고 `FAILED` 로 끝낸다. `SENT` 는 전달됐다는 뜻이 아니다 — 없는 주소로 반송되거나 계정 차단 목록에 있는 주소도 `SENT` 로 남는다. 반송까지 가르려면 SES 이벤트 연결(구성 세트 → SNS → SQS)이 필요한데, 새 AWS 서비스(SNS)와 큐·리스너가 늘어 이번에는 넣지 않는다(사용자 확정).

**화면 계약.** 보낸 사람 본인만 `GET /v1/notes/{noteId}/share-mails/{mailId}` 로 본다. 응답은 `{ mailId, requestedAt, completed, recipients[{ email, status }] }` 이고 받는 사람은 입력 순서다. `completed` 는 `PENDING` 이 없다는 뜻이다. 상태는 보통 몇 초 안에 정해지므로 화면은 짧게 다시 묻고 `completed` 면 멈춘다. 목록 API 는 두지 않는다.

**메일 겉모양.** 새 메일 종류를 하나 더한다. 보낸 사람 표시는 `<요청자 이름> (HeyMoa)`, 회신 주소는 요청자다. 본문은 짧은 안내다 — 보낸 사람 메시지, 회의명, 일시, "첨부한 회의록을 확인하세요". **본문에 회의록 내용을 싣지 않는다**(사용자 확정). 메시지는 틀이 이스케이프한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 서버가 PDF 생성(Gotenberg 사이드카) | 운영 컨테이너가 하나 늘고 SSRF 차단 설정 책임이 생긴다(2026 CVE 다수). 화자·타임라인 규칙을 서버에 다시 구현해야 한다 |
| 서버가 HTML 템플릿으로 PDF(OpenHTMLtoPDF 등) | CSS 지원이 낮아 양식을 다시 짜야 하고, 위와 같은 규칙 중복이 남는다 |
| 메일 본문에 회의록, 첨부 없음 | 첨부 위험은 없지만 받는 사람이 정형 문서를 받지 못한다. 사용자가 PDF 첨부를 원했다 |
| `mailto:` 로 메일 앱 열기 | 첨부를 붙일 수 없다 |
| 멤버·참석자에게만 발송 | 멘토 요청(바깥 사람과 공유)을 채우지 못한다 |
| S3 사전 서명 URL 로 업로드 후 발송 요청 | 파일이 10MB 이하라 한 요청으로 충분하다. 두 단계로 나누면 올리고 안 보낸 파일 정리가 생긴다 |

## 범위 밖

- PDF 생성 — APP-1111(web)
- 메일 보내기 화면 — APP-1114(web)
- 회의 결과 메일(`NOTE_RESULT`) 경로·정책 변경
- 본문에 회의록 요약 싣기 — 쓰다 보니 필요하면 별도 이슈
- 후속 조치의 담당·기한 추출 — ai·server 계약 변경이 필요한 별도 일

## 실패와 되돌리기

- **남용(피싱 PDF 발송).** 감지: 발송 기록(요청자·해시·수신자 수)과 빈도 제한 초과 지표. 대응: 해당 요청자 차단과 기록 조회. 이미 나간 메일은 회수할 수 없다 — 이것이 못 되돌리는 지점이다. 수용 근거: 로그인한 멤버만 보낼 수 있고, 수신자·빈도를 제한하며, 보낸 사람이 요청자로 표시돼 출처가 드러난다(사용자 확정).
- **SES 실패·거절.** 감지: 기존 발송 로그와 메일 지표, DLQ. 대응: 재배달. 수신자별 커밋이라 중복 발송은 없다. 받는 사람 탓의 거절은 재배달하지 않고 `FAILED` 로 남는다. DLQ 로 간 받는 사람은 `PENDING` 에 남는다.
- **sandbox 상태로 운영 배포.** 증상: 외부 수신자에게 안 감. 감지: 배포 전 확인(열린 질문). 대응: 프로덕션 액세스 신청.
- **기존 메일 회귀.** `SesEmailSender` 변경이 초대·회의 결과 메일을 깨뜨릴 수 있다. 감지: 기존 메일 종류 테스트. 되돌리기: 발송 경로 변경만 되돌리면 된다(데이터 변경 없음).
- **배포 순서.** 계약 추가만 있고 기존 경로를 바꾸지 않아 깨지는 쪽이 없다. web(APP-1114)은 목으로 먼저 나가도 되지만, 서버가 배포되기 전에는 메뉴 항목을 운영에서 열지 않는다.

## 열린 질문

- [ ] 운영 SES 가 sandbox 를 벗어났나 — SES 콘솔·`GetAccount` 로 확인
- [ ] 쓰는 AWS SDK 버전이 SESv2 단순 형식 첨부를 지원하나 — plan 에서 SDK 확인. 아니면 MIME 원문
- [ ] web(react-pdf)로 만든 3시간 회의 PDF 가 10MB 안에 드나 — APP-1111 실측

## 성공 기준

- [ ] PDF 가 아닌 파일, 10MB 초과, 11명 이상, 형식이 틀린 주소, 열람 권한 없는 노트, 한 시간 칸의 31번째 요청이 각각 계약의 오류 코드로 거절된다(테스트)
- [ ] 개발 환경에서 인증된 주소로 보낸 메일에 PDF 가 첨부돼 열린다
- [ ] 수신자 한 명의 발송 실패가 나머지 발송을 막지 않고, 같은 봉투 재배달이 이미 보낸 수신자에게 다시 보내지 않는다(테스트)
- [ ] 발송 로그에 수신자 주소와 메시지 원문이 없다
- [ ] 초대 메일과 회의 결과 메일이 변경 전과 같은 형식으로 나간다(기존 테스트 통과)
- [ ] 받는 사람 탓의 거절과 PDF 만료는 `FAILED` 로 끝나고 재배달에도 다시 나가지 않는다(테스트)
- [ ] 개발 환경에서 보낸 메일의 상태가 `PENDING` → `SENT` 로 바뀐다
