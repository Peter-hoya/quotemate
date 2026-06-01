-- ============================================================
-- 견적메이트 (QuoteMate) — RLS DELETE 정책 추가
-- quotes 테이블에 DELETE 정책이 누락되어 삭제가 작동하지 않던 문제 수정
-- Supabase SQL Editor에서 실행
-- ============================================================

-- quotes 테이블 DELETE 정책 추가
CREATE POLICY "quotes_delete" ON public.quotes FOR DELETE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- proposals 테이블 DELETE 정책 추가 (향후 삭제 기능 대비)
CREATE POLICY "prop_delete" ON public.proposals FOR DELETE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- share_links 테이블 DELETE 정책 추가
CREATE POLICY "sl_delete" ON public.share_links FOR DELETE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- activity_logs 테이블 DELETE 정책 추가
CREATE POLICY "al_delete" ON public.activity_logs FOR DELETE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- templates 테이블 DELETE 정책 추가
CREATE POLICY "tpl_delete" ON public.templates FOR DELETE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
