---
draftId: PRO-55-I06
title: Mac Windows 설치 파일과 GitHub 다운로드 배포 구축
repository: heymoa-web
dependsOn: [PRO-55-I04, PRO-55-I05]
---

# PRO-55-I06 — Mac Windows 설치 파일과 GitHub 다운로드 배포 구축

갱신: 2026-10-05

## 배경

패키지 빌드·출처·서명·다운로드 경로가 없으며 desktop dependency가 웹 배포 크기를 늘릴 수 있습니다.

## 하는 것

- [ ] Mac arm64/x64·Windows x64 설치 파일 CI와 GitHub Releases checksum·서명 상태 안내를 제공합니다.
- [ ] 웹 다운로드 경로와 새 버전 안내를 구현하고 자체 brew tap을 실제 릴리스 URL·SHA로 생성합니다.
- [ ] Vercel install/build에서 Electron 바이너리 다운로드·tracing 혼입을 피하고 크기를 기록합니다.

## 안 하는 것

인증서 없는 상태에서 서명·공증 완료나 Mac 자동 업데이트 성공을 주장하지 않습니다.

## 완료 기준

- [ ] OS별 패키지 build 및 가능한 환경 설치·실행
- [ ] 실제 다운로드 링크·checksum 일치, unsigned preview와 signed 배포 구분
- [ ] 웹 build 유지·desktop files allowlist 검사·크기 측정·비밀 repo 비포함
- [ ] 작업 전후 웹 bundle·tracing 차이를 설명하고 app.asar 실제 목록에 웹 source·서버·테스트·비밀 파일이 없는지 검사

## 관련 문서

- [PRD](../../prd.md)
- [책임 경계](../architecture.md)
- [앱 계약](../contract.md)
- [보안](../security.md)
- [출시](../rollout.md)
- [검증](../qa.md)
