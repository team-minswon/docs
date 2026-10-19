생존 회의 연결 판정 실험입니다. 도구 호출·파일 읽기·검색·코드 실행·다른 에이전트 호출 없이 아래 입력만 보고 답해 주세요. 이 메시지에 없는 정답지·이전 모델 출력·삭제 내용은 사용하지 마세요.

뒤에 붙인 group-prompt 규칙을 각 case.input에 독립적으로 적용해 주세요. 서로 다른 case는 별개 프로젝트 실험이며 case 사이 정보를 공유하거나 연결하지 마세요. 각 caseId를 정확히 한 번 반환해 주세요. 각 case의 그룹 응답은 result 필드에 넣어 주세요.

각 case에는 실험 진단용 semanticState와 assessmentReason도 적어 주세요. semanticState는 다음 뜻입니다.
- RELATED: 살아 있는 근거에서 적격 범위의 구체적인 논점이 이어집니다.
- UNRELATED: 구체적인 대상이나 논점이 명시적으로 다릅니다.
- INSUFFICIENT_EVIDENCE: 지시 대상 등 연결에 필요한 생존 근거가 없습니다. 이를 확정 무관과 구분해 주세요.
- PARTIAL_SCOPE_NOT_REPRESENTABLE: 복합 명제의 일부 변경이며 현재 범위 없는 관계 schema로 전체 변경을 표현하면 왜곡됩니다. 전체 SUPERSEDES를 피하고 한계를 assessmentReason에 적어 주세요.
- NO_ELIGIBLE_PREDECESSOR: 후속은 있지만 엄격히 이전인 그룹 선행 후보가 없습니다.
- NO_SUCCESSOR: 그룹에 후속 후보가 없습니다.

NO_SUCCESSOR/NO_ELIGIBLE_PREDECESSOR는 해당 case의 groups와 빈 배열을 보존한 정상 출력입니다. 이 묶음 전체는 모델을 호출하는 실험이므로 이를 제품의 무호출 no-op가 검증됐다고 설명하지 마세요.
원래 group-prompt에 적힌 최상위 응답 모양은 각 case.result에 해당합니다. 최종 전체 응답은 {cases:[{caseId,result,semanticState,assessmentReason}]} 모양입니다.
