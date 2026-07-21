# PM Documentation and Templates Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Notion·Linear·Calendar·`docs`·코드 저장소의 책임과 반복 업무를 표준화한 재사용 가능 PM 문서·템플릿을 만든다.

**Architecture:** `pm/README.md`를 단일 입구로 두고 원칙, 워크플로, 템플릿을 분리한다. 모든 문서는 Markdown이며 내용을 복제하지 않고 원본 링크를 사용한다. `pm/check.py`가 상대 링크, 금지 placeholder, 템플릿 필수 제목을 표준 라이브러리만으로 검사한다.

**Tech Stack:** Markdown, Python 3 표준 라이브러리, `unittest`

## Global Constraints

- Notion은 왜·무엇, Linear는 누가·언제, `docs`는 서비스 연결, 코드 저장소는 실제 구현의 단일 출처다.
- 기존 `contracts/`와 `superpowers/specs/` 내용을 복사하지 않고 링크한다.
- 템플릿은 짧고 사람이 직접 작성할 수 있어야 한다.
- Hermes가 파싱할 제목은 이 계획에 적힌 문자열을 그대로 사용한다.
- 미완성 표식이나 빈 링크를 배포 문서에 남기지 않는다.

---

## File Map

| 파일 | 책임 |
|---|---|
| `pm/README.md` | PM 문서 입구와 선택 안내 |
| `pm/operating-principles.md` | 단일 출처, 승인, 상태 규칙 |
| `pm/check.py` | 문서·템플릿 정적 검사 |
| `pm/test_check.py` | 검사기 자체 테스트 |
| `pm/workflows/daily-meeting.md` | 매일 13시 회의 운영 |
| `pm/workflows/documentation-sync.md` | Notion·Linear·docs 동기화 |
| `pm/workflows/agent-operations.md` | 요청형·정기 Agent 운영 |
| `pm/templates/product-brief.md` | 제품 문제·성과 정의 |
| `pm/templates/mvp-scope.md` | MVP 포함·제외·완료 기준 |
| `pm/templates/meeting-note.md` | 사람이 쓰는 짧은 회의록 |
| `pm/templates/decision-record.md` | 결정과 근거 기록 |
| `pm/templates/linear-issue.md` | 실행 가능한 이슈 작성 |
| `pm/templates/project-status.md` | 프로젝트 상태 보고 |
| `pm/templates/agent-action-proposal.md` | Agent 변경 미리보기·승인 |
| `pm/templates/coding-agent-task-packet.md` | 코딩 Agent 입력 패킷 |

### Task 1: PM 문서 검사기

**Files:**
- Create: `pm/check.py`
- Create: `pm/test_check.py`

**Interfaces:**
- Consumes: 명령행으로 전달된 Markdown 경로 목록
- Produces: `check_file(path: Path) -> list[str]`; 오류가 없으면 CLI 종료 코드 0

- [ ] **Step 1: 검사기 테스트 작성**

```python
# pm/test_check.py
import tempfile
import unittest
from pathlib import Path

from check import check_file


class CheckFileTest(unittest.TestCase):
    def write(self, root: Path, name: str, body: str) -> Path:
        path = root / name
        path.write_text(body, encoding="utf-8")
        return path

    def test_accepts_valid_relative_link(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            target = self.write(root, "target.md", "# Target\n")
            source = self.write(root, "source.md", f"# Source\n\n[Target]({target.name})\n")
            self.assertEqual([], check_file(source))

    def test_rejects_placeholder_and_broken_link(self):
        with tempfile.TemporaryDirectory() as tmp:
            source = self.write(Path(tmp), "source.md", "# Source\n\nTODO\n\n[Missing](missing.md)\n")
            errors = check_file(source)
            self.assertTrue(any("placeholder" in error for error in errors))
            self.assertTrue(any("broken link" in error for error in errors))


if __name__ == "__main__":
    unittest.main()
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `cd pm && python3 -m unittest test_check.py -v`

Expected: `ModuleNotFoundError: No module named 'check'`

- [ ] **Step 3: 최소 검사기 구현**

```python
# pm/check.py
import re
import sys
from pathlib import Path

PLACEHOLDER = re.compile(r"\b(TODO|TBD|FIXME)\b")
MARKDOWN_LINK = re.compile(r"\[[^]]+\]\(([^)]+)\)")


def check_file(path: Path) -> list[str]:
    text = path.read_text(encoding="utf-8")
    errors: list[str] = []
    if PLACEHOLDER.search(text):
        errors.append(f"{path}: placeholder found")
    for target in MARKDOWN_LINK.findall(text):
        if target.startswith(("http://", "https://", "#")):
            continue
        local = target.split("#", 1)[0]
        if not local or not (path.parent / local).resolve().exists():
            errors.append(f"{path}: broken link: {target}")
    return errors


def main(paths: list[str]) -> int:
    errors = [error for value in paths for error in check_file(Path(value))]
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```

- [ ] **Step 4: 검사기 테스트 통과 확인**

Run: `cd pm && python3 -m unittest test_check.py -v`

Expected: `Ran 2 tests` and `OK`

- [ ] **Step 5: 커밋**

```bash
git add pm/check.py pm/test_check.py
git commit -m "test: add PM documentation checker"
```

### Task 2: PM 문서 입구와 운영 원칙

**Files:**
- Create: `pm/README.md`
- Create: `pm/operating-principles.md`

**Interfaces:**
- Consumes: 승인된 설계 문서와 기존 계약 문서
- Produces: 모든 PM 문서가 링크하는 단일 운영 기준

- [ ] **Step 1: `pm/README.md` 작성**

정확히 다음 제목을 포함한다.

```markdown
# HeyMoa PM 문서

## 도구별 역할
## 문서 선택 가이드
## 반복 워크플로
## 템플릿
## 기술 문서
```

`## 기술 문서`에서 다음을 상대 링크로 연결한다.

```markdown
- [서비스 통신 계약](../contracts/README.md)
- [3-서비스 아키텍처 설계](../superpowers/specs/2026-07-21-heymoa-service-contracts-design.md)
- [AI 개발 워크플로 통합 설계](../designs/2026-07-21-ai-development-workflow-design.md)
```

- [ ] **Step 2: `pm/operating-principles.md` 작성**

정확히 다음 제목과 상태 값을 사용한다.

```markdown
# 운영 원칙

## 단일 출처
## 변경 승인
## Linear 상태 정의
## 문서 연결 규칙
## 완료의 정의
```

`## Linear 상태 정의`에는 다음 의미를 기록한다.

```markdown
- Backlog: 이번 목표에 포함할지 결정되지 않음
- Todo: 목표 범위에 포함됐고 바로 시작 가능
- In Progress: 담당자가 실제 작업 중
- In Review: PR 또는 결과 검증 대기
- Done: 완료 기준과 검증을 충족
```

- [ ] **Step 3: 문서 검사 실행**

Run: `python3 pm/check.py pm/README.md pm/operating-principles.md`

Expected: exit code 0, no output

- [ ] **Step 4: 커밋**

```bash
git add pm/README.md pm/operating-principles.md
git commit -m "docs: define PM operating principles"
```

### Task 3: 반복 워크플로

**Files:**
- Create: `pm/workflows/daily-meeting.md`
- Create: `pm/workflows/documentation-sync.md`
- Create: `pm/workflows/agent-operations.md`

**Interfaces:**
- Consumes: `pm/operating-principles.md`
- Produces: 사람과 Hermes가 같은 순서로 수행하는 절차

- [ ] **Step 1: 일일 회의 워크플로 작성**

`pm/workflows/daily-meeting.md`에 다음 제목과 시간 기준을 사용한다.

```markdown
# 일일 회의 워크플로

## 13:00 회의 전
## 회의 중 기록
## 14:00 Hermes 정리
## 사람 승인
## 완료 조건
## 예외 처리
```

회의 중 사람은 `meeting-note.md`의 안건, 결정, 작업, 질문만 작성한다. Hermes는 요약, 결정사항, 담당 작업 초안, 미해결 질문, Linear 차이를 만든다.

- [ ] **Step 2: 문서 동기화 워크플로 작성**

`pm/workflows/documentation-sync.md`에 다음 규칙을 명시한다.

```markdown
# 문서 동기화 워크플로

## 입력
## 차이 판정
## 변경 제안
## 승인과 반영
## 충돌 처리
```

Notion과 Linear이 충돌하면 자동 덮어쓰기하지 않는다. `agent-action-proposal.md`로 차이와 권장 원본을 제시한다.

- [ ] **Step 3: Agent 운영 워크플로 작성**

`pm/workflows/agent-operations.md`에 다음 제목을 사용한다.

```markdown
# Agent 운영 워크플로

## 요청형 조회
## 요청형 변경
## 정기 실행
## 코딩 Agent 위임
## 실패와 재시도
## 감사 기록
```

조회는 즉시 실행하고, 외부 쓰기는 Linear Agent Session에서 승인받은 뒤 실행한다.

- [ ] **Step 4: 워크플로 검사 실행**

Run: `python3 pm/check.py pm/workflows/*.md`

Expected: exit code 0, no output

- [ ] **Step 5: 커밋**

```bash
git add pm/workflows
git commit -m "docs: add PM operating workflows"
```

### Task 4: 제품·회의·결정 템플릿

**Files:**
- Create: `pm/templates/product-brief.md`
- Create: `pm/templates/mvp-scope.md`
- Create: `pm/templates/meeting-note.md`
- Create: `pm/templates/decision-record.md`

**Interfaces:**
- Consumes: 사람이 입력하는 제품·회의 정보
- Produces: Hermes가 고정 제목으로 읽을 수 있는 Markdown

- [ ] **Step 1: Product Brief 템플릿 작성**

```markdown
# Product Brief

## 해결할 문제
## 목표 사용자
## 기대 결과
## 성공 지표
## 범위
## 제외 범위
## 근거 링크
```

- [ ] **Step 2: MVP Scope 템플릿 작성**

```markdown
# MVP Scope

## 목표
## 핵심 사용자 흐름
## 포함
## 제외
## 기능별 완료 기준
## 출시 차단 조건
## Linear 프로젝트
```

- [ ] **Step 3: Meeting Note 템플릿 작성**

```markdown
# Meeting Note

- 일시:
- 참석자:
- Calendar:
- Linear 프로젝트:

## 안건
## 결정
## 작업
## 미해결 질문
## 참고 링크
```

- [ ] **Step 4: Decision Record 템플릿 작성**

```markdown
# Decision Record

- 날짜:
- 상태: Proposed | Accepted | Reversed
- 결정자:

## 배경
## 결정
## 이유
## 영향
## 대안
## 관련 링크
```

- [ ] **Step 5: 템플릿 검사 실행**

Run: `python3 pm/check.py pm/templates/product-brief.md pm/templates/mvp-scope.md pm/templates/meeting-note.md pm/templates/decision-record.md`

Expected: exit code 0, no output

- [ ] **Step 6: 커밋**

```bash
git add pm/templates/product-brief.md pm/templates/mvp-scope.md pm/templates/meeting-note.md pm/templates/decision-record.md
git commit -m "docs: add product and meeting templates"
```

### Task 5: 실행·상태·Agent 템플릿

**Files:**
- Create: `pm/templates/linear-issue.md`
- Create: `pm/templates/project-status.md`
- Create: `pm/templates/agent-action-proposal.md`
- Create: `pm/templates/coding-agent-task-packet.md`

**Interfaces:**
- Consumes: 결정된 제품 범위와 실행 요청
- Produces: Linear 이슈, 변경 승인, 코딩 Agent 입력

- [ ] **Step 1: Linear Issue 템플릿 작성**

```markdown
# Linear Issue

## 목표
## 배경
## 작업
## 완료 조건
## 제외 범위
## 의존성
## 근거 링크
```

- [ ] **Step 2: Project Status 템플릿 작성**

```markdown
# Project Status

- 기준일:
- 상태: On Track | At Risk | Off Track

## 이번 기간 완료
## 현재 진행
## 위험과 차단 요소
## 필요한 결정
## 다음 기간 목표
## Linear 링크
```

- [ ] **Step 3: Agent Action Proposal 템플릿 작성**

```markdown
# Agent Action Proposal

- 요청 ID:
- 상태: Proposed | Approved | Revised | Deferred | Executed | Failed
- 요청자:

## 근거
## 변경 대상
## 변경 전
## 변경 후
## 영향
## 필요한 승인
## 실행 결과
```

- [ ] **Step 4: Coding Agent Task Packet 템플릿 작성**

```markdown
# Coding Agent Task Packet

- Linear 이슈:
- 저장소:
- 기준 브랜치:
- 작업 브랜치:

## 목표
## 범위
## 수용 조건
## 필수 컨텍스트
## 금지 사항
## 승인 필요 작업
## 검증 명령
## 결과 형식
```

- [ ] **Step 5: 전체 PM 문서 검사 실행**

Run: `python3 pm/check.py $(find pm -name '*.md' -type f)`

Expected: exit code 0, no output

- [ ] **Step 6: 전체 테스트 실행**

Run: `cd pm && python3 -m unittest test_check.py -v`

Expected: `Ran 2 tests` and `OK`

- [ ] **Step 7: 커밋**

```bash
git add pm/templates pm/README.md
git commit -m "docs: add reusable PM execution templates"
```

### Task 6: APP-92 완료 검증

**Files:**
- Modify: `pm/README.md`

**Interfaces:**
- Consumes: Task 1~5 결과
- Produces: APP-92에 첨부할 검증 결과

- [ ] **Step 1: README 링크 목록과 실제 파일 비교**

Run: `find pm -maxdepth 3 -type f | sort`

Expected: File Map에 정의한 모든 파일이 존재하고 `.superpowers/` 파일은 포함되지 않음

- [ ] **Step 2: 전체 검사 재실행**

Run: `python3 pm/check.py $(find pm -name '*.md' -type f)`

Expected: exit code 0, no output

- [ ] **Step 3: Git diff 검사**

Run: `git diff --check`

Expected: exit code 0, no output

- [ ] **Step 4: 최종 커밋**

```bash
git add pm
git commit -m "docs: complete PM documentation system"
```
