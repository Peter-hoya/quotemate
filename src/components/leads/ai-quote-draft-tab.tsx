"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { generateQuoteDraftAction, applyQuoteDraftAction } from "@/app/actions/ai-actions";
import { Sparkles, Loader2, CheckSquare, Square, FileText, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

interface AiQuoteDraftTabProps {
  leadId: string;
  consultationAnalysisId: string | null;
  initialDraft?: any;
}

export default function AiQuoteDraftTab({ leadId, consultationAnalysisId, initialDraft }: AiQuoteDraftTabProps) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [draftData, setDraftData] = useState<any>(initialDraft || null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);

  const handleGenerate = async () => {
    if (!consultationAnalysisId) {
      alert("먼저 AI 상담 분석을 진행해주세요.");
      return;
    }
    
    try {
      setIsGenerating(true);
      const res = await generateQuoteDraftAction(leadId, consultationAnalysisId);
      setDraftData({ ...res.draft, id: res.id });
      
      // 기본적으로 모든 'required' 항목을 선택
      if (res.draft.items) {
        const requiredIds = res.draft.items
          .filter((item: any) => item.required_type === "required")
          .map((item: any) => item.title); // 고유 식별자로 title 사용
        setSelectedItemIds(requiredIds);
      }
    } catch (error) {
      console.error(error);
      alert("초안 생성 중 오류가 발생했습니다.");
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleItem = (name: string) => {
    if (selectedItemIds.includes(name)) {
      setSelectedItemIds(selectedItemIds.filter(id => id !== name));
    } else {
      setSelectedItemIds([...selectedItemIds, name]);
    }
  };

  const handleApply = async () => {
    if (!draftData || selectedItemIds.length === 0) {
      alert("적용할 항목을 하나 이상 선택해주세요.");
      return;
    }

    const selectedItems = draftData.items.filter((item: any) => 
      selectedItemIds.includes(item.title)
    );

    try {
      setIsApplying(true);
      const quote = await applyQuoteDraftAction(leadId, draftData.id, selectedItems);
      alert("견적서가 성공적으로 생성되었습니다!");
      router.push(`/dashboard/quotes/${quote.id}`);
    } catch (error) {
      console.error(error);
      alert("견적 적용 중 오류가 발생했습니다.");
    } finally {
      setIsApplying(false);
    }
  };

  if (!draftData && !isGenerating) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border rounded-lg border-dashed">
        <FileText className="h-10 w-10 text-[var(--tds-blue-500)] mb-4" />
        <h3 className="text-lg font-semibold mb-2 text-[var(--tds-grey-900)]">AI 견적 초안 생성</h3>
        <p className="text-sm text-[var(--tds-grey-500)] mb-6 max-w-md">
          상담 분석 결과를 바탕으로 고객에게 필요한 견적 항목을 추천받고 초안을 생성합니다.
        </p>
        <Button 
          onClick={handleGenerate} 
          disabled={!consultationAnalysisId}
          className="bg-[var(--tds-blue-500)] hover:bg-[var(--tds-blue-600)] text-white rounded-[12px]"
        >
          초안 추천받기
        </Button>
        {!consultationAnalysisId && (
          <p className="text-xs text-[var(--tds-red-500)] mt-2">* AI 상담 분석을 먼저 완료해야 합니다.</p>
        )}
      </div>
    );
  }

  if (isGenerating) {
    return (
      <div className="flex flex-col items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--tds-blue-500)] mb-4" />
        <p className="text-[var(--tds-grey-600)] font-medium">상담 분석을 바탕으로 최적의 견적 초안을 구성 중입니다...</p>
      </div>
    );
  }

  const items = draftData.items || [];
  const totalPrice = items
    .filter((item: any) => selectedItemIds.includes(item.title))
    .reduce((sum: number, item: any) => sum + (item.recommended_unit_price * item.recommended_quantity), 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-[18px] font-bold text-[var(--tds-grey-900)]">AI 견적 초안</h3>
          <p className="text-[13px] text-[var(--tds-grey-500)] mt-1">원하는 항목을 선택하여 실제 견적서를 생성하세요.</p>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-[15px] font-bold text-[var(--tds-grey-900)]">
            선택 합계: <span className="text-[var(--tds-blue-600)]">{totalPrice.toLocaleString()}원</span> (VAT 별도)
          </p>
          <Button 
            onClick={handleApply} 
            disabled={isApplying || selectedItemIds.length === 0}
            className="bg-[var(--tds-blue-500)] hover:bg-[var(--tds-blue-600)] text-white rounded-[12px] flex items-center gap-2"
          >
            {isApplying ? <Loader2 className="h-4 w-4 animate-spin" /> : "선택 항목으로 견적서 생성"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item: any, index: number) => {
          const isSelected = selectedItemIds.includes(item.title);
          return (
            <Card 
              key={index} 
              className={`cursor-pointer transition-all ${isSelected ? 'border-[var(--tds-blue-500)] ring-1 ring-[var(--tds-blue-500)] bg-[var(--tds-blue-50)]/50' : 'border-[var(--tds-grey-200)] hover:border-[var(--tds-grey-300)]'}`}
              onClick={() => toggleItem(item.title)}
            >
              <CardContent className="p-4 flex gap-3">
                <div className="pt-1">
                  {isSelected ? (
                    <CheckSquare className="h-5 w-5 text-[var(--tds-blue-500)]" />
                  ) : (
                    <Square className="h-5 w-5 text-[var(--tds-grey-300)]" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-[12px] font-medium text-[var(--tds-grey-500)]">{item.category}</span>
                    {item.required_type === "optional" ? (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--tds-grey-100)] text-[var(--tds-grey-600)]">선택</span>
                    ) : (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--tds-blue-100)] text-[var(--tds-blue-700)]">필수</span>
                    )}
                  </div>
                  <h4 className="text-[15px] font-bold text-[var(--tds-grey-900)] mb-1">{item.title}</h4>
                  <p className="text-[13px] text-[var(--tds-grey-600)] mb-3 line-clamp-2">{item.description}</p>
                  
                  <div className="flex justify-between items-center mt-auto pt-2 border-t border-[var(--tds-grey-200)]/60">
                    <span className="text-[12px] text-[var(--tds-grey-500)]">수량: {item.recommended_quantity}</span>
                    <span className="text-[14px] font-bold text-[var(--tds-grey-900)]">
                      {(item.recommended_unit_price * item.recommended_quantity).toLocaleString()}원
                    </span>
                  </div>
                  {item.needs_confirmation && (
                    <p className="text-[11px] text-[var(--tds-red-500)] mt-2 font-medium">* 단가 확인 필요 (추정치)</p>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
