"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ArrowLeft, Sparkles, UploadCloud, Loader2, Edit3 } from "lucide-react";
import Link from "next/link";
import {
  INDUSTRIES,
  SITE_TYPES,
  FEATURES,
  CONTENT_READINESS,
  SOURCES,
  DEVELOPMENT_TYPES,
  IMWEB_ACCOUNT_STATUS,
  IMWEB_PLANS,
  DESIGN_TYPES,
  PG_INTEGRATION_STATUS,
  leadSchema,
  type LeadFormData,
} from "@/lib/schemas/lead";

const BUDGET_OPTIONS = [
  { value: "under-50", label: "50만 원 미만" },
  { value: "50-100", label: "50만~100만 원" },
  { value: "100-200", label: "100만~200만 원" },
  { value: "200-500", label: "200만~500만 원" },
  { value: "over-500", label: "500만 원 이상" },
  { value: "unknown", label: "미정" },
];

export default function NewLeadPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<Partial<LeadFormData>>({
    features: [],
    content_readiness: "none",
    source: "",
    industry: "",
    site_type: "",
    development_type: "imweb",
  });

  const [mode, setMode] = useState<"select" | "ai" | "manual">("select");
  const [parsing, setParsing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsing(true);
    setErrors({});
    setError(null);
    try {
      const formDataUpload = new FormData();
      formDataUpload.append("file", file);

      const res = await fetch("/api/v1/ai/parse-file", {
        method: "POST",
        body: formDataUpload,
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "파일 분석에 실패했습니다.");
        setParsing(false);
        return;
      }

      const { data } = await res.json();
      
      setFormData((prev) => ({
        ...prev,
        ...data,
      }));
    } catch (err) {
      setError("서버 연결에 실패했습니다.");
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function updateField(field: string, value: unknown) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // 에러 클리어
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function toggleFeature(feature: string) {
    setFormData((prev) => {
      const current = prev.features || [];
      return {
        ...prev,
        features: current.includes(feature)
          ? current.filter((f) => f !== feature)
          : [...current, feature],
      };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    const result = leadSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      setLoading(false);
      return;
    }

    // API 호출: 상담 저장
    try {
      const res = await fetch("/api/v1/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "상담 저장에 실패했습니다.");
        setLoading(false);
        return;
      }

      const { lead } = await res.json();

      // AI 견적 생성 시도
      setLoadingMessage("AI가 견적을 생성하고 있어요...");
      const quoteRes = await fetch("/api/v1/quotes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_id: lead.id }),
      });

      if (quoteRes.ok) {
        const { quote } = await quoteRes.json();
        router.push(`/dashboard/quotes/${quote.id}`);
      } else {
        // 견적 생성 실패해도 상담은 저장됨
        router.push("/dashboard/leads");
      }
    } catch {
      setError("서버 연결에 실패했습니다.");
    } finally {
      setLoading(false);
      setLoadingMessage("");
    }
  }

  const inputClass =
    "h-[48px] rounded-[14px] border-[var(--tds-grey-200)] bg-[rgba(0,23,51,0.02)] text-[15px] placeholder:text-[var(--tds-grey-400)] focus:border-[var(--tds-blue-500)]";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        {mode === "select" ? (
          <Link href="/dashboard/leads">
            <Button variant="ghost" size="icon" className="rounded-[12px]">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
        ) : (
          <Button variant="ghost" size="icon" className="rounded-[12px]" onClick={() => setMode("select")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}
        <div>
          <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">
            새 상담 입력
          </h1>
          <p className="mt-0.5 text-[14px] text-[var(--tds-grey-500)]">
            상담 내용을 구조화하면 AI 견적 품질이 높아져요
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-[12px] bg-[var(--tds-red-50)] p-4 text-[14px] text-[var(--tds-red-600)] mb-4">
          {error}
        </div>
      )}

      {mode === "select" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <Card 
            className="cursor-pointer hover:border-[var(--tds-blue-500)] border-[2px] border-transparent transition-all hover:shadow-[var(--shadow-standard)]" 
            onClick={() => setMode("ai")}
          >
            <CardContent className="p-8 flex flex-col items-center justify-center text-center gap-4">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-[var(--tds-blue-50)] text-[var(--tds-blue-600)]">
                <Sparkles className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-[18px] font-bold text-[var(--tds-grey-900)]">AI 파일 자동 작성</h3>
                <p className="text-[14px] text-[var(--tds-grey-500)] mt-2">
                  녹음 파일이나 문서(txt)를 업로드하면<br/>AI가 내용을 분석해 폼을 자동으로 채워줍니다.
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card 
            className="cursor-pointer hover:border-[var(--tds-grey-400)] border-[2px] border-transparent transition-all hover:shadow-[var(--shadow-standard)]" 
            onClick={() => setMode("manual")}
          >
            <CardContent className="p-8 flex flex-col items-center justify-center text-center gap-4">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-[var(--tds-grey-100)] text-[var(--tds-grey-600)]">
                <Edit3 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-[18px] font-bold text-[var(--tds-grey-900)]">직접 입력하기</h3>
                <p className="text-[14px] text-[var(--tds-grey-500)] mt-2">
                  고객 정보와 요구사항을<br/>빈 양식에 하나씩 직접 입력합니다.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {mode !== "select" && (
        <>
          {/* AI File Upload Section */}
          {mode === "ai" && (
            <Card className="shadow-none border-[1px] border-[var(--tds-grey-200)] bg-[rgba(0,23,51,0.02)] mb-6">
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="flex items-center justify-center w-12 h-12 rounded-full bg-[var(--tds-blue-100)] text-[var(--tds-blue-600)]">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <h3 className="text-[15px] font-semibold text-[var(--tds-grey-900)]">음성/문서 파일로 AI 자동 채우기</h3>
                    <p className="text-[13px] text-[var(--tds-grey-500)] mt-1">상담 녹음 파일(mp3, m4a, wav)이나 텍스트(txt, csv)를 업로드하면 내용이 자동으로 입력됩니다.</p>
                  </div>
                  <div className="flex-shrink-0">
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      accept="audio/*,.txt,.csv"
                      className="hidden" 
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="bg-white"
                      disabled={parsing || loading}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {parsing ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          분석 중...
                        </>
                      ) : (
                        "파일 업로드"
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-6 flex p-1 bg-[var(--tds-grey-100)] rounded-[12px] w-fit">
              <button
                type="button"
                className={`px-6 py-2 text-[14px] font-semibold rounded-[10px] transition-all ${
                  formData.development_type === "imweb"
                    ? "bg-white text-[var(--tds-blue-600)] shadow-sm"
                    : "text-[var(--tds-grey-500)] hover:text-[var(--tds-grey-700)]"
                }`}
                onClick={() => updateField("development_type", "imweb")}
              >
                아임웹 전용
              </button>
              <button
                type="button"
                className={`px-6 py-2 text-[14px] font-semibold rounded-[10px] transition-all ${
                  formData.development_type === "custom"
                    ? "bg-white text-[var(--tds-blue-600)] shadow-sm"
                    : "text-[var(--tds-grey-500)] hover:text-[var(--tds-grey-700)]"
                }`}
                onClick={() => updateField("development_type", "custom")}
              >
                자체 개발
              </button>
            </div>

        <Accordion
          multiple
          defaultValue={[0, 1, 2, 3, 4]}
          className="space-y-3"
        >
          {/* 1. 고객 정보 */}
          <AccordionItem value="client" className="border-none">
            <Card className="shadow-[var(--shadow-standard)] border-none overflow-hidden">
              <AccordionTrigger className="px-5 py-4 hover:no-underline">
                <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                  고객 정보
                </CardTitle>
              </AccordionTrigger>
              <AccordionContent>
                <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-0">
                  <div className="space-y-1.5">
                    <Label className="text-[13px] text-[var(--tds-grey-700)]">
                      회사명 *
                    </Label>
                    <Input
                      placeholder="OO치과"
                      value={formData.company_name || ""}
                      onChange={(e) => updateField("company_name", e.target.value)}
                      className={inputClass}
                    />
                    {errors.company_name && (
                      <p className="text-[12px] text-[var(--tds-red-500)]">{errors.company_name}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] text-[var(--tds-grey-700)]">
                      담당자명 *
                    </Label>
                    <Input
                      placeholder="김대표"
                      value={formData.contact_name || ""}
                      onChange={(e) => updateField("contact_name", e.target.value)}
                      className={inputClass}
                    />
                    {errors.contact_name && (
                      <p className="text-[12px] text-[var(--tds-red-500)]">{errors.contact_name}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] text-[var(--tds-grey-700)]">
                      연락처
                    </Label>
                    <Input
                      placeholder="010-1234-5678"
                      value={formData.phone || ""}
                      onChange={(e) => updateField("phone", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] text-[var(--tds-grey-700)]">
                      이메일
                    </Label>
                    <Input
                      type="email"
                      placeholder="hello@example.com"
                      value={formData.email || ""}
                      onChange={(e) => updateField("email", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] text-[var(--tds-grey-700)]">
                      유입 채널 *
                    </Label>
                    <Select
                      value={formData.source}
                      onValueChange={(v) => updateField("source", v)}
                    >
                      <SelectTrigger className={inputClass}>
                        <span className={formData.source ? "" : "text-[var(--tds-grey-400)]"}>
                          {formData.source
                            ? SOURCES.find(s => s.value === formData.source)?.label || formData.source
                            : "선택하세요"}
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        {SOURCES.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.source && (
                      <p className="text-[12px] text-[var(--tds-red-500)]">{errors.source}</p>
                    )}
                  </div>
                </CardContent>
              </AccordionContent>
            </Card>
          </AccordionItem>

          {/* 2. 프로젝트 개요 */}
          <AccordionItem value="project" className="border-none">
            <Card className="shadow-[var(--shadow-standard)] border-none overflow-hidden">
              <AccordionTrigger className="px-5 py-4 hover:no-underline">
                <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                  프로젝트 개요
                </CardTitle>
              </AccordionTrigger>
              <AccordionContent>
                <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-0">
                  <div className="space-y-1.5">
                    <Label className="text-[13px] text-[var(--tds-grey-700)]">업종 *</Label>
                    <Select
                      value={formData.industry}
                      onValueChange={(v) => updateField("industry", v)}
                    >
                      <SelectTrigger className={inputClass}>
                        <span className={formData.industry ? "" : "text-[var(--tds-grey-400)]"}>
                          {formData.industry
                            ? INDUSTRIES.find(i => i.value === formData.industry)?.label || formData.industry
                            : "선택하세요"}
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        {INDUSTRIES.map((i) => (
                          <SelectItem key={i.value} value={i.value}>{i.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.industry && (
                      <p className="text-[12px] text-[var(--tds-red-500)]">{errors.industry}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] text-[var(--tds-grey-700)]">사이트 유형 *</Label>
                    <Select
                      value={formData.site_type}
                      onValueChange={(v) => updateField("site_type", v)}
                    >
                      <SelectTrigger className={inputClass}>
                        <span className={formData.site_type ? "" : "text-[var(--tds-grey-400)]"}>
                          {formData.site_type
                            ? SITE_TYPES.find(s => s.value === formData.site_type)?.label || formData.site_type
                            : "선택하세요"}
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        {SITE_TYPES.map((s) => (
                          <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.site_type && (
                      <p className="text-[12px] text-[var(--tds-red-500)]">{errors.site_type}</p>
                    )}
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-[13px] text-[var(--tds-grey-700)]">목표</Label>
                    <Input
                      placeholder="예: 신규 예약 상담 증가, 브랜드 인지도 향상"
                      value={formData.goal || ""}
                      onChange={(e) => updateField("goal", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] text-[var(--tds-grey-700)]">예산 범위</Label>
                    <Select
                      value={formData.budget_range || ""}
                      onValueChange={(v) => updateField("budget_range", v)}
                    >
                      <SelectTrigger className={inputClass}>
                        <span className={formData.budget_range ? "" : "text-[var(--tds-grey-400)]"}>
                          {formData.budget_range
                            ? BUDGET_OPTIONS.find(b => b.value === formData.budget_range)?.label || formData.budget_range
                            : "선택하세요"}
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        {BUDGET_OPTIONS.map((b) => (
                          <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] text-[var(--tds-grey-700)]">희망 마감일</Label>
                    <Input
                      type="date"
                      value={formData.deadline || ""}
                      onChange={(e) => updateField("deadline", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] text-[var(--tds-grey-700)]">페이지 수</Label>
                    <Input
                      type="number"
                      min={1}
                      placeholder="5"
                      value={formData.page_count || ""}
                      onChange={(e) => updateField("page_count", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </CardContent>
              </AccordionContent>
            </Card>
          </AccordionItem>

          {/* 3. 요구 기능 / 아임웹 설정 */}
          <AccordionItem value="features" className="border-none">
            <Card className="shadow-[var(--shadow-standard)] border-none overflow-hidden">
              <AccordionTrigger className="px-5 py-4 hover:no-underline">
                <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                  {formData.development_type === "imweb" ? "아임웹 설정" : "요구 기능 (자체 개발)"}
                </CardTitle>
              </AccordionTrigger>
              <AccordionContent>
                <CardContent className="pt-0">
                  {formData.development_type === "imweb" ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-[13px] text-[var(--tds-grey-700)]">아임웹 계정 유무</Label>
                        <Select
                          value={formData.imweb_account || ""}
                          onValueChange={(v) => updateField("imweb_account", v)}
                        >
                          <SelectTrigger className={inputClass}>
                            <span className={formData.imweb_account ? "" : "text-[var(--tds-grey-400)]"}>
                              {formData.imweb_account
                                ? IMWEB_ACCOUNT_STATUS.find(i => i.value === formData.imweb_account)?.label
                                : "선택하세요"}
                            </span>
                          </SelectTrigger>
                          <SelectContent>
                            {IMWEB_ACCOUNT_STATUS.map((s) => (
                              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-1.5">
                        <Label className="text-[13px] text-[var(--tds-grey-700)]">이용 (예정) 요금제</Label>
                        <Select
                          value={formData.imweb_plan || ""}
                          onValueChange={(v) => updateField("imweb_plan", v)}
                        >
                          <SelectTrigger className={inputClass}>
                            <span className={formData.imweb_plan ? "" : "text-[var(--tds-grey-400)]"}>
                              {formData.imweb_plan
                                ? IMWEB_PLANS.find(p => p.value === formData.imweb_plan)?.label
                                : "선택하세요"}
                            </span>
                          </SelectTrigger>
                          <SelectContent>
                            {IMWEB_PLANS.map((p) => (
                              <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[13px] text-[var(--tds-grey-700)]">디자인 방식</Label>
                        <Select
                          value={formData.design_type || ""}
                          onValueChange={(v) => updateField("design_type", v)}
                        >
                          <SelectTrigger className={inputClass}>
                            <span className={formData.design_type ? "" : "text-[var(--tds-grey-400)]"}>
                              {formData.design_type
                                ? DESIGN_TYPES.find(d => d.value === formData.design_type)?.label
                                : "선택하세요"}
                            </span>
                          </SelectTrigger>
                          <SelectContent>
                            {DESIGN_TYPES.map((d) => (
                              <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[13px] text-[var(--tds-grey-700)]">결제(PG) 연동 필요 여부</Label>
                        <Select
                          value={formData.pg_integration || ""}
                          onValueChange={(v) => updateField("pg_integration", v)}
                        >
                          <SelectTrigger className={inputClass}>
                            <span className={formData.pg_integration ? "" : "text-[var(--tds-grey-400)]"}>
                              {formData.pg_integration
                                ? PG_INTEGRATION_STATUS.find(p => p.value === formData.pg_integration)?.label
                                : "선택하세요"}
                            </span>
                          </SelectTrigger>
                          <SelectContent>
                            {PG_INTEGRATION_STATUS.map((p) => (
                              <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                      {FEATURES.map((feature) => (
                        <label
                          key={feature.value}
                          className={`
                            flex items-center gap-2.5 rounded-[12px] border p-3 cursor-pointer
                            transition-colors duration-[var(--motion-fast)]
                            ${
                              formData.features?.includes(feature.value)
                                ? "border-[var(--tds-blue-500)] bg-[var(--tds-blue-50)]"
                                : "border-[var(--tds-grey-200)] hover:border-[var(--tds-grey-300)]"
                            }
                          `}
                        >
                          <Checkbox
                            checked={formData.features?.includes(feature.value)}
                            onCheckedChange={() => toggleFeature(feature.value)}
                          />
                          <span className="text-[13px] text-[var(--tds-grey-800)]">
                            {feature.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </CardContent>
              </AccordionContent>
            </Card>
          </AccordionItem>

          {/* 4. 콘텐츠 준비 상태 */}
          <AccordionItem value="content" className="border-none">
            <Card className="shadow-[var(--shadow-standard)] border-none overflow-hidden">
              <AccordionTrigger className="px-5 py-4 hover:no-underline">
                <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                  콘텐츠 준비 상태
                </CardTitle>
              </AccordionTrigger>
              <AccordionContent>
                <CardContent className="space-y-4 pt-0">
                  <div className="flex gap-3">
                    {CONTENT_READINESS.map((cr) => (
                      <label
                        key={cr.value}
                        className={`
                          flex-1 rounded-[12px] border p-3 text-center cursor-pointer
                          transition-colors duration-[var(--motion-fast)] text-[13px]
                          ${
                            formData.content_readiness === cr.value
                              ? "border-[var(--tds-blue-500)] bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)] font-semibold"
                              : "border-[var(--tds-grey-200)] text-[var(--tds-grey-600)] hover:border-[var(--tds-grey-300)]"
                          }
                        `}
                      >
                        <input
                          type="radio"
                          name="content_readiness"
                          value={cr.value}
                          checked={formData.content_readiness === cr.value}
                          onChange={() => updateField("content_readiness", cr.value)}
                          className="sr-only"
                        />
                        {cr.label}
                      </label>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[13px] text-[var(--tds-grey-700)]">
                      유지보수 범위
                    </Label>
                    <Input
                      placeholder="예: 월 1~2회 콘텐츠 업데이트"
                      value={formData.maintenance_scope || ""}
                      onChange={(e) => updateField("maintenance_scope", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </CardContent>
              </AccordionContent>
            </Card>
          </AccordionItem>

          {/* 5. 상담 원문 */}
          <AccordionItem value="memo" className="border-none">
            <Card className="shadow-[var(--shadow-standard)] border-none overflow-hidden">
              <AccordionTrigger className="px-5 py-4 hover:no-underline">
                <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                  상담 원문 메모
                </CardTitle>
              </AccordionTrigger>
              <AccordionContent>
                <CardContent className="pt-0">
                  <Textarea
                    placeholder="카카오톡 대화, 전화 메모, 문의폼 내용을 붙여넣으세요..."
                    value={formData.brief_raw || ""}
                    onChange={(e) => updateField("brief_raw", e.target.value)}
                    rows={6}
                    className="rounded-[14px] border-[var(--tds-grey-200)] bg-[rgba(0,23,51,0.02)] text-[15px] placeholder:text-[var(--tds-grey-400)] focus:border-[var(--tds-blue-500)]"
                  />
                </CardContent>
              </AccordionContent>
            </Card>
          </AccordionItem>
        </Accordion>

        {/* Error / Loading Message */}
        {error && (
          <div className="mt-4 rounded-[12px] bg-[rgba(240,68,82,0.08)] p-3">
            <p className="text-[13px] text-[var(--tds-red-500)]">{error}</p>
          </div>
        )}

        {loading && loadingMessage && (
          <div className="mt-4 flex items-center gap-3 rounded-[12px] bg-[var(--tds-blue-50)] p-4">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--tds-blue-500)] border-t-transparent" />
            <p className="text-[14px] font-medium text-[var(--tds-blue-500)]">{loadingMessage}</p>
          </div>
        )}

        {/* Submit */}
        <div className="mt-6 flex justify-end gap-3">
          <Link href="/dashboard/leads">
            <Button
              type="button"
              variant="outline"
              className="h-[48px] rounded-[16px] px-6 text-[15px] font-semibold border-[var(--tds-grey-200)] text-[var(--tds-grey-600)]"
            >
              취소
            </Button>
          </Link>
          <Button
            type="submit"
            disabled={loading}
            className="h-[48px] rounded-[16px] px-6 bg-[var(--tds-blue-500)] text-[15px] font-semibold text-white hover:bg-[var(--tds-blue-600)]"
          >
            <Sparkles className="mr-1.5 h-4 w-4" />
            {loading ? (loadingMessage || "저장 중...") : "저장하고 견적 생성"}
          </Button>
        </div>
      </form>
      </>
      )}
    </div>
  );
}
