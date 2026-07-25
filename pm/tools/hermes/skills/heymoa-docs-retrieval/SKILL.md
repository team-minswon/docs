---
name: heymoa-docs-retrieval
description: Use for HeyMoa project or codebase questions from Slack. Start from the pinned docs/main corpus, then verify implementation only when needed.
---

# HeyMoa Docs Retrieval

## Source routing

프로젝트·코드베이스 질문은 docs에서 시작한다.

- `docs`: 제품, 설계, 계약, 결정, 계획, 운영 지식의 공식 1차 소스다.
- `implementation repository`: 실제 코드, 테스트와 현재 동작의 최종 검증 소스다.
- Knowledge Graph: 코드 구조·관계·영향 범위의 보조 탐색 자료다. 실제 코드를 대체하지 않는다.
- Notion: 회의 원문, 논의 맥락과 아직 공식 문서가 아닌 결정 후보의 정본이다.
- Linear: 담당자, 상태, 우선순위, 기한과 cycle의 정본이다.
- Slack: 요청, 질의응답, 제안, 승인과 결과 전달의 대화 기록이다.

목표·사용자·기능·architecture·contract·decision 질문에서 Notion이나 Linear를 먼저 조회하지 않는다. 담당자·상태·기한은 Linear를, 특정 회의에서 나온 말은 Notion을 우선한다.

## Retrieval

1. `origin/main`을 fetch하고 40자리 main SHA로 고정한다. 실패하면 마지막 snapshot을 현재 공식 상태처럼 말하지 않는다.
2. 루트 `INDEX.md`에서 시작해 “이럴 때 읽는다”를 따라 관련 하위 `INDEX.md`를 읽는다.
3. 부족하면 같은 SHA의 전체 corpus 검색을 수행한다. 특정 폴더 allowlist를 두지 않는다.
4. 선택 원문만 같은 SHA에서 다시 읽고 사실·제안·문서 상태를 구분한다.
5. 답변에 `OFFICIAL`, main SHA와 근거 Git path를 표시한다.

열린 docs PR은 별도 SHA에서 조회하고 `PROVISIONAL`로 표시한다. 공식 main과 섞거나 반영된 사실처럼 말하지 않는다.

```bash
python3 scripts/docs_brain.py --repo /home/soma/Project/docs snapshot
python3 scripts/docs_brain.py --repo /home/soma/Project/docs retrieve --revision "$SHA" --query "$QUERY" --limit 8
python3 scripts/docs_brain.py --repo /home/soma/Project/docs read --revision "$SHA" --path "$PATH"
```

## Delegation and actions

문서와 Knowledge Graph만으로 코드 구현 사실을 확정할 수 없을 때 Codex에 read-only 확인을 위임한다. push, merge, cron 변경, 수동 full 분석과 외부 쓰기는 `heymoa-pm`의 Proposal·승인 정책을 따른다.

답변 형식:

```text
상태: OFFICIAL
기준: docs/main @ <40자리 SHA>

답변:
...

근거:
- path/to/document.md
```
