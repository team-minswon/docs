import type { ArchitectureDiagram } from '../schema';

export const diagrams = [
  {
    "id": "ia.01",
    "kind": "topology",
    "title": "화면 트리",
    "description": "화면 트리",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "page",
        "label": "페이지"
      },
      {
        "id": "component",
        "label": "컴포넌트"
      },
      {
        "id": "function",
        "label": "기능"
      },
      {
        "id": "unknown",
        "label": "미정"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "N0",
        "label": "Heymoa",
        "role": "page",
        "layer": "page"
      },
      {
        "id": "N1",
        "label": "랜딩페이지",
        "role": "page",
        "layer": "page"
      },
      {
        "id": "N2",
        "label": "이용약관",
        "role": "page",
        "layer": "page"
      },
      {
        "id": "N3",
        "label": "개인정보 처리 방침",
        "role": "page",
        "layer": "page"
      },
      {
        "id": "N4",
        "label": "로그인",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N5",
        "label": "구글 로그인",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N6",
        "label": "온보딩",
        "role": "page",
        "layer": "page"
      },
      {
        "id": "N7",
        "label": "녹음 약관 동의",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N8",
        "label": "워크스페이스",
        "role": "page",
        "layer": "page"
      },
      {
        "id": "N9",
        "label": "사이드 바",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N10",
        "label": "워크스페이스/계정 설정 이동",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N11",
        "label": "워크스페이스 전환",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N12",
        "label": "워크스페이스 생성",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N13",
        "label": "프로젝트 목록 조회",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N14",
        "label": "프로젝트 생성 및 삭제",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N15",
        "label": "받은 알림",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N16",
        "label": "워크스페이스 초대 알림",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N17",
        "label": "회의 요약 완료 알림",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N18",
        "label": "회의 일정 알림",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N19",
        "label": "상단 바",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N20",
        "label": "진행 중인 회의록 표시",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N21",
        "label": "회의 제목",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N22",
        "label": "회의 진행 시간 표시",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N23",
        "label": "회의 녹음 상태",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N24",
        "label": "회의록 생성",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N25",
        "label": "회의록 목록",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N26",
        "label": "회의 제목",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N27",
        "label": "회의 날짜",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N28",
        "label": "회의 참여자 표시",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N29",
        "label": "회의 시간",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N30",
        "label": "회의 상태",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N31",
        "label": "설정 다이얼로그",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N32",
        "label": "계정",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N33",
        "label": "이름 변경",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "N34",
        "label": "아이콘 설정",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "N35",
        "label": "회원 탈퇴",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "N36",
        "label": "워크스페이스",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N37",
        "label": "멤버",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N38",
        "label": "멤버 초대",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N39",
        "label": "멤버 권한 설정",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N40",
        "label": "워크스페이스 나가기",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N41",
        "label": "외부 도구",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N42",
        "label": "외부 도구 연결/해제",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N43",
        "label": "외부 도구 권한 설정",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N44",
        "label": "MCP",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N45",
        "label": "인증 토큰 설정",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N46",
        "label": "알림 설정",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N47",
        "label": "챗봇",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N48",
        "label": "프로젝트/회의록 질의 응답 범위 설정",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N49",
        "label": "프로젝트/회의록 관련 질의 응답",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N50",
        "label": "질의 응답을 통한 회의록 생성/수정",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N51",
        "label": "프로젝트",
        "role": "page",
        "layer": "page"
      },
      {
        "id": "N52",
        "label": "다가오는 회의 일정 조회",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N53",
        "label": "신규 안건 조회",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N54",
        "label": "전역 액션 아이템 조회",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N55",
        "label": "전역 결정 사항 조회",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N56",
        "label": "회의 타임라인 조회",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N57",
        "label": "회의록 간 의존 관계 표시",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N58",
        "label": "회의록",
        "role": "page",
        "layer": "page"
      },
      {
        "id": "N59",
        "label": "상단 바",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N60",
        "label": "회의 기능 이동",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N61",
        "label": "회의 참여 상태",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N62",
        "label": "회의 상태 조회",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N63",
        "label": "회의 종료",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N64",
        "label": "회의 정보",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N65",
        "label": "제목 설정",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N66",
        "label": "안건 설정",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N67",
        "label": "맥락(글, 파일) 추가",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N68",
        "label": "참가자 지정",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N69",
        "label": "회의 시간 설정",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N70",
        "label": "회의 전사 정보",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N71",
        "label": "실시간 회의 전사 내용 표시",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N72",
        "label": "전사에 대한 화자 표시",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N73",
        "label": "회의 관리 에이전트",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N74",
        "label": "현재 안건과 변경 사항 자동 갱신",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N75",
        "label": "결정사항 표시",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N76",
        "label": "액션 아이템 표시",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N77",
        "label": "회의 중 발생한 의문 사항 관리 및 답변",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N78",
        "label": "미팅 매니저",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N79",
        "label": "회의 종료 임박 안내",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N80",
        "label": "회의 주제 이탈 경고",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N81",
        "label": "결정 충돌 알림",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N82",
        "label": "알림 개입 설정",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N83",
        "label": "회의 요약 정보",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N84",
        "label": "회의 전체 요약 수정",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N85",
        "label": "안건",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N86",
        "label": "안건 내용 편집",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "N87",
        "label": "결정사항",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N88",
        "label": "결정사항 내용 편집",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "N89",
        "label": "액션 아이템",
        "role": "component",
        "layer": "component"
      },
      {
        "id": "N90",
        "label": "액션 아이템 내용 편집",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "N91",
        "label": "액션 아이템 담당자 지정",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "N92",
        "label": "액션 아이템 마감일 지정",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "N93",
        "label": "초대 링크",
        "role": "page",
        "layer": "page"
      },
      {
        "id": "N94",
        "label": "초대 정보 확인",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N95",
        "label": "수락",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N96",
        "label": "거절",
        "role": "function",
        "layer": "function"
      },
      {
        "id": "N97",
        "label": "만료 / 처리됨",
        "role": "function",
        "layer": "function"
      }
    ],
    "edges": [
      {
        "id": "ia.01.e1",
        "source": "N0",
        "target": "N1"
      },
      {
        "id": "ia.01.e58",
        "source": "N1",
        "target": "N58"
      },
      {
        "id": "ia.01.e2",
        "source": "N1",
        "target": "N2"
      },
      {
        "id": "ia.01.e3",
        "source": "N1",
        "target": "N3"
      },
      {
        "id": "ia.01.e4",
        "source": "N1",
        "target": "N4"
      },
      {
        "id": "ia.01.e5",
        "source": "N4",
        "target": "N5"
      },
      {
        "id": "ia.01.e6",
        "source": "N4",
        "target": "N6"
      },
      {
        "id": "ia.01.e7",
        "source": "N6",
        "target": "N7"
      },
      {
        "id": "ia.01.e8",
        "source": "N1",
        "target": "N8"
      },
      {
        "id": "ia.01.e9",
        "source": "N8",
        "target": "N9"
      },
      {
        "id": "ia.01.e10",
        "source": "N9",
        "target": "N10"
      },
      {
        "id": "ia.01.e11",
        "source": "N9",
        "target": "N11"
      },
      {
        "id": "ia.01.e12",
        "source": "N9",
        "target": "N12"
      },
      {
        "id": "ia.01.e13",
        "source": "N9",
        "target": "N13"
      },
      {
        "id": "ia.01.e14",
        "source": "N9",
        "target": "N14"
      },
      {
        "id": "ia.01.e15",
        "source": "N9",
        "target": "N15"
      },
      {
        "id": "ia.01.e16",
        "source": "N15",
        "target": "N16"
      },
      {
        "id": "ia.01.e17",
        "source": "N15",
        "target": "N17"
      },
      {
        "id": "ia.01.e18",
        "source": "N15",
        "target": "N18"
      },
      {
        "id": "ia.01.e19",
        "source": "N8",
        "target": "N19"
      },
      {
        "id": "ia.01.e20",
        "source": "N19",
        "target": "N20"
      },
      {
        "id": "ia.01.e21",
        "source": "N20",
        "target": "N21"
      },
      {
        "id": "ia.01.e22",
        "source": "N20",
        "target": "N22"
      },
      {
        "id": "ia.01.e23",
        "source": "N20",
        "target": "N23"
      },
      {
        "id": "ia.01.e24",
        "source": "N19",
        "target": "N24"
      },
      {
        "id": "ia.01.e25",
        "source": "N8",
        "target": "N25"
      },
      {
        "id": "ia.01.e26",
        "source": "N25",
        "target": "N26"
      },
      {
        "id": "ia.01.e27",
        "source": "N25",
        "target": "N27"
      },
      {
        "id": "ia.01.e28",
        "source": "N25",
        "target": "N28"
      },
      {
        "id": "ia.01.e29",
        "source": "N25",
        "target": "N29"
      },
      {
        "id": "ia.01.e30",
        "source": "N25",
        "target": "N30"
      },
      {
        "id": "ia.01.e31",
        "source": "N8",
        "target": "N31"
      },
      {
        "id": "ia.01.e32",
        "source": "N31",
        "target": "N32"
      },
      {
        "id": "ia.01.e33",
        "source": "N32",
        "target": "N33"
      },
      {
        "id": "ia.01.e34",
        "source": "N32",
        "target": "N34"
      },
      {
        "id": "ia.01.e35",
        "source": "N32",
        "target": "N35"
      },
      {
        "id": "ia.01.e36",
        "source": "N31",
        "target": "N36"
      },
      {
        "id": "ia.01.e37",
        "source": "N31",
        "target": "N37"
      },
      {
        "id": "ia.01.e38",
        "source": "N37",
        "target": "N38"
      },
      {
        "id": "ia.01.e39",
        "source": "N37",
        "target": "N39"
      },
      {
        "id": "ia.01.e40",
        "source": "N37",
        "target": "N40"
      },
      {
        "id": "ia.01.e41",
        "source": "N31",
        "target": "N41"
      },
      {
        "id": "ia.01.e42",
        "source": "N41",
        "target": "N42"
      },
      {
        "id": "ia.01.e43",
        "source": "N41",
        "target": "N43"
      },
      {
        "id": "ia.01.e44",
        "source": "N31",
        "target": "N44"
      },
      {
        "id": "ia.01.e45",
        "source": "N44",
        "target": "N45"
      },
      {
        "id": "ia.01.e46",
        "source": "N31",
        "target": "N46"
      },
      {
        "id": "ia.01.e47",
        "source": "N8",
        "target": "N47"
      },
      {
        "id": "ia.01.e48",
        "source": "N47",
        "target": "N48"
      },
      {
        "id": "ia.01.e49",
        "source": "N47",
        "target": "N49"
      },
      {
        "id": "ia.01.e50",
        "source": "N47",
        "target": "N50"
      },
      {
        "id": "ia.01.e51",
        "source": "N1",
        "target": "N51"
      },
      {
        "id": "ia.01.e52",
        "source": "N51",
        "target": "N52"
      },
      {
        "id": "ia.01.e53",
        "source": "N51",
        "target": "N53"
      },
      {
        "id": "ia.01.e54",
        "source": "N51",
        "target": "N54"
      },
      {
        "id": "ia.01.e55",
        "source": "N51",
        "target": "N55"
      },
      {
        "id": "ia.01.e56",
        "source": "N51",
        "target": "N56"
      },
      {
        "id": "ia.01.e57",
        "source": "N51",
        "target": "N57"
      },
      {
        "id": "ia.01.e59",
        "source": "N58",
        "target": "N59"
      },
      {
        "id": "ia.01.e60",
        "source": "N59",
        "target": "N60"
      },
      {
        "id": "ia.01.e61",
        "source": "N59",
        "target": "N61"
      },
      {
        "id": "ia.01.e62",
        "source": "N59",
        "target": "N62"
      },
      {
        "id": "ia.01.e63",
        "source": "N59",
        "target": "N63"
      },
      {
        "id": "ia.01.e64",
        "source": "N58",
        "target": "N64"
      },
      {
        "id": "ia.01.e65",
        "source": "N64",
        "target": "N65"
      },
      {
        "id": "ia.01.e66",
        "source": "N64",
        "target": "N66"
      },
      {
        "id": "ia.01.e67",
        "source": "N64",
        "target": "N67"
      },
      {
        "id": "ia.01.e68",
        "source": "N64",
        "target": "N68"
      },
      {
        "id": "ia.01.e69",
        "source": "N64",
        "target": "N69"
      },
      {
        "id": "ia.01.e70",
        "source": "N58",
        "target": "N70"
      },
      {
        "id": "ia.01.e71",
        "source": "N70",
        "target": "N71"
      },
      {
        "id": "ia.01.e72",
        "source": "N70",
        "target": "N72"
      },
      {
        "id": "ia.01.e73",
        "source": "N70",
        "target": "N73"
      },
      {
        "id": "ia.01.e74",
        "source": "N73",
        "target": "N74"
      },
      {
        "id": "ia.01.e75",
        "source": "N73",
        "target": "N75"
      },
      {
        "id": "ia.01.e76",
        "source": "N73",
        "target": "N76"
      },
      {
        "id": "ia.01.e77",
        "source": "N73",
        "target": "N77"
      },
      {
        "id": "ia.01.e78",
        "source": "N70",
        "target": "N78"
      },
      {
        "id": "ia.01.e79",
        "source": "N78",
        "target": "N79"
      },
      {
        "id": "ia.01.e80",
        "source": "N78",
        "target": "N80"
      },
      {
        "id": "ia.01.e81",
        "source": "N78",
        "target": "N81"
      },
      {
        "id": "ia.01.e82",
        "source": "N78",
        "target": "N82"
      },
      {
        "id": "ia.01.e83",
        "source": "N58",
        "target": "N83"
      },
      {
        "id": "ia.01.e84",
        "source": "N83",
        "target": "N84"
      },
      {
        "id": "ia.01.e85",
        "source": "N83",
        "target": "N85"
      },
      {
        "id": "ia.01.e86",
        "source": "N85",
        "target": "N86"
      },
      {
        "id": "ia.01.e87",
        "source": "N83",
        "target": "N87"
      },
      {
        "id": "ia.01.e88",
        "source": "N87",
        "target": "N88"
      },
      {
        "id": "ia.01.e89",
        "source": "N83",
        "target": "N89"
      },
      {
        "id": "ia.01.e90",
        "source": "N89",
        "target": "N90"
      },
      {
        "id": "ia.01.e91",
        "source": "N89",
        "target": "N91"
      },
      {
        "id": "ia.01.e92",
        "source": "N89",
        "target": "N92"
      },
      {
        "id": "ia.01.e93",
        "source": "N0",
        "target": "N93"
      },
      {
        "id": "ia.01.e94",
        "source": "N93",
        "target": "N94"
      },
      {
        "id": "ia.01.e95",
        "source": "N93",
        "target": "N95"
      },
      {
        "id": "ia.01.e96",
        "source": "N93",
        "target": "N96"
      },
      {
        "id": "ia.01.e97",
        "source": "N93",
        "target": "N97"
      }
    ]
  },
  {
    "id": "ia.02",
    "kind": "topology",
    "title": "정의가 필요한 화면",
    "description": "사용자 흐름에는 필요하지만 화면 구성이 아직 정해지지 않은 항목",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "unknown",
        "label": "미정"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "A",
        "label": "종료",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "B",
        "label": "화자 분리 중",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "C",
        "label": "화자 확인 대기",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "D",
        "label": "요약 생성 중",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "E",
        "label": "검토 대기",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "F",
        "label": "확정",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "G",
        "label": "이 칸에 대응하는 화면이 IA 에 없다",
        "role": "unknown",
        "layer": "unknown"
      }
    ],
    "edges": [
      {
        "id": "ia.02.e1",
        "source": "A",
        "target": "B"
      },
      {
        "id": "ia.02.e2",
        "source": "B",
        "target": "C"
      },
      {
        "id": "ia.02.e3",
        "source": "C",
        "target": "D"
      },
      {
        "id": "ia.02.e4",
        "source": "D",
        "target": "E"
      },
      {
        "id": "ia.02.e5",
        "source": "E",
        "target": "F"
      },
      {
        "id": "ia.02.e6",
        "source": "G",
        "target": "C",
        "dashed": true
      }
    ]
  },
  {
    "id": "aa.01",
    "kind": "topology",
    "title": "애플리케이션과 외부 의존",
    "description": "세 애플리케이션의 책임과 외부 시스템 연결",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "web",
        "label": "웹"
      },
      {
        "id": "ai",
        "label": "AI"
      },
      {
        "id": "queue",
        "label": "큐"
      },
      {
        "id": "data",
        "label": "데이터"
      },
      {
        "id": "external",
        "label": "외부"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "ACT",
        "label": "진행자 · 참여자 · ADMIN",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "WEB",
        "label": "heymoa-web · Next.js · 브라우저에서만 할 수 있는 일",
        "role": "web",
        "layer": "web"
      },
      {
        "id": "SRV",
        "label": "heymoa-server · Spring Kotlin · 업무 규칙과 권한이 모인다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "AIA",
        "label": "heymoa-ai · FastAPI · LangGraph · 느리고 실패율이 다른 일",
        "role": "ai",
        "layer": "ai"
      },
      {
        "id": "ASY",
        "label": "비동기 경계 · SQS · 회의 종료 뒤의 일",
        "role": "queue",
        "layer": "queue"
      },
      {
        "id": "STO",
        "label": "저장소 · 애플리케이션마다 주인이 갈린다",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "EXT",
        "label": "외부 제공자 · 로그인 · 전사 · 화자 분리 · LLM · 이슈 트래커 · 메일",
        "role": "external",
        "layer": "external"
      }
    ],
    "edges": [
      {
        "id": "aa.01.e1",
        "source": "ACT",
        "target": "WEB"
      },
      {
        "id": "aa.01.e2",
        "source": "WEB",
        "target": "SRV",
        "label": "API request"
      },
      {
        "id": "aa.01.e3",
        "source": "SRV",
        "target": "AIA",
        "label": "AI request"
      },
      {
        "id": "aa.01.e4",
        "source": "AIA",
        "target": "SRV",
        "label": "context request · result",
        "dashed": true
      },
      {
        "id": "aa.01.e5",
        "source": "SRV",
        "target": "ASY",
        "label": "발행",
        "dashed": true
      },
      {
        "id": "aa.01.e6",
        "source": "ASY",
        "target": "SRV",
        "label": "소비",
        "dashed": true
      },
      {
        "id": "aa.01.e7",
        "source": "ASY",
        "target": "AIA",
        "label": "소비",
        "dashed": true
      },
      {
        "id": "aa.01.e8",
        "source": "SRV",
        "target": "STO"
      },
      {
        "id": "aa.01.e9",
        "source": "AIA",
        "target": "STO"
      },
      {
        "id": "aa.01.e10",
        "source": "SRV",
        "target": "EXT"
      },
      {
        "id": "aa.01.e11",
        "source": "AIA",
        "target": "EXT"
      }
    ]
  },
  {
    "id": "aa.02",
    "kind": "topology",
    "title": "heymoa-server 내부 구성",
    "description": "서버 애플리케이션의 모듈 경계와 호출 관계",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "web",
        "label": "웹"
      },
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "ai",
        "label": "AI"
      },
      {
        "id": "queue",
        "label": "큐"
      },
      {
        "id": "data",
        "label": "데이터"
      },
      {
        "id": "external",
        "label": "외부"
      }
    ],
    "groups": [
      {
        "id": "WEB",
        "label": "heymoa-web"
      },
      {
        "id": "SRV",
        "label": "heymoa-server · Spring Kotlin"
      }
    ],
    "nodes": [
      {
        "id": "W5",
        "label": "인증",
        "role": "web",
        "group": "WEB",
        "layer": "web"
      },
      {
        "id": "W6",
        "label": "초대 수락",
        "role": "web",
        "group": "WEB",
        "layer": "web"
      },
      {
        "id": "W4",
        "label": "워크스페이스",
        "role": "web",
        "group": "WEB",
        "layer": "web"
      },
      {
        "id": "W3",
        "label": "에이전트 상호작용",
        "role": "web",
        "group": "WEB",
        "layer": "web"
      },
      {
        "id": "W2",
        "label": "회의 관리",
        "role": "web",
        "group": "WEB",
        "layer": "web"
      },
      {
        "id": "W1",
        "label": "회의 진행",
        "role": "web",
        "group": "WEB",
        "layer": "web"
      },
      {
        "id": "M6",
        "label": "계정 · auth · user",
        "role": "service",
        "group": "SRV",
        "layer": "service"
      },
      {
        "id": "M5",
        "label": "조직 · workspace · project",
        "role": "service",
        "group": "SRV",
        "layer": "service"
      },
      {
        "id": "M7",
        "label": "연동 · 알림 · integration · notification",
        "role": "service",
        "group": "SRV",
        "layer": "service"
      },
      {
        "id": "M4",
        "label": "채팅 · 승인 · agentchat",
        "role": "service",
        "group": "SRV",
        "layer": "service"
      },
      {
        "id": "M3",
        "label": "분석 · analysis",
        "role": "service",
        "group": "SRV",
        "layer": "service"
      },
      {
        "id": "M1",
        "label": "회의록 · note",
        "role": "service",
        "group": "SRV",
        "layer": "service"
      },
      {
        "id": "M2",
        "label": "전사 · transcription",
        "role": "service",
        "group": "SRV",
        "layer": "service"
      },
      {
        "id": "M8",
        "label": "맥락 제공 · agentcontext",
        "role": "service",
        "group": "SRV",
        "layer": "service"
      },
      {
        "id": "AIA",
        "label": "heymoa-ai",
        "role": "ai",
        "layer": "ai"
      },
      {
        "id": "ASY",
        "label": "비동기 경계 · SQS",
        "role": "queue",
        "layer": "queue"
      },
      {
        "id": "PG",
        "label": "PostgreSQL · heymoa",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "RED",
        "label": "Redis",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "S3",
        "label": "S3",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "EXT",
        "label": "외부 제공자",
        "role": "external",
        "layer": "external"
      },
      {
        "id": "NEO",
        "label": "NEO",
        "role": "data",
        "layer": "data"
      }
    ],
    "edges": [
      {
        "id": "aa.02.e1",
        "source": "W5",
        "target": "M6"
      },
      {
        "id": "aa.02.e2",
        "source": "W6",
        "target": "M5"
      },
      {
        "id": "aa.02.e3",
        "source": "W4",
        "target": "M5"
      },
      {
        "id": "aa.02.e4",
        "source": "W4",
        "target": "M7"
      },
      {
        "id": "aa.02.e5",
        "source": "W3",
        "target": "M4"
      },
      {
        "id": "aa.02.e6",
        "source": "W2",
        "target": "M3"
      },
      {
        "id": "aa.02.e7",
        "source": "W2",
        "target": "M1"
      },
      {
        "id": "aa.02.e8",
        "source": "W1",
        "target": "M4"
      },
      {
        "id": "aa.02.e9",
        "source": "W1",
        "target": "M3"
      },
      {
        "id": "aa.02.e10",
        "source": "W1",
        "target": "M1"
      },
      {
        "id": "aa.02.e11",
        "source": "W1",
        "target": "M2"
      },
      {
        "id": "aa.02.e12",
        "source": "M3",
        "target": "AIA",
        "label": "AI request"
      },
      {
        "id": "aa.02.e13",
        "source": "M4",
        "target": "AIA",
        "label": "AI request"
      },
      {
        "id": "aa.02.e14",
        "source": "AIA",
        "target": "M8",
        "label": "context request",
        "dashed": true
      },
      {
        "id": "aa.02.e15",
        "source": "M3",
        "target": "ASY",
        "label": "발행",
        "dashed": true
      },
      {
        "id": "aa.02.e16",
        "source": "ASY",
        "target": "M3",
        "label": "소비",
        "dashed": true
      },
      {
        "id": "aa.02.e17",
        "source": "M1",
        "target": "PG"
      },
      {
        "id": "aa.02.e18",
        "source": "M1",
        "target": "RED"
      },
      {
        "id": "aa.02.e19",
        "source": "M2",
        "target": "S3"
      },
      {
        "id": "aa.02.e20",
        "source": "M3",
        "target": "S3"
      },
      {
        "id": "aa.02.e21",
        "source": "M3",
        "target": "NEO",
        "label": "투영 주체 미정",
        "dashed": true
      },
      {
        "id": "aa.02.e22",
        "source": "M2",
        "target": "EXT"
      },
      {
        "id": "aa.02.e23",
        "source": "M3",
        "target": "EXT"
      },
      {
        "id": "aa.02.e24",
        "source": "M6",
        "target": "EXT"
      },
      {
        "id": "aa.02.e25",
        "source": "M7",
        "target": "EXT"
      }
    ]
  },
  {
    "id": "aa.03",
    "kind": "topology",
    "title": "heymoa-ai 내부 구성",
    "description": "AI 애플리케이션의 실행 모듈과 외부 provider",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "queue",
        "label": "큐"
      },
      {
        "id": "ai",
        "label": "AI"
      },
      {
        "id": "data",
        "label": "데이터"
      },
      {
        "id": "external",
        "label": "외부"
      }
    ],
    "groups": [
      {
        "id": "AIA",
        "label": "heymoa-ai · FastAPI · LangGraph"
      }
    ],
    "nodes": [
      {
        "id": "SRV",
        "label": "heymoa-server",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "ASY",
        "label": "비동기 경계 · SQS",
        "role": "queue",
        "layer": "queue"
      },
      {
        "id": "A1",
        "label": "에이전트 런타임 · 그래프 실행 · 상태 저장",
        "role": "ai",
        "group": "AIA",
        "layer": "ai"
      },
      {
        "id": "A2",
        "label": "맥락 수집 · 검색 · 무엇을 읽을지 고른다",
        "role": "ai",
        "group": "AIA",
        "layer": "ai"
      },
      {
        "id": "A3",
        "label": "회의 분석 · 요약 · 결정 · 액션 생성",
        "role": "ai",
        "group": "AIA",
        "layer": "ai"
      },
      {
        "id": "A4",
        "label": "도구 실행 · 승인을 기다린다",
        "role": "ai",
        "group": "AIA",
        "layer": "ai"
      },
      {
        "id": "PGA",
        "label": "PostgreSQL · heymoa_ai · 결과 · 임베딩 · 체크포인트",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "LLM",
        "label": "OpenAI",
        "role": "external",
        "layer": "external"
      },
      {
        "id": "TOOL",
        "label": "Linear · GitHub",
        "role": "external",
        "layer": "external"
      }
    ],
    "edges": [
      {
        "id": "aa.03.e1",
        "source": "SRV",
        "target": "A1",
        "label": "chat request"
      },
      {
        "id": "aa.03.e2",
        "source": "SRV",
        "target": "A3",
        "label": "analysis request"
      },
      {
        "id": "aa.03.e3",
        "source": "ASY",
        "target": "A3",
        "label": "소비",
        "dashed": true
      },
      {
        "id": "aa.03.e4",
        "source": "A2",
        "target": "SRV",
        "label": "context request",
        "dashed": true
      },
      {
        "id": "aa.03.e5",
        "source": "A1",
        "target": "A2"
      },
      {
        "id": "aa.03.e6",
        "source": "A1",
        "target": "A4"
      },
      {
        "id": "aa.03.e7",
        "source": "A3",
        "target": "A2"
      },
      {
        "id": "aa.03.e8",
        "source": "A1",
        "target": "PGA"
      },
      {
        "id": "aa.03.e9",
        "source": "A2",
        "target": "PGA"
      },
      {
        "id": "aa.03.e10",
        "source": "A3",
        "target": "PGA"
      },
      {
        "id": "aa.03.e11",
        "source": "A1",
        "target": "LLM"
      },
      {
        "id": "aa.03.e12",
        "source": "A3",
        "target": "LLM"
      },
      {
        "id": "aa.03.e13",
        "source": "A4",
        "target": "TOOL"
      }
    ]
  },
  {
    "id": "aa.04",
    "kind": "topology",
    "title": "애플리케이션 의존 방향",
    "description": "애플리케이션 사이에 허용한 호출 방향",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "web",
        "label": "웹"
      },
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "ai",
        "label": "AI"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "WEB",
        "label": "heymoa-web",
        "role": "web",
        "layer": "web"
      },
      {
        "id": "SRV",
        "label": "heymoa-server",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "AI",
        "label": "heymoa-ai",
        "role": "ai",
        "layer": "ai"
      }
    ],
    "edges": [
      {
        "id": "aa.04.e1",
        "source": "WEB",
        "target": "SRV",
        "label": "generated client"
      },
      {
        "id": "aa.04.e2",
        "source": "SRV",
        "target": "AI",
        "label": "analysis · chat request"
      },
      {
        "id": "aa.04.e3",
        "source": "AI",
        "target": "SRV",
        "label": "context request · result"
      },
      {
        "id": "aa.04.e4",
        "source": "WEB",
        "target": "AI",
        "label": "no route",
        "dashed": true
      }
    ]
  },
  {
    "id": "sa.01",
    "kind": "topology",
    "title": "런타임 구성",
    "description": "독립 실행 단위와 데이터·외부 서비스 연결",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "edge",
        "label": "경계"
      },
      {
        "id": "web",
        "label": "웹"
      },
      {
        "id": "ai",
        "label": "AI"
      },
      {
        "id": "queue",
        "label": "큐"
      },
      {
        "id": "data",
        "label": "데이터"
      },
      {
        "id": "external",
        "label": "외부"
      }
    ],
    "groups": [
      {
        "id": "RUN",
        "label": "독립 배포·재기동 단위"
      }
    ],
    "nodes": [
      {
        "id": "ACT",
        "label": "진행자 · 참여자 · ADMIN",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "CF",
        "label": "Cloudflare · Vercel · 정적과 웹",
        "role": "edge",
        "layer": "edge"
      },
      {
        "id": "WEB",
        "label": "heymoa-web · Next.js",
        "role": "web",
        "layer": "web"
      },
      {
        "id": "ALB",
        "label": "ALB + ACM · 호스트 라우팅 · TLS 종료",
        "role": "edge",
        "layer": "edge"
      },
      {
        "id": "API",
        "label": "api · 요청과 업무 상태",
        "role": "service",
        "group": "RUN",
        "layer": "service"
      },
      {
        "id": "RT",
        "label": "realtime · 오래 무는 연결",
        "role": "service",
        "group": "RUN",
        "layer": "service"
      },
      {
        "id": "WK",
        "label": "조립 함수 · 오디오를 하나로 잇는다",
        "role": "service",
        "group": "RUN",
        "layer": "service"
      },
      {
        "id": "AI",
        "label": "heymoa-ai · 에이전트와 분석",
        "role": "ai",
        "group": "RUN",
        "layer": "ai"
      },
      {
        "id": "ASY",
        "label": "비동기 경계 · SQS",
        "role": "queue",
        "layer": "queue"
      },
      {
        "id": "STO",
        "label": "저장소 · PostgreSQL · Redis · S3",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "EXT",
        "label": "외부 제공자 · 전사 · 화자 분리 · LLM · 로그인 · 이슈 트래커 · 메일 · 관측",
        "role": "external",
        "layer": "external"
      }
    ],
    "edges": [
      {
        "id": "sa.01.e1",
        "source": "ACT",
        "target": "CF"
      },
      {
        "id": "sa.01.e2",
        "source": "CF",
        "target": "WEB"
      },
      {
        "id": "sa.01.e3",
        "source": "WEB",
        "target": "ALB",
        "label": "REST · WebSocket · SSE"
      },
      {
        "id": "sa.01.e4",
        "source": "ALB",
        "target": "API"
      },
      {
        "id": "sa.01.e5",
        "source": "ALB",
        "target": "RT"
      },
      {
        "id": "sa.01.e6",
        "source": "API",
        "target": "AI"
      },
      {
        "id": "sa.01.e7",
        "source": "RT",
        "target": "AI"
      },
      {
        "id": "sa.01.e8",
        "source": "AI",
        "target": "API",
        "dashed": true
      },
      {
        "id": "sa.01.e9",
        "source": "API",
        "target": "ASY",
        "label": "발행",
        "dashed": true
      },
      {
        "id": "sa.01.e10",
        "source": "ASY",
        "target": "WK",
        "label": "소비",
        "dashed": true
      },
      {
        "id": "sa.01.e11",
        "source": "ASY",
        "target": "AI",
        "label": "소비",
        "dashed": true
      },
      {
        "id": "sa.01.e12",
        "source": "API",
        "target": "STO"
      },
      {
        "id": "sa.01.e13",
        "source": "RT",
        "target": "STO"
      },
      {
        "id": "sa.01.e14",
        "source": "WK",
        "target": "STO"
      },
      {
        "id": "sa.01.e15",
        "source": "AI",
        "target": "STO"
      },
      {
        "id": "sa.01.e16",
        "source": "API",
        "target": "EXT"
      },
      {
        "id": "sa.01.e17",
        "source": "RT",
        "target": "EXT"
      },
      {
        "id": "sa.01.e18",
        "source": "WK",
        "target": "EXT"
      },
      {
        "id": "sa.01.e19",
        "source": "AI",
        "target": "EXT"
      }
    ]
  },
  {
    "id": "sa.02",
    "kind": "topology",
    "title": "실시간 전사 경로",
    "description": "브라우저 오디오가 전사와 저장소로 나뉘는 경로",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "web",
        "label": "웹"
      },
      {
        "id": "edge",
        "label": "경계"
      },
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "external",
        "label": "외부"
      },
      {
        "id": "data",
        "label": "데이터"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "WEB",
        "label": "heymoa-web · 마이크 캡처 · 뷰어",
        "role": "web",
        "layer": "web"
      },
      {
        "id": "ALB",
        "label": "ALB",
        "role": "edge",
        "layer": "edge"
      },
      {
        "id": "RT",
        "label": "realtime · 수신 · 중계 · 팬아웃 · 적재",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "API",
        "label": "api · 티켓 발급",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "SN",
        "label": "Soniox · STT",
        "role": "external",
        "layer": "external"
      },
      {
        "id": "S3",
        "label": "S3 · 오디오 세그먼트",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "PG",
        "label": "PostgreSQL · heymoa · 세션 · 세그먼트",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "RED",
        "label": "Redis · 티켓 · 팬아웃",
        "role": "data",
        "layer": "data"
      }
    ],
    "edges": [
      {
        "id": "sa.02.e1",
        "source": "WEB",
        "target": "ALB",
        "label": "REST · 티켓 요청"
      },
      {
        "id": "sa.02.e2",
        "source": "ALB",
        "target": "API"
      },
      {
        "id": "sa.02.e3",
        "source": "API",
        "target": "RED",
        "label": "티켓 발급"
      },
      {
        "id": "sa.02.e4",
        "source": "WEB",
        "target": "ALB",
        "label": "STOMP over WebSocket · WebM/Opus · 캡처 오프셋 · 티켓"
      },
      {
        "id": "sa.02.e5",
        "source": "WEB",
        "target": "ALB",
        "label": "SSE · 전사와 상태"
      },
      {
        "id": "sa.02.e6",
        "source": "ALB",
        "target": "RT"
      },
      {
        "id": "sa.02.e7",
        "source": "RT",
        "target": "RED",
        "label": "ticket consume · fan-out"
      },
      {
        "id": "sa.02.e8",
        "source": "RT",
        "target": "SN",
        "label": "WebSocket · audio relay"
      },
      {
        "id": "sa.02.e9",
        "source": "SN",
        "target": "RT",
        "label": "interim · final transcript",
        "dashed": true
      },
      {
        "id": "sa.02.e10",
        "source": "RT",
        "target": "S3",
        "label": "S3 PUT · 30s audio segment"
      },
      {
        "id": "sa.02.e11",
        "source": "RT",
        "target": "PG",
        "label": "session · segment write"
      }
    ]
  },
  {
    "id": "sa.03",
    "kind": "topology",
    "title": "에이전트 응답 경로",
    "description": "질의와 승인, 응답 스트림, 업무 맥락 조회 경로",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "web",
        "label": "웹"
      },
      {
        "id": "edge",
        "label": "경계"
      },
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "ai",
        "label": "AI"
      },
      {
        "id": "external",
        "label": "외부"
      },
      {
        "id": "data",
        "label": "데이터"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "WEB",
        "label": "heymoa-web · 범위 지정 · 승인 카드",
        "role": "web",
        "layer": "web"
      },
      {
        "id": "ALB",
        "label": "ALB",
        "role": "edge",
        "layer": "edge"
      },
      {
        "id": "API",
        "label": "api · 채팅 접수 · 승인 기록",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "RT",
        "label": "realtime · 응답 스트림 중계",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "AI",
        "label": "heymoa-ai · 에이전트 런타임",
        "role": "ai",
        "layer": "ai"
      },
      {
        "id": "LLM",
        "label": "OpenAI",
        "role": "external",
        "layer": "external"
      },
      {
        "id": "TOOL",
        "label": "Linear · GitHub",
        "role": "external",
        "layer": "external"
      },
      {
        "id": "PG",
        "label": "PostgreSQL · heymoa · heymoa_ai",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "RED",
        "label": "Redis · 승인 알림",
        "role": "data",
        "layer": "data"
      }
    ],
    "edges": [
      {
        "id": "sa.03.e1",
        "source": "WEB",
        "target": "ALB",
        "label": "REST · 질의와 승인"
      },
      {
        "id": "sa.03.e2",
        "source": "WEB",
        "target": "ALB",
        "label": "SSE · 응답 스트림"
      },
      {
        "id": "sa.03.e3",
        "source": "ALB",
        "target": "API"
      },
      {
        "id": "sa.03.e4",
        "source": "ALB",
        "target": "RT"
      },
      {
        "id": "sa.03.e5",
        "source": "API",
        "target": "PG",
        "label": "채팅 · 승인 쓰기"
      },
      {
        "id": "sa.03.e6",
        "source": "API",
        "target": "RED",
        "label": "승인 알림",
        "bidirectional": true
      },
      {
        "id": "sa.03.e7",
        "source": "RT",
        "target": "AI",
        "label": "AI response relay"
      },
      {
        "id": "sa.03.e8",
        "source": "AI",
        "target": "API",
        "label": "context request",
        "dashed": true
      },
      {
        "id": "sa.03.e9",
        "source": "AI",
        "target": "PG",
        "label": "heymoa_ai schema"
      },
      {
        "id": "sa.03.e10",
        "source": "AI",
        "target": "LLM"
      },
      {
        "id": "sa.03.e11",
        "source": "AI",
        "target": "TOOL",
        "label": "write after approval"
      }
    ]
  },
  {
    "id": "sa.04",
    "kind": "topology",
    "title": "회의 종료 후 처리",
    "description": "오디오 조립부터 화자 분리와 회의 분석까지의 비동기 경로",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "web",
        "label": "웹"
      },
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "queue",
        "label": "큐"
      },
      {
        "id": "external",
        "label": "외부"
      },
      {
        "id": "ai",
        "label": "AI"
      },
      {
        "id": "data",
        "label": "데이터"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "WEB",
        "label": "heymoa-web · 종료 · 화자 확인 · 검토",
        "role": "web",
        "layer": "web"
      },
      {
        "id": "WD",
        "label": "워치독 · 돌아오지 않는 회의",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "API",
        "label": "api · 게이트 · 제출 · 결과 수용 · 매핑",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "QD",
        "label": "종료 → 조립 · SQS 표준 큐",
        "role": "queue",
        "layer": "queue"
      },
      {
        "id": "WK",
        "label": "조립 함수 · 세그먼트를 하나로 잇는다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "QM",
        "label": "조립 완료 → 제출 · SQS 표준 큐",
        "role": "queue",
        "layer": "queue"
      },
      {
        "id": "PY",
        "label": "pyannote · 화자 분리",
        "role": "external",
        "layer": "external"
      },
      {
        "id": "QA",
        "label": "매핑 확정 → 분석 · SQS 표준 큐",
        "role": "queue",
        "layer": "queue"
      },
      {
        "id": "AI",
        "label": "heymoa-ai · 회의 분석",
        "role": "ai",
        "layer": "ai"
      },
      {
        "id": "DLQ",
        "label": "처리 실패의 종착 · DLQ",
        "role": "queue",
        "layer": "queue"
      },
      {
        "id": "S3",
        "label": "S3 · 세그먼트 · 합본",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "PG",
        "label": "PostgreSQL · heymoa · heymoa_ai",
        "role": "data",
        "layer": "data"
      }
    ],
    "edges": [
      {
        "id": "sa.04.e1",
        "source": "WEB",
        "target": "API",
        "label": "회의 종료"
      },
      {
        "id": "sa.04.e2",
        "source": "WD",
        "target": "API",
        "label": "타임아웃 종료",
        "dashed": true
      },
      {
        "id": "sa.04.e3",
        "source": "API",
        "target": "QD",
        "label": "publish · after open run count = 0",
        "dashed": true
      },
      {
        "id": "sa.04.e4",
        "source": "QD",
        "target": "WK",
        "label": "소비",
        "dashed": true
      },
      {
        "id": "sa.04.e5",
        "source": "WK",
        "target": "S3",
        "label": "GET segments · PUT merged audio"
      },
      {
        "id": "sa.04.e6",
        "source": "WK",
        "target": "QM",
        "label": "발행",
        "dashed": true
      },
      {
        "id": "sa.04.e7",
        "source": "QM",
        "target": "API",
        "label": "소비",
        "dashed": true
      },
      {
        "id": "sa.04.e8",
        "source": "API",
        "target": "PY",
        "label": "pyannote request · presigned URL"
      },
      {
        "id": "sa.04.e9",
        "source": "PY",
        "target": "API",
        "label": "signed webhook",
        "dashed": true
      },
      {
        "id": "sa.04.e10",
        "source": "API",
        "target": "PG",
        "label": "speaker result · auto mapping"
      },
      {
        "id": "sa.04.e11",
        "source": "WEB",
        "target": "API",
        "label": "speaker mapping confirmed"
      },
      {
        "id": "sa.04.e12",
        "source": "API",
        "target": "QA",
        "label": "발행",
        "dashed": true
      },
      {
        "id": "sa.04.e13",
        "source": "QA",
        "target": "AI",
        "label": "소비",
        "dashed": true
      },
      {
        "id": "sa.04.e14",
        "source": "AI",
        "target": "PG",
        "label": "summary · decisions · action items"
      },
      {
        "id": "sa.04.e15",
        "source": "QD",
        "target": "DLQ",
        "dashed": true
      },
      {
        "id": "sa.04.e16",
        "source": "QM",
        "target": "DLQ",
        "dashed": true
      },
      {
        "id": "sa.04.e17",
        "source": "QA",
        "target": "DLQ",
        "dashed": true
      }
    ]
  },
  {
    "id": "ca.01",
    "kind": "topology",
    "title": "외부 서비스와 AWS 배포 범위",
    "description": "AWS 바깥의 사용자·SaaS와 Region·VPC 내부 자원",
    "direction": "DOWN",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "edge",
        "label": "경계"
      },
      {
        "id": "external",
        "label": "외부"
      },
      {
        "id": "data",
        "label": "데이터"
      }
    ],
    "groups": [
      {
        "id": "AWS",
        "label": "AWS Region · ap-northeast-2",
        "kind": "region"
      },
      {
        "id": "VPC",
        "label": "VPC · 두 가용 영역",
        "parent": "AWS",
        "kind": "vpc"
      }
    ],
    "nodes": [
      {
        "id": "ACT",
        "label": "진행자 · 참여자 · ADMIN",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "CF",
        "label": "Cloudflare · Vercel · DNS · 프록시 · 정적",
        "role": "edge",
        "layer": "edge"
      },
      {
        "id": "SAAS",
        "label": "외부 SaaS · 전사 · 화자 분리 · LLM · 로그인 · 이슈 트래커 · 그래프 · 관측",
        "role": "external",
        "layer": "external"
      },
      {
        "id": "GH",
        "label": "GitHub Actions",
        "role": "external",
        "layer": "external"
      },
      {
        "id": "EDGEL",
        "label": "public 층 · ALB · NAT",
        "role": "edge",
        "group": "VPC",
        "layer": "edge"
      },
      {
        "id": "APP",
        "label": "private · app 층 · ECS Fargate",
        "role": "service",
        "group": "VPC",
        "layer": "service"
      },
      {
        "id": "DATA",
        "label": "private · data 층 · RDS · Redis",
        "role": "data",
        "group": "VPC",
        "layer": "data"
      },
      {
        "id": "REG",
        "label": "Region 서비스 · VPC 밖 · S3 · SQS · ECR · Secrets · CloudWatch · SES · IAM",
        "role": "external",
        "group": "AWS",
        "layer": "external"
      }
    ],
    "edges": [
      {
        "id": "ca.01.e1",
        "source": "ACT",
        "target": "CF"
      },
      {
        "id": "ca.01.e2",
        "source": "ACT",
        "target": "EDGEL",
        "label": "realtime host · DNS only"
      },
      {
        "id": "ca.01.e3",
        "source": "CF",
        "target": "EDGEL",
        "label": "REST host · Cloudflare proxy"
      },
      {
        "id": "ca.01.e4",
        "source": "EDGEL",
        "target": "APP"
      },
      {
        "id": "ca.01.e5",
        "source": "APP",
        "target": "DATA"
      },
      {
        "id": "ca.01.e6",
        "source": "APP",
        "target": "REG"
      },
      {
        "id": "ca.01.e7",
        "source": "APP",
        "target": "SAAS",
        "label": "egress via NAT Gateway"
      },
      {
        "id": "ca.01.e8",
        "source": "GH",
        "target": "REG",
        "dashed": true
      }
    ]
  },
  {
    "id": "ca.02",
    "kind": "topology",
    "title": "VPC와 가용 영역",
    "description": "Region 안의 VPC, 두 가용 영역과 public·private 서브넷",
    "direction": "DOWN",
    "layers": [
      {
        "id": "edge",
        "label": "경계"
      },
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "data",
        "label": "데이터"
      },
      {
        "id": "external",
        "label": "외부"
      }
    ],
    "groups": [
      {
        "id": "REGION",
        "label": "AWS Region · ap-northeast-2",
        "kind": "region"
      },
      {
        "id": "VPC",
        "label": "HeyMoa VPC",
        "kind": "vpc",
        "parent": "REGION"
      },
      {
        "id": "AZA",
        "label": "가용 영역 A",
        "kind": "az",
        "parent": "VPC"
      },
      {
        "id": "AZB",
        "label": "가용 영역 B",
        "kind": "az",
        "parent": "VPC"
      }
    ],
    "nodes": [
      {
        "id": "IGW",
        "label": "Internet Gateway",
        "role": "edge",
        "group": "VPC",
        "layer": "edge"
      },
      {
        "id": "ALB",
        "label": "ALB + ACM · public 층 두 AZ",
        "role": "edge",
        "group": "VPC",
        "layer": "edge"
      },
      {
        "id": "VPE",
        "label": "S3 Gateway Endpoint · 라우팅 테이블 항목 · ENI 없음",
        "role": "edge",
        "group": "VPC",
        "layer": "edge"
      },
      {
        "id": "PUBA",
        "label": "public 서브넷 A · NAT GW + EIP",
        "role": "edge",
        "group": "AZA",
        "layer": "edge"
      },
      {
        "id": "APPA",
        "label": "private · app 서브넷 A · api · realtime · ai",
        "role": "service",
        "group": "AZA",
        "layer": "service"
      },
      {
        "id": "DATA_A",
        "label": "private · data 서브넷 A · RDS 인스턴스 · Redis 노드",
        "role": "data",
        "group": "AZA",
        "layer": "data"
      },
      {
        "id": "PUBB",
        "label": "public 서브넷 B · NAT GW + EIP",
        "role": "edge",
        "group": "AZB",
        "layer": "edge"
      },
      {
        "id": "APPB",
        "label": "private · 두 번째 애플리케이션 서브넷",
        "role": "service",
        "group": "AZB",
        "layer": "service"
      },
      {
        "id": "DATB",
        "label": "private · data 서브넷 B · RDS 인스턴스 · Redis 노드",
        "role": "data",
        "group": "AZB",
        "layer": "data"
      },
      {
        "id": "NET",
        "label": "인터넷 · 외부 vendor와 AWS Region 서비스",
        "role": "external",
        "layer": "external"
      }
    ],
    "edges": [
      {
        "id": "ca.02.e1",
        "source": "IGW",
        "target": "ALB"
      },
      {
        "id": "ca.02.e2",
        "source": "ALB",
        "target": "APPA"
      },
      {
        "id": "ca.02.e3",
        "source": "ALB",
        "target": "APPB"
      },
      {
        "id": "ca.02.e4",
        "source": "APPA",
        "target": "DATA_A"
      },
      {
        "id": "ca.02.e5",
        "source": "APPB",
        "target": "DATA_A",
        "label": "cross-AZ access"
      },
      {
        "id": "ca.02.e6",
        "source": "DATA_A",
        "target": "DATB",
        "label": "replication",
        "bidirectional": true
      },
      {
        "id": "ca.02.e7",
        "source": "APPA",
        "target": "PUBA"
      },
      {
        "id": "ca.02.e8",
        "source": "PUBA",
        "target": "NET"
      },
      {
        "id": "ca.02.e9",
        "source": "APPB",
        "target": "PUBB"
      },
      {
        "id": "ca.02.e10",
        "source": "PUBB",
        "target": "NET"
      },
      {
        "id": "ca.02.e11",
        "source": "APPA",
        "target": "VPE"
      },
      {
        "id": "ca.02.e12",
        "source": "APPB",
        "target": "VPE"
      },
      {
        "id": "ca.02.e13",
        "source": "VPE",
        "target": "NET",
        "label": "Gateway Endpoint · no NAT"
      }
    ]
  },
  {
    "id": "ca.03",
    "kind": "topology",
    "title": "ALB와 ECS 서비스",
    "description": "대상 그룹에서 ECS 서비스와 배포 이미지로 이어지는 경로",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "edge",
        "label": "경계"
      },
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "ai",
        "label": "AI"
      },
      {
        "id": "external",
        "label": "외부"
      }
    ],
    "groups": [
      {
        "id": "CL",
        "label": "ECS 클러스터 하나"
      }
    ],
    "nodes": [
      {
        "id": "ALB",
        "label": "ALB + ACM",
        "role": "edge",
        "layer": "edge"
      },
      {
        "id": "TGA",
        "label": "API 대상 그룹 · 진행 중인 요청을 마친 뒤 연결 종료",
        "role": "edge",
        "layer": "edge"
      },
      {
        "id": "TGR",
        "label": "실시간 대상 그룹 · 연결 종료 유예 값 미확인",
        "role": "edge",
        "layer": "edge"
      },
      {
        "id": "SAPI",
        "label": "서비스 api · CPU · 요청 수로 확장",
        "role": "service",
        "group": "CL",
        "layer": "service"
      },
      {
        "id": "SRT",
        "label": "서비스 realtime · 활성 회의 수로 확장 · 축소 끔",
        "role": "service",
        "group": "CL",
        "layer": "service"
      },
      {
        "id": "SAI",
        "label": "서비스 ai · 동시 스트림으로 확장",
        "role": "ai",
        "group": "CL",
        "layer": "ai"
      },
      {
        "id": "SWK",
        "label": "서비스 없음 · 조립은 VPC 밖 함수다",
        "role": "service",
        "group": "CL",
        "layer": "service"
      },
      {
        "id": "ECR",
        "label": "ECR",
        "role": "external",
        "layer": "external"
      },
      {
        "id": "GH",
        "label": "GitHub Actions",
        "role": "external",
        "layer": "external"
      },
      {
        "id": "CL",
        "label": "ECS 클러스터",
        "role": "service",
        "layer": "service"
      }
    ],
    "edges": [
      {
        "id": "ca.03.e1",
        "source": "ALB",
        "target": "TGA"
      },
      {
        "id": "ca.03.e2",
        "source": "TGA",
        "target": "SAPI"
      },
      {
        "id": "ca.03.e3",
        "source": "ALB",
        "target": "TGR"
      },
      {
        "id": "ca.03.e4",
        "source": "TGR",
        "target": "SRT"
      },
      {
        "id": "ca.03.e5",
        "source": "SAPI",
        "target": "SAI",
        "label": "내부 호출"
      },
      {
        "id": "ca.03.e6",
        "source": "SRT",
        "target": "SAI",
        "label": "내부 호출"
      },
      {
        "id": "ca.03.e7",
        "source": "GH",
        "target": "ECR",
        "label": "이미지 push",
        "dashed": true
      },
      {
        "id": "ca.03.e8",
        "source": "ECR",
        "target": "CL",
        "label": "rolling deploy",
        "dashed": true
      }
    ]
  },
  {
    "id": "ca.04",
    "kind": "topology",
    "title": "서비스별 배포 종료 정책",
    "description": "롤링 배포 때 API 요청과 장기 연결을 종료하는 방식",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "GH",
        "label": "GitHub",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "GA",
        "label": "Actions",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "ECR",
        "label": "ECR",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "ECS",
        "label": "ECS 롤링",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "SA",
        "label": "API 대상 그룹 · 진행 중인 요청을 마친 뒤 연결 종료",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "SR",
        "label": "실시간 대상 그룹 · 연결 종료 유예 값 미확인",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "SW",
        "label": "조립 함수 · 이미지만 갱신",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "SI",
        "label": "ai · 스트림 종료까지",
        "role": "service",
        "layer": "service"
      }
    ],
    "edges": [
      {
        "id": "ca.04.e1",
        "source": "GH",
        "target": "GA"
      },
      {
        "id": "ca.04.e2",
        "source": "GA",
        "target": "ECR"
      },
      {
        "id": "ca.04.e3",
        "source": "ECR",
        "target": "ECS"
      },
      {
        "id": "ca.04.e4",
        "source": "ECS",
        "target": "SA"
      },
      {
        "id": "ca.04.e5",
        "source": "ECS",
        "target": "SR"
      },
      {
        "id": "ca.04.e6",
        "source": "ECS",
        "target": "SW"
      },
      {
        "id": "ca.04.e7",
        "source": "ECS",
        "target": "SI"
      }
    ]
  },
  {
    "id": "ca.05",
    "kind": "topology",
    "title": "실시간 연결 복구",
    "description": "서비스 종료 신호 뒤 오디오를 보존하고 새 세션으로 연결하는 순서",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "A",
        "label": "종료 신호",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "B",
        "label": "남은 오디오 버퍼를 · 마지막 파트로 올린다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "C",
        "label": "열린 세그먼트를 닫는다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "D",
        "label": "전사 세션을 · 중단으로 기록한다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "E",
        "label": "브라우저 자동 재연결 · 새 태스크 · 새 세션",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "F",
        "label": "세션 오프셋이 · 앞뒤를 이어 붙인다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "G",
        "label": "화면에는 · 재연결 중이라고 보여준다",
        "role": "service",
        "layer": "service"
      }
    ],
    "edges": [
      {
        "id": "ca.05.e1",
        "source": "A",
        "target": "B"
      },
      {
        "id": "ca.05.e2",
        "source": "B",
        "target": "C"
      },
      {
        "id": "ca.05.e3",
        "source": "C",
        "target": "D"
      },
      {
        "id": "ca.05.e4",
        "source": "D",
        "target": "E"
      },
      {
        "id": "ca.05.e5",
        "source": "E",
        "target": "F"
      },
      {
        "id": "ca.05.e6",
        "source": "F",
        "target": "G"
      }
    ]
  },
  {
    "id": "ca.06",
    "kind": "topology",
    "title": "데이터 저장소와 접근 경로",
    "description": "애플리케이션에서 RDS·Redis·S3로 이어지는 연결",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "ai",
        "label": "AI"
      },
      {
        "id": "data",
        "label": "데이터"
      },
      {
        "id": "edge",
        "label": "경계"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "API",
        "label": "api",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "RT",
        "label": "realtime",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "WK",
        "label": "조립 함수 · VPC 밖",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "AI",
        "label": "ai",
        "role": "ai",
        "layer": "ai"
      },
      {
        "id": "RDS",
        "label": "RDS PostgreSQL · Multi-AZ · heymoa · heymoa_ai",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "RED",
        "label": "ElastiCache Redis",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "S3",
        "label": "S3 · 리전 서비스",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "SQS",
        "label": "SQS · 리전 서비스",
        "role": "edge",
        "layer": "edge"
      },
      {
        "id": "VPE",
        "label": "Gateway Endpoint",
        "role": "edge",
        "layer": "edge"
      },
      {
        "id": "NAT",
        "label": "NAT GW",
        "role": "edge",
        "layer": "edge"
      }
    ],
    "edges": [
      {
        "id": "ca.06.e1",
        "source": "API",
        "target": "RDS",
        "label": "heymoa"
      },
      {
        "id": "ca.06.e2",
        "source": "RT",
        "target": "RDS",
        "label": "heymoa"
      },
      {
        "id": "ca.06.e3",
        "source": "WK",
        "target": "RDS",
        "label": "잡 행만"
      },
      {
        "id": "ca.06.e4",
        "source": "AI",
        "target": "RDS",
        "label": "heymoa_ai"
      },
      {
        "id": "ca.06.e5",
        "source": "API",
        "target": "RED"
      },
      {
        "id": "ca.06.e6",
        "source": "RT",
        "target": "RED"
      },
      {
        "id": "ca.06.e7",
        "source": "RT",
        "target": "VPE"
      },
      {
        "id": "ca.06.e8",
        "source": "WK",
        "target": "VPE"
      },
      {
        "id": "ca.06.e9",
        "source": "VPE",
        "target": "S3",
        "label": "private route"
      },
      {
        "id": "ca.06.e10",
        "source": "WK",
        "target": "S3",
        "label": "direct AWS API"
      },
      {
        "id": "ca.06.e11",
        "source": "WK",
        "target": "SQS",
        "label": "소비 · 발행"
      },
      {
        "id": "ca.06.e12",
        "source": "API",
        "target": "NAT",
        "label": "발행 · 소비"
      },
      {
        "id": "ca.06.e13",
        "source": "AI",
        "target": "NAT",
        "label": "소비"
      },
      {
        "id": "ca.06.e14",
        "source": "NAT",
        "target": "SQS"
      }
    ]
  },
  {
    "id": "ca.07",
    "kind": "topology",
    "title": "관측과 보안 경계",
    "description": "로그·지표·비밀·운영 접근을 맡는 AWS 자원",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "external",
        "label": "외부"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "APPT",
        "label": "ECS 태스크 · api · realtime · ai",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "CWL",
        "label": "CloudWatch · 로그 그룹 · 경보",
        "role": "external",
        "layer": "external"
      },
      {
        "id": "OBS",
        "label": "Grafana Cloud · Langfuse · 메트릭 · 트레이스",
        "role": "external",
        "layer": "external"
      },
      {
        "id": "SM",
        "label": "Secrets Manager",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "IAM",
        "label": "IAM 역할 · 서비스마다 하나",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "SG",
        "label": "보안그룹 · 연결 하나마다 규칙 하나",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "SSM",
        "label": "SSM · ECS Exec",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "OP",
        "label": "운영자",
        "role": "service",
        "layer": "service"
      }
    ],
    "edges": [
      {
        "id": "ca.07.e1",
        "source": "APPT",
        "target": "CWL"
      },
      {
        "id": "ca.07.e2",
        "source": "APPT",
        "target": "OBS",
        "label": "egress via NAT Gateway"
      },
      {
        "id": "ca.07.e3",
        "source": "SM",
        "target": "APPT",
        "label": "startup injection"
      },
      {
        "id": "ca.07.e4",
        "source": "IAM",
        "target": "APPT",
        "label": "AWS API permissions"
      },
      {
        "id": "ca.07.e5",
        "source": "SG",
        "target": "APPT",
        "label": "network access"
      },
      {
        "id": "ca.07.e6",
        "source": "OP",
        "target": "SSM"
      },
      {
        "id": "ca.07.e7",
        "source": "SSM",
        "target": "APPT"
      }
    ]
  },
  {
    "id": "ca.08",
    "kind": "topology",
    "title": "서비스 연결 관계",
    "description": "사용자 진입부터 애플리케이션·데이터·외부 서비스까지의 통신",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "edge",
        "label": "경계"
      },
      {
        "id": "ai",
        "label": "AI"
      },
      {
        "id": "data",
        "label": "데이터"
      }
    ],
    "groups": [
      {
        "id": "EDGE",
        "label": "엣지"
      },
      {
        "id": "APPT",
        "label": "app 층"
      },
      {
        "id": "DATT",
        "label": "data 층"
      }
    ],
    "nodes": [
      {
        "id": "U",
        "label": "사용자",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "PY",
        "label": "pyannote",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "OPS",
        "label": "운영자",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "CF",
        "label": "Cloudflare",
        "role": "edge",
        "group": "EDGE",
        "layer": "edge"
      },
      {
        "id": "ALB",
        "label": "ALB",
        "role": "edge",
        "group": "EDGE",
        "layer": "edge"
      },
      {
        "id": "API",
        "label": "api",
        "role": "service",
        "group": "APPT",
        "layer": "service"
      },
      {
        "id": "RT",
        "label": "realtime",
        "role": "service",
        "group": "APPT",
        "layer": "service"
      },
      {
        "id": "AI",
        "label": "ai",
        "role": "ai",
        "group": "APPT",
        "layer": "ai"
      },
      {
        "id": "RDS",
        "label": "RDS",
        "role": "data",
        "group": "DATT",
        "layer": "data"
      },
      {
        "id": "RED",
        "label": "Redis",
        "role": "data",
        "group": "DATT",
        "layer": "data"
      },
      {
        "id": "S3",
        "label": "S3",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "NATG",
        "label": "NAT GW",
        "role": "edge",
        "layer": "edge"
      },
      {
        "id": "NET",
        "label": "인터넷",
        "role": "edge",
        "layer": "edge"
      },
      {
        "id": "APPT",
        "label": "ECS 애플리케이션 서비스",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "WK",
        "label": "배포 조립 함수",
        "role": "service",
        "layer": "service"
      }
    ],
    "edges": [
      {
        "id": "ca.08.e1",
        "source": "U",
        "target": "CF",
        "label": "API 호스트"
      },
      {
        "id": "ca.08.e2",
        "source": "CF",
        "target": "ALB"
      },
      {
        "id": "ca.08.e3",
        "source": "U",
        "target": "ALB",
        "label": "실시간 호스트 · DNS 프록시 없음"
      },
      {
        "id": "ca.08.e4",
        "source": "PY",
        "target": "ALB",
        "label": "배포 webhook"
      },
      {
        "id": "ca.08.e5",
        "source": "OPS",
        "target": "APPT",
        "label": "SSM 접속 · 인바운드 포트 없음",
        "dashed": true
      },
      {
        "id": "ca.08.e6",
        "source": "ALB",
        "target": "API"
      },
      {
        "id": "ca.08.e7",
        "source": "ALB",
        "target": "RT"
      },
      {
        "id": "ca.08.e8",
        "source": "API",
        "target": "AI",
        "label": "API 요청"
      },
      {
        "id": "ca.08.e9",
        "source": "RT",
        "target": "AI",
        "label": "AI response relay"
      },
      {
        "id": "ca.08.e10",
        "source": "AI",
        "target": "API",
        "label": "내부 서비스 경로"
      },
      {
        "id": "ca.08.e11",
        "source": "API",
        "target": "RDS",
        "label": "업무 데이터"
      },
      {
        "id": "ca.08.e12",
        "source": "RT",
        "target": "RDS",
        "label": "업무 데이터"
      },
      {
        "id": "ca.08.e13",
        "source": "WK",
        "target": "RDS",
        "label": "분석 작업"
      },
      {
        "id": "ca.08.e14",
        "source": "AI",
        "target": "RDS",
        "label": "AI 데이터"
      },
      {
        "id": "ca.08.e15",
        "source": "API",
        "target": "RED",
        "label": "분석 실행"
      },
      {
        "id": "ca.08.e16",
        "source": "RT",
        "target": "RED",
        "label": "비동기 작업"
      },
      {
        "id": "ca.08.e17",
        "source": "RT",
        "target": "S3",
        "label": "S3 Gateway Endpoint"
      },
      {
        "id": "ca.08.e18",
        "source": "RT",
        "target": "NATG",
        "label": "Soniox 전사"
      },
      {
        "id": "ca.08.e19",
        "source": "API",
        "target": "NATG",
        "label": "pyannote 화자 분리"
      },
      {
        "id": "ca.08.e20",
        "source": "AI",
        "target": "NATG",
        "label": "OpenAI · Linear · GitHub 연동"
      },
      {
        "id": "ca.08.e21",
        "source": "API",
        "target": "NATG",
        "label": "SES 로그인 메일"
      },
      {
        "id": "ca.08.e22",
        "source": "APPT",
        "target": "NATG",
        "label": "관측 · 서비스 기동 · 작업 큐"
      },
      {
        "id": "ca.08.e23",
        "source": "NATG",
        "target": "NET"
      }
    ]
  },
  {
    "id": "meeting.01",
    "kind": "state",
    "title": "회의 상태 변화",
    "description": "회의 시작부터 화자 확인과 회의록 확정까지의 상태",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "state",
        "label": "상태"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "__boundary_0",
        "label": "시작",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "NOT_STARTED",
        "label": "NOT_STARTED",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "IN_PROGRESS",
        "label": "IN_PROGRESS",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "PAUSED",
        "label": "PAUSED",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "ENDED",
        "label": "ENDED",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "화자분리중",
        "label": "화자분리중",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "화자확인대기",
        "label": "화자확인대기",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "요약생성중",
        "label": "요약생성중",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "검토대기",
        "label": "검토대기",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "확정",
        "label": "확정",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "__boundary_1",
        "label": "종료",
        "role": "state",
        "layer": "state"
      }
    ],
    "edges": [
      {
        "id": "meeting.01.e1",
        "source": "__boundary_0",
        "target": "NOT_STARTED",
        "label": "회의록 생성"
      },
      {
        "id": "meeting.01.e2",
        "source": "NOT_STARTED",
        "target": "IN_PROGRESS",
        "label": "진행자가 시작"
      },
      {
        "id": "meeting.01.e3",
        "source": "IN_PROGRESS",
        "target": "PAUSED",
        "label": "진행자가 중지"
      },
      {
        "id": "meeting.01.e4",
        "source": "PAUSED",
        "target": "IN_PROGRESS",
        "label": "진행자가 재개"
      },
      {
        "id": "meeting.01.e5",
        "source": "IN_PROGRESS",
        "target": "ENDED",
        "label": "진행자가 종료"
      },
      {
        "id": "meeting.01.e6",
        "source": "PAUSED",
        "target": "ENDED",
        "label": "중지 상태에서 종료"
      },
      {
        "id": "meeting.01.e7",
        "source": "ENDED",
        "target": "화자분리중",
        "label": "잡 발행"
      },
      {
        "id": "meeting.01.e8",
        "source": "화자분리중",
        "target": "화자확인대기",
        "label": "화자 구간 도착"
      },
      {
        "id": "meeting.01.e9",
        "source": "화자분리중",
        "target": "요약생성중",
        "label": "화자 분리 실패 시 매핑 단계 생략"
      },
      {
        "id": "meeting.01.e10",
        "source": "화자확인대기",
        "target": "요약생성중",
        "label": "사람이 매핑을 확정"
      },
      {
        "id": "meeting.01.e11",
        "source": "요약생성중",
        "target": "검토대기",
        "label": "분석 완료"
      },
      {
        "id": "meeting.01.e12",
        "source": "검토대기",
        "target": "확정",
        "label": "사람이 확정"
      },
      {
        "id": "meeting.01.e13",
        "source": "확정",
        "target": "검토대기",
        "label": "참여자가 다시 수정"
      },
      {
        "id": "meeting.01.e14",
        "source": "확정",
        "target": "__boundary_1"
      }
    ]
  },
  {
    "id": "meeting.02",
    "kind": "sequence",
    "title": "회의 중 중지와 재개",
    "description": "중지 전후의 전사 run과 오디오 offset 처리 순서",
    "direction": "DOWN",
    "layers": [],
    "actors": [
      {
        "id": "B",
        "label": "브라우저(진행자)",
        "role": "service"
      },
      {
        "id": "API",
        "label": "api",
        "role": "service"
      },
      {
        "id": "RT",
        "label": "realtime",
        "role": "service"
      },
      {
        "id": "SN",
        "label": "Soniox",
        "role": "service"
      },
      {
        "id": "S3",
        "label": "S3",
        "role": "service"
      },
      {
        "id": "DB",
        "label": "RDS",
        "role": "service"
      },
      {
        "id": "V",
        "label": "브라우저(뷰어)",
        "role": "service"
      }
    ],
    "steps": [
      {
        "type": "section",
        "id": "meeting.02.s1",
        "label": "첫 번째 전사 세션 시작",
        "variant": "note"
      },
      {
        "type": "message",
        "id": "meeting.02.m2",
        "source": "B",
        "target": "API",
        "label": "회의 시작"
      },
      {
        "type": "message",
        "id": "meeting.02.m3",
        "source": "API",
        "target": "DB",
        "label": "상태 = IN_PROGRESS"
      },
      {
        "type": "message",
        "id": "meeting.02.m4",
        "source": "B",
        "target": "API",
        "label": "티켓 요청"
      },
      {
        "type": "message",
        "id": "meeting.02.m5",
        "source": "API",
        "target": "B",
        "label": "ticket (30초 · 일회용)",
        "dashed": true
      },
      {
        "type": "message",
        "id": "meeting.02.m6",
        "source": "B",
        "target": "RT",
        "label": "WebSocket 연결"
      },
      {
        "type": "message",
        "id": "meeting.02.m7",
        "source": "RT",
        "target": "DB",
        "label": "run 1 열림 · offset 0"
      },
      {
        "type": "section",
        "id": "meeting.02.s8",
        "label": "발화 중",
        "variant": "loop"
      },
      {
        "type": "message",
        "id": "meeting.02.m9",
        "source": "B",
        "target": "RT",
        "label": "WebM/Opus 청크 + 캡처 오프셋"
      },
      {
        "type": "message",
        "id": "meeting.02.m10",
        "source": "RT",
        "target": "SN",
        "label": "중계"
      },
      {
        "type": "message",
        "id": "meeting.02.m11",
        "source": "SN",
        "target": "RT",
        "label": "토큰",
        "dashed": true
      },
      {
        "type": "message",
        "id": "meeting.02.m12",
        "source": "RT",
        "target": "V",
        "label": "확정 전 문장 팬아웃 (유실 허용)",
        "dashed": true
      },
      {
        "type": "message",
        "id": "meeting.02.m13",
        "source": "SN",
        "target": "RT",
        "label": "문장 끝 신호",
        "dashed": true
      },
      {
        "type": "message",
        "id": "meeting.02.m14",
        "source": "RT",
        "target": "DB",
        "label": "세그먼트 1행"
      },
      {
        "type": "message",
        "id": "meeting.02.m15",
        "source": "RT",
        "target": "S3",
        "label": "30초마다 오브젝트 하나"
      },
      {
        "type": "message",
        "id": "meeting.02.m16",
        "source": "RT",
        "target": "V",
        "label": "확정 줄",
        "dashed": true
      },
      {
        "type": "section",
        "id": "meeting.02.s17",
        "label": "",
        "variant": "end"
      },
      {
        "type": "section",
        "id": "meeting.02.s18",
        "label": "",
        "variant": "end"
      },
      {
        "type": "section",
        "id": "meeting.02.s19",
        "label": "진행자가 회의를 중지",
        "variant": "note"
      },
      {
        "type": "message",
        "id": "meeting.02.m20",
        "source": "B",
        "target": "API",
        "label": "중지"
      },
      {
        "type": "message",
        "id": "meeting.02.m21",
        "source": "API",
        "target": "DB",
        "label": "상태 = PAUSED"
      },
      {
        "type": "message",
        "id": "meeting.02.m22",
        "source": "API",
        "target": "RT",
        "label": "세션 종료 지시"
      },
      {
        "type": "message",
        "id": "meeting.02.m23",
        "source": "RT",
        "target": "SN",
        "label": "finalize"
      },
      {
        "type": "message",
        "id": "meeting.02.m24",
        "source": "SN",
        "target": "RT",
        "label": "남은 토큰 + 종료",
        "dashed": true
      },
      {
        "type": "message",
        "id": "meeting.02.m25",
        "source": "RT",
        "target": "S3",
        "label": "남은 꼬리를 오브젝트로"
      },
      {
        "type": "message",
        "id": "meeting.02.m26",
        "source": "RT",
        "target": "DB",
        "label": "run 1 닫힘 · duration 기록"
      },
      {
        "type": "section",
        "id": "meeting.02.s27",
        "label": "",
        "variant": "end"
      },
      {
        "type": "section",
        "id": "meeting.02.s28",
        "label": "재개할 때 새 전사 세션 생성",
        "variant": "note"
      },
      {
        "type": "message",
        "id": "meeting.02.m29",
        "source": "B",
        "target": "API",
        "label": "재개"
      },
      {
        "type": "message",
        "id": "meeting.02.m30",
        "source": "API",
        "target": "DB",
        "label": "상태 = IN_PROGRESS"
      },
      {
        "type": "message",
        "id": "meeting.02.m31",
        "source": "B",
        "target": "RT",
        "label": "새 WebSocket (새 티켓)"
      },
      {
        "type": "message",
        "id": "meeting.02.m32",
        "source": "RT",
        "target": "DB",
        "label": "run 2 열림 · offset = 앞선 run 들의 duration 합"
      },
      {
        "type": "section",
        "id": "meeting.02.s33",
        "label": "전사 run 사이의 중지 시간은 오디오에 넣지 않음",
        "variant": "note"
      },
      {
        "type": "section",
        "id": "meeting.02.s34",
        "label": "",
        "variant": "end"
      }
    ]
  },
  {
    "id": "meeting.03",
    "kind": "topology",
    "title": "실시간 연결이 끊겼을 때",
    "description": "사용자 중지·배포·예기치 않은 장애에 따른 처리 차이",
    "direction": "DOWN",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "START",
        "label": "연결이 끊겼다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "Q1",
        "label": "누가 끊었나",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "U",
        "label": "진행자가 중지·종료 · ───── · 의도된 것",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "D",
        "label": "배포·스케일 인 · SIGTERM · ───── · 계획된 것",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "C",
        "label": "태스크 크래시 · 네트워크 · ───── · 예기치 않은 것",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "UR",
        "label": "세션 COMPLETED · 오디오 유실 0",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "DR",
        "label": "남은 버퍼를 마지막 파트로 · 세션 INTERRUPTED · ───── · 오디오 유실 0",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "CR",
        "label": "버퍼가 메모리와 함께 사라진다 · ───── · 최대 109초 유실",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "RECON",
        "label": "브라우저 자동 재연결 · 새 태스크 · 새 세션 · 오프셋이 이어 붙인다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "WD",
        "label": "heartbeat 60초 초과 · 다른 태스크가 죽은 세션을 정리",
        "role": "service",
        "layer": "service"
      }
    ],
    "edges": [
      {
        "id": "meeting.03.e1",
        "source": "U",
        "target": "UR"
      },
      {
        "id": "meeting.03.e2",
        "source": "D",
        "target": "DR"
      },
      {
        "id": "meeting.03.e3",
        "source": "C",
        "target": "CR"
      },
      {
        "id": "meeting.03.e4",
        "source": "UR",
        "target": "RECON"
      },
      {
        "id": "meeting.03.e5",
        "source": "DR",
        "target": "RECON"
      },
      {
        "id": "meeting.03.e6",
        "source": "CR",
        "target": "RECON"
      },
      {
        "id": "meeting.03.e7",
        "source": "RECON",
        "target": "WD"
      },
      {
        "id": "meeting.03.e8",
        "source": "START",
        "target": "Q1"
      },
      {
        "id": "meeting.03.e9",
        "source": "Q1",
        "target": "U"
      },
      {
        "id": "meeting.03.e10",
        "source": "Q1",
        "target": "D"
      },
      {
        "id": "meeting.03.e11",
        "source": "Q1",
        "target": "C"
      }
    ]
  },
  {
    "id": "meeting.04",
    "kind": "sequence",
    "title": "종료 후 회의록 생성",
    "description": "오디오 조립, 화자 확인, 분석, 최종 확정 순서",
    "direction": "DOWN",
    "layers": [],
    "actors": [
      {
        "id": "B",
        "label": "브라우저",
        "role": "service"
      },
      {
        "id": "API",
        "label": "api",
        "role": "service"
      },
      {
        "id": "RT",
        "label": "realtime",
        "role": "service"
      },
      {
        "id": "DB",
        "label": "RDS",
        "role": "service"
      },
      {
        "id": "Q",
        "label": "잡 큐",
        "role": "service"
      },
      {
        "id": "WK",
        "label": "조립 함수",
        "role": "service"
      },
      {
        "id": "S3",
        "label": "S3",
        "role": "service"
      },
      {
        "id": "PY",
        "label": "pyannote",
        "role": "service"
      },
      {
        "id": "AI",
        "label": "heymoa-ai",
        "role": "service"
      }
    ],
    "steps": [
      {
        "type": "message",
        "id": "meeting.04.m1",
        "source": "B",
        "target": "API",
        "label": "종료 (또는 워치독 타임아웃)"
      },
      {
        "type": "message",
        "id": "meeting.04.m2",
        "source": "API",
        "target": "RT",
        "label": "진행 중 run 종료 지시"
      },
      {
        "type": "message",
        "id": "meeting.04.m3",
        "source": "RT",
        "target": "S3",
        "label": "남은 꼬리를 오브젝트로"
      },
      {
        "type": "message",
        "id": "meeting.04.m4",
        "source": "RT",
        "target": "DB",
        "label": "run 닫힘 · duration 기록"
      },
      {
        "type": "message",
        "id": "meeting.04.m5",
        "source": "API",
        "target": "DB",
        "label": "상태 = ENDED"
      },
      {
        "type": "message",
        "id": "meeting.04.m6",
        "source": "API",
        "target": "Q",
        "label": "조립 잡 발행 (열린 run 0 확인 후)"
      },
      {
        "type": "message",
        "id": "meeting.04.m7",
        "source": "Q",
        "target": "WK",
        "label": "소비"
      },
      {
        "type": "message",
        "id": "meeting.04.m8",
        "source": "WK",
        "target": "S3",
        "label": "세그먼트들을 순서대로 읽는다"
      },
      {
        "type": "section",
        "id": "meeting.04.s9",
        "label": "조립 함수는 ffmpeg -c copy를 사용하고 run 사이를 채우지 않음",
        "variant": "note"
      },
      {
        "type": "message",
        "id": "meeting.04.m10",
        "source": "WK",
        "target": "S3",
        "label": ".ogg 합본 하나로 쓴다"
      },
      {
        "type": "message",
        "id": "meeting.04.m11",
        "source": "WK",
        "target": "Q",
        "label": "조립 완료 발행"
      },
      {
        "type": "message",
        "id": "meeting.04.m12",
        "source": "Q",
        "target": "API",
        "label": "소비"
      },
      {
        "type": "message",
        "id": "meeting.04.m13",
        "source": "API",
        "target": "PY",
        "label": "presigned URL + webhook"
      },
      {
        "type": "message",
        "id": "meeting.04.m14",
        "source": "API",
        "target": "DB",
        "label": "제출 시각 기록 (워치독용)"
      },
      {
        "type": "message",
        "id": "meeting.04.m15",
        "source": "PY",
        "target": "API",
        "label": "서명된 webhook",
        "dashed": true
      },
      {
        "type": "message",
        "id": "meeting.04.m16",
        "source": "API",
        "target": "DB",
        "label": "화자 구간 + 겹침 최장 기계 매핑"
      },
      {
        "type": "message",
        "id": "meeting.04.m17",
        "source": "API",
        "target": "B",
        "label": "화자 확인 알림",
        "dashed": true
      },
      {
        "type": "section",
        "id": "meeting.04.s18",
        "label": "사용자가 화자를 확인할 때까지 대기",
        "variant": "note"
      },
      {
        "type": "message",
        "id": "meeting.04.m19",
        "source": "B",
        "target": "API",
        "label": "화자 매핑 · 수정 · 확인"
      },
      {
        "type": "message",
        "id": "meeting.04.m20",
        "source": "API",
        "target": "Q",
        "label": "분석 잡 발행"
      },
      {
        "type": "message",
        "id": "meeting.04.m21",
        "source": "Q",
        "target": "AI",
        "label": "전사 + 확정된 화자"
      },
      {
        "type": "message",
        "id": "meeting.04.m22",
        "source": "AI",
        "target": "DB",
        "label": "요약 · 결정 · 액션 (담당자 제안 포함)"
      },
      {
        "type": "message",
        "id": "meeting.04.m23",
        "source": "API",
        "target": "B",
        "label": "회의 분석 완료 알림",
        "dashed": true
      },
      {
        "type": "message",
        "id": "meeting.04.m24",
        "source": "B",
        "target": "API",
        "label": "검토 후 확정"
      }
    ]
  },
  {
    "id": "meeting.05",
    "kind": "topology",
    "title": "종료 후 실패와 재시도",
    "description": "오디오 조립·화자 분리·분석 실패의 복구 경로",
    "direction": "DOWN",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "unknown",
        "label": "미정"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "E",
        "label": "종료",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "D1",
        "label": "화자 분리",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "M",
        "label": "화자 확인 대기",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "SKIP",
        "label": "매핑을 건너뛴다 · 화자 없이 요약으로",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "DEAD",
        "label": "갈 곳이 없다 · 지금은 1회 재시도가 끝",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "D2",
        "label": "사람이 들어오나",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "A",
        "label": "분석",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "NEVER",
        "label": "미정 · 자동 생성하나 계속 기다리나",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "D3",
        "label": "분석",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "R",
        "label": "검토 대기",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "RETRY",
        "label": "워치독이 1회 재디스패치 · 그 뒤는 미정",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "CF",
        "label": "확정",
        "role": "service",
        "layer": "service"
      }
    ],
    "edges": [
      {
        "id": "meeting.05.e1",
        "source": "E",
        "target": "D1"
      },
      {
        "id": "meeting.05.e2",
        "source": "D1",
        "target": "M",
        "label": "성공"
      },
      {
        "id": "meeting.05.e3",
        "source": "D1",
        "target": "SKIP",
        "label": "벤더 실패"
      },
      {
        "id": "meeting.05.e4",
        "source": "D1",
        "target": "DEAD",
        "label": "잡이 죽었다"
      },
      {
        "id": "meeting.05.e5",
        "source": "M",
        "target": "D2"
      },
      {
        "id": "meeting.05.e6",
        "source": "D2",
        "target": "A",
        "label": "들어옴"
      },
      {
        "id": "meeting.05.e7",
        "source": "D2",
        "target": "NEVER",
        "label": "영영 안 들어옴"
      },
      {
        "id": "meeting.05.e8",
        "source": "A",
        "target": "D3"
      },
      {
        "id": "meeting.05.e9",
        "source": "D3",
        "target": "R",
        "label": "성공"
      },
      {
        "id": "meeting.05.e10",
        "source": "D3",
        "target": "RETRY",
        "label": "실패"
      },
      {
        "id": "meeting.05.e11",
        "source": "SKIP",
        "target": "A"
      },
      {
        "id": "meeting.05.e12",
        "source": "R",
        "target": "CF"
      },
      {
        "id": "meeting.05.e13",
        "source": "CF",
        "target": "R"
      }
    ]
  },
  {
    "id": "chat.01",
    "kind": "state",
    "title": "1. 범위가 먼저다",
    "description": "1. 범위가 먼저다",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "state",
        "label": "상태"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "__boundary_0",
        "label": "시작",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "범위선택",
        "label": "범위선택",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "워크스페이스범위",
        "label": "워크스페이스범위",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "회의록범위",
        "label": "회의록범위",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "활성채팅",
        "label": "활성채팅",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "질의",
        "label": "질의",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "응답스트림",
        "label": "응답스트림",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "도구승인대기",
        "label": "도구승인대기",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "실행",
        "label": "실행",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "거절",
        "label": "거절",
        "role": "state",
        "layer": "state"
      },
      {
        "id": "만료",
        "label": "만료",
        "role": "state",
        "layer": "state"
      }
    ],
    "edges": [
      {
        "id": "chat.01.e1",
        "source": "__boundary_0",
        "target": "범위선택"
      },
      {
        "id": "chat.01.e2",
        "source": "범위선택",
        "target": "워크스페이스범위",
        "label": "범위 = 워크스페이스"
      },
      {
        "id": "chat.01.e3",
        "source": "범위선택",
        "target": "회의록범위",
        "label": "범위 = 회의록"
      },
      {
        "id": "chat.01.e4",
        "source": "워크스페이스범위",
        "target": "활성채팅",
        "label": "사용자·워크스페이스당 하나"
      },
      {
        "id": "chat.01.e5",
        "source": "회의록범위",
        "target": "활성채팅",
        "label": "사용자·회의록당 하나"
      },
      {
        "id": "chat.01.e6",
        "source": "활성채팅",
        "target": "질의"
      },
      {
        "id": "chat.01.e7",
        "source": "질의",
        "target": "응답스트림"
      },
      {
        "id": "chat.01.e8",
        "source": "응답스트림",
        "target": "도구승인대기",
        "label": "쓰기 도구를 부르려 한다"
      },
      {
        "id": "chat.01.e9",
        "source": "응답스트림",
        "target": "질의",
        "label": "그냥 답하고 끝"
      },
      {
        "id": "chat.01.e10",
        "source": "도구승인대기",
        "target": "실행",
        "label": "승인"
      },
      {
        "id": "chat.01.e11",
        "source": "도구승인대기",
        "target": "거절",
        "label": "거절"
      },
      {
        "id": "chat.01.e12",
        "source": "도구승인대기",
        "target": "만료",
        "label": "300초 초과"
      },
      {
        "id": "chat.01.e13",
        "source": "실행",
        "target": "응답스트림"
      },
      {
        "id": "chat.01.e14",
        "source": "거절",
        "target": "응답스트림"
      },
      {
        "id": "chat.01.e15",
        "source": "만료",
        "target": "응답스트림"
      }
    ]
  },
  {
    "id": "chat.02",
    "kind": "sequence",
    "title": "2. 정상 흐름 — 질의와 응답",
    "description": "2. 정상 흐름 — 질의와 응답",
    "direction": "DOWN",
    "layers": [],
    "actors": [
      {
        "id": "B",
        "label": "브라우저",
        "role": "service"
      },
      {
        "id": "API",
        "label": "api",
        "role": "service"
      },
      {
        "id": "RT",
        "label": "realtime",
        "role": "service"
      },
      {
        "id": "DB",
        "label": "RDS",
        "role": "service"
      },
      {
        "id": "AI",
        "label": "heymoa-ai",
        "role": "service"
      },
      {
        "id": "AIDB",
        "label": "RDS heymoa_ai",
        "role": "service"
      }
    ],
    "steps": [
      {
        "type": "message",
        "id": "chat.02.m1",
        "source": "B",
        "target": "API",
        "label": "채팅 생성 · 범위 지정"
      },
      {
        "type": "message",
        "id": "chat.02.m2",
        "source": "API",
        "target": "DB",
        "label": "채팅 1행 (범위 · 활성)"
      },
      {
        "type": "message",
        "id": "chat.02.m3",
        "source": "B",
        "target": "API",
        "label": "티켓 요청"
      },
      {
        "type": "message",
        "id": "chat.02.m4",
        "source": "API",
        "target": "B",
        "label": "ticket",
        "dashed": true
      },
      {
        "type": "message",
        "id": "chat.02.m5",
        "source": "B",
        "target": "RT",
        "label": "메시지 전송 (SSE 응답)"
      },
      {
        "type": "message",
        "id": "chat.02.m6",
        "source": "RT",
        "target": "DB",
        "label": "사용자 메시지 저장"
      },
      {
        "type": "message",
        "id": "chat.02.m7",
        "source": "RT",
        "target": "AI",
        "label": "relay"
      },
      {
        "type": "message",
        "id": "chat.02.m8",
        "source": "AI",
        "target": "API",
        "label": "회의 맥락 조회 (내부 토큰)"
      },
      {
        "type": "message",
        "id": "chat.02.m9",
        "source": "API",
        "target": "DB",
        "label": "회의록 · 요약 · 결정 · 액션"
      },
      {
        "type": "message",
        "id": "chat.02.m10",
        "source": "API",
        "target": "AI",
        "label": "맥락",
        "dashed": true
      },
      {
        "type": "message",
        "id": "chat.02.m11",
        "source": "AI",
        "target": "AIDB",
        "label": "벡터 검색 · 체크포인트"
      },
      {
        "type": "section",
        "id": "chat.02.s12",
        "label": "토큰 스트림",
        "variant": "loop"
      },
      {
        "type": "message",
        "id": "chat.02.m13",
        "source": "AI",
        "target": "RT",
        "label": "token",
        "dashed": true
      },
      {
        "type": "message",
        "id": "chat.02.m14",
        "source": "RT",
        "target": "B",
        "label": "변환 없이 통과",
        "dashed": true
      },
      {
        "type": "section",
        "id": "chat.02.s15",
        "label": "",
        "variant": "end"
      },
      {
        "type": "message",
        "id": "chat.02.m16",
        "source": "AI",
        "target": "RT",
        "label": "message_end",
        "dashed": true
      },
      {
        "type": "message",
        "id": "chat.02.m17",
        "source": "RT",
        "target": "DB",
        "label": "어시스턴트 메시지 저장"
      }
    ]
  },
  {
    "id": "chat.03",
    "kind": "sequence",
    "title": "3. 도구 승인 — 인스턴스가 갈리는 자리",
    "description": "3. 도구 승인 — 인스턴스가 갈리는 자리",
    "direction": "DOWN",
    "layers": [],
    "actors": [
      {
        "id": "B",
        "label": "브라우저",
        "role": "service"
      },
      {
        "id": "RT1",
        "label": "realtime ① — 스트림 소유",
        "role": "service"
      },
      {
        "id": "RT2",
        "label": "realtime ②",
        "role": "service"
      },
      {
        "id": "API",
        "label": "api",
        "role": "service"
      },
      {
        "id": "DB",
        "label": "RDS",
        "role": "service"
      },
      {
        "id": "R",
        "label": "Redis",
        "role": "service"
      },
      {
        "id": "AI",
        "label": "heymoa-ai",
        "role": "service"
      },
      {
        "id": "X",
        "label": "Linear · GitHub",
        "role": "service"
      }
    ],
    "steps": [
      {
        "type": "message",
        "id": "chat.03.m1",
        "source": "AI",
        "target": "RT1",
        "label": "도구 승인 요청",
        "dashed": true
      },
      {
        "type": "message",
        "id": "chat.03.m2",
        "source": "RT1",
        "target": "B",
        "label": "승인 카드",
        "dashed": true
      },
      {
        "type": "section",
        "id": "chat.03.s3",
        "label": "AI: 여기서 최대 300초 기다린다",
        "variant": "note"
      },
      {
        "type": "message",
        "id": "chat.03.m4",
        "source": "B",
        "target": "API",
        "label": "승인 (REST — 어느 인스턴스로 갈지 모른다)"
      },
      {
        "type": "message",
        "id": "chat.03.m5",
        "source": "API",
        "target": "DB",
        "label": "승인 상태 기록"
      },
      {
        "type": "section",
        "id": "chat.03.s6",
        "label": "API,DB: DB 가 정본이다",
        "variant": "note"
      },
      {
        "type": "message",
        "id": "chat.03.m7",
        "source": "API",
        "target": "R",
        "label": "알림 발행"
      },
      {
        "type": "message",
        "id": "chat.03.m8",
        "source": "R",
        "target": "RT1",
        "label": "스트림 소유 인스턴스가 줍는다",
        "dashed": true
      },
      {
        "type": "section",
        "id": "chat.03.s9",
        "label": "RT2: ② 도 받지만 자기 스트림이 아니라 버린다",
        "variant": "note"
      },
      {
        "type": "section",
        "id": "chat.03.s10",
        "label": "알림을 놓쳤다",
        "variant": "alt"
      },
      {
        "type": "message",
        "id": "chat.03.m11",
        "source": "RT1",
        "target": "DB",
        "label": "짧은 폴링이 줍는다"
      },
      {
        "type": "section",
        "id": "chat.03.s12",
        "label": "",
        "variant": "end"
      },
      {
        "type": "message",
        "id": "chat.03.m13",
        "source": "RT1",
        "target": "AI",
        "label": "재개"
      },
      {
        "type": "message",
        "id": "chat.03.m14",
        "source": "AI",
        "target": "X",
        "label": "쓰기 실행"
      },
      {
        "type": "message",
        "id": "chat.03.m15",
        "source": "AI",
        "target": "RT1",
        "label": "결과",
        "dashed": true
      },
      {
        "type": "message",
        "id": "chat.03.m16",
        "source": "RT1",
        "target": "B",
        "label": "완료",
        "dashed": true
      }
    ]
  },
  {
    "id": "chat.04",
    "kind": "topology",
    "title": "4. 채팅이 회의록을 만들고 고칠 때",
    "description": "4. 채팅이 회의록을 만들고 고칠 때",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "ai",
        "label": "AI"
      },
      {
        "id": "data",
        "label": "데이터"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "U",
        "label": "질의 · 다음 주 킥오프 회의록 만들어 줘",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "AI",
        "label": "heymoa-ai",
        "role": "ai",
        "layer": "ai"
      },
      {
        "id": "T",
        "label": "쓰기 도구",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "AP",
        "label": "승인 카드",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "API",
        "label": "api",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "DB",
        "label": "회의록 · 참가자",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "X",
        "label": "Linear · GitHub",
        "role": "data",
        "layer": "data"
      },
      {
        "id": "AP2",
        "label": "승인 카드",
        "role": "service",
        "layer": "service"
      }
    ],
    "edges": [
      {
        "id": "chat.04.e1",
        "source": "U",
        "target": "AI"
      },
      {
        "id": "chat.04.e2",
        "source": "AI",
        "target": "T"
      },
      {
        "id": "chat.04.e3",
        "source": "T",
        "target": "AP",
        "label": "승인 필요"
      },
      {
        "id": "chat.04.e4",
        "source": "AP",
        "target": "API"
      },
      {
        "id": "chat.04.e5",
        "source": "API",
        "target": "DB"
      },
      {
        "id": "chat.04.e6",
        "source": "T",
        "target": "X",
        "label": "외부 도구"
      },
      {
        "id": "chat.04.e7",
        "source": "AP2",
        "target": "X"
      }
    ]
  },
  {
    "id": "live.01",
    "kind": "sequence",
    "title": "2. 회의 중 개인 채팅 — 맥락이 \"지금까지의 전사\"다",
    "description": "2. 회의 중 개인 채팅 — 맥락이 \"지금까지의 전사\"다",
    "direction": "DOWN",
    "layers": [],
    "actors": [
      {
        "id": "B",
        "label": "브라우저(참여자)",
        "role": "service"
      },
      {
        "id": "RT",
        "label": "realtime",
        "role": "service"
      },
      {
        "id": "DB",
        "label": "RDS",
        "role": "service"
      },
      {
        "id": "AI",
        "label": "heymoa-ai",
        "role": "service"
      },
      {
        "id": "API",
        "label": "api",
        "role": "service"
      }
    ],
    "steps": [
      {
        "type": "section",
        "id": "live.01.s1",
        "label": "B,DB: 회의는 계속 돌고 있다",
        "variant": "note"
      },
      {
        "type": "message",
        "id": "live.01.m2",
        "source": "B",
        "target": "RT",
        "label": "질의 (SSE 응답)"
      },
      {
        "type": "message",
        "id": "live.01.m3",
        "source": "RT",
        "target": "AI",
        "label": "relay"
      },
      {
        "type": "message",
        "id": "live.01.m4",
        "source": "AI",
        "target": "API",
        "label": "맥락 조회"
      },
      {
        "type": "message",
        "id": "live.01.m5",
        "source": "API",
        "target": "DB",
        "label": "이 회의록의 세그먼트 — 지금까지"
      },
      {
        "type": "message",
        "id": "live.01.m6",
        "source": "API",
        "target": "AI",
        "label": "전사 + 회의 정보",
        "dashed": true
      },
      {
        "type": "section",
        "id": "live.01.s7",
        "label": "토큰",
        "variant": "loop"
      },
      {
        "type": "message",
        "id": "live.01.m8",
        "source": "AI",
        "target": "RT",
        "label": "token",
        "dashed": true
      },
      {
        "type": "message",
        "id": "live.01.m9",
        "source": "RT",
        "target": "B",
        "label": "통과",
        "dashed": true
      },
      {
        "type": "section",
        "id": "live.01.s10",
        "label": "",
        "variant": "end"
      },
      {
        "type": "message",
        "id": "live.01.m11",
        "source": "AI",
        "target": "RT",
        "label": "message_end",
        "dashed": true
      },
      {
        "type": "message",
        "id": "live.01.m12",
        "source": "RT",
        "target": "DB",
        "label": "메시지 저장"
      }
    ]
  },
  {
    "id": "live.02",
    "kind": "topology",
    "title": "3. 회의 관리 에이전트 — 무엇이 비어 있나",
    "description": "3. 회의 관리 에이전트 — 무엇이 비어 있나",
    "direction": "RIGHT",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "unknown",
        "label": "미정"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "S",
        "label": "세그먼트가 쌓인다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "Q1",
        "label": "① 언제 도나",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "R1",
        "label": "N초마다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "R2",
        "label": "세그먼트 N개마다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "R3",
        "label": "화제 전환을 감지하면",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "R4",
        "label": "사용자가 누를 때만",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "Q2",
        "label": "② 무엇을 주나",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "C1",
        "label": "전사 전체를 매번",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "C2",
        "label": "직전 구간만 + 이전 결과",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "Q3",
        "label": "③ 어디에 쓰나",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "W1",
        "label": "기존 회의 항목 테이블 · ❌ 분석 잡을 반드시 가리켜야 한다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "W2",
        "label": "새 테이블 · 회의 중 항목",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "W3",
        "label": "안 쓴다 · 화면에만",
        "role": "service",
        "layer": "service"
      }
    ],
    "edges": [
      {
        "id": "live.02.e1",
        "source": "S",
        "target": "Q1"
      },
      {
        "id": "live.02.e2",
        "source": "Q1",
        "target": "R1",
        "dashed": true
      },
      {
        "id": "live.02.e3",
        "source": "Q1",
        "target": "R2",
        "dashed": true
      },
      {
        "id": "live.02.e4",
        "source": "Q1",
        "target": "R3",
        "dashed": true
      },
      {
        "id": "live.02.e5",
        "source": "Q1",
        "target": "R4",
        "dashed": true
      },
      {
        "id": "live.02.e6",
        "source": "R1",
        "target": "Q2"
      },
      {
        "id": "live.02.e7",
        "source": "R2",
        "target": "Q2"
      },
      {
        "id": "live.02.e8",
        "source": "R3",
        "target": "Q2"
      },
      {
        "id": "live.02.e9",
        "source": "R4",
        "target": "Q2"
      },
      {
        "id": "live.02.e10",
        "source": "Q2",
        "target": "C1",
        "dashed": true
      },
      {
        "id": "live.02.e11",
        "source": "Q2",
        "target": "C2",
        "dashed": true
      },
      {
        "id": "live.02.e12",
        "source": "C1",
        "target": "Q3"
      },
      {
        "id": "live.02.e13",
        "source": "C2",
        "target": "Q3"
      },
      {
        "id": "live.02.e14",
        "source": "Q3",
        "target": "W1",
        "dashed": true
      },
      {
        "id": "live.02.e15",
        "source": "Q3",
        "target": "W2",
        "dashed": true
      },
      {
        "id": "live.02.e16",
        "source": "Q3",
        "target": "W3",
        "dashed": true
      }
    ]
  },
  {
    "id": "live.03",
    "kind": "topology",
    "title": "5. 회의 중 에이전트가 실패하면",
    "description": "5. 회의 중 에이전트가 실패하면",
    "direction": "DOWN",
    "layers": [
      {
        "id": "service",
        "label": "서비스"
      },
      {
        "id": "unknown",
        "label": "미정"
      }
    ],
    "groups": [],
    "nodes": [
      {
        "id": "F",
        "label": "에이전트가 실패했다",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "R",
        "label": "전사는?",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "OK",
        "label": "계속 돈다 — 확정",
        "role": "service",
        "layer": "service"
      },
      {
        "id": "D",
        "label": "화면은?",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "D1",
        "label": "조용히 비워 둔다",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "D2",
        "label": "갱신 안 됨을 표시",
        "role": "unknown",
        "layer": "unknown"
      },
      {
        "id": "D3",
        "label": "재시도 버튼",
        "role": "unknown",
        "layer": "unknown"
      }
    ],
    "edges": [
      {
        "id": "live.03.e1",
        "source": "F",
        "target": "R"
      },
      {
        "id": "live.03.e2",
        "source": "R",
        "target": "OK"
      },
      {
        "id": "live.03.e3",
        "source": "F",
        "target": "D"
      },
      {
        "id": "live.03.e4",
        "source": "D",
        "target": "D1",
        "dashed": true
      },
      {
        "id": "live.03.e5",
        "source": "D",
        "target": "D2",
        "dashed": true
      },
      {
        "id": "live.03.e6",
        "source": "D",
        "target": "D3",
        "dashed": true
      }
    ]
  }
] as const satisfies readonly ArchitectureDiagram[];
