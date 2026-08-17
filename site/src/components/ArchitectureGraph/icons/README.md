# 아키텍처 아이콘 출처

갱신: 2026-08-17

CA의 AWS 서비스 아이콘은 `aws-react-icons` 3.3.0에서 필요한 컴포넌트만 직접 가져온다. 이 패키지는 AWS가 2026-01-30에 공개한 Architecture Icons를 React SVG로 변환한다. 원본과 사용 지침은 [AWS Architecture Icons](https://aws.amazon.com/architecture/icons/)에서 확인한다.

일반 구성요소 아이콘은 `lucide-react`를 사용한다. 아이콘은 구조를 빠르게 구분하는 보조 표식이며 모든 노드에 이름을 함께 표시한다.

런타임에 외부 아이콘을 요청하지 않는다. Docusaurus 빌드가 사용한 SVG만 산출물에 포함한다.
