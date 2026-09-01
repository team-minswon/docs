# 빌드가 프로덕션 박스를 떠나고, 커밋마다 되돌릴 수 있는 이미지가 남는다

- 이슈: [APP-532](https://linear.app/minswon/issue/APP-532)
- 프로젝트: [PRO-43 서버 이중화](../../prd.md)
- 영향받는 저장소: **heymoa-server** (CI 워크플로)
- 계약 변경: 없음
- 선행: **없다** — ⚠️ 다만 아래 「무엇을 먼저 정해야 하나」 참고. 이 이슈가 ECR 저장소와
  배포 역할을 자기 것으로 가져와야 자기 완료 기준에 닿는다

## 무엇이 문제인가

**프로덕션 박스에서 빌드한다.** 그래서 여섯 가지가 한 뿌리에서 나온다 —
빌드가 운영 자원을 먹고, 디스크가 찬다(이번에 1.8 GB 씩 회수했다), 되돌릴 이미지가 없고,
배포가 손이라 **2대가 되면 그 손이 2배가 된다.**

🔴 **이것이 이중화보다 먼저인 이유다.** 손으로 하는 배포를 2배로 만들 수 없다.

지금 `heymoa-ai` 는 GitHub OIDC 로 CD 가 돌지만 **server 에는 그 역할이 없다.**

## 이렇게 만든다

| | |
|---|---|
| CI | 빌드 → 이미지 push. **ARM64** (t4g·Fargate ARM 둘 다 ARM) |

⚠️ **`latest` 를 배포에 쓰지 않는다.** 되돌릴 수 있다는 것이 이 이슈의 전부인데
`latest` 는 무엇으로 되돌릴지를 지운다.

## 범위 밖

- **ECS** — [APP-534](../APP-534/spec.md) 이 만든다
- IaC — [안 하는 것](../../docs/안-하는-것.md). task definition 이 생기면 거기서부터 코드로 남는다

## 어떻게 실패하나

| | |
|---|---|
| 아키텍처가 다르다 | x86 이미지를 ARM 태스크에 올리면 `exec format error` 로 죽는다 |
| OIDC 신뢰 정책이 넓다 | 아무 저장소나 push 할 수 있게 된다 — 저장소·브랜치로 좁힌다 |
| 이미지 수명주기가 없다 | ECR 이 무한히 큰다. 태그 없는 것부터 지우는 규칙을 같이 넣는다 |

## 다 됐다고 판단하는 기준

- `main` 에 머지하면 **커밋 SHA 태그 이미지**가 ECR 에 올라간다
- 그 이미지를 **현재 EC2 에서 받아 띄워 본다** — ECS 없이도 이 이슈가 완결이라는 증거다

---

## 실측 — 2026-09-01

무엇이 이미 있고 무엇이 없는지 봤다. `AWS_PROFILE=heymoa`, `gh`.

| | 상태 |
|---|---|
| GitHub OIDC 공급자 | ✅ **있다.** `arn:aws:iam::110080810555:oidc-provider/token.actions.githubusercontent.com` |
| `heymoa-ai-deploy-role` | ✅ 있다 — 그대로 본뜰 모범이 된다 |
| **ECR 저장소** | 🔴 **하나도 없다** (`describe-repositories` 가 빈 목록) |
| **server 배포 역할** | 🔴 **없다.** 역할은 `heymoa-ai-deploy-role`·`heymoa-ai-ec2-role`·`heymoa-ec2-role` 셋뿐 |
| server CI | ⚠️ **꺼져 있다.** `on: workflow_dispatch` 뿐 |

### 🔴 「선행 없다」와 「ECR 은 534 가 만든다」가 같이 참일 수 없다

이 문서의 완료 기준이 *"`main` 에 머지하면 커밋 SHA 태그 이미지가 ECR 에 올라간다"* 인데
**올릴 저장소도 올릴 권한도 없다.**

**이 이슈가 둘을 가져온다.** ECR 저장소와 배포 역할은 워크플로가 자기 완료 기준에 닿기 위한
최소 자원이고, ECS 와 무관하다 — [APP-534](../APP-534/spec.md) 는 **태스크 실행 역할**이
따로 필요하며 그것은 별개다.

## 무엇을 먼저 정해야 하나

### ① 🔴 CI 를 끈 이유가 기술이 아니라 **사용량**이다

```yaml
# .github/workflows/ci.yml
# 2026-08-01 잠정 중단. GitHub Actions 사용량이 한도를 넘었고 …
on:
  workflow_dispatch:
```

**저장소가 private 이라 Actions 분이 유료다.** 그리고 이 이슈는 CI 를 되살리는 데 그치지
않고 **도커 빌드와 push 를 얹는다** — 지금보다 훨씬 무거워진다.

✅ `heymoa-ai` 의 CD 는 **오늘도 돈다**(2026-09-01 05:12 실행 기록). 그러니 분이 아주
없지는 않다. 다만 ai 의 CD 는 **SSM 명령만 보내서 1~3분**이고 빌드는 EC2 가 한다 —
비교 대상이 아니다.

⚠️ **남은 분을 못 봤다** (`/orgs/…/settings/billing/actions` 는 `admin:org` 스코프가 없어
못 읽었고 엔드포인트도 옮겨졌다). **착수 전에 사람이 Billing 화면에서 확인한다.**

### ② 🔴 ARM64 를 어떻게 만드나 — 그냥 「ARM64」로 안 끝난다

프로덕션이 t4g(ARM)이고 Fargate 도 ARM 으로 갈 것이라 이미지가 ARM 이어야 한다. 그런데
GitHub 호스티드 **ARM 러너는 private 저장소에서 유료 플랜에 묶인다.** ①과 같은 문제다.

**QEMU 로 교차 빌드하면 되지만 지금 Dockerfile 로는 비싸다** — builder 단계가
`./gradlew bootJar` 를 통째로 돌리는데 그것을 에뮬레이션하면 몇 배가 된다.

> 💡 **`bootJar` 는 아키텍처와 무관하다.** JVM 바이트코드다. 그래서 **jar 를 러너에서
> 네이티브로 굽고**(`ci.yml` 에 이미 JDK 21 설정이 있다) Dockerfile 은 그 jar 를 `COPY` 만
> 하게 가르면, ARM 으로 에뮬레이션할 것이 `apt-get install ffmpeg` 와 OTel agent 내려받기
> 뿐이다.
>
> ⚠️ 대가: Dockerfile 이 **빌드 컨텍스트에 jar 가 있다고 전제**하게 되어 `docker build` 만으로
> 재현이 안 된다. 지금은 소스만 있으면 된다. **안 쟀다** — 교차 빌드 실측 시간을 보고 정한다.

### ③ OIDC 신뢰 정책을 **복사하면 안 된다**

`heymoa-ai-deploy-role` 의 `sub` 조건이 이 모양이다.

```
repo:team-minswon@292016079/heymoa-ai@1306581944:ref:refs/heads/dev
```

**표준 형식(`repo:ORG/REPO:ref:…`)이 아니다.** 조직·저장소의 숫자 id 가 박혀 있다.
그대로 베껴 저장소 이름만 바꾸면 `sts:AssumeRoleWithWebIdentity` 가 조용히 거절된다.

`heymoa-server` 의 값은 이것이다 (`gh api repos/team-minswon/heymoa-server` 실측):

```
repo:team-minswon@292016079/heymoa-server@1264508515:ref:refs/heads/dev
```

| | 값 |
|---|---|
| 조직 id | `292016079` |
| `heymoa-server` 저장소 id | `1264508515` |
| 기본 브랜치 | `dev` (ai 와 같다) |

### ④ compose 가 박스에서 빌드하는 자리를 같이 걷는다

```yaml
# deploy/app/compose.yml
build:
  context: ../..
  dockerfile: deploy/app/Dockerfile
image: heymoa-app:local
```

`build:` 를 지우고 `image:` 를 ECR 의 SHA 태그로 바꾼다. **이걸 안 하면 이미지를 올려도
박스는 계속 자기가 빌드한다** — 이 이슈가 아무것도 안 바꾼 것이 된다.

## 착수 순서

| | 무엇 | 왜 이 순서 |
|---|---|---|
| 1 | 남은 Actions 분 확인 (사람) | ①·② 가 여기 달렸다 |
| 2 | ECR 저장소 `heymoa-server` + 수명주기 규칙 | 올릴 곳 |
| 3 | `heymoa-server-deploy-role` — 위 `sub` 로 | 올릴 권한 |
| 4 | 워크플로 — jar 굽고 이미지 만들고 push | 본체 |
| 5 | `compose.yml` 의 `build:` 를 `image:` 로 | ④ |
| 6 | **현재 EC2 에서 그 이미지를 받아 띄운다** | ECS 없이 완결이라는 증거 |

⚠️ **관계없는 발견 하나:** `heymoa-ai` 의 CD 가 2026-09-01 05:12 실행에서 **실패**했다
(`APP-521` 머지분). 이 이슈와 무관하지만 ai 프로덕션이 그 커밋을 못 받았을 수 있다.
