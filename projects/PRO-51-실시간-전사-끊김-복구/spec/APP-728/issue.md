# 드레인 이음매: <end> 뒤 구간을 새 갈래가 S3 에서 다시 전사한다

> Linear APP-728 · Done · heymoa-server, Bug · 생성 2026-09-27 · 완료 2026-09-28
> 프로젝트: [PRO-51] 실시간 전사 끊김 복구
> 연결: [APP-728] 배포 때 두 스트림을 겹쳐 이음매 말이 깨지지 않게 한다 — https://github.com/team-minswon/heymoa-server/pull/285
> 연결: [APP-728] 드레인 이음매: 자른 뒤 구간을 새 서버가 S3 에서 다시 전사한다 — https://github.com/team-minswon/heymoa-server/pull/281
> 연결: [APP-728] D-32 이음매 중복은 고친다 — https://github.com/team-minswon/docs/pull/112

## 증상

1안([APP-725](https://linear.app/minswon/issue/APP-725/배포-이음매에서-반쪽-단어가-틀리게-확정되고-새-스트림이-같은-단어를-다시-적는다), D-30)은 `<end>` 에서 넘기지만, `<end>` 도착(약 0.7초) + flush(약 0.5초) 안에 다음 문장이 시작되면 그 앞 한두 단어가 옛 갈래에 걸려 잘리거나 겹친다.

이음매 중복은 받아들인 한계가 아니다. 고칠 수 있으면 고친다(사용자, 09-27).

## 안

1. 옛 갈래: `<end>` 시각 E 를 세션에 남기고, E 뒤 토큰은 저장하지 않는다
2. 새 갈래: 서버가 보낸 재부착으로 붙을 때 S3 에서 \[E, durable\] 구간을 꺼내 Soniox 에 먼저 흘린 뒤 실시간 소리를 잇는다
3. web 은 바꾸지 않는다. web 은 ack 한 조각을 버퍼에서 지우므로 소리는 S3 에서 가져온다

## 완료 기준

* [APP-725](https://linear.app/minswon/issue/APP-725/배포-이음매에서-반쪽-단어가-틀리게-확정되고-새-스트림이-같은-단어를-다시-적는다) 테스트 셋(실제 회의·합성)에서 깨진 경계 0
* 소리 유실 0, 재부착 ≤3초, ERROR 0

## 규모

server 만, 약 하루(컬럼 하나·S3 GET·토큰 컷·테스트)
