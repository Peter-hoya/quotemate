-- ============================================================
-- 견적메이트 (QuoteMate) — AI 보조 테이블 v1
-- 기존 테이블은 일절 수정하지 않고, AI 전용 테이블만 추가
-- Supabase SQL Editor에서 실행
-- ============================================================

-- ============================================================
-- 1. ai_consultation_analyses: 상담 AI 분석 결과
-- ============================================================
CREATE TABLE public.ai_consultation_analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,

  -- AI 분석 결과
  summary TEXT NOT NULL,
  key_requirements JSONB NOT NULL DEFAULT '[]',
  risk_factors JSONB DEFAULT '[]',
  recommendations JSONB DEFAULT '[]',
  estimated_budget JSONB,
  estimated_timeline JSONB,

  -- AI 메타
  ai_model TEXT NOT NULL,
  ai_prompt_tokens INTEGER DEFAULT 0,
  ai_completion_tokens INTEGER DEFAULT 0,
  confidence_score NUMERIC(3,2),

  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 2. ai_quote_drafts: AI 견적 초안
-- ============================================================
CREATE TABLE public.ai_quote_drafts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,

  -- AI 견적 초안
  title TEXT NOT NULL,
  summary TEXT,
  blocks JSONB NOT NULL DEFAULT '[]',
  estimated_days INTEGER,
  notes TEXT,
  total_price INTEGER DEFAULT 0,

  -- 적용 상태
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'applied', 'dismissed')),
  applied_quote_id UUID REFERENCES public.quotes(id),

  -- AI 메타
  ai_model TEXT NOT NULL,
  ai_prompt_tokens INTEGER DEFAULT 0,
  ai_completion_tokens INTEGER DEFAULT 0,

  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 3. ai_proposal_suggestions: 제안서 AI 개선 제안
-- ============================================================
CREATE TABLE public.ai_proposal_suggestions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  proposal_id UUID NOT NULL REFERENCES public.proposals(id) ON DELETE CASCADE,

  -- 개선 제안
  suggestions JSONB NOT NULL DEFAULT '[]',

  -- 적용 상태
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'applied', 'dismissed')),

  -- AI 메타
  ai_model TEXT NOT NULL,
  ai_prompt_tokens INTEGER DEFAULT 0,
  ai_completion_tokens INTEGER DEFAULT 0,

  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 4. ai_message_templates: AI 메시지 템플릿
-- ============================================================
CREATE TABLE public.ai_message_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,

  -- 메시지 내용
  message_type TEXT NOT NULL CHECK (message_type IN ('follow_up', 'thank_you', 'reminder', 'closing')),
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email', 'kakao', 'sms')),
  subject TEXT,
  body TEXT NOT NULL,

  -- AI 메타
  ai_model TEXT NOT NULL,
  ai_prompt_tokens INTEGER DEFAULT 0,
  ai_completion_tokens INTEGER DEFAULT 0,

  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX idx_ai_analyses_workspace ON public.ai_consultation_analyses(workspace_id);
CREATE INDEX idx_ai_analyses_lead ON public.ai_consultation_analyses(lead_id);
CREATE INDEX idx_ai_quote_drafts_workspace ON public.ai_quote_drafts(workspace_id);
CREATE INDEX idx_ai_quote_drafts_lead ON public.ai_quote_drafts(lead_id);
CREATE INDEX idx_ai_proposal_suggestions_workspace ON public.ai_proposal_suggestions(workspace_id);
CREATE INDEX idx_ai_proposal_suggestions_proposal ON public.ai_proposal_suggestions(proposal_id);
CREATE INDEX idx_ai_message_templates_workspace ON public.ai_message_templates(workspace_id);
CREATE INDEX idx_ai_message_templates_lead ON public.ai_message_templates(lead_id);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================
ALTER TABLE public.ai_consultation_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_quote_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_proposal_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_message_templates ENABLE ROW LEVEL SECURITY;

-- ai_consultation_analyses
CREATE POLICY "aca_select" ON public.ai_consultation_analyses FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "aca_insert" ON public.ai_consultation_analyses FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- ai_quote_drafts
CREATE POLICY "aqd_select" ON public.ai_quote_drafts FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "aqd_insert" ON public.ai_quote_drafts FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "aqd_update" ON public.ai_quote_drafts FOR UPDATE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- ai_proposal_suggestions
CREATE POLICY "aps_select" ON public.ai_proposal_suggestions FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "aps_insert" ON public.ai_proposal_suggestions FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "aps_update" ON public.ai_proposal_suggestions FOR UPDATE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- ai_message_templates
CREATE POLICY "amt_select" ON public.ai_message_templates FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "amt_insert" ON public.ai_message_templates FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));
