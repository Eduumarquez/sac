-- 0016: núcleo comercial do CRM.
-- Esta migração apenas prepara o banco; aplicar em produção exige aprovação explícita.

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias(id) on delete cascade,
  nome text not null,
  email text,
  telefone text,
  origem text not null check (origem in ('site', 'indicacao', 'instagram', 'whatsapp', 'ex_aluno', 'outro')),
  etapa text not null default 'novo' check (etapa in ('novo', 'contato', 'experimental', 'proposta', 'ganho', 'perdido')),
  responsavel_id uuid references public.equipe(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  proximo_contato_em date,
  motivo_perda text,
  aluno_id uuid references public.alunos(id) on delete set null
);

create table if not exists public.interacoes_comerciais (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  data timestamptz not null default now(),
  autor_id uuid references public.equipe(id) on delete set null,
  canal text not null check (canal in ('telefone', 'whatsapp', 'email', 'presencial', 'sistema')),
  resumo text not null
);

create table if not exists public.tarefas_comerciais (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  titulo text not null,
  vence_em date not null,
  responsavel_id uuid references public.equipe(id) on delete set null,
  status text not null default 'aberta' check (status in ('aberta', 'concluida', 'cancelada'))
);

create index if not exists leads_academia_etapa_idx on public.leads (academia_id, etapa, atualizado_em desc);
create index if not exists leads_email_idx on public.leads (academia_id, lower(email)) where email is not null;
create index if not exists leads_telefone_idx on public.leads (academia_id, telefone) where telefone is not null;
create index if not exists interacoes_comerciais_lead_idx on public.interacoes_comerciais (lead_id, data desc);
create index if not exists tarefas_comerciais_responsavel_idx on public.tarefas_comerciais (academia_id, responsavel_id, status, vence_em);

alter table public.leads enable row level security;
alter table public.interacoes_comerciais enable row level security;
alter table public.tarefas_comerciais enable row level security;

create policy leads_academia on public.leads for all to authenticated
  using (public.usuario_tem_papel(academia_id, array['dono', 'recepcao']))
  with check (public.usuario_tem_papel(academia_id, array['dono', 'recepcao']));
create policy interacoes_comerciais_academia on public.interacoes_comerciais for all to authenticated
  using (public.usuario_tem_papel(academia_id, array['dono', 'recepcao']))
  with check (public.usuario_tem_papel(academia_id, array['dono', 'recepcao']));
create policy tarefas_comerciais_academia on public.tarefas_comerciais for all to authenticated
  using (public.usuario_tem_papel(academia_id, array['dono', 'recepcao']))
  with check (public.usuario_tem_papel(academia_id, array['dono', 'recepcao']));
