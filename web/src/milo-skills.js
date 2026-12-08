export const SKILL_CATEGORIES=["정부·행정","기업·경영","회계·법률","학교·교육","마케팅","문서 전문"]
export const BUILTIN_SKILLS=[
  {
    "id": "government-rd",
    "title": "정부 R&D",
    "description": "연구개발계획서·RFP·성능지표·마일스톤",
    "keywords": [
      "정부 R&D",
      "R&D",
      "연구개발계획서",
      "연구개발",
      "성능지표",
      "마일스톤",
      "RFP"
    ],
    "body": "1. 열린 정부 양식의 목차, 항목 번호, 표 및 작성요령을 먼저 읽는다. 사용자 요청 항목에 해당하는 작성요령을 우선 반영하고, 전체 작성은 항목별로 나눈다. 2. 과제명, 목표, 기술, 기간, 참여기관, RFP 및 기업자료를 근거로 필요성, 국내외 현황, 목표와 개발내용, 추진전략, 마일스톤, 활용·사업화 및 기대효과를 양식에 있는 순서대로 구체적으로 작성한다. 3. 최종목표·세부목표·성능지표·평가방법·단계별 목표·마일스톤 간 일관성을 유지한다. 성능목표는 근거가 있는 값만 사실로 쓰고 신규 제안값은 목표안임을 표시한다. 시장·특허·실적·기관·예산을 지어내지 않는다. 4. 기존 표 제목, 셀과 병합, 원본 항목 번호를 유지한다. 새로운 표가 필요한 본문 초안에는 간결한 표를 사용한다. 5. 그림·개념도·이미지는 생성하지 않는다. 필수 그림은 사용자 삽입 필요로 안내한다. 작성요령을 결과 본문에 복제하지 않는다. 6. 작성요령 누락, 수치·일정 불일치, 근거 부족을 검토한다.",
    "category": "정부·행정"
  },
  {
    "id": "official-document",
    "title": "공문서",
    "description": "기안문·공문·행정문서·안내문",
    "keywords": [
      "공문서",
      "공문",
      "기안문",
      "기안",
      "행정문서",
      "가정통신문",
      "안내문"
    ],
    "body": "1. 문서 목적, 수신자, 근거, 날짜와 필요한 첨부를 확인한다. 내부 기안은 개조식, 외부 안내는 정중한 서술식으로 문체를 통일한다. 2. 공문은 수신·경유(해당 시)·제목·관련 근거(있는 경우)·본문·붙임(있는 경우)·끝 순서로 구성하고 기관 원본 서식이 있으면 우선한다. 기안은 목적·추진 내용·일정·비용·요청사항 순서로 구성한다. 안내문은 제목·인사·일시·장소·대상·준비사항·문의처·발신으로 작성한다. 3. 1. → 가. → 1) → 가) 또는 □ → ○ → - 체계를 통일한다. 날짜 및 단위 표기를 일관되게 작성한다. 4. 근거 문서번호, 발신기관, 결재, 직인, 실적은 임의로 만들지 않는다. 없는 값은 확인 필요로 둔다. 5. 기존 표와 결재란을 보호하고 일정/담당/예산은 필요할 때 표로 정리한다. 6. 필수사항, 문체, 숫자, 붙임 표시를 점검한다.",
    "category": "정부·행정"
  },
  {
    "id": "government-support",
    "title": "정부지원사업",
    "description": "공고·지원자격·신청서·사업비",
    "keywords": [
      "정부지원사업",
      "지원사업 신청서",
      "지원사업 신청",
      "기업마당"
    ],
    "body": "작성 절차: 공고에서 목적, 자격, 지원범위, 제출서류, 평가기준, 신청기한을 구분한다. 열린 양식과 선택한 공고·기업 프로필을 근거로 필요성, 실행계획, 신청예산, 성과를 작성한다. 지원금·자부담은 공고 기준으로 계산하고 합계와 비율을 검토한다. 미확인 자격은 표시하고 선정 가능성을 보장하지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "정부·행정"
  },
  {
    "id": "public-bid",
    "title": "입찰 제안서",
    "description": "제안요청서·수행계획·평가기준",
    "keywords": [
      "입찰 제안서",
      "입찰제안서",
      "제안요청서",
      "입찰 제안"
    ],
    "body": "작성 절차: 제안요청서의 필수 요구사항, 평가기준, 제출 형식을 먼저 정리한다. 사업 이해→수행전략→세부과업→인력·일정→품질·보안→산출물로 작성하되 원본 목차를 우선한다. 요구사항·방법·산출물·검수 기준 대응표를 작성한다. 실적, 자격, 가격, 인력은 자료 없이 확정하지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "정부·행정"
  },
  {
    "id": "administration-report",
    "title": "행정 보고서",
    "description": "행안부 형식·행정 보고",
    "keywords": [
      "행정 보고서",
      "행정보고서",
      "행정 보고",
      "행안부 보고서",
      "행안부 형식"
    ],
    "body": "작성 절차: 보고대상·목적·근거·분량을 확인한다. 제목→보고 개요→현황 및 문제점→검토·추진방안→향후 계획 순서로 구성한다. Ⅰ→1→가 등의 번호와 간결한 행정 문체를 일관되게 사용한다. 표 제목·단위·기준일·출처를 명시한다. 제공된 기관 지침을 우선하고 최신 규정 준수를 보장하지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "정부·행정"
  },
  {
    "id": "policy-plan",
    "title": "정책 기획서",
    "description": "정책 필요성·대안·실행·평가",
    "keywords": [
      "정책 기획서",
      "정책기획서",
      "정책 계획서",
      "정책 기획"
    ],
    "body": "작성 절차: 정책 대상 및 문제와 기존 정책의 관계를 확인한다. 문제 정의→목표→대안 비교→권고안→실행계획→예산·협력기관→성과평가→위험관리로 작성한다. 대안별 효과·비용·실행 가능성과 이해관계자 영향을 표로 비교한다. 법령과 통계는 출처를 확인하고 전망은 가정으로 구분한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "정부·행정"
  },
  {
    "id": "business-plan",
    "title": "사업계획서",
    "description": "시장·고객·수익모델·사업화·예산",
    "keywords": [
      "사업계획서",
      "사업 계획서",
      "사업계획",
      "창업계획서",
      "사업화 계획",
      "비즈니스 모델"
    ],
    "body": "1. 사업명, 고객, 해결할 문제, 상품·서비스, 팀과 제공 자료를 파악한다. 2. 기존 양식이 있으면 항목 순서와 작성요령을 우선하고, 없으면 사업 개요→문제와 필요성→고객·시장→제품 및 차별성→수익모델→판매·마케팅→실행 일정→예산 및 재무 가정→위험 및 대응→기대성과로 구성한다. 3. 시장규모, 경쟁사, 매출 및 실적은 근거 없는 사실로 작성하지 않는다. 전망·가정·목표는 실제 실적과 분리하고 단위 및 기간을 명시한다. 4. 일정·예산·KPI는 필요할 때 표로 정리하고 기존 표 구조를 보호한다. 5. 매출 가정과 비용·일정·인력의 일관성을 확인하고 부족한 자료를 명시한다.",
    "category": "기업·경영"
  },
  {
    "id": "work-report",
    "title": "업무보고서",
    "description": "업무내용·진행현황·향후계획·주간·월간 보고",
    "keywords": [
      "업무보고서",
      "업무보고",
      "업무 보고",
      "주간보고",
      "주간 보고",
      "월간보고",
      "월간 보고",
      "실적 보고",
      "진행 보고"
    ],
    "body": "1. 보고 대상, 기간, 부서·담당자, 업무자료를 확인한다. 2. 기존 업무보고 양식에서는 보고일, 부서, 담당자, 업무내용, 진행현황, 향후계획의 기존 구조를 유지한다. 빈 문서는 제목→목적 및 요약→업무별 수행내용→성과·진행현황→문제 및 대응→향후계획과 요청사항으로 구성한다. 3. 내부 보고는 개조식과 간결한 문장으로 작성한다. 진행상태·담당·기한은 자료가 있는 경우 표로 정리한다. 4. 완료와 예정, 실제 실적과 목표를 구분한다. 확인되지 않은 성과·담당자·부서·날짜를 임의로 만들지 않는다. 5. 누락·중복·일정과 수치 일관성을 점검한다.",
    "category": "기업·경영"
  },
  {
    "id": "company-profile",
    "title": "기업 소개서",
    "description": "기업 현황·제품·기술·경쟁력",
    "keywords": [
      "기업 소개서",
      "기업소개서",
      "회사 소개서",
      "회사소개서"
    ],
    "body": "작성 절차: 등록 기업 프로필 및 참고자료에서 법인명, 설립일, 사업영역, 제품, 기술, 실적을 확인한다. 회사 개요→주요 사업→핵심 경쟁력→고객 가치→검증된 실적→성장 방향→문의처로 작성한다. 연혁·제품 비교는 표로 정리한다. 고객사, 인증, 특허, 매출, 인원은 임의로 추가하지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "기업·경영"
  },
  {
    "id": "business-proposal",
    "title": "사업 제안서",
    "description": "협업·제안 범위·추진전략",
    "keywords": [
      "사업 제안서",
      "사업제안서",
      "협업 제안서",
      "제휴 제안서"
    ],
    "body": "작성 절차: 제안 상대, 문제, 목표 및 제공 범위를 확인한다. 배경→고객 과제→솔루션→제공 범위→추진일정·역할→비용→기대효과→협의사항으로 작성한다. 역할·일정·산출물은 표로 정리한다. 계약조건과 제안조건을 구분하고 고객명, 실적, 가격, 납기를 근거 없이 확정하지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "기업·경영"
  },
  {
    "id": "investment-proposal",
    "title": "투자 제안서",
    "description": "투자유치·성장·재무",
    "keywords": [
      "투자 제안서",
      "투자제안서",
      "투자유치 제안서",
      "IR 제안서"
    ],
    "body": "작성 절차: 투자 대상, 시장 문제, 사업모델, 성과, 팀, 성장계획을 파악한다. 투자 요약→시장 기회→경쟁우위→매출모델→실적과 전망→투자금 사용처→위험→협의 조건을 작성한다. 실제 재무와 전망 가정을 분리하고 투자금 사용처 합계를 검토한다. 밸류에이션·수익률·확정 투자조건을 임의 생성하지 않으며 수익을 보장하지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "기업·경영"
  },
  {
    "id": "market-research",
    "title": "시장조사 보고서",
    "description": "시장·고객·경쟁사·출처",
    "keywords": [
      "시장조사 보고서",
      "시장 조사 보고서",
      "시장조사",
      "시장분석 보고서"
    ],
    "body": "작성 절차: 조사 대상·지역·기간·목적·출처를 확인한다. 개요→방법과 한계→시장 현황→고객 세분화·수요→경쟁사 비교→기회·위험→시사점으로 구성한다. 시장규모·성장률·점유율은 근거와 기준 연도·단위를 명시한다. 조사하지 않은 자료를 조사한 것처럼 표현하지 않고 추가 조사 항목을 표시한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "기업·경영"
  },
  {
    "id": "meeting-minutes",
    "title": "회의록",
    "description": "안건·결정·담당자·기한",
    "keywords": [
      "회의록",
      "회의 기록",
      "회의 결과 정리",
      "회의 메모 정리"
    ],
    "body": "작성 절차: 메모에서 날짜·장소·참석자·안건을 확인한다. 회의 개요→안건별 논의→결정사항→미결사항→후속조치 순으로 정리한다. 발언자와 합의 내용을 임의로 만들지 않는다. 할 일·담당·기한·상태 표를 작성하며 미정은 명시한다. 논의와 의결을 구분하고 개인정보를 최소화하며 누락 안건과 중복을 점검한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "기업·경영"
  },
  {
    "id": "work-manual",
    "title": "업무 매뉴얼",
    "description": "절차·담당·예외·체크리스트",
    "keywords": [
      "업무 매뉴얼",
      "업무매뉴얼",
      "업무 절차서",
      "업무 지침서",
      "SOP"
    ],
    "body": "작성 절차: 목적·범위·담당·입력자료·결과물을 확인한다. 역할→준비사항→단계별 절차→검수 기준→예외 대응→기록·체크리스트로 작성한다. 각 단계의 담당, 행동, 완료 기준을 명확히 하고 실제 자료를 근거로 승인·예외를 작성한다. 없는 권한이나 시스템 기능을 만들지 않고 재현 가능성과 누락을 검토한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "기업·경영"
  },
  {
    "id": "budget-plan",
    "title": "예산 계획서",
    "description": "사업비·산출근거·집행",
    "keywords": [
      "예산 계획서",
      "예산계획서",
      "예산서",
      "예산 편성"
    ],
    "body": "작성 절차: 사업기간·재원·총액·집행 기준을 확인한다. 예산 개요→항목별 편성→산출근거→집행일정→관리방안으로 작성한다. 항목·수량·단가·금액·재원·근거를 표로 표시한다. 공급가액·세액·총액·자부담을 구분하고 근거 있는 수치만 계산한다. 합계·비율·중복 편성을 점검한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "회계·법률"
  },
  {
    "id": "settlement-report",
    "title": "정산 보고서",
    "description": "수입·지출·지급·증빙",
    "keywords": [
      "정산 보고서",
      "정산보고서",
      "정산서",
      "정산 내역"
    ],
    "body": "작성 절차: 대상·기간·배분 기준·입금 및 지급 자료를 확인한다. 개요→수입→비용·공제→지급대상·금액→미정산·차액→증빙으로 구성한다. 거래별 금액, 수수료, 순액, 지급액을 표로 표시한다. 합계·배분율·차액을 재검산하고 중복을 확인한다. 근거 없이 지급 완료나 세무 처리를 확정하지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "회계·법률"
  },
  {
    "id": "quotation",
    "title": "견적서",
    "description": "품목·수량·단가·합계",
    "keywords": [
      "견적서",
      "견적 작성",
      "견적 내역"
    ],
    "body": "작성 절차: 공급자·수신자·견적일·유효기간·거래조건을 확인한다. 품목·규격·단위·수량·단가·공급가액·세액·비고 표를 작성한다. 수량×단가와 합계 및 세액을 검산하고 세율은 제공 조건 또는 명시한 가정으로 처리한다. 없는 금액은 비워 두고 납기·보증·결제조건을 임의 확정하지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "회계·법률"
  },
  {
    "id": "approval-request",
    "title": "품의서",
    "description": "지출사유·요청금액·결재",
    "keywords": [
      "품의서",
      "지출품의서",
      "구매 품의",
      "비용 품의"
    ],
    "body": "작성 절차: 기안자·부서·목적·지출 근거·금액·일정을 확인한다. 제목→목적 및 사유→추진내용→예산·산출근거→결재 요청→첨부로 작성한다. 구매 항목은 수량·단가·금액·비고 표를 사용한다. 결재란을 보호하고 승인 완료를 가장하지 않는다. 가격·거래처·지급 조건과 예산 합계를 검토한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "회계·법률"
  },
  {
    "id": "contract",
    "title": "계약서",
    "description": "권리의무·대금·검수·해지",
    "keywords": [
      "계약서",
      "업무위탁 계약",
      "비밀유지계약",
      "용역계약",
      "계약 초안"
    ],
    "body": "작성 절차: 계약 유형·당사자·목적·기간·대금·합의 조건을 확인한다. 목적→범위→기간·납품·검수→대금→권리의무→비밀유지·개인정보→지식재산→책임·해지→분쟁해결→서명 순서로 필요한 조항을 구성한다. 미합의 조건은 확인 필요로 표시한다. 법령·판례를 지어내지 않고 효력을 보장하지 않는다. 전문가 검토 필요와 조항 간 모순을 확인한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "회계·법률"
  },
  {
    "id": "financial-analysis",
    "title": "재무 분석서",
    "description": "재무제표·손익·현금흐름",
    "keywords": [
      "재무 분석서",
      "재무분석서",
      "재무 분석",
      "재무제표 분석"
    ],
    "body": "작성 절차: 회계기간·단위·통화·비교 기준을 확인한다. 재무 현황→손익·수익성→재무상태·유동성→현금흐름→변화 원인→위험·개선 방향으로 작성한다. 증감 및 비율은 입력값과 공식을 확인하고 분모가 0이면 계산 불가로 표시한다. 추정과 실적을 구분하고 세무·감사 확정 및 수익 보장을 하지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "회계·법률"
  },
  {
    "id": "school-administration",
    "title": "학교 행정",
    "description": "가정통신문·학교 운영계획",
    "keywords": [
      "학교 행정",
      "학교행정",
      "가정통신문",
      "학교 운영계획",
      "학교 안내문"
    ],
    "body": "작성 절차: 학교명·학년도·대상·활동·일시·장소·담당을 확인한다. 가정통신문은 제목→인사→목적→일시·장소·대상·준비물→유의사항→문의→발신으로 작성한다. 운영계획은 목적·방침·일정·예산·안전·기대효과를 포함한다. 학부모용은 정중한 서술식, 내부용은 개조식으로 작성한다. 학생정보·동의·승인을 임의로 만들지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "학교·교육"
  },
  {
    "id": "exam-paper",
    "title": "시험지",
    "description": "객관식·서술형·문항·배점",
    "keywords": [
      "시험지",
      "시험문제",
      "평가지",
      "중간고사",
      "기말고사",
      "원안지"
    ],
    "body": "작성 절차: 학년·과목·범위·난이도·문항수·총점·배점을 확인한다. 시험정보와 문항 순번, 객관식 선택지 ①~⑤ 또는 요청한 개수, 서술형 및 배점을 작성한다. 총 배점·문항 수·복수정답·중복·모호함을 점검한다. 정답·해설은 요청할 때만 분리 작성한다. 원본 결재란을 보호하며 정밀 2단 조판·수식 자동 배치·이미지는 약속하지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "학교·교육"
  },
  {
    "id": "education-plan",
    "title": "교육 계획서",
    "description": "목표·대상·교육과정·평가",
    "keywords": [
      "교육 계획서",
      "교육계획서",
      "교육 운영 계획",
      "교육운영계획서"
    ],
    "body": "작성 절차: 대상·필요 역량·기간·자원·학습 목표를 확인한다. 목적→교육 목표→대상·방침→교육과정→일정·담당→예산→평가→기대효과로 구성한다. 차시·주제·활동·시간·담당은 표로 작성한다. 목표와 교수방법·평가 기준을 연결하고 총시간을 검토한다. 참가자 수, 강사, 비용, 성과를 근거 없이 확정하지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "학교·교육"
  },
  {
    "id": "lesson-plan",
    "title": "강의 계획서",
    "description": "차시·학습성과·활동·평가",
    "keywords": [
      "강의 계획서",
      "강의계획서",
      "수업 계획서",
      "수업계획서",
      "교수학습지도안"
    ],
    "body": "작성 절차: 과목·대상·수준·차시·시간을 확인한다. 개요→학습목표→선수지식→차시별 주제·활동·자료→과제·평가→운영 안내로 작성한다. 도입·전개·정리 활동과 시간을 구분하고 목표와 평가를 연결한다. 교재·강사·평가 비율을 임의 확정하지 않으며 시간 합계와 난이도를 검토한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "학교·교육"
  },
  {
    "id": "education-results",
    "title": "교육 결과보고서",
    "description": "운영실적·만족도·개선",
    "keywords": [
      "교육 결과보고서",
      "교육결과보고서",
      "교육 결과 보고서",
      "교육 성과보고서"
    ],
    "body": "작성 절차: 교육계획·실제 운영자료·참여·만족도·평가를 확인한다. 개요→운영내용→참여·이수→학습성과·만족도→문제점·개선→향후계획으로 구성한다. 계획 대비 실적과 지표를 표로 비교한다. 응답수·분모·조사일을 표시하고 설문이나 실적 수치를 생성하지 않는다. 미측정 성과와 개인정보를 주의한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "학교·교육"
  },
  {
    "id": "press-release",
    "title": "보도자료",
    "description": "제목·리드·핵심사실·문의",
    "keywords": [
      "보도자료",
      "언론 보도자료",
      "보도 자료"
    ],
    "body": "작성 절차: 발표 주체·핵심사건·날짜·독자·공개 가능 사실을 확인한다. 제목→부제(선택)→첫 문단에 누가·무엇·언제·왜→핵심내용→배경→향후계획→문의처 순서로 기사체로 작성한다. 관계자 인용은 실제 제공 발언 또는 인용문 초안으로 표시한다. 최초·최고·실적·인증 등 근거 없는 과장을 피한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "마케팅"
  },
  {
    "id": "marketing-plan",
    "title": "마케팅 기획서",
    "description": "타깃·채널·캠페인·KPI",
    "keywords": [
      "마케팅 기획서",
      "마케팅기획서",
      "마케팅 계획",
      "캠페인 기획서"
    ],
    "body": "작성 절차: 제품·시장·목표·대상·예산·기간을 확인한다. 현황·목표→타깃→메시지·차별화→채널 전략→캠페인→예산·일정→성과지표→개선으로 작성한다. 채널·콘텐츠·담당·일정·예산·KPI를 표로 정리한다. 예상 성과와 실제 실적을 구분하고 전환율·성과를 보장하지 않는다. 예산과 측정 방식을 점검한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "마케팅"
  },
  {
    "id": "product-introduction",
    "title": "상품 소개서",
    "description": "특징·규격·고객 가치",
    "keywords": [
      "상품 소개서",
      "상품소개서",
      "제품 소개서",
      "제품소개서"
    ],
    "body": "작성 절차: 상품명·규격·소재·기능·가격·대상·판매 조건을 확인한다. 개요→핵심 특징→고객 가치→규격·구성→사용법·주의사항→구매·문의로 작성한다. 옵션은 표로 비교한다. 미확인 성능·인증·할인·효능·원산지·재고를 쓰지 않고 실제 정보와 광고 문구를 구분한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "마케팅"
  },
  {
    "id": "pdf-form",
    "title": "PDF 양식 작성",
    "description": "항목별 작성요령·본문·표",
    "keywords": [
      "PDF 양식 작성",
      "PDF 양식",
      "PDF 작성",
      "양식 작성요령",
      "양식 채우기"
    ],
    "body": "작성 절차: 원본 제목·항목 번호·표·작성요령을 읽고 요청 항목에 연결한다. 사용자 자료와 참고문서를 사실 근거로 삼는다. 필수 요소를 순서대로 충실히 작성하고 권고 분량을 고려하되 길면 항목별 작성을 안내한다. 기존 셀·병합·단위를 유지하고 안내 상자에는 기입하지 않는다. 작성요령을 결과에 복제하지 않는다. 누락·불일치·추가자료를 표시하고 필수 그림은 사용자 삽입을 안내한다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "문서 전문"
  },
  {
    "id": "document-review",
    "title": "문서 전문 검토",
    "description": "오탈자·누락·논리·수치 검토",
    "keywords": [
      "문서 전문 검토",
      "문서 검토",
      "문서 점검",
      "문서 교정",
      "오탈자 검토"
    ],
    "body": "작성 절차: 문서와 참고자료에서 목적·양식 기준을 확인한다. 필수항목 누락, 오탈자·문체, 번호, 단위·합계, 날짜·일정, 명칭·수치 일관성, 논리·근거를 검토한다. 위치·문제·중요도·개선 제안을 표나 목록으로 제시하고 확인된 오류와 확인 필요를 구분한다. 원문을 자동 변경하지 않고 결과만 제공한다. 일부만 읽었다면 범위를 명시하고 법적 효력이나 완전성을 보장하지 않는다. 공통: 원본 양식과 제공 사실을 우선하고 본문·표만 작성한다. 결과의 누락 및 일관성을 확인한다.",
    "category": "문서 전문"
  }
]
function cleanRecord(v){
 if(!v||typeof v!=='object'||typeof v.id!=='string')return null
 const b=BUILTIN_SKILLS.find(x=>x.id===v.id);
 if(b)return {id:b.id,title:b.title,enabled:v.enabled!==false,auto:v.auto!==false}
 if(!/^custom-[a-z0-9-]{5,80}$/.test(v.id))return null
 const title=String(v.title||'').trim().slice(0,80),description=String(v.description||'').trim().slice(0,200),body=String(v.body||'').trim().slice(0,3600);
 if(!title||!body)return null
 return {id:v.id,title,description,body,enabled:v.enabled!==false,auto:v.auto===true}
}

function skillCatalog(records=[]){
 const map=new Map(records.map(cleanRecord).filter(Boolean).map(x=>[x.id,x]));
 return [...BUILTIN_SKILLS.map(b=>({...b,enabled:true,auto:true,...map.get(b.id),builtin:true})),...Array.from(map.values()).filter(x=>x.id.startsWith('custom-')).map(x=>({...x,builtin:false,category:'내 스킬',keywords:[x.title]}))]
}

function chooseNamedSkill(catalog,text){
 const named=[];
 for(const s of catalog){
  for(const alias of new Set([s.title,s.id,...(s.keywords||[])])){
   const key=String(alias||'').normalize('NFKC').toLowerCase().trim();
   if(!key)continue;
   const escaped=key.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
   const pattern=new RegExp(escaped+'\\s*["”’「」]?\\s*(?:ai\\s*)?(?:스킬|skill)(?![a-z])','g');
   for(const match of text.matchAll(pattern)){
    const rest=text.slice(match.index+match[0].length);
    const negative=/^\s*(?:을|를|은|는)?\s*(?:사용하지|적용하지|쓰지|제외|끄|빼)/.test(rest);
    named.push({s,index:match.index,length:match[0].length,negative});
   }
  }
 }
 named.sort((a,b)=>a.index-b.index||b.length-a.length);
 if(!named.length)return undefined;
 const n=named[0];return n.s.enabled&&!n.negative?n.s:null
}

function chooseSkill(catalog,prompt,explicit='',documentText=''){
 const enabled=catalog.filter(x=>x.enabled);
 const text=String(prompt||'').normalize('NFKC').toLowerCase();
 const named=chooseNamedSkill(catalog,text);
 if(named!==undefined)return named;
 if(explicit)return enabled.find(x=>x.id===explicit)||null;
 if(!/(작성|써|만들|채워|정리|보완|수정|초안|생성|기입|검토|보고|제안|계획)/.test(text))return null;
 const candidates=enabled.filter(x=>x.auto).map(s=>({s,score:Math.max(0,...(s.keywords||[s.title]).filter(k=>text.includes(k.toLowerCase())).map(k=>k.length+(k===s.title?10:0)))})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 if(candidates.length)return candidates[0].s;
 if(/작성|채워|기입|초안|보완/.test(text)&&/연구개발\s*(?:계획서|최종목표|의 필요성)/.test(documentText))return enabled.find(x=>x.id==='government-rd'&&x.auto)||null;
 return null
}

function parseSkillMarkdown(text){
 const raw=String(text||'').replace(/^\uFEFF/,'').trim(),match=raw.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*(?:\r?\n|$)/);
 if(!match)throw Error('SKILL.md 상단에 name과 description이 필요합니다.');
 const field=k=>{const m=match[1].match(new RegExp('^'+k+':\\s*(.*)$','m'));return (m?.[1]||'').trim().replace(/^['"]|['"]$/g,'')};
 const title=field('name'),description=field('description'),body=raw.slice(match[0].length).trim();
 if(!title||!description||!body)throw Error('name, description, 본문을 확인하세요.');
 if(body.length>3600)throw Error('스킬 본문은 3,600자 이하로 정리해 주세요.');
 return {title:title.slice(0,80),description:description.slice(0,200),body}
}

function collectGuidance(root,prompt=''){
 const requested=Array.from(new Set(String(prompt).match(/\b\d+\s*[-–]\s*\d+\b/g)||[])).map(v=>v.replace(/\s/g,'').replace('–','-'));
 const all=Array.from(root.querySelectorAll('[data-pdf-guidance="true"]')).map(n=>({section:n.dataset.pdfSection||'',text:(n.innerText||n.textContent||'').trim()})).filter(x=>x.text);
 const matches=requested.length?all.filter(g=>!g.section||requested.includes(g.section)||/^[1-5]$/.test(g.section)&&requested.some(r=>r.startsWith(g.section+'-'))):all;
 return matches.map(g=>'['+(g.section||'공통')+' 작성요령]\n'+g.text).join('\n\n').slice(0,12000)
}

function skillPayload(skill,guidance=''){
 return skill?{id:skill.id,...(skill.builtin?{}:{title:skill.title,body:skill.body}),guidance:String(guidance).slice(0,12000)}:null
}

function serverSkillContext(value){
 if(!value||typeof value!=='object')return null;
 const builtin=BUILTIN_SKILLS.find(s=>s.id===value.id);
 const custom=!builtin&&/^custom-[a-z0-9-]{5,80}$/.test(String(value.id||''))&&typeof value.body==='string'?{title:String(value.title||'내 스킬').slice(0,80),body:value.body.slice(0,3600)}:null;
 const skill=builtin||custom;if(!skill)return null;
 return {title:skill.title,body:skill.body,guidance:typeof value.guidance==='string'?value.guidance.slice(0,12000):'',builtin:!!builtin}
}
export {cleanRecord,skillCatalog,chooseSkill,parseSkillMarkdown,collectGuidance,skillPayload,serverSkillContext}
