/**
 * PII(개인식별정보) 마스킹 파이프라인
 * AI 전송 전 민감 정보를 마스킹 처리
 */

const PII_PATTERNS = [
  { pattern: /\d{3}-\d{3,4}-\d{4}/g, replacement: "[전화번호]" },
  { pattern: /\d{2,3}-\d{3,4}-\d{4}/g, replacement: "[전화번호]" },
  { pattern: /01[016789]\d{7,8}/g, replacement: "[전화번호]" },
  {
    pattern: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    replacement: "[이메일]",
  },
  {
    pattern: /\d{6}[-\s]?\d{7}/g,
    replacement: "[주민번호]",
  },
  {
    pattern: /\d{3}-\d{2}-\d{5}/g,
    replacement: "[사업자번호]",
  },
];

export function maskPII(text: string): string {
  let masked = text;
  for (const { pattern, replacement } of PII_PATTERNS) {
    masked = masked.replace(pattern, replacement);
  }
  return masked;
}

/**
 * 예산 코드를 사람이 읽을 수 있는 한국어 문자열로 변환
 */
const BUDGET_CODE_MAP: Record<string, { label: string; minWon: number; maxWon: number }> = {
  "under-50": { label: "50만 원 미만", minWon: 0, maxWon: 500000 },
  "50-100": { label: "50만~100만 원", minWon: 500000, maxWon: 1000000 },
  "100-200": { label: "100만~200만 원", minWon: 1000000, maxWon: 2000000 },
  "200-500": { label: "200만~500만 원", minWon: 2000000, maxWon: 5000000 },
  "over-500": { label: "500만 원 이상", minWon: 5000000, maxWon: 99999999 },
  "unknown": { label: "미정", minWon: 0, maxWon: 99999999 },
};

function resolveBudgetLabel(budgetRange: string): string {
  const entry = BUDGET_CODE_MAP[budgetRange];
  if (entry) return entry.label;
  // 이미 사람이 읽을 수 있는 형태인 경우 그대로 반환
  return budgetRange;
}

/**
 * 예산 코드에서 최대 금액(원)을 추출 — 서버 측 검증용
 */
export function getBudgetMaxWon(budgetRange: string | null | undefined): number | null {
  if (!budgetRange || budgetRange === "unknown") return null;
  const entry = BUDGET_CODE_MAP[budgetRange];
  if (!entry) return null;
  if (budgetRange === "over-500") return null; // 상한 없음
  return entry.maxWon;
}

export function getBudgetConstraintHint(budgetRange: string | null | undefined): string {
  if (!budgetRange || budgetRange === "unknown") return "";
  const entry = BUDGET_CODE_MAP[budgetRange];
  if (!entry) return `[예산 상한] 고객이 명시한 예산: ${budgetRange}. 필수 항목 합계가 이 금액을 절대 초과하면 안 됩니다.`;
  if (budgetRange === "under-50") {
    return `[예산 상한: 50만 원] ⚠️ 절대 규칙: 필수 항목(is_optional=false)의 unit_price × quantity 합계가 500,000원을 초과하면 안 됩니다. 최대 예산은 50만 원입니다. 1~3페이지 수준의 최소 랜딩페이지로 구성하고, 항목 수를 3개 이하로 줄이세요. 나머지는 모두 is_optional=true로 분류하세요.`;
  }
  if (budgetRange === "over-500") {
    return `[예산 정보] 고객 예산은 500만 원 이상입니다. 품질 높은 풀 스펙 견적을 구성하세요.`;
  }
  const maxManWon = entry.maxWon / 10000;
  return `[예산 상한: ${maxManWon}만 원] ⚠️ 절대 규칙: 필수 항목(is_optional=false)의 unit_price × quantity 합계가 ${entry.maxWon.toLocaleString()}원을 초과하면 안 됩니다. 최대 예산은 ${maxManWon}만 원입니다. 예산의 70~90% 범위(${Math.round(entry.maxWon * 0.7).toLocaleString()}~${Math.round(entry.maxWon * 0.9).toLocaleString()}원)에서 구성하세요. 예산을 초과할 가능성이 있으면 항목을 줄이거나 단가를 낮추세요. 고급 기능은 is_optional=true로 분류하세요.`;
}

/**
 * 상담 데이터에서 AI 전송용 안전한 문자열 생성
 */
export function buildSafePromptContext(lead: {
  company_name: string;
  industry: string;
  site_type: string;
  goal?: string | null;
  budget_range?: string | null;
  page_count?: number | null;
  content_readiness?: string | null;
  maintenance_scope?: string | null;
  brief_raw?: string | null;
  features?: string[];
}): string {
  const parts = [
    `업종: ${lead.industry}`,
    `사이트 유형: ${lead.site_type}`,
    lead.goal ? `목표: ${lead.goal}` : null,
    lead.budget_range ? `예산: ${resolveBudgetLabel(lead.budget_range)}` : null,
    lead.page_count ? `페이지 수: ${lead.page_count}` : null,
    lead.content_readiness ? `콘텐츠 준비: ${lead.content_readiness}` : null,
    lead.maintenance_scope ? `유지보수: ${lead.maintenance_scope}` : null,
    lead.features && lead.features.length > 0
      ? `요구 기능: ${lead.features.join(", ")}`
      : null,
    lead.brief_raw ? `상담 원문:\n${maskPII(lead.brief_raw)}` : null,
  ];

  return parts.filter(Boolean).join("\n");
}
