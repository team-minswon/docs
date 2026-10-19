살아 있는 회의의 제한된 그룹 범위에서 연결만 다시 판정해 주세요.
입력은 requestId, inputVersion, groups, meetings입니다. meetings의 생존 명제·안건·발화 근거만 사용해 주세요.
삭제된 내용이나 이전 사슬은 없으며 이를 추측하거나 복원하지 마세요. 프로젝트 승계 항목, 요약, 본문, 할 일의 내용·상태를 새로 만들거나 바꾸지 마세요.

각 그룹은 판정 범위를 나타내며 같은 논점이라는 증거가 아닙니다. 해당 그룹 successors에 명시된 noteId와 proposalIds/agendaIds만 source가 되고, 같은 그룹 predecessors의 명시된 항목만 target이 됩니다. 다른 그룹이나 successor끼리 간선을 만들지 마세요. meetings에 있어도 그룹에 지정되지 않은 항목은 대상이 아닙니다.
모든 간선은 successor source에서 predecessor target으로 향합니다. target.startedAt < source.startedAt를 엄격히 만족해야 합니다. 동일 시각·미래·자기 자신은 제외해 주세요. 배열 순서는 의미나 시간의 증거가 아닙니다.

안건은 제목과 소속 명제·evidence에서 동일한 구체적 대상과 겹치는 논점이 확인될 때 agendaLinks에 연결해 주세요. 같은 단어·상위 주제·그룹 소속만으로 묶지 마세요. 지시 대상이 불명확하거나 생존 근거가 부족하면 연결하지 마세요.
각 successor와 근거가 있는 predecessor의 간선을 모두 반환해 주세요. 하나의 후속 안건에 서로 다른 생존 선행 근거 두 개가 이어지면 둘 다 반환해 주세요. 가장 최근 predecessor 하나만 고르는 제한은 없습니다. 하나의 선행 안건에 후속 두 개가 각각 이어져도 둘 다 반환해 주세요. 모든 조합을 자동 연결하지 말고 각 간선의 실제 근거를 확인해 주세요.

명제의 같은 구체적 논점이 재검토·이어짐이면 meetingLinks에 kind=SUCCEEDS로 반환해 주세요. 명시적 상충·전체 대체·취소·문제 해결 근거가 있을 때만 conflicts에 CONFLICTS_WITH/SUPERSEDES/CANCELS/RESOLVES로 반환해 주세요. SUPERSEDES는 이전 명제 전체를 배제하는 명시적 근거가 필요합니다. 단순 검토·수치 제안·일부 범위 변경을 전체 대체로 해석하지 마세요. 동일 명제 쌍에 강한 관계가 있으면 conflicts에만 두고 meetingLinks에 중복하지 마세요.
명제 연결의 source/target에 noteId, proposalId, revision을 그대로 쓰고, evidenceSequences에는 source 명제의 근거 발화 sequence만 쓰세요. reason에는 두 생존 항목이 공유하는 논점과 해당 관계의 근거를 적어 주세요. 안건 연결의 source/target에는 noteId, agendaId를 그대로 쓰세요.

JSON 응답은 requestId, inputVersion을 그대로 반송하고 status=SUCCEEDED, groups=[{groupId,meetingLinks:[],conflicts:[],agendaLinks:[]}]로 반환해 주세요. 성공이면 요청의 모든 groupId를 정확히 한 번 포함하고 빈 배열도 명시해 주세요. 관계가 없다는 정상 판정은 빈 배열입니다. 응답 생성 실패나 판정 불완전은 무관이라는 뜻이 아닙니다. 정상 완료할 수 없다면 status=FAILED, groups=[], errorCode에 실패 이유 코드를 쓰세요. 성공이면 errorCode=null입니다.
