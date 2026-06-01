"use client";

import { useState } from "react";
import AIPanelWrapper, { AIToggleButton } from "./ai-panel-wrapper";
import ConsultationAnalysis from "./consultation-analysis";
import MessageComposer from "./message-composer";

export default function LeadAIAssistant({ leadId }: { leadId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"analysis" | "message">("analysis");

  return (
    <>
      <AIToggleButton onClick={() => setIsOpen(true)} />

      <AIPanelWrapper
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="리드 분석 & 메시징"
      >
        <div className="mb-4 flex rounded-[8px] bg-[var(--tds-grey-50)] p-1">
          <button
            onClick={() => setActiveTab("analysis")}
            className={`flex-1 rounded-[6px] py-1.5 text-[13px] font-medium transition-colors ${
              activeTab === "analysis"
                ? "bg-white text-[var(--tds-grey-900)] shadow-sm"
                : "text-[var(--tds-grey-500)] hover:text-[var(--tds-grey-700)]"
            }`}
          >
            상담 분석
          </button>
          <button
            onClick={() => setActiveTab("message")}
            className={`flex-1 rounded-[6px] py-1.5 text-[13px] font-medium transition-colors ${
              activeTab === "message"
                ? "bg-white text-[var(--tds-grey-900)] shadow-sm"
                : "text-[var(--tds-grey-500)] hover:text-[var(--tds-grey-700)]"
            }`}
          >
            메시지 작성
          </button>
        </div>

        {activeTab === "analysis" ? (
          <ConsultationAnalysis leadId={leadId} />
        ) : (
          <MessageComposer leadId={leadId} />
        )}
      </AIPanelWrapper>
    </>
  );
}
