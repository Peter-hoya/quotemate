import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, ChevronRight, FileBarChart2 } from "lucide-react";

export default async function ProposalsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let proposals: any[] = [];

  if (user) {
    const { data: membership } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (membership) {
      // 먼저 기본 필드만 조회 (status 컬럼은 스키마에 없음)
      const { data, error } = await supabase
        .from("proposals")
        .select("id, title, cover_title, cover_subtitle, created_at, quote_id")
        .eq("workspace_id", membership.workspace_id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("제안서 목록 조회 오류:", error.message);
      } else {
        // 각 제안서에 연결된 견적/상담 정보 조회
        const proposalsWithDetails = await Promise.all(
          (data || []).map(async (p) => {
            if (p.quote_id) {
              const { data: quoteData } = await supabase
                .from("quotes")
                .select("lead_id, leads(company_name, contact_name)")
                .eq("id", p.quote_id)
                .single();
              
              const leadData = quoteData?.leads;
              const lead = Array.isArray(leadData) ? leadData[0] : leadData;
              return { ...p, company_name: lead?.company_name, contact_name: lead?.contact_name };
            }
            return p;
          })
        );
        proposals = proposalsWithDetails;
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">제안서 관리</h1>
          <p className="mt-1 text-[14px] text-[var(--tds-grey-500)]">
            작성된 제안서 {proposals.length}건
          </p>
        </div>
      </div>

      {proposals.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <FileBarChart2 className="h-12 w-12 text-[var(--tds-grey-300)]" />
          <p className="mt-3 text-[14px] text-[var(--tds-grey-700)]">아직 제안서가 없어요</p>
          <p className="mt-1 text-[13px] text-[var(--tds-grey-500)]">
            상담 상세의 &quot;AI 제안서&quot; 탭에서 제안서를 생성할 수 있어요
          </p>
          <Link href="/dashboard/leads" className="mt-4">
            <Button
              variant="outline"
              className="rounded-[12px] border-none bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)] text-[14px] font-semibold"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              상담 목록으로 이동
            </Button>
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {proposals.map((p) => {
            return (
              <Link key={p.id} href={`/dashboard/proposals/${p.id}`} className="block">
                <Card className="shadow-[var(--shadow-subtle)] border-none hover:shadow-[var(--shadow-standard)] transition-shadow duration-[var(--motion-fast)] cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[15px] font-semibold text-[var(--tds-grey-900)] truncate">
                          {p.cover_subtitle || p.cover_title || p.title}
                        </p>
                        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium shrink-0 bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)]">
                          제안서
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[13px] text-[var(--tds-grey-500)]">
                        {p.company_name && (
                          <>
                            <span>{p.company_name}</span>
                            <span>·</span>
                          </>
                        )}
                        {p.contact_name && (
                          <>
                            <span>{p.contact_name}</span>
                            <span>·</span>
                          </>
                        )}
                        <span>{new Date(p.created_at).toLocaleDateString("ko-KR")}</span>
                        {p.cover_title && p.cover_subtitle && (
                          <>
                            <span>·</span>
                            <span className="text-[var(--tds-grey-400)]">{p.cover_title}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-[var(--tds-grey-400)] shrink-0" />
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
