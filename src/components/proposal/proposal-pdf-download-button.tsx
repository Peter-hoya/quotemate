"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";

interface ProposalPdfDownloadButtonProps {
  filename: string;
  coverTitle: string;
  coverSubtitle: string;
  companyName: string;
  sections: Array<{
    section_type: string;
    title: string;
    content: string;
    sort_order: number;
    is_visible: boolean;
  }>;
}

export default function ProposalPdfDownloadButton({
  filename,
  coverTitle,
  coverSubtitle,
  companyName,
  sections,
}: ProposalPdfDownloadButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    try {
      setLoading(true);
      const { generateProposalPdf } = await import("@/lib/pdf/generate-proposal-pdf");
      await generateProposalPdf({
        coverTitle,
        coverSubtitle,
        companyName,
        sections,
      });
    } catch (error) {
      console.error("PDF 생성 중 오류 발생:", error);
      alert("PDF 생성에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handleDownload}
      disabled={loading}
      variant="outline"
      className="rounded-[10px] bg-white text-[13px]"
    >
      {loading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <Download className="mr-2 h-4 w-4" />
      )}
      {loading ? "생성 중..." : "PDF 다운로드"}
    </Button>
  );
}
