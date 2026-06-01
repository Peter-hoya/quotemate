"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Lightbulb, CheckCircle2, ArrowRight } from "lucide-react";

interface ProposalSuggestionsProps { proposalId: string; }

interface SuggestionItem { section_type: string; original_text: string; improved_text: string; reason: string; }
interface SuggestionData { id: string; suggestions: SuggestionItem[]; }

const secLabels: Record<string, string> = { cover: "표지", intro: "도입부", scope: "범위", pricing: "견적", timeline: "일정", terms: "조건", portfolio: "포트폴리오" };

export default function ProposalSuggestions({ proposalId }: ProposalSuggestionsProps) {
  const [suggestion, setSuggestion] = useState<SuggestionData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setLoading(true); setError(null);
    try {
      const res = await fetch("/api/v1/ai/proposal-suggestion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ proposal_id: proposalId }) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || "생성 실패"); }
      const d = await res.json(); setSuggestion({ id: d.id, suggestions: d.suggestion.suggestions });
    } catch (e) { setError(e instanceof Error ? e.message : "오류 발생"); } finally { setLoading(false); }
  }

  if (!suggestion) return (
    <div className="space-y-4">
      <div className="flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-[var(--tds-grey-300)] py-12">
        <Lightbulb className="h-10 w-10 text-[var(--tds-grey-300)]" />
        <p className="mt-3 text-[14px] font-medium text-[var(--tds-grey-700)]">제안서 개선안을 받아보세요</p>
        <p className="mt-1 text-[13px] text-[var(--tds-grey-500)]">AI가 제안서 내용을 분석하여 더 설득력 있게 개선합니다</p>
        <Button onClick={handleGenerate} disabled={loading} className="mt-4 h-[40px] rounded-[12px] bg-gradient-to-r from-[#a234c7] to-[#3182f6] text-[14px] font-semibold text-white">
          {loading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Lightbulb className="mr-1.5 h-4 w-4" />}
          {loading ? "분석 중..." : "제안서 AI 개선"}
        </Button>
      </div>
      {error && <div className="rounded-[12px] bg-[rgba(240,68,82,0.08)] p-3 text-[13px] text-[var(--tds-red-500)]">{error}</div>}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-[var(--tds-green-500)]" />
          <span className="text-[13px] font-medium text-[var(--tds-grey-700)]">{suggestion.suggestions.length}개 섹션 개선 제안</span>
        </div>
        <Button variant="ghost" size="sm" onClick={handleGenerate} disabled={loading} className="h-[32px] rounded-[8px] text-[12px] text-[var(--tds-grey-500)]">
          {loading ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : null} 재생성
        </Button>
      </div>
      {error && <div className="rounded-[12px] bg-[rgba(240,68,82,0.08)] p-3 text-[13px] text-[var(--tds-red-500)]">{error}</div>}

      <div className="space-y-3">
        {suggestion.suggestions.map((s, i) => (
          <div key={i} className="rounded-[12px] border border-[var(--tds-grey-200)] bg-white p-3 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <span className="rounded-full bg-[var(--tds-blue-50)] px-2 py-0.5 text-[11px] font-medium text-[var(--tds-blue-500)]">{secLabels[s.section_type] || s.section_type}</span>
              <p className="text-[11px] text-[var(--tds-grey-500)]">💡 {s.reason}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-[8px] bg-[var(--tds-grey-50)] p-2">
                <p className="mb-1 text-[11px] font-medium text-[var(--tds-grey-400)]">원본</p>
                <p className="whitespace-pre-wrap text-[12px] text-[var(--tds-grey-500)] line-clamp-3 hover:line-clamp-none">{s.original_text}</p>
              </div>
              <div className="rounded-[8px] bg-[rgba(49,130,246,0.03)] p-2 border border-[rgba(49,130,246,0.1)]">
                <p className="mb-1 text-[11px] font-medium text-[var(--tds-blue-500)]">개선안</p>
                <p className="whitespace-pre-wrap text-[12px] text-[var(--tds-grey-900)]">{s.improved_text}</p>
              </div>
            </div>
            {/* TODO: 적용 버튼 기능 (부모 컴포넌트로 이벤트 전달) */}
          </div>
        ))}
      </div>
    </div>
  );
}
