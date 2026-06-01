import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PROPOSAL_SECTION_LABELS, type ProposalSectionKey } from "@/lib/openai/ai-prompts";
import ProposalPdfDownloadButton from "@/components/proposal/proposal-pdf-download-button";
import ProposalEditor from "@/components/proposal/proposal-editor";

export default async function ProposalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: proposal, error } = await supabase
    .from("proposals")
    .select("*, proposal_sections(*), quotes(leads(id, company_name, contact_name))")
    .eq("id", id)
    .single();

  if (error || !proposal) {
    notFound();
  }

  const sections = (proposal.proposal_sections || []).sort(
    (a: any, b: any) => a.sort_order - b.sort_order
  );

  const leadId = proposal.quotes?.leads?.id;
  const companyName = proposal.quotes?.leads?.company_name || "고객사";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/proposals">
            <Button variant="ghost" size="icon" className="rounded-[12px]">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-[var(--tds-grey-900)] tracking-tight">
                {proposal.title}
              </h1>
              <span className="inline-flex items-center rounded-full bg-[var(--tds-blue-50)] px-2.5 py-0.5 text-xs font-semibold text-[var(--tds-blue-600)]">
                제안서
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <p className="text-sm text-[var(--tds-grey-500)]">
                {companyName} 프로젝트 제안서
              </p>
              {leadId && (
                <Link href={`/dashboard/leads/${leadId}`} className="text-[12px] text-[var(--tds-blue-500)] hover:underline">
                  → 상담 보기
                </Link>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <ProposalPdfDownloadButton
            filename={`${companyName}_제안서`}
            coverTitle={proposal.cover_title || proposal.title}
            coverSubtitle={proposal.cover_subtitle || ""}
            companyName={companyName}
            sections={sections}
          />
        </div>
      </div>

      <div id="proposal-content" className="grid gap-6">
        {/* Cover Section */}
        <Card className="rounded-[16px] border-none shadow-sm bg-gradient-to-br from-[#1a1a1a] to-[#2d2d2d] text-white p-12 text-center">
          <FileText className="h-16 w-16 mx-auto mb-6 opacity-80" />
          <h2 className="text-3xl font-bold mb-4 tracking-tight">{proposal.cover_subtitle || proposal.cover_title}</h2>
          <p className="text-[16px] text-gray-300 opacity-90">{proposal.cover_subtitle ? proposal.cover_title : ""}</p>
        </Card>

        {/* Content Sections - Editable */}
        <ProposalEditor initialSections={sections} proposalId={proposal.id} />
      </div>
    </div>
  );
}
