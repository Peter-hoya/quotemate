import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateMessageTemplate } from "@/lib/openai/ai-service";

// POST: AI 메시지 템플릿 생성
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }

    const { lead_id, message_type, channel } = await request.json();

    if (!lead_id) {
      return NextResponse.json({ error: "lead_id가 필요합니다." }, { status: 400 });
    }

    if (!message_type || !["follow_up", "thank_you", "reminder", "closing"].includes(message_type)) {
      return NextResponse.json({ error: "올바른 메시지 유형을 선택해주세요." }, { status: 400 });
    }

    const validChannel = channel && ["email", "kakao", "sms"].includes(channel) ? channel : "email";

    const result = await generateMessageTemplate(lead_id, user.id, message_type, validChannel);

    return NextResponse.json({
      message: result.message,
      id: result.id,
    });
  } catch (error: unknown) {
    console.error("AI message error:", error);

    if (error && typeof error === "object" && "status" in error) {
      const apiError = error as { status: number };
      if (apiError.status === 429) {
        return NextResponse.json(
          { error: "AI 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요." },
          { status: 429 }
        );
      }
    }

    const message = error instanceof Error ? error.message : "메시지 생성 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
