# 외부 연동

## 역할과 경계

모든 정책 값은 2026-10-22에 공개 문서로 확인했다. 정책은 바뀌므로 처리방침·답변에 쓸 때 기준일을 같이 적는다.

| 시스템 | 주고받는 것 | 보관(공개 정책) | 학습(API 기본) | 우리 쪽 조치 | 출처 |
|---|---|---|---|---|---|
| Soniox(실시간 STT) | 실시간 음성, 회의 맥락 | 실시간은 저장 안 함 | 안 함 | 없음 | https://soniox.com/docs/security-and-privacy , https://soniox.com/policies/privacy-policy (2026-06-29) |
| pyannote.ai | 합본 presigned URL(1시간), webhook 주소, 모델·화자 수 설정. 이름·전사는 안 보냄(server `DiarizeApiRequest`) | 음성 사본은 처리 후 없음, 결과 24시간. 작업 입력(요청 본문·설정)·메타데이터(job ID·모델·시각)는 계약 기간 + 종료 후 18개월(rolling) 보관 뒤 집계·익명화(2026-10-22 약관 DPA Appendix A) | 안 함 | 처리 지역 EU(사용자 확인) | https://docs.pyannote.ai/data-retention , https://www.pyannote.ai/terms-of-use (2026-10-22), https://www.pyannote.ai/privacy-policy |
| OpenRouter | LLM 입력 전부 | 프롬프트 기본 저장 안 함, 메타데이터 기간 공개 안 됨 | 안 함 | 요청마다 `provider.zdr: true`·`provider.data_collection: "deny"`(계정 설정에 기대지 않음) | https://openrouter.ai/privacy (2026-08-31), https://openrouter.ai/docs/guides/features/zdr , https://openrouter.ai/docs/guides/privacy/data-collection |
| └ OpenAI | 위와 같음 | 남용 감시 최대 30일, ZDR 목록에 없음 | 안 함 | `zdr=true`면 이 경로를 안 탄다 | https://openrouter.ai/api/v1/endpoints/zdr , https://developers.openai.com/api/docs/guides/your-data |
| └ Azure | 위와 같음 | ZDR 목록에 있음 | 안 함 | — | https://openrouter.ai/provider/azure , https://learn.microsoft.com/en-us/azure/ai-foundry/responsible-ai/openai/data-privacy (2026-05-18) |
| └ TypeSafe(Jev) | 전사 + 명제 판정 | ZDR 목록에 있음 | 안 함 | 처리방침 수탁 표에 추가 | https://openrouter.ai/provider/typesafe , https://typesafe.ai/legal/privacy-policy |
| └ 웹 검색 | 모델이 만든 검색어 | 엔진 정책. Exa는 질의를 학습·개선에 사용 | 엔진별 | 엔진을 `native`(모델 사업자 내장 검색)로 고정했다(APP-1372). ZDR은 검색 도구에 적용되지 않는다 | https://openrouter.ai/docs/guides/features/server-tools/web-search , https://exa.ai/privacy-policy (2026-06-29) |
| PostHog(US) | 화면 이벤트 | 1년, 줄일 수 없음 | **기본 사용** → AI 학습(데이터 사용) 옵션 끔(2026-10-22) | — | https://posthog.com/privacy , https://posthog.com/docs/data/events-retention.md |
| GA4 | 페이지뷰·전환 | 2개월(2026-10-22 확인), 새 활동 시 재설정 끔 | 공유 설정에 따름 | — | https://support.google.com/analytics/answer/7667196 , https://support.google.com/analytics/answer/1011397 |

### 국외 이전 표용 법인 정보

2026-10-22 각 사업자 처리방침에서 확인했다. 처리방침 이슈가 반영 직전에 공식 페이지에서 다시 확인한다. 비어 있는 칸은 공개 문서에서 찾지 못한 것이다.

| 사업자 | 법인명 | 소재국 | 연락처 | 비고 |
|---|---|---|---|---|
| Soniox | Soniox Inc. | 미국 | support@soniox.com | |
| pyannote.ai | Pyannote SAS | 프랑스 | support@pyannote.ai | |
| OpenRouter | OpenRouter, Inc. | 미국 | 확인 못 함(처리방침 이메일 난독화) | |
| OpenAI | OpenAI OpCo, LLC | 미국 | 확인 못 함 | OpenRouter의 하위처리자. `zdr=true` 뒤에는 이 경로를 안 탄다 |
| Microsoft(Azure) | Microsoft Corporation | 미국 | microsoft.com/privacy 웹 양식 | OpenRouter의 하위처리자 |
| TypeSafe | TypeSafe AI, Inc. | 미국(호스팅 기준) | privacy@typesafe.ai | OpenRouter의 하위처리자 |
| Vercel | Vercel Inc. | 미국 | privacy@vercel.com | |
| Grafana Cloud | Raintank Inc. d/b/a Grafana Labs | 미국(데이터는 일본 리전) | dsr-privacy@grafana.com | |
| PostHog | PostHog Inc. | 미국 | privacy@posthog.com | |
| Google(GA4) | Google LLC | 미국 | 확인 못 함 | |
| Slack | Slack Technologies Limited | 아일랜드 | privacy@slack.com | |
| AWS | Amazon Web Services Korea LLC | 한국 | | 서울 리전, 국외 이전 아님 |

웹 검색 엔진을 `native`로 고정했으므로 Exa는 사업자 표에 넣지 않는다.

## 호출과 복구

```mermaid
sequenceDiagram
    participant Ai as heymoa-ai
    participant OR as OpenRouter
    Ai->>OR: 요청 (provider.only + zdr=true)
    alt ZDR 엔드포인트 있음
        OR-->>Ai: 응답 (Azure·TypeSafe 등)
    else ZDR 엔드포인트 없음·용량 부족
        OR-->>Ai: 오류
        Ai->>Ai: 기존 재시도·실패 처리. 비 ZDR로 우회하지 않는다
    end
```

## 실패 정책

| 실패 | 감지 | 재시도 | 최종 처리 |
|---|---|---|---|
| ZDR 경로 용량 부족(OpenAI 1차 경로가 빠짐) | LLM 오류율·지연 지표 | 기존 정책 | 사용자 오류로 끝난다. 무보관을 끄지 않는다. 켜기 전에 Azure 경로 용량을 확인한다 |
| 웹 검색이 `native` 밖 엔진으로 감 | OpenRouter 요청 로그 | — | 엔진 고정을 다시 확인 |
| 연동 제공자 토큰 회수 실패(후속) | 실패 지표·WARN 로그 | 아웃박스 재시도 범위는 spec | 행은 지운다 |

## 운영 준비(사람이 확인할 계정 설정)

| 항목 | 어디서 | 확인할 값 |
|---|---|---|
| OpenRouter Privacy | openrouter.ai/settings/privacy | ZDR 강제(계정 전역), 입출력 로깅 꺼짐, 입출력 사용 허용 꺼짐, 웹 검색 엔진 |
| PostHog | 조직·프로젝트 설정 | 제품·모델 개발 사용 옵트아웃, 요금제(보관 1년 확인), 프로젝트 지역 US |
| GA4 | 관리 > 데이터 수집 및 수정 > 데이터 보존, 계정 설정 | 보존 기간(2/14개월), 데이터 공유 설정 |
| pyannote | dashboard.pyannote.ai processing-region | EU(확인 기록만) |

결과는 1단계 이슈가 이 표 아래 「확인 결과」 절로 덧붙인다(값·확인일·확인자).

### 확인 결과

| 항목 | 값 | 확인일 · 확인자 |
|---|---|---|
| OpenRouter | 계정 설정을 확인 항목에서 뺐다. 요청 파라미터 `provider.zdr: true`·`provider.data_collection: "deny"`로 보장한다(I01) | 2026-10-22 · 사용자 결정 |
| PostHog | AI 학습(데이터 사용) 옵션 끔 | 2026-10-22 · 사용자 |
| GA4 | 이벤트·사용자 데이터 보관 2개월, 「새 활동 시 사용자 데이터 재설정」 끔 | 2026-10-22 · 사용자 |
| pyannote | 처리 지역 EU | 2026-10-22 · 사용자 |
