import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateQuoteDraft } from "@/lib/openai/ai-service";

// POST: AI 견적 초안 생성
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }

    const { lead_id } = await request.json();
    if (!lead_id) {
      return NextResponse.json({ error: "lead_id가 필요합니다." }, { status: 400 });
    }

    const result = await generateQuoteDraft(lead_id, user.id);

    return NextResponse.json({
      draft: result.draft,
      id: result.id,
    });
  } catch (error: unknown) {
    console.error("AI quote draft error:", error);

    if (error && typeof error === "object" && "status" in error) {
      const apiError = error as { status: number };
      if (apiError.status === 429) {
        return NextResponse.json(
          { error: "AI 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요." },
          { status: 429 }
        );
      }
    }

    const message = error instanceof Error ? error.message : "견적 초안 생성 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// GET: 기존 초안 조회
export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const leadId = searchParams.get("lead_id");

    if (!leadId) {
      return NextResponse.json({ error: "lead_id가 필요합니다." }, { status: 400 });
    }

    const { data: drafts, error } = await supabase
      .from("ai_quote_drafts")
      .select("*")
      .eq("lead_id", leadId)
      .eq("status", "draft")
      .order("created_at", { ascending: false })
      .limit(1);

    if (error) {
      return NextResponse.json({ error: "조회 실패" }, { status: 500 });
    }

    return NextResponse.json({ draft: drafts?.[0] || null });
  } catch (error) {
    console.error("AI quote draft GET error:", error);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
