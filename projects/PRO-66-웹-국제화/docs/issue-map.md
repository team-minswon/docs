# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께
갱신합니다.

```mermaid
flowchart LR
    subgraph M1["마일스톤 1 · 국제화 기반과 랜딩"]
        I01["I01 · 국제화 기반 · 루트 분리 · 404 · SEO · 줄바꿈 (web)"] --> I02["I02 · 랜딩 영어판 (web)"]
    end
    I02 --> GATE{{"사람 화면 확인"}}
    subgraph M2["마일스톤 2 · 다운로드·약관·가이드"]
        I03["I03 · 다운로드 · 약관 (web)"]
        I04["I04 · 사용 가이드 · 검색 · PostHog (web)"]
    end
    subgraph M3["마일스톤 3 · 대시보드·데스크톱·서버"]
        I05["I05 · 언어 설정 · 인증 완료 화면 (server)"]
        I06["I06 · API 오류 문구 (server)"]
        I07["I07 · 제품 면 언어 · 계정 연동 (web)"]
        I08["I08 · 대시보드 영어판 (web)"]
        I09["I09 · 데스크톱 앱 (web)"]
    end
    GATE --> I03
    GATE --> I04
    GATE --> I07
    I05 --> I07
    I07 --> I08
    I06 --> I08
    I05 --> I09
    I07 --> I09
    I08 --> PUB["영어판 검색 공개 (rollout.md)"]
    I09 --> PUB
    I03 --> PUB
    I04 --> PUB
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 마일스톤 | 선행 초안 | Linear |
|---|---|---|---|---|---|
| [`PRO-66-I01`](issues/PRO-66-I01-i18n-foundation.md) | 마케팅 면이 `/en`에 존재하고(비공개) 푸터에서 언어를 고르며, 404·SEO·줄바꿈이 언어를 따른다 | heymoa-web | 1 | 없음 | [APP-1279](https://linear.app/minswon/issue/APP-1279) |
| [`PRO-66-I02`](issues/PRO-66-I02-landing-en.md) | `/en` 랜딩이 영어로 보이고 한국어 랜딩 문구가 정리된다 | heymoa-web | 1 | I01 | [APP-1280](https://linear.app/minswon/issue/APP-1280) |
| [`PRO-66-I03`](issues/PRO-66-I03-download-legal-en.md) | 다운로드·약관·개인정보처리방침 영어판 | heymoa-web | 2 | I02(사람 확인 포함) | [APP-1281](https://linear.app/minswon/issue/APP-1281) |
| [`PRO-66-I04`](issues/PRO-66-I04-help-en.md) | 사용 가이드 영어판, 언어별 검색, PostHog 주제 분류 | heymoa-web | 2 | I02(사람 확인 포함) | [APP-1282](https://linear.app/minswon/issue/APP-1282) |
| [`PRO-66-I05`](issues/PRO-66-I05-server-language-setting.md) | 계정에 언어가 저장되고 데스크톱 인증 완료 화면이 언어를 따른다 | heymoa-server | 3 | 없음 | [APP-1283](https://linear.app/minswon/issue/APP-1283) |
| [`PRO-66-I06`](issues/PRO-66-I06-server-error-messages-en.md) | API 오류 문구가 요청 언어를 따른다 | heymoa-server | 3 | 없음 | [APP-1284](https://linear.app/minswon/issue/APP-1284) |
| [`PRO-66-I07`](issues/PRO-66-I07-product-language.md) | 제품 면이 계정 → 쿠키 → ko 순서로 언어를 정하고 설정에서 바꾼다 | heymoa-web | 3 | I02(사람 확인 포함), I05 | [APP-1285](https://linear.app/minswon/issue/APP-1285) |
| [`PRO-66-I08`](issues/PRO-66-I08-dashboard-en.md) | 대시보드 전체가 영어로 보인다 | heymoa-web | 3 | I07, I06 | [APP-1286](https://linear.app/minswon/issue/APP-1286) |
| [`PRO-66-I09`](issues/PRO-66-I09-desktop-en.md) | 데스크톱 앱이 OS·계정 언어를 따른다 | heymoa-web | 3 | I05, I07 | [APP-1287](https://linear.app/minswon/issue/APP-1287) |

- I08의 I06 선행은 구현 순서가 아니라 완료 확인(영어 서버 오류) 때문입니다.
- 영어판 검색 공개는 별도 설정이 없습니다. 영어판이 운영에 배포되면 바로 공개되고(APP-1291), 위 그림의 선행 관계는 배포 순서 권고입니다(`rollout.md`).

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| I02 | 제품 면 요청·질문 문장의 높임 꼴(README 열린 결정) |
| I03 | 약관·개인정보처리방침 영어판의 법적 지위(README 열린 결정) |
| I03, I04, I07 | 마일스톤 1 배포 뒤 사람이 `/en`, 푸터 언어 전환, 영어 404, 한국어 기존 주소를 화면으로 확인 |

## 관련 Linear 이슈

- **APP-1277**(로그인 동의 체크박스, heymoa-web): 새로 만들지 않습니다. 문구를 I01이 만든 언어 파일(`messages/<ko|en>/`)에 둡니다. I01보다 먼저 병합되면 I01이 그 문구를 언어 파일로 옮깁니다.
