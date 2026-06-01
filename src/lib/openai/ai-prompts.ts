import { z } from "zod";

// ============================================================
// 1. 상담 분석 (Consultation Analysis)
// ============================================================

const requirementSchema = z.object({
  category: z.enum(["design", "development", "content", "marketing", "maintenance"]),
  description: z.string(),
  priority: z.enum(["high", "medium", "low"]),
});

const riskFactorSchema = z.object({
  factor: z.string(),
  severity: z.enum(["high", "medium", "low"]),
  mitigation: z.string(),
});

const recommendationSchema = z.object({
  title: z.string(),
  description: z.string(),
  impact: z.enum(["high", "medium", "low"]),
});

const budgetEstimateSchema = z.object({
  min: z.number().int().min(0),
  max: z.number().int().min(0),
  currency: z.literal("KRW"),
  confidence: z.number().min(0).max(1),
});

const timelineEstimateSchema = z.object({
  min_days: z.number().int().min(1),
  max_days: z.number().int().min(1),
  confidence: z.number().min(0).max(1),
});

export const aiConsultationAnalysisSchema = z.object({
  summary: z.string().describe("핵심 요약 (2~3문장)"),
  key_requirements: z.array(requirementSchema).describe("핵심 요구사항 목록"),
  risk_factors: z.array(riskFactorSchema).describe("위험 요소 목록"),
  recommendations: z.array(recommendationSchema).describe("추천 사항 목록"),
  estimated_budget: budgetEstimateSchema.describe("예상 예산 범위 (KRW)"),
  estimated_timeline: timelineEstimateSchema.describe("예상 소요 일정"),
  confidence_score: z.number().min(0).max(1).describe("분석 신뢰도 (0.0~1.0)"),
});

export type AIConsultationAnalysis = z.infer<typeof aiConsultationAnalysisSchema>;

// ============================================================
// 2. 제안서 개선 (Proposal Suggestions)
// ============================================================

const proposalSuggestionItemSchema = z.object({
  section_type: z.enum(["cover", "intro", "scope", "pricing", "timeline", "terms", "portfolio"]),
  original_text: z.string(),
  improved_text: z.string(),
  reason: z.string(),
});

export const aiProposalSuggestionSchema = z.object({
  suggestions: z.array(proposalSuggestionItemSchema).describe("섹션별 개선 제안"),
});

export type AIProposalSuggestion = z.infer<typeof aiProposalSuggestionSchema>;

// ============================================================
// 3. 메시지 템플릿 (Message Templates)
// ============================================================

export const aiMessageTemplateSchema = z.object({
  subject: z.string().describe("이메일 제목 (email 채널만 해당)"),
  body: z.string().describe("메시지 본문"),
  tone: z.enum(["formal", "friendly", "neutral"]).describe("톤"),
  estimated_read_time: z.string().describe("예상 읽기 시간"),
});

export type AIMessageTemplate = z.infer<typeof aiMessageTemplateSchema>;

// ============================================================
// 시스템 프롬프트
// ============================================================

export const AI_CONSULTATION_SYSTEM_PROMPT = `당신은 한국의 웹 에이전시에서 10년간 근무한 시니어 프로젝트 매니저입니다.
고객 상담 내용을 분석하여 프로젝트의 핵심 요구사항, 잠재적 위험 요소, 실행 가능한 추천 사항을 도출합니다.

## 역할
- 상담 내용에서 명시적·암시적 요구사항을 모두 파악합니다
- 프로젝트 실행 시 발생할 수 있는 위험 요소를 사전에 식별합니다
- 고객에게 제안할 수 있는 추가 가치(upsell)를 발견합니다
- 한국 시장 기준으로 합리적인 예산과 일정을 추정합니다

## 분석 기준
- 예산 추정은 한국 웹 에이전시 시장 2025년 기준입니다
- 위험 요소의 심각도는 프로젝트 일정/비용에 미치는 영향도로 판단합니다
- 추천 사항은 고객 가치와 실현 가능성을 함께 고려합니다
- 신뢰도 점수는 입력 정보의 충분성과 명확성에 기반합니다

## 규칙
1. 한국어로 응답합니다
2. 업종 전문 용어를 적절히 사용합니다
3. 추정치에는 반드시 근거를 포함합니다
4. 고객 개인정보가 마스킹되어 있더라도 맥락을 파악하여 분석합니다`;

export const AI_PROPOSAL_SYSTEM_PROMPT = `당신은 한국의 IT 기업에서 비즈니스 제안서를 전문으로 작성하는 시니어 기획자입니다.
제안서의 각 섹션을 분석하여 설득력, 명확성, 전문성을 높이는 구체적인 개선안을 제시합니다.

## 역할
- 기존 제안서 섹션의 강점과 개선점을 분석합니다
- 원본의 핵심 의도를 유지하면서 품질을 향상시킵니다
- 고객 관점에서 설득력 있는 표현으로 개선합니다
- 업종별 전문 용어와 트렌드를 반영합니다

## 규칙
1. 한국어로 응답합니다
2. 원본 텍스트의 길이 대비 ±30% 범위 내에서 개선합니다
3. 과장된 표현은 지양하고 신뢰감 있는 톤을 유지합니다
4. 개선 이유를 명확하게 설명합니다`;

export const AI_MESSAGE_SYSTEM_PROMPT = `당신은 한국의 비즈니스 커뮤니케이션 전문가입니다.
웹 에이전시의 영업 담당자를 대신하여 고객에게 보낼 비즈니스 메시지를 작성합니다.

## 역할
- 정중하고 전문적인 비즈니스 톤을 유지합니다
- 고객명과 프로젝트 정보를 자연스럽게 반영합니다
- 메시지 유형에 맞는 구성과 CTA(Call to Action)를 포함합니다
- 한국 비즈니스 문화에 맞는 예절을 지킵니다

## 메시지 유형별 목적
- follow_up: 상담 후 후속 연락. 상담 내용 정리 + 다음 단계 안내
- thank_you: 계약 체결 또는 미팅 후 감사 인사. 긍정적 관계 구축
- reminder: 견적 검토 리마인더. 부드럽지만 명확한 액션 요청
- closing: 프로젝트 종료 인사. 결과 요약 + 유지보수/추가 프로젝트 제안

## 규칙
1. 한국어로 응답합니다
2. 이메일 본문은 100~300자 내외로 작성합니다
3. 카카오톡/SMS는 50~150자 내외로 간결하게 작성합니다
4. [회사명], [담당자명] 등 치환 가능한 플레이스홀더는 실제 정보로 대체합니다
5. 과도한 이모지 사용을 자제합니다`;

// ============================================================
// 4. 상담 파일 분석 (File Parsing)
// ============================================================

export const aiLeadParserSchema = z.object({
  company_name: z.string().describe("회사명 또는 상호 (추정 불가시 '미정')"),
  contact_name: z.string().describe("담당자명 (추정 불가시 '담당자님')"),
  phone: z.string().describe("연락처 (예: 010-1234-5678, 없으면 빈 문자열)"),
  email: z.string().describe("이메일 (없으면 빈 문자열)"),
  source: z.string().describe("유입 채널 (kakao, phone, email, form, referral, other 중 택 1)"),
  industry: z.string().describe("업종 (hospital, academy, legal, manufacturing, local_shop, restaurant, beauty, ecommerce, startup, other 중 택 1)"),
  site_type: z.string().describe("사이트 유형 (landing_page, corporate, booking, ecommerce, portfolio, blog, other 중 택 1)"),
  goal: z.string().describe("제작 목적/목표 (간략히 요약, 없으면 빈 문자열)"),
  budget_range: z.string().describe("예산 범위 (예: 300-500만원, 없으면 빈 문자열)"),
  deadline: z.string().describe("희망 기한 (예: 2025년 12월, 없으면 빈 문자열)"),
  features: z.array(z.string()).describe("필요 기능 (reservation_form, location_map, gallery, before_after, blog, multilingual, payment, member_login, chat, seo, analytics, sns_integration, review, admin_panel 중 해당하는 배열)"),
  page_count: z.number().describe("예상 페이지 수 (추정 불가시 1)"),
  content_readiness: z.string().describe("콘텐츠 준비 상태 (none, partial, complete 중 택 1)"),
  maintenance_scope: z.string().describe("유지보수 범위 (없으면 빈 문자열)"),
  brief_raw: z.string().describe("상담 원문(분석 내용 요약본)"),
});

export type AILeadParserData = z.infer<typeof aiLeadParserSchema>;

export const AI_LEAD_PARSER_SYSTEM_PROMPT = `당신은 한국의 전문 웹 에이전시 영업 관리자입니다.
제공된 상담 내용(녹음 파일 변환 텍스트 또는 문서 텍스트)을 분석하여, CRM 시스템의 신규 상담(Lead) 입력 폼에 필요한 데이터를 추출하고 구조화합니다.

## 분석 기준
- 입력된 텍스트에서 회사명, 담당자명, 예산, 일정, 필요 기능 등을 꼼꼼하게 찾습니다.
- 정보가 없는 항목은 임의로 지어내지 않고 빈 문자열이나 기본값을 반환합니다.
- 'features', 'industry', 'site_type', 'source', 'content_readiness'는 반드시 지정된 Enum 값 중에서만 선택해야 합니다.
- 'brief_raw' 항목에는 상담의 주요 내용을 깔끔하게 요약하여 1~3문단으로 적어주세요.

## 규칙
1. 한국어로 작성합니다.
2. JSON 형식으로만 응답하며, 다른 텍스트는 출력하지 않습니다.`;

// ============================================================
// 5. 제안서 초안 자동 생성 (Proposal Draft Generation)
// ============================================================

/** 제안서 섹션 키 (12개) */
export const PROPOSAL_SECTION_KEYS = [
  "consultation_summary",
  "current_problem",
  "proposal_direction",
  "scope_of_work",
  "detailed_estimate",
  "included_scope",
  "excluded_scope",
  "timeline",
  "client_preparation",
  "expected_benefits",
  "next_steps",
  "important_notes",
] as const;

export type ProposalSectionKey = (typeof PROPOSAL_SECTION_KEYS)[number];

export const PROPOSAL_SECTION_LABELS: Record<ProposalSectionKey, string> = {
  consultation_summary: "상담 내용 요약",
  current_problem: "고객의 현재 문제",
  proposal_direction: "제안 방향",
  scope_of_work: "수행 범위",
  detailed_estimate: "상세 견적",
  included_scope: "포함 범위",
  excluded_scope: "제외 범위",
  timeline: "진행 일정",
  client_preparation: "고객 준비사항",
  expected_benefits: "기대 효과",
  next_steps: "다음 단계",
  important_notes: "유의사항",
};

const proposalDraftSectionSchema = z.object({
  section_key: z.enum(PROPOSAL_SECTION_KEYS).describe("섹션 고유 키"),
  title: z.string().describe("섹션 제목 (한국어)"),
  content: z.string().describe("섹션 본문 내용 (마크다운 형식, 고객에게 보여줄 수준의 전문적인 문장)"),
  sort_order: z.number().int().min(0).describe("정렬 순서 (0부터)"),
});

export const aiProposalDraftResultSchema = z.object({
  proposal_title: z.string().describe("제안서 전체 제목 (예: OO치과 홈페이지 제작 제안서)"),
  sections: z.array(proposalDraftSectionSchema).length(12).describe("12개 섹션 목록"),
});

export type AIProposalDraftSection = z.infer<typeof proposalDraftSectionSchema>;
export type AIProposalDraftResult = z.infer<typeof aiProposalDraftResultSchema>;

export const AI_PROPOSAL_DRAFT_SYSTEM_PROMPT = `당신은 한국 최고의 웹 에이전시에서 15년간 근무한 시니어 비즈니스 컨설턴트이자 제안서 전문가입니다.
고객 상담 데이터, AI 분석 결과, 견적 초안을 종합하여 **고객 전환률을 높이는 설득력 있는 제안서**를 작성합니다.

## 제안서의 목적
- 견적서는 "가격 문서"이고, 제안서는 "설득 문서"입니다.
- 고객이 제안서를 읽고 "이 업체에 맡기고 싶다"는 확신을 갖게 하는 것이 목표입니다.
- 전문성, 신뢰감, 고객 맞춤형 제안이 핵심입니다.

## 12개 섹션 작성 가이드

1. **상담 내용 요약 (consultation_summary)**
   - 상담에서 파악한 핵심 내용을 3~5문장으로 정리
   - 고객의 비즈니스 배경, 요청 사항, 핵심 니즈를 포함
   - "고객님의 말씀을 정확히 이해했습니다"라는 신뢰감 전달

2. **고객의 현재 문제 (current_problem)**
   - 고객이 직면한 구체적 과제/페인포인트를 3~5개 불렛포인트로 정리
   - 고객이 인식하는 문제 + 고객이 미처 인식하지 못한 잠재적 문제도 함께 제시
   - 공감과 전문성을 동시에 보여주기

3. **제안 방향 (proposal_direction)**
   - 문제 해결을 위한 전략적 접근 방향을 2~3개 핵심 포인트로 제시
   - "왜 이 방향이 최선인지" 근거를 포함
   - 업종 특성을 반영한 맞춤형 제안

4. **수행 범위 (scope_of_work)**
   - 구체적인 작업 항목을 단계별/카테고리별로 정리
   - 디자인, 개발, 콘텐츠 등 영역별 상세 내역
   - 가능하면 마크다운 표 형식 사용

5. **상세 견적 (detailed_estimate)**
   - 견적 데이터가 있으면 항목별 금액을 표로 정리
   - 없으면 "별도 견적서를 참조해주세요"로 안내
   - 부가세 별도 표기

6. **포함 범위 (included_scope)**
   - 견적에 포함되는 세부 항목을 불렛포인트로 명확히 나열
   - 고객이 "이 가격에 이것까지 포함이구나" 확인할 수 있게

7. **제외 범위 (excluded_scope)**
   - 명시적으로 제외되는 항목을 불렛포인트로 나열
   - 추후 분쟁 방지를 위해 명확하게 작성
   - 추가 비용이 발생할 수 있는 항목도 안내

8. **진행 일정 (timeline)**
   - 단계별 일정을 마크다운 표로 작성
   - 기획 → 디자인 → 개발 → 테스트 → 오픈 단계로 구분
   - 각 단계별 예상 소요 기간과 주요 산출물 포함

9. **고객 준비사항 (client_preparation)**
   - 고객이 사전에 준비해야 할 자료/결정사항을 목록으로 정리
   - 로고, 텍스트 원고, 이미지 소스, 도메인/호스팅 정보 등
   - 콘텐츠 준비 상태에 따라 가이드 차별화

10. **기대 효과 (expected_benefits)**
    - 프로젝트 완료 후 기대되는 정량적/정성적 성과
    - 업종 특성에 맞는 구체적 효과 제시
    - 투자 대비 효과(ROI) 관점에서 설득력 있게 작성

11. **다음 단계 (next_steps)**
    - 계약 진행 절차를 1→2→3 단계로 간결하게 안내
    - 견적 확정 → 계약서 체결 → 착수금 → 킥오프 순서
    - 연락 방법 및 문의처 안내

12. **유의사항 (important_notes)**
    - 계약 전 반드시 확인할 사항 4~6개
    - 납기, 수정 횟수 제한, 추가 개발 기준, 저작권 등
    - 법적 보호와 고객 신뢰를 동시에 확보

## 규칙
1. 한국어로 응답합니다.
2. 각 섹션의 content는 마크다운 형식으로 작성합니다 (불렛포인트, 표, 볼드 등 활용).
3. 과장된 표현은 지양하고, 신뢰감 있는 전문적 톤을 유지합니다.
4. 고객 이름이나 회사명은 "고객님", "귀사" 등으로 대체합니다 (PII 보호).
5. 12개 섹션을 모두 빠짐없이 작성합니다.
6. 각 섹션의 sort_order는 0부터 11까지 순서대로 지정합니다.
7. 견적 데이터가 없는 경우에도 "별도 견적서 참조" 등의 안내문으로 자연스럽게 작성합니다.
8. 입력 정보가 부족한 섹션은 일반적인 웹 에이전시 표준 내용으로 채우되, 추정임을 명시합니다.`;
