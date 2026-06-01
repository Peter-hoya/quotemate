import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // 인증
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  const body = await request.json();
  const serviceClient = createServiceClient();

  // 견적 존재 + 권한 확인
  const { data: quote, error: fetchErr } = await serviceClient
    .from("quotes")
    .select("id, workspace_id")
    .eq("id", id)
    .single();

  if (fetchErr || !quote) {
    return NextResponse.json({ error: "견적을 찾을 수 없습니다." }, { status: 404 });
  }

  const { data: membership } = await serviceClient
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .eq("workspace_id", quote.workspace_id)
    .single();

  if (!membership) {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  // 블록 업데이트
  if (body.blocks && Array.isArray(body.blocks)) {
    // 1. 현재 DB에 있는 해당 견적의 모든 블록 조회
    const { data: existingBlocks } = await serviceClient
      .from("quote_blocks")
      .select("id")
      .eq("quote_id", id);
      
    const existingIds = (existingBlocks || []).map((b: { id: string }) => b.id);
    const incomingIds = body.blocks.filter((b: { id: string }) => !b.id.startsWith("new-")).map((b: { id: string }) => b.id);
    
    // 2. 삭제할 블록 식별 및 삭제
    const toDelete = existingIds.filter(id => !incomingIds.includes(id));
    if (toDelete.length > 0) {
      await serviceClient.from("quote_blocks").delete().in("id", toDelete);
    }

    // 3. 삽입 및 업데이트
    for (const block of body.blocks) {
      const subtotal = (block.unit_price || 0) * (block.quantity || 1);
      
      if (block.id.startsWith("new-")) {
        // 새 항목 삽입 (id 자동 생성됨)
        await serviceClient.from("quote_blocks").insert({
          quote_id: id,
          category: block.category || "기타",
          item_name: block.item_name,
          description: block.description,
          unit_price: block.unit_price,
          quantity: block.quantity,
          subtotal,
          is_optional: Boolean(block.is_optional),
          sort_order: Number(block.sort_order || 0)
        });
      } else {
        // 기존 항목 업데이트
        await serviceClient
          .from("quote_blocks")
          .update({
            item_name: block.item_name,
            description: block.description,
            unit_price: block.unit_price,
            quantity: block.quantity,
            subtotal,
            is_optional: block.is_optional,
          })
          .eq("id", block.id)
          .eq("quote_id", id);
      }
    }

    // 가격 재계산
    const { data: allBlocks } = await serviceClient
      .from("quote_blocks")
      .select("subtotal, is_optional")
      .eq("quote_id", id);

    const requiredTotal = (allBlocks || [])
      .filter((b) => !b.is_optional)
      .reduce((sum, b) => sum + b.subtotal, 0);

    const taxRate = body.tax_rate ?? 10;
    const discountAmount = body.discount_amount ?? 0;
    const taxAmount = Math.round(requiredTotal * (taxRate / 100));
    const finalPrice = requiredTotal + taxAmount - discountAmount;

    await serviceClient
      .from("quotes")
      .update({
        total_price: requiredTotal,
        final_price: finalPrice,
        tax_rate: taxRate,
        discount_amount: discountAmount,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);
  }

  // 타이틀 등 기본 필드
  if (body.title || body.valid_until) {
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.title) updates.title = body.title;
    if (body.valid_until) updates.valid_until = body.valid_until;
    await serviceClient.from("quotes").update(updates).eq("id", id);
  }

  // 최신 데이터 반환
  const { data: updated } = await serviceClient
    .from("quotes")
    .select("*, quote_blocks(*)")
    .eq("id", id)
    .single();

  return NextResponse.json({ quote: updated });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // 인증
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  const serviceClient = createServiceClient();

  // 견적 존재 + 권한 확인
  const { data: quote, error: fetchErr } = await serviceClient
    .from("quotes")
    .select("id, workspace_id")
    .eq("id", id)
    .single();

  if (fetchErr || !quote) {
    return NextResponse.json({ error: "견적을 찾을 수 없습니다." }, { status: 404 });
  }

  const { data: membership } = await serviceClient
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .eq("workspace_id", quote.workspace_id)
    .single();

  if (!membership) {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  // Service client로 삭제 (RLS 우회)
  const { error: deleteErr } = await serviceClient
    .from("quotes")
    .delete()
    .eq("id", id);

  if (deleteErr) {
    console.error("견적 삭제 오류:", deleteErr);
    return NextResponse.json({ error: "견적 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
