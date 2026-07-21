# APP-92 PM 문서·템플릿 구현 계획

## 목표

3인 팀이 실제로 유지할 수 있는 짧은 템플릿 네 개와 운영 규칙을 작성한다.

## 범위

- Notion: 회의·멘토링·결정 공통 기록 양식 1개
- Linear: 공통 이슈 양식 1개와 상태·Cycle·업무분장 규칙
- Slack: 요청·승인 스레드 양식 1개
- GitHub: PR 양식 1개와 branch·commit·merge 규칙

별도 Registry, 버전 관리, 자동 배포와 세분화된 양식은 만들지 않는다.

## 작업

1. 기존 도구별 README의 운영 검토 내용은 보존한다.
2. 반복되는 긴 예시는 네 canonical 템플릿 링크로 바꾼다.
3. Linear와 GitHub 규칙은 해당 README에 직접 정리한다.
4. `pm/` 내부 링크와 Markdown 형식을 검사한다.
5. APP-92를 연결해 `pm/`만 커밋한다.

## 검증

```bash
git diff --check -- pm
git status --short
```

템플릿 파일은 정확히 네 개여야 하며 APP-92 커밋에는 `pm/` 밖의 파일이 없어야 한다.
