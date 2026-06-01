import openai, { DEFAULT_MODEL } from "./client";
import { buildSafePromptContext } from "./pii-mask";
import {
  AI_PROPOSAL_DRAFT_SYSTEM_PROMPT,
  aiProposalDraftResultSchema,
  type AIProposalDraftResult,
} from "./ai-prompts";
import { INDUSTRY_CONTEXT } from "./prompts";
import { zodResponseFormat } from "openai/helpers/zod";
import { createServiceClient } from "@/lib/supabase/service";

/**
 * AI 제안서 초안 자동 생성
 *
 * 리드 데이터 + AI 상담 분석 + 견적 초안/견적 데이터를 종합하여
 * 12개 섹션의 설득력 있는 제안서를 자동 생성합니다.
 */
export async function generateProposalDraft(
  leadId: string,
  userId: string,
  consultationAnalysisId?: string | null,
  quoteDraftId?: string | null
): Promise<{ draft: AIProposalDraftResult; id: string }> {
  const supabase = createServiceClient();

  // ─── 1. 리드 데이터 조회 ───
  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("*, lead_requirements(*)")
    .eq("id", leadId)
    .single();

  if (leadError || !lead) {
    throw new Error("상담 정보를 찾을 수 없습니다.");
  }

  const features = lead.lead_requirements?.[0]?.features || [];

  // ─── 2. AI 상담 분석 결과 조회 (있을 경우) ───
  let analysisContext = "";
  let analysisId = consultationAnalysisId;

  if (consultationAnalysisId) {
    const { data: analysis } = await supabase
      .from("ai_consultation_analyses")
      .select("*")
      .eq("id", consultationAnalysisId)
      .single();

    if (analysis?.result_json) {
      const aj = analysis.result_json as Record<string, unknown>;
      analysisContext = `
## AI 상담 분석 결과
- 핵심 요약: ${aj.summary_for_user || ""}
- 고객 목표: ${aj.client_goal || ""}
- 현재 상태: ${aj.current_state || ""}
- 요청 범위: ${Array.isArray(aj.requested_scope) ? (aj.requested_scope as string[]).join(", ") : ""}
- 필수 기능: ${Array.isArray(aj.required_features) ? (aj.required_features as string[]).join(", ") : ""}
- 추천 방향: ${aj.recommended_direction || ""}`;
    }
  } else {
    // 최신 분석 결과 자동 조회
    const { data: latestAnalysis } = await supabase
      .from("ai_consultation_analyses")
      .select("id, result_json")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (latestAnalysis?.result_json) {
      analysisId = latestAnalysis.id;
      const aj = latestAnalysis.result_json as Record<string, unknown>;
      analysisContext = `
## AI 상담 분석 결과
- 핵심 요약: ${aj.summary_for_user || ""}
- 고객 목표: ${aj.client_goal || ""}
- 현재 상태: ${aj.current_state || ""}
- 요청 범위: ${Array.isArray(aj.requested_scope) ? (aj.requested_scope as string[]).join(", ") : ""}
- 필수 기능: ${Array.isArray(aj.required_features) ? (aj.required_features as string[]).join(", ") : ""}
- 추천 방향: ${aj.recommended_direction || ""}`;
    }
  }

  // ─── 3. 견적 초안/견적 데이터 조회 (있을 경우) ───
  let quoteContext = "";
  let resolvedQuoteId: string | null = null;
  let resolvedQuoteDraftId = quoteDraftId || null;

  if (quoteDraftId) {
    const { data: quoteDraft } = await supabase
      .from("ai_quote_drafts")
      .select("*")
      .eq("id", quoteDraftId)
      .single();

    if (quoteDraft?.result_json) {
      const qj = quoteDraft.result_json as { items?: Array<{ title: string; category: string; recommended_unit_price: number; recommended_quantity: number; description: string; included_scope?: string[]; excluded_scope?: string[] }> };
      if (qj.items && Array.isArray(qj.items)) {
        const itemLines = qj.items.map((item) =>
          `- [${item.category}] ${item.title}: ${(item.recommended_unit_price * item.recommended_quantity).toLocaleString()}원 (${item.description})`
        ).join("\n");
        const totalPrice = qj.items.reduce((sum, item) => sum + item.recommended_unit_price * item.recommended_quantity, 0);

        const includedScopes = qj.items.flatMap((item) => item.included_scope || []);
        const excludedScopes = qj.items.flatMap((item) => item.excluded_scope || []);

        quoteContext = `
## 견적 초안 데이터
${itemLines}
- 총 예상 금액: ${totalPrice.toLocaleString()}원 (부가세 별도)
${includedScopes.length > 0 ? `\n포함 범위: ${includedScopes.join(", ")}` : ""}
${excludedScopes.length > 0 ? `\n제외 범위: ${excludedScopes.join(", ")}` : ""}`;
      }
    }
  } else {
    // 최신 견적 초안 자동 조회
    const { data: latestDraft } = await supabase
      .from("ai_quote_drafts")
      .select("id, result_json")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (latestDraft?.result_json) {
      resolvedQuoteDraftId = latestDraft.id;
      const qj = latestDraft.result_json as { items?: Array<{ title: string; category: string; recommended_unit_price: number; recommended_quantity: number; description: string; included_scope?: string[]; excluded_scope?: string[] }> };
      if (qj.items && Array.isArray(qj.items)) {
        const itemLines = qj.items.map((item) =>
          `- [${item.category}] ${item.title}: ${(item.recommended_unit_price * item.recommended_quantity).toLocaleString()}원 (${item.description})`
        ).join("\n");
        const totalPrice = qj.items.reduce((sum, item) => sum + item.recommended_unit_price * item.recommended_quantity, 0);

        quoteContext = `
## 견적 초안 데이터
${itemLines}
- 총 예상 금액: ${totalPrice.toLocaleString()}원 (부가세 별도)`;
      }
    }
  }

  // 실제 적용된 견적도 확인
  const { data: appliedQuote } = await supabase
    .from("quotes")
    .select("id, title, total_price, final_price, quote_blocks(*)")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (appliedQuote && appliedQuote.quote_blocks) {
    resolvedQuoteId = appliedQuote.id;
    const blocks = appliedQuote.quote_blocks as Array<{ category: string; item_name: string; unit_price: number; quantity: number; subtotal: number; is_optional: boolean }>;
    const blockLines = blocks.map((b) =>
      `- [${b.category}] ${b.item_name}: ${b.subtotal.toLocaleString()}원${b.is_optional ? " (선택)" : ""}`
    ).join("\n");

    quoteContext += `
## 확정 견적 데이터
${blockLines}
- 총 금액: ${appliedQuote.total_price?.toLocaleString()}원
- 최종 금액 (VAT 포함): ${appliedQuote.final_price?.toLocaleString()}원`;
  }

  // ─── 4. 프롬프트 구성 ───
  const safeContext = buildSafePromptContext({ ...lead, features });
  const industryHint = INDUSTRY_CONTEXT[lead.industry] || INDUSTRY_CONTEXT.other;

  const devContext = lead.development_type === "imweb"
    ? `\n[아임웹 전용 프로젝트]\n아임웹 계정: ${lead.imweb_account || "미정"}\n이용 요금제: ${lead.imweb_plan || "미정"}\n디자인 방식: ${lead.design_type || "미정"}\nPG 연동: ${lead.pg_integration || "미정"}`
    : `\n[자체 개발 프로젝트]`;

  const userPrompt = `다음 고객의 상담 데이터를 바탕으로 12개 섹션의 제안서를 작성해주세요.

## 고객 상담 기본 정보
${safeContext}
${devContext}
${analysisContext}
${quoteContext}

업종 참고: ${industryHint}`;

  // ─── 5. OpenAI 호출 ───
  const completion = await openai.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [
      {
        role: "system",
        content: AI_PROPOSAL_DRAFT_SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: userPrompt,
      },
    ],
    response_format: zodResponseFormat(aiProposalDraftResultSchema, "proposal_draft"),
    temperature: 0.4,
    store: false,
  });

  const content = completion.choices[0].message.content;
  if (!content) throw new Error("AI 응답이 비어 있습니다.");

  const parsed = aiProposalDraftResultSchema.parse(JSON.parse(content));

  // ─── 6. DB 저장 ───
  const { data: saved, error: saveError } = await supabase
    .from("ai_proposal_drafts")
    .insert({
      workspace_id: lead.workspace_id,
      lead_id: leadId,
      quote_id: resolvedQuoteId,
      consultation_analysis_id: analysisId || null,
      quote_draft_id: resolvedQuoteDraftId,
      user_id: userId,
      title: parsed.proposal_title,
      sections: parsed.sections,
      status: "draft",
      ai_model: DEFAULT_MODEL,
      ai_prompt_tokens: completion.usage?.prompt_tokens || 0,
      ai_completion_tokens: completion.usage?.completion_tokens || 0,
    })
    .select("id")
    .single();

  if (saveError || !saved) {
    throw new Error("제안서 초안 저장에 실패했습니다.");
  }

  // ─── 7. 활동 로그 ───
  await supabase.from("activity_logs").insert({
    workspace_id: lead.workspace_id,
    lead_id: leadId,
    actor_id: userId,
    action: "ai.proposal_draft.created",
    description: `AI가 12개 섹션의 제안서 초안을 생성했습니다. (제목: ${parsed.proposal_title})`,
    metadata: {
      model: DEFAULT_MODEL,
      sections_count: parsed.sections.length,
      draft_id: saved.id,
    },
  });

  return { draft: parsed, id: saved.id };
}
