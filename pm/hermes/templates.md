# Hermes PM 재사용 템플릿

사람이 Slack에서 검토하고 Hermes가 구조적으로 읽을 수 있는 최소 형식이다. 알 수 없는 값은 추측하지 않고 `미확정`으로 적는다.

## 회의 전 준비

```markdown
# 회의 준비 — [YYYY-MM-DD]

## 수집 범위
- 이전 회의: [링크]
- 조회 시각: [KST 시각]
- Linear: [팀 또는 프로젝트]
- repos: [저장소와 기준 commit]
- Notion: [조회한 페이지]

## 구현 변경
- [변경 요약] — [repo / commit / 파일]

## Linear 변경
- [이슈] [변경 전 → 변경 후] — [링크]

## 문서 변경
- [변경 요약] — [Notion 또는 docs 링크]

## 불일치
- [원본 A]와 [원본 B]의 차이

## 오늘 안건
1. [결정하거나 확인할 내용]

## 제안 Action
- A1. [대상] [변경 내용]
- A2. [대상] [변경 내용]

## 승인
- 전체: `승인 전체 / [Proposal Hash]`
- 선택: `승인 A1 A2 / [Proposal Hash]`
- 수정: `A2 수정: [내용]`
- 보류: `보류 A2`
```

## Agent Action Proposal

```markdown
# Agent Action Proposal

## Proposal
- Hash: [Proposal Hash]
- 요청자: [Slack Member ID]
- 생성 시각: [KST 시각]

## 근거
- [원본 종류]: [URL 또는 repo / commit / 파일]

## Action
### A1
- 대상: [Notion 또는 Linear]
- 작업: [생성 또는 수정]
- 변경 전: [현재 값]
- 변경 후: [제안 값]
- 영향: [사용자와 문서에 미치는 영향]

## 미확정
- [승인 전에 답이 필요한 질문]

## 승인 방법
- `승인 A1 / [Proposal Hash]`
- `A1 수정: [내용]`
- `보류 A1`
```

## Notion 회의록

```markdown
# [YYYY-MM-DD] 데일리 회의

> 상태: AI 초안 | 회의 중 | 확정

## 회의 전 변경사항
### 구현 변경
- [repo 근거가 있는 변경]

### Linear 변경
- [이슈 상태·담당자·기한 변경]

### 문서 변경
- [Notion 또는 docs 변경]

## 오늘 안건
- [논의할 항목]

## 결정사항
- [사람이 확정한 결정과 이유]

## 작업 후보
- [작업] / 담당: [이름 또는 미확정] / 기한: [날짜 또는 미확정]

## 미확정 질문
- [질문]

## 관련 링크
- [Linear]
- [repo / commit / 파일]
- [Notion 또는 docs]
```

Hermes는 `회의 전 변경사항`과 `작업 후보`를 초안으로 채울 수 있다. `결정사항`은 회의 중 사람이 작성하거나, 회의 후 사람이 승인한 내용만 반영한다.

## Linear 이슈

```markdown
## 배경과 근거
- 문제 또는 결정: [요약]
- 회의·Notion: [링크]
- repo 근거: [repo / commit / 파일]

## 목표
[완료 후 달라지는 결과]

## 범위
- 포함: [구현하거나 확인할 내용]
- 제외: [이번 이슈에서 하지 않을 내용]

## 완료 조건
- [검증 가능한 조건]

## 담당과 일정
- 담당자: [이름 또는 미확정]
- 기한: [날짜 또는 미확정]

## 미확정
- [작업 시작 전에 확인할 질문]
```

## 프로필 실행 패킷

```markdown
# Approved Action

- Action ID: [Action ID]
- Proposal Hash: [Proposal Hash]
- 승인자: [Slack Member ID]
- 승인 메시지: [Slack thread permalink]
- 대상: [Notion 또는 Linear]
- 작업: [생성 또는 수정]
- payload: [승인된 필드와 값]
- source revisions: [updatedAt / last_edited_time / commit SHA]
- 성공 조건: [생성된 URL 또는 확인할 최종 값]
- 금지 사항: [삭제, 범위 밖 수정 등]
```

담당 프로필은 실행 전에 source revisions를 다시 확인한다. 값이 달라졌으면 쓰지 않고 새 Proposal이 필요하다고 보고한다.
