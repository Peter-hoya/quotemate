import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import ContractActions from "@/components/contract/contract-actions";
import ContractItemsEditor from "@/components/contract/contract-items-editor";
import ContractDetailEditor from "@/components/contract/contract-detail-editor";

const statusMap: Record<string, { label: string; className: string }> = {
  draft: { label: "작성중", className: "bg-[var(--tds-grey-100)] text-[var(--tds-grey-600)]" },
  sent: { label: "발송됨", className: "bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)]" },
  signed: { label: "서명완료", className: "bg-[var(--tds-green-50)] text-[var(--tds-green-500)]" },
  completed: { label: "이행완료", className: "bg-[var(--tds-green-50)] text-[var(--tds-green-600)]" },
  cancelled: { label: "취소", className: "bg-[var(--tds-red-50)] text-[var(--tds-red-500)]" },
};

export default async function ContractDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: contract, error } = await supabase
    .from("contracts")
    .select("*, quotes(quote_blocks(*))")
    .eq("id", id)
    .single();

  if (error || !contract) {
    notFound();
  }

  const st = statusMap[contract.status] || statusMap.draft;
  const payments = (contract.payment_detail as Array<{
    stage: string; percentage: number; amount: number; due_date: string;
  }>) || [];

  const dbItems = Array.isArray(contract.items) && contract.items.length > 0 ? contract.items : null;
  const blocks = dbItems || contract.quotes?.quote_blocks || [{
    category: "기본",
    item_name: contract.project_name,
    description: contract.project_description || "상세 내용 협의",
    unit_price: contract.supply_amount,
    quantity: 1,
    subtotal: contract.supply_amount,
    is_optional: false,
  }];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/contracts">
            <Button variant="ghost" size="icon" className="rounded-[12px]">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">
                {contract.title}
              </h1>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium ${st.className}`}>
                {st.label}
              </span>
            </div>
            <p className="mt-0.5 text-[14px] text-[var(--tds-grey-500)]">
              {contract.contract_number} · {contract.client_company}
            </p>
          </div>
        </div>
        <ContractActions
          contract={{
            title: contract.title,
            contract_number: contract.contract_number || "",
            supplier_company: contract.supplier_company || "",
            supplier_representative: contract.supplier_representative || "",
            supplier_business_number: contract.supplier_business_number || "",
            supplier_address: contract.supplier_address || "",
            supplier_phone: contract.supplier_phone || "",
            supplier_email: contract.supplier_email || "",
            client_company: contract.client_company,
            client_representative: contract.client_representative,
            client_business_number: contract.client_business_number || "",
            client_address: contract.client_address || "",
            client_email: contract.client_email || "",
            project_name: contract.project_name,
            project_description: contract.project_description || "",
            supply_amount: contract.supply_amount,
            tax_amount: contract.tax_amount,
            contract_amount: contract.contract_amount,
            payment_detail: payments,
            contract_date: contract.contract_date,
            start_date: contract.start_date,
            end_date: contract.end_date,
            warranty_months: contract.warranty_months || 3,
            special_terms: contract.special_terms || "",
          }}
          blocks={blocks}
        />
      </div>

      {/* Editable contract details */}
      <ContractDetailEditor
        contract={{
          id: contract.id,
          title: contract.title,
          contract_number: contract.contract_number || "",
          supplier_company: contract.supplier_company || "",
          supplier_representative: contract.supplier_representative || "",
          supplier_business_number: contract.supplier_business_number || "",
          supplier_address: contract.supplier_address || "",
          supplier_phone: contract.supplier_phone || "",
          client_company: contract.client_company,
          client_representative: contract.client_representative,
          client_business_number: contract.client_business_number || "",
          client_address: contract.client_address || "",
          client_email: contract.client_email || "",
          project_name: contract.project_name,
          project_description: contract.project_description || "",
          supply_amount: contract.supply_amount,
          tax_amount: contract.tax_amount,
          contract_amount: contract.contract_amount,
          contract_date: contract.contract_date,
          start_date: contract.start_date,
          end_date: contract.end_date,
          warranty_months: contract.warranty_months || 3,
          special_terms: contract.special_terms || "",
          payment_detail: payments,
        }}
      />

      {/* 상세 계약 내역 수정 */}
      <ContractItemsEditor contractId={contract.id} initialItems={blocks} />
    </div>
  );
}
