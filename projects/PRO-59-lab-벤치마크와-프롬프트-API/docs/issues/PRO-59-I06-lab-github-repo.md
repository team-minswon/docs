---
draftId: PRO-59-I06
title: heymoa-lab GitHub private 저장소 등록
repository: heymoa-lab
dependsOn: []
---

# PRO-59-I06 — heymoa-lab GitHub private 저장소 등록

## 배경

개발·실험 환경인 heymoa-lab은 EC2 인스턴스(`heymoa-lab`) 안에만 있고 저장소가 없다. 환경 구성과 `./lab` 스크립트가 어떻게 바뀌어 왔는지 기록이 없고, 바뀐 API와 lab이 쓰는 API가 어디서 어긋나는지 확인할 수 없다. 이 작업이 끝나면 lab의 환경 구성과 실행 지휘가 `team-minswon/heymoa-lab` private 저장소에 남고, 인스턴스를 저장소에서 다시 세울 수 있다.

## 하는 것

- [ ] 인스턴스 안의 파일 목록을 떠서 저장소에 넣을 것(환경 구성, `./lab` 스크립트, compose·env 템플릿)과 뺄 것(비밀값, 데이터, 실행 결과)을 가른다
- [ ] `team-minswon/heymoa-lab` private 저장소를 만들고 첫 커밋을 올린다. 비밀값은 `.gitignore`와 예시 파일로 나누고, 실제 값은 인스턴스와 AWS Secrets Manager에만 둔다
- [ ] 인스턴스의 작업 디렉터리를 저장소 체크아웃으로 바꾸고, `./lab doctor`가 그대로 통과하는지 확인한다
- [ ] 하네스 레지스트리(`registry/repos.json`)에 `heymoa-lab`을 더한다

## 안 하는 것

- 채점·루브릭·데이터셋 로더 이관: heymoa-ai `benchmarks/`에 둔다(PRD의 안 하는 것)
- lab이 배치 실행 경로를 부르는 명령: I04가 heymoa-ai `benchmarks`에 둔다
- 등록 뒤 lab 안의 일상 손질: 하네스처럼 이슈 없이 한다

## 완료 기준

- [ ] `team-minswon/heymoa-lab`이 private으로 있고, 첫 커밋에 비밀값이 없다(`gitleaks` 같은 비밀값 검사 0건)
- [ ] 인스턴스가 저장소 체크아웃에서 돌고 `./lab doctor`와 `./lab safety`가 통과한다
- [ ] 레지스트리에 `heymoa-lab`이 있다

## 관련 문서

- PRD: `projects/PRO-59-lab-벤치마크와-프롬프트-API/prd.md`
- 프로젝트 문서: [`security.md`](../security.md)

## 위험과 열린 질문

- 인스턴스 안에 무엇이 있는지 아직 모른다. 자동화된 세션의 SSM 명령이 막혀 있어 사람이 `!`로 접속해 목록을 뜬다
- `heymoa-lab`은 Linear 레포 라벨이 없다. 발행할 때는 성격 라벨만 단다
