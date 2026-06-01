import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, FileText, CheckCircle2, Calendar, ArrowRight, Pencil, Check, X } from "lucide-react";

interface QuoteDraftPanelProps { leadId: string; }

interface DraftBlock { category: string; item_name: string; description: string; unit_price: number; quantity: number; is_optional: boolean; }
interface DraftData { id: string; title: string; summary: string; blocks: DraftBlock[]; estimated_days: number; notes: string; total_price: number; status: string; }

const catLabels: Record<string, string> = { design: "디자인", development: "개발", content: "콘텐츠", marketing: "마케팅", maintenance: "유지보수" };
const catColors: Record<string, string> = { design: "bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)]", development: "bg-[var(--tds-green-50)] text-[var(--tds-green-500)]", content: "bg-[rgba(255,152,0,0.08)] text-[#f59e0b]", marketing: "bg-[var(--tds-grey-100)] text-[var(--tds-grey-600)]", maintenance: "bg-[rgba(240,68,82,0.08)] text-[var(--tds-red-500)]" };

export default function QuoteDraftPanel({ leadId }: QuoteDraftPanelProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<DraftData | null>(null);
  const [draftBlocks, setDraftBlocks] = useState<DraftBlock[]>([]);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 인라인 수정용 상태
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<DraftBlock | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/v1/ai/quote-draft?lead_id=${leadId}`);
        if (res.ok) { 
          const d = await res.json(); 
          if (d.draft) {
            setDraft(d.draft); 
            setDraftBlocks(Array.isArray(d.draft.blocks) ? d.draft.blocks : []);
          }
        }
      } catch { /* ignore */ } finally { setFetching(false); }
    })();
  }, [leadId]);

  async function handleGenerate() {
    setLoading(true); setError(null);
    try {
      const res = await fetch("/api/v1/ai/quote-draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lead_id: leadId }) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || "생성 실패"); }
      const d = await res.json();
      setDraft({ ...d.draft, id: d.id, status: "draft" });
      setDraftBlocks(Array.isArray(d.draft.blocks) ? d.draft.blocks : []);
    } catch (e) { setError(e instanceof Error ? e.message : "오류 발생"); } finally { setLoading(false); }
  }

  async function handleApply() {
    if (!draft) return;
    setApplying(true);
    try {
      // 수정된 draftBlocks를 함께 전송
      const res = await fetch("/api/v1/quotes/from-draft", { 
        method: "POST", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ draft_id: draft.id, lead_id: leadId, modified_blocks: draftBlocks }) 
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || "견적 적용 실패"); }
      const d = await res.json();
      router.push(`/dashboard/quotes/${d.quote.id}`);
    } catch (e) { setError(e instanceof Error ? e.message : "적용 실패"); } finally { setApplying(false); }
  }

  const startEdit = (index: number) => {
    setEditingIdx(index);
    setEditForm({ ...draftBlocks[index] });
  };

  const cancelEdit = () => {
    setEditingIdx(null);
    setEditForm(null);
  };

  const saveEdit = (index: number) => {
    if (!editForm) return;
    const newBlocks = [...draftBlocks];
    newBlocks[index] = editForm;
    setDraftBlocks(newBlocks);
    setEditingIdx(null);
    setEditForm(null);
  };

  if (fetching) return <div className="flex items-center justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-[var(--tds-grey-400)]" /></div>;

  if (!draft) return (
    <div className="space-y-4">
      <div className="flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-[var(--tds-grey-300)] py-12">
        <FileText className="h-10 w-10 text-[var(--tds-grey-300)]" />
        <p className="mt-3 text-[14px] font-medium text-[var(--tds-grey-700)]">AI 견적 초안을 생성해보세요</p>
        <p className="mt-1 text-[13px] text-[var(--tds-grey-500)]">상담 내용 기반으로 맞춤 견적을 자동 생성합니다</p>
        <Button onClick={handleGenerate} disabled={loading} className="mt-4 h-[40px] rounded-[12px] bg-gradient-to-r from-[#a234c7] to-[#3182f6] text-[14px] font-semibold text-white">
          {loading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <FileText className="mr-1.5 h-4 w-4" />}
          {loading ? "생성 중..." : "AI 견적 초안 생성"}
        </Button>
      </div>
      {error && <div className="rounded-[12px] bg-[rgba(240,68,82,0.08)] p-3 text-[13px] text-[var(--tds-red-500)]">{error}</div>}
    </div>
  );

  const reqTotal = draftBlocks.filter(b => !b.is_optional).reduce((s, b) => s + b.unit_price * b.quantity, 0);
  const requiredIndices = draftBlocks.map((b, i) => b.is_optional ? -1 : i).filter(i => i !== -1);
  const optionalIndices = draftBlocks.map((b, i) => b.is_optional ? i : -1).filter(i => i !== -1);

  return (
    <div className="space-y-4">
      <Card className="border-none shadow-[var(--shadow-subtle)] bg-gradient-to-br from-[rgba(162,52,199,0.03)] to-[rgba(49,130,246,0.03)]">
        <CardContent className="p-4">
          <p className="text-[15px] font-bold text-[var(--tds-grey-900)]">{draft.title}</p>
          {draft.summary && <p className="mt-1 text-[13px] text-[var(--tds-grey-600)]">{draft.summary}</p>}
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div><p className="text-[11px] text-[var(--tds-grey-500)]">항목 수</p><p className="text-[15px] font-bold tabular-nums">{draftBlocks.length}개</p></div>
            <div><p className="text-[11px] text-[var(--tds-grey-500)]">예상 합계</p><p className="text-[15px] font-bold text-[var(--tds-blue-500)] tabular-nums">{reqTotal.toLocaleString()}원</p></div>
            <div className="flex items-center justify-center gap-1"><Calendar className="h-3.5 w-3.5 text-[var(--tds-grey-400)]" /><p className="text-[15px] font-bold tabular-nums">{draft.estimated_days}일</p></div>
          </div>
        </CardContent>
      </Card>

      {/* 필수 항목 */}
      <div>
        <h3 className="mb-2 text-[13px] font-semibold text-[var(--tds-grey-900)]">필수 항목 ({requiredIndices.length})</h3>
        <div className="space-y-2">
          {requiredIndices.map((idx) => {
            const b = draftBlocks[idx];
            if (editingIdx === idx && editForm) {
              return (
                <div key={idx} className="rounded-[10px] bg-[rgba(0,23,51,0.02)] p-3 space-y-2 border border-[var(--tds-blue-300)]">
                  <div className="flex gap-2">
                    <Input value={editForm.item_name} onChange={e => setEditForm({...editForm, item_name: e.target.value})} placeholder="항목명" className="h-8 text-[13px]" />
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <p className="text-[11px] text-[var(--tds-grey-500)] mb-1">단가</p>
                      <Input type="number" value={editForm.unit_price} onChange={e => setEditForm({...editForm, unit_price: Number(e.target.value)})} className="h-8 text-[13px]" />
                    </div>
                    <div className="w-20">
                      <p className="text-[11px] text-[var(--tds-grey-500)] mb-1">수량</p>
                      <Input type="number" value={editForm.quantity} onChange={e => setEditForm({...editForm, quantity: Number(e.target.value)})} className="h-8 text-[13px]" />
                    </div>
                  </div>
                  <Textarea value={editForm.description} onChange={e => setEditForm({...editForm, description: e.target.value})} placeholder="설명" className="min-h-[60px] text-[13px]" />
                  <div className="flex justify-end gap-2 mt-2">
                    <Button variant="outline" size="sm" onClick={cancelEdit} className="h-7 px-2 text-[12px]"><X className="h-3 w-3 mr-1"/> 취소</Button>
                    <Button size="sm" onClick={() => saveEdit(idx)} className="h-7 px-2 text-[12px] bg-[var(--tds-blue-500)] text-white hover:bg-[var(--tds-blue-600)]"><Check className="h-3 w-3 mr-1"/> 저장</Button>
                  </div>
                </div>
              );
            }
            return (
              <div key={idx} className="group rounded-[10px] bg-[rgba(0,23,51,0.02)] p-3 relative hover:bg-[rgba(0,23,51,0.04)] transition-colors">
                <Button variant="ghost" size="icon" onClick={() => startEdit(idx)} className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Pencil className="h-3.5 w-3.5 text-[var(--tds-grey-500)]" />
                </Button>
                <div className="flex items-center justify-between pr-8">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${catColors[b.category] || catColors.marketing}`}>{catLabels[b.category] || b.category}</span>
                    <span className="text-[13px] font-medium text-[var(--tds-grey-900)]">{b.item_name}</span>
                  </div>
                  <span className="text-[13px] font-bold tabular-nums text-[var(--tds-grey-900)]">{(b.unit_price * b.quantity).toLocaleString()}원</span>
                </div>
                {b.description && <p className="mt-1 text-[12px] text-[var(--tds-grey-500)] pr-8">{b.description}</p>}
                <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--tds-grey-400)]">
                  <span>단가: {b.unit_price.toLocaleString()}원</span>
                  <span>수량: {b.quantity}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 선택 항목 */}
      {optionalIndices.length > 0 && (
        <div>
          <h3 className="mb-2 text-[13px] font-semibold text-[var(--tds-grey-500)]">선택 항목 ({optionalIndices.length})</h3>
          <div className="space-y-2">
            {optionalIndices.map((idx) => {
              const b = draftBlocks[idx];
              if (editingIdx === idx && editForm) {
                return (
                  <div key={idx} className="rounded-[10px] border border-dashed border-[var(--tds-grey-300)] bg-[var(--tds-grey-50)] p-3 space-y-2 border-[var(--tds-blue-300)]">
                    <div className="flex gap-2">
                      <Input value={editForm.item_name} onChange={e => setEditForm({...editForm, item_name: e.target.value})} placeholder="항목명" className="h-8 text-[13px]" />
                    </div>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <p className="text-[11px] text-[var(--tds-grey-500)] mb-1">단가</p>
                        <Input type="number" value={editForm.unit_price} onChange={e => setEditForm({...editForm, unit_price: Number(e.target.value)})} className="h-8 text-[13px]" />
                      </div>
                      <div className="w-20">
                        <p className="text-[11px] text-[var(--tds-grey-500)] mb-1">수량</p>
                        <Input type="number" value={editForm.quantity} onChange={e => setEditForm({...editForm, quantity: Number(e.target.value)})} className="h-8 text-[13px]" />
                      </div>
                    </div>
                    <Textarea value={editForm.description} onChange={e => setEditForm({...editForm, description: e.target.value})} placeholder="설명" className="min-h-[60px] text-[13px]" />
                    <div className="flex justify-end gap-2 mt-2">
                      <Button variant="outline" size="sm" onClick={cancelEdit} className="h-7 px-2 text-[12px]"><X className="h-3 w-3 mr-1"/> 취소</Button>
                      <Button size="sm" onClick={() => saveEdit(idx)} className="h-7 px-2 text-[12px] bg-[var(--tds-blue-500)] text-white hover:bg-[var(--tds-blue-600)]"><Check className="h-3 w-3 mr-1"/> 저장</Button>
                    </div>
                  </div>
                );
              }
              return (
                <div key={idx} className="group rounded-[10px] border border-dashed border-[var(--tds-grey-300)] bg-[var(--tds-grey-50)] p-3 relative hover:bg-[var(--tds-grey-100)] transition-colors">
                  <Button variant="ghost" size="icon" onClick={() => startEdit(idx)} className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Pencil className="h-3.5 w-3.5 text-[var(--tds-grey-500)]" />
                  </Button>
                  <div className="flex items-center justify-between pr-8">
                    <span className="text-[13px] text-[var(--tds-grey-600)]">{b.item_name}</span>
                    <span className="text-[13px] tabular-nums text-[var(--tds-grey-500)]">+{(b.unit_price * b.quantity).toLocaleString()}원</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--tds-grey-400)]">
                    <span>단가: {b.unit_price.toLocaleString()}원</span>
                    <span>수량: {b.quantity}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {draft.notes && (
        <div className="rounded-[10px] bg-[rgba(0,23,51,0.02)] p-3">
          <p className="text-[12px] text-[var(--tds-grey-600)]">{draft.notes}</p>
        </div>
      )}

      {error && <div className="rounded-[12px] bg-[rgba(240,68,82,0.08)] p-3 text-[13px] text-[var(--tds-red-500)]">{error}</div>}

      <div className="flex gap-2 pt-2">
        <Button variant="outline" onClick={handleGenerate} disabled={loading} className="flex-1 h-[40px] rounded-[12px] text-[13px]">
          {loading ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null} 재생성
        </Button>
        <Button onClick={handleApply} disabled={applying} className="flex-1 h-[40px] rounded-[12px] bg-[var(--tds-blue-500)] text-[13px] text-white hover:bg-[var(--tds-blue-600)]">
          {applying ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <ArrowRight className="mr-1 h-4 w-4" />}
          {applying ? "적용 중..." : "견적에 적용"}
        </Button>
      </div>
    </div>
  );
}
