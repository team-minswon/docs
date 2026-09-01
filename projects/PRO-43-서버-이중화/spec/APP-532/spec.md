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
| **ECR 저장소** | ✅ **만들었다** (2026-09-01) — 아래 |
| **server 배포 역할** | ✅ **만들었다** (2026-09-01) — 아래 |
| server CI | ⚠️ **꺼져 있다.** `on: workflow_dispatch` 뿐. **남은 작업은 이것과 `compose.yml` 둘** |

### ✅ 만든 것 — 2026-09-01

**ECR 저장소**

```
110080810555.dkr.ecr.ap-northeast-2.amazonaws.com/heymoa-server
```

| | | 왜 |
|---|---|---|
| 태그 불변성 | `IMMUTABLE` | **되돌릴 수 있다는 것이 이 이슈의 전부인데**, SHA 태그를 덮어쓸 수 있으면 「그 커밋의 이미지」가 그 커밋의 이미지가 아니게 된다 |
| push 시 스캔 | 켬 | 공짜 |
| 암호화 | AES256 | KMS 안 씀 |
| 수명주기 1 | 태그 없는 것 → 1일 뒤 삭제 | 빌드 찌꺼기 |
| 수명주기 2 | 태그된 것 **최근 30개** | ⚠️ **배포 빈도를 안 쟀다.** 하루 몇 번 배포해도 일주일 이상 남는다는 어림이다 |

⚠️ `IMMUTABLE` 의 대가: **같은 커밋을 두 번 push 하면 실패한다.** 워크플로 재실행이 그
모양이므로, push 전에 `DescribeImages` 로 이미 있으면 건너뛰어야 한다.

**IAM 역할**

```
arn:aws:iam::110080810555:role/heymoa-server-deploy-role
```

신뢰하는 `sub` **둘**이다. `dev` 가 지금 배포 브랜치이고, `main` 은
**개발 서버와 메인 서버를 가를 때** 쓴다 (2026-09-01 결정).

```
repo:team-minswon@292016079/heymoa-server@1264508515:ref:refs/heads/dev
repo:team-minswon@292016079/heymoa-server@1264508515:ref:refs/heads/main
```

> `heymoa-server` 에 **`main` 브랜치가 없어서 같이 만들었다** — `origin/dev` 와 같은 커밋
> `31fb5016` 으로. 기본 브랜치는 `dev` 그대로다.

권한은 `heymoa-ai-deploy-role` 을 **모양만 본떴고 내용은 다르다** — ai 는 `ssm:SendCommand`
로 EC2 에 명령을 보내는 역할이고 server 는 ECR 에 이미지를 올린다.

`simulate-principal-policy` 로 확인한 결과:

| 액션 | 대상 | |
|---|---|---|
| `ecr:PutImage` · `DescribeImages` | `heymoa-server` | ✅ allowed |
| `ecr:PutImage` | 다른 저장소 | 🔒 denied |
| `ecr:BatchDeleteImage` · `DeleteRepository` | `heymoa-server` | 🔒 denied |
| `ecs:UpdateService` | `*` | 🔒 denied |

⚠️ **`ecr:GetAuthorizationToken` 만 `Resource: "*"` 다.** AWS 가 이 액션에 리소스 지정을
안 받는다 — 로그인 토큰을 받는 시점엔 저장소가 안 정해졌다. 실제 접근은 첫 문이 막는다.

**일부러 안 넣은 것:** 이미지 삭제(정리는 수명주기 규칙이 한다) · `ecs:UpdateService`
([APP-534](../APP-534/spec.md) 에서 필요해지면 그때) · `ssm:SendCommand`(이 이슈는
**이미지를 만드는 데까지**다).

### 🔴 「선행 없다」와 「ECR 은 534 가 만든다」가 같이 참일 수 없다

이 문서의 완료 기준이 *"`main` 에 머지하면 커밋 SHA 태그 이미지가 ECR 에 올라간다"* 인데
**올릴 저장소도 올릴 권한도 없다.**

**이 이슈가 둘을 가져온다.** ECR 저장소와 배포 역할은 워크플로가 자기 완료 기준에 닿기 위한
최소 자원이고, ECS 와 무관하다 — [APP-534](../APP-534/spec.md) 는 **태스크 실행 역할**이
따로 필요하며 그것은 별개다.

## 무엇을 먼저 정해야 하나

**넷 중 둘이 접혔다.** 남은 것은 ③·④ 이고 둘 다 값이 이미 정해져 있다.

### ✅ ① 사용량 — 접었다

`ci.yml` 이 *"2026-08-01 잠정 중단. GitHub Actions 사용량이 한도를 넘었고 …"* 로 꺼져 있다.
**그 한도는 그때 무분별하게 돌린 결과이고 지금은 제약이 아니다** (2026-09-01 사용자 확인).
워크플로를 `pull_request` + `push` 로 되돌린다.

### ✅ ② ARM — 그냥 ARM 러너를 쓴다

```yaml
runs-on: ubuntu-24.04-arm
```

[2026-01-29 부터 private 저장소에서 arm64 표준 러너를 쓸 수 있고](https://github.blog/changelog/2026-01-29-arm64-standard-runners-are-now-available-in-private-repositories/),
**플랜의 무료 분에 그대로 들어간다.** private 은 2 vCPU 인데 x86 표준 러너도 private 은
2 vCPU 라 손해가 없다.

> 🔴 **2026-09-01 정정.** 여기 「ARM 러너는 유료 플랜에 묶인다」고 적고, 그래서
> **`bootJar` 를 러너에서 굽고 Dockerfile 은 `COPY` 만 하게 가르자**는 안까지 적었었다.
> 전제가 틀려서 그 안이 통째로 필요 없다. **`Dockerfile` 을 한 줄도 안 고친다.**
> QEMU 도 안 쓴다.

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
| ~~1~~ | ✅ ECR 저장소 + 수명주기 규칙 | 2026-09-01 |
| ~~2~~ | ✅ `heymoa-server-deploy-role` | 2026-09-01. `dev`·`main` 둘 다 |
| **3** | 워크플로 — `ubuntu-24.04-arm` 에서 빌드·push | ⬅️ **여기부터** |
| 4 | `compose.yml` 의 `build:` 를 `image:` 로 | ④ |
| 5 | **현재 EC2 에서 그 이미지를 받아 띄운다** | ECS 없이 완결이라는 증거 |

⚠️ **관계없는 발견 하나:** `heymoa-ai` 의 CD 가 2026-09-01 05:12 실행에서 **실패**했다
(`APP-521` 머지분). 이 이슈와 무관하지만 ai 프로덕션이 그 커밋을 못 받았을 수 있다.
