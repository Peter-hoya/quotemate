"use client";

import { useState } from "react";
import AIPanelWrapper, { AIToggleButton } from "./ai-panel-wrapper";
import QuoteDraftPanel from "./quote-draft-panel";

export default function QuoteAIAssistant({ leadId }: { leadId: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <AIToggleButton onClick={() => setIsOpen(true)} />

      <AIPanelWrapper
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="견적 AI 보조"
      >
        <div className="mb-4">
          <p className="text-[13px] font-medium text-[var(--tds-grey-700)]">
            상담 내용을 바탕으로 빠진 항목이 없는지 확인하고, AI가 제안하는 견적 초안을 참고하세요.
          </p>
        </div>

        <QuoteDraftPanel leadId={leadId} />
      </AIPanelWrapper>
    </>
  );
}
