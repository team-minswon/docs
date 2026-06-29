# Copyleaks API 원본 참고 자료 링크 목록 (raw-references.md)

이 문서는 Copyleaks API 통합을 위해 참고한 공식 기술 문서의 원본 링크 및 주요 내용 요약 목록입니다.

---

## 1. API 개요 (Overview)
- **링크**: https://docs.copyleaks.com/using-the-apis/overview.md
- **핵심 내용**: 
  - HTTPS 기반 RESTful JSON 통신 방식 개요
  - 텍스트 제출, 파일 Base64 인코딩 제출, URL 크롤링 제출 방식 소개
  - `"sandbox": true` 옵션을 이용한 크레딧 미소모 모드(Mock 응답 테스트) 지원 설명

## 2. 인증 및 토큰 교환 (Authentication)
- **링크**: https://docs.copyleaks.com/using-the-apis/authentication.md
- **핵심 내용**:
  - API Key와 이메일을 조합하여 48시간 수명의 JWT Access Token을 발급받는 2단계 인증 모델
  - Access Token의 애플리케이션 레벨 캐싱 및 재사용 가이드
  - 로그인 엔드포인트의 남용을 제한하는 엄격한 Rate Limit(15분당 12회) 안내

## 3. 호출 속도 및 처리 한도 (Rate Limits)
- **링크**: https://docs.copyleaks.com/using-the-apis/rate-limits.md
- **핵심 내용**:
  - 계정당 기본 초당 10회(10 requests per second) 속도 제한
  - 특정 고부하 엔드포인트(로그인, 리포트 다운로드, AI 탐지) 전용 요율 제한 정보
  - 429 Too Many Requests 발생 시 클라이언트 측에서 지수 백오프(Exponential Backoff)를 적용하여 처리하는 방법

## 4. 비동기 결과 알림 (Webhooks)
- **링크**: https://docs.copyleaks.com/using-the-apis/webhooks.md
- **핵심 내용**:
  - 폴링(Polling) 방식을 대체하는 비동기 웹훅 푸시 구조 설명
  - `{STATUS}` 토큰을 통한 URL 동적 치환 및 분기 수신 설계
  - `developerPayload`와 사용자 정의 헤더, HTTPS 클라이언트 인증서를 통한 수신 웹훅 신뢰성 검증 방법
  - S3, GCS, Azure Blob Storage의 Signed URL을 통한 스토리지 직송 기능과 최대 17회의 재시도 정책 안내

## 5. API 에러 명세 (API Errors)
- **링크**: https://docs.copyleaks.com/using-the-apis/api-errors.md
- **핵심 내용**:
  - 4가지 표준 에러 유형 (`invalid_request_error`, `authentication_error`, `payment_error`, `api_error`) 분류
  - 파라미터 유효성 검증 예외 배열(`details`)을 포함한 일관된 nested JSON 포맷 정보 제공
  - 시스템 에러 정수 코드 매핑 표 제공
