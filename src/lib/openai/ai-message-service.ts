import openai, { DEFAULT_MODEL } from "./client";
import { aiClientMessageSchema, type AIClientMessage } from "@/lib/types/ai";
import { zodResponseFormat } from "openai/helpers/zod";
import { createServiceClient } from "@/lib/supabase/service";

const AI_MESSAGE_SYSTEM_PROMPT = `당신은 탑티어 웹 에이전시의 커뮤니케이션 전문가입니다.
고객에게 발송할 제안서/견적서 안내 메시지를 작성하세요.

## 작성 규칙
1. 고객의 예산 우려, 일정 우려 등 분석된 리스크가 있다면, 이를 불식시키는 부드러운 멘트를 포함하세요.
2. 재촉하지 말고, 고객이 다음 행동(예: 링크 클릭, 회신)을 자연스럽게 할 수 있도록 안내하세요.
3. 요청된 채널(카카오톡, 이메일, 문자 등)과 어조(정중, 친근 등)에 맞춰 길이를 조절하세요.
   - 카카오톡/문자: 이메일보다 짧고 직관적으로.
   - 이메일: 제목(subject)을 반드시 제공하고, 본문은 인사말-본론-맺음말로 구성.
4. 이모지는 너무 과하지 않게 적절히 사용하세요 (금융/B2B 성격의 고객이면 최소화).
`;

export async function generateClientMessage(
  leadId: string,
  analysisId: string | null,
  channel: string,
  tone: string,
  userId: string
): Promise<{ message: AIClientMessage; id: string }> {
  const supabase = createServiceClient();

  // 리드 및 분석 데이터 조회
  const { data: lead } = await supabase.from("leads").select("*").eq("id", leadId).single();
  let analysisText = "분석 결과 없음";
  
  if (analysisId) {
    const { data: analysis } = await supabase
      .from("ai_consultation_analyses")
      .select("*")
      .eq("id", analysisId)
      .single();
    if (analysis) {
      analysisText = JSON.stringify(analysis.result_json, null, 2);
    }
  }

  if (!lead) {
    throw new Error("리드 정보를 찾을 수 없습니다.");
  }

  // OpenAI 호출
  const completion = await openai.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [
      {
        role: "system",
        content: AI_MESSAGE_SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: `다음 리드 정보와 분석 결과를 바탕으로 고객에게 보낼 제안서 발송 메시지를 작성해주세요.\n\n[채널]: ${channel}\n[어조]: ${tone}\n\n[고객사]: ${lead.company_name}\n[분석 결과 요약]:\n${analysisText}`,
      },
    ],
    response_format: zodResponseFormat(aiClientMessageSchema, "client_message"),
    temperature: 0.5, // 창의성 약간 부여
    store: false,
  });

  const content = completion.choices[0].message.content;
  if (!content) throw new Error("AI 응답이 비어 있습니다.");

  const parsed = aiClientMessageSchema.parse(JSON.parse(content));

  // DB 저장
  const { data: saved, error: saveError } = await supabase
    .from("ai_client_messages")
    .insert({
      workspace_id: lead.workspace_id,
      lead_id: leadId,
      user_id: userId,
      channel,
      tone,
      subject: parsed.subject,
      content: parsed.content,
      status: "draft",
    })
    .select("id")
    .single();

  if (saveError || !saved) {
    throw new Error("메시지 저장에 실패했습니다.");
  }

  // 활동 로그 기록
  await supabase.from("activity_logs").insert({
    workspace_id: lead.workspace_id,
    lead_id: leadId,
    actor_id: userId,
    action: "ai.client_message_generated",
    description: `AI가 ${channel} 채널용 발송 메시지를 생성했습니다.`,
    metadata: { message_id: saved.id },
  });

  return { message: parsed, id: saved.id };
}

// 팔로업 메시지 생성 (추가 기능)
const AI_FOLLOWUP_SYSTEM_PROMPT = `당신은 탑티어 웹 에이전시의 커뮤니케이션 전문가입니다.
견적서 발송 후 특정 상황에 놓인 고객에게 보낼 팔로업(Follow-up) 메시지를 작성하세요.

## 작성 규칙
1. 재촉하지 말고, 부담을 낮추세요.
2. 예산 고민이면 범위 축소안을, 일정 고민이면 단계별 오픈을, 자료 준비 지연이면 체크리스트를 제안하세요.
3. 고객에게 선택지를 주는 방식으로 끝맺으세요.
`;

export async function generateFollowupMessage(
  leadId: string,
  scenario: string,
  followupDay: number,
  userId: string
): Promise<{ message: AIClientMessage; id: string }> {
  const supabase = createServiceClient();

  const { data: lead } = await supabase.from("leads").select("*").eq("id", leadId).single();
  
  if (!lead) {
    throw new Error("리드 정보를 찾을 수 없습니다.");
  }

  // OpenAI 호출
  const completion = await openai.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [
      {
        role: "system",
        content: AI_FOLLOWUP_SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: `고객사: ${lead.company_name}\n발송 후 경과일: ${followupDay}일\n상황(시나리오): ${scenario}\n\n위 상황에 맞는 팔로업 메시지를 작성해주세요. 채널은 이메일 또는 카카오톡 공용으로 쓸 수 있게 작성하세요.`,
      },
    ],
    response_format: zodResponseFormat(aiClientMessageSchema, "followup_message"),
    temperature: 0.5,
    store: false,
  });

  const content = completion.choices[0].message.content;
  if (!content) throw new Error("AI 응답이 비어 있습니다.");

  const parsed = aiClientMessageSchema.parse(JSON.parse(content));

  // DB 저장
  const { data: saved, error: saveError } = await supabase
    .from("ai_followup_suggestions")
    .insert({
      workspace_id: lead.workspace_id,
      lead_id: leadId,
      user_id: userId,
      scenario,
      followup_day: followupDay,
      content: parsed.content,
      status: "draft",
    })
    .select("id")
    .single();

  if (saveError || !saved) {
    throw new Error("팔로업 메시지 저장에 실패했습니다.");
  }

  // 활동 로그 기록
  await supabase.from("activity_logs").insert({
    workspace_id: lead.workspace_id,
    lead_id: leadId,
    actor_id: userId,
    action: "ai.followup_message_generated",
    description: `AI가 ${scenario} 상황의 팔로업 메시지를 생성했습니다.`,
    metadata: { followup_id: saved.id },
  });

  return { message: parsed, id: saved.id };
}
