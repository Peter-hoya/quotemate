import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { leadSchema } from "@/lib/schemas/lead";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    // 인증 확인
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 }
      );
    }

    // 요청 바디 파싱 + 유효성 검사
    const body = await request.json();
    const result = leadSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "입력값이 올바르지 않습니다.", details: result.error.flatten() },
        { status: 400 }
      );
    }

    const data = result.data;

    // 사용자의 워크스페이스 조회
    const { data: membership, error: wsError } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (wsError || !membership) {
      return NextResponse.json(
        { error: "워크스페이스를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // Lead 저장
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .insert({
        workspace_id: membership.workspace_id,
        company_name: data.company_name,
        contact_name: data.contact_name,
        phone: data.phone || null,
        email: data.email || null,
        source: data.source,
        industry: data.industry,
        site_type: data.site_type,
        goal: data.goal || null,
        budget_range: data.budget_range || null,
        deadline: data.deadline || null,
        page_count: data.page_count || null,
        content_readiness: data.content_readiness,
        maintenance_scope: data.maintenance_scope || null,
        brief_raw: data.brief_raw || null,
        status: "new",
        assigned_to: user.id,
      })
      .select()
      .single();

    if (leadError) {
      console.error("Lead insert error:", leadError);
      return NextResponse.json(
        { error: "상담 저장에 실패했습니다." },
        { status: 500 }
      );
    }

    // Lead Requirements 저장 (기능 목록)
    if (data.features && data.features.length > 0) {
      const { error: reqError } = await supabase
        .from("lead_requirements")
        .insert({
          lead_id: lead.id,
          features: data.features,
        });

      if (reqError) {
        console.error("Requirements insert error:", reqError);
      }
    }

    // Activity Log 기록
    await supabase.from("activity_logs").insert({
      workspace_id: membership.workspace_id,
      lead_id: lead.id,
      actor_id: user.id,
      action: "lead.created",
      description: `${data.company_name} 상담이 접수되었습니다.`,
    });

    return NextResponse.json({ lead }, { status: 201 });
  } catch (error) {
    console.error("Lead API error:", error);
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

// 상담 목록 조회
export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
    }

    const { data: membership } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (!membership) {
      return NextResponse.json({ error: "워크스페이스를 찾을 수 없습니다." }, { status: 404 });
    }

    const { data: leads, error } = await supabase
      .from("leads")
      .select("*, lead_requirements(*)")
      .eq("workspace_id", membership.workspace_id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: "조회 실패" }, { status: 500 });
    }

    return NextResponse.json({ leads });
  } catch (error) {
    console.error("Leads GET error:", error);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
