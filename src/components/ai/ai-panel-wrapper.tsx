"use client";

import { useState, useEffect, useRef } from "react";
import { X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AIPanelWrapperProps {
  children: React.ReactNode;
  title?: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function AIPanelWrapper({
  children,
  title = "AI 어시스턴트",
  isOpen,
  onClose,
}: AIPanelWrapperProps) {
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
    } else {
      const timer = setTimeout(() => setMounted(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // ESC 키로 닫기
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!mounted) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`
          fixed inset-0 z-40 bg-black/20 transition-opacity duration-300
          ${isOpen ? "opacity-100" : "opacity-0 pointer-events-none"}
        `}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        className={`
          fixed right-0 top-0 z-50 flex h-full w-full max-w-[420px] flex-col
          bg-white shadow-[var(--shadow-modal)]
          transition-transform duration-300 ease-[var(--ease-standard)]
          ${isOpen ? "translate-x-0" : "translate-x-full"}
        `}
      >
        {/* Header */}
        <div className="flex h-[64px] items-center justify-between border-b border-[var(--tds-grey-200)] px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-gradient-to-br from-[#a234c7] to-[#3182f6]">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <h2 className="text-[16px] font-bold text-[var(--tds-grey-900)]">
              {title}
            </h2>
            <span className="rounded-full bg-gradient-to-r from-[rgba(162,52,199,0.1)] to-[rgba(49,130,246,0.1)] px-2 py-0.5 text-[11px] font-semibold text-[#a234c7]">
              AI
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 rounded-[8px] text-[var(--tds-grey-500)] hover:text-[var(--tds-grey-900)]"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {/* Footer */}
        <div className="border-t border-[var(--tds-grey-200)] px-5 py-3">
          <p className="text-center text-[11px] text-[var(--tds-grey-400)]">
            AI 분석 결과는 참고용이며, 최종 결정은 사용자가 직접 해주세요.
          </p>
        </div>
      </div>
    </>
  );
}

/**
 * AI 패널 열기 버튼
 */
export function AIToggleButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      onClick={onClick}
      className="h-[40px] rounded-[12px] bg-gradient-to-r from-[#a234c7] to-[#3182f6] text-[14px] font-semibold text-white shadow-[0_2px_8px_rgba(162,52,199,0.3)] transition-all hover:shadow-[0_4px_16px_rgba(162,52,199,0.4)] hover:scale-[1.02]"
    >
      <Sparkles className="mr-1.5 h-4 w-4" />
      AI 어시스턴트
    </Button>
  );
}
