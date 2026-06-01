import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, ChevronRight } from "lucide-react";

const statusMap: Record<string, { label: string; className: string }> = {
  new: { label: "신규", className: "badge-weak-blue" },
  in_progress: { label: "진행중", className: "badge-weak-orange" },
  quoted: { label: "견적완료", className: "badge-weak-green" },
  won: { label: "수주", className: "badge-weak-green" },
  lost: { label: "실패", className: "badge-weak-red" },
  archived: { label: "보관", className: "badge-weak-elephant" },
};

const industryMap: Record<string, string> = {
  hospital: "병원·의원",
  academy: "학원·교육",
  legal: "법무·세무",
  manufacturing: "제조·B2B",
  local_shop: "로컬 매장",
  restaurant: "음식점·카페",
  beauty: "뷰티·헬스",
  ecommerce: "쇼핑몰",
  startup: "스타트업·IT",
  other: "기타",
};

export default async function LeadsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let leads: Array<{
    id: string;
    company_name: string;
    contact_name: string;
    industry: string;
    site_type: string;
    status: string;
    source: string;
    created_at: string;
  }> = [];

  let groupedLeads: Array<{ companyName: string; leads: typeof leads }> = [];

  if (user) {
    const { data: membership } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (membership) {
      const { data } = await supabase
        .from("leads")
        .select("*")
        .eq("workspace_id", membership.workspace_id)
        .order("created_at", { ascending: false });

      leads = data || [];
      
      if (leads.length > 0) {
        const groupMap = leads.reduce((acc, lead) => {
          const name = lead.company_name || "미상";
          if (!acc[name]) acc[name] = [];
          acc[name].push(lead);
          return acc;
        }, {} as Record<string, typeof leads>);

        groupedLeads = Object.entries(groupMap)
          .map(([companyName, companyLeads]) => ({ companyName, leads: companyLeads }))
          .sort((a, b) => {
            const timeA = new Date(a.leads[0].created_at).getTime();
            const timeB = new Date(b.leads[0].created_at).getTime();
            return timeB - timeA;
          });
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">상담 관리 및 견적 생성</h1>
          <p className="mt-1 text-[14px] text-[var(--tds-grey-500)]">
            접수된 상담 {leads.length}건
          </p>
        </div>
        <Link href="/dashboard/leads/new">
          <Button className="h-[40px] rounded-[12px] bg-[var(--tds-blue-500)] text-[14px] font-semibold text-white hover:bg-[var(--tds-blue-600)]">
            <Plus className="mr-1.5 h-4 w-4" />
            새 상담
          </Button>
        </Link>
      </div>

      {leads.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-[14px] text-[var(--tds-grey-700)]">아직 상담이 없어요</p>
          <p className="mt-1 text-[13px] text-[var(--tds-grey-500)]">첫 상담을 입력해보세요</p>
          <Link href="/dashboard/leads/new" className="mt-4">
            <Button
              variant="outline"
              className="rounded-[12px] border-none bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)] text-[14px] font-semibold hover:bg-[rgba(100,168,255,0.25)]"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              새 상담 시작하기
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedLeads.map((group) => (
            <div key={group.companyName} className="space-y-3">
              <div className="flex items-center gap-2 pl-1">
                <h2 className="text-[16px] font-bold text-[var(--tds-grey-900)]">
                  {group.companyName}
                </h2>
                <Badge variant="secondary" className="bg-[var(--tds-grey-100)] text-[var(--tds-grey-600)] font-semibold text-[11px] px-2 py-0 border-none">
                  {group.leads.length}건
                </Badge>
              </div>
              <div className="space-y-3 pl-3 border-l-2 border-[var(--tds-grey-100)]">
                {group.leads.map((lead) => {
                  const st = statusMap[lead.status] || statusMap.new;
                  return (
                    <Link key={lead.id} href={`/dashboard/leads/${lead.id}`} className="block">
                      <Card
                        className="shadow-[var(--shadow-subtle)] border-none hover:shadow-[var(--shadow-standard)] transition-shadow duration-[var(--motion-fast)] cursor-pointer bg-white"
                      >
                      <CardContent className="flex items-center gap-4 p-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-[15px] font-semibold text-[var(--tds-grey-900)] truncate">
                              {lead.contact_name} <span className="text-[var(--tds-grey-500)] font-normal text-[13px]">({lead.company_name})</span>
                            </p>
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${st.className}`}>
                              {st.label}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[13px] text-[var(--tds-grey-500)]">
                            <span>{industryMap[lead.industry] || lead.industry}</span>
                            <span>·</span>
                            <span>{new Date(lead.created_at).toLocaleDateString("ko-KR")}</span>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5 text-[var(--tds-grey-400)]" />
                      </CardContent>
                    </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
