"use server";

import { createClient } from "@/lib/supabase/server";
import { analyzeConsultationAdvanced } from "@/lib/openai/ai-consultation-service";
import { generateQuoteDraftAdvanced } from "@/lib/openai/ai-quote-draft-service";
import { generateClientMessage, generateFollowupMessage } from "@/lib/openai/ai-message-service";
import { generateProposalDraft } from "@/lib/openai/ai-proposal-draft-service";
import type { AIProposalDraftSection } from "@/lib/openai/ai-prompts";

export async function analyzeConsultationAction(leadId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const result = await analyzeConsultationAdvanced(leadId, user.id);
  return result;
}

export async function generateQuoteDraftAction(leadId: string, consultationAnalysisId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const result = await generateQuoteDraftAdvanced(leadId, consultationAnalysisId, user.id);
  return result;
}

export async function generateClientMessageAction(
  leadId: string,
  analysisId: string | null,
  channel: string,
  tone: string
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const result = await generateClientMessage(leadId, analysisId, channel, tone, user.id);
  return result;
}

export async function generateFollowupMessageAction(
  leadId: string,
  scenario: string,
  followupDay: number
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const result = await generateFollowupMessage(leadId, scenario, followupDay, user.id);
  return result;
}
export async function applyQuoteDraftAction(
  leadId: string,
  draftId: string,
  selectedItems: any[]
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: lead } = await supabase.from("leads").select("*").eq("id", leadId).single();
  if (!lead) throw new Error("리드 정보를 찾을 수 없습니다.");

  // 견적서 총 금액 계산
  const totalPrice = selectedItems.reduce((sum, item) => sum + (item.recommended_unit_price * item.recommended_quantity), 0);
  const finalPrice = Math.round(totalPrice * 1.1); // VAT 10%

  // 1. 견적서 메인 생성
  const { data: quote, error: quoteError } = await supabase
    .from("quotes")
    .insert({
      workspace_id: lead.workspace_id,
      lead_id: leadId,
      title: `${lead.company_name} 웹사이트 개발 견적서`,
      total_price: totalPrice,
      discount_amount: 0,
      tax_rate: 10,
      final_price: finalPrice,
      ai_model: "draft-applied",
      valid_until: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      created_by: user.id,
    })
    .select()
    .single();

  if (quoteError || !quote) throw new Error("견적서 생성 실패");

  // 2. 견적서 블록(항목) 생성
  const blocks = selectedItems.map((item, idx) => ({
    quote_id: quote.id,
    category: item.category,
    item_name: item.title,
    description: item.description,
    unit_price: item.recommended_unit_price,
    quantity: item.recommended_quantity,
    subtotal: item.recommended_unit_price * item.recommended_quantity,
    is_optional: item.required_type === "optional",
    sort_order: idx,
  }));

  const { error: blocksError } = await supabase.from("quote_blocks").insert(blocks);
  if (blocksError) throw new Error("견적서 항목 생성 실패");

  // 3. 초안 상태 업데이트
  await supabase
    .from("ai_quote_drafts")
    .update({ status: "applied" })
    .eq("id", draftId);

  // 4. 리드 상태 업데이트
  await supabase.from("leads").update({ status: "quoted" }).eq("id", leadId);

  // 5. 활동 로그 기록
  await supabase.from("activity_logs").insert({
    workspace_id: lead.workspace_id,
    lead_id: leadId,
    quote_id: quote.id,
    actor_id: user.id,
    action: "ai.quote_draft_applied",
    description: `AI가 추천한 견적 초안에서 ${selectedItems.length}개 항목을 적용하여 견적서를 생성했습니다.`,
  });

  return quote;
}

// ============================================================
// AI 제안서 초안 생성
// ============================================================
export async function generateProposalDraftAction(
  leadId: string,
  consultationAnalysisId?: string | null,
  quoteDraftId?: string | null
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const result = await generateProposalDraft(
    leadId,
    user.id,
    consultationAnalysisId,
    quoteDraftId
  );
  return result;
}

// ============================================================
// AI 제안서 초안 적용 → proposals/proposal_sections 생성
// ============================================================
export async function applyProposalDraftAction(
  leadId: string,
  draftId: string,
  editedSections: AIProposalDraftSection[],
  proposalTitle: string
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: lead } = await supabase.from("leads").select("*").eq("id", leadId).single();
  if (!lead) throw new Error("리드 정보를 찾을 수 없습니다.");

  // 연결된 견적 찾기
  const { data: quote } = await supabase
    .from("quotes")
    .select("id")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (!quote) throw new Error("연결된 견적이 없습니다. 먼저 견적을 생성해주세요.");

  // 1. proposals 테이블에 제안서 생성
  const { data: proposal, error: propError } = await supabase
    .from("proposals")
    .insert({
      workspace_id: lead.workspace_id,
      quote_id: quote.id,
      title: proposalTitle,
      cover_title: proposalTitle,
      cover_subtitle: `${lead.company_name} 프로젝트 제안서`,
      created_by: user.id,
    })
    .select()
    .single();

  if (propError || !proposal) throw new Error("제안서 생성에 실패했습니다.");

  // 2. proposal_sections 테이블에 12개 섹션 삽입
  const sectionRows = editedSections.map((section) => ({
    proposal_id: proposal.id,
    section_type: section.section_key,
    title: section.title,
    content: section.content,
    sort_order: section.sort_order,
    is_visible: true,
  }));

  const { error: secError } = await supabase.from("proposal_sections").insert(sectionRows);
  if (secError) throw new Error("제안서 섹션 저장에 실패했습니다.");

  // 3. AI 초안 상태 업데이트
  await supabase
    .from("ai_proposal_drafts")
    .update({
      status: "applied",
      applied_proposal_id: proposal.id,
    })
    .eq("id", draftId);

  // 4. 활동 로그 기록
  await supabase.from("activity_logs").insert({
    workspace_id: lead.workspace_id,
    lead_id: leadId,
    quote_id: quote.id,
    actor_id: user.id,
    action: "ai.proposal_draft_applied",
    description: `AI 제안서 초안이 제안서로 적용되었습니다. (${editedSections.length}개 섹션)`,
    metadata: { proposal_id: proposal.id, draft_id: draftId },
  });

  return proposal;
}
