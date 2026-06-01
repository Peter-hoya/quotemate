import openai, { DEFAULT_MODEL } from "./client";
import { aiQuoteDraftSchema, type AIQuoteDraft } from "@/lib/types/ai";
import { zodResponseFormat } from "openai/helpers/zod";
import { createServiceClient } from "@/lib/supabase/service";

const AI_QUOTE_DRAFT_SYSTEM_PROMPT = `당신은 웹 에이전시의 10년 차 시니어 프로젝트 매니저입니다.
고객 상담 분석 결과를 바탕으로 고객에게 제안할 견적 항목 초안(Draft)을 작성하세요.

## 작성 지침
1. 고객이 요구한 범위와 현재 상태, 그리고 추천 방향성을 바탕으로 필요한 항목을 리스트업하세요.
2. 아임웹(Imweb) 전용인지 자체 개발인지에 따라 견적 항목 구성이 달라야 합니다.
   - 아임웹: 원페이지, 서브페이지, 템플릿 세팅, 디자인 수정, 상품 등록, PG 연동비 등
   - 자체 개발: 프론트엔드, 백엔드 API, DB 설계, 배포 인프라 구성 등
3. 각 항목은 '필수(required)'와 '선택(optional)'으로 구분하세요.
4. 패키지 제안(Basic, Recommended, Premium)을 포함하여 고객이 선택하기 쉽도록 하세요.
5. 단가는 한국 원화(KRW) 기준으로 현실적으로 산정하되, 'needs_confirmation' 플래그를 통해 불확실한 금액은 표시하세요.
6. 이 초안은 확정된 견적이 아니라 기존 시스템에 항목별로 넣기 위한 초안일 뿐입니다.
`;

export async function generateQuoteDraftAdvanced(
  leadId: string,
  consultationAnalysisId: string,
  userId: string
): Promise<{ draft: AIQuoteDraft; id: string }> {
  const supabase = createServiceClient();

  // 리드 데이터 조회
  const { data: lead } = await supabase.from("leads").select("*").eq("id", leadId).single();
  
  // 상담 분석 결과 조회
  const { data: analysis } = await supabase
    .from("ai_consultation_analyses")
    .select("*")
    .eq("id", consultationAnalysisId)
    .single();

  if (!lead || !analysis) {
    throw new Error("상담 데이터 또는 분석 결과를 찾을 수 없습니다.");
  }

  const analysisJson = analysis.result_json;

  // OpenAI 호출
  const completion = await openai.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [
      {
        role: "system",
        content: AI_QUOTE_DRAFT_SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: `다음 리드 정보와 AI 상담 분석 결과를 바탕으로 견적 초안을 작성해주세요.\n\n[리드 요약]\n회사명: ${lead.company_name}\n업종: ${lead.industry}\n개발 방식: ${lead.development_type}\n\n[상담 분석 결과]\n${JSON.stringify(analysisJson, null, 2)}`,
      },
    ],
    response_format: zodResponseFormat(aiQuoteDraftSchema, "quote_draft"),
    temperature: 0.3,
    store: false,
  });

  const content = completion.choices[0].message.content;
  if (!content) throw new Error("AI 응답이 비어 있습니다.");

  const parsed = aiQuoteDraftSchema.parse(JSON.parse(content));

  // DB 저장
  const { data: saved, error: saveError } = await supabase
    .from("ai_quote_drafts")
    .insert({
      workspace_id: lead.workspace_id,
      lead_id: leadId,
      consultation_analysis_id: consultationAnalysisId,
      user_id: userId,
      result_json: parsed,
      status: "draft",
    })
    .select("id")
    .single();

  if (saveError || !saved) {
    throw new Error("견적 초안 저장에 실패했습니다.");
  }

  // 활동 로그 기록
  await supabase.from("activity_logs").insert({
    workspace_id: lead.workspace_id,
    lead_id: leadId,
    actor_id: userId,
    action: "ai.quote_draft_generated",
    description: "AI가 상담 분석 결과를 바탕으로 견적 초안을 생성했습니다.",
    metadata: { draft_id: saved.id },
  });

  return { draft: parsed, id: saved.id };
}
