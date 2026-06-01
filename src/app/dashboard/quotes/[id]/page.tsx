import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Download, Send, Copy, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import PdfDownloadButton from "@/components/quote/pdf-download-button";
import QuoteEditor from "@/components/quote/quote-editor";
import QuoteAIAssistant from "@/components/ai/quote-ai-assistant";
import QuoteShareActions from "@/components/quote/quote-share-actions";

const categoryLabels: Record<string, string> = {
  design: "디자인",
  development: "개발",
  content: "콘텐츠",
  marketing: "마케팅",
  maintenance: "유지보수",
};

const categoryColors: Record<string, string> = {
  design: "badge-weak-blue",
  development: "badge-weak-green",
  content: "badge-weak-orange",
  marketing: "badge-weak-elephant",
  maintenance: "badge-weak-red",
};

const statusLabels: Record<string, { label: string; className: string }> = {
  draft: { label: "초안", className: "badge-weak-elephant" },
  sent: { label: "발송됨", className: "badge-weak-blue" },
  viewed: { label: "열람됨", className: "badge-weak-green" },
  accepted: { label: "수락", className: "badge-weak-green" },
  rejected: { label: "거절", className: "badge-weak-red" },
  expired: { label: "만료", className: "badge-weak-red" },
};

export default async function QuoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  // 견적 + 블록 조회
  const { data: quote, error } = await supabase
    .from("quotes")
    .select("*, quote_blocks(*), leads(id, company_name, contact_name, industry, site_type)")
    .eq("id", id)
    .single();

  if (error || !quote) {
    notFound();
  }

  const { data: { user } } = await supabase.auth.getUser();
  let isAdmin = false;
  if (user && quote.workspace_id) {
    const { data: membership } = await supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", quote.workspace_id)
      .eq("user_id", user.id)
      .single();
    if (membership && (membership.role === "admin" || membership.role === "owner")) {
      isAdmin = true;
    }
  }

  const blocks = (quote.quote_blocks || []).sort(
    (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order
  );

  // 카테고리별 그룹핑
  const grouped = blocks.reduce(
    (acc: Record<string, typeof blocks>, block: { category: string }) => {
      if (!acc[block.category]) acc[block.category] = [];
      acc[block.category].push(block);
      return acc;
    },
    {} as Record<string, typeof blocks>
  );

  const requiredBlocks = blocks.filter((b: { is_optional: boolean }) => !b.is_optional);
  const optionalBlocks = blocks.filter((b: { is_optional: boolean }) => b.is_optional);

  const requiredTotal = requiredBlocks.reduce(
    (sum: number, b: { subtotal: number }) => sum + b.subtotal,
    0
  );
  const optionalTotal = optionalBlocks.reduce(
    (sum: number, b: { subtotal: number }) => sum + b.subtotal,
    0
  );

  const status = statusLabels[quote.status] || statusLabels.draft;
  const lead = quote.leads;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/quotes">
            <Button variant="ghost" size="icon" className="rounded-[12px]">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">
                {quote.title}
              </h1>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium ${status.className}`}>
                {status.label}
              </span>
            </div>
            {lead && (
              <Link href={`/dashboard/leads/${lead.id}`} className="mt-0.5 text-[14px] text-[var(--tds-grey-500)] hover:text-[var(--tds-blue-500)] transition-colors inline-flex items-center gap-1">
                {lead.company_name} · {lead.contact_name}
                <span className="text-[12px]">→ 상담 보기</span>
              </Link>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {lead && <QuoteAIAssistant leadId={lead.id} />}
          <PdfDownloadButton
            quote={{
              title: quote.title,
              total_price: quote.total_price,
              final_price: quote.final_price,
              tax_rate: quote.tax_rate ?? 10,
              discount_amount: quote.discount_amount ?? 0,
              valid_until: quote.valid_until,
              created_at: quote.created_at,
            }}
            clientBusinessNumber={lead?.business_number || ""}
            blocks={blocks.map((b: { category: string; item_name: string; description: string; unit_price: number; quantity: number; subtotal: number; is_optional: boolean }) => ({
              category: b.category,
              item_name: b.item_name,
              description: b.description,
              unit_price: b.unit_price,
              quantity: b.quantity,
              subtotal: b.subtotal,
              is_optional: b.is_optional,
            }))}
            clientName={lead?.company_name || ""}
            contactName={lead?.contact_name || ""}
          />
          <QuoteShareActions quoteId={quote.id} />
        </div>
      </div>

      {/* 가격 요약 카드 */}
      <Card className="shadow-[var(--shadow-standard)] border-none">
        <CardContent className="p-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <div>
              <p className="text-[12px] font-medium text-[var(--tds-grey-500)]">필수 항목</p>
              <p className="mt-1 text-[20px] font-bold text-[var(--tds-grey-900)] tabular-nums">
                {requiredTotal.toLocaleString()}원
              </p>
            </div>
            <div>
              <p className="text-[12px] font-medium text-[var(--tds-grey-500)]">선택 항목</p>
              <p className="mt-1 text-[20px] font-bold text-[var(--tds-grey-500)] tabular-nums">
                +{optionalTotal.toLocaleString()}원
              </p>
            </div>
            <div>
              <p className="text-[12px] font-medium text-[var(--tds-grey-500)]">부가세 (10%)</p>
              <p className="mt-1 text-[20px] font-bold text-[var(--tds-grey-600)] tabular-nums">
                {Math.round(quote.total_price * 0.1).toLocaleString()}원
              </p>
            </div>
            <div>
              <p className="text-[12px] font-medium text-[var(--tds-blue-500)]">최종 금액</p>
              <p className="mt-1 text-[24px] font-bold text-[var(--tds-blue-500)] tabular-nums">
                {quote.final_price.toLocaleString()}원
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 견적 항목 (편집 가능) */}
      <QuoteEditor
        quoteId={id}
        leadId={quote.lead_id || null}
        initialBlocks={blocks.map((b: { id: string; category: string; item_name: string; description: string; unit_price: number; quantity: number; subtotal: number; is_optional: boolean; sort_order: number }) => ({
          id: b.id,
          category: b.category,
          item_name: b.item_name,
          description: b.description,
          unit_price: b.unit_price,
          quantity: b.quantity,
          subtotal: b.subtotal,
          is_optional: b.is_optional,
          sort_order: b.sort_order,
        }))}
        totalPrice={quote.total_price}
        finalPrice={quote.final_price}
      />

      {/* 메타 정보 */}
      <Card className="shadow-[var(--shadow-standard)] border-none">
        <CardContent className="p-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-[13px]">
            {isAdmin && (
              <div>
                <p className="text-[var(--tds-grey-500)]">AI 모델</p>
                <p className="mt-0.5 font-medium text-[var(--tds-grey-800)]">{quote.ai_model || "-"}</p>
              </div>
            )}
            <div>
              <p className="text-[var(--tds-grey-500)]">유효기간</p>
              <p className="mt-0.5 font-medium text-[var(--tds-grey-800)]">
                {quote.valid_until ? new Date(quote.valid_until).toLocaleDateString("ko-KR") : "-"}
              </p>
            </div>
            <div>
              <p className="text-[var(--tds-grey-500)]">생성일</p>
              <p className="mt-0.5 font-medium text-[var(--tds-grey-800)]">
                {new Date(quote.created_at).toLocaleDateString("ko-KR")}
              </p>
            </div>
            {isAdmin && (
              <div>
                <p className="text-[var(--tds-grey-500)]">토큰 사용량</p>
                <p className="mt-0.5 font-medium text-[var(--tds-grey-800)] tabular-nums">
                  {((quote.ai_prompt_tokens || 0) + (quote.ai_completion_tokens || 0)).toLocaleString()}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
