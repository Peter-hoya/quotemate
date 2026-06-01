"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Pencil, Save, X, ClipboardCheck, Trash2, Plus
} from "lucide-react";
import DeleteQuoteButton from "@/components/quote/delete-quote-button";

interface QuoteBlock {
  id: string;
  category: string;
  item_name: string;
  description: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  is_optional: boolean;
  sort_order: number;
}

interface QuoteEditorProps {
  quoteId: string;
  leadId: string | null;
  initialBlocks: QuoteBlock[];
  totalPrice: number;
  finalPrice: number;
}

const categoryLabels: Record<string, string> = {
  design: "디자인",
  development: "개발",
  content: "콘텐츠",
  marketing: "마케팅",
  maintenance: "유지보수",
};

const categoryColors: Record<string, string> = {
  design: "bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)]",
  development: "bg-[var(--tds-green-50)] text-[var(--tds-green-500)]",
  content: "bg-[rgba(255,152,0,0.08)] text-[#f59e0b]",
  marketing: "bg-[var(--tds-grey-100)] text-[var(--tds-grey-600)]",
  maintenance: "bg-[rgba(240,68,82,0.08)] text-[var(--tds-red-500)]",
};

export default function QuoteEditor({
  quoteId,
  leadId,
  initialBlocks,
  totalPrice: initTotal,
  finalPrice: initFinal,
}: QuoteEditorProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [blocks, setBlocks] = useState<QuoteBlock[]>(initialBlocks);

  // 카테고리별 그룹핑
  const grouped = blocks.reduce<Record<string, QuoteBlock[]>>((acc, block) => {
    if (!acc[block.category]) acc[block.category] = [];
    acc[block.category].push(block);
    return acc;
  }, {});

  const requiredBlocks = blocks.filter((b) => !b.is_optional);
  const optionalBlocks = blocks.filter((b) => b.is_optional);
  const requiredTotal = requiredBlocks.reduce((s, b) => s + b.subtotal, 0);
  const optionalTotal = optionalBlocks.reduce((s, b) => s + b.subtotal, 0);
  const taxAmount = Math.round(requiredTotal * 0.1);
  const finalPrice = requiredTotal + taxAmount;

  function updateBlock(id: string, field: keyof QuoteBlock, value: string | number | boolean) {
    setBlocks((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const updated = { ...b, [field]: value };
        if (field === "unit_price" || field === "quantity") {
          updated.subtotal = updated.unit_price * updated.quantity;
        }
        return updated;
      })
    );
  }

  function handleAddBlock(category: string) {
    const newBlock: QuoteBlock = {
      id: `new-${crypto.randomUUID()}`,
      category,
      item_name: "새 항목",
      description: "",
      unit_price: 0,
      quantity: 1,
      subtotal: 0,
      is_optional: false,
      sort_order: 999,
    };
    setBlocks((prev) => [...prev, newBlock]);
  }

  function handleRemoveBlock(id: string) {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/quotes/${quoteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blocks }),
      });
      if (!res.ok) throw new Error("저장 실패");
      setEditing(false);
      router.refresh();
    } catch (err) {
      console.error(err);
      alert("저장에 실패했습니다.");
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setBlocks(initialBlocks);
    setEditing(false);
  }

  function handleCreateContract() {
    const params = new URLSearchParams({ quote_id: quoteId });
    if (leadId) params.set("lead_id", leadId);
    router.push(`/dashboard/contracts/new?${params.toString()}`);
  }

  return (
    <div className="space-y-4">
      {/* 편집 / 계약서 버튼 */}
      <div className="flex items-center justify-between">
        <h2 className="text-[16px] font-semibold text-[var(--tds-grey-900)]">견적 항목</h2>
        <div className="flex gap-2">
          {editing ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancel}
                className="rounded-[10px] text-[13px]"
              >
                <X className="mr-1 h-3.5 w-3.5" />
                취소
              </Button>
              <Button
                size="sm"
                disabled={saving}
                onClick={handleSave}
                className="rounded-[10px] bg-[var(--tds-blue-500)] text-[13px] text-white hover:bg-[var(--tds-blue-600)]"
              >
                <Save className="mr-1 h-3.5 w-3.5" />
                {saving ? "저장 중..." : "저장"}
              </Button>
            </>
          ) : (
            <>
              <DeleteQuoteButton quoteId={quoteId} title="현재" />

              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditing(true)}
                className="rounded-[10px] text-[13px] border-[var(--tds-grey-200)]"
              >
                <Pencil className="mr-1 h-3.5 w-3.5" />
                수정
              </Button>
              <Button
                size="sm"
                onClick={handleCreateContract}
                className="rounded-[10px] bg-[var(--tds-grey-900)] text-[13px] text-white hover:bg-[var(--tds-grey-800)]"
              >
                <ClipboardCheck className="mr-1 h-3.5 w-3.5" />
                계약서 만들기
              </Button>
            </>
          )}
        </div>
      </div>

      {/* 가격 요약 (편집 모드에서 실시간) */}
      {editing && (
        <Card className="border-2 border-dashed border-[var(--tds-blue-300)] shadow-none bg-[var(--tds-blue-50)]">
          <CardContent className="p-4">
            <div className="grid grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-[11px] text-[var(--tds-grey-500)]">필수 합계</p>
                <p className="text-[16px] font-bold tabular-nums">{requiredTotal.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--tds-grey-500)]">선택 합계</p>
                <p className="text-[16px] font-bold text-[var(--tds-grey-500)] tabular-nums">+{optionalTotal.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--tds-grey-500)]">부가세</p>
                <p className="text-[16px] font-bold tabular-nums">{taxAmount.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--tds-blue-500)]">최종</p>
                <p className="text-[18px] font-bold text-[var(--tds-blue-500)] tabular-nums">{finalPrice.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 블록 리스트 */}
      {Object.entries(grouped).map(([category, items]) => (
        <Card key={category} className="shadow-[var(--shadow-standard)] border-none">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium ${categoryColors[category] || categoryColors.marketing}`}>
                {categoryLabels[category] || category}
              </span>
              <span className="text-[13px] text-[var(--tds-grey-500)]">
                {items.reduce((s, b) => s + b.subtotal, 0).toLocaleString()}원
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-3">
              {items.map((block) =>
                editing ? (
                  /* 편집 모드 */
                  <div
                    key={block.id}
                    className="rounded-[12px] border border-[var(--tds-blue-200)] bg-[rgba(49,130,246,0.03)] p-4 space-y-3"
                  >
                    <Input
                      value={block.item_name}
                      onChange={(e) => updateBlock(block.id, "item_name", e.target.value)}
                      className="h-[36px] rounded-[8px] border-[var(--tds-grey-200)] text-[14px] font-semibold"
                    />
                    <Input
                      value={block.description}
                      onChange={(e) => updateBlock(block.id, "description", e.target.value)}
                      className="h-[36px] rounded-[8px] border-[var(--tds-grey-200)] text-[13px]"
                    />
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <label className="text-[11px] text-[var(--tds-grey-500)]">단가</label>
                        <Input
                          type="number"
                          value={block.unit_price}
                          onChange={(e) => updateBlock(block.id, "unit_price", Number(e.target.value))}
                          className="h-[36px] rounded-[8px] border-[var(--tds-grey-200)] text-[14px] tabular-nums"
                        />
                      </div>
                      <div className="w-[80px]">
                        <label className="text-[11px] text-[var(--tds-grey-500)]">수량</label>
                        <Input
                          type="number"
                          value={block.quantity}
                          onChange={(e) => updateBlock(block.id, "quantity", Number(e.target.value))}
                          className="h-[36px] rounded-[8px] border-[var(--tds-grey-200)] text-[14px]"
                        />
                      </div>
                      <div className="w-[110px] text-right">
                        <label className="text-[11px] text-[var(--tds-grey-500)]">소계</label>
                        <p className="text-[15px] font-bold text-[var(--tds-grey-900)] tabular-nums mt-1">
                          {block.subtotal.toLocaleString()}원
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 mt-3">
                        <input
                          type="checkbox"
                          checked={block.is_optional}
                          onChange={(e) => updateBlock(block.id, "is_optional", e.target.checked)}
                          className="h-4 w-4 rounded accent-[var(--tds-blue-500)]"
                        />
                        <span className="text-[12px] text-[var(--tds-grey-500)]">선택</span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveBlock(block.id)}
                        className="h-[36px] w-[36px] shrink-0 text-[var(--tds-red-500)] ml-2 mt-3"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* 보기 모드 */
                  <div
                    key={block.id}
                    className={`flex items-start justify-between rounded-[12px] p-4 ${
                      block.is_optional
                        ? "border border-dashed border-[var(--tds-grey-300)] bg-[var(--tds-grey-50)]"
                        : "bg-[rgba(0,23,51,0.02)]"
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[14px] font-semibold text-[var(--tds-grey-900)]">
                          {block.item_name}
                        </p>
                        {block.is_optional && (
                          <span className="text-[11px] text-[var(--tds-grey-400)]">선택</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[13px] text-[var(--tds-grey-600)]">
                        {block.description}
                      </p>
                    </div>
                    <div className="ml-4 text-right shrink-0">
                      <p className="text-[15px] font-bold text-[var(--tds-grey-900)] tabular-nums">
                        {block.subtotal.toLocaleString()}원
                      </p>
                      <p className="text-[12px] text-[var(--tds-grey-400)] tabular-nums">
                        {block.unit_price.toLocaleString()} × {block.quantity}
                      </p>
                    </div>
                  </div>
                )
              )}
              {editing && (
                <div className="pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddBlock(category)}
                    className="w-full rounded-[10px] border-dashed border-[var(--tds-grey-300)] text-[13px] text-[var(--tds-grey-600)]"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    항목 추가
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
