# 삭제한 heymoa-media 큐를 pair 시험 환경에서 뺀다

갱신: 2026-10-07

> 운영 AWS에서 지운 `heymoa-media` 큐와 DLQ를 ai의 pair 시험용 가짜 SQS 초기화 스크립트에서도 뺐다. 한 줄 변경이다.

- 이슈: APP-796
- PR: heymoa-ai#205 (`d8bb0637`, 2026-10-01)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-ai (pair 시험 환경만)
- 계약 변경: 없음
- 관련: APP-794(server의 `Destination.MEDIA` 상수와 설정 정리), [큐 규격](../../PRO-47-SQS-도입/docs/큐-규격.md)의 삭제 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

## 문제

운영 AWS의 `heymoa-media` 큐와 DLQ는 보내는 쪽도 받는 쪽도 없어 삭제했다. 그런데 pair 시험용 가짜 SQS를 만드는 `infra/sqs-init-pair.sh`는 이 큐를 계속 만들었다. ai는 이 큐를 읽거나 쓴 적이 없어, 그대로 두면 시험 환경에만 운영에 없는 큐가 남는다. 시험 환경의 정리라 런타임과 운영에는 영향이 없어 우선순위는 Low로 정했다.

## 바꾼 것

`infra/sqs-init-pair.sh`의 큐 목록(`for name in …`)에서 `heymoa-media` 한 줄을 뺐다. `infra` 안의 media 참조는 0건이다.

## 검증

- `sh -n` 통과, `uv run pytest -m "pair and not eval"` 34건 통과(3분 4초).
- 셸 스크립트 한 줄 변경이라 ruff·mypy·lint-imports·기본 pytest는 돌리지 않았고 PR에 CI 체크도 붙지 않았다.

## 범위 밖

- AWS 큐 삭제는 끝났다. server의 `Destination.MEDIA` 상수 정리는 APP-794가 맡는다.
- heymoa-lab의 큐 초기화는 lab 저장소에서 따로 뺐다.
- 새 큐나 소비자는 더하지 않는다.

## 남은 문제

저장소 밖 실험 폴더에 있는 사본에는 같은 줄이 남아 있다. 이슈는 `채팅-몰림-대응/05-도구/compose/sqs-init-pair.sh`를 적었고, 2026-10-07에 확인하니 `채팅-몰림-대응/08-정시피크-시험/harness/infra/sqs-init-pair.sh`도 같다(둘 다 `for name in heymoa-outbound heymoa-media heymoa-ai`). 이 이슈는 저장소 안의 스크립트만 고쳤다.
