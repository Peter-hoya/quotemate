-- 002_contracts.sql
-- 계약서 테이블

create table if not exists public.contracts (
  id uuid default gen_random_uuid() primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  quote_id uuid references public.quotes(id) on delete set null,
  lead_id uuid references public.leads(id) on delete set null,

  -- 계약 기본
  title text not null,
  contract_number text, -- 계약번호 (자동생성)
  status text not null default 'draft' check (status in ('draft','sent','signed','completed','cancelled')),

  -- 공급자 (설정에서 자동)
  supplier_company text,
  supplier_representative text,
  supplier_business_number text,
  supplier_address text,
  supplier_phone text,
  supplier_email text,

  -- 수요자 (고객)
  client_company text not null,
  client_representative text not null,
  client_business_number text,
  client_address text,
  client_phone text,
  client_email text,

  -- 계약 내용
  project_name text not null,
  project_description text,
  contract_amount bigint not null default 0, -- 계약금액 (부가세 포함)
  supply_amount bigint not null default 0,   -- 공급가액
  tax_amount bigint not null default 0,      -- 부가세

  -- 납부 조건
  payment_terms text, -- 예: 계약금 50%, 잔금 50%
  payment_detail jsonb default '[]', -- [{stage, percentage, amount, due_date}]

  -- 일정
  contract_date date not null default current_date,
  start_date date,
  end_date date,
  warranty_months int default 3,

  -- 특약사항
  special_terms text,

  -- 직인 포함 여부
  include_seal boolean default true,

  -- 메타
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- RLS
alter table public.contracts enable row level security;

create policy "contracts_workspace" on public.contracts
  for all using (
    workspace_id in (
      select workspace_id from public.workspace_members
      where user_id = auth.uid()
    )
  );

-- 인덱스
create index if not exists idx_contracts_workspace on public.contracts(workspace_id);
create index if not exists idx_contracts_quote on public.contracts(quote_id);
