"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function markQuoteAsSent(quoteId: string) {
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "인증이 필요합니다." };
  }

  // 1. 상태 업데이트
  const { error: updateError } = await supabase
    .from("quotes")
    .update({ status: "sent" })
    .eq("id", quoteId);

  if (updateError) {
    console.error("Failed to update quote status:", updateError);
    return { success: false, error: "견적 상태 업데이트에 실패했습니다." };
  }

  // 2. 활동 로그 기록
  const { error: logError } = await supabase
    .from("activity_logs")
    .insert({
      workspace_id: (await supabase.from("quotes").select("workspace_id").eq("id", quoteId).single()).data?.workspace_id,
      user_id: user.id,
      action: "quote_sent",
      entity_type: "quote",
      entity_id: quoteId,
      details: { message: "견적서가 발송되었습니다." }
    });
    
  if (logError) {
    console.error("Failed to log activity:", logError);
  }

  revalidatePath(`/dashboard/quotes/${quoteId}`);
  revalidatePath('/dashboard');
  
  return { success: true };
}
