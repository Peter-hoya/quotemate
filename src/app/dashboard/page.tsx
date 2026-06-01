import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  MessageSquarePlus,
  FileText,
  FileBarChart2,
  Eye,
  CalendarCheck,
  ClipboardCheck,
  Plus,
  Inbox,
} from "lucide-react";
import Link from "next/link";

const statusMap: Record<string, { label: string; className: string }> = {
  draft: { label: "초안", className: "badge-weak-elephant" },
  sent: { label: "발송됨", className: "badge-weak-blue" },
  viewed: { label: "열람됨", className: "badge-weak-green" },
  expired: { label: "만료", className: "badge-weak-red" },
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let totalLeads = 0;
  let thisWeekLeads = 0;
  let totalQuotes = 0;
  let viewedQuotes = 0;
  let totalProposals = 0;
  let activeContracts = 0;
  let recentQuotes: any[] = [];
  let recentContracts: any[] = [];

  if (user) {
    const { data: membership } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (membership) {
      const workspaceId = membership.workspace_id;

      // 1. 총 상담 건수
      const { count: totalLeadsCount } = await supabase
        .from("leads")
        .select("*", { count: "exact", head: true })
        .eq("workspace_id", workspaceId);
      totalLeads = totalLeadsCount || 0;

      // 2. 이번 주 상담 건수
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      const { count: thisWeekLeadsCount } = await supabase
        .from("leads")
        .select("*", { count: "exact", head: true })
        .eq("workspace_id", workspaceId)
        .gte("created_at", oneWeekAgo.toISOString());
      thisWeekLeads = thisWeekLeadsCount || 0;

      // 3. 발송 견적 (총 견적)
      const { count: totalQuotesCount } = await supabase
        .from("quotes")
        .select("*", { count: "exact", head: true })
        .eq("workspace_id", workspaceId);
      totalQuotes = totalQuotesCount || 0;

      // 4. 견적 열람수 (열람률 계산용)
      const { count: viewedQuotesCount } = await supabase
        .from("quotes")
        .select("*", { count: "exact", head: true })
        .eq("workspace_id", workspaceId)
        .eq("status", "viewed");
      viewedQuotes = viewedQuotesCount || 0;

      // 5. 총 제안서
      const { count: totalProposalsCount } = await supabase
        .from("proposals")
        .select("*", { count: "exact", head: true })
        .eq("workspace_id", workspaceId);
      totalProposals = totalProposalsCount || 0;

      // 6. 진행 중 계약 (작성중 + 발송됨)
      const { count: activeContractsCount } = await supabase
        .from("contracts")
        .select("*", { count: "exact", head: true })
        .eq("workspace_id", workspaceId)
        .in("status", ["draft", "sent"]);
      activeContracts = activeContractsCount || 0;

      // 최근 견적 목록
      const { data: quotesData } = await supabase
        .from("quotes")
        .select(`
          id,
          title,
          final_price,
          status,
          created_at,
          leads ( company_name )
        `)
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: false })
        .limit(5);
      recentQuotes = quotesData || [];

      // 최근 계약서 목록
      const { data: contractsData } = await supabase
        .from("contracts")
        .select(`id, title, client_company, contract_amount, status, created_at`)
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: false })
        .limit(3);
      recentContracts = contractsData || [];
    }
  }

  const viewRate = totalQuotes > 0 ? Math.round((viewedQuotes / totalQuotes) * 100) : 0;

  const kpiCards = [
    {
      title: "총 상담 건수",
      value: totalLeads.toString(),
      icon: Inbox,
      color: "var(--tds-purple-500)",
      bgColor: "rgba(162, 52, 199, 0.15)",
    },
    {
      title: "이번 주 신규 상담",
      value: thisWeekLeads.toString(),
      icon: MessageSquarePlus,
      color: "var(--tds-blue-500)",
      bgColor: "var(--tds-blue-50)",
    },
    {
      title: "총 견적 생성",
      value: totalQuotes.toString(),
      icon: FileText,
      color: "var(--tds-green-500)",
      bgColor: "rgba(34, 197, 94, 0.15)",
    },
    {
      title: "견적 열람률",
      value: `${viewRate}%`,
      icon: Eye,
      color: "var(--tds-orange-500)",
      bgColor: "rgba(254, 152, 0, 0.15)",
    },
    {
      title: "총 제안서",
      value: totalProposals.toString(),
      icon: FileBarChart2,
      color: "#a234c7",
      bgColor: "rgba(162, 52, 199, 0.10)",
    },
    {
      title: "진행 중 계약",
      value: activeContracts.toString(),
      icon: ClipboardCheck,
      color: "var(--tds-blue-600)",
      bgColor: "rgba(49, 130, 246, 0.10)",
    },
  ];

  return (
    <div className="space-y-4 lg:space-y-5 lg:h-[calc(100vh-112px)] lg:flex lg:flex-col lg:justify-between lg:overflow-hidden">
      {/* Page Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">
            대시보드
          </h1>
          <p className="mt-0.5 text-[14px] text-[var(--tds-grey-500)]">
            오늘의 영업 현황을 한눈에 확인하세요
          </p>
        </div>
        <Link href="/dashboard/leads/new">
          <Button className="h-[40px] rounded-[12px] bg-[var(--tds-blue-500)] text-[14px] font-semibold text-white hover:bg-[var(--tds-blue-600)]">
            <Plus className="mr-1.5 h-4 w-4" />
            새 상담
          </Button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6 shrink-0">
        {kpiCards.map((kpi, i) => (
          <Card key={i} className="shadow-[var(--shadow-subtle)]">
            <CardContent className="p-3 sm:p-4 flex flex-row items-center gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]"
                style={{ backgroundColor: kpi.bgColor }}
              >
                <kpi.icon className="h-4 w-4" style={{ color: kpi.color }} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] sm:text-[12px] font-medium text-[var(--tds-grey-500)] truncate">
                  {kpi.title}
                </p>
                <p className="text-[18px] sm:text-[20px] font-bold text-[var(--tds-grey-900)] tabular-nums mt-0.5 truncate">
                  {kpi.value}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Bottom Section - Side by Side on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:flex-1 lg:min-h-0 lg:overflow-hidden">
        {/* Recent Quotes Table - 2/3 width on Desktop */}
        <Card className="shadow-[var(--shadow-standard)] lg:col-span-2 lg:flex lg:flex-col lg:min-h-0 lg:overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0">
            <CardTitle className="text-[15px] font-semibold text-[var(--tds-grey-900)]">
              최근 견적
            </CardTitle>
            <Link href="/dashboard/quotes">
              <Button variant="ghost" size="sm" className="text-[13px] text-[var(--tds-grey-600)] h-8 rounded-[8px]">
                전체보기
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="lg:flex-1 lg:overflow-hidden lg:flex lg:flex-col lg:min-h-0 pb-4">
            {recentQuotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 lg:flex-1">
                <p className="text-[14px] text-[var(--tds-grey-700)]">
                  아직 견적이 없어요
                </p>
                <p className="mt-1 text-[13px] text-[var(--tds-grey-500)]">
                  첫 상담을 입력하고 AI 견적을 생성해보세요
                </p>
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
              <div className="rounded-[12px] overflow-hidden lg:flex-1 lg:flex lg:flex-col lg:min-h-0">
                <div className="lg:flex-1 lg:overflow-y-auto min-h-0">
                  <Table>
                    <TableHeader className="bg-[var(--tds-grey-50)] sticky top-0 z-10">
                      <TableRow className="hover:bg-transparent border-b-[var(--tds-grey-200)]">
                        <TableHead className="h-9 text-[12px] sm:text-[13px] font-semibold text-[var(--tds-grey-600)] bg-[var(--tds-grey-50)]">고객사</TableHead>
                        <TableHead className="h-9 text-[12px] sm:text-[13px] font-semibold text-[var(--tds-grey-600)] bg-[var(--tds-grey-50)]">견적서명</TableHead>
                        <TableHead className="h-9 text-[12px] sm:text-[13px] font-semibold text-[var(--tds-grey-600)] bg-[var(--tds-grey-50)] text-right">금액</TableHead>
                        <TableHead className="h-9 text-[12px] sm:text-[13px] font-semibold text-[var(--tds-grey-600)] bg-[var(--tds-grey-50)] text-center">상태</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentQuotes.map((quote) => (
                        <TableRow key={quote.id} className="hover:bg-[var(--tds-grey-50)]/50 border-b-[var(--tds-grey-100)]">
                          <TableCell className="py-2 text-[13px] sm:text-[14px] font-medium text-[var(--tds-grey-900)] p-0">
                            <Link href={`/dashboard/quotes/${quote.id}`} className="block px-3 py-2 sm:px-4">
                              {quote.leads?.company_name || "-"}
                            </Link>
                          </TableCell>
                          <TableCell className="py-2 p-0">
                            <Link href={`/dashboard/quotes/${quote.id}`} className="text-[13px] sm:text-[14px] text-[var(--tds-grey-700)] hover:text-[var(--tds-blue-500)] font-medium line-clamp-1 block px-3 py-2 sm:px-4">
                              {quote.title}
                            </Link>
                          </TableCell>
                          <TableCell className="py-2 text-[13px] sm:text-[14px] font-bold text-[var(--tds-grey-900)] text-right tabular-nums p-0">
                            <Link href={`/dashboard/quotes/${quote.id}`} className="block px-3 py-2 sm:px-4">
                              {quote.final_price?.toLocaleString()}원
                            </Link>
                          </TableCell>
                          <TableCell className="py-2 text-center p-0">
                            <Link href={`/dashboard/quotes/${quote.id}`} className="block px-3 py-2 sm:px-4">
                              <Badge variant="secondary" className={`font-medium py-0.5 px-2 text-[11px] sm:text-[12px] ${statusMap[quote.status]?.className || "bg-[var(--tds-grey-100)] text-[var(--tds-grey-700)]"}`}>
                                {statusMap[quote.status]?.label || quote.status}
                              </Badge>
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Contracts List - 1/3 width on Desktop */}
        <Card className="shadow-[var(--shadow-standard)] lg:flex lg:flex-col lg:min-h-0 lg:overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0">
            <CardTitle className="text-[15px] font-semibold text-[var(--tds-grey-900)]">
              최근 계약
            </CardTitle>
            <Link href="/dashboard/contracts">
              <Button variant="ghost" size="sm" className="text-[13px] text-[var(--tds-grey-600)] h-8 rounded-[8px]">
                전체보기
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="lg:flex-1 lg:overflow-y-auto pb-4 min-h-0">
            {recentContracts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 lg:h-full">
                <p className="text-[13px] text-[var(--tds-grey-500)] text-center">
                  아직 계약이 없어요
                </p>
              </div>
            ) : (
              <div className="space-y-2 lg:h-full">
                {recentContracts.map((c: any) => (
                  <Link key={c.id} href={`/dashboard/contracts/${c.id}`}>
                    <div className="flex items-center justify-between rounded-[12px] bg-[rgba(0,23,51,0.02)] p-2.5 hover:bg-[rgba(0,23,51,0.04)] transition-colors cursor-pointer">
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] sm:text-[14px] font-semibold text-[var(--tds-grey-900)] truncate">{c.title}</p>
                        <p className="text-[11px] sm:text-[12px] text-[var(--tds-grey-500)] mt-0.5">{c.client_company} · {new Date(c.created_at).toLocaleDateString("ko-KR")}</p>
                      </div>
                      <p className="text-[13px] sm:text-[14px] font-bold text-[var(--tds-blue-500)] tabular-nums shrink-0 ml-4">
                        {c.contract_amount?.toLocaleString()}원
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
