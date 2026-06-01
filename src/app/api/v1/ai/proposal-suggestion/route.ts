import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { suggestProposalImprovements } from "@/lib/openai/ai-service";

// POST: 제안서 AI 개선 제안 생성
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }

    const { proposal_id } = await request.json();
    if (!proposal_id) {
      return NextResponse.json({ error: "proposal_id가 필요합니다." }, { status: 400 });
    }

    const result = await suggestProposalImprovements(proposal_id, user.id);

    return NextResponse.json({
      suggestion: result.suggestion,
      id: result.id,
    });
  } catch (error: unknown) {
    console.error("AI proposal suggestion error:", error);

    if (error && typeof error === "object" && "status" in error) {
      const apiError = error as { status: number };
      if (apiError.status === 429) {
        return NextResponse.json(
          { error: "AI 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요." },
          { status: 429 }
        );
      }
    }

    const message = error instanceof Error ? error.message : "제안서 개선 제안 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
