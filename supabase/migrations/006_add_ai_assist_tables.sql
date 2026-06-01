-- ============================================================
-- 006_add_ai_assist_tables.sql
-- ============================================================
-- 목적: QuoteMate AI 보조 기능 구현을 위한 기존 테이블 수정 및 신규 테이블 추가
-- ============================================================

-- 1. ai_consultation_analyses 테이블 컬럼 확장 (003 마이그레이션과 호환)
ALTER TABLE public.ai_consultation_analyses
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS raw_input JSONB,
ADD COLUMN IF NOT EXISTS result_json JSONB,
ADD COLUMN IF NOT EXISTS missing_questions JSONB,
ADD COLUMN IF NOT EXISTS risk_signals JSONB,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- 2. ai_quote_drafts 테이블 컬럼 확장
ALTER TABLE public.ai_quote_drafts
ADD COLUMN IF NOT EXISTS consultation_analysis_id UUID REFERENCES public.ai_consultation_analyses(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS result_json JSONB,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- 3. ai_client_messages: 제안서 발송 메시지 (신설)
CREATE TABLE IF NOT EXISTS public.ai_client_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE,
  quote_id UUID REFERENCES public.quotes(id) ON DELETE CASCADE,
  proposal_id UUID REFERENCES public.proposals(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id),
  
  channel TEXT NOT NULL, -- 'kakao' | 'email' | 'sms' | 'whatsapp'
  tone TEXT NOT NULL, -- 'polite' | 'friendly' | 'premium' | 'short' | 'persuasive'
  subject TEXT,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft', -- 'draft' | 'copied' | 'used' | 'archived'
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. ai_followup_suggestions: 팔로업 메시지 (신설)
CREATE TABLE IF NOT EXISTS public.ai_followup_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE,
  quote_id UUID REFERENCES public.quotes(id) ON DELETE CASCADE,
  proposal_id UUID REFERENCES public.proposals(id) ON DELETE CASCADE,
  share_id UUID REFERENCES public.share_links(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id),
  
  followup_day INTEGER NOT NULL, -- 1, 3, 7, 14
  scenario TEXT NOT NULL, -- 'no_reply' | 'budget' | 'timeline' | 'review' | 'comparison' | 'content_delay' | 'reduce_scope' | 'last_check'
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft', -- 'draft' | 'copied' | 'used' | 'archived'
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_ai_client_messages_ws ON public.ai_client_messages(workspace_id);
CREATE INDEX IF NOT EXISTS idx_ai_client_messages_lead ON public.ai_client_messages(lead_id);

CREATE INDEX IF NOT EXISTS idx_ai_followup_suggestions_ws ON public.ai_followup_suggestions(workspace_id);
CREATE INDEX IF NOT EXISTS idx_ai_followup_suggestions_lead ON public.ai_followup_suggestions(lead_id);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================
ALTER TABLE public.ai_client_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_followup_suggestions ENABLE ROW LEVEL SECURITY;

-- 3. ai_client_messages
CREATE POLICY "ai_cm_select" ON public.ai_client_messages FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "ai_cm_insert" ON public.ai_client_messages FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "ai_cm_update" ON public.ai_client_messages FOR UPDATE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "ai_cm_delete" ON public.ai_client_messages FOR DELETE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- 4. ai_followup_suggestions
CREATE POLICY "ai_fs_select" ON public.ai_followup_suggestions FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "ai_fs_insert" ON public.ai_followup_suggestions FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "ai_fs_update" ON public.ai_followup_suggestions FOR UPDATE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "ai_fs_delete" ON public.ai_followup_suggestions FOR DELETE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
