# 10분 넘게 기다린 승인은 도구 이름을 잃고 unknown 으로 굳는다

> Linear APP-634 · Done · heymoa-server, Bug · 생성 2026-09-15 · 완료 2026-09-15
> 프로젝트: [PRO-47] SQS 도입

## 무엇이 일어나나

쓰기 도구는 도구 이름을 **승인 전 구간**에서만 흘립니다.

```
tool_call_start        toolCallId=tc-1, tool="linear.create_issue"   ← 이름이 여기 실린다
tool_approval_request  approvalId=…,   toolCallId=tc-1              ← 카드. 스트림이 닫힌다
        ── 사람이 승인 ──
tool_approval_resolved approvalId=…                                  ← 재개 구간의 첫 프레임
tool_call_result       toolCallId=tc-1, status=success               ← 이름이 안 실린다
```

재개 구간에는 `tool_call_start` 가 다시 안 옵니다. 그래서 결과의 도구 귀속은
`ToolApprovalEventHandler.contextOf` 가 **앞 구간의 카드 프레임**에서 빌려 옵니다(`fallbackTool`).

**승인 대기에는 상한이 없는데 스트림 TTL 은 600초입니다.** 10분 넘게 안 누르면 앞 구간 프레임이
통째로 사라집니다. 그 뒤 승인을 누르면:

|  |  |
| -- | -- |
| `readAll` | 재개 뒤 프레임만 돌아온다 |
| `segmentOf` | 카드가 없으니 전체가 한 구간 |
| `contextOf` | `tool` 맵이 비고 `fallbackTool` 이 `null` |
| `resultRow` | `tool = "unknown"` |

그 값이 `agent_chat_messages` 에 **굳어서 영구히 남습니다.** 답 본문은 멀쩡해서 눈에 잘 안 띕니다.

## 고치는 법 — 빌릴 데가 하나 더 있다

재개 구간의 첫 프레임인 `tool_approval_resolved` 가 `approvalId` 를 싣고 옵니다. 그 승인 row 가
`tool` 을 이미 들고 있고, **그 row 는 TTL 과 무관합니다.**

스트림에서 못 찾을 때만 승인 row 를 봅니다. 대부분의 구간에는 카드가 있으므로 왕복이 안 늡니다.

## 안 하는 것

* **TTL 을 늘리지 않습니다.** 승인 대기에 상한이 없어서 어떤 값을 골라도 넘길 수 있습니다
* **카드를 다시 쓰지 않습니다.** 스트림에 같은 프레임이 두 번 서면 재구성이 카드를 두 벌로 셉니다

## 어떻게 찾았나

[APP-628](<https://linear.app/minswon/issue/APP-628>) 본문이 이 자리를 짚어 뒀고, 큐 도입을 재검토하면서
그 항목만 유효하다는 것을 확인했습니다. 나머지 근거는 큐 없이 해소되거나 과장이었습니다.
