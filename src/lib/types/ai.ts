import { z } from "zod";

// ==========================================
// 1. Consultation Analysis Types
// ==========================================
export const aiConsultationAnalysisSchema = z.object({
  client_goal: z.string().nullable().describe("고객의 핵심 비즈니스 목표 (예: 온라인 매출 증대, 예약 시스템 자동화)"),
  current_state: z.string().nullable().describe("고객의 현재 상태 (예: 웹사이트 없음, 노후화된 사이트 리뉴얼)"),
  requested_scope: z.array(z.string()).describe("고객이 요청한 작업 범위 목록 (예: 반응형 웹, 관리자 페이지)"),
  required_features: z.array(z.string()).describe("도출된 필수 기능 목록 (예: 카카오톡 로그인, PG 결제)"),
  budget_signal: z.object({
    type: z.enum(["low", "medium", "high", "unknown"]).describe("예산 수준"),
    evidence: z.string().nullable().describe("예산 판단의 근거 (고객의 멘트 등)"),
  }),
  timeline_signal: z.object({
    type: z.enum(["urgent", "normal", "flexible", "unknown"]).describe("일정 수준"),
    evidence: z.string().nullable().describe("일정 판단의 근거"),
  }),
  risk_signals: z.array(
    z.object({
      type: z.enum(["budget", "timeline", "trust", "content", "decision", "technical", "unknown"]),
      description: z.string().describe("리스크에 대한 상세 설명"),
      evidence: z.string().nullable().describe("리스크 판단 근거"),
    })
  ).describe("프로젝트 진행 시 예상되는 위험 신호"),
  content_readiness: z.object({
    status: z.enum(["ready", "partial", "not_ready", "unknown"]).describe("콘텐츠 준비 상태"),
    missing_items: z.array(z.string()).describe("부족한 기획/디자인/원고 자료들"),
  }),
  missing_questions: z.array(z.string()).describe("상담 시 반드시 추가로 물어봐야 할 질문 목록"),
  recommended_direction: z.string().describe("이 리드에 대한 추천 제안 및 개발 방향성 (아임웹 특화 또는 자체개발 등)"),
  summary_for_user: z.string().describe("사용자(관리자)가 한눈에 파악할 수 있는 전체 요약 (3-4문장)"),
});

export type AIConsultationAnalysis = z.infer<typeof aiConsultationAnalysisSchema>;

// ==========================================
// 2. Quote Draft Recommendation Types
// ==========================================
export const aiQuoteDraftItemSchema = z.object({
  title: z.string().describe("견적 항목명 (예: 아임웹 서브페이지 제작)"),
  category: z.enum(["design", "development", "content", "marketing", "maintenance", "consulting", "other"]).describe("항목 카테고리"),
  required_type: z.enum(["required", "optional"]).describe("필수 여부"),
  description: z.string().describe("항목에 대한 고객 안내용 설명"),
  recommended_quantity: z.number().min(1).describe("추천 수량"),
  unit_label: z.string().describe("수량 단위 (예: 페이지, 건, 월)"),
  recommended_unit_price: z.number().min(0).describe("추천 단가 (원)"),
  reason: z.string().describe("이 항목을 추천하는 이유 (내부용)"),
  included_scope: z.array(z.string()).describe("포함되는 세부 범위"),
  excluded_scope: z.array(z.string()).describe("제외되는 세부 범위 (명확히 할 점)"),
  needs_confirmation: z.boolean().describe("단가나 수량에 대해 고객과 추가 협의가 필요한지 여부"),
});

export const aiQuotePackageSchema = z.object({
  type: z.enum(["basic", "recommended", "premium"]).describe("패키지 성격"),
  title: z.string().describe("패키지명 (예: 최소 기능 스펙, 권장 패키지)"),
  description: z.string().describe("패키지에 대한 설명"),
  recommended_for: z.string().describe("어떤 고객에게 추천하는지"),
  item_titles: z.array(z.string()).describe("이 패키지에 포함되는 견적 항목명 목록 (items의 title과 일치해야 함)"),
  recommendation_reason: z.string().describe("추천 사유"),
});

export const aiQuoteDraftSchema = z.object({
  quote_draft_title: z.string().describe("추천 견적서 제목"),
  items: z.array(aiQuoteDraftItemSchema).describe("추천 견적 항목 목록"),
  package_suggestions: z.array(aiQuotePackageSchema).describe("추천 패키지 구성안"),
  notes: z.array(z.string()).describe("견적 작성 시 참고할 유의사항"),
});

export type AIQuoteDraft = z.infer<typeof aiQuoteDraftSchema>;
export type AIQuoteDraftItem = z.infer<typeof aiQuoteDraftItemSchema>;

// ==========================================
// 3. Message & Follow-up Types
// ==========================================
export const aiClientMessageSchema = z.object({
  subject: z.string().nullable().describe("이메일 등의 경우 사용할 제목"),
  content: z.string().describe("메시지 본문 내용"),
});

export type AIClientMessage = z.infer<typeof aiClientMessageSchema>;
