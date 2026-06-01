"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

export default function DeleteQuoteButton({ quoteId, title }: { quoteId: string; title: string }) {
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigating to the quote details
    e.stopPropagation();

    if (!confirm(`'${title}' 견적서를 정말 삭제하시겠습니까? 삭제 시 복구할 수 없습니다.`)) {
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(`/api/v1/quotes/${quoteId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "삭제 실패");
      }
      
      if (window.location.pathname.includes(quoteId)) {
        router.push("/dashboard/quotes");
      } else {
        router.refresh();
      }
    } catch (err) {
      console.error("견적서 삭제 오류:", err);
      alert("견적서를 삭제하는 중 오류가 발생했습니다.");
      setDeleting(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      className="rounded-[10px] text-[13px] border-[var(--tds-grey-200)]"
      onClick={handleDelete}
      disabled={deleting}
      title="견적서 삭제"
    >
      <Trash2 className="mr-1 h-3.5 w-3.5" />
      삭제
    </Button>
  );
}
