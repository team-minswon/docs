# SQS 동시성 상한이 폴링 상한과 어긋나 서버가 기동하지 못합니다

> Linear APP-670 · Done · heymoa-server, Bug · 생성 2026-09-22 · 완료 2026-09-22
> 프로젝트: 없음
> 연결: [APP-670] SQS 동시성만 낮춰 기동이 죽고 운영 배포가 롤백됐습니다 — https://github.com/team-minswon/heymoa-server/pull/247

## 배경

[APP-668](<https://linear.app/minswon/issue/APP-668>) 이 초대 메일 소비자의 커넥션 고갈을 막으려고 `@SqsListener` 의 `maxConcurrentMessages` 를 2로 줄였습니다. 그런데 `maxMessagesPerPoll` 은 기본값 10 그대로라, spring-cloud-aws 가 기동에서 거부합니다.

```
java.lang.IllegalArgumentException: maxMessagesPerPoll should be less than or equal to maxConcurrentMessages. Values provided: 10 and 2 respectively
```

운영 배포(td:26)가 이 예외로 컨텍스트를 못 올렸고, 서킷 브레이커가 td:25 로 롤백했습니다. 서비스는 이전 리비전으로 정상 동작 중이지만 [APP-666](https://linear.app/minswon/issue/APP-666/정상적으로-끝낸-녹음이-끊김으로-뒤집히고-오디오-길이가-사라집니다)·667·668 세 변경이 운영에 못 나가 있습니다.

**어떤 검사도 이것을 보지 않았습니다.** 테스트 프로필이 `spring.cloud.aws.sqs.listener.enabled: false` 라 리스너 컨테이너가 안 뜨고, `SqsRoundTripIT` 는 컨테이너를 직접 만들어 애노테이션 경로를 타지 않습니다. [APP-668](https://linear.app/minswon/issue/APP-668/바깥-호출이-db-커넥션을-쥔-채-기다려-서비스-전체가-멈출-수-있습니다) 이 넣은 검사는 애노테이션 속성값을 리플렉션으로 되읽기만 해서, 라이브러리가 두 값의 관계를 검증한다는 사실을 몰랐습니다. `harness/rules/testing.md` 가 말하는 「소스를 거울처럼 되읽는 테스트」입니다.

## 하는 것

- [ ] `maxMessagesPerPoll` 을 `maxConcurrentMessages` 와 같은 값으로 맞춥니다
- [ ] 검사를 두 값의 **관계**를 단언하는 것으로 바꿉니다 — 어느 한쪽만 고치면 빨개져야 합니다. 값 자체를 되읽는 단언은 뺍니다

## 안 하는 것

* 테스트 프로필에서 리스너를 켜는 것 — 컨텍스트마다 실제 AWS 폴링이 돌고 컨텍스트 캐시 키도 갈라집니다
* 동시성 값 재검토 — 2가 맞는지는 [APP-668](https://linear.app/minswon/issue/APP-668/바깥-호출이-db-커넥션을-쥔-채-기다려-서비스-전체가-멈출-수-있습니다) 의 판단이고 이 이슈는 기동을 막는 조합만 고칩니다

## 완료 기준

- [ ] `./gradlew spotlessCheck build` 통과
- [ ] 새 검사가 수정 전에 빨간 것을 확인합니다
- [ ] 운영 배포가 롤백 없이 완료되고, 새 리비전의 태스크 둘이 정상 기동합니다

---

* 관련: [APP-668](https://linear.app/minswon/issue/APP-668/바깥-호출이-db-커넥션을-쥔-채-기다려-서비스-전체가-멈출-수-있습니다) (이 결함을 넣은 이슈)
