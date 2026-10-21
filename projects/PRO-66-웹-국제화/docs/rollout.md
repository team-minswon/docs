# 출시와 되돌리기 — 영어판 단계 공개

영어 주소(`/en/...`)는 I01이 배포되는 순간부터 존재합니다. 검색 공개는 대시보드·데스크톱 영어판까지 확인한 뒤 환경 변수 하나로 전환합니다. 설계는 [`architecture.md`](architecture.md) 8절에 있습니다.

## 진입 조건

- [ ] 마일스톤 1(I01, I02)이 운영에 배포됐고, 사람이 `/en`, 푸터 언어 전환, 영어 404, 한국어 기존 주소를 화면으로 확인했습니다. 이 확인 전에는 마일스톤 2와 3의 web 이슈를 시작하지 않습니다
- [ ] 마일스톤 2·3의 모든 이슈가 배포됐습니다
- [ ] 영어 키 완전성 테스트의 대상 이름공간 목록에 마케팅·제품 면 전부가 들어 있습니다
- [ ] 약관·개인정보처리방침 영어판의 법적 지위가 결정됐습니다(참고용 번역·한국어본 우선 고지, `architecture.md` 10절)
- [ ] 이메일·Slack 영어판을 후속 프로젝트로 열지 결정했습니다(PRD 열린 결정)
- [ ] 데스크톱 새 버전이 배포 채널에 올라가 있습니다

## 순서

```mermaid
flowchart LR
    M1["M1 배포<br/>/en 존재 · noindex · sitemap 제외"] --> CHECK["사람 화면 확인"]
    CHECK --> M23["M2 · M3 배포<br/>여전히 noindex"]
    M23 --> FLIP["PUBLISHED_LOCALES=ko,en<br/>재배포"]
    FLIP --> OBSERVE["sitemap · head 확인<br/>Search Console 제출"]
    OBSERVE -->|"중단 조건"| ROLLBACK["PUBLISHED_LOCALES=ko<br/>재배포"]
```

## 단계별 판정

| 단계 | 대상 | 확인할 것 | 다음 단계 조건 | 중단 조건 |
|---|---|---|---|---|
| M1 배포 | 운영 web | `/en` 페이지 `<head>`에 noindex. `sitemap.xml`에 `/en` 없음. 한국어 페이지 hreflang에 en 없음. 한국어 기존 주소의 상태 코드·redirect 목적지 그대로 | 사람이 화면 확인 완료 | 한국어 기존 주소 404·redirect 변경 → web 되돌림 |
| M2·M3 배포 | 운영 web·server·desktop | 이슈별 완료 기준 | 진입 조건 전부 | 이슈별 |
| 공개 전환 | 운영 web 환경 변수 | 영어 페이지 noindex 없음, self-canonical, ko·en 상호 hreflang, `x-default`는 한국어 주소, `sitemap.xml`에 `/en` 주소 | Search Console에 sitemap 다시 제출 | 영어 페이지가 한국어 주소를 canonical로 냄, 한국어 페이지 색인 수 급감 |

- 영어 방문 수와 전환을 볼 지표는 아직 없습니다(PRD `미확인`). 공개 뒤 PostHog에서 `language` 속성으로 가이드 이벤트를 나눠 볼 수 있습니다(I04).

## 되돌리기

- 공개 전환: Vercel 운영 환경 변수 `PUBLISHED_LOCALES`를 `ko`로 되돌리고 재배포합니다. 코드 변경이 없습니다.
- web 코드: 이슈 단위 squash 커밋을 되돌립니다. I01을 되돌리면 언어 구조 전체가 빠지므로 I02 이후를 먼저 되돌립니다.
- server: `users.language`, `desktop_auth_flows.language` 컬럼은 남겨도 구버전 코드와 충돌하지 않습니다. 컬럼 삭제는 하지 않습니다.
- desktop: 구버전 앱은 한국어로 동작하므로 새 버전 배포를 멈추는 것으로 충분합니다.
- 배포 횟수: GitHub Actions와 Vercel 일일 배포 한도가 거의 남지 않았습니다. 이슈마다 로컬에서 검증을 끝낸 뒤 push하고, web은 여러 커밋을 모아 한 번에 운영에 올립니다.
