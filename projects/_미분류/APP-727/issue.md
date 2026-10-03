# 10월 1일에 CI 를 호스티드로 되돌리고 테스트를 다시 켠다

> Linear APP-727 · Done · infra · 생성 2026-09-27 · 완료 2026-10-01
> 프로젝트: 없음

## 할 일

```bash
gh variable delete RUNNER -R team-minswon/heymoa-server
gh variable set CI_TESTS -b true -R team-minswon/heymoa-server
```

heymoa-ai 쪽 러너 변수도 같이 본다.

## 왜 날짜가 10월 1일인가

9월에 Actions 무료 2,000분을 넘겨(2,394분, 대부분 heymoa-server) 잡이 아예 안 뜨자 gorae(OCI ARM 2코어, self-hosted)로 옮긴 것이다. 한도는 달마다 초기화된다. **gorae 는 처음부터 4일짜리 임시였다.**

## 지금 CI 는 게이트가 아니다

`CI_TESTS` 가 없어서 테스트를 안 돈다([APP-718](https://linear.app/minswon/issue/APP-718/ci-한-판이-12분-넘게-걸려-pr배포가-밀립니다) — gorae 에서 한 판이 12분을 넘어 뺐다). **빨간 테스트인 커밋도 이미지가 ECR 에 올라간다.** ci.yml 주석이 스스로 「머지 전 로컬 build 가 그물」이라고 적어 뒀다. 이게 되돌리는 진짜 이유다.

## gorae 실측 (2026-09-27)

dev push 한 판 8분 15초를 스텝으로 가른 것:

| 스텝 | 시간 | 비중 |
| -- | -- | -- |
| Build and push image — 도커 빌드·푸시 | 298s | 60% |
| Build (bootJar, 테스트 없음) | 108s | 22% |
| Check formatting | 38\~84s | 8\~17% |
| Post Set up Gradle | 9s | 2% |

`Check formatting` 이 38 ↔ 84 로 흔들리는 것은 **러너 둘(server·ai)이 같은 2코어를 나눠 쓰기 때문**이다. load average 가 2코어에서 2.2\~2.9다.

**상설로 붙들 이유가 없다** — 8분의 60%가 도커 빌드인데 2코어에서 더 빠르게 만들 길이 마땅치 않다. 호스티드는 4코어에 러너 독점이다.

## 84초는 gorae 에서 못 줄인다 (2026-09-27 확인)

`Check formatting` 84초의 79.6초가 `Starting a Gradle Daemon` 부터 첫 spotless 출력까지였다. spotless 태스크 넷 자체는 0.1초다.

**데몬을 살려 두면 된다고 보고** `setup-gradle` **을 self-hosted 에서 건너뛰는 PR** [team-minswon/heymoa-server#280](https://linear.app/minswon/review/ci-self-hosted-러너에서는-setup-gradle-을-건너뛴다-16f495d47edf) **을 만들었는데, 틀렸다.** 그 PR 이 적용된 판에서도 84초 그대로였고, 데몬 `1614287` 이 `by user or operating system` 으로 죽었다. 데몬 로그 마지막 줄 `11:59:35.038` 이 `Complete job` `11:59:35Z` 와 같은 초다 — **러너가 job 끝에 프로세스 트리를 정리하면서 죽인다.** OOM 은 아니다(dmesg 깨끗).

그래서 79.6초는 **job 마다 반드시 내는 값**이다: 2코어 ARM 에서 JVM 기동 + 빌드 스크립트 컴파일 + 플러그인 설정. 같은 구간이 맥 15코어에서 6초다. PR [team-minswon/heymoa-server#280](https://linear.app/minswon/review/ci-self-hosted-러너에서는-setup-gradle-을-건너뛴다-16f495d47edf) 은 남는 이득이 9초뿐이라 닫았다.

## 상설로 가기로 바뀌면

1. 러너 둘 중 하나를 다른 박스로 (38↔84초 흔들림이 사라진다)
2. 도커 레이어 캐시 — 298초의 본체
3. configuration cache
