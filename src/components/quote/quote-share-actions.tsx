"use client";

import { useState } from "react";
import { Copy, Send, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { markQuoteAsSent } from "@/app/actions/quote-actions";

interface QuoteShareActionsProps {
  quoteId: string;
}

export default function QuoteShareActions({ quoteId }: QuoteShareActionsProps) {
  const [isSending, setIsSending] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/q/${quoteId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy link:", err);
      alert("클립보드에 접근할 수 없습니다.");
    }
  };

  const handleSend = async () => {
    setIsSending(true);
    try {
      const result = await markQuoteAsSent(quoteId);
      if (result.success) {
        await handleCopyLink();
        alert("견적이 '발송됨' 상태로 변경되었으며 링크가 복사되었습니다.");
      } else {
        alert(result.error || "견적 발송 처리에 실패했습니다.");
      }
    } catch (err) {
      console.error(err);
      alert("알 수 없는 오류가 발생했습니다.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        className="rounded-[12px] border-[var(--tds-grey-200)] text-[13px]"
        onClick={handleCopyLink}
      >
        {isCopied ? (
          <Check className="mr-1.5 h-4 w-4 text-[var(--tds-blue-500)]" />
        ) : (
          <Copy className="mr-1.5 h-4 w-4" />
        )}
        복제
      </Button>
      <Button
        className="rounded-[12px] bg-[var(--tds-blue-500)] text-[13px] text-white hover:bg-[var(--tds-blue-600)]"
        onClick={handleSend}
        disabled={isSending}
      >
        <Send className="mr-1.5 h-4 w-4" />
        {isSending ? "처리 중..." : "발송"}
      </Button>
    </>
  );
}

