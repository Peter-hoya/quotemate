import openai, { DEFAULT_MODEL } from "./client";
import { buildSafePromptContext, getBudgetConstraintHint, getBudgetMaxWon } from "./pii-mask";
import {
  SYSTEM_PROMPT,
  INDUSTRY_CONTEXT,
  quoteResultSchema,
} from "./prompts";
import {
  AI_CONSULTATION_SYSTEM_PROMPT,
  AI_PROPOSAL_SYSTEM_PROMPT,
  AI_MESSAGE_SYSTEM_PROMPT,
  aiConsultationAnalysisSchema,
  aiProposalSuggestionSchema,
  aiMessageTemplateSchema,
  type AIConsultationAnalysis,
  type AIProposalSuggestion,
  type AIMessageTemplate,
} from "./ai-prompts";
import { zodResponseFormat } from "openai/helpers/zod";
import { createServiceClient } from "@/lib/supabase/service";

// ============================================================
// 1. 상담 분석
// ============================================================
export async function analyzeConsultation(
  leadId: string,
  userId: string
): Promise<{ analysis: AIConsultationAnalysis; id: string }> {
  const supabase = createServiceClient();

  // 리드 데이터 조회
  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("*, lead_requirements(*)")
    .eq("id", leadId)
    .single();

  if (leadError || !lead) {
    throw new Error("상담 정보를 찾을 수 없습니다.");
  }

  const features =
    lead.lead_requirements && lead.lead_requirements.length > 0
      ? lead.lead_requirements[0].features || []
      : [];

  const safeContext = buildSafePromptContext({ ...lead, features });
  const industryHint = INDUSTRY_CONTEXT[lead.industry] || INDUSTRY_CONTEXT.other;
  const budgetHint = getBudgetConstraintHint(lead.budget_range);
  const budgetMaxWon = getBudgetMaxWon(lead.budget_range);

  // OpenAI 호출
  const completion = await openai.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [
      {
        role: "system",
        content: `${AI_CONSULTATION_SYSTEM_PROMPT}\n\n## 업종 참고\n${industryHint}`,
      },
      {
        role: "user",
        content: `다음 상담 내용을 분석해주세요.\n\n${safeContext}${budgetHint ? `\n\n${budgetHint}\n\n위 예산 범위를 기준으로 estimated_budget의 max 값이 이를 초과하지 않도록 해주세요.` : ""}`,
      },
    ],
    response_format: zodResponseFormat(aiConsultationAnalysisSchema, "consultation_analysis"),
    temperature: 0.3,
    store: false,
  });

  const content = completion.choices[0].message.content;
  if (!content) throw new Error("AI 응답이 비어 있습니다.");

  const parsed = aiConsultationAnalysisSchema.parse(JSON.parse(content));

  // 서버 측: estimated_budget이 고객 예산을 초과하면 보정
  if (budgetMaxWon !== null) {
    if (parsed.estimated_budget.max > budgetMaxWon) {
      parsed.estimated_budget.max = budgetMaxWon;
      if (parsed.estimated_budget.min > budgetMaxWon) {
        parsed.estimated_budget.min = Math.round(budgetMaxWon * 0.6);
      }
    }
  }

  // DB 저장
  const { data: saved, error: saveError } = await supabase
    .from("ai_consultation_analyses")
    .insert({
      workspace_id: lead.workspace_id,
      lead_id: leadId,
      summary: parsed.summary,
      key_requirements: parsed.key_requirements,
      risk_factors: parsed.risk_factors,
      recommendations: parsed.recommendations,
      estimated_budget: parsed.estimated_budget,
      estimated_timeline: parsed.estimated_timeline,
      ai_model: DEFAULT_MODEL,
      ai_prompt_tokens: completion.usage?.prompt_tokens || 0,
      ai_completion_tokens: completion.usage?.completion_tokens || 0,
      confidence_score: parsed.confidence_score,
      created_by: userId,
    })
    .select("id")
    .single();

  if (saveError || !saved) {
    throw new Error("분석 결과 저장에 실패했습니다.");
  }

  // 활동 로그
  await supabase.from("activity_logs").insert({
    workspace_id: lead.workspace_id,
    lead_id: leadId,
    actor_id: userId,
    action: "ai.consultation.analyzed",
    description: `AI 상담 분석이 완료되었습니다. (신뢰도: ${Math.round(parsed.confidence_score * 100)}%)`,
    metadata: { model: DEFAULT_MODEL, confidence: parsed.confidence_score },
  });

  return { analysis: parsed, id: saved.id };
}

// ============================================================
// 2. 견적 초안
// ============================================================
export async function generateQuoteDraft(
  leadId: string,
  userId: string
): Promise<{ draft: { title: string; summary: string; blocks: unknown[]; estimated_days: number; notes: string; total_price: number }; id: string }> {
  const supabase = createServiceClient();

  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("*, lead_requirements(*)")
    .eq("id", leadId)
    .single();

  if (leadError || !lead) {
    throw new Error("상담 정보를 찾을 수 없습니다.");
  }

  const features =
    lead.lead_requirements && lead.lead_requirements.length > 0
      ? lead.lead_requirements[0].features || []
      : [];

  const safeContext = buildSafePromptContext({ ...lead, features });
  const industryHint = INDUSTRY_CONTEXT[lead.industry] || INDUSTRY_CONTEXT.other;
  const budgetHint = getBudgetConstraintHint(lead.budget_range);
  const budgetMaxWon = getBudgetMaxWon(lead.budget_range);

  const completion = await openai.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [
      {
        role: "system",
        content: `${SYSTEM_PROMPT}\n\n## 업종 참고\n${industryHint}`,
      },
      {
        role: "user",
        content: `다음 상담 내용을 분석하여 웹사이트 제작 견적을 생성해주세요.\n\n${safeContext}${budgetHint ? `\n\n${budgetHint}` : ""}`,
      },
    ],
    response_format: zodResponseFormat(quoteResultSchema, "quote"),
    temperature: 0.3,
    store: false,
  });

  const content = completion.choices[0].message.content;
  if (!content) throw new Error("AI 응답이 비어 있습니다.");

  let parsed = quoteResultSchema.parse(JSON.parse(content));

  // ============================================================
  // 서버 측 예산 검증 및 자동 보정
  // ============================================================
  if (budgetMaxWon !== null) {
    const requiredBlocks = parsed.blocks.filter((b) => !b.is_optional);
    const requiredTotal = requiredBlocks.reduce(
      (sum, b) => sum + b.unit_price * b.quantity,
      0
    );

    if (requiredTotal > budgetMaxWon) {
      console.warn(
        `[Budget Override] AI 견적 초안이 예산을 초과했습니다. 필수 합계: ${requiredTotal.toLocaleString()}원, 예산 상한: ${budgetMaxWon.toLocaleString()}원. 비례 축소 적용.`
      );

      // 비례 축소: 예산의 90%에 맞춤
      const targetAmount = Math.round(budgetMaxWon * 0.9);
      const scaleFactor = targetAmount / requiredTotal;

      parsed = {
        ...parsed,
        blocks: parsed.blocks.map((b) => {
          if (b.is_optional) return b;
          // 만원 단위로 반올림 (백원 단위 방지)
          const newUnitPrice = Math.round((b.unit_price * scaleFactor) / 10000) * 10000;
          return { ...b, unit_price: Math.max(newUnitPrice, 10000) }; // 최소 1만원
        }),
      };
    }
  }

  const totalPrice = parsed.blocks.reduce(
    (sum, b) => sum + b.unit_price * b.quantity,
    0
  );

  // DB 저장
  const { data: saved, error: saveError } = await supabase
    .from("ai_quote_drafts")
    .insert({
      workspace_id: lead.workspace_id,
      lead_id: leadId,
      title: parsed.title,
      summary: parsed.summary,
      blocks: parsed.blocks,
      estimated_days: parsed.estimated_days,
      notes: parsed.notes,
      total_price: totalPrice,
      status: "draft",
      ai_model: DEFAULT_MODEL,
      ai_prompt_tokens: completion.usage?.prompt_tokens || 0,
      ai_completion_tokens: completion.usage?.completion_tokens || 0,
      created_by: userId,
    })
    .select("id")
    .single();

  if (saveError || !saved) {
    throw new Error("견적 초안 저장에 실패했습니다.");
  }

  // 활동 로그
  await supabase.from("activity_logs").insert({
    workspace_id: lead.workspace_id,
    lead_id: leadId,
    actor_id: userId,
    action: "ai.quote_draft.created",
    description: `AI 견적 초안이 생성되었습니다. (${parsed.blocks.length}개 항목, 총 ${totalPrice.toLocaleString()}원)`,
    metadata: { model: DEFAULT_MODEL, estimated_days: parsed.estimated_days },
  });

  return {
    draft: {
      title: parsed.title,
      summary: parsed.summary,
      blocks: parsed.blocks,
      estimated_days: parsed.estimated_days,
      notes: parsed.notes,
      total_price: totalPrice,
    },
    id: saved.id,
  };
}

// ============================================================
// 3. 제안서 개선 제안
// ============================================================
export async function suggestProposalImprovements(
  proposalId: string,
  userId: string
): Promise<{ suggestion: AIProposalSuggestion; id: string }> {
  const supabase = createServiceClient();

  const { data: proposal, error: propError } = await supabase
    .from("proposals")
    .select("*, proposal_sections(*)")
    .eq("id", proposalId)
    .single();

  if (propError || !proposal) {
    throw new Error("제안서를 찾을 수 없습니다.");
  }

  const sections = proposal.proposal_sections || [];
  const sectionsText = sections
    .map((s: { section_type: string; title: string; content: string }) =>
      `[${s.section_type}] ${s.title || ""}\n${s.content || ""}`
    )
    .join("\n\n---\n\n");

  const completion = await openai.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [
      { role: "system", content: AI_PROPOSAL_SYSTEM_PROMPT },
      {
        role: "user",
        content: `다음 제안서의 각 섹션을 분석하고 개선안을 제시해주세요.\n\n${sectionsText}`,
      },
    ],
    response_format: zodResponseFormat(aiProposalSuggestionSchema, "proposal_suggestion"),
    temperature: 0.4,
    store: false,
  });

  const content = completion.choices[0].message.content;
  if (!content) throw new Error("AI 응답이 비어 있습니다.");

  const parsed = aiProposalSuggestionSchema.parse(JSON.parse(content));

  const { data: saved, error: saveError } = await supabase
    .from("ai_proposal_suggestions")
    .insert({
      workspace_id: proposal.workspace_id,
      proposal_id: proposalId,
      suggestions: parsed.suggestions,
      status: "pending",
      ai_model: DEFAULT_MODEL,
      ai_prompt_tokens: completion.usage?.prompt_tokens || 0,
      ai_completion_tokens: completion.usage?.completion_tokens || 0,
      created_by: userId,
    })
    .select("id")
    .single();

  if (saveError || !saved) {
    throw new Error("개선 제안 저장에 실패했습니다.");
  }

  await supabase.from("activity_logs").insert({
    workspace_id: proposal.workspace_id,
    actor_id: userId,
    action: "ai.proposal.suggested",
    description: `제안서 AI 개선 제안이 생성되었습니다. (${parsed.suggestions.length}개 섹션)`,
    metadata: { model: DEFAULT_MODEL },
  });

  return { suggestion: parsed, id: saved.id };
}

// ============================================================
// 4. 메시지 템플릿 생성
// ============================================================
export async function generateMessageTemplate(
  leadId: string,
  userId: string,
  messageType: "follow_up" | "thank_you" | "reminder" | "closing",
  channel: "email" | "kakao" | "sms" = "email"
): Promise<{ message: AIMessageTemplate; id: string }> {
  const supabase = createServiceClient();

  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("company_name, contact_name, industry, site_type, goal, budget_range, workspace_id")
    .eq("id", leadId)
    .single();

  if (leadError || !lead) {
    throw new Error("상담 정보를 찾을 수 없습니다.");
  }

  const typeLabels: Record<string, string> = {
    follow_up: "후속 연락",
    thank_you: "감사 인사",
    reminder: "견적 검토 리마인더",
    closing: "프로젝트 종료 인사",
  };

  const channelLabels: Record<string, string> = {
    email: "이메일",
    kakao: "카카오톡",
    sms: "SMS",
  };

  const completion = await openai.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [
      { role: "system", content: AI_MESSAGE_SYSTEM_PROMPT },
      {
        role: "user",
        content: `다음 고객에게 보낼 ${typeLabels[messageType]} 메시지를 ${channelLabels[channel]} 형식으로 작성해주세요.

고객사: ${lead.company_name}
담당자: ${lead.contact_name}
업종: ${lead.industry}
사이트 유형: ${lead.site_type}
${lead.goal ? `목표: ${lead.goal}` : ""}
${lead.budget_range ? `예산: ${lead.budget_range}` : ""}`,
      },
    ],
    response_format: zodResponseFormat(aiMessageTemplateSchema, "message_template"),
    temperature: 0.5,
    store: false,
  });

  const content = completion.choices[0].message.content;
  if (!content) throw new Error("AI 응답이 비어 있습니다.");

  const parsed = aiMessageTemplateSchema.parse(JSON.parse(content));

  const { data: saved, error: saveError } = await supabase
    .from("ai_message_templates")
    .insert({
      workspace_id: lead.workspace_id,
      lead_id: leadId,
      message_type: messageType,
      channel,
      subject: parsed.subject,
      body: parsed.body,
      ai_model: DEFAULT_MODEL,
      ai_prompt_tokens: completion.usage?.prompt_tokens || 0,
      ai_completion_tokens: completion.usage?.completion_tokens || 0,
      created_by: userId,
    })
    .select("id")
    .single();

  if (saveError || !saved) {
    throw new Error("메시지 템플릿 저장에 실패했습니다.");
  }

  await supabase.from("activity_logs").insert({
    workspace_id: lead.workspace_id,
    lead_id: leadId,
    actor_id: userId,
    action: "ai.message.generated",
    description: `AI ${typeLabels[messageType]} 메시지가 생성되었습니다. (${channelLabels[channel]})`,
    metadata: { model: DEFAULT_MODEL, type: messageType, channel },
  });

  return { message: parsed, id: saved.id };
}

// ============================================================
// 5. 파일/녹음 기반 상담 폼 자동완성 (File Parsing)
// ============================================================
export async function parseFileToLeadData(
  text: string
): Promise<import("./ai-prompts").AILeadParserData> {
  const { aiLeadParserSchema, AI_LEAD_PARSER_SYSTEM_PROMPT } = await import("./ai-prompts");
  
  const completion = await openai.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [
      {
        role: "system",
        content: AI_LEAD_PARSER_SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: `다음 상담 내용을 분석해서 입력 폼 데이터를 생성해주세요.\n\n${text}`,
      },
    ],
    response_format: zodResponseFormat(aiLeadParserSchema, "lead_parser"),
    temperature: 0.1,
    store: false,
  });

  const content = completion.choices[0].message.content;
  if (!content) throw new Error("AI 응답이 비어 있습니다.");

  return aiLeadParserSchema.parse(JSON.parse(content));
}
