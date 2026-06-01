import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ArrowLeft,
  Sparkles,
  Phone,
  Mail,
  Building2,
  Calendar,
  FileText,
} from "lucide-react";
import { notFound } from "next/navigation";
import LeadAIAssistant from "@/components/ai/lead-ai-assistant";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AiAnalysisTab from "@/components/leads/ai-analysis-tab";
import AiQuoteDraftTab from "@/components/leads/ai-quote-draft-tab";
import AiMessageTab from "@/components/leads/ai-message-tab";
import AiProposalDraftTab from "@/components/leads/ai-proposal-draft-tab";

const statusMap: Record<string, { label: string; className: string }> = {
  new: { label: "신규", className: "bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)]" },
  in_progress: { label: "진행중", className: "bg-[var(--tds-orange-50)] text-[var(--tds-orange-500)]" },
  quoted: { label: "견적완료", className: "bg-[var(--tds-green-50)] text-[var(--tds-green-500)]" },
  won: { label: "수주", className: "bg-[var(--tds-green-50)] text-[var(--tds-green-500)]" },
  lost: { label: "실패", className: "bg-[var(--tds-red-50)] text-[var(--tds-red-500)]" },
  archived: { label: "보관", className: "bg-[var(--tds-grey-100)] text-[var(--tds-grey-600)]" },
};

const industryMap: Record<string, string> = {
  hospital: "병원·의원", academy: "학원·교육", legal: "법무·세무",
  manufacturing: "제조·B2B", local_shop: "로컬 매장", restaurant: "음식점·카페",
  beauty: "뷰티·헬스", ecommerce: "쇼핑몰", startup: "스타트업·IT", other: "기타",
};

const siteTypeMap: Record<string, string> = {
  corporate: "기업 소개", landing: "랜딩 페이지", shopping: "쇼핑몰",
  community: "커뮤니티", booking: "예약 시스템", portfolio: "포트폴리오",
  blog: "블로그", other: "기타",
};

const contentReadinessMap: Record<string, string> = {
  none: "미준비", partial: "일부 준비", full: "전체 준비",
};

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: lead, error } = await supabase
    .from("leads")
    .select("*, lead_requirements(*)")
    .eq("id", id)
    .single();

  if (error || !lead) {
    notFound();
  }

  // 연결된 견적 조회
  const { data: quotes } = await supabase
    .from("quotes")
    .select("id, title, total_price, final_price, status, created_at")
    .eq("lead_id", id)
    .order("created_at", { ascending: false });

  // AI 분석 내역 조회
  const { data: analysis } = await supabase
    .from("ai_consultation_analyses")
    .select("*")
    .eq("lead_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  // AI 견적 초안 내역 조회
  const { data: draft } = await supabase
    .from("ai_quote_drafts")
    .select("*")
    .eq("lead_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  // AI 제안서 초안 내역 조회
  const { data: proposalDraft } = await supabase
    .from("ai_proposal_drafts")
    .select("id, title, sections, status, applied_proposal_id")
    .eq("lead_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  const status = statusMap[lead.status] || statusMap.new;
  const features = lead.lead_requirements?.[0]?.features || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/leads">
            <Button variant="ghost" size="icon" className="rounded-[12px]">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">
                {lead.company_name}
              </h1>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium ${status.className}`}>
                {status.label}
              </span>
            </div>
            <p className="mt-0.5 text-[14px] text-[var(--tds-grey-500)]">
              {new Date(lead.created_at).toLocaleDateString("ko-KR", {
                year: "numeric", month: "long", day: "numeric",
              })} 접수
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LeadAIAssistant leadId={id} />
          <Link href={`/dashboard/leads/${id}/generate`}>
            <Button className="h-[40px] rounded-[12px] bg-[var(--tds-blue-500)] text-[14px] font-semibold text-white hover:bg-[var(--tds-blue-600)]">
              <Sparkles className="mr-1.5 h-4 w-4" />
              AI 견적 생성
            </Button>
          </Link>
        </div>
      </div>

      <Tabs defaultValue="info" className="w-full">
        <TabsList className="w-full justify-start bg-transparent border-b border-[var(--tds-grey-200)] h-auto p-0 mb-6 rounded-none">
          <TabsTrigger 
            value="info" 
            className="data-[state=active]:border-b-2 data-[state=active]:border-[var(--tds-blue-500)] data-[state=active]:text-[var(--tds-blue-500)] data-[state=active]:shadow-none rounded-none bg-transparent px-6 py-3 text-[14px] font-medium text-[var(--tds-grey-500)]"
          >
            기본 정보
          </TabsTrigger>
          <TabsTrigger 
            value="analysis" 
            className="data-[state=active]:border-b-2 data-[state=active]:border-[var(--tds-blue-500)] data-[state=active]:text-[var(--tds-blue-500)] data-[state=active]:shadow-none rounded-none bg-transparent px-6 py-3 text-[14px] font-medium text-[var(--tds-grey-500)]"
          >
            AI 상담 분석
            {analysis && <span className="ml-2 flex h-2 w-2 rounded-full bg-[var(--tds-blue-500)]"></span>}
          </TabsTrigger>
          <TabsTrigger 
            value="drafts" 
            className="data-[state=active]:border-b-2 data-[state=active]:border-[var(--tds-blue-500)] data-[state=active]:text-[var(--tds-blue-500)] data-[state=active]:shadow-none rounded-none bg-transparent px-6 py-3 text-[14px] font-medium text-[var(--tds-grey-500)]"
          >
            견적 초안
            {draft && <span className="ml-2 flex h-2 w-2 rounded-full bg-[var(--tds-blue-500)]"></span>}
          </TabsTrigger>
          <TabsTrigger 
            value="messages" 
            className="data-[state=active]:border-b-2 data-[state=active]:border-[var(--tds-blue-500)] data-[state=active]:text-[var(--tds-blue-500)] data-[state=active]:shadow-none rounded-none bg-transparent px-6 py-3 text-[14px] font-medium text-[var(--tds-grey-500)]"
          >
            고객 소통
          </TabsTrigger>
          <TabsTrigger 
            value="proposal" 
            className="data-[state=active]:border-b-2 data-[state=active]:border-[#a234c7] data-[state=active]:text-[#a234c7] data-[state=active]:shadow-none rounded-none bg-transparent px-6 py-3 text-[14px] font-medium text-[var(--tds-grey-500)]"
          >
            AI 제안서
            {proposalDraft && <span className="ml-2 flex h-2 w-2 rounded-full bg-[#a234c7]"></span>}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="info" className="mt-0 outline-none">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* 왼쪽: 상담 상세 */}
            <div className="space-y-4 lg:col-span-2">
              {/* 고객 정보 */}
              <Card className="shadow-[var(--shadow-standard)] border-none">
                <CardHeader className="pb-3">
                  <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                    고객 정보
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-[var(--tds-grey-400)]" />
                      <div>
                        <p className="text-[12px] text-[var(--tds-grey-500)]">회사명</p>
                        <p className="text-[14px] font-medium text-[var(--tds-grey-900)]">{lead.company_name}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[var(--tds-grey-400)]" />
                      <div>
                        <p className="text-[12px] text-[var(--tds-grey-500)]">담당자</p>
                        <p className="text-[14px] font-medium text-[var(--tds-grey-900)]">{lead.contact_name}</p>
                      </div>
                    </div>
                    {lead.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-[var(--tds-grey-400)]" />
                        <div>
                          <p className="text-[12px] text-[var(--tds-grey-500)]">연락처</p>
                          <p className="text-[14px] font-medium text-[var(--tds-grey-900)]">{lead.phone}</p>
                        </div>
                      </div>
                    )}
                    {lead.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-[var(--tds-grey-400)]" />
                        <div>
                          <p className="text-[12px] text-[var(--tds-grey-500)]">이메일</p>
                          <p className="text-[14px] font-medium text-[var(--tds-grey-900)]">{lead.email}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* 프로젝트 개요 */}
              <Card className="shadow-[var(--shadow-standard)] border-none">
                <CardHeader className="pb-3">
                  <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                    프로젝트 개요
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[12px] text-[var(--tds-grey-500)]">업종</p>
                      <p className="mt-0.5 text-[14px] font-medium text-[var(--tds-grey-900)]">
                        {industryMap[lead.industry] || lead.industry}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] text-[var(--tds-grey-500)]">사이트 유형</p>
                      <p className="mt-0.5 text-[14px] font-medium text-[var(--tds-grey-900)]">
                        {siteTypeMap[lead.site_type] || lead.site_type}
                      </p>
                    </div>
                    {lead.goal && (
                      <div className="col-span-2">
                        <p className="text-[12px] text-[var(--tds-grey-500)]">목표</p>
                        <p className="mt-0.5 text-[14px] text-[var(--tds-grey-900)]">{lead.goal}</p>
                      </div>
                    )}
                    {lead.budget_range && (
                      <div>
                        <p className="text-[12px] text-[var(--tds-grey-500)]">예산</p>
                        <p className="mt-0.5 text-[14px] font-medium text-[var(--tds-grey-900)]">{lead.budget_range}</p>
                      </div>
                    )}
                    {lead.deadline && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-[var(--tds-grey-400)]" />
                        <div>
                          <p className="text-[12px] text-[var(--tds-grey-500)]">마감일</p>
                          <p className="text-[14px] font-medium text-[var(--tds-grey-900)]">
                            {new Date(lead.deadline).toLocaleDateString("ko-KR")}
                          </p>
                        </div>
                      </div>
                    )}
                    {lead.page_count && (
                      <div>
                        <p className="text-[12px] text-[var(--tds-grey-500)]">페이지 수</p>
                        <p className="mt-0.5 text-[14px] font-medium text-[var(--tds-grey-900)]">{lead.page_count}페이지</p>
                      </div>
                    )}
                    {lead.content_readiness && (
                      <div>
                        <p className="text-[12px] text-[var(--tds-grey-500)]">콘텐츠 준비</p>
                        <p className="mt-0.5 text-[14px] font-medium text-[var(--tds-grey-900)]">
                          {contentReadinessMap[lead.content_readiness] || lead.content_readiness}
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* 요구 기능 */}
              {features.length > 0 && (
                <Card className="shadow-[var(--shadow-standard)] border-none">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                      요구 기능
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex flex-wrap gap-2">
                      {features.map((f: string) => (
                        <span
                          key={f}
                          className="inline-flex rounded-full bg-[var(--tds-blue-50)] px-3 py-1 text-[13px] font-medium text-[var(--tds-blue-500)]"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* 상담 원문 */}
              {lead.brief_raw && (
                <Card className="shadow-[var(--shadow-standard)] border-none">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                      상담 원문 메모
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-[var(--tds-grey-700)]">
                      {lead.brief_raw}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* 오른쪽: 연결된 견적 */}
            <div className="space-y-4">
              <Card className="shadow-[var(--shadow-standard)] border-none">
                <CardHeader className="pb-3">
                  <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                    견적 이력
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  {(!quotes || quotes.length === 0) ? (
                    <div className="flex flex-col items-center py-8">
                      <p className="text-[13px] text-[var(--tds-grey-500)]">아직 견적이 없어요</p>
                      <Link href={`/dashboard/leads/${id}/generate`} className="mt-3">
                        <Button
                          size="sm"
                          className="rounded-[10px] bg-[var(--tds-blue-500)] text-[13px] text-white hover:bg-[var(--tds-blue-600)]"
                        >
                          <Sparkles className="mr-1 h-3.5 w-3.5" />
                          견적 생성
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {quotes.map((q) => (
                        <Link key={q.id} href={`/dashboard/quotes/${q.id}`}>
                          <div className="rounded-[12px] bg-[rgba(0,23,51,0.02)] p-3 transition-colors hover:bg-[rgba(0,23,51,0.04)] cursor-pointer">
                            <p className="text-[14px] font-semibold text-[var(--tds-grey-900)] truncate">
                              {q.title}
                            </p>
                            <div className="mt-1 flex items-center justify-between">
                              <span className="text-[13px] text-[var(--tds-grey-500)]">
                                {new Date(q.created_at).toLocaleDateString("ko-KR")}
                              </span>
                              <span className="text-[14px] font-bold text-[var(--tds-blue-500)] tabular-nums">
                                {q.final_price?.toLocaleString()}원
                              </span>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="analysis" className="mt-0 outline-none">
          <AiAnalysisTab leadId={id} initialAnalysis={analysis} />
        </TabsContent>

        <TabsContent value="drafts" className="mt-0 outline-none">
          <AiQuoteDraftTab leadId={id} consultationAnalysisId={analysis?.id} initialDraft={draft} />
        </TabsContent>

        <TabsContent value="messages" className="mt-0 outline-none">
          <AiMessageTab leadId={id} consultationAnalysisId={analysis?.id} />
        </TabsContent>

        <TabsContent value="proposal" className="mt-0 outline-none">
          <AiProposalDraftTab
            leadId={id}
            consultationAnalysisId={analysis?.id}
            quoteDraftId={draft?.id}
            initialDraft={proposalDraft ? {
              id: proposalDraft.id,
              title: proposalDraft.title,
              sections: proposalDraft.sections as any,
              status: proposalDraft.status,
              applied_proposal_id: proposalDraft.applied_proposal_id,
            } : null}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
