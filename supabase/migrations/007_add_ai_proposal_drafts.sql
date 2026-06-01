-- ============================================================
-- 007_add_ai_proposal_drafts.sql
-- ============================================================
-- 목적: AI 제안서 초안 자동 생성 결과를 저장하는 보조 테이블 추가
-- 원칙: 기존 proposals/proposal_sections 테이블은 수정하지 않음 (Non-Destructive)
-- ============================================================

-- 1. ai_proposal_drafts: AI 제안서 초안
CREATE TABLE IF NOT EXISTS public.ai_proposal_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  quote_id UUID REFERENCES public.quotes(id) ON DELETE SET NULL,

  -- 참조: AI 분석/초안 결과
  consultation_analysis_id UUID REFERENCES public.ai_consultation_analyses(id) ON DELETE SET NULL,
  quote_draft_id UUID REFERENCES public.ai_quote_drafts(id) ON DELETE SET NULL,

  -- 제안서 기본 정보
  title TEXT NOT NULL,

  -- AI 생성된 12개 섹션 (JSONB 배열)
  -- 각 요소: { section_key, title, content, sort_order }
  sections JSONB NOT NULL DEFAULT '[]',

  -- 적용 상태
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'applied', 'archived')),
  applied_proposal_id UUID REFERENCES public.proposals(id) ON DELETE SET NULL,

  -- AI 메타
  ai_model TEXT NOT NULL,
  ai_prompt_tokens INTEGER DEFAULT 0,
  ai_completion_tokens INTEGER DEFAULT 0,

  -- 작성자
  user_id UUID REFERENCES auth.users(id),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_ai_proposal_drafts_ws ON public.ai_proposal_drafts(workspace_id);
CREATE INDEX IF NOT EXISTS idx_ai_proposal_drafts_lead ON public.ai_proposal_drafts(lead_id);
CREATE INDEX IF NOT EXISTS idx_ai_proposal_drafts_status ON public.ai_proposal_drafts(status);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================
ALTER TABLE public.ai_proposal_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_pd_select" ON public.ai_proposal_drafts FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "ai_pd_insert" ON public.ai_proposal_drafts FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "ai_pd_update" ON public.ai_proposal_drafts FOR UPDATE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "ai_pd_delete" ON public.ai_proposal_drafts FOR DELETE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- ============================================================
-- updated_at 자동 갱신
-- ============================================================
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.ai_proposal_drafts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
