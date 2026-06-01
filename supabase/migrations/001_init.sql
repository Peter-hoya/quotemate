-- ============================================================
-- 견적메이트 (QuoteMate) — Supabase DB 스키마 v1
-- Supabase SQL Editor에서 실행
-- ============================================================

-- 0. Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. workspaces: 워크스페이스 (멀티테넌시)
-- ============================================================
CREATE TABLE public.workspaces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL DEFAULT '내 워크스페이스',
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'team')),
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. workspace_members: 멤버 관리
CREATE TABLE public.workspace_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(workspace_id, user_id)
);

-- ============================================================
-- 3. leads: 상담 (리드)
-- ============================================================
CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  
  -- 고객 정보
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  source TEXT NOT NULL DEFAULT 'other',
  
  -- 프로젝트 개요
  industry TEXT NOT NULL,
  site_type TEXT NOT NULL,
  goal TEXT,
  budget_range TEXT,
  deadline DATE,
  page_count INTEGER,
  
  -- 콘텐츠 준비 상태
  content_readiness TEXT DEFAULT 'none',
  maintenance_scope TEXT,
  
  -- 상담 원문
  brief_raw TEXT,
  
  -- 상태
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'quoted', 'won', 'lost', 'archived')),
  assigned_to UUID REFERENCES auth.users(id),
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. lead_requirements: 요구 기능 (다대다 → JSONB 배열로 단순화)
CREATE TABLE public.lead_requirements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  features TEXT[] DEFAULT '{}',
  custom_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 5. quotes: 견적
-- ============================================================
CREATE TABLE public.quotes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  
  title TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'viewed', 'accepted', 'rejected', 'expired')),
  
  -- 가격 요약
  total_price INTEGER NOT NULL DEFAULT 0,       -- 원 단위
  discount_amount INTEGER DEFAULT 0,
  tax_rate NUMERIC(5,2) DEFAULT 10.00,
  final_price INTEGER NOT NULL DEFAULT 0,
  
  -- AI 메타
  ai_model TEXT,
  ai_prompt_tokens INTEGER DEFAULT 0,
  ai_completion_tokens INTEGER DEFAULT 0,
  
  -- 유효기간
  valid_until DATE,
  
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. quote_blocks: 견적 블록 (아이템)
CREATE TABLE public.quote_blocks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quote_id UUID NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
  
  category TEXT NOT NULL,       -- 'design', 'development', 'content', 'marketing', 'maintenance'
  item_name TEXT NOT NULL,
  description TEXT,
  unit_price INTEGER NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1,
  subtotal INTEGER NOT NULL DEFAULT 0,
  
  is_optional BOOLEAN DEFAULT false,
  is_locked BOOLEAN DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 7. templates: 견적 템플릿
-- ============================================================
CREATE TABLE public.templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  
  name TEXT NOT NULL,
  industry TEXT,
  site_type TEXT,
  description TEXT,
  tags TEXT[] DEFAULT '{}',
  is_default BOOLEAN DEFAULT false,
  use_count INTEGER DEFAULT 0,
  
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. template_blocks
CREATE TABLE public.template_blocks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  template_id UUID NOT NULL REFERENCES public.templates(id) ON DELETE CASCADE,
  
  category TEXT NOT NULL,
  item_name TEXT NOT NULL,
  description TEXT,
  unit_price INTEGER NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1,
  is_optional BOOLEAN DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 9. proposals: 제안서
-- ============================================================
CREATE TABLE public.proposals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  quote_id UUID NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
  
  title TEXT NOT NULL,
  cover_title TEXT,
  cover_subtitle TEXT,
  
  pdf_url TEXT,
  pdf_generated_at TIMESTAMPTZ,
  
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. proposal_sections
CREATE TABLE public.proposal_sections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  proposal_id UUID NOT NULL REFERENCES public.proposals(id) ON DELETE CASCADE,
  
  section_type TEXT NOT NULL,   -- 'cover', 'intro', 'scope', 'pricing', 'timeline', 'terms', 'portfolio'
  title TEXT,
  content TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN DEFAULT true,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 11. share_links: 공유 링크
-- ============================================================
CREATE TABLE public.share_links (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  quote_id UUID REFERENCES public.quotes(id) ON DELETE CASCADE,
  proposal_id UUID REFERENCES public.proposals(id) ON DELETE CASCADE,
  
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  password_hash TEXT,           -- 선택적 비밀번호 보호
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. view_events: 열람 이벤트
CREATE TABLE public.view_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  share_link_id UUID REFERENCES public.share_links(id) ON DELETE CASCADE,
  
  event_type TEXT NOT NULL,     -- 'opened', 'page_view', 'download', 'forwarded'
  viewer_ip TEXT,
  viewer_ua TEXT,
  metadata JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 13. activity_logs: 활동 로그
-- ============================================================
CREATE TABLE public.activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  quote_id UUID REFERENCES public.quotes(id) ON DELETE SET NULL,
  
  actor_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,          -- 'lead.created', 'quote.generated', 'quote.sent', 'quote.viewed'
  description TEXT,
  metadata JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX idx_leads_workspace ON public.leads(workspace_id);
CREATE INDEX idx_leads_status ON public.leads(status);
CREATE INDEX idx_leads_created ON public.leads(created_at DESC);
CREATE INDEX idx_quotes_workspace ON public.quotes(workspace_id);
CREATE INDEX idx_quotes_lead ON public.quotes(lead_id);
CREATE INDEX idx_quotes_status ON public.quotes(status);
CREATE INDEX idx_quote_blocks_quote ON public.quote_blocks(quote_id);
CREATE INDEX idx_templates_workspace ON public.templates(workspace_id);
CREATE INDEX idx_share_links_token ON public.share_links(token);
CREATE INDEX idx_view_events_share ON public.view_events(share_link_id);
CREATE INDEX idx_activity_logs_workspace ON public.activity_logs(workspace_id);
CREATE INDEX idx_activity_logs_lead ON public.activity_logs(lead_id);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quote_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.template_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposal_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.view_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Helper: 사용자가 속한 워크스페이스 ID 목록
CREATE OR REPLACE FUNCTION public.get_my_workspace_ids()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
$$;

-- ===== RLS Policies =====

-- workspaces: 내가 속한 워크스페이스만
CREATE POLICY "ws_select" ON public.workspaces FOR SELECT
  USING (id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "ws_insert" ON public.workspaces FOR INSERT
  WITH CHECK (owner_id = auth.uid());
CREATE POLICY "ws_update" ON public.workspaces FOR UPDATE
  USING (owner_id = auth.uid());

-- workspace_members
CREATE POLICY "wm_select" ON public.workspace_members FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "wm_insert" ON public.workspace_members FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- leads
CREATE POLICY "leads_select" ON public.leads FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "leads_insert" ON public.leads FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "leads_update" ON public.leads FOR UPDATE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "leads_delete" ON public.leads FOR DELETE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- lead_requirements
CREATE POLICY "lr_select" ON public.lead_requirements FOR SELECT
  USING (lead_id IN (SELECT id FROM public.leads WHERE workspace_id IN (SELECT public.get_my_workspace_ids())));
CREATE POLICY "lr_insert" ON public.lead_requirements FOR INSERT
  WITH CHECK (lead_id IN (SELECT id FROM public.leads WHERE workspace_id IN (SELECT public.get_my_workspace_ids())));

-- quotes
CREATE POLICY "quotes_select" ON public.quotes FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "quotes_insert" ON public.quotes FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "quotes_update" ON public.quotes FOR UPDATE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- quote_blocks
CREATE POLICY "qb_select" ON public.quote_blocks FOR SELECT
  USING (quote_id IN (SELECT id FROM public.quotes WHERE workspace_id IN (SELECT public.get_my_workspace_ids())));
CREATE POLICY "qb_insert" ON public.quote_blocks FOR INSERT
  WITH CHECK (quote_id IN (SELECT id FROM public.quotes WHERE workspace_id IN (SELECT public.get_my_workspace_ids())));
CREATE POLICY "qb_update" ON public.quote_blocks FOR UPDATE
  USING (quote_id IN (SELECT id FROM public.quotes WHERE workspace_id IN (SELECT public.get_my_workspace_ids())));
CREATE POLICY "qb_delete" ON public.quote_blocks FOR DELETE
  USING (quote_id IN (SELECT id FROM public.quotes WHERE workspace_id IN (SELECT public.get_my_workspace_ids())));

-- templates
CREATE POLICY "tpl_select" ON public.templates FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "tpl_insert" ON public.templates FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "tpl_update" ON public.templates FOR UPDATE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- template_blocks
CREATE POLICY "tb_select" ON public.template_blocks FOR SELECT
  USING (template_id IN (SELECT id FROM public.templates WHERE workspace_id IN (SELECT public.get_my_workspace_ids())));
CREATE POLICY "tb_insert" ON public.template_blocks FOR INSERT
  WITH CHECK (template_id IN (SELECT id FROM public.templates WHERE workspace_id IN (SELECT public.get_my_workspace_ids())));

-- proposals
CREATE POLICY "prop_select" ON public.proposals FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "prop_insert" ON public.proposals FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "prop_update" ON public.proposals FOR UPDATE
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- proposal_sections
CREATE POLICY "ps_select" ON public.proposal_sections FOR SELECT
  USING (proposal_id IN (SELECT id FROM public.proposals WHERE workspace_id IN (SELECT public.get_my_workspace_ids())));
CREATE POLICY "ps_insert" ON public.proposal_sections FOR INSERT
  WITH CHECK (proposal_id IN (SELECT id FROM public.proposals WHERE workspace_id IN (SELECT public.get_my_workspace_ids())));

-- share_links
CREATE POLICY "sl_select" ON public.share_links FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "sl_insert" ON public.share_links FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- view_events: 공개 접근 (공유 링크 기반)
CREATE POLICY "ve_select" ON public.view_events FOR SELECT
  USING (true);
CREATE POLICY "ve_insert" ON public.view_events FOR INSERT
  WITH CHECK (true);

-- activity_logs
CREATE POLICY "al_select" ON public.activity_logs FOR SELECT
  USING (workspace_id IN (SELECT public.get_my_workspace_ids()));
CREATE POLICY "al_insert" ON public.activity_logs FOR INSERT
  WITH CHECK (workspace_id IN (SELECT public.get_my_workspace_ids()));

-- ============================================================
-- Trigger: 회원가입 시 자동 워크스페이스 생성
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  new_ws_id UUID;
BEGIN
  -- 워크스페이스 생성
  INSERT INTO public.workspaces (name, owner_id)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'full_name', '내 워크스페이스'),
    NEW.id
  )
  RETURNING id INTO new_ws_id;
  
  -- 멤버로 추가
  INSERT INTO public.workspace_members (workspace_id, user_id, role)
  VALUES (new_ws_id, NEW.id, 'owner');
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- updated_at 자동 갱신 트리거
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.proposals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
