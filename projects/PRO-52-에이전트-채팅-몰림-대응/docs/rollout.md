# 출시 — 순서와 롤백

```mermaid
flowchart LR
    DOCS["docs 계약 429"] --> SERVER["server 배포"] --> AI["ai 배포"] --> WEB["web 배포(변경 없으면 그대로)"]
```

- **server 먼저.** 새 ai 의 429 를 옛 server 는 재시도 없는 거절(`UPSTREAM_REJECTED`)로 굳힌다. 새 server 는 옛 ai(429 를 안 냄)와 섞여도 동작한다.
- **docs 계약 먼저.** ai 계약 시험이 docs `origin/main` 을 읽는다.
- 배포마다 `운영 SHA..배포 SHA` 로 딸려 나가는 변경을 먼저 본다.
- 롤백: 저장소별 이전 이미지로 되돌린다. 자리 상한만 풀려면 정책 파일의 `max_running_turns` 값을 올린다.
