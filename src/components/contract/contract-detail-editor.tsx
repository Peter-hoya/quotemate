"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Edit2, Save, X, Building2, Calendar, Banknote } from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";

interface ContractData {
  id: string;
  title: string;
  contract_number: string;
  supplier_company: string;
  supplier_representative: string;
  supplier_business_number: string;
  supplier_address: string;
  supplier_phone: string;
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
  contract_date: string | null;
  start_date: string | null;
  end_date: string | null;
  warranty_months: number;
  special_terms: string;
  payment_detail: Array<{ stage: string; percentage: number; amount: number; due_date: string }>;
}

function formatDate(d: string | null): string {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" });
}

function dateToInput(d: string | null): string {
  if (!d) return "";
  return new Date(d).toISOString().slice(0, 10);
}

const inputClass = "h-[40px] rounded-[10px] border-[var(--tds-grey-200)] bg-white text-[14px] focus:border-[var(--tds-blue-500)]";
const labelClass = "text-[12px] text-[var(--tds-grey-500)]";

export default function ContractDetailEditor({ contract }: { contract: ContractData }) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(contract);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  function u(field: keyof ContractData, value: string | number) {
    setForm((p) => ({ ...p, [field]: value }));
  }

  async function handleSave() {
    setSaving(true);
    setMsg(null);
    try {
      const { error } = await supabase.from("contracts").update({
        title: form.title,
        contract_number: form.contract_number,
        supplier_company: form.supplier_company,
        supplier_representative: form.supplier_representative,
        supplier_business_number: form.supplier_business_number,
        supplier_address: form.supplier_address,
        supplier_phone: form.supplier_phone,
        client_company: form.client_company,
        client_representative: form.client_representative,
        client_business_number: form.client_business_number,
        client_address: form.client_address,
        client_email: form.client_email,
        project_name: form.project_name,
        project_description: form.project_description,
        contract_date: form.contract_date || null,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        warranty_months: Number(form.warranty_months) || 3,
        special_terms: form.special_terms,
        payment_detail: form.payment_detail,
      }).eq("id", form.id);
      if (error) throw error;
      setIsEditing(false);
      setMsg("저장되었습니다.");
      router.refresh();
    } catch (err) {
      console.error(err);
      setMsg("저장에 실패했습니다.");
    } finally {
      setSaving(false);
    }
  }

  function handlePaymentChange(i: number, field: string, value: string | number) {
    const next = [...form.payment_detail];
    next[i] = { ...next[i], [field]: value };
    if (field === "percentage") {
      next[i].amount = Math.round(form.contract_amount * (Number(value) / 100));
    }
    setForm((p) => ({ ...p, payment_detail: next }));
  }

  // ─── READ MODE ───
  if (!isEditing) {
    return (
      <div className="space-y-6">
        {msg && (
          <div className="rounded-[12px] bg-[var(--tds-green-50)] p-3 text-[13px] font-medium text-[var(--tds-green-500)]">
            {msg}
          </div>
        )}

        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={() => { setMsg(null); setIsEditing(true); }}
            className="h-[32px] rounded-[8px] text-[13px] text-[var(--tds-blue-500)] bg-[var(--tds-blue-50)] hover:bg-[var(--tds-blue-100)]">
            <Edit2 className="mr-1.5 h-3.5 w-3.5" /> 전체 수정
          </Button>
        </div>

        {/* 금액 요약 */}
        <Card className="shadow-[var(--shadow-standard)] border-none">
          <CardContent className="p-6">
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
              <div>
                <p className="text-[12px] font-medium text-[var(--tds-grey-500)]">공급가액</p>
                <p className="mt-1 text-[20px] font-bold text-[var(--tds-grey-900)] tabular-nums">{form.supply_amount.toLocaleString()}원</p>
              </div>
              <div>
                <p className="text-[12px] font-medium text-[var(--tds-grey-500)]">부가세</p>
                <p className="mt-1 text-[20px] font-bold text-[var(--tds-grey-600)] tabular-nums">{form.tax_amount.toLocaleString()}원</p>
              </div>
              <div>
                <p className="text-[12px] font-medium text-[var(--tds-blue-500)]">총 계약금액</p>
                <p className="mt-1 text-[24px] font-bold text-[var(--tds-blue-500)] tabular-nums">{form.contract_amount.toLocaleString()}원</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="shadow-[var(--shadow-standard)] border-none">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-[16px] font-semibold text-[var(--tds-blue-500)]">
                <Building2 className="h-4 w-4" /> 공급자 (을)
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2 text-[14px]">
              <div className="flex"><span className="w-[80px] text-[var(--tds-grey-500)]">상호</span><span className="font-medium">{form.supplier_company || "-"}</span></div>
              <div className="flex"><span className="w-[80px] text-[var(--tds-grey-500)]">대표자</span><span>{form.supplier_representative || "-"}</span></div>
              <div className="flex"><span className="w-[80px] text-[var(--tds-grey-500)]">사업자번호</span><span>{form.supplier_business_number || "-"}</span></div>
              <div className="flex"><span className="w-[80px] text-[var(--tds-grey-500)]">주소</span><span>{form.supplier_address || "-"}</span></div>
            </CardContent>
          </Card>
          <Card className="shadow-[var(--shadow-standard)] border-none">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-[16px] font-semibold text-[var(--tds-grey-900)]">
                <Building2 className="h-4 w-4" /> 수요자 (갑)
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2 text-[14px]">
              <div className="flex"><span className="w-[80px] text-[var(--tds-grey-500)]">상호</span><span className="font-medium">{form.client_company}</span></div>
              <div className="flex"><span className="w-[80px] text-[var(--tds-grey-500)]">대표자</span><span>{form.client_representative}</span></div>
              <div className="flex"><span className="w-[80px] text-[var(--tds-grey-500)]">사업자번호</span><span>{form.client_business_number || "-"}</span></div>
              <div className="flex"><span className="w-[80px] text-[var(--tds-grey-500)]">이메일</span><span>{form.client_email || "-"}</span></div>
            </CardContent>
          </Card>
        </div>

        {/* 프로젝트 */}
        <Card className="shadow-[var(--shadow-standard)] border-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">프로젝트 정보</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-3">
            <div>
              <p className="text-[12px] text-[var(--tds-grey-500)]">프로젝트명</p>
              <p className="mt-0.5 text-[15px] font-semibold text-[var(--tds-grey-900)]">{form.project_name}</p>
            </div>
            {form.project_description && (
              <div>
                <p className="text-[12px] text-[var(--tds-grey-500)]">설명</p>
                <p className="mt-0.5 text-[14px] text-[var(--tds-grey-700)] whitespace-pre-wrap">{form.project_description}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 pt-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[var(--tds-grey-400)]" />
                <div><p className="text-[12px] text-[var(--tds-grey-500)]">계약일</p><p className="text-[13px] font-medium">{formatDate(form.contract_date)}</p></div>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[var(--tds-grey-400)]" />
                <div><p className="text-[12px] text-[var(--tds-grey-500)]">착수일</p><p className="text-[13px] font-medium">{formatDate(form.start_date)}</p></div>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[var(--tds-grey-400)]" />
                <div><p className="text-[12px] text-[var(--tds-grey-500)]">완료일</p><p className="text-[13px] font-medium">{formatDate(form.end_date)}</p></div>
              </div>
              <div>
                <p className="text-[12px] text-[var(--tds-grey-500)]">하자보수</p>
                <p className="text-[13px] font-medium">{form.warranty_months || 3}개월</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 납부 스케줄 */}
        {form.payment_detail.length > 0 && (
          <Card className="shadow-[var(--shadow-standard)] border-none">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-[16px] font-semibold text-[var(--tds-grey-900)]">
                <Banknote className="h-4 w-4" /> 납부 스케줄
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                {form.payment_detail.map((p, i) => (
                  <div key={i} className="flex items-center justify-between rounded-[12px] bg-[rgba(0,23,51,0.02)] p-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--tds-blue-50)] text-[12px] font-bold text-[var(--tds-blue-500)]">{i + 1}</span>
                      <div>
                        <p className="text-[14px] font-semibold text-[var(--tds-grey-900)]">{p.stage}</p>
                        <p className="text-[12px] text-[var(--tds-grey-500)]">{p.percentage}% · {p.due_date ? formatDate(p.due_date) : "협의"}</p>
                      </div>
                    </div>
                    <p className="text-[15px] font-bold text-[var(--tds-grey-900)] tabular-nums">{p.amount.toLocaleString()}원</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 특약사항 */}
        {form.special_terms && (
          <Card className="shadow-[var(--shadow-standard)] border-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">특약사항</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-[var(--tds-grey-700)]">{form.special_terms}</p>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  // ─── EDIT MODE ───
  return (
    <div className="space-y-6">
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={() => { setForm(contract); setIsEditing(false); }}
          className="h-[32px] rounded-[8px] text-[13px]">
          <X className="mr-1.5 h-3.5 w-3.5" /> 취소
        </Button>
        <Button size="sm" onClick={handleSave} disabled={saving}
          className="h-[32px] rounded-[8px] text-[13px] bg-[var(--tds-blue-500)] text-white hover:bg-[var(--tds-blue-600)]">
          <Save className="mr-1.5 h-3.5 w-3.5" /> {saving ? "저장 중..." : "저장"}
        </Button>
      </div>

      {/* 공급자 / 수요자 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="shadow-[var(--shadow-standard)] border-none ring-2 ring-[var(--tds-blue-200)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-[16px] font-semibold text-[var(--tds-blue-500)]">
              <Building2 className="h-4 w-4" /> 공급자 (을)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-3">
            <div className="space-y-1"><Label className={labelClass}>상호</Label><Input value={form.supplier_company} onChange={e => u("supplier_company", e.target.value)} className={inputClass} /></div>
            <div className="space-y-1"><Label className={labelClass}>대표자</Label><Input value={form.supplier_representative} onChange={e => u("supplier_representative", e.target.value)} className={inputClass} /></div>
            <div className="space-y-1"><Label className={labelClass}>사업자번호</Label><Input value={form.supplier_business_number} onChange={e => u("supplier_business_number", e.target.value)} className={inputClass} /></div>
            <div className="space-y-1"><Label className={labelClass}>주소</Label><Input value={form.supplier_address} onChange={e => u("supplier_address", e.target.value)} className={inputClass} /></div>
            <div className="space-y-1"><Label className={labelClass}>전화번호</Label><Input value={form.supplier_phone} onChange={e => u("supplier_phone", e.target.value)} className={inputClass} /></div>
          </CardContent>
        </Card>

        <Card className="shadow-[var(--shadow-standard)] border-none ring-2 ring-[var(--tds-blue-200)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-[16px] font-semibold text-[var(--tds-grey-900)]">
              <Building2 className="h-4 w-4" /> 수요자 (갑)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-3">
            <div className="space-y-1"><Label className={labelClass}>상호</Label><Input value={form.client_company} onChange={e => u("client_company", e.target.value)} className={inputClass} /></div>
            <div className="space-y-1"><Label className={labelClass}>대표자</Label><Input value={form.client_representative} onChange={e => u("client_representative", e.target.value)} className={inputClass} /></div>
            <div className="space-y-1"><Label className={labelClass}>사업자번호</Label><Input value={form.client_business_number} onChange={e => u("client_business_number", e.target.value)} className={inputClass} /></div>
            <div className="space-y-1"><Label className={labelClass}>주소</Label><Input value={form.client_address} onChange={e => u("client_address", e.target.value)} className={inputClass} /></div>
            <div className="space-y-1"><Label className={labelClass}>이메일</Label><Input value={form.client_email} onChange={e => u("client_email", e.target.value)} className={inputClass} /></div>
          </CardContent>
        </Card>
      </div>

      {/* 프로젝트 정보 */}
      <Card className="shadow-[var(--shadow-standard)] border-none ring-2 ring-[var(--tds-blue-200)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">프로젝트 정보</CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-1"><Label className={labelClass}>계약 제목</Label><Input value={form.title} onChange={e => u("title", e.target.value)} className={inputClass} /></div>
            <div className="space-y-1"><Label className={labelClass}>계약번호</Label><Input value={form.contract_number} onChange={e => u("contract_number", e.target.value)} className={inputClass} /></div>
          </div>
          <div className="space-y-1"><Label className={labelClass}>프로젝트명</Label><Input value={form.project_name} onChange={e => u("project_name", e.target.value)} className={inputClass} /></div>
          <div className="space-y-1">
            <Label className={labelClass}>프로젝트 설명</Label>
            <textarea value={form.project_description} onChange={e => u("project_description", e.target.value)} rows={3}
              className="w-full rounded-[10px] border border-[var(--tds-grey-200)] bg-white p-3 text-[14px] focus:border-[var(--tds-blue-500)] focus:outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1"><Label className={labelClass}>계약일</Label><Input type="date" value={dateToInput(form.contract_date)} onChange={e => u("contract_date", e.target.value)} className={inputClass} /></div>
            <div className="space-y-1"><Label className={labelClass}>착수일</Label><Input type="date" value={dateToInput(form.start_date)} onChange={e => u("start_date", e.target.value)} className={inputClass} /></div>
            <div className="space-y-1"><Label className={labelClass}>완료일</Label><Input type="date" value={dateToInput(form.end_date)} onChange={e => u("end_date", e.target.value)} className={inputClass} /></div>
            <div className="space-y-1"><Label className={labelClass}>하자보수(개월)</Label><Input type="number" value={form.warranty_months} onChange={e => u("warranty_months", Number(e.target.value))} className={inputClass} /></div>
          </div>
        </CardContent>
      </Card>

      {/* 납부 스케줄 */}
      {form.payment_detail.length > 0 && (
        <Card className="shadow-[var(--shadow-standard)] border-none ring-2 ring-[var(--tds-blue-200)]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-[16px] font-semibold text-[var(--tds-grey-900)]">
              <Banknote className="h-4 w-4" /> 납부 스케줄
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-3">
            {form.payment_detail.map((p, i) => (
              <div key={i} className="grid grid-cols-12 gap-3 items-end rounded-[12px] bg-[rgba(0,23,51,0.02)] p-3">
                <div className="col-span-4 space-y-1"><Label className={labelClass}>단계명</Label><Input value={p.stage} onChange={e => handlePaymentChange(i, "stage", e.target.value)} className={inputClass} /></div>
                <div className="col-span-2 space-y-1"><Label className={labelClass}>비율(%)</Label><Input type="number" value={p.percentage} onChange={e => handlePaymentChange(i, "percentage", Number(e.target.value))} className={inputClass} /></div>
                <div className="col-span-3 space-y-1"><Label className={labelClass}>금액</Label><Input readOnly value={`${p.amount.toLocaleString()}원`} className="h-[40px] rounded-[10px] bg-[var(--tds-blue-50)] text-[14px] font-bold text-[var(--tds-blue-500)] border-none" /></div>
                <div className="col-span-3 space-y-1"><Label className={labelClass}>납부일</Label><Input type="date" value={dateToInput(p.due_date)} onChange={e => handlePaymentChange(i, "due_date", e.target.value)} className={inputClass} /></div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* 특약사항 */}
      <Card className="shadow-[var(--shadow-standard)] border-none ring-2 ring-[var(--tds-blue-200)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">특약사항</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <textarea value={form.special_terms} onChange={e => u("special_terms", e.target.value)} rows={5}
            className="w-full rounded-[10px] border border-[var(--tds-grey-200)] bg-white p-3 text-[14px] leading-relaxed focus:border-[var(--tds-blue-500)] focus:outline-none" />
        </CardContent>
      </Card>
    </div>
  );
}
