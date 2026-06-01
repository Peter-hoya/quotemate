"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Pencil, Check, X, Loader2, Save } from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";
import { PROPOSAL_SECTION_LABELS, type ProposalSectionKey } from "@/lib/openai/ai-prompts";

interface ProposalEditorProps {
  initialSections: any[];
  proposalId: string;
}

export default function ProposalEditor({ initialSections, proposalId }: ProposalEditorProps) {
  const router = useRouter();
  const [sections, setSections] = useState(initialSections);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [saving, setSaving] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const startEdit = (section: any) => {
    setEditingId(section.id);
    setEditContent(section.content);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditContent("");
  };

  const saveEdit = async (sectionId: string) => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("proposal_sections")
        .update({ content: editContent })
        .eq("id", sectionId);

      if (error) throw error;

      setSections((prev) =>
        prev.map((s) => (s.id === sectionId ? { ...s, content: editContent } : s))
      );
      setEditingId(null);
      setEditContent("");
      router.refresh();
    } catch (err) {
      console.error("제안서 섹션 저장 오류:", err);
      alert("내용을 저장하는 데 실패했습니다.");
    } finally {
      setSaving(false);
    }
  };

  // 마크다운 렌더링 헬퍼
  const renderContent = (content: string) => {
    return content.split("\n").map((line: string, i: number) => {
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
        return <strong key={`b-${part.key}`} className="font-semibold text-black">{part.bold}</strong>;
      });

      if (isBullet) {
        return (
          <div key={i} className="flex gap-2 pl-2 py-1">
            <span className="text-[var(--tds-blue-500)] shrink-0">•</span>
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
          <div key={i} className="grid gap-4 py-2 border-b border-[var(--tds-grey-100)] last:border-0" style={{ gridTemplateColumns: `repeat(${cells.length}, 1fr)` }}>
            {cells.map((cell, ci) => (
              <span key={ci} className="px-2 font-medium">{cell}</span>
            ))}
          </div>
        );
      }

      // 번호 목록
      if (/^\d+\.\s/.test(trimmed)) {
        return (
          <div key={i} className="pl-2 py-1 font-medium">
            {renderParts}
          </div>
        );
      }

      return <p key={i} className="py-1">{renderParts}</p>;
    });
  };

  return (
    <div className="grid gap-6">
      {sections.map((section, index) => {
        if (!section.is_visible) return null;
        
        const label = PROPOSAL_SECTION_LABELS[section.section_type as ProposalSectionKey] || section.title;
        const isEditing = editingId === section.id;
        
        return (
          <Card key={section.id} className="proposal-section rounded-[16px] border border-[var(--tds-grey-200)] shadow-sm overflow-hidden">
            <div className="bg-[var(--tds-grey-50)] border-b border-[var(--tds-grey-200)] p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-[12px] font-bold text-[var(--tds-blue-600)] bg-[var(--tds-blue-50)] px-2 py-1 rounded-md tracking-wider">
                  SECTION {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="text-[16px] font-bold text-[var(--tds-grey-900)]">{label}</h3>
              </div>
              {isEditing ? (
                <div className="flex gap-2 proposal-edit-controls">
                  <Button variant="outline" size="sm" onClick={cancelEdit} disabled={saving} className="rounded-[8px] text-[12px] h-8">
                    <X className="mr-1 h-3.5 w-3.5" /> 취소
                  </Button>
                  <Button size="sm" onClick={() => saveEdit(section.id)} disabled={saving} className="rounded-[8px] text-[12px] h-8 bg-[var(--tds-blue-500)] text-white hover:bg-[var(--tds-blue-600)]">
                    {saving ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-1 h-3.5 w-3.5" />}
                    저장
                  </Button>
                </div>
              ) : (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => startEdit(section)}
                  className="proposal-edit-controls rounded-[8px] text-[12px] h-8 border-[var(--tds-grey-300)] text-[var(--tds-grey-600)] hover:text-[var(--tds-blue-500)] hover:border-[var(--tds-blue-300)]"
                >
                  <Pencil className="mr-1 h-3.5 w-3.5" /> 수정
                </Button>
              )}
            </div>
            <CardContent className="p-6">
              {isEditing ? (
                <div className="space-y-3">
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full min-h-[250px] rounded-[10px] border border-[var(--tds-grey-300)] p-4 text-[14px] leading-relaxed text-[var(--tds-grey-800)] focus:border-[var(--tds-blue-500)] focus:outline-none focus:ring-1 focus:ring-[var(--tds-blue-500)] resize-y font-mono"
                  />
                  <p className="text-[12px] text-[var(--tds-grey-400)]">
                    💡 마크다운 문법 지원: **볼드**, - 불렛포인트, 1. 번호목록
                  </p>
                </div>
              ) : (
                <div className="prose prose-sm max-w-none text-[15px] leading-[1.7] text-[var(--tds-grey-800)]">
                  {renderContent(section.content)}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
