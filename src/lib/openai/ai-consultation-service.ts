import openai, { DEFAULT_MODEL } from "./client";
import { buildSafePromptContext } from "./pii-mask";
import { aiConsultationAnalysisSchema, type AIConsultationAnalysis } from "@/lib/types/ai";
import { zodResponseFormat } from "openai/helpers/zod";
import { createServiceClient } from "@/lib/supabase/service";

const AI_CONSULTATION_SYSTEM_PROMPT = `당신은 웹 에이전시의 10년 차 시니어 프로젝트 매니저이자 기획자입니다.
주어진 상담(리드) 데이터를 분석하여, 프로젝트를 성공적으로 이끌기 위한 심층 분석 결과를 JSON으로 반환하세요.

## 분석 지침
1. 고객의 핵심 비즈니스 목표와 현재 상태를 파악하세요.
2. 예산과 일정에 대한 신호를 포착하세요. 명시적이지 않더라도 대화의 뉘앙스로 추정하고 근거를 작성하세요.
3. 아임웹(Imweb) 전용 프로젝트인지, 자체 개발 프로젝트인지에 따라 위험 요소와 누락 질문의 방향성을 다르게 하세요.
   - 아임웹 전용: 계정 권한, 요금제, PG 연동, 템플릿 제약에 관한 리스크 점검.
   - 자체 개발: 요구 기능의 기술적 난이도, 기획 완성도, 인프라 점검.
4. 확실하지 않은 정보(예상만 되는 부분)는 반드시 'missing_questions'에 질문으로 추가하세요.
5. 절대로 사실을 지어내지 마세요.
`;

export async function analyzeConsultationAdvanced(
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

  const features = lead.lead_requirements?.[0]?.features || [];
  
  // 보안 및 PII 마스킹 처리된 컨텍스트 생성 (기존 함수 재사용)
  const safeContext = buildSafePromptContext({ ...lead, features });
  
  // 개발 방식에 따른 추가 컨텍스트 주입
  const devContext = lead.development_type === 'imweb'
    ? `[아임웹 전용 프로젝트]\n아임웹 계정: ${lead.imweb_account}\n이용 요금제: ${lead.imweb_plan}\n디자인 방식: ${lead.design_type}\nPG 연동 여부: ${lead.pg_integration}`
    : `[자체 개발 프로젝트]\n요구 기능: ${features.join(", ")}`;

  // OpenAI 호출
  const completion = await openai.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [
      {
        role: "system",
        content: AI_CONSULTATION_SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: `다음 상담 내용을 분석해주세요.\n\n${safeContext}\n\n${devContext}`,
      },
    ],
    response_format: zodResponseFormat(aiConsultationAnalysisSchema, "consultation_analysis"),
    temperature: 0.3,
    store: false,
  });

  const content = completion.choices[0].message.content;
  if (!content) throw new Error("AI 응답이 비어 있습니다.");

  const parsed = aiConsultationAnalysisSchema.parse(JSON.parse(content));

  // 신규 구조로 DB 저장
  const { data: saved, error: saveError } = await supabase
    .from("ai_consultation_analyses")
    .insert({
      workspace_id: lead.workspace_id,
      lead_id: leadId,
      user_id: userId,
      raw_input: { safeContext, devContext },
      result_json: parsed,
      summary: parsed.summary_for_user,
      missing_questions: parsed.missing_questions,
      risk_signals: parsed.risk_signals,
      ai_model: DEFAULT_MODEL,
    })
    .select("id")
    .single();

  if (saveError || !saved) {
    throw new Error("분석 결과 저장에 실패했습니다.");
  }

  // 활동 로그 기록 (어댑터 형식으로 호출)
  await supabase.from("activity_logs").insert({
    workspace_id: lead.workspace_id,
    lead_id: leadId,
    actor_id: userId,
    action: "ai.consultation_analyzed",
    description: "AI가 상담 상세 내용을 분석했습니다.",
    metadata: { analysis_id: saved.id },
  });

  return { analysis: parsed, id: saved.id };
}
