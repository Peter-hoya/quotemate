import { z } from "zod";

/* ===== 업종 코드 ===== */
export const INDUSTRIES = [
  { value: "hospital", label: "병원·의원" },
  { value: "academy", label: "학원·교육" },
  { value: "legal", label: "법무·세무·컨설팅" },
  { value: "manufacturing", label: "제조·B2B" },
  { value: "local_shop", label: "로컬 매장·예약형" },
  { value: "restaurant", label: "음식점·카페" },
  { value: "beauty", label: "뷰티·헬스" },
  { value: "ecommerce", label: "쇼핑몰" },
  { value: "startup", label: "스타트업·IT" },
  { value: "other", label: "기타" },
] as const;

export const SITE_TYPES = [
  { value: "landing_page", label: "랜딩페이지" },
  { value: "corporate", label: "기업 소개 사이트" },
  { value: "booking", label: "예약형 사이트" },
  { value: "ecommerce", label: "쇼핑몰" },
  { value: "portfolio", label: "포트폴리오" },
  { value: "blog", label: "블로그·매거진" },
  { value: "other", label: "기타" },
] as const;

export const FEATURES = [
  { value: "reservation_form", label: "예약/문의 폼" },
  { value: "location_map", label: "위치 지도" },
  { value: "gallery", label: "갤러리/포트폴리오" },
  { value: "before_after", label: "비포/애프터" },
  { value: "blog", label: "블로그/뉴스" },
  { value: "multilingual", label: "다국어" },
  { value: "payment", label: "결제 기능" },
  { value: "member_login", label: "회원 로그인" },
  { value: "chat", label: "실시간 채팅" },
  { value: "seo", label: "SEO 최적화" },
  { value: "analytics", label: "통계/분석" },
  { value: "sns_integration", label: "SNS 연동" },
  { value: "review", label: "후기/리뷰" },
  { value: "admin_panel", label: "관리자 패널" },
] as const;

export const CONTENT_READINESS = [
  { value: "none", label: "아직 없음" },
  { value: "partial", label: "일부 준비됨" },
  { value: "complete", label: "모두 준비됨" },
] as const;

export const SOURCES = [
  { value: "kakao", label: "카카오톡" },
  { value: "phone", label: "전화" },
  { value: "email", label: "이메일" },
  { value: "form", label: "문의폼" },
  { value: "referral", label: "소개" },
  { value: "other", label: "기타" },
] as const;

export const DEVELOPMENT_TYPES = [
  { value: "imweb", label: "아임웹 전용" },
  { value: "custom", label: "자체 개발" },
] as const;

export const IMWEB_ACCOUNT_STATUS = [
  { value: "yes", label: "예" },
  { value: "no", label: "아니오" },
  { value: "unknown", label: "모름" },
] as const;

export const IMWEB_PLANS = [
  { value: "starter", label: "Starter" },
  { value: "pro", label: "Pro" },
  { value: "global", label: "Global" },
  { value: "undecided", label: "미정" },
] as const;

export const DESIGN_TYPES = [
  { value: "template", label: "템플릿 기반 수정" },
  { value: "custom", label: "완전 맞춤형 디자인" },
] as const;

export const PG_INTEGRATION_STATUS = [
  { value: "needed", label: "가입 및 연동 필요" },
  { value: "not_needed", label: "불필요" },
  { value: "already_done", label: "이미 연동됨" },
] as const;

/* ===== Zod 스키마 ===== */
export const leadSchema = z.object({
  // 1. 고객 정보
  company_name: z.string().min(1, "회사명을 입력해주세요"),
  contact_name: z.string().min(1, "담당자명을 입력해주세요"),
  phone: z.string().optional(),
  email: z.string().email("올바른 이메일을 입력해주세요").optional().or(z.literal("")),
  source: z.string().min(1, "유입 채널을 선택해주세요"),

  // 1-1. 개발 타입
  development_type: z.enum(["imweb", "custom"]).default("imweb"),

  // 2. 프로젝트 개요
  industry: z.string().min(1, "업종을 선택해주세요"),
  site_type: z.string().min(1, "사이트 유형을 선택해주세요"),
  goal: z.string().optional(),
  budget_range: z.string().optional(),
  deadline: z.string().optional(),

  // 3-1. 자체 개발 요구 기능
  features: z.array(z.string()).default([]),
  page_count: z.coerce.number().min(1).optional(),

  // 3-2. 아임웹 특화 필드
  imweb_account: z.string().optional(),
  imweb_plan: z.string().optional(),
  design_type: z.string().optional(),
  pg_integration: z.string().optional(),

  // 4. 콘텐츠 준비 상태
  content_readiness: z.string().default("none"),
  maintenance_scope: z.string().optional(),

  // 5. 상담 원문
  brief_raw: z.string().optional(),
});

export type LeadFormData = z.infer<typeof leadSchema>;
