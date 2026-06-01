"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Sparkles, Loader2 } from "lucide-react";
import Link from "next/link";

export default function GenerateQuotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leadId, setLeadId] = useState<string | null>(null);

  // Unwrap params
  if (!leadId) {
    params.then((p) => setLeadId(p.id));
  }

  async function handleGenerate() {
    if (!leadId) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/v1/quotes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_id: leadId }),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "견적 생성에 실패했습니다.");
        setLoading(false);
        return;
      }

      const { quote } = await res.json();
      router.push(`/dashboard/quotes/${quote.id}`);
    } catch {
      setError("서버 연결에 실패했습니다.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/dashboard/leads/${leadId}`}>
          <Button variant="ghost" size="icon" className="rounded-[12px]">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">
            AI 견적 생성
          </h1>
          <p className="mt-0.5 text-[14px] text-[var(--tds-grey-500)]">
            상담 내용을 기반으로 AI가 견적을 생성합니다
          </p>
        </div>
      </div>

      <Card className="shadow-[var(--shadow-standard)] border-none">
        <CardContent className="flex flex-col items-center py-16">
          {loading ? (
            <>
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--tds-blue-50)]">
                <Loader2 className="h-8 w-8 animate-spin text-[var(--tds-blue-500)]" />
              </div>
              <p className="mt-4 text-[16px] font-semibold text-[var(--tds-grey-900)]">
                AI가 견적을 생성하고 있어요
              </p>
              <p className="mt-1 text-[14px] text-[var(--tds-grey-500)]">
                상담 내용을 분석하여 항목별 가격을 산정 중입니다...
              </p>
            </>
          ) : (
            <>
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--tds-blue-50)]">
                <Sparkles className="h-8 w-8 text-[var(--tds-blue-500)]" />
              </div>
              <p className="mt-4 text-[16px] font-semibold text-[var(--tds-grey-900)]">
                견적을 생성할 준비가 되었어요
              </p>
              <p className="mt-1 text-[14px] text-[var(--tds-grey-500)]">
                업종과 요구사항을 분석하여 맞춤 견적을 만들어 드립니다
              </p>
              <Button
                onClick={handleGenerate}
                className="mt-6 h-[48px] rounded-[16px] px-8 bg-[var(--tds-blue-500)] text-[15px] font-semibold text-white hover:bg-[var(--tds-blue-600)]"
              >
                <Sparkles className="mr-1.5 h-4 w-4" />
                견적 생성 시작
              </Button>
            </>
          )}

          {error && (
            <div className="mt-4 rounded-[12px] bg-[rgba(240,68,82,0.08)] p-3">
              <p className="text-[13px] text-[var(--tds-red-500)]">{error}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
