import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, ChevronRight, ClipboardCheck } from "lucide-react";

const statusMap: Record<string, { label: string; className: string }> = {
  draft: { label: "작성중", className: "bg-[var(--tds-grey-100)] text-[var(--tds-grey-600)]" },
  sent: { label: "발송됨", className: "bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)]" },
  signed: { label: "서명완료", className: "bg-[var(--tds-green-50)] text-[var(--tds-green-500)]" },
  completed: { label: "이행완료", className: "bg-[var(--tds-green-50)] text-[var(--tds-green-600)]" },
  cancelled: { label: "취소", className: "bg-[var(--tds-red-50)] text-[var(--tds-red-500)]" },
};

export default async function ContractsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let contracts: Array<{
    id: string;
    title: string;
    contract_number: string | null;
    client_company: string;
    client_representative: string;
    contract_amount: number;
    contract_date: string;
    status: string;
    created_at: string;
    quotes: { title: string } | null;
  }> = [];

  if (user) {
    const { data: membership } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (membership) {
      const { data } = await supabase
        .from("contracts")
        .select("*, quotes(title)")
        .eq("workspace_id", membership.workspace_id)
        .order("created_at", { ascending: false });
      contracts = data || [];
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">계약서 관리</h1>
          <p className="mt-1 text-[14px] text-[var(--tds-grey-500)]">
            작성된 계약서 {contracts.length}건
          </p>
        </div>
        <Link href="/dashboard/contracts/new">
          <Button className="h-[40px] rounded-[12px] bg-[var(--tds-blue-500)] text-[14px] font-semibold text-white hover:bg-[var(--tds-blue-600)]">
            <Plus className="mr-1.5 h-4 w-4" />
            새 계약서
          </Button>
        </Link>
      </div>

      {contracts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <ClipboardCheck className="h-12 w-12 text-[var(--tds-grey-300)]" />
          <p className="mt-3 text-[14px] text-[var(--tds-grey-700)]">아직 계약서가 없어요</p>
          <p className="mt-1 text-[13px] text-[var(--tds-grey-500)]">
            첫 계약서를 작성해보세요
          </p>
          <Link href="/dashboard/contracts/new" className="mt-4">
            <Button
              variant="outline"
              className="rounded-[12px] border-none bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)] text-[14px] font-semibold"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              새 계약서 작성
            </Button>
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {contracts.map((c) => {
            const st = statusMap[c.status] || statusMap.draft;
            return (
              <Link key={c.id} href={`/dashboard/contracts/${c.id}`} className="block">
                <Card className="shadow-[var(--shadow-subtle)] border-none hover:shadow-[var(--shadow-standard)] transition-shadow duration-[var(--motion-fast)] cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[15px] font-semibold text-[var(--tds-grey-900)] truncate">
                          {c.title}
                        </p>
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium shrink-0 ${st.className}`}>
                          {st.label}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[13px] text-[var(--tds-grey-500)]">
                        <span>{c.client_company}</span>
                        <span>·</span>
                        <span>{c.client_representative}</span>
                        <span>·</span>
                        <span>{new Date(c.contract_date).toLocaleDateString("ko-KR")}</span>
                        {c.quotes?.title && (
                          <>
                            <span>·</span>
                            <span className="text-[var(--tds-blue-400)]">{c.quotes.title} 기반</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[16px] font-bold text-[var(--tds-blue-500)] tabular-nums">
                        {c.contract_amount.toLocaleString()}원
                      </p>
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
