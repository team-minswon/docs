# 이슈 지도

> 갱신: 2026-08-31
>
> 이 문서는 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은 **Linear에서만**
> 관리합니다.

**레포가 다르면 초안을 나눕니다.** 초안 하나가 한 레포·한 PR·한 리뷰·한 되돌림 단위입니다.
`heymoa-ai`는 몫이 없습니다 — 화자 이름을 `라벨 → 이름` 문자열 지도로 받아 새 이름이 기존 모양
그대로 흐릅니다.

## 구현 순서

**아래 표가 관계의 정본입니다.** Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께
갱신합니다.

```mermaid
flowchart LR
    I01["I01 · 참여 기록을 계정에서 뗀다<br/>server"]
    I02["I02 · 화자 지정 대상 전환<br/>server"]
    I03["I03 · 화자 지정 범위<br/>server"]
    I04["I04 · 계정과 잇는다<br/>server"]
    I05["I05 · 떠난 참여자 유지<br/>server"]
    I06["I06 · 참석자 필드와 아바타<br/>web"]
    I07["I07 · 전사 지정과 범위<br/>web"]
    I08["I08 · 설정 목록과 연동<br/>web"]
    I09["I09 · 한글 조합 입력<br/>web"]
    I10["I10 · 겸용 필드 제거<br/>server"]
    I11["I11 · 참석자가 아니어도 고친다<br/>server"]
    I12["I12 · 후보가 워크스페이스 사람 전체<br/>server"]

    I01 --> I02 --> I03 --> I07
    I03 --> I11 --> I12 --> I07
    I01 --> I04 --> I08
    I01 --> I05 --> I06
    I06 --> I07 --> I10
    I12 --> I10
    I06 --> I08
    I06 --> I09
```

**`I01`이 끝나면 셋이 동시에 갑니다** — `I02`·`I04`·`I05`는 서로 독립입니다. web은 `I06`이
관문이고, 마지막 `I10`만 배포까지 기다립니다.

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear | spec |
|---|---|---|---|---|---|
| [`PRO-41-I01`](issues/PRO-41-I01-참여-기록을-계정에서-뗀다.md) | 계정 없는 사람을 이름만으로 회의 참여자에 넣고, 다음 회의에서 다시 고른다 | `heymoa-server` | 없음 | [APP-490](https://linear.app/minswon/issue/APP-490) | [spec](../spec/APP-490/spec.md) |
| [`PRO-41-I02`](issues/PRO-41-I02-화자-지정-대상-전환.md) | 화자에 임시 참여자를 붙인다 | `heymoa-server` | `I01` | [APP-491](https://linear.app/minswon/issue/APP-491) | [spec](../spec/APP-491/spec.md) |
| [`PRO-41-I03`](issues/PRO-41-I03-화자-지정-범위.md) | 한 사람이 화자 여럿을 맡고, 발화 한 줄만 따로 고친다 | `heymoa-server` | `I02` | [APP-509](https://linear.app/minswon/issue/APP-509) | [spec](../spec/APP-509/spec.md) |
| [`PRO-41-I04`](issues/PRO-41-I04-임시-참여자-연동.md) | 계정과 이으면 모든 회의록이 이어지고, 실행 전에 영향 범위를 본다 | `heymoa-server` | `I01` | [APP-492](https://linear.app/minswon/issue/APP-492) | [spec](../spec/APP-492/spec.md) |
| [`PRO-41-I05`](issues/PRO-41-I05-떠난-멤버-참여자-유지.md) | 떠난 참여자가 있는 회의록도 참여자를 고친다 | `heymoa-server` | `I01` | [APP-510](https://linear.app/minswon/issue/APP-510) | [spec](../spec/APP-510/spec.md) |
| [`PRO-41-I06`](issues/PRO-41-I06-참석자-필드와-아바타.md) | 회의 정보에서 임시 참여자를 만들고 고르며, 떠난 참여자도 다룬다 | `heymoa-web` | `I01` · `I05` | [APP-493](https://linear.app/minswon/issue/APP-493) | [spec](../spec/APP-493/spec.md) |
| [`PRO-41-I07`](issues/PRO-41-I07-전사-화면-지정과-범위.md) | 읽던 자리에서 이름을 만들어 붙이고 적용 범위를 고른다 | `heymoa-web` | `I03` · `I06` | [APP-494](https://linear.app/minswon/issue/APP-494) | [spec](../spec/APP-494/spec.md) |
| [`PRO-41-I08`](issues/PRO-41-I08-설정-임시-참여자-목록과-연동.md) | 설정에서 임시 참여자를 보고 ADMIN이 잇는다 | `heymoa-web` | `I04` · `I06` | [APP-495](https://linear.app/minswon/issue/APP-495) | [spec](../spec/APP-495/spec.md) |
| [`PRO-41-I09`](issues/PRO-41-I09-한글-조합-입력.md) | 한글 이름을 끝까지 친 그대로 만든다 | `heymoa-web` | `I06` | [APP-511](https://linear.app/minswon/issue/APP-511) | [spec](../spec/APP-511/spec.md) |
| [`PRO-41-I10`](issues/PRO-41-I10-겸용-필드-제거.md) | 응답이 사람 하나를 한 번만 말한다 | `heymoa-server` | `I07` · `I12` | [APP-496](https://linear.app/minswon/issue/APP-496) | [spec](../spec/APP-496/spec.md) |
| [`PRO-41-I11`](issues/PRO-41-I11-참석자가-아니어도-화자를-고친다.md) | 참여자로 안 골라진 멤버도 화자를 **고친다** | `heymoa-server` | `I03` | [APP-513](https://linear.app/minswon/issue/APP-513) ※`I12`와 한 이슈 | [spec](../spec/APP-513/spec.md) |
| [`PRO-41-I12`](issues/PRO-41-I12-화자-후보-멤버-전원.md) | 워크스페이스 사람 전체에서 **고르고**, 고르면 참여자로도 체크된다. 같은 이름이 하나 더 안 생긴다 | `heymoa-server` | `I01` · `I02` · `I11` | [APP-513](https://linear.app/minswon/issue/APP-513) ※`I11`과 한 이슈 | [spec](../spec/APP-513/spec.md) |

**`I06`이 web 초안 넷 중 참여자 타입을 바꾸는 유일한 자리입니다.** 나머지 셋이 같은 타입을
건드리면 충돌하므로 전부 선행에 넣었습니다.

## Linear와의 대응

**초안과 spec은 다른 문서입니다.** 초안은 Linear 발행 **전**에 무엇을 왜 가르는지를 정한 것이고
`PRO-41-I{n}`이 고정 ID입니다. spec은 발행 **뒤**에 이슈 하나의 설계를 적은 것이고 `APP-N`이
키입니다. 초안은 지우지 않습니다 — 왜 이렇게 갈랐는지를 그것만 답니다.

| | 초안 `docs/issues/` | spec `spec/APP-N/` |
|---|---|---|
| 키 | `PRO-41-I01` ~ `I12` | `APP-490` ~ `APP-513` |
| 언제 | 발행 전 | 발행 후, 구현 착수 전 |
| 무엇 | 무엇을 왜 갈랐나 | 이슈 하나를 어떻게 만드나 |
| 개수 | **열둘** | **열하나** — `I11`·`I12`가 `APP-513` 하나 |

**초안 열둘이 Linear 이슈 열하나입니다.** `I11`과 `I12`가 한 이슈([APP-513](https://linear.app/minswon/issue/APP-513))로 합쳐졌습니다.

**둘은 짝이라 하나만 해서는 값이 없습니다.** `I11`이 「누가 고치나」, `I12`가 「누구로 고치나」인데
`I11`만 하면 회의에 안 들어간 사람이 메뉴는 열지만 **고를 사람이 남의 참여 기록뿐**이라 반쪽입니다.
코드도 같은 두 서비스의 같은 메서드를 함께 고칩니다. 「각각 독립적으로 값이 있고 **하나만 해도
되는 것**」이 별도 이슈의 기준이라, 여기서는 그 기준을 못 넘습니다.

**설계 단위로는 초안 둘을 그대로 둡니다.** 가르는 이유가 서로 다르고(한쪽은 권한, 한쪽은 후보),
그 구분이 [`01-참여자와-화자.md`](01-참여자와-화자.md)의 뼈대입니다. **문서는 왜 그렇게 갈랐나를
담고 Linear는 실제로 무엇을 하나를 담습니다.**

### 낡았던 본문 넷을 고쳤습니다

| Linear | 무엇이 낡았었나 |
|---|---|
| [APP-491](https://linear.app/minswon/issue/APP-491) | 응답 필드가 하나 는다 — 발화 단위 지정 |
| [APP-492](https://linear.app/minswon/issue/APP-492) | **「건너뛴다」가 통째로 없어진다.** 응답 필드 넷과 그 규칙이 사라진다 |
| [APP-494](https://linear.app/minswon/issue/APP-494) | 드롭다운에 적용 범위 라디오 두 줄이 는다. 「건너뛴 회의」 화면과 **「참석자가 아니면 읽기 전용」이 없어진다.** 후보가 **워크스페이스 사람 전체**가 되고, 고르면 참여자로도 체크된다 |
| [APP-496](https://linear.app/minswon/issue/APP-496) | **뗄 범위가 절반으로 준다.** 요청의 `userId`는 `I12`가 영구적인 뜻을 줘서 남고, 응답의 `assignedUserId`만 뗀다 |

**나머지 셋(APP-490·493·495)은 문서 경로만 고쳤습니다.** 폴더명이 바뀌었고 문서가 갈렸으며
(`contract.md`→`03-계약.md` · `erd.md`→`04-저장.md` · `security.md`→`06-권한과-이름.md` ·
`userflow.md`→`02-화면.md`), 초안 번호도 밀려 있었습니다.

### 아직 안 맞춘 것

**프로젝트 제목이 아직 `[PRO-41] 임시 참여자`입니다.**

**이 문서가 아직 커밋되지 않아** Linear 이슈의 `Source:` 줄이 커밋 해시 대신 「아직 미커밋」으로
적혀 있습니다. 병합한 뒤 해시로 바꿉니다.

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| `PRO-41-I04` | `PRO-41-I03`보다 **뒤에 한다.** 먼저 하면 건너뛰기를 만들었다가 지운다 |
| `PRO-41-I05` | `PRO-41-I01`과 **같은 파일을 고친다.** 순서를 지켜야 충돌하지 않는다 |
| `PRO-41-I10` | `PRO-41-I07`이 **배포되어 안정된 뒤**여야 한다. 병합만으로는 부족하다. `PRO-41-I12`가 먼저 병합돼 있어야 뗄 범위가 정해진다 |
| `PRO-41-I12` | `PRO-41-I11`과 **함께 한다.** 같은 두 서비스의 같은 메서드를 고치고 Linear에서도 한 이슈다 |

프로젝트 전체에 걸린 것 하나 — **외부 참석자의 음성과 이름이 함께 남는 것에 대한 동의**는
[PRO-32](../../PRO-32-화자-분리/prd.md)의 동의 결정과 함께 닫습니다. 특정 초안의 착수를 막지는
않지만 **서비스로 내보내기 전에 답이 있어야 합니다** —
[`06-권한과-이름.md`](06-권한과-이름.md#6-외부인-실명과-녹음-동의).
