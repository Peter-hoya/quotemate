import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import openai, { DEFAULT_MODEL } from "@/lib/openai/client";
import { buildSafePromptContext, getBudgetConstraintHint, getBudgetMaxWon } from "@/lib/openai/pii-mask";
import {
  SYSTEM_PROMPT,
  INDUSTRY_CONTEXT,
  quoteResultSchema,
  type QuoteResult,
} from "@/lib/openai/prompts";
import { zodResponseFormat } from "openai/helpers/zod";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    // 인증 확인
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

    // Lead 데이터 조회
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("*, lead_requirements(*)")
      .eq("id", lead_id)
      .single();

    if (leadError || !lead) {
      return NextResponse.json({ error: "상담 정보를 찾을 수 없습니다." }, { status: 404 });
    }

    // 기능 목록 추출
    const features =
      lead.lead_requirements && lead.lead_requirements.length > 0
        ? lead.lead_requirements[0].features || []
        : [];

    // PII 마스킹된 컨텍스트 생성
    const safeContext = buildSafePromptContext({
      ...lead,
      features,
    });

    // 업종별 추가 컨텍스트
    const industryHint =
      INDUSTRY_CONTEXT[lead.industry] || INDUSTRY_CONTEXT.other;

    // 예산 제약 힌트 추가
    const budgetHint = getBudgetConstraintHint(lead.budget_range);
    const budgetMaxWon = getBudgetMaxWon(lead.budget_range);

    // OpenAI Structured Output 호출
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
    if (!content) {
      return NextResponse.json(
        { error: "AI 응답이 비어 있습니다." },
        { status: 500 }
      );
    }

    let parsed: QuoteResult;
    try {
      parsed = quoteResultSchema.parse(JSON.parse(content));
    } catch {
      console.error("AI response parse error:", content);
      return NextResponse.json(
        { error: "AI 응답 파싱에 실패했습니다." },
        { status: 500 }
      );
    }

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
          `[Budget Override] AI가 예산을 초과했습니다. 필수 합계: ${requiredTotal.toLocaleString()}원, 예산 상한: ${budgetMaxWon.toLocaleString()}원. 비례 축소 적용.`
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

    // 가격 계산
    const totalPrice = parsed.blocks.reduce(
      (sum, b) => sum + b.unit_price * b.quantity,
      0
    );
    const finalPrice = Math.round(totalPrice * 1.1); // 부가세 10%

    // Quote 저장
    const { data: quote, error: quoteError } = await supabase
      .from("quotes")
      .insert({
        workspace_id: lead.workspace_id,
        lead_id: lead.id,
        title: parsed.title,
        total_price: totalPrice,
        discount_amount: 0,
        tax_rate: 10,
        final_price: finalPrice,
        ai_model: DEFAULT_MODEL,
        ai_prompt_tokens: completion.usage?.prompt_tokens || 0,
        ai_completion_tokens: completion.usage?.completion_tokens || 0,
        valid_until: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0], // 14일 유효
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

    // Quote Blocks 저장
    const blocks = parsed.blocks.map((b, idx) => ({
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
      .insert(blocks);

    if (blocksError) {
      console.error("Blocks insert error:", blocksError);
    }

    // Lead 상태 업데이트
    await supabase
      .from("leads")
      .update({ status: "quoted" })
      .eq("id", lead.id);

    // Activity Log
    await supabase.from("activity_logs").insert({
      workspace_id: lead.workspace_id,
      lead_id: lead.id,
      quote_id: quote.id,
      actor_id: user.id,
      action: "quote.generated",
      description: `AI 견적이 생성되었습니다. (${parsed.blocks.length}개 항목, 총 ${totalPrice.toLocaleString()}원)`,
      metadata: {
        model: DEFAULT_MODEL,
        estimated_days: parsed.estimated_days,
      },
    });

    return NextResponse.json({
      quote: {
        ...quote,
        blocks,
        summary: parsed.summary,
        estimated_days: parsed.estimated_days,
        notes: parsed.notes,
      },
    });
  } catch (error: unknown) {
    console.error("Quote generation error:", error);

    // OpenAI 에러 핸들링
    if (error && typeof error === "object" && "status" in error) {
      const apiError = error as { status: number; message?: string };
      if (apiError.status === 429) {
        return NextResponse.json(
          { error: "AI 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요." },
          { status: 429 }
        );
      }
    }

    return NextResponse.json(
      { error: "견적 생성 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
