import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  // 인증
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  const { ids } = await request.json();
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "삭제할 견적 ID가 필요합니다." }, { status: 400 });
  }

  const serviceClient = createServiceClient();

  // 사용자 워크스페이스 확인
  const { data: memberships } = await serviceClient
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id);

  if (!memberships || memberships.length === 0) {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  const myWorkspaceIds = memberships.map((m) => m.workspace_id);

  // 견적들이 모두 사용자 워크스페이스에 속하는지 확인
  const { data: quotes } = await serviceClient
    .from("quotes")
    .select("id, workspace_id")
    .in("id", ids);

  if (!quotes || quotes.length === 0) {
    return NextResponse.json({ error: "견적을 찾을 수 없습니다." }, { status: 404 });
  }

  const unauthorized = quotes.filter((q) => !myWorkspaceIds.includes(q.workspace_id));
  if (unauthorized.length > 0) {
    return NextResponse.json({ error: "일부 견적에 대한 권한이 없습니다." }, { status: 403 });
  }

  const validIds = quotes.map((q) => q.id);

  // Service client로 삭제 (RLS 우회)
  const { error: deleteErr } = await serviceClient
    .from("quotes")
    .delete()
    .in("id", validIds);

  if (deleteErr) {
    console.error("일괄 삭제 오류:", deleteErr);
    return NextResponse.json({ error: "견적 삭제 중 오류가 발생했습니다." }, { status: 500 });
  }

  return NextResponse.json({ success: true, deleted: validIds.length });
}
