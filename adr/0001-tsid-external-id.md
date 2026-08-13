- 날짜: 2026-07-11 (근거: 설계 문서 파일명·문서 본문 — 이슈 번호 이전 시기)
- 상태: 유효
- 영역: contract · server
- 관련 이슈: — (번호 도입 이전)

## 요약

`User`·`Account`·`Session`의 PK가 `Long` auto-increment라 URL과 응답에 레코드 수와 생성 순서가 그대로 새어 나갔다. PK를 `String`으로 바꾸고 Hypersistence Utils의 `@Tsid`가 값을 만들게 해서 계약에서는 `VARCHAR(13)` 13자리 문자열로만 다룬다. UUID(36자·정렬 불가) 대신 TSID를 고른 이유는 시간 정렬이 되면서 13자이기 때문이다.

## 맥락
`User`·`Account`·`Session`의 PK가 `Long` auto-increment였다. 그 값을 URL과 응답에 그대로 쓰면 레코드 수와 생성 순서가 밖으로 새고, 나중에 바꾸면 계약 파괴가 된다.

## 결정
PK 타입을 nullable `String`으로 바꾸고 Hypersistence Utils의 `@Tsid`가 영속화 전에 값을 만든다. 컬럼은 `VARCHAR(13)`, 계약에서는 **13자리 문자열**로 다루고 숫자로 직렬화하지 않는다. API·application·persistence가 별도 인코딩 없이 같은 문자열을 쓴다. 내부 전용 식별자까지 바꾸지는 않는다. 공개 여부가 애매하면 API 계약을 기준으로 판단한다(YAGNI).

## 대안
- auto-increment `Long` 유지: 순서·규모 노출, 외부 계약이 내부 시퀀스에 묶임.
- UUID: 36자에 정렬 불가. TSID는 시간 정렬이 되면서 13자다.
- 내부는 숫자, 외부는 별도 인코딩(hashid류): 계층마다 변환이 생긴다.

## 감수한 것
- 내부 전용 식별자는 바꾸지 않으므로 PK 타입이 두 종류로 공존하고 새 테이블마다 "이 식별자가 밖으로 나가나"를 API 계약 기준으로 매번 판단해야 한다.
- PK가 숫자가 아니라 13자 문자열이 돼서 인덱스와 조인 키가 커진다.

## 이후
`@Tsid` + `@Column(length = 13)`가 엔티티 관례가 됐고 harness v002의 `api-contract` 규칙이 "auto increment나 순차 내부 식별자를 외부 계약에 노출하지 않는다"로 규약화했다. 이후 모든 신규 테이블(`sessions`·`workspace_invitations`·`notes` 등)이 `VARCHAR(13)` PK를 따른다.
