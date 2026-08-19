# AGENTS.md — 에이전트 작업 규칙

갱신: 2026-08-19

`team-minswon/docs`는 **문서 전용** 저장소다. 코드·빌드·테스트가 없다.

지금 최상위는 일곱이다.

| 폴더 | 무엇 |
|---|---|
| `product/` | 제품의 의도 — 비전·로드맵·유저플로우·요구사항·결정 원장 |
| `architecture/` | 무엇이 무엇에 붙나 — IA·AA·SA·CA |
| `flows/` | 무엇이 어떤 순서로 일어나나 — 회의 처리 흐름·AI Agent 실행 구조 |
| `adr/` | 설계 결정 기록 — 번호가 곧 식별자다 |
| `contracts/` | web·server·ai 사이 통신 계약의 단일 출처 |
| `projects/` | Linear 프로젝트별 기획·이슈 초안 |
| `site/` | 위 문서를 발행하는 Docusaurus 사이트 |

배경은 [README.md](README.md), 프로젝트 전제는 [CLAUDE.md](CLAUDE.md)에 있다.

## 1. 탐색

**폴더의 `README.md`부터 읽는다.** 각 폴더의 README가 그 폴더에 무엇이 왜 있는지 서술한다.

`INDEX.md`를 폴더마다 두던 방식은 **2026-08-11에 폐기했다.** 문서를 추가할 때마다 사람이 표를 고쳐야 했다. 고치지 않으면 인덱스가 조용히 거짓말을 했다 — 폐기 직전 네 곳이 낡아 있었고 같은 기능 요구사항 개수가 세 문서에서 각각 달랐다.

- **`INDEX.md`를 새로 만들지 않는다.** 목록·순서·사이드바는 소스 바깥의 발행 계층이 생성한다.
- 소스에 남기는 것은 사람이 읽는 산문뿐이다.

## 2. 정본과 우선순위

```
product/          무엇을 왜 만드나 (제품 의도의 정본)
architecture/     지금 무엇이 어떻게 돌아가는가 (구조의 정본)
flows/            그 구조 위에서 일이 어떤 순서로 일어나는가
contracts/        repo 사이 스키마의 단일 출처
각 구현 repo       코드 — 최종 정본
```

- 같은 사실을 두 곳에 쓰지 않는다. 필요하면 링크한다. 두 곳에 쓰면 한쪽이 반드시 낡는다.
- 옛 문서에서 내용을 가져와 다시 쓸 때, 그대로 옮기지 말고 **지금도 참인지 확인한다.** 확인 못 한 것은 "미확인"으로 남긴다.

### 2.1. `product/`의 위상 — 최종 기획

- `product/`의 명세·요구사항에 **MVP 단계를 쓰지 않는다.** 단계는 `product/roadmap/`과 결정 원장의 S층이 독점한다.
- 명세에 단계를 박으면 "3주에 안 되니까 최종안도 줄이자"가 되어 최종 제품이 영원히 설계되지 않는다. 최종안이 MVP를 과대하게 만들거나 MVP 제약이 최종안을 축소하는 **양방향 오염**을 막는다.
- "언제 만드나"는 명세에서 제거한다. "지금 어떤 상태인가"·"왜 그렇게 판단했나"·"무엇에 의존하나"는 유지한다.

### 2.2. 기획 문서와 개발 문서의 분리 기준 — 독자

| 독자·목적 | 위치 | 담는 것 |
|---|---|---|
| 기획·심사·팀 전체가 제품을 판단 | `product/` | 제품 판단·동작 규칙·권한·원칙 대응·지표 정의·개인정보 원칙 |
| 개발자가 구현 | 각 구현 repo의 `docs/` | DDL·SQL·테이블 스키마·API 시그니처·라이브러리 선택·코드 |

`product/`에는 DDL·SQL·테이블 스키마·API 시그니처·라이브러리 선택·코드를 쓰지 않는다. 같은 주제가 양쪽에 필요하면 **판단은 `product/`, 구현은 repo**에 두고 서로 링크한다.

## 3. 이력 기록 원칙

문서 하단에 손으로 쓰는 "변경 이력" 표를 **만들지 않는다.** 반드시 낡는다. 문서는 최신 상태만 진다.

| 무엇 | 어디에 남나 |
|---|---|
| 언제·누가 바꿨나 | git. 발행 계층이 커밋에서 뽑아 문서에 주입한다 |
| 왜 그렇게 정했나 | 결정 원장 한 곳. 본문은 **결정 이름으로 링크**한다 — 번호를 노출하지 않는다 |
| 경로가 어떻게 바뀌었나 | git. 폴더 이동은 `git mv`로 해 이력을 남긴다 |

결정 참조는 이름을 링크 문구로, 원장의 명시 앵커를 대상으로 쓴다. 제목을 다듬어도 앵커가 불변이므로 참조가 조용히 틀리지 않는다.

```markdown
[대기업을 타깃에서 제외한다](product/ledger/decisions.md#대기업을-타깃에서-제외한다)
```

**결정 제목을 고칠 때는 원장에 `<a id="...">`로 옛 앵커를 남긴다.** 헤딩 자동 슬러그에만 기대면 제목을 다듬는 순간 그 결정을 딛던 문장들이 아무 오류 없이 끊긴다. 아래 검증이 그때 잡아준다.

예외는 저장소 루트 README의 변경 이력이다. 구조 변경은 git log로 재구성하기 어려워 그것만 사람이 적는다.

## 4. 작성 원칙

- **언어: 한국어.** 기술 용어·식별자는 원문 유지.
- 한국어 어순과 능동형을 우선한다. 영어 문장을 단어 단위로 옮기지 않는다.
- 명사형·수동태·불필요한 외래어를 줄이고 긴 문장은 판단 단위로 나눈다.
- 모든 문서 상단에 갱신일 또는 조사일을 둔다. 리서치 문서는 조사일이 없으면 신뢰할 수 없다.
- **확인한 사실 · 설계 전제 · 미확인을 구분해서 쓴다.** 추정을 사실로 승격하지 않는다. 전제는 뒤집힐 조건과 함께 적는다.
- 출처 없는 수치를 쓰지 않는다. 확인 못 한 것은 **"미확인"**으로 남긴다. 지어낸 숫자는 문서 전체를 무효화한다.
- 실행하지 않은 검증을 성공처럼 쓰지 않는다. 설치·설정은 **실제로 적용한 뒤에만** 적용된 것으로 표시한다.
- 링크는 상대 경로. 이관 후에는 전수 검증한다.

### 링크 전수 검증

파일 존재와 **앵커 존재를 함께** 본다. 결정 참조가 앵커에 실리므로 파일만 검사하면 3절 규칙이 지켜지는지 알 수 없다.

```bash
python3 - <<'PY'
import re, pathlib, urllib.parse
LINK=re.compile(r'\[[^\]]*\]\(([^)\s]+)\)'); FENCE=re.compile(r'^```.*?^```',re.M|re.S)
EXPL=re.compile(r'<a\s+(?:id|name)\s*=\s*["\']([^"\']+)["\']',re.I); HEAD=re.compile(r'^#{1,6}\s+(.*?)\s*#*$',re.M)
def slug(t):
    t=re.sub(r'<[^>]+>','',t); t=re.sub(r'!?\[([^\]]*)\]\([^)]*\)',r'\1',t); t=re.sub(r'[`*_~]','',t)
    t=re.sub(r'[^\w\s-]','',t.strip().lower(),flags=re.U)   # 공백 1개 = 하이픈 1개. 합치면 오탐
    return re.sub(r'[\t\n\r\f\v]',' ',t).replace(' ','-')
cache={}
def anchors(p):
    if p not in cache:
        try: x=p.read_text()
        except Exception: x=''
        cache[p]={a.lower() for a in EXPL.findall(x)}|{slug(h) for h in HEAD.findall(FENCE.sub('',x))}
    return cache[p]
SKIP={".git","node_modules","build",".docusaurus"}
files=[p for p in pathlib.Path(".").rglob("*") if p.suffix in (".md",".html") and not SKIP & set(p.parts)]
bad={'파일':[], '앵커':[]}
for f in files:
    body=FENCE.sub('',f.read_text())                        # 코드블록 안 예시는 링크가 아니다
    for m in LINK.finditer(body):
        raw=m.group(1)
        if raw.startswith(("http://","https://","mailto:")): continue
        t,_,frag=raw.partition("#"); t=urllib.parse.unquote(t); frag=urllib.parse.unquote(frag).lower()
        d=(f.parent/t).resolve() if t else f
        if t and not d.exists(): bad['파일'].append((f,raw))
        elif frag and d.suffix==".md" and frag not in anchors(d): bad['앵커'].append((f,raw))
fail=0
for k,v in bad.items():
    fail+=len(v)
    print(f"깨진 {k} 링크: {len(v)}")
    for f,raw in v: print(f"  ✗ {f}\t{raw}")
print(f"파일 {len(files)}")
raise SystemExit(1 if fail else 0)
PY
```

폴더를 옮겼다면 **이동 전후를 대조한다.** 원래 깨져 있던 것과 이번 이동이 깨뜨린 것을 섞으면 아무것도 판정할 수 없다.

## 5. 동시 작업 규칙

이 저장소는 브랜치가 `main` 하나이고 여러 세션이 **워킹 트리 하나를 공유**하기도 한다.

- 파일을 만지기 시작하면 **어느 경로인지 먼저 알린다.**
- 커밋 직전에 한 번 더 알린다.
- 브랜치 전환·`stash`·`reset`·`checkout --`·`clean`처럼 **트리 전체를 흔드는 조작은 실행 전에 알린다.** 상대가 편집 중인 파일이 통째로 사라진다.
- 커밋은 `git add <경로>`로 자기가 만진 파일만 스테이징한다. `git add -A`·`commit -a`는 남의 작업 중 변경을 삼킨다.

## 6. 금지 사항

- **`INDEX.md` 신설** — 1절 참조. 탐색은 소스 바깥에서 생성한다.
- 번호 체계 변경 — `FR-{n}`, `US-{에픽}.{번호}`, `E{n}`, `S{n}`은 **영구 불변**이다. 폐기는 상태 표기(`❌`)로 하고 번호를 재사용하지 않는다.
- 이관만을 위한 대규모 외부 참조 수정 — 그 도구를 만질 일이 생겼을 때 함께 고친다.
- 커밋·push — **사용자가 요청할 때만** 한다.
