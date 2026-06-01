"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Edit2, Save, X, ListPlus } from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";

interface QuoteBlock {
  category: string;
  item_name: string;
  description: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  is_optional: boolean;
}

interface ContractItemsEditorProps {
  contractId: string;
  initialItems: QuoteBlock[];
}

export default function ContractItemsEditor({ contractId, initialItems }: ContractItemsEditorProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [items, setItems] = useState<QuoteBlock[]>(initialItems);
  const [saving, setSaving] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const handleAddItem = () => {
    setItems([
      ...items,
      {
        category: "기본",
        item_name: "",
        description: "",
        unit_price: 0,
        quantity: 1,
        subtotal: 0,
        is_optional: false,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof QuoteBlock, value: string | number | boolean) => {
    const next = [...items];
    next[index] = { ...next[index], [field]: value };
    
    // 자동 계산
    if (field === "unit_price" || field === "quantity") {
      const price = Number(next[index].unit_price) || 0;
      const qty = Number(next[index].quantity) || 1;
      next[index].subtotal = price * qty;
    }
    
    setItems(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const supply_amount = items.reduce((acc, curr) => acc + (curr.subtotal || 0), 0);
      const tax_amount = Math.round(supply_amount * 0.1);
      const contract_amount = supply_amount + tax_amount;

      const { error } = await supabase
        .from("contracts")
        .update({
          items,
          supply_amount,
          tax_amount,
          contract_amount
        })
        .eq("id", contractId);

      if (error) throw error;
      
      setIsEditing(false);
      router.refresh();
    } catch (err) {
      console.error("항목 저장 오류:", err);
      alert("항목 저장에 실패했습니다.");
    } finally {
      setSaving(false);
    }
  };

  if (!isEditing) {
    return (
      <Card className="shadow-[var(--shadow-standard)] border-none">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-[16px] font-semibold text-[var(--tds-grey-900)]">
            <ListPlus className="h-4 w-4" /> 상세 계약 내역
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)} className="h-[32px] rounded-[8px] text-[13px] text-[var(--tds-blue-500)] bg-[var(--tds-blue-50)] hover:bg-[var(--tds-blue-100)]">
            <Edit2 className="mr-1.5 h-3.5 w-3.5" />
            항목 수정
          </Button>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-2">
            {items.map((item, i) => (
              <div key={i} className="flex justify-between items-center rounded-[12px] bg-[rgba(0,23,51,0.02)] p-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-bold text-[var(--tds-blue-500)]">{item.category}</span>
                    <span className="text-[14px] font-semibold text-[var(--tds-grey-900)]">{item.item_name}</span>
                    {item.is_optional && <span className="text-[10px] bg-red-50 text-red-500 px-1.5 py-0.5 rounded-[4px]">선택</span>}
                  </div>
                  <p className="mt-1 text-[13px] text-[var(--tds-grey-600)] whitespace-pre-wrap">{item.description}</p>
                </div>
                <div className="text-right">
                  <p className="text-[12px] text-[var(--tds-grey-500)]">{item.quantity} ea × {item.unit_price.toLocaleString()}원</p>
                  <p className="text-[15px] font-bold text-[var(--tds-grey-900)] tabular-nums">{item.subtotal.toLocaleString()}원</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-[var(--shadow-standard)] border-none ring-2 ring-[var(--tds-blue-500)] ring-opacity-50">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
          상세 계약 내역 수정
        </CardTitle>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => { setItems(initialItems); setIsEditing(false); }} className="h-[32px] rounded-[8px] text-[13px]">
            <X className="mr-1.5 h-3.5 w-3.5" /> 취소
          </Button>
          <Button size="sm" onClick={handleSave} disabled={saving} className="h-[32px] rounded-[8px] text-[13px] bg-[var(--tds-blue-500)] text-white hover:bg-[var(--tds-blue-600)]">
            <Save className="mr-1.5 h-3.5 w-3.5" /> {saving ? "저장 중..." : "저장"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-4">
        <div className="space-y-4">
          {items.map((item, i) => (
            <div key={i} className="flex gap-4 items-start rounded-[12px] bg-[var(--tds-grey-50)] p-4 relative group">
              <div className="flex-1 space-y-3">
                <div className="grid grid-cols-12 gap-3">
                  <div className="col-span-3 space-y-1.5">
                    <Label className="text-[12px] text-[var(--tds-grey-500)]">분류</Label>
                    <Input value={item.category} onChange={(e) => handleItemChange(i, "category", e.target.value)} className="h-[36px] bg-white rounded-[8px] text-[13px]" />
                  </div>
                  <div className="col-span-9 space-y-1.5">
                    <Label className="text-[12px] text-[var(--tds-grey-500)]">항목명</Label>
                    <Input value={item.item_name} onChange={(e) => handleItemChange(i, "item_name", e.target.value)} className="h-[36px] bg-white rounded-[8px] text-[13px]" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] text-[var(--tds-grey-500)]">상세 설명</Label>
                  <Textarea value={item.description} onChange={(e) => handleItemChange(i, "description", e.target.value)} className="bg-white rounded-[8px] text-[13px] min-h-[60px]" rows={2} />
                </div>
                <div className="grid grid-cols-12 gap-3">
                  <div className="col-span-4 space-y-1.5">
                    <Label className="text-[12px] text-[var(--tds-grey-500)]">단가(원)</Label>
                    <Input type="number" value={item.unit_price} onChange={(e) => handleItemChange(i, "unit_price", Number(e.target.value))} className="h-[36px] bg-white rounded-[8px] text-[13px]" />
                  </div>
                  <div className="col-span-3 space-y-1.5">
                    <Label className="text-[12px] text-[var(--tds-grey-500)]">수량</Label>
                    <Input type="number" value={item.quantity} onChange={(e) => handleItemChange(i, "quantity", Number(e.target.value))} className="h-[36px] bg-white rounded-[8px] text-[13px]" />
                  </div>
                  <div className="col-span-5 space-y-1.5">
                    <Label className="text-[12px] font-semibold text-[var(--tds-blue-500)]">소계</Label>
                    <Input readOnly value={`${item.subtotal.toLocaleString()}원`} className="h-[36px] bg-[var(--tds-blue-50)] font-bold text-[var(--tds-blue-500)] rounded-[8px] text-[13px] border-none" />
                  </div>
                </div>
              </div>
              <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveItem(i)} className="h-[36px] w-[36px] text-[var(--tds-red-500)] bg-white shadow-sm shrink-0">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button type="button" variant="outline" className="w-full border-dashed border-[var(--tds-grey-300)] text-[var(--tds-grey-600)] h-[44px] rounded-[10px]" onClick={handleAddItem}>
          <Plus className="mr-2 h-4 w-4" /> 새 항목 추가
        </Button>
      </CardContent>
    </Card>
  );
}
