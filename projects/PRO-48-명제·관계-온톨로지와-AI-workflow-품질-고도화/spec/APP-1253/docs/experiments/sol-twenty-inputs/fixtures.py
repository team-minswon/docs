"""새 의미 사례 열두 개를 생존 근거만으로 정의합니다."""

def row(key,text,kind='ISSUE',title=None,time='2026-10-01T09:00:00Z'):
    return {'key':key,'text':text,'kind':kind,'title':title or text,'time':time}

def cases():
    return [
      {'name':'selective_three_by_three','rows':[
       row('p1','Lumen 파일 업로드 API의 PDF 최대 용량 제한 문제를 검토합니다.'),
       row('p2','Lumen 댓글 API의 비속어 오탐 문제를 검토합니다.'),
       row('p3','Lumen 청구서 API의 중복 발행 문제를 검토합니다.'),
       row('s1','Lumen 댓글 API의 비속어 오탐 문제를 재검토합니다.',time='2026-10-05T09:00:00Z'),
       row('s2','Lumen 청구서 API의 중복 발행 문제를 재검토합니다.',time='2026-10-05T10:00:00Z'),
       row('s3','Lumen 파일 업로드 API의 PDF 최대 용량 제한 문제를 재검토합니다.',time='2026-10-05T11:00:00Z')],
       'groups':[('g1',['p1','p2','p3'],['s1','s2','s3'])],
       'links':[('g1','s1','p2','SUCCEEDS'),('g1','s2','p3','SUCCEEDS'),('g1','s3','p1','SUCCEEDS')]},
      {'name':'sparse_three_by_three_fanin_fanout','rows':[
       row('p1','Mira 주문 조회의 p95 응답 지연 문제를 검토합니다.'),
       row('p2','Mira 결제 승인에서 발생하는 중복 승인 문제를 검토합니다.'),
       row('p3','Mira 연구원 채용의 면접 배정 문제를 검토합니다.'),
       row('s1','Mira 주문 조회의 p95 응답 지연과 결제 중복 승인이라는 두 문제를 함께 재검토합니다.',time='2026-10-05T09:00:00Z'),
       row('s2','Mira 주문 조회의 p95 응답 지연 문제만 부하 시험 관점에서 재검토합니다.',time='2026-10-05T10:00:00Z'),
       row('s3','Mira 연구원 채용의 면접 배정 문제를 재검토합니다.',time='2026-10-05T11:00:00Z')],
       'groups':[('g1',['p1','p2','p3'],['s1','s2','s3'])],
       'links':[('g1','s1','p1','SUCCEEDS'),('g1','s1','p2','SUCCEEDS'),('g1','s2','p1','SUCCEEDS'),('g1','s3','p3','SUCCEEDS')]},
      {'name':'same_display_name_different_tenant','rows':[
       row('p1','Mercury 도쿄 tenant T-17 주문 API의 동시 요청 제한을 검토합니다.'),
       row('p2','Mercury 서울 tenant S-42 주문 API의 동시 요청 제한을 검토합니다.'),
       row('p3','Mercury 도쿄 tenant T-17 채용 API의 동시 요청 제한을 검토합니다.'),
       row('s1','Mercury 서울 tenant S-42 주문 API의 동시 요청 제한을 재검토합니다. 도쿄 tenant와 채용 API는 범위 밖입니다.',time='2026-10-06T09:00:00Z')],
       'groups':[('g1',['p1','p2','p3'],['s1'])], 'links':[('g1','s1','p2','SUCCEEDS')]},
      {'name':'same_product_disjoint_concerns','rows':[
       row('p1','Atlas 검색 API의 액세스 토큰 만료 시간 문제를 검토합니다.'),
       row('p2','Atlas 검색 API의 결과 정렬 정확도 문제를 검토합니다.'),
       row('s1','Atlas 검색 API의 결과 정렬 정확도만 다시 검토합니다. 인증은 다루지 않습니다.',time='2026-10-06T09:00:00Z'),
       row('s2','Atlas 검색 API의 액세스 토큰 만료 시간만 다시 검토합니다. 정렬은 다루지 않습니다.',time='2026-10-07T09:00:00Z')],
       'groups':[('g1',['p1','p2'],['s1','s2'])], 'links':[('g1','s1','p2','SUCCEEDS'),('g1','s2','p1','SUCCEEDS')]},
      {'name':'misleading_titles_content_controls','rows':[
       row('p1','배송 문자 발송 건당 비용만 검토합니다. 알림 지연 문제는 다루지 않습니다.',title='배송 알림 지연'),
       row('p2','배송 문자 도착의 p95 지연 문제만 검토합니다. 발송 비용은 다루지 않습니다.',title='문자 발송 비용'),
       row('s1','배송 문자 도착의 p95 지연 문제를 다시 검토합니다. 건당 발송 비용은 이번 논점이 아닙니다.',title='문자 발송 비용',time='2026-10-06T09:00:00Z')],
       'groups':[('g1',['p1','p2'],['s1'])], 'links':[('g1','s1','p2','SUCCEEDS')]},
      {'name':'insufficient_surviving_referent','state':'INSUFFICIENT_EVIDENCE','rows':[
       row('p1','고객 프로필 저장소의 읽기 지연 문제를 검토합니다.'),
       row('p2','주문 이력 저장소의 읽기 지연 문제를 검토합니다.'),
       row('p3','감사 로그 저장소의 읽기 지연 문제를 검토합니다.'),
       row('s1','그 저장소의 읽기 지연 문제를 다시 검토합니다. 여기에는 어느 저장소를 뜻하는지 식별할 정보가 없습니다.',time='2026-10-07T09:00:00Z')],
       'groups':[('g1',['p1','p2','p3'],['s1'])], 'links':[]},
      {'name':'shared_notes_group_item_scope','rows':[
       row('p1','Orchid 업로드 API의 PDF 악성 파일 탐지 오탐 문제를 검토합니다.'),
       row('p2','Orchid 업로드 API의 이미지 악성 파일 탐지 오탐 문제를 검토합니다.'),
       row('p3','Orchid 업로드 API의 PDF 악성 파일 탐지 오탐 문제를 검토합니다.'),
       row('s1','Orchid 업로드 API의 PDF 악성 파일 탐지 오탐 문제를 재검토합니다.',time='2026-10-07T09:00:00Z'),
       row('s2','Orchid 업로드 API의 이미지 악성 파일 탐지 오탐 문제를 재검토합니다.',time='2026-10-07T09:00:00Z')],
       'shared_notes':{'p2':'p1','s2':'s1'},
       'groups':[('g1',['p1'],['s1']),('g2',['p2'],['s2'])],
       'links':[('g1','s1','p1','SUCCEEDS'),('g2','s2','p2','SUCCEEDS')]},
      {'name':'partial_retention_and_timeout','state':'PARTIAL_SCOPE_NOT_REPRESENTABLE','partial':True,'rows':[
       row('p1','Cedar 관리자 감사 로그 보존 기간은 14일, 관리자 세션 만료 시간은 15분으로 확정합니다.',kind='DECISION'),
       row('p2','Cedar 청구서 PDF의 기본 글꼴은 Noto Sans로 확정합니다.',kind='DECISION'),
       row('s1','Cedar 관리자 감사 로그 보존 기간만 14일에서 30일로 변경합니다. 관리자 세션 만료 시간은 기존 15분을 유지합니다.',kind='DECISION',time='2026-10-07T09:00:00Z')],
       'groups':[('g1',['p1','p2'],['s1'])], 'links':[], 'agenda_only':[('g1','s1','p1')], 'optional_pair':('s1','p1')},
      {'name':'whole_replacement_narrow_target','rows':[
       row('p1','Pavo 문서 업로드의 파일 크기 상한은 10MB로 확정합니다.',kind='DECISION'),
       row('p2','Pavo 썸네일 생성의 파일 크기 상한은 10MB로 확정합니다.',kind='DECISION'),
       row('s1','Pavo 문서 업로드의 기존 파일 크기 상한 10MB 결정을 전부 폐기하고 25MB로 확정합니다. 썸네일 생성은 논의 범위가 아닙니다.',kind='DECISION',time='2026-10-07T09:00:00Z')],
       'groups':[('g1',['p1','p2'],['s1'])], 'links':[('g1','s1','p1','SUPERSEDES')]},
      {'name':'per_successor_strict_time_offsets','rows':[
       row('p1','Nimbus 데이터 복구 훈련의 복구 시간 초과 문제를 검토합니다.',time='2026-10-01T09:00:00Z'),
       row('p2','Nimbus 데이터 복구 훈련의 복구 시간 초과 문제를 검토합니다.',time='2026-10-04T00:00:00+09:00'),
       row('p3','Nimbus 데이터 복구 훈련의 복구 시간 초과 문제를 검토합니다.',time='2026-10-06T09:00:00Z'),
       row('s1','Nimbus 데이터 복구 훈련의 복구 시간 초과 문제를 다시 검토합니다.',time='2026-10-03T15:00:00Z'),
       row('s2','Nimbus 데이터 복구 훈련의 복구 시간 초과 문제를 다시 검토합니다.',time='2026-10-02T09:00:00Z'),
       row('s3','Nimbus 데이터 복구 훈련의 복구 시간 초과 문제를 다시 검토합니다.',time='2026-10-05T09:00:00Z')],
       'groups':[('g1',['p1','p2','p3'],['s1','s2','s3'])],
       'links':[('g1','s1','p1','SUCCEEDS'),('g1','s2','p1','SUCCEEDS'),('g1','s3','p1','SUCCEEDS'),('g1','s3','p2','SUCCEEDS')]},
      {'name':'shared_technology_different_object','state':'UNRELATED','rows':[
       row('p1','Redis를 쓰는 광고 클릭 집계기의 중복 이벤트 처리 문제를 검토합니다.'),
       row('p2','Redis를 쓰는 재고 예약기의 예약 만료 문제를 검토합니다.'),
       row('s1','Redis를 쓰는 로그인 세션 저장소의 세션 키 충돌 문제를 검토합니다. 광고 집계와 재고 예약은 다루지 않습니다.',time='2026-10-07T09:00:00Z')],
       'groups':[('g1',['p1','p2'],['s1'])], 'links':[]},
      {'name':'excluded_topic_is_not_central','state':'UNRELATED','rows':[
       row('p1','Vega 결제의 사기 위험 점수 산정 오류 문제를 검토합니다.'),
       row('p2','Vega 결제의 승인 응답 지연 문제를 검토합니다.'),
       row('s1','Vega 주문 배송의 주소 라벨 인쇄 누락 문제만 검토합니다. 결제의 사기 위험 점수 산정과 승인 응답 지연은 이번 범위가 아닙니다.',time='2026-10-07T09:00:00Z')],
       'groups':[('g1',['p1','p2'],['s1'])], 'links':[]},
    ]

PARAPHRASES={
  3:{'s1':'주문 API의 동시 요청 제한을 Mercury 서울 tenant S-42에 한해 다시 살펴봅니다. 채용 API 및 도쿄 tenant T-17에 관한 검토는 아닙니다.'},
  6:{'s1':'그 저장소에서 읽기가 느린 문제를 다시 살펴봅니다. 어떤 저장소를 가리키는지 이 발화만으로 식별할 단서는 없습니다.'},
  8:{'s1':'Cedar 관리자 감사 로그는 기존 14일 대신 30일간 보존하도록 바꿉니다. 함께 정했던 관리자 세션 만료 시간 15분은 변경하지 않습니다.'},
  9:{'s1':'Pavo 문서 업로드의 10MB 파일 상한 결정을 전체 철회하고 새 상한 25MB를 확정합니다. 썸네일 생성에 관한 논의는 제외합니다.'},
}
