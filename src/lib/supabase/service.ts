import { createClient } from "@supabase/supabase-js";

/**
 * Service Role 클라이언트 — RLS를 우회하여 서버측 DB 조작에 사용
 * Route Handler / Server Action에서만 사용할 것
 */
export function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
