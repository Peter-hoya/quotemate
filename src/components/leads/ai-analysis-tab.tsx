"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { analyzeConsultationAction } from "@/app/actions/ai-actions";
import { Sparkles, Loader2, AlertCircle, TrendingUp, TrendingDown, HelpCircle, CheckCircle2 } from "lucide-react";

interface AiAnalysisTabProps {
  leadId: string;
  initialAnalysis?: any;
}

export default function AiAnalysisTab({ leadId, initialAnalysis }: AiAnalysisTabProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<any>(initialAnalysis?.result_json || null);

  const handleAnalyze = async () => {
    try {
      setIsAnalyzing(true);
      const res = await analyzeConsultationAction(leadId);
      setAnalysis(res.analysis);
    } catch (error) {
      console.error(error);
      alert("분석 중 오류가 발생했습니다.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!analysis && !isAnalyzing) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border rounded-lg border-dashed">
        <Sparkles className="h-10 w-10 text-[var(--tds-blue-500)] mb-4" />
        <h3 className="text-lg font-semibold mb-2 text-[var(--tds-grey-900)]">AI 상담 분석을 시작해보세요</h3>
        <p className="text-sm text-[var(--tds-grey-500)] mb-6 max-w-md">
          고객의 상담 내용을 기반으로 비즈니스 목표, 필수 요구 기능, 예산 및 일정 리스크를 자동 분석합니다.
        </p>
        <Button onClick={handleAnalyze} className="bg-[var(--tds-blue-500)] hover:bg-[var(--tds-blue-600)] text-white rounded-[12px]">
          분석 시작하기
        </Button>
      </div>
    );
  }

  if (isAnalyzing) {
    return (
      <div className="flex flex-col items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--tds-blue-500)] mb-4" />
        <p className="text-[var(--tds-grey-600)] font-medium">상담 내용을 분석 중입니다...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-[18px] font-bold text-[var(--tds-grey-900)]">AI 상담 분석 결과</h3>
        <Button variant="outline" size="sm" onClick={handleAnalyze} className="rounded-[12px]">
          다시 분석하기
        </Button>
      </div>

      <Card className="shadow-none border border-[var(--tds-grey-200)]">
        <CardHeader className="bg-[var(--tds-blue-50)] rounded-t-xl pb-4">
          <CardTitle className="text-[16px] text-[var(--tds-blue-700)] flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            핵심 요약
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <p className="text-[15px] leading-relaxed text-[var(--tds-grey-800)] font-medium">
            {analysis.summary_for_user}
          </p>
          <div className="mt-4 p-4 bg-[var(--tds-grey-50)] rounded-lg text-[14px] text-[var(--tds-grey-700)]">
            <span className="font-semibold text-[var(--tds-grey-900)]">추천 제안 방향: </span>
            {analysis.recommended_direction}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 리스크 및 신호 */}
        <Card className="shadow-none border border-[var(--tds-grey-200)]">
          <CardHeader>
            <CardTitle className="text-[15px]">예산 및 일정 신호</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-full ${analysis.budget_signal.type === 'low' ? 'bg-red-50 text-red-500' : 'bg-green-50 text-green-500'}`}>
                {analysis.budget_signal.type === 'low' ? <TrendingDown className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[var(--tds-grey-900)]">
                  예산: {analysis.budget_signal.type.toUpperCase()}
                </p>
                <p className="text-[13px] text-[var(--tds-grey-500)] mt-1">{analysis.budget_signal.evidence || "근거 없음"}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-full ${analysis.timeline_signal.type === 'urgent' ? 'bg-orange-50 text-orange-500' : 'bg-blue-50 text-blue-500'}`}>
                <AlertCircle className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[var(--tds-grey-900)]">
                  일정: {analysis.timeline_signal.type.toUpperCase()}
                </p>
                <p className="text-[13px] text-[var(--tds-grey-500)] mt-1">{analysis.timeline_signal.evidence || "근거 없음"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 누락 질문 */}
        <Card className="shadow-none border border-[var(--tds-grey-200)]">
          <CardHeader>
            <CardTitle className="text-[15px] flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-[var(--tds-red-500)]" />
              누락 질문 (추가 확인 필요)
            </CardTitle>
            <CardDescription className="text-[12px]">다음 사항들을 고객에게 추가로 확인하세요.</CardDescription>
          </CardHeader>
          <CardContent>
            {analysis.missing_questions && analysis.missing_questions.length > 0 ? (
              <ul className="space-y-2">
                {analysis.missing_questions.map((q: string, i: number) => (
                  <li key={i} className="text-[13px] text-[var(--tds-grey-700)] flex items-start gap-2 bg-[var(--tds-grey-50)] p-2 rounded-md">
                    <span className="text-[var(--tds-red-500)] font-bold">Q.</span>
                    {q}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-[var(--tds-grey-500)] flex items-center gap-1">
                <CheckCircle2 className="h-4 w-4 text-green-500" /> 누락된 주요 질문이 없습니다.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
