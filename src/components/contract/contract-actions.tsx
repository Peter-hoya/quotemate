"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Send, Loader2 } from "lucide-react";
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

interface ContractActionsProps {
  contract: {
    title: string;
    contract_number: string;
    supplier_company: string;
    supplier_representative: string;
    supplier_business_number: string;
    supplier_address: string;
    supplier_phone: string;
    supplier_email: string;
    client_company: string;
    client_representative: string;
    client_business_number: string;
    client_address: string;
    client_email: string;
    project_name: string;
    project_description: string;
    supply_amount: number;
    tax_amount: number;
    contract_amount: number;
    payment_detail: Array<{ stage: string; percentage: number; amount: number; due_date: string }>;
    contract_date: string;
    start_date: string | null;
    end_date: string | null;
    warranty_months: number;
    special_terms: string;
  };
  blocks: QuoteBlock[];
}

export default function ContractActions({ contract, blocks }: ContractActionsProps) {
  const [downloading, setDownloading] = useState(false);
  const [sending, setSending] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  async function getWorkspaceImages(): Promise<{seal: string, logo: string}> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { seal: "", logo: "" };

      const { data: membership } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1)
        .single();
      if (!membership) return { seal: "", logo: "" };

      const { data: ws } = await supabase
        .from("workspaces")
        .select("settings")
        .eq("id", membership.workspace_id)
        .single();

      if (ws?.settings && typeof ws.settings === "object") {
        const s = ws.settings as Record<string, string>;
        return { seal: s.seal_base64 || "", logo: s.logo_base64 || "" };
      }
    } catch { /* empty */ }
    return { seal: "", logo: "" };
  }

  async function handleDownload() {
    setDownloading(true);
    try {
      const images = await getWorkspaceImages();
      const { generateContractPdf } = await import("@/lib/pdf/generate-contract-pdf");
      await generateContractPdf({ ...contract, blocks, seal_base64: images.seal, logo_base64: images.logo });
    } catch (err) {
      console.error("PDF 생성 오류:", err);
      alert("PDF 생성에 실패했습니다.");
    } finally {
      setDownloading(false);
    }
  }

  async function handleSend() {
    if (!contract.client_email) {
      alert("수요자 이메일이 등록되지 않았습니다. 계약서를 수정하여 이메일을 입력해주세요.");
      return;
    }
    setSending(true);
    try {
      // TODO: Resend API 연동
      alert(`${contract.client_email}으로 계약서가 발송됩니다. (Resend API 키 설정 필요)`);
    } catch {
      alert("발송에 실패했습니다.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex gap-2">
      <Button
        onClick={handleDownload}
        disabled={downloading}
        variant="outline"
        className="rounded-[12px] border-[var(--tds-grey-200)] text-[13px]"
      >
        {downloading ? (
          <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
        ) : (
          <Download className="mr-1.5 h-4 w-4" />
        )}
        {downloading ? "생성 중..." : "PDF 다운로드"}
      </Button>
      <Button
        onClick={handleSend}
        disabled={sending}
        className="rounded-[12px] bg-[var(--tds-blue-500)] text-[13px] text-white hover:bg-[var(--tds-blue-600)]"
      >
        {sending ? (
          <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
        ) : (
          <Send className="mr-1.5 h-4 w-4" />
        )}
        {sending ? "발송 중..." : "이메일 발송"}
      </Button>
    </div>
  );
}
