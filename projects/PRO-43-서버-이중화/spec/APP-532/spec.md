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
repo:team-minswon/heymoa-server:ref:refs/heads/dev
repo:team-minswon/heymoa-server:ref:refs/heads/main
```

> 🔴 **2026-09-02 정정.** 처음 넣은 값은 이것이었다.
>
> ```
> repo:team-minswon@292016079/heymoa-server@1264508515:ref:refs/heads/dev
> repo:team-minswon@292016079/heymoa-server@1264508515:ref:refs/heads/main
> ```
>
> **이 값으로 첫 CD 가 죽었다.** 왜 틀렸는지는 아래 「③ OIDC 신뢰 정책은 복사하지 말고
> 저장소마다 확인한다」에 적었다.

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

### ③ OIDC 신뢰 정책은 **복사하지 말고 저장소마다 확인한다**

`sub` 의 접두어는 조직 공통이 아니라 **저장소별 설정**이다. 그래서 다른 저장소의 신뢰
정책을 베껴 이름만 바꾸면 `sts:AssumeRoleWithWebIdentity` 가 거절된다.
역할을 만들기 전에 저장소마다 이것을 본다.

```bash
gh api /repos/team-minswon/<repo>/actions/oidc/customization/sub
```

실측 — 2026-09-02:

| 저장소 | `sub_claim_prefix` | |
|---|---|---|
| `heymoa-ai` | `repo:team-minswon@292016079/heymoa-ai@1306581944` | 이 저장소에만 커스텀 접두어가 걸려 있다 |
| `heymoa-server` | `repo:team-minswon/heymoa-server` | **표준 형식** |
| 조직 기본값 | 없다 (404) | 조직 차원의 설정이 아니다 |

그래서 `heymoa-server-deploy-role` 이 신뢰하는 값은 이 모양이다.

```
repo:team-minswon/heymoa-server:ref:refs/heads/dev
repo:team-minswon/heymoa-server:ref:refs/heads/main
```

> 🔴 **2026-09-02 정정 — 이 절이 거꾸로 적혀 있었고, 그 탓에 첫 CD 가 죽었다.**
>
> 여기 「`heymoa-ai` 의 숫자 id 형식은 표준이 아니다」고 적고, **`heymoa-server` 도 같은
> 형식이라고** 이렇게 써 뒀었다.
>
> ```
> repo:team-minswon@292016079/heymoa-server@1264508515:ref:refs/heads/dev
> ```
>
> 근거로 든 `gh api repos/team-minswon/heymoa-server` 는 **저장소 메타데이터**다.
> 거기서 읽은 숫자 id 를 `heymoa-ai` 의 모양에 끼워 맞춘 값이고, OIDC 접두어를 정하는
> 엔드포인트(`.../actions/oidc/customization/sub`)는 안 봤다. `heymoa-server` 에는
> 커스텀 접두어가 아예 없다.
>
> 그 값으로 만든 신뢰 정책이 실제 토큰의 `sub` 와 안 맞아 **2026-09-02 첫 CD 실행이
> `Not authorized to perform sts:AssumeRoleWithWebIdentity` 로 죽었다.**
> 정책을 위 표준 형식으로 고쳐서 풀었다.
>
> 남길 것은 「어느 쪽이 표준 형식인가」가 아니다. **저장소마다 다르므로 저장소마다
> 위 명령으로 본다**가 이 절의 내용이다.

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
| ~~3~~ | ✅ 워크플로 ~~`cd.yml`·`ci.yml`~~ → **`ci.yml` 한 파일에 잡 둘** | `pro-43` `b7397800` → `pro-43-4` `612e4ef8` · `dev` 병합 PR #185 |
| ~~4~~ | ✅ `heymoa-ec2-role` 에 ECR pull | 2026-09-01. **문서에 없던 단계였다** |
| ~~5~~ | ✅ `compose.yml` `build:` → `image:` + `deploy.sh` | `pro-43` `b7397800` |
| **6** | 현재 EC2 에서 그 이미지를 받아 띄운다 | 📌 **안 한다** — 아래 |

> 📌 **6 을 건너뛴다** (2026-09-01 사용자 결정: *"될거라서 확인 안해도 됨"*).
>
> 그래서 **이 문서에서 실행으로 확인된 것은 없다.** ECR 저장소가 비어 있고
> (`describe-images` 0건), 워크플로는 실행 0회, 박스가 ECR 이미지로 뜬 적도 없다.
> 확인된 것은 **정적인 것뿐**이다 — 권한 시뮬레이션, compose 보간, `bash -n`,
> `./gradlew spotlessCheck build`.
>
> ⚠️ **`pro-43` 에서는 확인이 애초에 불가능하다.** `cd.yml` 이 `dev`·`main` push 에만
> 걸리고, 수동 실행도 OIDC `sub` 가 `…:ref:refs/heads/pro-43` 이라 신뢰 정책과 안 맞아
> 역할을 못 빌린다. **처음 도는 순간은 `pro-43` 이 `dev` 에 들어갈 때다.**

## 착수 전 검토 — 2026-09-01

### 🔴 박스가 ECR 에서 못 받는다 — 단계가 하나 빠져 있었다

완료 기준이 *"그 이미지를 현재 EC2 에서 받아 띄워 본다"* 인데 **그 권한이 없다.**
`heymoa-ec2-role` 을 `simulate-principal-policy` 로 확인한 결과:

| 액션 | |
|---|---|
| `ecr:GetAuthorizationToken` | 🔒 implicitDeny |
| `ecr:BatchGetImage` | 🔒 implicitDeny |
| `ecr:GetDownloadUrlForLayer` | 🔒 implicitDeny |

붙어 있는 것은 `AmazonSSMManagedInstanceCore` 와 인라인 다섯(`heymoa-rds-secret-read` ·
`heymoa-s3-audio` · `heymoa-server-secret-read` · `heymoa-ses-send` ·
`heymoa-valkey-secret-read`)뿐이다. **ECR 은 하나도 없다.**

**밀어넣는 쪽(Actions)만 보고 받는 쪽(EC2)을 안 봤다.** [APP-527](../APP-527/spec.md) 때
EC2 가 `heymoa/valkey/auth` 를 못 읽던 것과 **같은 종류의 누락**이다.

⚠️ [APP-534](../APP-534/spec.md) 의 **태스크 실행 역할도 같은 함정에 걸린다** — Fargate 가
이미지를 받으려면 그 역할에 ECR pull 이 있어야 한다. 거기서 또 안 빠뜨리게 적어 둔다.

### 워크플로를 둘로 가른다

> 🔴 **2026-09-02 정정 — 다시 합쳤다.** 아래 표대로 만들었더니 GitHub 에서 `needs:` 가
> **한 워크플로 안에서만** 걸려, 둘이 서로를 모른 채 같은 push 에 동시에 출발했다. 그래서
> **테스트가 빨간불인 커밋의 이미지도 ECR 에 올라갔다.** 그러면 태그 목록이 「되돌릴 수 있는
> 지점의 목록」이 아니게 된다. 지금은 배포가 손이라 사람이 한 번 거르지만
> [APP-534](../APP-534/spec.md) 로 Fargate 에 붙으면 그 사람이 사라진다.
>
> **틀린 것은 문제 인식이 아니라 답이다.** 「한 파일에 넣으면 PR 마다 올리지도 못할 이미지를
> 만든다」는 맞다. 그런데 그건 파일을 나눌 이유가 아니라 `if` 를 걸 이유였다 —
> `if: github.event_name != 'pull_request'` 한 줄이 같은 것을 막는다.
>
> 아래 「`cd.yml` 은 테스트를 다시 안 돌린다 — 컴파일이 깨진 커밋은 `Dockerfile` 의
> `bootJar` 단계에서 어차피 죽는다」도 틀렸다. **`bootJar` 는 컴파일만 하고 테스트를 안
> 돌린다.** 컴파일은 되는데 테스트가 깨진 커밋이 정확히 이 구멍으로 샌다. 「어차피 죽는다」가
> 막아 주는 것은 컴파일 오류뿐이다.
>
> 지금은 `ci.yml` 한 파일에 잡 둘이고 `image` 가 `needs: build` 다. 러너가
> `heymoa-server-runner` 하나뿐이라 둘은 원래부터 큐에서 직렬이었고, `needs` 를 걸어도
> 시간이 안 늘어난다. `pro-43-4` `612e4ef8`.
>
> ✅ **`dev` 에 병합됐다 (PR #185).** 그리고 이 정정이 짐작이 아니었다는 증거가 하나 있다 —
> `7a32154b`(*refactor: 화자 응답의 겸용 필드를 뗍니다 (#184)*)가 **CI 실패인데 ECR 에
> 이미지가 있다.** 갈라 뒀을 때 실제로 샌 커밋이다.

| | 언제 | 무엇 |
|---|---|---|
| `ci.yml` | `pull_request` | 게이트 — `spotlessCheck` · `build` (지금 있는 그대로, 트리거만 되돌린다) |
| `cd.yml` | `push` → `dev`·`main` | 이미지 빌드 · ECR push |

**한 파일에 넣으면 PR 마다 이미지를 만든다.** 올리지도 못하는데(아래) 시간만 쓴다.

그리고 `cd.yml` 은 **테스트를 다시 안 돌린다.** PR 게이트가 이미 돌았고, 컴파일이 깨진
커밋은 `Dockerfile` 의 `bootJar` 단계에서 어차피 죽는다.

> ✅ **PR 은 이 역할을 아예 못 빌린다.** GitHub 이 PR 실행에 넣는 `sub` 는
> `…:pull_request` 라 `…:ref:refs/heads/dev`·`main` 과 안 맞는다. **포크에서 온 PR 이
> 우리 ECR 에 못 쓴다** — 의도해서 얻은 것은 아니지만 지켜야 할 성질이라 적어 둔다.

### 태그를 어디서 맞추나

박스는 지금도 `git pull --ff-only origin dev` 를 한다 (`deploy/app/README.md`).
그래서 **박스가 자기 `HEAD` 를 이미지 태그로 쓴다.**

```
Actions:  이미지를 github.sha 로 태그해 push
박스:     git pull → git rev-parse HEAD → 그 태그를 받아 띄운다
```

**돌아가는 코드와 돌아가는 이미지가 정의상 같아진다.** 되돌리기도 「옛 커밋으로 체크아웃하고
다시 배포」 하나로 통일된다 — 옛 이미지가 그 태그로 ECR 에 있다.

⚠️ CI 가 아직 안 끝났거나 이미지가 없는 커밋이면 `docker compose pull` 이 실패한다.
**조용히 옛 컨테이너로 돌아가지 말고 크게 죽어야 한다.**

### `IMMUTABLE` 을 워크플로가 다뤄야 한다

같은 커밋을 두 번 push 하면 실패한다 — **워크플로 재실행이 정확히 그 모양이다.**
push 전에 `DescribeImages` 로 보고 이미 있으면 건너뛴다. 역할에 그 권한을 넣어 뒀다.


⚠️ **관계없는 발견 하나:** `heymoa-ai` 의 CD 가 2026-09-01 05:12 실행에서 **실패**했다
(`APP-521` 머지분). 이 이슈와 무관하지만 ai 프로덕션이 그 커밋을 못 받았을 수 있다.

---

## 코드 변경 — 파일 여섯

**어디로 보내나:** `dev` 로 **별도 PR**이다. `pro-43` 에 안 얹는다 — 그 브랜치는 전사 세션
수명(APP-531)을 담고 있고, **배포 경로와 되돌리기가 섞이면 안 된다.** 배포가 잘못됐을 때
되돌리면 전사 수정까지 같이 빠진다.

### ① `.github/workflows/cd.yml` — 새 파일

```yaml
on:
  push:
    branches: [dev, main]
  workflow_dispatch:

permissions:
  id-token: write   # OIDC. 저장된 AWS 키가 없다
  contents: read

concurrency:
  group: cd-image-${{ github.ref }}
  cancel-in-progress: false      # ← 취소하면 그 커밋으로 못 되돌린다

jobs:
  image:
    runs-on: ubuntu-24.04-arm
```

단계 다섯이다.

| | 무엇 | 왜 |
|---|---|---|
| 1 | `configure-aws-credentials` → `heymoa-server-deploy-role` | |
| 2 | `amazon-ecr-login` | `registry` 출력을 뒤에서 쓴다 |
| 3 | **`describe-images` 로 이 SHA 가 이미 있나 본다** | 저장소가 `IMMUTABLE` 이라 재실행이 실패한다. **덮어쓰기를 켜는 게 아니라 건너뛴다** |
| 4 | `build-push-action` — `file: deploy/app/Dockerfile`, `provenance: false` | 아래 |
| 5 | 요약에 이미지 주소를 찍는다 | 배포하는 사람이 복사할 것 |

🔴 **`provenance: false` 가 없으면 수명주기 규칙과 물린다.** 기본값이면 buildx 가 이미지
인덱스와 **태그 없는** attestation manifest 를 같이 올리는데, 규칙 1번이 「태그 없는 것은
1일 뒤 삭제」라 그 자식을 지워 **태그는 남고 내용이 깨질** 수 있다. 증명이 필요 없으므로
아예 안 만든다.

⚠️ **레이어 캐시를 안 넣는다.** `cache-to: type=gha` 를 넣어도 Dockerfile 의
`--mount=type=cache,target=/root/.gradle` 는 안 실려서 **정작 비싼 Gradle 다운로드가 안
줄고**, 남는 이득은 `apt-get install ffmpeg` 층뿐이다. **빌드 시간을 안 쟀다** — 재고 나서
정한다.

### ② `.github/workflows/ci.yml` — 트리거만

> 🔴 **2026-09-02 정정 — 트리거만이 아니게 됐다.** `cd.yml` 이 이 파일의 두 번째 잡으로
> 접혔다. 근거는 위 「워크플로를 둘로 가른다」의 정정 블록에 있다.

```diff
 on:
-  workflow_dispatch:
+  pull_request:
+  push:
+    branches: [dev, main]
+  workflow_dispatch:
```

**나머지 잡은 한 줄도 안 고친다.** `spotlessCheck` · `build` · 테스트 리포트 · 커버리지
코멘트가 그대로다.

`cd.yml` 과 가르는 이유: 한 파일이면 PR 마다 **올리지도 못할** 이미지를 만든다.

> ✅ PR 은 이 역할을 아예 못 빌린다. GitHub 이 PR 실행에 넣는 `sub` 는 `…:pull_request` 라
> `…:ref:refs/heads/dev`·`main` 과 안 맞는다. **포크 PR 이 우리 ECR 에 못 쓴다.**

`cd.yml` 은 테스트를 다시 안 돌린다 — PR 게이트가 돌았고, 컴파일이 깨진 커밋은
`Dockerfile` 의 `bootJar` 단계에서 어차피 죽는다.

### ③ `deploy/app/compose.yml`

```diff
   api-server:
     container_name: heymoa-app
-    build:
-      context: ../..
-      dockerfile: deploy/app/Dockerfile
-    image: heymoa-app:local
+    image: ${APP_IMAGE:?APP_IMAGE is required}
```

**`:?` 다.** 비었을 때 예전 `heymoa-app:local` 로 조용히 돌아가는 것이 최악이라 크게 죽는다.

### ④ `deploy/app/deploy.sh`

`up -d --build` 를 걷고 셋을 넣는다.

```bash
commit_sha="$(git rev-parse HEAD)"
export APP_IMAGE="${ECR_REGISTRY}/${ECR_REPOSITORY}:${commit_sha}"

aws ecr get-login-password --region "${AWS_REGION}" \
    | docker login --username AWS --password-stdin "${ECR_REGISTRY}"

if ! docker compose -f "${COMPOSE_FILE}" pull api-server; then
    echo "이미지가 없습니다: ${APP_IMAGE}" >&2
    exit 1
fi

docker compose -f "${COMPOSE_FILE}" up -d api-server
```

**`pull` 을 `up` 과 따로 부른다.** `up` 에 맡기면 pull 실패가 「이미 있는 이미지로 그냥
진행」으로 흡수될 여지가 있고, 그러면 **옛 코드가 도는 채로 배포가 성공했다고 보고한다.**

`git` 을 필수 명령 목록(`aws docker jq`)에 더한다.

**태그가 박스의 `HEAD` 라는 것이 이 설계의 전부다.** 박스는 지금도 `git pull --ff-only
origin dev` 를 하므로, **돌아가는 코드와 돌아가는 이미지가 정의상 같다.** 되돌리기는
「옛 커밋으로 체크아웃하고 다시 배포」 하나로 통일된다.

### ⑤ 문서 셋 — 「CI 중단」 표기가 거짓이 된다

| 파일 | 무엇 |
|---|---|
| `AGENTS.md` | *"CI는 2026-08-01부터 잠정 중단"* → 되살아났음. `cd.yml` 설명 추가 |
| `harness/rules/testing.md` | 같은 문장 둘 (§무엇이 보이고 안 보이나 · §커밋 전) |
| `deploy/app/README.md` | 맨 앞 *"EC2에서는 Docker가 애플리케이션을 빌드하고 실행한다"* 와 `--build` 설명 |

## 무엇이 검증하나 — 그리고 무엇이 안 하나

🔴 **`deploy/` 아래는 어떤 도구도 안 본다** (`harness/rules/testing.md`). spotless 대상은
`src/**/*.kt` 와 `*.gradle.kts` 뿐이고, 테스트는 전부 `@ActiveProfiles("test")` 라 prod
프로파일이 한 번도 안 뜬다. **`./gradlew spotlessCheck build` 초록불이 이 변경의 검증이
아니다.**

그래서 손으로 확인한 것 (2026-09-01):

| | 결과 |
|---|---|
| `bash -n deploy/app/deploy.sh` | ✅ |
| `APP_IMAGE` 없이 `docker compose config` | ✅ `required variable APP_IMAGE is missing a value` 로 거절 |
| `APP_IMAGE` 있을 때 | ✅ `image: …/heymoa-server:abc123`, `build:` 스탠자 **0개** |
| `./gradlew spotlessCheck build` | ✅ (①②⑤ 는 이것도 안 본다) |

**배포 후에 볼 것:** `docker inspect heymoa-app --format '{{.Config.Image}}'` 가 ECR 주소이고
태그가 그 커밋 SHA 인지.

## 머지 순서에 함정이 하나 있다

`cd.yml` 은 **머지 커밋 자체**에서 돈다(Actions 는 push 되는 커밋의 워크플로 파일을 쓴다).
그래서 순서는 성립한다 — 다만 **CD 가 이미지를 굽는 데 몇 분 걸린다.**

```
머지 → CD 시작 → (몇 분) → 이미지 준비됨 → 배포 가능
                    ↑
              여기서 배포하면 ④가 크게 죽는다
```

죽는 것이 맞다(옛 코드가 도는 것보다 낫다). **머지 직후 첫 배포는 Actions 탭을 보고 한다.**
