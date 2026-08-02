# AGENTS.md — 이 저장소에서 에이전트가 지킬 규칙

`team-minswon/docs`는 **문서 전용** 저장소다. 코드·빌드·테스트가 없다. 제품 판단(`pm/`), 교차 서비스 설계(`superpowers/`), 단계별 구현 아키텍처와 서비스 계약(`develop/MVP{n}/`, 계약은 그 아래 `contracts/`)만 담는다.

## 1. 탐색은 INDEX.md에서 시작한다

**저장소 전체를 grep하기 전에 `INDEX.md`를 먼저 읽는다.**

```
INDEX.md                    ← 여기서 시작
 └ pm/INDEX.md              ← 층위 선택
    └ pm/2-product/INDEX.md ← 파일 선택
       └ domain-model.md    ← 읽는다
```

- 루트 [INDEX.md](INDEX.md)에 **"자주 찾는 문서"** 표가 있다. 대부분의 질문은 여기서 한 번에 끝난다.
- 각 INDEX의 "이럴 때 읽는다" 열이 라우팅 신호다. 제목만 보고 추측하지 말고 이 열을 읽는다.
- INDEX에 없는 파일을 찾고 있다면 두 가지 중 하나다 — 그 파일이 없거나, **INDEX가 낡았다**. 후자면 아래 2번을 실행한다.
- 파일을 통째로 읽기 전에 INDEX의 한 줄 설명으로 필요한 문서인지 판단한다. 이 저장소의 문서는 길다.

### INDEX.md와 README.md의 역할

| 파일 | 무엇 | 누구를 위해 |
|---|---|---|
| `INDEX.md` | 그 폴더의 **파일 목록** — 파일명 · 한 줄 내용 · 언제 읽나 | 에이전트 라우팅 |
| `README.md` | 그 폴더의 **서술** — 왜 존재하나, 규칙, 관계, 경계 | 사람의 이해 |

같은 내용을 양쪽에 쓰지 않는다. 판단 근거는 README, 파일 위치는 INDEX.

## 2. 인덱스 갱신은 선택이 아니다

문서를 **추가·이동·삭제·개명**하면 **같은 커밋에서** 인덱스를 고친다.

- 해당 폴더의 `INDEX.md`에 행을 추가/수정/삭제한다. 한 줄 내용과 "이럴 때 읽는다"를 반드시 채운다 — 빈 칸은 인덱스를 무용하게 만든다.
- 상위 폴더 INDEX에 그 폴더의 설명이 있으면 함께 본다 (항목 수·성격이 바뀌었는지).
- **새 폴더**를 만들면: 상위 INDEX에 행 추가 + 그 폴더에 `INDEX.md` 생성.
- **폴더를 옮기면**: `git mv`로 옮기고, 루트 [README.md](README.md)의 **이관 원장**에 행을 추가한다.
- 루트 INDEX의 "자주 찾는 문서"는 진짜 자주 찾는 것만 유지한다. 전부 나열하면 목록이 죽는다.

인덱스를 고치지 않은 문서 추가는 미완성 작업이다.

### INDEX.md를 두는 위치

최상위 폴더와 **`README.md`를 가진 폴더**에 둔다. `templates/`·`competitive/`·`designs/`·`specs/`처럼 얕은 수집 폴더는 별도 INDEX를 만들지 않고 **가장 가까운 상위 INDEX에 파일을 나열**한다. 파일 2~4개짜리 폴더마다 인덱스를 두면 갱신 부담만 늘고 아무도 안 고친다.

## 3. 정본과 우선순위

```
pm/                          무엇을 왜 만드나 (제품 판단의 정본)
 └ pm/tools/                 어떤 도구로 굴리나 — 원본을 소유하지 않는다
superpowers/                 교차 서비스 설계·이슈 분해
develop/MVP{n}/              그 단계를 실제로 어떻게 만들었나
 └ develop/MVP{n}/contracts/ 서비스가 어떻게 연결되나 (계약 registry)
각 구현 repo                  코드 — 최종 정본
```

- 충돌 시: **`pm/` > `superpowers/specs` > `develop/MVP{n}/contracts`**. 계약은 구현을 비추는 산출물이다.
- 같은 사실을 두 곳에 복사하지 않는다. 어느 쪽이 원본인지만 명시한다.
- 문서와 실물이 어긋난 것을 발견하면 [pm/2-product/open-issues.md](pm/2-product/open-issues.md)에 **등재 규격 4요소**(문서 인용 · 코드 인용 · 영향받는 주체 · 구체 수정)를 갖춰 등재한다. 4요소를 못 채우면 발견이 아니라 조사할 질문이다.

### 3.1. `pm/`은 최종 기획이다

- `pm/`의 명세·요구사항에 **MVP 단계를 쓰지 않는다.** 단계 배정의 정본은 [pm/DECISIONS.md](pm/DECISIONS.md)의 **S층**, 이번 스프린트 범위는 `pm/6-sprints/mvp-N-plan.md`다.
- 명세에 단계를 박으면 "3주에 안 되니까 최종안도 줄이자"가 되어 최종 제품이 영원히 설계되지 않는다. 최종안이 MVP를 과대하게 만들거나 MVP 제약이 최종안을 축소하는 **양방향 오염**을 막는다.
- "언제 만드나"는 `pm/` 명세에서 제거한다. "지금 어떤 상태인가"·"왜 그렇게 판단했나"·"무엇에 의존하나"는 유지한다.

### 3.2. 기획 문서와 개발 문서는 독자로 나눈다

| 독자·목적 | 위치 | 담는 것 |
|---|---|---|
| 기획·심사·팀 전체가 제품을 판단 | `pm/` | 제품 판단·동작 규칙·권한·원칙 대응·지표 정의·개인정보 원칙 |
| 개발자가 해당 단계를 구현 | `develop/MVP{n}/` | DDL·SQL·테이블 스키마·API 시그니처·라이브러리 선택·코드 |

- `pm/`에는 DDL·SQL·테이블 스키마·API 시그니처·라이브러리 선택·코드를 쓰지 않는다.
- 같은 주제가 양쪽에 필요하면 **판단은 `pm/`, 구현은 `develop/`**에 두고 서로 링크한다. 어긋나면 `pm/`이 정본이다.
- 예: 제품 계측 판단은 [pm/2-product/analytics-spec.md](pm/2-product/analytics-spec.md), 구현 스키마는 [develop/MVP2/analytics/measurement-schema.md](develop/MVP2/analytics/measurement-schema.md)에 둔다.

## 4. develop/MVP{n}/contracts/ 를 만질 때

**지금 정본은 [develop/MVP2/contracts/](develop/MVP2/contracts/INDEX.md)다.** `develop/MVP1/contracts/`는 2026-08-02에 동결됐다 — 그 시점 기록이므로 소급 수정하지 않는다.

**수정 전 [develop/MVP2/contracts/README.md](develop/MVP2/contracts/README.md)의 원본·미러 방향을 확인한다.** (경로는 두 번 옮겨졌다 — 저장소 루트 `contracts/` → `MVP1/contracts/`(2026-07-26) → `MVP2/contracts/`(2026-08-02). 파일명과 원본·미러 성격은 두 번 다 그대로다. 이력은 [README.md](README.md)의 이관 원장.)

**이 저장소는 브랜치가 `main` 하나다.** PR 없이 `main`에 바로 push한다 — `dev`는 2026-08-02에 병합하고 지웠다.

- `openapi3-server.yml`은 heymoa-server 빌드 **생성물**이다. 손으로 고치면 다음 생성에서 덮인다.
- `asyncapi-web-server.yml`은 합본 — 전사 STOMP 구간은 미러, agent 채팅 SSE 구간은 이 파일이 원본이다. 어느 구간을 고치는지 먼저 확인한다.
- 계약을 바꿨으면 관련 repo PR과 Linear에 그 **commit SHA**를 남긴다.

## 5. 문서를 쓸 때

- **언어: 한국어.** 기술 용어·식별자는 원문 유지.
- 한국어 어순과 능동형을 우선한다. 영어 문장을 단어 단위로 옮기지 않는다.
- 명사형·수동태·불필요한 외래어를 줄이고, 긴 문장은 판단 단위로 나눈다.
- 코드·식별자·공식 제품명은 원문을 유지하고, 확인한 사실과 제안은 어조로도 구분한다.
- 모든 문서 상단에 갱신일 또는 조사일을 둔다. 리서치 문서는 조사일이 없으면 신뢰할 수 없다.
- **확인한 사실과 제안을 구분해서 쓴다.** `pm/tools/`의 기존 문서가 이 방식을 따른다 ("관찰된 문제"는 사실, "집중할 지점" 이후는 제안).
- 실행하지 않은 검증을 성공처럼 쓰지 않는다. 설치·설정은 **실제로 적용한 뒤에만** 적용된 것으로 표시한다.
- 링크는 상대 경로. 이관 후에는 전수 검증한다. 단, `develop/MVP*/decision/mirrors/**`의 원문 사본은 원본 저장소 기준 상대 링크를 byte-identical로 보존하므로 **본문을 검사에서 제외하고 `INDEX.md`만 검사**한다:

```bash
python3 - <<'PY'
import re, pathlib, urllib.parse
files=[p for p in pathlib.Path(".").rglob("*") if p.suffix in (".md",".html") and ".git" not in p.parts and ("mirrors" not in p.parts or p.name=="INDEX.md")]
pat=re.compile(r'\[[^\]]*\]\(([^)\s]+)\)'); bad=[]
for f in files:
    for m in pat.finditer(f.read_text()):
        t=m.group(1)
        if t.startswith(("http://","https://","#","mailto:")): continue
        t=urllib.parse.unquote(t.split("#")[0])
        if t and not (f.parent/t).resolve().exists(): bad.append(f"{f}\t{m.group(1)}")
print(f"파일 {len(files)} / 깨진 링크 {len(bad)}")
[print("  ✗",b) for b in bad]
PY
```

## 6. 하지 않을 것

- 번호 체계 변경 — `FR-{n}`, `US-{에픽}.{번호}`, `E{n}`, `S{n}`은 **영구 불변**이다. 폐기는 상태 표기(`❌`)로 하고 번호를 재사용하지 않는다.
- `pm/6-sprints/mvp-N-baseline.md`·`mvp-N-review.md` 수정 — 작성 후 불변인 스냅숏이다. 정정이 필요하면 다음 리뷰에 적는다.
- 진행 중인 `mvp-N-plan.md` 수정 — 변경은 리뷰에 기록한다.
- 커밋·push — 사용자가 요청할 때만 한다.
- 이관만을 위한 대규모 외부 참조 수정 — 루트 README 이관 원장의 체크박스로 추적하고, 그 도구를 만질 일이 생겼을 때 함께 고친다.
