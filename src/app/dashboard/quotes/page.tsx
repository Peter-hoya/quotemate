import { createClient } from "@/lib/supabase/server";
import QuoteListClient from "@/components/quote/quote-list-client";

export default async function QuotesPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let quotes: any[] = [];

  if (user) {
    const { data: membership } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (membership) {
      const { data } = await supabase
        .from("quotes")
        .select("*, leads(company_name, contact_name)")
        .eq("workspace_id", membership.workspace_id)
        .order("created_at", { ascending: false });

      quotes = data || [];
    }
  }

  return <QuoteListClient initialQuotes={quotes} />;
}
