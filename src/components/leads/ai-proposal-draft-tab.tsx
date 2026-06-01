"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  generateProposalDraftAction,
  applyProposalDraftAction,
} from "@/app/actions/ai-actions";
import {
  PROPOSAL_SECTION_LABELS,
  type AIProposalDraftSection,
  type ProposalSectionKey,
} from "@/lib/openai/ai-prompts";
import Link from "next/link";
import {
  Sparkles,
  Loader2,
  FileText,
  ChevronDown,
  ChevronRight,
  Pencil,
  Check,
  X,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

// ─── 섹션 아이콘 매핑 ───
const sectionIcons: Record<ProposalSectionKey, string> = {
  consultation_summary: "📋",
  current_problem: "⚠️",
  proposal_direction: "🎯",
  scope_of_work: "📐",
  detailed_estimate: "💰",
  included_scope: "✅",
  excluded_scope: "🚫",
  timeline: "📅",
  client_preparation: "📦",
  expected_benefits: "📈",
  next_steps: "➡️",
  important_notes: "📌",
};

interface AiProposalDraftTabProps {
  leadId: string;
  consultationAnalysisId?: string | null;
  quoteDraftId?: string | null;
  initialDraft?: {
    id: string;
    title: string;
    sections: AIProposalDraftSection[];
    status: string;
    applied_proposal_id?: string | null;
  } | null;
}

export default function AiProposalDraftTab({
  leadId,
  consultationAnalysisId,
  quoteDraftId,
  initialDraft,
}: AiProposalDraftTabProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(initialDraft?.id || null);
  const [proposalTitle, setProposalTitle] = useState<string>(initialDraft?.title || "");
  const [sections, setSections] = useState<AIProposalDraftSection[]>(
    initialDraft?.sections || []
  );
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [appliedStatus, setAppliedStatus] = useState(initialDraft?.status === "applied");
  const [appliedProposalId, setAppliedProposalId] = useState<string | null>(initialDraft?.applied_proposal_id || null);

  // ─── 제안서 생성 ───
  const handleGenerate = useCallback(async () => {
    try {
      setIsGenerating(true);
      const result = await generateProposalDraftAction(
        leadId,
        consultationAnalysisId,
        quoteDraftId
      );
      setDraftId(result.id);
      setProposalTitle(result.draft.proposal_title);
      setSections(result.draft.sections);
      setAppliedStatus(false);
      // 첫 3개 섹션 자동 확장
      setExpandedSections(new Set(
        result.draft.sections.slice(0, 3).map((s) => s.section_key)
      ));
    } catch (error) {
      console.error(error);
      alert("제안서 생성 중 오류가 발생했습니다.");
    } finally {
      setIsGenerating(false);
    }
  }, [leadId, consultationAnalysisId, quoteDraftId]);

  // ─── 섹션 토글 ───
  const toggleSection = (key: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // ─── 모두 펼치기/접기 ───
  const toggleAll = () => {
    if (expandedSections.size === sections.length) {
      setExpandedSections(new Set());
    } else {
      setExpandedSections(new Set(sections.map((s) => s.section_key)));
    }
  };

  // ─── 섹션 편집 ───
  const startEdit = (key: string, content: string) => {
    setEditingSection(key);
    setEditContent(content);
  };

  const saveEdit = (key: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.section_key === key ? { ...s, content: editContent } : s
      )
    );
    setEditingSection(null);
    setEditContent("");
  };

  const cancelEdit = () => {
    setEditingSection(null);
    setEditContent("");
  };

  // ─── 제안서 적용 ───
  const handleApply = async () => {
    if (!draftId || sections.length === 0) return;

    try {
      setIsApplying(true);
      const proposal = await applyProposalDraftAction(leadId, draftId, sections, proposalTitle);
      setAppliedStatus(true);
      setAppliedProposalId(proposal.id);
      alert("제안서가 성공적으로 생성되었습니다!");
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : "제안서 적용 중 오류가 발생했습니다.";
      alert(message);
    } finally {
      setIsApplying(false);
    }
  };

  // ─── 빈 상태: 생성 전 ───
  if (!sections.length && !isGenerating) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border rounded-[16px] border-dashed border-[var(--tds-grey-300)]">
        <div className="relative mb-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#a234c7] to-[#3182f6]">
            <FileText className="h-8 w-8 text-white" />
          </div>
          <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-md">
            <Sparkles className="h-4 w-4 text-[#a234c7]" />
          </div>
        </div>
        <h3 className="text-[18px] font-bold mb-2 text-[var(--tds-grey-900)]">
          AI 제안서를 자동 생성해보세요
        </h3>
        <p className="text-[14px] text-[var(--tds-grey-500)] mb-2 max-w-md leading-relaxed">
          상담 내용, AI 분석 결과, 견적 데이터를 종합하여
          <br />
          <strong>12개 섹션</strong>의 전문적인 제안서를 자동으로 작성합니다.
        </p>
        <p className="text-[12px] text-[var(--tds-grey-400)] mb-6 max-w-sm">
          견적서는 가격 문서이고, 제안서는 설득 문서입니다.
          고객 전환률을 높이는 맞춤형 제안서를 만들어보세요.
        </p>
        <Button
          onClick={handleGenerate}
          className="h-[44px] rounded-[12px] bg-gradient-to-r from-[#a234c7] to-[#3182f6] text-[14px] font-semibold text-white hover:opacity-90 px-6"
        >
          <Sparkles className="mr-2 h-4 w-4" />
          AI 제안서 생성하기
        </Button>
      </div>
    );
  }

  // ─── 로딩 상태 ───
  if (isGenerating) {
    return (
      <div className="flex flex-col items-center justify-center p-16">
        <div className="relative mb-6">
          <Loader2 className="h-12 w-12 animate-spin text-[#a234c7]" />
        </div>
        <p className="text-[16px] font-semibold text-[var(--tds-grey-800)] mb-2">
          AI가 제안서를 작성하고 있습니다...
        </p>
        <p className="text-[13px] text-[var(--tds-grey-500)]">
          12개 섹션을 분석하고 작성하는 데 약 30~60초가 소요됩니다.
        </p>
      </div>
    );
  }

  // ─── 생성 완료: 섹션 렌더링 ───
  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[18px] font-bold text-[var(--tds-grey-900)]">
              {proposalTitle}
            </h3>
            {appliedStatus && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--tds-green-50)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--tds-green-600)]">
                <CheckCircle2 className="h-3 w-3" />
                적용 완료
              </span>
            )}
          </div>
          <p className="mt-1 text-[13px] text-[var(--tds-grey-500)]">
            {sections.length}개 섹션 · 각 섹션을 클릭하여 내용을 확인하고 편집할 수 있습니다
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleAll}
            className="rounded-[10px] text-[13px]"
          >
            {expandedSections.size === sections.length ? "모두 접기" : "모두 펼치기"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleGenerate}
            className="rounded-[10px] text-[13px]"
            disabled={isGenerating}
          >
            <RotateCcw className="mr-1 h-3.5 w-3.5" />
            재생성
          </Button>
          {!appliedStatus ? (
            <Button
              size="sm"
              onClick={handleApply}
              disabled={isApplying}
              className="rounded-[10px] text-[13px] bg-gradient-to-r from-[#a234c7] to-[#3182f6] text-white hover:opacity-90"
            >
              {isApplying ? (
                <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="mr-1 h-3.5 w-3.5" />
              )}
              제안서로 적용
            </Button>
          ) : appliedProposalId ? (
            <Link href={`/dashboard/proposals/${appliedProposalId}`}>
              <Button
                size="sm"
                className="rounded-[10px] text-[13px] bg-[var(--tds-blue-500)] text-white hover:bg-[var(--tds-blue-600)]"
              >
                <FileText className="mr-1 h-3.5 w-3.5" />
                제안서 확인하기
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      {/* 안내 배너 */}
      {!appliedStatus && (
        <div className="flex items-start gap-3 rounded-[12px] bg-[#f5f0ff] p-4">
          <AlertCircle className="h-5 w-5 text-[#a234c7] mt-0.5 shrink-0" />
          <div>
            <p className="text-[13px] font-medium text-[#6b21a8]">
              AI가 생성한 초안입니다
            </p>
            <p className="mt-0.5 text-[12px] text-[#7c3aed]">
              각 섹션을 검토하고 필요시 편집한 후 &quot;제안서로 적용&quot; 버튼을 눌러주세요.
              적용하기 전까지 기존 데이터는 변경되지 않습니다.
            </p>
          </div>
        </div>
      )}

      {/* 섹션 아코디언 */}
      <div className="space-y-3">
        {sections
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((section, index) => {
            const isExpanded = expandedSections.has(section.section_key);
            const isEditing = editingSection === section.section_key;
            const icon = sectionIcons[section.section_key as ProposalSectionKey] || "📄";
            const label = PROPOSAL_SECTION_LABELS[section.section_key as ProposalSectionKey] || section.title;

            return (
              <Card
                key={section.section_key}
                className="shadow-none border border-[var(--tds-grey-200)] overflow-hidden transition-all"
              >
                {/* 섹션 헤더 */}
                <button
                  onClick={() => toggleSection(section.section_key)}
                  className="w-full flex items-center justify-between p-4 hover:bg-[var(--tds-grey-50)] transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--tds-grey-50)] text-[16px]">
                      {icon}
                    </span>
                    <div>
                      <span className="text-[10px] font-medium text-[var(--tds-grey-400)] uppercase tracking-wider">
                        SECTION {String(index + 1).padStart(2, "0")}
                      </span>
                      <p className="text-[14px] font-semibold text-[var(--tds-grey-900)] -mt-0.5">
                        {label}
                      </p>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronDown className="h-5 w-5 text-[var(--tds-grey-400)]" />
                  ) : (
                    <ChevronRight className="h-5 w-5 text-[var(--tds-grey-400)]" />
                  )}
                </button>

                {/* 섹션 본문 */}
                {isExpanded && (
                  <CardContent className="pt-0 pb-4 px-4">
                    <div className="border-t border-[var(--tds-grey-100)] pt-4">
                      {isEditing ? (
                        /* 편집 모드 */
                        <div className="space-y-3">
                          <textarea
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            className="w-full min-h-[200px] rounded-[10px] border border-[var(--tds-grey-300)] p-3 text-[14px] leading-relaxed text-[var(--tds-grey-800)] focus:border-[#a234c7] focus:outline-none focus:ring-2 focus:ring-[#a234c730] resize-y font-mono"
                          />
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={cancelEdit}
                              className="rounded-[8px] text-[12px]"
                            >
                              <X className="mr-1 h-3 w-3" />
                              취소
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => saveEdit(section.section_key)}
                              className="rounded-[8px] text-[12px] bg-[var(--tds-blue-500)] text-white hover:bg-[var(--tds-blue-600)]"
                            >
                              <Check className="mr-1 h-3 w-3" />
                              저장
                            </Button>
                          </div>
                        </div>
                      ) : (
                        /* 뷰 모드 */
                        <div className="relative group">
                          <div className="prose prose-sm max-w-none text-[14px] leading-relaxed text-[var(--tds-grey-700)]">
                            {section.content.split("\n").map((line, i) => {
                              // 마크다운 기본 렌더링
                              const trimmed = line.trim();
                              if (!trimmed) return <br key={i} />;

                              let isBullet = false;
                              let textToProcess = trimmed;
                              if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
                                isBullet = true;
                                textToProcess = trimmed.slice(2).trim();
                              }

                              // 볼드 처리
                              const boldRegex = /\*\*(.*?)\*\*/g;
                              const parts: Array<string | { bold: string; key: number }> = [];
                              let lastIndex = 0;
                              let match;
                              let matchKey = 0;
                              while ((match = boldRegex.exec(textToProcess)) !== null) {
                                if (match.index > lastIndex) {
                                  parts.push(textToProcess.slice(lastIndex, match.index));
                                }
                                parts.push({ bold: match[1], key: matchKey++ });
                                lastIndex = match.index + match[0].length;
                              }
                              if (lastIndex < textToProcess.length) {
                                parts.push(textToProcess.slice(lastIndex));
                              }

                              const renderParts = parts.map((part, j) => {
                                if (typeof part === "string") return <span key={j}>{part}</span>;
                                return <strong key={`b-${part.key}`} className="font-semibold text-[var(--tds-grey-900)]">{part.bold}</strong>;
                              });

                              // 불렛포인트
                              if (isBullet) {
                                return (
                                  <div key={i} className="flex gap-2 pl-2 py-0.5">
                                    <span className="text-[var(--tds-grey-400)] shrink-0">•</span>
                                    <span>{renderParts}</span>
                                  </div>
                                );
                              }

                              // 테이블 헤더 구분선 스킵
                              if (/^\|[-\s|:]+\|$/.test(trimmed)) return null;

                              // 테이블 행
                              if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
                                const cells = trimmed
                                  .slice(1, -1)
                                  .split("|")
                                  .map((c) => c.trim());
                                return (
                                  <div key={i} className="grid gap-2 py-1 text-[13px]" style={{ gridTemplateColumns: `repeat(${cells.length}, 1fr)` }}>
                                    {cells.map((cell, ci) => (
                                      <span key={ci} className="px-2">{cell}</span>
                                    ))}
                                  </div>
                                );
                              }

                              // 번호 목록
                              if (/^\d+\.\s/.test(trimmed)) {
                                return (
                                  <div key={i} className="pl-2 py-0.5">
                                    {renderParts}
                                  </div>
                                );
                              }

                              return <p key={i} className="py-0.5">{renderParts}</p>;
                            })}
                          </div>
                          {!appliedStatus && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => startEdit(section.section_key, section.content)}
                              className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity rounded-[8px] text-[12px] text-[var(--tds-grey-500)] hover:text-[var(--tds-grey-900)]"
                            >
                              <Pencil className="mr-1 h-3 w-3" />
                              편집
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
      </div>

      {/* 하단 적용 버튼 */}
      {!appliedStatus && sections.length > 0 && (
        <div className="flex justify-end pt-4 border-t border-[var(--tds-grey-200)]">
          <Button
            onClick={handleApply}
            disabled={isApplying}
            className="h-[44px] rounded-[12px] bg-gradient-to-r from-[#a234c7] to-[#3182f6] text-[14px] font-semibold text-white hover:opacity-90 px-8"
          >
            {isApplying ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Check className="mr-2 h-4 w-4" />
            )}
            제안서로 적용하기
          </Button>
        </div>
      )}
    </div>
  );
}
