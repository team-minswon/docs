---
draftId: PRO-51-I07
title: 녹음 경로의 부착·끊김·드레인·유실 위험을 로그로 남긴다 (server)
repository: heymoa-server
dependsOn: [PRO-51-I02, PRO-51-I04, PRO-51-I05]
---

# PRO-51-I07 — 녹음 경로의 부착·끊김·드레인·유실 위험을 로그로 남긴다 (server)

## 배경

배포·장애·연결 시험을 다시 보려면 한 녹음의 부착과 끊김을 시간순으로 되짚어야 한다. 지금은 끊김 이유·길이가 없고, 부착이 끝날 때 DB 줄에 남은 발화는 로그 없이 사라진다. 09-18 장애는 이 로그가 없어 원인 미상으로 닫혔다.

## 하는 것

- [ ] [관측](../observability.md)의 server 줄 표를 채운다: 부착·부착 끝·드레인·워치독·회의 종료 판정·못 쓴 발화 ERROR
- [ ] web 이 connect 헤더로 보낸 `reconnectReason`·`disconnectedMs`·`pendingChunks` 를 읽어 부착 줄에 싣는다. 없으면 `initial`. 길이·값 범위를 검증하고 틀리면 무시한다(신뢰 경계)
- [ ] 봉인 TRUNCATED 는 WARN 으로 올린다
- [ ] 줄마다 기존 형식(`한국어 사건: key=value`)과 키 이름을 따른다. 초 단위로 나는 줄은 만들지 않는다
- [ ] asyncapi 에 새 connect 헤더를 적는다

## 완료 기준

- [ ] 로그 줄을 검증하는 테스트(출력 캡처)로 사건별 키가 있는지 본다
- [ ] docker 재현기 판 하나의 server 로그로 [관측](../observability.md)의 LogQL 세 개가 기대한 줄을 돌려준다

## 관련 문서

- PRD: `projects/PRO-51-실시간-전사-끊김-복구/prd.md`
- 프로젝트 문서: [관측](../observability.md) · [결정 D-17](../결정.md#d-17)
