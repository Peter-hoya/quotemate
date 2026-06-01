"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronRight, FileText, Trash2, X, CheckSquare, Square, Plus } from "lucide-react";
import { useRouter } from "next/navigation";

const statusMap: Record<string, { label: string; className: string }> = {
  draft: { label: "초안", className: "bg-[var(--tds-grey-100)] text-[var(--tds-grey-600)]" },
  sent: { label: "발송됨", className: "bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)]" },
  viewed: { label: "열람됨", className: "bg-[var(--tds-green-50)] text-[var(--tds-green-500)]" },
  accepted: { label: "수락", className: "bg-[var(--tds-green-50)] text-[var(--tds-green-500)]" },
  rejected: { label: "거절", className: "bg-[var(--tds-red-50)] text-[var(--tds-red-500)]" },
  expired: { label: "만료", className: "bg-[var(--tds-red-50)] text-[var(--tds-red-500)]" },
};

interface QuoteListClientProps {
  initialQuotes: any[];
}

export default function QuoteListClient({ initialQuotes }: QuoteListClientProps) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  const toggleSelection = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`선택한 ${selectedIds.length}개의 견적서를 정말 삭제하시겠습니까? 삭제 시 복구할 수 없습니다.`)) return;

    setDeleting(true);
    try {
      const res = await fetch("/api/v1/quotes/batch-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "삭제 실패");
      }

      setSelectionMode(false);
      setSelectedIds([]);
      router.refresh();
    } catch (err) {
      console.error("일괄 삭제 오류:", err);
      alert("견적서를 삭제하는 중 오류가 발생했습니다.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">견적 관리</h1>
          <p className="mt-1 text-[14px] text-[var(--tds-grey-500)]">
            생성된 견적 {initialQuotes.length}건
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/leads/new">
            <Button
              className="h-[36px] rounded-[10px] bg-[var(--tds-blue-500)] text-[13px] font-semibold text-white hover:bg-[var(--tds-blue-600)]"
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              새 상담 시작
            </Button>
          </Link>
          {initialQuotes.length > 0 && (
            selectionMode ? (
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => { setSelectionMode(false); setSelectedIds([]); }} 
                  disabled={deleting} 
                  className="h-[36px] rounded-[10px] text-[13px] border-[var(--tds-grey-200)] hover:bg-[var(--tds-grey-50)]"
                >
                  <X className="mr-1.5 h-4 w-4 text-[var(--tds-grey-500)]" /> 취소
                </Button>
                <Button 
                  variant="destructive" 
                  size="sm" 
                  onClick={handleDeleteSelected} 
                  disabled={deleting || selectedIds.length === 0} 
                  className="h-[36px] rounded-[10px] text-[13px] text-white bg-[var(--tds-red-500)] hover:bg-[var(--tds-red-600)] shadow-sm disabled:opacity-50 disabled:bg-[var(--tds-grey-200)] disabled:text-[var(--tds-grey-500)]"
                >
                  <Trash2 className="mr-1.5 h-4 w-4" /> 
                  {selectedIds.length > 0 ? `삭제 (${selectedIds.length})` : "삭제"}
                </Button>
              </div>
            ) : (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setSelectionMode(true)} 
                className="h-[36px] rounded-[10px] text-[13px] border-[var(--tds-grey-200)] text-[var(--tds-grey-700)] hover:bg-[var(--tds-red-50)] hover:text-[var(--tds-red-500)] transition-colors"
              >
                <Trash2 className="mr-1.5 h-4 w-4" /> 선택하여 삭제
              </Button>
            )
          )}
        </div>
      </div>

      {initialQuotes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <FileText className="h-12 w-12 text-[var(--tds-grey-300)]" />
          <p className="mt-3 text-[14px] text-[var(--tds-grey-700)]">아직 견적이 없어요</p>
          <p className="mt-1 text-[13px] text-[var(--tds-grey-500)]">
            상담을 먼저 입력하고 AI 견적을 생성해보세요
          </p>
          <Link href="/dashboard/leads/new" className="mt-4">
            <Button
              variant="outline"
              className="rounded-[12px] border-none bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)] text-[14px] font-semibold"
            >
              새 상담 시작하기
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {initialQuotes.map((quote) => {
            const st = statusMap[quote.status] || statusMap.draft;
            const isSelected = selectedIds.includes(quote.id);
            
            return (
              <div key={quote.id} className="block relative">
                <Card className={`border-none transition-all duration-[var(--motion-fast)] shadow-[var(--shadow-subtle)] hover:shadow-[var(--shadow-standard)]`}>
                  <CardContent className="flex items-center gap-4 p-4">
                    {selectionMode && (
                      <div 
                        className="shrink-0 transition-colors cursor-pointer p-1" 
                        onClick={(e) => toggleSelection(quote.id, e)}
                      >
                        {isSelected ? (
                          <CheckSquare className="h-5 w-5 text-[var(--tds-red-500)]" />
                        ) : (
                          <Square className="h-5 w-5 text-[var(--tds-grey-300)] hover:text-[var(--tds-grey-400)]" />
                        )}
                      </div>
                    )}
                    
                    <Link 
                      href={selectionMode ? "#" : `/dashboard/quotes/${quote.id}`} 
                      className="flex-1 min-w-0 flex items-center justify-between outline-none"
                      onClick={(e) => {
                        if (selectionMode) {
                          toggleSelection(quote.id, e);
                        }
                      }}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-[15px] font-semibold text-[var(--tds-grey-900)] truncate">
                            {quote.title}
                          </p>
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium shrink-0 ${st.className}`}>
                            {st.label}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[13px] text-[var(--tds-grey-500)]">
                          {quote.leads && (
                            <>
                              <span>{quote.leads.company_name}</span>
                              <span>·</span>
                            </>
                          )}
                          <span>{new Date(quote.created_at).toLocaleDateString("ko-KR")}</span>
                          {quote.valid_until && (
                            <>
                              <span>·</span>
                              <span>만료 {new Date(quote.valid_until).toLocaleDateString("ko-KR")}</span>
                            </>
                          )}
                        </div>
                      </div>
                      
                      <div className="text-right shrink-0">
                        <p className="text-[16px] font-bold text-[var(--tds-blue-500)] tabular-nums">
                          {quote.final_price?.toLocaleString()}원
                        </p>
                        <p className="text-[12px] text-[var(--tds-grey-400)]">부가세 포함</p>
                      </div>
                      
                      {!selectionMode && (
                        <div className="flex items-center gap-1 shrink-0 ml-4">
                          <ChevronRight className="h-5 w-5 text-[var(--tds-grey-400)]" />
                        </div>
                      )}
                    </Link>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
