"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, MessageSquare, Copy, Check } from "lucide-react";

interface MessageComposerProps { leadId: string; }

interface MessageData {
  id: string;
  subject: string;
  body: string;
  tone: string;
  estimated_read_time: string;
}

const channelLabels: Record<string, string> = { email: "이메일", kakao: "카카오톡", sms: "SMS" };

export default function MessageComposer({ leadId }: MessageComposerProps) {
  const [msgType, setMsgType] = useState<"follow_up" | "thank_you" | "reminder" | "closing">("follow_up");
  const [channel, setChannel] = useState<"email" | "kakao" | "sms">("email");
  const [message, setMessage] = useState<MessageData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleGenerate() {
    setLoading(true); setError(null); setCopied(false);
    try {
      const res = await fetch("/api/v1/ai/message", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lead_id: leadId, message_type: msgType, channel }) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || "생성 실패"); }
      const d = await res.json(); setMessage(d.message);
    } catch (e) { setError(e instanceof Error ? e.message : "오류 발생"); } finally { setLoading(false); }
  }

  function handleCopy() {
    if (!message) return;
    const text = channel === "email" ? `제목: ${message.subject}\n\n${message.body}` : message.body;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-[var(--tds-grey-500)]">메시지 목적</label>
          <select value={msgType} onChange={e => setMsgType(e.target.value as "follow_up" | "thank_you" | "reminder" | "closing")} className="w-full rounded-[8px] border border-[var(--tds-grey-200)] bg-white px-2.5 py-1.5 text-[13px] text-[var(--tds-grey-900)] outline-none focus:border-[var(--tds-blue-500)]">
            <option value="follow_up">후속 연락 (상담 후)</option>
            <option value="thank_you">감사 인사</option>
            <option value="reminder">견적 검토 리마인더</option>
            <option value="closing">프로젝트 종료 인사</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-[var(--tds-grey-500)]">발송 채널</label>
          <select value={channel} onChange={e => setChannel(e.target.value as "email" | "kakao" | "sms")} className="w-full rounded-[8px] border border-[var(--tds-grey-200)] bg-white px-2.5 py-1.5 text-[13px] text-[var(--tds-grey-900)] outline-none focus:border-[var(--tds-blue-500)]">
            <option value="email">이메일</option>
            <option value="kakao">카카오톡</option>
            <option value="sms">SMS</option>
          </select>
        </div>
      </div>

      <Button onClick={handleGenerate} disabled={loading} className="w-full h-[40px] rounded-[12px] bg-[var(--tds-grey-900)] text-[13px] text-white hover:bg-[var(--tds-grey-800)]">
        {loading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <MessageSquare className="mr-1.5 h-4 w-4" />}
        {loading ? "생성 중..." : "AI 템플릿 생성"}
      </Button>

      {error && <div className="rounded-[12px] bg-[rgba(240,68,82,0.08)] p-3 text-[13px] text-[var(--tds-red-500)]">{error}</div>}

      {message && (
        <div className="rounded-[12px] border border-[var(--tds-grey-200)] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--tds-grey-100)] bg-[var(--tds-grey-50)] px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[rgba(0,23,51,0.05)] px-2 py-0.5 text-[11px] font-medium text-[var(--tds-grey-600)]">{channelLabels[channel]}</span>
              <span className="text-[11px] text-[var(--tds-grey-400)]">예상 {message.estimated_read_time}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleCopy} className="h-6 px-2 text-[11px] text-[var(--tds-grey-600)]">
              {copied ? <Check className="mr-1 h-3 w-3 text-[var(--tds-green-500)]" /> : <Copy className="mr-1 h-3 w-3" />}
              {copied ? "복사됨" : "복사"}
            </Button>
          </div>
          <div className="p-3">
            {channel === "email" && message.subject && (
              <div className="mb-2 border-b border-dashed border-[var(--tds-grey-200)] pb-2 text-[13px] font-semibold text-[var(--tds-grey-900)]">제목: {message.subject}</div>
            )}
            <div className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--tds-grey-800)]">{message.body}</div>
          </div>
        </div>
      )}
    </div>
  );
}
