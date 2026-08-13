- 날짜: 2026-07-18 (근거: Linear 문서 「AWS (아키텍처 / 비용 / 성능 / 권한)」 생성일)
- 상태: 유효
- 영역: infra
- 관련 이슈: APP-60, APP-61

## 요약

HTTPS 종단과 인증서 갱신이 필요했지만 표준 해법인 ALB + ACM은 퍼블릭 IPv4까지 합쳐 월 $23+이고, public subnet에 EC2가 한 대뿐이라 분산할 대상 자체가 없었다. ALB를 만들지 않고 EC2 `heymoa-app` 안의 nginx가 `api.heymoa.app`의 public edge를 맡고 Certbot이 인증서를 갱신한다. heymoa-ai 앞에는 nginx를 두지 않고 server가 사설 IP로 직접 부른다.

## 맥락
HTTPS 종단과 인증서 갱신이 필요했다. 표준 해법은 ALB + ACM이지만 ALB는 월 $16+이고
자동 할당되는 퍼블릭 IPv4 2개가 월 $7+를 더 붙인다. public subnet에 EC2가 한 대뿐이라
로드밸런서가 분산할 대상 자체가 없다.

## 결정
ALB를 만들지 않고 EC2 `heymoa-app` 안의 nginx가 `api.heymoa.app`의 public edge 역할을 하며,
Certbot이 인증서를 갱신한다. heymoa-ai 앞에는 nginx를 두지 않고 server가 사설 IP로 8000을 직접 부른다.

## 대안
- ALB + ACM — 월 $23+ 때문에 기각.

## 감수한 것
- nginx 설정 파일이 **어느 저장소에도 없다**. EC2에서 수기 관리라 인스턴스를 재생성하면 같이 사라진다.
- public edge가 EC2 한 대 위에 있어서 그 인스턴스가 곧 단일 장애점이고, 인증서 갱신도 그 위의 Certbot에 달려 있다.

## 이후
설정이 저장소에 없다는 사실이 APP-229(SSE 버퍼링)에서 실제 비용으로 돌아와, 수정을 nginx가 아니라 애플리케이션
응답 헤더에 넣는 결정의 직접적 근거가 됐다 → `2026-07-27-sse-proxy-buffering-two-layers.md`
