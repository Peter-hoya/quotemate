import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * AI 견적 초안 → 실 견적 변환
 * 초안 데이터를 그대로 사용하여 견적을 생성합니다 (AI 재호출 없음).
 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }

    const { draft_id, lead_id, modified_blocks } = await request.json();

    if (!draft_id || !lead_id) {
      return NextResponse.json(
        { error: "draft_id와 lead_id가 필요합니다." },
        { status: 400 }
      );
    }

    // 초안 데이터 조회
    const { data: draft, error: draftError } = await supabase
      .from("ai_quote_drafts")
      .select("*")
      .eq("id", draft_id)
      .single();

    if (draftError || !draft) {
      return NextResponse.json(
        { error: "AI 견적 초안을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // Lead 데이터 조회 (workspace_id 필요)
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("id, workspace_id")
      .eq("id", lead_id)
      .single();

    if (leadError || !lead) {
      return NextResponse.json(
        { error: "상담 정보를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 초안의 blocks를 그대로 사용하거나, 클라이언트에서 수정된 blocks가 있으면 덮어씌움
    const blocks = Array.isArray(modified_blocks) && modified_blocks.length > 0 
      ? modified_blocks 
      : (Array.isArray(draft.blocks) ? draft.blocks : []);

    interface DraftBlock {
      unit_price: number;
      quantity: number;
      is_optional: boolean;
      category: string;
      item_name: string;
      description: string;
    }

    const totalPrice = (blocks as DraftBlock[]).reduce(
      (sum: number, b: DraftBlock) => sum + b.unit_price * b.quantity,
      0
    );
    const finalPrice = Math.round(totalPrice * 1.1); // 부가세 10%

    // Quote 저장 — 초안 데이터 그대로 사용
    const { data: quote, error: quoteError } = await supabase
      .from("quotes")
      .insert({
        workspace_id: lead.workspace_id,
        lead_id: lead.id,
        title: draft.title || "AI 생성 견적서",
        total_price: totalPrice,
        discount_amount: 0,
        tax_rate: 10,
        final_price: finalPrice,
        ai_model: draft.ai_model || "gpt-4o-mini",
        ai_prompt_tokens: draft.ai_prompt_tokens || 0,
        ai_completion_tokens: draft.ai_completion_tokens || 0,
        valid_until: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0],
        created_by: user.id,
      })
      .select()
      .single();

    if (quoteError || !quote) {
      console.error("Quote insert error:", quoteError);
      return NextResponse.json(
        { error: "견적 저장에 실패했습니다." },
        { status: 500 }
      );
    }

    // Quote Blocks 저장 — 초안의 blocks를 그대로 매핑
    const quoteBlocks = (blocks as DraftBlock[]).map((b: DraftBlock, idx: number) => ({
      quote_id: quote.id,
      category: b.category,
      item_name: b.item_name,
      description: b.description,
      unit_price: b.unit_price,
      quantity: b.quantity,
      subtotal: b.unit_price * b.quantity,
      is_optional: b.is_optional,
      sort_order: idx,
    }));

    const { error: blocksError } = await supabase
      .from("quote_blocks")
      .insert(quoteBlocks);

    if (blocksError) {
      console.error("Blocks insert error:", blocksError);
    }

    // Lead 상태 업데이트
    await supabase
      .from("leads")
      .update({ status: "quoted" })
      .eq("id", lead.id);

    // 초안 상태 업데이트 (적용 완료)
    await supabase
      .from("ai_quote_drafts")
      .update({ status: "applied" })
      .eq("id", draft_id);

    // Activity Log
    await supabase.from("activity_logs").insert({
      workspace_id: lead.workspace_id,
      lead_id: lead.id,
      quote_id: quote.id,
      actor_id: user.id,
      action: "quote.created_from_draft",
      description: `AI 견적 초안이 견적으로 적용되었습니다. (${quoteBlocks.length}개 항목, 총 ${totalPrice.toLocaleString()}원)`,
      metadata: {
        draft_id: draft_id,
        estimated_days: draft.estimated_days,
      },
    });

    return NextResponse.json({
      quote: {
        ...quote,
        blocks: quoteBlocks,
        summary: draft.summary,
        estimated_days: draft.estimated_days,
        notes: draft.notes,
      },
    });
  } catch (error: unknown) {
    console.error("Quote from draft error:", error);
    return NextResponse.json(
      { error: "견적 변환 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
