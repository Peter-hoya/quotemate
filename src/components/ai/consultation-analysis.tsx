"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, RefreshCw, CheckCircle2, TrendingUp, Shield, Lightbulb, DollarSign, Clock, AlertTriangle } from "lucide-react";

interface ConsultationAnalysisProps { leadId: string; }

interface AnalysisData {
  id: string; summary: string;
  key_requirements: Array<{ category: string; description: string; priority: string }>;
  risk_factors: Array<{ factor: string; severity: string; mitigation: string }>;
  recommendations: Array<{ title: string; description: string; impact: string }>;
  estimated_budget: { min: number; max: number; currency: string; confidence: number };
  estimated_timeline: { min_days: number; max_days: number; confidence: number };
  confidence_score: number;
}

const catLabels: Record<string, string> = { design: "디자인", development: "개발", content: "콘텐츠", marketing: "마케팅", maintenance: "유지보수" };
const prioColors: Record<string, string> = { high: "bg-[rgba(240,68,82,0.08)] text-[var(--tds-red-500)]", medium: "bg-[rgba(255,152,0,0.08)] text-[#f59e0b]", low: "bg-[var(--tds-grey-100)] text-[var(--tds-grey-600)]" };

export default function ConsultationAnalysis({ leadId }: ConsultationAnalysisProps) {
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/v1/ai/consultation?lead_id=${leadId}`);
        if (res.ok) { const d = await res.json(); if (d.analysis) setAnalysis(d.analysis); }
      } catch { /* ignore */ } finally { setFetching(false); }
    })();
  }, [leadId]);

  async function handleAnalyze() {
    setLoading(true); setError(null);
    try {
      const res = await fetch("/api/v1/ai/consultation", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lead_id: leadId }) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || "분석 실패"); }
      const d = await res.json(); setAnalysis(d.analysis);
    } catch (e) { setError(e instanceof Error ? e.message : "오류 발생"); } finally { setLoading(false); }
  }

  if (fetching) return <div className="flex items-center justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-[var(--tds-grey-400)]" /></div>;

  if (!analysis) return (
    <div className="space-y-4">
      <div className="flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-[var(--tds-grey-300)] py-12">
        <TrendingUp className="h-10 w-10 text-[var(--tds-grey-300)]" />
        <p className="mt-3 text-[14px] font-medium text-[var(--tds-grey-700)]">아직 AI 분석이 없어요</p>
        <p className="mt-1 text-[13px] text-[var(--tds-grey-500)]">상담 내용을 AI가 분석하여 핵심 인사이트를 제공합니다</p>
        <Button onClick={handleAnalyze} disabled={loading} className="mt-4 h-[40px] rounded-[12px] bg-gradient-to-r from-[#a234c7] to-[#3182f6] text-[14px] font-semibold text-white">
          {loading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <TrendingUp className="mr-1.5 h-4 w-4" />}
          {loading ? "분석 중..." : "AI 분석 실행"}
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
          <span className="text-[13px] font-medium text-[var(--tds-grey-700)]">신뢰도 {Math.round(analysis.confidence_score * 100)}%</span>
        </div>
        <Button variant="ghost" size="sm" onClick={handleAnalyze} disabled={loading} className="h-[32px] rounded-[8px] text-[12px] text-[var(--tds-grey-500)]">
          {loading ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <RefreshCw className="mr-1 h-3 w-3" />} 재분석
        </Button>
      </div>
      {error && <div className="rounded-[12px] bg-[rgba(240,68,82,0.08)] p-3 text-[13px] text-[var(--tds-red-500)]">{error}</div>}

      <Card className="border-none shadow-[var(--shadow-subtle)]"><CardContent className="p-4"><p className="text-[14px] leading-relaxed text-[var(--tds-grey-800)]">{analysis.summary}</p></CardContent></Card>

      <div>
        <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-[var(--tds-grey-900)]"><CheckCircle2 className="h-4 w-4 text-[var(--tds-blue-500)]" /> 핵심 요구사항</h3>
        <div className="space-y-2">
          {analysis.key_requirements.map((r, i) => (
            <div key={i} className="rounded-[10px] bg-[rgba(0,23,51,0.02)] p-3">
              <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${prioColors[r.priority]}`}>{catLabels[r.category] || r.category}</span>
              <p className="mt-1 text-[13px] text-[var(--tds-grey-700)]">{r.description}</p>
            </div>
          ))}
        </div>
      </div>

      {analysis.risk_factors.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-[var(--tds-grey-900)]"><Shield className="h-4 w-4 text-[var(--tds-red-500)]" /> 위험 요소</h3>
          <div className="space-y-2">
            {analysis.risk_factors.map((r, i) => (
              <div key={i} className="rounded-[10px] border border-[rgba(240,68,82,0.15)] bg-[rgba(240,68,82,0.03)] p-3">
                <div className="flex items-center gap-2"><AlertTriangle className="h-3.5 w-3.5 text-[var(--tds-red-500)]" /><span className="text-[13px] font-medium text-[var(--tds-grey-900)]">{r.factor}</span></div>
                <p className="mt-1 text-[12px] text-[var(--tds-grey-600)]">💡 {r.mitigation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {analysis.recommendations.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-[var(--tds-grey-900)]"><Lightbulb className="h-4 w-4 text-[#f59e0b]" /> 추천 사항</h3>
          <div className="space-y-2">
            {analysis.recommendations.map((r, i) => (
              <div key={i} className="rounded-[10px] bg-[rgba(255,195,66,0.06)] p-3">
                <p className="text-[13px] font-medium text-[var(--tds-grey-900)]">{r.title}</p>
                <p className="mt-0.5 text-[12px] text-[var(--tds-grey-600)]">{r.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Card className="border-none shadow-[var(--shadow-subtle)]"><CardContent className="p-3 text-center">
          <DollarSign className="mx-auto h-5 w-5 text-[var(--tds-blue-500)]" />
          <p className="mt-1 text-[11px] text-[var(--tds-grey-500)]">예상 예산</p>
          <p className="mt-0.5 text-[14px] font-bold text-[var(--tds-grey-900)] tabular-nums">{(analysis.estimated_budget.min / 10000).toFixed(0)}~{(analysis.estimated_budget.max / 10000).toFixed(0)}만원</p>
        </CardContent></Card>
        <Card className="border-none shadow-[var(--shadow-subtle)]"><CardContent className="p-3 text-center">
          <Clock className="mx-auto h-5 w-5 text-[var(--tds-green-500)]" />
          <p className="mt-1 text-[11px] text-[var(--tds-grey-500)]">예상 일정</p>
          <p className="mt-0.5 text-[14px] font-bold text-[var(--tds-grey-900)] tabular-nums">{analysis.estimated_timeline.min_days}~{analysis.estimated_timeline.max_days}일</p>
        </CardContent></Card>
      </div>
    </div>
  );
}
