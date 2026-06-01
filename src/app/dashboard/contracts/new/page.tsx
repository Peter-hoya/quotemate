"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Plus, Trash2, Save, FileText } from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";

interface PaymentStage {
  stage: string;
  percentage: number;
  amount: number;
  due_date: string;
}

function ContractFormClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const quoteId = searchParams.get("quote_id");
  const leadId = searchParams.get("lead_id");
  const [loading, setLoading] = useState(false);
  const [quoteTitle, setQuoteTitle] = useState<string | null>(null);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // 공급자 정보 (설정에서 자동 불러오기)
  const [supplier, setSupplier] = useState({
    company: "", representative: "", business_number: "",
    address: "", phone: "", email: "",
  });

  // 수요자 정보
  const [client, setClient] = useState({
    company: "", representative: "", business_number: "",
    address: "", phone: "", email: "",
  });

  // 계약 내용
  const [contract, setContract] = useState({
    title: "",
    project_name: "",
    project_description: "",
    supply_amount: 0,
    contract_date: new Date().toISOString().slice(0, 10),
    start_date: "",
    end_date: "",
    warranty_months: 3,
    special_terms: `1. 본 계약의 내용은 쌍방 합의 하에 변경할 수 있다.\n2. 프로젝트 범위 외 추가 작업 발생 시 별도 협의한다.\n3. 납품된 결과물의 저작권은 잔금 완납 시 수요자에게 이전된다.\n4. 천재지변 등 불가항력적 사유 발생 시 쌍방 협의하여 일정을 조정할 수 있다.`,
  });

  // 납부 스케줄
  const [payments, setPayments] = useState<PaymentStage[]>([
    { stage: "계약금", percentage: 50, amount: 0, due_date: "" },
    { stage: "잔금", percentage: 50, amount: 0, due_date: "" },
  ]);

  // 계약 항목
  const [contractItems, setContractItems] = useState<any[]>([]);

  // 설정에서 공급자 정보 로드
  useEffect(() => {
    async function loadSupplier() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: membership } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1)
        .single();
      if (!membership) return;

      const { data: ws } = await supabase
        .from("workspaces")
        .select("settings")
        .eq("id", membership.workspace_id)
        .single();

      if (ws?.settings && typeof ws.settings === "object") {
        const s = ws.settings as Record<string, string>;
        setSupplier({
          company: s.company_name || "",
          representative: s.representative || "",
          business_number: s.business_number || "",
          address: s.address || "",
          phone: s.phone || "",
          email: s.email || "",
        });

        if (s.special_terms) {
          setContract((prev) => ({
            ...prev,
            special_terms: s.special_terms,
          }));
        }
      }
    }
    loadSupplier();
  }, []);

  // 견적 데이터 프리필
  useEffect(() => {
    if (!quoteId) return;
    async function loadQuote() {
      const { data: quote } = await supabase
        .from("quotes")
        .select("*, quote_blocks(*), leads(company_name, contact_name, email, industry, site_type)")
        .eq("id", quoteId!)
        .single();
      if (!quote) return;

      setQuoteTitle(quote.title);

      // 견적 블록에서 항목 설명 생성
      const blocks = (quote.quote_blocks || []).filter((b: { is_optional: boolean }) => !b.is_optional);
      const itemsSummary = blocks
        .map((b: { item_name: string }) => b.item_name)
        .join(", ");

      setContractItems(quote.quote_blocks || []);

      setContract((p) => ({
        ...p,
        title: `${quote.title} 계약서`,
        project_name: quote.title,
        project_description: `포함 항목: ${itemsSummary}`,
        supply_amount: quote.total_price || 0,
      }));

      // 리드 정보로 수요자 프리필
      const lead = quote.leads;
      if (lead) {
        setClient((p) => ({
          ...p,
          company: lead.company_name || "",
          representative: lead.contact_name || "",
          email: lead.email || "",
        }));
      }
    }
    loadQuote();
  }, [quoteId]);

  // 금액 변경 시 납부 스케줄 자동 계산
  useEffect(() => {
    const total = Math.round(contract.supply_amount * 1.1);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPayments((prev) =>
      prev.map((p) => ({ ...p, amount: Math.round(total * (p.percentage / 100)) }))
    );
  }, [contract.supply_amount]);

  function addPayment() {
    setPayments((prev) => [...prev, { stage: "", percentage: 0, amount: 0, due_date: "" }]);
  }

  function removePayment(idx: number) {
    setPayments((prev) => prev.filter((_, i) => i !== idx));
  }

  function updatePayment(idx: number, field: keyof PaymentStage, value: string | number) {
    setPayments((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      if (field === "percentage") {
        const total = Math.round(contract.supply_amount * 1.1);
        next[idx].amount = Math.round(total * (Number(value) / 100));
      }
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("인증이 필요합니다. 다시 로그인해주세요.");

      const { data: membership } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1)
        .single();
      if (!membership) throw new Error("워크스페이스를 찾을 수 없습니다.");

      const supplyAmount = contract.supply_amount;
      const taxAmount = Math.round(supplyAmount * 0.1);
      const contractAmount = supplyAmount + taxAmount;

      const now = new Date();
      const contractNumber = `CT-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;

      // UUID 필드는 빈 문자열이 아닌 null로 전달해야 함
      const safeQuoteId = quoteId && quoteId.trim() !== "" ? quoteId : null;
      const safeLeadId = leadId && leadId.trim() !== "" ? leadId : null;

      // payment_detail을 정리 (빈 due_date는 null로 변환)
      const cleanedPayments = payments.map((p) => ({
        stage: p.stage,
        percentage: p.percentage,
        amount: p.amount,
        due_date: p.due_date || null,
      }));

      const insertPayload = {
        quote_id: safeQuoteId,
        lead_id: safeLeadId,
        workspace_id: membership.workspace_id,
        title: contract.title,
        contract_number: contractNumber,
        status: "draft" as const,
        supplier_company: supplier.company || null,
        supplier_representative: supplier.representative || null,
        supplier_business_number: supplier.business_number || null,
        supplier_address: supplier.address || null,
        supplier_phone: supplier.phone || null,
        supplier_email: supplier.email || null,
        client_company: client.company,
        client_representative: client.representative,
        client_business_number: client.business_number || null,
        client_address: client.address || null,
        client_phone: client.phone || null,
        client_email: client.email || null,
        project_name: contract.project_name,
        project_description: contract.project_description || null,
        contract_amount: contractAmount,
        supply_amount: supplyAmount,
        tax_amount: taxAmount,
        payment_terms: payments.map((p) => `${p.stage} ${p.percentage}%`).join(", "),
        payment_detail: cleanedPayments,
        contract_date: contract.contract_date,
        start_date: contract.start_date || null,
        end_date: contract.end_date || null,
        warranty_months: contract.warranty_months,
        special_terms: contract.special_terms || null,
        items: contractItems.length > 0 ? contractItems : null,
      };

      console.log("Contract insert payload:", JSON.stringify(insertPayload, null, 2));

      const { data, error } = await supabase
        .from("contracts")
        .insert(insertPayload)
        .select("id")
        .single();

      if (error) {
        console.error("Supabase error details:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
        });
        throw new Error(`DB 오류: ${error.message}${error.hint ? ` (힌트: ${error.hint})` : ""}`);
      }

      if (!data) {
        throw new Error("계약서가 생성되었으나 ID를 가져올 수 없습니다.");
      }

      router.push(`/dashboard/contracts/${data.id}`);
    } catch (err) {
      console.error("Contract save error:", err);
      const message = err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.";
      alert(`계약서 저장 실패: ${message}`);
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "h-[48px] rounded-[14px] border-[var(--tds-grey-200)] bg-[rgba(0,23,51,0.02)] text-[15px] placeholder:text-[var(--tds-grey-400)] focus:border-[var(--tds-blue-500)]";

  const taxAmount = Math.round(contract.supply_amount * 0.1);
  const totalAmount = contract.supply_amount + taxAmount;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/contracts">
          <Button variant="ghost" size="icon" className="rounded-[12px]">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">새 계약서 작성</h1>
          <p className="mt-0.5 text-[14px] text-[var(--tds-grey-500)]">
            계약 정보를 입력하면 계약서가 자동 생성됩니다
          </p>
        </div>
      </div>

      {quoteTitle && (
        <Card className="border-2 border-[var(--tds-blue-200)] shadow-none bg-[var(--tds-blue-50)]">
          <CardContent className="flex items-center gap-3 p-4">
            <FileText className="h-5 w-5 text-[var(--tds-blue-500)] shrink-0" />
            <div>
              <p className="text-[13px] font-semibold text-[var(--tds-blue-600)]">
                견적서 기반 자동 작성
              </p>
              <p className="text-[12px] text-[var(--tds-blue-500)]">
                &quot;{quoteTitle}&quot; 견적 데이터가 자동으로 반영되었습니다. 필요한 부분을 수정하세요.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 계약 기본 */}
        <Card className="shadow-[var(--shadow-standard)] border-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
              계약 개요
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-0">
            <div className="space-y-1.5">
              <Label className="text-[13px] text-[var(--tds-grey-700)]">계약서 제목</Label>
              <Input
                required
                placeholder="웹사이트 제작 계약서"
                value={contract.title}
                onChange={(e) => setContract((p) => ({ ...p, title: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[13px] text-[var(--tds-grey-700)]">프로젝트명</Label>
              <Input
                required
                placeholder="OO기업 홈페이지 리뉴얼"
                value={contract.project_name}
                onChange={(e) => setContract((p) => ({ ...p, project_name: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[13px] text-[var(--tds-grey-700)]">프로젝트 설명</Label>
              <Textarea
                placeholder="프로젝트 범위, 주요 기능, 산출물 등을 기술합니다..."
                value={contract.project_description}
                onChange={(e) => setContract((p) => ({ ...p, project_description: e.target.value }))}
                rows={4}
                className="rounded-[14px] border-[var(--tds-grey-200)] bg-[rgba(0,23,51,0.02)] text-[15px] placeholder:text-[var(--tds-grey-400)]"
              />
            </div>
          </CardContent>
        </Card>

        {/* 공급자 / 수요자 */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="shadow-[var(--shadow-standard)] border-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-[16px] font-semibold text-[var(--tds-blue-500)]">
                공급자 (을)
              </CardTitle>
              <p className="text-[12px] text-[var(--tds-grey-500)]">설정에서 자동으로 불러옵니다</p>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[13px] text-[var(--tds-grey-700)]">상호</Label>
                  <Input value={supplier.company} onChange={(e) => setSupplier((p) => ({ ...p, company: e.target.value }))} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[13px] text-[var(--tds-grey-700)]">대표자</Label>
                  <Input value={supplier.representative} onChange={(e) => setSupplier((p) => ({ ...p, representative: e.target.value }))} className={inputClass} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">사업자번호</Label>
                <Input value={supplier.business_number} onChange={(e) => setSupplier((p) => ({ ...p, business_number: e.target.value }))} className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">주소</Label>
                <Input value={supplier.address} onChange={(e) => setSupplier((p) => ({ ...p, address: e.target.value }))} className={inputClass} />
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-[var(--shadow-standard)] border-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                수요자 (갑)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[13px] text-[var(--tds-grey-700)]">상호 / 성명</Label>
                  <Input required placeholder="OO기업" value={client.company} onChange={(e) => setClient((p) => ({ ...p, company: e.target.value }))} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[13px] text-[var(--tds-grey-700)]">대표자</Label>
                  <Input required placeholder="홍길동" value={client.representative} onChange={(e) => setClient((p) => ({ ...p, representative: e.target.value }))} className={inputClass} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">사업자번호</Label>
                <Input placeholder="선택사항" value={client.business_number} onChange={(e) => setClient((p) => ({ ...p, business_number: e.target.value }))} className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">주소</Label>
                <Input placeholder="선택사항" value={client.address} onChange={(e) => setClient((p) => ({ ...p, address: e.target.value }))} className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">이메일 (발송용)</Label>
                <Input type="email" placeholder="client@company.com" value={client.email} onChange={(e) => setClient((p) => ({ ...p, email: e.target.value }))} className={inputClass} />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 금액 + 일정 */}
        <Card className="shadow-[var(--shadow-standard)] border-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
              계약 금액 및 일정
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-0">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">공급가액 (원)</Label>
                <Input
                  type="number"
                  required
                  placeholder="3,000,000"
                  value={contract.supply_amount || ""}
                  onChange={(e) => setContract((p) => ({ ...p, supply_amount: Number(e.target.value) }))}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">부가세 (10%)</Label>
                <Input readOnly value={taxAmount.toLocaleString()} className={`${inputClass} bg-[var(--tds-grey-50)]`} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] font-semibold text-[var(--tds-blue-500)]">총 계약금액</Label>
                <Input readOnly value={`${totalAmount.toLocaleString()}원`} className={`${inputClass} bg-[var(--tds-blue-50)] font-bold text-[var(--tds-blue-500)]`} />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">계약일</Label>
                <Input type="date" value={contract.contract_date} onChange={(e) => setContract((p) => ({ ...p, contract_date: e.target.value }))} className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">착수일</Label>
                <Input type="date" value={contract.start_date} onChange={(e) => setContract((p) => ({ ...p, start_date: e.target.value }))} className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">완료일</Label>
                <Input type="date" value={contract.end_date} onChange={(e) => setContract((p) => ({ ...p, end_date: e.target.value }))} className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">하자보수 (개월)</Label>
                <Input type="number" value={contract.warranty_months} onChange={(e) => setContract((p) => ({ ...p, warranty_months: Number(e.target.value) }))} className={inputClass} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 납부 스케줄 */}
        <Card className="shadow-[var(--shadow-standard)] border-none">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
              납부 스케줄
            </CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addPayment}
              className="rounded-[10px] text-[13px]">
              <Plus className="mr-1 h-3.5 w-3.5" /> 단계 추가
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            {payments.map((p, i) => (
              <div key={i} className="flex items-end gap-3 rounded-[12px] bg-[rgba(0,23,51,0.02)] p-3">
                <div className="flex-1 space-y-1.5">
                  <Label className="text-[12px] text-[var(--tds-grey-500)]">단계명</Label>
                  <Input value={p.stage} onChange={(e) => updatePayment(i, "stage", e.target.value)} placeholder="계약금" className="h-[40px] rounded-[10px] border-[var(--tds-grey-200)] text-[14px]" />
                </div>
                <div className="w-[80px] space-y-1.5">
                  <Label className="text-[12px] text-[var(--tds-grey-500)]">비율(%)</Label>
                  <Input type="number" value={p.percentage} onChange={(e) => updatePayment(i, "percentage", Number(e.target.value))} className="h-[40px] rounded-[10px] border-[var(--tds-grey-200)] text-[14px]" />
                </div>
                <div className="w-[120px] space-y-1.5">
                  <Label className="text-[12px] text-[var(--tds-grey-500)]">금액</Label>
                  <Input readOnly value={`${p.amount.toLocaleString()}원`} className="h-[40px] rounded-[10px] bg-[var(--tds-grey-50)] text-[14px] font-medium" />
                </div>
                <div className="w-[140px] space-y-1.5">
                  <Label className="text-[12px] text-[var(--tds-grey-500)]">납부일</Label>
                  <Input type="date" value={p.due_date} onChange={(e) => updatePayment(i, "due_date", e.target.value)} className="h-[40px] rounded-[10px] border-[var(--tds-grey-200)] text-[14px]" />
                </div>
                {payments.length > 1 && (
                  <Button type="button" variant="ghost" size="icon" onClick={() => removePayment(i)}
                    className="h-[40px] w-[40px] shrink-0 text-[var(--tds-red-500)]">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* 특약사항 */}
        <Card className="shadow-[var(--shadow-standard)] border-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
              특약사항
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <Textarea
              value={contract.special_terms}
              onChange={(e) => setContract((p) => ({ ...p, special_terms: e.target.value }))}
              rows={6}
              className="rounded-[14px] border-[var(--tds-grey-200)] bg-[rgba(0,23,51,0.02)] text-[15px] leading-relaxed"
            />
          </CardContent>
        </Card>

        {/* 제출 */}
        <div className="flex justify-end gap-3">
          <Link href="/dashboard/contracts">
            <Button type="button" variant="outline" className="h-[48px] rounded-[16px] px-6 text-[15px] font-semibold border-[var(--tds-grey-200)]">
              취소
            </Button>
          </Link>
          <Button
            type="submit"
            disabled={loading}
            className="h-[48px] rounded-[16px] px-6 bg-[var(--tds-blue-500)] text-[15px] font-semibold text-white hover:bg-[var(--tds-blue-600)]"
          >
            <Save className="mr-1.5 h-4 w-4" />
            {loading ? "저장 중..." : "계약서 저장"}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function NewContractPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-20"><div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--tds-blue-500)] border-t-transparent" /></div>}>
      <ContractFormClient />
    </Suspense>
  );
}
