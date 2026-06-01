"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";

interface QuoteBlock {
  category: string;
  item_name: string;
  description: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  is_optional: boolean;
}

interface PdfDownloadButtonProps {
  quote: {
    title: string;
    total_price: number;
    final_price: number;
    tax_rate: number;
    discount_amount: number;
    valid_until: string | null;
    created_at: string;
  };
  blocks: QuoteBlock[];
  clientName: string;
  contactName: string;
  clientBusinessNumber?: string;
}

export default function PdfDownloadButton({
  quote,
  blocks,
  clientName,
  contactName,
  clientBusinessNumber,
}: PdfDownloadButtonProps) {
  const [loading, setLoading] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  async function handleDownload() {
    setLoading(true);
    try {
      // 워크스페이스 설정 조회
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: membership } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1)
        .single();

      let settings = {
        company_name: "",
        representative: "",
        business_number: "",
        address: "",
        phone: "",
        email: "",
        bank_name: "",
        bank_account: "",
        bank_holder: "",
        seal_base64: "",
        logo_base64: "",
      };

      if (membership) {
        const { data: workspace } = await supabase
          .from("workspaces")
          .select("settings")
          .eq("id", membership.workspace_id)
          .single();

        if (workspace?.settings && typeof workspace.settings === "object") {
          settings = { ...settings, ...(workspace.settings as Record<string, string>) };
        }
      }

      // PDF 생성
      const { generateQuotePdf } = await import("@/lib/pdf/generate-quote-pdf");
      await generateQuotePdf({
        title: quote.title,
        company_name: clientName,
        contact_name: contactName,
        client_business_number: clientBusinessNumber || "",
        total_price: quote.total_price,
        final_price: quote.final_price,
        tax_rate: quote.tax_rate || 10,
        discount_amount: quote.discount_amount || 0,
        valid_until: quote.valid_until,
        created_at: quote.created_at,
        blocks,
        settings,
      });
    } catch (err) {
      console.error("PDF 생성 오류:", err);
      alert("PDF 생성에 실패했습니다. 설정에서 회사 정보를 먼저 입력해주세요.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      onClick={handleDownload}
      disabled={loading}
      variant="outline"
      className="rounded-[12px] border-[var(--tds-grey-200)] text-[13px]"
    >
      {loading ? (
        <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
      ) : (
        <Download className="mr-1.5 h-4 w-4" />
      )}
      {loading ? "생성 중..." : "PDF 다운로드"}
    </Button>
  );
}
