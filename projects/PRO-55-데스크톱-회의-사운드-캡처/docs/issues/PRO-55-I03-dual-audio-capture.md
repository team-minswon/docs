---
draftId: PRO-55-I03
title: 마이크와 시스템 소리 캡처 및 기존 PCM 전사 연결
repository: heymoa-web
dependsOn: [PRO-55-I01]
---

# PRO-55-I03 — 마이크와 시스템 소리 캡처 및 기존 PCM 전사 연결

갱신: 2026-10-05

## 배경

기존 캡처는 마이크만 요청하며 한 audio track 상태만 감시합니다.

## 하는 것

- [ ] Electron display media grant와 시스템 입력·마이크를 동일 AudioContext로 믹싱합니다.
- [ ] 기존 PCM 형식과 captureSamples 좌표·batcher·ACK 재전송을 유지합니다.
- [ ] 입력별 상태·음량·권한 실패·중단·비동기 시작 취소·자원 해제를 구현합니다.
- [ ] I01에서 확정한 Electron·OS·CPU 지원 행렬의 capability를 확인하고 미지원 환경에서는 캡처 시작을 차단하며 안내합니다.

## 안 하는 것

특정 앱 오디오 선택·회의 자동 감지는 별도 capability로 후속 검토합니다.

## 완료 기준

- [ ] 실제 macOS packaged app에서 시스템 음원과 마이크 각각 nonzero PCM
- [ ] 권한 거부·track 부재·입력 ended·start-stop race 때 거짓 정상 표시 없음
- [ ] 16kHz 모노 PCM 계약과 브라우저 마이크 회귀·재연결 검증

## 관련 문서

- [PRD](../../prd.md)
- [책임 경계](../architecture.md)
- [앱 계약](../contract.md)
- [보안](../security.md)
- [출시](../rollout.md)
- [검증](../qa.md)
