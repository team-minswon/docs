# ai 가 server 를 사설 IP 가 아니라 ALB 이름으로 부른다

- 이슈: [APP-536](https://linear.app/minswon/issue/APP-536) · **heymoa-ai**
- 프로젝트: [PRO-43 서버 이중화](../../prd.md)
- 선행: 🔴 [APP-534](../APP-534/spec.md) 과 **같이 나가야 한다**

## 무엇이 문제인가

```yaml
# deploy/compose.yml:35
SERVER_BASE_URL: http://10.30.12.229:8080
```

**현재 server EC2 의 사설 IP 를 박아 두었다.** server 가 Fargate 로 가면 태스크 IP 가 안
고정이라 **콜백과 컨텍스트 조회가 통째로 깨진다.**

⚠️ **반대 방향은 안 바뀐다.** `heymoa-ai` 는 EC2 로 남아 `10.30.16.181` 이 고정이므로
server 쪽 `ANALYSIS_AI_BASE_URL` 은 그대로다. **내부 ALB 를 만들지 않는다.**

## 이렇게 만든다

`SERVER_BASE_URL` 을 **`https://api.heymoa.app`** 로 바꾼다. `settings.py:90` 이 이 값을
읽으므로 **코드 변경이 없다.**

~~🔴 **그 이름이 VPC 안에서 ALB 로 풀려야 한다.** `api.heymoa.app` 은 실측상 **Cloudflare** 로
풀린다(`104.21.91.46` · `server: cloudflare`). 그대로 두면 ai → server 호출이 **제3자 CDN 을
통과**하고 `X-Internal-Token` 이 거기서 복호화된다. 그래서 이 이슈는 **사설 호스팅 영역**
([APP-534](../APP-534/spec.md))과 **같이 나가야** 값이 온전하다.~~

> 🔴 **2026-09-02 정정 — 사설 호스팅 영역을 안 만든다. `api.heymoa.app` 을 그대로 쓰고
> Cloudflare 를 경유한다.**
>
> **위 문단의 관측은 참이다.** `api.heymoa.app` 은 Cloudflare 로 푼다 —
> `104.21.91.46` · `172.67.166.185` (CLOUDFLARENET), 응답 헤더 `server: cloudflare`.
> **틀린 것은 그것을 새로 생기는 노출로 셈한 것이다.** 브라우저의 모든 트래픽이 —
> 사용자 인증 토큰을 포함해 — **이미** 그 경계를 지난다. `X-Internal-Token` 은 **새 경계를
> 만드는 것이 아니라 이미 있는 경계에 합류**한다.
>
> **그리고 ai 도 곧 ECS 로 간다.** 지금 사설 호스팅 영역을 만들면 그 이전 뒤에 다시 볼
> 구조물이 하나 는다.
>
> **남는 대가 셋** — ⓐ **지연 한 홉**(VPC → 인터넷 → Cloudflare → ALB). **안 쟀다.**
> ⓑ **데이터 전송료** — VPC 밖으로 나갔다 온다. **안 봤다.**
> ⓒ **Cloudflare 가 죽으면 `ai ↔ server` 도 끊긴다** — 지금은 브라우저만 끊긴다.
>
> **다시 볼 신호**: ai 가 ECS 로 간 뒤(그때 둘이 같은 VPC 안에서 서로를 부를 길이 생긴다),
> 또는 지연·전송료가 실제로 문제가 될 때. 전문은 [안 하는 것 A](../../docs/안-하는-것.md).
>
> ⚠️ **[APP-534](../APP-534/spec.md) 와 「같이 나간다」는 그대로다.** 이유만 바뀌었다 —
> 묶는 것은 사설 호스팅 영역이 아니라 아래 문단의 **문자열 계약**이다.

⚠️ server 의 `ANALYSIS_AI_CALLBACK_BASE_URL` 과 **scheme·host·port 가 정확히 같아야 한다** —
compose 주석이 그 계약을 적어 뒀다. 두 저장소가 같은 값을 들므로 [APP-534](../APP-534/spec.md)
과 함께 나간다.

## 어떻게 실패하나

| | |
|---|---|
| 둘이 어긋난다 | 접수 단계에서 **400** 이다 |
| `http` 로 둔다 | ALB 리스너가 443 이라 안 닿는다 |

## 다 됐다고 판단하는 기준

- ai → server 콜백이 ALB 를 통해 200 을 받는다
- 분석 한 바퀴(전사 → 분석 → 콜백)가 끝까지 돈다
