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

---

## Linear 원문 보존 (2026-10-22)

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1113/회의록-메일-공유-계약-pdf-검증-ses-첨부-발송-발송-제한)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

멘토 피드백(2026-10-15)은 워크스페이스 밖 사람에게 회의록을 메일로 보내는 것입니다. web이 만든 회의록 PDF(<issue id="58621ce4-00dc-492c-85d1-ee86aa48af9c" href="https://linear.app/minswon/issue/APP-1111/회의록-pdf-내보내기와-요약타임라인녹취록-전체-복사">APP-1111</issue>)를 사용자가 고른 주소(외부 포함)로 보내는 서버 쪽과 그 계약입니다.

메일 기반은 이미 있습니다. `EmailSendPort`·`SesEmailSender`(SESv2), Thymeleaf 메일 틀, outbox와 수신자별 커밋·재시도·DLQ(`NoteResultMailConsumer`)를 그대로 씁니다. 다만 지금 회의 결과 메일(`NOTE_RESULT`)은 에이전트 전용 `/internal` 경로이고 **워크스페이스 멤버 userId로만** 보내며, 발송이 SES 단순 형식이라 **첨부를 못 붙입니다.**

## 하는 것

- [ ] 계약: 사용자 경로 `POST /v1/notes/{noteId}/share-mails` (multipart) — `file`(application/pdf), `recipients`(이메일 주소 목록), `message`(선택), `include`(붙임 종류, 기록용). 응답 `202 { mailId }`. 제한값(받는 사람 수·파일 크기·메시지 길이·시간당 발송 횟수)과 오류 코드(받는 사람 초과·주소 형식·PDF 아님·파일 큼·빈도 초과·접근 권한 없음)를 이름과 숫자로 정합니다
- [ ] 권한: 그 노트를 볼 수 있는 워크스페이스 멤버만 보냅니다
- [ ] 업로드 검증: 파일 앞부분이 `%PDF-`인지, 크기 상한, 받는 사람 수·주소 형식, `message` 길이. 파일 이름과 Content-Type은 서버가 정합니다
- [ ] PDF를 S3에 보관하고 해시·요청자·수신자 수를 발송 기록으로 남깁니다. 큐 봉투에는 식별자만 싣습니다(claim-check)
- [ ] `SesEmailSender`를 첨부가 가능한 발송으로 넓힙니다(MIME 원문 또는 SDK가 지원하면 단순 형식 첨부). 기존 메일 종류는 그대로 동작합니다
- [ ] 새 메일 종류의 틀: 보낸 사람 표시 `<요청자 이름> (HeyMoa)`, 회신 주소 요청자, 본문은 서버 템플릿(요청자 메시지·회의명·일시·첨부 안내). 메시지는 이스케이프합니다
- [ ] 사용자·워크스페이스별 시간당 발송 제한
- [ ] 계약을 docs `origin/main`에 반영해 web이 `openapi3.yml` 미러로 가져갈 수 있게 합니다

## 안 하는 것

* PDF 생성(web이 만듭니다, <issue id="58621ce4-00dc-492c-85d1-ee86aa48af9c" href="https://linear.app/minswon/issue/APP-1111/회의록-pdf-내보내기와-요약타임라인녹취록-전체-복사">APP-1111</issue>). 서버 PDF 생성(Gotenberg)은 하지 않습니다
* 회의 결과 메일(`NOTE_RESULT`) 경로·정책 변경

## 완료 기준

- [ ] PDF가 아닌 파일, 상한을 넘는 파일·수신자, 권한 없는 노트가 계약의 오류 코드로 거절되는 것을 테스트가 지킵니다
- [ ] 첨부가 붙은 메일이 실제 SES로 나가고(개발 환경 인증 주소), 수신 메일에서 PDF가 열립니다
- [ ] 한 수신자 실패가 다른 수신자 발송을 막지 않고, 재배달이 같은 사람에게 두 번 보내지 않습니다
- [ ] 로그에 수신자 주소·메시지 원문이 남지 않습니다
- [ ] 계약이 docs `origin/main`에 있습니다

## 위험과 열린 질문

* **외부 주소 허용**은 정책 변경입니다. 지금 메일은 멤버에게만 갑니다. 사용자가 올린 파일을 우리 도메인으로 보내는 통로가 되지 않도록 제한값과 발송 기록을 함께 정합니다
* 운영 SES가 sandbox를 벗어났는지 확인합니다(`SesEmailSender` 주석에 프로덕션 액세스 신청 필요라고 남아 있음)

---

* 선행: 없음
* 후속: <issue id="a3a2324f-dbd5-4954-a1ad-08380a03628c" href="https://linear.app/minswon/issue/APP-1114/회의록-이메일-보내기-받는-사람-입력-붙임-선택-pdf-첨부-발송">APP-1114</issue> 회의록 이메일 보내기 (web)
```

### Linear 댓글 원문

#### 댓글 6382bb82-47b3-48a8-a332-bcf77dba29cd

```json
{
  "id": "6382bb82-47b3-48a8-a332-bcf77dba29cd",
  "attachments": [],
  "createdAt": "2026-10-16T05:09:51.123Z",
  "updatedAt": "2026-10-16T05:09:51.099Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
⑤ 병합 완료 보고입니다.

- server: heymoa-server#460 을 dev 에 squash 병합했습니다(`748353b`).
- docs: team-minswon/docs#220 을 main 에 병합했습니다(`0cf392e`). spec 과 server 계약 미러를 함께 올렸습니다. 미러는 124경로, 148 operation, 160 schema 입니다.

**최종 범위(최소 구현으로 축소)**
- `POST /v1/notes/{noteId}/share-mails`: PDF 를 첨부해 받는 사람마다 발송하고 `202 { mailId }` 를 돌려줍니다.
- `GET /v1/notes/{noteId}/share-mails/{mailId}`: 받는 사람별 `status`(PENDING·SENT·FAILED)와 `completed` 를 돌려줍니다. 보낸 사람 본인만 볼 수 있습니다.
- 상태는 SES 발송 응답만으로 정합니다. SES 이벤트 연결(SNS)과 목록 API 는 넣지 않았습니다. 그래서 `SENT` 는 SES 가 받았다는 뜻이고, 반송 여부는 알 수 없습니다.
- 앞서 ③ 에 적은 이벤트 기반 판정은 이 축소로 대체되었습니다. 이미 적용된 마이그레이션은 고치지 않고, 새 마이그레이션 `V20261016_1350` 으로 상태 값을 접었습니다.
- web(APP-1114)과 화면 계약을 합의했습니다: 「보내는 중」·「보냄」·「보내지 못함」, 2초 간격 폴링을 30초에 멈춤, FAILED 주소만 다시 채워 보내기.

**운영에서 켜기 전에 남은 일**
- S3 `heymoa-audio` 의 `share-mails/` 에 30일 만료 규칙 걸기(`deploy/app/README.md`)
- 운영 SES 가 sandbox 를 벗어났는지 확인하기
- 배포 뒤 실제 발송 확인: 첨부가 열리는지, 한글 파일명과 보낸 사람 이름이 맞게 보이는지, 상태가 `SENT` 로 바뀌는지
```

#### 댓글 a7cd9959-d812-49e6-b792-93df7208edbe

```json
{
  "id": "a7cd9959-d812-49e6-b792-93df7208edbe",
  "attachments": [],
  "createdAt": "2026-10-15T16:52:25.732Z",
  "updatedAt": "2026-10-15T16:52:25.656Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
설계와 다르게 간 것을 하나 더 남깁니다. 발송 결과를 받는 사람마다 판정하는 부분입니다.

**무엇이 달라졌나**
- SES 응답 200은 "SES가 받았다"는 뜻이지 "전달됐다"는 뜻이 아닙니다. 그래서 받는 사람마다 상태(`status`)를 두고, 최종 결과는 SES 이벤트로 정합니다. 이벤트 경로는 구성 세트 → SNS → SQS `heymoa-mail-events`입니다.
- 발송 때 구성 세트와 태그(`heymoa_kind`·`mail_id`·`recipient_id`)를 붙입니다. 이벤트가 오면 태그로 받는 사람 행을 찾고, 태그가 없으면 MessageId로 찾습니다.
- 이벤트는 순서 없이 여러 번 올 수 있어 상태는 앞으로만 옮깁니다. 늦게 온 지연 이벤트가 이미 전달됨인 상태를 되돌리지 못합니다.
- SES가 받는 사람 탓으로 거절하면(`MessageRejected`·`BadRequest`) 다시 보내지 않고 바로 `FAILED`로 끝냅니다. 스로틀링과 5xx는 지금처럼 큐가 다시 보냅니다.
- 새 API 둘을 더했습니다. 보낸 사람 본인만 봅니다.
  - `GET /v1/notes/{noteId}/share-mails/{mailId}`
  - 노트별 목록 `GET /v1/notes/{noteId}/share-mails` (최근 20통)
- 응답 모양은 web(APP-1114) 세션과 합의했습니다.
  - 전체: `completed`(모든 받는 사람의 결과가 정해짐)
  - 받는 사람마다: `outcome`(`IN_PROGRESS`·`DELIVERED`·`FAILED`), 세부 `status`, 실패면 `failure { code, retryable }`
- 스팸 신고는 실제로 도착했으므로 `DELIVERED`로 둡니다. 다시 보내기를 권하지 않기 위해서입니다. 다음 발송은 SES 계정 차단 목록이 `SUPPRESSED`로 막습니다.

**왜 바꿨나**
- 계정 차단 목록에 있는 주소도 200을 받고 실제로는 나가지 않습니다. 200만 보고는 성공을 판정할 수 없습니다.
- 오픈소스를 비교해 봤습니다(Keila·Postal·listmonk·Laravel·django-ses). 받는 사람 한 명에 한 통을 보내고, 동기 응답은 접수 기록으로만 쓰고, 최종 결과는 비동기 이벤트로 받는 구조가 표준입니다. 우리 발송 구조는 이미 같았고, 빠져 있던 것은 결과 판정뿐이었습니다.

**알려진 한계**
- 접수 응답이 타임아웃으로 사라지고, `Send` 이벤트보다 재배달이 먼저 오면 같은 사람에게 한 번 더 나갈 수 있습니다.
- 운영에서 이벤트 연결(구성 세트·SNS·SQS·IAM)을 켜기 전에는 상태가 `ACCEPTED`에서 움직이지 않습니다. 화면은 2분 뒤 폴링을 멈춥니다.
  - 켜는 절차: 서버 `deploy/app/README.md`
  - 큐를 만들기 전에 리스너 플래그를 켜면 앱이 뜨지 않습니다.

spec: docs `docs/app-1113/note-share-mail` @ `c6ee374` (로컬, push 전)
서버: `feature/app-1113/note-share-mail` @ `ecd51dba`
```

#### 댓글 57e38ee6-26ed-4ef5-9534-7da2a043786b

```json
{
  "id": "57e38ee6-26ed-4ef5-9534-7da2a043786b",
  "attachments": [],
  "createdAt": "2026-10-15T14:34:50.985Z",
  "updatedAt": "2026-10-15T14:34:58.637Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
설계와 다르게 간 것이 있어 남깁니다. 발송 빈도 상한입니다.

**무엇이 달라졌나**
- 요청자별 상한을 **시간당 10회 → 30회**로 올렸습니다(사용자 결정).
- 세는 곳을 DB에서 **Valkey**로 옮겼습니다. 1시간 칸마다 키(`heymoa:user:{userId}:share-mails:{칸}`)를 따로 두고 `INCR` 한 번으로 셉니다. DB 잠금도 Lua도 없습니다.
- 넘으면 그대로 `SHARE_MAIL_RATE_LIMITED`(429)이고, 계약 모양은 바뀌지 않았습니다.

**왜 바꿨나**
- 처음 구현은 DB에서 잠금 없이 개수를 셌습니다. 그래서 10MB를 업로드하는 동안 동시에 들어온 요청이 모두 같은 옛 개수를 보고 통과해, 상한이 통째로 뚫렸습니다(보안 리뷰 지적).
- 요청자별 advisory lock으로 막는 안도 만들어 봤지만, 잠금을 쥐는 비용 없이 원자적으로 셀 수 있는 Valkey 카운터를 골랐습니다.
- 회의록당 받는 사람 누계(30명) 한도도 검토했지만 넣지 않았습니다.

**알려진 한계**
- 칸 경계를 끼면 짧은 사이에 최대 두 배(60건)까지 나갈 수 있습니다.
- 실패한 시도도 횟수에 들어갑니다.

spec 수정: docs `docs/app-1113/note-share-mail` @ `e7eb3b3`(로컬 커밋, push 전)
서버: `feature/app-1113/note-share-mail` @ `fb9c9535`
```

#### 댓글 208a2d9a-9423-4eb9-b40d-1faafb9a1ef9

```json
{
  "id": "208a2d9a-9423-4eb9-b40d-1faafb9a1ef9",
  "attachments": [],
  "createdAt": "2026-10-15T12:11:03.525Z",
  "updatedAt": "2026-10-15T12:11:03.486Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
착수했습니다. 브랜치 `feature/app-1113/note-share-mail` (`.worktrees/app-1113`, origin/dev 기준). spec은 docs `docs/app-1113/note-share-mail` @ `f35d8c3`

1. AWS SDK 버전에서 SESv2 단순 형식 첨부가 되는지 보고, 안 되면 MIME 원문으로 `SesEmailSender`를 넓힙니다. 기존 메일 종류는 형식을 바꾸지 않습니다
2. 공유 메일 도메인(제한 상수·발송 기록·수신자 행)과 S3 보관을 만듭니다
3. `POST /v1/notes/{noteId}/share-mails` 검증(PDF 머리·크기·수신자·빈도·권한)과 outbox 발송 소비자를 `NoteResultMailConsumer` 모양으로 둡니다
4. `./gradlew clean openapi3`로 계약을 다시 만들고 `spotlessCheck build`로 확인합니다
```

#### 댓글 c2c5180c-60c7-4e02-8d74-3f3cdd5e4d1c

```json
{
  "id": "c2c5180c-60c7-4e02-8d74-3f3cdd5e4d1c",
  "attachments": [],
  "createdAt": "2026-10-15T12:09:29.114Z",
  "updatedAt": "2026-10-15T12:09:29.084Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
설계 확정했습니다. spec: docs `projects/_미분류/APP-1113/spec.md` (브랜치 `docs/app-1113/note-share-mail` @ `f35d8c3`, 검토용 계약 제안 `docs/openapi.yaml`)

**정한 것**
- PDF는 web이 만들고(APP-1111) 서버는 검증해 첨부로 보냅니다. 경로는 `POST /v1/notes/{noteId}/share-mails` (multipart), 응답 `202 { mailId }`
- 외부 주소를 허용합니다. 대신 한 번에 10명, 파일 10MB, 요청자당 시간당 10회로 제한하고 발송 기록(해시·요청자·수신자 수)을 남깁니다
- 메일 본문은 짧은 안내(보낸 사람 메시지·회의명·일시)이고 회의록은 PDF 첨부로만 갑니다
- PDF는 S3에 두고 30일 뒤 지웁니다. 기록 행은 남깁니다
- 발송은 기존 outbox와 수신자별 커밋 모양을 그대로 씁니다. `SesEmailSender`를 첨부가 가능하게 넓히고 기존 메일 종류는 형식을 바꾸지 않습니다

**일부러 안 한 것**
- 서버 PDF 생성(Gotenberg), 본문에 회의록 요약 싣기, 회의 결과 메일 정책 변경

**열린 질문**
- 운영 SES sandbox 여부, SDK의 단순 형식 첨부 지원 여부, react-pdf 3시간 회의 PDF가 10MB 안에 드는지(APP-1111 실측)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1113",
  "uuid": "3c710c73-0ceb-4036-9718-9746058f2183",
  "title": "회의록 메일 공유 — 계약 · PDF 검증 · SES 첨부 발송 · 발송 제한",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1113/회의록-메일-공유-계약-pdf-검증-ses-첨부-발송-발송-제한",
  "gitBranchName": "feature/app-1113-회의록-메일-공유-계약-pdf-검증-ses-첨부-발송-발송",
  "createdAt": "2026-10-15T11:51:57.629Z",
  "updatedAt": "2026-10-16T06:53:07.731Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T05:09:32.031Z",
  "startedAt": "2026-10-15T12:09:55.715Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Feature"
  ],
  "attachments": [
    {
      "id": "1a2d2293-ab44-409c-bcf9-95ac78dd548a",
      "title": "[APP-1113] share-mails/ 30일 만료 규칙 적용 기록",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/463"
    },
    {
      "id": "d6a44116-0260-4ac4-afbd-c64e7b8d699c",
      "title": "[APP-1113] 회의록 메일 공유 설계와 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/220"
    },
    {
      "id": "6f83eb77-89b9-45f1-abf9-0cdcfe1d80e2",
      "title": "[APP-1113] 회의록 메일 공유 — PDF 첨부 발송과 받는 사람별 발송 상태",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/460"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-15T11:51:57.629Z",
      "endedAt": "2026-10-15T11:59:19.550Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-15T11:59:19.550Z",
      "endedAt": "2026-10-15T12:09:55.733Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T12:09:55.733Z",
      "endedAt": "2026-10-16T05:09:32.055Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T05:09:32.055Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1111",
        "title": "회의록 PDF 내보내기와 요약·타임라인·녹취록 전체 복사"
      },
      {
        "id": "APP-1120",
        "title": "회의록 이메일 보내기를 운영에서 켠다"
      },
      {
        "id": "APP-1114",
        "title": "회의록 이메일 보내기 — 받는 사람 입력 · 붙임 선택 · PDF 첨부 발송"
      }
    ],
    "duplicateOf": null
  }
}
```
